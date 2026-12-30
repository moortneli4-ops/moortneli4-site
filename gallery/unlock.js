(() => {
const KEY='riven.gallery.unlock.seen.v6',CUT=1565/60,OPEN=1583/60,COUNT=18;
const html=document.documentElement,overlay=document.getElementById('unlockOverlay'),video=document.getElementById('unlockVideo'),door=document.getElementById('unlockDoor'),ctx=door.getContext('2d'),back=document.getElementById('unlockBackdrop'),skip=document.getElementById('unlockSkip'),sound=document.getElementById('unlockSound'),status=document.getElementById('unlockStatus'),retry=document.getElementById('unlockRetry'),play=document.getElementById('unlockPlay'),entryScene=document.getElementById('unlockEntryScene'),entryCard=document.getElementById('unlockEntryCard');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let first=html.classList.contains('unlock-first'),active=false,opening=false,visible=false,preparing=null,images=null,loadFailed=false,raf=0,runningId=0,lastFrame=-1,waiting=false;
function seen(){try{localStorage.setItem(KEY,'1')}catch{try{sessionStorage.setItem(KEY,'1')}catch{}}}
function markStage(){try{song.pause();stopTurnLoop();repeat=false;on(document.getElementById('loop'),false);followMusic(true);camera(0);layer.value='';on(lane,false);on(clay,false);seek(0);draw()}catch(e){console.warn('Scene reset deferred',e)}}
function assets(){
 if(preparing)return preparing;
 preparing=Promise.all(Array.from({length:COUNT},(_,i)=>{const im=new Image();im.src='unlock/door-'+String(i).padStart(2,'0')+'.webp';return im.decode().then(()=>im)})).then(v=>{images=v}).catch(()=>{loadFailed=true});
 return preparing;
}
function hideUI(){visible=false;overlay.hidden=true;overlay.classList.remove('opening','entry-depart');overlay.removeAttribute('data-entry');entryScene.hidden=true;entryCard.disabled=false;door.hidden=true;ctx.clearRect(0,0,door.width,door.height);back.style.opacity='1';overlay.style.opacity='1';html.classList.remove('unlock-first');status.hidden=true;sound.hidden=true;}
function endAll(){active=false;opening=false;waiting=false;cancelAnimationFrame(raf);video.pause();hideUI();}
function skipAll(){++runningId;first=false;seen();endAll();markStage();}
function sceneReady(){return document.getElementById('loading')?.hidden===true}
function showDoor(t){
 if(!opening){opening=true;overlay.classList.add('opening');door.hidden=false;markStage();}
 const i=Math.min(COUNT-1,Math.max(0,Math.floor((t-CUT)*60+1e-6)));
 if(i!==lastFrame){lastFrame=i;ctx.clearRect(0,0,door.width,door.height);if(images?.[i])ctx.drawImage(images[i],0,0,door.width,door.height)}
 back.style.opacity=String(Math.max(0,1-(t-CUT)/(OPEN-CUT)));
}
function frame(id){
 if(!active||id!==runningId)return;const t=video.currentTime;
 if(t>=CUT&&visible){
  if(!sceneReady()||(!images&&!loadFailed)){
    if(!waiting){waiting=true;video.pause();video.currentTime=CUT;}
    if(sceneReady()&&(images||loadFailed)){waiting=false;video.play().catch(()=>{video.muted=true;video.play().catch(skipAll)})}
  }else if(waiting){waiting=false;video.play().catch(skipAll)}
  if(sceneReady()&&images){
    if(t<OPEN)showDoor(t);else hideUI();
  }else if(sceneReady()&&loadFailed){hideUI()}
 }
 if(video.ended){endAll();return}
 raf=requestAnimationFrame(()=>frame(id));
}
async function start(){
 const wasEntry=first&&overlay.hasAttribute('data-entry');const id=++runningId;cancelAnimationFrame(raf);video.pause();active=true;opening=false;visible=true;waiting=false;lastFrame=-1;door.hidden=true;back.style.opacity='1';ctx.clearRect(0,0,door.width,door.height);
 overlay.hidden=false;overlay.classList.remove('opening');sound.hidden=true;overlay.removeAttribute('data-boot');retry.textContent='播放';
 if(wasEntry){status.hidden=false;entryCard.disabled=true;overlay.classList.add('entry-depart');setTimeout(()=>{if(id===runningId){overlay.removeAttribute('data-entry');overlay.classList.remove('entry-depart');entryScene.hidden=true;status.hidden=true;entryCard.disabled=false}},reduce?30:520)}
 else{overlay.removeAttribute('data-entry');entryScene.hidden=true;status.hidden=true}
 try{song.pause();video.volume=song.volume}catch{video.volume=.72}
 if(first||reduce){overlay.style.opacity='1';markStage()}else{overlay.style.opacity='0';requestAnimationFrame(()=>{overlay.style.opacity='1'});setTimeout(()=>{if(id===runningId&&active)markStage()},330)}
 first=false;html.classList.remove('unlock-first');assets();
 if(!video.getAttribute('src')){video.src='unlock/intro.mp4';video.preload='auto'}
 else video.currentTime=0;
 video.muted=false;
 try{await video.play();if(id!==runningId)return;seen()}
 catch(e){
  if(id!==runningId)return;
  video.muted=true;try{await video.play();sound.hidden=false;seen()}catch(err){status.hidden=false;status.querySelector('p').textContent='点击播放解禁演出';return}
 }
 if(id!==runningId)return;raf=requestAnimationFrame(()=>frame(id));
}
play.addEventListener('click',start);
retry.addEventListener('click',start);entryCard.addEventListener('click',start);skip.addEventListener('click',skipAll);
sound.addEventListener('click',()=>{video.muted=false;sound.hidden=true;video.play().catch(()=>{video.muted=true;sound.hidden=false})});
video.addEventListener('ended',endAll);
video.addEventListener('error',()=>{if(active){status.hidden=false;status.querySelector('p').textContent='演出资源未能载入，可跳过后重试';}});
window.addEventListener('pagehide',()=>{video.pause()});
window.addEventListener('keydown',e=>{if(!visible)return;if(first&&!active&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();e.stopImmediatePropagation();start();return}if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();skipAll()}else if(e.code==='Space'||e.code.startsWith('Arrow')){e.preventDefault();e.stopImmediatePropagation()}},true);
try{song.addEventListener('play',()=>{if(active&&!visible){++runningId;endAll()}})}catch{}
window.galleryUnlock={start,skip:skipAll,isActive:()=>active,isVisible:()=>visible,cut:CUT,open:OPEN,frame:()=>lastFrame,assetsReady:()=>!!images};
if(first){
 visible=true;overlay.hidden=false;overlay.setAttribute('data-entry','');overlay.style.opacity='1';back.style.opacity='1';status.hidden=false;entryScene.hidden=false;entryCard.disabled=false;markStage();
 video.src='unlock/intro.mp4';video.preload='auto';assets();
 entryCard.focus({preventScroll:true});
}
})();
