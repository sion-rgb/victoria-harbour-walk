import * as T from 'three';
import {v,abs} from './sculpt.js';

// Keep only nearby survey triangles for foot contacts and camera clearance.
// The public deck can sit several metres above the terrain in the same grid cell.
export function walkSurface(scene,models){
 const candidates=[],centre=v(0,0,-5000),ray=new T.Ray(),hit=v();
 const collect=mesh=>{
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  candidates.push(g);
 };
 for(const {group,meta} of models)if(/^[BITG]/.test(meta.id))group.children.forEach(collect);
 scene.traverse(o=>{
  if(o.isMesh&&/^(Avenue |Promenade |Cultural centre plaza|East promenade|Arcade)/.test(o.name))collect(o);
 });
 const deck=[],walls=[];
 function prepare(p){
  if(centre.distanceToSquared(p)<36)return;
  centre.copy(p);deck.length=walls.length=0;
  const x0=p.x-12,x1=p.x+12,z0=p.z-12,z1=p.z+12,y0=p.y-5,y1=p.y+8;
  const a=v(),b=v(),c=v(),u=v(),w=v(),normal=v();
  for(const g of candidates){
   const {min,max}=g.boundingBox;
   if(max.x<x0||min.x>x1||max.z<z0||min.z>z1||max.y<y0||min.y>y1)continue;
   const pos=g.attributes.position,ids=g.index.array;
   for(let i=0;i<ids.length;i+=3){
    a.fromBufferAttribute(pos,ids[i]);b.fromBufferAttribute(pos,ids[i+1]);c.fromBufferAttribute(pos,ids[i+2]);
    if(Math.max(a.x,b.x,c.x)<x0||Math.min(a.x,b.x,c.x)>x1||
       Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1||
       Math.max(a.y,b.y,c.y)<y0||Math.min(a.y,b.y,c.y)>y1)continue;
    u.subVectors(b,a);w.subVectors(c,a);normal.crossVectors(u,w);
    if(normal.lengthSq()<.0000001)continue;
    const tri={a:a.clone(),b:b.clone(),c:c.clone()};
    walls.push(tri);
    if(abs(normal.normalize().y)>.76)deck.push(tri);
   }
  }
 }
 const down=v(0,-1,0);
 function level(x,z,y){
  let result=y,gap=.48;
  ray.origin.set(x,y+.55,z);ray.direction.copy(down);
  for(const {a,b,c} of deck){
   if(!ray.intersectTriangle(a,b,c,false,hit))continue;
   const e=abs(hit.y-y-.018);
   if(e<gap){gap=e;result=hit.y}
  }
  return result;
 }
 function clearance(from,to){
  ray.origin.copy(from);ray.direction.subVectors(to,from);
  let d=ray.direction.length();ray.direction.normalize();
  for(const {a,b,c} of walls){
   if(ray.intersectTriangle(a,b,c,false,hit)){
    const gap=from.distanceTo(hit);
    if(gap>.18)d=Math.min(d,gap-.19);
   }
  }
  return d;
 }
 return {prepare,level,clearance};
}
