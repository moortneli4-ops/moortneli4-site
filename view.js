const theatre=document.querySelector('main');
const turned=matchMedia('(orientation:portrait) and (pointer:coarse)');
function localPoint(x,y){
 const r=theatre.getBoundingClientRect();
 return turned.matches?[(y-r.top)/r.height,(r.right-x)/r.width]:[(x-r.left)/r.width,(y-r.top)/r.height]
}
window.stageView=(request,cam,guest)=>{
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let x=0,y=0,gx=0,gy=0,tx=0,ty=0,u=0,v=0,last=0,frame,base;
 const inspect=()=>theatre.classList.contains('inspecting');
 const clamp=n=>Math.min(1,Math.max(-1,n));
 function step(now){
  frame=0;
  const f=1-Math.exp(-Math.min(65,now-last)/110);last=now;
  x+=(tx-x)*f;y+=(ty-y)*f;gx+=(u-gx)*f;gy+=(v-gy)*f;
  request();
  if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(u-gx)+Math.abs(v-gy)>.002)wake()
 }
 function wake(){if(!frame)frame=requestAnimationFrame(step)}
 function aim(a,b,c,d){
  tx=reduce.matches?0:clamp(a);ty=reduce.matches?0:clamp(b);
  u=clamp(c);v=clamp(d);wake()
 }
 theatre.addEventListener('pointermove',e=>{
  if(e.buttons||inspect()||e.pointerType!=='mouse')return;
  const [a,b]=localPoint(e.clientX,e.clientY);
  aim(2*a-1,2*b-1,(a-.77)*3.4,(.35-b)*3.2)
 });
 theatre.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')aim(0,0,0,0)});
 reduce.onchange=()=>aim(0,0,0,0);
 const btn=document.querySelector('#tilt'),full=document.querySelector('#wide');
 function sense(e){
  if(e.gamma==null||e.beta==null||inspect()||reduce.matches)return;
  base??=[e.gamma,e.beta];
  const angle=(turned.matches?90:(screen.orientation?.angle??window.orientation??0))*Math.PI/180;
  const dx=((e.gamma-base[0]+270)%180-90)/16,dy=((e.beta-base[1]+540)%360-180)/16;
  const a=dx*Math.cos(angle)+dy*Math.sin(angle),b=dy*Math.cos(angle)-dx*Math.sin(angle);
  aim(a,b,a,-b)
 }
 window.addEventListener('resize',()=>{base=null;aim(0,0,0,0)});
 const sensor=window.DeviceOrientationEvent;
 let listening=false;
 function listen(){
  window.addEventListener('deviceorientation',sense);listening=true;
  btn.textContent='关闭体感';btn.setAttribute('aria-pressed','true')
 }
 if(!sensor)btn.hidden=true;
 else if(!sensor.requestPermission&&matchMedia('(pointer:coarse)').matches)listen();
 btn.onclick=async()=>{
  if(listening){
   window.removeEventListener('deviceorientation',sense);base=null;listening=false;
   btn.textContent='开启体感';btn.setAttribute('aria-pressed','false');aim(0,0,0,0);return
  }
  try{
   if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error();
   listen()
  }catch{btn.textContent='未授权'}
 };
 full.hidden=!document.fullscreenEnabled;
 full.onclick=async()=>{
  if(document.fullscreenElement)return document.exitFullscreen();
  try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch{}
 };
 document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'退出全屏':'全屏横屏');
 return ()=>{
  if(!inspect()){cam.position.setFromSphericalCoords(1650,Math.PI/2-.39+y*.023,x*.042);cam.position.y+=123}
  if(guest.visible&&guest.track)guest.track(inspect()?0:gx,inspect()?0:gy)
 }
}

