window.buildPaperCity=async function({T,group,box,texture,line,mesh,shadow,ring,paint,star}){
 const art={};
 await Promise.all(Object.entries(paperArt).map(async([key,src])=>{
  const img=new Image();img.src=src;await img.decode();art[key]=img
 }));
 const rows=[],board=paint(0xb2845e),ink=paint(0x1a1b2d),foil=paint(0xe0ba82),edge=paint(0xffe6bb);
 function layer(x,y,z,label,action){
  const obj=group(x,y,z);obj.visible=false;obj.name=label;rows.push({obj,label,action});return obj
 }
 function print(p,x,y,z,w,h,map){
  const mat=new T.MeshBasicMaterial({map,alphaTest:.45,side:T.DoubleSide});
  return mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z)
 }
 const back=layer(0,5,-269,'暮色纸景');
 box(back,0,248,0,1350,496,15,board);
 const sky=texture(1800,660,(c,w,h)=>{
  c.drawImage(art.bg,0,0,w,h);c.fillStyle='#27254142';c.fillRect(0,0,w,h);
  const gold=c.createLinearGradient(0,0,w,h);gold.addColorStop(0,'#ffda9f00');gold.addColorStop(.6,'#ffe1b5bd');gold.addColorStop(1,'#f8debb11');
  c.strokeStyle=gold;c.lineWidth=2;c.beginPath();c.ellipse(900,275,1000,147,-.22,0,Math.PI*2);c.stroke()
 });
 print(back,0,248,8,1338,484,sky);
 for(const side of [-1,1]){
  line(back,[side*590,328,-9],[side*590,5,-135],9,board);
  box(back,side*590,4,-68,30,8,160,board)
 }
 // A second folded skyline, standing in front of the painted flat.
 for(let i=0;i<20;i++){
  const x=-607+i*64,h=58+(i*91)%120+(Math.abs(x)>500?98:0);
  const g=group(x,0,47+(i%3)*10,back);
  g.rotation.y=i%2?.2:-.2;
  box(g,0,h/2,0,68,h,6,board);
  print(g,0,h/2,3.3,67,h-1,texture(96,2*h,(c,w,H)=>{
   c.fillStyle=['#424057','#292944','#3d475f'][i%3];c.fillRect(0,0,w,H);
   for(let k=0;k<4;k++)for(let j=0;j<H/34;j++){
    c.fillStyle=(i+j*5+k*3)%7<2?'#e4bc8c':'#555469';c.fillRect(10+21*k,13+j*34,10,16)
   }
  }))
 }
 const people=layer(108,5,0,'记忆中的创作者');people.scale.setScalar(.936);
 box(people,44,6,0,788,12,375,board);
 box(people,44,13,0,785,3,372,ink);
 box(people,44,7,188,785,2,2,foil);
 function cutout(key,x,z,h,yaw){
  const img=art[key],w=img.width+24,H=img.height+24;
  let low=H,high=0;
  const tex=texture(w,H,c=>{
   c.drawImage(img,12,12);const raw=c.getImageData(0,0,w,H).data;
   for(let j=0;j<H;j++)for(let i=0;i<w;i++)if(raw[4*(j*w+i)+3]>140){low=Math.min(j,low);high=Math.max(j,high)}
   c.clearRect(0,0,w,H);
   for(let j=0;j<20;j++)c.drawImage(img,12+8*Math.cos(j*.314),12+8*Math.sin(j*.314));
   c.globalCompositeOperation='source-in';c.fillStyle='#f8dfb9';c.fillRect(0,0,w,H);
   c.globalCompositeOperation='source-over';c.drawImage(img,12,12)
  });
  const root=group(x,17,z,people);root.rotation.y=yaw;
  const s=h/(high-low+16);
  for(let j=0;j<4;j++){
   const o=print(root,0,(high+8-H/2)*s,-j*1.6,w*s,H*s,tex);
   if(j)o.material.color.set(0x94674b)
  }
  box(root,0,1,-9,h*.52,5,38,foil);
  line(root,[0,1,-35],[0,h*.43,-6],4,board);
  shadow(root,0,.2,0,h*.82,86)
 }
 cutout('mo',-213,-106,314,-.05);cutout('lin',-32,-124,373,.02);
 cutout('gu',175,-129,381,-.11);cutout('fu',347,-88,316,-.2);
 cutout('boy',62,1,318,-.09);cutout('ran',-118,117,244,.1);cutout('ye',238,116,253,-.16);
 for(let k=0;k<3;k++)star(people,-220+k*290,12,192,8,edge);
 const logo=layer(-385,316,-19,'创作之城吊牌');
 logo.rotation.x=-.1;logo.scale.setScalar(.9);
 for(const side of [-1,1]){
  line(logo,[side*142,96,0],[side*142,430,0],2.4,foil);
  ring(logo,side*142,93,8,8,2,foil)
 }
 box(logo,0,0,0,408,218,12,board);
 box(logo,0,0,7,402,212,3,ink);
 print(logo,0,0,10,393,204,texture(960,500,(c,w,h)=>{
  c.fillStyle='#171b30';c.fillRect(0,0,w,h);c.strokeStyle='#c6ac82';c.lineWidth=3;c.strokeRect(5,5,w-10,h-10);
  c.drawImage(art.logo,(w-h*art.logo.width/art.logo.height)/2,0,h*art.logo.width/art.logo.height,h)
 }));
 for(const [i,label] of ['进入创作之城','故事背景'].entries()){
  const tab=layer(-343,159-77*i,68+i*22,label,i?'story':'city');
  tab.rotation.y=.11;tab.rotation.x=-.18;
  box(tab,0,0,0,266,66,10,board);
  print(tab,0,0,5.2,263,63,texture(780,184,(c,w,h)=>{
   c.fillStyle=i?'#23263b':'#f3e1c5';c.fillRect(0,0,w,h);
   c.strokeStyle=c.fillStyle=i?'#fbe1b4':'#2c2431';c.lineWidth=3;c.strokeRect(8,8,w-16,h-16);
   c.font='bold 79px SimSun,serif';c.textAlign='center';c.fillText(label,390,120);
   for(const x of [67,713]){c.beginPath();c.moveTo(x,65);c.lineTo(x+12,92);c.lineTo(x,119);c.lineTo(x-12,92);c.fill()}
  }));
  for(const side of [-1,1])box(tab,side*95,-tab.position.y/2,-10,9,tab.position.y,7,board)
 }
 return rows
}

