import {chromium} from 'playwright';
import {build} from 'esbuild';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage();
const run=await build({stdin:{contents:`
import * as T from 'three';
import {promenadeLights} from './src/lamps.js';
import {quayside} from './src/quayside.js';
import {avenue} from './src/avenue.js';
import {trip,length,point} from './src/route.js';
const scene=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide});avenue(scene,m,{});quayside(scene,m);promenadeLights(scene,m,{});
scene.updateMatrixWorld(true);
window.audit=()=>{
 let results=[],rc=new T.Raycaster(),meshes=[];
 scene.traverse(obj=>{if(obj.isMesh&&!obj.material.transparent){obj.geometry.computeBoundingBox();meshes.push(obj)}});
 for(let s=0;s<length;s+=2){
    let a=point(s),b=point(Math.min(s+2,length));a.y+=1.12;b.y+=1.12;
    const d=b.clone().sub(a);rc.far=d.length();rc.set(a,d.normalize());
    const box=new T.Box3().setFromPoints([a,b]);
    let hits=rc.intersectObjects(meshes.filter(obj=>box.intersectsBox(obj.geometry.boundingBox)),false);
    if(hits.length)results.push([s,hits[0].object.name,a.x.toFixed(2),a.z.toFixed(2)]);
 }
 return results;
}`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'});
try{await p.addScriptTag({content:run.outputFiles[0].text});const hits=await p.evaluate(()=>window.audit());console.log('Checking route against railing, streetlights and other detail meshes',hits);if(hits.length)process.exitCode=1}finally{await b.close()}
