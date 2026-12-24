import * as T from 'three';
import {doubleDecker} from './quayside.js';
import {Batch,Lights,V,rng,LAMP,STEEL,PAINT,compact} from './kit.js';

const r=rng(8021);
function vehicle(i,mat,uniforms){
   const glows=new Lights(),root=new T.Group();
   const bus=i===1||i===4,red=i%3===0,car=new Batch(),w=1.81,d=4.46;
   let body=bus?(i%2?0xb99363:0xb33126):red?0xbd2922:[0x38445d,0x999a96,0xe2dfd8,0x303139][i%4];
   if(bus){
     doubleDecker(mat,root,body,'Road vehicle');
     for(const k of [-1,1]){
       glows.add(V(k*.856,.67,-5.99),2.02,0xffefcf,1.53);
       glows.add(V(k*.94,.85,6.03),1.22,0xff2414,1.21);
     }
     glows.mesh(uniforms,root);
     return root;
   }
   const line=(y,W,A,B)=>{
     const t=.104;
     return [V(-W+t,y,B),V(W-t,y,B),V(W,y,B-t),V(W,y,A+t),V(W-t,y,A),V(-W+t,y,A),V(-W,y,A+t),V(-W,y,B-t)];
   };
   const L=line(.216,.82,-2.16,2.115),M=line(.59,.901,-2.26,2.23),H=line(.894,.864,-2.176,2.121);
   const bottom=line(.942,.829,-1.341,1.791),top=line(1.453,.699,-.674,1.047);
   car.loft(L,M,body,PAINT);car.loft(M,H,body,PAINT);car.loft(H,bottom,body,PAINT);
   car.loft(bottom,top,0x15202b,STEEL);car.loft(top,line(1.527,.65,-.62,1.014),red?0xd9dee2:body,PAINT,true);
   for(let k of [2,3,6,7])car.pole(bottom[k],top[k],.043,body,PAINT,.042,5);
   for(let side of [-1,1]){
     car.pole(V(side*.83,.919,.268),V(side*.695,1.453,.267),.038,0x333135,STEEL,.038,5);
     car.box(side*.931,.973,-.89,.187,.123,.171,body,PAINT);
     for(let z of [-.032,1.134])car.box(side*.876,.803,z,.028,.042,.19,0xd3cecb,STEEL);
   }
   car.box(0,.542,-2.261,.926,.257,.042,0x202125,0);
   car.box(0,.368,-2.236,.514,.12,.027,0xddd9d4,PAINT);
   car.box(0,.438,2.21,.514,.12,.027,0xe5b747,PAINT);
   if(red){
     car.box(0,1.582,.15,.62,.147,.282,0xffefd4,LAMP);
     for(let j=0;j<4;j++)car.box((j-1.5)*.094,1.59,.003,.049,.074,.013,0xa91e19,PAINT);
   }
   for(let side of [-1,1]){
    for(let j of [-1,1]){
      let x=w*.46*side,z=d*.33*j;
      car.pole(V(x-.114,.334,z),V(x+.114,.334,z),.334,0x14141a,0,.334,12,true);
      car.pole(V(x-.133,.334,z),V(x+.133,.334,z),.187,0x686967,STEEL,.187,9,true);
      car.box(w*.35*side,.71,d*.502*j,.35,.153,.088,j<0?0xffefd3:0xed3016,LAMP);
      glows.add(V(w*.35*side,.71,d*.521*j),j<0?1.96:1.16,j<0?0xffe4c1:0xff3015,j<0?1.43:1.095);
    }
   }
   car.box(0,.192,0,w*.82,.112,d*.873,0x15131d);
   for(const k of [-1,1]){
     car.box(k*.898,.349,0,.043,.079,2.14,0x323639,STEEL);
     car.box(k*.895,.768,.133,.035,.015,2.42,0x8b8b90,STEEL);
     for(const z of [-1.47,1.47]){
       car.pole(V(.956*k,.34,z),V(.969*k,.34,z),.095,0xa3a6ab,STEEL,.075,11,true);
       for(let j=0;j<6;j++){
         const t=j*Math.PI/3;
         car.pole(V(.96*k,.34,z),V(.962*k,.34+.175*Math.sin(t),z+.175*Math.cos(t)),.016,0x9c9da3,STEEL,.023,4);
       }
     }
   }
   car.mesh(mat,root,'Road vehicle');
   glows.mesh(uniforms,root);
   return root;
}
// Lane centres are offsets from the grid line parallel to Salisbury Road.
// The westbound pair dips under the footbridges, the east end climbs the ramp.
// Easting, offsets of the kerb lanes, and their surface elevations.
const route=[
 [1164,47,59,-4.4,-4.2],[1182,44,58,-1.9,-1.8],[1200,40,55,.04,.61],[1220,38,54,1.72,2.19],
 [1250,33,56,2.99,3.06],[1280,32,56,3.04,2.96],[1300,32,56,3.01,2.84],
 [1330,32,56,2.84,2.8],[1350,32,56,2.66,2.72],[1380,31,56,2.68,2.63],
 [1400,28,56,2.59,2.74],[1420,26,56,2.61,2.87],[1450,24,56,2.75,3.07],
 [1465,24,56,2.85,3.14],[1490,24,55,3.00,3.12],[1500,24,55,3.06,3.14],
 [1510,24,55,3.12,3.34],[1520,24,54,3.2,3.68],[1550,24,52,3.2,3.91],
 [1580,24,51,3.42,3.79],[1600,24,48,3.94,3.81],[1620,21,43,4.48,4.32],
 [1640,16,35,5.27,5.38],[1655,10,27,5.82,6.2],[1678,1,14,7.59,7.88]
];
function makeLane(i){
 const east=i>1,inside=i%2!==0;
 const points=route.map(([e,w,b,y,z])=>{
   const cross=east?b-(inside?5.1:0):w+(inside?5.1:0);
   const rise=east?z:y+(inside&&e>=1400&&e<=1520?.16:0);
   return V(470.3+.894*(e-1290)+cross,rise+.025,e);
 });
 if(!east)points.reverse();
 const lane=new T.CatmullRomCurve3(points);
 lane.arcLengthDivisions=600;return lane;
}
export function roadTraffic(scene,material,uniforms,height){
 const cars=[],nearby=[],models=Array.from({length:8},(_,i)=>vehicle(i,material,uniforms));
 for(let l=0;l<4;l++){
   const lane=makeLane(l),length=lane.getLength(),count=l%2?13:16;
   for(let i=0;i<count;i++){
     const type=i%6===0&&l%2===0?(l?4:1):[0,2,3,5,6,7][(i*7+l)%6];
     const m=models[type].clone();
     scene.add(m);
     cars.push({m,lane,length,half:type===1||type===4?5.91:2.23,phase:(i+.37+l*.236+r(-.2,.2))/count,speed:[8.25,11.22,8.85,10.4][l]});
   }
 }
 const front=V(),back=V(),dir=V(),range=compact?136:193;
 return (eye,t)=>{
   nearby.length=0;
   for(const car of cars){
     const {lane,m,length,phase,speed}=car;
     const u=(phase+t*speed/length)%1;
     lane.getPointAt(u,m.position);
     car.distance=m.position.distanceToSquared(eye);
     m.visible=car.distance<range*range;
     if(!m.visible)continue;
     m.position.y=height(m.position,.21)+.018;
     lane.getPointAt(Math.min(1,u+.0025),front);
     lane.getPointAt(Math.max(0,u-.0025),back);
     dir.subVectors(front,back).normalize();
     m.rotation.set(Math.asin(dir.y),Math.atan2(-dir.x,-dir.z),0,'YXZ');
     car.dx=dir.x;car.dz=dir.z;
     if(car.distance<90*90)nearby.push(car);
   }
   nearby.sort((a,b)=>a.distance-b.distance);
   uniforms.vehicles.value.forEach((u,i)=>{
     const car=nearby[i];
     if(car)u.set(car.m.position.x,car.m.position.z,car.dx*car.half,car.dz*car.half);
     else u.set(0,0,0,0);
   });
 };
}
