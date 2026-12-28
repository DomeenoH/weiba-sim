import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, webkit } from '@playwright/test';

const html = readFileSync('index.html');
const errors = [];
const routes = ['cash', 'energy', 'resume', 'skill', 'ledger', 'restart', 'mute', 'poster'];

async function play(browser, route) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(5000);
  const name = browser.browserType().name() + '-' + route;
  p.on('pageerror', err => errors.push([name, err.message]));
  const press = selector => p.locator(selector).press('Enter');
  const choice = '.choice-card[data-idx="0"]';
  const read = () => p.evaluate(() => {
    const s = window.__weibaBridge.state();
    const data = localStorage.getItem('weiba_coffee_sim_v4');
    const run = JSON.parse(data).activeRun;
    return {
      view: s.view, panel: s.sheet?.kind, focus: document.activeElement.id,
      pending: run?.pendingBailout, skills: run?.turnSkills, cash: run?.cash,
      debt: run?.prepaidWeeks, rows: run?.ledger.length, rescue: run?.bailoutUsed,
      muted: document.querySelector('#mute-btn').classList.contains('muted'),
      poster: document.querySelector('#app').classList.contains('poster-mode'),
      data
    };
  });
  try {
    await p.route('**/*', r => r.request().isNavigationRequest()
      ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort());
    await p.addInitScript(() => {
      Math.random = () => .35;
      window.repeats = 0;
      document.addEventListener('keydown', e => { if (e.repeat) window.repeats++; }, true);
    });
    await p.goto('https://game.invalid/');
    await press('#btn-start');
    // Start with a save created by the game. Put only this isolated browser at the decision.
    await p.evaluate(route => {
      const key = 'weiba_coffee_sim_v4';
      const save = JSON.parse(localStorage.getItem(key));
      if (route === 'energy') save.activeRun.energy = 3;
      if (['cash', 'resume', 'poster'].includes(route)) save.activeRun.cash = 400;
      if (route === 'skill') {
        save.activeCrew = ['sc_bian', 'sc_momo'];
        Object.assign(save.cards, { c_sc_bian: 1, c_sc_momo: 1 });
        Object.assign(save.activeRun, { turnIdx: 34, currentEv: null });
      }
      localStorage.setItem(key, JSON.stringify(save));
    }, route);
    await p.reload();
    if (!['restart', 'mute'].includes(route)) await press('#btn-continue');
    if (route === 'resume' || route === 'poster') {
      await press(choice);
      await p.locator('#bo-1').waitFor();
      if (route === 'resume') await p.reload();
      else await press('#bo-quit');
    }
    const target = {
      cash: choice, energy: choice, resume: '#btn-continue', skill: '#btn-companion-skill',
      ledger: '#btn-ledger', restart: '#btn-new-run', mute: '#mute-btn', poster: '#btn-clean'
    }[route];
    await p.locator(target).focus();
    await p.keyboard.down('Enter');
    await p.waitForTimeout(470);
    const first = await read();
    if (['cash', 'energy', 'resume'].includes(route)) {
      assert.equal(first.panel, 'bailout');
      assert.equal(first.pending, route === 'energy' ? 'energy' : 'cash');
      assert.equal(first.rows, 1);
      assert.equal(first.focus, 'bo-1');
    }
    if (route === 'skill') assert.equal(first.skills.length, 1);
    if (route === 'ledger' || route === 'restart') assert.equal(first.panel, route);
    if (route === 'mute') assert(first.muted);
    if (route === 'poster') assert(first.poster);
    for (let i = 0; i < 3; i++) {
      await p.keyboard.down('Enter');
      await p.waitForTimeout(45);
    }
    await p.keyboard.up('Enter');
    const last = await read();
    const brief = ({ data, ...rest }) => rest;
    console.log(name, JSON.stringify(brief(first)), '=>', JSON.stringify(brief(last)));
    if (route === 'cash' || route === 'skill') {
      await p.screenshot({ path: 'shots/hold-' + name + '.png' });
    }
    assert.equal(await p.evaluate(() => window.repeats), 3);
    assert.deepEqual(brief(last), brief(first), 'held key changed the decision');
    assert(first.data === last.data, 'held key modified the save');

    // A separate press must work immediately, including the newly focused button.
    await p.keyboard.press('Enter');
    const next = await read();
    if (first.panel === 'bailout') {
      assert(next.rescue && !next.pending && next.rows === 1);
      assert.equal(next.cash - first.cash, route === 'energy' ? -320 : 1800);
      assert.equal(next.debt, route === 'energy' ? 0 : 4);
      await p.reload();
      await press('#btn-continue');
      const restored = await read();
      assert(!restored.panel && restored.rows === 1 && restored.cash === next.cash);
    }
    if (route === 'skill') assert.equal(next.skills.length, 2);
    if (route === 'ledger' || route === 'restart') assert(!next.panel);
    if (route === 'mute') assert(!next.muted);
    if (route === 'poster') assert(!next.poster);
  } finally { await p.close(); }
}
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ args: engine === chromium ? ['--no-sandbox'] : [] });
  try {
    for (const route of routes) {
      try { await play(browser, route); }
      catch (e) { errors.push([engine.name(), route, e.message.slice(0, 160)]); }
    }
  } finally { await browser.close(); }
}
console.log(routes.length * 2, 'routes, failures', errors.length, JSON.stringify(errors));
if (errors.length) process.exitCode = 1;
