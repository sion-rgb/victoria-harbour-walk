import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const url=pathToFileURL(process.argv[2]||'./dist/Victoria-Harbour.html').href;
const browser=await chromium.launch({channel:'chrome',headless:true});
let errors=[],web=[];
async function open(mobile){
  const p=await browser.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  p.setDefaultTimeout(35000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  p.on('request',r=>{if(r.url().startsWith('http'))web.push(r.url())});
  await p.goto(url);
  await p.locator('#loading').waitFor({state:'hidden'});
  assert.ok(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer.triangles>0));
  return p;
}
async function desktop(){
 const p=await open(false), pause=ms=>p.waitForTimeout(ms);
 const pos=async()=>+(await p.locator('#seek').inputValue());
 const snap=async n=>p.screenshot({path:n+'.png'});
 await pause(250);await snap('harbour');
 assert.equal(await p.locator('#name').textContent(),'天星碼頭');
 const origin=await pos(),total=Number(await p.locator('#seek').getAttribute('max'));
 assert(origin>total-130&&origin<total-70);
 const fps=await p.evaluate(async()=>{const a=[];for(let i=0;i<60;i++)a.push(await new Promise(requestAnimationFrame));return (59000/(a[59]-a[0])).toFixed(1)});
 console.log('Opening sample, 60 frames',fps, await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer));
 await p.locator('#go').click();await pause(1150);const s=await pos();assert(s>origin+.36);
 await p.keyboard.press('Space');await pause(120);let m=await pos();await pause(260);assert.equal(await pos(),m);
 await p.keyboard.down('w');await pause(820);await p.keyboard.up('w');await pause(150);assert(await pos()>m);m=await pos();
 await p.keyboard.down('s');await pause(680);await p.keyboard.up('s');await pause(170);assert(await pos()<m);
 const view=async()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.view[0]);
 const angle=await view();await p.mouse.move(504,375);await p.mouse.down();await p.mouse.move(843,371,{steps:5});await p.mouse.up();await pause(520);assert(await view()>angle+.25);
 await p.locator('#compass').click();await pause(550);assert(Math.abs(await view()-angle)<.09);
 console.log('PASS auto, pause, W S, pointer and guided return');
 await p.locator('#sound').click();await pause(150);assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');
 await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 await p.locator('#openMap').click();
 await p.locator('#full').click();await p.waitForFunction(()=>!!document.fullscreenElement);
 await p.locator('#full').click();await p.waitForFunction(()=>!document.fullscreenElement);
 await p.locator('#book [data-close]').click();
 await p.locator('#helpButton').click();assert(await p.locator('#help').isVisible());await p.keyboard.press('Escape');assert(!await p.locator('#help').isVisible());
 console.log('PASS audio, fullscreen and help');
 await p.locator('[data-mode="2"]').click();await pause(1200);await snap('lighting');
 await p.locator('[data-mode="0"]').click();await pause(1200);await snap('sunshine');
 await p.locator('[data-mode="1"]').click();await pause(950);
 const bar=await p.locator('#seek').boundingBox();await p.mouse.click(bar.x+bar.width*.5,bar.y+bar.height*.5);assert(Math.abs((await pos())-.5*total)<.035*total);
 console.log('PASS day, dusk, night and range');
 for(let i of [0,5,7,8,11,13]){
   await p.locator('#openMap').click();
   await p.locator('[data-place="'+i+'"]').click();
   assert.equal(await p.locator('#stops button').nth(i).getAttribute('aria-current'),'true');
   assert((await p.locator('#street').getAttribute('href')).includes('map_action=pano'));
 }
 console.log('PASS 6 shortcuts and Street View links');
 for(let i=0;i<15;i++){
   await p.locator('#location').click();
   if(i===0)await snap('places');
   const spot=p.locator('#stops button').nth(i);
   await spot.click();await pause(315);
   assert.equal(await spot.getAttribute('aria-current'),'true');
   if([3,4,5,6,7,8,9,10,11,12,13].includes(i))await snap('review'+i);
 }
 assert.equal(await pos(),total);assert.equal(await p.locator('#verb').textContent(),'重新漫步');
 await p.locator('#go').click();await pause(520);assert((await pos())<2);await p.locator('#go').click();
 console.log('PASS 15 stops and replay');await p.close();
}
async function mobile(){
 const p=await open(true);
 const pause=ms=>p.waitForTimeout(ms);
 const shot=async n=>p.screenshot({path:n+'.png',scale:'css'});
 const origin=Number(await p.locator('#seek').inputValue());await shot('mobile');await p.locator('#sound').tap();await p.locator('#sound').tap();
 await p.locator('[data-mode="2"]').tap();await pause(960);assert.equal(await p.locator('[data-mode="2"]').getAttribute('aria-pressed'),'true');
 const cdp=await p.context().newCDPSession(p);
 const touch=async (type,x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const f=await p.locator('#forward').boundingBox();
 await touch('touchStart',f.x+14,f.y+16);await pause(950);await touch('touchEnd');await pause(120);assert((+await p.locator('#seek').inputValue())>origin+.8);
 await touch('touchStart',320,300);await touch('touchMove',120,310);await touch('touchEnd');await pause(650);
 console.log('Touch diag',await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__));
 assert(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.view[0]<-.34));
 await p.locator('#compass').tap();
 await p.locator('#location').tap();await shot('mobile-routes');
 await p.locator('#stops button').nth(5).tap();await pause(380);await shot('mobile-k11');assert.equal(await p.locator('#name').textContent(),'K11 MUSEA');
 await p.locator('#location').tap();await p.locator('#stops button').last().tap();assert.equal(await p.locator('#name').textContent(),'碼頭入口');
 await p.setViewportSize({width:844,height:390});await pause(500);await shot('landscape');
 console.log('PASS touch, sound, mode, move, drag, K11, last stop and landscape');
 await p.close();
}
try{if(process.argv[3]!=='mobile')await desktop();if(process.argv[3]!=='desktop')await mobile();
 assert.deepEqual(errors,[]);assert.deepEqual(web,[]);console.log('PASS file, 0 errors, 0 external requests');
}finally{if(errors.length)console.log(errors);await browser.close()}
