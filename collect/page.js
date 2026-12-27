const marks=['sdvx.png','logo.ico','chuni-const.svg','logo.ico','pgko.png',null,'penguin.svg','logo.ico','logo.ico','rhythmarchive.svg','performai.svg','deepchuni.ico','lxns.png','rinnet.svg','munet.png',null,'mysterianet.svg','otogame.svg','chunisupport.png','reiwa.png','wikiwiki.png',null,'chusearchsong.png','chusearchsong.png','logo.ico']
const drawings=[0,1,2,3,5,6,7,8,9,0,1,2,3,4,5,4,7,8,7,0,1,2,3,4,4]
const tools=[
['官谱谱面预览','按曲风、难度浏览官谱视频','sdvx.in','https://sdvx.in/chunithm.php'],
['官谱便捷查询','查歌名、等级与 BPM','moortneli4.top/songs','/songs/'],
['CHUNITHM 定数时光机','按版本追溯官谱定数变化','unknnownnn003.github.io','https://unknnownnn003.github.io/chuni-const/'],
['自制谱 ID 登记','查询占用、登记编号或批量导入','moortneli4.top/id','/id/'],
['自制谱文件库','浏览、下载与分享自制谱源文件','pgko.dev','https://pgko.dev/'],
['Margrete RPC','用 Python 脚本编辑自制谱','mg.foahh.com','https://mg.foahh.com/'],
['企鹅工具箱','谱面格式转换工具 · v2.3.3','releases.foahh.com','https://releases.foahh.com/penguin-tools/latest.exe'],
['自定义角色裁切','制作立绘、横幅与小头像','moortneli4.top/chara','/chara/'],
['玛格丽特插件','Margrete 扩展与创作小工具','11 件插件与工具','#plugins'],
['Rhythm Archive','音游曲绘、角色立绘与剧情 CG 下载','rhythmarchive.github.io','https://rhythmarchive.github.io/'],
['邪恶理科','游戏、控制器与外设的操作与使用指南','manual.evilleaker.com','https://manual.evilleaker.com/'],
['DeepChuni 深度查分','CHUNITHM 全功能查分台 · B50 / OP 精算','deepchuni.xyz','https://deepchuni.xyz/'],
['落雪查分站','舞萌 DX / 中二节奏国服查分 · 公共 API','maimai.lxns.net','https://maimai.lxns.net/'],
['RinNET','ALL.Net 游戏私服 · CHUNITHM / maimai / 音击','portal.naominet.live','https://portal.naominet.live/'],
['MuNET Portal','中二节奏私服 MuNET · 玩家数据门户','portal.mumur.net','https://portal.mumur.net/'],
['ShiroNet','CHUNITHM 私服 · 数据查询与个人主页','shiroaura.top','https://shiroaura.top/'],
['MysteriaNET','CHUNITHM 私服数据门户 · Rating / B50 / 排行','nn.sega.ink','https://nn.sega.ink/'],
['Otogame','音击 / 中二节奏私服面板 · 乐曲信息与查分','u.otogame.net','https://u.otogame.net/'],
['ChuniSupport','CHUNITHM 成绩管理 · 谱面记录统计（查鸟率）· chunirec 替代','chunisupport.net','https://chunisupport.net/tools/chart-stats'],
['音ゲーツール置き場','Qman 的音游小工具：定数表、Best 枠图片、平均分计算、馅蜜 checker','reiwa.f5.si','https://reiwa.f5.si/'],
['CHUNITHM 攻略 Wiki','CHUNITHM 日文攻略维基：乐曲 / 角色 / 地图 / 更新情报','wikiwiki.jp/chunithmwiki','https://wikiwiki.jp/chunithmwiki/'],
['Chunithm Stories Project','CHUNITHM 原创曲人物故事中文翻译 · 剧情站','copel-popn.github.io','https://copel-popn.github.io/#/'],
['chusearchsong','中二查歌 · 谱面预览 · 吃分推荐，可下载的查歌软件','chusearchsong.devintom.top','https://chusearchsong.devintom.top/'],
['中二查歌 网页版','中二查歌的网页版 · 免下载，直接用浏览器查（部分功能受限）','zecgweb.devintom.top','https://zecgweb.devintom.top/'],
['中二谱面渲染器','预览 C2S 与 UGC 谱面，导出变速视频','moortneli4.top/render','/render/']]
const cats=['全部工具','自制工具','资源类','查分服务类','私服类','Wiki','剧情站'], kinds=[2,2,2,1,1,1,1,1,1,2,2,3,3,4,4,4,4,4,3,2,5,6,3,3,1]
const hues=['g','y','r','y','r','r','r','y','y','r','r','r','r','r','r','r','r','r','g','g','g','r','r','r','y']
const volumes=[5,3,4,3,3,2,1,2,2,4,3,4,4,4,3,3,3,3,4,4,5,4,4,4,4]
const flags={22:'下载站',23:'网页版'}
const hueName={y:'黄色 · 站主旗下',r:'红色 · 中文站',g:'绿色 · 外文 / 繁體站'}, hueOrder={y:0,r:1,g:2}
let sortBy='tag',sortAsc=true,sorting=false,sortQueued=false
const $=s=>document.querySelector(s), q=$('input'), pane=$('main>section')
let cat=0,word='',plugin=location.hash==='#plugins'
const glyph=['M3 3h9v9H3z M18 3h9v9h-9z M3 18h9v9H3z M18 18h9v9h-9z','M3 4l6 6 4-4-4-4Q22 1 18 13l10 10-5 5-11-11Q1 19 3 4z','M8 3h14v25l-7-5-7 5z','M4 17h5v8H4z M11 11h5v14h-5z M18 5h5v20h-5z M3 26h24','M15 3a12 12 0 1 1 0 24a12 12 0 1 1 0-24z M3 15h24 M15 3c-6 6-6 18 0 24 M15 3c6 6 6 18 0 24','M4 5c4-1 8 0 11 3 3-3 7-4 11-3v18c-4-1-8 0-11 3-3-3-7-4-11-3z M15 8v18','M3 5h24v17H14l-6 5v-5H3z M8 11h14 M8 15h10']
function compareTools(a,b){
 let d=0
 if(sortBy==='tag')d=kinds[a]-kinds[b]
 else if(sortBy==='color')d=hueOrder[hues[a]]-hueOrder[hues[b]]
 else d=volumes[a]-volumes[b]
 return d?sortAsc?d:-d:a-b
}
function escapeCard(value){
 return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function render(reason){
 const empty=!!$('.zero')
 $('nav').innerHTML=plugin?'<button class="on" data-tab="back">◀ 回到架子</button>':cats.map((c,i)=>'<button data-tab="'+i+'" class="'+(cat===i?'on':'')+'"><svg viewBox="0 0 30 30"><path d="'+glyph[i]+'"/></svg>'+c+' <span>'+(i?kinds.filter(k=>k===i).length:tools.length)+'</span></button>').join('')
 $('h2').textContent=plugin?'玛格丽特插件':cats[cat]
 const query=q.value.trim().toLowerCase()
 $('#clear').hidden=!(cat&&!plugin)&&!query
 $('#list').classList.toggle('plugins',plugin)
 let list=(plugin?plugins:tools).map((_,i)=>i).filter(i=>{
  if(!plugin&&cat&&cat!==kinds[i])return false
  const [name,desc,host]=plugin?plugins[i]:tools[i]
  return [name,desc,host,plugin?'插件':cats[kinds[i]]].join(' ').toLowerCase().includes(query)
 })
 if(!plugin)list.sort(compareTools)
 const n=list.length
 $('#list').innerHTML=list.map(i=>{
  const [name,desc,host,path]=plugin?plugins[i]:tools[i]
  const flag=plugin?'':flags[i]||''
  const external=path.startsWith('http'), download=plugin||path.endsWith('.exe')||flag==='下载站', out=external&&!download, act=download?'下载':out?'外站':path==='#plugins'?'查看':'打开'
  const url=download?(external?path:'https://moortneli4.top/collect/files/'+encodeURIComponent(path)):path.startsWith('/')?'https://moortneli4.top'+path:path
  const attrs=out||(download&&external)?'target="_blank" rel="noopener"':download?'download="'+path+'"':''
  return '<a class="ticket '+(plugin?'t3':'c-'+hues[i])+'" data-i="'+i+'" title="'+(plugin?'':hueName[hues[i]])+'" href="'+escapeCard(url)+'" '+attrs+'>'+(flag?'<span class="flag">'+flag+'</span>':'')+'<div class="slip"><small>'+escapeCard(host)+'</small><b>'+act+' <i>'+(download?'↓':out?'↗':'›')+'</i></b></div><div class="face"><div class="prop">'+(plugin?stamp([8,3,2,6,0,1,1,1,9,0,4][i]):marks[i]?'<img class="original" src="marks/'+marks[i]+'" alt="">'+(marks[i]==='logo.ico'?stamp(drawings[i]):''):stamp(drawings[i]))+'</div><div class="copy"><h3>'+escapeCard(name)+'</h3><p>'+escapeCard(desc)+'</p></div></div></a>'
 }).join('')||'<div class="zero">一根瓜也没找到。<button>清空搜索</button></div>'
 $('#num').textContent=n+' 件'
 document.body.classList.toggle('plugin',plugin)
 if(!reason||reason==='tab'||empty!==!n)puppet.change(!n?'empty':plugin?'plugins':['all','tools','resource','score','private','wiki','story'][cat],!!reason)
 if(reason)stageMotion.filter(reason,empty!==!n)
}
let shelfY=0
q.oninput=()=>render('search')
$('nav').onclick=e=>{
 const t=e.target.closest('button')?.dataset.tab
 if(t==='back'){location.hash='';return}
 if(t==null)return
 cat=+t
 render('tab')
 pane.scrollTop=0
 $('nav .on').focus({preventScroll:true})
}
$('#clear').onclick=()=>{if(!plugin)cat=0;q.value='';render('tab');q.focus({preventScroll:true})}
$('#list').onclick=e=>{
 if(e.target.matches('.zero button'))$('#clear').click()
 if(e.target.closest('[href="#plugins"]'))shelfY=pane.scrollTop
}
onhashchange=()=>{
 const next=location.hash==='#plugins'
 if(next===plugin)return
 plugin=next
 if(plugin){word=q.value;q.value=''}else q.value=word
 render()
 pane.scrollTop=plugin?0:shelfY
 $(plugin?'nav button':'[href="#plugins"]')?.focus({preventScroll:true})
 stageMotion.enter(plugin?'plugins':'return')
}
const d=$('dialog')
$('.owner').onclick=$('.doll').onclick=()=>stageMotion.show(d)
d.onclick=e=>{if(e.target===d||e.target.matches('.x'))stageMotion.close(d)}
d.oncancel=e=>{e.preventDefault();stageMotion.close(d)}
$('.cucumber').onclick=e=>stageMotion.squash(e.currentTarget)
document.onkeydown=e=>{
 if(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||d.open||e.target===q)return
 if(e.key==='Escape'&&plugin)location.hash=''
 if(e.key.toLowerCase()==='r')stageMotion.enter(plugin?'plugins':'shelf')
}
const plugins=[["AirCrush矢量绘图", "SVG 导入、手绘，生成 AIRCRUSH 音符。dll 和 ini 在同一个包里。", "ZIP · 250.7 KB", "AirCrush矢量绘图.zip"], ["音符宽高变换编辑器", "改音符宽度和空气高度。dll 和 ini 在同一个包里。", "ZIP · 115.8 KB", "音符宽高变换编辑器.zip"], ["BPM 线性插值", "按起止时间和 BPM 变化，打出中间的 BPM 行。", "PY · 0.7 KB", "magreteBPM线性插值.py"], ["AI写谱", "AI 写谱的压缩包。", "ZIP · 3450.1 KB", "AI写谱.zip"], ["谱面一键倍速", "把谱面一键改成倍速。", "7Z · 201.3 KB", "谱面一键倍速.7z"], ["曲线 bezier", "贝塞尔曲线脚本。", "LUA · 5.6 KB", "curve_bezier.lua"], ["曲线插值", "插值曲线脚本。", "LUA · 3.2 KB", "curve_interpolated.lua"], ["曲线弯折", "可调弯折的曲线脚本。", "LUA · 3.3 KB", "curve_modified.lua"], ["火箭", "整流罩、箭体和尾翼的火箭脚本。", "LUA · 3.3 KB", "rocket.lua"], ["OBS 极致压缩高帧", "OBS 的高帧压缩配置。", "ZIP · 1.9 KB", "obs - 极致压缩高帧配置文件.zip"], ["MixMeister BPM Analyzer", "用来听歌测 BPM。", "EXE · 859.7 KB", "MixMeister BPM Analyzer v1.0.exe"]]
const sortBtn=$('#sortbtn'), sortLabel=$('#sortlabel'), sortMenu=$('#sortmenu'), sortDirBtn=$('#sortdir'), sortBars=[...document.querySelectorAll('#sortdir svg rect')], reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
const SORT_NAMES={tag:'按标签排序',color:'按颜色排序',size:'按体量排序'}
function syncSortUI(){
 sortLabel.textContent=SORT_NAMES[sortBy]
 for(const b of sortMenu.querySelectorAll('button'))b.setAttribute('aria-selected',String(b.dataset.sort===sortBy))
 const widths=sortAsc?[5.5,10,15]:[15,10,5.5]
 sortBars.forEach((r,i)=>r.setAttribute('width',widths[i]))
 sortDirBtn.setAttribute('aria-label',sortAsc?'当前升序，点击切换为降序':'当前降序，点击切换为升序')
}
function closeSortMenu(){sortMenu.hidden=true;sortBtn.setAttribute('aria-expanded','false')}
function openSortMenu(){sortMenu.hidden=false;sortBtn.setAttribute('aria-expanded','true');(sortMenu.querySelector('[aria-selected="true"]')||sortMenu.querySelector('button'))?.focus()}
sortBtn.onclick=()=>{if(sortMenu.hidden)openSortMenu();else closeSortMenu()}
sortMenu.onclick=e=>{const b=e.target.closest('button[data-sort]');if(!b)return;sortBy=b.dataset.sort;closeSortMenu();syncSortUI();askSort();if(!e.detail)sortBtn.focus()}
sortMenu.onkeydown=e=>{
 const bs=[...sortMenu.querySelectorAll('button')],i=bs.indexOf(document.activeElement)
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:bs.length-1))%bs.length].focus()}
}
document.addEventListener('click',e=>{if(!e.target.closest('#sorter'))closeSortMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sortMenu.hidden){closeSortMenu();sortBtn.focus()}})
function snapshotCards(){
 const m=new Map()
 for(const a of document.querySelectorAll('#list .ticket'))m.set(a.dataset.i,a.getBoundingClientRect())
 return m
}
function flipFrom(before){
 const anims=[]
 if(reduceMotion.matches)return anims
 for(const el of document.querySelectorAll('#list .ticket')){
  const b=before.get(el.dataset.i);if(!b)continue
  const a=el.getBoundingClientRect(),dx=b.left-a.left,dy=b.top-a.top
  if(Math.abs(dx)<.5&&Math.abs(dy)<.5)continue
  anims.push(el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:380,easing:'cubic-bezier(.22,.72,.24,1)'}))
 }
 return anims
}
async function drainSort(){
 if(sorting)return
 sorting=true
 while(sortQueued){
  sortQueued=false
  const before=snapshotCards()
  render('sort')
  const anims=flipFrom(before)
  if(anims.length)await Promise.all(anims.map(a=>a.finished.catch(()=>{})))
  await new Promise(r=>requestAnimationFrame(r))
 }
 sorting=false
}
function askSort(){
 sortQueued=true
 if(!sorting)drainSort()
}
sortDirBtn.onclick=()=>{sortAsc=!sortAsc;syncSortUI();askSort()}
syncSortUI()
pane.addEventListener('scroll',()=>document.body.classList.toggle('pane-scrolled',pane.scrollTop>8),{passive:true})
render()
stageMotion.enter(plugin?'plugins':'shelf')

// Only load the public projection. Never download the submission inbox here.
async function loadApprovedSites(){
 const response=await fetch('https://raw.githubusercontent.com/moortneli4-ops/moortneli4-site/collect-suggestions/catalog.json',{cache:'no-cache'})
 if(!response.ok)throw new Error('收录目录暂不可用')
 const entries=await response.json()
 if(!Array.isArray(entries))return
 const known=new Set(tools.map(t=>new URL(t[3],'https://moortneli4.top/collect/').href))
 const initial=tools.length
 for(const item of entries){
  if(!item||typeof item.url!=='string')continue
  let url
  try{url=new URL(item.url)}catch{continue}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||known.has(url.href))continue
  known.add(url.href)
  const category=cats.indexOf(item.category)
  const name=String(item.name||url.hostname).slice(0,60)
  const desc=String(item.description||'').slice(0,300)
  tools.push([name,desc,url.hostname,url.href])
  kinds.push(category>0?category:2)
  hues.push('r')
  volumes.push(1)
  drawings.push(4)
 }
 if(tools.length!==initial&&!plugin)askSort()
}
loadApprovedSites().catch(()=>console.warn('未能更新投稿目录，保留内置工具。'))
