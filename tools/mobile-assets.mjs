// Build the phone edition ahead of time. The browser never has to decode a
// full-size survey sheet to make a small texture, even without bitmap resizing.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {DataUtils} from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import sharp from 'sharp';
import {point,length} from '../src/route.js';

const root='mobile';
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
async function scenery(){
 const images=['day','dusk','night','concrete_pavement_02','pavement_normals','wood_table_001','concrete_floor_01'];
 for(const [i,name] of images.entries()){
  const limit=i<3?2304:640;
  await sharp('src/'+name+'.jpg').resize(limit,limit,{fit:'inside',withoutEnlargement:true})
    .webp({quality:i<3?91:85}).toFile(root+'/'+name+'.webp');
 }
 // Apply the sky shader's fixed HDR transfer function once at build time.
 const bytes=await readFile('src/sky.hdr');
 const {data,width,height}=new HDRLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
 const rgb=Buffer.alloc(width*height*3);
 for(let i=0;i<width*height;i++)for(let k=0;k<3;k++){
   const c=DataUtils.fromHalfFloat(data[i*4+k]);
   rgb[i*3+k]=Math.min(255,Math.round(255*(c*1.31/(.816+c))**.51));
 }
 await sharp(rgb,{raw:{width,height,channels:3}}).resize(1024).webp({quality:90}).toFile(root+'/sky.webp');
}

// Two infrastructure sheets contain distant streets outside the walk. Retain
// every triangle intersecting a corridor wider than their 179 m draw distance.
const grid=new Set(),step=20;
for(let s=0;s<=length;s+=4){
 const p=point(s);
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)
   if(i*i+j*j<=110)grid.add((Math.floor(p.z/step)+i)*1000+Math.floor(p.x/step)+j);
}
function streets(meta,zip,n,stride){
 const raw=gunzipSync(zip);
 const ids=stride===2?new Uint16Array(raw.buffer,raw.byteOffset,n):new Uint32Array(raw.buffer,raw.byteOffset,n);
 const src=new Uint16Array(raw.buffer,raw.byteOffset+n*stride,(raw.length-n*stride)/2);
 const count=src.length/5,east=new Int16Array(count),north=new Int16Array(count);
 for(let j=0;j<count;j++){
  east[j]=Math.floor((meta.lo[0]+src[j*5]*meta.scale[0])/step);
  north[j]=Math.floor((meta.lo[1]+src[j*5+1]*meta.scale[1])/step);
 }
 function near(a,b,c){
  for(let x=Math.min(east[a],east[b],east[c]);x<=Math.max(east[a],east[b],east[c]);x++)
   for(let y=Math.min(north[a],north[b],north[c]);y<=Math.max(north[a],north[b],north[c]);y++)
     if(grid.has(x*1000+y))return true;
  return false;
 }
 const remap=new Int32Array(count).fill(-1),verts=new Uint16Array(src.length);
 let ni=0,nv=0;
 for(let i=0;i<n;i+=3){
  if(!near(ids[i],ids[i+1],ids[i+2]))continue;
  for(let j=i;j<i+3;j++){
    const old=ids[j];
    if(remap[old]===-1){verts.set(src.subarray(5*old,5*old+5),nv*5);remap[old]=nv++}
    ids[ni++]=remap[old];
  }
 }
 return [gzipSync(Buffer.concat([Buffer.from(ids.buffer,ids.byteOffset,ni*stride),Buffer.from(verts.buffer,0,nv*10)])),ni];
}
async function phoneModel(file){
 const raw=await readFile('src/land/'+file);
 let off=4+raw.readUInt32LE();
 const meta=JSON.parse(raw.subarray(4,off)),type=meta.id[0],pier=meta.id.startsWith('B35419');
 const parts=[],headers=[];
 const area=meta.headers.reduce((sum,h)=>sum+h[5]*h[6],0);
 const scale=Math.sqrt((pier?3800000:2300000)/area);
 for(const [b,p,n,stride,rep,w,h] of meta.headers){
  let geom=raw.subarray(off,off+b),count=n;
  const image=raw.subarray(off+b,off+b+p);off+=b+p;
  if(type==='I'&&n>18000)[geom,count]=streets(meta,geom,n,stride);
  if(!count)continue;
  const edge=type==='T'?768:type==='I'?384:Math.min(640,Math.max(256,Math.round(Math.max(w,h)*Math.min(.54,scale))));
  const {data,info}=await sharp(image).resize(edge,edge,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer({resolveWithObject:true});
  headers.push([geom.length,data.length,count,stride,rep,info.width,info.height]);
  parts.push(geom,data);
 }
 const json=Buffer.from(JSON.stringify({...meta,headers}));
 return Buffer.concat([u32(json.length),json,...parts]);
}
export async function mobileAssets(files){
 await mkdir(root,{recursive:true});
 await scenery();
 const packs=[];
 let parts=[],size=0;
 async function flush(){
  if(!size)return;
  const url=root+'/land-'+packs.length+'.bin';
  await writeFile(url,Buffer.concat(parts));packs.push(url);
  parts=[];size=0;
 }
 for(const file of files){
  const model=await phoneModel(file);
  if(size+model.length>2600000)await flush();
  parts.push(u32(model.length),model);size+=4+model.length;
 }
 await flush();
 return packs;
}
