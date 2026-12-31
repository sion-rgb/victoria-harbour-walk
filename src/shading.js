import * as T from 'three';
import {photo,compact} from './assets.js';
import {streetShader} from './lamps.js';
import {common} from './atmosphere.js';
import pavingPhoto from './concrete_pavement_02.jpg';
import normalPhoto from './pavement_normals.jpg';
import grainPhoto from './wood_table_001.jpg';
import stonePhoto from './concrete_floor_01.jpg';
export async function surfaces(uniforms){
  const loader=new T.TextureLoader();
  const names={pavingPhoto,normalPhoto,grainPhoto,stonePhoto};
  await Promise.all(Object.entries(names).map(async ([k,u])=>{
    const t=await loader.loadAsync(photo(u)); t.wrapT=t.wrapS=T.RepeatWrapping;t.anisotropy=compact?2:8;
    uniforms[k]={value:t};
  }));
}
const shore=`
float bend(float u){return .5*(u+sqrt(u*u+40.));}
float edgeOfWater(float s){
  return .72*bend(272.-s)+1.09*(bend(351.-s)-bend(272.-s))+1.6*sin(s*.028)+.565*bend(s-678.);
}
`;
const surface=`
 varying vec3 norm,pos,pigment;
 varying vec2 param,coords;
`;
const vertexShader=surface+`
 attribute vec3 tone;
 attribute vec2 meta;
 uniform float clock;
 void main(){
   vec3 vertex=position;
   if(meta.x==35.){
     float speed=1.16+.082*cos(uv.y*3.);
     float stride=clock*speed*4.95519/uv.x+uv.y;
     float lift=max(0.,-sin(stride)*sign(meta.y));
     float cycle=-cos(stride)*sign(meta.y);
     float h=position.y/uv.x;
     // A nearly linear stance cancels travel; the knee bends on recovery.
     float pass=asin(clamp(cycle,-.999,.999))*.63662;
     float bob=.022*sin(stride)*sin(stride);
     vertex.x+=.013*sin(stride+.32)*uv.x*smoothstep(.12,1.02,h);
     float foot=1.-smoothstep(.13,.886,h);
     float knee=max(0.,1.-abs(h-.48)/.387);
     float swing=1.-smoothstep(.82,1.39,h);
     if(abs(meta.y)==1.){
       vertex.z+=uv.x*(mix(pass,cycle,lift)*.317*clamp((.866-h)/.75,0.,1.)-.119*knee*lift);
       vertex.y+=uv.x*(.094*foot*lift*lift-.026*knee*lift);
     }else if(abs(meta.y)==2.){
       vertex.z-=.224*cycle*uv.x*swing;
       vertex.y+=.07*cycle*cycle*uv.x*swing;
     }
     vertex.y+=bob*uv.x*(abs(meta.y)==1.?1.-foot:1.);
   }
   vec4 p=modelMatrix*vec4(vertex,1.);
   if(meta.x==5.){
    float wind=.035*sin(p.x*1.5+p.z*1.2+clock*1.56)+.009*cos(p.z*4.+clock*2.3);
    p.x+=wind*uv.y;p.z+=.72*wind*uv.y;
   }
   pos=p.xyz;
   norm=mat3(modelMatrix)*normal;
   pigment=tone;param=meta;coords=uv;
   gl_Position=projectionMatrix*viewMatrix*p;
 }
`;
const fog=`
 uniform sampler2D pavingPhoto,normalPhoto,grainPhoto,stonePhoto;
 uniform sampler2D daylight,evening,late;
 vec3 reflection(vec3 r,float detail){
   float u=fract(.61-atan(-r.x,-r.z)*.425);
   float y=clamp(r.y,.0,.281);
   vec3 e=texture2D(evening,vec2(u,.153+2.74*y),detail).rgb;
   vec3 d=texture2D(daylight,vec2(.113+.84*u,.246+2.62*y),detail).rgb;
   vec3 n=texture2D(late,vec2(u,.446+1.64*y),detail).rgb;
   return period(e,d,n);
 }
`;
// Anti-aliased grout and warm reflections are analytic so they stay legible at eye level.
const paving=`
float grid(vec2 uv,vec2 size){
 vec2 f=.5-abs(fract(uv)-.5);
 vec2 aa=clamp(fwidth(uv)*.55,.0001,.40);
 vec2 lines=smoothstep(size-aa,size+aa,f);
 return 1.-lines.x*lines.y;
}
vec3 pavement(vec3 v,vec3 n,float d,float x,float s,float lam){
 vec2 p=vec2(x,s);
 float arc=1.+.255*(1.-smoothstep(256.,348.,s));
 vec2 mapUV=vec2(x*.217,s*arc*.217);
 vec3 texel=texture2D(pavingPhoto,mapUV).rgb;
 vec3 detail=texture2D(normalPhoto,mapUV).rgb*2.-1.;
 float rough=detail.g*.64+detail.r*.51+.074*noiseAt(p*1.55)-.034;
 vec3 base=texel.bgr*vec3(.993,.902,.886);
 if(x<.46||abs(x-1.12)<.133||abs(x-6.413)<.122)base=texel.bgr*vec3(.415,.456,.487);
 if(abs(abs(x-1.12)-.126)<.012||abs(abs(x-6.413)-.121)<.012)base=vec3(.82,.779,.627);
 vec3 c=base*(.96+rough*.82);
 c*=period(vec3(.728,.688,.699),vec3(1.116,1.052,.994),vec3(.259,.274,.393));
 n=normalize(vec3(detail.r*.46,1.,detail.g*.46));
 vec3 rd=reflect(-v,n);
 float sky=pow(1.-max(.0,v.y),2.)*(.37+rough);
 float shine=pow(max(0.,dot(rd,sundir())),11.);
 c=mix(c,period(vec3(.53,.592,.693),vec3(.691,.85,.97),vec3(.086,.155,.289)),sky*(.38+shine));
 float pool=exp(-.095*lam*lam-.116*(x-6.93)*(x-6.93));
 float spec=pow(max(0.,dot(rd,normalize(vec3(6.63-x,4.95,lam)))),32.);
 c+=vec3(1.,.567,.197)*(pool*(.37+rough)+spec*(.32+rough))*(1.-day*.99);
 float rim=exp(-max(.0,x-.22)*2.87)*(.57+.43*cos(s*3.14159));
 c+=vec3(.95,.522,.19)*rim*(1.-day)*.46;
 float post=mod(s+1.,2.)-1.;
 float shadow=exp(-abs(post+.45*x)*13.)*exp(-abs(x)*1.53);
 float edge=smoothstep(.05,.77,x);
 c*=.65+.35*edge-.36*shadow;
 c*=1.-.13*smoothstep(7.83,9.37,x);
 c*=1.-.52*exp(-4.*(x-7.57)*(x-7.57)-4.*lam*lam);
 float bench=mod(s-6.+18.,36.)-18.;
 c*=1.-.61*exp(-abs(x-5.88)*2.4-max(abs(bench)-1.,0.)*3.8);
 float shade=fbm(vec2(x,s)*.56);
 c*=1.-day*smoothstep(.36,.62,shade)*.089*smoothstep(6.,14.,x);
 if(x>7.){
    float edge=s<260.?12.5:s<340.?18.5:s<456.?21.6:s<542.?27.:s<589.?32.:s<700.?38.:26.;
    float a=max(0.,edge-x);
    float glow=pow(max(0.,.48+.5*sin(.66*s)),2.)*exp(-.071*a);
    c*=.62+.38*smoothstep(0.,7.,a);
    c+=glow*vec3(.32,.186,.093)*(1.-day);
    c+=reflection(rd,3.)*(.043+sky*.276)*smoothstep(8.,18.,x);
 }
 float ls=mod(s+1.+.54*x,2.)-1.;
 float top=1.-smoothstep(.72,1.03,x);
 c*=1.-day*top*(.31*exp(-abs(ls)*23.)+.25*exp(-abs(x-.76)*26.));
 c+=.17*spec*vec3(1.,.87,.78)*(1.-day);
 return c;
}
`;
export function worldMaterial(uniforms) {
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader,fragmentShader:common+streetShader+surface+fog+shore+paving+`
 uniform sampler2D leaves,sunMap;
 uniform mat4 sunMatrix;
 uniform float texel;
 float shadeAt(vec3 n){
  vec3 q=(sunMatrix*vec4(pos+.031*n,1.)).xyz*.5+.5;
  float margin=smoothstep(.008,.119,min(.5-abs(q.x-.5),.5-abs(q.y-.5)));
  if(margin<=.005||q.z>1.||q.z<0.)return 0.;
  float occlusion=0.;
  float bias=.000116+.00032*(1.-abs(dot(n,normalize(vec3(-66.,130.,58.)))));
  for(int i=-1;i<=1;++i)for(int j=-1;j<=1;++j){
    vec2 uv=q.xy+vec2(float(i),float(j))*texel;
    occlusion+=step(textureLod(sunMap,uv,0.).x+bias,q.z);
  }
  return occlusion*(1./9.)*margin;
 }
 vec3 avenueStone(float x,float s,float dist){
    vec2 p=vec2(pos.x,s)*mat2(.997,.085,-.085,.997);
    float gate=smoothstep(256.,320.,s)*(1.-smoothstep(465.,500.,s));
    vec2 coord=p*vec2(3.62,2.95);
    float line=floor(coord.x);
    coord.y+=abs(fract(coord.x)-.5)*.932+.5*mod(line,2.);
    float f=hash21(floor(coord));
    float seam=grid(coord,vec2(.004,.005))*(1.-smoothstep(5.,22.,dist));
    vec3 grains=texture2D(stonePhoto,p*.627).rgb;
    vec3 mat=mix(vec3(.656,.627,.584),vec3(.809,.798,.762),f);
    mat+=.314*(grains.g-.48)+.027*noiseAt(p*7.);
    mat*=1.-seam*.43;
    if(abs(x-.42)<.084||abs(x-9.83)<.091)mat*=.58;
    if(abs(mod(s+1.33,12.)-6.)<.091)mat*=.49;
    mat*=1.-.18*exp(-max(.0,x-.218)*3.);
    mat*=period(vec3(.457,.481,.576),vec3(1.027,1.013,1.),vec3(.19,.24,.34));
    return mat;
 }
 void main(){
   vec3 v=cameraPosition-pos;
   float d=length(v);v/=d;
   vec3 n=normalize(norm);
   n=dot(n,v)<0.?-n:n;
   vec3 c=pigment;
   int k=int(param.x+.5);
   float s=-pos.z;
   float x=pos.x-edgeOfWater(s);
   if(k>=20&&k<=27){s+=1378.;x=pos.x-109.42-.079*(pos.z-902.);}
   float lam=mod(s-10.+18.,36.)-9.;
   float power=1.-day*.995;
   if(k==20){
    c=avenueStone(x,s,d);
   }else if(k==10){
    c=pavement(v,n,d,x,s,lam);
   }else if(k==3||k==4||k==8){
    c*=.627+power*(k==3?.97:.42);
    if(k==3)c+=vec3(.102,.05,.018)*power;
   }else{
    vec3 l=normalize(vec3(-.55,1.,.41));
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    float sun=max(dot(l,n),0.);
    vec3 r=reflect(-v,n);
    vec3 lamp=vec3(6.58-x,7.23-pos.y,lam);
    float key=power*min(1.,9./(1.+dot(lamp,lamp)))*(.43+.57*max(0.,dot(normalize(lamp),n)));
    vec3 amb=period(vec3(.546,.595,.658),vec3(.709,.817,.935),vec3(.193,.24,.423));
    vec3 direct=period(vec3(.456,.352,.268),vec3(.553,.49,.36),vec3(.213,.238,.327));
    vec3 albedo=c;
    if(k==2||k==9){
      vec2 q=pos.xz+pos.y*vec2(1.,.2);
      if(k==2)q*=vec2(23.,1.2);
      float grain=.08*(noiseAt(q*4.)-.5)+.15*(noiseAt(q*1.1)-.48)+.061*(texture2D(noiseMap,q*.65).b-.5);
      albedo+=grain*.354;
      if(k==2)albedo=.76*texture2D(grainPhoto,vec2((pos.x-edgeOfWater(-pos.z)+pos.y)*1.92,pos.z*.372)).rgb+.35*albedo;
      else albedo*=.54+texture2D(stonePhoto,q*.73).r*.92;
    }
    c=albedo*(amb*(.68+.32*n.y)+direct*sun*.73+key*vec3(1.53,.789,.321));
    if(k==1||k==12||k==2){
      vec3 metal=period(vec3(.544,.54,.714),vec3(.512,.737,.859),vec3(.168,.24,.383));
      metal=mix(metal,period(vec3(1.,.682,.523),vec3(.94),vec3(.442,.491,.667)),exp(-abs(r.y-.11)*6.));
      metal*=.15+.85*smoothstep(-.12,.24,r.y);
      metal+=vec3(.18,.13,.086)*exp(-abs(r.y+.165)*15.);
      metal+=vec3(1.,.724,.346)*power*pow(max(.0,dot(normalize(lamp),r)),27.);
      metal+=vec3(.793,.511,.33)*pow(max(.0,dot(l,r)),19.)*(1.-night);
      if(k==1||k==12)metal=mix(metal,reflection(r,1.57),.325);
      if(k==12)metal*=vec3(1.54,.993,.51);
      c=mix(c,metal*(.41+.59*pigment),k==2?.15:.72);
      c+=rim*vec3(.159,.095,.054);
    }
    if(k==5){
      vec4 foliage=texture2D(leaves,coords);
      if(foliage.a<.435)discard;
      // Translucent leaf edges still pick up skylight on the shaded side.
      c*=.14+.88*foliage.g;
      c+=pigment*vec3(.134,.194,.105)*(.3+.7*day)*foliage.a;
      float blade=smoothstep(.03,1.,coords.y);
      c*=.76+blade*.48;
      c+=vec3(.19,.161,.049)*sun*blade*(1.-night);
      c+=key*vec3(.216,.104,.011);
    }
    if(k==6){
      c=pigment*(.61+.13*sun+.041*sin(coords.y*15.));
      c+=pow(abs(sin(3.14159*coords.x)),2.)*vec3(.157,.076,.037)*power;
    }
    if(k==11){
      vec2 p=vec2((pos.x+pos.z)*.114,pos.y*.282);
      c*=.923+.06*noiseAt(p*3.15)+.103*(texture2D(stonePhoto,p).r-.34);
      c+=power*albedo*.174;
      c+=rim*vec3(.071,.104,.151)*day;
      c*=.59+.41*smoothstep(-.094,1.28,pos.y);
    }
    if(k==35){
      c+=vec3(.226,.191,.153)*power*(.72+.28*n.y)*(.23+albedo);
      c+=rim*(.042+.074*power)*vec3(.87,.89,1.);
    }
    if(k==19){
      vec3 refl=reflection(r,1.4);
      float v=hash21(floor(coords*vec2(4.,.05))+floor(pos.y*.38));
      float blind=1.-smoothstep(.83,.98,coords.y);
      c=mix(albedo*vec3(.69,.712,.65),refl,.205+rim*.24+.08*v);
      c*=.73+.27*coords.y;
      float seat=1.-smoothstep(.24,.38,coords.y);
      float cabin=.27+.36*v+.17*coords.y+.22*exp(-abs(coords.y-.75)*27.)-.21*seat;
      c+=vec3(.99,.759,.498)*power*cabin*blind;
    }
    if(k==13)c+=vec3(.446,.237,.117)*power;
    if(k==9)c+=.029*rim;
    if(k==14||k==15||k==16||k==17){
      vec2 panel=vec2(abs(n.z)>.715?pos.x:pos.z,pos.y);
      if(k==14)panel=vec2(panel.x*1.92,panel.y*5.51);
      if(k==14)panel.x+=mod(floor(panel.y),2.)*.5;
      if(k==15)panel*=vec2(.73,.917);
      if(k==16)panel*=vec2(1.38,1.076);
      if(k==17)panel*=vec2(2.96,5.76);
      float seams=grid(panel,vec2(.014,.028));
      float flake=texture2D(stonePhoto,panel*.186).g;
      c=albedo*period(vec3(.834,.773,.73),vec3(.96,.976,1.),vec3(.416,.365,.354));
      c*=.716+.25*max(0.,dot(l,n))+.045*n.y+.07*hash21(floor(panel))+.258*(flake-.287);
      float level=pos.y-2.3;
      float ao=smoothstep(-1.,2.8,level);
      c*=.67+.33*ao;
      c*=1.-.29*seams*(1.-smoothstep(.35,1.35,length(fwidth(panel))));
      c+=power*albedo*vec3(.428,.263,.104)*(.52+.48*cos(panel.x*(k==14? .49 : 1.276)))*exp(-abs(level-4.)*.072);
    }
    if(k==18){
      vec3 env=period(vec3(.359,.393,.475),vec3(.365,.521,.682),vec3(.117,.162,.239));
      vec2 q=coords;
      vec2 id=floor(q),cell=fract(q);
      float flick=hash21(id);
      float segment=hash21(vec2(floor(q.x/4.),id.y));
      float lit=smoothstep(.352,.79,flick*.516+segment*.484);
      float seam=grid(q,vec2(.016,.043));
      float blind=step(1.-flick*.44,cell.y);
      vec3 reflected=reflection(normalize(r+vec3((flick-.5)*.013,segment*.009,.0)),.98);
      float glint=pow(max(0.,dot(r,sundir())),18.);
      float sky=clamp(.46+abs(r.y)*.422+rim*.34,.13,.76);
      c=mix(pigment*.38,reflected,sky)*(.76+.144*flick);
      c+=env*.132+day*glint*.236;
      // Parallax-projected office interiors, with separate glazing and roller shades.
      vec2 dir=vec2(dot(v,vec3(-n.z,0.,n.x)),v.y)/max(.28,dot(v,n));
      vec2 room=(cell-.5-dir*.53);
      vec2 dist=abs(room*vec2(.73,.95));
      float inside=1.-smoothstep(.33,.62,max(dist.x,dist.y));
      float cabinet=step(.49,abs(room.x))*step(cell.y,.47);
      float furniture=step(.29,hash21(floor(q*vec2(5.,1.))))*step(cell.y,.18+.25*segment);
      float light=pow(max(0.,1.-abs(cell.y-.739-dir.y*.19)*23.),3.)*step(abs(cell.x-.5),.344);
      float interior=.096+.41*inside+.147*cell.y+.47*light-.09*cabinet-.153*furniture;
      vec3 hue=mix(vec3(.981,.72,.461),vec3(.606,.779,.932),smoothstep(.32,.69,segment));
      c+=lit*power*hue*(1.+.12*night)*(interior*(1.-.69*blind)+.088*blind);
      c*=.968+.075*noiseAt(q*vec2(7.,2.))-.59*seam;
      c+=vec3(.066,.048,.04)*blind*(.62+.38*sin(113.*q.y));
      c*=.768+.232*smoothstep(2.28,4.4,pos.y);
    }
    if(k>=21&&k!=35){
     vec2 q=vec2(pos.z+pos.x*.39,pos.y);
     float grains=texture2D(stonePhoto,q*.41).g-.5;
     float lit=max(.0,dot(n,l));
     vec3 sunlit=period(vec3(.62,.634,.714),vec3(.886,.921,.956),vec3(.27,.336,.483));
     float falloff=clamp(.877+.153*n.y+.211*lit,.58,1.19);
     c=pigment*sunlit*falloff;
     if(k==34){
       vec2 st=vec2(pos.x+pos.z*.752,pos.y)*vec2(5.2,10.1);
       float line=grid(st,vec2(.017,.029));
       c*=.987+grains*.132-line*.19*(1.-smoothstep(.55,1.78,fwidth(st.y)))-.103*step(.983,fract(st.x/23.1));
       c+=power*vec3(.22,.132,.053)*pow(max(0.,cos(st.x*.15)),3.)*exp(-.043*pos.y);
     }
     if(k==33){
       vec2 p=vec2(x,s)*12.;p.y+=sin(p.x*.12)*1.05;p.x+=.5*mod(floor(p.y),2.);
       float f=hash21(floor(p))*.54+.51;
       c=(f>.76?vec3(.719,.702,.672):vec3(.536,.522,.501))*sunlit*(.87+grains*.348+f*.167);
       if(abs(mod(s,9.))<1.02)c*=vec3(.935,.794,.759);
       c*=1.-.384*grid(p,vec2(.037))*(1.-smoothstep(4.,24.,d));
     }
     if(k==21){
       vec2 uv=abs(n.x)>.44?vec2(pos.z,pos.y):vec2(pos.x,pos.y);
       if(abs(n.y)>.89)uv=pos.xz;
       float line=grid(uv*vec2(.704,1.35),vec2(.0028,.0054));
       c*=1.+grains*.143-.117*line;
       c+=vec3(.296,.18,.07)*power*(.4+.6*abs(sin(q.x*.529)))*exp(-.06*abs(pos.y-6.));
     }
     if(k==22||k==23){
       vec3 env=reflection(r,2.5);
       c=mix(c,env,k==22?.47:.207);
       c+=.173*rim+pow(max(0.,dot(l,r)),36.)*.281;
     }
     if(k==24){
       vec3 timber=texture2D(grainPhoto,vec2(pos.z*.126,pos.x*2.)).rgb;
       c+=.261*(timber-.283)+.087*grains;
       c*=1.-.21*grid(vec2(q.x*9.29,.25),vec2(.011,.001));
     }
     if(k==25){
       vec2 w=(coords-.5)*2.;
       float e=dot(w,w);
       if(e>1.)discard;
       c=avenueStone(x,s,d)*(1.-(.43+.19*day)*(1.-smoothstep(.11,1.,e)));
     }
     if(k==26)c*=.77+.31*noiseAt(pos.xz*53.);
     if(k==27){
        vec2 a=coords-.5;
        float stamp=1.-smoothstep(.135,.174,length((a-vec2(.0,-.032))*vec2(.934,.864)));
        for(int i=0;i<4;i++){
         vec2 f=vec2(float(i)*.081-.122,.186-.06*abs(float(i)-1.6));
         stamp+=1.-smoothstep(.018,.039,length((a-f)*vec2(1.,.262)));
        }
        stamp+=1.-smoothstep(.034,.06,length((a+vec2(.193,.003))*vec2(1.,.45)));
        c*=1.-min(stamp*.65,.67);
        c+=vec3(.36,.18,.06)*rim;
     }
     if(k==28||k==32||k==36||k==37||k==38){
       float veil=smoothstep(.338,.746,pigment.g);
       vec2 id=floor(coords+param.y);
       float flick=hash21(id);
       vec3 refl=reflection(normalize(r+vec3(.016,.023,0.)*(flick-.5)),1.42);
       vec3 glassColor=mix(pigment*.61+refl*.37,pigment*.849+refl*.241,veil);
       c=glassColor*sunlit;
       float bars=grid(coords,vec2(.015,.019));
       c*=.91+.117*flick-.303*bars;
       c+=.167*rim+.042*(.5-fract(coords.x));
       c+=power*step(.61,flick)*vec3(.573,.431,.264)*(.6+.4*step(.36,fract(coords.y)));
       if(k==37){
         float softGlow=.84+.144*cos(coords.x*.49);
         vec3 backlit=vec3(.692,.651,.52)*softGlow+.132*refl;
         c=mix(c,backlit*(.881+.113*flick-.133*bars),power);
       }
       if(k==38){
         float lowLight=.27+.154*cos(pos.x*.68+pos.z*.34);
         vec3 interior=mix(vec3(.19,.251,.292),vec3(.872,.665,.407),.412+.228*flick);
         c=mix(c,(interior+refl*.3)*(.57+lowLight+.182*rim)*(1.-.295*bars),power);
       }
       if(k==36){
         c=mix(c,reflection(r,1.5)*vec3(.85,.73,.63),.327);
         c+=vec3(.041,.029,.015);
         c*=1.-.32*bars;
       }
       if(k==32){
         c=mix(c,reflection(r,1.25),.48);
         c+=vec3(.121,.096,.01)+vec3(.083)*day;
         c*=1.-.46*bars;
       }
     }
     if(k==29)c*=.88+.109*lit;
     if(k==30){
       float mass=fbm(q*1.78);
       float m=texture2D(noiseMap,q*0.069).r;
       c=mix(vec3(.093,.179,.087),vec3(.504,.578,.219),smoothstep(.274,.767,mass*.68+m*.384));
       c*=sunlit*falloff*(.69+.56*m);
     }
     if(k==31){
       c=mix(vec3(.431,.296,.142),vec3(.929,.785,.526),.69+.22*lit);
       c+=vec3(.109,.083,.034)*power;
     }
    }
    // GGX direct specular. The existing panoramas supply indirect light.
    if(d<94.&&(k==1||k==12||k==9||k==18||k==19||k==21||k==22||k==23)){
      bool metal=k==1||k==12,glass=k==18||k==19;
      float rough=metal?.31:glass?.23:k==9||k==21?.76:.47;
      vec3 h=normalize(l+v);
      float nv=clamp(dot(n,v),.001,1.);
      float nh=clamp(dot(n,h),.0,1.);
      float hv=clamp(dot(h,v),.0,1.);
      float a2=rough*rough*rough*rough;
      float den=nh*nh*(a2-1.)+1.;
      float ggx=a2/(3.14159*den*den);
      float g=(rough+1.)*(rough+1.)*.125;
      float vis=.25/(mix(nv,1.,g)*mix(sun,1.,g));
      vec3 f0=metal?mix(vec3(.40),pigment,.5):vec3(glass?.045:.03);
      vec3 fresnel=f0+(1.-f0)*pow(1.-hv,5.);
      c+=direct*min(vec3(.47),fresnel*(ggx*vis*sun))*(.38+.62*day);
    }
   }
   if(d<94.&&k!=3&&k!=4&&k!=8){
    float shadow=d<77.?shadeAt(n):0.;
    c*=vec3(1.)-shadow*(day*.39+.202*(1.-day))*vec3(1.,.93,.735);
   }
   if(k!=3&&k!=4&&k!=8){
     c+=streetLight(pos,n)*(.13+.40*c+.17*pigment);
   }
   vec3 mist=period(vec3(.431,.417,.451),vec3(.732,.825,.931),vec3(.104,.144,.268));
   c=mix(c,mist,(.491+.22*day)*(1.-exp(-.0021*d)));
   gl_FragColor=vec4(vhGrade(c,day,night),1.);
 }`});
}
