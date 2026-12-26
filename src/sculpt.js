import * as T from 'three';
import paint from './faces.bin';
import {streetShader} from './lamps.js';

export const {sin,cos,PI,pow,abs}=Math,tau=2*PI;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const rgb=c=>[(c>>16)/255,(c>>8&255)/255,(c&255)/255];
export const tint=(c,k)=>rgb(c).map(x=>x*k);
export const SKIN=1,HAIR=2,METAL=3,PLAID=4,KNIT=5,FACE=6,NYLON=7;
const signed=(x,e)=>Math.sign(x)*pow(abs(x),e);

// A single indexed mesh per joint. All dimensions are metres in the character's rest pose.
export class Sculpt {
 constructor(){this.p=[];this.colors=[];this.uvs=[];this.indices=[]}
 grid(cols,rows,closed,point,col,kind=0){
  const start=this.p.length/3,n=cols+Number(!closed);
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
   const u=i/cols,t=j/rows,p=point(u,t,i,j);
   const tone=typeof col==='function'?col(u,t,i,j):col;
   this.p.push(p.x,p.y,p.z);
   this.colors.push(...(typeof tone==='number'?rgb(tone):tone));
   this.uvs.push(u,t,kind);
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
  geom.translate(-x,-y,-z);geom.computeVertexNormals();geom.computeBoundingSphere();
  const m=new T.Mesh(geom,mat);m.name='Walker';parent.add(m);
  return m;
 }
}

export function wardrobe(uniforms){
 const {day,night,streetMap,sunMap,sunMatrix}=uniforms;
 // Mip filtering keeps the eyes and narrow frames stable at walking distance.
 const pixels=new Uint8Array(169*238*4);
 for(let i=0,j=0;i<paint.length;i+=3,j+=4){
  pixels[j]=paint[i];pixels[j+1]=paint[i+1];pixels[j+2]=paint[i+2];pixels[j+3]=255;
 }
 const atlas=new T.DataTexture(pixels,169,238);
 atlas.generateMipmaps=true;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
 atlas.anisotropy=2;atlas.needsUpdate=true;
 return new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{day,night,streetMap,sunMap,sunMatrix,portraits:{value:atlas}},
  vertexShader:`
   attribute vec3 tone,detail;
   varying vec3 color,norm,wp,pattern;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    norm=mat3(modelMatrix)*normal;
    pattern=detail;color=tone;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float day,night;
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
     vec2 uv=(vec2(168.*a,118.*b+119.*color.g)+.5)/vec2(169.,238.);
     c=mix(vec3(1.,.847,.757),texture2D(portraits,uv,-.35).rgb,color.r);
    }
    if(kind==4){
     float x=a*16.,y=b*3.5;
     c*=1.-.18*(stripe(x,.19)+stripe(y,.2));
     c+=vec3(.155,.095,.047)*(stripe(x+.27,.028)+stripe(y-.28,.032));
     c+=vec3(.081,.064,.075)*(stripe(x-.33,.046)+stripe(y+.33,.048));
    }
    if(kind==5)c*=1.-.073*stripe(a*78.,.138);
    if(kind==7)c*=.925+.075*smoothstep(-.3,.45,N.y);
    vec3 q=(sunMatrix*vec4(wp,1.)).xyz*.5+.5;
    float shade=step(texture2D(sunMap,q.xy).r+.00065,q.z);
    float shine=(1.-.74*shade)*smoothstep(-.22,.81,dot(N,L));
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    vec3 ambient=mix(vec3(.79,.635,.60),vec3(.76,.79,.86),day);
    ambient=mix(ambient,vec3(.46,.48,.66),night);
    vec3 key=mix(vec3(.39,.25,.155),vec3(.315,.294,.25),day)*(1.-.84*night);
    vec3 light=ambient*(.94+.115*N.y)+key*shine;
    light+=streetLight(wp,N)*.56;
    if(kind==6||kind==1)light=mix(light,vec3(.995,.97,.97)-night*vec3(.222,.232,.17),kind==6?.65:.36);
    float spec=clamp(dot(normalize(V+L),N),0.,1.);
    vec3 outColor=c*light;
    if(kind==2){
     float band=pow(max(0.,1.-abs(N.y-.33)),6.);
     outColor+=vec3(.141,.112,.095)*band*(.44+shine)+.064*pow(spec,7.);
    }
    if(kind==3)outColor+=.59*pow(spec,13.)+.145*rim;
    if(kind==7)outColor+=.04*pow(spec,8.);
    outColor+=rim*mix(vec3(.154,.119,.095),vec3(.104,.145,.222),night)*(.58+.42*N.y);
    gl_FragColor=vec4(outColor,1.);
   }`
 });
}
