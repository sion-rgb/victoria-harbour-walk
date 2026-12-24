import * as T from 'three';
import {Batch,Lights,compact,TAU,sin,cos,abs,V,tint,rng,STEEL,NEON,LAMP,LEAF} from './kit.js';
const ground=3.442;
const coast=s=>109.42+.079*(476-s);
const coastAngle=s=>Math.atan(.079);
const span=s=>11.05;
const pale=0xdedbd0,metal=0xacacab,seat=0xb0a196,clay=0xa59e95;
const rock=21,satin=22,silver=23,slats=24,shadow=25,leaf=26;
const at=(s,x=0,y=0)=>V(coast(s)+x,ground+y,1378-s);
const rand=rng(877);
const base=V(0,1,0);
const ellipse=(p,x,z,a,t)=>p.clone().add(V(x*cos(t)*cos(a)+z*sin(t)*sin(a),0,z*sin(t)*cos(a)-x*cos(t)*sin(a)));
function bed(g,p,x,z,a,rings,count=36){
  let prev;
  for(let [y,f,c,k=rock] of rings){
    let next=Array.from({length:count},(_,i)=>ellipse(p,x*f,z*f,a,-i*TAU/count).addScaledVector(base,y));
    if(prev)g.loft(prev,next,c,k);
    prev=next;
  }
  for(let i=2;i<count;i++)g.face([prev[0],prev[i-1],prev[i]],0x393727);
}
function strip(g,a,b,w,h,c,k){
 const offset=V(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(w/2);
 const face=p=>[p.clone().sub(offset),p.clone().add(offset),p.clone().add(offset).addScaledVector(base,h),p.clone().sub(offset).addScaledVector(base,h)];
 g.loft(face(a),face(b),c,k,true);
}
function soft(g,p,w,d,rot=0,v=.60){
 let a=V(w*cos(rot),0,-w*sin(rot)),b=V(d*sin(rot),0,d*cos(rot)),c=p.clone().add(V(0,.009,0));
 g.face([c.clone().sub(a).sub(b),c.clone().add(a).sub(b),c.clone().add(a).add(b),c.clone().sub(a).add(b)],v===0?0x000000:[v,v,v],shadow);
}
export function planting(g,p,scale,burst=false){
 const count=burst?25:13;
 for(let j=0;j<count;j++){
   const t=rand(0,TAU),r=rand(.11,.81)*scale;
   const tip=V(cos(t)*r,rand(.34,.83)*scale,sin(t)*r);
   const w=V(sin(t),0,-cos(t)).multiplyScalar(rand(.16,.43)*scale);
   const a=burst?0x537340:0x375e2a;
   const b=burst?(j%5===1?0xaa653c:0x8b973e):0x7c9136;
   let color=tint(j%3?a:b,rand(.6,1.19)),q=p.clone().addScaledVector(tip,.45);
   g.face([p.clone().sub(w),p.clone().add(w),q.clone().add(w).add(tip),q.clone().sub(w).add(tip)],color,LEAF);
   if(burst){
     let v=w.clone().multiplyScalar(.161);
     let C=p.clone().add(tip),D=p.clone().addScaledVector(tip,1.45);
     C.y+=scale*.33;
     g.face([p,C.clone().sub(v),C.clone().add(v)],color,leaf);
     g.face([C.clone().sub(v),D,C.clone().add(v)],tint(color,1.16),leaf);
   }
 }
}
// Pale terrazzo planter and integrated seats.
function planter(g,s,L=1.85,diam=1.17,deep=false){
  const a=coastAngle(s),p=at(s,span(s)-2.05);
  soft(g,p,diam*1.63,L*1.4,a);
  bed(g,p,diam,L,a,[[.015,.88],[.12,.89,0x817f75],[.33,1.,0xc5beb4],[.4,1.,pale],[.45,.98,pale],[.45,.70,pale],[.51,.67,pale],[.95,.63,0xd3ccc0],[.99,.62,pale],[.99,.56,pale]]);
  const n=deep?9:6;
  for(let j=0;j<n;j++){
    const t=j*TAU/n;
    const P=ellipse(p,diam*.31,L*.39,a,t);P.y+=.973;
    planting(g,P,rand(.57,1.08),j%2===0);
  }
}
function bowls(g,s,x){
 const p=at(s,x);soft(g,p,1.02,1.05);
 bed(g,p,.79,.79,0,[[.01,.32],[.108,.6,0xbab3a7],[.23,.827,pale],[.401,1.,pale],[.45,.98,pale],[.45,.887,pale]],22);
 for(let i=0;i<6;i++){
  const q=ellipse(p,.31,.31,0,i*TAU/6);q.y+=.342;
  planting(g,q,.688,false);
 }
}
function seatRibbon(g,s,L=12){
 let last;
 const a=coastAngle(s),p=at(s,1.78);
 soft(g,p,1.15,L*.64,a);
 const bands=[[-.51,.025],[-.62,.33],[-.622,.427],[-.608,.461],[.608,.461],[.62,.425],[.62,.361],[.534,.025]];
 for(let i=0;i<=72;i++){
  let t=i/72,z=L*(t-.5),f=.82+.14*sin(t*7)-.27*Math.pow(Math.abs(2*t-1),7);
  const v=bands.map(([w,h])=>at(s-z,1.38+.28*sin(4.5*t)+w*f,h));
  if(last){
   for(let j=0;j<bands.length-1;j++){
     let mat=j===3?slats:rock;
     g.face([last[j],last[j+1],v[j+1],v[j]],j===3?seat:clay,mat,1,1);
   }
  }else for(let j=2;j<v.length;j++)g.face([v[0],v[j-1],v[j]],clay,rock);
  last=v;
 }
 for(let i=2;i<last.length;i++)g.face([last[0],last[i-1],last[i]],clay,rock);
}
// Eight sculpted ribs sweep up from the landward planter and curl across the path.
function canopy(g,s){
  const o=at(s,span(s)-2.09),angle=coastAngle(s);
  const P=(x,y,z)=>o.clone().add(V(x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle)));
  const spline=new T.CatmullRomCurve3([V(0,.85,0),V(.59,2.21,0),V(.96,3.52,0),V(.745,4.36,0),V(.11,5.04,0),V(-1.18,5.475,0),V(-2.78,5.52,0),V(-4.28,5.35,0),V(-5.78,4.93,0)]);
  function rib(u,t,dh=0,dz=0){
    let p=spline.getPoint(t);
    return P(p.x*.877+u*u*(.29-.71*t),p.y*1.135+dh-.309*u*u*Math.sin(t*1.47),u*(1.615+3.771*t)+dz);
  }
  for(let j=0;j<8;j++){
    const u=j/3.5-1;
    let prev;
    const steps=compact?21:31;
    for(let i=0;i<=steps;i++){
      const t=i/steps,depth=.209+.092*sin(t*3.14),w=.063;
      const segment=[rib(u,t,0,-w),rib(u,t,depth,-w),rib(u,t,depth,w),rib(u,t,0,w)];
      if(prev)g.loft(prev,segment,0xc6cbcd,silver);
      if(i===0||i===steps)g.face(segment,0xe1dddd,silver);
      prev=segment;
    }
  }
  for(let j=1;j<=22;j++){
    const t=j/23;
    for(let i=0;i<7;i++){
     const u=i/3.5-1,k=(i+1)/3.5-1;
     let a=rib(u,t,.08),b=rib(k,t,.08);
     strip(g,a,b,.126,.098,0x969fa1,silver);
     if(j%2===0&&j>7)strip(g,rib(u,t-.018,.136),rib(k,t-.018,.136),.147,.052,0xd1d7d8,silver);
    }
  }
  planter(g,s,2.61,1.41,true);
  for(let j=0;j<21;j++){
    let t=rand(0,.628);
    let p=rib(rand(.22,.96),t,-.17);
    planting(g,p,rand(.17,.4));
  }
}
function rail(g,s,outer){
 const offset=t=>outer?.106:span(t)-.16;
 const p=(t,y,x=0)=>at(t,offset(t)+(outer?1:-1)*x,y);
 const A=(h,x)=>p(s,h,x),B=(h,x)=>p(s+2,h,x);
 strip(g,A(.009,0),B(.009,0),.328,.288,0xb0a89c,rock);
 strip(g,A(.289,0),B(.289,0),.321,.041,0x665f58,satin);
 for(let i=0;i<7;i++){
   const y=.391+.097*i,x=-.33*(y-.29);
   g.pole(A(y,x),B(y,x),.0097,metal,satin,.0097,5);
 }
 strip(g,A(1.005,-.252),B(1.005,-.252),.139,.047,metal,satin);
 strip(g,A(1.057,-.252),B(1.057,-.252),.211,.074,0xaa9790,slats);
 g.pole(A(1.094,-.254),B(1.094,-.254),.069,0xa6908b,slats,.069,10);
 for(let q of [s,s+1]){
   let Q=(h,x,z)=>p(q+z,h,x);
   let section=(h,x)=>[Q(h,x-.049,-.043),Q(h,x+.048,-.043),Q(h,x+.048,.051),Q(h,x-.049,.051)];
   g.loft(section(.31,.008),section(1.059,-.254),0xb0a69c,silver,true);
   g.loft(section(.045,.117),section(.341,.117),0x918778,silver,true);
 }
 if(outer&&s%4===0){
  const P=p(s+.422,1.156,-.252);
  const dx=V(.178,0,0),L=V(coast(s)-coast(s+1),0,1).normalize().multiplyScalar(.211);
  P.y+=.01;
  const pt=(a,b)=>P.clone().addScaledVector(dx,a).addScaledVector(L,b).addScaledVector(base,-a*.044);
  g.face([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],0x996a43,27);
 }
}
function pole(g,lights,s){
 const p=at(s,span(s)-1.1);
 g.post(p.x,p.y,p.z,.108,3.68,0x878781,silver,.076,14,true);
 g.post(p.x,p.y+3.68,p.z,.078,.396,0xe8e7db,LAMP,.078,13,true);
 g.post(p.x,p.y+4.076,p.z,.09,.121,0x817c75,silver,.09,14,true);
 g.post(p.x,p.y,p.z,.155,.117,0x83827c,silver,.152,12,true);
 p.y+=3.9;lights.add(p,3.28,0xffd792,1.69);
}
function parasol(g,s,x,shade){
 const p=at(s,x);
 g.post(p.x,p.y,p.z,.033,3.29,0x867462,silver,.037,7,true);
 for(let i=0;i<12;i++){
   let a=i/12*TAU,b=(i+1)/12*TAU;
   const q=(u,r,h)=>p.clone().add(V(r*cos(u),h,r*sin(u)));
   g.face([q(a,.198,1.86),q(b,.169,1.77),q(b,.066,3.27),q(a,.06,3.27)],shade,rock);
   g.face([q(a,.226,1.22+.12*sin(2*a)),q(b,.211,1.21+.13*cos(2*b)),q(b,.106,1.83),q(a,.11,1.83)],shade,rock);
 }
}
function bin(g,s){
 const p=at(s,span(s)-1.25);
 g.post(p.x,p.y,p.z,.236,.965,0x878b8a,silver,.253,19,true);
 g.post(p.x,p.y+.966,p.z,.251,.062,0x434345,satin,.141,19,true);
 g.box(p.x-.231,p.y+.802,p.z,.04,.136,.279,0x212125);
}
export function avenue(scene,material,uniforms){
 const cells=[];
 for(let start=328;start<482;start+=26){
   const g=new Batch(),lights=new Lights(),group=new T.Group();scene.add(group);
   for(let s=start;s<Math.min(482,start+26);s+=2){
    rail(g,s,true);
    const deck=(q,w)=>at(q,w,-.005);
    g.face([deck(s,.05),deck(s+2,.05),deck(s+2,10.37),deck(s,10.37)],0xb4a098,20);
    if(s<330||s>=338)rail(g,s,false);
    if([364,420,462].includes(s))canopy(g,s);
    if([342,374,408,438,452].includes(s))planter(g,s);
    if(s===398)planter(g,398.42,1.94,1.32);
    if([326,378,404,426,454].includes(s))bowls(g,s,1.44);
    if([344,376,392,412,438,458].includes(s))pole(g,lights,s);
    if(s===400)pole(g,lights,401.96);
    if([316,414,446].includes(s))bin(g,s-1);
    if([340,386,412,432,458].includes(s))seatRibbon(g,s,s===386?11:8);
    if(s===398){parasol(g,398.9,8.74,0xece9e5);parasol(g,399.64,8.86,0xdfd9cc)}
   }
   g.mesh(material,group,'Avenue '+start);
   if(lights.points.length)lights.mesh(uniforms,group);
   cells.push([group,start+13]);
 }
 return s=>{for(const [group,x] of cells)group.visible=abs(s-x)<164};
}

