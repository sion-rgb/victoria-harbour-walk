import * as T from 'three';
import { Batch,Lights,V,TAU,cos,sin,abs,rng,tint,coast,span,STEEL,WOOD,NEON,LAMP,LEAF,STONE,GOLD,DECK,CANOPY,GLASS } from './kit.js';
export const ground=2.28;
export const length=764;
const steel=0x687487,wood=0x85593f,bronze=0x46333b,gold=0xc8904c,slate=0x525267;
const at=(x,y,s)=>V(x+coast(s),y+ground,-s);
const parallel=s=>Math.atan(coast(s-.5)-coast(s+.5));

export function leafTexture(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const ctx=canvas.getContext('2d'),r=rng(7621);
 ctx.translate(128,217);
 // Hand-shaped sprays cut out of a procedurally drawn atlas.
 for(let j=0;j<46;j++){
   let a=r(-1.83,1.83),size=r(52,108),tx=sin(a)*size,ty=-cos(a)*size-83;
   ctx.strokeStyle='#46524c';ctx.lineWidth=r(1,3);ctx.beginPath();ctx.moveTo(0,21);
   ctx.quadraticCurveTo(0,-101,tx,ty);ctx.stroke();
   for(let i=0;i<17;i++){
     let u=r(.51,1.),x=tx*u+r(-13,13),y=(-77)+(ty+77)*u+r(-9,9),l=r(4,16);
     ctx.save();ctx.translate(x,y);ctx.rotate(r(-1.,1.)-a);
     let light=r(42,94);
     ctx.fillStyle='hsl('+r(75,155)+' 16% '+light+'%)';
     ctx.beginPath();ctx.moveTo(-l,0);ctx.quadraticCurveTo(-.42*l,-.81*l,l,0);
     ctx.quadraticCurveTo(.41*l,l*.61,-l,0);ctx.fill();ctx.restore();
   }
 }
 const t=new T.CanvasTexture(canvas);t.anisotropy=4;return t;
}
function tree(g,s,x,r,rich,flower){
 let X=coast(s)+x,b=V(X,ground+.54,-s),he=r(2.91,4.2);
 const fork=V(X+r(-.32,.36),b.y+he*.58,-s+.14);
 g.pole(b,fork,.229,0x553d33,WOOD,.141,8);
 const buds=rich?10:6;
 for(let j=0;j<buds;j++){
   const a=TAU*j/buds+r(0,.41),d=r(1.14,3.41);
   const mid=V(fork.x+cos(a)*d*.49,b.y+he*r(.72,.99),fork.z+sin(a)*d*.42);
   const tip=V(fork.x+cos(a)*d,b.y+he+r(.1,2.13),fork.z+sin(a)*d);
   g.pole(fork,mid,.109,0x594031,WOOD,.071,6);g.pole(mid,tip,.079,0x483238,WOOD,.024,5);
   for(let k=0;k<(rich?14:6);k++){
     let t=tip.clone().add(V(r(-1.35,1.35),r(-.1,1.04),r(-1.26,1.26)));
     if(k<3&&rich)g.pole(mid,t,.033,0x574435,WOOD,.012,4);
     const b=r(0,TAU),w=r(.74,1.39)*(rich?1:1.33),u=V(w*cos(b),r(-.23,.23),w*sin(b)),v=V(w*sin(b)*.77,w*r(.36,.93),-w*cos(b)*.77);
     let c=flower&&r()<.36?tint(0xd27488,r(.84,1.26)):tint(r()<.5?0x357a55:0x698842,r(.46,1.12));
     g.face([t.clone().sub(u).sub(v),t.clone().add(u).sub(v),t.clone().add(u).add(v),t.clone().sub(u).add(v)],c,LEAF);
   }
 }
}
function bench(g,s,rich){
  let X=coast(s)+5.97,Y=ground;
  const angle=parallel(s);
  function point(x,y,z){return V(X+cos(angle)*x+sin(angle)*z,Y+y,-s-sin(angle)*x+cos(angle)*z)}
  function piece(x,y,z,w,h,d,c,k=WOOD){
    let p=point(x,y,z);g.box(p.x,p.y,p.z,w,h,d,c,k,angle);
  }
  for(let side of [-1,1]){
    let z=side*.955;
    piece(0,.052,z,.57,.09,.143,bronze,STEEL);
    piece(.02,.267,z,.435,.38,.113,slate,STEEL);
    piece(0,.418,z,.606,.067,.154,bronze,STEEL);
    g.pole(point(.177,.284,z),point(.377,.97,z),.035,bronze,STEEL,.033,6);
    if(rich)g.curve([point(-.24,.437,z),point(-.25,.61,z),point(-.158,.66,z),point(.281,.66,z)],.027,bronze,STEEL,7,7);
  }
  for(let i=0;i<6;i++)piece(-.258+.098*i,.475,0,.084,.061,2.31,i%2==0?wood:0x846046);
  for(let i=0;i<4;i++)piece(.223+i*.03,.622+i*.104,0,.047,.093,2.31,i%2==0?wood:0x905e43);
}
function lantern(g,lights,s,rich){
 const x=coast(s)+7.57,z=-s,y=ground;
 const tube=(h,r,height,c,r2=r)=>g.post(x,y+h,z,r,height,c,STEEL,r2,rich?12:6,true);
 tube(0,.195,.12,0x46484e);tube(.12,.127,.63,0x767b7e,.107);
 tube(.75,.098,4.01,0x9a9b92,.061);tube(4.76,.071,.392,0x696969);
 for(let dir of [-1,1]){
   const p=(a,b)=>V(x+dir*a,y+b,z);
   g.pole(p(.0,4.48),p(.949,5.09),.047,0x737d84,STEEL,.038,6);
   g.pole(p(.0,4.87),p(.748,5.05),.033,0x737d84,STEEL,.034,6);
   const X=x+dir*1.03;
   g.box(X,y+5.03,z,.936,.085,.388,0x57595c,STEEL);
   g.box(X,y+4.958,z,.813,.067,.284,0xffdda0,LAMP);
   lights.add(p(1.05,4.94),2.79,0xffbc77,.59);
   lights.add(p(1.05,4.944),1.02,0xffdaa0,.88);
 }
}
function railing(g,s,rich,lights){
 let a=s,b=s+2;
 const P=(x,y)=>[at(x,y,a),at(x,y,b)];
 function rail(x,y,w,h,c,k){
   let ll=P(x-w/2,y-h/2),lr=P(x+w/2,y-h/2),ul=P(x-w/2,y+h/2),ur=P(x+w/2,y+h/2);
   g.face([lr[0],lr[1],ur[1],ur[0]],c,k,2,h);
   g.face([ul[0],ur[0],ur[1],ul[1]],c,k,w,2);
   g.face([ll[0],ul[0],ul[1],ll[1]],c,k,h,2);
   g.face([ll[0],ll[1],lr[1],lr[0]],c,k,2,w);
 }
 rail(.09,.085,.33,.17,0x606372,STONE);
 rail(.215,.106,.09,.048,0x967f63,STEEL);
 rail(.077,1.062,.182,.053,0x414849,STEEL);
 rail(.077,1.108,.202,.061,0x705043,WOOD);
 if(rich){
  g.pole(...P(.172,1.129),.012,0x875a3d,WOOD,.012,6);
  rail(.163,1.069,.014,.012,gold,GOLD);
 }
 for(let j=0;j<4;j++){
   let x=.057+j*.009,y=.281+.193*j;
   if(rich)g.pole(...P(x,y),j==3?.023:.015,steel,STEEL,j==3?.023:.015,6);
   else rail(x,y,.025,.025,steel,STEEL);
 }
 let x=coast(s);
 g.box(x+.122,ground+.189,-s,.194,.046,.16,0x40485d,STEEL);
 g.pole(at(.133,.182,s),at(.069,1.043,s),.05,steel,STEEL,.045,rich?9:5);
 if(rich){
   for(let m of [-1,1]){
    g.pole(at(.141,.176,s+.046*m),at(.039,.879,s+.046*m),.023,0x74818e,STEEL,.017,5);
    g.post(x+.16,ground+.209,-s+.047*m,.012,.013,steel,STEEL,.012,6,true);
   }
   g.post(x+.076,ground+.984,-s,.072,.052,gold,GOLD,.074,10,true);
 }
 g.box(x+.26,ground+.107,-s,.016,.05,.204,0xffc46b,LAMP);
 lights.add(at(.28,.13,s),.55,0xff9c44,.56);
}
function buoy(g,s){
 const p=t=>at(.249,.68+.309*cos(t),s+.309*sin(t));
 g.box(coast(s)+.161,ground+.663,-s,.087,.66,.12,slate,STEEL);
 for(let i=0;i<24;i++){
   let k=i*TAU/24;
   g.pole(p(k),p(k+TAU/24),.076,(i+1)%6<2?0xffefc1:0xce4623,0,.076,8);
   g.pole(at(.25,.68+.418*cos(k),s+.418*sin(k)),at(.25,.68+.418*cos(k+TAU/24),s+.418*sin(k+TAU/24)),.013,0xdfc29a,0,.013,5);
 }
}
// A walkable strip continues past both route limits so looking back is seamless.
function makePart(scene,material,uniforms,start,rich){
 const group=new T.Group();scene.add(group);
 const g=new Batch(),lights=new Lights(),r=rng(618+start);
 for(let s=start;s<start+36;s+=2){
   const overWater=s>=270&&s<472;
   if(overWater){
     g.face([at(-.09,0,s),at(span(s),0,s),at(span(s+2),0,s+2),at(-.09,0,s+2)],0xffffff,20);
     g.face([at(span(s),0,s),at(span(s),-1,s),at(span(s+2),-1,s+2),at(span(s+2),0,s+2)],0x918f89,STONE);
   }else g.face([at(-.09,0,s),at(295,0,s),at(295,0,s+2),at(-.09,0,s+2)],0xffffff,DECK);
   g.face([at(-.09,-2.62,s+2),at(-.09,-2.62,s),at(-.09,0,s),at(-.09,0,s+2)],0x343443,STONE);
   if(overWater||s>=580&&s<810)continue;
   const landing=[53,189,577,611,645,679].some(q=>abs(s+1-q)<5);
   if(!landing)railing(g,s,rich,lights);
   if((s+288)%54===26&&!landing)buoy(g,s);
   if((s+288)%36===6 && (s<339||s>757)&&s>0)bench(g,s,rich);
   if((s+288)%36===10&&s!==478&&s!==550&&s!==586&&s!==694)lantern(g,lights,s,rich);
   if(s<260){
     const x=11.25;
     for(let y of [.22,.56,1.02])g.pole(at(x,y,s),at(x,y,s+2),.032,0x848f97,STEEL,.032,5);
     g.pole(at(x,0,s),at(x,1.05,s),.047,0x737b81,STEEL,.047,6);
   }
   if([318,362,434,530,688,748].includes(s)){
     const X=coast(s)+12.4;
     g.post(X,ground,-s,1.43,.54,0x7b7472,STONE,1.56,16,true);
     tree(g,s,12.4,r,rich,false);
   }
 }
 g.mesh(material,group,'Promenade '+start);lights.mesh(uniforms,group);
 return group;
}

export function promenade(scene,material,uniforms){
 const parts=[],base=new Batch();
 for(let s=-300;s<1000;s+=4){
   if(s>=268&&s<472)continue;
   base.face([at(-.06,-.16,s),at(490,-.16,s),at(490,-.16,s+4),at(-.06,-.16,s+4)],0x665e5b,STONE);
   base.face([at(-.06,-2.53,s),at(-.06,-2.53,s+4),at(-.06,-.16,s+4),at(-.06,-.16,s)],0x48454a,STONE);
 }
 base.mesh(material,scene,'Distant seawall');
 for(let start=-108;start<819;start+=36){
   parts.push({start,low:makePart(scene,material,uniforms,start,false),high:null});
 }

 return (s)=>{
   for(let p of parts){
     let delta=abs(p.start+18-s);
     if(delta<64&&!p.high)p.high=makePart(scene,material,uniforms,p.start,true);
     let high=delta<55;
     if(p.high)p.high.visible=high;
     p.low.visible=!high&&delta<198;
   }
 };
}

