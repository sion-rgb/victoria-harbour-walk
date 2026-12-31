import {compact,lite} from './assets.js';
const tiers=['eco','standard','high'];
const selected=new URLSearchParams(globalThis.location?.search).get('quality');
// Keep the preset as a ceiling. Drop resolution before sacrificing near detail.
export const quality={tier:1,max:1,scale:1,revision:0,avg:0,
 get preset(){return tiers[this.max]},get name(){return tiers[this.tier]},
 get energy(){return !this.tier||lite},
 get cap(){return (lite?0:compact?[6,20,36]:[22,74,146])[this.tier]||0},
 get distance(){return (compact?[230,350,430]:[290,455,675])[this.tier]},
 get shadow(){return lite?512:(compact?[512,768,1024]:[768,1536,2048])[this.tier]},
 get mirror(){return lite?320:(compact?[360,576,800]:[560,960,1440])[this.tier]},
 pixels(w,h){
  const i=this.tier,pixels=lite?440000:(compact?[510000,830000,1420000]:[1152000,2180000,3730000])[i];
  const dpr=lite?1:(compact?[1,1.3,1.7]:[1,1.42,1.8])[i];
  return Math.min(devicePixelRatio,dpr,Math.sqrt(pixels/(w*h)))*this.scale;
 }
};
let span=0,count=0,slow=0,fast=0;
export function preset(name){
 quality.tier=quality.max=lite?0:tiers.includes(name)?tiers.indexOf(name):1;
 quality.scale=1;quality.revision++;span=count=slow=fast=0;
}
preset(selected);
export function adapt(ms){
 if(ms<=0||ms>900||document.hidden)return;
 span+=ms;count++;
 if(span<1800||count<12)return;
 const mean=span/count;quality.avg=Math.round(mean*10)/10;span=count=0;
 slow=mean>48?slow+1:0;fast=mean<24?fast+1:0;
 if(slow>=2){
  slow=0;
  if(quality.scale>.8)quality.scale=.8;
  else if(quality.tier>0)quality.tier--;
  else return;
 }else if(fast>=5){
  fast=0;
  if(quality.tier<quality.max)quality.tier++;
  else if(quality.scale<1)quality.scale=1;
  else return;
 }else return;
 quality.revision++;
}
