import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const url=new URL(process.argv[2]||pathToFileURL('dist/Victoria-Harbour.html'));
const b=await chromium.launch({channel:'chrome'});
const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
const errors=[];
try{
 const p=await b.newPage({viewport:{width:1180,height:760},offline:url.protocol==='file:',hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))});
 const response=await p.goto(url.href,{timeout:130000});
 assert.equal(response.status(),200);
 await p.locator('#loading').waitFor({state:'hidden',timeout:50000});
 const sample=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__);
 const waitView=async v=>{
  await p.waitForFunction(v=>{
    const d=window.__THREE_GAME_DIAGNOSTICS__;
    return d.perspective===v&&d.party.length===(v==='first'?0:2);
  },v);
  assert.equal(await p.locator('[data-view][aria-pressed=true]').getAttribute('data-view'),v);
 };
 const check=d=>{
   assert.equal(d.party.length,2);
   const [a,b]=d.party.map(c=>c.hip);
   assert.ok(distance(a,b)>.52&&distance(a,b)<.83,'two separate lanes at '+d.walk);
   assert.ok(d.cameraDistance>2.4&&d.cameraDistance<4.5,'camera arm at '+d.walk);
   assert.ok(d.point.every(Number.isFinite));
   for(const c of d.party)assert.ok(Number.isFinite(c.thigh)&&c.knee>0&&c.knee<2.5);
 };
 const start=await sample();
 assert.equal(start.perspective,'pair');
 assert.equal(start.models,189);
 check(start);
 console.log(response.status(),await p.title(),start.perspective,start.models);
 await p.locator('#go').click();
 await p.waitForFunction(s=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__;
   return d.walk>s+.48&&d.stride>.85;
 },start.walk);
 const walking=await sample();check(walking);
 await p.waitForFunction(before=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__;
   return d.walk>before.walk+.33&&d.party.every((c,i)=>Math.abs(c.thigh-before.party[i].thigh)>.08);
 },walking);
 const next=await sample();
 next.party.forEach((c,i)=>assert.ok(distance(c.hip,walking.party[i].hip)>.18));
 await p.keyboard.press('v');await waitView('front');
 const front=await sample();check(front);
 assert.ok(front.walk>next.walk&&front.stride>.85&&distance(front.point,next.point)>4);
 await p.locator('#go').click();
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.stride<.002);
 const held=await sample();
 await p.keyboard.press('v');await waitView('first');
 assert.equal((await sample()).walk,held.walk);
 await p.keyboard.press('v');await waitView('pair');
 assert.equal((await sample()).walk,held.walk);
 assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'true');
 console.log('PASS both hips advance, both legs cycle, live V switch, pause, music and position');
 for(let i=0;i<15;i++){
   await p.locator('#stops button').nth(i).evaluate(el=>el.click());
   await p.waitForFunction(()=>Math.abs(window.__THREE_GAME_DIAGNOSTICS__.walk-Number(document.querySelector('#seek').value))<.08);
   check(await sample());
 }
 for(const s of [1215,1222,1306,1373,1379,1528,1566,1574]){
   await p.locator('#seek').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'))},s);
   await p.waitForFunction(s=>Math.abs(window.__THREE_GAME_DIAGNOSTICS__.walk-s)<.08,s);
   check(await sample());
 }
 console.log('PASS all 15 stops and 8 additional route samples including the two staircases');
 await p.setViewportSize({width:390,height:844});
 await p.locator('#location').tap();await p.locator('#stops button').nth(8).tap();
 for(const [i,v] of ['front','first','pair'].entries()){
   await p.locator('[data-mode="'+i+'"]').tap();
   await p.locator('[data-view="'+v+'"]').tap();await waitView(v);
   const d=await sample();assert.equal(d.mode,i);
   if(v!=='first')check(d);
 }
 await p.setViewportSize({width:844,height:390});
 await p.locator('[data-view="front"]').tap();await waitView('front');check(await sample());
 assert.deepEqual(errors,[]);
 console.log('PASS phone portrait and landscape controls, day, dusk, night, no console errors');
}finally{await b.close()}
