// Traces in the local 700 x 864 stage. Each pose has its own shoe contours.
const puppet=(()=>{
 const doll=document.querySelector('.doll')
 const bubble=doll.querySelector('.bubble')
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const hatA='M112 181Q103 172 112 159Q75 144 116 86Q151 28 228 22Q307 8 414 27Q462 34 487 93Q492 108 473 129Q484 140 476 151Q503 184 509 256'
 const outlineA=hatA+'Q541 261 568 293Q578 309 572 334Q582 338 575 352L562 393Q551 422 518 448Q520 493 498 525Q530 551 514 571Q505 591 473 627L491 669C566 705 546 773 488 796C441 814 399 777 405 713L369 656Q333 654 302 664L294 728C323 801 299 837 247 838C177 843 158 794 198 725L191 640L188 637Q176 643 179 621L156 614L142 593L155 572L141 550Q117 597 119 526Q90 527 77 501Q69 478 86 452Q61 430 76 417Q88 411 116 437L116 399Q91 373 102 336L98 228Q40 291 50 365Q47 380 43 365Q9 277 112 181Z'
 const hatB='M172 157Q156 155 166 137Q143 111 169 71Q204 5 314 16L457 33Q528 45 553 109Q568 134 538 151Q544 163 536 173Q566 222 550 369'
 const outlineB=hatB+'Q552 399 652 426Q663 430 621 432Q650 452 652 481L628 469Q636 512 617 475L573 455Q612 510 598 531L555 506Q549 556 524 549L502 572L518 599L469 632L466 722C494 795 468 835 410 837C350 840 313 793 365 723L351 661L305 657L297 716C321 783 299 827 242 825C169 828 151 778 201 708L195 625L175 603L155 615Q155 560 183 532L165 535L171 499Q110 478 96 402L96 365Q97 328 132 311L144 201Q72 265 73 322Q65 358 63 303Q58 229 172 157Z'
 const headA=hatA+'L488 263L500 303Q507 390 437 428L450 398Q384 460 269 445Q215 447 175 424L182 458Q127 420 109 339L101 223Q52 270 48 363Q10 275 112 181Z'
 const headB=hatB+'Q529 403 433 439L444 415Q321 467 201 412L171 337L134 305L145 198Q87 230 63 316Q58 229 172 157Z'
 const shape=(id,path,src)=>'<defs><clipPath id="cut-'+id+'"><path d="'+path+'"/></clipPath></defs><g class="'+id+'"><g clip-path="url(#cut-'+id+')"><image href="'+src+'.png" x="-250" y="0" width="1152" height="864"/></g></g>'
 const pose=(a)=>{
  const src=a?'mu':'look',key=a?'A':'B'
  const foot='M376 672Q411 633 466 636L491 669C566 705 546 773 488 796C441 814 399 777 405 713Z'
  const hand='M199 518Q113 554 78 501Q69 478 86 452Q61 430 76 417Q88 411 116 437Q174 431 199 518Z'
  const front=a?'M489 266Q491 241 532 262Q581 282 572 333L566 357Q520 361 500 334L502 284Z':'M95 389Q92 323 141 313L154 328L176 360Q159 408 106 408Z'
  const base=a?'M0 400L102 400L162 374L460 382L495 325L550 327L592 318L700 320V660H485L425 641L378 675L400 850H0Z':'M0 392L115 358L177 361L210 391L461 388L515 324L540 324L561 390L700 390V864H0Z'
  const outline='<defs><clipPath id="base'+key+'"><path d="'+base+'"/></clipPath><filter id="sticker'+key+'" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="10" result="rim"/><feGaussianBlur in="rim" stdDeviation="5"/><feComponentTransfer result="soft"><feFuncA type="linear" slope="5" intercept="-1.95"/></feComponentTransfer><feFlood flood-color="white" result="white"/><feComposite in="white" in2="soft" operator="in" result="border"/><feMerge><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
  return '<svg class="pose pose'+key+'" viewBox="0 0 700 864" aria-hidden="true">'+outline+'<g filter="url(#sticker'+key+')"><g clip-path="url(#base'+key+')">'+
    shape('body'+key,a?outlineA:outlineB,src)+'</g>'+
    (a?shape('shoe',foot,src)+shape('hand',hand,src):'')+
    shape('head'+key,a?headA:headB,src)+shape('grip'+key,front,src)+'</g>'+
    '<path class="glint" d="M-27 0L-6 -5 0 -35 6 -5 27 0 6 6 0 34 -6 6Z" fill="white" stroke="#f5ee9b" stroke-width="3"/></svg>'
 }
 doll.querySelectorAll('img').forEach(x=>x.remove())
 doll.insertAdjacentHTML('beforeend','<span class="actor"><span class="bounce">'+pose(true)+pose(false)+'</span></span>')
 const lines={
  all:['谱呢？','睦前正常。','本睦已读。','祥，开工了。','别卷了，吃瓜。','谱师也要睡觉。','今天我值班。','喂？这里是睦。','大祥老师查岗。','七弦，四只手？','又要演春日影？','睦头人，别动。','Ave 睦吉卡。','莫提斯代班中。','这是能播的谱？'],
  songs:['春日影，几级？','定数又涨了？','这首我会弹。','祥，BPM 多少？','官谱也这么写？','别问，问就是紫。','查谱，不查我。'],
  custom:['谱师，交稿。','ID 留给小睦。','祥，别改谱了。','我没写过这段。','这段谁接得住？','谱是莫提斯写的。','七弦写出八押。','写谱，开心过吗？','祥，谱别解散。'],
  tools:['睦有工具。','把我裁小点。','墨镜别裁掉。','企鹅也会转谱？','祥，我来修。','裁头像，留刘海。'],
  resource:['曲绘、立绘、CG，都在这。','图源归档，慢慢挑。','原图，收下了。','手册翻到第几页？','手台说明书，别弄丢了。'],
  score:['查分，不查我。','B50 算好了吗？','定数，拟合一下。','分数高，不代表会打。','今日最佳，结算。','这分，保熟吗？'],
  private:['私服，连接中。','RinNET 还是 MuNET？','车卡、打歌、传数据。','Aime 卡绑定了吗？','这边是私服，不是官服。','Rating 又涨了？'],
  wiki:['百科，查一下。','这个定数准吗？','攻略……谁写啊。','角色、地图，全都有记。','今日推荐：ジングルベル。'],
  story:['剧情，看一章。','这章的翻译呢？','人物故事，慢慢读。','设定集一样的。','十周年纪念篇……'],
  plugins:['插件，启动。','谁动了我的轴？','给吉他装个挂。','一键倍速？住手。','曲线比我会扭。','插件也要排练。','莫提斯.dll？'],
  empty:['睦有结果。','谱离家出走了。','祥，搜不到。','这里没有春日影。','那首被我吃了。','睦前查无此谱。','瓜田里也没有。'],
  cuke:['那是我的瓜！','送瓜，不送分。','旋转睦瓜！','别切，我还要种。','瓜也要打歌？','一押一根瓜。','黄瓜不是拨片。','祥，留一口。'],
  mortis:['小睦睡了。','我叫莫提斯！','吉他？我不会。','祥子，你来弹。','我只负责演。','小睦才会弹啊！','我不怕死，怕掉分。','这次换我上。','小睦，救一下。','谁把吉他给我了？']
 }
 const decks={},recent=[]
 let scene='all',idleTimer,poseTimer,step=0
 const actor=doll.querySelector('.bounce')
 function say(key){
  if(!decks[key]?.length)decks[key]=lines[key].filter(x=>!recent.includes(x))
  const bag=decks[key]
  const line=bag.splice(Math.floor(Math.random()*bag.length),1)[0]
  recent.push(line)
  if(recent.length>4)recent.shift()
  bubble.textContent=line
  bubble.classList.toggle('long',line.length>6)
  bubble.getAnimations().forEach(a=>a.cancel())
  if(!quiet.matches)bubble.animate([{scale:'.76',rotate:'-4deg'},{scale:'1.12',rotate:'8deg'},{scale:'1',rotate:'6deg'}],235)
 }
 function poseSwap(ms){
  clearTimeout(poseTimer)
  doll.classList.toggle('respond',scene==='empty'||(!quiet.matches&&ms>0))
  if(ms&&!quiet.matches)poseTimer=setTimeout(()=>doll.classList.toggle('respond',scene==='empty'),ms)
 }
 function dance(type){
  actor.className='bounce'
  if(quiet.matches)return
  void actor.offsetWidth
  actor.classList.add(type)
 }
 function schedule(){
  clearTimeout(idleTimer)
  if(quiet.matches||document.hidden)return
  idleTimer=setTimeout(()=>{
   if(!document.querySelector('dialog[open]')&&doll.getBoundingClientRect().top<innerHeight){
    const move=['kick','check','groove','kick','peek','groove'][step++%6]
    dance(move)
    if(move==='check'||move==='peek')poseSwap(730)
    if(step%3===2)say(move==='check'&&scene!=='empty'?'mortis':scene)
   }
   schedule()
  },2400+Math.random()*1100)
 }
 function change(key,animate=true){
  if(key!=='cuke')scene=key
  say(key)
  poseSwap(animate?650:0)
  if(animate)dance(key==='cuke'?'spin':'check')
  schedule()
 }
 function reset(){
  poseSwap(0)
  actor.className='bounce'
  schedule()
 }
 quiet.addEventListener('change',reset)
 document.addEventListener('visibilitychange',reset)
 doll.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'&&!quiet.matches){dance('peek');poseSwap(720);schedule()}
 })
 return {change,reset}
})()
