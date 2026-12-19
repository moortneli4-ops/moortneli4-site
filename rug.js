// The velvet pile is mapped separately from the tapered, bound edge.
window.buildRug = ({T,scene,texture,mesh,group,cyl}) => {
  const rug = group(60,0,45,scene);
  rug.name = 'velvet-rug';
  const map = texture(2048,2048,(ctx,w,h)=>{
    const tau = Math.PI*2;
    ctx.translate(w/2,h/2);
    ctx.scale(w/2000,h/2000);
    const radial = ctx.createRadialGradient(0,0,0,0,0,1000);
    radial.addColorStop(0,'#781836');
    radial.addColorStop(.76,'#67152c');
    radial.addColorStop(1,'#400e21');
    ctx.fillStyle=radial;
    ctx.fillRect(-1000,-1000,2000,2000);
    const gold='#b28a60', ivory='#d2b584', moss='#396151', shadow='#321522';
    function band(r,width,color) {
      ctx.beginPath();
      ctx.arc(0,0,r,0,tau);
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke();
    }
    function repeat(count,r,draw){
      for(let i=0;i<count;i++){
        ctx.save();
        ctx.rotate(i*tau/count);
        ctx.translate(0,-r);
        draw(i);
        ctx.restore();
      }
    }
    function shape(d,fill,stroke,width=3){
      const path=new Path2D(d);
      if(fill){ctx.fillStyle=fill;ctx.fill(path)}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(path)}
    }
    // Dark velvet field with a low-contrast embroidered rosette.
    ctx.lineJoin=ctx.lineCap='round';
    repeat(12,0,()=>{
      shape('M0 0 C-55 -210 -206 -310 0 -560 C206 -310 55 -210 0 0Z',null,'#862a40',5);
      shape('M0 -136 Q-91 -249 0 -408 Q91 -249 0 -136Z','#68122c','#80203a',5);
    });
    band(566,4,'#872d42');
    band(585,2,'#862640');
    repeat(36,686,i=>{
      ctx.scale(i%3?.5:1,i%3?.5:1);
      shape('M0 -23 Q3 -3 14 0 Q3 3 0 23 Q-3 3 -14 0 Q-3 -3 0 -23Z','#90384a');
    });
    // Nested borders and mirrored acanthus scrolls around pointed quatrefoils.
    band(887,174,shadow);
    band(887,132,'#4e1728');
    for(const [r,width,color] of [
      [995,10,'#9a6650'],[979,9,moss],[963,5,ivory],[951,3,gold],
      [823,4,gold],[810,9,moss],[800,4,ivory],[784,3,gold],[757,2,'#985445']
    ]) band(r,width,color);
    repeat(24,882,i=>{
      for(const side of [-1,1]){
        ctx.save();
        ctx.scale(side,1);
        shape('M15 8 C46 -43 86 -50 97 -16 C108 16 67 22 66 -2 Q66 -16 80 -11',null,gold,5);
        shape('M21 3 C64 -35 78 41 107 25 C81 64 46 32 21 3Z',moss,gold,3);
        shape('M32 4 Q68 35 87 30',null,ivory,2);
        shape('M41 -17 Q38 -58 68 -52 Q65 -33 41 -17Z',gold);
        shape('M26 15 Q59 30 38 48 Q36 29 26 15Z',ivory);
        ctx.restore();
      }
      shape('M0 -61 Q8 -24 32 -6 Q9 5 0 62 Q-9 5 -32 -6 Q-8 -24 0 -61Z',i%2?moss:'#88263c',gold,4);
      shape('M0 -31 L11 -6 L0 29 L-11 -6Z',ivory);
      shape('M115 -39 L125 -7 L115 13 L105 -7Z',gold);
    });
    repeat(144,770,()=>shape('M-6 0 L0 -6 L6 0 L0 6Z','#aa6e53'));
    // Short diagonal threads interrupt the solid printed colour at close range.
    ctx.setTransform(1,0,0,1,0,0);
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const c=tile.getContext('2d');
    let seed=213;
    for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=4){
      seed=seed*16807%2147483647;
      c.fillStyle=seed%2?'#ffcab610':'#0b041523';
      c.fillRect(x+(y%4)/2,y,3,1);
    }
    ctx.fillStyle=ctx.createPattern(tile,'repeat');
    ctx.fillRect(0,0,w,h);
  });
  const pile=new T.MeshPhongMaterial({map,shininess:7,specular:0x10080c});
  const top=mesh(rug,new T.CircleGeometry(489,160),pile,0,5,0);
  top.rotation.x=-Math.PI/2;
  top.scale.y=364/489;
  const base=cyl(rug,0,2.45,0,489,4.9,0x390e1b,490,160);
  base.scale.z=365/490;
  const binding=cyl(rug,0,3.5,0,490,1.8,0x88543e,490,160);
  binding.scale.z=365/490;
  return rug;
};
