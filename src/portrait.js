import {Sculpt,v,tint,sin,cos,abs,PI,tau,pow,SKIN,HAIR,METAL,FACE} from './sculpt.js';
import {rng} from './kit.js';

const skin=0xffd8c1,ear=0xeaa18b,gold=0xd79756;
const cocoa=0x55372f,ink=0x241f27,petal=0xffeee3;
const clamp=x=>Math.min(1,Math.max(x,0));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Smooth skull, temples, cheeks and jaw in the head's local frame. The
// profile continues above the brows and under the hairline on both sides.
function face(m,girl){
 const width=girl?.091:.092,height=girl?.117:.124;
 const rows=58,cols=84;
 function surface(a,t){
  const h=1-2.16*t;
  const jaw=clamp((h-.125)/.875);
  const forehead=clamp((-h-.21)/.95);
  const radius=pow(Math.max(.00005,1-pow(jaw,girl?1.49:1.77)),girl?.704:.655)*
    Math.sqrt(Math.max(.00005,1-forehead*forehead));
  const x=width*sin(a)*radius,y=-height*h;
  const chin=.069*pow(jaw,1.58);
  // Flatten the area around the eyes without flattening the temples.
  const depth=cos(a),front=clamp(depth);
  let z=chin+(.108*radius+.006)*depth+.013*front*(1-front);
  if(front>0){
   const bump=(cx,cy,w,d)=>Math.exp(-(((abs(x)-cx)/w)**2+((y-cy)/d)**2));
   z+=.003*bump(.05,-.026,.024,.017)-.0022*bump(.039,0,.022,.014);
   z+=(girl?.010:.014)*bump(0,-.031,.011,.014)+.006*bump(0,-.012,.01,.026);
   z+=.003*bump(0,-.063,.023,.011);
  }
  return v(x,y,z);
 }
 const offset=m.uvs.length;
 m.grid(cols,rows,true,(u,t)=>surface((u-.5)*tau,t),(u,t)=>{
  const a=(u-.5)*tau;
  const falloff=1-.085*smooth((t-.607)*5)-.062*(1-smooth(t*8));
  return [falloff,girl?0:1,1-smooth((abs(a)-.98)/.48)];
 },FACE);
 for(let k=offset;k<m.uvs.length;k+=3){
  m.uvs[k]=clamp(.5+5*m.p[k]);
  m.uvs[k+1]=Math.max(.01,Math.min(.985,.4-5*m.p[k+1]));
 }
 for(const d of [-1,1]){
  m.oval(d*.09,-.026,.001,.016,.029,.016,skin,SKIN,-d*.24);
  m.oval(d*.097,-.023,.008,.008,.016,.008,ear,SKIN);
  if(girl){
   m.line([[d*.097,-.041,.011],[d*.102,-.070,.021]],.0018,gold,METAL);
   flower(m,d*.102,-.071,.022,.014);
  }
 }
 if(!girl)spectacles(m);
}

function spectacles(m){
 const frame=0x24212a;
 for(const d of [-1,1]){
  const path=[[.009,.007,.123],[.015,.015,.122],[.042,.018,.119],[.071,.015,.107],
   [.079,.01,.101],[.078,-.004,.10],[.071,-.02,.103],[.05,-.023,.112],
   [.024,-.022,.119],[.014,-.016,.122],[.009,.007,.123]];
  m.line(path.map(([x,y,z])=>[d*x*.968,y-.001,z]),[.0024,.0027,.0024,.00184,.0017,.0024],frame,0,38,7);
  m.line([[.074*d,.008,.103],[.088*d,.009,.087],[.095*d,.005,.041],
   [.099*d,.002,-.012],[.098*d,-.012,-.030]],.0027,frame,0,14);
  m.oval(.077*d,.009,.102,.0021,.0014,.0019,0xd6b98f,METAL,0,9);
 }
 m.line([[-.01,.006,.123],[0,.009,.124],[.01,.006,.123]],.0026,frame,0,8);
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
function crown(m,girl,strand,rand){
 function shell(a,t,r=1){
  const k=1-cos(a);
  const edge=(girl?.53:.521)-(girl?1.48:1.46)*smooth((k-.065)/1.53)+.027*sin(7*a);
  const lat=PI*.5-(PI*.5-edge)*t;
  const f=1+(.013*sin(a*11+2*t)+.009*cos(a*7-2*t))*t;
  return v(sin(a)*cos(lat)*.111*f*r,.032+sin(lat)*.121*r,cos(a)*cos(lat)*.131*r-.01);
 }
 const base=girl?0x422b2c:0x211c26;
 m.grid(64,22,true,(u,b)=>shell(tau*u,b),(u,t)=>tint(base,.95+.09*sin(96*u+7*t)),HAIR);
 const point=(a,t,r)=>shell(a,t,r).toArray();
 const count=girl?22:26;
 for(let i=0;i<count;i++){
  const a=.98+(tau-1.96)*i/(count-1);
  const sweep=(girl?.49:.78)*sin(a+.37);
  const wave=rand(-.11,.11),end=rand(.915,1.08);
  const tip=point(a+wave,end,rand(1.02,1.105));
  tip[1]-=girl?.049:rand(.002,.023);
  lock(m,[point(a+sweep,.06,1.04),point(a+sweep*.6,.32,1.064),point(a+sweep*.22,.62,1.074),
   point(a,.83,1.064),tip],rand(.018,.027),strand(),13,.62);
  if(!girl&&i%2===0){
   const flick=point(a+.19,.82,1.105);
   flick[0]*=1.09;
   lock(m,[point(a-.26,.22,1.04),point(a-.16,.42,1.135),
    point(a+.04,.655,1.121),flick],.014,strand(),11);
  }
 }
}

// Swept, unequal locks fan out from a single part. The finer flyaways
// follow the outside of the larger waves instead of forming a second fringe.
function fringe(m,strand){
 const bang=(path,r,c=strand())=>lock(m,path,r,c,22,.45);
 bang([[-.031,.145,.006],[-.06,.123,.077],[-.074,.083,.103],[-.086,.024,.098],[-.111,-.023,.072]],.025);
 bang([[-.023,.149,.016],[-.045,.13,.088],[-.057,.074,.122],[-.068,.031,.115],[-.091,-.006,.087],[-.118,-.026,.065]],.021);
 bang([[-.03,.151,.023],[-.026,.138,.076],[-.029,.092,.119],[-.038,.048,.126],[-.064,.021,.112],[-.088,.003,.092]],.018);
 bang([[-.033,.143,.022],[-.014,.136,.085],[-.004,.089,.128],[-.008,.057,.132],[-.033,.031,.121]],.013);
 bang([[-.025,.147,.021],[.007,.132,.084],[.019,.09,.122],[.015,.056,.129],[-.003,.031,.122],[-.013,.022,.116]],.02);
 bang([[-.023,.149,.033],[.014,.131,.086],[.031,.097,.119],[.032,.065,.123],[.021,.043,.122],[.005,.031,.122]],.014);
 bang([[-.029,.145,.013],[.026,.134,.075],[.063,.093,.101],[.082,.053,.09],[.108,.008,.059],[.127,.003,.024]],.021);
 bang([[-.031,.15,.021],[.025,.132,.089],[.058,.103,.115],[.077,.074,.101],[.102,.046,.079],[.111,.005,.062]],.013);
 bang([[-.017,.137,.051],[-.001,.115,.105],[.009,.077,.133],[.003,.042,.135],[-.021,.028,.12]],.0036,0x866055);
 bang([[-.045,.109,.103],[-.058,.062,.121],[-.07,.014,.113],[-.102,-.022,.085]],.004,0x886057);
 bang([[.029,.131,.059],[.077,.101,.103],[.094,.074,.088],[.12,.043,.063]],.005,0x764c43);
 for(const d of [-1,1]){
  bang([[d*.047,.128,.025],[d*.086,.083,.065],[d*.098,.011,.053],
   [d*.086,-.044,.052],[d*.092,-.078,.065]],.012);
  bang([[d*.064,.117,.037],[d*.103,.061,.05],[d*.101,-.004,.034],
   [d*.092,-.049,.045],[d*.105,-.094,.052]],.006);
 }
}
function sweptHair(m,strand){
 const wave=(path,r,c=strand())=>lock(m,path,r,c,18,.61);
 // High side part, with a broad open forehead over the right lens.
 wave([[.031,.087,.089],[.019,.117,.112],[-.013,.102,.129],[-.054,.067,.118],[-.083,.024,.093]],.021);
 wave([[.035,.096,.086],[.017,.129,.107],[-.024,.112,.127],[-.053,.078,.122],[-.093,.056,.098],[-.116,.019,.066]],.02);
 wave([[.035,.096,.085],[.024,.13,.109],[-.016,.125,.134],[-.066,.09,.124],[-.098,.066,.093],[-.124,.043,.054]],.016);
 wave([[.035,.097,.093],[.031,.124,.109],[.008,.114,.126],[-.008,.079,.136],[-.039,.043,.124],[-.076,.019,.1]],.013);
 wave([[.039,.09,.092],[.027,.118,.114],[.011,.095,.129],[.011,.064,.127],[.018,.039,.115]],.008);
 wave([[.033,.097,.078],[.023,.144,.084],[-.018,.151,.11],[-.05,.128,.11],[-.101,.102,.082],[-.119,.085,.046]],.024);
 wave([[.031,.116,.056],[.004,.153,.067],[-.043,.146,.092],[-.077,.114,.115],[-.104,.086,.09],[-.132,.091,.068]],.015);
 wave([[.036,.115,.048],[.016,.156,.044],[-.029,.17,.049],[-.082,.14,.073],[-.102,.123,.048]],.014);
 wave([[.034,.101,.079],[.059,.121,.083],[.084,.109,.08],[.103,.077,.065],[.119,.034,.029]],.023);
 wave([[.032,.095,.085],[.054,.105,.1],[.077,.085,.097],[.086,.046,.08],[.088,.005,.057]],.014);
 wave([[.036,.098,.082],[.066,.13,.064],[.103,.112,.047],[.124,.075,.031],[.134,.072,.007]],.017);
 wave([[.028,.104,.071],[.041,.148,.045],[.073,.144,.039],[.102,.112,.036]],.015);
 wave([[.035,.1,.089],[.024,.127,.121],[-.019,.108,.142],[-.059,.07,.136],[-.106,.059,.097]],.0041,0x514048);
 wave([[.023,.107,.097],[-.027,.071,.129],[-.04,.049,.131],[-.042,.03,.114]],.004);
 wave([[.061,.107,.09],[.086,.084,.095],[.104,.052,.067],[.11,.015,.044]],.005);
 wave([[.019,.146,.063],[-.012,.158,.098],[-.08,.129,.116],[-.117,.117,.073]],.0041,0x65525a);
 wave([[.021,.137,.061],[-.015,.151,.103],[-.047,.126,.127],[-.098,.094,.126],[-.132,.1,.074]],.006);
 wave([[.039,.104,.081],[.035,.141,.114],[-.008,.138,.136],[-.064,.111,.141],[-.092,.114,.124]],.005,0x4b4145);
 wave([[.026,.112,.113],[.012,.089,.135],[-.026,.063,.138],[-.059,.054,.136],[-.1,.024,.104]],.004);
 wave([[.07,.134,.059],[.105,.111,.063],[.124,.069,.049],[.11,.026,.021]],.005);
 for(const d of [-1,1]){
  wave([[d*.058,.113,.042],[d*.096,.077,.063],[d*.102,.02,.046],[d*.093,-.034,.033]],.013,ink);
  wave([[d*.084,.105,.009],[d*.112,.067,.036],[d*.112,.031,.032],[d*.126,.013,.027]],.008);
 }
}

function ribbon(m,strand){
 const center=-.068;
 m.oval(center,.121,-.111,.075,.07,.068,0x50342d,HAIR,.49,22);
 for(let i=0;i<10;i++){
  const a=i*tau/10;
  lock(m,[[center,.105,-.057],[center+.072*cos(a),.122+.064*sin(a),-.11],
   [center+.058*cos(a-.47),.121+.055*sin(a-.47),-.158],
   [center+.025*cos(a-1.7),.12+.022*sin(a-1.7),-.185],[center,.11,-.17]],.022,strand(),14,.69);
 }
 const rose=0xc57886;
 for(const d of [-1,1]){
  const loop=(u,t)=>{
   const l=Math.sin(u*PI),h=(t-.5)*(.033+.043*l);
   return v(center+d*(.005+.087*l),.075+.014*l+.01*sin(u*tau)+h,
    -.168-.026*sin(u*tau)-.013*l+.009*cos(t*tau)*l);
  };
  m.grid(21,7,false,loop,(u,t)=>tint(rose,.92+.15*cos(u*tau)+.105*cos(t*tau)));
  const tail=(u,t)=>{
   const x=d*(.057+.019*sin(4.5*u-.65)+.04*u)+.037*(t-.5);
   return v(center+x,.071-u*(d>0?.185:.173)+.016*abs(2*t-1)*u,
    -.188+.013*cos(6*u)-.015*sin(4*u)*d+.018*(t-.5)*sin(6*u));
  };
  m.grid(18,5,false,tail,(u,t)=>tint(rose,.97+.16*sin(6*u)+.063*cos(8*t)));
 }
 m.oval(center,.074,-.186,.022,.019,.018,0xd89098,0,-.23);
 m.oval(center,.075,-.202,.01,.011,.007,0xffdbab,METAL);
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
  const end=d<0?-.363:-.237;
  for(let j=0;j<3;j++){
   const f=j*.011,x=d*(.13+f);
   const path=[[x*.65,.055,-.022],[x*.87,-.021,-.042],[x*.82,-.096,.01],
    [x*.91,-.142,.103-f],[x*.72,-.187,.154-f*.65]];
   if(d<0)path.push([x*.63,-.225,.165-f],[x*.75,-.264+f,.184-f],
    [x*.65,end+.068+f,.175-f],[x*.489,end+.042+f,.164-f],[x*.284,end+.05+f,.158-f]);
   else path.push([x*.72,-.214,.123-f],[x*.82,end+f,.108-f]);
   lock(m,path,j===0?.02:.014,strand(),24,.66);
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
  flower(m,-.089,.062,.129,.024);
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
