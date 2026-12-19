// IV · The studio after the collapse
window.buildRuins=({T,scene,group,mesh,paint,box,ball,cyl,tube,line,ring,star,shadow})=>{
 const root=group(0,5,0,scene),P=Math.PI;
 const [ink,coal,wood,rust,splinter,red,green,teal,paper,tape]=
  [0x16121b,0x342833,0x66382f,0x99523c,0xc68b5e,0x88283a,0x21433f,0x537b70,0xd5bd94,0x552330].map(c=>paint(c));
 const brass=paint(0xb99059,38),nickel=paint(0xa8a295,42);
 function prop(x,y,z,yaw,roll=0,pitch=0,parent=root){
  const g=group(x,y,z,parent);
  g.rotation.set(pitch,yaw,roll,'YZX');
  return g
 }
 function disk(g,x,y,z,r,h,m){return cyl(g,x,y,z,r,h,m,r,32).rotateX(P/2)}
 shadow(root,0,1,0,1120,550);
 for(const [x,z,w,d] of [[-170,35,490,255],[143,5,454,290],[311,129,330,136],[-352,85,243,140],[0,180,320,125]])
  shadow(root,x,1,z,w,d);

 // A fractured proscenium flat trapped behind the desk.
 const flat=prop(54,107,-130,-.17,-.31,-.36);
 box(flat,0,0,0,407,109,13,green);
 for(const s of [-1,1]){
  box(flat,0,s*51,7,416,11,12,wood);
  box(flat,0,s*44,9,403,3,4,brass);
  box(flat,s*197,0,9,12,111,8,rust)
 }
 star(flat,100,0,9,38,brass,5);
 star(flat,152,19,9,11,paper);
 tube(flat,[[-184,55,15],[-95,2,24],[13,52,19],[84,-39,19],[145,-63,27],[202,-41,14]],2,ink);
 for(const [x,y] of [[13,52],[84,-39],[145,-63],[202,-41]])ball(flat,x,y-6,19,7,paper,1.35);

 // Both halves retain the same splinter profile, with the second half folded down.
 function slab(g,side,len){
  const path=new T.Shape();
  path.moveTo(0,-80);
  for(const [i,dx] of [0,20,-14,10,-25,5,-8,23,-11,0].entries())
   path.lineTo(side*len+dx,-80+i*160/9);
  path.lineTo(0,80);path.closePath();
  mesh(g,new T.ExtrudeGeometry(path,{depth:14,bevelEnabled:false}),wood,0,7,0).rotateX(P/2);
  box(g,side*(len-16)/2,1,80,len-16,4,3,brass);
  for(const z of [-63,66])box(g,side*(len-35)/2,-16,z,len-35,20,13,rust);
  for(const z of [-40,0,40])box(g,side*(len-30)/2,7,z,len-30,1,1,ink)
 }
 const left=prop(-313,19,8,.04,.292);
 slab(left,1,335);
 for(const z of [-63,64]){
  const leg=prop(275,-17,z,0,-.18,0,left);
  cyl(leg,0,-40,0,13,82,wood,8,10);
  cyl(leg,0,-73,0,10,13,brass,10,10)
 }
 const right=prop(227,16,42,-.11,-.356);
 slab(right,-1,209);
 const leg=prop(-322,13,123,.44,-1.55);
 cyl(leg,0,0,0,12,132,wood,8,10);
 cyl(leg,0,51,0,14,11,brass);

 // The receiver has landed upside down, its broken grille exposing a loose wire.
 const radio=prop(191,70,-4,0,P,0,left);
 box(radio,0,0,0,259,126,108,wood);
 box(radio,0,0,54,248,115,6,brass);
 box(radio,0,0,57,241,108,6,coal);
 for(const x of [-65,65]){
  disk(radio,x,11,61,40,6,ink);
  ring(radio,x,11,64,37,3,brass);
  disk(radio,x,11,65,29,3,green);
  disk(radio,x,11,68,13,5,ink);
  for(let i=-3;i<=3;i++){
   if(x<0&&Math.abs(i)<2)continue;
   box(radio,x+i*9,11,72,4,67-i*i*3,5,rust).rotation.z=x<0&&i===2?.38:0
  }
  disk(radio,x,-38,64,11,11,brass);
  disk(radio,x,-38,71,8,5,red)
 }
 box(radio,0,-36,61,87,17,4,ink);
 for(let i=-6;i<=6;i++)box(radio,i*6,-35,64,2,i%3?5:10,1,paper);
 box(radio,16,-36,65,2,15,2,red);
 tube(radio,[[-65,16,70],[-73,3,90],[-53,43,96],[-32,66,97],[-26,48,90]],2,red);
 for(const x of [-100,100])box(radio,x,-67,0,26,9,69,ink);
 tube(radio,[[115,-53,-32],[146,-87,-32],[202,-80,-21],[236,-113,-8]],2,nickel);

 const speaker=prop(81,105,18,-.25,-.36,-.09);
 box(speaker,0,0,0,131,177,105,green);
 box(speaker,0,0,54,119,164,6,ink);
 for(const [y,r] of [[30,44],[-48,24]]){
  disk(speaker,0,y,58,r,6,coal);
  ring(speaker,0,y,62,r,3,teal);
  ring(speaker,0,y,64,r*.79,4,ink);
  ball(speaker,0,y,63,r*.36,ink,1,.58)
 }
 for(const y of [-81,81])box(speaker,0,y,53,131,7,12,brass);
 tube(root,[[83,179,57],[44,131,93],[35,41,130],[65,5,172],[143,4,188],[170,4,230],[71,4,261],[-4,4,220],[24,4,193],[134,5,236],[207,4,265]],3.6,ink);
 line(root,[207,4,265],[231,5,262],5,brass);
 line(root,[231,5,262],[248,5,260],2,nickel);
 tube(root,[[-244,110,83],[-241,48,110],[-179,4,149],[-112,5,171],[-149,5,221],[-238,5,200],[-324,4,191],[-443,4,221],[-492,4,185],[-451,4,161]],3,ink);
 tube(root,[[-393,4,26],[-480,4,62],[-511,5,131],[-434,5,158],[-363,5,109],[-285,6,172],[-202,6,165]],2,red);

 // The stand broke at the hinge, leaving the mic in its bent cradle.
 const mic=prop(236,39,143,-.29,1.42);
 ball(mic,0,0,0,34,ink,1.4,.92);
 for(let i=-4;i<=4;i++)ring(mic,0,i*9,0,34-i*i*.73,3,brass).rotateX(P/2);
 tube(mic,[[-43,5,0],[-42,-36,0],[-26,-51,0],[30,-52,0],[44,-35,0],[44,4,0]],5,rust);
 cyl(mic,0,-115,0,6,130,nickel);
 cyl(mic,0,-172,0,9,21,ink);
 cyl(root,365,9,7,57,15,ink);
 cyl(root,365,19,7,39,8,brass);
 line(root,[365,20,7],[332,57,35],8,wood);
 tube(root,[[256,36,166],[300,6,197],[434,4,167],[471,4,80],[411,4,69],[392,5,142],[503,4,148],[545,4,108]],3,ink);

 function cassette(x,y,z,angle,m){
  const g=prop(x,y,z,angle,0,-P/2);
  box(g,0,0,0,69,44,9,m);
  box(g,0,4,5,60,26,2,paper);
  box(g,0,4,6,45,14,2,ink);
  for(const u of [-15,15]){
   disk(g,u,4,7,6,2,brass);
   disk(g,u,4,8,3,2,ink)
  }
  box(g,0,-16,5,40,7,3,coal)
 }
 cassette(-89,5,242,.3,green);
 cassette(-302,5,222,-.47,red);
 cassette(406,5,221,.58,ink);
 tube(root,[[-85,4,255],[-137,4,280],[-221,4,267],[-234,4,227],[-186,4,231],[-209,5,274],[-286,4,251]],1.8,tape);

 // Fixed scatter keeps the same wreckage on every visit.
 let seed=417;
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<89;i++){
  const x=rnd()*1000-500,z=rnd()*345-85;
  if(Math.abs(x)<165&&z<116)continue;
  const length=7+46*rnd()**2;
  const piece=box(root,x,2+rnd()*2,z,length,3+rnd()*4,length*(.12+rnd()*.43),[wood,splinter,teal,rust,coal,brass][i%6]);
  piece.rotation.y=rnd()*P
 }
 for(const [x,z,a] of [[-413,4,.46],[279,48,-.63],[232,-67,-.84],[-113,115,.22],[324,-51,.4]]){
  const beam=prop(x,21,z,a,.17);
  box(beam,0,0,0,203,11,29,wood);
  box(beam,0,6,9,200,2,4,brass)
 }
 root.visible=false;
 return root
};
