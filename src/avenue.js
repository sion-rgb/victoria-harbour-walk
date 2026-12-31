import * as T from 'three';
import {place} from './bob.js';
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
   // Give the longer leaves a folded spine and tapered tip, inside the planter.
   if(j%3===0){
    const mid=p.clone().addScaledVector(tip,.73),end=p.clone().addScaledVector(tip,1.18);
    mid.y+=.09*scale;end.y-=.13*scale;
    for(const d of [-1,1]){
      const edge=mid.clone().addScaledVector(w,d*.23);edge.y-=.034*scale;
      g.face([p,mid,edge],tint(color,d>0?1.085:.74),leaf);
      g.face([edge,mid,end],tint(color,d>0?1.17:.82),leaf);
    }
   }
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
  const fit=place(g,p.x,p.y,p.z,a,diam,1,L);
  fit('basin',pale,rock);fit('reveal',0x716759,satin);fit('rimSoil',0x383525);
  const n=deep?9:6;
  for(let j=0;j<n;j++){
    const t=j*TAU/n;
    const P=ellipse(p,diam*.31,L*.39,a,t);P.y+=.973;
    planting(g,P,rand(.57,1.08),j%2===0);
  }
}
function bowls(g,s,x){
 const p=at(s,x);soft(g,p,1.02,1.05);
 place(g,p.x,p.y,p.z)('bowl',pale,rock);
 for(let i=0;i<6;i++){
  const q=ellipse(p,.31,.31,0,i*TAU/6);q.y+=.342;
  planting(g,q,.688,false);
 }
}
function seatRibbon(g,s,L=12){
 let last;
 const a=coastAngle(s),p=at(s,1.78);
 soft(g,p,1.15,L*.64,a);
 const bands=[[-.51,.219],[-.62,.33],[-.622,.427],[-.608,.461],[.608,.461],[.62,.425],[.62,.361],[.534,.219]];
 const steps=compact?26:44;
 for(let i=0;i<=steps;i++){
  let t=i/steps,z=L*(t-.5),f=.82+.14*sin(t*7)-.27*Math.pow(Math.abs(2*t-1),7);
  if(i===0||i===steps||i%6===3){
   const foot=at(s-z,1.38+.28*sin(4.5*t));
   place(g,foot.x,foot.y,foot.z,a)('seatFoot',0x585553,satin,0,0,0,f,.99,1);
  }
  const v=bands.map(([w,h])=>at(s-z,1.38+.28*sin(4.5*t)+w*f,h));
  if(last){
   if(i%4===0){
    const top=last[3].clone().lerp(last[4],.5);top.y+=.002;
    // A narrow joint across, not along, each section of the bench.
    place(g,top.x,top.y,top.z,a+Math.PI/2)('trim5',0x796856,satin,0,-.004,0,.34,.36,last[3].distanceTo(last[4])*.985);
   }
   g.face([last[0],v[0],v.at(-1),last.at(-1)],0x716964,rock);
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
  const fit=place(g,o.x,o.y,o.z,angle);
  fit('ribs',0xd3d7d7,silver);
  fit('slats',0xb6bfc1,silver);
  fit('noseRail',0x9ba7aa,satin);
  if(!compact)fit('ribbon',0xffdfa2,LAMP);
  for(let i=0;i<8;i++){
    const u=i/3.5-1;
    fit('flange',0x858781,silver,u*u*.29,.99,u*1.615);
  }
  planter(g,s,2.61,1.41,true);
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
   if(q===s)g.pole(Q(1.057,-.251,-.019),Q(1.057,-.251,.019),.074,0x675d57,satin,.074,8);
   g.loft(section(.045,.117),section(.341,.117),0x918778,silver,true);
 }
 if(outer&&s%4===0){
  const P=p(s+.422,1.156,-.252);
  const dx=V(.178,0,0),L=V(coast(s)-coast(s+1),0,1).normalize().multiplyScalar(.211);
  P.y+=.018;
  const fit=place(g,P.x,P.y-.018,P.z,coastAngle(s));
  fit('tablet',0xb08758,12);
  for(const x of [-.151,.151])for(const z of [-.18,.18])
    fit('bolt',0xccaf81,12,x,.016-.246*x,z,.68,.68,.68);
  const pt=(a,b)=>P.clone().addScaledVector(dx,a).addScaledVector(L,b).addScaledVector(base,-a*.044);
  g.face([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],0x996a43,27);
 }
}
function pole(g,lights,s){
 const p=at(s,span(s)-1.1);
 const fit=place(g,p.x,p.y,p.z);
 fit('lampFoot',0x807b75,silver);
 g.post(p.x,p.y+.19,p.z,.099,3.528,0xa9a9a3,silver,.071,10);
 fit('lantern',0x838278,silver,0,3.9);
 fit('opal',0xfff5e8,LAMP,0,3.9);
 fit('cage',0x7c7b71,silver,0,3.9);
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
 const fit=place(g,p.x,p.y,p.z);
 fit('litter',0x878b8a,silver);fit('litterTop',0x383c3d,satin);fit('lip',0x9f9482,satin);
 g.box(p.x-.231,p.y+.716,p.z,.04,.157,.259,0x212125);
}
const shelters=[364,420,462],beds=[342,374,408,438,452],pots=[378,404,426,454];
const benches=[340,386,412,432,458];
// The planted islands are offset towards the hotels, while the folded seats
// project into the seaward lane. Ease around the ends before reaching them.
export function clearAvenue(p){
 const s=1378-p.z;
 if(s<328||s>482||p.y>4.3)return;
 const edge=coast(s),x=p.x-edge;
 if(x<-.6||x>11.65)return;
 let lo=.79,hi=9.74;
 const influence=(pos,L)=>1-T.MathUtils.smoothstep(abs(pos-s),L+.4,L+1.94);
 for(const t of benches)lo=Math.max(lo,.79+2.04*influence(t,t===386?5.5:4));
 for(const t of pots)lo=Math.max(lo,.79+2.02*influence(t,.95));
 for(const t of shelters)hi=Math.min(hi,9.74-2.8*influence(t,2.65));
 for(const t of beds)hi=Math.min(hi,9.74-2.57*influence(t,1.88));
 hi=Math.min(hi,9.74-2.7*influence(398.42,2.18));
 p.x=edge+T.MathUtils.clamp(x,lo,hi);
}
export function avenue(scene,material,uniforms){
 const cells=[],floor=new Batch();
 for(let start=328;start<482;start+=26){
   const g=new Batch(),lights=new Lights(),group=new T.Group();scene.add(group);
   for(let s=start;s<Math.min(482,start+26);s+=2){
    rail(g,s,true);
    const deck=(q,w)=>at(q,w,-.005);
    floor.face([deck(s,.05),deck(s+2,.05),deck(s+2,10.37),deck(s,10.37)],0xb4a098,20);
    if(s<330||s>=338)rail(g,s,false);
    if(shelters.includes(s))canopy(g,s);
    if(beds.includes(s))planter(g,s);
    if(s===398)planter(g,398.42,1.94,1.32);
    if(pots.includes(s))bowls(g,s,1.44);
    if([344,376,392,412,438,458].includes(s))pole(g,lights,s);
    if(s===400)pole(g,lights,401.96);
    if([316,414,446].includes(s))bin(g,s-1);
    if(benches.includes(s))seatRibbon(g,s,s===386?11:8);
    if(s===398){parasol(g,398.9,8.74,0xece9e5);parasol(g,399.64,8.86,0xdfd9cc)}
   }
   g.mesh(material,group,'Avenue '+start);
   if(lights.points.length)lights.mesh(uniforms,group);
   cells.push([group,start+13]);
 }
 // The continuous walking surface stays visible beyond the detail range.
 floor.mesh(material,scene,'Avenue deck');
 return s=>{for(const [group,x] of cells)group.visible=abs(s-x)<(compact?101:145)};
}
