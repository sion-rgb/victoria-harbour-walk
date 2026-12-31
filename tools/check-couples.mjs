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
 const track=()=>page.locator('#trackName').textContent();
 const duskTrack=await track();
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
 // The two hand choices are independent. Waiting for the final pose also
 // catches regressions in the release/reach animation on slower devices.
 const action=async (id,key)=>phone?tap('#'+id):page.keyboard.press(key);
 const settled=async (grip,hug,fireworks)=>{
   await page.waitForFunction(([grip,hug,fireworks])=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__;
     return d.grip===grip&&d.hug===hug&&d.fireworks===fireworks;
   },[grip,hug,fireworks]);
   const d=await state();
   for(const [id,active] of [['hands',!!grip],['hug',!!hug],['fireworks',fireworks]]){
     assert.equal(await page.locator('#'+id).getAttribute('aria-pressed'),String(active),id);
   }
   const q=new URL(page.url()).searchParams;
   assert.equal(q.get('hands'),d.holding?null:'0');
   assert.equal(q.get('fireworks'),fireworks?'1':null);
   assert.equal(q.get('hug'),hug?'1':null);
   return d;
 };
 assert.equal(first.grip,1);assert.equal(second.grip,1);
 await swap(1);await action('hands','h');await settled(0,0,false);
 await swap(2);await settled(1,0,false);
 await tap('#hands');await settled(0,0,false);
 await swap(1);await settled(0,0,false);
 await tap('#hands');await settled(1,0,false);
 await action('hug','b');
 const close=await settled(0,1,false);
 assert.equal(close.walk,first.walk);
 const distance=([a,b])=>Math.hypot(a.hip[0]-b.hip[0],a.hip[2]-b.hip[2]);
 assert.ok(Math.abs(distance(close.party)-.21)<.01&&distance(first.party)>.6);
 const checkKiss=async on=>{
   await page.waitForFunction(on=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__;
     return d.kissing===on&&d.kiss===Number(on)&&d.hug===1;
   },on);
   assert.equal(new URL(page.url()).searchParams.get('kiss'),on?'1':null);
   assert.equal(await page.locator('#kiss').getAttribute('aria-pressed'),String(on));
 };
 await action('kiss','k');await checkKiss(true);
 await action('fireworks','f');
 const show=await settled(0,1,true);
 assert.equal(show.mode,2);assert.equal(show.walk,first.walk);
 const nightTrack=await track();
 assert.notEqual(nightTrack,duskTrack);
 assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false');
 assert.ok(await page.locator('#mixer').isHidden());
 await swap(2);
 const other=await settled(0,1,true);
 assert.ok(Math.abs(distance(other.party)-.21)<.01&&!other.holding);
 await checkKiss(true);
 await tap('#kiss');await checkKiss(false);
 await tap('#hug');await settled(0,0,true);
 await tap('#hands');await settled(1,0,true);
 await tap('#fireworks');
 const back=await settled(1,0,false);
 assert.equal(back.mode,first.mode);assert.equal(back.walk,first.walk);
 assert.deepEqual(back.view,first.view);assert.equal(await track(),duskTrack);
 console.log('PASS free hands, grip, independent choices, both embraces and kisses, show and return');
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
 assert.ok(await page.locator('#couple').isHidden());
 const hidden=await swap(1,'first',true);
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
 await tap('#fireworks');
 await page.waitForFunction(s=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__;
   return d.walk>s+.4&&d.fireworks&&d.stride>.7;
 },moving.walk);
 await tap('#fireworks');
 await tap('#hug');
 const pause=await settled(0,1,false);
 await tap('#fireworks');await settled(0,1,true);
 await tap('#fireworks');
 assert.equal((await settled(0,1,false)).walk,pause.walk);
 await tap('#hug');
 await page.waitForFunction(s=>window.__THREE_GAME_DIAGNOSTICS__.walk>s+.25,pause.walk);
 assert.equal((await state()).hug,0);
 await tap('#go');
 console.log('PASS automatic pause and resume after releasing both actions');
 console.log('PASS swap while hidden and walking, night,',music.available?'music on':'no AudioContext, non-blocking fallback');
 const direct=await open(2);
 assert.equal(direct.walk,first.walk);
 assert.equal(direct.mode,1);
 for(const [width,height] of [[320,568],[568,320],[844,390]]){
   await page.setViewportSize({width,height});
   const box=await page.locator('#couple').boundingBox();
   assert.ok(box.x>0&&box.x+box.width<=width,'button fits '+width);
   const clear=await page.evaluate(()=>{
     const r=document.querySelector('#moments').getBoundingClientRect();
     return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
       ['#views','#location','#go','#forward'].every(id=>{
         const b=document.querySelector(id).getBoundingClientRect();
         return r.right<=b.left||r.left>=b.right||r.bottom<=b.top||r.top>=b.bottom;
       });
   });
   assert.ok(clear,'controls overlap at '+width);
   await swap(1);await swap(2);
 }
 base.search='?v=44&view=front&stop=14&time=day&hands=0&kiss=1&fireworks=1';
 await open(2);
 assert.equal((await settled(0,1,true)).mode,2);
 await checkKiss(true);
 assert.equal(await page.locator('#name').textContent(),'天星碼頭');
 assert.equal(await track(),nightTrack);
 await tap('#fireworks');await tap('#hug');
 const pier=await settled(0,0,false);
 assert.equal(pier.mode,0);
 assert.equal(await page.locator('#name').textContent(),'天星碼頭');
 assert.deepEqual(errors,[]);
 console.log('PASS direct second link, small portrait and landscape, no page errors');
}finally{await browser.close()}
