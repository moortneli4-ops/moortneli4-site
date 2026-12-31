// Use the main theatre's opening act, prop handlers, camera and card deal.
(() => {
  if(document.querySelector('main[data-home]'))return;
  const {acts}=portfolioCatalog();
  const run = window.runShow;
  window.runShow = stage => {
    const $ = selector => document.querySelector(selector);
    const original = [...document.querySelectorAll('.deck .card')];
    const cards = [0,1,5,2,4,3].map(i=>original[i]);
    const last=cards[0].cloneNode(true);
    last.classList.remove('on');
    last.style.setProperty('--paint','#cc5867');
    last.querySelector('svg').innerHTML=`<g stroke="#29192b" stroke-width="3" stroke-linejoin="round">
      <path d="M25 12H125V87H25Z" fill="#38233c" stroke="#fff2c9" stroke-width="10"/>
      <path fill="#942340" d="M25 12H75Q67 48 42 57L55 87H25ZM125 12H75Q83 48 108 57L95 87H125Z"/>
      <path fill="#ffd271" d="M25 12H125Q110 45 75 25Q40 45 25 12ZM75 36L81 51L97 55L82 62L75 79L68 62L53 55L69 51Z"/>
      <path stroke="#ffc265" d="M25 56H43M107 56H125"/></g>`;
    cards.push(last);
    acts.push(['谢幕','演职员表<br>与作品集下载',[]]);
    cards[5].querySelector('.stamp')?.remove();
    if(!cards[5].querySelector('.blurb')){
      const blurb=document.createElement('span');blurb.className='blurb';cards[5].append(blurb);
    }
    cards[5].style.setProperty('--paint','#eb9b5e');
    cards[5].querySelector('svg').innerHTML=`
      <g stroke="#261f30" stroke-width="3" transform="rotate(-5 75 50)">
      <path stroke="#fff5da" stroke-width="9" fill="none" d="M75 15V46L50 64M75 46L98 64"/>
      <path fill="none" d="M75 15V46L50 64M75 46L98 64"/>
      ${[1,-1].map(s=>`<g transform="translate(75 0) scale(${s} 1)">
      <path d="M11 30Q18 10 32 26Q52 48 50 75Q49 87 30 81L13 74Q6 70 10 54Z" fill="#fff5dc" stroke="#fff5dc" stroke-width="10"/>
      <path d="M11 30Q18 10 32 26Q52 48 50 75Q49 87 30 81L13 74Q6 70 10 54Z" fill="#b8c9d2"/>
      <path fill="#9b402a" d="M18 33L26 29L35 43L22 48ZM16 53L32 55L21 68L15 65ZM40 53L44 73L30 70Z"/>
      <circle cx="34" cy="49" r="4" fill="#fff6d4"/></g>`).join('')}</g>`;
    cards[3].querySelector('.art').replaceWith(cards[1].querySelector('.art').cloneNode(true));
    cards[3].style.setProperty('--paint','#70bfef');
    cards[4].querySelector('svg').innerHTML=`
      <g transform="rotate(-9 75 51)" stroke="#281d30" stroke-width="3" stroke-linejoin="round">
        <path d="M34 53Q28 86 72 86Q122 87 131 53Q121 54 115 60Q113 49 106 46Q109 65 95 64L91 48Z" fill="#609ade" stroke="#fff9e8" stroke-width="9"/>
        <path d="M34 53Q28 86 72 86Q122 87 131 53Q121 54 115 60Q113 49 106 46Q109 65 95 64L91 48Z" fill="#609ade"/>
        <path d="M40 73Q59 62 94 76Q74 94 40 73Z" fill="#ffeecf" stroke="none"/>
        <circle cx="49" cy="62" r="3"/><circle cx="79" cy="62" r="3"/>
        <path d="M60 65Q64 71 69 65M56 24Q64 8 73 24" fill="none"/>
        <path d="M29 48L36 31Q39 24 64 24T93 31L100 48Q108 55 97 55H31Q20 55 29 48Z" fill="#b2c1db"/>
        <path d="M29 48H100M44 41L49 31H58" fill="none"/><path d="M48 39L51 32H58" stroke="#fff9e8" fill="none"/>
        <path d="M114 18L118 28L128 32L118 36L114 46L110 36L100 32L110 28Z" fill="#ffdb65"/>
      </g>`;
    $('.deck').replaceChildren(...cards);
    cards.forEach((card,i)=>{
      const number=card.querySelector('.art small');
      if(number)number.textContent='0'+(i+1);
      card.querySelector('strong').textContent=acts[i][0];
      card.querySelector('.blurb').innerHTML=acts[i][1];
    });
    cards[1].style.setProperty('--paint','#91a5cb');
    cards[1].querySelector('svg').innerHTML=`
      <g transform="rotate(-9 74 52)" stroke="#281d30" stroke-width="3">
      <path fill="#fff4d7" stroke="#fff4d7" stroke-width="9" d="M37 40a18 18 0 1 1 33 0h5a18 18 0 1 1 33 0v15l22-10v33l-22-9v11H35V40Z"/>
      <path fill="#ffd272" d="M97 59l33-14v33L97 65Z"/>
      ${[54,91].map(x=>`<circle cx="${x}" cy="30" r="17" fill="#ffe7b8"/>${[0,90,180,270].map(a=>`<circle transform="rotate(${a} ${x} 30)" cx="${x}" cy="21" r="3" fill="#30263b"/>`).join('')}`).join('')}
      <rect x="34" y="43" width="73" height="38" rx="7" fill="#436876"/>
      <path d="M46 55h28m-28 7h28m-28 7h28" stroke="#f9e0bb"/><circle cx="93" cy="62" r="6" fill="#ff8270"/></g>`;
    const title=stage.makeTitle;
    stage.makeTitle=(name,n)=>title(acts[['I','II','III','IV','V','VI','VII'].indexOf(n)]?.[0]||name,n);
    // Use the freestanding doll and vanity before act V swaps in its tools.
    const [stand,guest,...props]=stage.acts[0];
    for(const {obj} of [stand,...props])obj.removeFromParent();
    const mirror=stage.acts[4].find(item=>item.action==='about');
    const host=stage.acts[4].find(item=>item.action==='host');
    stage.acts[0]=[host,guest,mirror];
    host.obj.visible=mirror.obj.visible=true;
    host.obj.position.set(-179,5,99);
    host.obj.rotation.y=.07;
    mirror.obj.position.set(63,5,7);
    mirror.obj.rotation.y=-.055;
    // Frame the pair together, leaving the right side clear for the bio.
    host.focus=mirror.focus={action:'about',obj:{position:new stage.kit.T.Vector3(-43,5,25)}};
    guest.obj.position.set(403,5,54);
    for(const figure of [host,guest]){
      figure.action='about';
      figure.label='关于我 · 莫特奈利斯';
    }
    workshop(stage);
    const playground=whaleStage(stage,acts[4][2]);
    stage.acts[1]=cinema(stage);
    // The third stage has four scenery tracks. Fly the sign with its skyline.
    const [sky,people,logo,entry,story]=stage.acts[5];
    sky.obj.attach(logo.obj);
    logo.obj.visible=true;
    stage.acts[2]=[entry,sky,people,story];
    const installation=buildSecondLung(stage);
    const finale=portfolioScenery(stage,host);
    run(stage);
    const switchAct=cards.map(card=>card.onclick);
    const panel=$('#panel'), section=panel.querySelector('section');
    const all=acts.flatMap(act=>act[2]);
    function page(title){
      panel.querySelector('h2').textContent=title;
      section.replaceChildren();
      if(!panel.open) panel.showModal();
      panel.scrollTop=0;
    }
    function button(name,action){
      const node=document.createElement('button');
      node.textContent=name;
      node.onclick=action;
      section.append(node);
      return node;
    }
    function link(name,path){
      const a=document.createElement('a');
      a.href=new URL(path,'https://moortneli4.top/');
      a.textContent=name;
      a.target='_blank';
      a.rel='noopener';
      section.append(a);
    }
    function work([name,key,description,path],back){
      page(name);
      if(key==='lung'){
        button('观看《第二肺》',()=>{panel.close();select(5)});
      }else if(key==='pet'){
        if(stage.main.dataset.act!=='5')button('查看桌宠演示',()=>{panel.close();select(4)});
      }else if(key){
        const image=new Image();
        image.src='portfolio/img/'+key+(key==='harnesspop-gpt'?'.png':'.webp');
        image.alt=name+'运行画面';
        image.style.width='100%';
        section.append(image);
      }
      const p=document.createElement('p');
      p.textContent=description;
      section.append(p);
      if(path) link(path==='/gallery/'?'进入背景展厅':key==='pet'?'GitHub 与素材声明':'打开作品',path);
      if(key==='collect'){link('官谱查询','/songs/');link('自制谱','/chart/')}
      if(back) button('返回目录',back);
    }
    function list(index,query=''){
      const search=index===undefined;
      page(search?'搜索作品':acts[index][0]);
      const items=search?all:acts[index][2];
      let field;
      if(search){
        field=document.createElement('input');
        field.type='search';
        field.placeholder='输入作品名或关键词';
        field.value=query;
        section.append(field);
        field.focus();
      }
      const nodes=items.map(item=>button(item[0],()=>work(item,()=>list(index,field?.value))));
      if(search){
        const empty=document.createElement('p');
        empty.textContent='没有匹配的作品';
        section.append(empty);
        field.oninput=()=>{
          nodes.forEach((node,i)=>node.hidden=!items[i].join(' ').toLowerCase().includes(field.value.trim().toLowerCase()));
          empty.hidden=nodes.some(node=>!node.hidden);
        };
        field.oninput();
      }
    }
    function select(i){
      if(stage.main.matches('.waiting,.changing'))return;
      if(Number(stage.main.dataset.act)!==i+1){
        if(stage.main.dataset.act==='2')stage.projector.transition(false);
        if(stage.main.dataset.act==='6')installation.transition(false);
        switchAct[i]();
        if(i===5)installation.transition(true);
        if(i===1)stage.projector.transition(true);
        return;
      }
      if(i===6)return finale.bow();
      if(i===1)return;
      if(i===2)return work(acts[2][2][0]);
      if(i===4)return playground.openPet();
      if(i===5)return installation.inspect();
      if(!i)work(all[0]);else list(i);
    }
    cards.forEach((card,i)=>{
      card.setAttribute('aria-label',acts[i][0]);
      card.onclick=()=>select(i);
    });
    portfolioEdition(stage,acts,select,finale);

    $('.brand').onclick=()=>select(0);
    $('.find').onclick=()=>list();
    $('.find').setAttribute('aria-label','搜索作品');
    $('.prev').onclick=()=>select((Number(stage.main.dataset.act)+cards.length-2)%cards.length);
    $('.next').onclick=()=>select(Number(stage.main.dataset.act)%cards.length);
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||$('dialog[open]'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.stopPropagation();
        e.preventDefault();
        $(e.key==='ArrowLeft'?'.prev':'.next').click();
      }
    },true);
  };
})();

// The main theatre assigns act II tracks in left, right, apron, fly order.
function cinema(stage,screenAct='2'){
  const home=stage.main.hasAttribute('data-home');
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
  const recordProps=[stage.instruments.gramophone,...stage.instruments.records.map(r=>r.obj)];
  stage.draw=()=>{
    const act=stage.main.dataset.act;
    const active=act===screenAct,city=!home&&act==='3';
    player.frame(active);
    if(act!==lastAct){
      lastAct=act;
      stage.el.title='';
      if(!home)document.title='莫特奈利斯作品集 · '+(act==='7'?'谢幕':act==='6'?'第二肺':act==='5'?'趣味工具':act==='4'?'制谱工坊':city?'创作之城':active?'特效背景':'欢迎光临');
      for(const [light,power] of lamps)light.intensity=power*(active?.115:1);
      stage.key.position.copy(homeLight);
      if(!home&&act==='6'){
        for(const [light,power] of lamps){
          if(light.isPointLight&&light.position.z<100)light.intensity=power*.012;
          else if(light!==stage.key)light.intensity=power*.72;
        }
        stage.key.position.set(-365,500,1030);
        stage.key.color.set(0xffedda);
        stage.key.intensity=1.84;
      }
      if(city){
        stage.key.color.set(0xffdfbc);
        stage.key.intensity=1.74;
        stage.ambient.color.set(0xb7cbff);
      }
      if(!home)stage.medallion.visible=!city;
      if(!home)for(const prop of recordProps){
        prop.visible=!active&&!city&&act!=='6'&&act!=='7';
        prop.traverse(o=>o.layers.set(prop.visible?0:1));
      }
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
    v.src='portfolio/'+id+'.mp4';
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


// Reuse the rhythm set and camera before the portfolio assigns its other scenes.
function workshop(stage){
  const {main,el,cam,kit:{T},lens}=stage;
  const [machine,charts,tools,host]=stage.acts[1];
  const camera=stage.acts[2].find(item=>item.action==='photo');
  const items=stage.acts[3]=[machine,charts,tools,host,camera];
  machine.obj.position.set(-225,5,-39);
  machine.obj.scale.setScalar(1.12);
  charts.obj.position.set(397,5,24);
  host.obj.position.set(164,5,-215);
  tools.obj.position.set(61,5,57);
  camera.obj.position.set(410,5,-190);
  camera.obj.rotation.y=-.32;
  camera.obj.scale.setScalar(.81);
  const plates=machine.obj.children.filter(o=>o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===144);
  plates.forEach((o,i)=>{
    const canvas=o.material.map.image,c=canvas.getContext('2d');
    c.fillStyle=i?'#21463f':'#f9e5be';c.fillRect(0,0,canvas.width,canvas.height);
    c.fillStyle=i?'#fff1d2':'#432033';c.font='900 62px "Microsoft YaHei"';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(i?'预览与导出':'中二谱面渲染器',256,canvas.height/2,460);
    o.material.map.needsUpdate=true;
  });
  const pages=[
    ['中二谱面渲染器','中二谱面渲染器支持 C2S 和 UGC 格式的自制谱，可在浏览器中预览音符轨迹、编排开场动画，并导出 1080p、每秒 60 帧的视频。',['打开谱面渲染器','render']],
    ['谱面站','谱面站提供官方谱面查询、个人自制谱下载与新谱编号登记服务。',['个人自制谱','chart'],['官谱查询','songs'],['自制谱 ID 登记','id']],
    ['中二工具收集站','工具目录按功能收录中二节奏相关的制谱与资源处理工具。',['进入工具收集站','collect'],['UMIGURI 角色裁切','chara'],['自制谱 ID 登记','id']],
    ['角色与资源','角色资源项目包括立绘裁切工具与 Live2D 交互剧场。',['UMIGURI 角色裁切','chara'],['若叶睦 Live2D 剧场','l2d']],
    ['B30 识图查分','B30 识图查分通过光学字符识别提取成绩截图中的分数，支持生成成绩图和导出 CSV 文件。',['打开 B30 识图查分','b30']]
  ];
  const panel=document.querySelector('#panel'),section=panel.querySelector('section');
  const keys=document.createElement('div');
  keys.id='workshop-keys';keys.hidden=true;main.append(keys);
  const ready=()=>main.dataset.act==='4'&&!main.matches('.changing,.closeup')&&!document.querySelector('dialog[open]');
  function open(i){
    if(!ready())return;
    const [title,description,...links]=pages[i];
    const position=items[i].obj.position.clone();
    if(i===0)position.y+=24;
    if(i===3)position.y+=86;
    lens.zoom({action:['tools','chart','collect','guest','photo'][i],obj:{position}});
    lens.place(panel);
    panel.classList.add('beside');
    panel.querySelector('h2').textContent=title;
    const p=document.createElement('p');p.textContent=description;
    section.replaceChildren(p);
    for(const [text,path] of links){
      const link=document.createElement('a');
      link.textContent=text;link.href='https://moortneli4.top/'+path+'/';
      link.target='_blank';link.rel='noopener noreferrer';section.append(link);
    }
    window.stageSound.cue('near',position.x>0?.32:-.32);
    panel.showModal();
    if(!reduced.matches)panel.animate([{opacity:0},{opacity:0,offset:.42},{opacity:1}],490);
  }
  const roots=[...items.map(item=>item.obj),stage.instruments.gramophone,...stage.instruments.records.map(t=>t.obj)];
  const labels=[...pages.map(p=>p[0]),'唱片机 · 播放 / 暂停','黑胶唱片 · 随机换歌'];
  function activate(i){
    if(!ready())return;
    if(i===items.length)window.vinyl.toggle();
    else if(i>items.length)window.vinyl.shuffle();
    else open(i);
  }
  labels.forEach((name,i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>activate(i);
    const point=roots[i].position.clone();point.y+=[190,75,78,190,152,180,48][i];point.project(cam);
    b.style.left=(point.x+1)*50+'%';b.style.top=(1-point.y)*50+'%';
    keys.append(b);
  });
  const ray=new T.Raycaster();
  function pick(e){
    if(!ready())return -1;
    const [x,y]=localPoint(e.clientX,e.clientY);
    ray.setFromCamera({x:x*2-1,y:1-y*2},cam);
    for(const h of ray.intersectObjects(roots,true)){
      let o=h.object;
      if(!o.material?.depthWrite)continue;
      const mask=o.userData.hitMask;
      if(mask&&h.uv&&!(mask[4*(Math.floor((1-h.uv.y)*1024)*1024+Math.floor(h.uv.x*1024))+3]>122))continue;
      while(o&&o.visible){
        const i=roots.indexOf(o);
        if(i>=0)return i;
        o=o.parent;
      }
    }
    return -1;
  }
  let pressed=-1;
  for(const event of ['pointerdown','pointermove','click']){
    el.addEventListener(event,e=>{
      if(main.dataset.act!=='4')return;
      e.stopImmediatePropagation();
      const i=pick(e);
      if(event==='pointerdown')pressed=i;
      if(event==='pointermove'){
        el.style.cursor=i<0?'default':'pointer';
        el.title=i<0?'':labels[i];
      }
      if(event==='click'){
        if(i>=0&&pressed===i)activate(i);
        pressed=-1;
      }
    },true);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0;
  function animate(now){
    if(main.dataset.act!=='4')return;
    if(now-last>33&&!document.hidden){
      machine.obj.userData.play(now/1000);last=now;
      stage.request();
    }
    if(!reduced.matches)frame=requestAnimationFrame(animate);
  }
  function enter(){
    cancelAnimationFrame(frame);
    keys.hidden=main.dataset.act!=='4';
    if(keys.hidden)return;
    window.vinyl.setBroken(false);
    stage.medallion.visible=true;
    stage.ambient.color.set(0x9ba9ff);
    stage.key.color.set(0xc1e0ff);
    stage.key.intensity=1.32;
    machine.obj.userData.play(0);
    stage.request();
    frame=requestAnimationFrame(animate);
  }
  new MutationObserver(enter).observe(main,{attributes:true,attributeFilter:['data-act']});
  reduced.addEventListener('change',enter);
}
