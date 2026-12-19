const stageMotion=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const frame=1001/30
 const get=s=>document.querySelector(s)
 const live=new Map()
 const px=(x,y=0)=>x+'px '+y+'px'
 function stop(el){
  const previous=live.get(el)
  if(previous){live.delete(el);previous.cancel()}
 }
 function play(el,keys,duration,easing='linear'){
  if(!el)return
  stop(el)
  if(reduced.matches)return
  const a=el.animate(keys,{duration,easing})
  live.set(el,a)
  a.onfinish=a.oncancel=()=>{if(live.get(el)===a)live.delete(el)}
  return a
 }
 function track(el,frames,values){
  const end=frames.at(-1)
  play(el,values.map(([x,y],i)=>({offset:frames[i]/end,translate:px(x,y)})),end*frame)
 }
 function travel(el,frames,positions,k=1){
  track(el,frames,positions.map(x=>[k*x,0]))
 }
 function reset(){
  for(const el of live.keys())if(!el.closest('dialog'))stop(el)
  document.querySelectorAll('.pop-slice').forEach(el=>el.remove())
 }
 function enter(kind){
  reset()
  puppet.reset()
  const narrow=innerWidth<=720
  const k=narrow ? .25 : Math.min(1,innerWidth/1280)
  if(kind==='plugins'){
   travel(get('nav'),[0,2,3,4,5,6],[-38,1,8,5,1,0],k)
   travel(get('#list'),[0,1,2,3,4,5,6,7],[73,73,-3,-15,-10,-2,0,0],k)
   document.querySelectorAll('.plugins .ticket').forEach(el=>play(el,[.85,.85,1.04,1.07,1.07,1.04,1.02,1].map(scale=>({scale:String(scale)})),7*frame))
   return
  }
  if(kind==='return'){
   travel(get('.caption'),[0,4,8],[-34,3,0],k)
   travel(get('#list'),[0,5,9],[60,-3,0],k)
   return
  }
  travel(get('nav'),[0,2,3,5,8,12],[-144,-100,-39,-2,5,0],k)
  travel(get('section'),[0,2,3,5,8,10,12],[180,115,24,-3,-13,-6,0],k)
  const slips=[[0,-56,-18],[2,-36,-12],[3,-19,-7],[5,-10,-4],[6,-8,-3],[8,-4,-1.3],[10,-1,0],[12,0,0]]
  document.querySelectorAll('.ticket .slip').forEach(el=>{
   // Keep the underlay inside the front ticket at the start.
   const ratio=Math.min(1,el.clientWidth*.055/56)
   track(el,slips.map(v=>v[0]),slips.map(([,x])=>[x*ratio,0]))
  })
  play(get('.heading'),[{translate:px(0,-62)},{translate:px(0,5),offset:.65},{translate:px(0)}],350,'ease-out')
  play(get('.doll'),[{translate:px(-95,24),opacity:0},{translate:px(6,-6),opacity:1,offset:.72},{translate:px(0)}],445,'ease-out')
 }
 function filter(kind,changed){
  if(kind==='tab'){
   travel(get('#list'),[0,5,9],[innerWidth>720?46:22,-2,0])
   travel(get('.caption'),[0,4,7],[innerWidth>720?24:12,-1,0])
   const el=get('nav .on')
   if(innerWidth>720)travel(el,[0,2,4,6],[-18,6,-1,0])
   else play(el,[{scale:'.92'},{scale:'1.06'},{scale:'1'}],175)
  }
  if(kind==='tab'||changed)play(get('#num'),[{scale:'.87'},{scale:'1.12'},{scale:'1'}],185)
 }
 function squash(button){
  puppet.change('cuke')
  if(reduced.matches)return
  play(button,[{scale:'1'},{scale:'1.15 .67',offset:.27},{scale:'.93 1.14',offset:.59},{scale:'1'}],320)
  const r=button.getBoundingClientRect()
  document.querySelectorAll('.pop-slice').forEach(el=>el.remove())
  for(let i=0;i<5;i++){
   const img=document.createElement('img')
   img.src='slice.svg';img.alt='';img.className='pop-slice'
   img.style.left=(r.left+r.width/2-13)+'px';img.style.top=(r.top+r.height/2-13)+'px'
   document.body.append(img)
   const x=(i-2)*36, y=45+35*Math.cos(i*2)
   const a=play(img,[{scale:'.4',translate:px(0)},{scale:'1',translate:px(x*.7,-24+y*.27),offset:.44},{scale:'.6',rotate:(120*i)+'deg',opacity:0,translate:px(x,y)}],435)
   for(const evt of ['finish','cancel'])a.addEventListener(evt,()=>img.remove())
  }
 }
 function show(d){
  if(d.open)return
  d.showModal()
  play(d,[{opacity:.2,scale:'.85',translate:px(0,18)},{opacity:1,scale:'1.04',translate:px(0,-3),offset:.64},{scale:'1',translate:px(0)}],220)
 }
 function close(d){
  if(!d.open||d.classList.contains('closing'))return
  const finish=()=>{d.classList.remove('closing');d.close()}
  d.classList.add('closing')
  const a=play(d,[{opacity:1,scale:'1'},{opacity:0,scale:'.94'}],110)
  if(a)for(const evt of ['finish','cancel'])a.addEventListener(evt,finish)
  else finish()
 }
 reduced.addEventListener('change',()=>{reset();stop(get('dialog'));get('.doll').classList.toggle('respond',!!get('.zero'))})
 return {enter,filter,squash,show,close}
})()
