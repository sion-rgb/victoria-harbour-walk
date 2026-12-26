import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const file=process.argv[2]||'dist/Victoria-Harbour.html';
const url=file.startsWith('https://')?new URL(file):pathToFileURL(file);
url.searchParams.set('view','first'); // Land-only analysis uses the landmark camera.
url.searchParams.set('time','night');
url.searchParams.set('stop','1');
const b=await chromium.launch({channel:'chrome'});
try {
 const p=await b.newPage({viewport:{width:1024,height:608},offline:url.protocol==='file:',reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,400))});
 const response=await p.goto(url.href,{timeout:100000});
 assert.equal(response.status(),200);
 await p.locator('#loading').waitFor({state:'hidden',timeout:45000});
 assert.equal(await p.locator('#name').textContent(),'尖東海旁');
 assert.equal(await p.locator('[data-mode="2"]').getAttribute('aria-pressed'),'true');
 console.log(await p.title(),response.status(),url.protocol,await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.models));
 await p.screenshot({path:'night-east.png'});
 await p.addStyleTag({content:'body>*:not(canvas){visibility:hidden!important}'});

 // Use land-only regions: water, boats, the sky, and the UI cannot satisfy these checks.
 async function sample(stop,clip,title){
   await p.locator('#stops button').nth(stop).evaluate(el=>el.click());
   await p.waitForFunction(()=>Math.abs(window.__THREE_GAME_DIAGNOSTICS__.walk-Number(document.querySelector('#seek').value))<.1);
   await p.waitForTimeout(420);
   await p.screenshot({path:'night-'+title+'.png'});
   const a=await p.screenshot({clip});
   const clock=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.clock);
   await p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.clock>t+.41,clock);
   const c=await p.screenshot({clip});
   const fraction=await p.evaluate(async images=>{
     const read=async encoded=>{
       const im=new Image();im.src='data:image/png;base64,'+encoded;await im.decode();
       const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
       const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);
       return ctx.getImageData(0,0,im.width,im.height).data;
     };
     const [first,last]=await Promise.all(images.map(read));
     let diff=0;
     for(let i=0;i<first.length;i+=4)if(Math.abs(first[i+1]-last[i+1])>16)diff++;
     return diff*4/first.length;
   },[a.toString('base64'),c.toString('base64')]);
   console.log(title,'changed pixels',fraction.toFixed(5));
   assert(fraction>.0006,title+' looks static');
 }
 await sample(3,{x:180,y:436,width:635,height:115},'traffic');
 await sample(8,{x:385,y:287,width:255,height:149},'walkers');
 await p.locator('[data-mode="0"]').evaluate(el=>el.click());
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.mode===0);
 await p.locator('[data-mode="2"]').evaluate(el=>el.click());
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.mode===2);
 assert.deepEqual(errors,[]);
 console.log('PASS night link, vehicle and pedestrian motion, time switching, no browser errors');
}finally{await b.close()}
