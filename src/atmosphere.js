import * as T from 'three';
import {V,TAU,rng,cos,sin} from './kit.js';
export const common=`
uniform float clock,day,night;
uniform sampler2D noiseMap;
vec3 period(vec3 dusk,vec3 noon,vec3 late){return dusk*(1.-day-night)+noon*day+late*night;}
float noiseAt(vec2 p){
 vec2 f=fract(p);return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.,-2.).r;
}
float hash21(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float fbm(vec2 p){
 mat2 m=mat2(1.68,1.19,-1.19,1.68);
 float f=noiseAt(p)*.5;
 p=m*p+17.;f+=noiseAt(p)*.25;
 p=m*p+11.;f+=noiseAt(p)*.125;
 p=m*p-2.;f+=noiseAt(p)*.0625;
 f+=noiseAt(m*p)*.03125;
 return f;
}
vec3 sundir(){return normalize(period(vec3(-.338,.090,-.94),vec3(-.647,.55,-.91),vec3(-.728,.34,-.81)));}
`;
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import hdr from './sky.hdr';
import dusk from './dusk.jpg';
import dayImage from './day.jpg';
import nightImage from './night.jpg';
export async function panoramas(uniforms){
 const {data,width,height,type}=new HDRLoader().parse(hdr.buffer);
 const clouds=new T.DataTexture(data,width,height,T.RGBAFormat,type);
 clouds.flipY=true;clouds.needsUpdate=true;clouds.wrapS=T.RepeatWrapping;clouds.magFilter=clouds.minFilter=T.LinearFilter;
 uniforms.clouds={value:clouds};
 const loader=new T.TextureLoader();
 const [daylight,evening,late]=await Promise.all([dayImage,dusk,nightImage].map(url=>loader.loadAsync(url)));
 for (const [key,value] of Object.entries({daylight,evening,late})){
  value.anisotropy=4;uniforms[key]={value};
 }
}
export function makeSky(scene,uniforms) {
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 ray;
  void main(){
   ray=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=p.xyww;
  }`,
  fragmentShader:common+`
  varying vec3 ray;
  uniform sampler2D daylight,evening,late,clouds;
  // Cylindrical survey view. A finite radius makes the skyline move as the eye travels.
  void main(){
    vec3 d=normalize(ray);
    vec2 base=cameraPosition.xz-vec2(125.,827.);
    vec2 unitRay=normalize(d.xz);
    float l=dot(unitRay,base);
    float k=sqrt(1850.*1850.-dot(base,base)+l*l)-l;
    vec2 hit=base+k*unitRay;
    float az=atan(-hit.x,-hit.y);
    if(az<-.68)az+=6.283185;
    float h=(cameraPosition.y+k*d.y/length(d.xz))/1850.;
    float u=(2.124-az)/2.265;
    float actualU=u;
    float side=smoothstep(.92,1.176,u)+1.-smoothstep(-.26,.051,u);
    if (u<.012)u=.012+abs(mod(.012-u+.191,.382)-.191);
    if (u>.978)u=.978-abs(mod(u-.978+.066,.132)-.066);
    float e=0.159+h/.374;
    float n=.441+.025*(u-.48)+h/.618;
    float a=.25+h/.365;
    float mapN=clamp((u-.365)*1.181+.307,.005,.995);
    float mapA=.446+(u-.362)*.866;
    mapA=.064+abs(mapA-.064);
    vec3 ev=texture2D(evening,vec2(u,clamp(e,.145,.996))).rgb;
    vec3 dn=texture2D(daylight,vec2(mapA,clamp(a,.206,.996))).rgb;
    vec3 nt=texture2D(late,vec2(mapN,clamp(n,.397,.994))).rgb;
    float fade=clamp(side,0.,1.);
    float sy=max(0.,d.y);
    float p=fbm(d.xz*2.5/(sy+.11)+clock*.002);
    vec3 z=texture2D(evening,vec2(u,.991),3.15).rgb;
    ev=mix(ev,z*(1.-.61*smoothstep(.30,.88,sy))+.061*(p-.5),smoothstep(.882,1.,e));
    ev=pow(ev,vec3(.957,.965,.985));
    ev+=vec3(.121,.044,.014)*exp(-6.*abs(u-.931))*smoothstep(.01,.145,h);
    vec3 air=texture2D(clouds,vec2(az*.159155+.335,.50+asin(clamp(d.y,-1.,1.))*.31831)).rgb;
    air=pow(air*1.31/(.816+air),vec3(.51));
    air=mix(air,vec3(.77,.843,.927),.43*(1.-smoothstep(.02,.606,sy)));
    air=mix(air,vec3(.27,.602,.906),.244*smoothstep(.05,.52,sy));
    dn=mix(dn,air,smoothstep(.72,.999,a));
    dn=mix(dn,air,smoothstep(.056,.21,h)*smoothstep(.78,.935,actualU));
    float farHills=.016+.0038*sin(az*29.)+.002*sin(az*67.)+.021*fbm(vec2(az*17.,1.));
    vec3 west=mix(vec3(.596,.713,.78),air,smoothstep(farHills-.003,farHills+.003,h));
    dn=mix(dn,west,smoothstep(.936,.985,actualU));
    nt=mix(nt,texture2D(late,vec2(mapN,.99),3.9).rgb*(1.-.7*smoothstep(.34,.91,sy)),smoothstep(.891,1.,n));
    dn=mix(dn,vec3(.783,.853,.911),.155*(1.-smoothstep(.145,.43,sy)));
    vec3 col=period(ev,dn,nt);
    col=mix(col,period(vec3(.394,.361,.393),vec3(.534,.688,.773),vec3(.156,.164,.234)),fade*.34*exp(-max(0.,h)*14.));
    col=mix(col,period(vec3(.133,.221,.331),vec3(.156,.438,.703),vec3(.025,.044,.098)),smoothstep(.35,.92,sy));
    // Both ends of a partial harbour panorama face inland. Blend into one continuous sky there.
    float back=smoothstep(.709,1.19,1.-cos(az-1.123));
    float height=smoothstep(.0,.672,sy);
    vec3 blue=mix(vec3(.144,.164,.244),vec3(.031,.052,.113),height);
    vec3 amber=mix(vec3(.769,.556,.436),vec3(.142,.217,.356),smoothstep(.0,.46,sy));
    vec3 inland=period(amber+.073*(p-.5),air,blue+.039*(p-.5));
    col=mix(col,inland,back);
    col+=(hash21(gl_FragCoord.xy)-.5)/245.;
    gl_FragColor=vec4(col,1.);
  }`
 }));
 sky.renderOrder=-100;sky.frustumCulled=false;sky.name='Sky';scene.add(sky);
}
export function makeWater(scene,uniforms,renderer,camera,skyline) {
 // The reflection uses the same moving skyline, sky, and boat geometry.
 const mirror=new T.PerspectiveCamera(),projector=new T.Matrix4();
 const target=new T.WebGLRenderTarget(768,512,{depthBuffer:true});
 const shore=Array.from({length:4},()=>new T.Vector4());
 Object.assign(uniforms,{mirrorMap:{value:target.texture},projector:{value:projector},wakes:{value:shore}});
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`varying vec3 pos; varying vec4 proj;uniform mat4 projector;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;proj=projector*vec4(pos,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
  fragmentShader:common+`
  varying vec3 pos; varying vec4 proj;
  uniform sampler2D mirrorMap;
  uniform vec4 wakes[4];
  vec3 wave(vec2 p){
    vec2 s=p*.0105;
    float t=clock*.008;
    vec3 w=(texture2D(noiseMap,s*vec2(.63,1.34)+vec2(.27*t,t)).rbg-.5)*.45;
    w+=(texture2D(noiseMap,s*vec2(1.15,3.14)-vec2(.53*t,1.8*t)).rgb-.5)*.44;
    w+=(texture2D(noiseMap,s*vec2(3.5,6.23)+vec2(1.2*t,3.35*t)).grb-.5)*.36;
    w+=(texture2D(noiseMap,s*vec2(6.8,15.8)-vec2(2.*t,4.17*t)).bgr-.5)*.2;
    return w;
  }
  void main(){
   vec3 v=pos-cameraPosition;
   float dist=length(v);v/=dist;
   vec2 screen=.5+.5*proj.xy/proj.w;
   vec3 w=wave(pos.xz);
   float farFade=1.-smoothstep(101.,1490.,dist);
   vec2 noise=w.xy*.8+vec2(w.z*.16,w.z*.35);
   vec2 offset=noise*vec2(.022,.119)*(.36+.64*farFade);
   float roll=sin(1.32*pos.x+pos.z*.92+clock*1.19+w.y*3.)*(1.-smoothstep(37.,140.,dist));
   offset.y+=.009*roll*farFade;
   vec2 uv=screen+offset;
   // Fold rays that would sample below the waterline back into the panorama.
   uv.y=min(uv.y,screen.y+abs(v.y)*.68-.001);
   vec3 reflection=texture2D(mirrorMap,uv).rgb;
   vec2 smear=vec2(.0011,.0032)*farFade;
   reflection=.358*reflection+.185*texture2D(mirrorMap,uv-smear).rgb+.184*texture2D(mirrorMap,uv+smear).rgb
     +.169*texture2D(mirrorMap,uv+vec2(w.y*.009,.006*roll)).rgb+.104*texture2D(mirrorMap,screen).rgb;
   float crest=clamp(.55+w.x*.53+w.y*.41+.077*roll,0.,1.);
   vec3 deep=period(vec3(.025,.089,.147),vec3(.076,.301,.368),vec3(.008,.024,.046));
   vec3 filtered=pow(reflection,vec3(1.21));
   float f=clamp(.69+night*.14-abs(v.y)*.657+noise.y*.446,.185,.971);
   vec3 c=mix(deep,filtered,f);
   c+=period(vec3(.046,.071,.109),vec3(.073,.096,.116),vec3(.018,.028,.079))*crest;
   float shine=pow(max(.0,crest),5.);
   float cityLine=smoothstep(.38,.89,max(reflection.r,max(reflection.g,reflection.b)));
   c+=cityLine*reflection*(crest*.54+shine*.39)*(1.-day*.81);
   float wake=0.;
   for(int i=0;i<4;i++){
     vec4 b=wakes[i];
     vec2 a=(pos.xz-b.xy)/b.z;
     float t=a.y*sign(b.w)+.5;
     float gap=abs(a.x)+w.x*.065;
     float trail=max(0.,.125-.15*t);
     float foam=1.-smoothstep(.006,.078,abs(gap-trail));
     wake+=foam*(1.-smoothstep(.13,2.,abs(t)))*smoothstep(.0,.14,gap)*(.6+w.z);
   }
   c+=period(vec3(.56,.49,.54),vec3(.83,.93,.85),vec3(.17,.22,.31))*wake;
   gl_FragColor=vec4(c,1.);
  }`});
 const ocean=new T.Mesh(new T.PlaneGeometry(6300,9000).rotateX(-Math.PI/2),mat);
 ocean.name='Harbour';scene.add(ocean);
 const dir=V();
 return {
   shore,
   resize(w,h){
     const s=Math.min(1,1280/w,890/h);
     target.setSize(Math.ceil(w*s),Math.ceil(h*s));
   },
   render(){
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[0]*=.84;mirror.projectionMatrix.elements[5]*=.84;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    mirror.position.copy(camera.position);mirror.position.y*=-1;
    camera.getWorldDirection(dir);dir.y*=-1;mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
    projector.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    renderer.setRenderTarget(target);
    renderer.render(skyline,mirror);
    renderer.setRenderTarget(null);
   }
 };
}

