// Offline asset compiler. Bob supplies geometry only, Three.js adds the local
// materials, positions and animations. Regenerate with node tools/pack-harbour.mjs.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,rmdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {frontages} from './bob-frontages.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const folder=fileURLToPath(new URL('./bob/',import.meta.url));
const out=mkdtempSync(join(tmpdir(),'harbour-bob-'));
const glb=join(out,'parts.glb');
const parts={},blocks=[];
let offset=0;
try{
 for(const file of readdirSync(folder).filter(f=>f.endsWith('.pipe')).sort()){
  const result=JSON.parse(execFileSync('bob',['eval','--strict','--scene','--json','--out',glb,join(folder,file)],{encoding:'utf8'}));
  assert(result.ok&&!result.warnings?.length,JSON.stringify(result.warnings));
  const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(glb)).buffer,'');
  scene.updateMatrixWorld();
  for(const name of Object.keys(result.parts).sort()){
   assert(result.parts[name].watertight&&!(name in parts),'invalid or duplicate part '+name);
   const mesh=scene.getObjectByName(name);
   const g=mesh.geometry.applyMatrix4(mesh.matrixWorld);
   const p=g.attributes.position,n=g.attributes.normal;
   const magnitude=Math.max(...p.array.map(Math.abs));
   const units=Math.floor(32760/magnitude);
   const vertices=[],ids=new Map(),remap=[];
   for(let i=0;i<p.count;i++){
    const v=[p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*units));
    v.push(...[n.getX(i),n.getY(i),n.getZ(i)].map(a=>Math.round(a*32760)));
    assert(v.every(a=>Number.isFinite(a)&&Math.abs(a)<32768),name);
    if(!ids.has(v.join())){ids.set(v.join(),ids.size);vertices.push(...v)}
    remap.push(ids.get(v.join()));
   }
   assert(ids.size>0&&ids.size<32768&&units>0,name);
   const indices=Array.from(g.index.array,i=>remap[i]);
   // A capped lathe can still pass watertightness. No triangle may span
   // the opening of the clock surround or the column collar.
   if(name==='rim5'||name==='ferrule5'){
    const largest=name==='rim5'?.31:.095;
    for(let j=0;j<indices.length;j++){
     const a=6*indices[j],b=6*indices[j%3===2?j-2:j+1];
     assert(Math.hypot(...[0,1,2].map(k=>vertices[a+k]-vertices[b+k]))<units*largest,'blocked bore in '+name);
    }
   }
   parts[name]=[offset,ids.size,indices.length,units];
   blocks.push(Buffer.from(new Int16Array(vertices).buffer),Buffer.from(new Int16Array(indices).buffer));
   offset+=vertices.length+indices.length;
  }
  console.log(file,Object.keys(result.parts).length,'closed parts');
 }
 const json=Buffer.from(JSON.stringify([parts,frontages()]));
 const header=Buffer.alloc(4+json.length+(json.length%2),32);
 header.writeUInt32LE(header.length);json.copy(header,4);
 const data=gzipSync(Buffer.concat([header,...blocks]),{level:9});
 writeFileSync(new URL('../src/harbour.bin',import.meta.url),data);
 console.log(Object.keys(parts).length,'Bob parts,',data.length,'bytes');
}finally{
 rmSync(glb,{force:true});rmdirSync(out);
}
