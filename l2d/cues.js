stageFX.slide(document.querySelector('.title'),-.45);
stageFX.tail(document.querySelector('.now'));
stageFX.slide(document.querySelector('.back'),-.3);
function reveal(){stageFX.slide(document.querySelector('.sheet-head'),.38);stageFX.wave('.cue,.settings>*',.48,30)}
reveal();
document.querySelector('#fold').addEventListener('click',()=>requestAnimationFrame(()=>{
 if(document.querySelector('#fold').ariaExpanded==='true')reveal()
}));
