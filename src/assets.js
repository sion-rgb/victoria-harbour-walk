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
export async function binary(url,signal){
 for(let attempt=0;;attempt++){
   const ctrl=new AbortController(),cancel=()=>ctrl.abort();
   if(signal?.aborted)cancel();
   else signal?.addEventListener('abort',cancel,{once:true});
   const stalled=setTimeout(cancel,24000);
   try{
     const response=await fetch(url,{signal:ctrl.signal});
     if(!response.ok)throw new Error(url+' HTTP '+response.status);
     return await response.arrayBuffer();
   }catch(err){
     if(attempt||signal?.aborted)throw err;
   }finally{
     clearTimeout(stalled);signal?.removeEventListener('abort',cancel);
   }
   await new Promise(resolve=>setTimeout(resolve,550));
 }
}
