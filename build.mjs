import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';

const site=process.argv.includes('--site');
const files=(await readdir('src/land')).filter(f=>f.endsWith('.geo')&&!/^[GV]/.test(f)).sort();
let manifest=null;
if(site){
 const {mobileAssets}=await import('./tools/mobile-assets.mjs');
 manifest={full:files.map(f=>'src/land/'+f),phone:await mobileAssets(files)};
}
const [out,html,css,license]=await Promise.all([
 build({
  entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,legalComments:'inline',write:false,
  outdir:'dist',outbase:'src',assetNames:'src/[dir]/[name]',
  define:{__LAND__:JSON.stringify(manifest)},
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
await writeFile(dest,html.replace('<!-- geodata -->',()=>blocks.join('\n')).replace('/*style*/',()=>css).replace('/*app*/',()=>'/*! Three.js\n'+license+'*/\n'+code));
console.log('Built',dest,files.length,'model packages',site?'with '+manifest.phone.length+' mobile bundles':'offline');
