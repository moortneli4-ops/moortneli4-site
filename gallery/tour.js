(() => {
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const html=document.documentElement,scene=html.dataset.tourScene||'riven';
const themes={
 riven:{title:'裂境朝圣',bg:'radial-gradient(ellipse at 50% 42%,#31554f,#101f25 57%,#0b1419)',ink:'#a0ead9',hue:110},
 duo:{title:'多次元宇宙融合論',bg:'radial-gradient(ellipse at 50% 42%,#26375c,#111a35 56%,#0d1425)',ink:'#c1cdff',hue:67},
 pearl:{title:'珍珠融雪',bg:'radial-gradient(ellipse at 50% 42%,#594b3e,#1c2746 56%,#0a1124)',ink:'#f4d28b',hue:165}
};
if(html.classList.contains('tour-incoming')){
 const reveal=()=>{if(html.classList.contains('tour-reveal'))return;html.classList.add('tour-reveal');setTimeout(()=>{html.classList.remove('tour-incoming','tour-reveal');try{const u=new URL(location.href);u.searchParams.delete('tour');history.replaceState(null,'',u.href)}catch{}},reduced?30:900)};
 const wait=()=>{if(scene==='riven'?document.querySelector('#loading')?.hidden:window.ready===true)reveal();else requestAnimationFrame(wait)};
 wait();setTimeout(reveal,16000);
}
let leaving=false;
for(const arrow of document.querySelectorAll('a[data-tour-next]')){
 arrow.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();if(leaving)return;leaving=true;arrow.setAttribute('aria-disabled','true');
   const next=themes[arrow.dataset.tourNext];if(!next){location.replace(arrow.href);return}
   const dest=new URL(arrow.href);dest.searchParams.set('tour','1');
   if(reduced){location.replace(dest.href);return}
   const audio=document.querySelector('audio');if(audio)audio.pause();window.galleryPearl?.pause?.();
   const veil=document.createElement('div');veil.id='tourVeil';veil.style.background=themes[scene].bg;
   veil.innerHTML='<div class="tour-target"></div><div class="tour-ray"></div><div class="tour-name"></div>';
   veil.querySelector('.tour-target').style.background=next.bg;
   const name=veil.querySelector('.tour-name');name.textContent=next.title;name.style.color=next.ink;
   document.body.append(veil);
   for(const el of document.querySelectorAll('.gallery-head,#workspace,#motionPanel,.bottom,#layout,#vocal,#pvBar,#strip,#pearlWorkspace,#layers,#pearlBottom')) el.animate([{filter:'hue-rotate(0deg) brightness(1)'},{filter:'hue-rotate('+next.hue+'deg) brightness(.58)'}],{duration:1050,easing:'cubic-bezier(.32,.02,.2,1)',fill:'forwards'});
   const a=veil.animate([{opacity:0,offset:0},{opacity:.45,offset:.32},{opacity:1,offset:1}],{duration:1050,easing:'ease-in-out',fill:'forwards'});
   veil.querySelector('.tour-target').animate([{opacity:0},{opacity:1}],{duration:1050,easing:'ease-in-out',fill:'forwards'});
   veil.querySelector('.tour-ray').animate([{opacity:0,transform:'translateX(-55%)'},{opacity:.65,transform:'translateX(0%)',offset:.5},{opacity:0,transform:'translateX(55%)'}],{duration:1050,fill:'forwards'});
   name.animate([{opacity:0,offset:0},{opacity:0,offset:.38},{opacity:1,offset:1}],{duration:1050,easing:'ease',fill:'forwards'});
   a.finished.then(()=>location.replace(dest.href)).catch(()=>location.replace(dest.href));
 });
}
})();
