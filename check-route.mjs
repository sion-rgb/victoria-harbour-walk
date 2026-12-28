import {chromium} from 'playwright';
import {build} from 'esbuild';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage();
const run=await build({stdin:{contents:`
import * as T from 'three';
import {promenadeLights} from './src/lamps.js';
import {architecture} from './src/architecture.js';
import {quayside} from './src/quayside.js';
import {avenue} from './src/avenue.js';
import {museum,outline,plaza} from './src/basins.js';
import {length,point,pairPoint} from './src/route.js';
const scene=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide});avenue(scene,m,{});quayside(scene,m);architecture(scene,m);promenadeLights(scene,m,{});
scene.updateMatrixWorld(true);
window.audit=()=>{
 let results=[],rc=new T.Raycaster(),meshes=[];
 scene.traverse(obj=>{if(obj.isMesh&&!obj.material.transparent){if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();
   obj.userData.worldBox=obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);meshes.push(obj)}});
 for(let s=0;s<length;s+=2){
    let a=point(s),b=point(Math.min(s+2,length));a.y+=1.12;b.y+=1.12;
    const d=b.clone().sub(a);rc.far=d.length();rc.set(a,d.normalize());
    const box=new T.Box3().setFromPoints([a,b]);
    let hits=rc.intersectObjects(meshes.filter(obj=>box.intersectsBox(obj.userData.worldBox)),false);
    if(hits.length)results.push([s,hits[0].object.name,a.x.toFixed(2),a.z.toFixed(2)]);
 }
 const shapes=[museum,outline(0),outline(1)];
 function wet(p){
   return shapes.some(shape=>{
     let inside=false;
     for(let i=0,j=shape.length-1;i<shape.length;j=i++){
       const [x,z]=shape[i],[u,v]=shape[j];
       if((z>p.z)!==(v>p.z)&&p.x<x+(u-x)*(p.z-z)/(v-z))inside=!inside;
     }
     return inside;
   });
 }
 if(!wet({x:229,z:771})||!wet(plaza(0,0,0))||!wet(plaza(1,0,0))||wet(plaza(1,0,-17)))results.push('pool or crossing');
 for(let s=1120;s<1510;s+=.1){
   if(wet(point(s))||wet(pairPoint(s))){results.push(['pool crossing',s]);break}
 }
 return results;
}`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',loader:{'.bin':'binary'}});
try{await p.addScriptTag({content:run.outputFiles[0].text});const hits=await p.evaluate(()=>window.audit());console.log('Checking route against railing, streetlights and detail meshes, both paths against pool edges',hits);if(hits.length)process.exitCode=1}finally{await b.close()}
