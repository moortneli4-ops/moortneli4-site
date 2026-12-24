window.runShow=({lens,ambient,key,kit,main,cam,renderer,el,acts,instruments,fruit,draw,request,titleFace,makeTitle,medallion})=>{
 const {T}=kit,$=s=>document.querySelector(s),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const {gramophone,drum,ticket,vinyl}=instruments;
 const names=['欢迎光临','中二自制相关','实用工具收藏','与睦头尬聊','关于我','创作之城'];
 const cards=[...document.querySelectorAll('.card')],secret=$('#secret'),speech=$('#speech');
 const sound=window.stageSound;
 const fxButton=document.querySelector('[data-fx]');
 fxButton.onclick=()=>sound.toggle(fxButton);
 const drape=buildDrape(kit),panel=$('#panel'),content=panel.querySelector('section');
 const read=k=>{try{return Number(localStorage.getItem(k))||0}catch{return 0}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=t=>t*t*(3-2*t);
 const accessible=(o,label,handler)=>{
  o.role='button';o.tabIndex=0;o.setAttribute('aria-label',label);
  o.onclick=handler;
  o.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)o.click()}}
 };
 let current=0,queued=null,busy=false,fx=null,hover=null,targets=[],talkTimer,beats=0;
 const permanent={obj:gramophone,label:'唱片机 · 播放 / 暂停',action:'gram'};
 for(const rows of acts)for(const item of rows)item.home=item.obj.position.clone();
 const paths={collect:'中二相关工具收集站',chart:'个人自制谱下载',songs:'官谱便捷查询',id:'自制谱 ID 登记',b30:'B30 识图查分',chara:'自定义角色裁切',l2d:'若叶睦 Live2D 剧场',CreationCity:'创作之城'};
 const local=location.protocol==='file:',url=k=>['chara','CreationCity'].includes(k)?'https://moortneli4.top/'+k+'/':k==='l2d'&&local?'https://moortneli4.top/l2d/':'./'+k+'/index.html';
 const sites=keys=>keys.map(k=>[paths[k],url(k)]);
 let selected=null;
 window.addEventListener('resize',()=>lens.place(panel));
 panel.addEventListener('close',()=>{if(!panel.open){sound.cue(panel.classList.contains('beside')?'return':'close');panel.classList.remove('beside');lens.home()}});
 function open(title,items,description='',search=false){
  const nearby=lens.can(selected);
  panel.classList.toggle('beside',nearby);
  if(nearby){sound.cue('near',selected.x>50?.32:-.32);lens.zoom(selected);lens.place(panel);mark(null);speech.hidden=true}
  else lens.home();
  panel.querySelector('h2').textContent=title;content.replaceChildren();
  if(description){const p=document.createElement('p');p.textContent=description;content.append(p)}
  let field;
  if(search){
   field=document.createElement('input');field.type='search';field.placeholder='搜索剧目、站点或工具';field.setAttribute('aria-label',field.placeholder);content.append(field)
  }
  const links=items.map(([text,dest])=>{
   const node=document.createElement(typeof dest==='function'?'button':'a');node.textContent=text;
   if(typeof dest==='function')node.onclick=()=>{panel.close();dest()};
   else {node.href=dest;node.target='_blank';node.rel='noopener noreferrer'}
   content.append(node);return node
  });
  if(field){
   const empty=document.createElement('p');empty.textContent='没找到，换个词试试。';empty.hidden=true;content.append(empty);
   field.oninput=()=>{for(const n of links)n.hidden=!n.textContent.toLowerCase().includes(field.value.toLowerCase().trim());empty.hidden=links.some(n=>!n.hidden)};
   field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)links.find(n=>!n.hidden)?.click()}
  }
  panel.showModal();panel.scrollTop=0;field?.focus();
  if(nearby&&!reduced.matches)panel.animate([{opacity:0},{opacity:0,offset:.42},{opacity:1}],490);else if(!reduced.matches)panel.animate([{scale:'.88',opacity:0},{scale:'1.03',offset:.72},{scale:'1',opacity:1}],240)
 }
 $('#dismiss').onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}};
 const tools=webTools.map(o=>[o.title,o.href==='/id/'?url('id'):o.href]);
 const directory=sites(['songs','id','chara','collect']);
 const downloads=[['企鹅工具箱 v2.3.3','https://moortneli4.top/collect/files/企鹅工具箱 v2.3.3.exe'],['插件与下载工具',url('collect')+'#plugins']];
 accessible($('.find'),'搜索',()=>open('剧场索引',[...names.slice(0,count).map((n,i)=>['剧目 · '+n,()=>change(i)]),...directory,...sites(['chart','l2d','b30']),...downloads,...tools],'',true));
 accessible($('.brand'),'剧场导览',()=>open('莫特奈利斯小剧场',names.slice(0,count).map((n,i)=>[n,()=>change(i)]),'点舞台上的道具试试看，打出下方的剧目卡可以换景。也可点击左右箭头切换。'));
 let coins=read('cuke'),beg=read('cuke-beg'),slaps=0;
 accessible($('.money'),'领取黄瓜',()=>{
  if(beg<5){save('cuke-beg',++beg);say(['(っ´▽`)っ　再求我一次。','真的很想要吗？','还差一点点。','要不，再试试？','好吧，下次给你。'][beg-1],82,22)}
  else{save('cuke',++coins);$('#coins').textContent=coins;say('黄瓜 +1',83,22)}
 });
 function say(text,x,y,ms=2100){
  speech.textContent=text;speech.style.left=Math.max(16,Math.min(x,84))+'%';speech.style.top=Math.max(16,y)+'%';
  speech.hidden=false;clearTimeout(talkTimer);talkTimer=setTimeout(()=>speech.hidden=true,ms);
  if(!reduced.matches)speech.animate([{scale:'.7',opacity:.2},{scale:'1.07',offset:.68},{scale:'1',opacity:1}],235)
 }
 const slips=['大吉。今天的黄瓜比昨天圆。','小吉。下一张谱不写纵连。','签纸背后画着一盒旧磁带。','宜摸鱼，忌改定数。','今天，也没有练吉他。','上上签。刚才那把算热身。'];
 let slip=Math.floor(Math.random()*slips.length);
 let pats=0,lastPat=0;
 function trigger(item){
  if(!item){pats=0;return}
  if(busy||main.classList.contains('inspecting'))return;
  selected=item;queueMicrotask(()=>selected=null);
  const {action:a,x,y}=item;
  const now=performance.now();
  pats=a==='guest'?(now-lastPat<=750?pats+1:1):0;
  lastPat=now;
  sound.cue(a==='guest'?'pat'+pats:a,(x-50)/100);
  switch(a){
   case 'host':say(['欢迎光临。谱呢？','我没有在台上发呆。','灯光师，别照黄瓜了。','试试那边的抽签机。'][beats++%4],x+6,y+1);break;
   case 'record':window.vinyl.shuffle();break;
   case 'gram':window.vinyl.toggle();return;
   case 'slap':say('啪！ × '+(++slaps)+'　拍了不算分。',x,y,980);break;
   case 'draw':break;
   case 'guest':
    if(pats===3){
     pats=0;
     open('若叶睦 Live2D 剧场',[['进入巨钢的大门',url('l2d')]],'今晚的特别来宾。进入独立舞台可以切换动作和背景。')
    }
    break;
   case 'chart':case 'collect':open(item.label,sites([a]));break;
   case 'songs':open(item.label,sites(['songs','id']));break;
   case 'chara':open(item.label,directory);return;
   case 'site':window.open(url(item.site),'_blank','noopener');return;
   case 'tools':open(item.label,[...tools],'',true);return;
   case 'downloads':open(item.label,downloads);return;
   case 'photo':open('B30 识图查分',sites(['b30']),'上传中二节奏成绩截图，识别谱面和分数。');break;
   case 'city':window.open(url('CreationCity'),'_blank','noopener');return;
   case 'story':open('创作之城 · 故事背景',[['进入创作之城',url('CreationCity')]],'城里留着六位创作者的记忆。走近墓碑，回到他们创作的那一天。当工具能替人完成一幅画，它也能理解画里的人想说什么吗？');return;
   case 'about':open('莫特奈利斯',[['我的哔哩哔哩主页','https://space.bilibili.com/500049877'],['查看站主交流群',()=>trigger(acts[4][3])]],'来自上海交通大学设计学院。');break;
   case 'album':open('哔哩哔哩主页',[['访问莫特奈利斯的个人空间','https://space.bilibili.com/500049877']]);break;
   case 'contact':open('站主交流群',[['复制 QQ 群号',async()=>{
    try{await navigator.clipboard.writeText('1029664784');say('群号已复制',x,y)}
    catch{open('长按或选中群号复制',[],'1029664784')}
   }]],'QQ 群号 1029664784');break;
  }
  finishFX();quiet();
  if(reduced.matches){if(a==='draw')say(slips[slip++%slips.length],x,y+12);return}
  fx={item,start:performance.now(),duration:a==='draw'?800:a==='tape'?1360:620};wake()
 }
 const ray=new T.Raycaster();
 function pick(e){
  if(busy||main.classList.contains('closeup'))return null;
  const [a,b]=localPoint(e.clientX,e.clientY);
  ray.setFromCamera({x:a*2-1,y:1-b*2},cam);
  for(const hit of ray.intersectObjects(targets.map(t=>t.obj),true)){
   if(hit.object.material?.map===undefined&&!hit.object.isMesh)continue;
   if(hit.object.material?.depthWrite===false)continue;
   const mask=hit.object.userData.hitMask;
   if(mask&&hit.uv){
    const x=Math.floor(hit.uv.x*1024),y=Math.floor((1-hit.uv.y)*1024);
    if(!(mask[4*(y*1024+x)+3]>122))continue;
   }
   let o=hit.object;
   const link=targets.find(t=>t.action==='site'&&t.obj===o);
   if(link)return link;
   while(o?.parent&&o.parent!==kit.scene){if(!o.visible){o=null;break}o=o.parent}
   const t=targets.find(a=>a.obj===o);if(t)return t
  }
  return null
 }

 function light(item,on){
  if(!item)return;
  item.obj.traverse(o=>{
   if(!o.isMesh||o.material.depthWrite===false||Array.isArray(o.material))return;
   if(!on){if(o.userData.rest)o.material=o.userData.rest;return}
   if(!o.userData.lit){
    const m=o.material.clone();m.onBeforeCompile=o.material.onBeforeCompile;
    if(m.emissive){m.emissive.add(new T.Color(.083,.07,.028));m.color.multiplyScalar(2.15)}
    else if(m.color)m.color.multiplyScalar(1.44);
    o.userData.rest=o.material;o.userData.lit=m
   }
   o.material=o.userData.lit
  });request()
 }
 function mark(item){
  if(item===hover)return;if(item)sound.cue('hover');
  light(hover,false);hover?.btn.classList.remove('hovered');hover=item;light(item,true);
  hover?.btn.classList.add('hovered');el.style.cursor=item?'pointer':'default'
 }
 el.addEventListener('pointermove',e=>{if(!e.buttons&&e.pointerType==='mouse')mark(pick(e))});
 main.addEventListener('camera-mode',()=>{mark(null);wake()});
 el.addEventListener('pointerdown',()=>mark(null));
 el.addEventListener('pointerleave',()=>mark(null));
 el.addEventListener('click',e=>{trigger(pick(e))});
 function labels(){
  mark(null);$('#targets').replaceChildren();
  targets=current===3?[]:[...acts[current].filter(t=>t.action),...acts[current].flatMap(t=>t.obj.userData.sites||[]),...(current===5?[]:[permanent,...instruments.records])];
  for(const t of targets){
   const top=new T.Box3().setFromObject(t.obj).max.y;
   const v=t.obj.getWorldPosition(new T.Vector3());v.y=top;v.project(cam);
   t.x=(1+v.x)*50;t.y=(1-v.y)*50;
   const b=document.createElement('button');t.btn=b;b.textContent=t.label;
   b.style.left=t.x+'%';b.style.top=Math.max(5,t.y-3)+'%';b.onfocus=()=>mark(t);b.onblur=()=>mark(null);b.onclick=()=>trigger(t);$('#targets').append(b)
  }
 }


 let cast=acts[0][0].cast,home=cast.parent.position.clone();
 const fruitHome=fruit.position.clone(),titles=[titleFace.material.map,makeTitle(names[1],'II'),makeTitle(names[2],'III'),makeTitle(names[3],'IV'),makeTitle(names[4],'V')];
 function stage(i){
  for(const row of acts[current]){row.obj.visible=false;row.obj.position.copy(row.home);row.obj.rotation.z=0}
  current=i;main.dataset.act=i+1;
  document.title='莫特奈利斯小剧场 · '+names[i];
  for(const row of acts[i])row.obj.visible=true;
  cast=acts[i].find(o=>o.cast)?.cast;home=cast?.parent.position.clone();quiet();
  medallion.visible=i!==3&&i!==5;
  titleFace.material.map=titles[i]||titles[0];
  gramophone.visible=i!==3&&i!==5;
  instruments.records.forEach(t=>t.obj.visible=gramophone.visible);
  window.vinyl.setBroken(i===3);
  ambient.color.set(i===3?0x98a8d9:i===5?0xb7cbff:0xf0eeff);
  key.color.set(i===3?0xaaaec5:i===5?0xffdfbc:0xffdec8);
  key.intensity=i===3?1.13:i===5?1.74:2.05;
  cards.forEach((card,k)=>card.classList.toggle('on',k===i));
  renderer.shadowMap.needsUpdate=true
 }
 const horn=gramophone.getObjectByName('horn'),crank=instruments.crank;
 const TAU=Math.PI*2;
 let transition=null,idleTimer=0,frame=0,last=0,idleStart=0,pose=0;
 function showPose(n){pose=n;cast.pair.forEach((o,i)=>o.visible=i===n)}
 function finishFX(){
  if(!fx)return;
  stageProp(fx.item,0);
  const item=fx.item;if(item.discs){item.sleeves.position.set(0,0,0);item.discs.forEach(d=>d.rotation.z=-11*Math.PI/180)}item.obj.rotation.z=0;if(item.obj.userData.folder)item.obj.userData.folder.position.y=114;
  fruit.position.copy(fruitHome);fruit.rotation.z=0;fruit.scale.setScalar(1);
  drum.rotation.z=Math.PI/8;ticket.scale.z=1;crank.rotation.x=0;
  if(cast){cast.parent.position.copy(home);cast.parent.rotation.z=0;cast.parent.scale.setScalar(1)}
  fx=null;request()
 }
 function stageProp(item,t){
  const data=item.obj.userData,s=Math.sin(Math.PI*t);
  switch(item.action){
   case 'guest':{
    data.pat=t;
    const actor=item.obj.getObjectByName('guest');
    const spring=Math.sin(t*14)*(1-t)**2;
    actor.scale.set(1+.077*spring,1-.092*spring,1);
    actor.position.y=21+19*Math.max(0,Math.sin((t-.12)*8))*(1-t);
    break
   }
   case 'photo':data.snap(t);break;
   case 'album':data.frame.rotation.z=.18*s*Math.sin(9*t);break;
   case 'contact':item.obj.position.y=item.home.y+18*s;break;
   case 'about':data.bulbs.forEach((b,i)=>b.scale.setScalar(1+.55*s*Math.max(0,Math.cos(i*.393-TAU*t))));break
  }
 }
 function animateProp(now){
  const {item,start,duration}=fx;
  const t=clamp((now-start)/duration),s=Math.sin(Math.PI*t);
  stageProp(item,t);
  switch(item.action){
   case 'record':item.sleeves.position.set(0,14*s,8*s);item.discs.forEach((d,i)=>d.rotation.z=-11*Math.PI/180+(i?1:-1)*TAU*ease(t));break;
   case 'collect':item.obj.userData.folder.position.y=114+40*s;break;
   case 'chart':case 'songs':item.obj.rotation.z=.052*s*Math.sin(t*TAU);break;
   case 'slap':{
    const squash=Math.sin(Math.PI*clamp(t/.23)),jump=Math.sin(Math.PI*clamp((t-.17)/.6));
    fruit.scale.set(1+.16*squash,1-.57*squash,1+.28*squash);
    fruit.position.y=fruitHome.y-9*squash+46*jump+7*Math.sin(Math.PI*clamp((t-.77)/.23));
    fruit.rotation.z=.32*jump*Math.cos(8*t);break
   }
   case 'draw':{
    drum.rotation.z=Math.PI/8-TAU*(1-(1-t)**3)+.12*Math.sin(5*Math.PI*t)*s;
    crank.rotation.x=TAU*ease(t);
    ticket.scale.z=.02+.98*(1-clamp(t/.19)+ease(clamp((t-.61)/.32)))+.1*Math.sin(Math.PI*clamp((t-.84)/.16));
    if(t>.73&&!fx.printed){fx.printed=true;say(slips[slip++%slips.length],item.x,item.y+10)}
    break
   }
   case 'host':{
    cast.parent.position.y=home.y+48*Math.abs(Math.sin(TAU*t))*s;
    cast.parent.rotation.z=.21*s*Math.sin(TAU*t);
    cast.parent.scale.y=1-.13*Math.sin(5*Math.PI*t)*s;
    showPose(t>.18&&t<.8?1:0);break
   }
  }
  if(t>=1)finishFX()
 }
 function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
 function idle(){
  clearTimeout(idleTimer);
  if(document.hidden||reduced.matches)return;
  idleTimer=setTimeout(()=>{
    if(cast&&!busy&&!fx&&!main.classList.contains('inspecting')&&!document.querySelector('dialog[open]')){
     showPose(1-pose);idleStart=performance.now();wake()
    }
    idle()
  },520)
 }
 function tick(now){
  frame=0;
  if(document.hidden)return;
  const music=gramophone.visible&&window.vinyl.playing&&!reduced.matches&&!main.classList.contains('inspecting');
  const arcade=current===1&&!reduced.matches&&!main.classList.contains('inspecting')&&!document.querySelector('dialog[open]');
  if(!transition&&!fx&&!idleStart&&!music&&!arcade)return;
  if(!transition&&!fx&&now-last<32){wake();return}
  const dt=Math.min(80,now-last);last=now;
  if(arcade)acts[1][0].obj.userData.play(now*.001);
  if(music){
   vinyl.rotation.y-=.0035*dt;
   if(horn)horn.scale.setScalar(1+.018*Math.sin(now*.012))
  }
  if(transition)shift(now);
  else if(fx)animateProp(now);
  else if(idleStart){
   const t=clamp((now-idleStart)/215),bounce=Math.sin(Math.PI*t);
   cast.parent.position.y=home.y+8*bounce;
   cast.parent.rotation.z=(pose?1:-1)*.058*bounce;
   cast.parent.scale.y=1-.074*Math.sin(TAU*t);
   if(t>=1)idleStart=0
  }
  draw();
  if(transition||fx||music||idleStart||arcade)wake()
 }
 function quiet(){
  idleStart=0;if(!cast)return;showPose(0);cast.parent.position.copy(home);cast.parent.rotation.z=0;cast.parent.scale.setScalar(1);
 }
 window.addEventListener('vinylchange',()=>{if(horn)horn.scale.setScalar(1);wake();request()});
 document.addEventListener('visibilitychange',()=>{idle();wake()});
 reduced.addEventListener('change',()=>{finishFX();quiet();idle();wake();request()});
 // Swap scenery only when fully covered. A card can be queued while the curtain is moving.
 document.addEventListener('close',wake,true);
 const signY=medallion.position.y;

 let count=5,streak=0,pending=false;
 const gate=$('#premiere');
 function layout(){
  cards.forEach((card,i)=>{
   const k=i-(count-1)/2;
   card.hidden=i>=count;
   card.style.setProperty('--x',k*11.6+'cqw');
   card.style.setProperty('--y',(-2.32+.22*k*k)+'cqw');
   card.style.setProperty('--a',k*4.8+'deg')
  })
 }
 layout();
 $('#v2').onclick=()=>{
  if(busy)return;
  window.vinyl.stop();
  const frame=document.createElement('iframe');
  frame.id='oldsite';frame.title='莫特奈利斯 V2';frame.src='./v2/index.html';
  main.hidden=true;main.inert=true;document.body.append(frame)
 };
 let handDealt=false
 function handIn(){
  if(handDealt)return;handDealt=true;
  if(reduced.matches)return;
  cards.forEach((card,i)=>{
   if(card.hidden)return;
   card.animate([
    {translate:'0 21cqw',rotate:'3deg',opacity:0},
    {translate:'0 -2.4cqw',rotate:'-1deg',opacity:1,offset:.62},
    {translate:'0 1cqw',rotate:'.4deg',opacity:1,offset:.82},
    {translate:'0 0',rotate:'0deg',opacity:1}
   ],{duration:620,delay:i*70,easing:'cubic-bezier(.2,.75,.3,1)',fill:'backwards'})
  })
 }
 function deal(){
  pending=false;count=6;
  const old=cards.slice(0,5).map(c=>c.getBoundingClientRect());
  layout();sound.cue('deal');
  if(reduced.matches)return;
  cards[5].animate([{translate:'12cqw 17cqw',rotate:'24deg'},{translate:'0 -2cqw',offset:.8},{translate:'0 0'}],{duration:540,easing:'cubic-bezier(.2,.72,.25,1)'});
  cards.slice(0,5).forEach((card,i)=>{
   const b=card.getBoundingClientRect();
   card.animate([{translate:(old[i].left-b.left)+'px '+(old[i].top-b.top)+'px',rotate:'2.4deg'},{translate:'0 0',rotate:'0deg'}],{duration:460,delay:300,easing:'cubic-bezier(.22,.72,.25,1)',fill:'backwards'})
  })
 }
 function interrupt(e){
  if(e.target!==el&&!e.target.closest('#targets'))pats=0;
  if(!e.target.closest('.deck .card,.arrow')&&count===5){streak=0;pending=false}
 }
 document.addEventListener('click',interrupt,true);
 function stepBy(d){if(!main.hidden&&!busy&&!main.classList.contains('waiting'))change((current+d+count)%count)}
 $('.prev').onclick=()=>stepBy(-1);$('.next').onclick=()=>stepBy(1);
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();stepBy(e.key==='ArrowLeft'?-1:1)}
 });
 // Warm the camera and shader behind the opaque gate.
 drape(1);
 if(!reduced.matches){
  lens.prepare($('.traveller'));
  lens.entry(0,0);
  draw()
 }
 gate.disabled=false;
 gate.onclick=()=>{
  gate.disabled=true;try{sound.init();sound.cue('open')}catch{}window.vinyl.toggle();busy=true;
  main.classList.add('opening');
  const start=performance.now();
  function enter(now){
   const ms=reduced.matches?2100:Math.max(0,now-start);
   const push=1-(1-clamp(ms/960))**2;
   const opening=ease(clamp((ms-1010)/865));
   drape(1-opening);
   lens.entry(push,opening);draw();
   if(opening<1)return requestAnimationFrame(enter);
   gate.remove();main.classList.remove('waiting','opening');busy=false;handIn()
  }
  requestAnimationFrame(enter)
 };
 function change(i){
  pats=0;
  if(i>=acts.length||i===3&&current===3&&!busy)return;
  if(busy){queued=i;return}
  if(i>=count)return;
  if(count===5&&i!==current&&++streak>=6)pending=true;
  sound.cue('scene');window.vinyl.setCity(i===5);

  if(reduced.matches){finishFX();quiet();stage(i);if(pending)deal();labels();request();say(names[i],50,33);return}
  finishFX();quiet();mark(null);speech.hidden=true;
  busy=true;main.classList.add('changing');
  const from=cards[i]||cards[0],rect=from.getBoundingClientRect(),bounds=main.getBoundingClientRect();
  const flying=from.cloneNode(true);flying.removeAttribute('tabindex');flying.setAttribute('aria-hidden','true');
  flying.classList.add('flying');flying.classList.remove('on');
  const [px,py]=localPoint(rect.left+rect.width/2,rect.top+rect.height/2);
  Object.assign(flying.style,{left:px*100+'%',top:py*100+'%',bottom:'auto'});
  main.append(flying);
  from.animate([
   {opacity:0,translate:'0 15cqw'},
   {opacity:0,translate:'0 15cqw',offset:.74},
   {opacity:1,translate:'0 -1cqw',offset:.94},
   {opacity:1}
  ],{duration:1510,easing:'ease-out'});
  const dx=(.5-px)*main.clientWidth,dy=(.42-py)*main.clientHeight;
  const fly=flying.animate([
   {transform:'translate(-50%,-50%) rotate('+((i-2)*6)+'deg) scale(.94)'},
   {transform:'translate(-50%,-84%) rotate(-7deg) scale(1.09)',offset:.34},
   {transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotate(7deg) scale(.62)',opacity:1,offset:.82},
   {transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale(.26)',opacity:0}
  ],{duration:410,easing:'ease-out',fill:'forwards'});
  fly.onfinish=()=>flying.remove();
  transition={start:performance.now(),flying,target:i};wake()
 }
 function shift(now){
  const t=reduced.matches?1700:Math.max(0,now-transition.start);
  const close=ease(clamp((t-196)/515)),open=ease(clamp((t-845)/550));
  lens.pull(ease(clamp(t/652))-ease(clamp((t-792)/742)));
  drape(close-open);
  if(t>=711&&!transition.swapped){stage(transition.target);transition.swapped=true}
  // Resample shadows during the visible parts of the scene change.
  if(t>170&&(t<711||t>845)&&(!transition.shadowAt||t-transition.shadowAt>=65)){
   renderer.shadowMap.needsUpdate=true;transition.shadowAt=t
  }
  main.dataset.curtain=t<711?'closing':t<845?'closed':'opening';
  const sign=ease(clamp((t-130)/480))-ease(clamp((t-930)/510));
  medallion.position.y=signY+240*sign;
  medallion.rotation.z=.035*Math.sin((t-130)/72)*Math.sin(Math.PI*sign);
  if(current!==3)for(const [index,item] of acts[current].entries()){
   const i=[[0,1,2,3],[3,1,2,0],[3,0,2,1],[2],[0,1,3,2],[0,1,0,3,3]][current][index];
   const a=ease(clamp((t-170-i*37)/426)),v=clamp((t-805-i*65)/540);
   const b=1+2.1*(v-1)**3+1.1*(v-1)**2;
   const k=a-b,o=item.obj;
   o.position.copy(item.home);
   if(i===0)o.position.y+=k*760;
   if(i===1)o.position.x+=k*1100;
   if(i===2)o.position.z+=k*(current===3?1250:650);
   if(i===3)o.position.x-=k*690;
   o.rotation.z=(i%2?-1:1)*.06*Math.sin(k*Math.PI);
  }
  if(t>=1560){
   for(const item of acts[current]){item.obj.position.copy(item.home);item.obj.rotation.z=0}
   medallion.position.y=signY;medallion.rotation.z=0;
   transition.flying.remove();transition=null;busy=false;main.classList.remove('changing');
   labels();main.dataset.curtain='open';renderer.shadowMap.needsUpdate=true;
   if(pending)deal();
   if(queued!==null){const next=queued;queued=null;change(next)}
  }
 }
 cards.forEach((card,i)=>{
  const text=card.querySelector('strong').textContent;
  accessible(card,text+(i===3?' · 参观停演现场':''),()=>change(i))
 });
 secret.hidden=true;
 main.dataset.act=1;labels();idle();main.dataset.curtain='open'
};


