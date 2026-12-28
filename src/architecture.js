import {Batch,STEEL,PAINT,NEON,GOLD,compact,cos,sin} from './kit.js';
import {frontages,place} from './bob.js';

// Survey coordinates and storey heights are in metres. The strips are fitted
// to each horizontal section, including the gaps at K11's open passage.
const brass=0xa98c65,ivory=0xd2c9b5,stone=0xba9d8a,silver=0x87919b;
function trim(g,id,y,lines){
 const retail=id==='B36052',hall=id==='B35606',dome=id==='B35752';
 const ferry=id==='B35419',museum=id==='B35763',regent=id==='B35962';
 const reveal=retail||ferry||regent||museum||hall;
 const kind=retail?GOLD:ferry||hall||dome?PAINT:23;
 const tone=retail?brass:ferry?0xbbc4bb:regent||dome?ivory:hall?stone:silver;
 for(const path of lines){
  for(let j=2;j<path.length;j+=2){
   const x=path[j-2],z=path[j-1],dx=path[j]-x,dz=path[j+1]-z;
   const length=Math.hypot(dx,dz);
   if(length<.46)continue;
   // Clear the two glazed K11 signs. The middle horizontal joint returns
   // into the side reveals rather than crossing the lettering.
   if(retail&&y===25.78&&((z<1062.9&&z+dz>1052.75)||(z<1116.1&&z+dz>1107.4)))continue;
   const fit=place(g,x+dx*.5,y,z+dz*.5,Math.atan2(dx,dz));
   const size=dome&&y>4?.42:retail?1.38:hall?.73:1;
   fit(reveal?'cornice':'drip',tone,kind,-.038,0,0,size,size,length+.024);
   if(retail||ferry||id==='B35976'){
    fit('stripLight',retail?0xeab76b:0xe4d2b4,NEON,-.133,-.098*size,0,1,.74,length);
   }
  }
 }
}
// Fins and dividing strips on long flat bays. The spacing is an approximation
// of each building's repeating module, not an overlay on the whole city.
function bays(g,x,z,degrees,width,bottom,top,count,tone,depth=1,thickness=1,ledges=[]){
 const fit=place(g,x,0,z,degrees*Math.PI/180);
 for(let j=0;j<=count;j++){
  const at=width*(j/count-.5);
  fit(j%4?'blade':'fin',tone,23,-.029,(bottom+top)/2,at,depth,top-bottom,thickness*(j%4?1:1.33));
 }
 for(const y of ledges)fit('transom',tone,23,-.042,y,0,depth,.87,width);
}
function tower(g){
 // Centres of the four existing circular dials. Leave the photographed
 // faces and hands exposed, and add only the outer moulding and brass bead.
 for(const [i,[distance,offset]] of [[3.19,-.01],[3.35,.06],[3.36,.01],[3.12,-.05]].entries()){
   const angle=(49+90*i)*Math.PI/180;
   const side=place(g,185.27,23.83,511.95,angle);
   side('bezel',0xd9c8a4,PAINT,-distance,0,offset);
   side('bead',0xc49455,GOLD,-distance,0,offset);
   for(const dir of [-1,1]){
     side('blade',0x997356,PAINT,-distance+.014,-8.52,offset+dir*1.634,.58,21.64,.96);
   }
   side('coping',ivory,PAINT,-distance-.095,3.074,offset,1.57,1.54,6.51);
   side('drip',0xc6a482,PAINT,-distance-.05,-2.146,offset,1.31,1.3,3.47);
 }
}
function terminal(g){
 const pier=place(g,153.48,0,431.84,52.7*Math.PI/180);
 for(let i=-12;i<=9;i++){
  const z=2.34*i;
  pier('blade',0xc2c5bc,PAINT,-.025,5.74,z,1.64,6.73,1.69);
  if(i%2===0){
   pier('vent',0x535d5a,STEEL,-.078,8.536,z+1.14,1.7,.88,1.46);
   pier('stripLight',0xffdca6,NEON,-.117,5.46,z+1.14,1.75,1.36,1.89);
  }
 }
 for(const y of [2.382,5.463,9.225])pier('coping',0xd6d7c6,PAINT,-.09,y,-3.51,2.23,1.38,49.29);
}
function screen(g,x,z,angle,width,n){
 const fit=place(g,x,42.655,z,angle*Math.PI/180);
 for(let i=0;i<=n;i++){
  const offset=width*(i/n-.5);
  fit('louvre',i%5?0x65574d:0xa28768,23,-.032,0,offset,1,9.38,1);
 }
 for(const y of [-4.729,4.729])fit('transom',0x685647,23,0,y,0,1.53,.95,width+.09);
}
const levels=(a,h,n)=>Array.from({length:n},(_,i)=>a+h*i);
function mullions(g,id){
 switch(id){
  case 'B36431': // Empire Centre
   bays(g,694.8,1453.93,41.8,35.12,10.56,50.14,22,0x505f69,.77,.87,levels(10.52,3.214,13));break;
  case 'B36366':
   bays(g,629.97,1381.57,41.7,77.68,10.22,49.88,50,0x495962,.79,.78,levels(10.22,3.22,13));break;
  case 'B36285': // Recesses between the projecting hotel bays
   bays(g,558.14,1295.56,41.9,77.5,12.28,49.7,18,0x938379,1.03,1.65,levels(12.24,2.715,14));break;
  case 'B36152':
   bays(g,298.14,1151.1,4.3,30,36.68,113.4,8,0x95765c,2.1,2.2);
   bays(g,340.74,1170.86,94.5,30.57,184.54,275.98,8,0x866951,2.37,2.41);break;
  case 'B36056':
   bays(g,239.2,1106.02,26,69.51,47.39,77.78,19,0x929696,1.3,1.03);break;
  case 'B36052':
   screen(g,219.74,1043.25,4.5,17.5,37);
   screen(g,230.41,1099.55,25.3,37.1,77);
   screen(g,241.63,1121.75,31.4,11.7,24);
   bays(g,218.18,1046.4,4.45,10.12,4.31,18.1,5,0x886850,1.26,1.21,[7.63,12.22]);
   bays(g,225.76,1093.4,24.9,23.72,4.26,18.12,12,0x876349,1.46,1.81,[7.71,12.25]);
   break;
  case 'B35962':
   bays(g,151.85,996.31,4.6,72.32,19.17,58.1,20,0xa69680,.89,.78,levels(19.38,2.987,13));
   bays(g,161.37,945.78,-40.9,37.27,19.17,57.91,10,0xa69680,.88,.86);break;
  case 'B35976':
   bays(g,150.36,978.16,4.53,106.58,7.3,15.99,45,0x65574b,.71,.83);break;
  case 'B35763':
   bays(g,168.54,814.18,30.7,35.48,12.04,29.91,17,0xa7a7a1,.72,.88);
   break;
  case 'B35419':terminal(g);break;
 }
}
export function architecture(scene,mat){
 const details=[];
 for(const [id,bands] of frontages){
  const g=new Batch();
  for(const [y,lines] of bands)trim(g,id,y,lines);
  mullions(g,id);
  const mesh=g.mesh(mat,scene,'Facade '+id);
  mesh.geometry.computeBoundingBox();
  details.push([mesh,id==='B36152'?305:compact?121:185]);
 }
 const clock=new Batch();tower(clock);
 const mesh=clock.mesh(mat,scene,'Clock surrounds');
 mesh.geometry.computeBoundingBox();details.push([mesh,178]);
 return eye=>{
  for(const [obj,range] of details)obj.visible=obj.geometry.boundingBox.distanceToPoint(eye)<range;
 };
}
