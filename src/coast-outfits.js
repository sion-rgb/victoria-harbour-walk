import * as T from 'three';
import {place} from './bob.js';
import {Sculpt,v,tau,sin,cos,tint,SKIN,METAL,KNIT,NYLON} from './sculpt.js';
import {HIP,ANKLE,UPPER,LOWER,bindHip} from './outfits.js';

const {clamp,smoothstep}=T.MathUtils;
const sides=[-1,1],skin=0xffd3b8,ivory=0xfff4dc,linen=0xf3ddbc,navy=0x24344c,blue=0x147586;
const leather=0x975232,trim=0x653828,gold=0xf6bd65,silver=0xd5d5cb,ink=0x262431;
const armLength=.295,forearm=.251;

// A linen blouse under a fitted pinafore. The strap crosses both shoulders
// of the bodice, with the bag resting on the free side of the hip.
function dress(m){
 m.loft([[1,.096,.077],[1.072,.092,.076],[1.14,.112,.093,.011],
  [1.19,.126,.103,.016],[1.225,.124,.099,.014],[1.251,.122,.087,.009],
  [1.277,.136,.07],[1.303,.11,.061],[1.32,.057,.049],[1.322,.041,.043]],ivory,KNIT,36,1,
  (p,a,t)=>{p.y-=.018*sin(a)**2+.016*Math.max(0,cos(a))*t**4});
 m.loft([[.995,.116,.094],[1.044,.102,.084],[1.07,.103,.085],[1.107,.113,.096,.008],
  [1.148,.127,.11,.016],[1.178,.135,.115,.021],[1.217,.133,.11,.017]],
  (u,t)=>tint(blue,.84+.17*sin(t*2.67)+.045*cos(10*tau*u)),0,40,.98,(p,a,t)=>{
    p.y-=t**4*(.009+.02*cos(a*2)+.042*sin(a)**6);
    p.z+=.0028*cos(13*a)*cos(a)*(1-t);
  });
 for(const d of sides){
  const strap=[[d*.081,1.167,.092],[d*.093,1.211,.104],[d*.094,1.233,.087],[d*.097,1.283,.046],
   [d*.091,1.299,0],[d*.09,1.271,-.061],[d*.088,1.205,-.071],[d*.079,1.164,-.061]];
  m.line(strap,[.007,.0135,.0145,.014,.009],blue,0,16,8,.41);
  m.oval(d*.092,1.222,.104,.006,.006,.003,gold,METAL);
  m.line([[d*.047,1.322,0],[d*.044,1.303,.05],[d*.027,1.275,.081],[0,1.251,.104]],.0017,gold,METAL);
 }
 m.oval(0,1.245,.109,.007,.011,.004,gold,METAL);
 m.oval(0,1.245,.112,.005,.007,.003,blue,METAL);
 m.loft([[1.007,.123,.107],[1.02,.121,.104],[1.055,.11,.098]],0x164f64,0,36,.83);
 m.block(.003,1.034,.103,.045,.032,.008,gold,METAL);
 m.block(.003,1.034,.108,.034,.021,.004,blue);
 m.line([[-.12,.966,.134],[-.091,1.043,.082],[-.043,1.141,.131],[.015,1.199,.147],
  [.075,1.268,.086],[.094,1.304,.003],[.058,1.273,-.073],[-.046,1.121,-.101],
  [-.146,.99,-.042],[-.167,.971,.057],[-.176,.965,.112]],.0115,trim,0,32,8,.42);
 const bag=place(m,-.142,.914,.11,-.41,.91,.94,.94);
 bag('satchel',leather);bag('foldover',0xad613b,0,0,.023,.035);
 bag('clasp',gold,METAL,0,-.006,.048);
 bag('clasp',trim,0,0,-.006,.056,.45,.45,.23);
 // Edge stitching follows the rotated foldover.
 const seam=x=>[-.142+cos(.41)*x-sin(.41)*.043,.909,.11+sin(.41)*x+cos(.41)*.043];
 m.line([seam(-.073),seam(0),seam(.073)],.00105,0xd69a69);
}

function photographer(m){
 const stripes=[[.804,.133,.104],[.862,.137,.104],[1.039,.126,.097],[1.166,.151,.115,.008],
  [1.241,.168,.109,.006],[1.29,.135,.092],[1.314,.081,.069],[1.324,.054,.054]];
 m.loft(stripes,navy,0,28,.87);
 m.loft([[.74,.012,.02],[.769,.057,.051],[.818,.124,.08],[.878,.125,.092]],navy,NYLON);
 m.loft([[1.301,.105,.079],[1.31,.093,.074],[1.317,.077,.067]],ivory,KNIT);
 // Follow the curved tee surface instead of projecting stripes onto the jacket.
 const band=y=>{
  const j=stripes.findIndex(s=>s[0]>y),a=stripes[j-1],b=stripes[j];
  const t=(y-a[0])/(b[0]-a[0]);
  return [y,T.MathUtils.lerp(a[1],b[1],t)+.002,T.MathUtils.lerp(a[2],b[2],t)+.002,(a[3]||0)*(1-t)+(b[3]||0)*t];
 };
 for(let y=.869;y<1.261;y+=.036)m.loft([band(y),band(y+.009)],ivory,0,28,.87);
 const edge=[[.793,.17,.136],[.812,.176,.138],[.874,.17,.137],[.921,.165,.133],
  [.984,.151,.122],[1.062,.141,.115],[1.128,.159,.123],[1.176,.172,.135,.006],
  [1.251,.188,.126],[1.289,.18,.106],[1.315,.131,.086],[1.34,.069,.061]];
 // Lay the placket and buttons on the same curved surface as the jacket.
 const ease=(p,a,t)=>{
  const loose=1-t*.61;
  const fold=(.005*cos(7*a+6*t)+.003*cos(16*a-2*t))*loose;
  p.y+=.009*cos(5*a+t*4)*loose-.018*sin(a)**2*t**3;
  p.x+=sin(a)*fold;p.z+=cos(a)*fold;
  p.y-=.018*Math.max(0,cos(a))*t**5;
 };
 m.loft(edge,(u,t)=>tint(linen,.945+.072*sin(t*2.9)+.036*cos(tau*7*u-8*t)),KNIT,44,.93,ease,.46);
 for(const d of sides){
  const seam=edge.map(([y,w,r,z=0],j)=>{
   const p=v(d*w*sin(.46)**.93,y,r*cos(.46)**.93+z);
   ease(p,d*.46,j/(edge.length-1));return p.toArray();
  });
  m.line(seam,.004,ivory);
  m.line(seam.map(([x,y,z])=>[x+d*.012,y,z-.002]),.00118,0xd0ab83);
  if(d===1)for(const i of [1,3,5,7,9]){
   const [x,y,z]=seam[i];m.oval(x+.006,y,z+.001,.006,.006,.004,0x936746,METAL);
  }
  m.line([[d*.052,1.336,-.041],[d*.079,1.316,.026],[d*.103,1.273,.099],[d*.05,1.227,.134]],
   [.02,.024,.026,.002],0xffebcc,0,15,9,.34);
  m.line([[d*.054,1.338,-.026],[d*.07,1.317,.063],[d*.069,1.251,.116],[d*.065,1.154,.139],
   [d*.068,1.114,.166]],.0082,0x463537,0,18,8,.46);
 }
 m.line([[-.118,1.238,-.094],[-.063,1.228,-.121],[0,1.226,-.126],[.063,1.228,-.121],[.118,1.238,-.094]],.0015,0xc8a478);
 // Stitch the chest pocket onto the side of the curved front.
 const pocket=(u,t)=>v(-.149+.063*u,1.126+.071*t-.012*sin(Math.PI*u)*(1-t),
  .09+.041*u+.0045*sin(Math.PI*u)+.004*sin(Math.PI*t));
 m.grid(12,6,false,pocket,0xe6cdaa,KNIT);
 m.line([0,.25,.5,.75,1].map(u=>pocket(u,1).toArray()),.0044,0xfff1d9);
 m.oval(-.116,1.183,.123,.005,.005,.003,0xab8661,METAL);
 const cam=place(m,0,1.091,.158);
 cam('cameraCase',ink);cam('cameraCap',silver,METAL);cam('viewfinder',silver,METAL);
 cam('dial',ink,METAL,-.047,.044);cam('focus',0x1c1c25,0,.012,0,.024);
 cam('filter',silver,METAL,.012,0,.024);cam('glass',0x22628b,METAL,.012,0,.024);
 m.oval(.003,1.103,.228,.008,.005,.002,0xb5eaed,METAL,.35);
 m.block(-.046,1.108,.183,.022,.011,.005,leather);
 m.block(-.053,1.078,.184,.027,.047,.012,0x503534);
 for(let i=0;i<6;i++)m.block(-.053,1.061+.006*i,.19,.024,.001,.002,0xb98663);
}

// Drape each horizontal ring around the legs, including the raised knee on
// steps. Rest positions stay intact so a switch mid-stride needs no warm-up.
function skirt(root,mat,body){
 const m=new Sculpt(),n=72;
 // Tightly spaced rings keep the two woven hem lines crisp as the fabric moves.
 const rings=[0,.012,.017,.021,.028,.035,.039,.045,...Array.from({length:18},(_,i)=>(i+1)/18)];
 const rows=rings.length-1,waist=v();
 m.grid(n,rows,true,(u,t,i,j)=>{
  const k=rings[j],a=tau*u,fold=(.012*cos(12*a-1.25*k)+.0037*sin(6*a+k))*(1-k);
  const flare=(1-k)**1.017;
  return v((.104+.13*flare+fold+.007*sin(k*7))*sin(a),.162-.743*(1-k)+fold*.77,
   (.085+.081*flare+fold)*cos(a));
 },(u,t,i,j)=>tint(j===2?0xffda94:j===5?0x65c2c1:j<5?0x125069:blue,
  .87+.10*rings[j]+.133*cos(12*tau*u-1.25*rings[j])+.049*sin(u*12*tau+8*rings[j])));
 const mesh=m.attach(root,mat),geo=mesh.geometry,attr=geo.attributes.position,base=attr.array.slice();
 mesh.frustumCulled=false;
 const depth=({thigh,calf},h)=>{
  const q=thigh.rotation.x,knee=UPPER*cos(q);
  const bend=h-knee;
  const arc=(bend+Math.sqrt(bend*bend+.012))*.5;
  return -Math.tan(q)*(h-arc)-arc*Math.tan(clamp(q+calf.rotation.x,-1.08,1.08));
 };
 let last;
 return (legs,cycle,moving,jump)=>{
  if(!moving&&last===0&&!jump)return;
  last=moving;
  for(let j=0;j<=rows;j++){
   const h=-base[3*j*n+1],mix=smoothstep(h,-.048,.178);
   const a=clamp(depth(legs[0],h),-.46,.47),b=clamp(depth(legs[1],h),-.46,.47);
   const sway=.023*sin(cycle-2*h)*moving*mix;
   const weight=1-smoothstep(h,-.104,.056);
   for(let i=0;i<n;i++){
    const index=j*n+i,k=index*3,angle=tau*i/n;
    const arc=(a+b)*.5+Math.abs(a-b)*.603*cos(angle)+(b-a)*.14*sin(angle);
    if(weight>0){
     waist.fromArray(base,k).applyQuaternion(body.quaternion).add(body.position);
     waist.x-=base[k];waist.y-=base[k+1];waist.z-=base[k+2];
    }
    attr.setXYZ(index,base[k]+sway+weight*waist.x,
      base[k+1]+mix*(.27*arc*arc+.007*sin(2*angle+cycle)*moving)+weight*waist.y,
      base[k+2]+mix*arc+weight*waist.z);
   }
  }
  attr.needsUpdate=true;geo.computeVertexNormals();
 };
}

function leg(root,mat,girl,d){
 const a=new Sculpt(),b=new Sculpt(),shoe=new Sculpt();
 const hue=girl?skin:navy,type=girl?SKIN:NYLON;
 if(girl){
  a.loft([[-UPPER-.044,.028,.028],[-UPPER,.05,.056],[-.36,.058,.066],[-.282,.055,.062],[-.244,.028,.03]],hue,type,18);
  b.loft([[-LOWER-.012,.029,.033],[-.371,.027,.033],[-.26,.035,.044,-.009],
   [-.166,.052,.057,-.012],[-.127,.053,.058,-.01],[-.059,.046,.052],[.009,.05,.056],[.037,.025,.026]],hue,type,20);
  b.loft([[-LOWER+.006,.032,.038],[-LOWER+.023,.033,.036]],leather);
  b.block(.032*d,-LOWER+.015,.005,.006,.013,.018,gold,METAL);
 }else{
  const crease=(p,a,t)=>{
   const fold=(.0026*sin(a*6+7*t)+.0024*cos(a*3-5*t))*sin(Math.PI*t);
   p.x+=fold*sin(a);p.z+=fold*cos(a)+.0029*cos(a)**17;
   p.y+=.006*cos(a*3-8*t)*sin(Math.PI*t);
  };
  const twill=(u,t)=>tint(navy,.98+.066*cos(5*tau*u+.26)+.043*sin(6*t+8*tau*u));
  a.loft([[-UPPER-.046,.045,.052],[-UPPER-.012,.065,.075],[-.422,.063,.071],
   [-.389,.062,.069],[-.32,.064,.077],[-.256,.074,.085],[-.161,.078,.089],
   [-.082,.081,.089],[.012,.076,.091],[.071,.066,.078]],twill,type,26,.97,crease);
  b.loft([[-LOWER+.014,.045,.051],[-LOWER+.033,.048,.057],[-.365,.053,.057],
   [-.336,.056,.064],[-.308,.05,.058],[-.234,.053,.062,-.003],
   [-.144,.059,.072,-.011],[-.076,.058,.066],[-.052,.061,.072],
   [-.015,.062,.068],[.021,.057,.065],[.049,.041,.051]],twill,type,26,.94,crease);
  b.loft([[-LOWER+.012,.054,.063],[-LOWER+.017,.055,.064],[-LOWER+.049,.056,.066],
   [-LOWER+.053,.053,.064]],0x344666,type,24,.87);
  b.oval(0,-LOWER,.002,.04,.053,.045,ink);
 }
 const sole=girl?trim:0xd9b995,top=girl?leather:ivory;
 shoe.loft([[.001,.001,.001,.049],[.001,.042,.107,.049],[.009,.048,.112,.05],[.023,.048,.111,.05],[.025,.046,.109,.05]],sole,0,24,.69);
 shoe.loft([[.021,.047,.11,.05],[.039,.046,.109,.05],[.052,.043,.093,.035],
  [.063,.04,.068,.015],[.09,.039,.046,-.004],[.091,.024,.039,-.004]],top,0,24,.79);
 shoe.block(0,.062,.079,.083,.011,.02,girl?trim:navy);
 shoe.line([[-.039,.048,.081],[-.032,.047,.132],[0,.043,.153],[.032,.047,.132],[.039,.048,.081]],.0018,girl?0xe09b69:0xd4c6b5,0,14);
 for(const side of sides)shoe.line([[side*.037,.065,-.021],[side*.043,.048,.005],[side*.045,.036,.056]],.0036,girl?trim:0xb1a494);
 if(girl)shoe.block(0,.07,.079,.028,.005,.012,gold,METAL);
 else for(let i=0;i<3;i++)shoe.line([[-.028,.076-i*.006,.043+i*.014],[0,.081-i*.006,.043+i*.014],[.028,.076-i*.006,.043+i*.014]],.003,ivory);
 const thigh=a.attach(root,mat),calf=b.attach(thigh,mat),foot=shoe.attach(calf,mat,0,ANKLE);
 thigh.position.x=d*(girl?.067:.078);calf.position.y=-UPPER;foot.position.y=-LOWER;
 return {thigh,calf,foot,blendHip:bindHip(thigh)};
}

function arm(body,mat,girl,d){
 const a=new Sculpt(),b=new Sculpt(),hand=new Sculpt(),inside=girl?d>0:d<0;
 a.loft([[-.322,.017,.018],[-.297,.036,.039],[-.241,.037,.041],[-.095,.049,.052],[-.01,.046,.057]],skin,SKIN,18);
 if(girl){
  a.loft([[-.175,.048,.05],[-.143,.051,.055],[-.132,.059,.064],[-.091,.068,.071],
   [-.035,.062,.068],[.009,.056,.061],[.032,.038,.042],[.04,.001,.001]],ivory,KNIT,24,1,
   (p,a,t)=>{p.z+=.003*cos(9*a)*sin(t*Math.PI);p.y-=d*.011*sin(a)*sin(t*Math.PI)});
  a.loft([[-.173,.049,.052],[-.164,.05,.053]],0xeac29e);
 }else{
  a.loft([[-.32,.048,.053],[-.291,.056,.061],[-.264,.052,.062],[-.233,.061,.067],
   [-.218,.056,.064],[-.193,.06,.066],[-.158,.058,.061],[-.081,.061,.07],
   [-.032,.063,.071],[.009,.056,.059],[.03,.034,.041],[.038,.001,.001]],linen,KNIT,26,1,(p,a,t)=>{
    p.y+=.007*cos(4*a+10*t)*sin(t*Math.PI)-d*.015*sin(a)*t*t*(1-smoothstep(t,.82,1));
    p.z+=.003*cos(7*a-9*t)*sin(t*Math.PI);
   });
  a.loft([[-.308,.059,.066],[-.301,.061,.066],[-.254,.063,.067],[-.247,.059,.065]],0xfcebd0,KNIT);
 }
 b.loft([[-forearm-.014,.021,.024],[-forearm+.012,.023,.027],[-.181,.026,.032],
  [-.084,.038,.041],[-.047,.04,.044],[.006,.035,.037],[.033,.018,.019]],skin,SKIN,16);
 if(!inside){
  const watch=place(b,0,-.212,0,0,girl?.78:.86,girl?.36:.95,girl?.82:.88);
  watch('watchBand',girl?gold:trim,girl?METAL:0);
  if(!girl){
   watch('watchFace',gold,METAL,.033);
   watch('watchFace',ink,0,.039,0,0,.6,.88,.88);
  }
 }
 hand.oval(0,-.038,0,.023,.049,.034,skin,SKIN);
 hand.line([[-.008*d,-.021,.018],[(inside?.005:-.016)*d,-.043,.033],[(inside?.017:-.021)*d,-.062,.029]],[.012,.011,.004],skin,SKIN);
 for(let i=0;i<4;i++){
  const z=.022-.014*i+(inside?d*.006:0),end=-.119+.008*Math.abs(i-1.2);
  hand.line([[0,-.059,z],[(inside?.003:.004)*d,-.084,z],[(inside?.012:-.008)*d,inside?-.1:end,z],
   [(inside?.019:-.014)*d,inside?-.104:end-.004,z]],[.009,.009,.007,.002],skin,SKIN,7,6);
 }
 const upper=a.attach(body,mat),lower=b.attach(upper,mat),wrist=hand.attach(lower,mat);
 upper.position.set(d*(girl?.14:.164),girl?.382:.377,0);
 upper.geometry.scale(girl?.89:.949,1,girl?.903:.956);
 lower.geometry.scale(girl?.89:.975,1,girl?.888:.964);
 if(!inside)wrist.geometry.scale(.945,.959,.95);
 lower.position.y=-armLength;wrist.position.y=-forearm;
 return {upper,lower,wrist};
}

export function coastalOutfit(root,mat,girl){
 const m=new Sculpt();
 m.loft([[1.274,.057,.053],[1.343,.042,.046],[1.393,.041,.044],[1.46,.05,.053]],skin,SKIN);
 if(girl)dress(m);else photographer(m);
 const body=m.attach(root,mat,0,HIP);
 return {body,arms:sides.map(d=>arm(body,mat,girl,d)),legs:sides.map(d=>leg(root,mat,girl,d)),drape:girl?skirt(root,mat,body):null};
}

// Solve the inner arms in world space. Their shoulders can have different
// heights on stairs. The reachable wrist targets share a single moving grip.
const down=v(0,-1,0),up=v(0,1,0),forward=v(0,0,1),inv=new T.Quaternion();
function aim(joint,from,to){
 joint.parent.getWorldQuaternion(inv).invert();
 joint.quaternion.setFromUnitVectors(down,to.clone().sub(from).normalize().applyQuaternion(inv));
}
export function linkHands(cast,theta,phase,moving){
 const right=v(cos(theta),0,-sin(theta)),ahead=v(sin(theta),0,cos(theta));
 const hands=cast.map(({arms,girl,size,cycle})=>{
  const side=girl?1:-1,outer=arms[girl?0:1],inside=arms[girl?1:0];
  const swing=side*cos(cycle)*moving;
  outer.upper.rotation.set(.14+.32*swing,-side*.075,-side*(girl?.214:.151));
  outer.lower.rotation.set(-.32-.12*Math.max(0,-swing),0,side*.071);
  return {side,size,...inside,start:inside.upper.getWorldPosition(v())};
 });
 const center=hands[0].start.clone().lerp(hands[1].start,.5);
 center.y=Math.max(...hands.map(h=>h.start.y-.456*h.size));
 center.addScaledVector(ahead,.077+.045*sin(phase*tau)*moving);
 for(const {upper,lower,wrist,side,size,start} of hands){
  const end=center.clone().addScaledVector(right,-side*.03);
  const delta=end.clone().sub(start),dist=delta.length();
  const a=size*armLength,b=size*forearm;
  const along=(a*a-b*b+dist*dist)/(2*dist);
  delta.normalize();
  const pole=ahead.clone().negate().addScaledVector(right,-side*.35);
  pole.addScaledVector(delta,-pole.dot(delta)).normalize();
  const elbow=start.clone().addScaledVector(delta,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  aim(upper,start,elbow);aim(lower,elbow,end);
  wrist.quaternion.copy(lower.getWorldQuaternion(inv).invert())
   .multiply(new T.Quaternion().setFromAxisAngle(up,theta))
   .multiply(new T.Quaternion().setFromAxisAngle(forward,side*.264));
 }
}
