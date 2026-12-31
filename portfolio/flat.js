(()=>{
 const {acts,notes}=portfolioCatalog(),$=s=>document.querySelector(s);
 const categories=['全部作品','互动网站','动态背景','叙事游戏','制谱工具','桌面应用','艺术装置'];
 const icons=[
 'M1 1h9v9H1zM14 1h9v9h-9zM1 14h9v9H1zM14 14h9v9h-9z',
 'M2 3h20v15H2zM12 18v4m-6 0h12M2 8h20',
 'M2 4h20v16H2zM9 8l7 4-7 4z',
 'M3 19Q0 19 3 9Q4 5 8 6H16Q20 5 21 9Q24 19 21 19L16 15H8ZM5 11h6M8 8v6m8-3h2',
 'M9 18V6L21 3V15M9 18a3 3 0 1 1 0-.1M21 15a3 3 0 1 1 0-.1',
 'M2 3h20v14H2zM12 17v5m-6 0h12M6 8l3 3-3 3m6-1h5',
 'M12 1 22 7 12 13 2 7ZM2 7v10l10 6 10-6V7M12 13v10'];
 const items=acts.flatMap(([, ,works],i)=>works.map(([name,key,description,path])=>{
   const [date,medium,idea]=notes[key],type=i+1;
   const image='img/'+key+(['pet','harnesspop-gpt'].includes(key)?'.png':key==='lung'?'.jpg':'.webp');
   const video={gallery:'riven',duo:'duo',pearl:'pearl',lung:'second-lung'}[key];
   const term=[name,description,medium,idea,categories[type],key,key==='gallery'?'Riven Pilgrimage':''].join(' ').toLowerCase();
   return {name,key,description,path,date,medium,idea,type,image,video,term};
 }));
 const order=['stage','gallery','render','CreationCity','lung','pet','duo','pearl','harnesspop-gpt'];
 const rank=item=>order.includes(item.key)?order.indexOf(item.key):order.length;
 items.sort((a,b)=>rank(a)-rank(b));
 const grid=$('#works'),search=$('input'),modal=$('dialog'),pane=$('main>section');
 let active=0,results=[],at=0;
 const tabs=categories.map((name,i)=>{
   const tab=document.createElement('button');
   tab.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="2.1" d="'+icons[i]+'"/></svg>'+name+'<span></span>';
   tab.onclick=()=>{active=i;render()};
   $('nav').append(tab);return tab
 });
 function render(){
   const words=search.value.trim().toLowerCase().split(/\s+/);
   const hits=items.filter(w=>words.every(t=>w.term.includes(t)));
   tabs.forEach((tab,i)=>{
     tab.classList.toggle('on',i===active);tab.setAttribute('aria-pressed',i===active);
     tab.querySelector('span').textContent=hits.filter(item=>!i||item.type===i).length
   });
   results=hits.filter(item=>!active||item.type===active);
   $('#category').textContent=categories[active];
   $('#num').textContent=results.length+' 件';
   $('#empty').hidden=!!results.length;
   grid.replaceChildren(...results.map((w,i)=>{
     const card=document.createElement('button');
     card.className='work type'+w.type;
     card.setAttribute('aria-label','查看'+w.name);
     card.innerHTML='<span class="still"><img loading="'+(i<6?'eager':'lazy')+'" src="'+w.image+'" alt=""><b>'+categories[w.type]+'</b></span>'+
       '<span class="title">'+w.name+'</span><span class="stub">'+w.medium+'<strong>详情 ›</strong></span>';
     card.onclick=()=>show(i);return card
   }));
   pane.scrollTop=0
 }
 function show(i){
   at=(i+results.length)%results.length;
   const w=results[at],dest=w.path?new URL(w.path,'https://moortneli4.top/').href:'./';
   const action=w.path?(w.path.startsWith('https:')?'GitHub 仓库 ↗':w.path==='/gallery/'?'进入背景展厅 ↗':'查看作品 ↗'):'进入剧场版';
   const media=w.video?'<video playsinline controls preload="none" poster="'+w.image+'" src="'+w.video+'.mp4"></video>':'<img src="'+w.image+'" alt="'+w.name+'">';
   $('#detail').innerHTML='<div class="media">'+media+(w.key==='lung'?'<img src="img/assembly.jpg" alt="装置组装过程">':'')+'</div>'+
     '<article><small>'+categories[w.type]+'　/　'+w.medium+'</small><h2 id="work-title">'+w.name+'</h2><p>'+w.description+'</p><h3>设计说明</h3><p>'+w.idea+'</p>'+
     '<a href="'+dest+'" '+(w.path?'target="_blank" rel="noopener"':'')+'>'+action+'</a></article>';
   $('.turn').hidden=results.length<2;
   $('.turn span').textContent=(at+1)+' / '+results.length;
   if(!modal.open)modal.showModal();
   modal.scrollTop=0
 }
 search.oninput=render;
 search.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&results.length)show(0)};
 $('#empty button').onclick=()=>{search.value='';active=0;render()};
 $('.turn button').onclick=()=>show(at-1);
 $('.turn button:last-child').onclick=()=>show(at+1);
 $('.x').onclick=()=>modal.close();
 modal.onclose=()=>$('#detail').replaceChildren();
 modal.onclick=e=>{if(e.target===modal){
   const b=modal.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()
 }};
 modal.onkeydown=e=>{
   if(e.target.tagName==='VIDEO')return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)&&results.length>1){e.preventDefault();show(at+(e.key==='ArrowLeft'?-1:1))}
 };
 render()
})();
