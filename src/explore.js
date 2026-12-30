import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import pack from './footways.bin';
import {length,pairPoint} from './route.js';

// Ranges of walkable cells, grouped by northing. Decompress on the first
// request only. Two shorts per legal cell, no texture or per-frame raycasts.
const pitch=5,dirs=[[0,0],[0,1],[1,0],[0,-1],[-1,0]];
let rows;
export function readGrid(){
 if(rows)return rows;
 const bytes=gunzipSync(pack),data=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2);
 rows=[];
 for(let i=0;i<data.length;){
  const x=data[i++],z=data[i++],size=data[i++];
  (rows[x]??=[]).push({z,end:z+size,data:data.subarray(i,i+size*2)});
  i+=size*2;
 }
 return rows;
}
export function ground(x,z){
 const i=Math.round(x*pitch),j=Math.round(z*pitch),line=rows?.[i];
 if(!line)return;
 for(const row of line){
  if(j<row.z)return;
  if(j>=row.end)continue;
  const index=(j-row.z)*2,code=row.data[index];
  return {i,j,height:(code&1023)*.01,back:(code>>10)&7,stairs:!!(code&8192),s:row.data[index+1]*.1};
 }
}
const canStep=(a,b)=>b&&Math.abs(a.height-b.height)<(a.stairs||b.stairs?.35:.19);
const direction=s=>pairPoint(s+.92).sub(pairPoint(s-.92));
function nearest(p){
 for(let r=0;r<=22;r++){
  let best,dist=Infinity;
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
   if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
   const c=ground(p.x+i/pitch,p.z+j/pitch);
   if(!c||Math.abs(c.height-p.y)>.59)continue;
   const d=(c.i/pitch-p.x)**2+(c.j/pitch-p.z)**2;
   if(d<dist){best=c;dist=d}
  }
  if(best)return best;
 }
}
export function explore(s,heading){
 readGrid();
 const p=pairPoint(s),entry=nearest(p);
 if(!entry)return;
 if(!ground(p.x,p.z)){p.x=entry.i/pitch;p.z=entry.j/pitch}
 p.y=entry.height;
 const tangent=direction(s);
 const actor={p,s,heading:heading??Math.atan2(tangent.x,tangent.z),
  step:0,travel:0,cell:entry,returning:false,done:false,queue:[],narrow:entry.stairs?1:0,blocked:false};
 function step(x,z){
  const a=actor.cell,b=ground(x,z);
  if(!canStep(a,b))return false;
  if(a.i!==b.i&&a.j!==b.j&&(!canStep(a,ground(p.x,z))||!canStep(a,ground(x,p.z))))return false;
  p.x=x;p.z=z;actor.cell=b;return true;
 }
 function back(){
  if(actor.returning)return;
  actor.returning=true;
  let c=actor.cell;
  // The stored arrows form a breadth-first tree to legal points on the
  // guided route. Follow it around furniture rather than through it.
  for(let i=0;c.back&&i<256;i++){
   const [dx,dz]=dirs[c.back];
   const x=(c.i+dx)/pitch,z=(c.j+dz)/pitch;
   actor.queue.push({x,z});
   c=ground(x,z);
  }
  actor.goal=c.s;
 }
 function move(dt,forward,side,yaw){
  const prevX=p.x,prevZ=p.z,limit=dt*(actor.cell.stairs?.95:actor.returning?2.05:1.38);
  if(actor.returning){
   let left=limit;
   while(actor.queue.length&&left>0){
    const target=actor.queue[0],x=target.x-p.x,z=target.z-p.z,d=Math.hypot(x,z);
    if(d<=left){step(target.x,target.z);left-=d;actor.queue.shift()}
    else{step(p.x+x*left/d,p.z+z*left/d);left=0}
   }
   actor.done=!actor.queue.length;
  }else if(forward||side){
   const k=limit/Math.max(1,Math.hypot(forward,side));
   const dx=k*(side*Math.cos(yaw)-forward*Math.sin(yaw));
   const dz=k*(-side*Math.sin(yaw)-forward*Math.cos(yaw));
   const count=Math.ceil(Math.hypot(dx,dz)/.078);
   for(let i=0;i<count;i++){
    const x=dx/count,z=dz/count;
    if(step(p.x+x,p.z+z))continue;
    // Try the longer tangent first, then the shorter one.
    if(Math.abs(x)>Math.abs(z))step(p.x+x,p.z)||step(p.x,p.z+z);
    else step(p.x,p.z+z)||step(p.x+x,p.z);
   }
  }
  const dx=p.x-prevX,dz=p.z-prevZ;
  actor.step=Math.hypot(dx,dz);actor.travel+=actor.step;
  actor.blocked=!!(forward||side)&&actor.step<.0001&&!actor.returning;
  if(actor.step>.00001){
   actor.heading=Math.atan2(dx,dz);
   // The Space Museum spur doubles back. Prefer the existing approach at a tie.
   const next=actor.cell.s,prior=actor.s;
   if(Math.abs(next-prior)>5&&prior>1122&&prior<1320){
    let best=next,score=pairPoint(next).distanceToSquared(p)+.72;
    for(let i=-3;i<=3;i++){
     const near=prior+i*.25,d=pairPoint(near).distanceToSquared(p);
     if(d<score){score=d;best=near}
    }
    actor.s=best;
   }else actor.s=Math.min(next,length);
  }
  actor.narrow+=Math.sign(+actor.cell.stairs-actor.narrow)*Math.min(dt*2.6,Math.abs(+actor.cell.stairs-actor.narrow));
  p.y+=(actor.cell.height-p.y)*(1-Math.exp(-dt*16));
 }
 return Object.assign(actor,{move,back});
}

// One pointer steers the thumbstick, leaving another free to pan the view.
export function joystick(el,start){
 let pointer;
 const stick={x:0,y:0,reset};
 function reset(){
  pointer=undefined;stick.x=stick.y=0;
  el.style.removeProperty('--dx');el.style.removeProperty('--dy');
 }
 function position(e){
  if(e.pointerId!==pointer)return;
  const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const r=Math.hypot(x,y),span=b.width*.32;
  const k=Math.min(1,Math.max(0,(r-4)/(span-4)))/(r||1);
  stick.x=x*k;stick.y=-y*k;
  el.style.setProperty('--dx',stick.x*span+'px');el.style.setProperty('--dy',-stick.y*span+'px');
 }
 el.onpointerdown=e=>{
  if(pointer!==undefined||e.button!==0)return;
  start();pointer=e.pointerId;el.setPointerCapture(pointer);position(e);
 };
 el.onpointermove=position;
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(e.pointerId===pointer)reset()};
 el.oncontextmenu=e=>e.preventDefault();
 return stick;
}
