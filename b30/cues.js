stageFX.slide(document.querySelector('#drop'),-.6);
stageFX.slide(document.querySelector('.summary'),.65);
stageFX.slide(document.querySelector('.sheets'),-.42,45);
stageFX.tail(document.querySelector('.filters'));
stageFX.wave('.row,.empty-list',.4,80,4);
document.addEventListener('click',e=>{
 if(e.target.closest('[data-sheet],#sheet-add')){
   stageFX.slide(document.querySelector('.summary'),.42);
   stageFX.tail(document.querySelector('.filters'));
 }
 if(e.target.closest('[data-sheet],#sheet-add,[data-fill],[data-trust],#sort-now'))stageFX.wave('.row,.empty-list',.35,48,5);
 if(e.target.closest('#add-score,#undo'))stageFX.tail(document.querySelector('.row.is-on')||document.querySelector('.row'));
 if(e.target.closest('#boxes'))stageFX.pop(document.querySelector('#stage'));
});
new MutationObserver(()=>{if(!document.querySelector('#modal').hidden)stageFX.pop(document.querySelector('.modal-card'))}).observe(document.querySelector('#modal'),{attributes:true,attributeFilter:['hidden']});
