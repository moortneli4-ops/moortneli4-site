// Every root is a scenery truck. Its horizontal position stays in stage coordinates.
window.buildActs=({T,scene,group,box,ball,cyl,tube,line,ring,star,mesh,paint,flat,shadow,texture})=>{
 const PI=Math.PI,ink=paint(0x1a1420),pine=paint(0x1c4541),jade=paint(0x477666),red=paint(0x791d33),wood=paint(0x66362d),rose=paint(0x9b4553),cream=paint(0xead8b7),gold=paint(0xb99565,38),copper=paint(0x92624a),lit=flat(0xffecbe),mint=flat(0xb6efd6);
 const acts=[null,[],[],[],[],[]];
 function truck(i,x,z,rot,w,d,action,label,perch){
  const obj=group(x,5,z,scene);obj.rotation.y=rot;obj.name=label;obj.visible=false;
  shadow(obj,0,.6,0,w*1.45,d*1.7);
  acts[i].push({obj,label,action,...(perch?{perch}:{})});
  return obj
 }
 function disk(g,x,y,z,r,d,m,n=36){const o=cyl(g,x,y,z,r,d,m,r,n);o.rotation.x=PI/2;return o}
 function badge(g,word,x,y,z,w,h,bg='#f9e5be',fg='#432033'){
  const map=texture(512,Math.round(512*h/w),(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(9,9,W-18,H-18);
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
   c.font='900 '+Math.floor(H*.62)+'px "Microsoft YaHei",sans-serif';c.fillText(word,W/2,H*.53,W*.86)
  });
  return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 }
 function desk(g,w,d,h,m=wood){
  for(const x of [-w/2+17,w/2-17])for(const z of [-d/2+14,d/2-14]){
   cyl(g,x,(h-8)/2,z,10,h-8,m,6,10);cyl(g,x,9,z,8,11,copper,8,10);ball(g,x,h-34,z,12,m)
  }
  box(g,0,h-22,0,w-25,22,d-12,m);box(g,0,h-11,0,w-3,4,d-2,gold);box(g,0,h-5,0,w,10,d,m);
  for(const x of [-w*.22,w*.22])ball(g,x,h-23,d/2-4,4,gold);
 }
 function trunk(g,w,h,d,m,label){
  const front=d/2;
  box(g,0,h/2,0,w,h,d,m);
  for(const y of [4,h*.69,h-4])box(g,0,y,0,w+4,7,d+4,ink);
  for(const side of [-1,1]){
   const x=side*w*.32;
   box(g,x,h/2,front+3,14,h,6,copper);box(g,x,h-1,0,14,3,d,copper);
   box(g,x,h*.68,front+7,20,25,5,gold);ball(g,x,h*.68,front+11,4,ink);
   for(const y of [10,h-10])box(g,side*(w/2-8),y,front,20,19,8,gold)
  }
  if(label!=='工具收集站')tube(g,[[-26,h*.76,front+3],[-20,h*.85,front+14],[20,h*.85,front+14],[26,h*.76,front+3]],5,ink);
  badge(g,label,0,h*.36,front+1,w*.52,Math.min(36,h*.4))
 }
 function book(g,x,y,z,w,h,d,m){
  const b=group(x,y,z,g);
  box(b,0,h*.5,0,w,h,d,m);box(b,0,h*.5,d/2,w-5,h*.88,1,cream);
  for(const f of [.12,.88])box(b,w/2,h/2,d*(f-.5),2,h+1,5,gold);
  return b
 }
 // II • rhythm cabinet
 {
  const a=truck(1,-176,-36,.15,300,195,'render','中二谱面渲染器');
  acts[1][0].focus={action:'songs',obj:a};
  box(a,0,9,0,296,18,196,ink);box(a,0,69,-23,247,106,133,pine);
  box(a,0,74,47,224,80,7,ink);badge(a,'中二谱面渲染器',0,86,53,144,32);
  badge(a,'预览与导出',0,53,53,144,31,'#21463f','#fff1d2');
  box(a,0,119,15,274,11,166,copper);box(a,0,129,15,278,11,168,ink);
  box(a,0,210,-48,257,159,54,ink);
  function score(c,w,h,beat=0){return window.drawScore(c,w,h,beat)}
  const screen=texture(640,360,score);screen.generateMipmaps=false;screen.minFilter=T.LinearFilter;
  const pads=[],beacons=[],warm=new T.Color(0xffcc65),tap=new T.Color(0xff457a),air=new T.Color(0x82ffbc);
  a.userData.play=beat=>{
   const {lights,lift}=score(screen.image.getContext('2d'),640,360,beat);screen.needsUpdate=true;
   pads.forEach((pad,i)=>{
    pad.material.color.copy(warm).lerp(lift>=0&&lift<.18?air:tap,lights[i])
   });
   beacons.forEach((lamp,i)=>{
    const wave=Math.max(0,1-Math.abs(lift*6-i%6)*.63);
    lamp.material.color.copy(air).multiplyScalar(.38+wave*1.7)
   })
  };
  box(a,0,213,-19,246,141,5,gold);
  box(a,0,213,-16,242,138,4,ink);
  const display=mesh(a,new T.PlaneGeometry(236,132.75),new T.MeshBasicMaterial({map:screen}),0,213,-13);
  // One uninterrupted glass slider. Only the light cells below it change.
  box(a,0,135,49,247,4,91,copper);
  box(a,0,137,49,239,3,85,ink);
  for(let i=0;i<16;i++){
   pads.push(box(a,(i-7.5)*14.5,139,49,14.23,1.5,79,flat(0xffcc65)));
   for(const z of [7,91])box(a,(i-7.5)*14.5,139,z,12.5,1,2.2,i%4===0?mint:lit)
  }
  for(const z of [11,86])box(a,0,140,z,232,.5,1.5,lit);
  for(const x of [-58,0,58])box(a,x,140,49,1.25,.4,79,ink);
  box(a,0,130,100,234,6,5,red);box(a,0,134,102,230,1.6,2,gold);
  for(let k of [-1,1]){
   box(a,k*134,208,-33,19,176,56,red);box(a,k*134,212,-4,5,141,4,gold);
   for(let y of [53,86])disk(a,k*92,y,52,13,6,gold)
  }
  box(a,0,293,-34,286,22,82,copper);box(a,0,294,10,265,11,6,lit);
  // Wing sensors, brass loudspeaker grilles and a raised marquee.
  for(const side of [-1,1]){
   // Opposed AIR rails rise toward the player, clear of the monitor.
   const wing=group(side*134,136,49,a);wing.rotation.x=.255;
   box(a,side*134,136,47,28,14,99,pine);
   box(wing,0,68,0,22,143,40,red);
   box(wing,0,70,19,24,141,7,gold);
   box(wing,0,70,23,20,137,4,ink);
   box(wing,-side*11,70,0,3,126,25,ink);
   box(wing,side*11,70,0,3,126,24,pine);
   box(wing,0,140,0,24,7,45,gold);
   for(let j=0;j<6;j++){
    const y=15+21*j;
    beacons.push(box(wing,0,y,26,11,16,2,mint.clone()));
    const eye=disk(wing,-side*13,y,0,4,2,mint);eye.rotation.set(0,0,PI/2)
   }
   badge(wing,'AIR',0,132,26,19,9,'#211927','#b6efd6');
   for(let y of [53,86]){
    disk(a,side*92,y,56,10,4,ink);
    disk(a,side*92,y,59,5,3,copper)
   }
   for(let k=0;k<4;k++)ball(a,side*(92+k*13),294,16,3,mint);
   line(a,[side*102,298,-32],[side*85,326,-29],4,gold);
   star(a,side*89,318,-24,14,gold)
  }
  box(a,0,317,-33,164,35,10,gold);badge(a,'RHYTHM',0,317,-27,158,30,'#311732','#ffe2a0');
  box(a,0,20,77,288,5,38,copper);box(a,0,24,80,275,3,30,red);
  const t=truck(1,370,128,-.24,226,141,'chart','个人自制谱');
  const c=truck(1,56,193,-.1,256,125,'collect','中二相关工具收集站');
  if(document.querySelector('main[data-home]')){
   // An oak record bin under the jukebox and a bank of sliding tool drawers.
   box(t,0,60,-12,224,120,115,wood);
   box(t,0,65,46,208,109,6,ink);
   for(const side of [-1,1]){
    box(t,side*108,64,0,13,128,144,red);
    box(t,side*108,64,73,9,125,4,gold);
   }
   const sleeves=[];
   for(let i=0;i<9;i++){
    const g=group(-85+i*21,13,62,t);sleeves.push(g);
    g.rotation.z=i<4?.055:-.04;
    box(g,0,47,0,17,92,29,[red,jade,cream,pine,rose][i%5]);
    for(const y of [20,83])box(g,0,y,15,16,4,2,gold);
    box(g,0,64,15,8,23,2,cream)
   }
   box(t,0,123,0,234,9,145,ink);box(t,0,115,0,229,5,140,gold);
   box(t,0,25,76,224,48,12,red);
   badge(t,'个人自制谱',0,27,84,159,36);
   t.userData.hover=v=>sleeves.forEach((g,i)=>g.position.z=62+v*(i===4?34:i===3||i===5?14:0));
   box(c,0,54,-8,256,105,110,ink);
   const drawers=[];
   for(let row=0;row<2;row++)for(const side of [-1,1]){
    const g=group(side*62,28+row*49,49,c);drawers.push(g);
    box(g,0,0,0,119,44,36,pine);
    box(g,0,0,19,109,35,3,jade);
    for(const x of [-22,22])disk(g,x,0,24,5,9,gold);
    box(g,0,0,29,51,6,6,gold);
    if(row)badge(g,side===-1?'中二相关':'工具收集站',0,0,32,111,32,'#2c1d29','#ffe2ab')
   }
   c.userData.hover=v=>drawers[1].position.z=49+v*31;
   box(c,0,104,0,264,12,132,copper);box(c,0,111,0,268,5,136,ink);
   // A woven dance floor with luminous inlays instead of additional dynamic lights.
   const floor=group(0,0,0);floor.visible=false;
   acts[1].push({obj:floor,track:'floor'});
   const carpet=texture(1024,512,(ctx,w,h)=>{
    ctx.fillStyle='#251830';ctx.fillRect(0,0,w,h);
    for(let i=0;i<18;i++){
     ctx.beginPath();ctx.moveTo(w/2,0);ctx.lineTo(i*110-425,h);ctx.strokeStyle='#50304b';ctx.lineWidth=3;ctx.stroke()
    }
    for(let i=0;i<5;i++){
     ctx.lineWidth=i===1?5:2;ctx.strokeStyle=['#95522f','#ffcf80','#744841','#5be9d3','#e27694'][i];
     ctx.strokeRect(6+i*7,6+i*7,w-12-i*14,h-12-i*14)
    }
    for(const x of [66,958])for(let y=67;y<490;y+=68){
     ctx.strokeStyle=y%3?'#ef869c':'#6fe7cd';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x-18,y);ctx.lineTo(x,y-16);ctx.lineTo(x+18,y);ctx.stroke()
    }
   });
   mesh(floor,new T.PlaneGeometry(1120,618),new T.MeshBasicMaterial({map:carpet}),0,3,40).rotation.x=-PI/2;
   for(const side of [-1,1]){
    const tower=group(side*452,0,-191,floor);tower.rotation.y=-side*.27;
    box(tower,0,154,0,79,308,44,wood);
    box(tower,0,158,24,67,298,7,pine);
    for(const x of [-38,38])box(tower,x,156,24,6,300,8,gold);
    ring(tower,0,269,33,23,3,gold);star(tower,0,269,35,14,lit);
    for(let j=0;j<6;j++)for(const dir of [-1,1])
      box(tower,dir*12,52+j*32,32,29,7,5,j%2?mint:flat(0xff887f)).rotation.z=-dir*.51;
    box(tower,0,15,0,110,28,72,ink);box(tower,0,310,0,94,8,56,gold)
   }
   tube(floor,[[-240,8,-86],[-380,8,-10],[-392,9,94],[-296,8,156],[-221,9,104],[-120,8,119]],5,ink);
   const strip=group(-164,14,120,floor);strip.rotation.y=-.44;
   box(strip,0,0,0,99,17,31,cream);
   for(const x of [-33,-9,15])cyl(strip,x,10,0,9,4,ink);
   box(strip,36,10,0,11,3,15,flat(0xff6946));
   a.userData.hover=v=>display.material.color.setScalar(1+v*.7);
   a.userData.screen=screen;
   // Rounded enamel housings with a brass lip, facing the audience.
   function shell(parent,x,y,z,w,h,d,r,material){
    const s=new T.Shape(),a=w/2,b=h/2;
    s.moveTo(-a+r,-b);
    s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    return mesh(parent,new T.ExtrudeGeometry(s,{depth:d,curveSegments:5,bevelSize:1,bevelThickness:1,bevelSegments:2}),material,x,y,z-d/2)
   }
   function device(base,y,key,title){
    const {x,z}=base.position;
    const g=truck(1,x,z,base.rotation.y,170,82,key,title);
    acts[1].at(-1).focus={action:'collect',obj:g};
    g.position.y+=y;
    for(const side of [-1,1])box(g,side*62,5,0,26,10,65,ink);
    return g
   }
   const jukebox=device(t,127,'songs','官谱查询');
   shell(jukebox,0,56,-7,186,97,85,23,pine);
   shell(jukebox,0,56,35,180,91,6,21,gold);
   shell(jukebox,0,56,40,173,84,6,19,ink);
   shell(jukebox,-26,56,44,109,69,4,14,jade);
   shell(jukebox,-26,56,47,102,62,3,11,flat(0x103334));
   badge(jukebox,'官谱查询',-26,46,50,94,32,'#103334','#bcffdc');
   [6,13,8,18,12,5,10,16,8,12,5,9,16,7].forEach((h,i)=>box(jukebox,-65+i*6,66+h/2,50,4,h,2,i%4?mint:lit));
   disk(jukebox,55,64,45,25,6,copper);
   disk(jukebox,55,64,52,21,10,gold);
   disk(jukebox,55,64,58,16,4,red);
   const dial=group(55,64,61,jukebox);
   line(dial,[0,6,0],[5,14,0],2,lit);
   jukebox.userData.dial=dial;
   jukebox.userData.hover=v=>dial.rotation.z=-.74*v;
   for(let i=0;i<3;i++)shell(jukebox,40+15*i,31,47,10,6,5,2,i===1?mint:cream);
   const reader=device(c,110,'id','自制谱 ID 登记');
   shell(reader,-9,31,0,182,46,89,13,red);
   shell(reader,-9,31,44,177,41,4,12,gold);
   shell(reader,-9,31,48,172,36,4,10,ink);
   badge(reader,'ID 登记',-15,31,53,100,32,'#231827','#ffe2a1');
   for(const x of [-80,56])disk(reader,x,31,52,5,3,mint);
   shell(reader,-25,56,-4,126,12,35,6,copper);
   box(reader,-25,62,-4,110,3,12,ink);
   box(reader,-25,63,5,104,2,3,mint);
   const pass=group(-26,60,-4,reader);pass.rotation.set(-.32,0,.105);
   reader.userData.pass=pass;
   reader.userData.hover=v=>pass.position.set(-26,60+v*11,-4-3*v);
   shell(pass,0,25,0,94,59,3,6,cream);
   shell(pass,0,46,2,90,11,1,4,rose);
   disk(pass,-25,21,3,15,2,pine);
   star(pass,-25,21,5,10,lit);
   for(let i=0;i<3;i++)box(pass,10+i*3,13+i*8,4,26+i*6,4,2,i===2?red:ink);
   cyl(reader,55,56,10,14,6,ink);
   cyl(reader,55,61,10,10,6,mint);
  }else{
  trunk(t,226,127,141,red,'个人自制谱');
  trunk(c,256,110,125,pine,'工具收集站');
  const folder=group(0,114,0,c);folder.rotation.y=.12;
  for(let i=0;i<4;i++){
   const book=group(0,4+i*7,0,folder);book.rotation.y=.06*i;
   box(book,0,0,0,93,6,74,cream);box(book,0,3,0,96,2,77,i%2?red:pine);
   box(book,-46,0,0,5,7,76,i%2?red:pine)
  }
  for(let i=0;i<4;i++)line(folder,[-18,30,i*6-9],[24,30,i*6-9],.8,gold);
  c.userData.folder=folder;
  }
  const seatX=document.querySelector('main[data-home]')?201:153;
  const seat=truck(1,seatX,-119,-.07,285,199,'host','和小睦打招呼',[seatX,91,-119]);
  for(const [y,r,h,m] of [[7,139,14,ink],[17,137,6,gold],[44,130,50,pine],[66,135,6,gold],[77,136,15,red]]){
   cyl(seat,0,y,0,r,h,m)
  }
  for(let k=0;k<20;k++){
   const a=k*PI/10,s=group(131*Math.sin(a),43,131*Math.cos(a),seat);
   s.rotation.y=a;star(s,0,0,0,k%2?7:13,gold)
  }
  shadow(seat,0,85,0,229,129)
 }
 // III • filing desk, web index and downloads
 {
  const cabinet=truck(2,-222,-16,.05,362,168,'tools','在线工具目录',[-292,151,-16]);
  const drawerParts=[];
  box(cabinet,0,70,0,344,140,155,wood);box(cabinet,0,139,0,362,14,168,ink);
  for(let j=-1;j<=1;j++)for(let i=0;i<3;i++){
   const y=26+i*43,x=j*110,z=82+(i===1&&j===0?21:0);
   const first=cabinet.children.length;
   box(cabinet,x,y,z-15,105,39,34,pine);box(cabinet,x,y,z+3,46,19,4,gold);box(cabinet,x,y,z+6,38,12,3,cream);ball(cabinet,x,y-10,z+10,5,copper);
   if(i===1&&j===0)drawerParts.push(...cabinet.children.slice(first))
  }
  for(let k=0;k<5;k++){
   const h=[101,90,122,136,125][k],x=33+k*28;
   box(cabinet,x,146+h/2,-22,26,h,82,[red,ink,pine,rose,wood][k]);
   for(let y of [158,132+h])box(cabinet,x,y,20,25,4,3,gold)
  }
  drawerParts.push(badge(cabinet,'在线工具目录',0,71,117,155,39,'#361826','#ffebc2'));
  const fronts=drawerParts.map(p=>p.position.z);
  cabinet.userData.hover=v=>drawerParts.forEach((p,i)=>p.position.z=fronts[i]+v*22);
  const rack=truck(2,156,-82,-.11,264,152,'chara','分站索引');
  desk(rack,254,152,99);
  const board=group(0,100,-14,rack);board.rotation.x=-.2;
  box(board,0,90,0,240,191,18,copper);box(board,0,90,11,229,180,8,ink);
  badge(board,'分站索引',0,157,16,205,33,'#254f48','#fce0af');
  rack.userData.sites=['官谱便捷查询','自制谱 ID 登记','自定义角色裁切'].map((label,i)=>({
   label,action:'site',site:['songs','id','chara'][i],
   obj:badge(board,label,0,115-i*44,16,205,38)
  }));
  const d=truck(2,37,182,-.16,210,124,'downloads','工具下载');
  trunk(d,210,95,124,red,'工具下载');
  const cam=truck(2,410,122,-.26,195,164,'photo','B30 识图查分');
  for(const [x,z] of [[-79,51],[79,51],[0,-78]]){
   line(cam,[x,6,z],[0,144,0],6,copper);line(cam,[x*.6,62,z*.6],[0,144,0],9,gold);
   cyl(cam,x,5,z,10,10,ink)
  }
  cyl(cam,0,140,0,32,16,ink);
  const body=group(0,200,0,cam);
  box(body,0,0,0,164,100,79,pine);box(body,0,36,0,166,33,81,cream);
  box(body,0,-48,0,164,10,82,gold);
  box(body,0,-34,42,128,9,6,ink);
  box(body,-51,65,0,55,27,30,ink);
  const flash=box(body,-51,65,16,47,19,4,lit.clone());
  cyl(body,55,58,7,14,12,red);
  for(const [z,r,m] of [[43,38,gold],[49,34,ink],[57,30,copper],[64,27,ink],[68,20,pine],[71,13,ink]])disk(body,0,7,z,r,7,m);
  disk(body,-7,15,76,5,2,mint);disk(body,60,34,43,8,4,red);
  for(let i=0;i<3;i++)box(body,-58+i*7,-3,41,5,40,3,[red,gold,jade][i]);
  const photo=group(0,-34,46,body);photo.rotation.x=-.53;
  box(photo,0,-33,0,122,67,3,cream);
  badge(photo,'B30 识图查分',0,-33,2,118,42,'#252036','#fbecbf');
  cam.userData.snap=t=>{photo.scale.y=1-.88*Math.sin(PI*t);flash.material.color.setRGB(1,1,1).multiplyScalar(.7+3*Math.max(0,1-Math.abs(t-.45)*10))}
 }
 acts[3]=[{obj:window.buildRuins({T,scene,group,box,ball,cyl,tube,line,ring,star,mesh,paint,flat,shadow,texture})}];

 // V • backstage
 {
  const a=truck(4,129,-26,-.1,360,173,'about','关于站主');
  desk(a,360,173,104,red);
  const m=group(-10,219,-37,a);m.rotation.x=-.15;
  disk(m,0,0,0,111,18,ink);disk(m,0,0,11,101,7,gold);disk(m,0,0,16,94,5,jade);
  const glass=texture(512,512,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,w,h);['#20454a','#719b96','#cbddd0','#577479','#263f4e'].forEach((color,i)=>grad.addColorStop(i/4,color));
   c.fillStyle=grad;c.fillRect(0,0,w,h);c.transform(1,0,-.55,1,0,0);c.fillStyle='#ffffff42';
   for(const [x,width] of [[246,16],[275,58],[521,29]])c.fillRect(x,0,width,h)
  });
  mesh(m,new T.CircleGeometry(94,72),new T.MeshBasicMaterial({map:glass}),0,0,19.2);
  a.userData.bulbs=[];
  for(let i=0;i<16;i++){let angle=i*PI/8;const x=105*Math.sin(angle),y=105*Math.cos(angle);disk(m,x,y,12,9,6,copper);a.userData.bulbs.push(ball(m,x,y,18,7,lit.clone()))}
  badge(a,'关于站主',0,81,92,149,33,'#301428','#fff2c9');
  for(const side of [-1,1])box(a,side*107,78,87,102,27,3,pine);
  for(const side of [-1,1])ball(a,side*107,78,92,6,gold);
  star(m,-30,33,20,25,cream);star(m,-4,52,20,9,lit);
  for(let i=0;i<3;i++){const x=-140+i*27,h=25+i*10;cyl(a,x,104+h/2,46,11,h,[rose,cream,jade][i]);cyl(a,x,110+h,46,7,11,gold)}
  for(const side of [-1,1]){
   const x=side*134;
   box(a,x,45,1,82,82,147,wood);
   for(const y of [24,54]){box(a,x,y,76,75,27,7,red);ball(a,x,y,83,5,gold)}
   cyl(a,side*104,136,-32,6,78,gold)
  }
  const perfume=group(118,104,34,a);
  ball(perfume,0,23,0,22,jade,1.14,.7);cyl(perfume,0,46,0,9,9,gold);ball(perfume,0,55,0,10,cream);
  const doll=truck(4,373,127,-.05,166,120,'host','和小睦打招呼',[373,6,127]);
  shadow(doll,0,1,0,150,77);
  const album=truck(4,-292,-20,.24,185,145,'album','哔哩哔哩主页');
  desk(album,185,145,108);book(album,0,108,0,152,30,114,red);book(album,0,138,0,159,24,116,pine);
  const frame=group(0,224,-10,album);frame.rotation.x=-.24;
  box(frame,0,0,0,147,149,13,gold);box(frame,0,0,8,134,139,6,cream);box(frame,0,0,13,124,129,6,red);
  box(frame,0,9,18,88,60,6,cream);box(frame,0,9,22,76,48,4,red);
  for(const side of [-1,1]){
   line(frame,[0,36,19],[side*24,56,19],3,cream);
   box(frame,side*20,10,25,19,7,3,cream).rotation.z=side*.34
  }
  badge(frame,'哔哩哔哩主页',0,-42,17,122,28);
  album.userData.frame=frame;
  const cards=truck(4,-69,183,.09,192,86,'contact','站主交流群');
  box(cards,0,14,0,192,28,80,pine);
  for(let i=0;i<4;i++){
   const card=group(i*5,62+i*4,-i*8,cards);card.rotation.z=-i*.07;
   box(card,0,0,0,176,91,5,i%2?gold:cream)
  }
  badge(cards,'莫特奈利斯',0,86,4,164,38,'#233d37','#fff5d4');
  badge(cards,'站主交流群',0,46,4,164,38);
  for(const side of [-1,1])star(cards,side*72,14,42,9,gold)
 }
 return acts;
};
