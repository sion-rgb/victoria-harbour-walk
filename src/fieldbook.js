import {point,trip,length} from './route.js';
import {tr,landmarks} from './language.js';
import {observations} from './observations.js';
import {quality,preset} from './quality.js';
import {lite} from './assets.js';
const $=id=>document.getElementById(id);
const modes=[['tour','香港導賞','Hong Kong tour'],['romance','浪漫漫步','Romantic walk'],['explore','自由探索','Explore freely']];
const title=i=>tr(trip[i][0],landmarks[i]);
const id=i=>String(i+1).padStart(2,'0');
const walkLinks=()=>modes.map(([k,zh,en])=>'<button data-start="'+k+'">'+tr(zh,en)+'</button>').join('');
const svg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14"/></svg>';
const cam='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>';
const project=p=>[+(26+(p.z-405)*.435).toFixed(2),+(239-(p.x-80)*.33).toFixed(2)];
const pts=[];
for(let s=0;s<length;s+=4)pts.push(project(point(s)));
pts.push(project(point(length)));
const labels=[[0,-22],[-29,-7],[-22,10],[-22,14],[-20,22],[28,3],[7,-24],[-7,25],[-24,-22],[0,25],[31,0],[12,27],[-15,-26],[-27,21],[-23,-25]];
export function fieldBook(api){
 const book=document.createElement('dialog');book.id='book';document.body.append(book);
 $('jumps').insertAdjacentHTML('beforebegin','<nav class="glass" id="journeys"></nav>');
 $('full').insertAdjacentHTML('beforebegin','<button id="openMap" class="round glass">'+svg+'</button>');
 $('tools').insertAdjacentHTML('afterbegin','<button id="cameraEntry" class="round glass">'+cam+'</button>');
 const quick=$('jumps'),full=$('full');
 const seen=new Set();
 let index=-1,previous=-999,shown=false;
 function drawMap(){
  const links=trip.map(([,,s],i)=>{
    const [x,y]=project(point(s)),[dx,dy]=labels[i];
    return '<g role="button" tabindex="0" aria-label="'+id(i)+' '+title(i)+'" data-station="'+i+'"><path d="M'+x+' '+y+'l'+dx+' '+dy+'"/><circle cx="'+x+'" cy="'+y+'" r="3"/><circle class="disc" cx="'+(x+dx)+'" cy="'+(y+dy)+'" r="13.5"/><text x="'+(x+dx)+'" y="'+(y+dy+4)+'">'+id(i)+'</text></g>';
  }).join('');
  return '<svg id="mini" viewBox="0 0 540 268" role="group" aria-label="'+tr('遊戲路線，北面向上','Walk route, north up')+'"><defs><pattern id="waves5" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 5q6 -4 12 0t12 0" stroke="#6cbabc" opacity=".13" fill="none"/></pattern></defs><rect width="540" height="268" fill="url(#waves5)"/><path d="M0 0H540V65L'+pts.join(' L')+'L0 207Z" fill="#344b5e"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#ffcf88" stroke-width="3"/><text x="164" y="94" letter-spacing="4">KOWLOON</text><text x="423" y="239" letter-spacing="2">VICTORIA HARBOUR</text><path d="M40 25l-6 20 6-4 6 4z" fill="#ffdc98"/><text x="40" y="18">N</text>'+links+'<circle id="you" r="6" fill="#fff" stroke="#0e8782" stroke-width="3"/></svg>';
 }
 function populate(){
  const {language,captions}=api.guide.status();
  $('journeys').innerHTML=walkLinks()+'<button data-east>'+tr('由尖東開始','Start in TST East')+'</button>';
  $('openMap').title=tr('路線地圖、導賞與設定','Route map, guide and settings');
  $('cameraEntry').title=tr('攝影模式','Photo mode');
  $('journeys').setAttribute('aria-label',tr('漫步方式','Walking modes'));
  for(const b of [$('openMap'),$('cameraEntry')])b.setAttribute('aria-label',b.title);
  const voice=tr('粵語','Cantonese'),col=tr('繁中','Chinese');
  const group=(k,list,v)=>'<div class="pick">'+list.map(([val,z,en])=>'<button data-'+k+'="'+val+'" aria-pressed="'+(val===v)+'">'+tr(z,en)+'</button>').join('')+'</div>';
  book.innerHTML='<div class="bookTop"><b>'+tr('海濱手冊','Harbour guide')+'</b><span id="visited"></span><button data-close aria-label="'+tr('關閉','Close')+'">×</button></div>'+
   '<div class="bookStarts">'+walkLinks()+'</div><div class="bookGrid"><section>'+
   drawMap()+'<div class="article"><span id="spotID"></span><h2 id="spotTitle"></h2><p id="story"></p><p id="question"></p></div>'+
   '<div class="bookRow"><button data-east>'+tr('由尖東開始','Start in TST East')+'</button><button data-share>'+tr('分享此站','Share stop')+'</button><button data-camera>'+cam+tr('攝影','Photo')+'</button></div>'+
   '<input hidden id="shareText" readonly aria-label="'+tr('分享連結','Link to share')+'"><small role="status" id="copyStatus"></small>'+
   '</section><section><div class="bookRow"><strong>'+tr('語音導賞','Narration')+'</strong><button data-play>'+tr('收聽本站','Play this stop')+'</button></div>'+
   group('voice',[['yue',voice,voice],['en','英文','English']],language)+
   '<strong>'+tr('字幕','Captions')+'</strong>'+group('sub',[['zh',col,col],['en','英文','English'],['both','雙語','Both'],['off','關閉','Off']],captions)+
   '<strong>'+tr('畫質','Quality')+'</strong>'+group('quality',[['eco','省電','Eco'],['standard','標準','Standard'],['high','高畫質','High']],quality.preset)+
   '<p id="adaptive"></p><div class="bookRow" id="bookUtilities"><button data-help>'+tr('操作說明','Controls')+'</button><button data-list>'+tr('選站 · 15 站','Choose a stop')+'</button></div>'+
   '<p class="sim">'+tr('三維模擬，並非即時實況。地圖按遊戲步線簡化，綠色為已到訪，白點為目前位置。','3D simulation, not a live view. The map follows the game route. Teal marks visits. White marks your position.')+'</p></section></div><div id="shortcuts"></div>';
  $('shortcuts').append(quick);$('bookUtilities').append(full);
  if(lite)book.querySelectorAll('[data-quality]:not([data-quality="eco"])').forEach(b=>b.disabled=true);
  book.setAttribute('aria-label',tr('海濱手冊','Harbour guide'));
  $('mini').addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
  $('mini').addEventListener('click',e=>{
    const n=e.target.closest('[data-station]');if(!n)return;
    api.goto(+n.dataset.station);refresh(true);
  });
  refresh(true);
 }
 function refresh(force=false){
  const {station:i,s,position,walk,view}=api.location();
  const arrived=Math.abs(trip[i][2]-s)<8;
  if(arrived)seen.add(i);
  if(force||index!==i||book.open&&!shown){
   index=i;$('spotID').textContent=id(i)+' / 15  ·  '+Math.round(trip[i][2])+' m';
   $('spotTitle').textContent=title(i);
   const [z,e,q,t]=observations[i];
   $('story').textContent=tr(z,e);
   $('question').textContent=tr('沿途觀察　','Look closer · ')+tr(q,t);
   $('shareText').hidden=true;$('copyStatus').textContent='';
  }
  shown=book.open;
  const mode=walk?'explore':view==='first'?'tour':'romance';
  if(force||$('journeys').dataset.state!==mode){
   $('journeys').dataset.state=mode;
   document.querySelectorAll('[data-start]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.start===mode)));
  }
  if(!book.open)return;
  const [x,y]=project(position||point(s));
  $('you').setAttribute('cx',x);$('you').setAttribute('cy',y);
  $('visited').textContent=seen.size+' / 15 '+tr('已到訪','visited');
  book.querySelectorAll('[data-station]').forEach((n,k)=>{
    n.classList.toggle('done',seen.has(k));n.classList.toggle('here',i===k);n.setAttribute('aria-current',i===k?'location':'false');
  });
  $('adaptive').textContent=lite?tr('Lite 限定省電畫質','Lite uses Eco quality'):tr('按流暢度自動調節，現時為','Adapting to frame time · ')+[tr('省電','Eco'),tr('標準','Standard'),tr('高畫質','High')][quality.tier];
 }
 function close(){book.close()}
 async function share(){
  const url=api.share();$('shareText').value=url;
  if(location.protocol==='file:'){
    $('shareText').hidden=false;$('shareText').select();
    $('copyStatus').textContent=tr('離線版請把這段參數加在同一版本的網址後面。','Offline copy. Append these options to the same version of the walk.');
    return;
  }
  try{await navigator.clipboard.writeText(url);$('copyStatus').textContent=tr('已複製連結','Link copied')}
  catch{$('shareText').hidden=false;$('shareText').select();$('copyStatus').textContent=tr('請複製上方連結','Copy the selected link')}
 }
 function click(e){
   const b=e.target.closest('button');if(!b||b===full)return;
   const d=b.dataset;
   if(d.start||'east' in d){close();api.start(d.start||'east');refresh(true);return}
   if('close' in d||d.place!==undefined){close();return}
   if('share' in d){share();return}
   if('camera' in d){close();api.photo();return}
   if('help' in d){close();$('helpButton').click();return}
   if('list' in d){close();$('location').click();return}
   if(d.quality){preset(d.quality);api.changed()}
   if(d.voice||d.sub||'play' in d){
    const a=api.guide.status();
    api.guide.configure(d.voice||a.language,d.sub||a.captions,'play' in d);
    if('play' in d){close();return}
   }
   if(d.quality||d.voice||d.sub){
    Array.from(b.parentElement.children).forEach(o=>o.setAttribute('aria-pressed',String(o===b)));refresh(true);
   }
 }
 $('journeys').onclick=book.onclick=click;
 $('openMap').onclick=()=>{api.pause();populate();book.showModal();refresh(true)};
 $('cameraEntry').onclick=api.photo;
 document.addEventListener('walklanguage',populate);
 populate();
 return {book,visit(i){seen.add(i)},update(t){if(t-previous>180){refresh();previous=t}}};
}
