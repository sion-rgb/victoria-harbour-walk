import {CatmullRomCurve3} from 'three';
import {Sculpt,v,tint,sin,cos,abs,PI,tau,pow,SKIN,HAIR,METAL,FACE,FRINGE} from './sculpt.js';
import {rng} from './kit.js';

const skin=0xffd8c1,ear=0xeaa18b,gold=0xd79756;
const cocoa=0x55372f,ink=0x241f27,petal=0xffeee3;
const clamp=x=>Math.min(1,Math.max(x,0));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Signed distances in each portrait's levelled eye-line frame, before the
// character looks around. Positive y faces down on the design sheet.
function vertex(girl,x,y,z){
 return girl?v(.00134*x,-.00138*y,.00138*z):v(.00148*x,-.00151*y,.00149*z);
}
function face(m,girl){
 const w=girl?64.2:55.5,height=girl?85.4:86.6,depth=girl?83:74;
 const offset=m.uvs.length;
 m.grid(88,62,true,(u,t)=>{
  const a=tau*(u-.5),h=1-t*2.14,y=h*height;
  const jaw=clamp((h-.134)/.866),brow=clamp((-h-.21)/.93);
  const radius=pow(Math.max(.0001,1-pow(jaw,girl?1.67:2.07)),girl?.745:.596)*
    Math.sqrt(Math.max(.0001,1-brow*brow));
  const x=w*radius*sin(a),front=clamp(cos(a));
  const projection=girl?52:49;
  let z=(projection*pow(jaw,1.7))+(depth*radius+.2)*cos(a)+front*(1-front)*21;
  if(front>0){
   const peak=(cx,cy,dx,dy)=>Math.exp(-(((abs(x)-cx)/dx)**2+((y-cy)/dy)**2));
   z+=2.35*peak(34,18,17,13)-1.98*peak(girl?34:25,0,14,9);
   z+=(girl?7.4:10.6)*peak(0,girl?21:29,8,11)+4.2*peak(0,9,7,21);
   z+=2.3*peak(0,49,17,10);
  }
  return vertex(girl,x,y,z);
 },(u,t)=>[1-.078*smooth((t-.55)*6)-.121*(1-smooth(t*7)),girl?0:1,
   1-smooth((abs(u-.5)*tau-1.07)/.395)],FACE);
 for(let k=offset;k<m.uvs.length;k+=3){
  m.uvs[k]=m.p[k]/(girl?.00134:.00148);
  m.uvs[k+1]=Math.min(85,Math.max(-50,-m.p[k+1]/(girl?.00138:.00151)));
 }
 for(const d of [-1,1]){
  const x=girl?.086:.081;
  m.oval(d*x,-.031,.002,.015,.03,.017,skin,SKIN,-d*.29);
  m.oval(d*(x+.008),-.03,.017,.008,.017,.008,ear,SKIN);
  m.line([[d*(x-.001),-.008,.02],[d*(x+.012),-.014,.021],[d*(x+.01),-.035,.022]],.002,0xffdcc2,SKIN,10);
  if(girl){
   m.line([[d*.087,-.052,.021],[d*.088,-.079,.049]],.0016,gold,METAL);
   m.oval(d*.088,-.063,.036,.0038,.004,.004,0xffe7c4,METAL);
   flower(m,d*.089,-.082,.048,.0121);
  }
 }
 if(!girl)spectacles(m);
}

function spectacles(m){
 // The bridge, lenses and arms follow the eye sockets independently of
 // the eye texture. Lower the lens centres a little below the pupils.
 const frame=0x1d1922;
 for(const d of [-1,1]){
  const pts=[[5,-2.2,85],[10,-6,84.5],[25,-8,83.7],[39,-6,77],[45,-3,73],
   [44,4.8,72],[41,15.1,72],[35,18,74],[23,18.9,80],[12,17,83],[8,14,84],[5,-2.2,85]];
  m.line(pts.map(([x,y,z])=>vertex(false,d*x,y-.45,z).toArray()),
    [.0023,.00256,.00253,.00191,.00152,.00135,.00161,.00248],frame,0,42,8);
  m.line([[d*.066,.004,.109],[d*.077,.004,.086],[d*.088,.001,.031],
   [d*.09,-.004,-.008],[d*.089,-.023,-.025]],[.0038,.0034,.0021,.0023],frame,0,14);
  m.oval(.066*d,.004,.11,.0022,.00155,.0015,0xb1a89e,METAL,0,9);
 }
 m.line([[-.009,.002,.126],[0,.0045,.129],[.009,.002,.126]],.0031,frame,0,8);
}
function flower(m,x,y,z,size){
 for(let i=0;i<5;i++){
  const a=i*tau/5+.19;
  m.oval(x+sin(a)*size*.54,y+cos(a)*size*.54,z,size*.292,size*.56,size*.166,
   (u,t)=>tint(petal,.885+.115*t),0,-a,12);
  m.oval(x+sin(a)*size*.32,y+cos(a)*size*.32,z+size*.134,size*.12,size*.285,size*.055,0xe8a692,0,-a,8);
 }
 m.oval(x,y,z+size*.155,size*.217,size*.22,size*.17,gold,METAL,0,10);
}

// A lock starts inside its neighbours, widens over the arc, then tapers
// down to a point. Vary the parting and the shadows at the root.
function lock(m,points,w,c,steps=14,flat=.55){
 const shade=(u,t)=>tint(c,(.83+.12*cos((u-.23)*tau)+.21*sin(t*PI))*(1-.115*t));
 m.line(points,[w*.25,w*.79,w,w*.83,w*.46,w*.018],shade,HAIR,steps,8,flat);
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
 },(u,t)=>tint(0xffffff,.947+.084*sin(PI*u)+.029*cos(t*4)),FRINGE);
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
 m.grid(64,22,true,(u,t)=>shell(tau*u,t),(u,t)=>tint(girl?0x432c29:0x231e28,.95+.07*sin(87*u+6*t)),HAIR);
 const pt=(a,t,r)=>shell(a,t,r).toArray();
 const count=girl?22:29;
 for(let i=0;i<count;i++){
  const a=1.049+(tau-2.098)*i/(count-1);
  const sweep=(girl?.45:.72)*sin(a+.41);
  const shift=rand(-.124,.124),f=rand(.958,1.09);
  const tip=pt(a+shift,f,rand(1.02,1.09));
  tip[1]-=girl?.044:rand(.002,.021);
  lock(m,[pt(a+sweep,.05,1.001),pt(a+sweep*.6,.26,1.028),pt(a+sweep*.22,.62,1.04),pt(a,.84,1.02),tip],rand(.013,.021),strand(),13,.54);
  if(i%3===1)lock(m,[pt(a+.32,.2,1.039),pt(a+.13,.45,1.115),
   pt(a+.036,.74,1.09),pt(a-.11,.97,1.092)],.0048,strand(),13);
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
  [-68,-50,82,-25,-35,94],[-80,-21,74,-50,-11,84],[-101,8,55,-99,7,56]],7,26,18);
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
   [d*.078,-.059,.054],[d*.06,-.07,.064]],.0044,strand(),18);
  lock(m,[[d*.055,.134,.034],[d*.1,.076,.076],[d*.105,-.012,.03],[d*.094,-.048,.027],[d*.108,-.089,.051]],.009,strand(),20);
 }
 lock(m,[[-.103,.09,.046],[-.117,.04,.065],[-.147,-.023,.079],[-.151,-.079,.067],[-.122,-.091,.046]],.003,0xb6896b,23);
 lock(m,[[.071,.117,.061],[.111,.054,.061],[.126,-.021,.06],[.134,-.059,.049],[.11,-.093,.038]],.0028,0x916557,22);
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
 const edge=(path,r,c)=>lock(m,path.map(p=>vertex(false,...p).toArray()),r,c,19,.58);
 edge([[17,-89,52],[-3,-98,75],[-34,-93,87],[-66,-83,81],[-81,-86,38]],.0021,0x59443e);
 edge([[22,-89,50],[.1,-105,50],[-33,-107,54],[-60,-95,60]],.0035,0x4e3f43);
 edge([[31,-77,65],[54,-67,57],[72,-55,37],[77,-29,24]],.003,0x574249);
 edge([[-12,-73,90],[-36,-55,95],[-64,-40,88],[-87,-45,43]],.002,0x604a48);
 edge([[-12,-77,87],[-28,-49,95],[-41,-30,92],[-56,-12,81]],.004,0x302329);
 edge([[17,-87,57],[-3,-83,82],[-12,-57,84],[-11,-33,79],[-3,-21,79]],.0027,0x473439);
 edge([[19,-90,58],[-2,-102,54],[-43,-95,47],[-79,-76,25],[-85,-70,14]],.0034,0x453635);
 edge([[6,-74,82],[-14,-65,85],[-25,-41,85],[-37,-22,76],[-49,-9,67]],.0045,0x413139);
 for(const d of [-1,1]){
  edge([[18*d,-90,42],[61*d,-64,44],[71*d,-32,32],[67*d,-5,12],[62*d,13,3]],.012,strand());
  edge([[42*d,-74,48],[62*d,-54,52],[72*d,-24,31],[63*d,-2,19],[55*d,17,18]],.008,strand());
  edge([[40*d,-82,48],[58*d,-59,61],[66*d,-27,55],[53*d,8,43],[51*d,23,41]],.0095,strand());
  edge([[54*d,-65,29],[66*d,-32,39],[68*d,-4,32],[66*d,8,26]],.0085,strand());
  edge([[61*d,-52,49],[68*d,-24,37],[59*d,2,31],[56*d,27,25]],.012,strand());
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
 const rose=0xc27282;
 for(const d of [-1,1]){
  const loop=(u,t)=>{
   const l=Math.sin(u*PI),h=(t-.5)*(.033+.043*l);
   return v(center-.034+d*(.005+.082*l),.084+.014*l+.01*sin(u*tau)+h,
    -.168-.026*sin(u*tau)-.013*l+.009*cos(t*tau)*l);
  };
  m.grid(21,7,false,loop,(u,t)=>tint(rose,.92+.15*cos(u*tau)+.105*cos(t*tau)));
  const tail=(u,t)=>{
   const x=d*(.057+.019*sin(4.5*u-.65)+.04*u)+.037*(t-.5);
   return v(center-.034+x,.081-u*(d>0?.185:.173)+.016*abs(2*t-1)*u,
    -.188+.013*cos(6*u)-.015*sin(4*u)*d+.018*(t-.5)*sin(6*u));
  };
  m.grid(18,5,false,tail,(u,t)=>tint(rose,.97+.16*sin(6*u)+.063*cos(8*t)));
 }
 m.oval(center-.034,.084,-.186,.022,.019,.018,0xd89098,0,-.23);
 m.oval(center-.034,.085,-.202,.01,.011,.007,0xffdbab,METAL);
}

function curlsMesh(parent,mat,strand,rand){
 const m=new Sculpt();
 // Soft underlayer behind the overlapping locks, including during a glance.
 m.loft([[-.346,.018,.009,-.134],[-.289,.071,.019,-.129],[-.184,.086,.019,-.114],
  [-.063,.078,.013,-.091],[.02,.053,.014,-.081]],0x412b2b,HAIR,30);
 // Vary the bends as well as the length so the ends fan out over the back.
 for(let i=-8;i<=8;i++){
  const f=i/8,x=.129*sin(f*1.38),edge=abs(f);
  const offset=rand(-.016,.016),sweep=rand(-.031,.032);
  const y=rand(-.469,-.408)+edge*.092,z=-.166+.052*edge;
  const path=[[x*.57,.077,-.085],[x*.83,.01,-.117+.033*edge],
   [x+offset,-.115,z+.029],[x+sweep,-.198,z-.013],[x-sweep*.73,-.29+.034*edge,z-.035+offset],
   [x+offset*.6,y+.046,z-.028],[x+sweep*1.41-.01,y,z+.008]];
  lock(m,path,rand(.024,.035),strand(),24,.68);
  if(i%3===0){
   const thin=path.map(([a,b,c],j)=>[a+.012*sin(j*1.4),b-.009,c-.019]);
   lock(m,thin,.006,0x764d3f,22);
  }
 }
 for(const d of [-1,1]){
  const end=d<0?-.355:-.215;
  for(let j=0;j<3;j++){
   const f=j*.011,x=d*(.13+f);
   const path=[[x*.65,.055,-.022],[x*.87,-.021,-.042],[x*.82,-.096,.01],
    [x*.91,-.142,d<0?.088-f:.047-f],[x*.72,-.187,d<0?.137-f*.65:.075-f]];
   if(d<0)path.push([x*.63,-.225,.165-f],[x*.75,-.264+f,.184-f],
    [x*.65,end+.068+f,.175-f],[x*.489,end+.042+f,.164-f],[x*.284,end+.05+f,.158-f]);
   else path.push([x*.69,-.202,.075-f],[x*.82,end+f,.04-f]);
   lock(m,path,d<0?(j===0?.018:.014):(j===0?.013:.008),strand(),24,.66);
   if(d<0&&j===0)lock(m,path.map(([x,y,z],i)=>[x-.011*sin(2*i),y+.009,z+.014]),.0024,0x704a3b,29);
  }
  if(d<0)lock(m,[[-.122,-.088,.031],[-.126,-.161,.132],[-.069,-.223,.177],
   [-.065,-.293,.182],[-.034,-.314,.16],[-.033,-.272,.149]],.007,0x624438,23);
  if(d<0)lock(m,[[d*.097,.01,-.043],[d*.108,-.082,.005],[d*.098,-.156,.126],
   [d*.08,-.208,.15],[d*.109,-.253,.171],[d*.081,-.305,.148]],.007,0x755046,21);
  lock(m,[[d*.078,.037,-.068],[d*.129,-.031,-.037],[d*.15,-.121,-.078],
   [d*.125,-.202,-.133],[d*.155,-.283,-.16],[d*.122,-.346,-.207]],.013,strand(),21);
 }
 return m.attach(parent,mat);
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
 const head=m.attach(parent,mat);
 // The two drawings have different head-to-height ratios. Keep the
 // longer locks in shoulder space even when the crown is scaled down.
 if(girl)head.scale.set(.851,.826,.827);
 else head.scale.set(.782,.768,.782);
 const curls=girl?curlsMesh(head,mat,strand,rand):null;
 if(curls)curls.scale.set(1.08,1.16,1.157);
 return {head,curls};
}
