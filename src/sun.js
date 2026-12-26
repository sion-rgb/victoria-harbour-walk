import * as T from 'three';
import {V} from './kit.js';
import {compact,lite} from './assets.js';
// A local depth map follows the walker. Regenerate on a change in viewpoint, not every frame.
export function sunShadows(renderer,scene,uniforms){
 const size=lite?512:compact?768:innerWidth>760?2048:1024;
 const shadow=new T.WebGLRenderTarget(size,size);
 shadow.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
 shadow.texture.generateMipmaps=false;
 const sun=new T.OrthographicCamera(-50,50,50,-50,1,285);
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
 const m=new T.Matrix4();
 uniforms.sunMatrix={value:m};uniforms.sunMap={value:shadow.depthTexture};uniforms.texel={value:1/size};
 const center=V(9000,0,0);
 return (camera)=>{
   if((camera.position.x-center.x)**2+(camera.position.z-center.z)**2<9)return;
   center.copy(camera.position);center.y=3.4;
   sun.position.copy(center).add(V(-66,130,58));sun.lookAt(center);sun.updateMatrixWorld();
   m.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
   const hidden=[];
   scene.traverseVisible(o=>{
     if(o.isMesh&&(o.name==='Sky'||o.name==='Harbour'||o.name==='Walker'||o.name==='Road vehicle'||o.material.transparent||o.material.map)){
      o.visible=false;hidden.push(o);
     }
   });
   scene.overrideMaterial=depth;renderer.setRenderTarget(shadow);renderer.render(scene,sun);
   scene.overrideMaterial=null;renderer.setRenderTarget(null);hidden.forEach(o=>o.visible=true);
 };
}
