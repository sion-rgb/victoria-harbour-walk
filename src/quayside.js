import * as T from 'three';
import { Batch, V, STEEL, LAMP, TAU, sin, cos, rng, tint, compact, WOOD, LEAF } from './kit.js';
const pt=(e,n,h)=>V(n,h-1.38,e);
const cp=(v,y)=>V(v.x,v.y+y,v.z);
const rad=rng(40014);
// Stations on the rim of the surveyed seawall, [local easting, northing, mPD].
const sections=[
 [[672,134.94,4.05],[710,137.65,4.04],[741,139.69,4.04],[773,141.91,4.02],[785,143.84,4.04],[844,148,4.06],[850,145.78,3.9]],
 [[850,145.78,3.9],[855,141.45,3.92],[865,132.88,4.17],[875,124.27,4.51],[882,118.16,4.77],[886,114.69,4.81],[890,111.94,4.81],[895,110.05,4.81],[896,109.99,4.81]],
 [[1050,121.28,4.81],[1055,122.97,4.81],[1060,126.51,4.81],[1065,132.2,4.81],[1124.9,202.4,4.81],[1128.75,207.06,4.82]],
 [[1128.75,207.06,4.83],[1140,221.15,4.84],[1179,267.06,4.85],[1185,275.2,4.85],[1190,283.7,4.85],[1195,292.5,4.85],[1200,303.28,4.85],[1205,315.85,4.86],[1210,330.23,4.86],[1220,358.2,4.85],[1230,385.87,4.85],[1236,402.48,4.86],[1240,409.4,4.77],
 [1250,421.82,4.57],[1270,446.9,4.29],[1290,470.3,4.01],[1310,487.45,4],[1320,495.88,4],[1350,523.36,3.98],[1390,559.35,3.98],[1425,590.28,4],[1450,613.06,4.04],[1470,630.8,4.04],[1510,666.56,4.05],[1540,693.46,4.04],[1580,728.94,4.08],[1625,769.35,4.08],[1640,782.6,4.034],[1648,789.65,4.05],[1650,790.12,4.05],[1653,779.03,4.04],[1675,782.28,4.04],[1680,796.48,4.02],[1683,823.16,4.04],[1713,849.15,4.03],[1749,849.38,4.04]],
 [[1040.17,131.7,4.81],[1040.17,148.52,4.81]],
 [[1046.41,132.8,4.81],[1046.41,148.52,4.81]],
 [[1120.4,207.15,4.81],[1056.8,133.82,4.81],[1050,132.22,4.81],[1046.41,132.8,4.81]],
 [[896,120.7,4.81],[890,122.4,4.8],[886,125.3,4.73],[860,153.9,3.95]]
];
function barriers(scene,mat){
 const silver=0xb7b9b3,gray=0x8b8f90;
 for(const [index,shape] of sections.entries()){
  const avenue=index!==0&&index!==3;
  const points=shape.map(q=>pt(...q)),g=new Batch();
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],l=a.distanceTo(b),n=Math.max(1,Math.round(l/1.94));
   let dir=b.clone().sub(a).normalize(),side=V(-dir.z,0,dir.x);
   function place(v,h,d=0){return cp(v,h).addScaledVector(side,d)}
   const rail=(h,r,metal,color=silver,off=0)=>g.pole(place(a,h,off),place(b,h,off),r,color,metal,r,9,true);
   rail(1.108,avenue?.075:.055,avenue?24:STEEL,avenue?0xb59e93:silver,.095);
   rail(.933,.021,STEEL,silver,.079);
   rail(.147,.043,STEEL,gray);
   for(let j=1;j<6;j++)rail(.157+j*.129,.012,STEEL,silver,.013*j);
   for(let j=0;j<n;j++){
     const base=a.clone().lerp(b,j/n);
     g.pole(cp(base,-.12),cp(base,.16),.081,gray,STEEL,.078,8);
     g.pole(cp(base,.076),place(base,1.1,.095),.048,gray,STEEL,.042,8);
     if(!avenue)g.pole(cp(base,.023),cp(base,.062),.122,0x797c80,STEEL,.11,8,true);
   }
  }
  g.mesh(mat,scene,'Promenade railing '+index);
 }
}
// Fan palms beside the twin reflecting pools.
function palms(g,b,h){
 let top=cp(b,h);top.z+=rad(-.34,.34);
 g.pole(b,top,.167,0x8c7962,WOOD,.091,9);
 for(let j=0;j<23;j++){
  let t=j*2.4,r=rad(1.4,2.75),a=rad(.26,1.77),d=rad(.62,2.94);
  let prev;
  const colour=tint(j%3?0x506445:0x766c4b,rad(.78,1.13));
  for(let i=0;i<=8;i++){
    let f=i/8,l=r*f,p=top.clone().add(V(l*cos(t),a*Math.sin(f*2.33)-d*f*f,l*sin(t)));
    if(prev){
      g.pole(prev,p,.025,colour,0,.014,4);
      for(let k=0;k<4;k++){
       const base=prev.clone().lerp(p,k*.25);
       for(let dir of [1,-1]){
        let w=dir*(.155+.347*Math.sin(f*2.86))*rad(.78,1.13);
        const tip=base.clone().add(V(.217*cos(t)-w*sin(t),-.37*f+rad(-.16,.02),.217*sin(t)+w*cos(t)));
        g.face([base,base.clone().add(V(.116*cos(t),.017,.116*sin(t))),tip],tint(colour,rad(.63,1.36)));
       }
      }
    }
    prev=p;
  }
 }
}
function trees(g,b,h){
 const trunk=cp(b,h*.54);g.pole(b,trunk,.2,0x746251,WOOD,.135,7);
 for(let i=0;i<10;i++){
  let angle=i*2.4,tip=cp(trunk,h*rad(.17,.52)).add(V(rad(.5,2.8)*cos(angle),0,rad(.5,2.82)*sin(angle)));
  g.pole(trunk,tip,.092,0x5c5047,WOOD,.031,5);
  for(let j=0;j<(compact?9:14);j++){
    const p=tip.clone().add(V(rad(-1.24,1.24),rad(-.48,.97),rad(-1.21,1.21)));
    const k=rad(0,TAU),r=rad(.87,1.59);
    const u=V(cos(k)*r,rad(-.23,.23),sin(k)*r),v=V(-sin(k)*.65,r*.85,cos(k)*.65);
    g.face([p.clone().sub(u).sub(v),p.clone().add(u).sub(v),p.clone().add(u).add(v),p.clone().sub(u).add(v)],tint(j%2?0x79864c:0x4e754f,rad(.64,1.21)),LEAF);
  }
 }
}
function landscaping(scene,mat){
 let g=new Batch();
 for(let i=0;i<8;i++)for(let sign of [-1,1]){
    const e=525.5+i*5.68+sign*4.71,n=177.8-i*4.52+sign*5.9;
    palms(g,pt(e,n,4.13),rad(6.9,9.31));
 }
 for(let [e,n] of [[524,199],[531,196],[537,193],[542,189],[549,187],[555,184],[562,178],[565,172],[571,169],[574,165],[577,157],[584,149],[580,150],[514,206],[497,208]]){
   trees(g,pt(e,n,4.13),rad(5.2,8.72));
 }
 g.mesh(mat,scene,'Cultural centre plaza');
 g=new Batch();
 for(let [e,n] of [[845,163],[852,169],[848,176],[837,174],[807,155.1],[786,152],[765,151],[744,148],[738,148],[671,167],[685,185],[713,214],[719,217],[804,241],[810,242],[816,246]]){
   trees(g,pt(e,n,4),rad(4.6,7));
 }
 g.mesh(mat,scene,'Museum trees');
 g=new Batch();
 for(let e=1274;e<1640;e+=14){
   if([1344,1358,1414,1484].includes(e))continue;
   const b=pt(e,.894*(e-1290)+484.2,4.06);
   trees(g,b,rad(4.4,6.46));
 }
 g.mesh(mat,scene,'East promenade');
}
// Legible replacement for the 4.14 m wayfinding panel on the model, between the two blue posts.
function sign(scene){
 const bitmap=document.createElement('canvas');bitmap.width=1536;bitmap.height=174;
 const c=bitmap.getContext('2d');
 const grad=c.createLinearGradient(0,0,0,174);grad.addColorStop(0,'#225a89');grad.addColorStop(.48,'#3977a3');grad.addColorStop(1,'#244f7c');
 c.fillStyle=grad;c.fillRect(0,0,1536,174);c.lineWidth=5;c.strokeStyle='#27415d';c.strokeRect(0,0,1536,174);
 c.fillStyle='#a93937';c.beginPath();c.arc(197,87,77,0,TAU);c.fill();
 c.fillStyle='#ced8d9';c.beginPath();
 for(let i=0;i<10;i++){const r=i%2===0?30:72;c.lineTo(197+r*sin(i*Math.PI/5),87-r*cos(i*Math.PI/5))}c.closePath();c.fill();
 c.font='600 61px "Microsoft JhengHei", Arial, sans-serif';c.textAlign='center';
 c.fillText('天星小輪往中環及灣仔',795,72);c.font='bold 63px Arial';c.fillText('Star Ferry to Central & Wan Chai',795,148);
 c.beginPath();for(let [x,y] of [[1346,64],[1404,64],[1404,29],[1471,87],[1404,145],[1404,111],[1346,111]])c.lineTo(x,y);c.fill();
 let map=new T.CanvasTexture(bitmap);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(4.126,.462),new T.MeshBasicMaterial({map}));
 panel.position.copy(pt(450.301,189.204,5.972));panel.rotation.y=1.13;scene.add(panel);
}
// Local axes are parallel and perpendicular to the boarding islands.
// Parked and moving double deckers use the same two floors and window bays.
export function doubleDecker(mat,scene,body,name){
 const glass=19,paint=11,steel=STEEL;
  const g=new Batch();
  function row(y,r,d,front){
    return [V(-r,y,d-.22),V(-r+.19,y,d),V(r-.19,y,d),V(r,y,d-.22),V(r,y,-front+.31),V(r-.24,y,-front),V(-r+.24,y,-front),V(-r,y,-front+.31)];
  }
  const strips=[[.27,1.17,5.95,5.79],[.39,1.23,5.96,5.89],[1.09,1.249,5.96,5.9],[2.16,1.245,5.96,5.94],[2.83,1.231,5.96,5.89],[4.03,1.221,5.9,5.76],[4.215,1.193,5.84,5.62],[4.32,1.05,5.8,5.53]];
  const rings=strips.map(q=>row(...q));
  for(let i=1;i<rings.length;i++){
   let win=i===3||i===5;
   g.loft(rings[i-1],rings[i],win?0x17232c:body,win?glass:paint,i===rings.length-1,1.,1.);
  }
  for(let k of [-1,1]){
   for(let z of [-3.39,2.39,3.83]){
     const q=t=>V(k*t,.499,z);
     g.pole(q(1.04),q(1.278),.5,0x191921,0,.5,15,true);
     g.pole(q(1.28),q(1.298),.289,0x858582,steel,.29,11,true);
     g.pole(q(1.29),q(1.316),.134,0x48464b,0,.129,9,true);
   }
   for(let z=-5.59;z<5.75;z+=1.24){
     for(const h of [1.62,3.43]){
      g.box(k*1.252,h,z,.052,1.19,.085,0x101623);
      g.box(k*1.262,h+.38,z+.585,.043,.036,1.18,0x888579,steel);
     }
   }
   for(let i=0;i<11;i++)g.box(k*1.262,.49+.069*i,5.02,.028,.051,1.25,0x342d34);
   g.box(k*1.259,2.265,0,.035,.049,11.36,0xc9c5bd,paint);
   g.box(k*.856,.675,-5.907,.437,.129,.092,0xffecbc,LAMP);
   g.box(k*.94,.88,5.943,.137,.767,.086,0xc72113,4);
   g.pole(V(k*1.14,2.34,-5.74),V(k*1.48,2.39,-6.13),.045,0x262936,0,.038,5);
   g.box(k*1.49,2.26,-6.11,.18,.38,.147,0x262731);
   for(let z of [-4.81,.41]){
     g.box(-1.268,1.393,z,.043,1.974,1.12,0x191d22,glass);
     g.box(-1.291,1.393,z,.033,1.978,.062,0x242022);
   }
  }
  for(let z=-4.73;z<=4.73;z+=.19)g.box(1.26,.716,z,.019,.017,.154,0xa69d92,steel);
  g.box(0,1.625,5.964,2.352,.837,.07,body,paint);
  for(let j=0;j<7;j++)g.box(0,.667+.064*j,5.97,1.19,.032,.031,0x1e2428);
  g.box(0,4.365,.74,1.781,.186,5.635,0x8d9094,steel);
  g.box(0,2.49,-5.939,2.09,.562,.033,0x151722);
  g.box(0,.535,5.975,.55,.145,.061,0xeaba43,paint);
  for(let i=0;i<15;i++)g.box((i-7)*.111,2.478,-5.966,.06,rad(.039,.198),.025,0xfa9729,4);
  return g.mesh(mat,scene,name);
}
function terminus(scene,mat){
 for(let [a,b,body] of [[208,476,0xb02323],[202.65,481,0xbea47d],[197.46,472,0x9c2428],[187.05,478,0xb69972],[181.85,475,0xb82829]]){
  const bus=doubleDecker(mat,scene,body,'Pier terminus');
  bus.position.copy(pt(.78*a+.626*b,-.626*a+.78*b,3.735));
  bus.rotation.y= .8945;
 }
}
// Close the back of the recessed arcade at its interior return. The source
// model contains the outer envelope and no shop interiors behind the columns.
function gallery(scene,mat){
 const g=new Batch();
 const lo=1100,hi=1129,back=275.8;
 g.box(back,8.0,(lo+hi)/2,.45,8.61,hi-lo,0x332d29,0);
 for(let i=0;i<9;i++){
    const z=lo+i*3.21;
    const a=back-.29;
    g.face([V(a,4,z),V(a,4,z+3.2),V(a,10.56,z+3.2),V(a,10.56,z)],0x503f36,38,2,2,i+.4);
    g.box(a-.13,7.47,z,.36,7.21,.106,0x4b4441,11);
    g.box(a-.17,10.83,z+1.6,.265,.079,3.2,0xffe0ad,LAMP);
 }
 for(let n=243;n<274;n+=5.8){
    for(let e of [1107,1122]){
      g.post(n,12.14,e,.148,.071,0xffe8cd,LAMP,.154,10,true);
    }
 }
 g.mesh(mat,scene,'Arcade');
}
// The northern edge of the 5A ground tile cuts across inland streets.
// Continue the road bed below the model to keep water out of those sightlines.
function inland(scene,mat){
 const g=new Batch();
 g.face([V(986,.86,995),V(986,.86,1750),V(1860,.86,1750),V(1860,.86,995)],0x494b50);
 g.mesh(mat,scene,'Inland ground');
}
export function quayside(scene,mat){
 inland(scene,mat);
 barriers(scene,mat);landscaping(scene,mat);sign(scene);terminus(scene,mat);gallery(scene,mat);
}
