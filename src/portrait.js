import {CatmullRomCurve3} from 'three';
import {Sculpt,v,tint,sin,cos,abs,PI,tau,pow,SKIN,HAIR,METAL,FACE,FRINGE} from './sculpt.js';
import {rng} from './kit.js';
import bobPortrait from './portrait.bin';

const skin=0xffd8c1,ear=0xeaa18b,gold=0xd79756;
const cocoa=0x55372f,ink=0x241f27,petal=0xffeee3;
const clamp=x=>Math.min(1,Math.max(x,0));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Signed distances in each portrait's levelled eye-line frame, before the
// character looks around. Positive y faces down on the design sheet.
function vertex(girl,x,y,z){
 return girl?v(.00134*x,-.00138*y,.00138*z):v(.00148*x,-.00151*y,.00149*z);
}
// From the level eye line to the chin, each cross section stores
// height, half-width, side depth and front depth in drawing coordinates.
// The cheek, mandibular angle and chin have separate profiles.
const softJaw=[
 [0,64.2,0,83],[12,63.1,0,83],[24,60.1,3,83],[38,55.1,10,82.8],
 [47,51.2,16,82.3],[54,47.4,21,81],[60,42.1,26,79],[66,35.9,31,76.6],
 [72,27.5,36,74.4],[78,17.38,42,72.1],[82,10.1,48,70.2],
 [84.4,4.9,54,67.2],[85.6,.01,60,60]
];
function sectionAt(profile,y){
 let i=1;
 while(i<profile.length-1&&y>profile[i][0])i++;
 const a=profile[i-1],b=profile[i],t=clamp((y-a[0])/(b[0]-a[0]));
 return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t);
}

function softFace(m){
 const profile=softJaw;
 const height=profile[profile.length-1][0];
 let y,w,sideZ,frontZ;
 m.grid(80,66,true,(u,t,i)=>{
  if(!i){
   // Add extra rings at the chin to round the tip without flattening the jaw.
   const h=1-2.14*t;
   y=height*(h>0?1-pow(1-h,1.36):h);
   [w,sideZ,frontZ]=sectionAt(profile,y);
   const brow=clamp((-h-.21)/.93);
   const dome=Math.sqrt(Math.max(.0001,1-brow*brow));
   w*=dome;frontZ*=dome;
  }
  const a=tau*(u-.5),x=w*sin(a),front=clamp(cos(a));
  let z=sideZ+(frontZ-sideZ)*cos(a)+front*(1-front)*.295*(frontZ-sideZ);
  if(front>0){
   const peak=(cx,cy,dx,dy)=>Math.exp(-(((abs(x)-cx)/dx)**2+((y-cy)/dy)**2));
   z+=2.35*peak(34,18,17,13)-1.98*peak(34,0,14,9);
   z+=7.4*peak(0,21,8,11)+4.2*peak(0,9,7,21);
   z+=1.95*peak(0,49,17,9)+1.25*peak(0,73,12,6);
  }
  return vertex(true,x,y,z);
 },(u,t)=>[1-.078*smooth((t-.55)*6)-.121*(1-smooth(t*5)),0,
   1-smooth((abs(u-.5)*tau-1.16)/.3)],FACE);
}

// Bob's neutral head, acetate frame and hinge pins share the animated mesh.
// Each part stores vertex and index counts, XYZ in 10 µm units, then indices.
function fittedFace(m,bare){
 const data=new Int16Array(bobPortrait.buffer,bobPortrait.byteOffset,bobPortrait.byteLength/2);
 let k=0;
 for(const kind of bare?[FACE]:[FACE,0,METAL]){
  const start=m.p.length/3,count=data[k++],indices=data[k++];
  for(let i=0;i<count;i++){
   const x=data[k++]/1e5,y=data[k++]/1e5,z=data[k++]/1e5;
   m.p.push(x,y,z);
   m.uvs.push(0,0,kind);
   if(kind===FACE){
    const h=-y/.00151,depth=z/.00149;
    // Fade the painted features before the temples wrap behind the ears.
    const jaw=.75*Math.max(0,h-20);
    const front=smooth(((depth-jaw)/(74-jaw)-.115)/.35);
    m.colors.push(1-.088*smooth((-h-16)/48)-.118*smooth((h-63)/22),1,front);
   }else m.colors.push(...tint(kind===METAL?0xb9b0a6:0x201b25,1));
  }
  for(let i=0;i<indices;i++)m.indices.push(start+data[k++]);
 }
}

export function face(m,girl,second=false){
 const offset=m.uvs.length;
 if(girl)softFace(m);else fittedFace(m,second);
 for(let k=offset;k<m.uvs.length&&m.uvs[k+2]===FACE;k+=3){
  m.uvs[k]=m.p[k]/(girl?.00134:.00148);
  const x=m.uvs[k],y=-m.p[k+1]/(girl?.00138:.00151);
  m.uvs[k+1]=Math.min(85,Math.max(-50,y));
  // Shape cheeks and jaw behind the level portrait UVs. Leave the nose,
  // mouth and the rim of the glasses registered to their original anchors.
  const jaw=smooth((y-20)/38)*(1-smooth((y-69)/18));
  const cheekbone=Math.exp(-(((abs(x)-37)/23)**2+((y-19)/15)**2));
  m.p[k]*=1-jaw*(girl?.037:.026)+cheekbone*.009;
  m.p[k+2]+=cheekbone*(girl?.0018:.0013);
  m.colors[k]*=1-.036*jaw*smooth((abs(x)-25)/19);
  if(second){
   // Change the jaw, nose and temples in geometry, keeping the texture
   // coordinates in the neutral, level eye frame.
   const cheek=smooth((y-7)/51);
   m.p[k]*=girl?1-.047*cheek:1-.042*cheek;
   m.p[k+1]*=girl?1.012:.974;
   m.p[k+2]+=(girl?-.002:.003)*Math.exp(-((x*x+(y-23)**2)/130))*m.colors[k+2];
   m.colors[k]-=.12*smooth((abs(x)-43)/21)+.12*smooth((-y-25)/29);
   continue;
  }
  // Soft contact shadows under the temples and the irregular hairline.
  const fringe=girl?Math.max(-48+.66*abs(x-5),-9-.055*(x+13)**2):
                    Math.max(-52+.72*Math.max(-x,0),-24-.085*(x+11)**2);
  const shade=.167*smooth((fringe-y+6)/16)+.08*smooth((abs(x)-(girl?47:42))/14);
  m.colors[k]-=shade*m.colors[k+2];
 }
 for(const d of [-1,1]){
  const x=girl?.085:.078;
  m.oval(d*x,-.032,.012,.017,.032,.018,skin,SKIN,-d*.42);
  m.oval(d*(x+.006),-.03,.026,.009,.017,.008,ear,SKIN,-d*.37);
  m.oval(d*(x+.004),-.033,.033,.006,.009,.002,0xc17b69,SKIN,-d*.36,10);
  m.line([[d*(x-.002),-.015,.03],[d*(x+.009),-.008,.027],[d*(x+.016),-.018,.024],
   [d*(x+.012),-.041,.027],[d*(x+.002),-.051,.026]],.0021,0xffdfc4,SKIN,15);
  m.line([[d*(x+.008),-.044,.033],[d*(x+.001),-.038,.036],[d*(x+.01),-.026,.036],[d*(x+.008),-.017,.033]],
   [.0014,.0031,.0017,.0008],0xffcbab,SKIN,9,6);
  if(girl&&!second){
   m.line([[d*.087,-.052,.033],[d*.087,-.079,.068]],.0016,gold,METAL);
   m.oval(d*.087,-.063,.053,.0038,.004,.004,0xffe7c4,METAL,0,9);
   flower(m,d*.087,-.082,.066,.0126);
  }
 }
}

function flower(m,x,y,z,size){
 for(let i=0;i<5;i++){
  const a=i*tau/5+.19;
  m.oval(x+sin(a)*size*.54,y+cos(a)*size*.54,z,size*.292,size*.56,size*.166,
   (u,t)=>tint(petal,.885+.115*t),0,-a,10);
  m.oval(x+sin(a)*size*.32,y+cos(a)*size*.32,z+size*.134,size*.12,size*.285,size*.055,0xe8a692,0,-a,8);
 }
 m.oval(x,y,z+size*.155,size*.217,size*.22,size*.17,gold,METAL,0,10);
}

// A lock starts inside its neighbours, widens over the arc, then tapers
// down to a point. Vary the parting and the shadows at the root.
export function lock(m,points,w,c,steps=14,flat=.55){
 const shade=(u,t)=>tint(c,(.83+.12*cos((u-.23)*tau)+.21*sin(t*PI))*(1-.115*t));
 m.line(points,[w*.25,w*.79,w,w*.83,w*.46,w*.018],shade,HAIR,steps,w<.008?5:8,flat);
}
// Each patch spans two curved, independently sculpted edges. Their z
// coordinates wrap from the fringe to the temples. A shallow ridge between
// them catches light. The uvs stay on the same strands as the head moves.
function hairPanel(m,girl,rows,ridge=4,steps=18,across=10){
 const rail=i=>new CatmullRomCurve3(rows.map(r=>v(r[i],r[i+1],r[i+2]))).getPoints(steps);
 const left=rail(0),right=rail(3),start=m.uvs.length;
 const uv=new Float32Array((steps+1)*(across+1)*2);
 m.grid(across,steps,false,(u,t,i,j)=>{
  const p=left[j].clone().lerp(right[j],u);
  const k=2*(i+(across+1)*j);
  uv[k]=((girl?192:576)+1.35*p.x)/768;
  uv[k+1]=(194+1.35*p.y)/640;
  p.z+=ridge*sin(PI*u)*pow(sin(PI*t),.54);
  // Return the tips towards the scalp as the lock passes the temple.
  const side=smooth((abs(p.x)-(girl?54:42))/(girl?51:59));
  p.z-=side*(girl?15:24)+smooth((p.z-76)/23)*(girl?5.6:11);
  const offset=(girl?.12:.139)*((girl?80:73)-p.z);
  return vertex(girl,p.x+offset,p.y,p.z);
 },(u,t)=>[.89+.142*sin(PI*u)+.043*cos(t*4),u,t],FRINGE);
 for(let i=0;i<uv.length/2;i++){
  m.uvs[start+i*3]=uv[i*2];m.uvs[start+i*3+1]=uv[i*2+1];
 }
}
function crown(m,girl,strand,rand){
 const shell=(a,t,r=1)=>{
  const back=smooth((1-cos(a)-.076)/1.58);
  const edge=(girl?.52:.527)-(girl?1.34:1.364)*back;
  const b=PI*.5-(PI*.5-edge)*t;
  const x=(girl?86:75)*sin(a)*cos(b)*r;
  const y=-20-(girl?105:85)*sin(b)*r;
  const z=(girl?98:88)*cos(a)*cos(b)*r-7;
  return vertex(girl,x,y,z);
 };
 m.grid(56,19,true,(u,t)=>shell(tau*u,t),(u,t)=>tint(girl?0x432c29:0x231e28,.95+.07*sin(87*u+6*t)),HAIR);
 const pt=(a,t,r)=>shell(a,t,r).toArray();
 const count=girl?22:29;
 for(let i=0;i<count;i++){
  const a=1.049+(tau-2.098)*i/(count-1);
  const sweep=(girl?.45:.72)*sin(a+.41);
  const shift=rand(-.124,.124),f=rand(.958,1.09);
  const tip=pt(a+shift,f,rand(1.02,1.09));
  tip[1]-=girl?.044:rand(.001,.015);
  if(!girl){
   tip[0]-=.012*cos(a*3.);
   tip[1]-=.012*pow(Math.max(0,-cos(a)),3);
  }
  lock(m,[pt(a+sweep,.05,1.001),pt(a+sweep*.6,.26,1.028),pt(a+sweep*.22,.62,1.04),pt(a,.84,1.02),tip],rand(.013,.021),strand(),13,.54);
  if(i%3===1)lock(m,[pt(a+.32,.2,1.039),pt(a+.13,.45,1.115),
   pt(a+.036,.74,1.09),pt(a-.11,.97,1.092)],.0048,strand(),13);
  if(!girl&&i%2===0)lock(m,[pt(a+.04,.2,1.03),pt(a+.12,.58,1.093),
   pt(a-.01,.78,1.103),pt(a-.145,.939,1.094),pt(a-.2,1.049,1.065)],.008,0x30242c,15);
 }
}
// Trace isolated hairs at the part, temples and tips, with a soft taper.
function wisps(m,girl,strokes){
 for(const [width,colour,...path] of strokes){
  m.line(path.map(p=>vertex(girl,...p).toArray()),
   [width*.08,width*.68,width,width*.48,width*.02],colour,HAIR,21,5,.68);
 }
}
function fringe(m,strand){
 const hair=(rows,r,n,a)=>hairPanel(m,true,rows,r,n,a);
 // The part rises on her right. Broad arcs sweep to the flower on
 // the other side. Shorter pieces end above each brow at different heights.
 hair([[0,-129,4,4,-129,7],[-48,-122,15,4,-112,54],[-86,-101,4,-25,-94,74],
   [-101,-70,5,-58,-55,79],[-108,-20,-6,-71,-21,69],[-85,20,-9,-81,20,41]],10,22,16);
 hair([[1,-129,7,4,-129,8],[7,-104,65,44,-114,16],[25,-77,88,68,-83,15],
   [49,-38,77,81,-43,12],[64,1,61,86,-5,12],[79,34,33,79,34,32]],9,22,15);
 hair([[6,-111,56,8,-110,55],[-29,-105,69,3,-88,81],[-48,-82,85,-11,-63,92],
  [-68,-50,82,-25,-35,94],[-80,-21,74,-50,-13,84],[-101,6,55,-99,6,56]],7,26,18);
 hair([[5,-107,61,8,-107,62],[-5,-93,84,25,-89,79],[-9,-62,95,29,-62,89],
  [-11,-32,97,23,-33,96],[-20,-10,95,-19,-10,96]],6,22,15);
 hair([[6,-106,67,7,-106,67],[9,-82,91,25,-76,92],[7,-52,99,21,-45,99],
  [-1,-24,100,12,-27,101],[-14,-8,98,-13,-8,99]],3,19,8);
 hair([[28,-74,88,30,-72,87],[27,-48,95,29,-46,96],[14,-18,94,18,-21,93],[6,-9,92,6.4,-9,92]],1.3);
 hair([[8,-107,63,9,-107,60],[31,-67,89,50,-79,74],[47,-31,86,69,-41,62],
   [61,-2,76,77,-13,55],[86,24,50,86,24,49]],5,24,12);
 hair([[-83,-66,51,-82,-68,60],[-101,-30,25,-69,-39,65],[-93,12,16,-76,5,61],
   [-79,46,27,-73,33,48],[-73,45,29,-72.5,45,29]],4);
 for(const d of [-1,1]){
  lock(m,[[d*.065,.125,.016],[d*.104,.087,.045],[d*.116,.014,.038],[d*.108,-.041,.014],[d*.099,-.079,.022]],.012,strand(),21);
  lock(m,[[d*.061,.106,.058],[d*.091,.066,.074],[d*.104,.022,.061],[d*.093,-.023,.058],[d*.074,-.044,.076]],.0036,0x794d40,20);
  lock(m,[[d*.063,.073,.069],[d*.091,.022,.069],[d*.105,-.046,.048],
   [d*.095,-.112,.054],[d*.114,-.153,.085]],.014,strand(),24);
  lock(m,[[d*.074,.059,.08],[d*.086,.008,.062],[d*.088,-.028,.04],
   [d*.079,-.052,.054],[d*.064,-.057,.064]],.0044,strand(),18);
  lock(m,[[d*.055,.134,.034],[d*.1,.076,.076],[d*.105,-.012,.03],[d*.094,-.048,.027],[d*.108,-.089,.051]],.009,strand(),20);
 }
 wisps(m,true,[
  [.0014,0x583531,[-3,-104,71],[-37,-94,85],[-52,-58,90],[-75,-28,84],[-99,-13,61]],
  [.0012,0x955f49,[-2,-98,81],[-29,-80,92],[-48,-49,92],[-63,-34,87]],
  [.00155,0x452a28,[6,-104,67],[14,-81,93],[12,-43,99],[-2,-15,95],[-10,-9,91]],
  [.0011,0x99664a,[5,-108,68],[17,-84,94],[19,-53,99],[15,-37,97]],
  [.00155,0x623d32,[9,-110,66],[37,-80,86],[48,-41,87],[63,-10,74],[82,27,50]],
  [.001,0x9c6546,[13,-112,67],[45,-89,81],[66,-56,76],[80,-24,52]],
  [.0018,0x6e4335,[-56,-58,88],[-78,-18,73],[-84,21,60],[-72,50,54],[-59,56,59]],
  [.0016,0x8e5d42,[-30,-107,60],[-71,-95,51],[-99,-53,41],[-114,8,27],[-107,40,13]],
  [.0015,0x935d43,[54,-83,56],[84,-53,40],[92,-6,36],[83,41,56],[68,55,57]]
 ]);
 lock(m,[[-.103,.09,.046],[-.117,.04,.065],[-.136,-.023,.079],[-.135,-.073,.067],[-.106,-.096,.038]],.0021,0x936551,23);
 lock(m,[[.071,.117,.061],[.111,.054,.061],[.122,-.021,.06],[.129,-.059,.049],[.109,-.087,.038]],.0024,0x916557,22);
}

function sweptHair(m,strand){
 const hair=(rows,r,n,a)=>hairPanel(m,false,rows,r,n,a);
 // Expose the right temple and keep the overhanging tips light.
 hair([[23,-85,49,25,-87,49],[-4,-109,25,-3,-79,73],[-41,-99,20,-33,-60,77],
  [-78,-82,0,-48,-32,74],[-96,-46,0,-55,-14,64],[-81,4,6,-57,17,36]],8,25,16);
 hair([[21,-85,58,21,-86,55],[29,-61,76,48,-86,40],[41,-43,72,63,-61,31],
  [46,-14,64,68,-29,22],[49,10,52,60,3,14],[49,19,41,50,18,37]],7,22,14);
 hair([[20,-87,53,21,-88,53],[3,-101,50,13,-66,79],[-26,-98,58,-17,-44,85],[-52,-84,65,-45,-27,82],
   [-78,-59,50,-61,-13,52],[-89,-22,41,-79,-17,48],[-95,-6,37,-96,-5.9,37]],8,22,15);
 hair([[19,-88,61,21,-88,62],[3,-105,43,-9,-78,83],[-47,-95,54,-37,-65,83],[-70,-87,48,-60,-63,76],
  [-87,-65,46,-80,-54,56],[-99,-59,41,-99,-58,41]],7);
 hair([[19,-86,59,21,-85,59],[4,-111,25,-4,-91,69],[-31,-105,43,-37,-80,79],
   [-63,-92,49,-68,-80,66],[-91,-86,49,-91,-85,49]],4);
 hair([[19,-88,65,21,-87,65],[0,-92,78,20,-54,78],[-23,-69,94,-5,-53,88],
  [-50,-46,87,-38,-25,90],[-74,-38,77,-75,-27,74],[-102,-31,48,-102,-31.1,48]],5,25,12);
 hair([[23,-77,76,22,-79,78],[-6,-80,89,4,-57,94],[-27,-61,92,-15,-44,94],
   [-41,-41,94,-35,-22,89],[-52,-7,81,-50,-8,80]],3);
 hair([[9,-75,85,10,-75,85],[-14,-57,94,-4,-47,96],[-20,-33,94,-12,-37,95],
   [-25,-13,82,-24,-14,82]],3);
 hair([[5,-72,84,6,-73,85],[-13,-53,97,-6,-48,96],[-12,-32,97,-9,-31,97],
   [-9,-20,91,-8.4,-20,92]],1.8);
 hair([[19,-86,64,22,-88,64],[31,-59,80,46,-75,62],[47,-45,80,63,-60,52],[58,-27,67,65,-37,55],
   [74,-26,48,74,-26,48]],5);
 hair([[24,-87,61,25,-87,62],[30,-72,75,45,-78,64],[51,-58,77,65,-64,50],[69,-49,52,69,-49,51]],4);
 hair([[21,-82,63,21,-83,64],[12,-71,84,35,-77,73],[.5,-63,87,41,-65,77],
   [-5,-56,83,23,-51,80],[-1,-54,82,6,-53,83]],2.5,17,10);
 hair([[13,-95,48,14,-94,48],[28,-93,59,42,-92,40],[39,-79,75,60,-75,44],
   [52,-57,67,68,-44,22],[69,-34,39,69,-33,39]],4);
 hair([[-39,-97,40,-40,-97,39],[-75,-79,39,-57,-65,72],
   [-92,-41,22,-59,-39,69],[-86,-10,16,-63,-11,53],[-72,13,17,-71,13,17]],4);
 // At the part the short strands curl back and break up the hairline.
 hair([[20,-80,72,21,-81,73],[-8,-88,77,23,-65,78],[-15,-59,85,6,-67,86],
  [-13,-36,88,-7,-41,84],[.8,-23,84,1,-23,84]],2.1);
 hair([[15,-84,71,19,-83,71],[26,-61,82,46,-62,73],[37,-42,74,48,-38,75],
  [43,-17,64,52,-22,63],[46,1,56,46,1,56]],2.4);
 wisps(m,false,[
  [.0016,0x564142,[21,-87,62],[12,-104,42],[-12,-114,20],[-39,-107,17],[-56,-99,35]],
  [.0023,0x342931,[15,-82,72],[5,-95,69],[-16,-90,80],[-43,-71,88],[-67,-72,74]],
  [.00115,0x64504a,[14,-84,76],[-5,-86,83],[-31,-67,88],[-59,-54,86],[-74,-58,66]],
  [.0019,0x382937,[17,-85,73],[5,-79,86],[-13,-55,92],[-34,-41,90],[-61,-28,80],[-76,-31,72]],
  [.0018,0x4a3436,[7,-78,81],[-9,-57,89],[-8,-35,88],[-1,-19,78]],
  [.00175,0x473338,[8,-76,84],[-13,-51,91],[-28,-28,86],[-44,-13,77]],
  [.00145,0x544041,[15,-75,63],[35,-92,36],[56,-84,26],[66,-68,22]],
  [.00145,0x4d3c43,[21,-78,63],[38,-71,81],[62,-52,62],[72,-26,42]],
  [.0019,0x392d34,[-33,-89,65],[-55,-78,75],[-76,-64,53],[-90,-58,43],[-98,-57,41]]
 ]);
 const edge=(path,r,c)=>lock(m,path.map(p=>vertex(false,...p).toArray()),r,c,19,.58);
 edge([[17,-89,52],[-3,-98,75],[-34,-93,87],[-66,-83,81],[-81,-86,38]],.0021,0x59443e);
 edge([[22,-89,50],[.1,-105,50],[-33,-104,45],[-59,-91,51]],.0035,0x4e3f43);
 edge([[31,-77,65],[54,-67,57],[72,-55,37],[77,-29,24]],.003,0x574249);
 edge([[-12,-73,84],[-36,-55,85],[-61,-40,78],[-79,-42,54]],.002,0x604a48);
 edge([[-12,-77,87],[-28,-49,95],[-41,-30,92],[-55,-11,77]],.004,0x302329);
 edge([[17,-87,57],[-3,-83,82],[-12,-57,84],[-11,-33,79],[-3,-21,79]],.0027,0x473439);
 edge([[19,-90,58],[-2,-102,54],[-43,-95,47],[-79,-76,25],[-85,-70,14]],.0034,0x453635);
 edge([[6,-74,82],[-14,-65,85],[-25,-41,85],[-37,-22,76],[-49,-9,67]],.0045,0x413139);
 for(const d of [-1,1]){
  edge([[18*d,-90,42],[61*d,-64,44],[71*d,-32,32],[67*d,-5,12],[65*d,7,3]],.012,strand());
  edge([[42*d,-74,48],[62*d,-54,52],[72*d,-24,31],[63*d,-2,19],[55*d,17,18]],.008,strand());
  edge([[40*d,-82,48],[58*d,-59,61],[66*d,-27,55],[53*d,8,43],[51*d,23,41]],.0095,strand());
  edge([[54*d,-65,29],[66*d,-32,39],[68*d,-4,32],[66*d,8,26]],.0085,strand());
  edge([[61*d,-52,49],[64*d,-24,42],[54*d,3,37],[51*d,24,32]],.009,strand());
  edge([[59*d,-56,56],[68*d,-35,39],[72*d,-8,21],[80*d,4,1]],.004,strand());
 }
}
function ribbon(m,strand){
 const center=-.063;
 m.oval(center,.14,-.097,.078,.072,.075,0x50342d,HAIR,.49,22);
 for(let i=0;i<10;i++){
  const a=i*tau/10;
  lock(m,[[center,.105,-.057],[center+.072*cos(a),.14+.065*sin(a),-.11],
   [center+.058*cos(a-.47),.14+.055*sin(a-.47),-.158],
   [center+.025*cos(a-1.7),.12+.022*sin(a-1.7),-.185],[center,.11,-.17]],.022,strand(),14,.69);
 }
 // The silk is folded back into two loops and caught in a central knot.
 const rose=0xb9687a;
 const seam=(path,u0,u1,t)=>{
  const pts=Array.from({length:13},(_,j)=>path(u0+(u1-u0)*j/12,t).toArray());
  m.line(pts,.00094,0xedb0a3,0,12,4);
 };
 for(const d of [-1,1]){
  const loop=(u,t)=>{
   const l=sin(u*PI),crease=sin(u*tau),p=t-.5;
   return v(center-.022+d*(.004+.093*l+.008*p*crease),
    .084+.009*l+.011*crease+p*(.022+.044*l)+.004*cos(t*tau)*l,
    -.178-.021*crease-.017*l+.009*sin(t*tau)*l-.006*cos(2*t*tau)*(1-l));
  };
  m.grid(24,10,false,loop,(u,t)=>tint(rose,.89+.19*sin(u*tau)+.13*cos(t*tau-.8)));
  const tail=(u,t)=>{
   const p=t-.5,l=sin(4.5*u-.6);
   return v(center-.022+d*(.011+.039*l+.059*u)+(.027+.013*u)*p,
    .083-u*(d>0?.155:.175)-.018*abs(2*p)*u**6+.014*d*p*sin(5*u),
    -.19-(d>0?.09:.05)*smooth(u*1.4)-.011*sin(6*u)-.007*l*d+.023*p*sin(5*u)+.004*cos(8*t));
  };
  m.grid(26,8,false,tail,(u,t)=>tint(rose,.96+.145*sin(6*u)+.099*cos(8*t)));
  for(const t of [.05,.95]){
   seam(loop,.03,.97,t);
   seam(tail,.04,.996,t);
  }
 }
 m.oval(center-.022,.084,-.193,.021,.019,.016,0xce7687,0,-.23);
 m.oval(center-.022,.085,-.208,.009,.009,.006,0xffd097,METAL);
}

function curlsMesh(parent,mat,strand,rand){
 const m=new Sculpt();
 // Soft underlayer behind the overlapping locks, including during a glance.
 m.loft([[-.29,.013,.009,-.146],[-.231,.061,.017,-.144],[-.184,.086,.019,-.128],
  [-.063,.078,.013,-.091],[.02,.053,.014,-.081]],0x412b2b,HAIR,30);
 // Vary the bends as well as the length so the ends fan out over the back.
 for(let i=-8;i<=8;i++){
  const f=i/8,x=.128*sin(f*1.38),edge=abs(f);
  // Stagger the crests and tips across the back so that the locks
  // follow a common wave while still leaving some space at the ends.
  const angle=1.79*f+rand(-.83,.83),depth=rand(.004,.039);
  const end=rand(-.441,-.356)+.084*edge,z=-.151-depth+.051*edge;
  const path=[[x*.59,.077,-.085],[x*.85,-.004,-.117+.033*edge]];
  for(let j=0;j<7;j++){
   const t=j/6,s=angle+t*6.96;
   path.push([x*(1-.18*t*t)+(.01+.023*t)*sin(s)-.023*t,
    -.085+t*(end+.085),z-.014*t-.012*cos(s)-.023*t*t]);
  }
  const shade=strand();
  lock(m,path,rand(.019,.029),shade,24,.7);
  if(i%2===0){
   const thin=path.map(([a,b,c],j)=>[a+.011*sin(j*1.23+angle),b-.008,c-.021]);
   lock(m,thin,.0042,edge>.66?0x6b473a:0x825746,27);
  }
 }
 for(const d of [-1,1]){
  const end=d<0?-.355:-.215;
  for(let j=0;j<3;j++){
   const f=j*.011,x=d*(.13+f);
   const path=[[x*.65,.055,-.022],[x*.87,-.021,-.042],[x*.82,-.096,.01],
    [x*.91,-.142,d<0?.088-f:.047-f],[x*.72,-.187,d<0?.137-f*.65:.075-f]];
   if(d<0)path.push([x*.63,-.225,.165-f],[x*.75,-.264+f,.184-f],
    [x*.65,end+.068+f,.175-f],[x*.48,end+.044+f,.164-f],[x*.305,end+.053+f,.158-f],[x*(.285+j*.075),end+.078+f*.37,.145-f]);
   else path.push([x*.7,-.199,.072-f],[x*.78,end+f,.044-f],[x*.94,end+.013+f,.028-f]);
   lock(m,path,d<0?(j===0?.018:.014):(j===0?.013:.008),strand(),24,.66);
   if(d<0&&j===0)lock(m,path.map(([x,y,z],i)=>[x-.011*sin(2*i),y+.009,z+.014]),.0024,0x704a3b,29);
  }
  if(d<0)lock(m,[[-.122,-.088,.031],[-.126,-.161,.132],[-.071,-.207,.166],
   [-.06,-.278,.171],[-.039,-.298,.163],[-.026,-.277,.155]],.007,0x624438,23);
  if(d<0)lock(m,[[d*.097,.01,-.043],[d*.108,-.082,.005],[d*.098,-.156,.126],
   [d*.08,-.208,.15],[d*.109,-.253,.171],[d*.081,-.305,.148]],.007,0x755046,21);
  lock(m,[[d*.078,.037,-.068],[d*.129,-.031,-.037],[d*.15,-.121,-.078],
   [d*.125,-.202,-.133],[d*.155,-.283,-.16],[d*.122,-.346,-.207]],.013,strand(),21);
 }
 return m.attach(parent,mat);
}

// The short temple locks lie beside the cheek. Offset their thin upper
// edges so they catch a separate highlight when the couple turns.
export function hairEdges(m,girl,strand){
 for(const d of [-1,1])for(let i=0;i<3;i++){
  const x=.099+i*.004,z=.054-i*.011;
  const clump=[[d*(x-.036),.115,z+.04],[d*(x-.009),.074,z+.026],
    [d*x,.023,z],[d*(x-.003),-.012,z-.006],
    [d*(x-.014),girl?-.058-i*.009:-.037-i*.006,z-.018]];
  lock(m,clump,.0068-.0014*i,strand(),11,.58);
  if(i===0)m.line(clump.map(([a,b,c])=>[a+d*.001,b,c+.0032]),[.0002,.0011,.00085,.00055,.0001],girl?0x896050:0x584542,HAIR,10,4,.5);
 }
}
export function portrait(parent,mat,girl){
 const m=new Sculpt(),rand=rng(girl?794:145);
 const tones=girl?[0x452e2e,0x583b34,0x66443a,0x432d2c,cocoa,0x624138]:
                  [0x282430,0x373035,0x201c26,0x322b33,0x40353c,ink];
 const strand=()=>tones[Math.floor(rand()*tones.length)];
 face(m,girl);
 crown(m,girl,strand,rand);
 if(girl){
  fringe(m,strand);
  flower(m,-.095,.088,.096,.023);
  ribbon(m,strand);
 }else sweptHair(m,strand);
 hairEdges(m,girl,strand);
 const head=m.attach(parent,mat);
 // The two drawings have different head-to-height ratios. Keep the
 // longer locks in shoulder space even when the crown is scaled down.
 if(girl)head.scale.set(.849,.844,.846);
 else head.scale.set(.818,.823,.822);
 const curls=girl?curlsMesh(head,mat,strand,rand):null;
 if(curls)curls.scale.set(1.063,1.119,1.16);
 return {head,curls};
}
