// A miniature stage performance. Time is in seconds and may jump after a tab sleeps.
(()=>{
 const backgrounds=new WeakMap();
 const x=(lane,t)=>320+(lane-8)*(8+28*t),y=t=>45+290*t;
 function poly(c,color,...points){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
  c.closePath();c.fillStyle=color;c.fill()
 }
 function label(c,s,a,b,size,color='#fff9dd'){
  c.fillStyle=color;c.textAlign='center';c.font='italic 900 '+size+'px Arial,sans-serif';
  c.fillText(s,a,b)
 }
 function sheet(c,l,r,t,u,color,shift=0){
  poly(c,color,x(l,t),y(t),x(r,t),y(t),x(r+shift,u),y(u),x(l+shift,u),y(u))
 }
 function backdrop(){
  const el=document.createElement('canvas');el.width=640;el.height=360;
  const c=el.getContext('2d');
  c.fillStyle='#36122c';c.fillRect(0,0,640,360);
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(640,0);c.scale(-1,1)}
   for(let i=0;i<6;i++){
    const a=30+i*39;
    poly(c,i%2?'#7d2842':'#5e1737',a-20,0,a+20,0,a-95,300,a-150,300);
    poly(c,'#ffca7640',a,0,a+3,0,a-113,300,a-116,300);
   }
   poly(c,'#7bffe743',215,0,247,0,0,256,0,175);
   for(let i=0;i<11;i++){
    const a=(i*77)%188,b=62+(i*59)%140;
    poly(c,'#fed984',a-7,b,a,b-10,a+7,b,a,b+10)
   }
   c.restore()
  }
  sheet(c,-.24,16.24,0,1.25,'#ffe5aa');
  sheet(c,0,16,0,1.25,'#21182f');
  for(let i=0;i<16;i+=2){
   sheet(c,i,i+2,0,1.25,i%4?'#2a243e':'#1a2035');
   sheet(c,i,i+.05,0,1.25,'#ab9fac88')
  }
  c.fillStyle='#111027';c.fillRect(0,0,640,43);
  poly(c,'#1d6860',0,0,197,0,169,42,0,42);
  poly(c,'#863883',433,0,640,0,640,42,461,42);
  label(c,'NOCTURNE',90,30,25);label(c,'MASTER  14+',545,30,24);
  c.fillStyle='#f6dc92';c.fillRect(0,42,640,3);
  return el
 }
 // Per half-beat: left edge, width, note type, length and bend.
 const phrase=[[1,4,'slide',3,4],[11,4],[10,3,'air'],[0,4],[10,4,'hold',3],
  [3,3],[0,4,'air'],[5,4],[10,4,'slide',3,-4],[1,4],[2,3,'air'],[12,4],
  [1,5,'hold',3],[10,4],[12,4,'air'],[7,4]];
 window.drawScore=function(c,w,h,beat=0){
  let bg=backgrounds.get(c);
  if(!bg){bg=backdrop();backgrounds.set(c,bg)}
  c.save();c.scale(w/640,h/360);c.drawImage(bg,0,0);
  const clock=beat*4.8,head=Math.floor(clock),phase=clock-head;
  const lights=new Float32Array(16);
  let lift=-1;
  label(c,String(100000+head%90000*10).padStart(7,'0'),320,32,31);
  const progress=n=>Math.min(1,Math.max(0,1-(n-clock)/8))**1.6;
  for(let n=head+8;n>head;n--)if(n%2===0){
   const t=progress(n);sheet(c,0,16,t,t+.008,'#d7c4f04d')
  }
  sheet(c,0,16,.98,1.02,'#ff945a');sheet(c,0,16,.99,1.005,'#fffed6');
  for(let n=head+8;n>=head-3;n--){
   const [l,d,kind,len=0,bend=0]=phrase[(n+16)%16];
   if(clock>=n+len+.55)continue;
   const t=progress(n),u=progress(n+len),a=l+(len?bend*Math.max(0,Math.min(1,(clock-n)/len)):0);
   const left=x(a,t),right=x(a+d,t),mid=(left+right)/2,b=y(t);
   if(len&&clock<n+len){
    const shift=l+bend-a;
    sheet(c,a,a+d,t,u,'#fff9dc',shift);
    sheet(c,a+.12,a+d-.12,t,u,kind==='slide'?'#09b9ff':'#ff9e20',shift);
    sheet(c,a+.45,a+d-.45,t,u,'#ffffff4d',shift)
   }
   if(clock>=n){
    const rise=Math.max(0,clock-n-len);
    for(let i=Math.round(a);i<Math.round(a)+d;i++)lights[i]=Math.max(lights[i],1-rise/.55);
    c.save();c.globalAlpha=1-rise/.55;
    poly(c,'#fff6aabb',left,b+5,right,b+5,right+10,b-41-70*rise,mid,b-19-70*rise,left-10,b-41-70*rise);
    c.fillStyle='#fffccb';c.fillRect(left,b-5,right-left,10);
    c.restore();continue
   }
   const thick=5+12*t;
   c.fillStyle='#fff4cf';c.fillRect(left,b-thick,right-left,thick);
   c.fillStyle=len?'#ffb61a':'#ff2852';c.fillRect(left+2,b-thick+2,right-left-4,thick-3);
   if(kind==='air'){
    const k=12+24*t;
    poly(c,'#51ff70',mid-k,b-thick,mid,b-thick-k,mid+k,b-thick,mid,b-thick-k*.32);
    poly(c,'#efffe3',mid-k*.7,b-thick-3,mid,b-thick-k*.8,mid+k*.7,b-thick-3,mid,b-thick-k*.56)
   }
  }
  for(let k=0;k<4;k++)if(phrase[(head-k+16)%16][2]==='air')lift=(phase+k)/4;
  c.globalAlpha=.83;
  label(c,'COMBO',320,141,18,'#ffe9aa');
  label(c,String(100+head%900),320,184,43+4*(1-phase));
  c.restore();
  return {lights,lift}
 }
})();
