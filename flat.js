(()=>{
 const $=s=>document.querySelector(s);
 const categories=['全部站点','中二自制','互动剧场','趣味工具','常用链接'];
 const icons=[
 'M1 1h9v9H1zM14 1h9v9h-9zM1 14h9v9H1zM14 14h9v9h-9z',
 'M2 3h20v15H2zM12 18v4m-6 0h12M2 8h20',
 'M2 4h20v16H2zM9 8l7 4-7 4z',
 'M3 19Q0 19 3 9Q4 5 8 6H16Q20 5 21 9Q24 19 21 19L16 15H8ZM5 11h6M8 8v6m8-3h2',
 'M9 18V6L21 3V15M9 18a3 3 0 1 1 0-.1M21 15a3 3 0 1 1 0-.1',
 ];
 const site='https://moortneli4.top/';
 const github='https://github.com/moortneli4-ops/';
 const items=[
  [1,'中二谱面渲染器','render/','render.webp','预览与导出'],
  [2,'特效背景展厅','gallery/','gallery.webp','Riven · 动态背景'],
  [1,'中二相关工具收集站','collect/','collect.webp','工具与插件'],
  [2,'若叶睦 Live2D 剧场','l2d/','l2d.webp','动作与背景'],
  [1,'自制谱 ID 登记','id/','id.webp','制谱登记'],
  [1,'B30 识图查分','b30/','b30.webp','截图识别'],
  [1,'自定义角色裁切','chara/','chara.webp','角色素材'],
  [3,'超合金鲸鱼娘',github+'dsh-superalloy-whale-girl','pet.png','桌面宠物'],
  [3,'HarnessPop',github+'HarnessPop','harnesspop-gpt.png','桌面通知'],
  [1,'个人自制谱下载','chart/'],
  [1,'官谱便捷查询','songs/'],
  [2,'我的哔哩哔哩主页','https://space.bilibili.com/500049877'],
  ...window.webTools.map(t=>[4,t.title,t.href])
 ];
 const grid=$('#works'),input=$('input'),pane=$('main>section');
 let active=0;
 const tabs=categories.map((title,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="2.1" d="'+icons[i]+'"/></svg>'+title+'<span></span>';
  button.onclick=()=>{active=i;render()};
  $('nav').append(button);
  return button
 });
 function render(){
  const tokens=input.value.trim().toLowerCase().split(/\s+/);
  const hits=items.filter(([type,title,path,,text])=>tokens.every(t=>[categories[type],title,path,text].join(' ').toLowerCase().includes(t)));
  tabs.forEach((tab,i)=>{
   tab.classList.toggle('on',i===active);
   tab.setAttribute('aria-pressed',i===active);
   tab.querySelector('span').textContent=hits.filter(([type])=>!i||type===i).length
  });
  const results=hits.filter(([type])=>!active||type===active);
  $('#category').textContent=categories[active];
  $('#num').textContent=results.length+' 项';
  $('#empty').hidden=!!results.length;
  grid.replaceChildren(...results.map(([type,title,path,image,text])=>{
   const a=document.createElement('a');
   a.href=new URL(path,site);a.target='_blank';a.rel='noopener noreferrer';
   a.className='work type'+type+(image?'':' shortcut');
   if(image)a.innerHTML='<span class="still"><img alt="" src="props/img/'+image+'"><b>'+categories[type]+'</b></span>';
   const name=document.createElement('span');
   name.className='title';name.textContent=title;a.append(name);
   const row=document.createElement('span');row.className='stub';
   row.append(text||categories[type],Object.assign(document.createElement('strong'),{textContent:'打开 ↗'}));a.append(row);
   return a
  }));
  pane.scrollTop=0
 }
 input.oninput=render;
 $('#empty button').onclick=()=>{input.value='';active=0;render()};
 render()
})();
