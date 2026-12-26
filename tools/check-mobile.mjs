import {webkit,chromium} from 'playwright';
import assert from 'node:assert/strict';

// Serve the repository root over HTTP. This tests the web build, not the standalone file.
const url=new URL(process.argv[2]||'http://127.0.0.1:5277/victoria-harbour-walk/');
url.search='?v=aff77ed&view=front&stop=14&time=dusk';
const isChrome=process.argv.includes('--chrome');
const b=isChrome?await chromium.launch({channel:'chrome'}):await webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE});
const sizes=[],errors=[];
function instrument(){
 const stats=window.atlases={live:0,peak:0,pending:0,closed:0};
 const create=window.createImageBitmap;
 window.createImageBitmap=async function(...args){
  stats.pending++;
  try{
   const image=await create.apply(window,args),bytes=4*image.width*image.height;
   stats.live+=bytes;stats.peak=Math.max(stats.peak,stats.live);
   const close=image.close.bind(image);
   image.close=()=>{stats.live-=bytes;stats.closed++;close()};
   return image;
  }finally{stats.pending--}
 };
}
try{
 const page=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width:390,height:844}});
 page.setDefaultTimeout(60000);
 await page.addInitScript(instrument);
 const requests=[];
 page.on('response',r=>{if(!r.ok())errors.push([r.status(),r.url()])});
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('crash',()=>errors.push('Web process crashed'));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,225))});
 const ready=async profile=>{
   await page.locator('#loading').waitFor({state:'hidden'});
   const state=await page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__);
   assert.equal(state.profile,profile);
   assert.equal(state.perspective,'front');assert.equal(state.mode,1);
   assert.equal(state.models,189);assert.equal(state.party.length,2);
   assert.equal(await page.locator('#name').textContent(),'天星碼頭');
   assert.ok(state.renderer.dpr<=1.3);
   const graphics=await page.evaluate(()=>window.atlases.live);
   console.log(profile,(graphics/1048576).toFixed(1),'MiB of decoded map pixels at pier');
   assert.ok(graphics<(profile==='lite'?24:90)*1048576);
   return state;
 };
 const response=await page.goto(url.href,{timeout:120000});
 assert.equal(response.status(),200);
 const start=await ready('mobile');
 assert.ok(requests.every(q=>new URL(q).origin===url.origin&&!/\.mp3|\.hdr|\.geo|\.jpg/.test(q)));
 console.log('initial requests',requests.length);
 await page.locator('#go').tap();
 await page.waitForFunction(s=>window.__THREE_GAME_DIAGNOSTICS__.walk>s+.65,start.walk);
 await page.locator('#go').tap();
 const audio=await page.evaluate(()=>[typeof AudioContext,document.getElementById('music').getAttribute('aria-pressed'),document.getElementById('soundError').textContent]);
 if(audio[0]!=='undefined'){
   assert.ok(requests.some(q=>q.endsWith('dusk.mp3')));
   assert.equal(audio[1],'true');assert.equal(audio[2],'');
   console.log('PASS deferred dusk request');
 }else{
   assert.ok(audio[1]==='false'&&audio[2].length>0);
   console.log('No AudioContext in this browser build, verified non-blocking error');
 }
 await page.setViewportSize({width:844,height:390});
 await page.locator('[data-view=pair]').tap();
 await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.perspective==='pair');
 await page.setViewportSize({width:390,height:844});
 for(const i of [...Array(15).keys(),0,5,8,13]){
   await page.locator('#stops button').nth(i).evaluate(el=>el.click());
   await page.waitForFunction(()=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__;
     return d.party.length===2&&Math.abs(d.walk-Number(document.querySelector('#seek').value))<.08;
   });
   const {live}=await page.evaluate(()=>window.atlases);sizes.push(Math.round(live/1048576));
 }
 await page.waitForTimeout(1400);
 const {live,peak,closed}=await page.evaluate(()=>window.atlases);
 console.log('15 stops + revisits',sizes.join('/'),'MiB, closed',closed,'peak',Math.round(peak/1048576),'return',Math.round(live/1048576));
 assert.ok(closed>0&&peak<110*1048576&&live<90*1048576);
 await page.locator('[data-view=front]').tap();
 await page.locator('[data-mode="2"]').tap();
 await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.mode===2);
 // Deliberately interrupt drawing to exercise manual recovery without a reload loop.
 await page.evaluate(()=>document.getElementById('world').dispatchEvent(new Event('webglcontextlost')));
 await page.locator('#retry').tap();
 await page.waitForURL(/lite=1/);
 await ready('lite');
 await page.locator('#go').tap();
 await page.waitForFunction(s=>window.__THREE_GAME_DIAGNOSTICS__.walk>s+.4,start.walk);
 assert.deepEqual(errors,[]);
 console.log('PASS',isChrome?'Chromium':'WebKit','mobile link, movement, rotation, stops, recovery');
}finally{await b.close()}
