import {quality} from './quality.js';
import * as T from 'three';
import { Batch,rng,V,compact,TAU,sin,cos } from './kit.js';
import {place} from './bob.js';
import {clearAvenue} from './avenue.js';
import {point} from './route.js';
// Human scale at the rail, entrance, and public steps. Each figure uses the same local skeleton.
const r=rng(7814),one=set=>set[Math.floor(r(0,set.length))];
const uppers=[0xedeae4,0xf2f0ed,0xe7d6bc,0x25282c,0x303136,0x373938,0x804239,0xc1b094,0x48697c,0x42635c,0x8799b2,0xb56b48,0xcdc4b9,0x3d4856,0xa69992,0x98837d];
const lowers=[0x21222b,0x243441,0x4c6578,0xb2a08b,0x303139,0x24252b,0x544940,0xa9a59b];
const bags=[0x333138,0x232427,0x4a3426,0x827561,0x333e4b];
function figure(g,x,y,z,rotation,photo,walker=false){
 const u=cos(rotation),v=sin(rotation),scale=r(.882,1.075),wide=r(.893,1.11);
 const shirt=one(uppers),trouser=one(lowers),hair=one([0x26201c,0x232021,0x1c1e23,0x29211e,0x483833,0x16171b,0x705f4b]);
 const skin=one([0xc5926f,0xab7253,0xe1b290,0xc59678,0xe0ad87,0xdda584,0xa06d4c]);
 const boot=one([0xe6dfd5,0x25252a,0x17171c,0xf0ece3,0x60463a]),bag=one(bags),pack=r()<.53,long=r()<.49,cap=r()<.24;
 const pt=(a,b,c)=>V(x+scale*(wide*a*u+c*v),y+b*scale,z+scale*(c*u-a*wide*v));
 // Elliptic sections follow the silhouette of each piece of clothing.
 let part=0;
 const phase=r(0,TAU);
 const variant=Math.floor(phase*2);
 const fit=place(g,x,y,z,rotation,wide*scale,scale,scale);
 function wear(name,tone,dx=0,dy=0,dz=0){
   const at=g.data.length;
   fit(name,tone,0,dx,dy,dz);
   if(walker)mark(at);
 }
 const piece=(a,c,rings,color)=>{
   const n=compact?7:10;
   const emit=(row,i)=>pt(a+row[1]*cos(TAU*i/n),row[0],c+(row[3]||0)-row[2]*sin(TAU*i/n));
   const start=g.data.length;
   for(let j=1;j<rings.length;j++){
     const lo=rings[j-1],hi=rings[j];
     for(let i=0;i<n;i++){
       const rad=t=>V(u*cos(t)-v*sin(t),((lo[1]-hi[1])+(lo[2]-hi[2]))*.5/Math.max(.025,hi[0]-lo[0]),-u*sin(t)-v*cos(t)).normalize();
       const A=rad(i*TAU/n),B=rad((i+1)*TAU/n);
       g.face([emit(lo,i),emit(lo,i+1),emit(hi,i+1),emit(hi,i)],color,0,1,1,0,[A,B,B,A]);
     }
   }
   if(walker)mark(start);
 };
 function mark(start){
   for(let i=start;i<g.data.length;i+=13){
     g.data[i+11]=35;g.data[i+12]=part;
     g.data[i+9]=scale;g.data[i+10]=phase;
   }
 }
 const stick=(A,B,R,D,col)=>{
   const at=g.data.length;
   g.pole(pt(...A),pt(...B),scale*R,col,0,scale*D,8,true);
   if(walker)mark(at);
 };
 piece(0,0,[[.774,.139,.105],[.827,.178,.134],[.98,.157,.118]],trouser);
 wear('jumper',shirt);wear('collar',shirt);
 stick([0,1.385,-.027],[0,1.544,-.04],.078,.061,skin);
 wear('visitorHead',skin);wear('haircut',hair);
 stick([0,1.572,-.145],[0,1.538,-.166],.012,.014,skin);
 for(let d of [-1,1]){
   stick([.095*d,1.575,-.031],[.096*d,1.53,-.02],.014,.012,skin);
   stick([.018*d,1.565,-.142],[.05*d,1.565,-.12],.004,.003,hair);
   stick([.019*d,1.584,-.142],[.055*d,1.586,-.119],.004,.003,hair);
   stick([.088*d,1.621,-.061],[.093*d,1.54,-.047],.025,.009,hair);
 }
 stick([-.02,1.511,-.142],[.02,1.51,-.142],.003,.003,0x78483f);
 if(walker){
   for(const d of [-1,1]){
    // Model eyelids, irises and a small fringe on the existing head.
    stick([.016*d,1.562,-.141],[.05*d,1.562,-.125],.0055,.0045,0xc9b8a3);
    stick([.032*d,1.566,-.138],[.033*d,1.556,-.138],.0058,.005,0x342932);
    const fringe=variant%3===1?.019:.003;
    stick([d*.009,1.682,-.108],[d*.064,1.61-fringe,-.109],.031,.008,hair);
    if(variant%4===1){
      stick([d*.011,1.554,-.151],[d*.058,1.554,-.128],.0028,.0028,0x453c36);
      stick([d*.058,1.554,-.128],[d*.078,1.579,-.111],.0028,.0028,0x453c36);
    }
   }
   if(variant%3===0){
    stick([0,1.355,-.137],[0,1.032,-.139],.005,.004,bag);
    for(const d of [-1,1])stick([d*.08,1.371,-.104],[d*.023,1.318,-.139],.02,.008,shirt);
   }else if(!pack){
    stick([-.12,1.391,-.062],[.161,.988,-.118],.015,.017,bag);
    piece(.136,-.113,[[.853,.057,.033],[.873,.074,.042],[.98,.072,.037],[.99,.05,.03]],bag);
   }
 }
 if(long)wear('waves',hair);
 if(cap){
   const hat=one([0x363436,0xae987e,0xf6ebda,0x293440]);
   piece(0,-.044,[[1.613,.107,.123],[1.694,.113,.12],[1.749,.045,.066],[1.752,.005,.008]],hat);
   wear('brim',hat);
 }
 if(pack){
   wear('bag',bag);wear('pocket',bag);
   for(let d of [-1,1]){
     stick([d*.096,1.277,.164],[d*.128,1.419,-.015],.023,.021,bag);
     stick([d*.128,1.419,-.015],[d*.117,1.22,-.13],.022,.019,bag);
     stick([d*.117,1.22,-.13],[d*.174,1.021,.043],.019,.012,bag);
   }
 }
 for(let d of [-1,1]){
   part=d;
   const a=d*.097,C=walker?0:d*.077;
   piece(a,0,[[.084,.059,.065,C],[.13,.067,.071,C],[.328,.067,.078,C*.72],[.484,.071,.081,C*.36-.036],[.646,.081,.091,C*.27],[.836,.091,.119],[.913,.076,.096]],trouser);
   wear('shoeUpper',boot,a,0,C);wear('shoeSole',0xe2ded6,a,0,C);
   part=2*d;
   const A=[d*.18,1.347,-.008],B=[d*.225,photo?1.206:1.083,photo?-.201:.015],C1=[d*(photo?.063:.229),photo?1.415:.854,photo?-.386:-.071];
   const fore=long?shirt:skin;
   const elbow=B.map((n,i)=>n+.076*(n-A[i]));
   stick(A,elbow,.073,.054,shirt);
   stick(B.map((n,i)=>n-.05*(C1[i]-n)),C1,.051,.031,fore);
   if(walker){
    const at=t=>B.map((n,i)=>n+(C1[i]-n)*t);
    stick(at(.82),at(.94),.039,.037,long?shirt:d===1&&variant%2===0?bag:skin);
    if(long)stick(at(.944),C1,.029,.029,skin);
   }
   stick(C1,[C1[0],C1[1]-.071,C1[2]-.026],.039,.031,skin);
 }
 if(walker)return {scale,phase,skin,hair,shirt,trouser,boot,pack,bag};
 if(photo){
   const p=pt(0,1.449,-.406);
   g.box(p.x,p.y,p.z,.087*scale,.164*scale,.013,0x191a1e,0,rotation);
 }
}

// Distant geometry shares the same palette, phase, proportions and shader joints.
function silhouette({scale,phase,skin,hair,shirt,trouser,boot,pack,bag}){
 const g=new Batch();
 function section(j,x,y,z,r,h,c,t){
   const first=g.data.length;
   g.post(x*scale,y*scale,z*scale,r*scale,h*scale,c,0,t*scale,6,true);
   for(let i=first;i<g.data.length;i+=13){
     g.data[i+9]=scale;g.data[i+10]=phase;g.data[i+11]=35;g.data[i+12]=j;
   }
 }
 section(0,0,.79,0,.175,.61,shirt,.191);
 section(0,0,1.39,-.039,.074,.23,skin,.103);
 section(0,0,1.59,-.026,.115,.143,hair,.067);
 if(pack)section(0,0,.91,.15,.122,.386,bag,.106);
 for(const d of [-1,1]){
   section(d,.095*d,.075,0,.069,.813,trouser,.098);
   section(d,.095*d,.012,-.035,.102,.096,boot,.071);
   section(2*d,.202*d,.786,-.04,.038,.565,shirt,.067);
 }
 return g;
}
// Positive offset is inland on each westbound, waterfront section.
function side(s,offset){
 const p=point(s),d=point(s+.32).sub(point(s-.32));
 const len=Math.hypot(d.x,d.z)||1;
 p.x-=offset*d.z/len;p.z+=offset*d.x/len;
 clearAvenue(p);
 return p;
}
function walkLoop(start,end,d1,d2,height){
 const nodes=[];
 for(let pass=0;pass<2;pass++){
   const count=Math.ceil((end-start)/2.3);
   for(let j=0;j<=count;j++){
     const s=start+(end-start)*(pass?count-j:j)/count;
     const p=side(s,pass?d1:d2);
     // The deck and the boardwalk are elevated above the underlying terrain.
     if(s<615||(s>926&&s<1380)||s>1580)p.y=height(p);
     nodes.push(p);
   }
 }
 const curve=new T.CatmullRomCurve3(nodes,true);
 curve.arcLengthDivisions=nodes.length*5;
 return curve;
}
const loops=[
 [3,357,-1.69,1.48,32],[366,604,-1.53,1.51,21],
 [623,713,-1.79,1.04,9],[742,868,-1.76,1.39,14],
 [943,1084,-1.24,1.16,12],[1100,1142,-1.5,1.38,4],
 [1156,1193,-1.8,1.12,4],[1309,1351,-1.23,1.4,4],
 [1389,1501,-1.28,1.16,14],[1523,1559,.93,2.08,4],
 [1587,1618,-.94,1.16,4]
];
// Positions at the rail leave the camera lane, seats and ramps clear.
const groups=[
 [19,-3.48],[48,-3.6],[103,-3.42],[158,-3.32],[192,-3.4],[238,-3.9],[268,-3.8],[300,-4.22],[335,-4.36],
 [395,-3.48],[423,-3.5],[457,-3.4],[515,-4.1],[547,-3.63],[580,-3.39],
 [639,-3.31],[659,-3.59],[692,-3.6],[746,-4.19],[769,-4.19],[784,-4.18],[802,-4.17],[828,-4.16],[845,-4.15],[864,-4.09],
 [962,-3.22],[988,-3.77],[1010,-2.86],[1038,-3.16],[1069,-3.19],
 [1118,3.9],[1134,-3.47],[1181,-3.45],[1208,-2.95],[1228,-3.41],[1259,-3.43],[1329,-2.85],
 [1396,-2.42],[1412,-2.25],[1433,-2.03],[1458,-2.05],[1471,-2.03],[1493,-2.04],[1536,3.9],[1543,4.37],
 [1595,2.29],[1611,2.22],[1621,-1.99]
];
export function visitors(scene,material,height){
 const casts=[],people=[],walkers=[];
 const models=Array.from({length:compact?15:24},()=>{
   const g=new Batch(),look=figure(g,0,0,0,0,false,true),holder=new T.Group();
   // Match the length of the foot's support phase in the vertex shader.
   const speed=1.16+.082*Math.cos(look.phase*3);
   return {speed,near:g.mesh(material,holder,'Walker').geometry,far:silhouette(look).mesh(material,holder,'Walker').geometry};
 });
 let which=0;
 for(const [start,end,outer,inner,count] of loops){
   const path=walkLoop(start,end,outer,inner,height),length=path.getLength();
   const route={path,start,end,length};
   const capacity=count+Math.floor(count/5);
   for(let i=0;i<capacity;i++){
     const {near,far,speed}=models[which++%models.length],m=new T.Mesh(far,material);m.name='Walker';
     const phase=(i+.52+r(-.27,.27))/capacity;
     scene.add(m);walkers.push({m,near,far,route,phase,speed,rank:(i*7%13)/13});
   }
 }
 // Reuse walking geometry and merge visitors who stop for photos into local batches.
 const sectors=new Map();
 for(const [s,d] of groups){
   const id=Math.floor(s/39);
   if(!sectors.has(id))sectors.set(id,new Batch());
   const g=sectors.get(id);
   const p=side(s,d),axis=point(s).sub(p);
   const heading=Math.atan2(axis.x,axis.z)+(d>0?Math.PI:0);
   const pair=r()<.62;
   for(let j=0;j<=(pair?1:0);j++){
     const pos=side(s+j*r(.83,1.18),d+(j?.095:0));
     if(s<615||(s>926&&s<1380)||s>1580)pos.y=height(pos);
     figure(g,pos.x,pos.y+.009,pos.z,heading+(j?-.61:r(-.17,.37)),!j&&r()>.36);
     people.push(pos);
   }
 }
 // Groups on the piazza, on the quay below the clock, and inside the pier.
 for(const [s,e,n,y,a] of [
   [1220,750,223.2,2.92,-2.5],[1220,749.3,223.6,2.92,-1.5],[1220,749.9,224.4,2.92,1.3],
   [1220,742,218.7,2.98,-1.4],[1220,743.2,218.6,2.98,-1.1],
   [1448,528,183,2.74,1.63],[1448,529,183.1,2.74,1.2],[1448,530,182,2.74,.9],
   [1448,539,172,2.74,1.9],[1448,539,173.5,2.74,2.13],[1448,546,167,2.74,1.5],
   [1448,542,173,2.74,-.84],[1448,542,174.2,2.74,1.31],
   [1623,446.2,193,2.34,1.16],[1623,445.3,193.4,2.34,1.31],[1623,444.1,194.7,2.34,1.12],
   [1623,447.7,199.8,2.34,-2.81],[1623,448.6,200.9,2.34,.09]
 ]){
   const id=Math.floor(s/39),p=V(n,y,e);
   p.y=height(p,.28);
   if(!sectors.has(id))sectors.set(id,new Batch());
   figure(sectors.get(id),n,p.y+.008,e,a,s===1448&&r()>.49);people.push(p);
 }
 for(const [i,b] of sectors)casts.push([i*39+19,b.mesh(material,scene,'Sightseers')]);
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
   new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,
     vertexShader:`varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.046,.04,.054,.64*(1.-smoothstep(.03,1.,dot(v,v))));}`}),people.length+walkers.length);
 shade.name='Foot shadows';shade.frustumCulled=false;scene.add(shade);
 const dir=V(),matrix=new T.Matrix4();
 const shadow=p=>{
   matrix.makeScale(.88,1,1.04);matrix.setPosition(p.x,p.y+.032,p.z);
   shade.setMatrixAt(shade.count++,matrix);
 };
 const range=compact?65:94,axis=V();
 return (s,eye,t,party)=>{
   shade.count=0;
   let span=0;
   if(party){
     axis.lerpVectors(party[0].root.position,party[1].root.position,.5).sub(eye);
     axis.y=0;span=axis.length();axis.normalize();
   }
   for(const [at,g] of casts)g.visible=Math.abs(s-at)<(compact?120:175);
   for(const p of people)if(p.distanceToSquared(eye)<1800)shadow(p);
   const visibleRange=range*(quality.energy?.73:quality.tier===2?1.17:1);
   for(const {m,phase,route,rank,near,far,speed} of walkers){
     if(rank>(quality.energy?.56:quality.tier===2?1:.81)){m.visible=false;continue}
     const {start,end,path,length}=route;
     if(s<start-visibleRange||s>end+visibleRange){m.visible=false;continue;}
     const u=(phase+t*speed/length)%1;
     path.getPointAt(u,m.position);
     // At a U-turn, give the viewer room to pass instead of clipping the lens.
     const dx=m.position.x-eye.x,dz=m.position.z-eye.z;
     const gap=Math.hypot(dx,dz);
     if(party&&gap<7&&Math.abs(m.position.y+1-party[0].root.position.y)<.68){
       // Leave room for both walkers and keep the space between the lens and them clear.
       const depth=dx*axis.x+dz*axis.z;
       const side=dx*axis.z-dz*axis.x;
       const outside=Math.max(-depth,depth-span,0);
       const radius=1.06*(1-T.MathUtils.smoothstep(outside,.05,1.55));
       if(Math.abs(side)<radius){
         const move=Math.sign(side||1)*radius-side;
         m.position.x+=axis.z*move;m.position.z-=axis.x*move;
       }
     }else if(gap<.94&&gap>.001&&Math.abs(m.position.y+1.69-eye.y)<.65){
       const k=(.94-gap)/gap;
       m.position.x+=dx*k;m.position.z+=dz*k;
     }
     clearAvenue(m.position);
     const d=m.position.distanceToSquared(eye);
     m.visible=d<visibleRange*visibleRange;
     const radius=(quality.energy?11:quality.tier===2?32:21)+(m.geometry===near?3:0);
     m.geometry=d<radius*radius?near:far;
     if(d<1024&&(start<615||start>=943&&end<1352||start>=1580))m.position.y=height(m.position,.34);
     if(!m.visible)continue;
     path.getTangentAt(u,dir);m.rotation.y=Math.atan2(-dir.x,-dir.z);
     if(d<1800)shadow(m.position);
   }
   shade.instanceMatrix.needsUpdate=true;
 };
}
