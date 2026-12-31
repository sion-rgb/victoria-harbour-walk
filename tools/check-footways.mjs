import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {outputFiles}=await build({stdin:{contents:`
 export * from './src/explore.js';
 export * from './src/route.js';
 export {outline,museum} from './src/basins.js';
`,resolveDir:process.cwd()},bundle:true,write:false,plugins:[{name:'headless-grid',setup(b){
 b.onLoad({filter:/[\\/]assets\.js$/},()=>({contents:'export const compact=false,lite=false'}));
}}],platform:'node',target:'node20',format:'cjs',loader:{'.bin':'binary'}});
const mod={exports:{}};
new Function('module','require',outputFiles[0].text)(mod,require);
const {explore,trip,length,readGrid,ground,outline,museum}=mod.exports;
const grid=readGrid(),pool=[museum,outline(0),outline(1)];
const key=(i,j)=>i*8192+j;
function inside(x,z,polygon){
 let odd=false;
 for(let k=0,n=polygon.length-1;k<polygon.length;n=k++){
  const [a,b]=polygon[n],[c,d]=polygon[k];
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))odd=!odd;
 }
 return odd;
}
let count=0;
for(const [i,line] of grid.entries())if(line)for(const row of line)for(let j=row.z;j<row.end;j++){
 count++;
 if(j<4000&&i<1500)assert.ok(!pool.some(poly=>inside(i/5,j/5,poly)),'pool at '+i+','+j);
}
const start=explore(0).cell,queue=[start],visited=new Set([key(start.i,start.j)]);
for(let k=0;k<queue.length;k++){
 const a=queue[k];
 for(const [di,dj] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const n=key(a.i+di,a.j+dj);
  if(visited.has(n))continue;
  const b=ground((a.i+di)/5,(a.j+dj)/5);
  if(b&&Math.abs(a.height-b.height)<(a.stairs||b.stairs?.35:.19)){visited.add(n);queue.push(b)}
 }
}
assert.equal(visited.size,count,'disconnected surface');
for(const [name,,s] of trip){
 const walk=explore(s);
 assert.ok(walk,name);
 for(let dir=0;dir<8;dir++){
  for(let i=0;i<100;i++){
   walk.move(.095,1,0,dir*Math.PI/4);
   assert.ok(ground(walk.p.x,walk.p.z)&&walk.step<.135,name);
  }
 }
 walk.back();
 for(let i=0;i<550&&!walk.done;i++)walk.move(.05,0,0,0);
 assert.ok(walk.done&&!walk.cell.back,name+' did not rejoin');
}
const missed=[];
for(let s=0;s<length;s+=.5)if(!explore(s))missed.push(s);
assert.deepEqual(missed,[]);
assert.equal(ground(0,0),undefined);
assert.equal(ground(170.14,530.69),undefined);
console.log('Connected pedestrian cells',count,'all stops, stairs, pools, boundaries and returns passed');
