import * as T from 'three';
import {Sculpt,v,tint,HAIR,METAL,cos,sin,PI,tau} from './sculpt.js';
import {face,lock,hairEdges} from './portrait.js';
import {place} from './bob.js';
import {rng} from './kit.js';

// The compact atlas is drawn once at selection. Its four quadrants share
// the same eye-line coordinate system as the two sculpted heads.
export function coastalExpressions(){
 const canvas=document.createElement('canvas');
 const tile=328;
 canvas.width=canvas.height=tile*2;
 const c=canvas.getContext('2d');
 const oval=(x,y,w,h,fill)=>{
   c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
 };
 const shade=(x,y,w,h,colour)=>{
   c.save();c.translate(x,y);c.scale(w,h);
   const brush=c.createRadialGradient(0,0,.01,0,0,1);
   brush.addColorStop(0,colour);brush.addColorStop(1,colour.slice(0,7)+'00');
   oval(0,0,1,1,brush);c.restore();
 };
 const path=(s,fill,weight=0)=>{
   const p=new Path2D(s);
   if(weight){c.lineWidth=weight;c.lineCap='round';c.strokeStyle=fill;c.stroke(p)}
   else{c.fillStyle=fill;c.fill(p)}
   return p;
 };
 for(const boy of [0,1])for(const closed of [0,1]){
   c.save();c.translate(tile*boy,tile*closed);c.scale(2,2);c.translate(82,72);
   const skin=boy?'#f1bd99':'#ffd6bf',brow=boy?'#522f27':'#372c39';
   c.fillStyle=skin;c.fillRect(-82,-72,164,164);
   shade(0,14,62,73,boy?'#ffdeb6ec':'#fff5deff');
   shade(0,56,40,22,'#fff3d8ac');
   for(const d of [-1,1]){
     c.save();c.scale(d,1);
     shade(boy?34:39,17,27,14,boy?'#df705d5f':'#fb758481');
     shade(38,18,14,7,'#ffcdc584');
     for(let i=0;i<4;i++)oval(29+i*3.9,16+sin(i*2.+d)*2.5,.74,.58,boy?'#ab604655':'#fff7e69a');
     c.translate(boy?26:32,0);
     if(boy)c.scale(.91,.78);
     shade(1,-7,25,14,'#8f39394a');
     path(boy?'M-19 -17 Q-17 -23 1 -25 Q12 -26 19 -21 Q10 -23 1 -21 Q-18 -15 -19 -17':'M-17 -19 Q-5 -29 12 -24 L19 -20 Q4 -25 -9 -20 Q-12 -18 -17 -19',brow);
     path('M-16 -6 Q-4 -17 13 -11','#ba745d89',.96);
     if(closed){
       path('M-16 2 Q-2 12 17 0 L20 -2 Q6 12 -12 6Z','#482032');
       path('M8 5 Q15 6 20 2',brow,1.35);
     }else{
       const shape='M-16 2 C-12 -10 6 -12 16 -4 Q18 8 2 10 Q-11 11 -16 2';
       const white=path(shape,'#fff7ed');
       c.save();c.clip(white);
       const cx=boy?-.6:-1,rad=boy?9.56:10.16;
       const iris=c.createLinearGradient(0,-7,0,10);
       iris.addColorStop(.05,'#2b1724');
       iris.addColorStop(.54,boy?'#784930':'#254758');
       iris.addColorStop(1,boy?'#fac474':'#7ee0ce');
       oval(cx,0,rad,rad+1,'#2b1c29');oval(cx,0,rad-1,rad-.04,iris);
       oval(cx,-1,rad*.55,rad*.72,'#211722');
       for(let k=0;k<9;k++){
         const a=.66+k*.235;
         oval(cx+rad*.74*cos(a),rad*.787*sin(a),.37,.86,'#fff3b659');
       }
       shade(-d*3,-3.55,4.7,4.7,'#ffecba9c');
       oval(cx-d*3,-4.05,2.18,2.04,'#fffdf3');oval(cx+d*4,4,1.04,1.2,'white');
       c.restore();
       path('M-16 3 C-13 -9 2 -15 15 -6 L21 -9 L16 -1 Q-2 -15 -16 3',brow);
       path('M-13 6 Q-1 14 12 6','#78433a9e',.84);
       if(!boy){
         path('M10 -7 Q14 -7 17 -12 Q17 -8 14 -6 L21 -10 Q19 -5 15 -4 L23 -5 Q19 -2 16 -1Z','#302132');
         path('M11 7 L14 8 M14 5 L17 5','#582c30',.91);
       }
     }
     c.restore();
   }
   shade(-2,24,6,12,'#bc68533e');
   shade(.4,boy?29:25,8,4.8,'#c75f5059');
   oval(1,22,1.22,1.57,'#fffbeb');
   path(boy?'M-5 30 Q0 33 4 30':'M-2 27 L-.7 28','#a15f51b0',.94);
   shade(0,60,14,3.8,'#a3524847');
   if(boy){
     path('M-18 48 Q-2 56 18 47 Q2 65 -18 48','#86413d');
     path('M-15 49.6 Q0 54.6 15 48.6 Q2 57.5 -15 49.6','#fff9eb');
     path('M-18 48 Q-2 55 17 47','#71322e',1.1);
   }else{
     shade(0,52,20,8,'#dd56647d');
     path('M-16 49 Q-4 53 0 51 Q4 52 16 48 Q1 62 -16 49','#dc7374');
     path('M-16 49 Q0 55 16 48','#91383e',1.64);
     oval(1,55,3.7,.78,'#fff4de');
     oval(45,17,.83,.87,'#8b5d54');
   }
   c.restore();
 }
 const atlas=new T.CanvasTexture(canvas);atlas.flipY=false;atlas.anisotropy=2;
 return atlas;
}

const {smoothstep}=T.MathUtils;
const brass=0xe7bb76;

// Run a parted cap from the crown to the hairline, keeping the brows clear.
// The perimeter changes height and depth as it passes around the nape.
function cap(m,girl,palette,rand){
 const point=(a,t,extra=0)=>{
   const edge=(girl?.51:.58)+.075*sin(a*4+.32)-(girl?1.34:1.45)*smoothstep(1-cos(a),.11,1.67);
   const b=PI*.5-(PI*.5-edge)*t;
   const r=cos(b)*(1+extra+.017*cos(a*14+t*2));
   return v((girl?.104:.098)*r*sin(a),.012+(girl?.149:.152)*sin(b)*(1+extra),
    (girl?.142:.134)*r*cos(a)-.009);
 };
 m.grid(68,18,true,(u,t)=>point(tau*u,t),(u,t)=>tint(palette[0],1+.048*cos(102*u+2*t)),HAIR);
 const side=(a,t,x)=>point(a,t,x).toArray();
 const shade=()=>palette[Math.floor(rand(0,palette.length))];
 for(let i=0;i<34;i++){
   const a=.45+(tau-.9)*i/33,sweep=.46*sin(a+.52);
   const tip=side(a+rand(-.084,.073),1,.015);
   tip[1]-=rand(.002,.031);
   lock(m,[side(a+sweep,.056,.01),side(a+.66*sweep,.3,.039),
     side(a+.26*sweep,.6,.061),side(a,.86,.038),tip],rand(.012,.019),shade(),12,.51);
 }
 return shade;
}
function bobCut(m,shade,rand){
 // Inward-turning silhouette just below the jaw, shorter at the nape.
 const shell=(u,t,extra=0)=>{
   const a=1.141+u*(tau-2.282);
   const length=.247+.014*sin(a*3+.32)+.005*cos(a*11.);
   const f=1-.225*(1-t)**5+.018*sin(t*4.8)-.072*t**4+extra;
   return v(.108*f*sin(a)+.004*t*cos(8*t+a),.093-length*t,
     .136*f*cos(a)-.013+.023*t*t);
 };
 m.grid(70,24,false,(u,t)=>shell(u,t),(u,t)=>tint(0x1e1c28,.88+.15*cos(14*u+1.7*t)),HAIR);
 for(let i=0;i<36;i++){
   const u=i/35,d=rand(-.022,.022);
   const a=(t,k)=>shell(u+d*t,t,k).toArray();
   const tip=a(rand(.946,1.073),.012);
   lock(m,[a(.052,-.14),a(.22,-.01),a(.5,.042),a(.82,.042),tip],rand(.012,.019),shade(),14,.45);
 }
 // Side parting and individual wisps, with one side pinned back.
 for(const d of [-1,1])for(let j=0;j<8;j++){
   const t=j/7;
   const strand=[[.027-.014*t,.147-.015*t,.014+.043*t],
     [d*.036+.013,.147-.039*t,.071+.018*t],
     [d*.077,.107-.044*t,.097+.008*t],
     [d*(.104-.015*t),.034-.024*t,.047+.038*t],
     [d*(.082+.019*t),-.092-.049*t,.045+.039*t]];
   if(d===1){
    strand[2]=[.089,.1-.021*t,.07+.015*t];
    strand[3]=[.109,.048-.016*t,.026+.019*t];
    strand[4]=[.094,-.046-.057*t,-.01+.027*t];
   }
   lock(m,strand,.016,shade(),18,.48);
 }
 for(let j=0;j<6;j++){
   const t=j/5;
   lock(m,[[.03,.15,.029],[-.004,.145-.023*t,.079],[-.04,.106-.04*t,.112],
     [-.068,.08-.053*t,.116],[-.093,.045-.093*t,.07+.032*t]],.016-t*.006,shade(),17,.4);
 }
 lock(m,[[.032,.145,.039],[.029,.11,.104],[.024,.067,.129],[.032,.029,.129]],.0042,0x2e2d3a);
 for(let i=0;i<12;i++){
   const t=i/11;
   lock(m,[[.042,.142,.024],[-.003+.042*t,.138-.026*t,.088],
    [-.056+.071*t,.1-.029*t,.116+.013*t],[-.079+.077*t,.06-.024*t,.098+.036*t],
    [-.087+.077*t,.001+.034*t+.011*sin(6*t),.073+.054*t]],.014,shade(),20,.42);
 }
 const clip=place(m,.087,.065,.084,.78);
 clip('barrette',brass,METAL);
 clip('barrette',0xffebce,METAL,-.003,-.013,.006,.75,.79,.88);
 for(const d of [-1,1]){
   m.line([[d*.092,-.039,.032],[d*.101,-.054,.052],[d*.097,-.069,.068]],.0019,brass,METAL);
   place(m,d*.097,-.078,.068,d*.29)('hoop',brass,METAL);
   m.oval(d*.097,-.091,.07,.006,.008,.006,0xffede4,METAL,0,12);
 }
}
function tousled(m,shade,rand){
 for(const d of [-1,1]){
   for(let i=0;i<13;i++){
     const t=i/12,k=rand(-.003,.005);
     const sweep=[
       [-.018,.151,.025+.017*t],[d*.029-.011,.161-.031*t,.057+.035*t],
       [d*(.061+.014*(1-t)),.141-.048*t,.082+.027*t],
       [d*(.102-.021*t),.115-.073*t,.047+.039*t],
       [d*(.121-.028*t),.102-.101*t+k,.011+.038*t]];
     sweep[2][1]+=.017*d; sweep[3][1]+=.009*d;
     lock(m,sweep,.018+k,shade(),17,.60);
   }
   for(let i=0;i<6;i++){
     const t=i/5;
     lock(m,[[d*.041,.143,.043],[d*.088,.103,.071-.058*t],
       [d*.102,.044,.044-.065*t],[d*(.089+.019*t),-.021-.023*t,.037-.063*t]],.009,shade(),13);
   }
 }
 for(let j=0;j<11;j++){
   const t=j/10;
   lock(m,[[-.043,.146,.05],[-.026+.065*t,.135+.004*t,.097],
     [-.011+.072*t,.084+.023*t,.127-.012*t],[.023+.054*t,.050+.011*t,.122-.024*t],
     [.01+.077*t,.015-.016*sin(t*5),.127-.049*t]],.013,shade(),16,.5);
 }
 // Loose curved tendrils break the outline without tilting the face.
 for(let j=0;j<5;j++){
   const t=j/4;
   lock(m,[[-.021,.128,.06],[.022+.035*t,.133,.104],[.051+.031*t,.091,.122-.04*t],
    [.041+.033*t,.036+.013*t,.112-.027*t],[.028+.05*t,.004+.018*t,.113-.039*t]],.011-t*.003,shade(),16,.46);
 }
 lock(m,[[-.014,.146,.048],[-.026,.119,.105],[-.054,.079,.106],[-.051,.025,.092]],.008,shade(),18);
 lock(m,[[-.008,.123,-.013],[.004,.181,.032],[.056,.178,.052],[.084,.143,.065]],.0039,shade(),20);
}
export function coastalHead(parent,mat,girl){
 const m=new Sculpt(),rand=rng(girl?225:921);
 face(m,girl,true);
 const tones=girl?[0x211e2b,0x272430,0x191a23,0x33303d,0x202434]:[0x54332c,0x623e2e,0x7a4a37,0x4c3028,0x6c4536];
 const shade=cap(m,girl,tones,rand);
 if(girl)bobCut(m,shade,rand);else tousled(m,shade,rand);
 hairEdges(m,girl,shade);
 const head=m.attach(parent,mat);
 if(girl)head.scale.set(.853,.853,.855);
 else head.scale.set(.859,.859,.84);
 return {head};
}
