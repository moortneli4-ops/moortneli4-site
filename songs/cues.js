(()=>{
 const panel=document.querySelector('#filters'),app=document.querySelector('#app');
 function results(){
   stageFX.slide(document.querySelector('.summary'),.28);
   stageFX.wave('.song, #empty',.3,32,5);
 }
 function show(){
   stageFX.slide(panel,-.75);
   stageFX.slide(document.querySelector('#fold'),-.55);
   results();
 }
 if(!app.hidden)show();
 else{
   const observer=new MutationObserver(()=>{if(!app.hidden){observer.disconnect();show()}});
   observer.observe(app,{attributes:true,attributeFilter:['hidden']});
 }
 panel.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   const id=b.parentNode.id;
   requestAnimationFrame(()=>{
     const now=Array.from(panel.querySelectorAll('button')).find(x=>x.parentNode.id===id&&x.textContent===b.textContent);
     if(now){now.focus({preventScroll:true});stageFX.pop(now)}
     results()
   })
 },true);
 document.addEventListener('click',e=>{
   if(e.target.closest('#clear,#removed,.song .pill,.song .genre,.song .bpm'))results();
   if(e.target.closest('#fold')&&!panel.offsetHeight)results();
 });
})();
