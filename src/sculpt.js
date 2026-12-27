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
   [y+h/2-r,w*.5,d*.5,z,x],[y+h/2,w*.43,d*.39,z,x],[y+h/2+.0003,.001,.001,z,x]],col,kind,16,.34);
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

export function wardrobe(uniforms){
 const {day,night,streetMap,sunMap,sunMatrix,clock}=uniforms;
 const atlas=expressionMap();
 return new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{day,night,clock,streetMap,sunMap,sunMatrix,portraits:{value:atlas}},
  vertexShader:`
   attribute vec3 tone,detail;
   varying vec3 color,norm,wp,pattern;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    norm=vec3(normalMatrix*normal)*mat3(viewMatrix);
    pattern=detail;color=tone;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float day,night,clock;
   uniform mat4 sunMatrix;
   uniform sampler2D sunMap,portraits;
   varying vec3 color,norm,wp,pattern;
   ${streetShader}
   float stripe(float phase,float halfWidth){
    float w=clamp(fwidth(phase)*.45,.002,.22);
    return 1.-smoothstep(halfWidth-w,halfWidth+w,abs(fract(phase)-.5));
   }
   void main(){
    vec3 N=normalize(norm),V=normalize(cameraPosition-wp),L=normalize(vec3(-66.,130.,58.));
    if(dot(N,V)<0.)N=-N;
    int kind=int(pattern.z+.5);
    vec3 c=color;
    float a=pattern.x,b=pattern.y;
    if(kind==6){
     // Vertex colours encode facial exposure, atlas column and soft edge.
     vec2 uv=vec2((96.+192.*color.g+1.36*a)/768.,(320.+1.36*b)/640.);
     float phase=mod(clock+.94*color.g,3.89+.83*color.g);
     // Closed lids are two columns to the right, on the same row.
     float blink=(1.-smoothstep(.025,.103,abs(phase-2.47)))*(1.-smoothstep(13.,20.,abs(b)));
     vec3 face=texture2D(portraits,uv,-.37).rgb;
     if(blink>0.)face=mix(face,texture2D(portraits,uv+vec2(.5,0.),-.37).rgb,blink);
     c=mix(vec3(1.,.855,.763),face,color.b)*color.r;
    }
    if(kind==8)c=texture2D(portraits,vec2(a,b),-.43).rgb*color;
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
     light=mix(light,fill,kind==6?.66:.39);
    }
    float spec=clamp(dot(normalize(V+L),N),0.,1.);
    vec3 outColor=c*light;
    if(kind==6){
     // Shade the far cheek and jaw, preserving the painted irises.
     outColor*=1.-.24*smoothstep(.39,.94,rim)-.065*smoothstep(.38,.93,-N.y);
    }
    if(kind==8){
     outColor=c*mix(light,vec3(1.,.98,.973),.49-.25*night);
     outColor+=vec3(.088,.071,.052)*pow(spec,11.);
    }
    if(kind==2){
     // Fine variation across a lock and a soft, broken satin highlight.
     float streak=sin(31.416*a+1.9*sin(b*5.))+sin(50.265*a-2.3*b);
     float gloss=exp(-pow(abs(N.y-.39+.045*streak)*4.7,2.));
     float filament=.5+.5*cos(125.664*a+2.*sin(6.*b)+streak);
     float weave=1.-smoothstep(.004,.027,fwidth(a));
     outColor*=1.+.047*streak+weave*.135*(filament-.5);
     outColor+=vec3(.18,.146,.122)*gloss*(.38+shine)*(.88+.37*filament*weave)+.068*pow(spec,7.);
    }
    if(kind==3)outColor+=.44*pow(spec,18.)+.095*rim;
    if(kind==5||kind==9)outColor+=vec3(.047,.042,.038)*rim;
    if(kind==7)outColor+=vec3(.065,.066,.086)*pow(spec,6.);
    outColor+=rim*mix(vec3(.17,.134,.112),vec3(.137,.174,.283),night)*(.55+.41*N.y)*(kind==8?.45:kind==6?.08:1.);
    outColor-=max(vec3(0.),outColor-.895)*.42;
    gl_FragColor=vec4(outColor,1.);
   }`
 });
}
