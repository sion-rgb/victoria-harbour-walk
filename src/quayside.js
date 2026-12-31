import * as T from 'three';
import {plaza,angle as courtAngle} from './basins.js';
import {place as mount} from './bob.js';
import { Batch, Sectors, V, STEEL, LAMP, TAU, sin, cos, rng, tint, compact, WOOD, LEAF } from './kit.js';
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
 const cells=new Sectors(68);
 const silver=0xb7b9b3,gray=0x8b8f90;
 for(const [index,shape] of sections.entries()){
  const avenue=index!==0&&index!==3;
  const points=shape.map(q=>pt(...q));
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],l=a.distanceTo(b),n=Math.max(1,Math.round(l/1.94));
   const g=cells.at((a.x+b.x)/2,(a.z+b.z)/2);
   let dir=b.clone().sub(a).normalize(),side=V(-dir.z,0,dir.x);
   function place(v,h,d=0){return cp(v,h).addScaledVector(side,d)}
   const rail=(h,r,metal,color=silver,off=0)=>g.pole(place(a,h,off),place(b,h,off),r,color,metal,r,9,true);
   rail(1.108,avenue?.075:.055,avenue?24:STEEL,avenue?0xb59e93:silver,.095);
   rail(.933,.021,STEEL,silver,.079);
   rail(.147,.043,STEEL,gray);
   for(let j=1;j<6;j++)rail(.157+j*.129,.012,STEEL,silver,.013*j);
   for(let j=0;j<n;j++){
     const base=a.clone().lerp(b,j/n);
     const fit=mount(g,base.x,base.y,base.z,Math.atan2(dir.x,dir.z));
     fit('rake',gray,STEEL);
     fit('saddle',0x858585,STEEL);
     if(compact)g.post(base.x,base.y-.055,base.z,.092,.21,0x656b72,STEEL,.066,7,true);
     else fit('shoe',avenue?0x948678:0x737e83,STEEL);
   }
  }
 }
 return cells.finish(scene,mat,'Promenade railing',compact?112:173);
}
// Fan palms beside the twin reflecting pools.
function palms(g,b,h){
 let top=cp(b,h);top.z+=rad(-.34,.34);
 g.pole(b,top,.167,0x8c7962,WOOD,.091,9);
 // Tapered trunk scars and a denser leaf crown. Keep the base at grade.
 for(let i=1;i<9;i++){
  const p=b.clone().lerp(top,i/10),q=p.clone().add(V(0,.056,0));
  g.pole(p,q,.18-i*.0076,0x645946,WOOD,.163-i*.0076,7);
 }
 g.pole(cp(top,-.54),top,.123,0x77613b,WOOD,.236,9);
 for(let j=0;j<23;j++){
  let t=j*2.4,r=rad(1.4,2.75),a=rad(.26,1.77),d=rad(.62,2.94);
  let prev;
  const colour=tint(j%5?0x4b7048:0x8e7849,rad(.78,1.13));
  for(let i=0;i<=8;i++){
    let f=i/8,l=r*f,p=top.clone().add(V(l*cos(t),a*Math.sin(f*2.33)-d*f*f,l*sin(t)));
    if(prev){
      g.pole(prev,p,.025,colour,0,.014,4);
      for(let k=0;k<4;k++){
       const base=prev.clone().lerp(p,k*.25);
       for(let dir of [1,-1]){
        let w=dir*(.155+.347*Math.sin(f*2.86))*rad(.78,1.13);
        const tip=base.clone().add(V(.217*cos(t)-w*sin(t),-.37*f+rad(-.16,.02),.217*sin(t)+w*cos(t)));
        g.face([base,base.clone().add(V(.091*cos(t),.034,.091*sin(t))),tip],tint(colour,rad(.63,1.36)));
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
// Keep the seating in the tree line, leaving the axial crossing and
// the path beside the reflecting pools clear.
function court(g,p,i,sign){
 const fit=mount(g,p.x,p.y,p.z,courtAngle);
 fit('wellRim',0x746957,STEEL,0,-.038);
 g.post(p.x,p.y-.13,p.z,.646,.164,0x574638,0,.64,18,true);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  g.box(p.x+.438*cos(a),p.y+.043,p.z+.438*sin(a),.422,.018,.037,0x716a5d,STEEL,-a);
 }
 if(i%4===3)return;
 const center=plaza(i>>2,sign*6.45,((i%4)-1)*7.25);
 const angle=courtAngle+(sign<0?Math.PI:0);
 const bench=mount(g,center.x,p.y-.045,center.z,angle);
 for(const z of [-.728,.728]){
   bench('seatLeg',0x9e9c94,21,0,0,z,1,1,.164);
   bench('blade',0x4f5755,STEEL,.245,.584,z,.218,.588,.562);
 }
 for(let j=-2;j<=2;j++){
   const x=.104*j;
   g.box(center.x+x*cos(angle),p.y+.372,center.z-x*sin(angle),.094,.076,2.043,0xac7951,24,angle);
 }
 for(const h of [.58,.735])g.box(center.x+.196*cos(angle),p.y+h,center.z-.196*sin(angle),.049,.133,2.043,0x956240,24,angle);
 bench('stripLight',0xffdda1,LAMP,-.138,.324,0,.83,1.14,1.46);
}
function landscaping(scene,mat){
 const plants=new Sectors(53);
 for(let i=0;i<8;i++)for(let sign of [-1,1]){
    const p=plaza(i>>2,sign*6.64,((i%4)-1.5)*7.25);
    p.y=i<4?2.81:2.74;
    const g=plants.at(p.x,p.z);
    palms(g,p,rad(6.9,9.31));
    court(g,p,i,sign);
 }
 for(let [e,n] of [[524,199],[531,196],[537,193],[542,189],[549,187],[555,184],[562,178],[565,172],[571,169],[574,165],[577,157],[584,149],[580,150],[514,206],[497,208]]){
   trees(plants.at(n,e),pt(e,n,4.13),rad(5.2,8.72));
 }
 for(let [e,n] of [[845,163],[852,169],[848,176],[837,174],[807,155.1],[786,152],[765,151],[744,148],[738,148],[671,167],[685,185],[713,214],[719,217],[804,241],[810,242],[816,246]]){
   trees(plants.at(n,e),pt(e,n,4),rad(4.6,7));
 }
 for(let e=1274;e<1640;e+=14){
   if([1344,1358,1414,1484].includes(e))continue;
   const b=pt(e,.894*(e-1290)+484.2,4.06);
   trees(plants.at(b.x,b.z),b,rad(4.4,6.46));
 }
 return plants.finish(scene,mat,'Promenade trees',compact?123:190);
}
// Legible replacement for the 4.14 m wayfinding panel on the model, between the two blue posts.
function sign(scene,mat){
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
 const g=new Batch(),p=panel.position;
 const angle=panel.rotation.y+Math.PI/2;
 // In this frame -X points toward the forecourt and +Z follows the sign.
 const fit=mount(g,p.x,p.y,p.z,angle);
 for(const end of [-1,1]){
   fit('trim5',0x92b2bf,STEEL,-.009,end*.223,0,.75,.61,4.13);
   fit('blade',0x80a2ba,STEEL,.049,0,2.059*end,.45,.46,.21);
 }
 fit('panelCase',0x183e64,STEEL,.089);
 fit('transom',0x35536b,STEEL,.063,-.263,0,.93,.59,4.23);
 fit('stripLight',0xffe8bd,LAMP,.075,-.306,0,.7,.69,3.94);
 for(const d of [-1,1]){
  const z=2.307*d;
  fit('plinth',0x576779,STEEL,-.014,2.282-p.y,z);
  for(const h of [2.61,3.17,4.211,4.661])fit('pierCollar',0x8b9a9d,STEEL,-.014,h-p.y,z);
  const bracket=mount(g,p.x+d*2.114*cos(1.13),4.013,p.z-d*2.114*sin(1.13),angle+d*Math.PI/2);
  bracket('knee',0x305876,STEEL,0,0,-.012*d,.455,.361,.942);
 }
 // The soffit slopes down towards the walkway. The survey is expressed in
 // metres above water, while the printed panel uses street datum elevations.
 const roof=mount(g,p.x,0,p.z,angle);
 const height=(x,z)=>4.829-.051*x+.012*z;
 for(let i=-6;i<=5;i++){
   const x=.35+i*.86;
   roof('joist',0x9babae,STEEL,-x,height(x,0)-.037,0,1,1,10.12);
 }
 for(const x of [-3.11,-1.39,1.21,2.93])for(const z of [-3.72,-1.266,1.266,3.72]){
   const y=height(x,z)-.101;
   roof('housing',0xa9afb1,STEEL,-x,y,z);
   roof('diffuser',0xfff3d2,LAMP,-x,y-.053,z);
 }
 for(let i=-3;i<=3;i++){
   const z=i*2.36;
   roof('blade',0x515653,STEEL,8.31,3.512,z,.793,2.384,1.16);
   const mid=z+1.18;
   roof('rainHood',0x637777,STEEL,8.236,4.577,mid,1.4,1.31,2.36);
   roof('sill',0x979a8e,21,8.211,2.369,mid,.8,1.42,2.336);
   roof('transom',0xa8b2ae,STEEL,8.251,4.067,mid,.79,.74,2.29);
   if(i===-2||i===1){
    roof('shutter',0x6f797c,STEEL,8.21,2.516,mid,1,1.121,.984);
   }else{
    roof('sash',0x87938e,STEEL,8.209,3.248,mid,1,1.021,1.078);
    roof('blade',0xc3bb97,STEEL,8.157,3.257,mid+.142,.38,.371,.432);
   }
   roof('coping',0xeee6ce,STEEL,8.339,4.524,z+1.18,.68,.76,2.36);
   roof('stripLight',0xffdeb2,LAMP,8.207,4.439,z+1.18,.82,.87,1.97);
 }
 g.mesh(mat,scene,'Pier wayfinding');
}
// Local axes are parallel and perpendicular to the boarding islands.
// Parked and moving double deckers use the same two floors and window bays.
export function doubleDecker(mat,scene,body,name){
 const glass=19,paint=11,steel=STEEL;
  const g=new Batch(),fit=mount(g,0,0,0);
  function row(y,r,d,front){
    return [V(-r,y,d-.22),V(-r+.19,y,d),V(r-.19,y,d),V(r,y,d-.22),V(r,y,-front+.31),V(r-.24,y,-front),V(-r+.24,y,-front),V(-r,y,-front+.31)];
  }
  fit('coach',body,paint);fit('deckBelt',body,paint);fit('coachRoof',body,paint);
  g.loft(row(1.028,1.222,5.90,5.91),row(2.202,1.216,5.89,5.90),0x17232c,glass);
  g.loft(row(2.744,1.215,5.84,5.91),row(4.072,1.184,5.69,5.84),0x17232c,glass);
  for(let k of [-1,1]){
   for(let z of [-3.39,2.39,3.83]){
     fit('tyre',0x191921,0,k*1.115,.499,z,1.44,1.49,1.49);
     fit('rim',0x858582,steel,k*1.115,.499,z,1.49,1.49,1.49);
   }
   for(let z=-5.59;z<5.75;z+=1.24){
     for(const h of [1.62,3.43]){
      g.box(k*1.252,h,z,.052,1.19,.085,0x101623);
      g.box(k*1.262,h+.38,z+.585,.043,.036,1.18,0x888579,steel);
     }
   }
   for(let i=0;i<11;i++)g.box(k*1.262,.49+.069*i,5.02,.028,.051,1.25,0x342d34);
   g.box(k*1.259,2.265,0,.035,.049,11.36,0xc9c5bd,paint);
   g.box(k*.856,.675,-5.965,.437,.129,.092,0xffecbc,LAMP);
   g.box(k*.94,.88,5.943,.137,.767,.086,0xc72113,4);
   g.pole(V(k*1.14,2.34,-5.74),V(k*1.48,2.39,-6.13),.045,0x262936,0,.038,5);
   fit('mirrorPod',0x262731,0,k*1.49,2.26,-6.11,1,2.7,1.2);
   if(k<0)for(let z of [-4.81,.41]){
     g.box(-1.268,1.393,z,.043,1.974,1.12,0x191d22,glass);
     g.box(-1.291,1.393,z,.033,1.978,.062,0x242022);
   }
  }
  for(let z=-4.73;z<=4.73;z+=.19)g.box(1.26,.716,z,.019,.017,.154,0xa69d92,steel);
  g.box(0,1.625,5.964,2.352,.837,.07,body,paint);
  for(let j=0;j<7;j++)g.box(0,.667+.064*j,5.97,1.19,.032,.031,0x1e2428);
  fit('acCase',0x8d9094,steel);
  for(const k of [-1,1])for(let i=0;i<7;i++)
    g.box(k*.424,4.565,-.85+i*.55,.68,.026,.07,0x414855,steel);
  g.box(0,2.49,-5.988,2.09,.562,.033,0x151722);
  g.box(0,.535,5.975,.55,.145,.061,0xeaba43,paint);
  for(let i=0;i<15;i++)g.box((i-7)*.111,2.478,-6.01,.06,rad(.039,.198),.025,0xfa9729,4);
  return g.mesh(mat,scene,name);
}
function terminus(scene,mat){
 const buses=[];
 for(let [a,b,body] of [[208,476,0xb02323],[202.65,481,0xbea47d],[197.46,472,0x9c2428],[187.05,478,0xb69972],[181.85,475,0xb82829]]){
  const bus=doubleDecker(mat,scene,body,'Pier terminus');
  bus.position.copy(pt(.78*a+.626*b,-.626*a+.78*b,3.735));
  bus.rotation.y=.8945;buses.push(bus);
 }
 const range=compact?145:210;
 return eye=>{for(const bus of buses)bus.visible=bus.position.distanceToSquared(eye)<range*range};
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
    const fit=mount(g,a-.13,3.942,z,0,1,1,.65);
    fit('arcadePost',0x4b4441,11);fit('postTrim',0xbd8f55,12);
    for(const u of [.08,1.63,3.12])mount(g,a-.055,7.25,z+u)('blade',0x7a654d,STEEL,0,0,0,.65,6.52,.56);
    g.box(a-.17,10.83,z+1.6,.265,.079,3.2,0xffe0ad,LAMP);
 }
 for(let n=243;n<274;n+=5.8){
    for(let e of [1107,1122]){
      const fit=mount(g,n,12.19,e);
      fit('soffit',0x8f7964,STEEL);fit('downlight',0xffe8cd,LAMP);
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
 const rail=barriers(scene,mat),trees=landscaping(scene,mat);
 const buses=terminus(scene,mat);
 sign(scene,mat);gallery(scene,mat);
 return eye=>{rail(eye);trees(eye);buses(eye)};
}
