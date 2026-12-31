function portfolioScenery(stage,host){
 const {main,acts,kit,request,key,ambient}=stage;
 const {T,group,box,cyl,ball,tube,ring,mesh,paint,flat,star,texture}=kit;
 const gold=paint(0xc89a56),ink=paint(0x191426),red=paint(0x8c1d39),ivory=paint(0xf3ddb4),pine=paint(0x12413f);
 const warm=flat(0xffdc8d),aqua=flat(0x64e4ef),pink=flat(0xff618f);
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const sets=Array.from({length:7},()=>group());
 const [hall,film,city,arcade,lab,ward,end]=sets;
 // Scenery is outside the raycast targets. Only the active set is drawn.
 for(const side of [-1,1]){
   for(const x of [342,565]){
    cyl(hall,side*x,48,-46,5,95,gold);ball(hall,side*x,100,-46,11,gold);cyl(hall,side*x,6,-46,24,11,gold);
   }
   tube(hall,[[342*side,94,-46],[455*side,56,-42],[565*side,94,-46]],7,red);
   const strip=group(side*628,240,-207,film);strip.rotation.z=side*.09;
   box(strip,0,0,0,84,580,9,ink);
   for(let j=-4;j<=4;j++){
    box(strip,0,j*63,6,58,53,3,paint(0x352438));
    for(let k=0;k<3;k++)for(const x of [-36,36])box(strip,x,j*63+k*18-18,6,6,9,2,warm)
   }
   // Broken tracery, ivy and the masonry below the paper skyline.
   const ruin=group(side*604,0,-120,city);
   const stone=paint(0x676175),leaf=paint(0x477156);
   for(let i=0;i<7;i++)box(ruin,0,26+49*i,0,80-i*3,46,70,stone).rotation.y=.17*Math.sin(i*4);
   for(let i=0;i<9;i++)box(ruin,-side*i*15,16+12*(i%2),33+i*13,46,33,40,stone).rotation.z=Math.cos(i)*.5;
   tube(ruin,[[0,482,0],[-32,340,45],[5,250,48],[-35,131,46]],4,leaf);
   for(let i=0;i<17;i++)ball(ruin,-17+Math.sin(i*1.9)*29,345-i*13,52,10,leaf,1.65,.38).rotation.z=i%2?.8:-.75;
   for(let i=0;i<3;i++)box(ruin,-side*72,388,0,4,165,3,ink).rotation.z=-side*(.4+i*.59);
   // Brass-edged rails and illuminated rhythm lanes.
   const wing=group(side*582,0,-262,arcade);
   for(const x of [-56,56])box(wing,x,202,0,9,403,10,gold);
   box(wing,0,213,0,105,373,12,ink);
   for(let j=0;j<7;j++)for(const s of [-1,1])box(wing,s*19,83+j*44,9,43,8,3,j%2?pink:aqua).rotation.z=-s*.48;
   for(let i=0;i<3;i++)box(arcade,side*(469+17*i),8,32,6,2,646,i===1?pink:aqua);
   tube(arcade,[[side*464,9,-200],[side*413,9,-66],[side*472,9,163],[side*302,9,210]],5,ink);
   // Cable runs, vented wall cabinets and colour coded disks.
   const shelf=group(side*495,0,-260,lab);
   box(shelf,0,157,0,260,308,69,pine);
   for(let j=0;j<3;j++){
    box(shelf,0,90+j*84,40,238,74,10,ink);
    for(let i=0;i<9;i++){
     const x=-100+25*i,y=86+j*84;
     box(shelf,x,y,54,20,60,39,[ivory,red,gold,pine][(i+j)%4]);
     box(shelf,x,y+13,75,14,9,2,ivory)
    }
   }
   tube(lab,[[side*548,14,-160],[side*450,9,108],[side*365,10,212],[side*265,10,126]],5,ink);
   for(let i=0;i<3;i++){
    const disk=group(side*(230+i*32),10+i*4,227,lab);disk.rotation.y=i*.37;
    box(disk,0,0,0,66,4,66,[pine,ink,red][i]);box(disk,0,3,10,48,2,28,ivory);box(disk,0,3,-23,26,2,14,gold)
   }
 }
 const pass=group(53,12,215,hall);pass.rotation.x=-.36;pass.rotation.y=-.14;
 box(pass,0,25,0,201,57,8,gold);
 const name=texture(600,150,c=>{c.fillStyle='#153a38';c.fillRect(0,0,600,150);c.fillStyle='#ffe6af';c.textAlign='center';c.font='bold 68px Microsoft YaHei';c.fillText('莫特奈利斯',300,99)});
 mesh(pass,new T.PlaneGeometry(193,50),new T.MeshBasicMaterial({map:name}),0,25,5);
 for(const side of [-1,1])star(pass,side*79,25,7,8,warm);
 box(arcade,0,6,35,1010,2,652,paint(0x211a38));
 const trace=flat(0xff8455);
 for(const side of [-1,1]){
   const rail=group(side*508,0,-125,ward);
   for(let j=0;j<4;j++)cyl(rail,j*side*25,214,0,6,432,ink);
   for(let i=0;i<14;i++)box(rail,side*37,52+24*i,9,72,4,4,trace);
 }
 stage.breathLight=v=>{trace.color.setRGB(.19+.81*v,.044+.34*v,.025+.14*v);key.intensity=1.51+.54*v};
 // Curtain call uses the original cutout's geometry without its pixel hit masks.
 const root=group();root.visible=false;acts[6]=[{obj:root}];
 const doll=group(-180,56,-12,root);
 function copy(src,parent){
   const node=src.isMesh?new T.Mesh(src.geometry,src.material):new T.Group();
   node.position.copy(src.position);node.rotation.copy(src.rotation);node.scale.copy(src.scale);parent.add(node);
   for(const c of src.children)if(c.visible)copy(c,node)
 }
 copy(host.cast.pair[0],doll);
 for(const [y,r,h,m] of [[15,157,30,pine],[33,161,8,gold],[46,153,18,red]])cyl(root,-180,y,-12,r,h,m);
 for(let i=-15;i<=15;i++){
   const fold=cyl(end,i*55,267,-294,39,540,i%2?red:paint(0x59142d),43,12);fold.scale.z=.78;
 }
 for(const side of [-1,1])for(let i=0;i<3;i++)tube(end,[[0,491-i*14,-235],[side*375,343-i*13,-225],[side*737,480-i*14,-236]],3,gold);
 const beam=mesh(end,new T.CylinderGeometry(30,241,657,32,1,true),new T.MeshBasicMaterial({color:0xffdf92,transparent:true,opacity:.092,depthWrite:false}),-180,339,-12);
 beam.rotation.z=-.12;
 const tokens=[];
 for(let i=0;i<6;i++){
   const g=group(-233+(i-2.5)*111,5,220,root);tokens.push(g);
   cyl(g,0,12,0,48,22,pine);cyl(g,0,25,0,49,5,gold);
   if(i===0){ring(g,0,64,0,31,5,gold);ball(g,0,64,0,29,aqua,1,.1);star(g,0,67,5,13,warm)}
   if(i===1){const reel=cyl(g,0,64,0,34,12,gold);reel.rotation.x=1.57;for(let j=0;j<5;j++)ball(g,20*Math.cos(j*1.257),64+20*Math.sin(j*1.257),7,8,ink,1,.2)}
   if(i===2)for(let j=-1;j<=1;j++){box(g,23*j,48,0,21,86-32*Math.abs(j),24,ivory);for(let k=0;k<2;k++)box(g,23*j,43+k*15,13,9,8,2,ink)}
   if(i===3){box(g,0,65,0,59,80,34,ink);box(g,0,78,19,47,34,4,aqua);box(g,0,52,20,55,6,12,pink)}
   if(i===4){ball(g,0,54,0,41,paint(0x466bb9),.58,.65);for(const x of [-12,12])ball(g,x,55,26,4,ink);ball(g,0,77,0,29,ivory,.49,.8)}
   if(i===5)for(const s of [-1,1]){ball(g,s*19,61,0,16,red,1.86,.8).rotation.z=.31*s;tube(g,[[0,97,0],[0,81,0],[s*18,57,15]],3,gold)}
 }
 let raf;
 function bow(){
   cancelAnimationFrame(raf);
   const start=performance.now();
   function step(now){
     const t=still.matches?5:(now-start)/1000;
     doll.rotation.x=.63*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.22)/1.58)));
     tokens.forEach((g,i)=>g.scale.setScalar(Math.min(1,Math.max(.001,(t-.6-i*.29)*3))));
     request();if(t<2.6)raf=requestAnimationFrame(step)
   }
   step(start)
 }
 function sync(){
   const n=Number(main.dataset.act||1)-1;
   sets.forEach((g,i)=>g.visible=i===n);
   cancelAnimationFrame(raf);
   if(n===6){ambient.color.set(0x9981a6);key.color.set(0xffdd96);key.intensity=2.85}
   if(n===4){ambient.color.set(0xd3e5dc);key.color.set(0xffcf96)}
   request()
 }
 new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['data-act']});sync();
 return {bow}
}
