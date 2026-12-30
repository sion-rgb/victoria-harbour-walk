import {tr} from './language.js';
import {binary,land} from './assets.js';
import day from './music/day.mp3';
import dusk from './music/dusk.mp3';
import night from './music/night.mp3';

const tracks=[day,dusk,night];
const titles=['日間 · 海風小調','黃昏 · 渡輪餘暉','夜晚 · 霓虹倒影'];
const $=id=>document.getElementById(id);

function createWaves(ac,bus){
  const n=ac.sampleRate*9,buffer=ac.createBuffer(2,n,ac.sampleRate);
  for(let j=0;j<2;j++){
    const a=buffer.getChannelData(j);
    for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  }
  for(let j=0;j<3;j++){
   const src=ac.createBufferSource(),band=ac.createBiquadFilter(),amp=ac.createGain();
   src.buffer=buffer;src.loop=true;src.playbackRate.value=.77+.14*j;
   band.type='lowpass';band.frequency.value=[240,680,1740][j];band.Q.value=-2;
   const lfo=ac.createOscillator(),gain=ac.createGain();
   lfo.frequency.value=[.077,.132,.185][j];gain.gain.value=[.23,.126,.061][j];
   lfo.connect(gain).connect(amp.gain);amp.gain.value=[.53,.188,.074][j];
   src.connect(band).connect(amp).connect(bus);src.start();lfo.start();
  }
}

function ramp(param,value,now,duration){
 const level=param.value;
 param.cancelScheduledValues(now);
 param.setValueAtTime(level,now);
 param.linearRampToValueAtTime(value,now+duration);
}

// The single-file edition keeps compressed tracks until the listener needs one.
function unpack(base64){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(base64).buffer;
 const data=atob(base64),bytes=new Uint8Array(data.length);
 for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
 return bytes.buffer;
}

export function harbourAudio(initialMode){
 const mixer=$('mixer'),mix=$('mix'),error=$('soundError');
 const music={id:'music',label:'配樂',volume:50,on:false};
 const waves={id:'sound',label:'海浪聲',volume:55,on:false};
 let ducked=false;
 let mode=initialMode,chosen=false,ac,decoding=false,active,retiring,idleTimer;
 const title=()=>tr(titles[mode],['Day · Sea Breeze','Dusk · Ferry Afterglow','Night · Neon Reflections'][mode]);
 const soundName=channel=>tr(channel.label,channel===music?'music':'waves');
 function show(open){
  mixer.hidden=!open;
  mix.setAttribute('aria-expanded',String(open));
 }
 function updateControls(channel){
  const {id,on,volume}=channel,button=$(id),slider=$(id+'-volume');
  button.setAttribute('aria-pressed',String(on));
  button.title=(on?tr('關閉','Mute '):tr('開啟','Play '))+soundName(channel)+(id==='music'?' · '+title():'');
  button.setAttribute('aria-label',button.title);
  slider.value=on?volume:0;
  slider.nextElementSibling.value=on?volume+'%':tr('關閉','Off');
  slider.setAttribute('aria-valuetext',slider.nextElementSibling.value);
 }
 function stop(voice,seconds){
  if(!voice)return;
  ramp(voice.fade.gain,0,ac.currentTime,seconds);
  voice.source.stop(ac.currentTime+seconds);
 }
 function play(buffer,index){
  const source=ac.createBufferSource(),fade=ac.createGain();
  source.buffer=buffer;
  source.loop=true;
  source.connect(fade).connect(music.bus);
  // Keep only the latest change in a long fade when times are tapped quickly.
  stop(retiring,.045);
  retiring=active;
  const duration=active?1.6:.32;
  stop(retiring,duration);
  active={source,fade,index};
  source.onended=()=>{
   source.disconnect();fade.disconnect();
   if(retiring?.source===source)retiring=null;
  };
  fade.gain.value=0;
  ramp(fade.gain,1,ac.currentTime,duration);
  source.start();
 }
 function fail(channel){
  channel.on=false;
  updateControls(channel);
  error.textContent=tr(channel.label+'未能播放，請再試一次。','Unable to play '+soundName(channel)+'. Please try again.');
  error.hidden=false;
  show(true);
  if(channel===music)stopMusic();
  syncContext();
 }
 async function switchTrack(){
  if(decoding)return;
  decoding=true;
  // A late decode must never undo a mute or replace a more recent selection.
  try{
   while(music.on&&active?.index!==mode){
    const index=mode;
    try{
     const data=land?await binary(tracks[index]):unpack(tracks[index]);
     if(!music.on||mode!==index)continue;
     const buffer=await ac.decodeAudioData(data);
     if(music.on&&index===mode)play(buffer,index);
    }catch{
     if(index===mode&&music.on)fail(music);
    }
   }
  }finally{decoding=false}
 }
 function stopMusic(){
  stop(retiring,.14);stop(active,.14);
  retiring=active=null;
 }
 function syncContext(){
  if(!ac)return;
  clearTimeout(idleTimer);
  if(document.hidden)ac.suspend();
  else if(music.on||waves.on){
   if(ac.state!=='running')ac.resume().catch(()=>{
    if(music.on)fail(music);
    if(waves.on)fail(waves);
   });
  }else idleTimer=setTimeout(()=>ac.suspend(),240);
 }
 function set(channel,level){
  error.hidden=true;
  channel.on=level>0;
  if(level)channel.volume=level;
  updateControls(channel);
  try{
   if(!ac)ac=new AudioContext();
   syncContext();
   if(!channel.bus){
    channel.bus=ac.createGain();
    channel.bus.gain.value=0;
    channel.bus.connect(ac.destination);
    if(channel===waves)createWaves(ac,channel.bus);
   }
   ramp(channel.bus.gain,level/100*(channel===waves?.5:1)*(ducked?.27:1),ac.currentTime,.09);
   if(channel===music){
    if(channel.on)switchTrack();
    else stopMusic();
   }
  }catch{fail(channel)}
 }
 for(const channel of [music,waves]){
  updateControls(channel);
  $(channel.id).onclick=()=>{
   if(channel===music)chosen=true;
   set(channel,channel.on?0:channel.volume);
  };
  $(channel.id+'-volume').oninput=e=>{
   if(channel===music)chosen=true;
   set(channel,+e.target.value);
  };
 }
 document.addEventListener('walklanguage',()=>{
  $('trackName').textContent=title();
  for(const channel of [music,waves])updateControls(channel);
  if(!error.hidden)error.textContent=tr('未能播放，請再試一次。','Audio unavailable. Please try again.');
 });
 mix.onclick=()=>show(mixer.hidden);
 for(const event of ['pointerdown','focusin']){
  document.addEventListener(event,e=>{if(!e.target.closest('#sounds,.times'))show(false)});
 }
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!mixer.hidden){show(false);mix.focus({preventScroll:true})}
 });
 document.addEventListener('visibilitychange',syncContext);
 $('trackName').textContent=title();
 function enter(index,autoplay=true){
  mode=index;
  $('trackName').textContent=title();
  updateControls(music);
  if(!chosen){
   if(!autoplay)return;
   chosen=true;
   set(music,music.volume);
  }else if(music.on){
   syncContext();
   switchTrack();
  }
 }
 enter.duck=on=>{
  if(on===ducked)return;
  ducked=on;
  for(const ch of [music,waves])if(ch.on&&ch.bus){
   const gain=ch.volume/100*(ch===waves?.5:1);
   ramp(ch.bus.gain,gain*(on?.27:1),ac.currentTime,on?.15:.45);
  }
 };
 return enter;
}
