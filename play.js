window.runShow=stageData=>{
 stageData.acts[6]=stageData.acts[4];
 stageData.acts[4]=cinema(stageData,'5');
 const {lens,ambient,key,kit,main,cam,renderer,el,acts,instruments,fruit,draw,request,titleFace,makeTitle,medallion}=stageData;
 const playground=whaleStage(stageData,[
      ['HarnessPop','harnesspop-gpt','Windows 全屏任务提醒，汇集 Codex、DSH、Cursor 和 Antigravity 的回答。第六幕电脑可开关模拟提醒。','https://github.com/moortneli4-ops/HarnessPop'],
      ['超合金鲸鱼娘','pet','在第六幕拖住鲸鱼娘甩向边缘，撞飞钢盆后，拖回来就能戴上。基于 MeteorNOX 的桌宠插件，模型制作 @瓜Po。2026-12-31 改编为网页互动版，仅限非商业使用。','https://github.com/moortneli4-ops/dsh-superalloy-whale-girl']
    ],5);
 const {T}=kit,$=s=>document.querySelector(s),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const {gramophone,drum,ticket,vinyl}=instruments;
 const names=Array.from(document.querySelectorAll('.deck .card strong'),n=>n.textContent);
 const cards=[...document.querySelectorAll('.card')],speech=$('#speech');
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
 const paths={render:'打开谱面渲染器',collect:'中二相关工具收集站',chart:'个人自制谱下载',songs:'官谱便捷查询',id:'自制谱 ID 登记',b30:'B30 识图查分',chara:'自定义角色裁切',l2d:'若叶睦 Live2D 剧场',CreationCity:'创作之城'};
 const local=location.protocol==='file:',url=k=>['chara','CreationCity'].includes(k)?'https://moortneli4.top/'+k+'/':k==='l2d'&&local?'https://moortneli4.top/l2d/':'./'+k+'/index.html';
 const sites=keys=>keys.map(k=>[paths[k],url(k)]);
 let selected=null;
 window.addEventListener('resize',()=>lens.place(panel));
 panel.addEventListener('close',()=>{if(!panel.open){sound.cue(panel.classList.contains('beside')?'return':'close');panel.classList.remove('beside');lens.home()}});
 function open(title,items,description='',search=false){
  const focus=selected?.focus||selected,nearby=lens.can(focus);
  panel.classList.toggle('beside',nearby);
  if(nearby){sound.cue('near',selected.x>50?.32:-.32);lens.zoom(focus);lens.place(panel);mark(null);speech.hidden=true}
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
 const directory=sites(['render','songs','id','chara','collect']);
 const downloads=[['企鹅工具箱 v2.3.3','https://moortneli4.top/collect/files/企鹅工具箱 v2.3.3.exe'],['插件与下载工具',url('collect')+'#plugins']];
 accessible($('.find'),'搜索',()=>open('剧场索引',[...cards.map(c=>['剧目 · '+names[cards.indexOf(c)],()=>change(cards.indexOf(c))]),...directory,...sites(['chart','l2d','b30']),...downloads,...tools],'',true));
 accessible($('.brand'),'剧场导览',()=>open('莫特奈利斯小剧场',cards.map(c=>[names[cards.indexOf(c)],()=>change(cards.indexOf(c))]),'点舞台上的道具试试看，打出下方的剧目卡可以换景。也可点击左右箭头切换。'));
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
   case 'render':open(item.label,sites(['render']),'导入 C2S 或 UGC 自制谱，预览下落轨迹、编排开场演出，导出 1080p 60 帧视频。');break;
   case 'songs':case 'id':open(item.label,sites([a]));break;
   case 'chara':open(item.label,directory);return;
   case 'site':window.open(url(item.site),'_blank','noopener');return;
   case 'tools':open(item.label,[...tools],'',true);return;
   case 'downloads':open(item.label,downloads);return;
   case 'photo':open('B30 识图查分',sites(['b30']),'上传中二节奏成绩截图，识别谱面和分数。');break;
   case 'city':window.open(url('CreationCity'),'_blank','noopener');return;
   case 'story':open('创作之城 · 故事背景',[['进入创作之城',url('CreationCity')]],'城里留着六位创作者的记忆。走近墓碑，回到他们创作的那一天。当工具能替人完成一幅画，它也能理解画里的人想说什么吗？');return;
   case 'about':open('莫特奈利斯',[['我的哔哩哔哩主页','https://space.bilibili.com/500049877'],['查看站主交流群',()=>trigger(acts[6][3])]],'来自上海交通大学设计学院。');break;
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
  if(!item||item.obj.userData.hover)return;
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
 // Tween just the moving part, and restore its rest pose before a click.
 let hoverFrame=0;
 function preview(item){
  cancelAnimationFrame(hoverFrame);
  hover?.obj.userData.hover?.(0);
  if(reduced.matches||!item?.obj.userData.hover)return;
  const start=performance.now();
  function step(now){
   const t=clamp((now-start)/235);
   item.obj.userData.hover(ease(t));request();
   if(t<1)hoverFrame=requestAnimationFrame(step)
  }
  hoverFrame=requestAnimationFrame(step)
 }
 function mark(item){
  if(item===hover)return;if(item)sound.cue('hover');
  light(hover,false);preview(item);hover?.btn.classList.remove('hovered');hover=item;light(item,true);
  hover?.btn.classList.add('hovered');el.style.cursor=item?'pointer':'default'
 }
 el.addEventListener('pointermove',e=>{if(!e.buttons&&e.pointerType==='mouse')mark(pick(e))});
 main.addEventListener('camera-mode',()=>{mark(null);wake()});
 el.addEventListener('pointerdown',()=>mark(null));
 el.addEventListener('pointerleave',()=>mark(null));
 el.addEventListener('click',e=>{trigger(pick(e))});
 function labels(){
  mark(null);$('#targets').replaceChildren();
  targets=[...acts[current].filter(t=>t.action),...acts[current].flatMap(t=>t.obj.userData.sites||[]),...(gramophone.visible?[permanent,...instruments.records]:[])];
  for(const t of targets){
   const top=new T.Box3().setFromObject(t.obj).max.y;
   const v=t.obj.getWorldPosition(new T.Vector3());v.y=top;v.project(cam);
   t.x=(1+v.x)*50;t.y=(1-v.y)*50;
   const b=document.createElement('button');t.btn=b;b.textContent=t.label;
   b.style.left=t.x+'%';b.style.top=Math.max(5,t.y-3)+'%';b.onfocus=()=>mark(t);b.onblur=()=>mark(null);b.onclick=()=>trigger(t);$('#targets').append(b)
  }
 }


 let cast=acts[0][0].cast,home=cast.parent.position.clone();
 const fruitHome=fruit.position.clone(),titles=[titleFace.material.map,makeTitle(names[1],'II'),makeTitle(names[2],'III'),makeTitle(names[3],'IV'),makeTitle(names[4],'V'),makeTitle(names[5],'VI'),makeTitle(names[6],'VII')];
 function stage(i){
  for(const row of acts[current]){row.obj.visible=false;row.obj.position.copy(row.home);row.obj.rotation.z=0}
  current=i;main.dataset.act=i+1;
  document.title='莫特奈利斯小剧场 · '+names[i];
  for(const row of acts[i])row.obj.visible=true;
  cast=acts[i].find(o=>o.cast)?.cast;home=cast?.parent.position.clone();quiet();
  medallion.visible=i!==3;
  titleFace.material.map=titles[i]||titles[0];
  gramophone.visible=i!==3&&i!==4;
  instruments.records.forEach(t=>t.obj.visible=gramophone.visible);
  window.vinyl.setBroken(i===3);
  ambient.color.set(i===3?0x98a8d9:i===5?0xb7cbff:0xf0eeff);
  key.color.set(i===3?0xaaaec5:i===5?0xffdfbc:0xffdec8);
  key.intensity=i===3?1.13:i===5?1.74:2.05;
  if(i===1){key.color.set(0xffdbbc);ambient.color.set(0x98a9ef);key.intensity=1.78}
  cards.forEach((card,k)=>card.classList.toggle('on',k===i));
  renderer.shadowMap.needsUpdate=true
 }
 const horn=gramophone.getObjectByName('horn'),crank=instruments.crank;
 gramophone.userData.hover=v=>horn.rotation.y=.39+v*.14;
 instruments.lottery.userData.hover=v=>crank.rotation.x=.32*v;
 for(const record of instruments.records)record.obj.userData.hover=v=>record.sleeves.position.y=12*v;
 const mirror=acts[6].find(o=>o.action==='about').obj;
 mirror.userData.hover=v=>mirror.userData.bulbs.forEach((b,i)=>b.scale.setScalar(1+.48*Math.max(0,1-Math.abs(i-v*17))*v));
 const TAU=Math.PI*2;
 let gaze=0,look=0,activity=performance.now(),nap=false,arrival=false;
 main.addEventListener('pointermove',e=>{
  if(!cast||reduced.matches||busy||fx||main.matches('.closeup,.waiting,.inspecting'))return;
  activity=performance.now();gaze=localPoint(e.clientX,e.clientY)[0]-.5;
  if(nap){quiet();nap=false}
  wake()
 });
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
   case 'songs':if(data.dial)data.dial.rotation.z=-2.3*s;break;
   case 'id':if(data.pass)data.pass.position.set(-26,60-22*s,-4+7*s);break;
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
   case 'collect':if(item.obj.userData.folder)item.obj.userData.folder.position.y=114+40*s;break;
   case 'chart':item.obj.rotation.z=.052*s*Math.sin(t*TAU);break;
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
    if(gramophone.visible&&window.vinyl.playing&&!busy&&!panel.open&&Math.random()<.42)sound.cue('groove');
    if(cast&&!busy&&!fx&&!main.classList.contains('inspecting')&&!document.querySelector('dialog[open]')){
     nap=performance.now()-activity>9200;
     showPose(nap?0:1-pose);idleStart=performance.now();wake()
    }
    idle()
  },nap?3150:1800+Math.random()*1800)
 }
 function tick(now){
  frame=0;
  if(document.hidden)return;
  const music=gramophone.visible&&window.vinyl.playing&&!reduced.matches&&!main.classList.contains('inspecting');
  const arcade=!reduced.matches&&(current===4||(current===1&&!main.classList.contains('inspecting')&&!document.querySelector('dialog[open]')));
  const following=cast&&!reduced.matches&&!busy&&!fx&&!nap&&Math.abs(gaze-look)>.005;
  if(!transition&&!fx&&!idleStart&&!music&&!arcade&&!following)return;
  if(following){look+=(gaze-look)*.26;cast.parent.rotation.y=look*.38}
  if(!transition&&!fx&&now-last<32){wake();return}
  const dt=Math.min(80,now-last);last=now;
  if(arcade)acts[current][0].obj.userData.play(now*.001);
  if(music){
   vinyl.rotation.y-=.0035*dt;
   if(horn)horn.scale.setScalar(1+.018*Math.sin(now*.012))
  }
  if(transition)shift(now);
  else if(fx)animateProp(now);
  else if(idleStart){
   const t=clamp((now-idleStart)/(nap?1820:arrival?440:315)),bounce=Math.sin(Math.PI*t);
   cast.parent.position.y=home.y+(nap?-9:arrival?32:7)*bounce;
   cast.parent.rotation.z=(nap?.14:(pose?1:-1)*.058)*bounce;
   cast.parent.rotation.x=nap?.16*bounce:0;
   cast.parent.scale.y=1-(nap?.055*bounce:.065*Math.sin(TAU*t));
   if(t>=1){idleStart=0;arrival=false}
  }
  draw();
  if(transition||fx||music||idleStart||arcade||following)wake()
 }
 function quiet(){
  arrival=nap=false;activity=performance.now();look=gaze=0;idleStart=0;if(!cast)return;cast.parent.rotation.set(0,0,0);showPose(0);cast.parent.position.copy(home);cast.parent.rotation.z=0;cast.parent.scale.setScalar(1);
 }
 window.addEventListener('vinylchange',()=>{if(horn)horn.scale.setScalar(1);wake();request()});
 document.addEventListener('visibilitychange',()=>{idle();wake()});
 reduced.addEventListener('change',()=>{finishFX();quiet();idle();wake();request()});
 // Swap scenery only when fully covered. A card can be queued while the curtain is moving.
 document.addEventListener('close',wake,true);
 const signY=medallion.position.y;

 const gate=$('#premiere');
 function layout(){
  cards.forEach((card,i)=>{
   card.querySelector('small').textContent=String(i+1).padStart(2,'0');
   const k=i-(cards.length-1)/2;
   card.style.setProperty('--x',k*60/(cards.length-1)+'cqw');
   card.style.setProperty('--y',(-2.32+.10*k*k)+'cqw');
   card.style.setProperty('--a',k*3.15+'deg')
  })
 }
 layout();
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
 function interrupt(e){
  if(e.target!==el&&!e.target.closest('#targets'))pats=0;
 }
 document.addEventListener('click',interrupt,true);
 function stepBy(d){if(!main.hidden&&!busy&&!main.classList.contains('waiting'))change((current+d+acts.length)%acts.length)}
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
  if(i>=cards.length||i===3&&current===3&&!busy)return;
  if(busy){queued=i;return}
  if(i===4&&current===4)return;
  if(i===5&&current===5)return playground.openPet();
  if(current===4)stageData.projector.transition(false);
  if(i===4)stageData.projector.transition(true);
  sound.cue('scene');if(!reduced.matches)sound.cue(i===1||i===5?'rail':'winch');

  if(reduced.matches){finishFX();quiet();stage(i);labels();request();if(i!==3)say(names[i],50,33);return}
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
 const rig=kit.group();rig.visible=false;
 const cable=kit.paint(0x815539);
 for(const x of [-74,74])kit.cyl(rig,x,540,0,2.6,940,cable,2.6,8);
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
  const tracks=[[3,1,2,0],[3,1,2,5,4,1,2],[3,0,2,1],[4],[3,1,4,0],[2,1,3],[0,1,3,2]];
  rig.visible=false;
  for(const [index,item] of acts[current].entries()){
   const i=tracks[current][index],o=item.obj;
   o.position.copy(item.home);
   if(i===4)continue;
   const phase=i===5?0:i;
   const v=clamp((t-832-phase*58)/514);
   const k=t<711?ease(clamp((t-175-phase*31)/440)):1-ease(v);
   const sway=Math.sin(k*Math.PI);
   if(i===0){
    o.position.y+=k*735;
    if(k>.001){
     rig.visible=true;rig.position.set(o.position.x,o.position.y,o.position.z);
     if(current===4)rig.position.set(0,o.position.y+65,65);
    }
   }
   if(i===1||i===3)o.position.x+=k*(i===1?1100:-1000);
   if(i===2)o.position.y-=k*470;
   if(i===5)o.position.z-=k*960;
   o.rotation.z=i===0?.034*sway:i===3?-.014*sway:i===1?.014*sway:0;
  }
  if(t>=1560){
   for(const item of acts[current]){item.obj.position.copy(item.home);item.obj.rotation.z=0}
   medallion.position.y=signY;medallion.rotation.z=0;
   transition.flying.remove();transition=null;busy=false;main.classList.remove('changing');
   rig.visible=false;
   if(cast&&!reduced.matches){arrival=true;idleStart=now;showPose(1);sound.cue('step')}
   labels();main.dataset.curtain='open';renderer.shadowMap.needsUpdate=true;

   if(queued!==null){const next=queued;queued=null;change(next)}
  }
 }
 cards.forEach((card,i)=>{
  const text=card.querySelector('strong').textContent;
  accessible(card,text+(i===3?' · 参观停演现场':''),()=>change(i))
 });
 main.dataset.act=1;labels();idle();main.dataset.curtain='open'
};


