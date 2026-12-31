function portfolioCatalog(){
  const acts = [
    ['欢迎光临','个人简介<br>与作品导览', [
      ['莫特奈利斯小剧场','stage','莫特奈利斯小剧场是基于 Three.js 开发的个人网站。我负责舞台空间设计、三维布景与网页交互开发。']
    ]],
    ['特效背景','音游动态背景<br>与解禁动画', [
      ['裂境朝圣','gallery','《裂境朝圣》是一部结合实时三维场景与解禁动画的音游背景作品。片头重剪自 B 站 @拖住这只猫 的《Claude的朝圣之旅》。','/gallery/'],
      ['多次元宇宙融合論','duo','《多次元宇宙融合論》以曲绘为构图中心，随乐段变化编排角色出场、歌词动画与镜头切换。','/gallery/'],
      ['珍珠融雪','pearl','《珍珠融雪》以蓝色星河与金色碎晶构成循环场景，制作内容包括三维建模、GLB 资源适配与粒子动画。','/gallery/']
    ]],
    ['创作之城','六人合作开发的<br>交互叙事游戏', [
      ['创作之城','CreationCity','《创作之城》是六人合作开发的叙事游戏。我负责角色「莫」的昼夜玩法、视频发布、资源消耗与流量评分机制，以及对话分支、开场漫画和项目整合部署。','/CreationCity/']
    ]],
    ['制谱工坊','谱面渲染器<br>与制谱工具', [
      ['中二谱面渲染器','render','中二谱面渲染器支持 C2S 和 UGC 格式的自制谱，可在浏览器中预览音符轨迹、编排开场动画，并导出 1080p、每秒 60 帧的视频。','/render/'],
      ['B30 识图查分','b30','B30 识图查分通过光学字符识别提取成绩截图中的分数，支持生成成绩图和导出 CSV 文件。','/b30/'],
      ['UMIGURI 角色裁切','chara','UMIGURI 角色裁切工具面向自制角色资源的制作，支持立绘构图调整、规格裁切与文件打包。','/chara/'],
      ['自制谱 ID 登记','id','自制谱 ID 登记工具解析谱面信息，查询编号占用情况，并为新谱面登记可用编号。','/id/'],
      ['若叶睦 Live2D 剧场','l2d','若叶睦 Live2D 剧场是一个网页角色展示项目。我负责模型接入与交互开发。角色及模型的权利归原权利人所有。','/l2d/'],
      ['中二节奏工具与谱面','collect','中二节奏工具与谱面目录收录制谱工具、官方谱面查询服务及个人自制谱下载资源。','/collect/']
    ]],
    ['趣味工具','桌面任务提醒<br>与互动桌宠', [
      ['HarnessPop','harnesspop-gpt','HarnessPop 是一款 Windows 桌面通知工具，可在全屏应用中显示 Codex、DSH、Cursor 和 Antigravity 的任务回复。','https://github.com/moortneli4-ops/HarnessPop'],
      ['超合金鲸鱼娘','pet','超合金鲸鱼娘是一款支持轻拍、拖拽与碰撞互动的桌宠。网页版改编自 MeteorNOX 的桌宠插件，模型由 @瓜Po 制作，仅限非商业使用。','https://github.com/moortneli4-ops/dsh-superalloy-whale-girl']
    ]],
    ['第二肺','机械呼吸装置<br>与三维重建', [
      ['第二肺','lung','《第二肺》是「艺术工程基础」课程金组合作创作的机械呼吸装置。我负责装置外观与支架建模、布景设计及机械组装。']
    ]]
  ];
 const notes={
  stage:['12.24','Three.js · WebGL','手牌承担章节导航功能，舞台道具对应具体项目。换景时，幕布遮住布景的交接过程，镜头推近后呈现道具细节与作品信息。'],
  gallery:['12.30','实时三维 · 分镜剪辑','解禁动画引出三维场景。作品集放映厅保留了投影颗粒和轻微抖动，独立展厅则展示清晰的原始画面。'],
  duo:['12.30','歌词编排 · 镜头动画','高潮段落中，两侧角色随节拍进入画面。角色运动集中在画框边缘，为中央的歌词留出阅读空间。'],
  pearl:['12.30','GLB · 粒子动画','近景碎晶的移动速度高于远景星河。两层景物之间的视差，使五秒循环的画面具有持续向前的运动感。'],
  CreationCity:['12.04','Phaser 3.90 · TypeScript · Vite','玩家在有限的时间和资源中决定何时创作、何时发布。作品获得的流量又会影响下一轮选择，形成持续的创作压力。'],
  render:['12.28','C2S / UGC · 视频渲染','制谱者可以在预览中核对音符到达判定线的时刻，在导出前调整开场演出。成片可用于谱面展示与交流。'],
  b30:['12.20','OCR · CSV','同一份识别结果可生成便于分享的成绩图，也能以表格形式保存，供玩家比较多次游玩记录。'],
  chara:['12.20','图像裁切 · 资源打包','预览画面显示角色与裁切边界的位置关系。用户确定构图后，可按目标规格输出资源。'],
  id:['12.25','谱面解析 · 编号检索','系统在提交前检查编号是否已被其他谱面使用，方便制谱者及时调整编号，避免资源冲突。'],
  l2d:['12.20','Live2D · 网页交互','角色动作与场景背景可以独立切换，同一组动作可以在不同舞台环境中展示。'],
  collect:['12.30','分类检索 · 工具目录','目录按使用目的划分入口。玩家可查询官方谱面和下载自制谱，制谱者可检索制作工具。'],
  'harnesspop-gpt':['','Windows · 桌面通知','回复以临时浮窗呈现，用户无需切换窗口即可查看任务结果。作品集中的电脑以模拟消息演示提醒效果。'],
  pet:['','Live2D · 碰撞模拟','角色和钢盆各自计算运动轨迹。松手时的速度决定抛掷方向与距离，碰撞后钢盆可以脱落，也可以重新戴回。'],
  lung:['','机械装置 · 三维重建','实体装置通过舵机与连杆模拟呼吸。网页版本重新构建了分叉支架与六组肺叶，机械开合、灯光和呼吸声共用同一节律。']
 };
 return {acts,notes};
}

function portfolioEdition(stage,acts,select,finale){
 const {main,lens,kit:{T}}=stage;
 const $=s=>document.querySelector(s),book=$('#folio'),panel=$('#panel'),tour=$('#tour'),caption=$('#caption'),credits=$('#credits');
 const index=()=>Number(main.dataset.act)-1;
 const pages=acts.flatMap(([title,,items],i)=>items.map(work=>({title,i,work})));
 const {notes}=portfolioCatalog();
 let page=0;
 function leaf(n){
   page=(n+pages.length)%pages.length;
   const {title,i,work:[name,id,desc,url]}=pages[page], [date,medium,idea]=notes[id];
   const src='portfolio/img/'+id+(['pet','harnesspop-gpt'].includes(id)?'.png':id==='lung'?'.jpg':'.webp');
   const stamp=date?'版本记录　2026.'+date:id==='lung'?'2026 春　艺术工程基础':id==='pet'?'网页改编　2026.12.31':'桌面应用';
   book.innerHTML=`<button class="exit" aria-label="关闭档案">×</button><div class="spread">
   <figure><small>第 0${i+1} 幕　/　${title}</small><img src="${src}" alt="${name}">${id==='lung'?'<img src="portfolio/img/assembly.jpg" alt="装置组装过程">':''}
   <figcaption>${id==='lung'?'装置实景与组装过程 · 宣传片截帧':id==='pet'?'桌宠形象 · 模型制作 @瓜Po':'作品画面'}</figcaption></figure>
   <section><small>${stamp}</small><h2>${name}</h2><b>${medium}</b><p>${desc}</p><h3>设计说明</h3><p>${idea}</p>
   ${url?'<a target="_blank" rel="noopener" href="'+new URL(url,'https://moortneli4.top/')+'">查看作品 ↗</a>':''}</section></div>
   <div class="turn"><button>‹ 上一页</button><span>创作档案　${page+1} / ${pages.length}</span><button>下一页 ›</button></div>`;
   book.querySelector('.exit').onclick=()=>book.close();
   book.querySelector('.turn button').onclick=()=>leaf(page-1);
   book.querySelector('.turn button:last-child').onclick=()=>leaf(page+1);
   if(book.open){book.querySelector('.exit').focus({preventScroll:true});window.stageSound.cue('scene')}
 }
 function archive(n){leaf(Math.max(0,n));book.showModal()}
 $('#read').onclick=()=>archive(pages.findIndex(p=>p.i===index()));
 book.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();leaf(page+(e.key==='ArrowLeft'?-1:1))}};
 book.onclick=e=>{if(e.target===book)book.close()};
 // Some props rebuild their link list on every interaction, including film changes.
 const section=panel.querySelector('section');
 new MutationObserver(()=>{
   if(!panel.open||!panel.classList.contains('beside')||panel.classList.contains('lung-film')||section.querySelector('.archive,video'))return;
   const entry=document.createElement('button');entry.className='archive';entry.textContent='查看创作档案';
   entry.onclick=()=>{
    const title=panel.querySelector('h2').textContent;
    const exact=pages.findIndex(p=>p.i===index()&&title.includes(p.work[0]));
    const match=pages.findIndex(p=>p.i===index()&&section.querySelector('a')?.href.includes('/'+p.work[1]+'/'));
    archive(exact>=0?exact:match>=0?match:pages.findIndex(p=>p.i===index()))
   };
   section.append(entry)
 }).observe(section,{childList:true});
 const deck=$('.deck');
 // The lock is a separate layer so the illustration and card title stay intact.
 const chain=Array.from({length:13},(_,i)=>
   '<rect x="'+(i*9-11)+'" y="'+(i%2?-2:-4)+'" width="14" height="'+(i%2?4:8)+'" rx="4"/>').join('');
 deck.querySelectorAll('.card').forEach((card,i)=>{
   const seal=document.createElement('div');
   seal.className='binding';seal.setAttribute('aria-hidden','true');
   seal.style.setProperty('--delay',i*47+'ms');
   seal.innerHTML='<svg viewBox="0 0 100 64" fill="none">'+
    [-1,1].map(d=>'<g transform="translate(0 32) rotate('+(d*22)+' 50 0)"><g stroke="#160d30" stroke-width="5">'+chain+'</g><g stroke="#bfa8ff" stroke-width="2">'+chain+'</g></g>').join('')+
    '<path d="M50 3 57 16 71 21 68 40 50 60 32 40 29 21 43 16Z" fill="#221338" stroke="#d4bbff" stroke-width="2"/>'+
    '<path d="M50 9 56 19 67 23 64 39 50 54 36 39 33 23 44 19Z" fill="#61399d" stroke="#9662e0"/>'+
    '<path d="M43 29v-4a7 7 0 0 1 14 0v4" stroke="#fff3bd" stroke-width="3"/><rect x="39" y="28" width="22" height="15" rx="3" fill="#ffe9ad"/><path d="m50 30 3 5-3 6-3-6Z" fill="#422363"/></svg>';
   card.append(seal)
 });
 // Camera anchor, caption, dwell time and opening beat in milliseconds.
 const cues=[
  [-105,0,60,'莫特奈利斯','苏骏，上海交通大学设计学院。本作品集收录交互设计与实时视觉作品。',3900,620],
  [1,140,475,'音游动态背景','《裂境朝圣》《多次元宇宙融合論》和《珍珠融雪》通过镜头运动、歌词编排与粒子动画呈现乐曲的节奏变化。',8100,950],
  [100,5,0,'创作之城','六人合作开发的叙事游戏。我负责角色「莫」的昼夜玩法、视频发布与流量评分机制。',6200,740],
  [-225,30,-39,'中二谱面渲染器','制谱者可在浏览器中预览音符轨迹、编排开场动画，并以每秒 60 帧导出 1080p 视频。',5400,660],
  [383,10,42,'桌面交互工具','HarnessPop 提供全屏任务提醒。「超合金鲸鱼娘」是一款支持拖拽与碰撞互动的桌宠。',5600,1100],
  [24,46,0,'第二肺','观众呼气时，舵机驱动银色肺叶开合。我负责装置外观与支架建模、布景设计及机械组装。',6100,850]
 ];
 let playing=false,elapsed=0,last=0,timer,phase=0,target=0;
 function stop(){
   playing=false;clearInterval(timer);deck.inert=false;main.classList.remove('touring');caption.hidden=true;
   tour.textContent='▶ 观看完整演出';lens.home()
 }
 function advance(){
   const now=performance.now(),delta=now-last;last=now;
   if(document.hidden||main.matches('.changing,.waiting')||$('dialog[open]'))return;
   if(index()!==target){select(target);return}
   if(!playing||target>=cues.length)return;
   elapsed+=Math.min(delta,300);
   const [x,y,z,name,copy,duration,lead]=cues[target];
   if(!phase&&elapsed>=lead){
     phase=1;lens.zoom({action:'tools',obj:{position:new T.Vector3(x,y,z)}});
     caption.innerHTML='<small>第'+'一二三四五六'[target]+'幕</small><h2>'+name+'</h2>'+copy;
     caption.style.left=x>0?'6%':'62%';caption.hidden=false
   }
   if(phase===1&&elapsed>=duration-560){phase=2;caption.hidden=true;lens.home()}
   if(elapsed>=duration){
     elapsed=phase=0;
     if(target===cues.length-1){clearInterval(timer);select(6);return}
     select(++target)
   }
 }
 function play(){
   if(playing)return stop();
   playing=true;deck.inert=true;main.classList.add('touring');tour.textContent='■ 退出观演';
   tour.focus({preventScroll:true});phase=target=elapsed=0;last=performance.now();timer=setInterval(advance,100);advance()
 }
 tour.onclick=$('#replay').onclick=play;
 document.addEventListener('keydown',e=>{
   if(!playing||!['ArrowRight','ArrowLeft','Escape'].includes(e.key))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(e.key==='Escape')stop()
 },true);
 main.addEventListener('pointerdown',e=>{
   if(!playing||e.target.closest('#tour'))return;
   e.stopImmediatePropagation();
   if(e.target.closest('#ward')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
     deck.animate([{translate:'0'},{translate:'-.4cqw'},{translate:'.4cqw'},{translate:'0'}],200)
 },true);
 function sync(){
   const wasHidden=credits.hidden;
   credits.hidden=index()!==6||main.matches('.changing');
   if(wasHidden&&!credits.hidden){if(playing)stop();finale.bow()}
 }
 new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['data-act','class']});sync()
}
