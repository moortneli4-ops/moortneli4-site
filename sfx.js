/* Short, locally synthesized stage Foley. All times are on the audio clock. */
window.stageSound=(()=>{
 let ctx,bus,noise,enabled=true;
 const recent=new Map(),quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const volume=()=>Number(document.querySelector('[data-volume]')?.value??.45);
 function level(){
  if(bus)bus.gain.setTargetAtTime(enabled?volume()*.84:0,ctx.currentTime,.012)
 }
 function init(){
  if(!window.AudioContext)return;
  if(!ctx){
   ctx=new AudioContext();
   const comp=ctx.createDynamicsCompressor();
   comp.threshold.value=-17;comp.knee.value=8;comp.ratio.value=7;comp.attack.value=.003;comp.release.value=.13;
   bus=ctx.createGain();bus.gain.value=enabled?volume()*.84:0;
   bus.connect(comp).connect(ctx.destination);
   noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.4),ctx.sampleRate);
   const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx
 }
 function cue(name,pan=0){
  if(!ctx||!enabled||document.hidden||volume()===0)return;
  const t=ctx.currentTime;
  if(t-(recent.get(name)??-1)<(name==='hover'?.095:.048))return;
  recent.set(name,t);
  function voice(at,dur,a,b,amp,air=false,peak=.008,side=pan){
   const start=t+at,end=start+dur,g=ctx.createGain();
   const source=air?ctx.createBufferSource():ctx.createOscillator();
   let f;
   if(air){
    source.buffer=noise;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.82;
    source.connect(filter).connect(g);f=filter.frequency
   }else{source.connect(g);f=source.frequency}
   f.setValueAtTime(a,start);f.exponentialRampToValueAtTime(b,end);
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(amp,start+peak);
   g.gain.exponentialRampToValueAtTime(.0001,end-.003);g.gain.linearRampToValueAtTime(0,end);
   if(side&&ctx.createStereoPanner()){
    const p=ctx.createStereoPanner();p.pan.value=side;g.connect(p).connect(bus)
   }else g.connect(bus);
   source.start(start);source.stop(end)
  }
  const tap=(pitch=730,at=0,size=.19)=>voice(at,.088,pitch,pitch*.64,size,false,.003);
  const dust=(at=0,d=.085,v=.19)=>voice(at,d,4100,920,v,true,.005);
  function wind(at,length,power,side=0){
   // Air body, a narrow bright passing edge, then a low landing.
   voice(at,length,180,1800,power,true,length*.56,-side);
   voice(at+length*.37,length*.62,3180,320,power*.48,true,length*.23,side);
   voice(at+length*.69,length*.39,139,54,power*.22,false,.018)
  }
  switch(name){
   case 'step':
    voice(0,.16,136,65,.17);voice(.018,.23,470,180,.19,true,.012);
    voice(.032,.23,334,212,.035);break;
   case 'rail':case 'winch':{
    const side=name==='rail'?-.53:.26;
    voice(.21,.52,230,880,.19,true,.23,side);
    voice(.78,.69,590,140,.225,true,.28,-side);
    for(let i=0;i<6;i++)voice(.86+i*.081,.074,305+i*21,132,.052,false,.007,side);
    voice(1.37,.21,123,56,.14);break
   }
   case 'groove':
    voice(0,.82,2700,1400,.032,true,.14,-.44);
    dust(.07,.029,.055);dust(.36,.018,.036);dust(.69,.023,.048);break;
   case 'memo':dust(0,.18,.19);dust(.06,.21,.145);break;
   case 'signal':case 'static':
    voice(0,.39,5900,790,.14,true,.08,-.4);voice(.13,.17,760,735,.025);break;
   case 'tuner':
    voice(0,.54,340,3850,.28,true,.15,-.38);
    voice(.08,.24,1340,526,.055);voice(.26,.34,660,1140,.035);
    voice(.36,.53,2860,560,.22,true,.025);break;
   case 'open':tap(389);dust();if(!quiet.matches){
    voice(.015,.65,1050,155,.38,true,.07);
    wind(.41,.61,.72,.26);voice(1.01,.83,510,155,.31,true,.22)
   }break;
   case 'scene':dust(0,.18,.36);tap(345,.035);
    if(!quiet.matches){wind(.18,.46,.39,.2);wind(.94,.59,.53,-.22)}break;
   case 'near':if(!quiet.matches)wind(.08,.44,.4,pan);break;
   case 'return':if(!quiet.matches)wind(0,.37,.27,-.12);break;
   case 'hover':tap(980,0,.044);break;
   case 'host':voice(0,.13,275,710,.21);voice(.103,.16,455,880,.14);break;
   case 'slap':dust(0,.095,.54);voice(0,.105,227,54,.45);tap(278,.31,.16);break;
   case 'draw':for(let i=0;i<6;i++)tap(590-i*42,.02*i*i,.15);
    dust(.54,.24,.32);tap(1160,.72);break;
   case 'photo':dust(0,.05,.44);tap(360);dust(.09,.08,.4);break;
   case 'record':voice(0,.19,2400,340,.28,true,.025);tap(430,.125);break;
   case 'gram':case 'play':dust();tap(390);break;
   case 'songs':tap(655);tap(985,.068);break;
   case 'pat1':case 'pat2':case 'pat3':{
    const pitch=[0,212,266,318][Number(name.at(-1))];
    dust(0,.055,.19);voice(0,.12,pitch,92,.32);
    voice(.055,.19,pitch*.66,pitch*1.62,.16);
    if(name==='pat3')voice(.16,.32,960,955,.12);
    break
   }
   case 'about':voice(0,.22,660,657,.118);voice(.066,.24,990,988,.08);break;
   case 'album':dust(0,.18,.24);tap(440,.09);voice(.12,.15,865,852,.09);break;
   case 'coin':case 'deal':tap(910);voice(.055,.3,1320,1315,.128);if(name==='deal')dust(.15,.25,.32);break;
   case 'chart':tap(265);dust(.04,.17,.29);dust(.105,.11,.2);break;
   case 'collect':tap(368);tap(754,.056);voice(.09,.19,320,130,.17);break;
   case 'downloads':dust();tap(625);tap(412,.06);tap(258,.12);break;
   case 'tools':voice(0,.18,360,880,.35,true,.04);tap(212,.106,.26);break;
   case 'chara':case 'site':tap(815);tap(1030,.052,.12);break;
   case 'city':voice(0,.47,328,330,.17);voice(.083,.49,493,495,.12);break;
   case 'contact':dust(0,.085,.24);tap(530,.042);break;
   case 'story':dust(0,.22,.23);voice(.07,.27,490,480,.115);break;
   case 'book':dust(0,.14,.32);tap(510,.055);break;
   case 'close':tap(452,0,.13);break;
   case 'link':tap(755);tap(1030,.055,.11);break;
   case 'seek':tap(875,0,.1);break;
   case 'filter':tap(740,0,.13);tap(1110,.031,.069);break;
   case 'off':tap(650,0,.11);tap(430,.038,.09);break;
   case 'page':dust(0,.14,.18);tap(392,.045,.14);tap(587,.078,.09);break;
   case 'pack':dust();tap(440);tap(660,.056);tap(880,.10,.11);break;
   case 'unpack':dust();tap(740);tap(494,.052);tap(330,.09,.11);break;
   case 'stamp':tap(270,0,.24);dust(.015,.09,.24);tap(535,.049,.12);break;
   case 'done': [523,659,784].forEach((f,i)=>voice(i*.065,.25,f,f,.105));break;
   case 'warn':voice(0,.13,392,330,.135);voice(.11,.16,330,262,.11);break;
   default:tap()
  }
 }
 if(!document.currentScript?.hasAttribute('data-subsite')){
 document.addEventListener('click',e=>{
  const b=e.target.closest('button,a,[role=button],input');
  if(!b||b.closest('#targets,.deck')||b.matches('.arrow,#premiere,[type=range],[data-fx]'))return;
  const kind=b.matches('.money')?'coin':b.matches('[data-play]')?'play':
   b.matches('[data-prev],[data-next],[data-id]')?'record':b.matches('a')?'link':
   b.matches('[data-close],#dismiss')?'close':b.matches('.brand,[data-open]')?'book':'button';
  cue(kind)
 },true);
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse')return;
  const b=e.target.closest('.card,.arrow,.brand,.find,.money,button,a');
  if(b&&!b.contains(e.relatedTarget)&&!b.closest('.changing,.waiting'))cue('hover')
 });
 document.addEventListener('input',e=>{if(e.target.matches('[data-volume]'))level()});
 document.addEventListener('change',e=>{if(e.target.matches('input[type=range]'))cue('seek')});
 }
 return {init,cue,setEnabled(value){enabled=value;level()},toggle(b){enabled=!enabled;level();b.textContent=enabled?'音效开':'音效关';b.setAttribute('aria-pressed',String(enabled));if(enabled)cue('button')}}
})();
