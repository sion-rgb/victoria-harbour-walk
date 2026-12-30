import {land} from './assets.js';
import {narrations} from './guide-text.js';
import {tr} from './language.js';

const $=id=>document.getElementById(id);
export function audioGuide(duck,notify,nearest){
 const player=new Audio(),voice=$('voice'),cc=$('cc'),repeat=$('repeat'),panel=$('captions');
 player.preload='none';
 let sound=false,sub=false,place=-1,current=-1,line=-1,session=0,timer=0;
 let silentAt=0,elapsed=0,paused=false;
 function labels(){
  voice.setAttribute('aria-pressed',String(sound));
  cc.setAttribute('aria-pressed',String(sub));
  voice.title=sound?tr('關閉英文導賞','Stop English audio guide'):tr('播放英文導賞','Play English audio guide');
  cc.title=sub?tr('關閉雙語字幕','Hide bilingual captions'):tr('顯示中英文字幕','Show English and Chinese captions');
  repeat.title=tr('重播本站','Replay this stop');
  for(const el of [voice,cc,repeat])el.setAttribute('aria-label',el.title);
  repeat.hidden=!(sound||sub);
 }
 function render(){
  if(current<0)return;
  const row=narrations[current];
  const t=sound?player.currentTime:elapsed+(paused?0:(performance.now()-silentAt)/1000);
  if(!sound&&t>=row[1]+5.4){finish();return}
  const cue=t<row[1]?0:1;
  if(sub&&cue!==line){
   line=cue;
   $('captionEN').textContent=row[2+line][0];
   $('captionZH').textContent=row[2+line][1];
   panel.dataset.stop=String(current+1);
  }
  panel.hidden=!sub;
 }
 function stop(){
  clearTimeout(timer);session++;paused=false;
  player.onplaying=player.onended=player.ontimeupdate=player.onerror=null;
  player.pause();duck(false);
  current=-1;line=-1;panel.hidden=true;
 }
 function finish(){
  const next=place!==current;
  stop();
  if(next)begin();
 }
 function fallback(id){
  if(id!==session||current<0||!sound)return;
  stop();sound=false;sub=true;labels();
  notify(tr('暫時未能播放，已切換至字幕','Audio unavailable. Showing captions.'));
  begin();
 }
 function begin(){
  stop();if(place<0||!sound&&!sub)return;
  current=place;const id=session;
  if(!sound){elapsed=0;silentAt=performance.now();render();return}
  const file=narrations[current][0];
  player.src=land?file:'data:audio/mpeg;base64,'+file;
  player.onplaying=()=>{if(id===session){duck(true);render()}};
  player.ontimeupdate=render;
  player.onended=finish;
  player.onerror=()=>fallback(id);
  player.play().catch(()=>fallback(id));
 }
 // On foot, let the previous stop finish, especially across the short bridge.
 // A deliberate destination change takes priority. Debounce slider scrubbing.
 function setPlace(index,jump=''){
  if(index===place&&jump!=='select')return;
  place=index;
  if(!sound&&!sub||!jump&&current>=0)return;
  if(jump==='select'){begin();return}
  stop();timer=setTimeout(begin,370);
 }
 function replay(){place=nearest();begin()}
 voice.onclick=()=>{sound=!sound;sub=sound;labels();replay()};
 cc.onclick=()=>{
  sub=!sub;line=-1;labels();panel.hidden=!sub;
  if(sound&&current>=0)render();else replay();
 };
 repeat.onclick=replay;
 document.addEventListener('walklanguage',labels);
 document.addEventListener('visibilitychange',()=>{
  if(current<0)return;
  if(document.hidden){
   if(!paused&&!sound)elapsed+=(performance.now()-silentAt)/1000;
   paused=true;player.pause();duck(false);
  }else if(paused){
   paused=false;silentAt=performance.now();
   if(sound){const id=session;player.play().catch(()=>fallback(id))}
  }
 });
 labels();
 return {setPlace,render,status:()=>({sound,sub,place,current,line,seconds:player.currentTime,playing:sound&&!player.paused})};
}
