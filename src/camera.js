import * as T from 'three';
import {quality} from './quality.js';
import {lite,compact} from './assets.js';
import {tr} from './language.js';

const $=id=>document.getElementById(id);
// The existing custom materials emit display-referred RGB. Keep their output in
// an untagged target. Only the camera and High use a second full-screen pass.
export function photoMode(renderer,camera,api){
 const bar=document.createElement('section');
 bar.id='exposure';bar.hidden=true;
 const mask=document.createElement('div');mask.id='mask5';mask.hidden=true;
 document.body.append(mask,bar);
 const text=()=>{
  bar.innerHTML='<div><button id="photoExit">× '+tr('離開','Exit')+'</button><select id="aspect5" aria-label="'+tr('構圖比例','Crop')+'"><option>16:9</option><option>9:16</option><option>1:1</option></select><select id="light5" aria-label="'+tr('時段','Time')+'">'+[tr('日間','Day'),tr('黃昏','Dusk'),tr('夜晚','Night')].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select><button id="clean">'+tr('隱藏','Hide')+'</button><button id="shutter">'+tr('拍照','Save PNG')+'</button></div><div><label>'+tr('視野','FOV')+' <input id="lens" type="range" min="29" max="106" value="58"><output></output></label><label>EV <input id="ev" type="range" min="-15" max="15" value="0"><output></output></label><label>'+tr('俯仰','Tilt')+' <input id="tilt" type="range" min="-30" max="30" value="0"><output></output></label></div><small id="snapState" role="status"></small>';
 };
 const size=new T.Vector2(),passScene=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
 let active=false,rt,aspect=16/9,busy=false,angle=58,tilt=0;
 const u={source:{value:null},texel:{value:new T.Vector2()},ev:{value:1},bloom:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:`
   varying vec2 coords;void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   uniform sampler2D source;uniform vec2 texel;uniform float ev,bloom;varying vec2 coords;
   float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
   vec3 tap(vec2 d){return texture2D(source,coords+texel*d).rgb;}
   vec3 bright(vec2 d){vec3 c=tap(d);return c*smoothstep(.73,.99,luma(c));}
   void main(){
    vec3 c=tap(vec2(0.));
    vec3 w=tap(vec2(-1.,0.)),e=tap(vec2(1.,0.)),n=tap(vec2(0.,1.)),s=tap(vec2(0.,-1.));
    vec2 edge=vec2(luma(n-s),luma(w-e));
    float contrast=length(edge);
    if(contrast>.105){
      vec2 tangent=edge/contrast*.59;
      c=mix(c,.5*(tap(tangent)+tap(-tangent)),smoothstep(.105,.44,contrast)*.65);
    }
    vec2 a=vec2(2.1,1.3),b=vec2(-1.3,2.1);
    if(bloom>0.)c+=(bright(a)+bright(-a)+bright(b)+bright(-b))*bloom;
    vec3 linear=pow(max(c,vec3(0.)),vec3(2.2))*ev;
    vec3 high=max(linear-.80,vec3(0.));
    linear=min(linear,vec3(.8))+.20*high/(.20+high);
    gl_FragColor=vec4(pow(linear,vec3(1./2.2)),1.);
   }`});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;passScene.add(plane);
 function release(){
  if(rt){rt.dispose();rt=null;u.source.value=null}
 }
 function paint(scene,out=null){
   if(!active&&quality.tier!==2){release();renderer.render(scene,camera);return}
   renderer.getDrawingBufferSize(size);
   const w=out?.width||size.x,h=out?.height||size.y;
   if(!rt)rt=new T.WebGLRenderTarget(w,h);
   else rt.setSize(w,h);
   u.source.value=rt.texture;u.texel.value.set(1/w,1/h);
   u.bloom.value=quality.tier===2?.006+api.mode()*.005:0;
   renderer.setRenderTarget(rt);renderer.render(scene,camera);
   renderer.setRenderTarget(out);renderer.render(passScene,flat);
 }
 function crop(){
   const w=innerWidth,h=innerHeight,cw=Math.min(w,h*aspect),ch=cw/aspect;
   mask.style.width=cw+'px';mask.style.height=ch+'px';
   return [w,h,(w-cw)/2,(h-ch)/2,cw,ch];
 }
 function lens(){
  // The slider is the vertical FOV INSIDE the saved rectangle. On a tall
  // display, widen the outer preview so a wide photo retains both heads.
  const vfov=+$('lens').value;
  const factor=Math.max(1,aspect*innerHeight/innerWidth);
  angle=2*Math.atan(Math.tan(vfov*Math.PI/360)*factor)*180/Math.PI;
  camera.fov=angle;camera.updateProjectionMatrix();
  tilt=+$('tilt').value*Math.PI/180;$('tilt').nextElementSibling.value=$('tilt').value+'°';
  const ev=+$('ev').value*.1;u.ev.value=2**ev;
  $('ev').nextElementSibling.value=ev.toFixed(1);$('lens').nextElementSibling.value=vfov+'°';
 }
 function close(){
   active=false;bar.hidden=mask.hidden=true;document.body.classList.remove('photograph');
   u.ev.value=1;release();api.finish();$('cameraEntry').focus({preventScroll:true});
 }
 function toggle(){
   bar.hidden=!bar.hidden;
   if(bar.hidden)api.note(tr('輕觸畫面恢復操作','Tap to show controls'));
 }
 let start;
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(active&&bar.hidden)start=[e.clientX,e.clientY]});
 canvas.addEventListener('pointerup',e=>{if(active&&bar.hidden&&start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<5)toggle();start=null});
 document.addEventListener('keydown',e=>{
   if(!active||e.ctrlKey||e.metaKey)return;
   if(e.key==='Escape'){close();e.preventDefault()}
   if(e.code==='KeyU')toggle();
   if(e.code==='KeyP'){shot();e.preventDefault()}
 });
 async function shot(){
  if(busy||!active)return;
  busy=true;
  const button=$('shutter'),info=$('snapState');
  button.disabled=true;info.textContent=tr('沖印中…','Rendering…');
  let result;
  try{
    const max=lite?1152:compact?1728:quality.tier===2?3200:2304;
    const width=aspect<1?Math.round(max*aspect):max,height=aspect>1?Math.round(max/aspect):max;
    result=new T.WebGLRenderTarget(width,height,{depthBuffer:false});
    const rgba=new Uint8Array(width*height*4);
    const frame=crop();
    try{
      camera.setViewOffset(...frame);api.shoot(result);
      renderer.readRenderTargetPixels(result,0,0,width,height,rgba);
    }finally{
      renderer.setRenderTarget(null);camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
      result.dispose();release();
    }
    if(renderer.getContext().isContextLost())throw Error('Context lost');
    const buf=document.createElement('canvas');buf.width=width;buf.height=height;
    const ctx=buf.getContext('2d'),data=ctx.createImageData(width,height);
    for(let i=0;i<height;i++)data.data.set(rgba.subarray(i*width*4,(i+1)*width*4),(height-i-1)*width*4);
    ctx.putImageData(data,0,0);
    const blob=await new Promise(r=>buf.toBlob(r,'image/png'));buf.width=buf.height=1;
    if(!blob)throw Error('Empty PNG');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download='Victoria-Harbour-'+Date.now()+'.png';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000);
    info.textContent='PNG · '+width+' × '+height;
  }catch{info.textContent=tr('拍攝失敗，請重試','Capture failed. Please retry.')}
  finally{busy=false;button.disabled=false}
 }
 function open(){
  api.pause();text();active=true;aspect=innerWidth<innerHeight?9/16:16/9;
  $('aspect5').value=aspect<1?'9:16':'16:9';
  document.body.classList.add('photograph');bar.hidden=mask.hidden=false;
  $('light5').value=api.mode();$('light5').onchange=e=>api.time(+e.target.value);
  $('aspect5').onchange=e=>{const [a,b]=e.target.value.split(':');aspect=a/b;lens();crop()};
  $('photoExit').onclick=close;$('clean').onclick=toggle;$('shutter').onclick=shot;
  $('lens').value=Math.round(camera.fov);$('lens').oninput=$('ev').oninput=$('tilt').oninput=lens;lens();crop();
 }
 addEventListener('resize',()=>{if(active){lens();crop()}});
 return {open,paint,close,get tilt(){return tilt},get angle(){return angle},get active(){return active}};
}
