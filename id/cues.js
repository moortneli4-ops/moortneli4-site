(()=>{
 const nav=document.querySelector('.pages'),info=nav.querySelector('small');
 const enterRows=delay=>{
   stageFX.slide(rowsEl.children.length ? rowsEl : tableEmpty,.32,delay);
 };
 for(const id of ['show-empty','show-official']){
   document.getElementById(id).addEventListener('change',()=>enterRows(20));
 }
 const show=()=>{
   stageFX.slide(nav,-.65);
   stageFX.cascade('.stats button');
   stageFX.slide(document.querySelector('#page-list .toolbar'),.45,48);
   enterRows(80)
 };
 if(!app.hidden)show();else{const init=new MutationObserver(()=>{init.disconnect();show()});init.observe(app,{attributes:true})}
 document.addEventListener('keydown',e=>{
   if(e.target.matches('tr[data-id]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
 });
 function hint(){
   info.textContent=screen==='list'?'点行填表 · 横滑看谱师和说明':screen==='import'?'手动填写或从文件夹导入':'查看预留范围与可用间隔';
 }
 hint();
 nav.addEventListener('click',hint);
 document.querySelector('#q').addEventListener('input',hint);
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-page],[data-mode],tr[data-id],#range-go');
   if(!el)return;
   hint();
   if(el.matches('[data-mode]')){
     const fresh=Array.from(document.querySelectorAll('[data-mode]')).find(x=>x.dataset.mode===el.dataset.mode&&x.dataset.filter===el.dataset.filter);
     fresh?.focus({preventScroll:true});stageFX.pop(fresh)
   }
   if(el.matches('[data-page],tr')){
     const dir=screen==='import'?-.55:.55;
     stageFX.wave('#page-'+screen+' .reg-block, #page-'+screen+' .zone, #page-'+screen+' .toolbar',dir);
     if(screen==='list')enterRows(48);
     stageFX.pop(nav.querySelector('.is-on'));
     if(screen==='import')stageFX.tail(document.querySelector('#entry .actions'));
     if(el.matches('tr'))document.querySelector('#f-id').focus({preventScroll:true})
   }else {stageFX.pop(document.querySelector('#view-label'));enterRows(20)}
 })
})();

// Put the visual header outside the horizontal scroller so native sticky can
// follow the page. The original thead keeps the table accessible and sized.
(()=>{
 const wrap=document.querySelector('#page-list .table-wrap');
 const bill=document.querySelector('.bill');
 const columns=Array.from(wrap.querySelectorAll('thead th'));
 const bar=document.createElement('div');
 bar.className='column-bar';
 bar.setAttribute('aria-hidden','true');
 const labels=columns.map(th=>{
   const label=document.createElement('span');
   label.textContent=th.textContent;
   bar.append(label);
   return label;
 });
 wrap.before(bar);
 function syncX(){
   if(bar.scrollLeft!==wrap.scrollLeft) bar.scrollLeft=wrap.scrollLeft;
 }
 function size(){
   if(!wrap.clientWidth)return;
   const widths=columns.map(th=>th.getBoundingClientRect().width);
   const height=columns[0].getBoundingClientRect().height;
   bar.style.top=bill.getBoundingClientRect().height+'px';
   bar.style.height=height+'px';
   bar.style.marginBottom=-height+'px';
   labels.forEach((el,i)=>el.style.width=widths[i]+'px');
   syncX();
 }
 const resize=new ResizeObserver(size);
 [wrap,bill,...columns].forEach(el=>resize.observe(el));
 wrap.addEventListener('scroll',syncX,{passive:true});
 size();
})();
