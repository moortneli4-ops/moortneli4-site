stageFX.slide(document.querySelector('.toolbar'),-.7);
stageFX.tail(document.querySelector('#drawer-tab'));
function deal(){stageFX.cascade('.card');stageFX.wave('.group-head',.55)}
if(document.querySelector('.card'))deal();
else {const observer=new MutationObserver(()=>{observer.disconnect();deal()}); observer.observe(document.querySelector('#groups'),{childList:true})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer.classList.contains('is-open'))setDrawer(false)})
