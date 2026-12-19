// Theatre workshop • local +Z faces the audience. Millimetre-scale trim shares materials.
window.buildInstruments=({T,scene,group,box,ball,cyl,tube,line,ring,star,mesh,paint,flat,shadow,texture})=>{
 const pi=Math.PI, tau=pi*2, {sin,cos}=Math;
 const bronze=paint(0x9b6346,36), edge=paint(0xd9bc8a,48), ink=paint(0x181321), jade=paint(0x225148), silk=paint(0x9e233d), paper=paint(0xffebc1), rim=paint(0x402029);
 let seed=593;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function timber(base){
  const mat=paint(0xffffff,19);
  mat.map=texture(512,256,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h);
   for(let i=0;i<355;i++){
    const y=rand()*h,x=rand()*w;
    c.strokeStyle=rand()>.44?'rgba(24,6,20,.19)':'rgba(255,206,156,.09)';
    c.lineWidth=.45+rand()*2;c.beginPath();c.moveTo(0,y);
    c.bezierCurveTo(x,y+rand()*25-10,x+60,y+rand()*18-9,w,y);c.stroke()
   }
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#200e1e80');g.addColorStop(.2,'#350d1300');g.addColorStop(.74,'#400c1700');g.addColorStop(1,'#1b0c1470');c.fillStyle=g;c.fillRect(0,0,w,h);
  });return mat
 }
 const wood=timber('#884333'),ebony=timber('#472030');
 function slab(p,y,w,h,d,m,b=2){
  const a=w/2-b,l=d/2-b,s=new T.Shape(),r=Math.min(8,l/2);
  s.moveTo(-a+r,-l);s.lineTo(a-r,-l);s.quadraticCurveTo(a,-l,a,-l+r);s.lineTo(a,l-r);s.quadraticCurveTo(a,l,a-r,l);s.lineTo(-a+r,l);s.quadraticCurveTo(-a,l,-a,l-r);s.lineTo(-a,-l+r);s.quadraticCurveTo(-a,-l,-a+r,-l);
  const geo=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments:4});
  geo.center();geo.rotateX(-pi/2);return mesh(p,geo,m,0,y,0)
 }
 function disk(p,x,y,z,r,d,m,n=48){
  const o=cyl(p,x,y,z,r,d,m,r,n);o.rotation.x=pi/2;return o
 }
 function feet(p,x,z){
  for(const u of [-x,x])for(const v of [-z,z]){
   cyl(p,u,3.5,v,10,7,bronze,12,12);ball(p,u,12,v,13,ebony,.78);cyl(p,u,18,v,14,5,edge)
  }
 }
 const gram=group(-480,0,254);gram.name='gramophone';gram.rotation.y=.205;
 shadow(gram,0,1,0,344,253,.88);feet(gram,99,69);
 for(const a of [[24,251,12,186,ink],[32,244,5,180,bronze,1],[56,226,46,162,wood],[81,246,8,181,ebony],[87,254,5,189,edge,1],[95,260,12,196,ebony],[101,243,4,178,jade,1]])slab(gram,...a);
 for(let x of [-105,105])for(let z of [-77,77]){
  cyl(gram,x,55,z,10,40,rim,10,12);
  for(let y of [40,72])cyl(gram,x,y,z,11,5,bronze,11,12);
 }
 box(gram,0,56,82,160,34,4,bronze);box(gram,0,56,85,156,30,3,ink);
 for(let i=-8;i<=8;i++)box(gram,8*i,56,88,3,22-Math.abs(i),3,bronze).rotation.z=-i*.068;
 disk(gram,0,56,91,16,6,edge);disk(gram,0,56,95,13,4,jade);star(gram,0,56,98,10,paper);
 for(let x of [-89,89])ball(gram,x,56,85,5,edge);
 for(const [y,r,h,m] of [[105,81,5,blackVinyl()],[109,79,3,bronze],[112,80,4,ink],[115,26,2,silk],[118,5,7,edge]])cyl(gram,4,y,4,r,h,m);
 function blackVinyl(){return paint(0x171726,65)}
 for(let r of [21,33,39,48,58,66,74])ring(gram,4,114.6,4,r,.62,r===21?edge:0x45384e).rotation.x=pi/2;
 cyl(gram,94,122,-51,10,44,bronze);ball(gram,94,144,-51,9,edge);
 tube(gram,[[94,143,-51],[90,147,-12],[74,142,15],[55,126,25]],4,edge);
 box(gram,54,121,25,17,10,12,ink).rotation.y=.45;
 tube(gram,[[-95,101,-49],[-105,145,-58],[-103,160,-68],[-89,171,-70],[-75,175,-64]],12,bronze);
 for(let y of [105,116])cyl(gram,-96,y,-49,18,5,edge);
 // A rolled scalloped rim and twelve flutes follow a single bell profile.
 const horn=group(-76,175,-64,gram);horn.name='horn';horn.rotation.order='YXZ';horn.rotation.y=.39;horn.rotation.x=-.29;
 const point=(u,t)=>{
  let a=tau*u,r=12+11*t+63*t**3.45+3.7*cos(a*12)*t**2;
  return [r*cos(a),r*sin(a),112*t+2*cos(a*12)*t**3];
 };
 const verts=[],colors=[],indices=[];
 for(let j=0;j<=28;j++)for(let i=0;i<=144;i++){
  const u=i/144,t=j/28;
  verts.push(...point(u,t));
  const col=new T.Color(0x482331).lerp(new T.Color(0xc5834d),t**1.9).multiplyScalar(.9+.115*cos(u*tau*12));colors.push(col.r,col.g,col.b);
  let k=j*145+i;
  if(i*j)indices.push(k-146,k-145,k,k-146,k,k-1)
 }
 const bell=new T.BufferGeometry();bell.setAttribute('position',new T.Float32BufferAttribute(verts,3));bell.setAttribute('color',new T.Float32BufferAttribute(colors,3));bell.setIndex(indices);bell.computeVertexNormals();
 const enamel=paint(0xffffff,41);enamel.vertexColors=true;mesh(horn,bell,enamel,0,0,0);
 tube(horn,Array.from({length:145},(_,i)=>point(i/144,1)),3.2,edge);
 for(let i=0;i<12;i++)tube(horn,Array.from({length:16},(_,j)=>point((i+.5)/12,.16+.84*j/15)),1.15,bronze);
 disk(horn,0,0,7,12,6,ink);
 // Lottery. Front-facing octagonal drum, red enamel crank and ticket chute.
 const lot=group(-340,5,-123);lot.name='lottery';lot.rotation.y=.12;
 shadow(lot,0,1,0,292,221,.86);feet(lot,78,57);
 for(const a of [[24,202,12,163,ebony],[33,195,6,154,bronze],[68,178,66,139,jade],[105,189,10,153,wood],[113,198,6,162,edge],[120,186,10,150,ebony]])slab(lot,...a);
 for(let x of [-81,81]){box(lot,x,68,70,5,63,6,bronze);for(let y of [46,88])ball(lot,x,y,75,3,edge)}
 box(lot,0,74,72,125,35,7,bronze);box(lot,0,74,77,116,27,4,ink);
 const ticket=group(0,74,78,lot);ticket.rotation.x=.78;
 box(ticket,0,0,30,77,2,61,paper);
 for(let x of [-31,31])box(ticket,x,1.2,30,2,1,56,silk);
 for(let i=-3;i<=3;i++)box(ticket,i*8,1.1,53,4,.8,1.4,bronze);
 disk(ticket,0,2,31,12,1.5,silk).rotation.x=0;
 star(ticket,0,3,31,8,paper).rotation.x=-pi/2;
 box(lot,0,154,-15,98,89,68,wood);
 const drum=group(-6,214,-10,lot);drum.rotation.z=pi/8;
 for(const [z,r,d,m] of [[0,88,106,wood],[-53,94,11,ebony],[-60,92,5,bronze],[49,94,12,ebony],[57,91,5,edge],[61,84,6,wood],[65,74,5,jade],[69,59,6,bronze],[73,54,4,paper]])disk(drum,0,0,z,r,d,m,8);
 for(let i=0;i<8;i++){
  const a=i*pi/4;
  ball(drum,sin(a)*79,cos(a)*79,65,4,edge);
  star(drum,sin(a)*65,cos(a)*65,68,5,paper).rotation.z=-a;
  const strip=box(drum,86*sin(a),86*cos(a),0,6,6,91,bronze);strip.rotation.z=-a;
 }
 const face=group(0,0,77,drum);face.rotation.z=-pi/8;
 const label=paint(0xffffff);
 label.map=texture(256,256,(c,w,h)=>{
  c.fillStyle='#f8e5c4';c.fillRect(0,0,w,h);c.translate(w/2,h/2);
  c.lineWidth=5;c.strokeStyle='#89263c';c.beginPath();c.arc(0,0,111,0,tau);c.stroke();
  c.font='900 164px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#862039';c.fillText('签',0,5)
 });
 mesh(face,new T.CircleGeometry(49,64),label,0,0,0);
 for(const x of [-88,78]){
  box(lot,x,163,-10,13,94,25,ebony);disk(lot,x,205,1,13,9,bronze);
 }
 line(lot,[76,205,-8],[105,205,-8],6,edge);
 const crank=group(105,205,-8,lot);
 line(crank,[0,0,0],[8,-49,10],6,bronze);
 line(crank,[8,-49,10],[8,-49,63],5,edge);
 ball(crank,8,-49,57,13,silk,1,1.6);
 const vinyl=group(4,116,4,gram);
 box(vinyl,12,1,0,14,1,5,paper);
 box(vinyl,48,-.9,0,33,.8,1.8,rim);
 // Both records rest in the cabinet's local frame. At the back rim the
 // nearest point is just outside the 98-unit lip. The two planes stay parallel.
 const pile=group(...gram.position.toArray());pile.rotation.y=gram.rotation.y;
 const tilt=.43,radius=54,base=radius*cos(tilt)+1.2*sin(tilt);
 const sleeves=group(0,0,0,pile);
 const discs=[-116,-56].map((x,i)=>{
  const z=99.6+radius*sin(tilt)+i*7;
  shadow(pile,x,1,z+19,118,54,.86);
  const lean=group(x,base,z,sleeves);lean.rotation.x=-tilt;
  const lp=group(0,0,0,lean);lp.rotation.z=-11*pi/180;
  const layer=(r,depth,thickness,m)=>{
   const o=cyl(lp,0,0,depth,r,thickness,m,r,72);o.rotation.x=pi/2
  };
  layer(radius,0,2.4,blackVinyl());
  ring(lp,0,0,1.18,53,.62,bronze);
  const grooves=paint(0x393341,85);
  for(let j=21;j<52;j+=2.5)ring(lp,0,0,1.19,j,.29,grooves);
  for(const a of [.55,3.69]){
   const glint=mesh(lp,new T.RingGeometry(21,51,16,1,a,.25),new T.MeshBasicMaterial({transparent:true,opacity:.11,color:0xdad4ff,depthWrite:false}),0,0,1.6)
  }
  layer(19,1.5,.55,flat(i?0xa3ddbb:0xea7681));
  ring(lp,0,0,1.83,16,.48,paper);
  star(lp,0,0,1.81,11,ink);
  layer(3,4.1,1,paper);layer(1.6,4.7,.5,ink);
  return lp
 });
 const records=[{obj:pile,action:'record',label:'叠放的黑胶唱片 · 随机换歌',discs,sleeves}];
 return {gramophone:gram,lottery:lot,drum,ticket,vinyl,crank,records};
};
