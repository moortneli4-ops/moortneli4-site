// Web adaptation, 2026-12-31. Model by @瓜Po. See NOTICE.md and LICENSE.
function whaleStage({kit,main,acts,cam,el,lens,request},[popWork,petWork],actIndex=4){
  const {T,group,cyl,box,ball,mesh,texture,paint,shadow}=kit;
  const drum=group(0,5,64),board=group(-276,5,-65),pc=group(383,5,42);
  drum.visible=board.visible=pc.visible=false;
  acts[actIndex]=[{obj:drum},{obj:pc},{obj:board}];
  const gold=paint(0xc29b60,50),wood=paint(0x633633),green=paint(0x163e3e),red=paint(0x95233e);
  shadow(drum,0,1,0,490,440);
  for(const [y,r,h,m] of [[10,201,17,wood],[20,198,6,gold],[50,192,54,green],[78,198,6,gold],[88,194,14,red]]){
    cyl(drum,0,y,0,r,h,m,r,80);
  }
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16;
    ball(drum,192*Math.sin(a),50,192*Math.cos(a),5,gold);
  }
  board.rotation.y=.28;
  board.scale.setScalar(.79);
  shadow(board,0,1,0,366,164);
  for(const x of [-92,92]){
    for(const s of [-1,1])box(board,x,130,s*29-32,16,264,16,wood).rotation.x=-s*.22;
  }
  box(board,0,193,0,290,201,20,wood);
  box(board,0,193,11,274,185,4,gold);
  const map=texture(810,540,(c,w,h)=>{
    c.fillStyle='#153938';c.fillRect(0,0,w,h);
    c.textAlign='center';c.fillStyle='#ffdfa0';
    c.font='900 85px "Microsoft YaHei"';c.fillText('超合金鲸鱼娘',w/2,122);
    c.fillRect(84,167,w-168,4);
    c.fillStyle='#fff5d7';c.font='bold 57px "Microsoft YaHei"';
    c.fillText('拖住甩出，钢盆撞飞',w/2,270);
    c.fillText('连拍三下或点这里',w/2,366);
    c.fillStyle='#a6d6c8';c.font='bold 41px "Microsoft YaHei"';c.fillText('模型制作  @瓜Po',w/2,477);
  });
  mesh(board,new T.PlaneGeometry(266,177),new T.MeshBasicMaterial({map}),0,193,14);

  // A louvred CRT and a separate keyboard on a wooden writing desk.
  pc.rotation.y=-.32;
  const cream=paint(0xe2cca0),edge=paint(0xa89475),dark=paint(0x27222a),ivory=paint(0xffebc8);
  shadow(pc,0,1,0,490,330);
  for(const x of [-131,131])for(const z of [-87,87]){
    cyl(pc,x,50,z,12,100,wood,8);
    cyl(pc,x,8,z,10,14,gold);
  }
  box(pc,0,87,0,296,28,196,wood);
  box(pc,0,100,0,329,6,234,gold);
  box(pc,0,110,0,334,15,239,wood);
  const crt=group(0,118,-34,pc);
  box(crt,0,7,0,201,13,115,dark);
  box(crt,0,30,0,238,37,142,cream);
  box(crt,0,29,72,225,27,3,edge);
  box(crt,54,30,74,83,6,2,dark);
  box(crt,0,128,-13,202,157,117,edge);
  box(crt,0,130,32,222,170,78,cream);
  box(crt,0,137,72,199,138,5,edge);
  box(crt,0,137,75,190,130,3,dark);
  for(let i=0;i<10;i++){
    box(crt,-98+i*6,30,74,3,16,2,dark);
    box(crt,0,207,-66+i*7,150,2,3,dark);
  }
  for(const x of [62,85])box(crt,x,57,73,17,8,5,edge);
  const lamp=kit.flat(0x71ffd8);
  ball(crt,-86,57,73,4,lamp);
  const screen=texture(720,480,()=>{});
  mesh(crt,new T.PlaneGeometry(180,120),new T.MeshBasicMaterial({map:screen}),0,137,77);
  const keyboard=group(-20,121,80,pc);
  keyboard.rotation.x=-.10;
  box(keyboard,0,3,0,210,10,60,edge);
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){
    if(j===3&&i>3&&i<10)continue;
    box(keyboard,i*14-91,10,j*13-19,j===3&&i===3?95:12,7,11,
      i===0&&j===0?red:i===13?green:ivory).position.x+=j===3&&i===3?42:0;
  }
  ball(pc,121,127,77,15,cream).scale.set(1,.68,1.55);
  kit.tube(pc,[[121,125,58],[138,121,37],[141,122,-21],[100,124,-42]],2,dark);
  let enabled=true,timer,hideTimer,sample=0;
  function monitor(){
    const c=screen.image.getContext('2d');
    c.fillStyle='#091d22';c.fillRect(0,0,720,480);
    c.textAlign='center';c.fillStyle=enabled?'#81ffd3':'#b19983';
    c.font='bold 97px Consolas,monospace';c.fillText('HarnessPop',360,218);
    c.font='bold 53px "Microsoft YaHei"';c.fillText(enabled?'●  提醒已开启':'○  提醒已关闭',360,337);
    c.fillStyle='#0002';for(let i=0;i<480;i+=6)c.fillRect(0,i,720,2);
    lamp.color.set(enabled?0x71ffd8:0xea8541);
    screen.needsUpdate=true;request();
  }
  monitor();
  const toast=document.createElement('button'),preview=new Image();
  toast.className='harness-pop';toast.hidden=true;toast.setAttribute('aria-label','收起这次 HarnessPop 模拟提醒');
  preview.alt='';preview.draggable=false;toast.append(preview);main.append(toast);
  function dismiss(){clearTimeout(hideTimer);toast.hidden=true}
  toast.onclick=e=>{e.stopPropagation();dismiss()};
  function schedule(){
    clearTimeout(timer);timer=null;dismiss();
    if(!active||!enabled||main.matches('.closeup,.changing')||document.querySelector('dialog[open]'))return;
    timer=setTimeout(function scheduleNext(){
      if(!active||!enabled||main.matches('.closeup,.changing')||document.querySelector('dialog[open]'))return;
      preview.src='portfolio/img/harnesspop-'+['gpt','dsh','cursor','antigravity'][sample++%4]+'.png';
      toast.hidden=false;
      hideTimer=setTimeout(dismiss,3000);
      timer=setTimeout(scheduleNext,5000+Math.random()*5000);
    },5000+Math.random()*5000);
  }

  // Use one stage coordinate system for both screen orientations.
  const W=1440,H=810,base='portfolio/whale/';
  const layer=document.createElement('div');
  layer.className='whale-layer';
  layer.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:9';
  layer.hidden=true;
  main.append(layer);
  function body(name,w,h){
    const node=document.createElement('div');
    node.style.cssText='position:absolute;touch-action:none;pointer-events:auto;cursor:grab;user-select:none;filter:drop-shadow(0 .45cqw .32cqw #12081777)';
    node.style.width=w/W*100+'%';node.style.height=h/H*100+'%';
    node.setAttribute('aria-label',name);
    layer.append(node);
    return {node,w,h,x:0,y:0,vx:0,vy:0,spin:0,angle:0};
  }
  const pet=body('拍一拍超合金鲸鱼娘',290,330),hat=body('钢盆',224,95);
  const canvas=document.createElement('canvas'),basin=new Image();
  canvas.style.display='block';
  basin.style.cssText='width:100%;height:100%;pointer-events:none';
  pet.node.append(canvas);hat.node.append(basin);hat.node.hidden=true;
  pet.node.tabIndex=0;pet.node.role='button';
  pet.node.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)pat()}
  };
  const clamp=(x,max)=>Math.max(0,Math.min(max,x));
  function draw(b){
    const rad=b.angle*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));
    const padX=Math.max(0,(c*b.w+s*b.h-b.w)/2),padY=Math.max(0,(s*b.w+c*b.h-b.h)/2);
    b.x=padX+clamp(b.x-padX,W-b.w-2*padX);b.y=padY+clamp(b.y-padY,H-b.h-2*padY);
    b.node.style.left=b.x/W*100+'%';b.node.style.top=b.y/H*100+'%';
    b.node.style.transform='rotate('+b.angle+'deg)';
  }
  let engine,loading,drag,frame,last,mergeAfter=0,active=false;
  const panel=document.querySelector('#panel'),section=panel.querySelector('section');
  let pats=0,lastPat=0;
  function pat(){
    if(!active||!engine||panel.open)return;
    const now=performance.now();
    pats=now-lastPat<750?pats+1:1;lastPat=now;
    engine.poke(canvas);
    window.stageSound.cue('pat'+pats);
    if(pats===3)near(false);
  }
  function resetPet(){
    cancel();cancelAnimationFrame(frame);frame=0;
    hat.node.hidden=true;engine?.setBasin(true);
    Object.assign(pet,{x:(W-pet.w)/2,y:151,vx:0,vy:0,angle:0});draw(pet);
  }
  function near(computer){
    if(!active||panel.open||main.matches('.closeup,.changing'))return;
    pats=0;clearTimeout(timer);dismiss();
    resetPet();
    layer.classList.add(computer?'inspect-pc':'inspect-pet');
    const [name,,description,url]=computer?popWork:petWork;
    const position=(computer?pc:drum).position.clone();
    if(!computer)position.y+=70;
    lens.zoom({action:computer?'about':'guest',obj:{position}});
    lens.place(panel);
    panel.classList.add('beside');
    panel.querySelector('h2').textContent=name;
    const info=document.createElement('p'),link=document.createElement('a');
    info.textContent=description;link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent='打开 GitHub 仓库';
    section.replaceChildren(info,link);
    if(computer){
      const toggle=document.createElement('button');
      function label(){toggle.textContent=enabled?'关闭自动提醒':'开启自动提醒'}
      label();toggle.onclick=()=>{enabled=!enabled;label();monitor()};
      section.append(toggle);
    }
    window.stageSound.cue('near',computer?.32:-.32);
    panel.showModal();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      panel.animate([{opacity:0},{opacity:0,offset:.42},{opacity:1}],490);
  }
  panel.addEventListener('close',()=>{
    layer.classList.remove('inspect-pet','inspect-pc');
    if(active&&!main.matches('.closeup'))schedule();
  });
  new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:['open']});
  const keys=[board,pc].map((obj,i)=>{
    const b=document.createElement('button');
    b.className='playground-key';b.hidden=true;b.style.left=i?'71%':'26%';
    b.textContent=i?'靠近 HarnessPop 电脑':'靠近鲸鱼娘';
    b.onclick=()=>near(i===1);main.append(b);return b;
  });
  const ray=new T.Raycaster();
  function target(e){
    if(!active||panel.open||main.matches('.closeup,.changing'))return null;
    const [x,y]=localPoint(e.clientX,e.clientY);
    ray.setFromCamera({x:x*2-1,y:1-y*2},cam);
    const hit=ray.intersectObjects([board,pc],true).find(h=>h.object.material?.depthWrite);
    if(!hit)return null;
    let o=hit.object;while(o&&o!==board&&o!==pc)o=o.parent;
    return o;
  }
  let pressed;
  el.addEventListener('pointerdown',e=>{pressed=target(e)},true);
  el.addEventListener('pointermove',e=>{
    if(!active)return;
    const o=target(e);
    el.title=o===pc?'HarnessPop':o===board?'超合金鲸鱼娘':'';
    if(o){e.stopImmediatePropagation();el.style.cursor='pointer'}
    else el.style.cursor='default';
  },true);
  el.addEventListener('click',e=>{
    const o=target(e);
    if(o){e.stopImmediatePropagation();if(pressed===o)near(o===pc)}
    pressed=null;
  },true);
  const sounds=new Map();
  function hit(name){
    if(!active||document.querySelector('[data-fx]').ariaPressed==='false')return;
    const audio=sounds.get(name);
    if(audio){audio.currentTime=0;audio.play().catch(()=>{})}
  }
  function rebound(b,speed,now){
    const split=b===pet&&hat.node.hidden&&speed>=2600;
    if(split){
      hat.node.hidden=false;engine.setBasin(false);
      hat.x=pet.x+20;hat.y=pet.y+36;
      hat.vx=pet.vx*.52-pet.vy*.48;hat.vy=pet.vy*.52+pet.vx*.48;
      hat.spin=hat.vx>0?600:-600;hat.angle=0;
      mergeAfter=now+850;draw(hat);
    }
    const soft=b===pet&&!hat.node.hidden&&!split;
    hit(soft?'soft-hit':speed>=1800?'pipe-hit':'basin-'+(1+Math.floor(Math.random()*5)));
    if(b===pet)engine.poke(canvas);
  }
  function merge(now){
    if(hat.node.hidden||(!drag?.moved&&now<mergeAfter))return;
    if(Math.abs(hat.x+hat.w/2-pet.x-pet.w/2)>pet.w*.59||
       Math.abs(hat.y+hat.h/2-pet.y-pet.h*.44)>pet.h*.5)return;
    if(drag?.b===hat)cancel();
    hat.node.hidden=true;engine.setBasin(true);engine.poke(canvas);hit('basin-1');
  }
  function step(now){
    frame=0;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    let moving=false;
    for(const b of [pet,hat]){
      if(b.node.hidden||drag?.b===b)continue;
      const metal=b===hat,speed=Math.hypot(b.vx,b.vy);
      if(speed<34){b.vx=b.vy=0;if(!metal&&b.angle){b.angle=0;draw(b)}continue}
      const loss=Math.max(0,Math.exp(-(metal?.55:.85)*dt)-(metal?120:240)*dt/speed);
      b.vx*=loss;b.vy*=loss;b.x+=b.vx*dt;b.y+=b.vy*dt;
      let impact=0;
      const rest=metal?.9:.78,x=b.x,y=b.y;
      b.angle=metal?b.angle+b.spin*dt:Math.max(-12,Math.min(12,b.vx*.0075));
      b.spin*=Math.exp(-1.3*dt);
      draw(b);moving=true;
      if((b.x-x)*b.vx<-.01){impact=Math.abs(b.vx);b.vx*=-rest}
      if((b.y-y)*b.vy<-.01){impact=Math.max(impact,Math.abs(b.vy));b.vy*=-rest}
      if(impact>90)rebound(b,impact,now);
    }
    if(moving){merge(now);frame=requestAnimationFrame(step)}
  }
  function point(e){
    const [x,y]=localPoint(e.clientX,e.clientY);
    return {x:x*W,y:y*H,t:e.timeStamp};
  }
  function cancel(){
    if(!drag)return;
    const {b,id}=drag;drag=null;
    b.node.style.cursor='grab';
    if(b.node.hasPointerCapture(id))b.node.releasePointerCapture(id);
  }
  for(const b of [pet,hat]){
    const node=b.node;
    node.onpointerdown=e=>{
      if(!active||drag||e.button!==0)return;
      e.preventDefault();node.setPointerCapture(e.pointerId);
      const p=point(e);
      drag={b,id:e.pointerId,p,x:b.x,y:b.y,samples:[p],moved:false};
      node.style.cursor='grabbing';b.vx=b.vy=b.angle=0;draw(b);
    };
    node.onpointermove=e=>{
      if(drag?.b!==b||drag.id!==e.pointerId)return;
      const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y;
      if(!drag.moved&&Math.hypot(dx,dy)<6)return;
      pats=0;drag.moved=true;b.x=drag.x+dx;b.y=drag.y+dy;draw(b);
      drag.samples.push(p);
      while(drag.samples.length>2&&p.t-drag.samples[0].t>100)drag.samples.shift();
      merge(performance.now());
    };
    node.onpointerup=e=>{
      if(drag?.b!==b||drag.id!==e.pointerId)return;
      const {samples,moved}=drag;cancel();
      if(!moved){if(b===pet)pat();else hit('basin-2');return}
      const end=point(e),p=samples[0];
      if(end.t-samples.at(-1).t>100)return;
      const dx=end.x-p.x,dy=end.y-p.y;
      const gain=Math.min(1000/Math.max(12,end.t-p.t),6400/Math.max(1,Math.hypot(dx,dy)));
      if(Math.hypot(dx,dy)*gain<380)return;
      b.vx=dx*gain;b.vy=dy*gain;b.spin=Math.sign(dx)*450;
      if(!frame){last=performance.now();frame=requestAnimationFrame(step)}
    };
    node.onlostpointercapture=node.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
  }
  function script(file){
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.onload=resolve;s.onerror=reject;s.src=base+file;document.head.append(s);
    });
  }
  async function load(){
    basin.src=base+'basin.png';
    for(const name of ['soft-hit','pipe-hit','basin-1','basin-2','basin-3','basin-4','basin-5']){
      const a=new Audio(base+'sfx/'+name+'.wav');a.volume=.48;sounds.set(name,a);
    }
    if(!window.PIXI)await script('vendor/pixi.min.js');
    if(!window.PIXI.live2d)await script('vendor/pixi-live2d-display.cubism4.min.js');
    if(!window.createWhaleEngine)await script('engine.js');
    engine=await window.createWhaleEngine(canvas,{modelUrl:base+'model/whale.model3.json'});
    engine.setBasin(true);engine.setPaused(!active);
    if(active)engine.layout();
    layer.style.visibility='visible';
  }
  function sync(){
    const on=Number(main.dataset.act)===actIndex+1&&!main.classList.contains('changing')&&!document.hidden;
    if(on===active){if(on&&!main.matches('.closeup')&&!timer)schedule();return}
    active=on;layer.hidden=!on;
    keys.forEach(b=>b.hidden=!on);
    pats=0;pressed=null;schedule();
    cancel();cancelAnimationFrame(frame);frame=0;
    for(const a of sounds.values())a.pause();
    engine?.setPaused(!on);
    if(!on)return;
    resetPet();
    if(engine){engine.layout();return}
    layer.style.visibility='hidden';
    loading??=load().catch(error=>{loading=null;console.error('鲸鱼娘加载失败',error)});
  }
  new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['data-act','class']});
  document.addEventListener('visibilitychange',sync);
  return {openPet:()=>near(false)};
}
