(()=>{
  const ink='#281d30', milk='#fff9e8', gold='#ffcc49';
  const p=(d,c='none',w=2.8)=>`<path d="${d}" fill="${c}" stroke-width="${w}"/>`;
  const dot=(x,y,r,c,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`;
  const star=(x,y,r,c=milk)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1L.31 -.34 1 0 .31 .34 0 1 -.31 .34 -1 0 -.31 -.34Z" stroke-width="0" fill="${c}"/>`;
  const group=(t,s)=>`<g transform="${t}">${s}</g>`;
  const sticker=(d,c)=>p(d,ink,8).replace('<path','<path transform="translate(1 2)"')+p(d,milk,7).replace('<path','<path stroke="#fff9e8"')+p(d,c);
  const ticket=group('rotate(-19 76 50)',
    sticker('M26 26H124V42C113 42 113 57 124 57V74H26V57C37 57 37 42 26 42Z','#df4352')+
    p('M36 32H92V68H36V61Q46 50 36 39Z','#ffd563',1.9)+
    p('M99 28V33M99 38V44M99 49V55M99 60V66M99 70V73M107 35V61M111 35V56','none',2)+
    p('M64 35L69 44 80 46 72 54 73 64 64 59 54 64 56 53 48 46 59 44Z',milk,2.4)+
    star(44,37,5)+star(81,61,4)+p('M105 65H112',milk,3));
  const cab=group('translate(4 0) rotate(8 76 54)',
    sticker('M42 16L86 7 104 14 109 49 120 58 117 81 67 93 37 79 34 57 44 48Z','#d2f6ff')+
    p('M42 16L57 23 89 17 104 14 86 7Z','#6097cd')+
    p('M42 16L57 23 60 55 44 48Z','#d56891')+
    p('M56 23L104 14 109 49 60 55Z','#2a415e')+
    p('M63 27L98 21 101 43 65 49Z','#5edbf5',1.8)+
    p('M73 37L81 25 95 24 76 46 68 47Z','#bbf9ff',0)+
    p('M90 25V38C83 35 80 45 87 43Q94 43 93 31L98 31V28Z',ink,1)+
    p('M34 57L64 70 120 58 109 49 60 55 44 48Z',milk)+
    p('M34 57L64 70 67 93 37 79Z','#5383bb')+
    p('M64 70L120 58 117 81 67 93Z','#665da7')+
    p('M72 75L110 67',gold,4).replace('<path','<path stroke="#ffdf64"')+
    p('M54 58L64 63 106 55','none',3.5)+dot(48,69,4,gold));
  const toolbox=group('rotate(-10 74 55)',
    sticker('M25 42L40 27H56V19Q56 13 63 13H92Q99 13 99 20V27H111L124 40V77L111 87H33L25 77Z','#49a693')+
    p('M64 27V21H91V27Z',milk,1.9)+p('M25 42L40 27H111L124 40 110 50H35Z','#acf0c6')+
    p('M35 50H110V87H35Z','#74ddac')+p('M110 50L124 40V77L110 87Z','#427679')+
    p('M26 57L35 64H110L124 55','none',3)+
    [43,90].map(x=>group('translate('+x+' 0)',p('M0 55H11V70H0Z',gold,2.3)+dot(5.5,60,1,ink))).join('')+
    p('M59 36L75 53C87 50 93 64 85 70L81 63 75 65 76 73Q65 73 65 61L49 45Q42 34 54 33Z',milk,2.7)+dot(53,39,2,'#597678',1.6));
  const radio=group('rotate(8 74 50)',
    sticker('M26 34H40V20Q40 12 49 12H95Q102 12 102 21V34H117Q122 34 122 40V80Q122 86 116 86H26Q20 86 20 79V40Q20 34 26 34Z','#877c94')+
    p('M49 34V21H94V34Z','#d6c4c8',2)+
    p('M23 40H116V79H23Z','#c5b5aa',2)+dot(48,59,17,'#585069')+dot(48,59,11,'#736479',1.6)+dot(48,59,6,'#aaa1ac',1.7)+
    p('M70 45H108V57H70Z','#f5e7c3',2)+p('M76 51V56M82 51V56M89 49V56M96 51V56M102 51V56','none',1.4)+dot(77,68,6,'#ad686b')+dot(99,68,6,'#655870')+
    p('M41 33L47 46 39 51 45 59M90 35L85 41 94 45','none',1.7));
  const mirror=group('rotate(13 76 50)',
    sticker('M62 75C28 55 48 6 79 6C115 6 121 59 87 75V80H98L106 90H45L52 80H62Z','#ef8b89')+
    p('M58 36C65 7 104 10 99 42C97 60 81 67 68 60Q54 54 58 36Z','#9ad6e2',2.2)+
    p('M59 41L82 18Q87 19 92 23L61 54Q58 50 59 41ZM68 59L97 30 98 36 73 61Z','#edfeff',0)+
    p('M52 80H98L106 90H45Z',gold,2.2)+
    [[53,30],[62,17],[78,11],[95,16],[104,28],[105,44],[98,59],[85,69],[68,69],[55,58],[51,44]].map(([x,y])=>dot(x,y,3.25,'#fff3bc',1.2)).join('')+
    p('M41 61Q45 55 66 72Q85 53 89 64L85 83 67 75 43 82Z','#de425c',2.3)+dot(66,72,5,gold));
  const items=[
    ['欢迎光临','#f9b83b',ticket,'点一下舞台上的道具，<br>或翻翻手牌。'],
    ['中二自制相关','#70bfef',cab,'机台渲染谱面，<br>刷卡登记，转盘查谱。'],
    ['实用工具收藏','#72d6ac',toolbox,'在线工具目录、分站索引，<br>还有 B30 识图查分。'],
    ['与睦头尬聊','#afa1b7',radio,'演出已停，舞台只剩残骸。'],
    ['关于我','#f78a80',mirror,'关于站主、B 站主页<br>和站主交流群。'],
    ['创作之城','#16141e','','六位创作者的记忆，<br>藏在创作之城里。']
  ];
  const home=document.querySelector('main[data-home]');
  if(home){
    const whale=`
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
    const folio=group('rotate(-10 75 50)',
      sticker('M23 26H57L64 18H91L98 26H127V81H23Z','#b04b43')+
      p('M23 32H127V50L75 62L23 50Z','#f1b954')+
      p('M67 51H83V67H67Z',milk)+star(75,39,10)+star(108,68,6));
    const projector=`
      <g transform="rotate(-9 74 52)" stroke="#281d30" stroke-width="3">
      <path fill="#fff4d7" stroke="#fff4d7" stroke-width="9" d="M37 40a18 18 0 1 1 33 0h5a18 18 0 1 1 33 0v15l22-10v33l-22-9v11H35V40Z"/>
      <path fill="#ffd272" d="M97 59l33-14v33L97 65Z"/>
      ${[54,91].map(x=>`<circle cx="${x}" cy="30" r="17" fill="#ffe7b8"/>${[0,90,180,270].map(a=>`<circle transform="rotate(${a} ${x} 30)" cx="${x}" cy="21" r="3" fill="#30263b"/>`).join('')}`).join('')}
      <rect x="34" y="43" width="73" height="38" rx="7" fill="#436876"/>
      <path d="M46 55h28m-28 7h28m-28 7h28" stroke="#f9e0bb"/><circle cx="93" cy="62" r="6" fill="#ff8270"/></g>`;
    const about=items[4];
    items.splice(4,2,
      ['特效背景','#91a5cb',projector,'左开关，右换片。<br>点银幕放大。'],
      ['趣味工具','#86cce5',whale,'拍拍鲸鱼娘，<br>试试桌面提醒。'],
      about,
      ['作品集','#171521',folio,'打出这张隐藏卡，<br>前往作品集。']);
  }
  document.querySelector('.deck').innerHTML=items.map(([name,color,art,blurb],i)=>{
    const k=i-2.5;
    return `<div class="card${i===0?' on':''}" style="--paint:${color};--x:${k*11.6}cqw;--y:${-2.32+.22*k*k}cqw;--a:${k*4.8}deg">
      <div class="art"><svg aria-hidden="true" viewBox="0 0 150 100" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">
       ${p('M0 16L78 50 0 39ZM0 89L78 50 34 100H22ZM150 13L78 50 131 0H145ZM150 75L78 50 150 91Z','#fffad961',0)}
       ${star(14,59,9)+star(32,23,5)+star(126,19,7)+star(134,30,4)+star(130,78,8)+art}
      </svg><small>0${i+1}</small>${i===3?'<b class="stamp">停演</b>':''}</div>
      <strong>${name}</strong>${blurb?'<span class="blurb">'+blurb+'</span>':''}</div>`;
  }).join('');
  const city=document.querySelector('.deck .card:last-child');
  city.classList.add('black-ticket');
  if(!home){const poster=new Image();poster.src=window.paperArt.logo;poster.alt='';
  city.querySelector('svg').replaceWith(poster);}
  try{
    const value=Number(localStorage.getItem('cuke'));
    if(Number.isFinite(value))document.querySelector('#coins').textContent=value;
  }catch{}
})();




