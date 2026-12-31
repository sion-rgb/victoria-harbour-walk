import {response} from './finish.js';
import * as T from 'three';
import {expressionMap} from './expressions.js';
import {streetShader} from './lamps.js';

export const {sin,cos,PI,pow,abs}=Math,tau=2*PI;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const rgb=c=>[(c>>16)/255,(c>>8&255)/255,(c&255)/255];
export const tint=(c,k)=>rgb(c).map(x=>x*k);
export const SKIN=1,HAIR=2,METAL=3,PLAID=4,KNIT=5,FACE=6,NYLON=7,FRINGE=8,CLOTH=9;
const signed=(x,e)=>Math.sign(x)*pow(abs(x),e);

// A single indexed mesh per joint. All dimensions are metres in the character's rest pose.
export class Sculpt {
 constructor(){this.p=[];this.colors=[];this.uvs=[];this.indices=[];this.seams=[]}
 grid(cols,rows,closed,point,col,kind=0){
  // Patterns need both u=0 and u=1. Share their shading, never interpolate
  // the entire fabric or a hair highlight across the closing triangle.
  const split=closed&&(kind===PLAID||kind===KNIT||kind===HAIR||kind===CLOTH);
  const start=this.p.length/3,n=cols+Number(!closed||split);
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
   const u=split&&i===cols?0:i/cols,t=j/rows,p=point(u,t,i,j);
   if(split&&i===cols)this.seams.push(start+n*j,start+n*j+cols);
   const tone=typeof col==='function'?col(u,t,i,j):col;
   this.p.push(p.x,p.y,p.z);
   this.colors.push(...(typeof tone==='number'?rgb(tone):tone));
   this.uvs.push(i/cols,t,kind);
   if(j<rows&&i<cols){
    const a=start+n*j+i,b=start+n*j+(i+1)%n;
    this.indices.push(a,b,a+n,b,b+n,a+n);
   }
  }
 }
 // Sections are [height, half width, half depth, centre z, centre x].
 loft(rings,c,kind=0,n=28,power=1,mod=null,open=0){
  this.grid(n,rings.length-1,!open,(u,t,i,j)=>{
   const [y,w,d,z=0,x=0]=rings[j],a=open+(tau-2*open)*u;
   const p=v(x+w*signed(sin(a),power),y,z+d*signed(cos(a),power));
   if(mod)mod(p,a,t,j);
   return p;
  },c,kind);
 }
 oval(x,y,z,w,h,d,c,kind=0,tilt=0,n=16){
  this.grid(n,Math.ceil(n/2),true,(u,t)=>{
   const a=u*tau,b=(t-.5)*3.139;
   const X=w*cos(b)*sin(a),Y=h*sin(b);
   return v(x+X*cos(tilt)-Y*sin(tilt),y+Y*cos(tilt)+X*sin(tilt),z+d*cos(a)*cos(b));
  },c,kind);
 }
 line(points,r,c,kind=0,steps=0,sides=7,flat=1){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  const segments=steps||Math.max(1,(points.length-1)*3);
  const at=path.getPoints(segments),dir=v(),normal=v(),bin=v();
  const radii=typeof r==='number'?[r,r]:r;
  this.grid(sides,segments,true,(u,t,i,j)=>{
   if(!i){
    dir.subVectors(at[Math.min(j+1,segments)],at[Math.max(j-1,0)]).normalize();
    if(!j)normal.copy(abs(dir.x)>.9?v(0,0,1):v(1));
    bin.crossVectors(dir,normal).normalize();
    normal.crossVectors(bin,dir).normalize();
   }
   const f=t*(radii.length-1),k=Math.min(Math.floor(f),radii.length-2);
   const radius=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
   return at[j].clone().addScaledVector(normal,radius*cos(tau*u)).addScaledVector(bin,flat*radius*sin(tau*u));
  },c,kind);
 }
 block(x,y,z,w,h,d,col,kind=0){
  const r=Math.min(.009,h*.16);
  this.loft([[y-h/2,w*.43,d*.39,z,x],[y-h/2+r,w*.5,d*.5,z,x],
   [y+h/2-r,w*.5,d*.5,z,x],[y+h/2,w*.43,d*.39,z,x],[y+h/2+.0003,.001,.001,z,x]],col,kind,12,.34);
 }
 attach(parent,mat,x=0,y=0,z=0){
  const geom=new T.BufferGeometry();
  const attr=data=>new T.Float32BufferAttribute(data,3);
  geom.setAttribute('position',attr(this.p));geom.setAttribute('tone',attr(this.colors));
  geom.setAttribute('detail',attr(this.uvs));geom.setIndex(this.indices);
  geom.translate(-x,-y,-z);geom.computeVertexNormals();
  const normals=geom.getAttribute('normal'),left=v(),right=v();
  for(let k=0;k<this.seams.length;k+=2){
   const i=this.seams[k],j=this.seams[k+1];
   left.fromBufferAttribute(normals,i).add(right.fromBufferAttribute(normals,j)).normalize();
   normals.setXYZ(i,left.x,left.y,left.z);normals.setXYZ(j,left.x,left.y,left.z);
  }
  geom.computeBoundingSphere();
  const m=new T.Mesh(geom,mat);m.name='Walker';parent.add(m);
  return m;
 }
}

export function wardrobe(uniforms,customAtlas=null){
 const {day,night,streetMap,sunMap,sunMatrix,clock}=uniforms;
 const atlas=customAtlas||expressionMap();
 return new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{day,night,clock,embrace:{value:0},kiss:{value:0},shellLight:uniforms.shellLight||{value:v()},streetMap,sunMap,sunMatrix,portraits:{value:atlas}},
  vertexShader:`
   attribute vec3 tone,detail;
   varying vec3 color,norm,wp,pattern;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    norm=vec3(normalMatrix*normal)*mat3(viewMatrix);
    pattern=detail;color=tone;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:response+`
   uniform float day,night,clock,embrace,kiss;
   uniform vec3 shellLight;
   uniform mat4 sunMatrix;
   uniform sampler2D sunMap,portraits;
   varying vec3 color,norm,wp,pattern;
   ${streetShader}
   float stripe(float phase,float halfWidth){
    float w=clamp(fwidth(phase)*.45,.002,.22);
    return 1.-smoothstep(halfWidth-w,halfWidth+w,abs(fract(phase)-.5));
   }
   // Work in the portrait's eye-line coordinates. Keep glints within the
   // iris and fade sub-pixel details into the existing painted texture.
   float spot(vec2 p,vec2 radii){
    p/=radii;
    return 1.-smoothstep(.12,1.,dot(p,p));
   }
   vec3 expression(vec2 p,float boy){
    ${customAtlas?`// Second pair uses two open portraits with closed lids directly below.
    vec2 faceUV=vec2(clamp((p.x+82.)/164.,.006,.994)+boy,(p.y+72.)/164.)*.5;
    float phase=mod(clock+.65*boy,3.93+.38*boy);
    float blink=max(embrace,1.-smoothstep(.021,.095,abs(phase-2.1)));
    vec3 still=texture2D(portraits,faceUV,-.45).rgb;
    return mix(still,texture2D(portraits,faceUV+vec2(0.,.5),-.45).rgb,blink);
    `:`
    vec2 sampleAt=p;
    // Keep the upper lid clear of the glasses and soften the smile corners.
    sampleAt.y+=boy*(.63-.062*p.y)*(1.-smoothstep(5.,11.,abs(p.y)));
    sampleAt.y-=boy*.105*(abs(p.x)-23.)*spot(vec2(abs(p.x)-25.,p.y+16.),vec2(21.,7.));
    sampleAt.y-=(1.-boy)*.91*spot(p-vec2(0.,48.),vec2(28.,17.));
    // The source portrait was turned: re-centre each iris within its own
    // socket, leaving the eyebrows, hairline and closed lids in place.
    vec2 eye=p-vec2(sign(p.x)*mix(34.,25.,boy),0.);
    float irisShift=mix(.59,1.84,step(0.,p.x));
    sampleAt.x-=boy*irisShift*spot(eye,vec2(14.,9.));
    vec2 uv=(vec2(96.+192.*boy,320.)+1.36*sampleAt)/vec2(768.,640.);
    float phase=mod(clock+.94*boy,3.89+.83*boy);
    float blink=max(embrace,1.-smoothstep(.027,.112,abs(phase-2.47)));
    float scale=clamp(fwidth(p.y),.6,4.3);
    vec3 c=texture2D(portraits,uv,-.56).rgb;
    if(boy>.5 && p.x>0. && p.y<41.){
     // Correct the foreshortened inner corner and the painted shadow on
     // the far nostril. Keep the original catchlights and skin variation.
     float corner=spot(p-vec2(13.,1.),vec2(8.5,9.));
     float nose=spot(p-vec2(6.,29.),vec2(14.,13.))*smoothstep(0.,5.,p.x);
     vec2 opposite=vec2((288.-1.36*p.x)/768.,uv.y);
     c=mix(c,texture2D(portraits,opposite,-.56).rgb,max(corner,.78*nose));
    }
    float noseTip=boy*spot(p-vec2(0.,32.),vec2(11.,5.));
    c=mix(c,vec3(.984,.826,.735),.17*noseTip);
    c+=vec3(.055,.043,.038)*boy*spot(p-vec2(0.,26.),vec2(2.3,2.));
    float orbit=spot(eye,vec2(25.-5.*boy,17.-6.*boy));
    if(abs(p.y)<20.){
     // Closed lids are two columns to the right on the same row.
     float lid=blink*(1.-smoothstep(13.,20.,abs(p.y)));
     vec3 closed=texture2D(portraits,uv+vec2(.5,0.),-.39).rgb;
     c+=orbit*(c-vec3(.57,.42,.39))*.084;
     // Taper the outer eyelashes into the existing painted lash line.
     float wing=smoothstep(50.,59.,abs(p.x));
     float tip=abs(p.y+.6+3.*wing);
     float lash=(1.-smoothstep(.22,1.1,tip/(3.7-3.3*wing+.15*scale)))
      *smoothstep(48.,55.,abs(p.x))*(1.-smoothstep(57.,61.,abs(p.x)));
     c=mix(c,vec3(.22,.101,.083),lash*(1.-boy));
     float r=mix(10.,6.85,boy);
     vec2 iris=eye/r;
     float arc=spot(iris-vec2(.0,.56),vec2(.83,.47));
     c+=vec3(.077,.04,.02)*arc;
     float size=1.68-.61*boy;
     float glint=spot(eye+vec2(.27,.24)*r,vec2(size+.22*scale));
     float spark=spot(eye-vec2(.38,.25)*r,vec2(.61*size+.12*scale));
     c=mix(c,vec3(1.,.986,.905),(.88-.19*boy)*min(1.,glint+.58*spark));
     c=mix(c,closed,lid);
    }
    vec2 cheek=vec2(abs(p.x)-mix(41.,37.,boy),p.y-17.);
    float warmth=spot(cheek,vec2(24.,13.))*(1.-.63*boy);
    c+=vec3(.016,-.018,-.01)*warmth;
    c+=vec3(.003,.019,.017)*spot(cheek,vec2(25.,11.))*boy;
    c+=vec3(.038,.029,.023)*spot(cheek+vec2(4.,2.),vec2(4.2,1.75))*warmth;
    float lip=spot(p-vec2(-1.5,mix(63.,55.,boy)),vec2(4.,1.42));
    c+=vec3(.094,.084,.071)*lip*(1.-.84*boy);
    return c;
    `}
   }
   void main(){
    vec3 N=normalize(norm),V=normalize(cameraPosition-wp),L=normalize(vec3(-66.,130.,58.));
    if(dot(N,V)<0.)N=-N;
    int kind=int(pattern.z+.5);
    vec3 c=color;
    float a=pattern.x,b=pattern.y;
    if(kind==6){
     // Vertex colours encode facial exposure, atlas column and soft edge.
     vec3 face=expression(vec2(a,b),color.g);
     float blush=spot(vec2(abs(a)-37.,b-18.),vec2(18.,10.));
     face=mix(face,vec3(1.,.575,.486),blush*(.067-.032*color.g));
     float noseGlow=spot(vec2(a+.8,b-27.),vec2(3.3,2.6));
     face+=vec3(.048,.038,.03)*noseGlow;
     if(kiss>0.){
      // Soften the open smile into a small closed lip line.
      vec2 p=vec2(a,b-${customAtlas?'51.8':'50.5'});
      float region=(1.-smoothstep(.69,1.,length(p/vec2(28.,16.))))*kiss;
      vec3 skinTone=expression(vec2((a<0.?-1.:1.)*26.,b),color.g);
      float seam=abs(p.y-.013*p.x*p.x);
      float line=(1.-smoothstep(.27,1.35,seam))*(1.-smoothstep(5.,10.,abs(a)));
      vec3 lips=mix(skinTone,vec3(.818,.356,.34),.48*spot(p,vec2(11.,4.)));
      face=mix(face,mix(lips,vec3(.47,.189,.17),.88*line),region);
     }
     c=mix(${customAtlas?'mix(vec3(.996,.839,.749),vec3(.941,.737,.604),color.g)':'vec3(1.,.85,.749)'},face,color.b);
     c*=mix(vec3(.44,.141,.068),vec3(1.),color.r);
    }
    if(kind==8){
     float u=color.g,t=color.b;
     float stroke=55.*u+2.6*sin(5.*t+2.*u);
     float strand=(.052*sin(stroke)+.033*cos(1.7*stroke+3.*t))*(1.-smoothstep(.82,3.1,fwidth(stroke)));
     c=texture2D(portraits,vec2(a,b),-.52).rgb*(color.r+strand);
    }
    if(kind==4){
     float x=a*14.,y=b*4.2;
     c*=1.-.184*(stripe(x,.21)+stripe(y,.17));
     c+=vec3(.117,.095,.083)*(stripe(x+.29,.034)+stripe(y-.28,.033));
     c+=vec3(.175,.128,.069)*(stripe(x-.34,.016)+stripe(y+.32,.016));
     vec2 tile=vec2(238.+40.*(1.-2.*abs(2.*fract(a*4.)-1.)),455.+174.*(1.-b));
     c=mix(c,texture2D(portraits,tile/vec2(768.,640.)).rgb,.49);
    }
    if(kind==9){
     vec3 cloth=texture2D(portraits,vec2(a,b),-.25).rgb;
     c=mix(c,cloth,.77)*(.962+.096*smoothstep(-.48,.54,N.y));
    }
    if(kind==5)c*=1.-.048*stripe(a*52.,.164)-.024*stripe(a*26.+.08*sin(b*38.),.05);
    if(kind==7)c*=.83+.22*smoothstep(-.32,.43,N.y);
    vec3 q=(sunMatrix*vec4(wp,1.)).xyz*.5+.5;
    float shade=step(texture2D(sunMap,q.xy).r+.00065,q.z);
    float shine=(1.-.70*shade)*smoothstep(-.38,.85,dot(N,L));
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    vec3 ambient=mix(vec3(.765,.651,.627),vec3(.735,.766,.825),day);
    ambient=mix(ambient,vec3(.515,.552,.723),night);
    vec3 key=mix(vec3(.36,.25,.171),vec3(.317,.293,.246),day)*(1.-.73*night);
    vec3 light=ambient*(.955+.133*N.y)+key*shine;
    light+=streetLight(wp,N)*.51;
    if(kind==6||kind==1){
     vec3 fill=mix(vec3(1.0,.94,.918),vec3(.99,1.,1.),day)-night*vec3(.19,.168,.073);
     light=mix(light,fill,kind==6?.72:.39);
    }
    float spec=clamp(dot(normalize(V+L),N),0.,1.);
    vec3 outColor=c*light;
    if(kind==6){
     // Shade the far cheek and jaw, preserving the painted irises.
     float contour=smoothstep(.21,.86,rim)*smoothstep(14.,44.,b);
     outColor*=vec3(1.034,1.,1.005)-vec3(.154,.265,.315)*smoothstep(.28,.94,rim)
      -vec3(.053,.111,.151)*smoothstep(.31,.9,-N.y)-vec3(.23,.26,.26)*contour;
    }
    if(kind==8){
     outColor=c*mix(light,vec3(1.,.98,.973),.49-.25*night);
     float sheen=1.-smoothstep(.0,.26,abs(N.y-.39-.035*sin(color.g*53.+color.b*7.)));
     outColor+=vec3(.083,.069,.056)*pow(spec,12.)+sheen*vec3(.081,.056,.036)*(.35+shine);
    }
    if(kind==2){
     // Fine variation across a lock and a soft, broken satin highlight.
     float streak=sin(31.416*a+1.9*sin(b*5.))+sin(50.265*a-2.3*b);
     float gloss=exp(-pow(abs(N.y-.34+.026*streak+.13*V.y)*5.1,2.));
     float filament=.5+.5*cos(125.664*a+2.*sin(6.*b)+streak);
     float weave=1.-smoothstep(.004,.027,fwidth(a));
     outColor*=.95+.056*streak+weave*.18*(filament-.5);
     outColor+=vec3(.159,.12,.101)*gloss*(.47+shine)*(.9+.58*filament*weave)+.049*pow(spec,7.);
    }
    if(kind==2||kind==8){
     float edge=smoothstep(.13,.95,rim)*(.29+.71*max(N.y,0.));
     outColor+=edge*mix(vec3(.36,.214,.135),vec3(.15,.192,.271),night);
    }
    if(kind==9||kind==5||kind==4){
     float detail=1.-smoothstep(.004,.039,fwidth(a));
     float threads=sin(268.*a+3.*sin(38.*b))*cos(173.*b);
     float fibre=pow(1.-abs(dot(N,V)),4.);
     outColor*=1.+.029*threads*detail;
     outColor+=vec3(.069,.064,.057)*fibre*(.36+.64*shine);
    }
    if(kind==3)outColor+=.44*pow(spec,18.)+.095*rim;
    if(kind==5||kind==9)outColor+=vec3(.047,.042,.038)*rim;
    if(kind==7)outColor+=vec3(.065,.066,.086)*pow(spec,6.);
    outColor+=rim*mix(vec3(.17,.134,.112),vec3(.137,.174,.283),night)*(.55+.41*N.y)*(kind==8?.45:kind==6?.08:1.);
    outColor+=shellLight*(.29+.74*rim+.29*max(0.,N.y));
    gl_FragColor=vec4(vhGrade(outColor,day,night),1.);
   }`
 });
}
