import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium,webkit} from '@playwright/test';
const dir='game', source=fs.readFileSync('index.html','utf8');
const hash=createHash('sha256').update(source).digest('hex'), key='weiba_coffee_sim_v4';
const html=source.replace('    function tap(x, y) {',`
  canvasPreview=false;hostScene='feed';
  const textSeen=new Map(), paint=listCtx.fillText;
  listCtx.fillText=function(t,x,y,...rest){
    const matrix=this.getTransform(),scale=dpr*S;
    const y0=(matrix.d*y+matrix.f)/scale+scroll.y;
    const m=this.measureText(t),upper=y0-m.actualBoundingBoxAscent,lower=y0+m.actualBoundingBoxDescent;
    const visible=upper>=scroll.y-0.01&&lower<=scroll.y+scroll.area.h-(scroll.max-scroll.y>1?26:0)+0.01;
    textSeen.set([Math.round(y0*10)/10,Math.round(10*(matrix.a*x+matrix.e)/scale)/10,String(t)].join('/'),visible);
    return paint.call(this,t,x,y,...rest);
  };
  window.book=()=>{textSeen.clear();render();return {y:scroll.y,max:scroll.max,h:scroll.area?.h,tab:sheetLayout?.model?.tab,
    card:sheetLayout?.model?.findCard,keys:hits.map(({id,x,y,w,h})=>({id,x,y,w,h})),texts:[...textSeen]}};
    function tap(x, y) {`);
const errors=[],runs=[];
const cases=[[320,568,.35],[390,700,.35],[360,785,.10],[390,844,.35],[430,932,.22],[375,812,.71]];
for(const engine of [chromium,webkit]){
 const b=await engine.launch({args:engine===chromium?['--no-sandbox']:[]});
 try{
 for(const [width,height,random] of cases){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:width===360?2:1,reducedMotion:'reduce'});
  p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push({error:e.message}));
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await p.addInitScript(v=>{Math.random=()=>v},random);await p.goto('https://collection.invalid/?dycanvas=1');
  const read=()=>p.evaluate(()=>book()), tap=async(id,ms=90)=>{
    await p.waitForFunction(id=>window.book?.().keys.some(k=>k.id===id),id);
    const t=(await read()).keys.find(k=>k.id===id);
    await p.touchscreen.tap(t.x+t.w/2,t.y+t.h/2);
    await p.waitForTimeout(ms);
  };
  const shot=async name=>p.screenshot({path:'shots/'+dir+'-'+engine.name()+'-'+width+'x'+height+'-'+name+'.png'});
  const save=()=>p.evaluate(k=>localStorage.getItem(k),key);
  await tap('packs',290);await tap('pack1',370);
  await p.waitForFunction(()=>__weibaBridge.state().sheet?.pulls?.length===3);
  for(let n=0;n<15&&!(await read()).keys.some(k=>k.id==='pull:0');n++)await tap('down');
  await tap('pull:0',325);
  const saved=await save(),focus=await read();
  assert(focus.card,'a pulled card should focus its row');
  const item={browser:engine.name(),width,height,card:focus.card,tab:focus.tab,at:focus.y,h:focus.h,max:focus.max,errors:[]};
  const bad=(reason,data)=>{item.errors.push({reason,data});errors.push({width,height,engine:engine.name(),reason,data})};
  async function walk(dir){
    const positions=[],seen=new Set();
    let a=await read();
    for(let i=0;i<42;i++){
      positions.push(a.y);
      for(const [name,full] of a.texts)if(full)seen.add(name);
      if(!a.keys.some(k=>k.id===dir))break;
      await tap(dir);const c=await read();
      if(dir==='down'&&i===0&&width===320)await shot(item.down?'landscape-next':'next');
      const overlap=a.h-Math.abs(c.y-a.y);
      if(overlap<71||Math.abs(c.y-a.y)<.1)bad('step',{dir,overlap,from:a.y,to:c.y});
      a=c;
    }
    if((dir==='down'?a.max-a.y:a.y)>1)bad('cannot reach end',{dir,at:a.y,max:a.max});
    return {positions,seen};
  }
  if(width===320)await shot('jump');
  const down=await walk('down'), up=await walk('up');
  item.down=down.positions;item.up=up.positions;
  const skipped=[...up.seen].filter(t=>Number(t.split('/')[0])>focus.y+24&&!down.seen.has(t));
  if(skipped.length)bad('unreadable text',skipped);
  if(!up.positions.some(y=>Math.abs(y-focus.y)<=1))bad('cannot return to card position',focus.y);
  if(focus.max>1&&focus.y>1){
    await p.setViewportSize({width:height,height:width});await p.waitForTimeout(220);
    const wide=await read();
    if(wide.y>1)bad('left top when rotating',wide.y);
    const sw=await walk('down');
    item.landscape=sw.positions;
    await p.setViewportSize({width,height});await p.waitForTimeout(210);
    const back=await read();
    if(back.max-back.y>1)bad('left end when rotating',back.max-back.y);
  }
  assert.equal(saved,await save());runs.push(item);
  console.log(engine.name(),width,height,item.card,JSON.stringify(item.errors).slice(0,500));
  await p.close();
 }
 } finally{await b.close()}
}
fs.writeFileSync('checks/'+dir+'-focus.json',JSON.stringify({hash,runs,errors},null,2)+'\n');
console.log(runs.length,'routes',errors.length,'issues');
if(errors.length)process.exitCode=1;
