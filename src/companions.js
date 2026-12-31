import * as T from 'three';
import {pairPoint as point} from './route.js';
import {outfit,HIP,eyeLine,ANKLE,UPPER,LOWER} from './outfits.js';
import {handLink,embraceArms} from './hands.js';
import {coastalOutfit} from './coast-outfits.js';
import {coastalHead,coastalExpressions} from './sea-faces.js';
import {portrait} from './portrait.js';
import {v,wardrobe,PI,tau,sin,cos,abs} from './sculpt.js';
import {walkSurface} from './walk-surface.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const wrap=x=>Math.atan2(sin(x),cos(x));
const reach=UPPER+LOWER;

function makeWalker(parent,mat,girl,second){
 const root=new T.Group(),size=second?(girl?.972:1.043):(girl?.951:1.032);
 parent.add(root);root.scale.setScalar(size);
 const suit=(second?coastalOutfit:outfit)(root,mat,girl);
 const {head,curls}=(second?coastalHead:portrait)(suit.body,mat,girl);
 const neckDrop=second?(girl?.02:.009):(girl?.013:.019);
 head.position.set(0,eyeLine(girl)-HIP-neckDrop,.011);
 // Local lip centres on the four meshes, measured in the face's eye frame.
 const lip=girl?v(0,second?-.0726:-.0704,.115):v(0,second?-.075:-.0755,.1107);
 return {root,size,girl,plants:[{},{}],...suit,head,curls,lip,neck:head.position.clone(),mouth:v()};
}

// A planted sole travels backwards at path speed. Only the returning foot is lifted.
function footstep(phase,stride,walk,stair){
 const plant=.51;
 const back=(phase-plant)/(1-plant);
 const f=back<=0?plant*.5-phase:plant*(smoothstep(back,0,1)-.5);
 const airborne=back>0?sin(PI*back):0;
 return {advance:f*stride*walk,lift:airborne*walk*(.102+stair*.11),
   roll:walk*(airborne*cos(PI*back)*.46+.14*smoothstep(phase,.38,.52)*(1-smoothstep(phase,.51,.67)))};
}

// Analytic two-link inverse kinematics in the sagittal plane.
function plantFoot({thigh,calf,foot},z,drop,pitch){
 const d=clamp(Math.hypot(z,drop),.18,reach-.00001);
 const thighPitch=Math.atan2(-z,drop)-Math.acos(clamp((d*d+UPPER*UPPER-LOWER*LOWER)/(2*d*UPPER),-1,1));
 const knee=Math.acos(clamp((d*d-UPPER*UPPER-LOWER*LOWER)/(2*UPPER*LOWER),-1,1));
 thigh.rotation.x=thighPitch;calf.rotation.x=knee;foot.rotation.x=pitch-thighPitch-knee;
}
// Keep the bag hand fixed relative to the strap, including on stairs.
function poseArm({upper,lower,wrist},girl,i,cycle,activity,breath,second,release){
 const d=i?1:-1;
 wrist.quaternion.identity();
 if(second){
  const swing=-d*cos(cycle)*activity;
  upper.rotation.set(.14+.32*swing,d*.075,d*(girl?.214:.151));
  lower.rotation.set(-.32-.12*Math.max(0,-swing),0,-d*.071);
  return;
 }
 if(girl&&i===0){
  upper.rotation.set(.23,0,-.279);
  lower.rotation.set(-2.319,0,.095);
  return;
 }
 const swing=-d*cos(cycle)*activity;
 const rest=(1-activity)*(girl?-.085:.082*d);
 upper.rotation.set(.132+.335*swing+rest+.012*breath,d*.074,d*((girl?.209:.111)+.044*activity));
 lower.rotation.set(-.334-.156*Math.max(0,-swing)+rest*.52,0,-d*(girl?.061:.12));
 if(!girl){
  // Tuck both hands behind the pocket edges, then release them as the walk begins.
  const tuck=(1-smoothstep(activity,.01,.92))*(1-release);
  upper.rotation.x=lerp(upper.rotation.x,i?.518:.554,tuck);
  upper.rotation.z=lerp(upper.rotation.z,d*(i?.204:.159),tuck);
  upper.rotation.y*=1-tuck;
  lower.rotation.x=lerp(lower.rotation.x,i?-1.695:-1.775,tuck);
  lower.rotation.z=lerp(lower.rotation.z,-d*(i?.264:.203),tuck);
  wrist.rotation.set((i?1.914:1.979)*tuck,d*.15*tuck,-d*.57*tuck);
 }
}
function shadowPool(scene){
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,
   vertexShader:`varying vec2 p;void main(){p=2.*uv-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.035,.025,.056,.54*(1.-smoothstep(.01,1.,dot(p,p))));}`}),6);
 mesh.name='Contact shadows';mesh.frustumCulled=false;scene.add(mesh);
 const matrix=new T.Matrix4();
 return {mesh,add(x,y,z,yaw,w,h){
  matrix.makeRotationY(yaw).scale(v(w,1,h)).setPosition(x,y+.015,z);
  mesh.setMatrixAt(mesh.count++,matrix);
 }};
}

export function companions(scene,models,uniforms,initial=1){
 const world=walkSurface(scene,models);
 const rig=new T.Group();scene.add(rig);
 // Keep the camera, route sampler, gait and shadows alive across changes.
 let current,cast=[],mat,link,hold=1,hug=0,kiss=0,fresh=true;
 function select(which){
  if(current===which)return;
  const second=which===2,next=wardrobe(uniforms,second?coastalExpressions():null);
  const incoming=[false,true].map(girl=>makeWalker(rig,next,girl,second));
  for(const actor of cast){
   rig.remove(actor.root);
   actor.root.traverse(o=>o.geometry?.dispose());
  }
  if(mat){
   mat.uniforms.portraits.value.dispose();
   mat.dispose();
  }
  cast=incoming;mat=next;current=which;link=handLink(cast);fresh=true;
 }
 select(initial);
 const shadows=shadowPool(scene),inverseTorso=new T.Quaternion(),eyeOrigin=v(),lipLocal=v();
 let prev=-100,theta=0,follow=0,activity=0,focusY=0,zoom=0,clearance=10,phase=0;
 function hide(){
  rig.visible=shadows.mesh.visible=false;prev=-100;activity=0;fresh=true;
 }
 function frame(camera,s,time,dt,offset,elevation,reset,actions={}){
  const {roam}=actions;
  const p=roam?.p??point(s),d=point(s+1.16).sub(point(s-1.16));
  const step=roam?roam.step:s-prev,jump=reset||abs(step)>.85;
  const {holding=true,hugging=false,kissing=false,fireworks=false,reduced=false}=actions;
  const move=(v,target,duration)=>fresh||reduced?Number(target):clamp(v+(target?1:-1)*dt/duration,0,1);
  hold=move(hold,holding&&!roam?.cell.stairs,.5);
  // Finish closing the embrace before leaning in. Retract in reverse order.
  hug=move(hug,hugging||(!fresh&&!reduced&&kiss>0),1.55);
  kiss=move(kiss,kissing&&hugging&&hug===1,kissing?.98:.68);
  const leanIn=smoothstep(kiss,0,1);
  mat.uniforms.kiss.value=leanIn;
  fresh=false;
  const close=smoothstep(hug,.25,.92),turn=smoothstep(hug,.14,.82);
  const hand=hold*(1-smoothstep(hug,0,.28));
  mat.uniforms.embrace.value=smoothstep(hug,.78,.97);
  const bearing=actions.bearing??PI/2;
  const tangent=fireworks&&!actions.walking&&(!roam||hugging)?bearing-(actions.front?0:PI):roam?.heading??Math.atan2(d.x,d.z);
  const stair=roam?roam.narrow:smoothstep(abs(d.y),.13,.68);
  const change=(rate)=>jump?1:1-Math.exp(-dt*rate);
  const turnDelta=wrap(tangent-theta);
  theta+=jump?turnDelta:clamp(turnDelta*change(10),-dt*4.9,dt*4.9);
  follow+=wrap(theta-follow)*change(5.9);
  let speed=dt>0?abs(step)/dt:0;
  if(abs(step)>.85){activity=0;phase=0;speed=0}
  else phase+=step/lerp(1.33,.81,stair);
  activity=lerp(activity,Math.min(1,speed*1.85),change(15));
  if(activity<.001)activity=0;
  prev=s;
  const X=cos(theta),Z=sin(theta);
  // Both partners move along the same axis. Bring the hips together with
  // the last step so the embrace does not hinge at the waist.
  const angle=.268,half=.105;
  rig.visible=shadows.mesh.visible=true;
  shadows.mesh.count=0;
  world.prepare(p);
  let floor=0;
  for(const actor of cast){
   const {girl,root,body,arms,legs,pleats,size}=actor,side=girl?-1:1;
   actor.head.position.copy(actor.neck);
   const stride=lerp(1.33,.81,stair)*(girl?.974:1.025);
   const gait=phase/(girl?.974:1.025)+(girl?.315:0),cycle=gait*tau;
   const sway=.016*activity*sin(cycle);
   const lane=side*lerp(.346-(roam?.206:.039)*stair,half*cos(angle),close)+sway;
   const lead=lerp((girl?-.058:.039)+(roam?side*.26*stair:0),side*half*sin(angle),close);
   const facing=theta-(side*PI*.5+angle)*turn,ax=cos(facing),az=sin(facing);
   const x=p.x+lane*X+lead*Z,z=p.z-lane*Z+lead*X;
   const base=world.level(x,z,p.y);
   const ground=abs(base-p.y)>.405?p.y:base;
   floor+=ground*.5;
   const targets=[];
   let pelvis=ground+(ANKLE+reach-.004)*size;
   for(let i=0;i<2;i++){
    const leg=legs[i],track=leg.thigh.position.x*size;
    const legPhase=T.MathUtils.euclideanModulo(gait+i*.5,1);
    const sample=footstep(legPhase,stride,activity,stair);
    let advance=sample.advance+lerp(girl?(i?.097:-.043):(i?-.057:.114),i?-.09:-.15,turn)*(1-activity);
    const lift=sin(PI*clamp((hug-(i?.46:.2))/.4,0,1));
    sample.lift+=lift*.062;
    // Plant on the measured world point through the support half-cycle.
    // The sagittal IK owns reach. Release smoothly for a pivot, swing or stop.
    const pin=actor.plants[i];
    const planted=legPhase<.51&&activity>.52&&!hug&&!jump&&abs(turnDelta)<.48;
    if(planted){
     if(pin.fixed){
      const along=(pin.x-x)*az+(pin.z-z)*ax;
      const weight=smoothstep(activity,.52,.9)*(1-smoothstep(legPhase,.42,.51));
      advance+=clamp(along-advance,-.068,.068)*weight;
     }else{
      pin.x=x+advance*az+track*ax;pin.z=z+advance*ax-track*az;
     }
    }
    pin.fixed=planted;
    const fx=x+advance*az+track*ax,fz=z+advance*ax-track*az;
    const reference=roam?ground:point(s+advance+lead).y+ground-p.y;
    let y=world.level(fx,fz,reference);
    if(abs(y-reference)>.205)y=reference;
    if(girl)sample.roll+=.137*leanIn;
    if(pin.fixed&&pin.y!==undefined&&Math.abs(y-pin.y)<.085)y=pin.y;
    pin.y=pin.fixed?y:undefined;
    const ankle=y+.004+(ANKLE+sample.lift+.062*abs(sample.roll)+(girl?.011*leanIn:0))*size;
    pelvis=Math.min(pelvis,ankle+Math.sqrt((reach*size)**2-advance**2)-.003);
    targets.push({ankle,advance,pitch:sample.roll});
    const alpha=1-.65*sample.lift/.22;
    shadows.add(fx+.036*az,y,fz+.036*ax,facing,.236*alpha,.42*alpha);
   }
   if(!girl)pelvis-=.028*leanIn;
   root.position.set(x,pelvis,z);root.rotation.y=facing;
   const breath=sin(time*2.14+side);
   for(let i=0;i<2;i++){
    const target=targets[i];
    plantFoot(legs[i],target.advance/size,(pelvis-target.ankle)/size,target.pitch);
    // Offset the relaxed knee and let the feet fall back into line in motion.
    const lean=(girl?(i?-.027:.012):(i?.034:-.054))*(1-activity);
    legs[i].thigh.rotation.z=lean;
    legs[i].calf.rotation.z=girl?-1.51*lean:0;
    legs[i].foot.rotation.z=-lean-legs[i].calf.rotation.z;
    legs[i].blendHip();
    legs[i].foot.rotation.y=(i?1:-1)*(.055+(girl?(i?.063:.143):(i?.322:.10))*(1-activity));
    legs[i].foot.rotation.y+=side*.143*turn;
    const free=Math.max(smoothstep(hug,0,.21),i===0?smoothstep(hand,0,.38):0);
    poseArm(arms[i],girl,i,cycle,activity,breath,current===2,free);
   }
   // Rest on one leg and counter-rotate the shoulders. The head is
   // levelled separately so torso movement never tilts the portraits.
   const rest=(1-activity)*(1-stair)*(1-turn);
   body.rotation.set(lerp(.01+.045*activity+.052*stair,girl?-.005:.023,close),
    .077*cos(cycle)*activity-side*.113*rest,
    (-.017*sin(cycle)+.003*breath)*activity+side*.011*rest+.041*close);
   // At rest the shoulders turn around the neck, keeping both faces centred.
   body.position.x=-eyeOrigin.copy(actor.head.position).applyQuaternion(body.quaternion).x*(1-activity)*(1-close);
   body.position.y=.0035*breath;
   actor.breath=breath;
   actor.cycle=cycle;
   actor.drape?.(legs,cycle,activity,jump,close);
   const shifted=actor.accessory?.(turn);
   if(actor.contact(close)||shifted)body.geometry.computeVertexNormals();
   if(pleats){
    // Raise the front hem with the leading leg. Widen its arc so the rear stays clear.
    const lift=clamp(-Math.min(legs[0].thigh.rotation.x,legs[1].thigh.rotation.x)-.36,0,.61);
    pleats.rotation.set(-.034*activity-.18*lift+.087*close,.017*sin(cycle)*activity,.012*sin(cycle-.33)*activity);
    pleats.scale.z=.824+.046*activity+.158*lift;
   }
   shadows.add(x,ground,z,theta,.78,.82);
  }
  link(theta,phase,activity,hand);
  if(hug)for(let i=0;i<2;i++)embraceArms(cast[i],cast[1-i],hug,current===2);
  shadows.mesh.instanceMatrix.needsUpdate=true;
  // The orbit follows the path tangent, independent of the first-person landmark framing.
  const narrow=1-smoothstep(camera.aspect,.5,1.19);
  const short=innerHeight<535;
  const yaw=roam?offset:fireworks?bearing+offset-(actions.front?PI:0):follow+PI+offset;
  if(roam)offset=wrap(yaw-follow-PI);
  const dist=lerp(3.12,3.96,narrow)+(short?.32:0);
  const h=fireworks?lerp(1.38,1.136,narrow)+.475*smoothstep(floor,5.4,7.4):lerp(.925,.63,narrow)-(short?.115:0)+close*.115+leanIn*lerp(.194,.277,narrow);
  focusY=lerp(focusY,floor+h,change(14));
  const focus=v(p.x,focusY,p.z);
  const front=smoothstep(-cos(offset),.1,.89);
  const desired=fireworks?lerp(4.06,4.3,narrow):dist-front*lerp(.376,.46,narrow)-.24*close-leanIn*lerp(.752,.963,narrow);
  zoom=lerp(zoom,desired,change(8));
  const tilt=fireworks?clamp(-.029+.079*smoothstep(floor,5.4,7.4)-elevation,-.52,.8):clamp(.212-.078*front+stair*.164+narrow*.056-.076*leanIn-elevation,.026,.99);
  const arm=v(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt));
  const limit=world.clearance(focus,focus.clone().addScaledVector(arm,zoom));
  clearance=Math.min(limit,lerp(clearance,limit,change(5)));
  const span=Math.max(roam?.59:1.2,Math.min(zoom,clearance));
  camera.position.copy(focus).addScaledVector(arm,span);
  camera.rotation.set(-tilt,yaw,0,'YXZ');
  // A centred camera still sees the two lanes from different angles. Use
  // the actual camera distance and eye origins, not the illustration's yaw.
  // Use the path axis so dragging the camera can still reveal both profiles.
  const frontal=1-smoothstep(abs(wrap(offset-PI)),0,.8);
  for(const {girl,head,root,body,breath,cycle,curls,size} of cast){
   eyeOrigin.copy(head.position).applyQuaternion(body.quaternion).add(body.position).multiplyScalar(size)
    .applyQuaternion(root.quaternion).add(root.position).sub(p);
   const lateral=X*eyeOrigin.x-Z*eyeOrigin.z;
   const depth=Z*eyeOrigin.x+X*eyeOrigin.z;
   const facing=frontal*Math.atan2(-lateral,span*cos(tilt)-depth);
   const side=girl?-1:1;
   const glance=smoothstep(sin(time*.73+side*.44),.86,1);
   const gaze=facing+activity*(.014*sin(time*.63+side)-side*.16*glance);
   const pitch=.01*breath-.022*activity+.088*stair+close*(girl?-.058:.197);
   head.rotation.set(lerp(pitch,girl?-.57:.27,leanIn),
    lerp(lerp(gaze,-.685,turn),-.199,leanIn),lerp(-side*.085*close,.42,leanIn),'YXZ');
   head.quaternion.premultiply(inverseTorso.copy(body.quaternion).invert());
   if(curls)curls.rotation.set(.072+.706*leanIn+.037*cos(cycle*2-.9)*activity,-head.rotation.y*.76,
    -(.52+.382*leanIn)*head.rotation.z+.054*sin(cycle-.5)*activity+.012*breath);
  }
  // Solve in world space so the two different necks, shoes and breathing
  // cycles meet without freezing the upper bodies or stretching the rig.
  if(kiss){
   const [a,b]=cast;
   for(const actor of cast)actor.head.localToWorld(actor.mouth.copy(actor.lip));
   const contact=eyeOrigin.lerpVectors(a.mouth,b.mouth,.5);
   for(const {head,body,mouth,lip} of cast){
    mouth.lerp(contact,leanIn);
    body.worldToLocal(mouth);
    head.position.copy(mouth).sub(lipLocal.copy(lip).multiply(head.scale).applyQuaternion(head.quaternion));
   }
  }
  return {angle:yaw,targets:cast,span,activity,heading:theta,hand,hug,kiss};
 }
 hide();
 return {frame,hide,select};
}
