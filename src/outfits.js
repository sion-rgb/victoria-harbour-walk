import {Sculpt,sin,cos,tau,abs,pow,tint,SKIN,METAL,PLAID,KNIT,NYLON} from './sculpt.js';

const skin=0xffd4bb,cream=0xf9e8d7,rib=0xe2c6b6,honey=0xe4b06d,white=0xfffaf3;
const coat=0x39353f,hem=0x262531,zip=0xa79a94,black=0x201e29,pants=0x34323d;
const leather=0x5e4139,thread=0xb58667,socks=0x53444a;
const sides=[-1,1];
export const HIP=.872,KNEE=.471,ANKLE=.085,EYE=1.527,UPPER=(HIP-KNEE)*1.086,LOWER=(KNEE-ANKLE)*1.086;
function buckle(m,x,y,z,w,h,c){
 for(let d of sides){
  m.line([[x+d*w,y-h,z],[x+d*w,y+h,z]],.0027,c,METAL,1);
  m.line([[x-w,y+h*d,z],[x+w,y+h*d,z]],.0027,c,METAL,1);
 }
}
function backpack(m){
 const x=.014;
 m.line([[-.048,1.25,-.199],[-.05,1.322,-.2],[.04,1.327,-.2],[.07,1.24,-.204]],.012,black);
 m.loft([[.892,.123,.039,-.186,x],[.92,.15,.083,-.19,x],[.991,.154,.082,-.201,x],
  [1.165,.154,.08,-.19,x],[1.24,.142,.064,-.18,x],[1.283,.108,.051,-.179,x],
  [1.30,.065,.035,-.176,x],[1.303,.005,.003,-.176,x]],0x2a2833,NYLON,32,.61);
 m.block(x,.996,-.28,.255,.17,.058,0x35323c,NYLON);
 m.block(x,1.064,-.314,.246,.046,.012,0x24222b);
 m.line([[-.106,1.053,-.323],[.137,1.053,-.323]],.002,zip,METAL,2);
 m.block(.106,1.041,-.326,.01,.024,.008,zip,METAL);
 m.block(x,1.169,-.276,.059,.046,.008,0x17151b);
 m.block(x,1.169,-.282,.036,.009,.004,0x807a7d,METAL);
 for(let d of sides){
  const X=k=>x+d*k;
  m.line([[X(.139),.925,-.247],[X(.152),1.036,-.245],[X(.147),1.199,-.246],[X(.108),1.259,-.232],[x,1.279,-.218]],.004,0x5c5458,NYLON);
  m.line([[X(.124),.981,-.219],[X(.146),1.165,-.137],[X(.149),1.352,-.048],
   [X(.143),1.358,.05],[X(.146),1.18,.11],[X(.166),1.02,.067],[X(.157),.971,-.115]],
   [.015,.02,.026,.023,.019,.016,.01],black,NYLON,30,10,.42);
  buckle(m,X(.147),1.188,.126,.019,.017,zip);
  m.block(X(.153),.999,-.186,.032,.117,.093,0x1e1d25);
  m.line([[X(.118),1.039,-.314],[X(.124),.923,-.307]],.009,black,0,3,6,.34);
  buckle(m,X(.12),.998,-.321,.011,.014,zip);
 }
}
function handbag(m){
 const x=-.301,z=-.124;
 m.loft([[.737,.029,.106,z,x],[.747,.057,.122,z,x],[.919,.051,.113,z,x],[.94,.044,.092,z,x],[.944,.002,.002,z,x]],leather,0,24,.43);
 m.block(x-.052,.883,z,.022,.102,.235,0x775246);
 for(let d of sides){
  m.line([[x-.048,.747,z+.112*d],[x-.053,.85,z+.115*d],[x-.053,.931,z+.105*d]],.0022,thread);
  m.block(x-.069,.832,z+d*.078,.016,.119,.025,leather);
  m.block(x-.082,.84,z+d*.078,.01,.026,.032,honey,METAL);
  m.line([[-.126,1.352,.003],[-.144,1.322,d*.113],[-.208,1.11,d*.151],
    [x,.935,z+d*.11]],.016,leather,0,17,9,.48);
  m.block(x,.936,z+d*.114,.046,.027,.009,honey,METAL);
 }
 // A small bear and a five-point gold charm hang from the rear clasp.
 for(let k=0;k<4;k++)m.oval(x-.009,.923-.014*k,z-.122,.007,.011,.004,honey,METAL);
 const X=x-.015,Y=.841,Z=z-.135;
 m.oval(X,Y,Z,.034,.029,.022,white);
 for(let d of sides){
  m.oval(X+d*.024,Y+.023,Z,.012,.012,.01,0xffe2cf);
  m.oval(X+d*.011,Y+.002,Z-.022,.0038,.004,.002,black);
 }
 m.oval(X,Y-.004,Z-.023,.004,.003,.002,0x764e46);
 for(let i=0;i<5;i++){
  const a=i*tau/5;
  m.line([[X+.043,Y-.035,Z],[X+.043+.018*sin(a),Y-.035+.018*cos(a),Z]],[.009,.001],honey,METAL,2);
 }
}
function clothes(m,girl){
 const outer=girl?cream:coat,edge=girl?rib:hem;
 const rings=[[.827,.151,.111],[.868,.178,.133],[.954,.162,.119],[1.002,.147,.109],
  [1.084,.139,.106],[1.14,.15,.112,.01],[1.21,.17,.129,.011],
  [1.278,.18,.104],[1.32,.168,.086],[1.354,.077,.064],[1.355,.001,.001]];
 m.loft(rings.filter(r=>!girl||r[0]>.995),white,KNIT,32);
 m.loft([[1.26,.066,.063],[1.337,.059,.056],[1.392,.047,.052],[1.465,.062,.062]],skin,SKIN);
 const jacket=[[.79,.184,.14],[.802,.201,.155],[.866,.193,.149],
  [.887,.195,.151],[.966,.161,.125],[1.012,.149,.114],[1.066,.157,.12],
  [1.109,.168,.13,.007],[1.204,.188,.145,.008],[1.273,.204,.129],
  [1.312,.205,.104],[1.346,.145,.091],[1.364,.065,.065]];
 if(girl)for(const row of jacket){
  if(row[0]<1.045){row[1]+=.018;row[2]+=.031}
 }
 const open=girl?.51:.412;
 const fold=(p,a,t,j)=>{
  const delta=.0039*sin(a*13.+t*5.2)+.0024*cos(a*21.-t*9.5);
  p.x+=delta*sin(a);p.z+=delta*cos(a);
  p.y+=.008*cos(5*a+j*.45);
 };
 m.loft(jacket,outer,girl?KNIT:NYLON,60,1,fold,open);
 const neck=girl?honey:zip;
 m.line([[-.052,1.352,.038],[-.057,1.315,.092],[0,1.26,.142],[.057,1.315,.092],[.052,1.352,.038]],.0021,neck,METAL,20);
 m.line([[0,1.262,.145],[0,1.221,.151]],.0035,neck,METAL);
 m.line([[-.013,1.249,.148],[.013,1.249,.148]],.0036,neck,METAL);
 for(let d of sides){
  const ends=jacket.map(([y,w,h,z=0])=>[d*w*sin(open),y,z+h*cos(open)]);
  m.line(ends,girl?.016:.009,edge,girl?KNIT:NYLON,27);
  m.line(ends.map(([x,y,z])=>[x-d*(girl?.009:.004),y,z+.006]),girl?.009:.0028,girl?cream:zip,girl?KNIT:METAL,32);
  if(girl){
   if(d===1)for(let i of [1,3,5,6,8]){
    const [x,y,z]=ends[i];
    m.oval(x,y,z+.017,.014,.015,.006,0x926246,METAL);
    m.oval(x,y,z+.024,.008,.009,.003,honey,METAL);
   }
  }else{
   m.line([[d*.168,.922,.082],[d*.124,1.062,.11]],.007,black);
   m.block(d*.128,1.039,.119,.01,.032,.008,zip,METAL);
   m.line([[d*.1,1.212,.139],[d*.112,1.103,.105]],.006,black);
  }
 }
 if(girl){
  m.loft([[.783,.219,.186],[.788,.226,.196],[.833,.225,.192],[.839,.222,.188]],rib,KNIT,64,1,fold,open);
  m.loft([[1.004,.147,.118],[1.038,.144,.117]],leather);
  buckle(m,0,1.021,.132,.024,.017,honey);
  handbag(m);
 }else{
  m.loft([[1.213,.111,.046,-.136],[1.288,.173,.098,-.113],[1.361,.174,.122,-.072],
    [1.399,.143,.123,-.06],[1.403,.129,.111,-.062],[1.354,.088,.094,-.04]],coat,NYLON,42,1,fold,.55);
  m.loft([[1.395,.144,.126,-.06],[1.407,.144,.124,-.06]],0x756871,0,36,1,null,.55);
  m.loft([[.76,.132,.103],[.817,.17,.13],[.936,.165,.116]],pants,NYLON);
  backpack(m);
 }
}
function skirt(parent,mat){
 const m=new Sculpt();
 const folds=(p,a,t)=>{
  const f=(1-.52*t)*(.014*sin(20*a)+.004*sin(40*a));
  p.z+=f*cos(a);p.x+=f*sin(a);p.y+=.007*sin(6*a)*(1-t);
 };
 const rows=Array.from({length:19},(_,i)=>{
  const t=i/18,k=pow(1-t,1.14);
  return [.675+t*.334,.147+.097*k,.109+.113*k];
 });
 m.loft(rows,(u,t)=>tint(0x805f55,1-.3*t),PLAID,160,1,folds);
 m.loft([[.667,.204,.19],[.676,.244,.222]],0x42333b,0,120,1,(p,a)=>folds(p,a,0));
 const mesh=m.attach(parent,mat,0,HIP,0);
 return mesh;
}
function arm(parent,mat,girl,d){
 const m=new Sculpt(),x=(girl?.177:.183)*d,y=1.28;
 const c=girl?cream:coat,k=girl?KNIT:NYLON;
 const rings=[[.94,.052],[.965,.069],[1.008,.062],[1.022,.073],[1.068,.062],[1.096,.08],[1.129,.074],[1.215,.071],[1.263,.078],[1.301,.069],[1.327,.046],[1.338,.003]];
 m.loft(rings.map(([y,r])=>[y,r,r*.97,0,0]),c,k,24,1,(p,a,t)=>{p.y+=.008*sin(a*3+t*13);p.x+=.0035*sin(a*6+t*8)});
 if(!girl){
  m.block(d*.067,1.184,0,.014,.081,.043,hem);
  m.block(d*.076,1.211,0,.008,.019,.047,zip,METAL);
 }
 // Arm sections use a common axis down the shoulder, with the elbow as child.
 const upper=m.attach(parent,mat,0,y,0);upper.scale.set(.9,1.04,.93);upper.position.set(x,y-HIP,0);
 const fore=new Sculpt();
 const cuff=girl?.77:.91;
 fore.loft([[cuff,.037,.042],[cuff+.016,.049,.049],[cuff+.057,.052,.053],
  [cuff+.073,.069,.071],[.956,.068,.067],[.983,.072,.074],[1.026,.056,.062]],c,k,22,1,(p,a,t)=>{p.y+=.007*sin(a*2+t*12)});
 fore.loft([[cuff-.004,.044,.044],[cuff+.042,.052,.055]],girl?rib:hem,k);
 fore.loft([[.748,.025,.031],[.838,.032,.038],[.949,.037,.038]],skin,SKIN);
 if(!girl&&d<0){
  fore.loft([[.765,.032,.039],[.793,.032,.041]],black);
  fore.block(d*.032,.78,.002,.012,.04,.046,0x111321,METAL);
 }
 fore.oval(0,.729,.004,.026,.058,.037,skin,SKIN);
 fore.line([[-.013*d,.747,.02],[-.027*d,.716,.041],[-.024*d,.7,.044]],[.013,.01,.005],skin,SKIN);
 for(let j=0;j<4;j++){
  const z=-.023+.015*j;
  fore.line([[0,.709,z],[-.004*d,.672,z],[-.014*d,.655+.003*abs(2-j),z+.005]],[.009,.007,.004],skin,SKIN);
 }
 const lower=fore.attach(upper,mat,0,.996,0);lower.position.y=.996-y;
 return {upper,lower};
}
function trainer(parent,mat,girl){
 const s=new Sculpt(),mid=girl?0xd7bfb0:0xb9afb2;
 s.loft([[.004,.051,.117,.048],[.011,.061,.13,.048],[.032,.062,.131,.048],[.042,.062,.13,.048]],0x68616a,0,24,.72);
 s.loft([[.014,.062,.132,.048],[.04,.065,.132,.048],[.056,.061,.128,.048]],white,0,28,.72);
 s.loft([[.049,.061,.125,.05],[.072,.058,.119,.048],[.085,.057,.104,.035],
  [.111,.056,.077,.009],[.132,.051,.063,.003],[.132,.038,.053]],0xe3dbd8,0,26,.78);
 s.loft([[.049,.057,.05,.122],[.06,.056,.052,.121],[.079,.042,.038,.117],[.084,.018,.024,.113]],white);
 for(let d of sides){
  s.line([[d*.036,.055,.153],[d*.058,.06,.105],[d*.055,.081,.028],[d*.046,.087,-.041]],.006,mid);
  s.line([[d*.057,.057,.009],[d*.058,.083,-.015],[d*.051,.097,-.035]],.012,0x716973);
 }
 for(let i=0;i<5;i++){
  s.line([[-.029,.091+.008*i,.118-.016*i],[0,.099+.009*i,.111-.016*i],[.029,.095+.008*i,.105-.016*i]],.0038,white);
 }
 s.block(0,.129,.055,.041,.025,.013,mid);
 const foot=s.attach(parent,mat,0,ANKLE,0);foot.position.y=ANKLE-KNEE;
 return foot;
}
function leg(parent,mat,girl,d){
 const top=new Sculpt(),shin=new Sculpt();
 if(girl){
  top.loft([[.543,.06,.064],[.59,.068,.073],[.681,.075,.084],
   [.77,.079,.091],[.871,.076,.09],[.908,.05,.059]],skin,SKIN);
  top.loft([[.447,.053,.057],[.477,.054,.058],[.526,.063,.069],[.567,.068,.074]],socks);
  top.loft([[.548,.07,.076],[.568,.071,.077]],0x41383f);
  shin.loft([[.07,.036,.036],[.161,.034,.039],[.256,.043,.052,-.012],[.329,.058,.071,-.017],
   [.363,.058,.068,-.014],[.443,.051,.056],[.484,.053,.057],[.51,.049,.05]],socks);
 }else{
  const pleat=(p,a,t)=>{p.y+=.012*cos(3*a+12*t);p.x+=.004*sin(7*a+4*t)};
  top.loft([[.427,.072,.082],[.481,.08,.089],[.511,.081,.09],[.538,.076,.091],
   [.569,.084,.094],[.71,.091,.111],[.826,.092,.115],[.896,.086,.104]],pants,NYLON,24,1,pleat);
  top.block(d*.09,.654,.008,.03,.166,.121,0x403c46,NYLON);
  top.block(d*.107,.719,.008,.021,.047,.137,0x4b454d);
  top.block(d*.109,.63,.008,.009,.117,.021,hem);
  top.oval(d*.12,.706,.012,.006,.007,.007,zip,METAL);
  shin.loft([[.106,.034,.042],[.19,.039,.044]],0xd8cfc3);
  shin.loft([[.142,.046,.054],[.185,.054,.065]],hem,KNIT);
  shin.loft([[.168,.052,.056],[.19,.069,.075],[.222,.074,.08],[.245,.062,.072],[.263,.067,.077],
    [.294,.065,.074],[.374,.075,.087,-.008],[.437,.073,.082],[.474,.082,.09],[.513,.073,.078]],pants,NYLON,24,1,pleat);
 }
 const thigh=top.attach(parent,mat,0,HIP,0);thigh.position.x=d*(girl?.082:.09);
 const calf=shin.attach(thigh,mat,0,KNEE,0);calf.position.y=KNEE-HIP;
 return {thigh,calf,foot:trainer(calf,mat,girl)};
}
export function outfit(root,mat,girl){
 const m=new Sculpt();clothes(m,girl);
 const body=m.attach(root,mat,0,HIP,0);
 const sx=girl?.785:.83,sz=girl?.8:.85;
 body.geometry.scale(sx,1,sz);
 const pleats=girl?skirt(root,mat):null;
 if(pleats)pleats.scale.set(.76,1,.79);
 const legs=sides.map(d=>leg(root,mat,girl,d));
 for(const {thigh,calf,foot} of legs){
  thigh.position.x*=girl?.80:.835;
  thigh.geometry.scale(girl?.77:.82,1.086,sz);
  calf.position.y=-UPPER;calf.geometry.scale(girl?.77:.82,1.086,sz);
  foot.position.y=-LOWER;foot.geometry.scale(.89,1,.9);
 }
 const arms=sides.map(d=>arm(body,mat,girl,d));
 for(const {upper} of arms){
  upper.position.x*=sx;upper.scale.x*=sx;upper.scale.z*=sz;
 }
 return {body,pleats,arms,legs};
}
