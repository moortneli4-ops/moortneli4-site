(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), running=new WeakMap();
 function tween(el,keys,duration=400,delay=0){
   if(!el||reduced.matches||!el.animate)return;
   running.get(el)?.cancel();
   const a=el.animate(keys,{duration,delay,fill:'backwards'});
   running.set(el,a);
 }
 // Translate independently of the resting tilt and any FLIP transform.
 function slide(el,dir=1,delay=0){
   const x=Math.min(innerWidth*.095,108)*dir;
   tween(el,[
     {translate:x+'px 0',opacity:.18,easing:'cubic-bezier(.2,.68,.29,1)'},
     {translate:-x*.06+'px 0',opacity:1,offset:.62,easing:'ease-out'},
     {translate:'0 0',opacity:1}
   ],340,delay);
 }
 function pop(el,delay=0){
   tween(el,[.93,.97,1.045,1.025,1].map(x=>({scale:String(x)})),210,delay)
 }
 function tail(el){slide(el,.26,56)}
 // Only animate the leading visible group. Long lists never wait for a queue.
 function wave(selector,dir=.4,delay=0,limit=8){
   if(reduced.matches)return;
   let i=0;
   for(const el of document.querySelectorAll(selector)){
     const r=el.getBoundingClientRect();
     if(r.top>innerHeight)break;
     if(!r.height||r.bottom<0)continue;
     slide(el,dir,delay+i*24);
     if(++i>=limit)break;
   }
 }
 function cascade(selector){wave(selector,.44,55)}
 window.stageFX={slide,pop,tail,cascade,tween,wave};
 slide(document.querySelector('.bill .back'),-.4);
 slide(document.querySelector('.bill .play'),-.65,25);
 slide(document.querySelector('.bill .act'),-.4,65);
 slide(document.querySelector('.bill .find'),.6,50);
 document.addEventListener('click',e=>{
   const el=e.target.closest('button,[role=tab],.back');
   if(el)pop(el)
 })
})();
