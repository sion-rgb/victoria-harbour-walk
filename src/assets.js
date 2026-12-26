// The downloadable HTML embeds everything. Pages serves binary files directly.
export const land=typeof __LAND__==='undefined'?null:__LAND__;
const params=new URLSearchParams(globalThis.location?.search);
const marker='harbour-loading-v35';
const touch=Math.min(innerWidth,innerHeight)<560||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
function interrupted(){
 try{
   const age=Date.now()-Number(sessionStorage.getItem(marker));
   return age>=0&&age<180000;
 }catch{return false}
}
export const lite=params.get('lite')==='1'||(touch&&interrupted());
export const compact=touch||lite;
export const phoneAssets=!!land&&compact;
export function markBoot(active){
 if(!touch)return;
 try{
  if(active)sessionStorage.setItem(marker,String(Date.now()));
  else sessionStorage.removeItem(marker);
 }catch{} // Storage may be disabled.
}
export function photo(url){
 return phoneAssets?'mobile/'+url.split('/').pop().replace(/\.jpg$/,'.webp'):url;
}
export async function binary(url){
 for(let attempt=0;;attempt++){
   try{
     const response=await fetch(url);
     if(!response.ok)throw new Error(url+' HTTP '+response.status);
     return await response.arrayBuffer();
   }catch(err){
     if(attempt)throw err;
     await new Promise(resolve=>setTimeout(resolve,550));
   }
 }
}
