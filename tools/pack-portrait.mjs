// Optional authoring step. The app embeds only the quantized mesh, not a GLTF loader.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const dir=mkdtempSync(join(tmpdir(),'harbour-portrait-'));
const glb=join(dir,'portrait.glb');
try{
 const model=fileURLToPath(new URL('./portrait.pipe',import.meta.url));
 const result=JSON.parse(execFileSync('bob',['eval','--strict','--scene','--json','--out',glb,model],{encoding:'utf8'}));
 assert(result.ok&&!result.warnings?.length);
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(glb)).buffer,'');
 scene.updateMatrixWorld();
 const data=[];
 for(const name of ['face','frame','pins']){
  assert(result.parts[name].watertight,name+' must be closed');
  const node=scene.getObjectByName(name);
  const geo=node.geometry.applyMatrix4(node.matrixWorld);
  // Weld the split GLB normals. Sculpt computes smooth normals after assembly.
  const points=[],ids=new Map(),remap=[];
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
   const xyz=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*1e5));
   assert(xyz.every(x=>Math.abs(x)<32768));
   const key=xyz.join();
   if(!ids.has(key)){ids.set(key,ids.size);points.push(...xyz)}
   remap.push(ids.get(key));
  }
  assert(ids.size<32768&&geo.index.count<32768);
  if(name==='face'){
   for(let i=0;i<points.length;i+=3){
    const [x,y,z]=points.slice(i,i+3);
    assert(ids.has([-x,y,z].join()),'off-centre facial section');
   }
  }
  const indices=Array.from(geo.index.array,i=>remap[i]);
  data.push(ids.size,indices.length,...points,...indices);
  console.log(name,ids.size,'vertices',indices.length/3,'triangles');
 }
 writeFileSync(new URL('../src/portrait.bin',import.meta.url),new Int16Array(data));
}finally{
 rmSync(glb,{force:true});
 rmdirSync(dir);
}
