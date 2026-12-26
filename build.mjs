import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
const [out,html,css,license] = await Promise.all([
  build({entryPoints:['src/main.js'],bundle:true,loader:{'.jpg':'dataurl','.hdr':'binary','.mp3':'base64','.bin':'binary'},format:'iife',target:'es2020',minify:true,legalComments:'none',write:false}),
  readFile('src/page.html','utf8'),readFile('src/style.css','utf8'),readFile('node_modules/three/LICENSE','utf8')
]);
const files=(await readdir('src/land')).filter(f=>f.endsWith('.geo')&&!/^[GV]/.test(f)).sort();
const blocks=await Promise.all(files.map(async f=>{
 const data=await readFile('src/land/'+f);
 return '<script class="hk-model" type="application/octet-stream">'+data.toString('base64')+'</script>';
}));
console.log(files.length+' textured model packages');
const dir=process.argv[2]||'dist';
await mkdir(dir,{recursive:true});
const code=out.outputFiles[0].text.replaceAll('</script','<\\/script');
await writeFile(dir+'/Victoria-Harbour.html',html.replace('<!-- geodata -->',()=>blocks.join('\n')).replace('/*style*/',()=>css).replace('/*app*/',()=>'/*! Three.js\n'+license+'*/\n'+code));
console.log('Built '+dir+'/Victoria-Harbour.html');
