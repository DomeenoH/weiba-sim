  // The official SDK returns a key/value map on read, and resolves void on write.
  function toyError(type) {
    return Object.assign(new Error(type), { type });
  }
  function toyDeadline(promise, ms = 8000) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(toyError('timeout')), ms);
    })]).finally(() => clearTimeout(timer));
  }
  async function toyMethod(name) {
    const sdk = window.toy || await weibaToyReady;
    if (typeof sdk?.[name] !== 'function' ||
        (typeof sdk.isSupport === 'function' && !await toyDeadline(sdk.isSupport(name)))) {
      throw toyError('unsupported');
    }
    return sdk[name].bind(sdk);
  }
  const toyLimited = err => Number(err?.code) === 307044;
  const toyDenied = err => ['user_denied', 'unauthorized', 'denied'].includes(err?.type) || Number(err?.code) === -101;

  // Keep all parts of one snapshot in a single batch. Reuse fixed keys so a long
  // career never consumes a new key per save. Ignore stale tails of shorter saves.
  function packToySave(text) {
    const bytes = new TextEncoder().encode(text);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const id = Date.now().toString(36) + '-' + Math.floor(performance.now() * 1000).toString(36) + ':';
    const items = {};
    let count = 0;
    for (let start = 0; start < bytes.length;) {
      if (count >= 127) throw toyError('oversize');
      let end = Math.min(start + 1024 - id.length, bytes.length);
      while (end < bytes.length && (bytes[end] & 192) === 128) end--;
      items[SAVE_KEY + '_' + count++] = id + decoder.decode(bytes.subarray(start, end));
      start = end;
    }
    items[SAVE_KEY] = JSON.stringify({ v: 1, count, id, bytes: bytes.length });
    return items;
  }

  function unpackToySave(items) {
    const record = obj => obj && typeof obj === 'object' && !Array.isArray(obj);
    const check = valid => { if (!valid) throw toyError('invalid_save'); };
    check(record(items));
    if (!(SAVE_KEY in items)) {
      check(!Object.keys(items).some(key => key.startsWith(SAVE_KEY + '_')));
      return null;
    }
    const meta = JSON.parse(items[SAVE_KEY]);
    check(meta?.v === 1 && Number.isInteger(meta.count) && meta.count > 0 && meta.count <= 127 &&
          typeof meta.id === 'string' && meta.id.endsWith(':'));
    let text = '';
    for (let i = 0; i < meta.count; i++) {
      const part = items[SAVE_KEY + '_' + i];
      check(typeof part === 'string' && part.startsWith(meta.id));
      text += part.slice(meta.id.length);
    }
    check(new TextEncoder().encode(text).length === meta.bytes);
    const snapshot = JSON.parse(text);
    check(record(snapshot) && Number.isSafeInteger(snapshot.savedAt) && snapshot.savedAt >= 0);
    for (const key of ['bestCups', 'totalCups', 'runsDone', 'packs', 'packsOpened', 'bones']) {
      check(Number.isSafeInteger(snapshot[key]) && snapshot[key] >= 0);
    }
    for (const key of ['cards', 'trophies', 'seenChoices']) check(record(snapshot[key]));
    for (const key of ['endings', 'activeMenu', 'activeCrew']) check(Array.isArray(snapshot[key]));
    const run = snapshot.activeRun;
    if (run !== null) {
      check(record(run) && Number.isInteger(run.turnIdx) && run.turnIdx >= 0 && run.turnIdx < D.TURNS.length);
      for (const key of ['cups', 'cash', 'rep', 'energy']) check(Number.isFinite(run[key]));
      for (const key of ['ledger', 'tags', 'visitedCameos', 'turnSkills', 'usedPrep', 'usedRiver', 'usedTavern']) {
        check(Array.isArray(run[key]));
      }
      check(run.ledger.every(record) && (!run.waitingNext || record(run.lastReceipt)));
      check(!run.currentEv || (record(run.currentEv) && Array.isArray(run.currentEv.options)));
    }
    return snapshot;
  }

  function toyStorage(readLocal, writeLocal) {
    const supported = !!window.toy?.getCloudStorage || (!window.toy && location.protocol === 'https:');
    let writeCloud = null, pending = null, writing = false, timer, nextWrite = 0, failures = 0;
    let flushOnFinish = false, localDurable = true;
    const volatile = '进度只在本页，离开后可能丢失';
    let status = supported ? '正在读取云存档' : '仅本机存档';
    function report(message) {
      if (message === volatile && status !== message) showToast(message);
      status = message;
      const label = document.getElementById('toy-sync');
      if (label) label.textContent = status;
    }
    function storeLocal(data) {
      localDurable = writeLocal(data);
      if (!localDurable && data.localOnly && !writeCloud) report(volatile);
    }
    async function load() {
      if (!supported) return null;
      try {
        const get = await toyMethod('getCloudStorage');
        const remote = unpackToySave(await toyDeadline(Promise.resolve().then(() => get()).catch(async err => {
          if (!toyLimited(err)) throw err;
          report('读取太频繁，稍后自动重试');
          await new Promise(resolve => setTimeout(resolve, 4000));
          return get();
        }), 16000));
        try { writeCloud = await toyMethod('setCloudStorage'); } catch (_) {}
        report(!writeCloud ? '云存档只读' : remote ? '云存档已同步' : '云存档已连接');
        return remote;
      } catch (err) {
        if (toyLimited(err)) report('读取太频繁，暂存本机');
        else if (err?.type === 'invalid_save' || err instanceof SyntaxError) report('云存档不完整，已保留本机进度');
        else if (toyDenied(err)) report('云存档未授权，仅存本机');
        else report('云存档未连接，仅存本机');
        // A failed read is never permission to overwrite an unknown cloud save.
        return null;
      }
    }
    function schedule() {
      clearTimeout(timer);
      if (pending && !writing && writeCloud) timer = setTimeout(flush, Math.max(0, nextWrite - Date.now()));
    }
    async function flush() {
      clearTimeout(timer);
      if (!pending || !writeCloud) return;
      if (writing) {
        // A pause or final settlement can arrive during a previous save.
        flushOnFinish = true;
        return;
      }
      if (failures && Date.now() < nextWrite) return schedule();
      const current = pending;
      pending = null;
      writing = true;
      nextWrite = Date.now() + 4000;
      try {
        await toyDeadline(writeCloud(packToySave(current)), 15000);
        failures = 0;
        if (!pending && writeCloud) {
          const local = readLocal();
          if (local?.localOnly && local.savedAt === JSON.parse(current).savedAt) {
            delete local.localOnly;
            storeLocal(local);
          }
          report('云存档已同步');
        }
      } catch (err) {
        if (toyDenied(err) || ['timeout', 'unsupported', 'invalid_param'].includes(err?.type)) {
          // A timed-out request may still complete. Never race it with another write.
          writeCloud = null;
          report(localDurable ? '云存档未同步，仅存本机' : volatile);
        } else if (err?.type === 'oversize') {
          report(localDurable ? '本局存档过大，仅存本机' : volatile);
        } else {
          failures++;
          nextWrite = Date.now() + 4000 * 2 ** Math.min(4, failures - 1);
          if (failures <= 2) {
            pending ??= current;
            report(!localDurable ? '云存档未同步，稍后自动重试' :
              toyLimited(err) ? '保存太频繁，稍后自动重试' : '已存本机，稍后自动重试');
          } else report(localDurable ? '云存档未同步，仅存本机' : volatile);
        }
      } finally {
        writing = false;
        const urgent = flushOnFinish;
        flushOnFinish = false;
        if (urgent && !failures) flush();
        else schedule();
      }
    }
    function save(data) {
      const snapshot = { ...data };
      delete snapshot.localOnly;
      storeLocal({ ...snapshot, localOnly: true });
      if (!writeCloud) return;
      pending = JSON.stringify(snapshot);
      if (!failures) report('正在同步云存档');
      if (Date.now() >= nextWrite) flush();
      else schedule();
    }
    return { load, save, readLocal, writeLocal: storeLocal, flush, supported, status: () => status,
      ready: () => !!writeCloud,
      keepLocal() { writeCloud = null; report('两份进度不同，本局暂存本机'); } };
  }
