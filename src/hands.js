import * as T from 'three';
import {Sculpt,SKIN,sin,cos,tau,tint,v} from './sculpt.js';

const {smoothstep,clamp}=T.MathUtils;

// Build matching open and curved profiles for the walking hands. Both share
// one wrist mesh. Each fingertip has a slightly different length and bend.
function palm(side,skin,joined){
 const m=new Sculpt(),d=side;
 const colour=(u,t)=>tint(skin,.91+.09*t+.024*cos(tau*u));
 m.loft([[-.075,.006,.021],[-.07,.013,.029],[-.057,.017,.034],[-.038,.019,.033],
  [-.017,.019,.028],[0,.022,.026],[.013,.015,.02],[.02,.001,.001]],colour,SKIN,20,.87);
 const digit=(path,r)=>{
  m.line(path,[r,r*.98,r*.87,r*.79,r*.68],colour,SKIN,10,8);
  m.oval(...path.at(-1),r*.68,r*.74,r*.68,skin,SKIN,0,9);
 };
 digit(joined?[[.004*d,-.026,.017],[.009*d,-.041,.031],[.02*d,-.05,.036],[.031*d,-.057,.033]]:
   [[0,-.025,.017],[-.011*d,-.041,.03],[-.018*d,-.056,.038],[-.022*d,-.068,.035]],.011);
 for(let i=0;i<4;i++){
  const z=.023-i*.0158,end=[.125,.133,.124,.111][i],bend=.005+.0027*i;
  const gap=z+d*.0056;
  digit(joined?[[0,-.059,z],[-.005*d,-.079,gap],[.006*d,-end*.79,gap],[.024*d,-end*.75,gap]]:
   [[0,-.06,z],[-.002*d,-end*.71,z],[-bend*d,-end*.92,z*1.03],[-2*bend*d,-end,z*1.04]],.00782-.00028*i);
  // Knuckle pads use identical topology in both wrist poses.
  m.oval(-d*.004,-.062,z,.009,.011,.0076,skin,SKIN,0,6);
 }
 return m;
}

export function walkingHand(lower,mat,side,skin,length,girl,inside){
 const model=palm(side,skin,false),wrist=model.attach(lower,mat);
 wrist.position.y=-length;
 if(girl)wrist.scale.set(.92,.955,.926);
 if(!inside)return {wrist};
 const geometry=wrist.geometry,attr=geometry.attributes.position;
 const open=attr.array.slice(),closed=new Float32Array(palm(side,skin,true).p);
 let last=0;
 function flex(blend){
  if(blend===last)return;
  last=blend;
  for(let i=0;i<open.length;i++)attr.array[i]=open[i]+(closed[i]-open[i])*blend;
  attr.needsUpdate=true;geometry.computeVertexNormals();
 }
 return {wrist,flex};
}

const down=v(0,-1,0),up=v(0,1,0),forward=v(0,0,1);

// A two-link arm with a pole to choose the outside of the elbow.
const delta=v();
function bend(shoulder,target,pole,a,b,elbow){
 delta.subVectors(target,shoulder);
 const dist=clamp(delta.length(),Math.abs(a-b)+.0001,a+b-.0001);
 const along=(a*a-b*b+dist*dist)/(2*dist);
 delta.normalize();
 pole.addScaledVector(delta,-pole.dot(delta)).normalize();
 return elbow.copy(shoulder).addScaledVector(delta,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
}

// Use the actual distance between joints. Both couples have different
// forearm lengths and shoulder offsets, even within the same pair.
export function handLink(cast){
 const arms=cast.map(({arms,girl,size})=>{
  const inner=arms[girl?1:0];
  return {...inner,side:girl?1:-1,size,shoulder:v(),target:v(),
   a:-inner.lower.position.y*size,b:-inner.wrist.position.y*size,
   free:[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()]};
 });
 const right=v(),ahead=v(),center=v(),elbow=v(),pole=v(),dir=v();
 const inv=new T.Quaternion(),yaw=new T.Quaternion(),curl=new T.Quaternion();
 function aim(joint,from,to){
  joint.parent.getWorldQuaternion(inv).invert();
  dir.subVectors(to,from).normalize().applyQuaternion(inv);
  joint.quaternion.setFromUnitVectors(down,dir);
 }
 return (theta,phase,moving,progress)=>{
  const reach=smoothstep(progress,.18,1),grip=smoothstep(progress,.66,1);
  for(const arm of arms)arm.flex(grip);
  if(!reach)return;
  right.set(cos(theta),0,-sin(theta));ahead.set(sin(theta),0,cos(theta));
  yaw.setFromAxisAngle(up,theta);
  for(const arm of arms)arm.upper.getWorldPosition(arm.shoulder);
  center.copy(arms[0].shoulder).lerp(arms[1].shoulder,.5);
  center.addScaledVector(ahead,.071+.042*sin(phase*tau)*moving);
  // Raise the grip on steps until both wrists can reach it.
  let height=-Infinity;
  for(const {target,side,shoulder,a,b,size} of arms){
   target.copy(center).addScaledVector(right,-side*.031*size).addScaledVector(ahead,side*.006);
   const h2=(target.x-shoulder.x)**2+(target.z-shoulder.z)**2;
   const drop=Math.min(.46*size,Math.sqrt(Math.max(0,(a+b-.005)**2-h2)));
   height=Math.max(height,shoulder.y-drop);
  }
  for(const {upper,lower,wrist,side,shoulder,target,a,b,free} of arms){
   if(reach<1){
    free[0].copy(upper.quaternion);free[1].copy(lower.quaternion);free[2].copy(wrist.quaternion);
   }
   target.y=height+side*.003;
   pole.copy(ahead).negate().addScaledVector(right,-side*.31);
   bend(shoulder,target,pole,a,b,elbow);
   aim(upper,shoulder,elbow);aim(lower,elbow,target);
   wrist.quaternion.copy(lower.getWorldQuaternion(inv).invert()).multiply(yaw)
    .multiply(curl.setFromAxisAngle(forward,side*.279));
   if(reach<1){
    upper.quaternion.slerp(free[0],1-reach);
    lower.quaternion.slerp(free[1],1-reach);
    wrist.quaternion.slerp(free[2],1-reach);
   }
  }
 };
}

// Rest the taller partner's arms over the shoulders and the shorter partner's
// around the waist. Open the elbows before turning in, then wrap the forearms.
// Turn the palm towards the fabric while keeping the thumb uppermost.
const normal=v(),axis=v(),thumb=v(),basis=new T.Matrix4();
const direction=v(),inv=new T.Quaternion(),upperPose=new T.Quaternion(),lowerPose=new T.Quaternion(),palmPose=new T.Quaternion();
const target=v(),pole=v(),elbow=v(),openPose=new T.Quaternion();
export function embraceArms({arms,girl,body},partner,amount,second){
 const lift=girl?smoothstep(amount,.222,.791):smoothstep(amount,.082,.684);
 const wrap=smoothstep(amount,.59,.98);
 const arc=sin(Math.PI*clamp((amount-.2)/.61,0,1));
 if(!lift)return;
 for(let i=0;i<2;i++){
  const {upper,lower,wrist}=arms[i],d=i?1:-1;
  upperPose.setFromUnitVectors(down,direction.set(d*(.84+arc*(girl?.089:.846)),girl?-.365:-.245,1).normalize());
  lowerPose.setFromUnitVectors(down,direction.set(d*arc*(girl?.21:.7),-.38,1).normalize());
  if(wrap){
   // Place the wrist on the partner, then solve back to this shoulder.
   // The high wrap rests on the shoulder blades, the low one clears the bag.
   const x=girl?(second?.106:.116):.084;
   const y=girl?(second?.103+d*.028:.013+d*.01):.293+d*.035;
   const z=girl?(second?.132:.138):second?.128:.153;
   target.set(-d*x,y,-z);
   body.worldToLocal(partner.body.localToWorld(target));
   pole.set(d,(girl?-.942:-.535)+.131*d,.018);
   bend(upper.position,target,pole,-lower.position.y,-wrist.position.y,elbow);
   upperPose.slerp(openPose.setFromUnitVectors(down,direction.subVectors(elbow,upper.position).normalize()),wrap);
   lowerPose.slerp(openPose.setFromUnitVectors(down,direction.subVectors(target,elbow).normalize()),wrap);
  }
  // Stagger the two hands. Keep the lower wrap below the backpack.
  axis.set(d,girl&&!second?.46:.203,girl?(second?-.064:-.193):.169).normalize();
  thumb.crossVectors(normal.set(0,0,d),axis).normalize();
  normal.crossVectors(axis,thumb);
  palmPose.setFromRotationMatrix(basis.makeBasis(normal,axis,thumb));
  wrist.quaternion.slerp(palmPose.premultiply(inv.copy(lowerPose).invert()),lift);
  lower.quaternion.slerp(lowerPose.premultiply(inv.copy(upperPose).invert()),lift);
  upper.quaternion.slerp(upperPose,lift);
 }
}
