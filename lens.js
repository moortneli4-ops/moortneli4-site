window.theatreLens=function({T,scene,group,mesh,paint,box},cam,main,request){
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const frame=new T.Vector3(0,123,0),eye=new T.Vector3(),aim=new T.Vector3();
 const seats=group();seats.visible=false;
 let curtain;
 let rush=null;
 function makeRush(){
  const target=new T.WebGLRenderTarget(1280,720);
  const pass=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,
   uniforms:{picture:{value:target.texture},speed:{value:0}},
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    varying vec2 coord;
    uniform sampler2D picture;
    uniform float speed;
    void main(){
     vec2 delta=coord-vec2(.5,.52);
     vec2 trail=delta*speed*smoothstep(.095,.62,length(delta));
     float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
     vec3 sum=vec3(0.);
     for(int i=0;i<16;i++){
      float f=(float(i)+jitter)/16.;
      sum+=texture2D(picture,coord-trail*f).rgb*(1.5-f);
     }
     gl_FragColor=vec4(sum/16.,1.);
     #include <colorspace_fragment>
    }`
  }));
  pass.add(surface);
  return {draw(renderer,speed){
   surface.material.uniforms.speed.value=speed;
   renderer.setRenderTarget(target);renderer.render(scene,cam);
   renderer.setRenderTarget(null);renderer.render(pass,camera)
  },dispose(){target.dispose();surface.geometry.dispose();surface.material.dispose()}}
 }
 // A single instanced bank per upholstery layer. Nothing remains after entry.
 function auditorium(){
  const poses=[];
  const rows=18;
  for(let row=0;row<rows;row++)for(let i=-8;i<=8;i++){
   if(!i)continue;
   const x=i*147+Math.sign(i)*60;
   poses.push([x,38+row*22,925+row*258-x*x*.00009])
  }
  const dummy=new T.Object3D();
  function batch(geo,color,dy,dz){
   const bank=new T.InstancedMesh(geo,paint(color),poses.length);
   poses.forEach(([x,y,z],i)=>{
    dummy.position.set(x,y+dy,z+dz);dummy.rotation.y=x*.00021;dummy.updateMatrix();bank.setMatrixAt(i,dummy.matrix)
   });
   seats.add(bank)
  }
  function back(r){
   const g=new T.Shape(),w=63-r,h=94-r;
   g.moveTo(-w,-128);g.lineTo(-w,h-34);g.quadraticCurveTo(-w,h+5,0,h+5);
   g.quadraticCurveTo(w,h+5,w,h-34);g.lineTo(w,-128);g.closePath();
   return new T.ExtrudeGeometry(g,{depth:8,bevelThickness:3,bevelSize:3,bevelSegments:2})
  }
  batch(back(0),0x331b24,0,0);batch(back(4),0xb8824d,0,10);batch(back(8),0x6e142c,0,18);
  batch(new T.BoxGeometry(23,6,4),0xd3a45c,44,29);
  const dark=paint(0x20141e),brass=paint(0xb98b51),wine=paint(0x65172e);
  const lamp=new T.MeshBasicMaterial({color:0xffc27a});
  for(let i=0;i<rows;i++){
   const z=922+i*258,y=-116+i*22;
   box(seats,0,y-13,z,2800,26,260,dark);
   box(seats,0,y+1,z,263,3,258,wine);
   for(const side of [-1,1]){
    box(seats,side*119,y+3,z,5,2,258,brass);
    box(seats,side*109,y+3,z,2,2,258,brass);
    box(seats,side*132,y+9,z,9,16,43,lamp);
    if(i%2===0){
     box(seats,side*1280,405,z,80,1110,105,wine);
     box(seats,side*1239,410,z,6,1080,18,brass);
     box(seats,side*1226,370+i*22,z,25,98,32,lamp)
    }
   }
  }
  for(const side of [-1,1]){
   box(seats,side*1330,455,3120,70,1300,5250,dark);
   box(seats,side*1090,460,600,530,1250,64,dark);
   for(const x of [846,920,1180])box(seats,x*side,350,652,21,990,60,brass);
   box(seats,side*880,350,640,48,980,60,wine);
  }
  box(seats,0,910,616,2640,408,50,dark);
  box(seats,0,720,653,1800,24,34,brass);
  box(seats,0,747,648,1800,23,20,wine);
  box(seats,0,-126,707,2600,24,176,dark);
  seats.visible=true
 }
 const framing={guest:[175,870],songs:[170,900],collect:[82,708],chart:[75,662],tools:[165,957],chara:[154,840],downloads:[60,540],photo:[139,747],about:[173,930],album:[154,815],contact:[64,508],story:[0,578]};
 let start=0,dolly=0,offset=0,active=null,raf=0;
 const pose={x:0,y:123,z:0,d:1650,p:.39,w:0,off:0};
 function zoom(item){
  const [height,distance]=framing[item.action];
  const {x,y,z}=item.obj.position;
  const right=x>0;
  active=right ? .258 : .742;
  move({x,y:y+height,z,d:distance,p:distance<700?.32:.24,w:1,off:right?-.406:.406},530);
  main.classList.add('closeup');
 }
 function move(end,ms){
  cancelAnimationFrame(raf);
  const from={...pose},at=performance.now();
  function step(now){
   const t=still.matches?1:Math.min(1,(now-at)/ms),s=t*t*(3-2*t);
   for(const k in end)pose[k]=from[k]+(end[k]-from[k])*s;
   request();
   if(t<1)raf=requestAnimationFrame(step);
   else if(!active)main.classList.remove('closeup')
  }
  step(at)
 }
 function place(panel){
  if(!active)return;
  const r=main.getBoundingClientRect(),rot=turned.matches;
  panel.style.setProperty('--px',r.left+r.width*(rot?.5:active)+'px');
  panel.style.setProperty('--py',r.top+r.height*(rot?active:.5)+'px');
  panel.style.setProperty('--unit',main.clientWidth/100+'px')
 }
 return {
  render(renderer){
   if(start>.135){
    rush??=makeRush();
    rush.draw(renderer,.115*Math.pow((start-.135)/.865,.7))
   }else{
    if(rush){rush.dispose();rush=null}
    renderer.render(scene,cam)
   }
  },
  zoom,place,can:item=>!!item&&!!framing[item.action],
  home(){if(active){active=null;move({x:0,y:123,z:0,d:1650,p:.39,w:0,off:0},405)}},
  prepare(canvas){
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   map.generateMipmaps=false;map.minFilter=T.LinearFilter;
   curtain=new T.Mesh(new T.PlaneGeometry(1670,718),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
   curtain.position.set(0,359,632);curtain.renderOrder=100;
   scene.add(curtain);auditorium()
  },
  entry(t,opening){
   start=1-t;
   if(curtain&&opening>0)curtain.material.map.needsUpdate=true;
   if(curtain&&opening>=1){
    scene.remove(curtain);curtain.material.map.dispose();curtain.material.dispose();curtain.geometry.dispose();curtain=null
   }
   if(t>=1&&seats.parent){
    scene.remove(seats);seats.traverse(o=>{if(o.isMesh){o.dispose?.();o.geometry.dispose();o.material.dispose()}});seats.clear()
   }
  }, pull(k){dolly=still.matches?0:k},
  apply(){
   aim.copy(frame);
   if(start){
    cam.position.lerp(eye.set(0,735,5860),start);
    cam.position.y-=272*Math.sin(start*Math.PI);
    aim.y+=start*185
   }else if(dolly){
    cam.position.z+=dolly*445;cam.position.y+=dolly*94
   }
   if(pose.w){
    aim.set(pose.x,pose.y,pose.z);
    eye.set(0,Math.sin(pose.p)*pose.d,Math.cos(pose.p)*pose.d).add(aim);
    cam.position.lerp(eye,pose.w)
   }
   if(offset!==pose.off){
    offset=pose.off;cam.projectionMatrix.elements[8]=offset;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   }
   cam.lookAt(aim)
  }
 }
}
