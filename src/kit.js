import * as T from 'three';
export const TAU=2*Math.PI, {sin,cos,abs,max,min,sqrt,pow}=Math;
export function rng(a) { return function(l=0,h=1) {
  a|=0; a=a+0x6D2B79F5|0;
  let b=Math.imul(a^a>>>15,1|a);
  b=b+Math.imul(b^b>>>7,61|b)^b;
  return l+(h-l)*((b^b>>>14)>>>0)/4294967296;
}}
// Tune small-radius tube tessellation to a compact display, including landscape phones.
export const compact=Math.min(innerWidth,innerHeight)<560||matchMedia('(pointer:coarse)').matches;
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const rgb=c=>typeof c==='number' ? [(c>>16)/255,((c>>8)&255)/255,(c&255)/255] : c;
export const tint=(c,f)=>rgb(c).map(v=>v*f);
const hinge=u=>.5*(u+Math.sqrt(u*u+40));
export const coast=s=>.72*hinge(272-s)+1.09*(hinge(351-s)-hinge(272-s))+1.6*sin(s*.028)+.565*hinge(s-678);
export const span=s=>10.25+4.1*(1.-smooth01((s-340)/19));
function smooth01(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const walkOffset=s=>3.31+smooth01((s-237)/42)*(1.-smooth01((s-457)/21))*(span(s)*.471-3.31);
export const coastAngle=s=>Math.atan((coast(s-2)-coast(s+2))*.25);
export const NORM=0, STEEL=1, WOOD=2, LAMP=3, NEON=4, LEAF=5, SAIL=6,
             GLASS=7, PIN=8, STONE=9, DECK=10, PAINT=11, GOLD=12, CANOPY=13;
const dir=V(),a1=V(),a2=V(),base=V(),up=V(0,1,0),right=V(1,0,0);
// One interleaved geometry per visible stretch of the quay or vessel.
export class Batch {
  constructor(){this.data=[];this.indices=[];}
  face(points,col,kind=0,u=1,v=1,seed=0,ns=null){
    const [a,b,c]=points,n=a1.subVectors(b,a).cross(a2.subVectors(c,a)).normalize();
    const start=this.data.length/13,p=this.data;
    const per=Array.isArray(col)&&Array.isArray(col[0]);
    const color=per?null:rgb(col);
    for(let i=0;i<points.length;i++){
      const q=points[i], m=ns?ns[i]:n, k=per?col[i]:color;
      p.push(q.x,q.y,q.z,m.x,m.y,m.z,k[0],k[1],k[2],(i===1||i===2)?u:0,i>=2?v:0,kind,seed);
    }
    this.indices.push(start,start+1,start+2);
    if(points.length===4)this.indices.push(start,start+2,start+3);
  }
  box(x,y,z,w,h,d,col,kind=0,angle=0){
    const dx=cos(angle)*w/2,dz=-sin(angle)*w/2,ex=sin(angle)*d/2,ez=cos(angle)*d/2;
    const ring=Y=>[V(x-dx+ex,Y,z-dz+ez),V(x+dx+ex,Y,z+dz+ez),V(x+dx-ex,Y,z+dz-ez),V(x-dx-ex,Y,z-dz-ez)];
    this.loft(ring(y-h/2),ring(y+h/2),col,kind,true,w,h);
  }
  loft(a,b,col,kind=0,cap=false,u=1,v=1,seed=0){
    const n=a.length;
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      this.face([a[j],a[k],b[k],b[j]],col,kind,u,v,seed);
    }
    if(cap)for(let j=2;j<n;j++){
      this.face([b[0],b[j-1],b[j]],col,kind);
      this.face([a[0],a[j],a[j-1]],col,kind);
    }
  }
  pole(a,b,r,col,kind=0,r2=r,sides=8,cap=false){
    if(compact&&sides>4&&Math.max(r,r2)<.21)sides=Math.max(4,Math.floor(sides*.69));
    dir.subVectors(b,a);
    const len=dir.length();
    if(len<.00001)return;
    dir.normalize();
    const A=base.crossVectors(dir,abs(dir.y)<.95?up:right).normalize().clone(),B=dir.clone().cross(A);
    let n=A,t=a.clone().addScaledVector(A,r),s=b.clone().addScaledVector(A,r2);
    const start=t;
    for(let i=1;i<=sides;i++){
      const k=i*TAU/sides,m=A.clone().multiplyScalar(cos(k)).addScaledVector(B,sin(k));
      const p=a.clone().addScaledVector(m,r),q=b.clone().addScaledVector(m,r2);
      this.face([t,p,q,s],col,kind,TAU*r/sides,len,0,[n,m,m,n]);
      if(cap&&i>1&&i<sides){
        this.face([start,p,t],col,kind);
        this.face([b.clone().addScaledVector(A,r2),s,q],col,kind);
      }
      t=p;s=q;n=m;
    }
  }
  post(x,y,z,r,h,col,k=0,r2=r,n=10,c=false){
    this.pole(V(x,y,z),V(x,y+h,z),r,col,k,r2,n,c);
  }
  curve(points,r,col,k=0,n=8,sides=8,r2=r){
    const line=new T.CatmullRomCurve3(points).getPoints(n);
    for(let i=0;i<n;i++)this.pole(line[i],line[i+1],r+(r2-r)*i/n,col,k,r+(r2-r)*(i+1)/n,sides);
  }
  mesh(material,parent,name=''){
    let geo=new T.BufferGeometry();
    const buf=new T.InterleavedBuffer(new Float32Array(this.data),13);
    for(let [key,sz,offset] of [['position',3,0],['normal',3,3],['tone',3,6],['uv',2,9],['meta',2,11]])
      geo.setAttribute(key,new T.InterleavedBufferAttribute(buf,sz,offset));
    geo.setIndex(this.indices);geo.computeBoundingSphere();
    const m=new T.Mesh(geo,material);m.name=name;parent.add(m);
    this.data=this.indices=null;
    return m;
  }
}
// A single data texture supplies filtered wave noise, flecks and window masks.
export function texture(){
  let r=rng(233),data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++)data[i]=r(0,256);
  let tex=new T.DataTexture(data,256,256,T.RGBAFormat);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
export class Lights {
  points=[];
  add(p,s,c=0xffb051,amount=.5){this.points.push([p,s,rgb(c),amount])}
  mesh(uniforms,parent){
    const pos=[],attr=[],uv=[],index=[];
    for(const [p,s,c,a] of this.points){
      let f=pos.length/3;
      for(let i=0;i<4;i++){
        pos.push(p.x,p.y,p.z);attr.push(c[0]*a,c[1]*a,c[2]*a,s);
        uv.push((i==1||i==2)?1:-1,i<2?-1:1);
      }
      index.push(f,f+1,f+2,f,f+2,f+3);
    }
    let geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('tint',new T.Float32BufferAttribute(attr,4));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
    const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms,depthWrite:false,blending:T.AdditiveBlending,transparent:true,
      vertexShader:`attribute vec4 tint; varying vec2 xy; varying vec3 col;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        xy=uv; col=tint.rgb;
        p.xy+=uv*tint.w;
        float before=p.z;
        p.z+=min(tint.w*.108,max(0.,-p.z-.2)*.07);
        p.xy*=p.z/min(-.01,before);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:`uniform float day,night; varying vec2 xy;varying vec3 col;
      void main(){
        float d=length(xy);
        float a=(.34*exp(-4.8*d)+.87*exp(-15.*d)+.28*exp(-120.*abs(xy.y)-4.*abs(xy.x)))*(1.-smoothstep(.75,1.,d));
        gl_FragColor=vec4(col*a*(1.-day)*(.62+.38*night),1.);
      }`}));
    m.name='Halos';m.renderOrder=4;parent.add(m);return m;
  }
}

