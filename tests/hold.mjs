import { chromium, webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const variant = 'game';
const html = readFileSync('index.html');
console.log(variant, createHash('sha256').update(html).digest('hex'));
const failures=[];
for (const engine of [chromium, webkit]) {
  const browser=await engine.launch({args:engine===chromium?['--no-sandbox']:[]});
  try {
    for (const name of ['one','all','result','close','in-game-close']) {
      const p=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
      p.setDefaultTimeout(4000);
      p.on('pageerror', e=>failures.push(e.message));
      await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
      await p.addInitScript(()=>{Math.random=()=>.35;window.repeats=0;document.addEventListener('keydown',e=>{if(e.repeat)window.repeats++},true)});
      const press=async sel=>{await p.locator(sel).press('Enter');await p.waitForTimeout(100)};
      const state=()=>p.evaluate(()=>{
        const save=JSON.parse(localStorage.getItem('weiba_coffee_sim_v4'));
        const el=document.activeElement;
        return {packs:save?.packs,menu:save?.activeMenu,tab:document.querySelector('.hub-tab.active')?.dataset.t,
          open:window.__weibaBridge.state().sheetOpen,focus:el.id||el.dataset.pull||el.dataset.dr||el.tagName,
          save:JSON.stringify(save)};
      });
      try {
        await p.goto('https://hold.invalid/');
        if(name==='in-game-close')await press('#btn-start');
        const trigger=name==='in-game-close'?'#btn-hub':'#btn-cover-packs';
        await press(trigger);
        if(name==='result')await press('#pk-one');
        const sel=({one:'#pk-one',all:'#pk-all',result:'[data-pull="pull:0"]'})[name]||'#hub-close';
        await p.locator(sel).focus();
        await p.keyboard.down('Enter');
        await p.waitForTimeout(460);
        const first=await state();
        for(let i=0;i<5;i++){await p.keyboard.down('Enter');await p.waitForTimeout(48)}
        await p.keyboard.up('Enter');
        const end=await state();
        const brief=({save,...o})=>o;
        console.log(engine.name(),name,JSON.stringify(brief(first)),'=>',JSON.stringify(brief(end)));
        assert.equal(await p.evaluate(()=>window.repeats),5);
        if(name==='one')assert.equal(first.packs,2);
        if(name==='all')assert.equal(first.packs,0);
        if(name==='result')assert.equal(first.tab,'menu');
        if(name.endsWith('close'))assert(!first.open);
        assert.deepEqual(brief(end),brief(first),'repeat moved focus or changed purchases');
        assert.equal(first.save===end.save,true,'repeat modified save');
        await p.keyboard.press('Enter');
        const next=await state();
        if(name==='one')assert.equal(next.packs,1);
        if(name==='all')assert.equal(next.tab,'menu');
        if(name==='result')assert(next.menu.includes('d_lemon'));
        if(name.endsWith('close'))assert(next.open);
      } catch(e){failures.push([engine.name(),name,e.message.slice(0,180)])}
      finally{await p.close()}
    }
  } finally {await browser.close()}
}
console.log('10 routes, failures',failures.length,JSON.stringify(failures));
if(failures.length)process.exitCode=1;
