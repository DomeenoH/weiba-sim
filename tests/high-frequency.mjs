import fs from 'node:fs';
import { chromium } from '@playwright/test';

const source = fs.readFileSync('index.html', 'utf8');
const browser = await chromium.launch({ args: ['--no-sandbox', '--no-proxy-server'] });
let pass = 0, fail = 0;
const check = (ok, key, detail = '') => {
  if (ok) pass++; else fail++;
  console.log(ok ? 'PASS' : 'FAIL', key, detail ? JSON.stringify(detail).slice(0, 220) : '');
};

async function pageFor(mode, options = {}) {
  const dy = mode !== 'html';
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 1,
  });
  const html = dy
    ? source.replace('    function tap(x, y) {', `canvasPreview=${mode === 'feed' ? 'false' : 'true'};hostScene='${mode === 'feed' ? 'feed' : 'detail'}';window.__inspect=()=>{render();return hits.map(({x,y,w,h,id})=>({x,y,w,h,id}))};window.__scroll=()=>({area:scroll.area,max:scroll.max,offset:scroll.y}); function tap(x, y) {`)
    : source;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ blocked, save }) => {
    Math.random = () => .35;
    if (blocked) Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('blocked storage'); } });
    if (save) window.__seedSave = save;
  }, { blocked: !!options.blocked, save: options.save || null });
  await page.route('**/*', route => route.fulfill({ body: html, contentType: 'text/html' }));
  await page.goto(`https://weiba.invalid/index.html${dy ? '?dycanvas=1' : ''}`);
  await page.waitForTimeout(320);
  if (options.save) {
    await page.evaluate(save => localStorage.setItem('weiba_coffee_sim_v4', JSON.stringify(save)), options.save);
    await page.reload();
    await page.waitForTimeout(320);
  }
  const state = () => page.evaluate(() => __weibaBridge.state());
  const local = () => page.evaluate(() => JSON.parse(localStorage.getItem('weiba_coffee_sim_v4')));
  const hit = async id => page.evaluate(id => {
    const h = window.__inspect().find(x => x.id === id);
    return h ? [h.x + h.w / 2, h.y + h.h / 2] : null;
  }, id);
  const tap = async (id, selector = null, wait = 180) => {
    if (dy) {
      const point = await hit(id);
      if (!point) throw new Error(`missing ${id}, have ${await page.evaluate(() => window.__inspect().map(x => x.id).join(','))}`);
      await page.touchscreen.tap(...point);
    } else await page.locator(selector || `#${id}`).first().tap({ timeout: 2500 });
    await page.waitForTimeout(wait);
  };
  return { page, dy, state, local, tap, hit, errors };
}

async function testPackTail(mode) {
  const save = { packs: 12, packsOpened: 0, bones: 0, cards: {}, activeCrew: [], activeMenu: ['d_americano', 'd_latte', 'd_milk'], trophies: {}, endings: [], seenChoices: {}, activeRun: null };
  const x = await pageFor(mode, { save });
  try {
    await x.tap('packs', '#btn-cover-packs', 220);
    await x.tap('packAll', '#pk-all', 360);
    const after = await x.local();
    const s = await x.state();
    check(after.packs === 2 && after.packsOpened === 10, `${mode} full pack action caps at ten and leaves two`, after);
    check(s.sheet?.tab === 'packs' && s.sheet?.pulls?.length === 30, `${mode} full pack keeps all thirty pulls available`, s.sheet);
    if (x.dy) {
      let seen = false;
      for (let i = 0; i < 30 && !seen; i++) {
        seen = Boolean(await x.hit('pull:29'));
        if (!seen && mode === 'feed' && await x.hit('down')) await x.tap('down', null, 42);
        if (!seen && mode !== 'feed') {
          const scroll = await x.page.evaluate(() => __scroll());
          const y0 = scroll.area.y + scroll.area.h - 20;
          await x.page.mouse.move(scroll.area.x + scroll.area.w / 2, y0);
          await x.page.mouse.down();
          await x.page.mouse.move(scroll.area.x + scroll.area.w / 2, scroll.area.y + 20, { steps: 12 });
          await x.page.mouse.up();
          await x.page.waitForTimeout(90);
        }
      }
      check(seen, `${mode} can reach the thirtieth pull`, s.sheet);
      if (seen) await x.tap('pull:29', null, 260);
    } else {
      await x.page.locator('[data-pull="pull:29"]').scrollIntoViewIfNeeded();
      await x.page.locator('[data-pull="pull:29"]').tap();
      await x.page.waitForTimeout(260);
    }
    const found = await x.state();
    check(found.sheet?.tab === 'menu' || found.sheet?.tab === 'crew' || found.sheet?.tab === 'cameo', `${mode} tail pull opens its owning collection`, found.sheet);
  } catch (e) { check(false, `${mode} full pack tail route`, e.message); }
  finally { await x.page.close(); }
}

async function testTrophyChain(mode) {
  const cards = {};
  for (const id of ['c_sc_mister','c_sc_qinglan','c_sc_bian','c_sc_momo','c_sc_song','c_sc_naitang','c_sc_ahuang','c_sc_juzi','c_dr_geisha','c_dr_tomato','c_dr_melon','c_dr_whale','c_dr_osman','c_dr_cookie','c_dr_lemon','c_dr_plum','c_dr_cold','c_cm_meepu','c_cm_jinlin','c_cm_maisui','c_cm_yexiao','c_cm_tuanzi','c_cm_shuang','c_eq_beidou','c_eq_printer','c_eq_kuji','c_eq_freezer','c_eq_straw','c_eq_battery','c_eq_lights','c_eq_pos','c_eq_coaster']) cards[id] = 1;
  const save = { packs: 0, packsOpened: 0, bones: 0, cards, activeCrew: [], activeMenu: ['d_americano','d_latte','d_milk'], trophies: {}, endings: [], totalCups: 5000, runsDone: 5, activeRun: null };
  const x = await pageFor(mode, { save });
  try {
    if (x.dy) await x.tap('trophy', null, 220);
    else { await x.tap('mini', '#btn-cover-packs', 180); await x.page.evaluate(() => __weibaBridge.hub('trophy')); await x.page.waitForTimeout(220); }
    let first = await x.state();
    const claim = (first.sheet?.rows || []).find(r => r.id?.startsWith('claim:'));
    check(Boolean(claim), `${mode} trophy panel exposes a claimable rung`, first.sheet?.rows);
    if (claim) {
      const before = await x.local();
      for (let i = 0; i < 3; i++) {
        const current = await x.state();
        const same = current.sheet?.rows?.find(r => r.id === claim.id);
        if (!same) break;
        await x.tap(claim.id, `[data-claim="${claim.id.slice(6)}"]`, 160);
      }
      const after = await x.local();
      check((after.trophies[claim.id.slice(6)] || -1) > (before.trophies?.[claim.id.slice(6)] || -1), `${mode} repeated trophy claims advance one rung at a time`, after.trophies);
      check(after.bones > before.bones && after.packs > before.packs, `${mode} trophy claims award bones and packs once per rung`, { before, after });
    }
  } catch (e) { check(false, `${mode} trophy chain`, e.message); }
  finally { await x.page.close(); }
}

async function testBlockedStorage(mode) {
  const x = await pageFor(mode, { blocked: true });
  try {
    await x.page.evaluate(() => __weibaBridge.start());
    await x.page.waitForTimeout(600);
    check((await x.state()).view === 'play', `${mode} can start when local storage is unavailable`, x.errors);
    check(x.errors.length === 0, `${mode} blocked storage has no page error`, x.errors);
  } catch (e) { check(false, `${mode} blocked storage route`, e.message); }
  finally { await x.page.close(); }
}

try {
  for (const mode of ['feed', 'detail', 'html']) {
    await testPackTail(mode);
    await testTrophyChain(mode);
    await testBlockedStorage(mode);
  }
} finally { await browser.close(); }
console.log(`${pass} passed ${fail} failed`);
process.exitCode = fail ? 1 : 0;
