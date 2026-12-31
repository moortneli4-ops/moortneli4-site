(()=>{
 const collection=document.querySelector('#portfolio-records')?.content;
 const tracks=collection?Array.from(collection.children,entry=>[
   entry.textContent,entry.dataset.file,entry.dataset.cover
 ]):[
  ['大耳朵睦睦'],['噶'],['哆啦A梦'],['地狱'],['天上掉下个若叶睦'],
  ["WA'HT -the f*ck。！-",'WAHT',11451],['奶龍伝説','奶龙传说',11452],['The βetaverse','betaverse',11453]
 ];
 const local=location.protocol==='file:';
 const legacy=local?'../../moortneli4-site-v2/legacy/歌单/':'/legacy/歌单/';
 const audio=new Audio();
 audio.preload=collection?'metadata':'none';
 const dock=document.querySelector('.track');
 dock.innerHTML='<button data-open aria-haspopup="dialog"><b>♫</b><span><small>唱片收藏</small><strong></strong></span></button><button data-play></button>';
 const panel=document.createElement('dialog');
 panel.className='vinyl';
 panel.setAttribute('aria-labelledby','vinyl-head');
 document.body.append(panel);
 panel.innerHTML=`
 <div class="vinyl-strip"><h2 id="vinyl-head">剧场唱片柜</h2><small>THEATRE RECORDS</small><button aria-label="关闭唱片柜" data-close autofocus>×</button></div>
 <div class="vinyl-body">
   <div class="vinyl-player">
     <div class="vinyl-jacket"><div class="vinyl-disc"></div><img alt=""></div>
     <h3 aria-live="polite"></h3><p role="status"></p>
     <input type="range" min="0" step=".1" max="1" value="0" aria-label="播放进度" data-seek disabled>
     <div class="vinyl-timing"><span>0:00</span><span>–:––</span></div>
     <div class="vinyl-control"><button data-prev aria-label="上一首">◀◀</button><button data-play></button><button data-next aria-label="下一首">▶▶</button></div>
     <label>音量<input type="range" min="0" max="1" step=".01" value=".45" data-volume><output>45%</output></label>
   </div>
   <div class="vinyl-tracks" aria-label="曲目">${tracks.map(([title],i)=>`<button data-id="${i}"><em>${String(i+1).padStart(2,'0')}</em><span>${title}</span><b></b></button>`).join('')}</div>
 </div>`;
 const $=s=>panel.querySelector(s),seek=$('[data-seek]'),volume=$('[data-volume]'),status=$('[role=status]'),cover=$('img');
 let index=0,sources=[],playing=false,version=0;
 let broken=false,context,filter,gate,timer,level=1;
 // Independent title track. Crossfade from the live position even on a quick return.
 const city=document.createElement('audio');
 city.loop=true;city.preload='none';city.volume=0;city.src='audio/memory-garden.wav';
 let inCity=false,mix=0,restoreDisc=false,fadeTimer;
 // The five-second cue is consumed by the first load, never by resume or repeat.
 let intro=1,introFrame=0;
 function fadeIntro(){
   cancelAnimationFrame(introFrame);
   const t=Math.min(1,Math.max(0,(audio.currentTime-5)/2));
   intro=t*t*(3-2*t);
   balance();
   if(t<1&&!audio.paused)introFrame=requestAnimationFrame(fadeIntro);
 }
 function balance(){
   const master=Number(volume.value);
   audio.volume=master*intro*(gate?1:level)*Math.cos(mix*Math.PI/2);
   city.volume=master*Math.sin(mix*Math.PI/2)
 }
 function cityPlay(){
   city.play().catch(e=>{if(inCity&&e.name!=='AbortError')console.warn('City theme:',e.message)})
 }
 function setCity(on){
   if(inCity===on)return;
   inCity=on;clearTimeout(fadeTimer);
   if(on){
     restoreDisc=!audio.paused;
     if(city.paused)city.currentTime=0;
     cityPlay()
   }else if(restoreDisc&&audio.paused)play();
   const start=performance.now(),from=mix;
   function fade(){
     const t=Math.min(1,(performance.now()-start)/1450);
     mix=from+((on?1:0)-from)*t*t*(3-2*t);
     balance();
     if(t<1)fadeTimer=setTimeout(fade,20);
     else if(on)audio.pause();
     else city.pause()
   }
   fade()
 }
 document.addEventListener('visibilitychange',()=>{
   if(!inCity)return;
   if(document.hidden)city.pause();else cityPlay()
 });
 let interference;
 function prepareAudio(){
   if(window.AudioContext&&!interference)try{
    context??=window.stageSound.init()||new AudioContext();context.resume();
    const rate=context.sampleRate,buf=context.createBuffer(1,Math.floor(rate*4.7),rate);
    const data=buf.getChannelData(0);
    let haze=0,hold=0,period=0,offset=0;
    for(let i=0;i<data.length;i++){
     if(i>=offset){period=Math.floor(rate/(62+Math.random()*122));offset=i+period*(3+Math.floor(Math.random()*22))}
     const k=i%period;
     haze=.87*haze+.13*(Math.random()*2-1);
     if(k===0)hold=Math.random()*.7+.25;
     const q=k/period;
     data[i]=haze*.49+hold*(Math.sin(6.283*q)*.32+Math.sin(18.85*q)*.13+Math.sin(43.98*q)*.07)
    }
    const src=context.createBufferSource(),lp=context.createBiquadFilter();
    src.buffer=buf;src.loop=true;lp.frequency.value=1200;
    interference=context.createGain();interference.gain.value=0;
    src.connect(lp).connect(interference).connect(context.destination);src.start();
   }catch{}
   // file: media can be silenced by MediaElementAudioSource's origin check.
   if(local||!window.AudioContext)return;
   try{
     context??=window.stageSound.init()||new AudioContext();
     context.resume().then(()=>{
       if(gate||context.state!=='running')return;
       const low=context.createBiquadFilter(),gain=context.createGain();
       low.type='lowpass';
       low.Q.value=-3;
       low.frequency.value=context.sampleRate/2;
       gain.gain.value=level;
       low.connect(gain).connect(context.destination);
       context.createMediaElementSource(audio).connect(low);
       filter=low;
       gate=gain;
       balance();
       updateEffect();
     }).catch(()=>{}); // Keep the element volume fallback if Web Audio is unavailable.
   }catch{}
 }
 function updateEffect(){
   clearTimeout(timer);
   const active=broken&&playing;
   if(interference)interference.gain.setTargetAtTime(active?Number(volume.value)*.34:0,context.currentTime,.18);
   if(filter)filter.frequency.setTargetAtTime(active?1250:context.sampleRate/2,context.currentTime,.135);
   let drop=false,first=true;
   function pulse(){
     const target=active ? (drop ? .035 : .15) : 1;
     const duration=active&&!first ? (drop?95+Math.random()*145:140+Math.random()*370) : 420;
     const ramp=first ? 380 : 80;
     first=false;
     if(gate){
       gate.gain.setTargetAtTime(target,context.currentTime,ramp/3500);
       if(active)timer=setTimeout(pulse,duration);
     }else{
       const start=performance.now(),from=level;
       function fade(){
         const elapsed=performance.now()-start;
         const t=Math.min(1,elapsed/ramp);
         level=t===1?target:from+(target-from)*t*t*(3-2*t);
         balance();
         if(t<1)timer=setTimeout(fade,16);
         else if(active)timer=setTimeout(pulse,Math.max(0,duration-elapsed));
       }
       fade();
     }
     drop=!drop;
   }
   if(gate||active||level!==1)pulse();
 }
 function setBroken(on){
   if(broken===!!on)return;
   broken=!!on;
   updateEffect();
 }
 const clock=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'–:––';
 function progress(){
   seek.disabled=!(audio.duration>0&&Number.isFinite(audio.duration));
   seek.max=seek.disabled?1:audio.duration;
   seek.value=audio.currentTime;
   seek.setAttribute('aria-valuetext',clock(audio.currentTime)+' / '+clock(audio.duration));
   $('.vinyl-timing span').textContent=clock(audio.currentTime);
   $('.vinyl-timing span:last-child').textContent=clock(audio.duration);
 }
 function state(on,text){
   const changed=playing!==on;
   playing=on;
   if(changed&&broken)updateEffect();
   status.textContent=text;
   panel.classList.toggle('spinning',on);
   dock.querySelector('small').textContent=on?'NOW PLAYING':'唱片收藏';
   for(const b of [dock.querySelector('[data-play]'),$('[data-play]')]){
     b.textContent=on?'Ⅱ':'▶';
     b.setAttribute('aria-label',on?'暂停':'播放');
     b.title=on?'暂停':'播放';
   }
   panel.querySelectorAll('[data-id]').forEach(b=>{
     const i=Number(b.dataset.id);
     b.setAttribute('aria-current',String(i===index));
     b.querySelector('b').textContent=i===index?(on?'♫':'◆'):'';
   });
   window.dispatchEvent(new CustomEvent('vinylchange',{detail:{playing:on,index,title:tracks[index][0]}}));
 }
 function load(i,opening=false){
   cancelAnimationFrame(introFrame);
   intro=opening?0:1;
   balance();
   version++;
   audio.pause();
   index=(i+tracks.length)%tracks.length;
   const [title,file=title,jacket]=tracks[index];
   const path=encodeURIComponent(file);
   sources=collection?['portfolio/audio/'+path+'.mp3']:['audio/'+path+'.mp3',(local?'../../legacy-archive/歌单/':legacy)+path+'.wav'];
   audio.src=sources.shift();
   if(opening)audio.currentTime=5;
   cover.src=collection?jacket:(jacket?'./chart/jackets/'+jacket+'.jpg':'audio/'+path+'.jpg');
   dock.querySelector('strong').textContent=$('h3').textContent=title;
   dock.querySelector('[data-open]').setAttribute('aria-label','打开唱片柜 · '+title);
   state(false,'唱片就绪');progress();
 }
 async function play(){
   const ticket=++version;
   prepareAudio();
   state(false,'正在落针…');
   try{await audio.play()}
   catch(e){
     if(ticket!==version||e.name==='AbortError')return;
     if(sources.length&&e.name==='NotSupportedError'){
       audio.src=sources.shift();
       return play();
     }
     state(false,'未能播放，请重试或换一首');
     if(!panel.open&&!document.querySelector('dialog[open]'))open();
   }
 }
 function toggle(){
   if(audio.paused)play();
   else {version++;audio.pause()}
 }
 function change(i){load(i);play()}
 function open(){if(!panel.open)panel.showModal();progress()}
 function setVolume(){
   balance();
   $('output').textContent=Math.round(Number(volume.value)*100)+'%';
 }
 audio.onplaying=()=>{
   if(audio.paused)return;
   if(intro<1)fadeIntro();
   state(true,'正在播放');
 };
 audio.onpause=()=>{if(audio.paused&&!audio.ended)state(false,'已暂停')};
 audio.onended=()=>change(index+1);
 audio.onloadedmetadata=audio.ondurationchange=audio.ontimeupdate=progress;
 seek.oninput=()=>{if(!seek.disabled){cancelAnimationFrame(introFrame);intro=1;balance();audio.currentTime=Number(seek.value)}};
 volume.oninput=setVolume;
 dock.querySelector('[data-open]').onclick=open;
 dock.querySelector('[data-play]').onclick=toggle;
 $('[data-play]').onclick=toggle;
 $('[data-prev]').onclick=()=>change(index-1);
 $('[data-next]').onclick=()=>change(index+1);
 $('[data-close]').onclick=()=>panel.close();
 panel.onclick=e=>{
   const b=e.target.closest('[data-id]');
   if(b){const i=Number(b.dataset.id);if(i===index)toggle();else change(i)}
   if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}
 };
 panel.addEventListener('keydown',e=>e.stopPropagation());
 window.vinyl={open,toggle,setBroken,setCity,stop(){inCity=false;clearTimeout(fadeTimer);audio.pause();city.pause();context?.suspend()},shuffle(){change(index+1+Math.floor(Math.random()*(tracks.length-1)))},get playing(){return playing}};
 setVolume();load(0,!!collection);
 if(collection)panel.querySelectorAll('[data-id]').forEach((row,i)=>{
   const thumb=document.createElement('img');
   thumb.width=thumb.height=36;thumb.alt='';thumb.src=tracks[i][2];
   row.querySelector('em').after(thumb);
 });
})();
