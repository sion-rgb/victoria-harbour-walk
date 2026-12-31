import {fieldBook} from './fieldbook.js';
import {photoMode} from './camera.js';
import {quality,preset,adapt} from './quality.js';
import {explore,joystick} from './explore.js';
import {audioGuide} from './narrator.js';
import {landmarks,tr} from './language.js';
import * as T from 'three';
import {survey,cull,clipSurvey} from './survey.js';
import {point,trip,length,framingAt} from './route.js';
import {texture} from './kit.js';
import {compact,lite,markBoot} from './assets.js';
import {makeWater,makeSky,panoramas} from './atmosphere.js';
import {worldMaterial,surfaces} from './shading.js';

import {sunShadows} from './sun.js';
import {promenadeLights} from './lamps.js';
import {reflectingPools} from './pools.js';
import {architecture} from './architecture.js';
import {quayside} from './quayside.js';
import {avenue} from './avenue.js';
import {traffic} from './boats.js';
import {prepareFeatures} from './expressions.js';
import {companions} from './companions.js';
import {visitors} from './visitors.js';
import {roadTraffic} from './traffic.js';
import {groundSampler} from './ground.js';
import {leafTexture} from './quay.js';
import {harbourShow,shelteredView} from './fireworks.js';
import {harbourAudio} from './audio.js';

const $=id=>document.getElementById(id), canvas=$('world'),clamp=T.MathUtils.clamp;
const modeButtons=[...document.querySelectorAll('[data-mode]')];
const metres=p=>p;
// The eastern seawall turns from south-east towards south at Dockside.
function seaward(p){
 const dock=1-T.MathUtils.smoothstep(Math.abs(p.z-1082),13,46);
 const regent=1-T.MathUtils.smoothstep(Math.abs(p.z-1036),1.2,10);
 return Math.PI/2+.8*T.MathUtils.smoothstep(p.z,1057,1242)-.82*dock+.7*regent;
}
const angles=[...document.querySelectorAll('[data-view]')];
function framing(){
 if(roam){
  if(fireworks)return [seaward(roam.p),view==='first'?.17:0];
  return [roam.heading+(view==='front'?0:Math.PI),0];
 }
 if(fireworks)return view==='first'?[seaward(point(s)),.17]:[view==='front'?Math.PI:0,0];
 if(view==='first')return framingAt(s,camera.aspect);
 if(view==='front')return [Math.PI,0];
 const pier=1-T.MathUtils.smoothstep(Math.abs(s-trip[13][2]),2,17);
 const entrance=T.MathUtils.smoothstep(s,length-11,length-2);
 return [.26+.36*pier+.67*entrance,0];
}
const views={0:['YbAlb5JxVBGJ49JHeiXsRA',231.2,7.7],1:['YbAlb5JxVBGJ49JHeiXsRA',288.35,9],2:['YbAlb5JxVBGJ49JHeiXsRA',250.44,8.9],4:['YbAlb5JxVBGJ49JHeiXsRA',217,13],5:['v0zPDrU7pSVq7ycguxMN6w',332.55,22.81],6:['03kX44eqEJmsRsLc-VnegA',14.11,15.5],7:['03kX44eqEJmsRsLc-VnegA',315.29,25.52],8:['PmEV5-A_oaTdT_o6c-CQAw',273.71,-2.38],11:['i8LesrxlA4XmzksdB4cTwA',16.08,7.02],12:['oWFu9lcmqgsQ8FDOqps0nA',332.7,3.47],13:['oWFu9lcmqgsQ8FDOqps0nA',283,-4]};
let guided=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const scene=new T.Scene(),skyline=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.053,8000);
scene.add(skyline);
const uniforms={shellLight:{value:new T.Vector3()},vehicles:{value:Array.from({length:8},()=>new T.Vector4())},day:{value:1},night:{value:0},clock:{value:0},noiseMap:{value:texture()},leaves:{value:leafTexture()}};
const params=new URLSearchParams(location.search);
let view=angles.find(b=>b.dataset.view===params.get('view'))?.dataset.view||'pair';
let couple=params.get('couple')==='2'?2:1;
const hold=[false,true,true];
hold[couple]=params.get('hands')!=='0';
let hugging=false,kissing=false,fireworks=false,returnSpot=null,resumeAfter=false;
let pair,following=null,cameraCut=true;
const firstStop=trip[Number(params.get('stop'))-1]||trip[13];
let mode=Math.max(0,['day','dusk','night'].indexOf(params.get('time')));
uniforms.day.value=Number(mode===0);
uniforms.night.value=Number(mode===2);
let s=firstStop[2],auto=false,time=0,manual=0,pace=0,look=0,pitch=0,targetLook=0,targetPitch=0;
let chap=-1,drag=null,walkButton=null,keys=new Set(),seek=0,prev=0,prevView='',last=0,tick=0;
const enterSoundscape=harbourAudio(mode);
const guide=audioGuide(enterSoundscape.duck,showNote,()=>chap);
let roam=null,photo,guideBook;
const stick=joystick($('stick'),()=>{finishMoments();toggleStops(false);start()});
function describeWalk(){
 const active=!!roam;
 document.body.classList.toggle('roaming',active);
 $('roamStatus').hidden=!active;
 $('free').setAttribute('aria-pressed',String(active));
 $('freeText').textContent=active?tr('返回導覽','Guided walk'):tr('自由行走','Free walk');
 $('free').title=$('freeText').textContent+' (G)';
 if(active)status();
}
function status(){
 const label=roam.returning?tr('返回導覽中…','Rejoining the path…'):roam.blocked?tr('前面有阻擋，試試轉向','Blocked · turn or step aside'):
   roam.cell.stairs?tr('樓梯 · 慢行','Stairs · slow steps'):tr('搖桿 / WASD 移動','Joystick / WASD');
 const el=$('roamStatus').firstElementChild;
 if(el.textContent!==label)el.textContent=label;
}
function leaveWalk(){
 s=roam.goal??roam.s;
 roam=null;stopMotion();describeWalk();syncActions();updateRoute();home(true);
}
function toggleWalk(){
 finishMoments();stopMotion();playState(false);toggleStops(false);start();
 if(roam){
  if(roam.returning){leaveWalk();return}
  roam.back();status();return;
 }
 roam=explore(s,following?.heading);
 if(!roam){showNote(tr('請先移到附近的平坦步道','Move to the path nearby first'));return}
 describeWalk();syncActions();guided=false;
 if(view==='first')cameraCut=true;
 else{look=targetLook=following?.angle??framing()[0];cameraCut=true}
}
function stepFree(dt){
 const key=k=>Number(keys.has(k));
 const forward=stick.y+key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown');
 const side=stick.x+key('KeyD')-key('KeyA');
 if((forward||side)&&hugging)finishMoments();
 if(following?.hug>0){roam.step=0;pace=0;return}
 roam.move(dt,forward,side,look);
 pace=dt>0?roam.step/dt:0;
 s=roam.s;status();updateRoute();
 if(roam.done)leaveWalk();
}
const play=$('go'),dialog=$('help'),stops=$('stops'),spot=$('location'),range=$('seek');

function icon(el,id){el.querySelector('use').setAttribute('href','#'+id)}
function label(el,t){el.setAttribute('aria-label',t);el.title=t}
function start(){ $('hint').style.opacity='0' }
function toggleStops(val){
  stops.hidden=!val;document.body.classList.toggle('picking',val);
  if(val&&roam)stopMotion();
  if(val&&stops.children[chap])stops.children[chap].scrollIntoView({block:'nearest'});
  spot.setAttribute('aria-expanded',String(val));
}
function playState(state){
 auto=state&&s<length;
 const end=s>=length;
 const name=end?tr('重新漫步','Restart'):auto?tr('暫停漫步','Pause'):tr('自動漫步','Auto walk');
 if($('verb').textContent!==name){
  $('verb').textContent=name;
  icon(play,end?'replay':auto?'pause':'play');play.setAttribute('aria-label',name);
 }
}
const stopName=i=>tr(trip[i][0],landmarks[i]);
function updateRoute(jump=''){
 const local=trip.reduce((best,pt,i)=>Math.abs(pt[2]-s)<Math.abs(trip[best][2]-s)?i:best,0);
 if(chap!==local){
   for(const button of document.querySelectorAll('[data-place]'))button.setAttribute('aria-current',String(+button.dataset.place===local));
   chap=local;$('name').textContent=stopName(chap);
   $('district').textContent=tr(trip[chap][1],'STOP '+String(chap+1).padStart(2,'0')+' / 15');
   $('mapLink').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(chap===0?'香港尖東海旁 尖沙咀四號碼頭':'香港 尖沙咀 '+trip[chap===14?13:chap][0]);
   let sv=views[chap];
   if(sv)$('mapLink').href='https://www.google.com/maps/@?api=1&map_action=pano&pano='+sv[0]+'&heading='+sv[1]+'&pitch='+sv[2]+'&fov=75';
   $('street').href=$('mapLink').href;
   label($('street'),(sv?tr('在 Google 街景對照','Street View · '):tr('在 Google 地圖查看','Google Maps · '))+stopName(chap));
   $('streetText').textContent=sv?tr('對照街景','Street View'):tr('查看地圖','Map');
   $('mapLink').textContent=tr('在 Google 地圖查看','Google Maps · ')+stopName(chap);
   Array.from(stops.children).forEach((e,j)=>e.setAttribute('aria-current',String(j===chap)));
 }
 if(jump||Math.abs(s-trip[local][2])<=Math.min(9,local>0?(trip[local][2]-trip[local-1][2])*.43:9)){
   guideBook?.visit(local);guide.setPlace(local,jump);
 }
 $('rail').style.setProperty('--pct',(s/length*100)+'%');
 range.value=s;range.setAttribute('aria-valuetext',Math.round(metres(s))+tr(' 米',' metres'));
 $('metres').textContent=Math.round(metres(s));
 if(s>=length||prev>=length)playState(auto);
 prev=s;
}
function goTo(next,reset=false) {
  if(roam){roam=null;describeWalk();stopMotion();syncActions();reset=true}
  finishMoments();start();seek=pace=0;s=clamp(next,0,length);
  playState(false);if(reset)home(true);updateRoute(reset?'select':'seek');
}
function togglePlay(){
 if(roam){if(!roam.returning)toggleWalk();return}
 finishMoments();start();if(s>=length){goTo(0,true);}
 pace=0;seek=0;playState(!auto);
 if(auto)enterSoundscape(mode);
}
function home(snap=false){
 guided=true;[targetLook,targetPitch]=framing();
 const delta=look-targetLook;
 look=targetLook+Math.atan2(Math.sin(delta),Math.cos(delta));
 if(snap===true){look=targetLook;pitch=targetPitch;cameraCut=true}
 start();
}
function project(){
 const aspect=camera.aspect;
 camera.fov=view==='first'?clamp(60+Math.max(0,1.4-aspect)*17,55,79):58+Math.max(0,1-aspect)*5;
 camera.updateProjectionMatrix();
}
let noteTimer;
function describeCouple(){
 $('coupleNumber').textContent=couple+'/2';
 label($('couple'),tr('換情侶，現時第 '+couple+' 對，切換至第 '+(3-couple)+' 對 (C)','Couple '+couple+', switch to couple '+(3-couple)+' (C)'));
}
function describeActions(){
 const held=hold[couple]&&!hugging&&!roam?.cell.stairs;
 $('hands').setAttribute('aria-pressed',String(held));
 $('hands').title=held?tr('放手，並肩漫步 (H)','Let go of hands (H)'):tr('拖手同行 (H)','Hold hands (H)');
 $('hug').setAttribute('aria-pressed',String(hugging));
 $('kiss').setAttribute('aria-pressed',String(kissing));
 $('kiss').title=kissing?tr('回到擁抱 (K)','Return to a hug (K)'):tr('擁抱接吻 (K)','Kiss while hugging (K)');
 $('fireworks').setAttribute('aria-pressed',String(fireworks));
}
function showNote(message){
 clearTimeout(noteTimer);
 const note=$('coupleNote');
 note.textContent=message;note.hidden=false;
 noteTimer=setTimeout(()=>{note.hidden=true},view==='first'?2800:1500);
}
function syncActions(){
 describeActions();start();
 if(!location.protocol.startsWith('http'))return;
 const url=new URL(location.href);
 for(const [key,value] of [['walk',roam?'free':''],['couple',couple===2?'2':''],['hands',hold[couple]?'':'0'],
      ['hug',hugging?'1':''],['kiss',kissing?'1':''],['fireworks',fireworks?'1':'']]){
  if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
 }
 try{history.replaceState(history.state,'',url)}catch{/* Embedded browsers can disallow URL changes. */}
}
function swapCouple(){
 const next=3-couple;
 pair.select(next);couple=next;
 describeCouple();syncActions();
 showNote(tr('已換至第 '+couple+' 對','Couple '+couple)+(view==='first'?tr('，撳「正面」睇兩人同行',' · Select Front to see them'):''));
}
function setMode(index){
 mode=index;
 modeButtons.forEach((p,j)=>p.setAttribute('aria-pressed',String(j===mode)));
}
// Only the embrace pauses the walk. Fireworks have their own time and view.
function setHug(on,kiss=false){
 if(on&&(roam?.cell.stairs||roam?.returning||roam?.narrow>.04)){
  showNote(tr('請到平坦步道再試','Find level ground first'));return;
 }
 if(on&&roam){stopMotion();roam.heading=look+(view==='front'?0:Math.PI)}
 if(on&&!hugging){
  resumeAfter=auto;stopMotion();playState(false);
  if(view==='first')switchView('front');
 }
 hugging=on;kissing=on&&kiss;
 if(!on&&resumeAfter){playState(true);resumeAfter=false}
 syncActions();$('coupleNote').hidden=true;
}
function toggleHug(){setHug(!hugging)}
function toggleKiss(){setHug(true,!kissing)}
function toggleHands(){
 if(hugging){hold[couple]=true;setHug(false);return}
 hold[couple]=!hold[couple];
 syncActions();
 if(view==='first')showNote((hold[couple]?tr('已拖手','Holding hands'):tr('已放手','Hands free'))+tr('，撳「正面」睇兩人同行',' · Select Front to see them'));
}
function toggleFireworks(){
 if(!fireworks){
  returnSpot={s,mode,look,pitch,guided,view};
  fireworks=true;setMode(2);home(true);
 }else{
  fireworks=false;setMode(returnSpot.mode);
  if(view===returnSpot.view&&Math.abs(s-returnSpot.s)<.1){
   guided=returnSpot.guided;look=targetLook=returnSpot.look;pitch=targetPitch=returnSpot.pitch;cameraCut=true;
  }else home(true);
  returnSpot=null;
 }
 enterSoundscape(mode,false);syncActions();
 $('coupleNote').hidden=true;
}
function finishMoments(){
 if(!hugging)return;
 resumeAfter=false;setHug(false);
}
function switchView(next){
 document.body.classList.toggle("solo",next==="first");
 if(next==='first'&&hugging)toggleHug();
 $('coupleNote').hidden=true;
 view=next;
 angles.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 project();home(true);
}
function stopMotion(){
 stick.reset();
 keys.clear();drag=null;walkButton=null;manual=pace=seek=0;
}
function turn(x,y){
 guided=false;targetLook+=x;targetPitch=view==='first'?clamp(targetPitch+y,-1.13,1.254):clamp(targetPitch+y,-.67,.14);start();
}
function bind(){
 document.body.classList.toggle("solo",view==="first");
 $('free').onclick=toggleWalk;
 $('resetWalk').onclick=()=>{
  if(!roam)return;
  finishMoments();stopMotion();
  roam=explore(s)??roam;home(true);status();describeActions();
 };
 describeWalk();
 $('total').textContent=' / '+Math.round(metres(length));
 range.max=length;range.step=.1;
 for(let i=0;i<trip.length;i++){
   const dot=document.createElement('i');dot.style.left=(100*trip[i][2]/length)+'%';$('track').append(dot);
   let b=document.createElement('button');
   b.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small>'+stopName(i)+'<span>'+Math.round(metres(trip[i][2]))+' m</span>';
   b.onclick=()=>{goTo(trip[i][2],true);toggleStops(false);spot.focus({preventScroll:true})};
   stops.append(b);
 }
 spot.onclick=()=>toggleStops(stops.hidden);
 for(const b of document.querySelectorAll('[data-place]')){
   b.onclick=()=>{goTo(trip[+b.dataset.place][2],true);toggleStops(false)};
 }
 document.addEventListener('pointerdown',e=>{if(!$('tour').contains(e.target))toggleStops(false)});
 document.addEventListener('focusin',e=>{if(!$('tour').contains(e.target))toggleStops(false)});
 setMode(mode);
 modeButtons.forEach((b,i)=>b.onclick=()=>{
   if(fireworks&&i!==2)toggleFireworks();
   setMode(i);enterSoundscape(i);
 });
 describeCouple();$('couple').onclick=swapCouple;
 describeActions();
 $('hands').onclick=toggleHands;$('hug').onclick=toggleHug;$('kiss').onclick=toggleKiss;
 $('fireworks').onclick=toggleFireworks;
 if(params.get('fireworks')==='1')toggleFireworks();

 for(const b of angles){
   b.setAttribute('aria-pressed',String(b.dataset.view===view));
   b.onclick=()=>switchView(b.dataset.view);
 }
 play.onclick=togglePlay;
 range.addEventListener('input',()=>goTo(+range.value));
 $('compass').onclick=home;
 $('helpButton').onclick=()=>{stopMotion();dialog.showModal()};
 dialog.addEventListener('click',e=>{if(e.target===dialog){let rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}});
 document.addEventListener('walklanguage',()=>{
   Array.from(stops.children).forEach((el,i)=>el.childNodes[1].data=stopName(i));
   chap=-1;updateRoute();playState(auto);describeCouple();describeActions();describeWalk();
   $('coupleNote').hidden=true;
   if(document.fullscreenElement)label($('full'),tr('退出全螢幕','Exit full screen'));
 });
 const full=$('full');
 if(!document.fullscreenEnabled)full.hidden=true;
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{full.hidden=true}};
 document.addEventListener('fullscreenchange',()=>{const f=!!document.fullscreenElement;icon(full,f?'collapse':'expand');label(full,f?tr('退出全螢幕','Exit full screen'):tr('全螢幕','Full screen'))});
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   const f=(e.pointerType==='touch'?2.04:1.67)/Math.min(innerWidth,innerHeight);
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(dx||dy)turn(dx*f,dy*f);
   drag.x=e.clientX;drag.y=e.clientY;
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null});
 canvas.addEventListener('wheel',e=>{
   if(e.ctrlKey||dialog.open||roam)return;
   e.preventDefault();finishMoments();playState(false);start();
   seek=clamp(seek+e.deltaY*(e.deltaMode===1?.42:.011),-11,11);
 },{passive:false});
 for(let [item,k] of [['forward',1],['back',-1]]){
   let el=$(item);
   el.onpointerdown=e=>{
    if(walkButton!==null)return;
    finishMoments();walkButton=e.pointerId;el.setPointerCapture(e.pointerId);start();manual=k;playState(false);
   };
   el.onlostpointercapture=e=>{if(e.pointerId===walkButton){manual=0;walkButton=null}};
   el.onclick=e=>{if(e.detail===0)goTo(s+k)};
   el.oncontextmenu=e=>e.preventDefault();
 }
 window.addEventListener('keydown',e=>{
    if(guideBook?.book.open||photo?.active&&(e.target.closest('#exposure')||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)))return;
    if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
    const action={KeyG:toggleWalk,KeyC:swapCouple,KeyH:toggleHands,KeyB:toggleHug,KeyK:toggleKiss,KeyF:toggleFireworks}[e.code];
    if(action){
      if(!e.repeat)action();
      return;
    }
    if(e.code==='KeyV'){
      if(!e.repeat)switchView(angles[(angles.findIndex(b=>b.dataset.view===view)+1)%angles.length].dataset.view);
      return;
    }
    if(e.code==='Escape'){if(!stops.hidden)toggleStops(false);else if(kissing)toggleKiss();else if(hugging)toggleHug();else if(fireworks)toggleFireworks();else if(roam)toggleWalk();return}
    if(e.target.closest('#sounds')&&(e.code==='Space'||e.code.startsWith('Arrow')))return;
    if(e.target===range&&e.code.startsWith('Arrow')||roam&&!stops.hidden)return;
    if(e.code==='Space'){
      if(e.target.closest('button')&&e.target!==play&&e.target.matches(':focus-visible')&&e.target.closest('#stops,#jumps,#couple,#moments,#extras,#language,#resetWalk'))return;
      e.preventDefault();if(!e.repeat)togglePlay();return;
    }
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
    if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code))finishMoments();
    e.preventDefault();keys.add(e.code);
    if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code))playState(false);
    start();
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',stopMotion);
 document.addEventListener('visibilitychange',()=>{stopMotion();last=0});
 updateRoute();
 if(params.get('walk')==='free')toggleWalk();
 if(params.get('kiss')==='1')toggleKiss();
 else if(params.get('hug')==='1')toggleHug();
}
function update(dt){
 if(dialog.open||guideBook?.book.open)return;
 const input=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 const walk=clamp(manual+input('KeyW','ArrowUp')-input('KeyS','ArrowDown'),-1,1);
 const rot=roam?Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')):input('KeyA','ArrowLeft')-input('KeyD','ArrowRight');
 if(rot)turn(dt*rot*1.15,0);
 const damp=1-Math.exp(-dt*10.5);
 // Finish the turn out of the embrace before taking the next step.
 if(roam){
  const stairs=roam.cell.stairs;
  stepFree(dt);
  if(stairs!==!!roam?.cell.stairs)describeActions();
 }else{
 const moving=following?.hug>0?0:walk?walk*(view==='first'?2.54:1.84):auto?1.38:0;
 pace+=(moving-pace)*damp;
 if(Math.abs(pace)<.002)pace=0;
 if(Math.abs(seek)<.004)seek=0;
 let inc=dt*pace+seek*damp;seek*=1-damp;
 if(inc){
   s=clamp(s+inc,0,length);
   if((s===length&&inc>0)||(s===0&&inc<0))pace=seek=0;
   updateRoute();
 }
 }
 if(guided&&!roam&&!photo?.active)[targetLook,targetPitch]=framing();
 const response=reduce.matches?1:drag?1-Math.exp(-dt*23):damp;
 look+=(targetLook-look)*response;pitch+=(targetPitch-pitch)*response;
 const t=reduce.matches?1:1-Math.exp(-dt*4.7);
 uniforms.day.value+=((mode===0?1:0)-uniforms.day.value)*t;
 uniforms.night.value+=((mode===2?1:0)-uniforms.night.value)*t;
 time+=dt*(reduce.matches?.22:1);uniforms.clock.value=time;
 let angle=look;
 if(view==='first'){
   if(following){pair.hide();following=null}
   const swing=reduce.matches?0:Math.min(Math.abs(pace),1);
   const off=Math.sin((roam?.travel??s)*4.74)*.016*swing;
   camera.position.copy(roam?.p??point(s));camera.position.x+=off;
   camera.position.y+=1.695+Math.sin((roam?.travel??s)*9.48)*.014*swing;
   camera.rotation.set(pitch,angle,-off*.066,'YXZ');
 }else{
   following=pair.frame(camera,s,time,dt,look,pitch,cameraCut,
    {roam,holding:hold[couple],hugging,kissing,fireworks,bearing:fireworks?seaward(roam?.p??point(s)):0,walking:Math.abs(pace)>.06,front:view==='front',reduced:reduce.matches});
   angle=following.angle;
 }
 if(photo?.active)camera.rotateX(photo.tilt);
 cameraCut=false;
 const nd='rotate('+(90+angle*180/Math.PI)+' 40 40)';
 if(prevView!==nd){$('needle').setAttribute('transform',nd);prevView=nd}
}
let halted=false;
function loadError(message){
 if(halted)return;
 halted=true;markBoot(false);stopMotion();
 const overlay=$('loading');
 overlay.hidden=false;overlay.classList.add('failed');overlay.style.opacity='1';
 overlay.querySelector('small').textContent=message;
 const retry=$('retry');retry.hidden=false;
 retry.textContent=lite?tr('重新載入','Reload'):tr('用省記憶體模式重試','Retry in low-memory mode');
 retry.onclick=()=>{
   const url=new URL(location.href);
   url.searchParams.set('lite','1');location.replace(url.href);
 };
}
async function boot(){
 markBoot(true);
 window.addEventListener('pagehide',()=>markBoot(false));
 const splash=$('loading'),label=splash.querySelector('small'),bar=splash.querySelector('progress');
 let lost=false,ready=false,models,recovery,restores=0,resized=-1,hideTimer;
 function progress(n,zh,en){
   if(lost||halted)return;
   performance.mark('vh:'+n);
   bar.value=n;label.textContent=tr(zh,en)+' · '+n+'%';
 }
 function reveal(){
   if(lost||halted)return;
   progress(100,'可以出發','Ready');splash.style.opacity='0';
   clearTimeout(hideTimer);
   hideTimer=setTimeout(()=>{if(!lost&&!halted)splash.hidden=true},430);
   markBoot(false);
 }
 const breathe=()=>new Promise(resolve=>setTimeout(resolve,0));
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();
   if(halted||lost)return;
   lost=true;stopMotion();models?.pause(true);last=0;
   clearTimeout(hideTimer);
   splash.hidden=false;splash.style.opacity='1';splash.classList.add('failed');
   label.textContent=tr('正在恢復 3D 畫面…','Restoring the 3D view…');
   $('retry').hidden=false;
   $('retry').textContent=tr('用省記憶體模式重試','Retry in low-memory mode');
   $('retry').onclick=()=>{const url=new URL(location.href);url.searchParams.set('lite','1');location.replace(url.href)};
   recovery=setTimeout(()=>loadError(tr('未能恢復畫面，請重試','Unable to restore the view. Please retry.')),12000);
 });
 // Three reinstalls its GL state synchronously. Resume on the next frame,
 // invalidating depth and reflection caches before issuing any draws.
 canvas.addEventListener('webglcontextrestored',()=>queueMicrotask(()=>{
   if(!lost||halted)return;
   clearTimeout(recovery);lost=false;restores++;
   preset('eco');renderer.info.autoReset=false;
   if(models){models.revision++;models.pause(false)}
   splash.classList.remove('failed');$('retry').hidden=true;
   if(ready){ready=false;progress(98,'重繪海濱場景','Redrawing the waterfront')}
 }));
 progress(4,'準備海濱景色','Preparing the harbour');
 if(lite)$('loading').querySelector('small').textContent=tr('正在準備省記憶體模式','Preparing low-memory mode');
 let renderer;
 try{
   renderer=new T.WebGLRenderer({canvas,antialias:!lite,alpha:false,powerPreference:compact?'default':'high-performance'});
 }catch{
   loadError(tr('未能啟動 WebGL 2，請用支援 3D 加速的瀏覽器開啟。','WebGL 2 is unavailable. Please enable 3D acceleration in your browser.'));return;
 }
 renderer.info.autoReset=false;
 await Promise.all([panoramas(uniforms),surfaces(uniforms),prepareFeatures()]);
 progress(17,'鋪設海濱步道','Preparing the promenade');await breathe();
 const shadows=sunShadows(renderer,scene,uniforms);
 const world=worldMaterial(uniforms);makeSky(skyline,uniforms);
 const show=harbourShow(skyline,uniforms.shellLight);
 const water=makeWater(scene,uniforms,renderer,camera,skyline);
 const facades=architecture(scene,world);
 const promenade=quayside(scene,world);
 await breathe();
 const fixtures=promenadeLights(scene,world,uniforms);
 const details=avenue(scene,world,uniforms);
 const ships=traffic(skyline,world,uniforms,water);
 progress(26,'載入起點','Loading the starting area');await breathe();
 models=await survey(scene,skyline,uniforms,(n,total)=>progress(26+Math.round(n*54/total),'載入起點','Loading the starting area'),point(s));
 await breathe();
 progress(81,'準備同行者','Preparing walkers');
 const inset=shelteredView(skyline,models,$('harbourCam'));
 const pools=reflectingPools(scene,models,world,uniforms,renderer,camera);
 const height=groundSampler(models);
 pair=companions(scene,models,uniforms,couple);
 await breathe();
 progress(90,'準備海旁光影','Preparing waterfront lighting');await breathe();
 const crowds=visitors(scene,world,height);
 const cars=roadTraffic(scene,world,uniforms,height);
 function resize(){
   const w=innerWidth,h=innerHeight,aspect=w/h;

   const dpr=quality.pixels(w,h);
   resized=quality.revision;
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
   camera.aspect=aspect;cameraCut=true;project();
   if(photo?.active){camera.fov=photo.angle;camera.updateProjectionMatrix()}
   water.resize(w*dpr,h*dpr);
 }
 resize();[look,pitch]=[targetLook,targetPitch]=framing();addEventListener('resize',resize);bind();
 // Share the viewing direction as finite degrees. Old links retain automatic framing.
 if(params.has('yaw')&&params.has('pitch')){
   const y=Number(params.get('yaw')),p=Number(params.get('pitch'));
   if(Number.isFinite(y)&&Number.isFinite(p)){
    guided=false;look=targetLook=y%360*Math.PI/180;
    pitch=targetPitch=clamp(p*Math.PI/180,view==='first'?-1.13:-.67,view==='first'?1.254:.14);
   }
 }
 function pause(){stopMotion();playState(false);toggleStops(false);start()}
 function goto(i){goTo(trip[i][2],true)}
 function begin(kind){
   pause();
   if(kind==='east'){goto(0);return}
   if(kind==='explore'){if(!roam)toggleWalk();return}
   if(roam)leaveWalk();
   finishMoments();switchView(kind==='tour'?'first':'pair');
   if(kind==='tour'){const a=guide.status();guide.configure(a.language,a.captions,true)}
 }
 function share(){
  const url=new URL(location.href);
  const a=guide.status();
  const options={view,yaw:((look*180/Math.PI)%360).toFixed(2),pitch:(pitch*180/Math.PI).toFixed(2),stop:chap+1,time:['day','dusk','night'][fireworks?returnSpot.mode:mode],couple,voice:a.language,cc:a.captions,quality:quality.preset,walk:roam?'free':'',lang:tr('','en'),hands:hold[couple]?'':'0',fireworks:fireworks?'1':'',kiss:kissing?'1':'',hug:hugging?'1':''};
  for(const [key,value] of Object.entries(options))if(value!=='')url.searchParams.set(key,value);else url.searchParams.delete(key);
  return url.protocol==='file:'?url.search:url.href;
 }
 photo=photoMode(renderer,camera,{pause,mode:()=>mode,time:i=>modeButtons[i].click(),note:showNote,finish:()=>{project();start()},
  shoot:out=>{camera.updateMatrixWorld();cull(models,camera);pools();water.render();clipSurvey(models);photo.paint(scene,out)}});
 guideBook=fieldBook({pause,guide,goto,start:begin,photo:photo.open,changed:resize,share,location:()=>({station:chap,s,position:roam?.p,view,walk:!!roam})});
 function frame(now){
   if(halted)return;
   requestAnimationFrame(frame);
   if(lost||document.hidden)return;
   try{renderTick(now)}
   catch(err){
     if(lost||renderer.getContext().isContextLost())return;
     models.pause(true);console.error(err);
     loadError(tr('未能繪製場景，請重試。','The scene could not be drawn. Please retry.'));
   }
 }
 function renderTick(now){
   if(last&&tick>7)adapt(now-last);
   if(resized!==quality.revision)resize();
   // The first rAF timestamp can precede the synchronous boot render.
   // A negative step would briefly start a kiss even with the action off.
   const dt=last?clamp((now-last)/1000,0,.095):1/60;last=now;
   update(dt);
   guide.render();guideBook.update(now);
   const origin=fireworks?(roam?.p??point(s)):null,bearing=fireworks?seaward(origin):0;
   show(fireworks,dialog.open?0:dt,camera.aspect,canvas.height,reduce.matches,origin,bearing);
   if(tick>1)models.stream(camera.position);
   ships(time,camera.position);crowds(s,camera.position,time,following?.targets);cars(camera.position,time);cull(models,camera);
   facades(camera.position);promenade(camera.position);fixtures(camera.position);
   details(1378-camera.position.z);shadows(camera,quality.revision,models.shadowRevision,mode);
   if(!ready)performance.mark("vh:shadow");
   renderer.info.reset();
   pools();water.render();clipSurvey(models);photo.paint(scene);
   const harbourCam=inset(renderer,fireworks&&!photo.active,origin,bearing);
   if(tick++%8===0){
    const {memory,render}=renderer.info;
    window.__THREE_GAME_DIAGNOSTICS__={renderer:{calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures,programs:renderer.info.programs.length,dpr:renderer.getPixelRatio()},models:models.length,stream:models.stats(),quality:quality.name,ms:quality.avg,photo:photo.active,restores,point:camera.position.toArray(),walk:s,view:[look,pitch],clock:time,mode,
     free:roam?{p:roam.p.toArray(),stairs:roam.cell.stairs,blocked:roam.blocked,travel:roam.travel,returning:roam.returning}:null,narration:guide.status(),
     profile:lite?'lite':compact?'mobile':'desktop',perspective:view,couple,holding:hold[couple],hugging,kissing,kiss:following?.kiss,fireworks,harbourCam,grip:following?.hand,hug:following?.hug,party:following?.targets.map(a=>({hip:a.root.position.toArray(),thigh:a.legs[0].thigh.rotation.x,knee:a.legs[0].calf.rotation.x}))||[],
     cameraDistance:following?.span,stride:following?.activity,heading:following?.heading};
   }
   if(!ready&&!renderer.getContext().isContextLost()){ready=true;reveal()}
 }
 progress(94,'準備材質','Preparing textures');await breathe();
 if(!lost&&!halted){
   const textures=[...new Set(Object.values(uniforms).map(x=>x.value).filter(t=>t?.isTexture&&!t.isDepthTexture&&!t.isRenderTargetTexture))];
   const compiled=renderer.compileAsync(scene,camera);
   for(const tex of textures){
    if(lost||halted)break;
    renderer.initTexture(tex);await breathe();
   }
   if(!lost&&!halted){
     let cancel;
     const stopped=new Promise(r=>{cancel=r;canvas.addEventListener('webglcontextlost',r,{once:true})});
     try{await Promise.race([compiled,stopped])}finally{canvas.removeEventListener('webglcontextlost',cancel)}
   }
 }
 progress(98,'準備第一個畫面','Drawing the first view');await breathe();
 requestAnimationFrame(frame);
}
boot().catch(err=>{
 console.error(err);
 loadError(tr('未能載入海濱場景，請檢查網絡連線後重試。','Could not load the waterfront. Check your connection and try again.'));
});
