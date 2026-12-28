import {V} from './kit.js';

// Grid metres above the sea surface. Both plazas stand well above the harbour.
// The clock tower pools are on either side of the crossing, between the palms.
export const level=3.031,angle=-.693;
const C=Math.cos(angle),S=Math.sin(angle);
const basins=[[170.14,530.69],[147.48,556.58]];
export const span=13.76,width=2.89;
export function plaza(i,u,v){
 const [x,z]=basins[i];
 return V(x+C*u+S*v,level,z-S*u+C*v);
}
// Edge of B35752. Follow the chamfered wall and then come back along the
// raised curved plinth, leaving the entrance, dome and footway dry.
export const museum=[
 [225.96,748.48],[221.46,755.32],[223.76,783.17],[236.88,798.39],
 [275.32,795.27],[290.83,782.34],[288.34,753.31],[283.08,747.25],
 [279.59,748.02],[277.75,749.31],[280.89,751.96],[282.69,754.57],
 [284.15,758.27],[284.62,762.48],[284,767.08],[282.5,771.47],
 [280.63,775.87],[278.18,779.44],[274.99,783.48],[271.62,786.78],
 [268.02,789.12],[263.62,791.48],[259.22,792.56],[254.51,792.71],
 [250.11,791.72],[245.67,789.99],[242.33,787.33],[239.1,783.81],
 [236.98,779.83],[235.04,775.44],[234.43,771.08],[234.57,767],
 [235.97,762.38],[238.51,758.24],[241.07,754.5],[241.67,747.28]
];

export const corners=[[-width,-span],[width,-span],[width,span],[-width,span]];
export function outline(i){
 return corners.map(([u,v])=>{
   const p=plaza(i,u,v);return [p.x,p.z];
 });
}
