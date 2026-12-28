import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import pack from './harbour.bin';

// Metres, Y up. The embedded dictionary stores a single mesh per part,
// regardless of how often it is used along the route.
const raw=gunzipSync(pack);
const start=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true);
export const [parts,frontages]=JSON.parse(new TextDecoder().decode(raw.subarray(4,start)));
const data=new Int16Array(raw.buffer,raw.byteOffset+start,(raw.length-start)/2);

// Append indexed geometry to the existing world batch or an animated joint.
// Scale the inverse transpose as well: long rails must retain rounded highlights.
export function place(g,x,y,z,angle=0,sx=1,sy=1,sz=1){
 const c=Math.cos(angle),s=Math.sin(angle),world=!!g.data;
 return (name,col,kind=0,dx=0,dy=0,dz=0,w=1,h=1,d=1)=>{
  const [base,count,num,units]=parts[name];
  const r=Array.isArray(col)?col[0]:(col>>16)/255;
  const green=Array.isArray(col)?col[1]:(col>>8&255)/255;
  const b=Array.isArray(col)?col[2]:(col&255)/255;
  const first=world?g.data.length/13:g.p.length/3;
  const W=sx*w,H=sy*h,D=sz*d;
  const ox=x+c*dx*sx+s*dz*sz,oz=z-s*dx*sx+c*dz*sz;
  let k=base;
  for(let i=0;i<count;i++,k+=6){
   const a=data[k]*W/units,e=data[k+1]*H/units,f=data[k+2]*D/units;
   const X=ox+c*a+s*f,Y=y+dy*sy+e,Z=oz-s*a+c*f;
   if(world){
    const u=data[k+3]/W,v=data[k+4]/H,t=data[k+5]/D;
    const len=1/Math.sqrt(u*u+v*v+t*t||1);
    g.data.push(X,Y,Z,(c*u+s*t)*len,v*len,(c*t-s*u)*len,r,green,b,f+.5,e+.5,kind,0);
   }else{
    g.p.push(X,Y,Z);g.colors.push(r,green,b);g.uvs.push(0,0,kind);
   }
  }
  for(let i=0;i<num;i++)g.indices.push(first+data[k+i]);
 };
}
