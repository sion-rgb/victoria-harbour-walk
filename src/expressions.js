import * as T from 'three';
import features from './features.webp';
import {compact} from './assets.js';

// Only the newly illustrated facial features are packed in the site. The
// original character drawings are not used as sprites or shipped as assets.
const art=new Image();
export async function prepareFeatures(){
 art.src=features;
 await art.decode();
}

// Construct a small shared face texture once, including the closed lids.
// Each eye line is at y=0 in millimetres on the sculpted head.
export function expressionMap(){
 const size=compact?256:448;
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=size*2;
 const ctx=sheet.getContext('2d');
 const patch=document.createElement('canvas'),eyeMask=document.createElement('canvas');
 patch.width=patch.height=eyeMask.width=eyeMask.height=size;
 for(let i=0;i<4;i++){
  ctx.save();
  ctx.translate((i%2)*size,i>=2?size:0);
  ctx.scale(size/200,size/200);ctx.translate(100,80);
  drawFace(ctx,i%2===0,i>=2,patch,eyeMask);
  ctx.restore();
 }
 patch.width=eyeMask.width=1;
 const map=new T.CanvasTexture(sheet);
 map.flipY=false;map.anisotropy=2;
 return map;
}

function drawFace(ctx,girl,closed,patch,eyeMask){
 function wash(x,y,w,h,col){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const fill=ctx.createRadialGradient(0,0,0,0,0,1);
  fill.addColorStop(0,col);fill.addColorStop(1,col.slice(0,7)+'00');
  ctx.fillStyle=fill;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 ctx.fillStyle=girl?'#ffddca':'#ffdbc7';ctx.fillRect(-100,-80,200,200);
 wash(0,37,89,82,'#fff4e4a3');
 wash(0,-49,102,56,'#ae5c4854');
 for(const d of [-1,1])wash(55*d,23,42,25,girl?'#f77c6e2b':'#dd766218');

 // Transfer only the features inside the cheekbones. Separate placement
 // of the eyes and the smile compensates for the different jaw heights.
 const g=patch.getContext('2d');
 const k=patch.width/200;
 g.setTransform(k,0,0,k,100*k,80*k);
 g.clearRect(-100,-80,200,200);
 g.globalCompositeOperation='source-over';
 function feature(cx,cy,sx,sy,ox,oy,x,y,w,h){
  g.drawImage(art,(girl?0:512)+cx+(x-ox)*sx,cy+(y-oy)*sy,w*sx,h*sy,x,y,w,h);
 }
 const eyes=girl?[250,208,3.06,3.05]:[253,184,3.07,2.8];
 feature(...eyes,0,0,-80,-50,160,76);
 g.globalCompositeOperation='destination-in';
 const b=eyeMask.getContext('2d');
 b.setTransform(k,0,0,k,100*k,80*k);
 b.clearRect(-100,-80,200,200);
 function oval(b,x,y,w,h,edge){
  b.save();b.translate(x,y);b.scale(w,h);
  const a=b.createRadialGradient(0,0,0,0,0,1);
  a.addColorStop(edge,'#fff');a.addColorStop(1,'#fff0');
  b.fillStyle=a;b.fillRect(-1,-1,2,2);b.restore();
 }
 for(const d of [-1,1]){
  if(!closed)oval(b,d*38,0,girl?36:34,girl?18.8:16,.836);
 }
 g.drawImage(eyeMask,-100,-80,200,200);
 ctx.drawImage(patch,-100,-80,200,200);
 function centre(args,x,y,w,h){
  g.clearRect(-100,-80,200,200);g.globalCompositeOperation='source-over';
  feature(...args,x,y,-w,y-h,w*2,h*2);
  g.globalCompositeOperation='destination-in';oval(g,x,y,w,h,.53);
  ctx.drawImage(patch,-100,-80,200,200);
 }
 centre(girl?[260,307,3.1,3.15]:[257,327,3.62,3.72],0,35,24,22);
 centre(girl?[261,406,3.12,3.14]:[258,411,3.27,3.19],0,girl?65:66,47,25);
 for(const d of [-1,1]){
  ctx.save();ctx.scale(d,1);
  ctx.fillStyle=girl?'#6a4132':'#33242b';
  ctx.fill(new Path2D(girl?
   'M15 -27 Q27 -40 56 -33 Q62 -32 67 -27 Q57 -32 47 -32 Q28 -33 15 -27':
   'M12 -20 Q13 -26 18 -28 Q53 -39 67 -21 Q54 -28 36 -24 Q26 -22 12 -20'));
  ctx.restore();
  if(!closed)continue;
  ctx.save();ctx.scale(d,1);
  wash(38,1,36,20,'#b9695457');
  ctx.fillStyle=girl?'#482427':'#362122';
  ctx.fill(new Path2D('M15 3 C25 9 52 11 67 0 C59 9 38 16 15 3 M57 6 Q64 4 70 0 Q65 6 57 7'));
  ctx.restore();
 }
}
