import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const url=new URL(process.argv[2]||pathToFileURL('./dist/Victoria-Harbour.html'));
const modes=['day','dusk','night'];
const hashes=await Promise.all(modes.map(async mode=>{
 const bytes=await readFile(new URL('../src/music/'+mode+'.mp3',import.meta.url));
 return createHash('sha256').update(bytes).digest('hex');
}));
assert.equal(new Set(hashes).size,3);

// Measure real samples after each volume control, without changing the app's output.
function observe(){
 const output=new Map(),voices=new Set(),clips=new WeakMap();
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const decode=BaseAudioContext.prototype.decodeAudioData;
 AudioNode.prototype.connect=function(dest,...args){
  if(dest===this.context.destination){
   const meter=this.context.createAnalyser();
   connect.call(this,meter);output.set(this,meter);
  }
  return connect.call(this,dest,...args);
 };
 BaseAudioContext.prototype.decodeAudioData=async function(bytes){
  const hash=crypto.subtle.digest('SHA-256',bytes);
  const buffer=await decode.call(this,bytes);
  clips.set(buffer,Array.from(new Uint8Array(await hash),n=>n.toString(16).padStart(2,'0')).join(''));
  return buffer;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  if(this.buffer.duration>30){
   voices.add(this);this.addEventListener('ended',()=>voices.delete(this));
  }
  return start.apply(this,args);
 };
 window.readMix=()=>{
  const data=new Float32Array(2048);
  const buses=Array.from(output,([bus,meter])=>{
   meter.getFloatTimeDomainData(data);
   return {gain:bus.gain.value,rms:Math.sqrt(data.reduce((sum,x)=>sum+x*x,0)/data.length),state:bus.context.state};
  });
  const songs=Array.from(voices,s=>({id:clips.get(s.buffer),duration:s.buffer.duration,loop:s.loop}));
  return {songs,buses};
 };
}
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
async function open(mobile){
 const page=await browser.newPage({offline:url.protocol==='file:',isMobile:mobile,hasTouch:mobile,
  viewport:mobile?{width:390,height:844}:{width:1366,height:768}});
 await page.addInitScript(observe);
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
 page.on('request',r=>{
  if(!/^https?:/.test(r.url()))return;
  const file=new URL(r.url());
  if(url.protocol==='file:'||file.origin!==url.origin||
     (r.resourceType()!=='document'&&!/\/(src|mobile)\//.test(file.pathname)))errors.push(r.url().slice(0,120));
 });
 const target=new URL(url);
 target.searchParams.set('time',mobile?'night':'day');
 const res=await page.goto(target.href,{timeout:120000});
 if(res)assert.equal(res.status(),200);
 await page.locator('#loading').waitFor({state:'hidden',timeout:60000});
 assert.equal((await page.evaluate(()=>readMix())).buses.length,0);
 return page;
}
async function playing(p,mode){
 await p.waitForFunction(id=>{
  const {songs,buses}=readMix();
  return songs.length===1&&songs[0].id===id&&buses[0]?.rms>0.00002;
 },hashes[mode],{timeout:15000});
 const {songs,buses}=await p.evaluate(()=>readMix());
 assert(songs[0].loop&&Math.abs(songs[0].duration-96)<.1);
 assert.equal(buses[0].state,'running');
 console.log('PASS',modes[mode],songs[0].duration.toFixed(3)+'s loop, output RMS',buses[0].rms.toFixed(5));
}
try{
 const p=await open(false);
 await p.locator('#go').click();await playing(p,0);
 await p.locator('#go').click();
 for(const i of [1,2]){
  await p.locator('[data-mode="'+i+'"]').click();
  await p.waitForFunction(()=>readMix().songs.length===2,null,{timeout:12000});
  await playing(p,i);
 }
 await p.locator('#sound').click();await p.locator('#mix').click();
 await p.locator('#music-volume').fill('32');
 await p.locator('#sound-volume').fill('68');
 await p.waitForFunction(()=>readMix().buses.every((b,i)=>Math.abs(b.gain-[.32,.34][i])<.001&&b.rms>.00002));
 await p.locator('#music-volume').press('ArrowRight');
 assert.equal(await p.locator('#music-volume').inputValue(),'33');
 await p.keyboard.press('Escape');assert(await p.locator('#mixer').isHidden());
 await p.locator('#music').click();
 await p.locator('[data-mode="0"]').click();
 await p.waitForFunction(()=>{const {songs,buses}=readMix();return !songs.length&&buses[0].rms===0&&buses[1].rms>.0001});
 await p.locator('#sound').click();
 await p.waitForFunction(()=>readMix().buses[0].state==='suspended');
 console.log('PASS overlapping transitions, separate levels, keyboard and mute');
 await p.evaluate(()=>{
  document.querySelector('#music').click();
  for(const i of [1,0,2,1])document.querySelector('[data-mode="'+i+'"]').click();
 });
 await playing(p,1);
 await p.evaluate(()=>{
  document.querySelector('[data-mode="2"]').click();
  document.querySelector('#music').click();
 });
 await p.waitForFunction(()=>!readMix().songs.length&&readMix().buses[0].state==='suspended');
 console.log('PASS last selection wins, mute during decode');
 await p.close();
 if(url.protocol==='file:'){
  const m=await open(true);
  await m.locator('#music').tap();await playing(m,2);
  await m.locator('#mix').tap();await m.locator('#sound').tap();
  await m.waitForFunction(()=>readMix().buses[1]?.rms>.0001);
  await m.locator('#sound').tap();
  await m.waitForFunction(()=>readMix().buses[1].rms===0&&readMix().buses[0].rms>.00002);
  for(const width of [320,375,390,768,1041,1181,1221]){
   await m.setViewportSize({width,height:800});
   assert(await m.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    return box('#mixer').left>=0&&box('#full').right<=innerWidth&&box('.identity').height<=55;
   }),'header at '+width);
  }
  console.log('PASS touch, direct night entry, waves off with music playing, header widths');
  await m.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(errors.length)console.log(errors);await browser.close()}
