// Project the ground and obstacles into a 20 cm pedestrian grid offline.
// The small runtime file has no dependency on texture or detail loading.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const buildMap=async()=>{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const baked=await build({entryPoints:['tools/footways.js'],bundle:true,write:false,format:'iife',loader:{'.bin':'binary'}});
 await page.addScriptTag({content:baked.outputFiles[0].text});
 page.on('console',m=>console.log(m.text()));
 for(const f of readdirSync('src/land').filter(x=>/^[TIB].*\.geo$/.test(x)).sort()){
  const buf=readFileSync('src/land/'+f);
  const meta=JSON.parse(buf.subarray(4,4+buf.readUInt32LE()).toString());
  if(meta.lo[2]>10||meta.hi[1]<98||meta.lo[1]>686||meta.hi[0]<438||meta.lo[0]>1524)continue;
  let off=4+buf.readUInt32LE();
  for(const [n,img,count,width] of meta.headers){
   await page.evaluate(data=>window.surveyPart(data),[meta,count,width,buf.subarray(off,off+n).toString('base64')]);
   off+=n+img;
  }
 }
 const {blob,report}=await page.evaluate(()=>window.exportWalk());
 const data=gzipSync(Buffer.from(blob,'base64'),{level:9});
 console.log(JSON.stringify(report),data.length,'bytes');
 if(report.missing.length)throw Error('Unreachable stops');
 if(report.components.length!==1)throw Error('Disconnected pedestrian areas');
 writeFileSync('src/footways.bin',data);
};
const browser=await chromium.launch({channel:'chrome'});
try{await buildMap()}finally{await browser.close()}
