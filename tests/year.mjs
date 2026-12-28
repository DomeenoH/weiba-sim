import {chromium} from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({args:['--no-sandbox','--no-proxy-server']});
const url='https://weiba.invalid/index.html';
console.log('browser ready');const issues=[];
async function play(m){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 p.on('pageerror',e=>{console.error('PAGE',m,e.message);issues.push(m+' '+e.message)});
 await p.addInitScript(()=>{
   Math.random=()=>.35;
   const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText,rect=proto.fillRect;
   proto.fillRect=function(x,y,w,h){if(this.canvas.id==='stage-canvas'&&w===390&&h===844)window.rows=[];return rect.apply(this,arguments)};
   proto.fillText=function(t,x,y){if(this.canvas.id==='stage-canvas'&&window.rows){const a=this.getTransform();window.rows.push([String(t),Math.round(a.a*x+a.e),Math.round(a.d*y+a.f)])}return fill.apply(this,arguments)};
 });
 await p.route('**/index.html*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html','utf8')}));await p.goto(url+(m==='dy'?'?dycanvas=1':''));
 console.log('navigated',m); await p.waitForTimeout(600);
 async function click(selector,matcher,dx=0){
  if(m==='h5')await p.locator(selector).first().tap({timeout:2500});
  else{
   let r,row;
   for(let j=0;j<45&&!row;j++){
     r=await p.evaluate(()=>window.rows);
     row=r.find(t=>matcher(t[0]));
     if(!row)await p.waitForTimeout(50);
   }
   if(!row)throw Error('missing '+selector+' '+JSON.stringify(r.map(x=>x[0])));
   await p.touchscreen.tap(row[1]+dx,row[2]);
  }
 }
 await click('#btn-start',t=>t==='始');
 const weeks=[];
 for(let i=0;i<44;i++){
   await p.waitForFunction(n=>{const s=__weibaBridge.state();return s.view==='summary'||s.weekNum===n&&!s.waitingNext&&s.view==='play'},i+1,{timeout:3500});await p.waitForTimeout(340);
   if((i+1)%5===0)console.log(m,i+1);const pick=await p.evaluate(()=>{
    const st=__weibaBridge.state();
    const rank=window.__weibaVisibleOpts.map((o,i)=>{
      const ef=o.eff||{},en=st.metrics.energy;
      return {i,t:o.text,shown:st.options[i].text,score:(ef.energy||0)*(en<=48?135:35)+(ef.rep||0)*10+(ef.cashMod||0)+(ef.cupsMod||0)*5+(ef.addTag==='ergo_bar'?1100:0)-(o.gamble?200:0)};
    }).sort((a,b)=>b.score-a.score);
    return {i:st.weekNum,view:st.view,choice:rank[0],title:st.title}
   });
   if(pick.view!=='play') break;
   assert.equal(i+1,pick.i);
   await click('.choice-card[data-idx="'+pick.choice.i+'"]',t=>t.length>2&&pick.choice.shown.startsWith(t),10);
   await p.waitForFunction(()=>{const s=__weibaBridge.state();return s.waitingNext||s.sheetOpen||s.view==='summary'},{},{timeout:3500});await p.waitForTimeout(200);
   if(await p.evaluate(()=>__weibaBridge.state().sheetOpen)){
     const cash=await p.evaluate(()=>__weibaBridge.state().metrics.cash<=0);
     if(m==='dy'){const s=await p.evaluate(()=>window.rows.find(t=>t[0].includes('红灯')||t[0].includes('断裂')));assert(s);await p.touchscreen.tap(200,s[2]+95)}
     else await p.locator('#bo-1').tap();
     console.log(m,'bailout',pick.i,cash);await p.waitForTimeout(235);
   }
   const res=await p.evaluate(()=>{const s=__weibaBridge.state();return {view:s.view,wait:s.waitingNext,metrics:s.metrics,receipt:s.receipt}});
   weeks.push({...pick,...res});
   if(res.view==='summary')break;
   assert(res.wait,JSON.stringify(pick));
   if(i===43) {
     const snapshot=await p.evaluate(()=>localStorage.getItem('weiba_coffee_sim_v4'));
     const stored=JSON.parse(snapshot).activeRun;
     assert.equal(stored.ledger.length,44);
     assert.deepEqual(stored.ledger,[...weeks].reverse().map(w=>w.receipt));
     for(const w of weeks) {
       assert.equal(w.receipt.choice,w.choice.t);
       assert.equal(w.receipt.balance,w.metrics.cash);
     }
     await click('#btn-ledger',t=>t==='账本');
     await p.waitForFunction(()=>__weibaBridge.state().sheet?.kind==='ledger');
     const journal=await p.evaluate(()=>__weibaBridge.state().sheet.rows);
     assert.equal(journal.length,44);
     for(const [n,r] of journal.entries())assert(r.sub.includes(weeks[43-n].choice.t));
     assert(Buffer.byteLength(snapshot)<512000);
     console.log(m,'all 44 ledger rows, choices and closing balances checked, archive bytes',Buffer.byteLength(snapshot));
     await p.screenshot({path:'shots/year-'+m+'-ledger.png'});
     await click('#led-close',t=>t==='关闭');await p.waitForTimeout(410);
   }
   await click('#btn-next-turn',t=>t==='进入下一周'||t==='打印 2026 经营年鉴');
 }
 await p.waitForTimeout(850);
 const s=await p.evaluate(()=>{const st=__weibaBridge.state();const {poster,...summary}=st.summary;return {view:st.view,summary,save:st.save}});
 await p.screenshot({path:'shots/year-'+m+'.png'});
 fs.writeFileSync('checks/year-'+m+'.json',JSON.stringify({weeks,...s},null,2));
 console.log(m,weeks.length,s.view,s.summary.role,s.summary.cups,s.summary.cash,s.save);
 await p.close();
 return {weeks,...s}
}
try{
 const [a,b]=await Promise.all([play('dy'),play('h5')]);
 assert.deepEqual(issues,[]);assert.equal(a.weeks.length,44);assert.equal(a.view,'summary');assert.equal(a.save.hasActiveRun,false);
 assert.deepEqual(a,b);console.log('44/44: choices, receipts, stats, ending, rewards identical');
} finally {await browser.close()}
