const marks=['sdvx.png','logo.ico','chunithm-constants.png','logo.ico','pgko.png',null,'penguin.svg','logo.ico','logo.ico']
const drawings=[0,1,2,3,5,6,7,8,9]
const tools=[
['官谱谱面预览','按曲风、难度浏览官谱视频','sdvx.in','https://sdvx.in/chunithm.php'],
['官谱便捷查询','查歌名、等级与 BPM','moortneli4.top/songs','/songs/'],
['CHUNITHM 定数时光机','按版本追溯官谱定数变化','incimathcal.github.io','https://incimathcal.github.io/chunithm-constants/'],
['自制谱 ID 登记','查询占用、登记编号或批量导入','moortneli4.top/id','/id/'],
['自制谱文件库','浏览、下载与分享自制谱源文件','pgko.dev','https://pgko.dev/'],
['Margrete RPC','用 Python 脚本编辑自制谱','mg.foahh.com','https://mg.foahh.com/'],
['企鹅工具箱','谱面格式转换工具 · v2.3.3','EXE　28.5 MB','企鹅工具箱 v2.3.3.exe'],
['自定义角色裁切','制作立绘、横幅与小头像','moortneli4.top/chara','/chara/'],
['玛格丽特插件','Margrete 扩展与创作小工具','11 件插件与工具','#plugins']]
const cats=['全部工具','官谱相关','自制相关','工具类'], kinds=[1,1,1,2,2,2,3,3,3]
const $=s=>document.querySelector(s), q=$('input')
let cat=0,word='',plugin=location.hash==='#plugins'
const glyph=['M3 3h9v9H3z M18 3h9v9h-9z M3 18h9v9H3z M18 18h9v9h-9z','M10 21V6L26 3v16M10 11l16-3M10 21a4 3 0 1 1-8 1 4 3 0 1 1 8-1M26 19a4 3 0 1 1-8 1 4 3 0 1 1 8-1','M5 18L21 2l7 7-16 16-10 3zM17 6l7 7M5 18l7 7','M3 4l6 6 4-4-4-4Q22 1 18 13l10 10-5 5-11-11Q1 19 3 4z']
function render(reason){
 const empty=!!$('.zero')
 $('nav').innerHTML=plugin?'<button class="on" data-tab="back">◀ 回到架子</button>':cats.map((c,i)=>'<button data-tab="'+i+'" class="'+(cat===i?'on':'')+'"><svg viewBox="0 0 30 30"><path d="'+glyph[i]+'"/></svg>'+c+' <span>'+(i?kinds.filter(k=>k===i).length:tools.length)+'</span></button>').join('')
 $('h2').textContent=plugin?'玛格丽特插件':cats[cat]
 const query=q.value.trim().toLowerCase()
 $('#clear').hidden=!(cat&&!plugin)&&!query
 $('#list').classList.toggle('plugins',plugin)
 let n=0
 $('#list').innerHTML=(plugin?plugins:tools).map(([name,desc,host,path],i)=>{
 if(!plugin&&cat&&cat!==kinds[i])return ''
 if(![name,desc,host,plugin?'插件':cats[kinds[i]]].join(' ').toLowerCase().includes(query))return ''
 n++
 const download=plugin||path.endsWith('.exe'), out=path.startsWith('http'), act=download?'下载':out?'外站':path==='#plugins'?'查看':'打开'
 const url=download?'https://moortneli4.top/collect/files/'+encodeURIComponent(path):path.startsWith('/')?'https://moortneli4.top'+path:path
 return '<a class="ticket t'+(plugin?3:kinds[i])+'" href="'+url+'" '+(out?'target="_blank" rel="noopener"':download?'download="'+path+'"':'')+'><div class="slip"><small>'+host+'</small><b>'+act+' <i>'+(download?'↓':out?'↗':'›')+'</i></b></div><div class="face"><div class="prop">'+(plugin?stamp([8,3,2,6,0,1,1,1,9,0,4][i]):marks[i]?'<img class="original" src="marks/'+marks[i]+'" alt="">'+(marks[i]==='logo.ico'?stamp(drawings[i]):''):stamp(drawings[i]))+'</div><div class="copy"><h3>'+name+'</h3><p>'+desc+'</p></div></div></a>'
 }).join('')||'<div class="zero">一根瓜也没找到。<button>清空搜索</button></div>'
 $('#num').textContent=n+' 件'
 document.body.classList.toggle('plugin',plugin)
 if(!reason||reason==='tab'||empty!==!n)puppet.change(!n?'empty':plugin?'plugins':['all','songs','custom','tools'][cat],!!reason)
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
 $('nav .on').focus({preventScroll:true})
}
$('#clear').onclick=()=>{if(!plugin)cat=0;q.value='';render('tab');q.focus({preventScroll:true})}
$('#list').onclick=e=>{
 if(e.target.matches('.zero button'))$('#clear').click()
 if(e.target.closest('[href="#plugins"]'))shelfY=scrollY
}
onhashchange=()=>{
 const next=location.hash==='#plugins'
 if(next===plugin)return
 plugin=next
 if(plugin){word=q.value;q.value=''}else q.value=word
 render()
 scrollTo(0,plugin?0:shelfY)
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
render()
stageMotion.enter(plugin?'plugins':'shelf')
