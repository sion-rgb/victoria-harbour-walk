import * as T from 'three';
import {rng} from './kit.js';
import {compact} from './assets.js';

// Burst time, lateral offset, altitude, spread, colour, shell shape.
// The overlapping finale rolls straight into the opening pair.
const score=[
 [0,-132,172,86,0,1],[.64,109,148,72,1,0],[1.61,18,203,71,2,2],
 [1.82,-198,137,53,1,0],[2.55,-214,132,57,3,0],[2.81,201,155,84,0,1],[3.74,-53,174,99,4,0],
 [4.22,174,181,64,2,0],[4.9,101,146,58,3,2],[5.21,-125,157,74,1,0],[6.05,-181,123,51,4,0],[6.37,14,209,96,0,1],
 [7.26,-196,123,69,2,0],[7.7,185,148,77,1,0],[8.55,-55,182,66,3,2],
 [9.13,59,155,82,4,0],[10.24,-156,201,87,1,1],[10.49,151,179,85,0,1],
 [11.47,-69,132,68,3,0],[11.76,68,143,65,2,0],[12.22,-4,218,89,0,0],
 [13.15,-188,161,86,0,1],[13.42,209,150,76,4,0]
];
const colours=[[1,.58,.18],[1,.13,.245],[.19,.64,1],[.15,1,.76],[.73,.32,1]];
const period=14.5;
const vertexShader=`
 attribute vec3 flight,ink;
 attribute vec4 timing;
 uniform float showTime,scalePx,spread;
 varying vec4 light;
 void main(){
  float age=mod(showTime-timing.x+29.,14.5);
  float lag=timing.y,seed=timing.z,type=timing.w;
  vec3 p=position;
  p.z*=spread;
  float size=0.,intensity=0.;
  vec3 c=ink;
  if(type<0.){
   // The shell rises from the water with a short shower of sparks.
   float t=(age-13.16-lag)/1.34;
   if(age>=13.16){
    t=max(t,0.);
    p.y*=t*(1.44-.44*t);
    p.z+=flight.z*(1.-t)+sin(13.*t)*.44;
    intensity=(1.-2.*lag)*1.25*smoothstep(0.,.03,t);
    size=lag<.016?5.4:2.7;
   }
  }else if(type>2.5){
   // Soft illuminated smoke behind each burst.
   if(age<1.5){
    size=(68.+age*140.)*scalePx;
    intensity=.38*exp(-age*4.)+.052*(1.-age/1.5);
   }
  }else{
   float t=age-lag;
   float life=(type==1.?2.94:2.05)*(.74+seed*.43);
   if(age<life){
    t=max(t,0.);
    float drag=1.-exp(-1.51*t);
    p+=flight*drag;
    p.y-=t*t*(type==1.?13.:9.2);
    p.z+=3.75*t*t;
    float twinkle=.75+.25*sin(65.*t+seed*119.);
    intensity=smoothstep(0.,.045,t)*(1.-smoothstep(.5,life,age))*exp(-lag*3.65)
       *mix(1.,twinkle,smoothstep(.27,.72,t));
    c=mix(c,vec3(1.,.69,.28),smoothstep(.62,1.66,age)*.77);
    if(lag==0.){size=6.6+seed*1.94;intensity*=1.5;}
    else size=(2.8+seed*1.3)*(1.-lag*.72);
    if(lag<0.){size=18.;intensity*=.29;}
   }
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  if(size==0.)gl_Position=vec4(3.,3.,3.,1.);
  gl_PointSize=clamp((type>2.5?size:size*scalePx)*550./max(10.,gl_Position.w),1.,220.);
  light=vec4(c,intensity);
 }`;

function shells(){
 const rand=rng(202743),pts=[],flight=[],ink=[],timing=[],segments=[];
 for(const [start,offset,y,radius,palette,type] of score){
  const x=rand(-39,42),tint=colours[palette];
  function particle(ray,color,delay,seed,shape){
   if(delay>0)segments.push(pts.length/3-1,pts.length/3);
   pts.push(x,y,offset);flight.push(...ray);ink.push(...color);timing.push(start,delay,seed,shape);
  }
  const drift=[0,0,rand(-26,26)];
  for(let i=0;i<29;i++)particle(drift,[1,.72,.31],i*.014,0,-1);
  particle([0,0,0],tint,0,0,3);
  const count=compact?85:142;
  for(let i=0;i<count;i++){
   const a=i*2.3999632,seed=rand(0,1);
   const ring=type===2&&i<count*.63;
   const x=ring?rand(-.098,.098):rand(-1,1);
   const scale=radius*(ring?1:type===2?.425:rand(.77,1.155));
   const r=Math.sqrt(1-x*x)*scale;
   const ray=[x*scale,r*Math.sin(a),r*Math.cos(a)];
   const colour=type===2&&!ring||i%9===0?[1,.815,.56]:tint;
   particle(ray,colour,-.001,seed,type);
   const trails=compact?15:23;
   for(let j=0;j<trails;j++){
    const t=j/trails;
    particle(ray,colour,(type===1?.82:.57)*t*(.44+.56*t),seed,type);
   }
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [name,data,n] of [['position',pts,3],['flight',flight,3],['ink',ink,3],['timing',timing,4]])
  geometry.setAttribute(name,new T.Float32BufferAttribute(data,n));
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  uniforms:{showTime:{value:0},scalePx:{value:1},spread:{value:1}},vertexShader,
  fragmentShader:`
   varying vec4 light;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float d=dot(uv,uv);
    float k=exp(-d*5.)+.48*exp(-d*22.);
    gl_FragColor=vec4(light.rgb,k*light.a);
   }`
 });
 // Link consecutive samples of each trajectory. Share the flight buffers
 // between the glowing tips and the hairline trails, including on mobile.
 const trails=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(geometry.attributes))trails.setAttribute(name,attr);
 trails.setIndex(segments);
 const streaks=new T.LineSegments(trails,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  uniforms:material.uniforms,vertexShader,
  fragmentShader:`varying vec4 light;
   void main(){gl_FragColor=vec4(light.rgb,.59*light.a);}`
 }));
 streaks.frustumCulled=false;
 const sparks=new T.Points(geometry,material);
 sparks.add(streaks);
 sparks.frustumCulled=false;sparks.name='Harbour fireworks';
 return sparks;
}

// The skyline scene is also rendered into the harbour reflection. Allocate
// particles only on first use and reuse both meshes for subsequent shows.
export function harbourShow(skyline,light){
 let mesh,time=.98;
 return (enabled,dt,aspect,pixels,reduced,origin,bearing)=>{
  if(!enabled){
   if(mesh)mesh.visible=false;
   light.value.set(0,0,0);time=.98;return;
  }
  if(!mesh){
   mesh=shells();
   mesh.traverse(o=>o.layers.enable(1));
   skyline.add(mesh);
  }
  // The launch line follows the water side of the route, including the turn
  // along Salisbury Road. Walking never changes the show's phase.
  mesh.position.set(origin.x-545*Math.sin(bearing),0,origin.z-545*Math.cos(bearing));
  mesh.rotation.y=bearing-Math.PI/2;
  mesh.visible=true;
  time=(time+dt*(reduced?.32:1))%period;
  const u=mesh.material.uniforms;
  u.showTime.value=time;
  u.spread.value=T.MathUtils.clamp(aspect*.86,.374,1.23);
  u.scalePx.value=T.MathUtils.clamp(pixels/885,.8,1.53);
  light.value.set(0,0,0);
  for(const [start,,,,palette] of score){
   const age=(time-start+period)%period;
   if(age>2.5)continue;
   const c=colours[palette],k=(reduced?.046:.105)*Math.exp(-age*1.64);
   light.value.x+=c[0]*k;light.value.y+=c[1]*k;light.value.z+=c[2]*k;
  }
 };
}

// When the route runs under a roof or behind a building, show the same
// particles on the same clock in a second, scissored sea view. No extra
// canvas, video download or offscreen texture is needed.
export function shelteredView(skyline,models,panel){
 const camera=new T.PerspectiveCamera(38,1,.1,8000);
 camera.layers.set(1);skyline.getObjectByName('Sky').layers.enable(1);
 const ray=new T.Raycaster(),source=new T.Vector3(),last=new T.Vector3(Infinity,0,0);
 const hits=[],obstacles=[];
 const look=new T.Vector3(),size=new T.Vector2();
 let blocked=false,version=-1;
 function refresh(){
 obstacles.length=0;version=models.revision;
 for(const {group,meta,resident} of models){
  if(!resident)continue;
  if(!/^[BIT]/.test(meta.id))continue;
  group.traverse(o=>{if(o.isMesh)obstacles.push(o)});
 }
 }
 function test(origin,bearing){
  let covered=0;
  for(const offset of [0,-.204,.204]){
   look.set(-Math.sin(bearing+offset),.318,-Math.cos(bearing+offset)).normalize();
   ray.set(origin,look);ray.near=.25;ray.far=148;
   hits.length=0;
   ray.intersectObjects(obstacles,false,hits);
   if(hits.length)covered++;
  }
  return covered>=2;
 }
 return (renderer,enabled,origin,bearing)=>{
  if(!enabled){panel.hidden=true;return false}
  if(version!==models.revision||last.distanceToSquared(origin)>.95){
   if(version!==models.revision)refresh();
   source.copy(origin);source.y+=1.65;
   blocked=test(source,bearing);
   last.copy(origin);
  }
  panel.hidden=!blocked;
  if(!blocked)return false;
  const rect=panel.getBoundingClientRect();
  const w=Math.round(rect.width),h=Math.round(rect.height);
  if(!w||!h)return false;
  renderer.getSize(size);
  const x=Math.round(rect.x),y=Math.round(size.y-rect.bottom);
  camera.position.copy(source);camera.rotation.set(.264,bearing,0,'YXZ');
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const u=skyline.getObjectByName('Harbour fireworks').material.uniforms;
  const px=u.scalePx.value,wide=u.spread.value;
  u.scalePx.value=.47;u.spread.value=1.01;
  renderer.setScissorTest(true);
  renderer.setScissor(x,y,w,h);renderer.setViewport(x,y,w,h);
  renderer.render(skyline,camera);
  renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y);
  u.scalePx.value=px;u.spread.value=wide;
  return true;
 };
}
