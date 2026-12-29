import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';

// Pass the URL of a served --site build. Use --webkit for mobile layout and touch.
const base=new URL(process.argv[2]||'http://127.0.0.1:5277/victoria-harbour-walk/');
const phone=process.argv.includes('--webkit'),errors=[];
const browser=phone?await webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE}):await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?3:1,
   viewport:phone?{width:390,height:844}:{width:1320,height:804}});
 // Desktop Chrome can still report the test machine's physical touchscreen.
 if(!phone)await page.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>0}));
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
 page.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())});
 const state=()=>page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__);
 const wait=async (couple,perspective='front')=>{
  await page.waitForFunction(([n,v])=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__;
   return d?.couple===n&&d.perspective===v&&d.party.length===(v==='first'?0:2);
  },[couple,perspective]);
  assert.equal(await page.locator('#coupleNumber').innerText(),couple+'/2');
  const url=new URL(page.url());
  assert.equal(url.searchParams.get('couple'),couple===2?'2':null);
  for(const k of ['v','time','view','stop'])assert.equal(url.searchParams.get(k),base.searchParams.get(k));
  return state();
 };
 const open=async n=>{
   if(n===2)base.searchParams.set('couple','2');
   await page.goto(base.href,{timeout:120000});
   await page.locator('#loading').waitFor({state:'hidden'});
   return wait(n);
 };
 const tap=async selector=>phone?page.locator(selector).tap():page.locator(selector).click();
 const swap=async (n,view='front',key=false)=>{
   if(key)await page.keyboard.press('c');else await tap('#couple');
   return wait(n,view);
 };
 base.search='?v=36503ad&view=front&stop=9&time=dusk';
 const first=await open(1);
 assert.equal(first.profile,phone?'mobile':'desktop');
 assert.equal(first.mode,1);
 assert.equal(await page.locator('#name').textContent(),'星光大道');
 assert.equal(first.models,189);
 const second=await swap(2);
 assert.equal(second.walk,first.walk);
 assert.equal(second.mode,first.mode);
 assert.ok(second.point.every((x,i)=>Math.abs(x-first.point[i])<1e-6),'camera moved');
 assert.notDeepEqual(second.party,first.party);
 console.log(first.profile,'PASS old link, same stopped camera and location, distinct characters');
 const series=[];
 for(let i=0;i<4;i++){
   await swap(1,'front',!phone);
   const d=await swap(2);
   series.push([d.renderer.geometries,d.renderer.textures,d.renderer.programs]);
 }
 console.log('Resources after each round trip',JSON.stringify(series));
 // Nearby landmark textures can finish loading during the first exchange.
 for(const [i,x] of series.at(-1).entries())assert.ok(x<=series[1][i]+1,'growing resource count '+i);
 await tap('[data-view=first]');await wait(2,'first');
 const hidden=await swap(1,'first');
 assert.equal(hidden.walk,first.walk);
 await tap('[data-view=pair]');await wait(1,'pair');
 await tap('[data-mode="2"]');
 await tap('#go');
 await page.waitForFunction(s=>window.__THREE_GAME_DIAGNOSTICS__.walk>s+.55,first.walk);
 const sound=()=>page.evaluate(()=>({
    available:typeof AudioContext!=='undefined',
    pressed:document.querySelector('#music').getAttribute('aria-pressed'),
    error:document.querySelector('#soundError').textContent
 }));
 const music=await sound();
 const before=await state(),moving=await swap(2,'pair');
 assert.ok(moving.walk>before.walk&&moving.stride>.7);
 assert.equal(moving.mode,2);
 assert.deepEqual(await sound(),music);
 if(music.available)assert.ok(music.pressed==='true'&&!music.error);
 else assert.ok(music.pressed==='false'&&music.error);
 await tap('#go');
 console.log('PASS swap while hidden and walking, night,',music.available?'music on':'no AudioContext, non-blocking fallback');
 const direct=await open(2);
 assert.equal(direct.walk,first.walk);
 assert.equal(direct.mode,1);
 for(const [width,height] of [[320,568],[844,390]]){
   await page.setViewportSize({width,height});
   const box=await page.locator('#couple').boundingBox();
   assert.ok(box.x>0&&box.x+box.width<=width,'button fits '+width);
   await swap(1);await swap(2);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS direct second link, small portrait and landscape, no page errors');
}finally{await browser.close()}
