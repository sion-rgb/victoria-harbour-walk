import * as T from 'three';
import features from './features.webp';

// UV islands share one lossless atlas. Top: hair. Centre: eyebrows,
// eyes and smiles, including closed lids. Bottom: garment swatches.
const art=new Image();
export async function prepareFeatures(){
 art.src=features;
 await art.decode();
}
export function expressionMap(){
 const atlas=new T.Texture(art);
 atlas.flipY=false;
 atlas.anisotropy=2;
 atlas.needsUpdate=true;
 return atlas;
}
