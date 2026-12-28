// Fit metal profiles to the *actual* waterfront sections of the survey.
// All values use the same local grid as route.js. Do this offline so that a
// phone only loads a few outlines instead of slicing hundreds of thousands of faces.
import {gunzipSync} from 'node:zlib';
import {readFileSync,readdirSync} from 'node:fs';
const folder=new URL('../src/land/',import.meta.url);
const names=readdirSync(folder);
function sections(id,levels){
 const file=names.find(n=>n.startsWith(id)&&n.endsWith('.geo'));
 if(!file)throw Error('Missing survey building '+id);
 const bytes=readFileSync(new URL(file,folder));
 let cursor=4+bytes.readUInt32LE();
 const {lo,scale,headers}=JSON.parse(bytes.subarray(4,cursor));
 const cuts=levels.map(()=>[]);
 for(const [len,photo,n,width] of headers){
  const block=gunzipSync(bytes.subarray(cursor,cursor+len));
  cursor+=len+photo;
  const Type=width===2?Uint16Array:Uint32Array;
  const idx=new Type(block.buffer,block.byteOffset,n);
  const data=new Uint16Array(block.buffer,block.byteOffset+n*width,(block.length-n*width)/2);
  const pos=i=>[1,2,0].map(k=>lo[k]+data[5*i+k]*scale[k]);
  for(let i=0;i<n;i+=3){
   const a=pos(idx[i]),b=pos(idx[i+1]),c=pos(idx[i+2]);
   for(let j=0;j<levels.length;j++){
    const h=levels[j];
    const cross=(p,q)=>{
     const t=(h-p[1])/(q[1]-p[1]);
     return [p[0]+(q[0]-p[0])*t,p[2]+(q[2]-p[2])*t];
    };
    const A=a[1]>h,B=b[1]>h,C=c[1]>h;
    if(A===B&&B===C)continue;
    const u=A!==B?cross(a,b):cross(b,c);
    const v=C!==A?cross(c,a):cross(b,c);
    if(Math.abs(v[1]-u[1])>.001)cuts[j].push([...u,...v]);
   }
  }
 }
 return cuts;
}
function simplify(points,error){
 if(points.length<3)return points;
 const [x,z]=points[0],[u,v]=points.at(-1);
 const scale=Math.hypot(v-z,u-x);
 let worst=error,index=0;
 for(let i=1;i<points.length-1;i++){
  const [X,Z]=points[i];
  const d=Math.abs((X-x)*(v-z)-(Z-z)*(u-x))/scale;
  if(d>worst){worst=d;index=i}
 }
 if(!index)return [points[0],points.at(-1)];
 return [...simplify(points.slice(0,index+1),error).slice(0,-1),...simplify(points.slice(index),error)];
}
// Ordered south-facing silhouette of each storey. Never bridge a gap in a
// return, entrance or courtyard, and skip slivers smaller than a reveal.
function runs(lines,start,end,limit){
 const answer=[];
 let chain=[];
 function emit(){
  if(chain.length>2)answer.push(simplify(chain,.052).flat().map(n=>+n.toFixed(3)));
  chain=[];
 }
 for(let z=start;z<end;z+=.25){
  let x=Infinity;
  for(const [a,b,c,d] of lines)if((b>z)!==(d>z))x=Math.min(x,a+(c-a)*(z-b)/(d-b));
  if(x>limit){emit();continue}
  if(chain.length&&Math.abs(chain.at(-1)[0]-x)>.63)emit();
  chain.push([x,z]);
 }
 emit();return answer;
}
const profiles=[
 // Survey ID, visible easting limits, inland cutoff, local levels above water.
 ['B36431',1441,1466,715,[10.58,17.77,20.44,49.68]],
 ['B36366',1353,1410,662,[10.36,22.62,36.31,49.63]],
 ['B36285',1267,1323,585,[12.94,30.81,49.65]],
 ['B36152',1129,1176,347,[36.8,113.32,218.02]],
 ['B36056',1017,1136,269,[47.45,58.95,77.94]],
 ['B36052',1016,1139,251,[12.28,18.22,19.18,25.78,30.81,37.63,40.77,47.28]],
 ['B35962',914,1036,175,[19.18,28.35,37.31,46.31,55.25,58.21]],
 ['B35976',925,1032,162,[7.66,13.89,15.91]],
 ['B35763',722,835,180,[12.04,27.34,29.16,30.11]],
 ['B35752',747,792,263,[3.57,10.3,14.46,17.86,19.97,22.57]],
 ['B35606',514,642,228,[10.28,12.61,24.3]],
 ['B35419',407,459,183,[2.54,5.21,9.02]]
];
export function frontages(){
 return profiles.map(([id,start,end,limit,levels])=>{
  const lines=sections(id,levels);
  const bands=levels.map((h,i)=>[h,runs(lines[i],start,end,limit)]);
  if(!bands.some(([,paths])=>paths.length))throw Error('Empty section '+id);
  return [id,bands];
 });
}
