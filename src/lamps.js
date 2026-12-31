import * as T from 'three';
import {place} from './bob.js';
import {Sectors,compact,Lights,V,STEEL,LAMP,rgb} from './kit.js';

// One world-space light map for lamps, shopfronts and the pools of light
// under the trees. Generate once in metre cells instead of hundreds of
// real-time point lights. The alpha channel stores the fixture height.
export const streetShader=`
uniform sampler2D streetMap;
vec3 streetLight(vec3 pos,vec3 normal){
 if(day>.999 || pos.y>19.)return vec3(0.);
 vec4 beam=texture2D(streetMap,vec2((pos.z-256.)/1536.,pos.x/1024.));
 float height=beam.a*24.;
 return beam.rgb*(1.-smoothstep(height-.65,height+3.5,pos.y))
   *(.49+.51*max(0.,normal.y))*(1.-day)*(.56+.44*night);
}`;

export function promenadeLights(scene,material,uniforms){
 const lamps=new Lights(),cells=new Sectors(94);
 const w=1536,h=1024,buffer=new Uint8Array(w*h*4);
 function pool(p,r,power=1,tint=0xffcd8d){
   const cx=p.z-256,cy=p.x,col=rgb(tint);
   for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(h-1,cy+r);y++)
   for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(w-1,cx+r);x++){
     const d=((x+.5-cx)**2+(y+.5-cy)**2)/(r*r);
     if(d>=1)continue;
     const i=4*(y*w+x),f=power*(1-d)**2/(1+3.2*d);
     for(let k=0;k<3;k++)buffer[i+k]=Math.min(255,buffer[i+k]+Math.round(255*col[k]*f));
     if(f>.018)buffer[i+3]=Math.max(buffer[i+3],Math.round(p.y*255/24));
   }
 }
 const glow=(p,s=2.4,c=0xffdaa4,power=1.42)=>lamps.add(p,s,c,power);
 function lantern(e,n,y,tall=4.28,colour=0xffd49b){
   const p=V(n,y+tall,e);
   const g=cells.at(n,e),fit=place(g,n,y,e);
   fit('lampFoot',0x394552,STEEL);
   g.post(n,y+.201,e,.096,tall-.44,0x4d5861,STEEL,.067,9);
   fit('service5',0x637581,STEEL,-.092,.55,0);
   fit('ferrule5',0xa9afa7,STEEL,0,tall-.373,0);
   fit('lantern',0x445361,STEEL,0,tall);
   fit('opal',0xffefcd,LAMP,0,tall);
   if(!compact)fit('cage',0x48525b,STEEL,0,tall);
   glow(p,2.53,colour,1.26);pool(p,11.32,.99,colour);
 }
 // On the path side of the tree row so foliage does not hide the lamps.
 for(let e=1280;e<1640;e+=14){
   const n=.894*(e-1290)+480.65;
   const y=e<1310?2.65:e<1380?2.58:e<1530?2.75:2.89;
   lantern(e,n,y,4.41,0xffd29a);
 }
 // Shorter waterside luminaires keep the view towards the island open.
 for(let e=1256;e<1620;e+=18){
   const n=(e===1256?429.4:e===1274?451.6:.894*(e-1290)+470.3)+1.62;
   const y=2.61+Math.max(0,1290-e)*.005;
   const g=cells.at(n,e);
   g.post(n,y-.16,e,.079,1.07,0x435058,STEEL,.074,9,true);
   g.post(n,y+.91,e,.077,.18,0xffe6b9,LAMP,.077,10,true);
   place(g,n,y+1,e)('lowCap',0x53606a,STEEL);
   const p=V(n,y+1,e);glow(p,1.25,0xffce86,1.03);pool(p,6.4,.615,0xffb466);
 }
 // Road lighting and its offset arms over Salisbury Road.
 for(let e=1216;e<1610;e+=24){
   let n=.894*(e-1290)+470.3+(e<1320?29:e<1390?24:17.7);
   if(e>1510)n-=1.7;
   const y=e<1510?2.6:3.1;
   const a=V(n,y+8.66,e),b=V(n+1.74,y+9.22,e-1.53);
   const g=cells.at(n,e);
   g.post(n,y-1.3,e,.161,10.05,0x778088,STEEL,.064,9,true);
   g.post(n,y-.52,e,.226,.825,0x46494b,STEEL,.189,10,true);
   g.pole(a,b,.077,0xabb0aa,STEEL,.061,8);
   g.box(b.x,b.y,b.z,.89,.126,.365,0x707474,STEEL,.731);
   g.box(b.x,b.y-.08,b.z,.709,.064,.303,0xffedd3,LAMP,.731);
   glow(b,4.38,0xffe4bf,1.32);pool(b,19,.86,0xffd29c);
   pool(V(n+17,y+10,e-15),22,.63,0xffdaa2);
 }
 // K11 and Rosewood. Positions follow the bends in the seawall.
 for(const [e,n] of [[1051,132.4],[1063,141.6],[1075,155],[1088,170],[1101,185],[1114,200],[1126,214],[1135,231],[1149,248],[1162,264],[1174,282],[1184,302],[1192,322],[1199,342],[1206,362],[1213,382],[1220,402],[1233,422]]){
   lantern(e,n,3.42,4.17,0xffdaac);
 }
 // Avenue of Stars fixtures already exist on the inland rim of the deck.
 for(const s of [344,376,392,401.96,412,438,458]){
   const p=V(119.37+.079*(476-s),7.342,1378-s);
   pool(p,11.9,1.21,0xffd095);
 }
 for(const s of [356,382,408,429,454]){
   const p=V(111.12+.079*(476-s),4.5,1378-s);
   pool(p,7.7,.61,0xffb573);
 }
 // Art museum, Space Museum, Cultural Centre and clock tower plaza.
 for(const [e,n,y=2.66] of [[894,119,3.39],[878,134,3.1],[865,149,2.93],[845,156.5],[831,156],[811,154],[791,152],[770,150],[748,149],[726,147],[705,146],[681,143],[661,139],
   [695,161],[679,181],[703,202],[719,215],[734,223],[753,217],[712,197],[667,191],[652,169],
   [514,162],[528,156],[545,151],[559,138.9,2.74],[576,142],[591,136],[599,158],[557,186],[534,202],[505,193,2.59],[487,185,2.42],[472,188,2.33],[459,189,2.27]]){
   lantern(e,n,y,4.56);
 }
 // Raised observation deck and the return toward the pier entrance.
 for(const [e,n] of [[633,130.57],[615,128.9],[597,127],[579,125.7],[561,124.5],[543,122.9],[525,121.3],[514,126],[510,140],[507,155],[504,169]]){
   lantern(e,n,7.656,3.81,0xffdfa9);
 }
 for(const [e,n,y] of [[649,129,7.6],[498,177,6.9],[495,183,5.8],[457,194,5.8],[470,200,6],[483,203,6],[513,185,8],[513,175,6],[700,203,7],[733,227,6],[1107,242,11],[1122,244,11]]){
   pool(V(n,y,e),11.8,1.03,0xffc083);
 }
 // Under the pier canopy.
 for(const [e,n] of [[447,192],[446,197],[451,205],[442,190],[440,195],[444,202]]){
   const p=V(n,5.035,e);
   const fit=place(cells.at(n,e),n,p.y+.059,e);
   fit('soffit',0x85857f,STEEL);
   fit('downlight',0xffefcf,LAMP);
   glow(p,.84,0xffdaa6,.8);pool(p,5.2,.68,0xffd597);
 }
 // Palm uplighters, spaced at the foot of the trees.
 for(let i=0;i<8;i++)for(const side of [-1,1]){
    const p=V(177.8-i*4.52+side*5.9,3.02,525.5+i*5.68+side*4.71);
    glow(p,1.02,0xffb660,.91);pool(V(p.x,11,p.z),4.8,.88,0xffbc6b);
 }
 const tex=new T.DataTexture(buffer,w,h,T.RGBAFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 uniforms.streetMap={value:tex};
 lamps.mesh(uniforms,scene);
 return cells.finish(scene,material,'Promenade lights',compact?131:206);
}
