import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.argv[2]);
for(const [key,value] of new URLSearchParams('stop=1&lang=en&view=first&lite=1'))url.searchParams.set(key,value);
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[],files=new Set();
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{
  if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-40));
  if(r.url().includes('/guide/stop-'))files.add(r.url().split('/').pop());
 });
 await p.goto(url.href,{timeout:120000});
 await p.locator('#loading').waitFor({state:'hidden',timeout:90000});
 assert.equal(files.size,0);
 await p.locator('#voice').tap();
 for(let i=0;i<15;i++){
  if(i)await p.locator('#stops button').nth(i).evaluate(b=>b.click());
  await p.waitForFunction(i=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__.narration;
   return d.playing&&d.current===i&&d.line===0&&d.seconds>0;
  },i);
  const first=await p.locator('#captions').evaluate(e=>[e.dataset.stop,e.innerText]);
  assert.equal(+first[0],i+1);
  assert.match(first[1],/[a-z]/i);assert.match(first[1],/[一-龥]/);
  console.log('Playing',i+1,await p.locator('#name').innerText());
 }
 assert.equal(files.size,15);
 await p.locator('#stops button').nth(6).evaluate(b=>b.click());
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.narration.current===6);
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.narration.place===7);
 await p.keyboard.up('w');
 const queued=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.narration);
 assert.equal(queued.current,6,'too early to interrupt the bridge');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.narration.current===7&&window.__THREE_GAME_DIAGNOSTICS__.narration.playing);
 await p.locator('#cc').tap();
 assert.ok(await p.locator('#captions').isHidden());
 await p.waitForFunction(()=>!window.__THREE_GAME_DIAGNOSTICS__.narration.sub&&window.__THREE_GAME_DIAGNOSTICS__.narration.playing);
 assert.deepEqual(errors,[]);
 console.log('PASS all 15 audio streams with captions, short crossing queue, CC independent of speech');
}finally{await browser.close()}
