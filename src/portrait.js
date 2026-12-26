import {Sculpt,v,tint,sin,cos,abs,PI,tau,pow,SKIN,HAIR,METAL,FACE} from './sculpt.js';
import {rng} from './kit.js';

const skin=0xffd8c1,ear=0xeaa18b,gold=0xd79756;
const cocoa=0x55372f,ink=0x241f27,petal=0xffeee3;
const clamp=x=>Math.min(1,Math.max(x,0));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// The two halves of the face atlas share this curved patch.
// Coordinates wrap around the cheekbones, a shaped bridge and a tapered jaw.
function face(m,girl){
 const height=girl?.119:.126,w=girl?.093:.091;
 const angle=1.29;
 function surface(a,t){
  const h=1-1.61*t,n=clamp((h-.24)/.76);
  const f=Math.sqrt(Math.max(.00002,1-pow(n,1.26)));
  const x=w*f*sin(a),y=-height*h;
  const chin=.06*pow(n,2);
  let z=.006+chin+(.102*f+.007)*cos(a);
  if(abs(a)<.8){
   const nose=Math.exp(-x*x/.000137)*Math.exp(-((h-.31)**2)/.065);
   z+=.015*nose+.003*Math.exp(-x*x/.00068-((h-.60)**2)/.017);
  }
  return v(x,y,z);
 }
 // Store the blend weight and atlas row in the face vertices.
 m.grid(56,42,false,(u,t)=>surface(angle*(2*u-1),t),(u,t)=>{
  const edge=(girl?.40:.37)-.16*clamp((.46-t)*4);
  const weight=smooth(Math.min((edge-abs(u-.5))*13,t*9,(1-t)*7));
  return [weight,girl?0:1,0];
 },FACE);
 m.grid(24,32,false,(u,t)=>surface(angle+(tau-2*angle)*u,t),skin,SKIN);
 for(const d of [-1,1]){
  m.oval(d*.092,-.023,-.003,.016,.029,.017,skin,SKIN,-d*.24);
  m.oval(d*.099,-.023,.008,.009,.016,.008,ear,SKIN);
  if(girl){
   m.line([[d*.094,-.04,.004],[d*.096,-.069,.009]],.0018,gold,METAL);
   flower(m,d*.096,-.065,.01,.012);
  }else{
   // The bridge and side pieces meet the printed front rims on the face.
   m.line([[d*.082,-.001,.06],[d*.094,.001,.023],[d*.101,.002,-.009],[d*.098,-.009,-.023]],.0031,0x1b171e,METAL);
   m.oval(d*.087,-.002,.052,.003,.002,.004,0xc59f80,METAL);
  }
 }
}
function flower(m,x,y,z,size){
 for(let i=0;i<5;i++){
  const a=i*tau/5+.19;
  m.oval(x+sin(a)*size*.52,y+cos(a)*size*.52,z,size*.235,size*.52,size*.17,i%2?petal:0xffd5c6,0,-a,10);
 }
 m.oval(x,y,z+size*.14,size*.22,size*.22,size*.19,gold,METAL,0,10);
}
function lock(m,pts,w,c,detail=1){
 m.line(pts,[w*.44,w,w*.91,w*.56,w*.023],(u,t)=>tint(c,(.84+.15*cos((u-.2)*tau)+.18*sin(t*PI))*(1-.12*t)),HAIR,detail?14:10,detail?9:6,.53);
}
function hair(m,girl){
 const rand=rng(girl?794:145),col=girl?cocoa:ink;
 const strand=()=>girl?[0x483029,0x5a3a32,0x68463b,0x392526,0x604039][Math.floor(rand()*5)]:
  [0x28232a,0x393136,0x1c1922,0x322a30,0x42343a][Math.floor(rand()*5)];
 function shell(a,b,r=1){
  const k=1-cos(a);
  const edge=(girl?.31:.565)-(girl?1.53:1.71)*smooth((k-.08)/1.61)+.04*sin(9*a);
  const t=(1-b)*.002+b;
  const lat=PI*.5-(PI*.5-edge)*t;
  const f=1+(.012*sin(a*11+2*b)+.013*cos(a*7-2*b))*b;
  return v(sin(a)*cos(lat)*.112*f*r,.037+sin(lat)*.124*r,cos(a)*cos(lat)*.129*r-.008);
 }
 m.grid(72,26,true,(u,b)=>shell(tau*u,b),(u,t)=>tint(col,.95+.09*sin(103*u+8*t)+.03*cos(206*u)),HAIR);
 const point=(a,b,r)=>shell(a,b,r).toArray();
 const n=girl?31:34;
 for(let i=0;i<n;i++){
  const a=tau*(i+.17)/n;
  const front=cos(a)>.57;
  const end=front?rand(.77,.9):rand(.99,1.11);
  const sweep=girl?.24:.56;
  const p=point(a+.014,end,rand(1.02,1.12));
  if(!front){p[1]-=girl?.05:rand(.02,.045);p[0]+=rand(-.012,.013)}
  if(!girl&&front)continue;
  lock(m,[point(a+sweep,.12,1.02),point(a+sweep*.57,.37,1.055),point(a+.11,.67,1.085),point(a+.042,.91,1.068),p],rand(.02,.033),strand(),0);
 }
 if(girl){
  // Offset bun, curls, ribbon and a white blossom on the right temple.
  m.oval(-.037,.118,-.109,.079,.075,.071,0x51352d,HAIR,.54,24);
  for(let i=0;i<10;i++){
   const a=i*tau/10;
   lock(m,[[-.034,.10,-.072],[-.037+.06*cos(a),.11+.057*sin(a),-.112],
     [-.037+.056*cos(a-.65),.117+.047*sin(a-.65),-.158],[-.04,.115,-.17]],.018,strand());
  }
  for(let i=-5;i<=5;i++){
   const x=i*.019;
   lock(m,[[x*.23,.154,.014],[x*.82,.115,.094],[x-.002,.06,.124-abs(x)*.51],
    [x-.012,.031+abs(x)*.23,.123-abs(x)*.40],[x-.029,.019+abs(x)*.31,.116-abs(x)*.31]],.013+rand(0,.005),strand());
  }
  for(let d of [-1,1]){
   for(let j=0;j<3;j++)lock(m,[[d*.038,.131,.036],[d*(.077+j*.01),.078,.091],
    [d*(.086+j*.008),.01,.068],[d*(.097+j*.009),-.038,.049],[d*(.069+j*.006),-.086,.094]],.013,strand());
  }
  flower(m,-.093,.057,.103,.026);
  const rose=0xb26272;
  for(let d of [-1,1]){
   m.oval(-.038+d*.055,.079,-.157,.061,.03,.014,rose,0,d*.31);
   m.oval(-.038+d*.066,.083,-.169,.041,.018,.007,0xd48a93,0,d*.34);
   m.line([[-.038,.076,-.174],[-.038+d*.044,.033,-.176],[-.046+d*.071,-.056,-.19],
    [-.04+d*.079,-.111,-.202]],[.012,.021,.017],0xc47786,0,14,8,.14);
  }
  m.oval(-.038,.077,-.179,.02,.02,.012,0xe6a4a8);
 }else{
  for(let j=0;j<10;j++){
   const t=j/9;
   lock(m,[[.03,.15,.049],[.009-.04*t,.114,.104],
    [-.011-.057*t,.081+.004*t,.12-.035*t],[-.046-.061*t,.025+.04*t,.103-.041*t]],rand(.013,.024),strand());
  }
  for(let j=0;j<12;j++){
   const a=j/11;
   lock(m,[[.037,.128,-.028],[.034,.163,.019],[.014-.061*a,.145-.062*a,.10],
    [-.058-.037*a,.109-.06*a,.11-.043*a],[-.123+.043*a,.1-.081*a,.018+.058*a]],
    rand(.012,.023),strand());
  }
  for(let i=0;i<6;i++){
   const x=i*.011;
   lock(m,[[.021,.139,.024],[.069+x*.32,.145-x,.04],[.099,.102-x,.057],[.116,.041-x,.031],[.104,.014-x,.023]],.015,strand());
  }
  for(const d of [-1,1]){
   lock(m,[[d*.012,.128,.063],[d*.008,.094,.109],[d*.021,.07,.121],[d*.033,.036,.115]],.01,col);
   lock(m,[[d*.096,.063,.048],[d*.095,.017,.029],[d*.098,-.026,.019]],.014,col);
  }
 }
}
export function portrait(parent,mat,girl){
 const m=new Sculpt();
 face(m,girl);hair(m,girl);
 const head=m.attach(parent,mat);
 head.scale.set(.994,1,.97);
 let curls;
 if(girl){
  const h=new Sculpt(),rand=rng(172);
  for(let j=-10;j<=10;j++){
   const f=j/10,d=sin(f*1.28),x=.13*d;
   const y=rand(-.466,-.37)+abs(f)*.066,z=-.186+.047*abs(f);
   const color=[0x53362f,0x392328,0x70483b,0x442e2b,0x654036][(j+10)%5];
   const path=[[x*.58,.044,-.092],[x*.85,-.025,-.123+.052*abs(f)],
    [x-.014,-.114,z+.038],[x+.012,-.205,z-.009],[x-.016,y+.072,z-.026],[x+.012,y,z-.005]];
   lock(h,path,rand(.023,.041),color);
   if(j%2===0)h.line(path.map(([x,y,z])=>[x+.007,y,z-.012]),[.001,.002,.001],0x805747,HAIR,21,4);
  }
  for(const d of [-1,1]){
   for(let j=0;j<3;j++){
    const x=d*(.11+.009*j);
    lock(h,[[x*.76,.052,.011],[x*.92,-.03,.03],[x,-.12,.086],
      [x*.83,-.21,.142],[x*1.15,-.285,.155],[x*.78,-.339+.015*j,.162]],.018,j===0?0x654238:0x4e332f);
   }
  }
  curls=h.attach(head,mat);
 }
 return {head,curls};
}
