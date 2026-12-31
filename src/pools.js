import * as T from 'three';
import {common} from './atmosphere.js';
import {Batch,STEEL,LAMP,rng,TAU,V} from './kit.js';
import {compact,lite} from './assets.js';
import {place} from './bob.js';

import {level,angle,plaza,span,width,corners,museum,outline} from './basins.js';

function sheet(points,material,uv){
 const xyz=points.flatMap(([x,z])=>[x,level,z]);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv||points.flat(),2));
 g.setIndex(T.ShapeUtils.triangulateShape(points.map(([x,z])=>new T.Vector2(x,z)),[]).flat());
 g.computeBoundingBox();
 const mesh=new T.Mesh(g,material);
 mesh.name='Reflecting pool';
 return mesh;
}

function tiles(g,idx){
 for(let k=0;k<4;k++){
   const a=angle-k*Math.PI/2;
   const length=(k%2?width:span)*2+.35;
   const origin=k%2?plaza(idx,0,(k===1?1:-1)*(span+.16)):plaza(idx,(k===0?1:-1)*(width+.16),0);
   const fit=place(g,origin.x,level,origin.z,a),count=Math.round(length/1.18);
   for(let i=0;i<count;i++){
     fit('poolStone',i%3===0?0x9e9992:0xb0aaa3,21,0,0,(i+.5-count*.5)*length/count,1,1,length/count-.006);
   }
   fit('waterline',0x54655e,STEEL,0,0,0,1,1,length-.43);
 }
 for(let j=-2;j<=2;j++){
   const p=plaza(idx,0,j*5);
   const fit=place(g,p.x,p.y,p.z);
   fit('spout',0x466363,STEEL);fit('jetRing',0xffdc9f,LAMP);
 }
}
function spray(group,uniforms){
 const geo=new T.BufferGeometry(),pos=[],seeds=[],rand=rng(6401);
 for(const i of [0,1])for(let j=-2;j<=2;j++){
   const p=plaza(i,0,5*j);
   for(let k=0;k<(compact?48:105);k++){
     pos.push(p.x,p.y+.055,p.z);
     seeds.push(rand(0,TAU),rand(.08,.68),rand(0,1),rand(.72,1.16));
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('jet',new T.Float32BufferAttribute(seeds,4));
 const material=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,
   vertexShader:`uniform float clock;attribute vec4 jet;varying float mist;
    void main(){
      float t=fract(clock*(1.53/jet.w)+jet.z);
      vec3 p=position;
      p.xz+=vec2(cos(jet.x),sin(jet.x))*t*jet.y;
      p.y+=2.31*jet.w*jet.w*t*(1.-t);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp(86./max(1.,gl_Position.w),1.,8.);
      mist=.34+.24*jet.z;
    }`,
   fragmentShader:`varying float mist;uniform float night;
    void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(mix(vec3(.86,.969,1.),vec3(.96,.807,.526),night),mist*(1.-smoothstep(.12,.5,d)));
    }`
 });
 const points=new T.Points(geo,material);points.name='Plaza fountains';group.add(points);
}

const fragment=common+`
uniform sampler2D stillMap;
varying vec3 wp;
varying vec4 projected;
varying vec2 tile;
void main(){
 vec2 uv=projected.xy/projected.w*.5+.5;
 float t=clock;
 vec3 ripple=texture2D(noiseMap,wp.xz*vec2(.046,.102)+vec2(.009,-.016)*t).rgb-.5;
 ripple+=texture2D(noiseMap,wp.xz*vec2(.121,.051)+vec2(-.019,.008)*t).grb-.5;
 float foam=0.,shine=0.;
 if(wp.z<630.){
   vec2 jet=tile-vec2(0.,clamp(floor(.5+tile.y/5.),-2.,2.)*5.);
   float r=length(jet);
   float rippleRing=cos(r*24.-t*7.+ripple.z*1.2);
   ripple.xy+=jet/max(.06,r)*rippleRing*exp(-r*1.12);
   foam=(1.-smoothstep(.11,.64,r))*(.62+.22*rippleRing+.22*ripple.z);
   shine=(1.-day)*exp(-r*1.13);
 }
 float d=length(wp-cameraPosition);
 vec3 eye=(cameraPosition-wp)/d;
 vec2 offset=(ripple.xy+vec2(.12,.21)*sin(3.9*wp.x+5.7*wp.z+t*1.94))*vec2(.009,.023);
 vec3 image=texture2D(stillMap,clamp(uv+offset,.003,.997)).rgb;
 vec3 floorTint=period(vec3(.063,.237,.282),vec3(.037,.352,.404),vec3(.012,.086,.138));
 vec2 grout=abs(fract((tile+ripple.xy*.012)*3.2)-.5);
 float line=smoothstep(.455,.495,max(grout.x,grout.y))*(1.-smoothstep(5.,14.,d));
 floorTint*=.96+.27*ripple.y+.15*ripple.x-.19*line;
 float fresnel=.18+.57*pow(1.-clamp(eye.y+.028*ripple.z,0.,1.),3.);
 vec3 colour=mix(floorTint,image,fresnel);
 colour+=vec3(.05,.112,.12)*(.46+.55*ripple.z)*(.36+.64*day);
 colour+=vec3(.88,.669,.372)*shine*.59;
 colour+=vec3(.48,.64,.71)*foam;
 gl_FragColor=vec4(colour,1.);
}`;

// One small shared mirror for all three basins. Draw only the local landmark
// meshes. Reuse its image at rest and animate ripples in the main pass.
export function reflectingPools(scene,models,world,uniforms,renderer,camera){
 const reflected=new T.Scene(),mirror=new T.PerspectiveCamera();
 const projector=new T.Matrix4(),frustum=new T.Frustum(),view=new T.Matrix4(),last=new T.Matrix4();
 const target=new T.WebGLRenderTarget(lite?192:compact?320:576,lite?144:compact?240:384);
 const local={...uniforms,basinMatrix:{value:projector},stillMap:{value:target.texture}};
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:local,fragmentShader:fragment,
   vertexShader:`uniform mat4 basinMatrix;varying vec3 wp;varying vec4 projected;varying vec2 tile;
    void main(){
      wp=position;tile=uv;projected=basinMatrix*vec4(wp,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`});
 const group=new T.Group(),g=new Batch();
 const ponds=[sheet(museum,material)];
 for(const i of [0,1]){
   tiles(g,i);
   ponds.push(sheet(outline(i),material,corners.flat()));
 }
 group.add(...ponds);g.mesh(world,group,'Granite coping');spray(group,uniforms);
 scene.add(group);
 reflected.add(scene.getObjectByName('Sky').clone());
 const reflections=new Map();let version=-1;
 function sync(){version=models.revision;day=-1;
 for(const {group,meta,resident} of models){
   if(!/^B(35515|35606|35752|35727|35763)/.test(meta.id))continue;
   const prior=reflections.get(group);
   if(!resident&&prior){reflected.remove(prior);reflections.delete(group);day=-1}
   if(resident&&!prior){const copy=group.clone();copy.visible=true;copy.children.forEach(o=>o.visible=true);reflected.add(copy);reflections.set(group,copy);day=-1}
  }
 }
 for(const mesh of scene.children){
   if(!mesh.isMesh||!/^Promenade (trees|lights) /.test(mesh.name))continue;
   const p=mesh.geometry.boundingSphere.center;
   if(p.z>449&&p.z<843)reflected.add(mesh.clone());
 }
 const dir=V(),up=V(0,1,0),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
 let day=-1,night=-1;
 return ()=>{
   if(version!==models.revision)sync();
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(view);
   group.visible=ponds.some(o=>o.geometry.boundingBox.distanceToPoint(camera.position)<125);
   if(!group.visible||!ponds.some(o=>frustum.intersectsBox(o.geometry.boundingBox)))return;
   if(last.equals(view)&&Math.abs(day-uniforms.day.value)+Math.abs(night-uniforms.night.value)<.035)return;
   last.copy(view);day=uniforms.day.value;night=uniforms.night.value;
   mirror.position.copy(camera.position);mirror.position.y=2*level-camera.position.y;
   camera.getWorldDirection(dir);dir.y=-dir.y;mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
   const projection=mirror.projectionMatrix.copy(camera.projectionMatrix),e=projection.elements;
   e[0]*=.935;e[5]*=.935;
   // Clip the virtual view at the water level, above the buried foundation.
   plane.set(up,-level).applyMatrix4(mirror.matrixWorldInverse);
   clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   q.set(Math.sign(clip.x)/e[0],Math.sign(clip.y)/e[5],-1,(1+e[10])/e[14]);
   clip.multiplyScalar(2/clip.dot(q));
   e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
   projector.multiplyMatrices(projection,mirror.matrixWorldInverse);
   renderer.setRenderTarget(target);renderer.render(reflected,mirror);renderer.setRenderTarget(null);
 };
}
