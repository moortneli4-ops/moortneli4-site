// World units follow the 1600 × 900 composition. +Z faces the audience.
(()=>{
const T=THREE, P=Math.PI, TAU=2*P, sin=Math.sin,cos=Math.cos;
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#set'),antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setSize(1920,1080,false);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(31,16/9,5,5500);
scene.background=new T.Color(0x110f19);
scene.fog=new T.FogExp2(0x19121f,.000136);
function group(x=0,y=0,z=0,p=scene){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const paint=(color,shine=16)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x272025,side:T.DoubleSide});
const flat=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const brass=paint(0x896147,28),gold=paint(0xc7ad81,35),dark=paint(0x261726),wine=paint(0x841734),cream=paint(0xeadbb7),wood=paint(0x5c312a),green=paint(0x254d44),black=paint(0x221829),light=flat(0xfff3b8);
function mesh(p,geo,m,x,y,z){let o=new T.Mesh(geo,typeof m==='number'?paint(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!o.material.isMeshBasicMaterial;p.add(o);return o}
const box=(p,x,y,z,w,h,d,m)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
function ball(p,x,y,z,r,m,sy=1,sz=1){let o=mesh(p,new T.SphereGeometry(r,24,16),m,x,y,z);o.scale.set(1,sy,sz);return o}
function cyl(p,x,y,z,r,h,m,b=r,n=56){return mesh(p,new T.CylinderGeometry(r,b,h,n),m,x,y,z)}
function tube(p,points,r,m){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),Math.max(12,points.length*2),r,8,false),m,0,0,0)}
function line(p,a,b,r,m){return tube(p,[a,b],r,m)}
function ring(p,x,y,z,r,t,m){return mesh(p,new T.TorusGeometry(r,t,8,64),m,x,y,z)}
function star(p,x,y,z,r,m,n=4){
 const s=new T.Shape();for(let i=0;i<2*n;i++){let a=i*P/n,rad=i%2?r*.38:r;s[i?'lineTo':'moveTo'](sin(a)*rad,cos(a)*rad)}
 s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth:2,bevelThickness:1,bevelSize:1,bevelSegments:1}),m,x,y,z)
}
function surface(p,u,v,point,mat){
 const pos=[],idx=[];for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
  pos.push(...point(i/u,j/v));let k=j*(u+1)+i;if(i*j)idx.push(k-u-2,k-u-1,k,k-u-2,k,k-1)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,mat,0,0,0)
}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const shade=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#1b0c20ec');g.addColorStop(.55,'#200f24a0');g.addColorStop(1,'#200f2400');c.fillStyle=g;c.fillRect(0,0,128,128)});
function shadow(p,x,y,z,w,d,opacity=.78){let o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,opacity,depthWrite:false}),x,y,z);o.rotation.x=-P/2;return o}
let seed=810;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}

const kit={T,scene,group,box,ball,cyl,tube,line,ring,star,mesh,paint,flat,shadow,texture};
const pearl=paint(0xc9c5b0,46),ebony=paint(0x211924,42),iron=paint(0x302835,38),moss=paint(0x294838),berry=paint(0x680d24),rim=paint(0xab9574,54);
const ambient=new T.HemisphereLight(0xf0eeff,0xaa7783,1.04);
scene.add(ambient);
function sun(x,y,z,color,power){
 const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
}
const key=sun(-430,1050,390,0xffdec8,2.05);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-990,right:990,top:890,bottom:-890,near:5,far:2850});
key.shadow.normalBias=1.65;key.shadow.bias=-.0002;
sun(350,500,-710,0xa7eadd,1.7);
sun(700,150,200,0xe694af,.54);
const glowMap=texture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);[1,.45,.13,.04,0].forEach((o,i)=>g.addColorStop([0,.1,.32,.65,1][i],'rgba(255,255,255,'+o+')'));c.fillStyle=g;c.fillRect(0,0,128,128)});
function glow(p,x,y,z,size,color,opacity=.6){
 const o=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}));
 o.scale.setScalar(size);o.position.set(x,y,z);p.add(o)
}
function face(p,x,y,z,w,h,map){return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)}
function point(p,x,y,z,color,power,distance){const l=new T.PointLight(color,power,distance,2);l.position.set(x,y,z);p.add(l)}
function lathe(p,x,y,z,pts,m,n=40){return mesh(p,new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(a,b)),n),m,x,y,z)}
function band(p,x,y,z,r,t,m){const o=ring(p,x,y,z,r,t,m);o.rotation.x=P/2;return o}
const boards=Array.from({length:6},(_,i)=>{
 const map=texture(768,96,(c,w,h)=>{
 c.fillStyle=['#633735','#693d38','#77443c','#5c3431','#824c41','#78443b'][i];c.fillRect(0,0,w,h);
 for(let k=0;k<240;k++){
 const x=rand()*w,y=rand()*h;
 c.strokeStyle=k%3?'rgba(29,8,15,.19)':'rgba(244,188,145,.17)';c.lineWidth=rand()*1.7;
 c.beginPath();c.moveTo(x-240,y);c.bezierCurveTo(x-22,y-5,x+13,y+6,x+153,y);c.stroke()
 }
 for(let x of [12,w-12])for(let y of [18,h-18]){c.fillStyle='#291b22';c.beginPath();c.arc(x,y,2,0,TAU);c.fill()}
 c.fillStyle='#d297743d';c.fillRect(0,0,w,3)
 });
 return new T.MeshPhongMaterial({map,shininess:14,specular:0x392531})
});
// Focus pools fall off into the wings. Their soft edges follow the stage plane.
function pool(x,z,w,d,color,intensity){
 const surface=mesh(scene,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glowMap,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:intensity}),x,6.6,z);
 surface.rotation.x=-P/2;surface.renderOrder=-1
}
pool(-108,70,980,930,0xeb9879,.39);
pool(287,14,875,790,0x98c9af,.27);
point(scene,-440,358,490,0xffcd98,53000,520);
point(scene,34,326,40,0xeab392,30000,415);
const deck=group();deck.name='Walnut • apron';
box(deck,0,-69,0,1660,105,1210,ebony);
for(let i=0;i<24;i++){
 let a=-830;
 while(a<830){
 const b=Math.min(830,a+320+rand()*260);
 box(deck,(a+b)/2,-10,-575+i*50,b-a-1,20,49,boards[Math.floor(rand()*6)]);
 a=b
 }
}
for(let [h,y,m] of [[20,-10,wood],[6,-23,rim],[15,-35,ebony],[62,-73,berry],[7,-109,rim]])box(deck,0,y,608,1660,h,20,m);
for(let i=-10;i<=10;i++)star(deck,i*78,-72,619,13,rim);
// Inlaid brass border and diamond marquetry along the stage lip.
for(const z of [541,548,587,592])box(deck,0,.6,z,1658,1,z===548?3:1.5,rim);
for(let i=-14;i<=14;i++){
 const tile=group(i*56,1,568,deck);
 tile.scale.z=.6;
 box(tile,0,0,0,31,1,31,rim).rotation.y=P/4;
 box(tile,0,.7,0,27,1,27,i%2?green:berry).rotation.y=P/4;
 box(tile,0,1.5,0,8,1,8,brass).rotation.y=P/4
}
window.buildRug?.(kit);
const wall=group(0,0,-540);wall.name='Mortis • gallery';
box(wall,0,346,-28,1650,700,44,ebony);
// Recessed, leaded windows. Night sky, stained glass and rose tracery occupy separate planes.
function arched(w,h,r){
 const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-w,h);
 s.bezierCurveTo(-w,h+r*.48,-w*.53,h+r*.76,0,h+r);
 s.bezierCurveTo(w*.53,h+r*.76,w,h+r*.48,w,h);s.lineTo(w,0);s.closePath();return s
}
const glass=texture(512,1024,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#183041');g.addColorStop(.48,'#448078');g.addColorStop(.83,'#a3cdb3');g.addColorStop(1,'#385d58');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let j=-1;j<15;j++)for(let i=-1;i<9;i++){
 let x=i*84+(j%2)*42,y=j*81;
 c.beginPath();c.moveTo(x-42,y);c.lineTo(x,y+81);c.lineTo(x+42,y);c.lineTo(x,y-81);c.closePath();
 c.fillStyle=rand()>.5?'#f6ecc518':'#163c4623';c.fill();c.strokeStyle='#182b36b5';c.lineWidth=3;c.stroke()
 }
 for(let i=0;i<140;i++){c.fillStyle='#f6f6c989';c.fillRect(rand()*w,rand()*h,2,4)}
});
for(let i=-3;i<=3;i++){
 const g=group(209*i,50,0,wall);
 const h=245+(3-Math.abs(i))*12;
 for(const [w,r,z,m] of [[101,140,0,iron],[96,135,5,brass],[93,132,9,black],[86,123,15,green]]){
 mesh(g,new T.ExtrudeGeometry(arched(w,h,r),{depth:6,bevelEnabled:false}),m,0,0,z)}
 const pane=new T.ShapeGeometry(arched(83,h,119)),uv=pane.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)+83)/166,uv.getY(j)/(h+119));
 mesh(g,pane,new T.MeshBasicMaterial({map:glass}),0,0,23);
 for(const side of [-1,1]){
 box(g,side*42,h*.43,28,4,h*.86,6,black);
 tube(g,[[side*81,h-52,28],[side*72,h-4,28],[side*42,h+25,28],[side*10,h-4,28],[0,h-52,28]],4,black);
 tube(g,[[side*78,h+8,28],[side*48,h+55,28],[0,h+110,28]],3,black);
 }
 box(g,0,(h+27)/2,28,7,h+27,6,black);
 ring(g,0,h+55,30,32,5,black);ring(g,0,h+55,31,27,1.6,rim);
 for(let k=0;k<4;k++)ring(g,13*sin(k*P/2),h+55+13*cos(k*P/2),32,11,2.1,black);
 star(g,0,h+55,34,9,cream);
 box(g,0,6,25,190,12,46,wood);
}
for(let i=-4;i<4;i++){
 const x=(i+.5)*209;
 lathe(wall,x,0,53,[[22,0],[22,50],[15,57],[18,68],[10,78],[11,357],[19,375],[16,378],[27,395],[22,426],[14,430],[15,680]],iron,12);
 for(let y of [54,66,355,374,395])band(wall,x,y,53,y===395?26:17,2.3,rim);
}
for(let [h,y,d,m] of [[74,39,40,wood],[14,82,68,black],[5,91,72,brass],[9,97,65,wood]])box(wall,0,y,58,1590,h,d,m);
for(let x=-740;x<=740;x+=52)box(wall,x,40,83,8,74,8,iron);
shadow(scene,0,1,-430,2300,370,.89);
function candle(p,x,y,z,h){
 const stick=group(x,y,z,p);
 cyl(stick,0,h/2,0,6,h,cream);cyl(stick,0,h,0,1,8,black);
 ball(stick,0,h+9,0,4,light,2.25);glow(stick,0,h+8,3,84,0xff9d61,.87)
}
for(let side of [-1,1]){
 const stand=group(side*492,0,-355);stand.name='Sconce';
 lathe(stand,0,0,0,[[46,0],[48,7],[29,12],[22,30],[12,47],[8,164],[15,172],[9,184],[12,193],[7,228],[24,231]],brass);
 for(let k of [-1,0,1]){
 if(k)tube(stand,[[0,161,0],[34*k,159,0],[54*k,176,0],[49*k,201,0]],5,rim);
 const y=k?203:235;
 cyl(stand,49*k,y,0,18,10,brass,9);candle(stand,49*k,y+5,0,k?35:51);
 }
 point(stand,0,268,15,0xffb37d,28000,293)
 shadow(stand,0,2,0,190,145);
}


// The wall returns close the side wings, with a panelled base below the fabric.
for(const sign of [-1,1]){
 const wing=group(sign*806,0,-260);wing.rotation.y=-sign*P/2;
 box(wing,0,320,0,566,645,19,black);
 for(let k=-3;k<=3;k++){
   box(wing,k*82,210,14,78,410,17,green);
   box(wing,k*82,220,25,68,374,12,ebony)
 }
 for(let y of [16,26,132,421])box(wing,0,y,27,566,6,11,brass)
}
const proscenium=group();proscenium.name='Velvet • borders';
const velvet=paint(0x75132c,11);velvet.specular.setHex(0x3a162a);
for(let side of [-1,1]){
 const wing=group(side*810,0,-40,proscenium);wing.scale.x=-side;
 function fold(u,v){const a=u*47+.8*sin(v*7),k=sin(v*P);
 return [-18+u*(292-163*k**2+24*cos(v*7)),660*v+9*cos(a),cos(a)*23+7*sin(2*a)-8*u+48*v]}
 surface(wing,200,55,fold,velvet);
 for(const u of [.94,.99])tube(wing,Array.from({length:61},(_,i)=>{let a=fold(u,i/60);a[2]+=4;return a}),u>.95?4:1.6,rim);
 for(const h of [0,7,14])tube(wing,[[-6,227+h,33],[68,218+h,50],[118,222+h,46],[157,256+h,28]],3.6,rim);
 for(let i=0;i<2;i++){
 const h=i?119:157,x=131+i*16;
 tube(wing,[[105,220,48],[x,211,62],[x,h,58]],2.8,rim);
 ball(wing,x,h,58,9,brass);cyl(wing,x,h-31,58,6,47,rim,13,16);band(wing,x,h-12,58,7,2,brass)
 }
 const casing=group(side*778,0,180,proscenium);
 box(casing,0,350,0,92,700,85,black);
 for(let i=-2;i<=2;i++)cyl(casing,i*16,311,49,9,622,iron);
 for(const y of [20,39,88,95,441,455,478])box(casing,0,y,0,110,6,122,rim);
}
for(let i=-1;i<=1;i++){
 const p=group(i*545,0,-40-Math.abs(i)*15,proscenium);
 function swag(u,v){const a=sin(P*u);return [(u-.5)*665,543-103*a**.75+155*v,44*a+17*sin(6.5*P*v+u*2)*a]}
 surface(p,90,48,swag,velvet);
 for(let v of [0,.07])tube(p,Array.from({length:64},(_,k)=>swag(k/63,v)),v?1.5:4,rim);
}
// Fly bars, suspension rail and masking cloth.
box(proscenium,0,683,-35,1680,35,117,ebony);
box(proscenium,0,667,-119,1690,90,12,berry);
box(proscenium,0,675,41,1660,12,19,brass);
for(const x of [-745,745])box(proscenium,x,642,78,26,32,275,iron);
for(let side of [-1,1]){
 const valance=group(side*287,0,96,proscenium);
 tube(valance,[[0,638,-76],[0,540,-42],[0,454,-46]],5,brass);
 lathe(valance,0,414,-46,[[14,0],[5,29],[9,32],[7,44],[2,53]],rim);
 for(let v=0;v<2;v++){
  const strand=Array.from({length:39},(_,i)=>{let u=i/38;return [side*411*u,496+u*22-(66+v*26)*sin(P*u),-37+7*sin(P*u)]});
  tube(valance,strand,1.6,brass);
  for(let k=0;k<strand.length;k+=2)ball(valance,...strand[k],2.4,rim)
 }
}
const medallion=group(0,475,80,proscenium);
medallion.rotation.x=-.15;
function plaque(w,h,z,mat){
 let s=new T.Shape();s.moveTo(-w+22,h);s.lineTo(-74,h);s.quadraticCurveTo(0,h+23,74,h);s.lineTo(w-22,h);
 for(let side of [1,-1]){
 s.quadraticCurveTo((w-20)*side,(h-16)*side,w*side,(h-21)*side);s.lineTo(w*side,(21-h)*side);
 s.quadraticCurveTo((w-20)*side,(16-h)*side,(w-22)*side,-h*side);
 if(side===1){s.lineTo(65,-h);s.quadraticCurveTo(0,-h-19,-65,-h);s.lineTo(22-w,-h)}
 }
 return mesh(medallion,new T.ExtrudeGeometry(s,{depth:7,bevelSize:2,bevelThickness:2,bevelSegments:2}),mat,0,0,z)
}
plaque(225,54,-17,black);plaque(219,49,-9,rim);plaque(214,45,0,green);
for(let s of [-1,1]){
 const x=s*161;
 for(let j=0;j<22;j++){const r=ring(medallion,x,52+j*12,0,7,1.9,brass);r.rotation.y=j%2?1.24:.12;r.scale.y=1.5}
 for(let n of [-1,1])tube(medallion,[[s*142,n*23,12],[s*164,n*18,12],[s*184,0,12]],1.5,rim);
 star(medallion,s*169,0,14,11,pearl)
}
function makeTitle(name,number){return texture(1280,320,(c,w,h)=>{
 c.textAlign='center';c.fillStyle='#e9cfa8';c.font='700 34px Georgia';c.fillText('A C T   •   '+number,w/2,66);
 c.fillStyle='#fff6db';c.font='900 158px "Microsoft YaHei",sans-serif';c.shadowColor='#0a1416';c.shadowBlur=5;c.shadowOffsetY=8;
 const spacing=Math.min(193,882/name.length);for(let i=0;i<name.length;i++)c.fillText(name[i],640+(i-(name.length-1)/2)*spacing,240,spacing-10)
})}
const titleFace=face(medallion,0,-1,15,426,106,makeTitle('欢迎光临','I'));
// Carved green footstool and the smaller walnut chopping table
const stand=group(-96,5,67);stand.name='Little host';
shadow(stand,10,1,0,390,312,.93);
lathe(stand,0,0,0,[[0,0],[127,0],[130,8],[128,13],[119,17],[112,26],[112,63],[126,67],[126,74],[117,81],[0,81]],green,72);
for(let y of [8,21,64,73])band(stand,0,y,0,y===21?115:126,2,rim);
for(let i=0;i<20;i++){let a=i*TAU/20;const o=group(113*sin(a),43,113*cos(a),stand);o.rotation.y=a;star(o,0,0,0,i%2?7:14,rim);if(i%2===0)ring(o,0,0,0,17,1.3,brass)}
cyl(stand,0,82,0,114,5,berry);
shadow(stand,6,86,2,168,119);shadow(stand,20,86,1,65,45,.96);
const guestStand=group(386,5,32);guestStand.name='Guest';
shadow(guestStand,25,1,0,437,334);
cyl(guestStand,0,6,0,141,12,ebony);
band(guestStand,0,12,0,138,3,rim);
cyl(guestStand,0,16,0,136,10,wine,140);
shadow(guestStand,0,22,0,263,180);shadow(guestStand,0,23,0,150,72,.98);
const table=group(122,5,278);table.rotation.y=-.24;table.name='Cucumber • table';
shadow(table,6,1,0,368,208);
for(const x of [-92,92])for(const z of [-43,43]){
 lathe(table,x,0,z,[[9,0],[10,7],[6,14],[9,30],[12,35],[7,45],[11,54],[11,85]],wood,16);
 band(table,x,8,z,10,1.7,rim)
}
box(table,0,69,0,207,30,102,wood);box(table,0,69,54,163,21,5,green);
ball(table,0,69,59,6,rim);ring(table,0,63,61,6,1.5,brass);
for(const [h,w,d,m] of [[86,228,128,ebony],[91,235,133,brass],[98,239,138,boards[5]]])box(table,0,h,0,w,7,d,m);
box(table,0,106,0,201,10,104,0xc69c6e);
shadow(table,0,112,0,180,81);
const fruit=group(-7,127,0,table);
const path=new T.CatmullRomCurve3([[-73,4,0],[-44,0,6],[12,0,5],[48,5,0],[73,16,-8]].map(v=>new T.Vector3(...v)));
mesh(fruit,new T.TubeGeometry(path,36,16,24,false),paint(0x40833f),0,0,0);
for(let i of [0,1]){let a=path.getPoint(i);ball(fruit,a.x,a.y,a.z,16,0x40833f)}
for(let i=0;i<38;i++){let a=path.getPoint(rand()),t=rand()*3;ball(fruit,a.x,a.y+16*sin(t),a.z+16*cos(t),1.5,0xaaca61)}
tube(fruit,[[72,16,-8],[88,20,-9],[94,35,-10]],4,green);
for(let i=0;i<5;i++)ball(fruit,83+8*sin(TAU*i/5),21+8*cos(TAU*i/5),6,6,0xefbe42);
const instruments=window.buildInstruments(kit);


// Printed cutouts with shaped sides. The colour map comes from the original V2 artwork.
async function actor(key,p,base,height){
 const img=new Image();img.src=window.stageArt[key];await img.decode();
 const doll=key!=='guest',size=1024;
 const paper=document.createElement('canvas');paper.width=paper.height=size;
 const c=paper.getContext('2d',{willReadFrequently:true});
 if(key==='01'){
   c.save();
   const pts=[[21,0],[72,0],[72,82],[60.2,84.1],[59.5,88],[58.8,91],[57,93.2],[54,94.1],[52,93.7],[50.5,92.5],[49,88],[48,85],[43,85],[40,89],[38,90.5],[32,90.5],[21,84]];
   c.beginPath();for(const [x,y] of pts)c.lineTo((x-50)*9.6+512,y*7.2+20);
   c.closePath();c.clip();c.drawImage(img,32,20,960,720);c.restore()
 }else if(key==='02'){
   // Follow the two soles independently so the photographed floor stays out of the outline.
   c.save();c.translate(32,20);c.beginPath();
   c.moveTo(0,0);c.lineTo(960,0);c.lineTo(960,600);c.lineTo(626,600);
   c.lineTo(621,666);c.quadraticCurveTo(604,706,573,702);
   c.quadraticCurveTo(518,708,514,665);c.lineTo(510,609);c.lineTo(411,609);
   c.quadraticCurveTo(402,675,346,673);c.quadraticCurveTo(279,669,287,617);
   c.lineTo(0,617);c.closePath();c.clip();c.drawImage(img,0,0);c.restore()
 }else if(doll)c.drawImage(img,32,20,960,720);
 else {c.translate(size,0);c.scale(-1,1);c.drawImage(img,0,0,size,size)}
 const canvas=texture(size,size,ctx=>{
  {
   const ink=document.createElement('canvas');ink.width=ink.height=size;
   const d=ink.getContext('2d');d.drawImage(paper,0,0);d.globalCompositeOperation='source-in';
   for(let [r,col] of [[17,'#241622'],[12,'#fff9eb']]){
    d.fillStyle=col;d.fillRect(0,0,size,size);
    for(let i=0;i<30;i++)ctx.drawImage(ink,r*sin(i*TAU/30),r*cos(i*TAU/30))
   }
  }
  ctx.drawImage(paper,0,0)
 });
 const alpha=canvas.image.getContext('2d').getImageData(0,0,size,size).data;
 const art=group(0,base,0,p);art.name=key;art.rotation.x=-.13;art.rotation.y=doll?.09:-.19;
 const edge=[],pos=[],ix=[];
 let minX=size,maxX=0;
 for(let y=0;y<size;y++){
   let l=size,r=-1;for(let x=0;x<size;x++)if(alpha[4*(y*size+x)+3]>125){l=Math.min(l,x);r=x}
   if(r>l){edge.push([l,r,y]);minX=Math.min(minX,l);maxX=Math.max(maxX,r)}
 }
 const end=edge.at(-1)[2],s=height/(end-edge[0][2]),cx=(minX+maxX)*.5;
 if(!doll){
   const face=mesh(art,new T.PlaneGeometry(size*s,size*s),new T.MeshBasicMaterial({map:canvas,alphaTest:.48,side:T.DoubleSide}),(size*.5-cx)*s,(end-size*.5)*s,0);
   face.userData.hitMask=alpha;
   face.castShadow=true;
   return art;
 }
 const depth=7;
 for(let j=0;j<edge.length;j++){
   const [l,r,y]=edge[j];
   for(let x of [l,r])for(let z of [0,-depth])pos.push((x-cx)*s,(end-y)*s,z);
   if(j){let k=j*4;ix.push(k-4,k,k-3,k-3,k,k+1,k-2,k-1,k+2,k-1,k+3,k+2)}
 }
 const border=new T.BufferGeometry();border.setAttribute('position',new T.Float32BufferAttribute(pos,3));border.setIndex(ix);border.computeVertexNormals();
 mesh(art,border,doll?black:green,0,0,0);
 const geometry=new T.PlaneGeometry(size*s,size*s);
 for(let z of [0,-depth]){
  const m=new T.MeshBasicMaterial({map:canvas,alphaTest:.47,side:T.DoubleSide,color:z?0x332b33:0xffffff});
  const cut=mesh(art,z?new T.PlaneGeometry(size*s,size*s):geometry,m,(size*.5-cx)*s,(end-size*.5)*s,z);
  cut.userData.hitMask=alpha;
  cut.castShadow=true
 }
 box(art,0,height*.21,-depth-15,14,height*.43,11,black);
 box(art,0,2,-depth-15,68,5,36,iron);
 line(art,[0,3,-depth-30],[0,height*.24,-depth-8],4,rim);
 return art;
}
const el=renderer.domElement,main=document.querySelector('main');
let yaw=0,pitch=.39,dist=1650,focus=new T.Vector3(0,123,0),pending=false;
const lens=theatreLens(kit,cam,main,request);const follow=stageView(request,cam,guestStand);
function draw(){
 pending=false;
 cam.position.setFromSphericalCoords(dist,P/2-pitch,yaw).add(focus);follow();lens.apply();
 lens.render(renderer)
}
function request(){if(!pending){pending=true;requestAnimationFrame(draw)}}
async function init(){
 const acts=buildActs(kit);if(!main.hasAttribute('data-home'))acts[5]=await buildPaperCity(kit);
 acts[0]=[{obj:stand,label:'和小睦打招呼',action:'host',perch:[-96,89,67]},
  {obj:guestStand,label:'连拍三次进入若叶睦 Live2D 剧场',action:'guest'},
  {obj:table,label:'拍黄瓜',action:'slap'},
  {obj:instruments.lottery,label:'抽一签',action:'draw'}];
 await Promise.all([actor('guest',guestStand,21,308),...[0,1,2,4].map(async(i,j)=>{
   const item=acts[i].find(o=>o.perch);
   if(!item)return;
   const parent=group(...item.perch);
   const pair=await Promise.all([1,2].map(n=>actor(String(j)+n,parent,0,i===4?276:i?216:250)));
   pair[1].visible=false;
   scene.updateMatrixWorld(true);item.obj.attach(parent);
   item.cast={parent,pair}
 })]);
 try{
  guestStand.track=await mountGaze(T,renderer,guestStand.getObjectByName('guest').children[0]);
  main.dataset.gaze='live';
 }catch(e){console.error(e);main.dataset.gaze='static'}
 renderer.shadowMap.needsUpdate=true;draw();
 window.runShow({lens,ambient,key,kit,main,cam,renderer,el,acts,instruments,fruit,draw,request,titleFace,makeTitle,medallion});
 main.dataset.ready='yes';
}
init();
})();

