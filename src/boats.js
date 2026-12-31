import {quality} from './quality.js';
import * as T from 'three';
import {place} from './bob.js';
import { V,compact,rng,TAU,sin,cos,abs,tint,Batch,Lights,NEON,WOOD,SAIL,STEEL,PAINT } from './kit.js';

function vessel(material,uniforms,isJunk,far){
 const group=new T.Group(),g=new Batch(),glows=new Lights();
 group.name=isJunk?'Red sails':'Double-decker ferry';
 const fit=place(g,0,0,0);
 const navy=0x141426,amber=0xf1a34c,cream=0xffefd2,green=0x185441;
 const rim=(w,l,y,rise=0,power=.57,shift=0)=>{
   const a=[],samples=far?20:36;
   for(let i=0;i<samples;i++){
    let q=TAU*i/samples;
    a.push(V(w*.5*Math.sign(cos(q))*abs(cos(q))**power,y+rise*abs(sin(q))**4,l*.5*sin(q)+shift));
   }
   return a;
 };
 const skin=(a,b,col,k=0,cap=false)=>g.loft(a,b,col,k,cap);
 const cord=(a,b,r=.023,col=navy,k=0)=>g.pole(a,b,r,col,k,r,5);
 const bulb=(p,r=.133)=>{
   if(!far)fit('beacon',amber,NEON,p.x,p.y,p.z,r,r,r);
   glows.add(p,r*9,amber,.76);
 };
 if(isJunk){
   skin(rim(4.5,15,-.66),rim(5.2,19,1.34,1.31),0x351b22,WOOD);
   skin(rim(5.2,19,1.34,1.31),rim(5.31,19.28,1.47,1.31),0xda7831,NEON);
   skin(rim(5.31,19.28,1.47,1.31),rim(5.6,19.77,1.96,1.57),0x241721,WOOD,true);
   skin(rim(5.66,19.8,1.95,1.57),rim(5.65,19.88,2.04,1.59),0xcf6831,NEON);
   skin(rim(5.16,17,.41,.51),rim(5.16,17,.56,.51),0xb8251d,PAINT);
   fit('junkCabin',0x512425,WOOD,0,0,3.43);
   for(let side of [-1,1]){
    for(let i=0;i<9;i++)g.box(side*2.2,2.77,.82+i*.66,.13,.83,.44,amber,NEON);
    if(!far)for(let j=0;j<4;j++){
      g.post(side*1.98,2.,-5+j, .069,1.14,navy);
      bulb(V(side*1.99,3.09,-5+j),.15);
    }
    cord(V(side*1.98,3.,-5.76),V(side*1.98,3.,-1.39),.064,navy);
    cord(V(side*1.98,2.56,-5.53),V(side*1.98,2.56,-1.39),.049,navy);
   }
   fit('junkRoof',0x331c24,WOOD,0,0,3.43);
   if(!far)for(const d of [-1,1])g.curve([V(d*2.466,3.39,0),V(d*2.466,3.18,3.43),V(d*2.466,3.39,6.86)],.036,amber,NEON,8,5);
   cord(V(0,2.27,-7.5),V(0,3.89,-12.73),.106,0x38201a);
   cord(V(0,1.04,-8.81),V(0,3.82,-12.7));
   // Panels share curved seams. The horizontal wood battens follow the billow.
   for(let [z,bottom,h,w,slant,angle] of [[-6.19,3.44,8.8,4.23,-.9,.47],[-1.91,4.04,12.53,6.33,-.19,.43],[5.,4.29,8.42,4.06,.76,.48]]){
     const tip=V(0,bottom+h+.75,z+slant);
     g.pole(V(0,1.89,z),tip,.132,0x452724,WOOD,.068,8);
     cord(tip,V(1.94,2.04,z+1.82));cord(tip,V(-1.94,2.04,z+1.82));
     cord(tip,V(0,2.76,z-2.77));
     if(z<-5)cord(tip,V(0,3.8,-12.7));
     if(z>3)cord(tip,V(0,3.48,9.56));
     const panel=(u,v)=>{
       const bow=sin(Math.PI*v);
       const offset=(u-.21)*w*(.97+.21*bow-.43*v**6);
       const y=bottom+v*h+w*(u*.082+(.94-u)*.31*v**3+u*.196*(1.-v)**3-.159*v**3);
       return V(offset*angle+.69*sin(u*Math.PI),y,z+offset+slant*v);
     };
     const rows=far?5:9,cols=far?3:7;
     for(let a=0;a<rows;a++){
       let u0=a/rows,u1=(a+1)/rows;
       for(let i=0;i<cols;i++){
         let f=i/cols,b=(i+1)/cols;
         const p=panel(f,u0),q=panel(b,u0),s=panel(f,u1),t=panel(b,u1);
         let shade=.81+sin((i+.5)*Math.PI/cols)*.17+cos(a*.92)*.037;
         g.face([p,q,t,s],tint(0xbe2117,shade),SAIL);
         if(!a)cord(p,q,.045);
         cord(s,t,.042);
         if(i===0)cord(p,s,.049);
         if(i===cols-1)cord(q,t,.047);
       }
     }
     g.face([tip,tip.clone().add(V(0,-.55,0)),tip.clone().add(V(.47,-.24,1.93))],0xe92c1b,SAIL);
     bulb(tip,.087);
   }
   for(let i=0;i<=10;i+=far?2:1){
     const z=-8+i*1.61,y=3.25+1.05*(z/8)**2;
     for(let j of [-1,1])bulb(V(j*2.*(1.-(z/10)**4),y,z),.111);
   }
 }else{
   skin(rim(8,35,-.72),rim(10.2,39,1.63,.37),green,PAINT);
   skin(rim(10.2,39,1.63,.37),rim(10.41,39.53,1.89,.34),navy,0,true);
   skin(rim(10.36,38,1.91),rim(10.34,38,2.77),green,PAINT);
   skin(rim(10.62,38.11,2.76),rim(10.62,38.11,2.94),cream,PAINT);
   for(let side of [-1,1]){
    if(far){
      // Both deck bands, the lit cabins and the two bridges read across
      // the water. Keep the close model for individual vents and fenders.
      g.box(side*4.21,3.51,0,.09,1.23,31.95,0x493d33,19);
      g.box(side*4.58,5.99,0,.1,1.46,31.95,0x4a5455,19);
      for(let i=-7;i<=7;i++){
        g.box(side*4.69,4.86,i*2.19,.13,4.11,.16,cream,PAINT);
        if(i%3===0)glows.add(V(side*4.83,5.69,i*2.19),2.6,amber,.35);
      }
      g.box(side*4.77,6.44,0,.12,.08,25.,0xffdbad,NEON);
    }else for(let i=-13;i<=13;i++){
      const z=i*1.19;
      g.box(side*4.21,3.51,z,.09,1.23,1.,(i+51)%4===0?0x534c45:0x44382c,19);
      g.box(side*4.58,5.99,z,.1,1.46,.95,i%3==0?0x627174:0x3f4346,19);
      g.post(side*4.69,2.81,z-.55,.073,4.11,cream,PAINT,.073,5);
      if(i%5==0)glows.add(V(side*4.83,5.69,z),2.6,amber,.35);
    }
    g.box(side*4.779,5.61,0,.112,.155,32.52,cream,PAINT);
    if(!far)for(let j=-3;j<=3;j++){
      const x=side*(5.15-.95*(j/3)**4),z=j*4.65;
      fit('fender',0x171c24,0,x,2.07,z);
      if(!compact)for(const d of [-1,1])cord(V(x,2.36,z+.244*d),V(x*.98,2.85,z+.391*d),.034,0x947556,WOOD);
    }
   }
   skin(rim(10.22,37,4.11),rim(10.75,37,4.43),cream,PAINT,true);
   skin(rim(10.69,37.1,4.38),rim(10.56,37.1,4.56),green,PAINT);
   skin(rim(10.1,36,4.44),rim(10.,36,5.33),cream,PAINT);
   skin(rim(10.61,36.6,6.59),rim(10.69,36.66,6.97),cream,PAINT,true);
   skin(rim(10.64,36.53,6.97),rim(10.46,36.5,7.16),green,PAINT,true);
   for(let j of [-1,1]){
     let z=j*14.05;
     fit('wheelhouse',cream,PAINT,0,0,z);
     fit('bridgeGlass',0x334952,19,0,0,z);
     fit('bridgeRoof',cream,PAINT,0,0,z);
     g.post(0,8.39,z,.083,2.65,navy);bulb(V(0,11,z),.16);
     if(!far)for(let i=-3;i<4;i++)g.post(i,2.84,j*17,.086,4.11,cream,PAINT);
   }
   if(!far)for(let j of [-1,1]){
     const z=j*14.05;
     cord(V(0,10.96,z),V(0,9.62,0),.026,0x343434);
     cord(V(0,10.81,z),V(0,7.15,j*17.77),.029,0x3b4141);
     g.box(0,10.223,z,2.94,.076,.077,cream,PAINT);
     g.box(0,9.785,z,1.72,.088,.068,cream,PAINT);
     g.post(0,7.02,j*17.6,.044,2.157,0xc8b397,STEEL,.031,5);
     for(let k=-3;k<=3;k++)g.box(.552*k,8.193,z+j*1.913,.092,.716,.132,cream,PAINT);
     g.box(0,8.592,z,4.61,.069,3.963,0x39665c,PAINT);
   }
   for(let n=-1;n<=1;n+=2){
     cord(V(n*1.78,7.21,4.37),V(n*.801,9.27,.27),.03,0x414341);
     g.post(n*1.456,7.12,-1.27,.161,1.915,0xa89877,STEEL,.134,8,true);
   }
   fit('stack',0x232636);
   g.post(0,8.57,0,1.31,.42,cream,PAINT,1.3,14);
   g.post(0,9.,0,1.3,.32,green,PAINT,1.29,14);
   // Deck guard rails, life rings, slats, roof ventilators and trim.
   if(!far)for(let side of [-1,1]){
     for(let i=-12;i<=12;i++){
       const z=i*1.19;
       g.box(side*4.32,3.12,z,.09,.404,1.079,0x735240,WOOD);
       g.box(side*4.03,3.76,z,.23,.061,.97,0x161c20);
       if(i%3===1||i%5===2)g.box(side*4.704,6.031,z,.053,.985,.848,0x52483c,19);
       g.box(side*4.851,5.486,z,.065,.12,1.14,0x6d4a31,WOOD);
     }
     for(let y of [3.05,3.27,3.54,5.4,6.46])g.box(side*4.846,y,0,.051,.049,29.4,0x7d857c,STEEL);
     g.box(side*5.212,1.58,0,.072,.087,23.1,0xe1ceb3,PAINT);
     for(let j=-10;j<=10;j++){
       const z=j*1.19;
       g.box(side*4.756,6.44,z,.21,.088,1.17,0xffdbad,NEON);
       g.box(side*4.807,3.98,z,.083,.149,1.05,green,PAINT);
       g.box(side*4.825,5.91,z+.218,.058,.958,.04,0x5e5952,STEEL);
       if((j+10)%5===0)g.box(side*4.79,5.98,z,.091,.872,.423,0x766b55,WOOD);
     }
     for(const z of [-12,-4.5,4.5,12]){
       fit('channel5',0x35443e,STEEL,side*4.863,4.42,z,.96,.8,1.12);
       g.pole(V(side*4.892,3.01,z),V(side*4.892,4.32,z),.03,cream,STEEL,.028,6);
       fit('lifeRing',0xd34e2a,PAINT,side*5.13,4.92,z);
       fit('bands',0xffedcd,PAINT,side*5.13,4.92,z);
       g.box(side*4.83,6.09,z,.116,1.02,.19,0xc8c7bc,PAINT);
     }
     for(let j=-4;j<=4;j++){
       g.post(side*3.76,7.15,j*2.36,.044,.634,0xa6a9a6,STEEL,.04,5);
       fit('ventHood',0x969994,STEEL,side*2.51,7.311,j*2.36);
     }
     g.box(side*3.76,7.78,0,.052,.042,18.94,cream,PAINT);
     for(let k of [-1,1]){
       for(let j=-1;j<=1;j++)g.box(side*2.26,8.19,14.05*k+j,.13,.718,.096,cream,PAINT);
       g.box(side*2.27,8.63,14.05*k,.19,.096,4.11,green,PAINT);
     }
   }
 }
 g.mesh(material,group,'Hull and rigging');glows.mesh(uniforms,group);return group;
}

export function traffic(parent,mat,uniforms,water){
 // The detailed and distant models share one transform and one visibility
 // decision in the main, reflection and shadow passes. Clones share buffers.
 const fleet=[];
 function makeBoat(isJunk){
   const detailed=vessel(mat,uniforms,isJunk,false),distant=vessel(mat,uniforms,isJunk,true);
   return ()=>{
     const group=new T.Group(),near=detailed.clone(),far=distant.clone();
     group.add(near,far);parent.add(group);
     fleet.push({group,near,far,range:(compact?110:157)*(isJunk?.76:1)});
     return group;
   };
 }
 const junk=makeBoat(true),ferry=makeBoat(false);
 const boats=[junk(),ferry(),junk(),ferry(),ferry(),junk()];
 const docked=ferry();
 docked.position.set(136.,.02,430.1);docked.rotation.y=.908;docked.scale.setScalar(.97);
 const flock=new T.Group();parent.add(flock);
 const rand=rng(42);
 let birds=[];
 const wing=new T.BufferGeometry();
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.18,.48,.19,.02,1.08,-.04,.37,.51,.16,.182,0,0,.18],3));
 wing.setIndex([0,1,3,0,3,4,1,2,3]);
 const dark=new T.MeshBasicMaterial({color:0x252446,side:T.DoubleSide});
 for(let i=0;i<13;i++){
   const p=new T.Group(),l=new T.Mesh(wing,dark),r=l.clone();l.scale.x=-1;
   p.add(l,r);p.rotation.y=.74+rand(-.52,.52);
   p.position.set(rand(-10,13),rand(-5,6),rand(-18,18));
   p.scale.setScalar(rand(.64,1.36));flock.add(p);birds.push([l,r]);
 }
 return (t,eye)=>{
   const wrap=(a,b)=>((a+b/2)%b+b)%b-b/2;
   const j=wrap(27+t*.569,2100);
   const path=[
    [-84+26*sin(.032*t),915-j,.18,.91],
    [-108+29*sin(t*.027),768+wrap(28-t*2.66,2780),-.33*cos(t*.027),1],
    [-170,720+wrap(-615+t*.68,2700),3.08,.96],
    [-283+24*sin(t*.019),wrap(-517+t*4.75,2160),2.98,1.14],
    [-411,wrap(470-t*4.32,2534),-.12,.92],
    [9.,1190+69*sin(t*.009),2.96,.83]
   ];
   docked.position.y=.078*sin(t*.63);docked.rotation.z=.012*sin(t*.6);
   boats.forEach((o,i)=>{
    let [x,z,A,sc]=path[i];
    o.position.set(x,.091*sin(t*.69+i*3),z);
    o.rotation.set(.0104*sin(t*.79+i*6),A,.024*cos(t*.81+i),'YXZ');o.scale.setScalar(sc);
    if(i<4)water.shore[i].set(x,z,(i%2===0?19:38)*sc,i<2?1:-1);
   });
   for(const {group,near,far,range} of fleet){
     const threshold=(quality.energy?.68:quality.tier===2?1.18:1)*(range+(near.visible?12:0))*group.scale.x;
     near.visible=group.position.distanceToSquared(eye)<threshold*threshold;
     far.visible=!near.visible;
   }
   birds.forEach(([l,r],i)=>{
    const b=.24*sin(t*3.94+i*2.187)*(.57+.43*sin(t*1.36+i));
    l.rotation.z=-b;r.rotation.z=b;
   });
   flock.position.set(-130+49*sin(t*.032),41+9*sin(t*.056),490+158*sin(t*.021));
 };
}
