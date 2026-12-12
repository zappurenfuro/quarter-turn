import * as T from 'three';
const $=q=>document.querySelector(q), doc=document, body=doc.body, canvas=$('canvas'), track=$('input');
const pi=Math.PI,rad=pi/180,W=896,H=256,F=90,exp=location.hash==='#export',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,camera,scene,n,count,mat,post,pCam,target,screen,blob,frames=[],pool=[],sw=0,sh=0;
let play=true,auto=true,t=0,phase=0,angle=0,yaw=0,focus=0,zoom=1,tween,dirty=true;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v)),ease=v=>(v=clamp(v),v*v*v*(10+v*(-15+6*v)));
const wrap=(v,m)=>(v%m+m)%m;
const range=new Float32Array(120), at=new Float32Array(120),weights=new Float32Array(120);
function fill(a,f){
 let p=frames[f];
 for(let mode=0;mode<2;mode++){
  for(let x=0;x<W;x++){
   let total=0,k=0,last=0,col=0,word,area=0;
   while((word=blob[p++])!==65535){
    const y=word>>2;
    if(col>0){
     const len=y-last, w=col===3?1:col===2?.56:.16;
     area+=len*w;
     range[k]=last;at[k]=total;weights[k++]=1/w;total+=len*w;
    }
    last=y;col=word&3;
   }
   at[k]=total;
   const gain=Math.pow(Math.max(1,area)/(mode===0?163:208),.80);
   for(let j=0,l=0,i=x*H*4+mode;j<H;j++,i+=4){
    let r=(j+.5)*total/H;
    while(l+1<k && at[l+1]<=r)l++;
    a[i]=k?range[l]+(r-at[l])*weights[l]:0;
    const dist=Math.min(r-at[l],at[l+1]-r)*weights[l];
    a[i+2]=k?gain*(1.-.38*Math.exp(-dist*.095)):0;
   }
  }
 }
 for(let x=0;x<W;x++){
  let i=x*H*4;
  if(!a[i+2]||!a[i+3])a.fill(0,i,i+4*H)
 }
}
function get(f){
 let slot=pool[f%3];
 if(!slot){
  let d=new Float32Array(W*H*4);
  let tex=new T.DataTexture(d,H,W,T.RGBAFormat,T.FloatType);
  slot=pool[f%3]={d,tex}
 }
 if(slot.f!==f){fill(slot.d,f);slot.f=f;slot.tex.needsUpdate=true}
 return slot;
}
const vert=`
uniform sampler2D A,B;
uniform float lp,scale,time,level,horseMix,mark;
attribute vec4 seeds;
varying vec3 glow;
varying float pin;
vec4 loc(sampler2D tex,int x,int i,int j){
 vec4 h=texelFetch(tex,ivec2(i,x),0),b=texelFetch(tex,ivec2(j,x),0);
 return vec4(h.x,b.y,h.z,b.w);
}
void main(){
 float s=seeds.x, id=seeds.y, re=seeds.z,grain=seeds.w;
 float x=position.x*896.;
 float w=x*.0092;
 float wave=sin(w+6.283*time+4.5*position.y)+.4*sin(2.3*w-6.283*time+position.z*5.);
 vec2 uv=position.yz;
 float phi=time*6.2831853;
 uv+=vec2(wave*.027, .034*sin(w*1.25+phi+4.*uv.y));
 uv=abs(fract(.5*uv+.5)*2.-1.);
 ivec2 ii=ivec2(min(uv*256.,vec2(255.)));
 vec4 a=loc(A,int(x),ii.x,ii.y),b=loc(B,int(x),ii.x,ii.y);
 vec4 r=mix(a,b,lp);
 vec4 sampled=mix(a,b,step(fract(id*137.23),lp));
 if(abs(a.x-b.x)>18.){r.x=sampled.x;r.z=sampled.z;}
 if(abs(a.y-b.y)>22.){r.y=sampled.y;r.w=sampled.w;}
 float wt=mix(r.w,r.z,horseMix);
 vec3 p=vec3(x-448.,485.-r.x,r.y-500.);
 // Scatter along all three axes. The same displaced point is visible at every angle.
 vec3 g=vec3(sin(687.3*id)+cos(241.1*grain)+sin(83.6*s),
             sin(410.2*id)+cos(160.3*grain)+sin(269.8*s),
             sin(721.4*id)+cos(378.3*grain)+sin(155.4*s))*.81;
 float loose=pow(re,4.7);
 float wind=pow(grain,10.);
 float spread=3.65+4.8*re+35.*loose;
 float rear=1.-smoothstep(.02,.48,position.x);
 float fine=smoothstep(.68,.908,position.x);
 float limb=smoothstep(80.,218.,-p.y);
 vec3 jitter=g*spread;
 jitter.y*=1.-.42*limb-.15*fine;
 jitter.x*=1.-.26*limb;
 jitter*=1.-.57*fine*(1.-loose);
 float stream=(29.+70.*rear)*(wind*.7+loose*.3);
 p.x+=jitter.x-stream;
 p.y+=jitter.y+stream*.34*sin(w+phi+grain*3.)+re*3.5*sin(w*2.4+phi+id*9.);
 p.z+=jitter.z+stream*.28*cos(w*1.1-phi+grain*5.)+re*3.5*cos(w*1.9-phi+id*7.);
 // Broad changes in density keep the body from becoming a uniform cutout.
 float ay=p.y*.035+1.5*sin(w*1.1+p.y*.014)+.58*cos(p.y*.026+2.7*w+.45*sin(phi));
 float az=p.z*.042+1.6*cos(w*1.14-p.z*.011)+.62*sin(p.z*.02+2.4*w+.52*cos(phi));
 float flow=1.+.23*sin(ay)+.17*sin(az)+.085*sin(2.3*ay+az);
 p.y+=4.9*cos(ay+id*.18)*(1.-.92*fine);
 p.z+=4.9*cos(az+id*.18)*(1.-.92*fine);
 float tint=.5+.5*sin(w*.84+.012*p.y+.010*p.z+.32*sin(phi));
 float shade=.5+.5*cos(uv.y*9.+w*.82+sin(uv.x*12.+w));
 vec3 cool=mix(vec3(.21,.34,.43),vec3(.46,.59,.65),shade);
 vec3 warm=mix(vec3(.62,.32,.14),vec3(.86,.61,.39),shade);
 vec3 color=mix(cool,warm,smoothstep(.32,.68,id+(tint-.5)*.74));
 float radius=1.44+1.32*s+.45*grain*grain;
 float intensity=level*wt*(.48+1.05*s)*(1.-.20*loose)*flow*(1.+fine*.21);
 pin=0.;
 if(gl_VertexID==0){
  p=mix(p,vec3(342.,-222.,-13.),1.-smoothstep(0.,.032,min(time,1.-time)));
  intensity=mark*4.;
  color=vec3(1.,.045,.006);
  radius=max(24.,15./scale);
  pin=mark;
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float fs=radius*scale;
 gl_PointSize=max(1.4,fs);
 glow=color*intensity*min(1.,fs*fs/1.96)*clamp(1.+(mv.z+1800.)*.00055,.70,1.28);
 gl_Position=projectionMatrix*mv;
}`;
const frag=`
varying vec3 glow;
varying float pin;
void main(){
 vec2 uv=gl_PointCoord*2.-1.;float d=dot(uv,uv);
 float energy=exp(-4.2*d);
 if(pin>.01)energy=exp(-11.*d)+.37*exp(-130.*(d-.66)*(d-.66));
 gl_FragColor=vec4(glow*energy,1.);
}`;
const finish=`
uniform sampler2D src;
varying vec2 uv0;
uniform vec2 dim;
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 vec3 v=texture2D(src,uv0).rgb;
 vec2 q=(uv0-.5)*dim/min(dim.x,dim.y);
 float h=exp(-dot(q,q)*3.);
 vec3 bg=vec3(.012,.017,.021)+h*vec3(.016,.024,.029);
 float peak=max(v.r,max(v.g,v.b));
 vec3 c=bg+v*(1.57/(1.+peak*1.67));
 gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.014,1.);
}`;
function setup(){
 let gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:exp});
 if(!gl){fallback();return}
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false,preserveDrawingBuffer:exp});
 camera=new T.OrthographicCamera(-600,600,450,-450,.1,4000);camera.position.z=1800;
 scene=new T.Scene();
 let fp=gl.getExtension('EXT_color_buffer_float');
 target=new T.WebGLRenderTarget(1,1,{type:fp?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false,minFilter:T.LinearFilter,generateMipmaps:false});
 let seed=131,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 count=exp?540000:innerWidth<=650?88000:220000;
 const geom=new T.BufferGeometry(),pos=new Float32Array(count*3),sp=new Float32Array(count*4);
 for(let i=0;i<pos.length;i++)pos[i]=rand();
 for(let i=0;i<sp.length;i++)sp[i]=rand();
 pos.set([790/896,.987,.51]);sp.set([.8,.4,.06,.29]);
 geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setAttribute('seeds',new T.BufferAttribute(sp,4));
 let uniforms={};for(let k of ['A','B','lp','scale','time','level','horseMix','mark'])uniforms[k]={value:0};
 mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false});
 let points=new T.Points(geom,mat);points.frustumCulled=false;scene.add(points);
 post=new T.Scene();pCam=new T.Camera();
 screen=new T.ShaderMaterial({uniforms:{src:{value:target.texture},dim:{value:new T.Vector2()}},vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:finish,depthTest:false,depthWrite:false});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),screen));
}
function resize(){
 let ratio=exp?1:Math.min(devicePixelRatio,2,Math.sqrt(4000000/(innerWidth*innerHeight)));
 sw=exp?1920:Math.round(innerWidth*ratio);sh=exp?1080:Math.round(innerHeight*ratio);
 if(renderer){renderer.setSize(sw,sh,false);target.setSize(sw,sh);screen.uniforms.dim.value.set(sw,sh)}
 else {canvas.width=sw;canvas.height=sh}
 dirty=true;
}
// In a manual view, rotate around the screen axes and hold magnification still.
let manualView=null;
const screenX=new T.Vector3(1,0,0),screenY=new T.Vector3(0,1,0);
function pose(){
 return manualView || {q:new T.Quaternion().setFromEuler(new T.Euler(angle*rad,yaw*rad,0,'YXZ')),height:((exp?918:1070)-Math.cos(angle*rad)**2*(exp?152:185)+95*Math.sin(angle*rad*2)**2)/zoom,width:(exp?1110:innerWidth<700?1030:1150)/zoom};
}
function draw(){
 let f=wrap(phase,1)*F,k=Math.floor(f)%F,u=f-Math.floor(f);
 let a=get(k),b=get((k+1)%F),ar=angle*rad,hm=Math.cos(ar)**2;
 let view=pose(),fac=Math.min(sw/view.width,sh/view.height);
 if(!renderer){softDraw(a.d,b.d,u,view.q,fac);return}
 camera.left=-(camera.right=sw/(2*fac));camera.bottom=-(camera.top=sh/(2*fac));camera.updateProjectionMatrix();
 scene.quaternion.copy(view.q);
 const values={A:a.tex,B:b.tex,lp:u,scale:fac,time:phase,level:1.15*178000/count,horseMix:hm,mark:focus};
 for(let k in values)mat.uniforms[k].value=values[k];
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,pCam);
}
let ctx,soft=[];
function fallback(){
 ctx=canvas.getContext('2d');
 for(let i=0,s=337;i<23000;i++){
  let r=()=>((s=Math.imul(s,16807)>>>0)/4294967296);
  let x=Math.floor(r()*896);
  const scale=9+40*r()**4;
  let dev=()=>scale*(r()+r()+r()-1.5)*2;
  soft.push([x+dev(),4*(x*H+Math.floor(r()*256)),4*(x*H+Math.floor(r()*256))+1, .9+r()*2,dev(),dev()])
 }
}
function softDraw(a,b,u,v,fac){
 ctx.fillStyle='#070b0e';ctx.fillRect(0,0,sw,sh);
 ctx.globalCompositeOperation='lighter';
 const m=new T.Matrix4().makeRotationFromQuaternion(v).elements;
 for(let i=0;i<soft.length;i++){
  let [x,iy,iz,d,dy,dz]=soft[i];
  if(!a[iy+2]||!b[iy+2])continue;
  if(i%7700===0)ctx.fillStyle=['#6c8796','#b19a7e','#a27859'][i/7700];
  let y=485-(a[iy]*(1-u)+b[iy]*u),z=a[iz]*(1-u)+b[iz]*u-500;
  let r=Math.max(1,d*fac);
  y+=dy;z+=dz;ctx.globalAlpha=.39;
  ctx.fillRect(sw/2+((x-448)*m[0]+y*m[4]+z*m[8])*fac,sh/2-((x-448)*m[1]+y*m[5]+z*m[9])*fac,r,r)
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 if(focus>0){
  ctx.fillStyle='coral';ctx.beginPath();ctx.arc(sw/2+(342*m[0]-222*m[4]-13*m[8])*fac,sh/2-(342*m[1]-222*m[5]-13*m[9])*fac,6,0,7);ctx.fill()
 }
}
function direct(time){
 let part=wrap(time,12),back=part>=6,d=part%6;
 let a=ease((d-3.55)/2.08);
 // The prerendered film holds a pose. The live sculpture has its own clock.
 if(exp)phase=d<3.2?d*3/3.2:0;
 angle=(back?1-a:a)*90;
 yaw=back?Math.sin(a*pi)*-29:0;
 if(exp)focus=ease((d-3.2)/.3)*(1-ease((d-5.72)/.28));
 zoom=1+(back?.09:.04)*Math.sin(pi*a);
}
function paint(){
 draw();
 let v=clamp(angle/90);track.value=v*90;
 $('.track').style.setProperty('--progress',v);
 $('#horse').classList.toggle('active',v<.02);$('#bird').classList.toggle('active',v>.98)
}
let lastTime=0,idle,drag=null;
function access(){
 body.classList.toggle('paused',!play);
 const msg=play?'Pause':'Play';
 $('#motion').setAttribute('aria-label',msg);$('#motion').title=msg+' (Space)';
 dirty=true
}
function wake(){
 body.classList.remove('idle');clearTimeout(idle);
 idle=setTimeout(()=>{if(play&&!drag&&!doc.querySelector('button:hover,input:hover'))body.classList.add('idle')},3100)
}
function step(now){
 const dt=lastTime?clamp((now-lastTime)/1000,0,.09):0;lastTime=now;
 if(play){
  phase=wrap(phase+dt*3/3.2,1);
  if(auto&&!drag){t=wrap(t+dt,12);direct(t)}
  dirty=true;
 }
 if(tween&&!drag){
  let u=reduce?1:ease((now-tween.start)/840);
  angle=tween.angle+(tween.to-tween.angle)*u;yaw=tween.yaw*(1-u);zoom=tween.zoom+(1-tween.zoom)*u;
  if(tween.from){
   const from=tween.from,to=tween.goal;
   manualView={q:from.q.clone().slerp(to.q,u),height:from.height+(to.height-from.height)*u,width:from.width+(to.width-from.width)*u};
  }
  if(u===1){tween=null;manualView=null}dirty=true
 }
 if(dirty){paint();dirty=false}
 requestAnimationFrame(step)
}
function activate(){wake();$('#hint').classList.remove('on')}
function manual(){
 auto=false;tween=null;dirty=true;activate()
}
function toggle(){
 play=!play;focus=play?0:1;
 access();activate()
}
function aim(to){
 manual();
 const goal={q:new T.Quaternion().setFromAxisAngle(screenX,to*rad),height:to===0?885:1070,width:innerWidth<700?1030:1150};
 tween={start:performance.now(),angle,yaw,zoom,to,from:manualView,goal}
}
function replay(){manualView=null;tween=null;play=auto=true;t=phase=focus=0;direct(t);activate();access()}
function full(){
 if(doc.fullscreenElement)doc.exitFullscreen().catch(()=>{});
 else doc.documentElement.requestFullscreen().catch(()=>{})
}
function events(){
 $('#motion').onclick=toggle;$('#again').onclick=replay;$('#full').onclick=full;
 if(!doc.fullscreenEnabled)$('#full').hidden=true;
 doc.onfullscreenchange=()=>{let l=doc.fullscreenElement?'Exit full screen':'Full screen';$('#full').title=l+' (F)';$('#full').setAttribute('aria-label',l)};
 $('#horse').onclick=()=>aim(0);$('#bird').onclick=()=>aim(90);
 track.oninput=()=>{manualView=null;manual();angle=Number(track.value);yaw=0;zoom=1;dirty=true};
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false,view:pose(),angle};
  activate();
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
   drag.vertical=Math.abs(dy)>=Math.abs(dx);
   drag.moved=true;manual();
  }
  const turn=drag.vertical?dy*158/Math.min(innerHeight,innerWidth*1.3):dx*270/innerWidth;
  const q=new T.Quaternion().setFromAxisAngle(drag.vertical?screenX:screenY,turn*rad);
  manualView={...drag.view,q:q.multiply(drag.view.q)};
  angle=drag.vertical?Math.asin(clamp(Math.abs(2*(q.y*q.z+q.w*q.x))))/rad:drag.angle;
  dirty=true;
 };
 canvas.onpointerup=e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  if(!drag.moved)toggle();
  drag=null;wake()
 };
 canvas.onlostpointercapture=e=>{if(drag&&drag.pointer===e.pointerId)drag=null};
 doc.addEventListener('pointermove',wake);
 doc.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const key=e.key.toLowerCase();
  if(key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  else if(key==='1'||key==='2')aim(key==='1'?0:90);
  else if(key==='r')replay();
  else if(key==='f'&&doc.fullscreenEnabled)full();
  else if((key==='arrowleft'||key==='arrowright')&&e.target!==track){
   e.preventDefault();phase=wrap(Math.round(phase*F)+(key==='arrowleft'?-1:1),F)/F;dirty=true;activate();
  }
  wake()
 };
 window.onresize=resize;
}
async function start(){
 let raw=atob($('#baked').textContent), bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 blob=new Uint16Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 let j=0;
 for(let i=0;i<F;i++){
  frames.push(j);
  for(let h=0;h<2*W;h++){while(j<blob.length&&blob[j++]!==65535){}}
 }
 setup();resize();direct(0);paint();
 $('#loading').remove();
 if(exp){
   window.captureFrame=time=>{direct(time);draw();return canvas.toDataURL('image/jpeg',.98).split(',')[1]};
 }else{
  events();access();wake();
  setTimeout(()=>{if(auto)$('#hint').classList.add('on')},300);
  setTimeout(()=>$('#hint').classList.remove('on'),2950);
  requestAnimationFrame(step)
 }
 window.readyArt=renderer?'Three.js '+T.REVISION:'Canvas';
}
start().catch(err=>{console.error(err);if($('#loading'))$('#loading').textContent='Open this file in an up-to-date browser.'});
