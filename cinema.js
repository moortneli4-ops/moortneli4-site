function cinema(stage,screenAct='2'){
  const {T,scene,group,box,cyl,ball,ring,tube,mesh,paint,flat,shadow}=stage.kit;
  const left=group(),right=group(),projection=group(),root=group();
  const trucks=[left,right,projection,root];
  trucks.forEach(o=>o.visible=false);
  const iron=paint(0x273548,48), black=paint(0x100f1a), gold=paint(0xc19861,64),
    rim=paint(0x8297ab,55), red=flat(0xff693c), mint=flat(0x7aefdd), bulb=flat(0xffe4ab);
  const B=(p,x,y,z,w,h,d,m)=>box(p,x,y,z,w,h,d,m);
  function disc(p,x,y,z,r,h,m){
    const o=cyl(p,x,y,z,r,h,m);o.rotation.x=Math.PI/2;return o;
  }
  const screen=group(0,203,63,root);
  screen.rotation.set(-.24,-.045,0);
  screen.scale.setScalar(.86);
  B(screen,0,0,0,870,426,20,black);
  for(const s of [-1,1]){
    B(screen,0,s*207,11,874,9,10,rim);
    B(screen,s*429,0,11,6,414,10,gold);
    const anchor=screen.localToWorld(new T.Vector3(s*382,207,0));
    cyl(root,anchor.x,anchor.y+330,anchor.z,2.8,660,rim);
    B(screen,s*382,214,0,27,20,23,gold);
    ring(screen,s*382,231,0,10,3,gold);
    for(let i=-9;i<=9;i++)disc(screen,i*45,s*207,17,2,2,black);
  }
  const film=document.createElement('canvas');
  film.width=208;film.height=99;
  const tex=new T.CanvasTexture(film);
  tex.colorSpace=T.SRGBColorSpace;
  tex.generateMipmaps=false;
  tex.minFilter=T.LinearFilter;
  const picture=new T.MeshBasicMaterial({map:tex});
  const drift=new T.Vector3();
  picture.onBeforeCompile=shader=>{
    shader.uniforms.drift={value:drift};
    shader.fragmentShader='uniform vec3 drift;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv-.5;
      vec2 uv=.5+p*.963+drift.xy+vec2(.004*p.y,p.x*p.y*.024);
      float edge=dot(p,p);
      vec2 dx=vec2(.005+.014*edge,0.),dy=vec2(0.,.009+.02*edge);
      vec3 blurred=texture2D(map,uv).rgb*.28;
      blurred+=.18*(texture2D(map,uv+dx).rgb+texture2D(map,uv-dx).rgb+
                     texture2D(map,uv+dy).rgb+texture2D(map,uv-dy).rgb);
      blurred.r=mix(blurred.r,texture2D(map,uv+dx*1.5).r,.28);
      blurred.b=mix(blurred.b,texture2D(map,uv-dx*1.5).b,.28);
      vec2 cell=floor(vMapUv*vec2(440.,209.));
      float grain=fract(52.982*fract(dot(cell+drift.z,vec2(.06711,.005837))))-.5;
      float weave=sin(vMapUv.y*855.)*.038+sin(vMapUv.x*1550.)*.023;
      float hot=exp(-6.*dot(p+vec2(.12,.02),p+vec2(.12,.02)));
      vec3 ink=mix(blurred,vec3(dot(blurred,vec3(.25,.6,.15))),.26);
      ink=ink/(.85+ink)*1.16;
      ink=ink*vec3(.83,.91,.89)+vec3(.047,.054,.057)+hot*vec3(.069,.063,.042);
      diffuseColor.rgb*=ink*(1.-1.23*edge+weave+grain*.31)+grain*.038;
    `);
  };
  picture.userData.drift=drift;
  mesh(screen,new T.PlaneGeometry(840,399),picture,0,0,12);
  function caseBox(p,w,h,d){
    B(p,0,h/2,0,w,h,d,iron);
    for(const s of [-1,1]){
      B(p,s*(w/2-4),h/2,d/2,7,h,7,rim);
      for(const y of [5,h-6]){
        B(p,0,y,s*d/2,w,7,8,rim);
        B(p,s*(w/2-3),y,0,7,7,d,rim);
        B(p,s*(w/2-8),y,d/2+4,17,12,4,gold);
      }
      B(p,s*w*.3,h*.7,d/2+4,13,21,5,gold);
    }
    B(p,0,h*.42,d/2+2,48,22,4,black);
    B(p,0,h*.42,d/2+7,37,6,6,rim);
  }
  const booth=group(-487,6,256,left);
  booth.rotation.y=.25;
  shadow(booth,0,1,0,335,221);
  caseBox(booth,203,94,132);
  const unit=group(0,152,0,booth);
  unit.rotation.y=-1.17;
  unit.rotation.x=.12;
  B(unit,0,-46,0,88,12,146,black);
  B(unit,0,0,0,80,86,142,iron);
  for(const s of [-1,1]){
    B(unit,s*41,0,0,4,76,134,gold);
    B(unit,s*44,0,0,4,71,128,black);
    for(let j=0;j<10;j++)B(unit,s*47,1,5*j-13,3,38,2,rim);
    for(const z of [-46,-30])ball(unit,s*48,-22,z,4,z===-46?red:mint);
  }
  for(const [z,r,m] of [[-76,29,black],[-87,24,gold],[-100,21,iron],[-112,26,gold],[-118,23,black],[-121,19,bulb]])disc(unit,0,0,z,r,9,m);
  const reels=[];
  for(const z of [-45,49]){
    B(unit,0,56,z,12,62,12,iron);
    const axle=group(0,86,z,unit);
    axle.rotation.y=Math.PI/2;
    disc(axle,0,0,0,39,26,black);
    const reel=group(0,0,0,axle);reels.push(reel);
    for(const s of [-1,1]){
      disc(reel,0,0,s*15,44,4,rim);
      ring(reel,0,0,s*18,42,2,gold);
      disc(reel,0,0,s*19,9,7,gold);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        disc(reel,26*Math.cos(a),26*Math.sin(a),s*18,10,3,black);
      }
    }
  }
  // Beam runs from the actual lens to the four corners of the screen.
  root.updateMatrixWorld(true);
  const origin=unit.localToWorld(new T.Vector3(0,0,-127));
  const glowMap=stage.kit.texture(128,128,c=>{
    const glow=c.createRadialGradient(64,64,0,64,64,64);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(.18,'#c1eaffaa');
    glow.addColorStop(1,'#85bfff00');
    c.fillStyle=glow;c.fillRect(0,0,128,128);
  });
  const flare=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,depthWrite:false}));
  flare.position.copy(origin);flare.scale.setScalar(106);projection.add(flare);
  const corners=[[-420,-199],[420,-199],[420,199],[-420,199]].map(([x,y])=>screen.localToWorld(new T.Vector3(x,y,14)));
  for(let i=0;i<4;i++){
    const g=new T.BufferGeometry().setFromPoints([origin,corners[i],corners[(i+1)%4]]);
    const mat=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color()}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      vertexShader:'varying float strength;void main(){strength=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying float strength;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.009+.32*pow(strength,4.));}'});
    g.setAttribute('uv',new T.Float32BufferAttribute([1,0,0,0,0,0],2));
    mesh(projection,g,mat,0,0,0).castShadow=false;
  }
  const lamp=new T.PointLight(0xc2edff,36000,310);
  lamp.position.copy(origin);projection.add(lamp);
  const wash=new T.PointLight(0x86cfff,98000,620);
  wash.position.set(64,196,51);root.add(wash);
  // Stereo cabinets and rack-mounted amps.
  for(const s of [-1,1]){
    const speaker=group(s*503,6,-72,s<0?left:right);
    speaker.rotation.y=-s*.34;
    B(speaker,0,137,0,119,274,109,iron);
    B(speaker,0,137,56,111,265,6,black);
    for(const [y,r] of [[63,47],[164,40],[236,20]]){
      disc(speaker,0,y,60,r,8,iron);
      ring(speaker,0,y,65,r-2,2.5,rim);
      ring(speaker,0,y,65,r*.76,4,black);
      disc(speaker,0,y,66,r*.42,7,black);
      ring(speaker,0,y,70,r*.39,1,gold);
    }
    B(speaker,0,12,62,28,5,5,gold);
    shadow(speaker,0,0,0,204,180);
  }
  const rack=group(497,6,169,right);rack.rotation.y=-.34;
  caseBox(rack,190,154,130);
  for(let i=0;i<4;i++){
    const y=28+i*33;
    B(rack,0,y,72,165,30,9,black);
    for(let j=0;j<4;j++)disc(rack,15+j*18,y,80,6,7,rim);
    for(let j=0;j<10;j++)B(rack,-68+j*6,y,78,4,6,2,j<7?mint:j<9?bulb:red);
    for(const dy of [-8,8])B(rack,-40,y+dy,78,61,2,2,iron);
  }
  const cans=group(335,6,277,right);
  for(let j=0;j<3;j++){
    cyl(cans,j*5,10+j*20,0,60,18,iron);
    cyl(cans,j*5,17+j*20,0,61,4,rim);
  }
  cyl(cans,10,61,0,26,2,gold);
  for(let j=0;j<4;j++)tube(right,[[441,34,101],[534,10,106],[564+j*12,9,196],[453,9,261+j*12],[219,9,268+j*9],[145,9,101],[210,9,-153]],4,j===2?iron:black);
  const lamps=scene.children.filter(o=>o.isLight).map(o=>[o,o.intensity]);
  const homeLight=stage.key.position.clone();
  const player=stage.projector=projectionPlayer(stage,screenAct,booth,right,screen,film,picture,projection,lamp,wash,flare);
  const draw=stage.draw;
  let lastAct='1';
  stage.draw=()=>{
    const act=stage.main.dataset.act;
    const active=act===screenAct;
    player.frame(active);
    if(act!==lastAct){
      lastAct=act;
      stage.el.title='';
      for(const [light,power] of lamps)light.intensity=power*(active?.115:1);
      stage.key.position.copy(homeLight);
      stage.renderer.shadowMap.needsUpdate=true;
    }
    draw();
  };
  left.userData.play=t=>{if(player.on)reels.forEach(reel=>reel.rotation.z=t*.48)};
  return trucks.map(obj=>({obj}));
}


function projectionPlayer(stage,screenAct,booth,right,screen,film,picture,beam,lamp,wash,flare){
  const {main,el,cam,kit:{T}}=stage;
  const ctx=film.getContext('2d');
  const sample=document.createElement('canvas');
  sample.width=8; sample.height=4;
  const sampler=sample.getContext('2d',{willReadFrequently:true});
  const volume=document.querySelector('[data-volume]');
  const dock=document.querySelector('.track');
  const filmDock=document.createElement('div');
  filmDock.className='track';
  filmDock.style.display='none';
  filmDock.innerHTML='<button data-open><b>♫</b><span><small>正在放映</small><strong></strong></span></button>';
  dock.after(filmDock);
  const mute=filmDock.querySelector('button');
  let muted=false;
  mute.title='投影静音';
  mute.setAttribute('aria-pressed','false');
  mute.onclick=()=>{
    muted=!muted;
    mute.setAttribute('aria-pressed',String(muted));
    mute.title=muted?'恢复投影声音':'投影静音';
    mute.querySelector('small').textContent=muted?'投影已静音':'正在放映';
    level(muted?0:.86);
  };
  const names=['裂境朝圣','多次元宇宙融合論','珍珠融雪'];
  // In reel order, matching specialRiven and specialDuo in the gallery.
  const reels=[
    [['解禁',26],['开场聚焦',5],['四击反光',3],['倒悬',3],['回正',4],
     ['金属问句',2.4],['金属答句',2.4],['金属低区',2.5],['金属回答',2.5],
     ['扩轨后移',3],['尾声收光',5]],
    [['双侧插画',5.3],['休息段歌词',5],['骤停／交互',2.5],['电子爆发',5],
     ['长和弦／闪切',4.1],['珠宝星云',5],['鼓点回应',3.1],['标题故障',4.5],['尾奏掐黑',3.3]],
    [['星河穿行',12]]
  ].map(rows=>{
    let start=0;
    return rows.map(([label,length])=>{
      const cut={label,length,start};
      start+=length;
      return cut;
    });
  });
  const bags=reels.map(()=>[]);
  function chooseCut(i){
    const bag=bags[i];
    if(!bag.length)bag.push(...reels[i]);
    return bag.splice(Math.floor(Math.random()*bag.length),1)[0];
  }
  const clips=['riven','duo','pearl'].map(id=>{
    const v=document.createElement('video');
    v.playsInline=true;
    v.preload='none';
    v.src='props/'+id+'.mp4';
    return v;
  });
  const rays=beam.children.filter(o=>o.material?.uniforms?.tint);
  const picker=new T.Raycaster();
  let current=-1,entering=false,running=false,restore=false,fadeTimer,deadline=0,previous=-1;
  let audio,master,paused=false,everLoaded=false;
  let powered=true,begin=0,glitch=()=>{};
  const panel=document.querySelector('#panel');
  const info=panel.querySelector('section');
  let closeup=false,segment='';
  const descriptions=[
    '《裂境朝圣》是一部结合实时三维场景与解禁动画的音游背景作品。片头重剪自 B 站 @拖住这只猫 的《Claude的朝圣之旅》。',
    '《多次元宇宙融合論》以曲绘为构图中心，随乐段变化编排角色出场、歌词动画与镜头切换。',
    '《珍珠融雪》以蓝色星河与金色碎晶构成循环场景，制作内容包括三维建模、GLB 资源适配与粒子动画。'
  ];
  function displayFilm(){
    panel.querySelector('h2').textContent=names[current];
    const p=document.createElement('p');
    p.textContent=descriptions[current];
    const visit=document.createElement('a');
    visit.href='https://moortneli4.top/gallery/';
    visit.textContent='进入背景展厅 · 裂境朝圣';
    visit.target='_blank';
    visit.rel='noopener noreferrer';
    const change=document.createElement('button');
    change.textContent='换片 · '+segment;
    change.onclick=e=>{
      e.stopPropagation();
      next();
      info.querySelector('button').focus({preventScroll:true});
    };
    info.replaceChildren(p,visit,change);
  }
  function zoom(){
    if(!running||!powered||panel.open||current<0)return;
    closeup=true;
    el.title='';
    // Offset the existing wide prop camera along its viewing axis for the full screen.
    const position=screen.getWorldPosition(new T.Vector3());
    position.add(new T.Vector3(1,430*Math.sin(.24)-165,430*Math.cos(.24)));
    stage.lens.zoom({action:'tools',obj:{position}});
    stage.lens.place(panel);
    panel.classList.add('beside');
    panel.style.translate=turned.matches?'0 calc(-3.8 * var(--unit))':'calc(-3.8 * var(--unit)) 0';
    displayFilm();
    window.stageSound.cue('near',.32);
    panel.showModal();
    if(!reduce.matches)panel.animate([{opacity:0},{opacity:0,offset:.42},{opacity:1}],490);
  }
  panel.addEventListener('close',()=>{
    closeup=false;
    panel.style.removeProperty('translate');
  });
  function prepare(){
    if(everLoaded)return;
    everLoaded=true;
    audio=window.stageSound.init();
    if(audio){
      const low=audio.createBiquadFilter(),high=audio.createBiquadFilter();
      high.type='highpass';high.frequency.value=220;
      low.type='lowpass';low.frequency.value=5300;
      const flutter=audio.createOscillator(),depth=audio.createGain();
      flutter.frequency.value=11.3;depth.gain.value=.12;
      const tremolo=audio.createGain();
      flutter.connect(depth).connect(tremolo.gain);flutter.start();
      master=audio.createGain();master.gain.value=0;
      const crush=audio.createWaveShaper(),gate=audio.createGain();
      crush.curve=Float32Array.from({length:4097},(_,i)=>Math.round(48*Math.tanh((i/2048-1)*1.45))/60);
      high.connect(low).connect(crush).connect(tremolo).connect(gate).connect(master).connect(audio.destination);
      const echo=audio.createDelay(.2),wet=audio.createGain();
      echo.delayTime.value=.073;wet.gain.value=0;
      crush.connect(echo).connect(wet).connect(master);
      glitch=duration=>{
        const t=audio.currentTime;
        for(const [param,value] of [[gate.gain,1],[low.frequency,5300],[wet.gain,0]]){
          param.cancelScheduledValues(t);param.setValueAtTime(value,t);
        }
        for(let at=.12+Math.random()*.35;at<duration-.28;at+=.65+Math.random()*1.1){
          const start=t+at;
          low.frequency.setTargetAtTime(920,start,.012);
          wet.gain.setTargetAtTime(.53,start,.008);
          for(let j=0;j<3;j++){
            gate.gain.setTargetAtTime(.06,start+j*.061,.003);
            gate.gain.setTargetAtTime(.93,start+j*.061+.032,.005);
          }
          low.frequency.setTargetAtTime(5300,start+.19,.026);
          wet.gain.setTargetAtTime(0,start+.185,.012);
        }
      };
      clips.forEach(v=>audio.createMediaElementSource(v).connect(high));
    }
    clips.forEach(v=>{v.preload='auto';v.load()});
  }
  function level(value){
    const gain=muted?0:Number(volume.value)*value;
    if(master)master.gain.setTargetAtTime(gain,audio.currentTime,.018);
    else clips.forEach(v=>v.volume=gain);
  }
  function transition(on){
    clearTimeout(fadeTimer);
    entering=on;
    if(on){
      prepare();
      restore=window.vinyl.playing;
      window.vinyl.setBroken(true);
      if(reduce.matches)requestAnimationFrame(()=>stage.draw());
      fadeTimer=setTimeout(()=>{
        if(window.vinyl.playing)window.vinyl.toggle();
        window.vinyl.setBroken(false);
      },470);
    }else{
      running=false;
      if(closeup)panel.close();
      clips.forEach(v=>v.pause());
      level(0);
      window.vinyl.setBroken(false);
      if(restore&&!window.vinyl.playing)window.vinyl.toggle();
      dock.style.removeProperty('display');
      filmDock.style.display='none';
      if(reduce.matches)requestAnimationFrame(()=>stage.draw());
      controls.forEach(b=>b.hidden=true);
    }
  }
  function next(){
    if(!running||!powered)return;
    const available=clips.map((v,i)=>i).filter(i=>i!==current&&!clips[i].error);
    if(!available.length)return;
    if(current>=0)clips[current].pause();
    current=available[Math.floor(Math.random()*available.length)];
    const cut=chooseCut(current),v=clips[current];
    const span=cut.length-.12;
    const duration=cut.length>6?2+Math.random()*3:Math.min(5,span);
    begin=cut.start+.05+Math.random()*(span-duration);
    v.currentTime=begin;
    previous=-1;deadline=begin+duration;
    picture.visible=beam.visible=false;
    level(0);
    segment=cut.label;
    if(closeup)displayFilm();
    mute.querySelector('strong').textContent=names[current];
    if(!paused)v.play().catch(()=>{});
    stage.request();
  }
  let shakeAt=0,sign=1;
  function frame(active){
    if(!active||!entering||main.classList.contains('changing')){
      picture.visible=beam.visible=false;
      return;
    }
    if(!running){
      running=true;paused=document.hidden;
      powered=true;
      syncPower();
      next();
    }
    if(!powered||paused||current<0)return;
    const now=performance.now(),v=clips[current];
    if(v.error){next();return}
    if(v.ended||(!v.seeking&&v.currentTime>=deadline)){
      if(!closeup)next();
      else{
        v.currentTime=begin;
        glitch(deadline-begin);level(.86);
        v.play().catch(()=>{});
      }
      return;
    }
    const d=picture.userData.drift;
    if(!reduce.matches){
      if(now>shakeAt+420){
        shakeAt=now+1100+Math.random()*4100;
        sign=Math.random()<.5?-1:1;
      }
      const age=Math.max(0,now-shakeAt);
      const wobble=sign*Math.exp(-age/132)*Math.sin(age*.052);
      d.set(.012*wobble,.019*wobble+.002*Math.sin(now*.004),Math.floor(now/67));
    }else d.set(0,0,0);
    if(v.seeking||v.readyState<2||v.currentTime===previous)return;
    previous=v.currentTime;
    ctx.drawImage(v,0,0,film.width,film.height);
    picture.map.needsUpdate=true;
    if(!picture.visible){glitch(deadline-begin);level(.86)}
    picture.visible=beam.visible=true;
    sampler.drawImage(film,0,0,8,4);
    const data=sampler.getImageData(0,0,8,4).data;
    let r=0,g=0,b=0;
    for(let i=0;i<data.length;i+=4){r+=data[i];g+=data[i+1];b+=data[i+2]}
    const tint=new T.Color(r/8160,g/8160,b/8160);
    const brightness=(r+g+b)/24480;
    rays.forEach(ray=>ray.material.uniforms.tint.value.copy(tint).multiplyScalar(1.55));
    flare.material.color.copy(tint);
    lamp.color.copy(tint);wash.color.copy(tint);
    lamp.intensity=85000*brightness;wash.intensity=210000*brightness;
    if(deadline-v.currentTime<.085)level(0);
  }
  const controls=['关闭投影','功放换片','放大银幕'].map((label,i)=>{
    const b=document.createElement('button');
    b.hidden=true;b.textContent=label;
    b.style.cssText='position:absolute;left:'+ [12,76,45][i]+'%;top:53%;opacity:0;pointer-events:none';
    b.onfocus=()=>{b.style.opacity=1;b.style.pointerEvents='auto'};
    b.onblur=()=>{b.style.opacity=0;b.style.pointerEvents='none'};
    b.onclick=e=>{
      e.stopPropagation();
      if(canInteract())[power,next,zoom][i]();
    };
    main.append(b);
    return b;
  });
  function syncPower(){
    dock.style.display='none';
    controls.forEach((b,i)=>b.hidden=i!==0&&!powered);
    controls[0].textContent=powered?'关闭投影':'开启投影';
    filmDock.style.display='flex';
    mute.disabled=!powered;
    mute.querySelector('small').textContent=powered?(muted?'投影已静音':'正在放映'):'投影已关闭';
    mute.querySelector('strong').textContent=powered?names[current]||'':'点击左侧放映机开启';
  }
  function power(){
    powered=!powered;
    syncPower();
    if(powered){
      next();
    }else{
      clips.forEach(v=>v.pause());
      level(0);picture.visible=beam.visible=false;
      wash.intensity=0;
    }
    stage.request();
  }
  function hit(e){
    const [x,y]=localPoint(e.clientX,e.clientY);
    picker.setFromCamera({x:x*2-1,y:1-y*2},cam);
    const object=picker.intersectObjects(powered?[booth,right,screen]:[booth],true)
      .find(h=>h.object.material.depthWrite)?.object;
    for(let node=object;node;node=node.parent){
      if(node===booth)return controls[0];
      if(node===right)return controls[1];
      if(node===screen)return controls[2];
    }
  }
  function canInteract(){
    return running&&!closeup&&main.dataset.act===screenAct&&
      !main.matches('.closeup,.changing,.opening')&&!document.querySelector('dialog[open]');
  }
  // A modal can close before the camera finishes its return trip.
  // Only accept a gesture that began on the same prop in the wide shot.
  let pressed=null;
  document.addEventListener('pointerdown',e=>{
    pressed=null;
    if(e.target===el&&e.isPrimary&&e.button===0&&canInteract()){
      pressed=hit(e);
    }
  },true);
  el.addEventListener('pointercancel',()=>{pressed=null});
  window.addEventListener('blur',()=>{pressed=null});
  for(const type of ['pointermove','click'])el.addEventListener(type,e=>{
    if(main.dataset.act!==screenAct)return;
    e.stopImmediatePropagation();
    const over=canInteract()&&hit(e);
    el.style.cursor=over?'pointer':'default';
    el.title=over?over.textContent:'';
    if(type==='click'){
      const target=pressed;
      pressed=null;
      if(over&&over===target)over.click();
    }
  },true);
  new MutationObserver(()=>{
    if(main.dataset.act===screenAct)document.querySelectorAll('#targets button').forEach(b=>b.disabled=true);
    if(screenAct==='2'&&main.dataset.act==='3')document.querySelectorAll('#targets button').forEach(b=>{
      if(/唱片/.test(b.textContent))b.disabled=true;
    });
  }).observe(document.querySelector('#targets'),{childList:true});
  document.addEventListener('visibilitychange',()=>{
    if(!running||current<0)return;
    paused=document.hidden;
    if(paused)clips[current].pause();
    else if(powered)clips[current].play().catch(()=>{});
  });
  // The main theatre stops its animation clock in reduced motion mode.
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function refresh(){
    if(running&&reduce.matches)stage.draw();
  }
  clips.forEach(v=>v.addEventListener('timeupdate',refresh));
  return {transition,frame,get on(){return powered}};
}
