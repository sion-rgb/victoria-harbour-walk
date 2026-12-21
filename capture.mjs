import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const errors=[];
const browser=await chromium.launch({channel:'chrome',headless:true});
const p=await browser.newPage({offline:true,viewport:{width:1600,height:980}});
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
p.on('request',r=>{if(r.url().startsWith('http'))errors.push('Unexpected web request')});
try{
 await p.goto(pathToFileURL(process.argv[2]||'dist/Victoria-Harbour.html').href);
 await p.locator('#loading').waitFor({state:'hidden'});
 assert.equal(await p.locator('#name').textContent(),'天星碼頭');
 await p.screenshot({path:'Pier-V3.png'});
 await p.setViewportSize({width:1280,height:760});
 const places=[[5,'K11 MUSEA','VICTORIA DOCKSIDE'],[7,'香港麗晶酒店','REGENT HONG KONG'],[11,'香港文化中心','HONG KONG CULTURAL CENTRE'],[13,'天星碼頭','STAR FERRY PIER']];
 const images=[];
 for(const [i,n,en] of places){
   await p.locator('[data-place="'+i+'"]').click();
   await p.waitForTimeout(630);
   assert.equal(await p.locator('#name').textContent(),n);
   assert((await p.locator('#street').getAttribute('href')).includes('map_action=pano'));
   const style=await p.addStyleTag({content:'header,main,#vignette,#source,.touchstep{visibility:hidden!important}'});
   await p.screenshot({path:'site-'+i+'.png'});await style.evaluate(e=>e.remove());
   images.push('<section><img src="site-'+i+'.png"><div><small>'+en+'</small>'+n+'</div></section>');
 }
 await p.locator('#helpButton').click();await p.locator('summary').click();
 assert((await p.locator('#mapLink').getAttribute('href')).includes('oWFu9lcmqgsQ8FDOqps0nA'));
 assert.equal(await p.locator('#help a').count(),13);
 await p.keyboard.press('Escape');
 await p.locator('[data-mode="1"]').click();await p.locator('#location').click();await p.locator('#stops button').nth(12).click();
 await p.waitForTimeout(1200);await p.screenshot({path:'check-clock.png'});
 await p.close();
 const combined=await browser.newPage({viewport:{width:2566,height:1586}});
 const html='<!doctype html><html lang="zh-HK"><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#111b2a;color:white;font-family:Arial,Microsoft JhengHei,sans-serif}main{display:grid;gap:6px;grid-template-columns:1fr 1fr}section{position:relative}img{display:block;width:1280px;height:760px}div{font-size:35px;letter-spacing:.11em;font-weight:600;position:absolute;left:0;right:0;bottom:0;padding:130px 46px 36px;background:linear-gradient(transparent,rgba(9,18,31,.91))}small{display:block;font-size:15px;letter-spacing:.21em;color:#ffdc9c;margin-bottom:12px}footer{height:60px;display:flex;align-items:center;justify-content:space-between;padding:0 42px;color:#dddfdf;font-size:19px;letter-spacing:.045em}</style><main>'+images.join('')+'</main><footer><span>三維地圖 © 香港特別行政區政府地政總署 · 空間數據共享平台</span><span>Harbour panorama adapted from Hong Kong Island Panorama (1) · Prosperity Horizons · Wikimedia Commons · CC BY-SA 4.0</span></footer></html>';
 await writeFile('compare.html',html);
 await combined.goto(pathToFileURL('compare.html').href);
 await combined.screenshot({path:'Harbour-Views-V3.png'});
 await combined.setViewportSize({width:1283,height:793});
 await combined.addStyleTag({content:'body{width:2566px;zoom:.5}'});
 await combined.screenshot({path:'small-compare.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS V3 street links, four renders, route entry and source credits');
}finally{await browser.close()}

