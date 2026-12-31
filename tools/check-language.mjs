import {chromium} from 'playwright';
import assert from 'node:assert/strict';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage({viewport:{width:1366,height:838},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+r.url().slice(-36))});
 const url=process.argv[2]+'?lang=en&view=front&time=dusk&stop=9&v=language-test';
 await p.goto(url,{timeout:100000});await p.locator('#loading').waitFor({state:'hidden',timeout:85000});
 assert.equal(await p.locator('#name').innerText(),'Avenue of Stars');
 await p.locator('#location').click();let stops=await p.locator('#stops button').allInnerTexts();assert.equal(stops.length,15);
 assert.ok(stops.every(x=>!/[一-龥]/.test(x)));await p.locator('#stops button').nth(11).click();
 await p.locator('#kiss').click();await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.kiss===1);
 await p.locator('#language').click();assert.equal(await p.locator('#name').innerText(),'香港文化中心');
 await p.locator('#language').click();assert.equal(await p.locator('#name').innerText(),'Hong Kong Cultural Centre');
 assert.equal(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.kiss),1);
 const untranslated=await p.evaluate(()=>[...document.querySelectorAll('body *:not(script)')].filter(n=>!n.children.length&&/[\u4e00-\u9fff]/.test(n.innerText+n.title+n.getAttribute('aria-label'))&&n.id!=='language').map(x=>x.id+' '+x.innerText?.slice(0,12)));console.log('untranslated',untranslated);
 await p.locator('#hug').click();await p.locator('[data-view=first]').click();
 const probs=[];
 for(let [width,height] of [[1366,838],[1200,805],[1120,800],[890,780],[844,390],[768,975],[568,320],[430,932],[390,844],[360,740],[320,568]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(requestAnimationFrame));
  const a=await p.evaluate(()=>{
   const rect=t=>document.querySelector(t).getBoundingClientRect();
   const list=['header nav:last-child','#views','#moments','#tools','#controls .transport','#location','#language','.identity','#journeys','#forward'];
   const errors=[];for(let i=0;i<list.length;i++){
    const r=rect(list[i]);if(r.width&&(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5))errors.push(list[i]+':'+[r.left,r.right].map(Math.round));
    for(let j=0;j<i;j++){const q=rect(list[j]);if(i===6&&j===0)continue;if(Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1&&Math.min(r.right,q.right)-Math.max(r.left,q.left)>1)errors.push(list[i]+' x '+list[j])}
   }return errors;
  });
  if(a.length)probs.push([width,...a]);
 }
 console.log('overlap',JSON.stringify(probs),'errors',errors);assert.deepEqual(errors,[]);assert.deepEqual(untranslated,[]);assert.deepEqual(probs,[]);
 console.log('PASS',await p.title(),stops.length,'English and Chinese');
 }finally{await b.close()}
})();
