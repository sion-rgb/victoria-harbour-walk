import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
const base=process.argv[2],folder=process.env.PREVIEW_DIR,phone=process.argv.includes('--phone');
try{
 const p=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1366,height:820},reducedMotion:'reduce',acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
 if(!phone)await p.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>0}));
 p.setDefaultTimeout(34000);
 const errors=[],canto=new Set();
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url().slice(-52));if(r.url().includes('/guide/hk-'))canto.add(r.url().split('/').at(-1))});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
 const state=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__);
 const press=async q=>phone?p.locator(q).tap():p.locator(q).click();
 const snap=async name=>{if(folder)await p.screenshot({path:folder+'/'+(phone?'hand':'wide')+'-'+name+'.png'})};
 await p.goto(base+'?stop=14&time=dusk&view=pair',{timeout:90000});
 await p.locator('#loading').waitFor({state:'hidden',timeout:90000});
 await snap('start');
 await press('#openMap');await snap('map');
 await press('[data-voice="yue"]');await press('[data-sub="zh"]');await press('[data-play]');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.narration.playing);
 assert.ok(await p.locator('#captionEN').isHidden());
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.narration.line===1);
 assert.match(await p.locator('#captionZH').innerText(),/小輪/);
 await press('#openMap');await press('[data-sub=en]');await press('#book [data-start=tour]');
 assert.ok(await p.locator('#moments #hug').isHidden());
 await p.locator('#captionEN').waitFor();assert.ok(await p.locator('#captionZH').isHidden());
 await press('#openMap');await press('[data-share]');
 const shared=new URL(await p.evaluate(()=>navigator.clipboard.readText()));
 for(const [key,val] of Object.entries({stop:'14',view:'first',time:'dusk',cc:'en',voice:'yue'}))assert.equal(shared.searchParams.get(key),val);
 assert.ok(shared.searchParams.has('yaw')&&shared.searchParams.has('pitch'));
 await press('#book [data-east]');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.walk===0);
 await press('#openMap');await press('#book [data-start=romance]');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.perspective==='pair');
 await press('#openMap');await press('#book [data-start=explore]');
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.free);
 console.log('PASS all entrances, Cantonese cues, caption languages, share parameters');
 for(let i=0;i<15;i++){
   await p.locator('#stops button').nth(i).evaluate(b=>b.click());
   await p.waitForFunction(i=>{const n=window.__THREE_GAME_DIAGNOSTICS__.narration;return n.current===i&&n.playing},i);
 }
 assert.equal(canto.size,15);
 await press('#voice');
 await press('#openMap');
 assert.equal(await p.locator('#mini g.done').count(),15);
 for(const tier of ['eco','standard','high']){
  await press('[data-quality='+tier+']');await p.waitForFunction(tier=>window.__THREE_GAME_DIAGNOSTICS__.quality===tier,tier);
 }
 await press('[data-close]');
 await p.waitForFunction(()=>{const s=window.__THREE_GAME_DIAGNOSTICS__.stream;return !s.waiting&&!s.active});
 const stream=(await state()).stream;
 console.log('PASS all 15 Cantonese guides, visited stations and three quality tiers',stream);
 assert.ok(stream.evicted>0);assert.equal(stream.errors,0);
 await press('#cameraEntry');
 await p.locator('#tilt').fill('3');await p.locator('#lens').fill('64');await p.locator('#ev').fill('3');
 await p.locator('#light5').selectOption('0');
 for(const [aspect,n] of [['16:9',0],['9:16',1],['1:1',2]]){
  await p.locator('#aspect5').selectOption(aspect);await p.waitForTimeout(470);
  if(!n)await snap('camera');
  const [dl]=await Promise.all([p.waitForEvent('download'),press('#shutter')]);
  const img=sharp(readFileSync(await dl.path()));
  const {width,height}=await img.metadata(),{channels}=await img.stats();
  assert.ok(channels[1].stdev>8&&Math.abs(width/height-[16/9,9/16,1][n])<.002);
  if(folder)await img.resize({width:540,height:500,fit:'inside'}).png().toFile(folder+'/capture-'+(phone?'phone':'pc')+n+'.png');
  console.log('PASS photo',aspect,width,height);
 }
 await press('#clean');assert.ok(await p.locator('#exposure').isHidden());
 await p.mouse.click(160,175);await press('#photoExit');
 await p.waitForFunction(()=>!window.__THREE_GAME_DIAGNOSTICS__.photo);
 await press('#language');await press('#openMap');await snap('en');await press('[data-close]');
 assert.deepEqual(errors,[]);
 console.log('PASS hide, restore and localised panel');
}catch(e){console.error(String(e).slice(-680));throw e}finally{await browser.close()}
