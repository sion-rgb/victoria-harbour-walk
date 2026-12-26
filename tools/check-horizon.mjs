import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Measure horizontal detail across the skyline, where a repeated edge texel
// would leave only smooth sky or stripes. Avoid boats, water and the toolbar.
const browser=await chromium.launch({channel:'chrome'});
try {
 const p=await browser.newPage({offline:true,viewport:{width:952,height:542},reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(process.argv[2]||'dist/Victoria-Harbour.html').href+'?view=first');
 await p.locator('#loading').waitFor({state:'hidden'});
 const missing=[];
 for(const [stop,mode,yaw,pitch] of [[0,0,2.30,.04],[0,1,2.30,.04],[8,2,2.07,.035]]){
   await p.locator('[data-mode="'+mode+'"]').click();
   const last=await p.locator('#stops button').nth(stop).evaluate(el=>{
     el.click();
     return window.__THREE_GAME_DIAGNOSTICS__.clock;
   });
   await p.waitForFunction(([m,last])=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__;
     return d.mode===m && d.clock!==last && Math.abs(d.walk-Number(document.querySelector('#seek').value))<.1;
   },[mode,last]);
   const [a,b]=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.view);
   const scale=542/1.67;
   await p.mouse.move(60,230);
   await p.mouse.down();
   await p.mouse.move(60+(yaw-a)*scale,230+(pitch-b)*scale);
   await p.mouse.up();
   await p.waitForFunction(([y,t])=>{
     const [a,b]=window.__THREE_GAME_DIAGNOSTICS__.view;
     return Math.abs(a-y)<.01 && Math.abs(b-t)<.01;
   },[yaw,pitch],{timeout:5000});
   const clip={x:stop===0?210:410,y:260,width:124,height:25};
   const png=await p.screenshot({clip});
   const score=await p.evaluate(async data=>{
     const image=new Image();
     image.src='data:image/png;base64,'+data;
     await image.decode();
     const c=document.createElement('canvas');
     const ctx=c.getContext('2d');
     ctx.drawImage(image,0,0);
     const {width:w,height:h}=image;
     const pixels=ctx.getImageData(0,0,w,h).data;
     let edges=0;
     for(let y=0;y<h;y++)for(let x=3;x<w;x++){
       const i=(y*w+x)*4;
       if(Math.abs(pixels[i+1]-pixels[i+1-3*4])>=6)edges++;
     }
     return edges/((w-3)*h);
   },png.toString('base64'));
   console.log('stop',stop,'mode',mode,'horizon edge fraction',score.toFixed(3));
   if(score<.04)missing.push({stop,mode});
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[],'Blank or horizontally stretched skyline');
} finally {
 await browser.close();
}
