import {quality} from './quality.js';
import {Batch,STEEL,PAINT,NEON,GOLD,V,compact,cos,sin} from './kit.js';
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
   if(retail&&y===25.78&&length>1.8){
    for(const h of [-4.64,-2.23]){
     fit('sill',0xbba18e,23,-.094,h,0,1.24,1.071,length+.018);
    }
    const bays=Math.ceil(length/2.05);
    for(let i=1;i<bays;i++)fit('blade',0x987664,23,-.017,-2.32,length*(i/bays-.5),.45,4.64,.517);
   }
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
   side('rim5',0xae9164,23,-distance-.181,0,offset);
   for(const dir of [-1,1]){
     side('channel5',0xb39576,21,-distance-.054,-2.36,offset+dir*1.224,1,.78,.975);
     for(const h of [-17.67,-12.99,-8.18,-3.38]){
      side('trim5',0x88746a,21,-distance-.115,h,offset+dir*2.43,1.8,1.7,1.386);
     }
   }
   side('bead',0xc49455,GOLD,-distance,0,offset);
   for(const dir of [-1,1]){
     side('blade',0x997356,PAINT,-distance+.014,-8.52,offset+dir*1.634,.58,21.64,.96);
   }
   side('coping',ivory,PAINT,-distance-.095,3.074,offset,1.57,1.54,6.51);
   side('drip',0xc6a482,PAINT,-distance-.05,-2.146,offset,1.31,1.3,3.47);
   for(let j=-4;j<=4;j++)side('corbel',0xd4c8b3,21,-distance,2.675,offset+j*.722,1,1.16,.23);
   // Stepped granite at the four corners, clear of the dials and brickwork.
   for(const d of [-1,1]){
    for(const y of [-18.51,-13.76,-8.98,-4.26,1.97])
      side('sill',0xd7c9b7,21,-distance-.025,y,offset+d*2.416,1.12,2.32,1.43);
   }
 }
}
// Measured northing, easting and coping elevation on the harbour edge
// of the Cultural Centre. Vary elevation independently of plan curvature.
const roofEdge=[
 [218.02,518,42.95],[216.58,524,40.14],[215.09,530,37.44],[213.57,536,34.82],
 [212.11,542,32.67],[210.4,548,30.74],[208.43,554,29.09],[206.08,560,27.78],
 [204.71,563,27.27],[203.15,566,26.83],[201.33,569,26.63],[199.26,572,26.24],
 [196.82,575,26.73],[193.87,578,27.34],[190.55,581,28.23],[186.34,584,30.07],
 [181.5,587,32.5],[175.89,590,35.83],[169.94,593,39.58],[163.96,596,43.78],
 [158,599,48.11],[151.98,602,52.57],[145.89,605,56.96],[143.1,607,58.92],
 [143.67,614,58.92],[144.15,620,58.92],[144.63,626,58.92],[145.12,632,58.92],[145.84,641,58.92]
];
function auditorium(g){
 for(let i=1;i<roofEdge.length;i++){
  const [x,z,y]=roofEdge[i-1],[X,Z,Y]=roofEdge[i],a=Math.atan2(X-x,Z-z);
  const edge=(h,r,tone,kind)=>g.pole(V(x-.071*cos(a),y+h,z+.071*sin(a)),
   V(X-.071*cos(a),Y+h,Z+.071*sin(a)),r,tone,kind,r,6);
  // Secondary folded lip follows the varying height of the surveyed roof.
  edge(-.321,.061,0x947561,21);
  edge(-.418,.042,0xcbafa0,21);
  edge(-.112,.18,0xe3d2bc,21);
  edge(-.592,.085,0x967260,PAINT);
  edge(-.646,.034,0xffd298,NEON);
  const fit=place(g,x,0,z,a);
  const height=y-13.43;
  fit('channel5',0x92766c,21,-.076,12.87,0,1.3,1.5,Math.hypot(X-x,Z-z));
  fit('blade',0xb39687,PAINT,-.025,12.78+height/2,0,.64,height,.8);
 }
}
// Separate bays at each change of bearing. Keep the roof edge continuous
// but leave sightlines between the piers and through the boarding lanes.
function ferryWall(g,x,z,degrees,width,count,upper,lower){
 const row=place(g,x,0,z,degrees*Math.PI/180);
 const pitch=width/count,top=upper?9.25:5.34,base=lower?2.38:5.55;
 for(let i=0;i<=count;i++){
  const at=-width/2+pitch*i;
  row('blade',0xc9cabb,PAINT,-.052,(top+base)/2,at,1.62,top-base,1.55);
  if(i===count)break;
  const mid=at+pitch/2;
  for(const y of [3.817,7.176]){
   if(y<base||y>top)continue;
   const w=(pitch-.217)/2.06;
   row('lightwell',i%4===1?0x49636a:0x37505c,22,-.105,y,mid,1,1,w);
   for(const dir of [-1,1])row('seal5',0x253e40,PAINT,-.174,y+dir*.894,mid,1,.87,pitch-.235);
   row('sash',0xe2dfca,PAINT,-.152,y,mid,1,1,w);
   row('sill',0x588482,STEEL,-.13,y-.839,mid,1.07,1.36,pitch-.172);
   row('rainHood',0x467573,PAINT,-.052,y+.913,mid,.9,1,pitch);
  }
  if(upper)row('vent',0x576a69,STEEL,-.085,8.46,mid,1.38,.865,pitch*.78);
  if(upper)row('lips5',0x95af9f,STEEL,-.222,8.477,mid,.92,1,pitch*.74);
  row('stripLight',0xffd49b,NEON,-.24,5.36,mid,1.4,1.63,pitch-.32);
 }
 for(const y of [base,5.466,top]){
  if(y!==base&&Math.abs(y-(upper?base:top))<.2)continue;
  row('coping',0xd6d7c6,PAINT,-.09,y,0,2.23,1.38,width+.16);
  row('transom',0x376261,PAINT,-.18,y+.131,0,1.3,.94,width+.18);
 }
}
function terminal(g){
 ferryWall(g,155.45,433.30,52.76,41.61,18,true,true);
 ferryWall(g,172.87,456.52,52.3,14.76,6,true,true);
 ferryWall(g,181.68,447.48,-37.6,16.28,7,true,false);
 ferryWall(g,167.43,457.22,7.5,10.18,4,false,true);
 ferryWall(g,170.13,464.25,52.4,5.57,2,false,true);
 const quay=place(g,177.01,0,469.63,51.8*Math.PI/180);
 quay('coping',0xb4b19e,21,-.099,3.38,0,2,1.22,11.99);
 for(let n=-4;n<=4;n++){
  const t=n*1.454;
  quay('blade',0x2b3637,PAINT,-.087,1.391,t,1.86,2.94,2.99);
  quay('channel5',0x354743,STEEL,-.173,1.99,t,1.55,1.3,.51);
  quay('blade',0x799294,STEEL,-.062,3.931,t,.42,1.046,.68);
 }
 for(const h of [3.801,4.133,4.463])quay('transom',0x94a4a4,STEEL,-.065,h,0,.52,.77,11.74);
}
function screen(g,x,z,angle,width,n){
 const fit=place(g,x,42.655,z,angle*Math.PI/180);
 for(let i=0;i<=n;i++){
  const offset=width*(i/n-.5);
  fit('louvre',i%5?0x65574d:0xa28768,23,-.032,0,offset,1,9.38,1);
 }
 for(const y of [-4.729,4.729])fit('transom',0x685647,23,0,y,0,1.53,.95,width+.09);
}
// Dotted K11 letters and smaller, individually spaced MUSEA strokes.
// The local horizontal coordinate follows the run of glass above the opening.
function docksideSign(g){
 const a=.073,x=219.12,z=1057.75,fit=place(g,x,25,z,a);
 const point=(u,v,d)=>V(x+sin(a)*u-cos(a)*d,25+v,z+cos(a)*u+sin(a)*d);
 fit('lightwell',0x819398,22,-.116,0,0,2.6,6.26,4.28);
 for(const side of [-1,1]){
  fit('blade',0x74624c,GOLD,-.129,0,4.316*side,.9,9.67,1.26);
  fit('stripLight',0xffda95,NEON,-.242,4.62*side,0,1,1.07,8.48);
 }
 for(let i=-4;i<=4;i++){
  fit('blade',0x657580,23,-.168,0,i*1.055,.254,9.57,.391);
  for(let j=-2;j<=2;j++){
   const p=point(i*1.055,j*1.932,.212);
   g.pole(p,point(i*1.055,j*1.932,.259),.043,0xc1c6bb,STEEL,.044,5,true);
  }
 }
 for(const y of [-4.81,4.81])fit('transom',brass,GOLD,-.162,y,0,1.1,1.04,8.68);
 const dot=(u,v)=>{
  g.pole(point(u,v,.177),point(u,v,.391),.205,0x514131,PAINT,.212,8);
  g.pole(point(u,v,.391),point(u,v,.425),.212,0xe0bf72,GOLD,.193,8,true);
 };
 for(let i=-3;i<=3;i++){
  for(const u of [-2.91,.56,2.89])dot(u,.68+i*.474);
  if(i!==0)dot(-2.46+Math.abs(i)*.419,.68+i*.474);
 }
 for(const u of [.56,2.89]){dot(u-.474,1.764);dot(u-.948,1.43)}
 const letters=[
  [[0,0,0,1,.444,.353,.888,1,.888,0]],
  [[0,1,0,.187,.194,0,.62,0,.814,.187,.814,1]],
  [[.79,.926,.626,1,.137,1,0,.849,0,.627,.803,.378,.803,.148,.657,0,.184,0,0,.088]],
  [[.764,1,0,1,0,0,.764,0],[0,.528,.66,.528]],
  [[0,0,.432,1,.864,0],[.19,.386,.674,.386]]
 ];
 letters.forEach((paths,i)=>{
  for(const line of paths)for(let k=2;k<line.length;k+=2){
   const p=j=>point(-3.182+i*1.382+line[j],-2.877+line[j+1],.314);
   g.pole(p(k-2),p(k),.058,0x493d34,PAINT,.058,6,true);
  }
 });
}
// The bronze perimeter projects beyond the glazed lobby. A pair of
// stepped fascias catches the sun above the narrow storefront divisions.
function arcade(g,x,z,a,width,n){
 const row=place(g,x,0,z,a*Math.PI/180);
 const pitch=width/n;
 for(const [y,projection] of [[7.67,1.62],[12.28,1.27],[18.22,1.88]]){
  row('rainHood',0x99724c,GOLD,-.09,y,0,projection,1.46,width);
  row('stripLight',0xffd697,NEON,-.33*projection,y-.145,0,1,.97,width-.18);
  row('sill',0x59402f,23,-.05,y+.175,0,1.51,1.43,width);
 }
 for(let j=0;j<n;j++){
  const mid=-width/2+(j+.5)*pitch;
  for(const side of [-1,1]){
   row('blade',0x926445,GOLD,-.107,15.269,mid+side*.31*pitch,.74,5.65,.573);
   place(g,x+sin(a*Math.PI/180)*(mid+side*.36*pitch),7.17,
    z+cos(a*Math.PI/180)*(mid+side*.36*pitch),a*Math.PI/180+Math.PI)('knee',0x7d593d,23,.088,0,0,.56,.49,.668);
  }
  // Bronze doorway reveals, paired pulls and a recessed top edge.
  row('channel5',0x836341,GOLD,-.123,6.953,mid,1.57,1.34,pitch-.07);
  for(const d of [-1,1]){
    row('handle5',0xb59254,GOLD,-.122,5.12,mid+d*.089,1.16,1.63,1);
    row('blade',0x514739,23,-.065,5.584,mid+d*.023,.31,2.78,.26);
  }
  row('transom',0x9a754b,GOLD,-.09,16.864,mid,1.32,.789,pitch);
 }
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
   docksideSign(g);
   arcade(g,216.75,1026.13,4.48,20.29,10);
   arcade(g,218.21,1046.37,4.38,10.66,5);
   arcade(g,226.11,1094.12,25.02,22.32,11);
   screen(g,219.74,1043.25,4.5,17.5,37);
   screen(g,230.41,1099.55,25.3,37.1,77);
   screen(g,241.63,1121.75,31.4,11.7,24);
   bays(g,218.18,1046.4,4.45,10.12,4.31,18.1,5,0x886850,1.26,1.21,[7.63,12.22]);
   bays(g,225.76,1093.4,24.9,23.72,4.26,18.12,12,0x876349,1.46,1.81,[7.71,12.25]);
   break;
  case 'B35962':
   // Paired bronze rails around the long ribbon windows of the Regent.
   const hotel=place(g,151.85,0,996.31,4.6*Math.PI/180);
   for(const y of levels(20.21,2.987,13)){
    hotel('sill',0xa99e90,23,-.046,y,0,1.06,1.68,72.32);
    hotel('transom',0x83776b,23,-.031,y+1.99,0,1,.84,72.32);
   }
   bays(g,151.85,996.31,4.6,72.32,19.17,58.1,20,0xa69680,.89,.78,levels(19.38,2.987,13));
   bays(g,161.37,945.78,-40.9,37.27,19.17,57.91,10,0xa69680,.88,.86);break;
  case 'B35976':
   bays(g,150.36,978.16,4.53,106.58,7.3,15.99,45,0x65574b,.71,.83);break;
  case 'B35763':
   bays(g,168.54,814.18,30.7,35.48,12.04,29.91,17,0xa7a7a1,.72,.88);
   break;
  case 'B35606':auditorium(g);break;
  case 'B35419':terminal(g);break;
 }
}
// Midpoints of the sloping lanes in survey models B35643 and B35500.
// Only fit the visible treads. Leave the landings and the route data intact.
const flights=[
 [128.775,653.435,2.62,128.41,649.06,5.24,16,1.99],
 [128.27,647.355,5.24,127.89,642.725,7.46,14,1.99],
 [176.615,497.915,5.02,172.115,499.505,7.67,16,1.92],
 [182.215,495.995,2.62,178.07,497.42,5.02,15,1.92]
];
function stairTreads(g){
 for(const [x,z,y,X,Z,Y,count,width] of flights){
  const dx=(X-x)/count,dz=(Z-z)/count,h=(Y-y)/count,l=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
  for(let i=0;i<count;i++){
   const floor=y+h*(i+1)+.008,ax=x+i*dx,az=z+i*dz;
   g.box(ax+dx/2,floor-h*.55,az+dz/2,l+.002,h*1.1,width,0xaca69f,21,angle);
   const fit=place(g,ax,floor,az,angle);
   fit('nosing5',i===0||i===count-1?0xbda574:0x938f87,21,.036,0,0,1,1,width);
   if(!compact)fit('trim5',0x514e47,PAINT,.086,-.005,0,.62,.56,width-.03);
  }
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
 const steps=new Batch();stairTreads(steps);
 const tread=steps.mesh(mat,scene,'Stone stair treads');
 tread.geometry.computeBoundingBox();details.push([tread,88]);
 const clock=new Batch();tower(clock);
 const mesh=clock.mesh(mat,scene,'Clock surrounds');
 mesh.geometry.computeBoundingBox();details.push([mesh,178]);
 return eye=>{
  for(const [obj,range] of details)obj.visible=obj.geometry.boundingBox.distanceToPoint(eye)<range*(quality.energy?.76:quality.tier===2?1.19:1);
 };
}
