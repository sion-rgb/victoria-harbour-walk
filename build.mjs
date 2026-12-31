import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';

const site=process.argv.includes('--site');
const files=(await readdir('src/land')).filter(f=>f.endsWith('.geo')&&!/^[GV]/.test(f)).sort();
let manifest=null;
if(site){
 const {mobileAssets}=await import('./tools/mobile-assets.mjs');
 manifest={full:files.map(f=>'src/land/'+f),phone:await mobileAssets(files)};
}
// Index just the bounds, leaving geometry and atlases in their original files.
// Mobile packs are length-prefixed and ordered by the same file list.
const lookup=[];
for(const file of files){
 const raw=await readFile('src/land/'+file);
 const {lo,hi,id}=JSON.parse(raw.subarray(4,4+raw.readUInt32LE()));
 lookup.push({lo,hi,id});
}
if(site){
 let i=0;
 for(const url of manifest.phone){
  const pack=await readFile(url);
  for(let start=0;start<pack.length;){
   const n=pack.readUInt32LE(start);start+=4;
   const entry=lookup[i++];
   const meta=JSON.parse(pack.subarray(start+4,start+4+pack.readUInt32LE(start)));
   if(entry.id!==meta.id||!n||start+n>pack.length)throw Error('Invalid mobile index');
   Object.assign(entry,{url,start,n});start+=n;
  }
 }
 if(i!==lookup.length)throw Error('Incomplete mobile index');
}
const design=await readFile('src/v5.css','utf8');
const [out,html,css,license]=await Promise.all([
 build({
  entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,legalComments:'inline',write:false,
  outdir:'dist',outbase:'src',assetNames:'src/[dir]/[name]',
  define:{__LAND__:JSON.stringify(manifest),__SURVEY_INDEX__:JSON.stringify(lookup)},
  loader:{'.jpg':site?'file':'dataurl','.hdr':site?'file':'binary','.mp3':site?'file':'base64','.bin':'binary','.webp':'dataurl'}
 }),
 readFile('src/page.html','utf8'),readFile('src/style.css','utf8'),readFile('node_modules/three/LICENSE','utf8')
]);
const blocks=site?[]:await Promise.all(files.map(async f=>{
 const data=await readFile('src/land/'+f);
 return '<script class="hk-model" type="application/octet-stream">'+data.toString('base64')+'</script>';
}));
const dir=site?'.':process.argv[2]||'dist';
await mkdir(dir,{recursive:true});
const dest=site?'index.html':dir+'/Victoria-Harbour.html';
const code=out.outputFiles.find(f=>f.path.endsWith('main.js')).text.replaceAll('</script','<\\/script');
await writeFile(dest,html.replace('<!-- geodata -->',()=>blocks.join('\n')).replace('/*style*/',()=>css+design).replace('/*app*/',()=>'/*! Three.js\n'+license+'*/\n'+code));
console.log('Built',dest,files.length,'model packages',site?'with '+manifest.phone.length+' mobile bundles':'offline');
