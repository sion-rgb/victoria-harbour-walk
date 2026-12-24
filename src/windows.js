import * as T from 'three';

// Tangent of the primary facade, bay width, storey spacing, sill datum,
// last occupied storey and lighting type. Heights are above the water plane.
// 1 offices, 2 hotel, 3 Regent, 4 pier, 5 clock, 6 arts, 7 dome, 8 retail.
const profiles={
 35419:[53,2.3,3.34,2.23,9.1,4],35457:[52,1.4,3,2.3,6.3,4],
 35426:[12.6,2.4,2.89,23.37,56.34,1],35456:[12.6,2.37,3.56,3.4,23,1],
 35515:[49,2,3,2,52,5],35606:[4.6,2,3,3,57,6],
 35727:[4.5,2,3,3,24,7],35752:[4.5,2,3,3,26,7],
 35763:[4.3,2,3,3,40,6],35769:[4.3,2,3,3,18,8],
 35962:[4.6,3.64,2.987,19.38,57.96,3],35976:[4.6,2.41,4.53,3.79,17.1,8],
 36052:[26,2,3,4,52,0],36056:[26,3.65,3.71,47.04,101,2],
 36152:[4.45,3.68,3.84,37.25,271,2],36156:[4.45,2.41,4.62,4.1,34.5,8],
 36285:[41.78,4.37,2.715,12.24,49.49,2],36280:[41.78,2.12,3.59,3.85,11.07,8],
 36366:[41.78,1.538,3.22,10.22,49.05,1],36365:[41.78,1.64,3.46,3.79,10,8],
 36431:[41.78,1.605,3.214,10.52,49.22,1],36430:[41.78,1.605,3.76,3.85,10.48,8],
 36520:[42.65,3.95,2.607,12.27,49.33,2],36569:[41.78,2.21,3.27,19.25,49.67,1]
};
export function profile(meta){
 const id=Number(meta.id.slice(1,6)),top=meta.hi[2];
 const [angle,width,pitch,base,roof,type]=profiles[id]||
    [id>36200?41.78:4.6,1.93,3.2,Math.max(meta.lo[2]+.58,top>27?10:3.84),top-1.6,top>21?1:8];
 const a=angle*Math.PI/180;
 return {bayLayout:{value:new T.Vector4(Math.cos(a),Math.sin(a),width,pitch)},
   floors:{value:new T.Vector4(base,roof,type,id-35000)}};
}

export const nightWindows=`
uniform vec4 bayLayout,floors;
float lightBand(float y,float center,float span){
 return exp(-abs(y-center)/max(span,.55*fwidth(y)));
}
vec3 buildingLight(vec3 p,vec3 n,vec3 rgb,float value){
 float y=p.y,style=floors.z;
 vec2 axis=bayLayout.xy;
 vec2 across=vec2(-axis.y,axis.x);
 vec2 dir=abs(dot(n.zx,axis))<.66?axis:across;
 float x=dot(dir,p.zx);
 float wall=1.-smoothstep(.36,.85,abs(n.y));
 float glass=smoothstep(.005,.085,rgb.b-rgb.r);
 vec3 gold=vec3(1.,.716,.395),white=vec3(.899,.917,1.);
 float flood=pow(.5+.5*cos(x*.541),3.);
 float level=exp(-.18*max(0.,y-4.));
 if(style<.5)return vec3(0.);
 if(style==5.){
   // Warm architectural wash on the brickwork. Pick out the clock dial,
   // cornices and the lantern above it without putting rooms on the tower.
   float crown=lightBand(y,29.6,.29)+lightBand(y,32.1,.31)+lightBand(y,42.1,.4);
   float dial=smoothstep(32.,34.,y)*(1.-smoothstep(38.,39.,y));
   float face=dial*smoothstep(.34,.68,value);
   return gold*((.206+.34*value)*(.73+.33*flood)+.27*crown+.24*lightBand(y,42.,3.6))
            +vec3(1.,.964,.758)*face*.76;
 }
 if(style==6.||style==7.){
   float art=step(17.,floors.y)*step(762.,p.z);
   float cone=pow(max(0.,.5+.5*cos(x*.45)),mix(8.,1.23,smoothstep(4.,28.,y)));
   float wash=(.186+.48*cone)*exp(-abs(y-8.3)*.057)*(.31+value);
   vec3 tint=style==7.?vec3(.566,.72,.91):mix(vec3(1.,.669,.384),vec3(.59,.76,1.),art);
   if(style==7.)wash=.53*(.3+value)*(.62+.34*max(.0,n.y)+.19*flood);
   return tint*wash+gold*(.135+.29*flood)*level+gold*.18*lightBand(y,11.7,.19)*art;
 }
 float opening=smoothstep(floors.x-.04,floors.x+.2,y)*(1.-smoothstep(floors.y-.28,floors.y,y))*wall;
 bool hotel=style==2.||style==3.;
 bool shops=style==8.||style==4.;
 vec2 q=vec2(x/bayLayout.z,(y-floors.x)/bayLayout.w);
 vec2 gridID=floor(q);
 vec2 st=fract(q);
 vec2 aa=clamp(.68*fwidth(q),vec2(.013),vec2(.38));
 vec2 seed=gridID+vec2(floors.w*.348,floors.w*.08);
 float suite=hash21(seed);
 float group=hash21(floor(vec2(gridID.x/(hotel?2.:5.),gridID.y))+floors.w);
 float floorKey=hash21(vec2(floors.w,gridID.y));
 float occupied=smoothstep(shops?.095:hotel?.28:.25,shops?.35:hotel?.52:.49,
                     mix(suite,group,hotel?.28:.58)+.27*(floorKey-.49));
 float left=hotel?.09:.042;
 float sill=hotel?.18:.12;
 float lintel=hotel?.83:.86;
 if(style==3.){sill=.19;lintel=.855;}
 if(shops){sill=.08;lintel=.88;}
 vec2 f=smoothstep(vec2(left,sill)-aa,vec2(left,sill)+aa,st)
      *(1.-smoothstep(vec2(1.-left,lintel)-aa,vec2(1.-left,lintel)+aa,st));
 float frame=f.x*f.y;
 float mullion=abs(st.x-.5);
 if(hotel||shops)frame*=.46+.54*smoothstep(.008,.021+aa.x,mullion);
 float curtain=smoothstep(.065,.17,mullion-.21*suite);
 float blind=1.-smoothstep(.005,.052+aa.y,abs(st.y-.705));
 float slats=.94+.06*sin(st.y*73.)*(1.-smoothstep(.021,.096,aa.y));
 float interior=.39+.46*st.y+.38*blind+.27*suite;
 if(hotel)interior=(interior+.1)*mix(1.,.53,curtain)*slats;
 else interior*=mix(.68,1.12,group)*slats;
 float mask=(1.-smoothstep(.58,.84,value))*(.71+.29*glass);
 if(style==3.)mask=1.-smoothstep(.455,.666,value);
 if(shops)mask=(.22+.78*glass)*(1.-smoothstep(.48,.77,value));
 if(style==4.)mask=(.39+.42*(1.-smoothstep(.21,.52,value)))*(1.-smoothstep(452.,466.,p.z))*(1.-smoothstep(171.,183.,p.x))*smoothstep(.008,.12,max(.0,rgb.b-rgb.r)+.09*step(p.x,178.));
 vec3 colour=mix(vec3(1.,.656,.298),hotel?vec3(1.,.885,.694):vec3(.794,.886,1.),
    smoothstep(.18,.78,mix(suite,group,.54)));
 vec3 light=colour*opening*mask*frame*(.039+.814*occupied)*interior;
 // The continuous strips are kept on fasciae, outside the room mask.
 if(style==4.){
   light+=gold*((.42*lightBand(y,5.35,.116)+.41*lightBand(y,8.68,.127))*(1.-smoothstep(174.,184.,p.x))+.11*level);
   light+=vec3(.433,.707,.623)*.39*lightBand(y,8.9,.69);
 }else if(shops){
   light+=gold*(.11+.17*flood)*level+.32*white*lightBand(y,floors.y,.177)*wall;
 }else{
   light+=mix(gold,white,hotel?.04:.81)*(.38*lightBand(y,floors.y,.155)
                +.17*lightBand(y,floors.x-.48,.14))*wall;
 }
 return light;
}`;
