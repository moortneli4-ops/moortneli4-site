// Front-of-house traveller. A single progress value drives both leaves.
// The cloth and embroidery are woven once. Only their drape changes per frame.
window.buildDrape = function buildDrape() {
  const main = document.querySelector('main');
  const W = 1600, H = 900, width = 896, bleed = 35;
  function sheet(w,h) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    return canvas;
  }
  const screen=sheet(W,H);
  screen.className='traveller';
  screen.setAttribute('aria-hidden','true');
  screen.style.cssText='display:none;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
  main.append(screen);
  const ctx=screen.getContext('2d');

  function lozenge(c,x,y,w,h){
    c.beginPath();
    c.moveTo(x,y-h);
    for(const s of [1,-1]){
      c.quadraticCurveTo(x+s*w*.18,y-s*h*.12,x+s*w,y);
      c.quadraticCurveTo(x+s*w*.18,y+s*h*.12,x,y+s*h);
    }
    c.closePath(); c.fill();
  }
  const tile=sheet(106,152), t=tile.getContext('2d');
  t.strokeStyle='#f5cf9b'; t.fillStyle='#f5cf9b'; t.lineWidth=1.7;
  for(const [x,y] of [[53,76],[0,0],[106,0],[0,152],[106,152]]){
    t.save();t.translate(x,y);
    for(let k=0;k<2;k++){
      t.beginPath(); t.moveTo(0,-70);
      t.bezierCurveTo(4,-43,41,-40,41,-5);
      t.bezierCurveTo(41,20,15,12,27,-1); t.stroke();
      t.beginPath();t.moveTo(0,49);
      t.bezierCurveTo(3,5,37,-8,13,-30);
      t.bezierCurveTo(21,-7,1,1,0,49);t.fill();
      t.rotate(Math.PI);
    }
    lozenge(t,0,0,6,15); t.restore();
  }

  function weave(side){
    const cloth=sheet(width+bleed,H), c=cloth.getContext('2d');
    const base=sheet(width/2,H/2), b=base.getContext('2d'), im=b.createImageData(base.width,base.height);
    const {sin,cos,pow,exp}=Math;
    let seed=side+33;
    for(let j=0,idx=0;j<base.height;j++){
      const v=j/base.height;
      for(let i=0;i<base.width;i++){
        const u=i/base.width;
        // Irregular fold spacing. Inner folds hang nearly straight while outer
        // pleats fan out at the hem. A broad diagonal key crosses the pile.
        const a=42*u+1.35*sin(u*11+side)+1.17*sin(u*24+v)+.48*side;
        const phase=a+sin(v*4.2+u*9)*.7+1.8*(v-.5)*(1-u)+.24*sin(v*8+3*u);
        const q=.49+.5*cos(phase+.38*sin(phase));
        const rib=.5+.5*cos(phase*2+1.7);
        const spot=.36+.64*exp(-4*(v-.43+.12*u)**2-1.7*(u-.82)**2);
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const nap=(seed/4294967296-.5)*7;
        const velvet=spot*(.11+.77*q+.15*rib+.16*pow(rib,7)*q);
        im.data[idx++]=27+135*velvet+nap;
        im.data[idx++]=6+20*velvet*velvet+nap*.55;
        im.data[idx++]=22+31*velvet+nap*.65;
        im.data[idx++]=255;
      }
    }
    b.putImageData(im,0,0);c.drawImage(base,0,0,width,H);
    c.globalAlpha=.062;c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,width,H);c.globalAlpha=1;
    const gleam=c.createLinearGradient(0,0,0,H);
    for(const [p,col] of [[0,'#856647'],[.24,'#fcdfb0'],[.51,'#ad805a'],[.68,'#f8da9f'],[1,'#74513c']])gleam.addColorStop(p,col);
    const shadow=c.createLinearGradient(width,0,width+bleed,0);
    shadow.addColorStop(0,'#0e0613be');shadow.addColorStop(1,'#0e061300');
    c.fillStyle=shadow;c.fillRect(width,0,bleed,H);
    c.fillStyle='#320e20';c.fillRect(width-33,0,33,H);
    c.fillStyle=gleam;
    for(const [x,w] of [[1,1],[5,4],[26,2],[34,1]]) c.fillRect(width-x,0,w,H);
    for(let y=0;y<H+12;y+=28){
      lozenge(c,width-17,y,5,10);
      c.fillRect(width-18,y+13,2,2);
    }
    // A narrow braided hem, with a hanging star at each low point.
    c.strokeStyle='#cea777';c.fillStyle='#e2bc8d';
    c.lineWidth=1.6;
    for(let x=width-33;x>-12;x-=108){
      c.beginPath();c.moveTo(x,H-94);c.quadraticCurveTo(x-54,H-39,x-108,H-94);c.stroke();
      lozenge(c,x-54,H-53,6,12);
    }
    c.fillRect(0,H-98,width-33,1);c.fillRect(0,H-104,width-33,3);
    c.fillRect(0,H-26,width-33,4);c.fillRect(0,H-19,width-33,1);
    return cloth;
  }
  const panels=[weave(0),weave(1)];
  let last=0, flow=1;
  return function reveal(progress){
    const p=Math.max(0,Math.min(1,Number(progress)||0));
    if(p===last)return;
    if(!p){screen.style.display='none';last=0;flow=1;return}
    flow+=(Math.sign(p-last)-flow)*.55;
    last=p;
    screen.style.display='block';
    ctx.clearRect(0,0,W,H);
    const motion=Math.sin(Math.PI*p);
    for(let s=0;s<2;s++){
      ctx.setTransform(s?-1:1,0,0,1,s?W:0,0);
      const scale=.72+.28*p;
      const reach=(W/2+14)*p;
      for(let y=0;y<H;y+=4){
        const v=y/H;
        const drift=motion*(flow*(15-78*v**1.5)-15*Math.sin(Math.PI*v)+5*Math.sin(6*v+s));
        const x=Math.round(reach+drift+3*Math.sin(5*v+s)-width*scale);
        // Slice along the hanging direction so the foot of the curtain trails
        // its sliding rings. Integer row boundaries prevent transparent seams.
        ctx.drawImage(panels[s],0,y,width+bleed,4,x,y,Math.ceil((width+bleed)*scale),4);
      }
    }
    ctx.resetTransform();
  };
};
