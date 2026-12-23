import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {gzipSync} from 'node:zlib';
const base=process.env.LAND_OUTPUT||'../harbour3/src/land/';
fs.mkdirSync(base,{recursive:true});
const trace=process.argv.includes('--trace');
const pat=new RegExp(process.argv[2]||'');
const files=fs.globSync('??/*/*/*.gltf').map(s=>s.replaceAll('\\','/')).sort();
const begin=Date.now();
const get=(json,buf,n)=>{
 const a=json.accessors[n],v=json.bufferViews[a.bufferView],off=v.byteOffset+(a.byteOffset||0);
 const ctor={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
 return new ctor(buf.buffer,buf.byteOffset+off,a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]));
};
function resolution(id){
 if(/^(B35976|B35962|B35606|B36052|B35426|B35763|B35769)/.test(id))return 1456;
 if(/^(I35474|I35846|B35500|B35643|B35515|B35763|B35769|B35962|B35419)/.test(id))return 1280;
 if(/^B(35515|35606|35763|35769|35976|36052|36056|36152)/.test(id))return 768;
 if(/^B(35426|35456|35457|35464|35500|35670|35675|35865|36156|36285|36366|36431|36520)/.test(id))return 512;
 if(/^B/.test(id))return 256;
 if(/^T/.test(id))return 3072;
 if(/^I/.test(id))return id.includes('16800')?768:512;
 return 384;
}
function bounds(j){
 let matrix=j.nodes[0].matrix;
 let lo=[1e7,1e7,1e7],hi=[-1e7,-1e7,-1e7];
 let c=[matrix[12]-835000,-matrix[14]-817000,matrix[13]-1.38];
 for(const m of j.meshes)for(const f of m.primitives){
  let a=j.accessors[f.attributes.POSITION];
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a.min[k]+c[k]);hi[k]=Math.max(hi[k],a.max[k]+c[k])}
 }
 const scale=lo.map((x,i)=>Math.max(.001,(hi[i]-x))/65533);
 return {lo,hi,c,scale};
}
for(const file of files){
 const id=path.basename(file,'.gltf'),source=path.dirname(file)+'/',tile=file.slice(0,2);
 if(!pat.test(file)||id.startsWith('W'))continue;
 let target=base+id+'.geo';
 if(fs.existsSync(target)&&!process.argv.includes('--force'))continue;
 const j=JSON.parse(fs.readFileSync(file,'utf8'));
 const Z=bounds(j);
 if(trace)console.log(id.slice(0,11),Z.lo.map(Math.round).join(','),Z.hi.map(Math.round).join(','),j.accessors.reduce((s,a)=>s+(a.type==='SCALAR'?a.count/3:0),0),j.images?.length||0);
 if(trace||!fs.existsSync(source+j.buffers[0].uri)||j.images?.some(i=>!fs.existsSync(source+i.uri)))continue;
 const bin=fs.readFileSync(source+j.buffers[0].uri);
 const items=[];
 for(let m of j.meshes)for(let f of m.primitives){
  const p=j.materials?.[f.material]?.pbrMetallicRoughness?.baseColorTexture;
  const name=p?j.images[j.textures[p.index].source].uri:null;
  const uv=j.accessors[f.attributes.TEXCOORD_0];
  let repeat=uv&&(uv.min.some(v=>v<-.002)||uv.max.some(v=>v>1.002));
  if(!name||!uv)continue;
  items.push({f,repeat,name});
 }
 const size=resolution(id),edge=size>2000?1:Math.max(1,Math.floor(2048/size)),groups=[];
 const solid=items.filter(i=>!i.repeat);
 for(let k=0;k<solid.length;k+=edge*edge)groups.push(solid.slice(k,k+edge*edge));
 for(const i of items.filter(i=>i.repeat))groups.push([i]);
 const parts=[],headers=[];
 let faces=0;
 for(const group of groups){
  const rep=group[0].repeat;
  const nx=Math.ceil(Math.sqrt(group.length)),ny=Math.ceil(group.length/nx);
  let imgs=[],idx=[],verts=[],tilepx=size;
  for(let i=0;i<group.length;i++){
    const {f,name}=group[i];let xx=i%nx,yy=Math.floor(i/nx);
    const im=sharp(source+name,{limitInputPixels:650000000}),md=await im.metadata();
    if(group.length===1)tilepx=Math.min(tilepx,Math.max(md.width,md.height));
    const png=await im.resize(tilepx,tilepx,{fit:'fill'}).png({compressionLevel:1}).toBuffer();
    imgs.push({input:png,left:xx*tilepx,top:yy*tilepx});
    let pos=get(j,bin,f.attributes.POSITION),uv=get(j,bin,f.attributes.TEXCOORD_0),ii=get(j,bin,f.indices);
    const remap=new Map();
    for(let n=0;n<ii.length;n++){
      if(n%3===0 && id.startsWith('I35846')){
        const a=ii[n]*3,b=ii[n+1]*3,c=ii[n+2]*3;
        const high=Math.max(pos[a+2],pos[b+2],pos[c+2])+Z.c[2];
        const east=(pos[a]+pos[b]+pos[c])/3+Z.c[0];
        if(high>3.466){n+=2;continue}
      }
      if(n%3===0 && /^I(36000174|35250168)/.test(id)){
        const a=ii[n]*3,b=ii[n+1]*3,c=ii[n+2]*3;
        const x=(pos[a]+pos[b]+pos[c])/3+Z.c[0];
        const y=(pos[a+1]+pos[b+1]+pos[c+1])/3+Z.c[1];
        const outside=id.startsWith('I36000174')?y>Math.max(490,.9*(x-1250)+766):y>375;
        if(outside){n+=2;continue}
      }
      let a=ii[n],x=a*3,u=a*2;
      let X=Math.round((pos[x]+Z.c[0]-Z.lo[0])/Z.scale[0]),Y=Math.round((pos[x+1]+Z.c[1]-Z.lo[1])/Z.scale[1]),H=Math.round((pos[x+2]+Z.c[2]-Z.lo[2])/Z.scale[2]);
      const S=rep?Math.round(uv[u]*128)+32768:Math.round(Math.max(0,Math.min(1,(uv[u]+xx)/nx))*65535);
      const T=rep?Math.round(uv[u+1]*128)+32768:Math.round(Math.max(0,Math.min(1,(uv[u+1]+yy)/ny))*65535);
      let key=X+','+Y+','+H+','+S+','+T;
      let v=remap.get(key);
      if(v===undefined){v=verts.length/5;remap.set(key,v);verts.push(X,Y,H,S,T)}
      idx.push(v);
    }
  }
  const image=await sharp({create:{width:tilepx*nx,height:tilepx*ny,channels:4,background:'#00000000'}}).composite(imgs).webp({quality:size>=768?84:76,alphaQuality:90,effort:2}).toBuffer();
  const indices=verts.length/5>65535?new Uint32Array(idx):new Uint16Array(idx);
  const zip=gzipSync(Buffer.concat([Buffer.from(indices.buffer),Buffer.from(new Uint16Array(verts).buffer)]),{level:6});
  parts.push(zip,image);
  headers.push([zip.length,image.length,idx.length,indices.BYTES_PER_ELEMENT,!!rep,tilepx*nx,tilepx*ny]);
  faces+=idx.length/3;
 }
 if(headers.length===0){console.log('empty',id);continue}
 const meta={id,tile,lo:Z.lo,hi:Z.hi,scale:Z.scale,headers};
 const head=Buffer.from(JSON.stringify(meta)),len=Buffer.alloc(4);len.writeUInt32LE(head.length);
 const ready=Buffer.concat([len,head,...parts]);
 fs.writeFileSync(target,ready);
 if(ready.length>5e5)console.log(id.slice(0,11),faces,Math.round(ready.length/1024),'kB',Math.round((Date.now()-begin)/100)/10);
}

