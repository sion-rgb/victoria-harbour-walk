import {quality} from './quality.js';
import * as T from 'three';
import {common} from './atmosphere.js';
import {streetShader} from './lamps.js';
import {nightWindows,profile} from './windows.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {compact,lite,phoneAssets,land,binary} from './assets.js';

// Native Hong Kong 1980 Grid. x is north minus 817000, z is east minus 835000.
// One unit is one metre. The origin for vertical coordinates is the simulated waterline.
const shader=common+streetShader+nightWindows+`
uniform vec4 vehicles[8];
uniform sampler2D atlas,stonePhoto,pavingPhoto;
uniform float vegetation,terrain,infrastructure,mall,landmark;
varying vec2 surfaceUV;
varying vec3 wp;
uniform sampler2D sunMap;
uniform mat4 sunMatrix;
uniform float texel;
 // Subpixel joints fade independently on each axis at glancing angles.
 float jointMask(vec2 uv,vec2 halfWidth){
  vec2 w=max(fwidth(uv),vec2(.0001));
  vec2 d=abs(fract(uv+.5)-.5);
  vec2 lines=(1.-smoothstep(halfWidth,halfWidth+w*.8,d))*(1.-smoothstep(.18,.63,w));
  return max(lines.x,lines.y);
 }
 float shadeAt(vec3 n){
  vec3 q=(sunMatrix*vec4(wp+.031*n,1.)).xyz*.5+.5;
  float margin=smoothstep(.008,.119,min(.5-abs(q.x-.5),.5-abs(q.y-.5)));
  if(margin<=.005||q.z>1.||q.z<0.)return 0.;
  float occlusion=0.;
  float bias=.000116+.00032*(1.-abs(dot(n,normalize(vec3(-66.,130.,58.)))));
  for(int i=-1;i<=1;++i)for(int j=-1;j<=1;++j){
    vec2 uv=q.xy+vec2(float(i),float(j))*texel;
    occlusion+=step(textureLod(sunMap,uv,0.).x+bias,q.z);
  }
  return occlusion*(1./9.)*margin;
 }
void main(){
 if(terrain>.5&&wp.y<.97)discard;
 vec4 surf=texture2D(atlas,surfaceUV);
 if(surf.a<.46)discard;
 vec3 v=cameraPosition-wp;
 float dist=length(v);
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 rgb=surf.rgb;
 float bright=dot(rgb,vec3(.25,.59,.16));
 vec3 sun=normalize(vec3(-66.,130.,58.));
 float s=max(0.,dot(sun,n));
 vec3 air=period(vec3(.779,.776,.871),vec3(.901,.952,1.048),vec3(.406,.481,.687));
 vec3 lamp=period(vec3(.42,.236,.12),vec3(.212,.168,.129),vec3(.082,.055,.029));
 float shade=dist<82.?shadeAt(n):0.;
 vec3 c=mix(vec3(bright),rgb,1.04)*(air+lamp*s);
 if(landmark>.5&&dist<156.){
  float gain=1.-smoothstep(95.,156.,dist);
  if(landmark<1.5){
   // Sand-coloured ceramic panels on the twin halls. Orient the coursing
   // along the local facade rather than projecting through the glazing.
   vec2 uv=vec2(wp.z-wp.x,wp.y);
   float mask=smoothstep(.32,.61,bright)*(1.-smoothstep(.06,.34,abs(n.y)));
   float tiles=jointMask(uv*vec2(4.,5.),vec2(.017));
   float bays=jointMask(uv*vec2(.333333,.417),vec2(.005));
   vec3 ceramic=vec3(.85,.709,.62)*(air+lamp*s);
   c=mix(c,mix(c,ceramic,.35)*(1.-.096*tiles-.057*bays),gain*mask);
  }else if(landmark<2.5){
   // Radial joints on the Space Museum shell. Exclude the rectangular
   // walkway, water and plinth even though they share the same mesh.
   vec2 d=wp.xz-vec2(258.35,769.75);
   float radius=length(d);
   float sphere=length(vec3(d,wp.y-2.63));
   float skin=(1.-smoothstep(2.4,4.4,abs(sphere-23.37)))*smoothstep(3.63,3.96,wp.y);
   float arc=atan(d.y,d.x)*15.278875;
   float row=atan(wp.y-2.63,max(radius,.01))*24.;
   float joints=jointMask(vec2(arc,row),vec2(.006,.009));
   float studs=jointMask(vec2(arc*5.,row*5.),vec2(.02));
   vec3 shell=vec3(.911,.915,.89)*(air+lamp*s);
   shell*=.829+.17*smoothstep(3.6,17.,wp.y)+.02*hash21(floor(vec2(arc,row)));
   c=mix(c,mix(c,shell,.59)*(1.-.067*joints-.041*studs),gain*skin);
  }else{
   vec2 uv=vec2(dot(wp.xz,abs(n.x)>.7?vec2(.65,.76):vec2(.76,-.65)),wp.y)/vec2(.255,.09);
   uv.x+=.5*mod(floor(uv.y),2.);
   float joint=jointMask(uv,vec2(.016,.045));
   float brick=smoothstep(.071,.169,rgb.r-rgb.b)*(1.-smoothstep(21.55,21.72,wp.y));
   c=mix(c,mix(c,vec3(.702,.351,.247)*(air+lamp*s),.33)+.064*joint,gain*brick);
  }
 }
 // Break up satellite colour on pavement and add the small joints and aggregate lost at map scale.
 if(terrain>.5&&n.y>.80&&wp.y>1.82&&dist<48.){
  vec2 uv=wp.xz*mat2(.997,.078,-.078,.997);
  bool terminal=wp.z<492. && wp.x>164.;
  if(terminal)uv=wp.xz*mat2(.772,-.635,.635,.772);
  vec2 tiles=uv*vec2(2.,1.33);
  tiles.y+=.5*mod(floor(tiles.x),2.);
  vec2 seam=abs(fract(tiles)-.5)/max(vec2(.002),fwidth(tiles));
  float joint=1.-smoothstep(.051,1.12,min(seam.x,seam.y));
  vec3 pebble=texture2D(pavingPhoto,uv*.208).rgb;
  vec3 base=(terminal?vec3(.79,.795,.775):vec3(.875,.812,.758))*(.69+.45*pebble+.08*hash21(floor(tiles)));
  float amount=(1.-smoothstep(11.,46.,dist))*smoothstep(.11,.46,bright)*.745;
  c=mix(c,base*(air+lamp)*(.83+.197*bright-.255*joint),amount);
 }
 float ground=max(terrain,infrastructure)*smoothstep(.72,.92,n.y);
 if(ground>.01){
    float grain=texture2D(stonePhoto,wp.xz*.226).r;
    c*=1.+(grain-.47)*.41*ground;
    if(infrastructure>.5 && wp.y<7.707 && wp.y>7.64 && wp.z<644. && wp.x<175.){
     vec2 grid=wp.xz*mat2(.996,.084,-.084,.996)*1.5;
     vec2 line=abs(fract(grid)-.5)/max(vec2(.001),fwidth(grid));
     float join=1.-smoothstep(.1,1.15,min(line.x,line.y));
     vec3 finish=vec3(.625,.605,.585)*(.93+.28*(grain-.5)+.047*hash21(floor(grid)));
     c=mix(c,finish*(air+lamp)*(.991-.211*join),.62*(1.-smoothstep(9.,42.,dist)));
    }
 }
 c*=1.-shade*vec3(.342,.311,.23)*(.38+.62*day);
 float contrast=1.-.24*(1.-smoothstep(.031,.51,bright));
 c=mix(c,vec3(1.),(1.-contrast)*.161);
 if(terrain<.5&&vegetation<.5&&infrastructure<.5){
  // Use the facade photograph itself to select cool glazing. Dark stone,
  // planted walls, and sign lettering must not pick up a grid of lights.
  float pane=(1.-smoothstep(.13,.38,bright))*(1.-abs(n.y));
  float dusk=1.-day;
  float glass=smoothstep(.018,.113,rgb.b-rgb.r)*smoothstep(.05,.19,bright);
  float wash=exp(-.06*max(0.,wp.y-6.));
  // Grazing reflections are limited to cool glazing in the survey photo.
  // Keep masonry and photographed signs intact as the camera moves.
  float windowMask=glass*(1.-smoothstep(.06,.42,abs(n.y)));
  vec3 reflected=reflect(-v/dist,n);
  float grazing=1.-clamp(dot(n,v/dist),0.,1.);
  float sky=smoothstep(-.065,.18,reflected.y);
  vec3 tint=period(vec3(.95,.63,.45),vec3(.74,.86,.99),vec3(.105,.16,.258));
  c=mix(c,tint,windowMask*sky*(.038+.166*grazing*grazing));
  c+=pane*vec3(.019,.036,.05)*day;
  if(mall>.5){
    // Follow the actual podium, recessed shopfront and soffit heights.
    float lower=1.-smoothstep(11.5,12.4,wp.y);
    float trim=exp(-abs(wp.y-12.28)*4.)+.56*exp(-abs(wp.y-18.18)*4.);
    float gold=smoothstep(.015,.147,rgb.r-rgb.b)*smoothstep(.005,.062,rgb.r-rgb.g);
    float garden=smoothstep(.002,.036,rgb.g-rgb.r)*smoothstep(.016,.096,rgb.g-rgb.b);
    float frontage=smoothstep(211.,223.,wp.x)*(1.-smoothstep(258.,304.,wp.x));
    c+=dusk*(vec3(.368,.242,.108)*gold+vec3(.231,.149,.084)*bright*lower*(1.-garden));
    c+=dusk*frontage*vec3(.94,.655,.39)*(.384*trim*(.19+bright)+.223*lower*glass);
    c+=dusk*vec3(.328,.244,.187)*max(.0,-n.y)*wash;
    c+=dusk*frontage*vec3(.58,.435,.236)*glass*lower*(1.-garden);
    c+=dusk*vec3(.041,.089,.048)*garden;
  }else{
    float glow=glass*pane*.16;
    if(dusk>.001)c+=buildingLight(wp,n,rgb,bright)*dusk*(.38+.62*night);
    c+=dusk*glow*vec3(.84,.624,.409);
    c+=dusk*(.63+.17*pow(.5+.5*cos((wp.x+wp.z)*.32),2.))*vec3(.31,.204,.093)*wash*bright;
  }
 }
 c*=1.-.32*(1.-smoothstep(.78,3.8,wp.y));
 vec3 local=streetLight(wp,n);
 c+=local*(.165+.594*c+.145*bright)*(1.+.12*ground);
 // Project short light cones and contact shadows directly onto the road.
 if(ground>.36&&wp.z>1160.&&wp.x>361.&&wp.y<8.8&&dist<84.){
   float attenuation=ground*(1.-smoothstep(47.,84.,dist));
   for(int i=0;i<8;i++){
     vec4 car=vehicles[i];
     float halfLength=length(car.zw);
     if(halfLength<.1)break;
     vec2 delta=wp.xz-car.xy;
     if(dot(delta,delta)>460.)continue;
     vec2 dir=car.zw/halfLength;
     float along=dot(delta,dir),offset=abs(dot(delta,vec2(dir.y,-dir.x)));
     float across=halfLength>4.?1.28:.94;
     c*=1.-.65*attenuation*(1.-smoothstep(across-.26,across+.37,offset))
        *(1.-smoothstep(halfLength-.56,halfLength+.7,abs(along)));
     float t=along-halfLength;
     float spread=1.-smoothstep(.15,.69+max(0.,t)*.21,abs(offset-across*.68));
     float cone=smoothstep(.05,1.87,t)*(1.-smoothstep(1.9,13.92,t))*spread;
     float brake=exp(-.37*abs(t+2.*halfLength)-.77*abs(offset-across*.82));
     c+=attenuation*(1.-day)*(vec3(.45,.38,.27)*cone+vec3(.29,.033,.018)*brake);
   }
 }
 c+=.011*(hash21(gl_FragCoord.xy)-.5);
 vec3 fog=period(vec3(.545,.521,.589),vec3(.77,.83,.879),vec3(.132,.174,.269));
 c=mix(c,fog,1.-exp(-max(dist-14.,0.)*.000755));
 gl_FragColor=vec4(vhGrade(c,day,night),1.);
}`;
async function surface(blob,rep,w,h,quality){
 const settings={imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'};
 if(quality<1){
   settings.resizeWidth=Math.round(w*quality);settings.resizeHeight=Math.round(h*quality);
   settings.resizeQuality='high';
 }
 let data=await createImageBitmap(blob,settings);
 // Some mobile decoders accept resize options but still return the full atlas.
 if(settings.resizeWidth&&(data.width!==settings.resizeWidth||data.height!==settings.resizeHeight)){
   const canvas=document.createElement('canvas');
   canvas.width=settings.resizeWidth;canvas.height=settings.resizeHeight;
   canvas.getContext('2d').drawImage(data,0,0,canvas.width,canvas.height);
   data.close();data=await createImageBitmap(canvas);
   canvas.width=canvas.height=0;
 }
 const t=new T.Texture(data);t.flipY=false;t.anisotropy=compact?2:4;
 if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.needsUpdate=true;
 return t;
}
async function decode(bytes){
 if(typeof DecompressionStream==='undefined')return gunzipSync(bytes).buffer;
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer();
}
function read(bytes,meta,count,width,repeat){
 const {lo,scale}=meta;
 const ids=width===2?new Uint16Array(bytes,0,count):new Uint32Array(bytes,0,count);
 const data=new Uint16Array(bytes,count*width),n=data.length/5,verts=new Float32Array(n*3),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){
  const a=i*5;
  verts[3*i]=lo[1]+data[a+1]*scale[1];verts[3*i+1]=lo[2]+data[a+2]*scale[2];verts[3*i+2]=lo[0]+data[a]*scale[0];
  uv[2*i]=repeat?(data[a+3]-32768)/128:data[a+3]/65535;
  uv[2*i+1]=repeat?(data[a+4]-32768)/128:data[a+4]/65535;
 }
 const geo=new T.BufferGeometry();geo.setIndex(new T.BufferAttribute(ids,1));
 geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.computeBoundingSphere();return geo;
}
// Terrain, roads and street furniture cover whole 750 x 600 metre map sheets.
// Split their indices into local cells while sharing the texture and vertex buffers.
function subdivide(geo,metres){
 const a=geo.attributes.position,ids=geo.index.array;
 if(!metres||ids.length<18000)return [geo];
 const span=metres*3;
 const cells=new Map();
 const q=new T.Vector3();
 for(let i=0;i<ids.length;i+=3){
   const u=ids[i],v=ids[i+1],w=ids[i+2];
   const key=Math.floor((a.getX(u)+a.getX(v)+a.getX(w))/span)*1000+Math.floor((a.getZ(u)+a.getZ(v)+a.getZ(w))/span);
   let cell=cells.get(key);
   if(!cell){cell={idx:[],box:new T.Box3()};cells.set(key,cell)}
   cell.idx.push(u,v,w);
   for(let k=i;k<i+3;k++)cell.box.expandByPoint(q.fromBufferAttribute(a,ids[k]));
 }
 return Array.from(cells.values(),({idx,box})=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',a);g.setAttribute('uv',geo.attributes.uv);g.setIndex(idx);
   g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());return g;
 });
}
// Separate compressed packs, visible geometry and the near-detail cache.
// A full atlas reserves space before decoding, even if the viewer turns away.
let jobs=0,used=0;
const pending=[],frustum=new T.Frustum(),projection=new T.Matrix4(),sight=new T.Ray();
function drop(tex){if(tex){tex.dispose();tex.image?.close?.()}}
function release(layer){
 if(!layer.full)return;
 layer.m.uniforms.atlas.value=layer.low;
 drop(layer.full);layer.full=null;used-=layer.reserved;
}
function discard(model){
 model.near=false;model.resident=false;
 for(const l of model.layers){l.dead=true;release(l);drop(l.low);l.m.dispose()}
 for(const mesh of model.group.children)mesh.geometry.dispose();
 model.layers.length=0;model.group.clear();
}
function detail(model,near){
 model.near=near;
 for(const layer of model.layers){
   if(!layer.decodeHigh||layer.dead)continue;
   const {bounds}=layer;
   const d=bounds.distanceToPoint(sight.origin);
   if(!near||d>(compact?108:151)||!quality.cap){release(layer);continue}
   layer.priority=d+(sight.intersectsBox(bounds)?0:frustum.intersectsBox(bounds)?95:245);
   // When two visible pieces of the same façade exchange priority on a turn,
   // keep an existing atlas unless the replacement is clearly closer.
   if(layer.full||layer.pending)layer.priority-=6;
   if(!layer.failed)pending.push(layer);
 }
}
const buildingEdges=compact?[[384,608,640],[272,480,640]]:[[768,1280,2048],[512,940,1344]];
function upgrade(){
 pending.sort((a,b)=>a.priority-b.priority);
 let budget=quality.cap*1048576;
 const ready=[];
 for(const l of pending){
  // Large facades use up to twenty independent atlases. Spread the cache
  // across adjacent bays so one sharp wall doesn't meet a blurry neighbour.
  const many=l.model.layers.length>=14;
  const edge=buildingEdges[Number(many)][quality.tier];
  const scale=Math.min(1,edge/l.edge);
  const size=Math.ceil(l.bytes*scale*scale);
  if(size>budget){release(l);continue}
  budget-=size;
  if(l.full&&l.scale!==scale)release(l);
  if(!l.full&&!l.pending)ready.push({l,scale,size});
 }
 for(const {l,scale,size} of ready){
   if(jobs>=(compact?1:2))break;
   if(used+size>quality.cap*1048576)continue;
   jobs++;used+=size;l.pending=true;l.scale=scale;l.reserved=size;
   l.decodeHigh(scale).then(t=>{
     if(!l.dead&&l.model.near&&quality.cap&&used<=quality.cap*1048576){l.full=t;l.m.uniforms.atlas.value=t}
     else drop(t);
   }).catch(()=>{l.failed=true}).finally(()=>{if(!l.full)used-=size;jobs--;l.pending=false});
 }
}
export function cull(models,camera){
 const p=camera.position;
 camera.getWorldDirection(sight.direction);
 sight.origin.copy(p);
 frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 pending.length=0;
 for(const model of models){
   const {group,box,limit}=model;
   const distance=box.distanceToPoint(p);
   group.visible=model.resident&&distance<(limit||quality.distance+32);
   if(model.layers.length)detail(model,distance<(compact?(model.near?106:82):(model.near?155:123)));
   if(!group.visible)continue;
   for(const mesh of group.children){
     const sphere=mesh.geometry.boundingSphere;
     mesh.visible=!limit||p.distanceToSquared(sphere.center)<(limit+sphere.radius)**2;
   }
 }
 upgrade();
}
// A long, thin tile often has a bounding sphere hundreds of metres wider
// than the visible ground. Test world-space boxes only for the main view,
// after shadows and the wider harbour reflection. cull() resets them first.
export function clipSurvey(models){
 for(const {group,box} of models){
   if(!group.visible)continue;
   if(!frustum.intersectsBox(box)){group.visible=false;continue}
   if(group.children.length===1)continue;
   for(const mesh of group.children){
     const bounds=mesh.geometry.boundingBox;
     if(mesh.visible&&bounds&&!frustum.intersectsBox(bounds))mesh.visible=false;
   }
 }
}
export async function survey(scene,skyline,uniforms,progress,origin){
 const entries=land?land.full:Array.from(document.querySelectorAll('script.hk-model'));
 const groups=__SURVEY_INDEX__.map((meta,i)=>{
   const {lo,hi,id}=meta,group=new T.Group();
   const box=new T.Box3(new T.Vector3(lo[1],lo[2],lo[0]),new T.Vector3(hi[1],hi[2],hi[0]));
   const infra=/^I/.test(id),road=/^I(35250|36000)/.test(id);
   const reflect=/^B(35419|35426|35457|35464|35515|35606|35763|35976|36052|36056)/.test(id);
   (reflect?skyline:scene).add(group);
   return {i,box,meta,group,reflect,infra,road,terrain:id[0]==='T',limit:road?179:0,layers:[],key:phoneAssets?meta.url:entries[i]};
 });
 groups.revision=0;groups.shadowRevision=0;
 const cached=new Map(),inflight=new Map(),tasks=new Set();
 let queue=[],cancelled=0,evicted=0,paused=false,errors=0;
 const wait=()=>new Promise(r=>setTimeout(r,0));
 function inline(block){
   let raw=block.textContent.trim();let bytes;
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(raw);
   else{const s=atob(raw);bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)}
   // Offline revisits decode only the requested script element.
   return bytes;
 }
 async function load(bytes,model,signal){
   const size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
   const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
   if(meta.id!==model.meta.id)throw Error('Survey index mismatch');
   const {layers,group,limit}=model;group.name=meta.tile+' / '+meta.id;
   const type=meta.id[0];
   let stamp=performance.now();
   let pointer=4+size;
   for(const [b,p,n,bytesPerIndex,rep,w,h] of meta.headers){
      // Keep only each compressed picture for later upgrades, not its entire pack.
      const pictured=new Blob([bytes.subarray(pointer+b,pointer+b+p)],{type:'image/webp'});
      const edge=Math.max(w,h);
      const cap=type==='T'?(lite?448:compact?768:1664):type==='I'?(lite?160:compact?288:672):(lite?88:compact?128:288);
      const adaptive=!lite&&type==='B'&&edge>cap;
      const low=Math.min(1,cap/edge);
      if(signal.aborted)return;
      const arr=await decode(bytes.subarray(pointer,pointer+b));
      if(signal.aborted)return;
      const tex=await surface(pictured,rep,w,h,low);
      if(signal.aborted){drop(tex);return}
      pointer+=b+p;
      const geo=read(arr,meta,n,bytesPerIndex,rep);
      const m=new T.ShaderMaterial({
       uniforms:{...profile(meta),vehicles:uniforms.vehicles,streetMap:uniforms.streetMap,clock:uniforms.clock,day:uniforms.day,night:uniforms.night,noiseMap:uniforms.noiseMap,stonePhoto:uniforms.stonePhoto,pavingPhoto:uniforms.pavingPhoto,
          sunMatrix:uniforms.sunMatrix,sunMap:uniforms.sunMap,texel:uniforms.texel,atlas:{value:tex},
          landmark:{value:meta.id.startsWith('B35606')?1:meta.id.startsWith('B35752')?2:meta.id.startsWith('B35515')?3:0},
          mall:{value:meta.id.startsWith('B36052')?1:0},terrain:{value:type==='T'||type==='G'?1:0},vegetation:{value:type==='V'?1:0},infrastructure:{value:type==='I'?1:0}},
       side:T.DoubleSide,
       vertexShader:`varying vec2 surfaceUV;varying vec3 wp;
       void main(){surfaceUV=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
       fragmentShader:shader
      });
      if(type==='B')geo.computeBoundingBox();
      layers.push({m,model,bounds:geo.boundingBox,low:tex,edge,bytes:w*h*4,
         decodeHigh:adaptive?(scale)=>surface(pictured,rep,w,h,scale):null});
      for(const cell of subdivide(geo,limit?70:type==='T'?225:0)){const mesh=new T.Mesh(cell,m);mesh.name=meta.id;group.add(mesh);}
      if(performance.now()-stamp>9){await wait();stamp=performance.now()}
   }
   if(signal.aborted)return;
   model.resident=true;groups.revision++;
   if(model.box.distanceToPoint(last)<64)groups.shadowRevision++;
 }
 async function bytesOf(m,signal){
  if(!land)return inline(m.key);
  let buffer=cached.get(m.key);
  if(!buffer){
    buffer=await binary(m.key,signal);
  }
  if(!signal.aborted&&phoneAssets&&buffer.byteLength>m.meta.n+4){
    // A single-model road pack has no siblings. Do not retain it at the
    // expense of the much smaller packs shared by adjacent buildings.
    cached.delete(m.key);cached.set(m.key,buffer);
    if(cached.size>4)cached.delete(cached.keys().next().value);
  }
  return phoneAssets?new Uint8Array(buffer,m.meta.start,m.meta.n):new Uint8Array(buffer);
 }
 // Only one job per phone pack, to avoid racing the same download.
 function run(m,critical){
  const ctrl=new AbortController(),signal=ctrl.signal;
  inflight.set(m.key,{ctrl,m});
  const job=(async()=>{
   try{
    const bytes=await bytesOf(m,signal);
    if(!signal.aborted)await load(bytes,m,signal);
    if(signal.aborted)discard(m);
   }catch(err){
    discard(m);
    if(!signal.aborted){
     if(critical)throw err;
     m.failures=(m.failures||0)+1;errors++;
     m.retryAt=performance.now()+Math.min(60000,2200*2**m.failures);
    }
   }finally{
    inflight.delete(m.key);
    tasks.delete(job);
   }
  })();
  tasks.add(job);return job;
 }
 function plan(p,initial){
  queue=[];
  for(const m of groups){
   const d=m.box.distanceToPoint(p);
   m.priority=d+(m.terrain?-155:m.road?45:m.infra?4:0);
   const radius=initial?(m.terrain?42:m.infra?20:58):m.terrain?145:m.infra?200:quality.distance;
   const want=d<=radius;
   if(want&&!m.resident&&(!m.retryAt||performance.now()>=m.retryAt))queue.push(m);
   if(!initial&&m.resident&&!m.terrain&&d>radius+60){
     discard(m);groups.revision++;evicted++;
   }
   const job=inflight.get(m.key);
   if(job?.m===m&&!want&&!job.ctrl.signal.aborted){job.ctrl.abort();cancelled++}
  }
  queue.sort((a,b)=>a.priority-b.priority);
 }
 function pick(){
  const i=queue.findIndex(m=>!inflight.has(m.key));
  return i<0?null:queue.splice(i,1)[0];
 }
 let revision=-1,when=-Infinity;
 const last=new T.Vector3(Infinity,0,0);
 groups.pause=on=>{
  paused=on;
  if(on)for(const {ctrl} of inflight.values())ctrl.abort();
  else when=-Infinity;
 };
 groups.stream=p=>{
  if(paused)return;
  if(revision!==quality.revision||last.distanceToSquared(p)>16||performance.now()-when>2200){
    revision=quality.revision;last.copy(p);when=performance.now();plan(p,false);
  }
  const slots=quality.energy?1:compact?2:3;
  while(tasks.size<slots){
   const m=pick();if(!m)break;
   run(m,false);
  }
 };
 groups.stats=()=>({resident:groups.reduce((n,m)=>n+Number(!!m.resident),0),waiting:queue.length,active:tasks.size,errors,evicted,cancelled,detailMiB:Math.round(used/1048576)});
 last.copy(origin);plan(origin,true);
 const total=queue.length;
 let done=0;
 try{
  while(queue.length||tasks.size){
   while(tasks.size<(quality.energy?1:compact?2:3)){
    const m=pick();if(!m)break;
    run(m,true).then(()=>progress(++done,total),()=>{});
   }
   if(tasks.size)await Promise.race(tasks);
  }
 }catch(e){groups.pause(true);throw e}
 return groups;
}
