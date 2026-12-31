import {response} from './finish.js';
import {quality} from './quality.js';
import * as T from 'three';
import {horizon} from './horizon.js';
import {V} from './kit.js';
import {compact,lite,phoneAssets,photo,binary,land} from './assets.js';
export const common=response+`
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
 const loader=new T.TextureLoader();
 let clouds;
 if(phoneAssets){
  clouds=await loader.loadAsync('mobile/sky.webp');
 }else{
  const {data,width,height,type}=new HDRLoader().parse(land?await binary(hdr):hdr.buffer);
  clouds=new T.DataTexture(data,width,height,T.RGBAFormat,type);
 }
 clouds.flipY=true;clouds.needsUpdate=true;clouds.wrapS=T.RepeatWrapping;clouds.magFilter=clouds.minFilter=T.LinearFilter;
 uniforms.clouds={value:clouds};
 uniforms.shoreAtlas={value:horizon()};
 const [daylight,evening,late]=await Promise.all([dayImage,dusk,nightImage].map(url=>loader.loadAsync(photo(url))));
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
  uniform sampler2D shoreAtlas;
  // Project sky directions independently of the eye position. Only the lower
  // skyline has parallax. Neither a photo column nor a row is ever extended.
  vec3 dome(vec3 d){
    float up=max(0.,d.y);
    float t=smoothstep(-.05,.68,up);
    float theta=atan(-d.x,-d.z);
    vec2 st=vec2(theta*.159154943+.335,.5+asin(clamp(d.y,-1.,1.))*.318309886);
    vec3 sky=texture2D(clouds,st).rgb;
    ${phoneAssets?'':'sky=pow(max(sky*1.31/(.816+sky),vec3(.0)),vec3(.51));'}
    sky=mix(sky,vec3(.77,.843,.927),.43*(1.-smoothstep(.02,.606,up)));
    sky=mix(sky,vec3(.27,.602,.906),.244*smoothstep(.05,.52,up));
    float cloud=dot(sky,vec3(.31,.56,.13))-.59;
    float mist=fbm(d.xz*2.55/(.13+up)+clock*.002)-.49;
    float west=pow(max(.0,dot(d,normalize(vec3(-.19,.23,-1.)))),4.);
    float halo=exp(-5.3*up);
    vec3 twilight=mix(vec3(.763,.543,.445),vec3(.086,.154,.282),1.-exp(-4.95*up));
    vec3 afterglow=mix(vec3(1.,.642,.383),vec3(.648,.692,.81),smoothstep(.0,.307,up));
    twilight=mix(twilight,afterglow,west*(1.-smoothstep(.29,.85,up)));
    twilight+=(.162*cloud+.109*mist)*(.59+.41*t);
    twilight+=vec3(.014,.036,.068)*sin(3.14*up);
    float blueHour=pow(max(0.,dot(d,normalize(vec3(-.95,.219,-.27)))),5.);
    twilight+=vec3(-.067,.073,.196)*blueHour*smoothstep(.035,.174,up)*(1.-smoothstep(.3,.67,up));
    vec3 nightSky=mix(vec3(.041,.075,.144),vec3(.214,.229,.315),halo);
    nightSky+=vec3(.113,.049,.029)*west*halo+(.104*cloud+.056*mist);
    return period(twilight,sky,nightSky);
  }
  vec3 beyond(vec3 air,vec2 bearing,float az,float h){
    float ridge=.077+.018*sin(az*5.+.6)+.015*sin(az*11.);
    ridge+=.07*(fbm(bearing*9.)-.37)+.014*(fbm(bearing*67.)-.53);
    float crest=max(.039,ridge)*(.89+.17*sin(az*4.+sin(az)));
    float valley=.055+.022*sin(az*8.)+.04*(fbm(bearing*16.)-.51);
    vec3 back=period(vec3(.461,.36,.395),vec3(.491,.606,.702),vec3(.103,.121,.188));
    vec3 front=period(vec3(.337,.303,.355),vec3(.379,.491,.565),vec3(.08,.09,.147));
    float grit=(fbm(bearing*52.+h*49.)-.47)*.137;
    vec3 land=mix(air,back+grit*(1.-.82*night),1.-smoothstep(crest-.0015,crest+.0015,h));
    land=mix(land,front+grit*(1.-.87*night),1.-smoothstep(valley-.0015,valley+.0015,h));
    // The azimuth is periodic. Compute its screen-space differential on the
    // circle, avoiding the discontinuity of atan at the antimeridian.
    vec2 tangent=vec2(bearing.y,-bearing.x)*.159154943;
    float v=(h*1303.8+12.)/320.;
    vec2 dx=vec2(dot(tangent,dFdx(bearing)),dFdx(v));
    vec2 dy=vec2(dot(tangent,dFdy(bearing)),dFdy(v));
    vec4 tex=textureGrad(shoreAtlas,vec2(az*.159154943,v),dx,dy);
    vec3 info=tex.rgb/max(.01,tex.a);
    vec3 base=mix(vec3(.253,.354,.439),vec3(.384,.368,.338),info.g)+.565*info.r;
    vec3 late=vec3(.039,.054,.093)+info.r*vec3(.122,.123,.174);
    vec3 light=mix(vec3(.524,.782,1.),vec3(1.,.699,.39),smoothstep(.18,.65,info.g));
    light*=info.b*(1.21+.51*info.b);
    vec4 glow=textureLod(shoreAtlas,vec2(az*.159154943,v),3.5);
    late+=glow.b*vec3(.211,.183,.184);
    vec3 city=period(base*vec3(.626,.535,.543)+light*.67,base,late+light);
    city=mix(city,air,period(vec3(.19),vec3(.237),vec3(.083)).r);
    return mix(land,city,tex.a);
  }
  float aperture(float x,float a,float b,float span){
    return smoothstep(a,a+span,x)*(1.-smoothstep(b-span,b,x));
  }
  float peak(float x,float center,float radius){
    return 1.-smoothstep(.29,1.,abs(x-center)/radius);
  }
  void main(){
    vec3 d=normalize(ray);
    vec2 base=cameraPosition.xz-vec2(125.,827.);
    float run=max(.0001,length(d.xz));
    vec2 unitRay=d.xz/run;
    float l=dot(unitRay,base);
    float k=sqrt(1850.*1850.-dot(base,base)+l*l)-l;
    vec2 bearing=normalize(base+k*unitRay);
    float az=atan(-bearing.x,-bearing.y);
    float h=(cameraPosition.y+k*d.y/run)/1850.;
    vec3 air=dome(d);
    vec3 col=beyond(air,bearing,az,h);
    // Photo bounds are different for each exposure. Blend to distant geometry
    // while the source still has valid pixels, including at the top of frame.
    float u=(2.124-az)/2.265;
    u+=.24*max(0.,.343-u);
    float e=.159+h/.374, n=.441+.025*(u-.48)+h/.618, a=.25+h/.365;
    float mapN=(u-.365)*1.181+.307;
    float mapA=.446+(u-.362)*.866;
    // Feather the sky over broad arcs. Very narrow masks around towers
    // cause a visible column wherever the photo and sky have different hues.
    float topD=.084+.037*peak(mapA,.65,.246)+.117*peak(mapA,.822,.108)+.067*peak(mapA,.442,.119);
    float topE=.114+.111*peak(u,.362,.22)+.112*peak(u,.795,.20);
    float topN=.124+.117*peak(mapN,.818,.19)+.07*peak(mapN,.308,.22);
    float coverD=aperture(mapA,.101,.978,.067);
    float coverE=aperture(u,.008,.987,.082);
    float coverN=aperture(mapN,.005,.997,.068);
    float maskD=coverD*(1.-smoothstep(topD-.013,topD+.069,h))*(1.-smoothstep(.878,.999,a));
    float maskE=coverE*(1.-smoothstep(topE-.025,topE+.114,h))*(1.-smoothstep(.78,.999,e));
    float maskN=coverN*(1.-smoothstep(topN-.016,topN+.118,h))*(1.-smoothstep(.898,.999,n));
    vec3 dn=texture2D(daylight,vec2(mapA,a)).rgb;
    vec3 ev=texture2D(evening,vec2(u,e)).rgb;
    vec3 nt=texture2D(late,vec2(mapN,n)).rgb;
    // Separate blue daylight sky from similarly tall, darker buildings.
    // Retain fine roof and antenna detail while the cloud field continues overhead.
    float blue=smoothstep(.088,.234,dn.b-dn.r)*smoothstep(.485,.70,dn.b);
    float clear=smoothstep(.064,.119,h)*blue;
    float haze=smoothstep(.108,.192,h)*smoothstep(.59,.81,min(dn.r,dn.g));
    dn=mix(dn,air,max(max(clear,haze),smoothstep(.062,.218,h)*smoothstep(.85,.958,mapA)));
    dn=mix(dn,vec3(.783,.853,.911),.109*(1.-smoothstep(.145,.43,h)));
    nt+=smoothstep(.37,.91,max(nt.r,max(nt.b,nt.g)))*nt*vec3(.152,.123,.096);
    ev=pow(ev,vec3(.957,.965,.985));
    ev+=vec3(.121,.044,.014)*exp(-6.*abs(u-.931))*smoothstep(.01,.145,h);
    float waterline=smoothstep(-.022,-.003,h);
    vec3 photo=period(mix(mix(col,air,coverE),ev,maskE),mix(mix(col,air,coverD),dn,maskD),mix(mix(col,air,coverN),nt,maskN));
    col=mix(col,photo,waterline);
    col+=(hash21(gl_FragCoord.xy)-.5)/245.;
    gl_FragColor=vec4(vhGrade(col,day,night),1.);
  }`
 }));
 sky.renderOrder=-100;sky.frustumCulled=false;sky.name='Sky';scene.add(sky);
}
export function makeWater(scene,uniforms,renderer,camera,skyline) {
 // The reflection uses the same moving skyline, sky, and boat geometry.
 const mirror=new T.PerspectiveCamera(),projector=new T.Matrix4();
 const target=new T.WebGLRenderTarget(768,512,{depthBuffer:true});
 const shore=Array.from({length:4},()=>new T.Vector4());
 Object.assign(uniforms,{waterTier:{value:quality.tier},mirrorMap:{value:target.texture},projector:{value:projector},wakes:{value:shore}});
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`varying vec3 pos; varying vec4 proj;uniform mat4 projector;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;proj=projector*vec4(pos,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
  fragmentShader:common+`
  varying vec3 pos; varying vec4 proj;
  uniform float waterTier;
  uniform sampler2D mirrorMap;
  uniform vec4 wakes[4];
  vec3 wave(vec2 p){
    vec2 s=mat2(.96,-.28,.28,.96)*p*.0105;
    float t=clock*.008;
    vec3 w=(texture2D(noiseMap,s*vec2(.63,1.34)+vec2(.27*t,t)).rbg-.5)*.45;
    w+=(texture2D(noiseMap,s*vec2(1.15,3.14)-vec2(.53*t,1.8*t)).rgb-.5)*.44;
    if(waterTier<.5)return w;
    w+=(texture2D(noiseMap,s*vec2(3.5,6.23)+vec2(1.2*t,3.35*t)).grb-.5)*.36;
    w+=(texture2D(noiseMap,s*vec2(6.8,15.8)-vec2(2.*t,4.17*t)).bgr-.5)*.2;
    return w;
  }
  void main(){
   if(length(pos.xz-vec2(125.,827.))>1850.)discard;
   vec3 v=pos-cameraPosition;
   float dist=length(v);v/=dist;
   vec2 screen=.5+.5*proj.xy/proj.w;
   vec3 w=wave(pos.xz);
   float farFade=1.-smoothstep(101.,1490.,dist);
   vec2 noise=w.xy*.8+vec2(w.z*.16,w.z*.35);
   noise*=mix(.42,1.,1.-smoothstep(45.,700.,dist));
   vec2 offset=noise*vec2(.022,.119)*(.36+.64*farFade);
   float roll=sin(1.32*pos.x+pos.z*.92+clock*1.19+w.y*3.)*(1.-smoothstep(37.,140.,dist));
   offset.y+=.009*roll*farFade;
   vec2 uv=screen+offset;
   // Fold rays that would sample below the waterline back into the panorama.
   uv.y=min(uv.y,screen.y+abs(v.y)*.68-.001);
   vec3 reflection=texture2D(mirrorMap,uv).rgb;
   vec2 smear=vec2(.0011,.0032)*farFade;
   if(waterTier>.5)reflection=.358*reflection+.185*texture2D(mirrorMap,uv-smear).rgb+.184*texture2D(mirrorMap,uv+smear).rgb
     +.169*texture2D(mirrorMap,uv+vec2(w.y*.009,.006*roll)).rgb+.104*texture2D(mirrorMap,screen).rgb;
   float crest=clamp(.55+w.x*.53+w.y*.41+.077*roll,0.,1.);
   vec3 deep=period(vec3(.025,.089,.147),vec3(.076,.301,.368),vec3(.008,.024,.046));
   vec3 filtered=pow(reflection,vec3(1.21));
   float f=clamp(.69+night*.14-abs(v.y)*.657+noise.y*.446,.185,.971);
   vec3 c=mix(deep,filtered,f);
   c+=period(vec3(.046,.071,.109),vec3(.073,.096,.116),vec3(.018,.028,.079))*crest;
   float shine=pow(max(.0,crest),5.);
   float cityLine=smoothstep(.38,.89,max(reflection.r,max(reflection.g,reflection.b)));
   c+=cityLine*reflection*(crest*.52+shine*.38)*(1.-day*.81);
   if(waterTier>1.5){
     float swell=sin(pos.x*2.3+pos.z*.7+clock*1.7+w.y*3.);
     vec2 glint=vec2(0.,(.009+.017*w.x)*swell*farFade);
     vec3 lamps=texture2D(mirrorMap,uv+glint).rgb;
     c+=max(lamps-.46,0.)*pow(crest,3.)*(.3+.68*night);
   }
   c+=vec3(.15,.24,.27)*max(0.,w.x*w.y)*farFade*(.45+day);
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
   gl_FragColor=vec4(vhGrade(c,day,night),1.);
  }`});
 const ocean=new T.Mesh(new T.PlaneGeometry(6300,9000).rotateX(-Math.PI/2),mat);
 ocean.name='Harbour';scene.add(ocean);
 const dir=V();
 return {
   shore,
   resize(w,h){
     const longest=quality.mirror;
   const s=Math.min(1,longest/w,Math.min(longest,890)/h);
     target.setSize(Math.ceil(w*s),Math.ceil(h*s));
   },
   render(){
    uniforms.waterTier.value=quality.tier;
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
