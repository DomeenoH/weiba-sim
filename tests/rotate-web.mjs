// If the player is looking at a result, can they still see that selected card after rotation?
import {chromium,webkit} from '@playwright/test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const mode='game', html=fs.readFileSync('index.html');
const errs=[], measurements=[];
console.log(mode,createHash('sha256').update(html).digest('hex'));
for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium?{args:['--no-sandbox']}:{});try{
 for(const [width,height,seed] of [[390,844,.35],[320,568,.35],[390,844,.71],[375,812,.1],[360,785,.22],[430,932,.13]]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true});
   p.setDefaultTimeout(5500);
   await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
   await p.addInitScript(s=>Math.random=()=>s,seed);
   p.on('pageerror',e=>errs.push(e.message));
   await p.goto('https://web-rotate.invalid');
   for(const sel of ['#btn-cover-packs','#pk-one','[data-pull="pull:0"]']){
    await p.locator(sel).tap();await p.waitForTimeout(390);
   }
   const save=()=>p.evaluate(()=>localStorage.getItem('weiba_coffee_sim_v4'));
   const orig=await save();
   for(const [w,h,step] of [[width,height,'open'],[height,width,'wide'],[width,height,'back']]){
     await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);
     const state=await p.evaluate(()=>{
       const list=document.getElementById('hub-body'),a=list.getBoundingClientRect(),row=list.querySelector('.found-card'),r=row.getBoundingClientRect(),t=document.activeElement.getBoundingClientRect();
       return {card:row.dataset.cardId,scroll:list.scrollTop,area:[a.top,a.bottom],row:[r.top,r.bottom],focused:row.contains(document.activeElement),focus:[t.top,t.bottom],
         visible:r.top>=a.top-1&&r.bottom<=a.bottom+1,focusVisible:t.top>=a.top-1&&t.bottom<=a.bottom+1};
     });
     const record={browser:engine.name(),w,h,step,...state};measurements.push(record);
     if(step==='wide' && (width===390||width===320))await p.screenshot({path:'shots/'+mode+'-portrait-to-'+engine.name()+'-'+w+'-'+seed+'.png'});
     if(!state.visible||!state.focusVisible||!state.focused||orig!==await save()){
       console.log('FAIL',JSON.stringify(record));errs.push(record);
       await p.screenshot({path:'shots/'+mode+'-rotate-'+engine.name()+'-'+w+'-'+seed+'-'+step+'.png'});
     }
   }
   await p.close();
 }
 }finally{await b.close()}
}
fs.writeFileSync('checks/'+mode+'-rotate.json',JSON.stringify(measurements,null,2));
console.log(measurements.length,'views',errs.length,'failed');if(errs.length)process.exitCode=1;
