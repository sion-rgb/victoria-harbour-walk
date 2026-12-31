// Terrain mesh elevations in the same grid as the walkers and road vehicles.
// A one-metre height field avoids a separate triangle raycast per moving foot.
export function groundSampler(models){
 const width=1420,height=890,field=new Float32Array(width*height);
 const known=new Set();let version=-1;
 function update(){
 version=models.revision;
 for(const {meta,group,resident} of models){
   if(!resident||known.has(meta))continue;
   if(!meta.id.startsWith('T'))continue;
   known.add(meta);
   for(const mesh of group.children){
     const P=mesh.geometry.attributes.position.array,index=mesh.geometry.index.array;
     for(let n=0;n<index.length;n+=3){
       const a=index[n]*3,b=index[n+1]*3,c=index[n+2]*3;
       const x=P[a+2]-360,z=P[a]-80,level=P[a+1];
       if(level<.8)continue;
       const u=P[b+2]-P[a+2],v=P[b]-P[a],p=P[c+2]-P[a+2],q=P[c]-P[a];
       const det=u*q-v*p;
       if(Math.abs(det)<.0001)continue;
       const x0=Math.max(0,Math.ceil(x+Math.min(0,u,p))),x1=Math.min(width-1,x+Math.max(0,u,p));
       const z0=Math.max(0,Math.ceil(z+Math.min(0,v,q))),z1=Math.min(height-1,z+Math.max(0,v,q));
       for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
         const k=((i-x)*q-(j-z)*p)/det,l=((j-z)*u-(i-x)*v)/det;
         if(k<0||l<0||k+l>1)continue;
         const ix=j*width+i;
         field[ix]=Math.max(field[ix],level+(P[b+1]-level)*k+(P[c+1]-level)*l);
       }
     }
   }
 }
 }
 return (p,tolerance=.46)=>{
   if(version!==models.revision)update();
   const x=p.z-360,z=p.x-80,dx=x-Math.floor(x),dz=z-Math.floor(z);
   const k=Math.floor(z)*width+Math.floor(x);
   const sample=i=>Math.abs(field[i]-p.y)<tolerance?field[i]:p.y;
   return (sample(k)*(1-dx)+sample(k+1)*dx)*(1-dz)+(sample(k+width)*(1-dx)+sample(k+width+1)*dx)*dz;
 };
}
