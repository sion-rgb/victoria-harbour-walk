
import * as T from 'three';
import {promenadeLights} from '../src/lamps.js';
import {architecture} from '../src/architecture.js';
import {quayside} from '../src/quayside.js';
import {avenue} from '../src/avenue.js';
import {museum,outline,plaza} from '../src/basins.js';
import {length,point,pairPoint,trip} from '../src/route.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
const scene=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide});avenue(scene,m,{});quayside(scene,m);architecture(scene,m);promenadeLights(scene,m,{});
scene.updateMatrixWorld(true);

// Exterior corridors only. Bounds are [distance, water side, inland side]
// in metres. Intersect these limits with actual support and body clearance.
const limits=[
 [0,5,3.5],[275,5,3.5],[295,5,4],[390,6,4],[489,9,5],[544,6,4],[616,6,9],
 [680,6,17],[704,5.6,11],[720,5,6],[740,5,5.6],[870,6,5.6],[920,6,6],
 [965,6,7],[1025,5,5],[1055,5,5],[1080,5,4],[1105,5,5],[1140,4,4],
 [1185,4,5],[1200,3.3,3.3],[1228,3,3],[1266,4,4],[1289,5,5],[1345,6,5],
 [1365,4,4],[1369,1.86,1.86],[1383,1.86,1.86],[1387,3.1,3],[1510,3.1,3],
 [1524,3,2.53],[1558,2.93,2.55],[1564,1.65,1.65],[1578,1.65,1.65],[1586,3.16,3.16],
 [1610,3,3],[length,3.4,3.4]
];
const cells=new Map(),pitch=5,stride=8192;
const key=p=>Math.round(p.x*pitch)*stride+Math.round(p.z*pitch);
const stair=s=>s>=1368.8&&s<1383.6||s>=1562.8&&s<1579.2;
const wet=[museum,outline(0),outline(1)];
function inside(x,z,poly){
 let odd=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))odd=!odd;
 }
 return odd;
}
for(let j=0,seg=1;j<=Math.ceil(length*3);j++){
 const s=Math.min(length,j/3),p=pairPoint(s),d=pairPoint(s+.48).sub(pairPoint(s-.48));
 while(s>limits[seg][0])seg++;
 const [a,b,c]=limits[seg-1],[e,f,h]=limits[seg],k=(s-a)/(e-a);
 const sea=b+(f-b)*k,land=c+(h-c)*k,r=Math.max(sea,land);
 const id=key(p),R=Math.ceil((r+1)*pitch),onStair=stair(s);
 for(let u=-R;u<=R;u++)for(let v=-R;v<=R;v++){
  const n=id+u*stride+v,x=(n>>13)/pitch,z=(n%stride)/pitch,dx=x-p.x,dz=z-p.z;
  const dist=dx*dx+dz*dz,w=dx*d.z-dz*d.x>=0?sea:land;
  if(dist>(w+.85)**2)continue;
  const cur=cells.get(n);
  if(!cur||cur.d>dist)cells.set(n,{x,z,s,d:dist,ref:p.y,floor:null,solid:false,onStair,tooFar:dist>w*w});
 }
}
const {min,max,abs,round,sqrt}=Math;
// A projected triangle supplies a floor only when its plane agrees with the
// local deck height. A wall can be thinner than a cell, so also sample edges.
function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,terrain,solidOnly){
 if(min(ay,by,cy)>9.76||max(ay,by,cy)<1.69||min(ax,bx,cx)>690||max(ax,bx,cx)<99)return;
 const u=bx-ax,v=bz-az,w=cx-ax,q=cz-az,D=u*q-v*w;
 const y=by-ay,h=cy-ay;
 const flat=D*D>4*((v*h-y*q)**2+(y*w-u*h)**2);
 const x0=round(min(ax,bx,cx)*pitch),x1=round(max(ax,bx,cx)*pitch);
 const z0=round(min(az,bz,cz)*pitch),z1=round(max(az,bz,cz)*pitch);
 if(abs(D)>.0001)for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const a=cells.get(i*stride+j);
   if(!a)continue;
   const dx=a.x-ax,dz=a.z-az;
   const m=(dx*q-dz*w)/D,n=(dz*u-dx*v)/D;
   if(m<-.0001||n<-.0001||m+n>1.0001)continue;
   const level=ay+m*y+n*h,diff=level-a.ref;
   if(!solidOnly&&flat&&abs(diff)<.39&&(a.floor===null||abs(diff)<abs(a.floor-a.ref)))a.floor=level;
   if(!terrain&&diff>(a.onStair?.56:.235)&&diff<1.98)a.solid=true;
 }
 if(terrain||max(ay,by,cy)<2.4)return;
 function edge(x,y,z,X,Y,Z){
  const steps=1+Math.floor(max(abs(x-X),abs(z-Z),abs(y-Y))*10);
  for(let i=0;i<=steps;i++){
   const k=i/steps,n=round(pitch*(x+k*(X-x)))*stride+round(pitch*(z+k*(Z-z)));
   const p=cells.get(n);
   if(!p)continue;
   const gap=y+(Y-y)*k-p.ref;
   if(gap>(p.onStair?.56:.235)&&gap<1.98)p.solid=true;
  }
 }
 edge(ax,ay,az,bx,by,bz);edge(bx,by,bz,cx,cy,cz);edge(cx,cy,cz,ax,ay,az);
}
scene.traverse(obj=>{
 if(!obj.isMesh||obj.material.transparent||!/^(Avenue |Promenade |Cultural centre plaza|East promenade|Arcade|Pier wayfinding|Street)/.test(obj.name))return;
 const geo=obj.geometry,pos=geo.attributes.position,ids=geo.index.array;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<ids.length;i+=3){
  a.fromBufferAttribute(pos,ids[i]).applyMatrix4(obj.matrixWorld);
  b.fromBufferAttribute(pos,ids[i+1]).applyMatrix4(obj.matrixWorld);
  c.fromBufferAttribute(pos,ids[i+2]).applyMatrix4(obj.matrixWorld);
  triangle(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,false,obj.name!=='Avenue deck');
 }
});
window.surveyPart=([meta,count,width,raw])=>{
 const bytes=gunzipSync(Uint8Array.from(atob(raw),x=>x.charCodeAt(0)));
 const ids=width===2?new Uint16Array(bytes.buffer,bytes.byteOffset,count):new Uint32Array(bytes.buffer,bytes.byteOffset,count);
 const data=new Uint16Array(bytes.buffer,bytes.byteOffset+count*width,(bytes.length-count*width)/2);
 const xyz=new Float32Array(data.length*3/5);
 for(let i=0;i<data.length/5;i++)for(let j=0;j<3;j++){
   const k=(j+1)%3;xyz[i*3+j]=meta.lo[k]+meta.scale[k]*data[i*5+k];
 }
 const terrain=meta.id[0]==='T';
 for(let j=0;j<count;j+=3){
  const a=ids[j]*3,b=ids[j+1]*3,c=ids[j+2]*3;
  triangle(xyz[a],xyz[a+1],xyz[a+2],xyz[b],xyz[b+1],xyz[b+2],xyz[c],xyz[c+1],xyz[c+2],terrain,false);
 }
};
window.exportWalk=()=>{
 // Erode the support under the entire pair. Use the measured slope of each
 // staircase instead of the individual tread heights at the two stair runs.
 for(const p of cells.values()){
  // Bridge abutment at 937 m has a 23 cm discontinuity between survey tiles.
  // Use the connected approach ramp, leaving the side rails in the obstacle mask.
  if(p.onStair||p.s>935&&p.s<940&&p.floor!==null)p.floor=p.ref;
  if(p.z>490&&p.z<807&&wet.some(poly=>inside(p.x,p.z,poly)))p.solid=true;
 }
 const offsets=[],narrow=[];
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
  if(i*i+j*j<=10)offsets.push(i*stride+j);
  if(i*i+j*j<=5)narrow.push(i*stride+j);
 }
 const good=new Map();
 for(const [n,p] of cells){
  if(p.tooFar||p.solid||p.floor===null)continue;
  if((p.onStair?narrow:offsets).some(d=>{const b=cells.get(n+d);return !b||b.solid||b.floor===null||(!b.onStair&&!p.onStair&&abs(b.floor-p.floor)>.184)}))continue;
  good.set(n,p);
 }
 const seeds=new Map(),components=[];
 let queue=[],miss=[],gap=-1;
 for(let i=0;i<=length*5;i++){
  let p=pairPoint(i/5),n=key(p),safe=good.get(n);
  if(!safe){
   if(gap===-1)gap=i;
  }else{
   if(gap>=0){miss.push([gap/5,i/5]);gap=-1}
   if(!seeds.has(n)){seeds.set(n,1);queue.push(n)}
  }
 }
 const step=[1,stride,-1,-stride],pass=(a,b)=>b&&abs(b.floor-a.floor)<(a.onStair||b.onStair?.34:.18);
 for(let n of good.keys()){
  if(good.get(n).seen)continue;
  const q=[n];good.get(n).seen=true;let lo=length,hi=0,access=false;
  for(let i=0;i<q.length;i++){
   const k=q[i],a=good.get(k);lo=min(lo,a.s);hi=max(hi,a.s);
   if(seeds.has(k))access=true;
   for(let d of step){
    const b=good.get(k+d);if(!pass(a,b)||b.seen)continue;
    b.seen=true;q.push(k+d);
   }
  }
  if(q.length>=15&&access)components.push([round(lo),round(hi),q.length]);
 }
 for(let i=0;i<queue.length;i++){
  const n=queue[i],a=good.get(n);
  for(let j=0;j<4;j++){
   const k=n+step[j],b=good.get(k);if(seeds.has(k)||!pass(a,b))continue;
   seeds.set(k,1);b.back=(j+2)%4+1;queue.push(k);
  }
 }
 const data=[],ordered=queue.sort((a,b)=>a-b);
 for(let i=0;i<ordered.length;){
  const n=ordered[i],start=i;
  while(ordered[i]===n+i-start)i++;
  data.push(n>>13,n%stride,i-start);
  for(let j=start;j<i;j++){
   const a=good.get(ordered[j]);
   data.push(round(a.floor*100)+(a.back||0)*1024+(a.onStair?8192:0),round(a.s*10));
  }
 }
 const raw=new Uint8Array(new Uint16Array(data).buffer);
 let out='';for(let i=0;i<raw.length;i+=8192)out+=String.fromCharCode(...raw.subarray(i,i+8192));
 const missing=trip.flatMap(([,,s],i)=>{
  const n=key(pairPoint(s));
  return [0,...offsets].some(d=>seeds.has(n+d))?[]:[i+1];
 });
 return {blob:btoa(out),report:{cells:ordered.length,missing,components:components.slice(0,30),gaps:miss.slice(0,25)}};
};
