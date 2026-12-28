  // Board 1 records cups in one finished run. Toy keeps each player's best.
  const toyRank = (() => {
    const board = 1, period = 'all', limit = 20;
    const format = n => n.toLocaleString('en-US') + ' 杯';
    const validScore = n => Number.isInteger(n) && n >= 0 && n <= 16777215;
    const validEntry = row => Number.isSafeInteger(row?.rank) && row.rank > 0 && validScore(row.score);
    let cached, expires = 0, latestSubmission, message = '', submittedBest = 0;
    function notice(text) {
      message = text;
      const label = document.getElementById('toy-submission');
      if (label) label.textContent = text;
    }
    function submit(cups) {
      if (!validScore(cups) || !cups) return;
      cached = null;
      const attempt = async () => {
        const send = await toyMethod('submitScore');
        return toyDeadline(send({ board, score: cups }), 30000);
      };
      notice('正在提交本局成绩…');
      const job = attempt().catch(async err => {
        if (!toyLimited(err)) throw err;
        if (latestSubmission === job) notice('提交太频繁，稍后自动重试');
        await new Promise(resolve => setTimeout(resolve, 5000));
        return attempt();
      }).then(result => {
        if (!validScore(result?.score)) throw toyError('invalid_score');
        submittedBest = Math.max(submittedBest, result.score);
        cached = null;
        if (latestSubmission === job) notice('成绩已提交，排名可能稍晚更新');
      }).catch(err => {
        if (latestSubmission !== job) return;
        notice(toyDenied(err) ? '未登录或未授权，本局未上榜' :
          err?.type === 'unsupported' ? '当前环境无法提交成绩' : '本局成绩未确认，请稍后刷新榜单');
      });
      latestSubmission = job;
    }
    async function query() {
      const params = { board, period, limit };
      try {
        const get = await toyMethod('getRankInfo');
        return await toyDeadline(get(params));
      } catch (err) {
        if (err?.type !== 'unsupported') throw err;
        const get = await toyMethod('getRankList');
        return { list: await toyDeadline(get(params)) };
      }
    }
    async function mine() {
      const get = await toyMethod('getMyRank');
      return toyDeadline(get({ board, period }));
    }
    async function read() {
      if (latestSubmission) await latestSubmission;
      if (!cached || Date.now() >= expires) {
        expires = Infinity;
        const request = Promise.allSettled([query(), mine()]).then(results => {
          if (cached === request) expires = Date.now() + (results.some(r => toyLimited(r.reason)) ? 10000 : 4000);
          return results;
        });
        cached = request;
      }
      return cached;
    }
    function open() {
      if (IS_DY || sheetKind || cleanPoster || copyFallback || canvasView === 'play') return;
      if (canvasView === 'cover' && waitForArchive(open)) return;
      sheetKind = 'rank';
      sheet.classList.add('compact');
      sheet.setAttribute('aria-label', '出杯排行榜');
      sheet.innerHTML = `
        <div class="sheet-head">
          <div class="sheet-title">出杯排行榜</div>
          <div class="toy-actions"><button type="button" class="close-pill" id="rank-refresh">刷新</button>
            <button type="button" class="close-pill" id="rank-close">关闭</button></div>
        </div>
        <div class="sheet-scroll" aria-live="polite">
          <div class="toy-mine">
            <div class="toy-pair"><strong id="toy-place">我的纪录</strong><strong id="toy-score"></strong></div>
            <div class="toy-info">单局最高出杯数 · <span id="toy-sync"></span></div>
            <div class="toy-info" id="toy-submission"></div>
          </div>
          <div class="toy-caption toy-pair"><span>总榜 · 前 ${limit} 名</span><span id="toy-total"></span></div>
          <div class="toy-list"></div>
        </div>`;
      const list = sheet.querySelector('.toy-list');
      const refresh = document.getElementById('rank-refresh');
      const score = document.getElementById('toy-score');
      const place = document.getElementById('toy-place');
      const total = document.getElementById('toy-total');
      document.getElementById('toy-sync').textContent = Platform.storage.status();
      document.getElementById('toy-submission').textContent = message;
      score.textContent = format(save.bestCups);
      function empty(label) {
        const note = document.createElement('div');
        note.className = 'toy-empty';
        note.textContent = label;
        list.replaceChildren(note);
      }
      async function update() {
        refresh.disabled = true;
        empty('正在读榜…');
        const [top, me] = await read();
        // A request can outlive this sheet, including close → reopen.
        if (sheetKind !== 'rank' || !list.isConnected) return;
        const info = top.value, personal = me.value;
        const ranked = personal?.ranked === true && validEntry(personal) && personal.score >= submittedBest;
        place.textContent = ranked ? '我 · 第 ' + personal.rank + ' 名' :
          submittedBest ? '我的总榜纪录' : personal?.ranked === false ? '我 · 暂未上榜' : '本机最高';
        score.textContent = format(ranked ? personal.score : submittedBest || save.bestCups);
        document.getElementById('toy-submission').textContent = message;
        if (!ranked && !submittedBest && !message && personal?.ranked !== false) {
          document.getElementById('toy-submission').textContent = toyDenied(me.reason) ?
            '登录 B 站后可查看自己的排名' : '暂时查不到我的排名';
        }
        total.textContent = Number.isSafeInteger(info?.total) && info.total >= 0 ? '共 ' + info.total + ' 人' : '';
        if (!Array.isArray(info?.list)) {
          empty(toyLimited(top.reason) ? '刷新太频繁，等一会儿再试吧' :
            top.reason?.type === 'unsupported' ? '在 B 站 Toy 里打开，就能看排行榜啦' : '没能读到排行榜，稍后再试吧');
        } else if (!info.list.length) {
          empty('还没人上榜，来开第一家咖啡车吧！');
        } else {
          list.replaceChildren();
          for (const item of info.list.slice(0, limit)) {
            if (!validEntry(item)) continue;
            const row = document.createElement('div');
            row.className = 'toy-row';
            const nick = typeof item.nickname === 'string' && item.nickname.trim() || '咖啡车店长';
            for (const [tag, value] of [['b', item.rank], ['bdi', nick], ['strong', format(item.score)]]) {
              const field = document.createElement(tag);
              field.textContent = value;
              row.appendChild(field);
            }
            list.appendChild(row);
          }
          if (!list.childElementCount) empty('没能读到排行榜，稍后再试吧');
        }
        setTimeout(() => { refresh.disabled = false; }, Math.max(0, expires - Date.now()));
      }
      refresh.onclick = () => {
        // The button means a new read even when the previous 4-second cache is
        // still warm. Keep the in-flight guard in update() so a double tap
        // cannot create concurrent rank requests.
        cached = null;
        expires = 0;
        update();
      };
      document.getElementById('rank-close').onclick = closeSheet;
      document.getElementById('app').inert = true;
      mask.classList.add('open');
      enterSheet('btn-rank', 'rank-close');
      update();
    }
    return { open, submit };
  })();
  document.getElementById('btn-rank').onclick = toyRank.open;
