// Use the same HTTP server, Chrome build and viewport for both revisions.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const [base,version='local',filter='']=process.argv.slice(2);
const out=process.env.PREVIEW_DIR;
function probe(){
 const stats=window.study={live:0,peak:0,closed:0,loss:0,restores:0,long:[],last:'',heap:0,buffer:0,tex:0,gpuPeak:0};
 const create=window.createImageBitmap;
 window.createImageBitmap=async function(...args){
  const image=await create.apply(window,args),bytes=4*image.width*image.height;
  stats.live+=bytes;stats.peak=Math.max(stats.peak,stats.live);
  const close=image.close.bind(image);let closed=false;
  image.close=()=>{if(!closed){stats.live-=bytes;stats.closed++;closed=true}close()};
  return image;
 };
 new PerformanceObserver(list=>{for(const t of list.getEntries())stats.long.push(Math.round(t.duration))}).observe({type:'longtask',buffered:true});
 setInterval(()=>{stats.heap=Math.max(stats.heap,performance.memory.usedJSHeapSize);const el=document.querySelector('#loading small');if(el&&el.textContent!==stats.last)stats.last=el.textContent},80);
 document.addEventListener('webglcontextlost',()=>stats.loss++,true);
 document.addEventListener('webglcontextrestored',()=>stats.restores++,true);
 const map=new WeakMap(),bound=new Map(),gl=WebGL2RenderingContext.prototype;
 function hook(key,fn){const raw=gl[key];gl[key]=function(...a){fn(...a);return raw.apply(this,a)}}
 for(const [type,name] of [['buffer','Buffer'],['tex','Texture']]){
  hook('bind'+name,(to,v)=>bound.set(to,v));
  const record=(v,size)=>{if(v){stats[type]+=size-(map.get(v)||0);map.set(v,size);stats.gpuPeak=Math.max(stats.gpuPeak,stats.buffer+stats.tex)}};
  hook('delete'+name,v=>record(v,0));
  if(type==='buffer')hook('bufferData',(t,a)=>record(bound.get(t),a?.byteLength??Number(a)));
  else hook('texStorage2D',(t,n,f,w,h)=>record(bound.get(t),Math.round(w*h*(f===34842?8:4)*(n>1?4/3:1))));
 }
}
const b=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']});
try{
 for(const kind of ['desktop','mobile','lite','lost']){
  if(filter&&!filter.includes(kind))continue;
  const phone=kind!=='desktop';
  const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:810},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?3:1,reducedMotion:'reduce'});
  await p.addInitScript(probe);
  if(!phone)await p.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>0}));
  const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(-175)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-130))});
  if(kind==='lost')await p.addInitScript(()=>{
   const obs=new MutationObserver(()=>{
    if(!document.querySelector('#loading small')?.textContent.match(/9[0-9]%/))return;
    const ext=document.getElementById('world')?.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if(!ext)return;
    obs.disconnect();ext.loseContext();setTimeout(()=>ext.restoreContext(),850);
   });obs.observe(document,{childList:true,subtree:true});
  });
  await p.goto(base+'?view=front&time=dusk&stop=14'+(kind==='lite'?'&lite=1':''),{timeout:120000});
  await p.waitForFunction(()=>document.querySelector('#loading').hidden||document.querySelector('#loading.failed'),null,{timeout:95000});
  if(kind==='lost'){
   await p.waitForFunction(()=>window.study.restores===1);
   if(version==='v46')await p.waitForTimeout(850);
   else await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  }
  const first=await p.evaluate(()=>({ms:Math.round(performance.now()),requests:performance.getEntriesByType('resource').length,mb:+(performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)/1048576).toFixed(1),failed:!!document.querySelector('#loading.failed')}));
  await p.waitForTimeout(1550);
  const stats=await p.evaluate(()=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__,s=window.study;
   return {events:performance.getEntriesByType('mark').filter(x=>x.name.startsWith('vh:')).map(x=>[x.name.substring(3),Math.round(x.startTime)]),last:s.last,loss:s.loss,restores:s.restores,live:s.live,peak:s.peak,closed:s.closed,heap:s.heap,gpuPeak:s.gpuPeak,maxBlock:Math.max(0,...s.long),totalBlocking:s.long.reduce((a,v)=>a+v-50,0),renderer:d?.renderer,stream:d?.stream};
  });
  for(const k of ['live','peak','heap','gpuPeak'])stats[k]=+(stats[k]/1048576).toFixed(2);
  const res={version,kind,...first,...stats,errors:errors.slice(0,3)};
  console.log(JSON.stringify(res));
  if(out){
   writeFileSync(out+'/'+version+'-'+kind+'.json',JSON.stringify(res,null,2));
   await p.screenshot({path:out+'/'+version+'-'+kind+'.png'});
   if(kind==='lost'&&version!=='v46'){
    const s=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.walk);
    await p.locator('#go').tap();
    await p.waitForFunction(s=>window.__THREE_GAME_DIAGNOSTICS__.walk>s+.3,s);
    console.log('PASS WebGL context was restored and movement resumed');
   }
   if(!phone&&!first.failed&&!filter){
    for(const [name,index,mode,second] of [['pier',13,0,false],['pair1',8,1,false],['pair2',8,1,true],['clock',12,2,false],['k11',5,0,false],['avenue',8,0,false]]){
     await p.evaluate(([i,mode,second])=>{const $=q=>document.querySelector(q);if((window.__THREE_GAME_DIAGNOSTICS__.couple===2)!==second)$('#couple').click();document.querySelectorAll('#stops button')[i].click();$('[data-mode="'+mode+'"]').click();$('[data-view="'+(i===8&&mode===1?'front':'first')+'"]').click()},[index,mode,second]);
     await p.waitForTimeout(1420);
     if(version!=='v46'){
      await p.waitForFunction(()=>{const s=window.__THREE_GAME_DIAGNOSTICS__.stream;return s&&!s.active&&!s.waiting});
      await p.waitForTimeout(460);
     }
     await p.screenshot({path:out+'/'+version+'-'+name+'.png'});
    }
   }
  }
  await p.close();
 }
}finally{await b.close()}
