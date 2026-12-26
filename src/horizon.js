import * as T from 'three';
import {compact,lite} from './assets.js';
import {rng,TAU} from './kit.js';

// A continuous, distant shoreline for bearings outside the three harbour photos.
// R = facade shade, G = colour temperature, B = window emission, A = coverage.
// Build once. Paint through the longitude seam so that the texture is periodic.
export function horizon(){
 const width=lite?2048:compact?4096:8192,height=320,pixels=new Uint8Array(width*height*4);
 const rand=rng(238771);
 const write=(x,y,r,g,b)=>{
   const k=4*((x&(width-1))+y*width);
   pixels[k]=Math.min(255,Math.max(0,r));pixels[k+1]=g;pixels[k+2]=Math.min(255,b);pixels[k+3]=255;
 };
 function tower(x,base,w,h,layer){
   const glass=rand(0,1)<.39,tone=glass?rand(3,100):rand(85,237);
   const shade=glass?rand(35,134):rand(115,215);
   const corner=Math.floor(w*rand(.23,.79)),pitch=rand(1.84,3.5),bay=rand(1.33,3.4);
   const density=rand(.12,.48),cap=Math.floor(rand(0,4));
   const bands=rand(0,1)<.72,led=glass&&rand(0,1)<.36;
   for(let y=0;y<h;y++){
     const level=y/pitch,spandrel=level%1<.25,band=bands&&spandrel;
     const row=rand(.82,1.08),office=glass&&rand(0,1)<.18;
     let room=0;
     for(let i=0;i<w;i++){
       if(y>h-1-cap&&(i<w*.21||i>w*.77))continue;
       if(i===0||Math.floor(i/bay)!==Math.floor((i-1)/bay))room=rand(0,1)<density||office?rand(47,229):rand(0,22);
       const pier=i===corner||i%bay<.53,side=i<corner?.67:1;
       let c=shade*side*row*(pier?1.13:band?.96:glass?.86:.63);
       c+=(i%4===1?10:0)+rand(-12,12);
       let glow=room*(pier?.17:band?.11:1);
       if(led&&y===h-5)glow=193;
       if(i===corner&&y===h-1&&h>70)glow=250;
       write(x+i,y+base,c*(1.-layer*.095)+layer*16,tone,glow*(1-layer*.20));
     }
   }
 }
 const baseline=12;
 // Layered clusters with separate silhouettes and uneven building spacing.
 for(let layer=2;layer>=0;layer--){
   for(let x=0;x<width;){
     const a=x*TAU/width;
     const density=.52+.20*Math.sin(9*a)+.17*Math.cos(16*a-.3)+.09*Math.cos(44*a);
     const scale=(.71+.38*density)*(1.+.22*Math.sin(3*a+1.2));
     const w=Math.round(rand(8,29)-layer*1.5);
     const h=Math.round((rand(17,57)+layer*12)*scale*(.59+.72*density));
     const count=rand(0,1)<.2?Math.floor(rand(2,5)):1;
     for(let q=0;q<count;q++){
       tower(x,baseline,w,Math.max(8,h+Math.floor(rand(-4,6))),layer);
       x+=w+Math.floor(rand(-2,6));
     }
   }
 }
 for(let x=0;x<width;){
   const w=Math.floor(rand(9,43));tower(x,baseline-2,w,Math.floor(rand(4,13)),0);x+=w-1;
 }
 for(let x=0;x<width;x++){
   for(let y=0;y<baseline;y++)write(x,y,rand(21,51),116,y===baseline-1?rand(45,224):0);
   if(rand(0,1)<.121)write(x,baseline+1,198,185,246);
 }
 const map=new T.DataTexture(pixels,width,height,T.RGBAFormat);
 map.wrapS=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
 map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return map;
}
