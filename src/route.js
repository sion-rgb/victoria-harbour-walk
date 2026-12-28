import * as T from 'three';
// Vertices in local Hong Kong Grid axes (E - 835000, N - 817000, height in mPD).
// The elevated promenade and the two stair flights use the deck and stair mesh levels.
const stops=[
 ['尖東海旁','TSIM SHA TSUI EAST'],['帝國中心','EMPIRE CENTRE'],['尖沙咀中心','TSIM SHA TSUI CENTRE'],
 ['九龍香格里拉','KOWLOON SHANGRI-LA'],['香港瑰麗酒店','ROSEWOOD HONG KONG'],['K11 MUSEA','VICTORIA DOCKSIDE'],
 ['海濱連接橋','HARBOUR FOOTBRIDGE'],['香港麗晶酒店','REGENT HONG KONG'],['星光大道','AVENUE OF STARS'],
 ['香港藝術館','HK MUSEUM OF ART'],['香港太空館','HK SPACE MUSEUM'],['香港文化中心','HK CULTURAL CENTRE'],
 ['尖沙咀鐘樓','CLOCK TOWER'],['天星碼頭','STAR FERRY PIER'],['碼頭入口','FERRY ENTRANCE']
];
// easting, northing, foot level, optional camera yaw, pitch, stop number.
const path=[
 [1510,673,4.11,.725,.022,0],
 [1490,654.5,4.08,-.83,.322,1],[1465,634,4.22,.727,.008],
 [1421,594,4.28,-.822,.347,2],[1390,567,4.13,.74,.028],
 [1361,540,4.26,-.514,.36,3],[1340,522,3.92],[1315,499,3.98,.71,.033],
 [1302,487.7,4,.816,.543,4],[1290,477.5,3.99],[1270,454.6,4.14],[1250,432.5,4.44,.825,.012],
 [1240,419.5,4.68,.753,.032],[1234,409,4.81],[1230,402,4.89],
 [1226,392,4.89],[1220,377,4.94,.945,.266],[1210,342,4.95,.322,.461],
 [1200,315,5.04,.806,.032],[1190,292,4.93,.816,.138],[1180,276,5.01],[1160,252,4.99,.88,.09],
 [1140,227.5,4.98],[1128,214,5.,-.273,.409],
 [1121,205.1,4.81],[1102,182.5,4.81,-1.06,.492],[1081,158,4.81,-1.213,.484,5],
 [1065,140.1,4.81,.47,.02],[1054,130.5,4.81],[1046,127.1,4.81],[1043.9,126.77,4.81,-1.723,.214,6],
 [1036,126.3,4.81,-.524,.424,7],[1006,124.1,4.81,-.291,.097],
 [982,122.27,4.81,-.077,-.04,8],[939,118.72,4.81,-.087,-.023],[903,115.93,4.81,-.446,.203,9],
 [895,116.32,4.81],[889,118.24,4.78],[883,123.51,4.71,-.46,.11],
 [875,132.22,4.42,-.537,.192],[863,144.45,4.12],[855,151.63,3.95,.135,.036],[847,153.61,3.99],
 [828,151.72,4.02],[812,147.2,4.04,.174,.048],[743,145.81,4.,.091,.032],
 [712,142.51,4.01,-.33,.089],[701,141.88,4.02],[694,145.5,4.13],[689,152.5,4.18,-1.27,.069],
 [690,176,4.18],[694,189,4.21,-2.31,.093],[702,195,4.2],[714,203,4.22,-2.516,.08],
 [727,211,4.51],[732,220,4.44,-2.193,.133],[740,224,4.62],[751,222,4.44],[758,221.5,4.28,-1.987,.123,10],
 [751,221,4.43,-.078,.035],[735,216,4.47],[714,201,4.23,.561,.077],[697,191,4.22],[687.2,182.6,4.17,1.02,.045],
 [678.1,171.1,4.11,.981,.025],[674.42,148.1,4.07],[667.51,137.3,4.06],[660,131.41,4.07,.031,.215],
 [653.5,128.89,4.08],[651,128.66,5.46],[649,128.5,6.61],[647.5,128.38,6.62],[646,128.26,7.28],[644,128.08,8.23],
 [642,127.91,9.02],[639,128.78,9.05,.138,.024],[607,125.4,9.05,-.773,.189],[577,122.9,9.05,-1.053,.045,11],
 [563,121.81,9.05,-1.208,.163],[546.3,120.3,9.05,-1.072,.226,12],
 [539,119.7,9.05,-.392,.098],[524,118.55,9.05,-.065,.027],[517.9,118.7,9.05],
 [513,121.9,9.05],[510.56,126.05,9.05,-.297,-.076,13],[508.58,133.1,9.05,-.704,-.06],
 [505.76,144.82,9.05,-1.669,.24],[503.68,156.18,9.05,-1.82,.434],
 [501.44,165.82,9.05,-1.212,-.104],[499.28,171.71,9.05,-1.263,-.34],
 [497.68,176.43,6.41],[497.3,177.6,6.4],[495.89,181.94,4.05,-1.056,-.041],[495.28,183.32,4],
 [494.82,185.4,3.99],[486.4,188.3,3.9,-.34,.014],[476,191.5,3.79,.024,.053],
 [466,193,3.66,.187,.031],[457,193,3.63],[452.5,193.1,3.66,1.048,.116,14]
];
const guide=[];
export const trip=[];
const vertices=path.map(([e,n,h])=>new T.Vector3(n,h-1.38,e));
const distances=[0];
for(let i=1;i<vertices.length;i++)distances.push(distances.at(-1)+vertices[i].distanceTo(vertices[i-1]));
export const length=Math.ceil(distances.at(-1)*10)/10;
distances[distances.length-1]=length;
for(let [i,[e,n,h,yaw,pitch,id]] of path.entries()){
 if(yaw===undefined)continue;
 let key=[...(stops[id]||['','']),distances[i],yaw,pitch];
 if(id!==undefined)trip[id]=key;
 guide.push(key);
}
function station(s){
 let i=1;while(i<distances.length-1&&distances[i]<s)i++;
 let f=(s-distances[i-1])/(distances[i]-distances[i-1]);
 return vertices[i-1].clone().lerp(vertices[i],T.MathUtils.clamp(f,0,1));
}
export function point(s){
 const p=station(s);
 // Stay on the footway at the angled corner of the Space Museum pool.
 // Turn before the last pier of the covered walkway.
 const turn=trip[10][2];
 p.x-=1.12*T.MathUtils.smoothstep(s,1212,1217)*(1-T.MathUtils.smoothstep(s,1223,1232));
 p.z-=1.58*T.MathUtils.smoothstep(s,turn-6,turn)*(1-T.MathUtils.smoothstep(s,turn,turn+6));
 return p;
}
// Offset the two-person lane around the museum planters, benches and stair rails.
// Stations and the first-person view keep their original distances along the route.
export function pairPoint(s){
 const p=station(s);
 const ease=(a,b,c,d)=>T.MathUtils.smoothstep(s,a,b)*(1-T.MathUtils.smoothstep(s,c,d));
 if(s>1198&&s<1245){
   // A rounded turn on the open side of the Space Museum forecourt.
   const turn=s-trip[10][2];
   p.x-=2.6*ease(1199,1211,1226,1245)+3.8*ease(1199,1211,trip[10][2]-2.7,trip[10][2]+2.7);
   if(Math.abs(turn)<2.7)p.z=station(trip[10][2]-2.7).z+1.72*Math.cos(turn*Math.PI/5.4);
 }
 const offset=-1.45*ease(1294,1304,1317,1330)+.58*ease(1350,1357,1361,1367)
    +1.09*ease(1503,1517,1527,1546)+.36*ease(1558,1563,1576,1581);
 if(offset){
   const d=point(s+1.7).sub(point(s-1.7));
   const k=offset/Math.hypot(d.x,d.z);
   p.x-=d.z*k;p.z+=d.x*k;
 }
 return p;
}
export function framingAt(s,aspect){
 let i=1;while(i<guide.length-1&&guide[i][2]<s)i++;
 let a=guide[i-1],b=guide[i],f=T.MathUtils.smootherstep(s,a[2],b[2]);
 let yaw=T.MathUtils.lerp(a[3],b[3],f);
 const portrait=1-T.MathUtils.smoothstep(aspect,.49,1.);
 yaw+=.144*portrait*(1.-T.MathUtils.smoothstep(Math.abs(s-trip[11][2]),.45,10));
 yaw+=.143*portrait*(1.-T.MathUtils.smoothstep(Math.abs(s-trip[13][2]),.45,7.4));
 return [yaw,T.MathUtils.lerp(a[4],b[4],f)];
}
