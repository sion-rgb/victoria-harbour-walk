// Interrupt a real GPU context while the tour is running. Also exercise a failed
// first pack request and reopening the actual link produced by the guide.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    reducedMotion:'reduce',permissions:['clipboard-write','clipboard-read']});
 const counts=new Map(),errors=[];
 let failedURL='';
 p.on('pageerror',e=>errors.push(e.message));
 p.on('crash',()=>errors.push('crash'));
 await p.route('**/mobile/land-*.bin',async route=>{
  const url=route.request().url();
  counts.set(url,(counts.get(url)||0)+1);
  if(!failedURL){failedURL=url;return route.abort('failed')}
  await route.continue();
 });
 const read=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__);
 p.setDefaultTimeout(50000);
 const ready=async()=>p.locator('#loading').waitFor({state:'hidden'});
 await p.goto(process.argv[2]+'?view=first&stop=12&time=night&voice=yue&cc=zh&yaw=43&pitch=-11');
 await ready();
 assert.ok(failedURL&&counts.get(failedURL)>=2);
 const a=await read();
 assert.equal(a.stream.errors,0);
 assert.ok(Math.abs(a.view[0]-43*Math.PI/180)<.001);
 console.log('PASS first request retried',counts.get(failedURL),'attempts');
 await p.evaluate(()=>{
  const el=document.querySelector('#world');
  const ext=el.getContext('webgl2').getExtension('WEBGL_lose_context');
  el.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),400),{once:true});
  ext.loseContext();
 });
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.restores===1);
 await ready();
 const b=await read();
 assert.equal(b.mode,2);assert.equal(b.walk,a.walk);assert.equal(b.quality,'eco');
 assert.deepEqual(b.view,a.view);
 assert.ok(b.renderer.triangles>1000);
 console.log('PASS running context restored, same stop, heading and time');
 await p.locator('#openMap').tap();
 await p.locator('#mini g[data-station="8"]').press('Enter');
 await p.waitForFunction(()=>document.querySelector('#spotTitle').textContent==='星光大道');
 await p.locator('[data-close]').tap();
 await p.mouse.move(165,400);await p.mouse.down();await p.mouse.move(252,466,{steps:4});await p.mouse.up();
 await p.waitForTimeout(510);
 await p.locator('#openMap').tap();await p.locator('[data-share]').tap();
 const link=await p.evaluate(()=>navigator.clipboard.readText());
 assert.equal(new URL(link).searchParams.get('stop'),'9');
 const expected=await read();
 await p.goto(link);
 await ready();
 const result=await read();
 assert.equal(result.walk,expected.walk);assert.equal(result.mode,2);
 assert.ok(result.view.every((r,i)=>Math.abs(Math.sin((r-expected.view[i])/2))<.001));
 assert.equal(result.perspective,'first');
 assert.equal(result.narration.captions,'zh');assert.equal(result.narration.language,'yue');
 assert.deepEqual(errors,[]);
 console.log('PASS accessible SVG jump and shared URL round trip');
}finally{await browser.close()}
