import * as T from 'three';
import {Sculpt,sin,cos,tau,abs,pow,tint,SKIN,METAL,PLAID,KNIT,NYLON,CLOTH} from './sculpt.js';

const skin=0xffd4bb,cream=0xffecdf,rib=0xe7cabb,honey=0xe4b06d,white=0xfffaf3;
const coat=0x403e4b,hem=0x292734,zip=0xc2babc,black=0x211f29,pants=0x393643;
const leather=0x604238,thread=0xb58667,socks=0x55474c;
const sides=[-1,1];
const thighLength=1.154,calfLength=1.129;
export const HIP=.872,KNEE=.471,ANKLE=.085,UPPER=(HIP-KNEE)*thighLength,LOWER=(KNEE-ANKLE)*calfLength;
export const eyeLine=girl=>girl?1.491:1.501;
// Individual panels in the last row of the shared atlas, in pixels.
// Mapping in rest space keeps the thread and the folds attached to the joints.
const cardigan=335,blouse=141,knitSleeve=46,shell=719,tee=525,joggers=620,windSleeve=430;
function tailor(m,tile,rings,c,n,shape,open=0,from=0,to=1,facing=1){
 const start=m.uvs.length;
 m.loft(rings,c,CLOTH,n,1,shape,open);
 const low=rings[0][0],height=rings[rings.length-1][0]-low;
 for(let i=start;i<m.uvs.length;i+=3){
  const a=m.uvs[i]*tau,b=m.uvs[i+1];
  const t=.4*b+.6*T.MathUtils.clamp((m.p[i+1]-low)/height,0,1);
  const across=open?-cos(a*2):sin(a);
  m.uvs[i]=(tile+37*across*facing)/768;
  m.uvs[i+1]=(455+174*(from+(to-from)*(1-t)))/640;
 }
}
function buckle(m,x,y,z,w,h,c){
 for(let d of sides){
  m.line([[x+d*w,y-h,z],[x+d*w,y+h,z]],.0027,c,METAL,1);
  m.line([[x-w,y+h*d,z],[x+w,y+h*d,z]],.0027,c,METAL,1);
 }
}
function backpack(m){
 const x=0;
 m.line([[-.048,1.25,-.199],[-.05,1.322,-.2],[.04,1.327,-.2],[.07,1.24,-.204]],.012,black);
 m.loft([[.892,.123,.039,-.186,x],[.92,.15,.083,-.19,x],[.991,.154,.082,-.201,x],
  [1.165,.154,.08,-.19,x],[1.24,.142,.064,-.18,x],[1.283,.108,.051,-.179,x],
  [1.30,.065,.035,-.176,x],[1.303,.005,.003,-.176,x]],0x2a2833,NYLON,32,.61);
 m.loft([[.906,.085,.005,-.271],[.911,.11,.018,-.275],[.929,.124,.033,-.28],
  [.98,.126,.041,-.282],[1.042,.128,.037,-.281],[1.073,.111,.019,-.277],[1.083,.073,.008,-.274]],
  0x38343d,NYLON,26,.5);
 m.line([[-.121,1.035,-.3],[-.061,1.049,-.319],[0,1.05,-.324],[.059,1.049,-.319],[.121,1.035,-.3]],.006,black,NYLON,22);
 for(const d of sides){
  m.line([[d*.133,.955,-.239],[d*.133,1.181,-.231],[d*.12,1.224,-.227],[d*.06,1.26,-.229],[0,1.263,-.23]],.003,0x76645e,NYLON,20);
  m.line([[d*.114,.93,-.3],[d*.069,.925,-.31],[0,.923,-.316]],.0016,0x695a5c,NYLON,10,5);
 }
 m.line([[-.12,1.034,-.304],[-.078,1.045,-.319],[0,1.047,-.327],[.078,1.045,-.319],[.12,1.034,-.304]],.0015,0x988c8b,METAL,20);
 m.block(.069,1.043,-.324,.012,.014,.008,zip,METAL);
 m.line([[.069,1.045,-.326],[.063,1.029,-.33],[.054,1.013,-.329]],.0051,hem,NYLON,6,6,.42);
 m.line([[.069,1.044,-.328],[.064,1.032,-.333]],.0021,zip,METAL,3);
 m.block(x,1.169,-.276,.059,.046,.008,0x17151b);
 m.block(x,1.169,-.282,.036,.009,.004,0x807a7d,METAL);
 for(let d of sides){
  const X=k=>x+d*k;
  m.line([[X(.139),.925,-.247],[X(.152),1.036,-.245],[X(.147),1.199,-.246],[X(.108),1.259,-.232],[x,1.279,-.218]],.004,0x5c5458,NYLON);
  m.line([[X(.124),.981,-.219],[X(.146),1.165,-.137],[X(.149),1.342,-.048],
   [X(.151),1.332,.054],[X(.156),1.18,.107],[X(.161),1.051,.051],[X(.162),.954,-.109]],
   [.015,.02,.026,.023,.019,.016,.01],black,NYLON,30,10,.42);
  for(const j of [-1,1]){
   m.line([[X(.151+.017*j),1.331,.053],[X(.154+.017*j),1.29,.088],[X(.156+.015*j),1.18,.112],[X(.159+.013*j),1.11,.094]],.00134,0x5b5257,NYLON,12,4);
  }
  m.block(X(.155),1.245,.108,.034,.013,.01,0x372f36);
  buckle(m,X(.156),1.188,.117,.019,.017,0xa49996);
  m.block(X(.153),.999,-.186,.032,.117,.093,0x1e1d25);
  m.line([[X(.10),1.035,-.318],[X(.101),.991,-.326],[X(.105),.916,-.298]],.009,black,0,10,6,.4);
  buckle(m,X(.101),.998,-.325,.011,.014,0xb0a7a2);
 }
}
function handbag(m){
 const x=-.302,z=-.031;
 m.loft([[.758,.029,.106,z,x],[.765,.063,.122,z,x],[.919,.051,.113,z,x],[.94,.044,.092,z,x],[.944,.002,.002,z,x]],leather,0,24,.43);
 m.block(x-.052,.883,z,.022,.102,.235,0x775246);
 m.line([[x-.064,.903,z-.115],[x-.064,.85,z-.097],[x-.065,.845,z],[x-.064,.85,z+.097],[x-.064,.903,z+.115]],.00165,thread,0,25,5);
 for(let d of sides){
  m.line([[x-.048,.765,z+.112*d],[x-.053,.85,z+.115*d],[x-.053,.931,z+.105*d]],.0022,thread);
  m.block(x-.069,.832,z+d*.078,.016,.119,.025,leather);
  m.block(x-.082,.84,z+d*.078,.01,.026,.032,honey,METAL);
  m.block(x-.088,.84,z+d*.078,.003,.017,.02,leather);
  const strap=d<0?[[-.14,1.33,0],[-.164,1.313,-.111],[-.231,1.106,-.171],[x,.935,z-.11]]:
   [[-.14,1.33,0],[-.139,1.304,.116],[-.162,1.15,.24],[-.216,1.056,.163],[x,.935,z+.11]];
  m.line(strap,.017,leather,0,21,9,.42);
  m.line(strap.map(([u,v,w])=>[u+.009,v,w+d*.007]),.0012,thread,0,21,4);
  m.line([[x-.045,.77,z+d*.117],[x,.774,z+d*.124],[x+.045,.77,z+d*.117]],.0023,thread);
  m.block(x,.936,z+d*.114,.046,.027,.009,honey,METAL);
 }
 buckle(m,-.14,1.225,.206,.018,.014,honey);
 // A small enamel bear and star hang from the front clasp.
 for(let k=0;k<4;k++)m.oval(x-.009,.923-.014*k,z+.122,.007,.011,.004,honey,METAL,0,9);
 const X=x-.015,Y=.841,Z=z+.135;
 m.oval(X,Y,Z,.034,.029,.022,white);
 for(let d of sides){
  m.oval(X+d*.024,Y+.023,Z,.012,.012,.01,0xffe2cf);
  m.oval(X+d*.011,Y+.002,Z+.022,.0038,.004,.002,black,0,0,9);
 }
 m.oval(X,Y-.004,Z+.023,.004,.003,.002,0x764e46,0,0,9);
 for(const d of sides)m.oval(X+d*.019,Y-.006,Z+.017,.005,.003,.0025,0xf0a795,0,0,9);
 for(let i=0;i<5;i++){
  const a=i*tau/5;
  m.line([[X+.043,Y-.035,Z],[X+.043+.018*sin(a),Y-.035+.018*cos(a),Z]],[.009,.001],honey,METAL,2);
 }
}
function clothes(m,girl){
 const outer=girl?cream:coat,edge=girl?rib:hem;
 const rings=[[.807,.156,.13,.007],[.82,.169,.137,.006],[.876,.169,.131],[.954,.153,.114],[1.002,.147,.109],
  [1.095,.14,.106],[1.14,.15,.112,.01],[1.21,.17,.129,.011],
  [1.259,.18,.12],[1.312,.168,.094],[1.339,.117,.082],[1.35,.094,.077]];
 if(!girl)for(const row of rings){
  if(row[0]>=.954&&row[0]<=1.14)row[1]=.164;
 }
 tailor(m,girl?blouse:tee,girl?[[1.068,.14,.105],...rings.filter(r=>r[0]>1.068)]:rings,
  (u,t)=>tint(white,.89+.11*sin(t*2.9)+.035*cos(t*5.7)),36,(p,a,t)=>{
   const front=Math.max(0,cos(a));
   if(p.y>=1.312){
    p.z+=front*(p.y===1.312?.024:.03);
    p.y-=front*(p.y===1.312?.04:p.y===1.339?.055:.059);
   }else{
    // Leave room for the raised thigh below the hem.
    if(p.y<.86)p.z+=.046*cos(a)*sin(a)**2;
    p.y+=.008*cos(3*a+t*13)*(1-t);
    p.z+=.004*sin(8*a-3*t)*(1-t);
   }
  });
 // Start the neck on exactly the same contour as the last shirt ring.
 m.loft([[1.35,.094,.077],[1.366,.057,.058],[1.381,.046,.048],[1.411,.045,.05],[1.456,.044,.049]],
  (u,t)=>{
   const underChin=T.MathUtils.smoothstep(t,.27,.68)*(.81+.19*cos(u*tau));
   return [1-.17*underChin,.831-.242*underChin,.733-.218*underChin];
  },SKIN,36,1,(p,a,t,j)=>{
   const front=Math.max(0,cos(a));
   if(!j){p.y-=.059*front;p.z+=.03*front}
   if(j===1){p.y-=.015*front;p.z+=.006*front}
   if(j>0)p.x*=girl?.835:.91;
  });
 const jacket=[[girl?.803:.79,.184,.14],[girl?.814:.802,.201,.155],[.866,.193,.149],
  [.887,.195,.151],[.966,.168,.131],[1.012,.158,.121],[1.066,.161,.125],
  [1.109,.168,.13,.007],[1.204,.184,.145,.008],[1.273,.194,.129],
  [1.312,.185,.104],[1.346,.139,.091],[1.37,.101,.076,-.025]];
 if(girl)for(const row of jacket){
  if(row[0]<1.045){row[1]+=row[0]<.89?.031:.017;row[2]+=row[0]<.89?.051:.036}
  if(row[0]>=1.045&&row[0]<1.14)row[2]+=.012;
 }else for(const row of jacket){
  if(row[0]>.89&&row[0]<1.14)row[1]=.18+.005*cos(21*row[0]);
 }
 const open=girl?.668:.565;
 const fold=(p,a,t,j)=>{
  const delta=.0039*sin(a*13.+t*5.2)+.0024*cos(a*21.-t*9.5);
  p.x+=delta*sin(a);p.z+=delta*cos(a);
  p.y+=.008*cos(5*a+j*.45)-.019*sin(a)**2*T.MathUtils.smoothstep(p.y,1.237,1.31);
 };
 tailor(m,girl?cardigan:shell,jacket,(u,t)=>tint(outer,.946+.066*sin(t*3.14)+.018*cos(18*u)),60,fold,open);
 // A ribbed neckline and a fine chain sit just above the undershirt.
 const collar=Array.from({length:19},(_,i)=>{
  const a=(i/18-.5)*tau*.5;
  return [.094*sin(a),1.35-.059*cos(a),.107*cos(a)];
 });
 m.line(collar,.0046,0xeee0db,KNIT,24);
 const neck=girl?honey:zip;
 m.line([[-.053,1.365,.042],[-.054,1.315,.091],[0,1.262,.12],[.054,1.315,.091],[.053,1.365,.042]],.0021,neck,METAL,20);
 m.oval(0,1.264,.121,.0038,.0046,.0037,neck,METAL,0,10);
 m.line([[0,1.265,.119],[0,1.223,.139]],.0035,neck,METAL);
 m.line([[-.013,1.249,.127],[.013,1.249,.127]],.0036,neck,METAL);
 m.oval(0,1.249,.131,.0035,.0035,.0021,0xfff2db,METAL,0,10);
 for(let d of sides){
  const ends=jacket.map(([y,w,h,z=0],j)=>{
   const p={x:d*w*sin(open),y,z:z+h*cos(open)};
   fold(p,d>0?open:tau-open,j/(jacket.length-1),j);
   return [p.x,p.y,p.z];
  });
  ends.push([d*.078,1.353,-.021],[d*.053,1.35,-.063]);
  m.line(ends,girl?.016:.009,edge,girl?KNIT:NYLON,38);
  m.line(ends.map(([x,y,z])=>[x-d*(girl?.009:.004),y,z+.006]),girl?.009:.0028,girl?cream:zip,girl?KNIT:METAL,44);
  m.line(ends.slice(0,12).map(([x,y,z])=>[x+d*(girl?.01:.005),y,z+(girl?.014:.009)]),
   girl?.00135:.0016,girl?0xfff4d9:0x696068,0,40,5);
  if(girl){
   if(d===1)for(let i of [2,4,6,8]){
    const [x,y,z]=ends[i];
    m.oval(x,y,z+.017,.014,.015,.006,0x926246,METAL,0,12);
    m.oval(x,y,z+.024,.008,.009,.003,honey,METAL,0,11);
    m.oval(x,y,z+.027,.004,.005,.0015,0xaa7148,METAL,0,9);
   }
  }else{
   m.line([[d*.16,.922,.086],[d*.132,1.009,.093],[d*.12,1.062,.105]],.006,black);
   m.block(d*.126,1.039,.101,.01,.032,.008,zip,METAL);
   m.line([[d*.084,1.323,.089],[d*.112,1.241,.136],[d*.122,1.142,.106]],.0044,black);
   m.line([[d*.122,1.142,.106],[d*.118,1.11,.097]],.0043,zip,METAL);
   // Rolled edge of the lower pocket, just below the watch.
   const pocket=(u,t)=>{
    const a=.521+u*.802;
    return new T.Vector3(d*(.194+.012*t)*sin(a),.787+t*(.094-.045*u),(.162+.014*t)*cos(a)+.054*sin(t*1.76)*(1-.83*u**5));
   };
   m.grid(13,5,false,pocket,(u,t)=>tint(coat,.94+.1*t-.24*u+.08*sin(18*u+t)),NYLON);
   m.line([0,.25,.5,.75,1].map(u=>pocket(u,1).toArray()),.0048,hem,NYLON,13);
  }
 }
 if(girl){
  m.loft([[.792,.245,.224],[.8,.252,.225],[.842,.247,.223],[.849,.23,.211]],rib,KNIT,64,1,fold,open);
  m.loft([[1.051,.147,.123],[1.098,.144,.12]],leather,0,36,1,p=>{if(p.z<0)p.z*=.88});
  buckle(m,0,1.075,.132,.024,.017,honey);
  m.line([[0,1.075,.134],[.024,1.075,.134]],.0021,honey,METAL);
  for(const d of sides){
   m.block(d*.052,1.075,.114,.012,.042,.009,0x4c3331);
   m.oval(d*.038,1.075,.12,.0024,.0025,.002,0xba9063,METAL,0,8);
  }
  handbag(m);
 }else{
  // Keep the rolled edge on the same profile as the hood as it folds
  // down into the zipper. The lining tucks inside the collar.
  const hood=[[1.215,.112,.046,-.138],[1.295,.168,.101,-.112],[1.355,.169,.125,-.074],
   [1.381,.155,.129,-.061],[1.392,.144,.123,-.06],[1.393,.135,.117,-.06],
   [1.375,.112,.101,-.052],[1.343,.076,.078,-.045]];
  const opening=.485;
  function foldHood(p,a,t){
   const front=Math.max(0,cos(a));
   p.y+=t*(.006*sin(4*a+.64)-.063*front*front-.015*sin(a)**2);
   p.z+=front*.039*t;
   p.x+=.006*sin(5*a)*t;
  }
  m.loft(hood,(u,t)=>tint(coat,1.11-.37*T.MathUtils.smoothstep(t,.6,.95)),NYLON,44,1,foldHood,opening);
  const seam=Array.from({length:31},(_,i)=>{
   const a=opening+(tau-2*opening)*i/30;
   const [y,w,r,z]=hood[4];
   const p=new T.Vector3(w*sin(a),y,z+r*cos(a));
   foldHood(p,a,4/(hood.length-1));
   return p.toArray();
  });
  m.line(seam,.0046,0x5d525c,NYLON,46,7);
  for(const d of sides){
   m.line([seam[d>0?0:30],[d*.086,1.336,.077],[d*.101,1.308,.094]],.0028,zip,METAL);
  }
  m.loft([[.745,.023,.02],[.762,.062,.041],[.781,.115,.065],[.851,.154,.089],[.882,.149,.097]],0x464150);
  backpack(m);
 }
}
function skirt(parent,mat){
 const m=new Sculpt();
 const folds=(p,a,t)=>{
  const f=(1-.84*t)*(.014*sin(20*a)+.004*sin(40*a));
  p.z+=f*cos(a);p.x+=f*sin(a);p.y+=.007*sin(6*a)*(1-t);
 };
 const rows=Array.from({length:19},(_,i)=>{
  const t=i/18,k=pow(1-t,1.49);
  return [.758+t*.308,.147+.115*k,.109+.105*k];
 });
 m.loft(rows,(u,t)=>tint(0x957c7b,(1-.28*t)*(.946+.108*sin(20*u*tau)+.064*sin(40*u*tau))),PLAID,160,1,folds);
 m.loft([[.75,.217,.18],[.759,.262,.214]],0x54424d,0,120,1,(p,a)=>folds(p,a,0));
 const mesh=m.attach(parent,mat,0,1.055,0);
 mesh.position.y=1.055-HIP;
 return mesh;
}
function arm(parent,mat,girl,d){
 const m=new Sculpt(),x=(girl?.165:.177)*d,y=1.272;
 const c=girl?cream:coat,k=girl?knitSleeve:windSleeve;
 const rings=[[.935,.001],[.941,.04],[.957,.052],[.973,.06],[1.008,.067],[1.022,.073],[1.068,.062],[1.096,.08],[1.129,.071],[1.147,.078],[1.179,.07],[1.215,.071],[1.263,.074],[1.294,.064],[1.316,.042],[1.329,.003]];
 tailor(m,k,rings.map(([y,r])=>[y,r,r*.97,0,0]),(u,t)=>tint(c,.93+.07*sin(4*t)+.038*cos(u*tau*2+t*15)),28,(p,a,t)=>{
  p.y-=d*.013*sin(a)*T.MathUtils.smoothstep(p.y,1.21,1.292);
  p.y+=.007*sin(a*3+t*13)+.012*cos(a-11*t)*sin(3*t);
  p.x+=.004*sin(a*6+t*8);p.z+=.004*sin(a*4-t*18);
 },0,0,girl?.59:.8,d);
 if(!girl){
  m.block(d*.067,1.184,0,.014,.081,.043,hem);
  m.block(d*.076,1.211,0,.008,.019,.047,zip,METAL);
 }
 // Arm sections use a common axis down the shoulder, with the elbow as child.
 const upper=m.attach(parent,mat,0,y,0);upper.position.set(x,y-HIP,0);
 const fore=new Sculpt();
 const cuff=girl?.77:.91;
 const sleeve=girl?[[.768,.032,.038],[.796,.043,.044],[.814,.045,.049],
  [.839,.072,.076],[.862,.078,.076],[.912,.066,.072],[.958,.071,.068]]:
  [[.906,.041,.046],[.929,.051,.054],[.94,.066,.068],[.963,.067,.07]];
 tailor(fore,k,[...sleeve,[.985,.069,.068],[1.022,.049,.051],[1.043,.001,.001]],c,26,(p,a,t)=>{
  p.y+=.006*sin(a*2+t*12);p.x+=.002*sin(7*a-4*t);
 },0,girl?.54:.72,1,d);
 fore.loft([[cuff-.005,.035,.039],[cuff,.047,.047],[cuff+.042,.054,.058],[cuff+.052,.049,.052]],girl?rib:hem,KNIT);
 fore.loft([[.748,.024,.029],[.798,.027,.033],[.858,.031,.036],[.923,.038,.04],[.966,.032,.034]],(u,t)=>tint(skin,1-.135*T.MathUtils.smoothstep(t,.4,1.)),SKIN);
 if(!girl&&d<0){
  fore.loft([[.765,.032,.039],[.793,.032,.041]],black);
  fore.block(d*.032,.78,.002,.012,.04,.046,zip,METAL);
  fore.block(d*.039,.78,.002,.006,.036,.042,0x111321);
  fore.line([[d*.042,.79,-.007],[d*.042,.779,.002],[d*.042,.783,.014]],.0013,0xb8c9c5,0,3,4);
 }
 // Cover the two open cross sections when the pocket wrist flexes.
 if(!girl)fore.oval(0,.756,0,.025,.026,.031,skin,SKIN);
 const grip=girl&&d<0,hand=girl?fore:new Sculpt();
 hand.loft([[.696,.007,.023,.005],[.703,.014,.032,.005],[.72,.021,.036,.005],
  [.741,.024,.033,.003],[.754,.022,.027],[.764,.014,.018],[.767,.002,.002]],(u,t)=>tint(skin,.959+.041*t),SKIN,18,.8);
 hand.line([[-.012*d,.745,.02],[-.022*d,.721,.032],[-.03*d,.709,.04],[-.027*d,.696,.044]],[.014,.012,.008,.004],skin,SKIN);
 for(let j=0;j<4;j++){
  const z=-.017+.014*j,lift=[.011,.004,0,.004][j],curl=.003*(3-j);
  const fingers=grip?[[0,.716,z],[.008,.687+lift,z],[.031,.679+lift,z],[.048,.698,z]]:
   [[0,.716,z],[-.002*d,.691+lift,z],[-(.007+curl)*d,.674+lift,z*1.07],[-(.019+curl)*d,.661+lift,z*1.1]];
  hand.line(fingers,[.009,.0081,.0072,.005],(u,t)=>tint(skin,1-.055*t),SKIN,9,6);
  hand.oval(...fingers[3],.0056,.0056,.0056,skin,SKIN,0,7);
 }
 const lower=fore.attach(upper,mat,0,.996,0);lower.position.y=(.996-y)*1.04;
 const wrist=hand===fore?null:hand.attach(lower,mat,0,.758,0);
 if(wrist)wrist.position.y=(.758-.996)*1.04;
 return {upper,lower,wrist};
}
function trainer(parent,mat,girl){
 const s=new Sculpt(),mid=girl?0xd7bfb0:0xb9afb2;
 s.loft([[.002,.051,.117,.048],[.008,.061,.13,.048],[.015,.062,.131,.048],[.026,.062,.13,.048]],0x504955,0,24,.72);
 s.loft([[.014,.062,.132,.048],[.034,.065,.134,.048],[.05,.061,.13,.048]],white,0,28,.72);
 s.loft([[.049,.061,.125,.05],[.072,.058,.119,.048],[.085,.057,.104,.035],
  [.111,.056,.077,.009],[.132,.051,.063,.003],[.132,.038,.053]],girl?0xe2d4cd:0xcec7ce,0,26,.78);
 s.loft([[.049,.057,.05,.122],[.06,.056,.052,.121],[.079,.042,.038,.117],[.084,.018,.024,.113]],white);
 for(let d of sides){
  s.line([[d*.036,.055,.145],[d*.058,.06,.105],[d*.055,.081,.028],[d*.046,.087,-.041]],.006,mid);
  s.line([[d*.056,.056,.003],[d*.056,.083,-.015],[d*.048,.092,-.034]],[.007,.011,.006],0x716973);
  if(!girl)s.line([[d*.06,.06,.05],[d*.059,.082,.022],[d*.051,.096,.02]],.009,0x938895);
 }
 for(let i=0;i<5;i++){
  const y=.076+.008*i,z=.148-.013*i;
  for(const d of sides)s.line([[-d*.029,y,z],[0,y+.008,z+.003],[d*.029,y+.008,z-.011]],.0033,white,0,5,6);
 }
 // Tongue, rolled collar, raised laces and double bow.
 s.block(0,.125,.066,.048,.028,.014,mid);
 s.block(0,.125,.074,.029,.012,.003,white);
 for(const d of sides){
  s.line([[d*.029,.118,.074],[d*.033,.093,.122],[d*.039,.071,.147],[d*.053,.055,.127]],.004,mid);
  s.line([[d*.025,.116,.074],[d*.046,.126,.03],[d*.039,.129,-.031],[0,.127,-.051]],.006,white);
  s.line([[0,.121,.084],[d*.023,.128,.084],[d*.034,.116,.089],[d*.031,.111,.091],[0,.121,.084],[d*.014,.101,.125]],.003,white,0,18,6);
 }
 s.oval(0,.121,.084,.009,.006,.006,white,0,0,10);
 s.block(0,.098,-.058,.056,.048,.016,mid);
 s.line([[-.015,.113,-.068],[.015,.113,-.068]],.003,white);
 const foot=s.attach(parent,mat,0,ANKLE,0);foot.position.y=ANKLE-KNEE;
 return foot;
}
// Blend the top of each moving thigh into the pelvis. A rigid cylinder
// rotating from the hip otherwise slices through the shirt or skirt.
// The knee, foot and pocket keep the full rotation from the walking rig.
function bindHip(thigh){
 const {position,normal}=thigh.geometry.attributes;
 const start=-.216,end=-.075;
 const vertices=[];
 for(let i=0;i<position.count;i++){
  const y=position.getY(i);
  if(y<start)continue;
  vertices.push({i,y,z:position.getZ(i),ny:normal.getY(i),nz:normal.getZ(i)});
 }
 const update=(attr,i,y,z,w,c,s)=>{
  attr.setY(i,y+w*((c-1)*y+s*z));
  attr.setZ(i,z+w*((c-1)*z-s*y));
 };
 let last;
 return ()=>{
  const pitch=thigh.rotation.x;
  if(pitch===last)return;
  last=pitch;
  const c=cos(pitch),s=sin(pitch);
  for(const {i,y,z,ny,nz} of vertices){
   const w=T.MathUtils.smoothstep(y,start,end);
   update(position,i,y,z,w,c,s);
   update(normal,i,ny,nz,w,c,s);
  }
  position.needsUpdate=normal.needsUpdate=true;
 };
}
function leg(parent,mat,girl,d){
 const top=new Sculpt(),shin=new Sculpt();
 if(girl){
  top.loft([[.604,.066,.073],[.626,.071,.08],[.654,.073,.082],[.681,.075,.084],
   [.752,.079,.091],[.788,.079,.09],[.871,.076,.09],[.908,.05,.059]],
   (u,t)=>tint(skin,.984-.22*T.MathUtils.smoothstep(t,.34,.72)),SKIN);
  top.loft([[.425,.026,.03],[.447,.05,.056],[.477,.054,.058],[.526,.063,.069],[.569,.066,.072],[.62,.07,.079]],socks);
  top.loft([[.599,.071,.08],[.62,.073,.082],[.621,.062,.07]],0x41383f);
  shin.loft([[.07,.036,.036],[.161,.033,.039],[.226,.039,.047,-.009],[.293,.052,.063,-.014],
   [.344,.056,.069,-.017,-d*.002],[.381,.055,.067,-.014],[.443,.05,.056],[.484,.053,.057],[.495,.042,.043],[.508,.014,.023]],socks);
 }else{
  const pleat=(p,a,t)=>{p.y+=.014*cos(3*a+12*t);p.x+=.004*sin(7*a+4*t);p.z+=.006*sin(4*a+8*t)};
  tailor(top,joggers,[[.421,.059,.067],[.449,.069,.078],[.481,.08,.089],[.511,.081,.09],[.538,.076,.091],
   [.569,.084,.094],[.71,.091,.111],[.761,.092,.102],[.826,.09,.098],[.896,.083,.09]],pants,32,pleat,0,0,.484,d);
  // The cargo flap sits on the diagonal between the front and outer seams.
  const pocket=top.p.length;
  top.loft([[.578,.01,.048,.008,d*.084],[.584,.018,.065,.008,d*.085],[.635,.023,.067,.008,d*.086],[.729,.018,.072,.008,d*.09],[.735,.01,.06,.008,d*.088]],0x403c46,NYLON,20,.374);
  top.block(d*.106,.719,.008,.021,.047,.137,0x4b454d);
  top.line([[d*.111,.697,.069],[d*.117,.693,.011],[d*.113,.696,-.057]],.0023,hem,NYLON,10,5);
  top.block(d*.109,.633,.008,.009,.118,.017,hem);
  top.block(d*.118,.666,.008,.005,.018,.023,0x92878a,METAL);
  top.block(d*.121,.666,.008,.003,.012,.015,hem);
  top.oval(d*.12,.706,.012,.006,.007,.007,zip,METAL,0,10);
  top.line([[d*.092,.736,.077],[d*.09,.699,.078],[d*.068,.691,.092]],.004,0x68606a,NYLON,5);
  top.block(d*.097,.68,.076,.011,.037,.007,zip,METAL);
  for(let i=pocket;i<top.p.length;i+=3){
   const x=top.p[i],z=top.p[i+2],a=d*.581;
   top.p[i]=x*cos(a)-z*sin(a)+d*(.001-.028*(top.p[i+1]-.69));
   top.p[i+2]=x*sin(a)+z*cos(a)+.01;
  }
  shin.loft([[.106,.034,.042],[.19,.039,.044]],skin,SKIN);
  shin.loft([[.157,.046,.054],[.193,.052,.062]],hem,KNIT);
  tailor(shin,joggers,[[.18,.049,.056],[.201,.063,.075],[.229,.071,.08],[.246,.063,.072],[.274,.068,.077],
    [.309,.071,.076],[.374,.079,.087,-.008],[.437,.075,.083],[.474,.079,.088],[.513,.073,.078]],pants,32,pleat,0,.45,1,d);
 }
 const thigh=top.attach(parent,mat,0,HIP,0);thigh.position.x=d*(girl?.082:.09);
 const calf=shin.attach(thigh,mat,0,KNEE,0);calf.position.y=KNEE-HIP;
 return {thigh,calf,foot:trainer(calf,mat,girl)};
}
export function outfit(root,mat,girl){
 const m=new Sculpt();clothes(m,girl);
 const body=m.attach(root,mat,0,HIP,0);
 const sx=girl?.774:.829,sz=girl?.8:.85;
 body.geometry.scale(sx,1,sz);
 if(!girl){
  // Raise the jacket hem and trouser rise without displacing the hood.
  const pos=body.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i);
   pos.setY(i,y+.048*(1-T.MathUtils.smoothstep(y,-.039,.376)));
  }
  body.geometry.computeBoundingSphere();
 }
 const pleats=girl?skirt(root,mat):null;
 if(pleats)pleats.scale.set(.792,1,.79);
 const legs=sides.map(d=>leg(root,mat,girl,d));
 for(const leg of legs){
  const {thigh,calf,foot}=leg;
  thigh.position.x*=girl?.838:.91;
  thigh.geometry.scale(girl?.897:.929,thighLength,sz);
  leg.blendHip=bindHip(thigh);
  calf.position.y=-UPPER;calf.geometry.scale(girl?.868:.9,calfLength,sz);
  foot.position.y=-LOWER;foot.geometry.scale(girl?1.005:1.063,1.04,girl?.944:1);
 }
 const arms=sides.map(d=>arm(body,mat,girl,d));
 for(const {upper,lower,wrist} of arms){
  // Keep the elbow frame orthonormal when the forearm bends up to the strap.
  upper.position.x*=sx;
  for(const section of [upper,lower,wrist])if(section)section.geometry.scale(.976*sx,1.04,.99*sz);
 }
 return {body,pleats,arms,legs};
}
