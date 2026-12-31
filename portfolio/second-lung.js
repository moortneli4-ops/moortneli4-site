// 第二肺 — a new parametric stage sculpture. All dimensions are in theatre units.
function buildSecondLung(stage){
  const {main,el,cam,renderer,kit,lens,request}=stage;
  const {T,group,box,ball,cyl,mesh,paint,flat,shadow,texture}=kit;
  const V=T.Vector3,pi=Math.PI,{sin,cos}=Math;
  const base=group(0,6,0),intake=group(-305,24,154),bench=group(305,24,118),wall=group(0,3,-270);
  const rig=group(0,8,27,base);
  rig.scale.set(.80,1.025,1.19);
  stage.acts[5]=[base,intake,bench,wall].map(obj=>{obj.visible=false;return {obj}});
  let seed=14799;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const steel=paint(0xbfc7cd,44),bright=paint(0xf1ecdf,68),lead=paint(0x4e505b,36);
  const ink=paint(0x201e28),rust=paint(0x88311e),orange=paint(0xee5921,30),copper=paint(0xc27741,32);
  const tubeWhite=paint(0xe1dacf),vanilla=paint(0xfff5da),rubber=paint(0x29242b);
  // Broad reflections like a painted silver prop under two softboxes.
  for(const metal of [steel,bright,lead]){
    metal.specular.setHex(0x827d79);
    metal.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 reflection = reflect(-normalize(vViewPosition), normal);
        float horizon = reflection.y + .18 * reflection.x;
        float strip = smoothstep(.48,.54,horizon)*(1.-smoothstep(.74,.88,horizon));
        float rim = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight *= .65+.24*smoothstep(-.05,.06,horizon);
        outgoingLight += vec3(.46,.51,.58)*strip + vec3(.4,.28,.18)*rim;
        #include <opaque_fragment>`);
    };
  }
  const axis=new V(0,1,0);
  function rod(g,a,b,r,m,rect=false){
    const v=new V(...a),w=new V(...b),mid=v.clone().lerp(w,.5);
    const o=rect?box(g,...mid.toArray(),2*r,v.distanceTo(w),r*1.45,m):cyl(g,...mid.toArray(),r,v.distanceTo(w),m,r,12);
    o.quaternion.setFromUnitVectors(axis,w.sub(v).normalize());return o;
  }
  function cable(g,points,r,m,segments=40){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    return mesh(g,new T.TubeGeometry(curve,segments,r,8,false),m,0,0,0);
  }
  function plate(g,x,y,z,r,h,m,n=24){
    const disk=cyl(g,x,y,z,r,h,m,r,n);disk.rotation.x=pi/2;return disk;
  }
  function batch(g,geo,mat,poses){
    const inst=new T.InstancedMesh(geo,mat,poses.length);
    poses.forEach((a,i)=>inst.setMatrixAt(i,a));g.add(inst);return inst;
  }
  // One continuous corrugated hose, swept along a centre line.
  function hose(g,points,r){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    const n=Math.ceil(path.getLength()/5)*6,frames=path.computeFrenetFrames(n,false);
    const pos=[],idx=[],slices=20;
    for(let j=0;j<=n;j++){
      const p=path.getPointAt(j/n),radius=r*(.939+.061*cos(j*pi/3));
      for(let k=0;k<slices;k++){
        const a=2*pi*k/slices,id=j*slices+k,next=j*slices+(k+1)%slices;
        pos.push(...p.clone().addScaledVector(frames.normals[j],radius*cos(a)).addScaledVector(frames.binormals[j],radius*sin(a)).toArray());
        if(j<n)idx.push(id,next,id+slices,next,next+slices,id+slices);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();return mesh(g,geo,tubeWhite,0,0,0);
  }
  function label(g,x,y,z,w,h,words,bg,fg){
    const map=texture(640,Math.round(640*h/w),(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
      c.font='900 '+Math.floor(H*.71)+'px "Microsoft YaHei"';c.fillText(words,W/2,H*.51,W-26);
    });
    return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
  }
  // Irregular polygon cells cut from sheet stock. Clip half-planes in the
  // flattened pattern, round each aperture, then roll the sheet around the ribs.
  function cells(w,h,nx,ny){
    const seeds=[];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      seeds.push([(i+.16+random()*.68)*w/nx,(j+.14+random()*.72)*h/ny]);
    }
    return seeds.map(([x,y])=>{
      let poly=[[0,0],[w,0],[w,h],[0,h]];
      for(const [u,v] of seeds){
        if(x===u&&y===v)continue;
        const d=([a,b])=>(a-(u+x)/2)*(u-x)+(b-(v+y)/2)*(v-y);
        const next=[];
        poly.forEach((a,i)=>{
          const b=poly[(i+1)%poly.length],da=d(a),db=d(b);
          if(da<=0)next.push(a);
          if((da>0)!==(db>0)){
            const t=da/(da-db);next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
          }
        });
        poly=next;
      }
      return poly;
    });
  }
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function skin(g,start,end){
    const w=374,h=328*(end-start),top=end===1;
    const studs=[],centres=[],vertices=[];
    // Form each aperture separately. A triangle may never span the rolled sheet.
    function strip(a,b){
      a.forEach((p,i)=>{
        const j=(i+1)%a.length;
        for(const v of [p,a[j],b[i],b[i],a[j],b[j]])vertices.push(v.x,v.y,v.z);
      });
    }
    for(const cell of cells(w,h,8,h>120?3:2)){
      const centre=[0,1].map(i=>cell.reduce((a,v)=>a+v[i],0)/cell.length);
      const inset=.61+random()*.14;
      const rim=[],inner=[];
      cell.forEach((p,i)=>{
        const prev=cell[(i+cell.length-1)%cell.length],next=cell[(i+1)%cell.length];
        const a=mix(p,prev,.23),b=mix(p,next,.23);
        for(let k=0;k<4;k++){
          const t=k/4;
          rim.push(p);
          inner.push(mix(mix(a,p,t),mix(p,b,t),t));
        }
        for(const t of [0,.25,.5,.75,1]){
          rim.push(mix(p,next,t));inner.push(mix(b,mix(next,p,.23),t));
        }
      });
      const lip=(depth,f)=>inner.map(p=>surface(...mix(centre,p,f),depth));
      const face=rim.map(p=>surface(...p,7)),back=rim.map(p=>surface(...p,0));
      const outer=lip(7,inset+.075),cut=lip(5,inset),inside=lip(0,inset);
      strip(face,outer);strip(outer,cut);strip(cut,inside);strip(inside,back);
      for(const p of cell){
        if(p[0]<12||p[0]>w-12||p[1]<9||p[1]>h-9)continue;
        if(centres.some(a=>Math.hypot(a[0]-p[0],a[1]-p[1])<37))continue;
        centres.push(p);
      }
    }
    // The arch of the diaphragm slopes down towards the outside edge.
    function surface(x,y,depth){
      const a=(x/w-.5)*4.54+.17,u=(sin(a)+1)/2;
      const t=start+(end-start)*y/h;
      const radius=(.73+.27*sin((t+.18)*pi))*Math.sqrt(1-.87*Math.pow(t,5));
      const rx=119*radius,rz=108*radius;
      const cx=182-55*t+9*sin(t*pi);
      const curve=38*(1-u)*(1-t)**3-12*u*t+27*sin(a)*sin(pi*t)+10*cos(2*a+.4)*sin(pi*t);
      return new V(cx+(rx+depth)*sin(a),48+328*t+curve,-8+(rz+depth)*cos(a));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    mesh(g,geo,steel,0,0,0);
    // A coarse solid pick surface follows the animated skin even over holes.
    const proxy=new T.PlaneGeometry(1,1,18,10),points=proxy.attributes.position;
    for(let i=0;i<points.count;i++){
      const p=surface((points.getX(i)+.5)*w,(points.getY(i)+.5)*h,-4);
      points.setXYZ(i,p.x,p.y,p.z);
    }
    const pickSurface=new T.Mesh(proxy,new T.MeshBasicMaterial({side:T.DoubleSide,visible:false}));
    g.add(pickSurface);
    for(const [x,y] of centres){
      const p=surface(x,y,9),n=surface(x,y,10).sub(p).normalize();
      const q=new T.Quaternion().setFromUnitVectors(axis,n),r=7+random()*4;
      studs.push(new T.Matrix4().compose(p,q,new V(r,7,r)));
    }
    batch(g,new T.CylinderGeometry(.83,1,1,10),bright,studs);
    const sockets=studs.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,.51,0)).scale(new V(.39,.13,.39)));
    batch(g,new T.CylinderGeometry(1,1,1,6),lead,sockets);
    for(const y of [0,h]){
      const pts=Array.from({length:31},(_,i)=>surface(w*i/30,y,2).toArray());
      cable(g,pts,3.8,bright);
      if(top&&y===h){
        const cap=surface(w/2,h,0);
        ball(g,cap.x,cap.y+1,cap.z-13,19,steel,.45,1.04);
        cyl(g,cap.x,cap.y+9,cap.z-13,8,6,lead,9,6);
      }
    }
    for(let i=0;i<3;i++){
      const y=h*(i+.48)/3;
      const ends=[surface(0,y,1),surface(w,y,1)];
      const mid=ends[0].clone().lerp(ends[1],.5);mid.z-=top&&i===2?20:37;
      cable(g,[ends[0],mid,ends[1]].map(p=>p.toArray()),5.5,lead);
    }
  }
  // A ribbed bronze airway divides twice on either side, with separate
  // load-bearing roots returning to the foot of the sculpture.
  const bronze=paint(0x965434,54),bone=paint(0xf3c48a,40),verdigris=paint(0x264446,42);
  function branch(points,r1,r2,mat,ribs=0){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    const n=32;
    const geo=new T.TubeGeometry(path,n,1,18,false),p=geo.attributes.position;
    const radius=t=>r2+(r1-r2)*(1-t)**1.7;
    for(let i=0;i<=n;i++){
      const centre=path.getPointAt(i/n);
      for(let j=0;j<=18;j++){
        const id=i*19+j;
        const v=new V().fromBufferAttribute(p,id).sub(centre).multiplyScalar(radius(i/n)).add(centre);
        p.setXYZ(id,v.x,v.y,v.z);
      }
    }
    geo.computeVertexNormals();mesh(rig,geo,mat,0,0,0);
    const bands=[];
    for(let j=0;j<ribs;j++){
      const t=(j+.5)/ribs,r=radius(t);
      const rot=new T.Quaternion().setFromUnitVectors(new V(0,0,1),path.getTangentAt(t));
      bands.push(new T.Matrix4().compose(path.getPointAt(t),rot,new V(r,r,r*1.3)));
    }
    if(ribs)batch(rig,new T.TorusGeometry(1,.155,8,26),r1>21?bone:copper,bands);
  }
  const wood=paint(0x295052,14),patina=paint(0x192831),enamel=paint(0x334747,36);
  const grain=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#ecf4ee';c.fillRect(0,0,w,h);
    for(let i=0;i<20000;i++){
      c.fillStyle=i%2?'#02131924':'#ffffff36';c.fillRect(random()*w,random()*h,2,2);
    }
  });
  wood.map=grain;
  shadow(base,0,1,60,986,610,.95);
  box(base,0,7,25,838,13,468,patina);
  box(base,0,16,25,840,6,468,wood);
  box(base,0,10,260,834,3,3,copper);
  for(const s of [-1,1]){
    box(base,s*410,19.3,25,2,1,449,bronze);
    box(base,0,19.3,25+s*224,821,1,2,bronze);
  }
  for(const x of [-403,403])for(const z of [-192,243])cyl(base,x,20,z,6,2,lead,6,6);
  shadow(rig,0,12,0,720,291,.94);
  for(const [y,r,h,m] of [[17,114,10,ink],[23,109,5,copper],[29,103,8,verdigris],[35,96,4,bronze]]){
    cyl(rig,0,y,0,r,h,m).scale.z=.55;
  }
  branch([[0,378,0],[0,352,9],[0,313,23],[0,274,34]],29,22,verdigris,9);
  cyl(rig,0,380,0,31,9,copper);cyl(rig,0,385,0,23,3,ink);
  ball(rig,0,272,34,23,bronze,.89,1);
  for(const s of [-1,1]){
    const airway=(pts,a,b,m,n)=>branch(pts.map(([x,y,z])=>[x*s,y,z]),a,b,m,n);
    airway([[2,274,34],[19,259,43],[41,236,52],[65,225,55],[101,219,44]],20,10,bronze,7);
    airway([[36,240,50],[59,252,56],[78,280,53],[101,292,43]],12,6,bronze,4);
    airway([[36,240,50],[52,216,56],[57,174,60],[75,146,52],[110,139,43]],14,7,bronze,6);
    airway([[55,184,60],[81,184,61],[107,167,55]],8,3,bone);
    airway([[70,269,54],[98,268,57],[115,280,46]],7,3,bone);
    airway([[83,35,0],[47,54,9],[19,98,18],[22,150,18],[45,185,0],[60,228,0],[66,298,0]],21,10,verdigris);
    airway([[56,37,19],[32,63,31],[17,101,37],[26,146,37],[49,164,40]],11,5,copper);
    airway([[16,108,18],[33,110,29],[57,130,16],[66,148,4]],10,5,bronze);
    airway([[16,107,13],[18,144,-8],[10,191,-22],[23,233,-15],[0,273,20]],10,7,lead);
    cyl(rig,s*78,40,0,23,8,bronze);
    cyl(rig,s*78,45,0,18,4,bone);
  }
  const jewel=flat(0xff9939);
  for(const y of [108,272]){
    plate(rig,0,y,51,16,9,lead);plate(rig,0,y,57,13,6,copper,10);
    ball(rig,0,y,60,8,jewel,1,.53);
  }
  const halves=[],drives=[],yellow=flat(0xffc273);
  for(const sign of [-1,1]){
    const side=group(0,0,0,rig);side.scale.x=sign;
    const leaf=group(0,0,0,side);
    const lobes=[[0,.407,124],[.425,.686,236],[.704,1,328]].map(([start,end,y],i)=>{
      const pivot=group(160,y,0,leaf);
      skin(group(-160,-y,0,pivot),start,end);
      return {pivot,y,dir:i-1};
    });
    halves.push({leaf,lobes});
    for(const [j,y] of [141,219,294].entries()){
      const motor=group(68,y,-11,side);
      plate(motor,5,0,0,28,63,rubber,12);
      plate(motor,5,0,33,26,6,rust,12);
      const crank=group(5,0,41,motor);
      plate(crank,0,0,0,20,8,orange);
      for(let k=0;k<14;k++){
        const a=k*pi/7;box(crank,20*cos(a),20*sin(a),0,6,5,8,orange).rotation.z=a;
      }
      plate(crank,0,0,5,9,5,bright,6);
      box(crank,19,0,5,39,11,7,copper);
      plate(crank,37,0,11,8,4,ink);
      const endpoint=new V(174,y+6,41);
      const arm=group(0,0,0,side);
      box(arm,0,0,0,15,119,11,orange);
      box(arm,0,0,5.8,6,77,1.6,rust);
      for(const d of [-1,1]){
        plate(arm,0,d*59.5,0,11,13,orange);
        plate(arm,0,d*59.5,8,6,4,lead,6);
        plate(arm,0,d*59.5,11,3.5,3,bright,6);
      }
      drives.push({crank,arm,leaf,endpoint,y});
      const joint=group(...endpoint.toArray(),leaf);
      plate(joint,0,0,0,13,18,rust);
      plate(joint,0,0,11,8,5,bright,6);
      for(const k of [-1,1]){
        const fork=[j===2?(k>0?2:32):62,k*30,5];
        rod(joint,[0,0,0],fork,6,orange,true);
        rod(joint,fork,[fork[0]+16,k*25,-19],5,copper,true);
        plate(joint,...fork,7,8,lead,6);
      }
      cable(side,[[70,y,-34],[94,y-31,-45],[48,y-57,-53],[58,54,-28],[20,30,26]],2.1,j===1?rust:ink);
    }
    cable(leaf,[[112,116,1],[181,148,0],[195,218,3],[174,297,-3],[130,353,-6]],7,orange);
    for(const y of [126,279]){
      rod(side,[48,y,-12],[154,y,-12],5,lead);
      rod(leaf,[91,y,-12],[186,y,-12],3,bright);
      rod(leaf,[184,y,-12],[184,y+23,15],6,rust,true);
    }
  }
  // White air line and the hand-held port with a knurled collar.
  hose(rig,[[0,380,0],[0,394,-15],[-33,391,-40],[-57,333,-68],[-73,215,-95],[-68,62,-84],[-105,30,-51]],13);
  hose(base,[[-88,39,-44],[-177,41,-57],[-320,38,-8],[-349,56,66],[-341,69,119]],12);
  const trays=[];
  for(const s of [-1,1]){
    const tray=group(0,0,0,base);
    box(tray,0,9,141,206,12,208,patina);
    box(tray,0,15,141,206,1,208,enamel);
    box(tray,0,10,245,206,3,3,copper);
    trays.push({tray,s});
  }
  intake.rotation.y=.18;
  hose(intake,[[-41,72,-14],[-68,122,-18],[-59,194,-18],[8,230,0],[91,202,31],[122,119,54],[139,91,82]],12);
  shadow(intake,0,2,0,235,145,.83);
  for(const [y,r,h,m] of [[74,19,7,lead],[81,16,7,copper],[86,14,5,steel]])cyl(intake,-41,y,-14,r,h,m);
  box(intake,0,8,0,162,11,103,ink);
  box(intake,0,40,-15,152,62,62,lead);
  box(intake,0,73,-15,156,5,68,steel);
  const fascia=group(0,41,32,intake);fascia.rotation.x=-.48;
  box(fascia,0,0,0,156,72,8,steel);
  box(fascia,0,4,5,135,41,3,lead);
  label(fascia,0,4,7,130,31,'长按吹气','#1d3436','#fff1cf');
  for(const x of [-70,70])for(const y of [-26,26])plate(fascia,x,y,6,4,3,lead,6);
  for(let j=-5;j<=5;j++)box(fascia,j*9,-24,5,5,7,2,ink);
  for(const x of [10,42]){
    cyl(intake,x,77,-16,11,5,ink);
    cyl(intake,x,85,-16,8,13,x===10?orange:enamel);
    box(intake,x,92,-16,2,1,12,bright).rotation.y=.55;
  }
  const port=group(139,91,82,intake);port.rotation.x=-.28;
  rod(intake,[127,9,67],[127,75,67],5,lead);
  cyl(intake,127,6,67,20,10,lead,23);
  rod(intake,[127,70,67],[138,71,82],6,copper);
  for(const [z,r,h,m] of [[0,21,21,lead],[10,23,7,copper],[16,22,6,steel],[20,17,3,ink],[22,11,3,rubber]]){
    plate(port,0,0,z,r,h,m);
  }
  const portRing=kit.ring(port,0,0,24,18,2,flat(0xffc273));
  const airflow=[0,1,2].map(()=>kit.ring(port,0,0,24,18,1.6,flat(0xffefce)));
  // Bare terminals, a bank of controls and discarded punched sheet offcuts.
  bench.scale.setScalar(.82);bench.rotation.y=-.32;
  shadow(bench,0,2,0,260,155,.92);
  box(bench,0,34,0,163,65,114,lead);
  box(bench,0,69,0,170,7,118,enamel);
  box(bench,0,34,58,154,55,4,ink);
  const leds=[];
  for(let i=0;i<12;i++)leds.push(box(bench,-62+i*8,34,61,5,22,3,i<8?flat(0x9ae2d2):yellow));
  for(const x of [45,66]){
    plate(bench,x,34,63,9,10,copper);plate(bench,x,34,69,6,4,lead);
    box(bench,x,35,72,2,9,1,bright).rotation.z=.55;
  }
  for(const x of [-70,70])for(const y of [13,56])plate(bench,x,y,62,3,3,steel,6);
  for(let j=-4;j<=4;j++)box(bench,-82,36,j*10,2,30,4,ink);
  const dial=group(0,126,8,bench);dial.rotation.x=-.15;
  plate(dial,0,0,0,56,25,lead);plate(dial,0,0,13,51,4,copper);
  plate(dial,0,0,16,46,4,vanilla);
  for(let j=-10;j<=10;j++){
    const a=j*.18;
    box(dial,sin(a)*36,cos(a)*36,19,2,j%5?5:11,2,j>6?rust:ink).rotation.z=-a;
  }
  const needle=group(0,-5,21,dial);
  box(needle,0,16,0,3,42,3,rust);plate(dial,0,-5,24,5,5,ink);
  label(dial,0,-24,19,50,13,'AIR','#e9dbb6','#392932');
  function makeParts(table){
    const parts=group(0,20,0,table);
    const blue=paint(0x286b86),red=paint(0xbb3927),ochre=paint(0xe3a437);
    const wires=[rubber,red,blue,ochre,rubber,copper,red];
    // Exposed controller on four insulating feet, with pin headers and ribbon leads.
    const pcb=group(270,7,202,parts);pcb.rotation.y=-.23;
    shadow(pcb,0,-6,0,194,102,.87);
    box(pcb,0,0,0,124,5,66,enamel);
    for(const x of [-54,54])for(const z of [-25,25]){
      cyl(pcb,x,-4,z,4,7,copper);cyl(pcb,x,4,z,4,4,steel,4,6);
    }
    box(pcb,10,7,0,44,10,25,ink);
    for(let j=0;j<8;j++)for(const s of [-1,1])box(pcb,-7+j*5,6,s*14,2.5,4,5,steel);
    for(const z of [-15,11]){
      cyl(pcb,44,14,z,8,23,blue);cyl(pcb,44,26,z,7,2,bright);
      box(pcb,44,27.3,z,10,1,1,lead);
    }
    for(const x of [0,15,30])box(pcb,x,6,24,8,5,4,x===0?yellow:orange);
    for(let i=0;i<7;i++){
      const z=(i-3)*7;
      box(pcb,-43,10,z,12,17,6,ink);
      cyl(pcb,-43,20,z,2.5,6,copper);
      cable(pcb,[[-43,22,z],[-58,39+i*4,z],[-83,46+i*3,z*.53],[-125,28,11+z*.36]],1.8,wires[i]);
    }
    for(let i=0;i<5;i++){
      cable(parts,[[4+i*5,129,65],[10+i*7,60,100],[45+i*7,24,138],[98+i*4,36,173],[140,38,187+i*3]],1.75,wires[i]);
    }
    hose(parts,[[143,36,192],[131,18,207],[113,15,222],[99,16,245]],12);
    const collar=group(143,37,192,parts);
    cyl(collar,0,0,0,15,11,lead);cyl(collar,0,6,0,12,2,ink);
    for(let i=0;i<8;i++){
      const x=88+i*15+random()*7,y=52+random()*46,z=197+random()*28;
      cable(parts,[[139+i,42,192],[136+i*2,57,188+i],[x,y,z]],1.65,wires[i%7]);
      rod(parts,[x,y,z],[x+(x-144)*.06,y+10,z],2.7,rubber,true);
      rod(parts,[x+(x-144)*.06,y+10,z],[x+(x-144)*.09,y+15,z],1,bright);
    }
    cable(parts,[[265,17,187],[288,44,163],[337,49,152],[331,60,121]],4,ink);
    // Stamped and drilled spares. Each opening is cut through the metal.
    function stamping(x,z,yaw,shape,holes,depth,mat,tilt=0,lift=0){
      for(const [u,v,r] of holes){
        const hole=new T.Path();hole.absarc(u,v,r,0,pi*2,true);shape.holes.push(hole);
      }
      const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:.9,bevelThickness:.8,bevelSegments:2,curveSegments:8});
      const part=group(x,1+lift,z,parts);part.rotation.y=yaw;
      mesh(part,geo,mat,0,0,0).rotation.x=-pi/2+tilt;
      return part;
    }
    function gear(x,z,r,n,yaw,lift,mat){
      const shape=new T.Shape();
      for(let j=0;j<4*n;j++){
        const a=pi*2*j/(4*n),rad=j%4<2?r:r*.83;
        shape[j?'lineTo':'moveTo'](cos(a)*rad,sin(a)*rad);
      }
      shape.closePath();
      const holes=[[0,0,r*.19]];
      for(let j=0;j<5;j++)holes.push([r*.54*cos(j*2*pi/5),r*.54*sin(j*2*pi/5),r*.145]);
      const gear=stamping(x,z,yaw,shape,holes,6,mat,0,lift);
      kit.ring(gear,0,8,0,r*.27,2,copper).rotation.x=pi/2;
      shadow(parts,x,.4,z,r*3,r*3,.85);
    }
    gear(43,193,34,13,.24,0,lead);gear(81,175,25,10,.19,8,steel);
    gear(349,205,19,9,0,0,copper);
    const link=new T.Shape();
    link.moveTo(-40,11);link.lineTo(40,11);link.absarc(40,0,11,pi/2,-pi/2,true);
    link.lineTo(-40,-11);link.absarc(-40,0,11,-pi/2,pi/2,true);
    stamping(32,218,.4,link,[[-40,0,5],[40,0,5],[0,0,6]],5,steel,.12,10);
    const plateShape=new T.Shape();
    plateShape.moveTo(-36,-18);plateShape.lineTo(31,-18);plateShape.lineTo(21,18);plateShape.lineTo(-25,18);plateShape.closePath();
    stamping(-54,135,-.38,plateShape,[[-18,0,6],[10,0,10]],4,lead,.45,9);
    for(const [x,z,a] of [[-38,203,.3],[0,167,-.66],[174,224,.7],[186,223,.85],[370,165,-1.2]]){
      const bolt=group(x,5,z,parts);bolt.rotation.y=a;
      rod(bolt,[-14,0,0],[14,0,0],2.7,steel);
      cyl(bolt,-13,0,0,5.5,5,lead,5.5,6).rotation.z=pi/2;
      for(let i=0;i<4;i++)cyl(bolt,3+i*3,0,0,3.3,1,lead,3.3,10).rotation.z=pi/2;
    }
    cable(parts,[[-12,15,60],[-75,5,94],[-145,8,54],[-205,4,-42],[-301,5,-6],[-295,15,97],[-269,31,131]],3.8,ink);
  }
  makeParts(base);
  // Neutral exhibition backing catches the moving shadow behind the metal.
  const paper=texture(1024,512,(c,w,h)=>{
    const grad=c.createRadialGradient(522,239,18,510,253,486);
    grad.addColorStop(0,'#cec8b8');grad.addColorStop(.56,'#aca99f');grad.addColorStop(1,'#48424a');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    // Recessed shadow screen with a pair of fluted spandrels.
    c.save();
    c.beginPath();c.rect(0,0,w,h);
    c.moveTo(57,h);c.lineTo(57,296);
    c.ellipse(512,296,455,287,0,pi,2*pi);
    c.lineTo(967,h);c.closePath();c.clip('evenodd');
    c.fillStyle='#182b2c';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=17){
      c.fillStyle='#304442';c.fillRect(x,0,9,h);
      c.fillStyle='#786049';c.fillRect(x,0,1,h);
    }
    c.restore();
    for(let i=0;i<42000;i++){
      c.fillStyle=random()>.5?'#ffefd013':'#26182712';
      c.fillRect(random()*w,random()*h,1.5,1.5);
    }
  });
  const backing=mesh(wall,new T.PlaneGeometry(908,453),new T.MeshPhongMaterial({map:paper,shininess:1}),0,227,0);
  backing.castShadow=false;
  for(const x of [-458,458])box(wall,x,227,0,13,458,18,lead);
  for(const y of [8,452])box(wall,0,y,0,926,12,21,lead);
  for(const [offset,r,m] of [[23,9,verdigris],[16,4,copper],[0,10,bronze],[-11,3,bone]]){
    const arc=Array.from({length:41},(_,i)=>[(403+offset)*cos(i*pi/40),192+(254+offset)*sin(i*pi/40),10]);
    cable(wall,[[403+offset,6,10],[403+offset,148,10],...arc,[-403-offset,148,10],[-403-offset,6,10]],r,m,90);
  }
  const floats=[];
  for(const s of [-1,1]){
    const tower=group(s*481,0,201,wall);
    shadow(tower,0,1,0,181,132,.86);
    for(const [y,r,h,m] of [[8,56,16,ink],[19,51,7,bronze],[67,43,92,verdigris],
      [34,45,6,copper],[100,45,6,copper],[130,26,13,bronze],[140,31,7,ink],
      [147,29,7,copper],[218,16,138,lead],[288,29,8,copper],[296,25,8,verdigris],[304,15,9,bronze]]){
      cyl(tower,0,y,0,r,h,m);
    }
    ball(tower,0,110,0,43,verdigris,.55,1);
    for(const x of [-22,22])cyl(tower,x,217,9,3,138,bronze);
    const glow=flat(s<0?0xffba65:0x83dfc6);
    box(tower,0,216,16,13,131,4,ink);
    const meter=box(tower,0,152,19,10,1,3,glow);
    floats.push(meter);
    for(let i=0;i<11;i++)box(tower,10,157+12*i,18,i%5?5:10,2,2,bone);
    plate(tower,0,67,43,20,6,bronze);
    plate(tower,0,67,47,15,5,ink);
    plate(tower,0,67,52,9,8,copper,6);
    cable(tower,[[0,307,0],[0,327,-12],[-24*s,345,-51],[-79*s,345,-111],[-132*s,345,-194]],8,bronze);
    cable(tower,[[0,67,54],[0,62,82],[-29*s,25,106],[-87*s,27,85],[-157*s,29,10],[-208*s,30,-57]],8,rubber);
  }
  const breathing=lungSound();
  let held=false,boost=0,phase=.65,last=0,exploded=false,spread=0,shadowTime=0;
  function animate(t){
    const dt=Math.min(.09,Math.max(0,t-last));last=t;
    boost+=((held?1:0)-boost)*(1-Math.exp(-dt*(held?3.6:1.07)));
    phase+=dt*(1.5+3.3*boost);
    breathing.update(phase,boost);
    stage.breathLight?.(.5-.5*cos(phase));
    spread+=((exploded?1:0)-spread)*(1-Math.exp(-dt*6));
    for(const {tray,s} of trays)tray.position.x=s*(314+146*spread);
    const breath=.5-.5*cos(phase),lift=breath*(.42+.58*boost);
    // Solve the slider-crank triangle for a fixed 119-unit connecting rod.
    const angle=1.97-1.53*lift;
    const pinX=73+37*cos(angle),pinY=37*sin(angle);
    const travel=pinX+Math.sqrt(119**2-(6-pinY)**2)-174;
    if(!main.classList.contains('changing')){
      intake.position.x=-305-146*spread;
      bench.position.x=305+146*spread;
    }
    for(const {leaf,lobes} of halves){
      leaf.position.x=travel;
      for(const {pivot,y,dir} of lobes){
        const fanY=dir>0?51:dir<0?-13:20;
        pivot.position.set(160+spread*(202-29*dir*dir),y+fanY*spread+dir*lift*3,-spread*48);
        pivot.scale.setScalar(1-.105*spread);
        pivot.rotation.set(-dir*.06*spread,.31*spread,dir*.17*spread,'ZYX');
      }
    }
    for(const {crank,arm,endpoint,y} of drives){
      crank.rotation.z=angle;
      arm.position.set((pinX+endpoint.x+travel)*.5,y+(pinY+6)*.5,41);
      arm.rotation.z=Math.atan2(6-pinY,endpoint.x+travel-pinX)-pi/2;
    }
    const pressure=lift*.54+boost*.46;
    floats.forEach((o,i)=>{
      o.scale.y=30+68*(i?1-breath:breath)+25*boost;
      o.position.y=151+o.scale.y/2;
    });
    jewel.color.setRGB(1,.14+pressure*.54,.022+pressure*.18);
    needle.rotation.z=1.3-pressure*2.65;
    leds.forEach((led,i)=>led.visible=i<2+pressure*10);
    portRing.scale.setScalar(1+.08*sin(t*4));
    portRing.material.color.set(held?0x82ffe4:0xffc273);
    airflow.forEach((ring,i)=>{
      ring.visible=held;
      const f=(t*1.7+i/3)%1;
      ring.position.z=25+52*(1-f);ring.scale.setScalar(1.65-f*.94);
    });
    if(t-shadowTime>.083){renderer.shadowMap.needsUpdate=true;shadowTime=t}
  }
  animate(0);base.userData.play=animate;
  return connectLung(stage,{rig:base,intake,bench,animate,breathing,flow:v=>held=v,open:v=>exploded=v});
}

// Air turbulence, throat resonance and a low chest cavity share the crank phase.
function lungSound(){
  const fx=document.querySelector('[data-fx]'),volume=document.querySelector('[data-volume]');
  let ctx,source,output,bands,restore=false,timer,film=false;
  function start(){
    ctx=window.stageSound.init();
    if(!ctx)return;
    const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
    output=ctx.createGain();output.gain.value=0;
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-16;comp.ratio.value=5;
    output.connect(comp).connect(ctx.destination);
    bands=[3.6,1.8,.8].map(q=>{
      const filter=ctx.createBiquadFilter(),amp=ctx.createGain();
      filter.type='bandpass';filter.Q.value=q;
      source.connect(filter).connect(amp).connect(output);
      return {filter,amp};
    });
    source.start();
  }
  function update(phase,boost){
    if(!source)return;
    const t=ctx.currentTime,s=Math.sin(phase),inhale=s>0,flow=Math.abs(s);
    const audible=!film&&!document.hidden&&fx.getAttribute('aria-pressed')!=='false';
    const rasp=1+.08*Math.sin(t*33)+.05*Math.sin(t*48);
    const gain=audible?Number(volume.value)*(.83+.25*boost)*Math.pow(flow,.72)*rasp:0;
    output.gain.setTargetAtTime(gain,t,.035);
    const formants=inhale?[[158+50*flow,2.1],[535+380*flow,1.03],[1600+600*flow,.24]]:
                          [[96+58*flow,4.2],[290+180*flow,1.55],[920+200*flow,.22]];
    bands.forEach(({filter,amp},i)=>{
      filter.frequency.setTargetAtTime(formants[i][0],t,.065);
      amp.gain.setTargetAtTime(formants[i][1],t,.045);
    });
  }
  function quiet(){if(source)output.gain.setTargetAtTime(0,ctx.currentTime,.025)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
  function transition(on){
    const music=window.vinyl;
    clearTimeout(timer);
    if(on){
      restore=music.playing;
      music.setBroken(true);
      timer=setTimeout(()=>{
        if(music.playing)music.toggle();
        music.setBroken(false);
        start();
      },470);
    }else{
      quiet();
      if(source){source.stop(ctx.currentTime+.14);source=null}
      music.setBroken(false);
      if(restore&&!music.playing)music.toggle();
    }
  }
  return {transition,update,screening(value){film=value;if(value)quiet()}};
}

function connectLung({main,el,cam,kit,lens,request},{rig,intake,bench,animate,breathing,flow,open}){
  const panel=document.querySelector('#panel'),section=panel.querySelector('section');
  const ray=new kit.T.Raycaster(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ready=()=>main.dataset.act==='6'&&!main.matches('.changing,.closeup')&&!document.querySelector('dialog[open]');
  let split=false,down=null,pressId=null,manual=0;
  function pulse(){
    if(!reduced.matches)return;
    cancelAnimationFrame(manual);
    const end=performance.now()+1050;
    function frame(t){
      if(main.dataset.act!=='6')return;
      animate(t/1000);request();
      if(t<end||pressId!==null)manual=requestAnimationFrame(frame);
    }
    manual=requestAnimationFrame(frame);
  }
  function toggle(){
    split=!split;open(split);pulse();
    window.stageSound.cue(split?'near':'return');
  }
  const heading=panel.querySelector('h2');
  const video=document.createElement('video');
  video.controls=true;video.playsInline=true;
  video.setAttribute('aria-label','第二肺宣传片');
  function button(title,fn){
    const b=document.createElement('button');b.textContent=title;b.onclick=fn;return b;
  }
  function introduction(){
    heading.textContent='第二肺 · 作品介绍';
    const concept=document.createElement('p'),credit=document.createElement('p');
    concept.textContent='《第二肺》取材于五行中「金」与肺的对应关系。观众吹气时，六组舵机通过连杆带动银色肺叶加速开合。外露的线缆和替换下来的零件呈现了维持机械呼吸所需的消耗。';
    credit.textContent='本作由「艺术工程基础」课程金组共同完成。我负责装置外观与支架建模、布景设计及机械组装。网页版以重新建模的三维场景再现装置的运动过程。';
    section.replaceChildren(concept,credit,button('返回',menu));
    section.scrollTop=0;
  }
  function film(){
    panel.classList.remove('beside');panel.classList.add('lung-film');
    heading.textContent='第二肺 · 宣传片';
    section.replaceChildren(video);
    breathing.screening(true);
    video.src=document.querySelector('#lung-film').content.firstElementChild.getAttribute('src');
    video.load();
    video.play().catch(()=>{ /* Native controls remain available. */ });
  }
  panel.addEventListener('close',()=>{
    if(!panel.classList.contains('lung-film'))return;
    video.pause();video.remove();panel.classList.remove('lung-film');
    breathing.screening(false);
  });
  function menu(){
    heading.textContent='第二肺 · 金';
    section.replaceChildren(button('查看介绍',introduction),button('查看宣传片',film),
      button(split?'肺叶合拢':'肺叶展开',()=>{panel.close();toggle()}));
    section.scrollTop=0;
  }
  function inspect(){
    if(!ready())return;
    lens.zoom({action:'tools',obj:{position:new kit.T.Vector3(24,46,0)}});
    panel.classList.add('beside');lens.place(panel);
    menu();panel.showModal();
    if(!reduced.matches)panel.animate([{opacity:0},{opacity:0,offset:.42},{opacity:1}],490);
    window.stageSound.cue('near');
  }
  const roots=[intake,rig,bench],labels=['按住模拟吹气','靠近第二肺','查看第二肺'];
  function pick(e){
    if(!ready())return null;
    const [x,y]=localPoint(e.clientX,e.clientY);
    ray.setFromCamera({x:x*2-1,y:1-y*2},cam);
    const hit=ray.intersectObjects(roots,true).find(h=>h.object.material?.depthWrite);
    let obj=hit?.object;while(obj&&!roots.includes(obj))obj=obj.parent;
    return obj||null;
  }
  function release(){
    if(pressId===null)return;
    const id=pressId;pressId=null;flow(false);pulse();
    if(typeof id==='number'&&el.hasPointerCapture(id))el.releasePointerCapture(id);
  }
  el.addEventListener('pointermove',e=>{
    if(!ready())return;
    const o=pick(e);
    el.title=labels[roots.indexOf(o)]||'';
    if(o){e.stopImmediatePropagation();el.style.cursor='pointer'}
    else el.style.cursor='default';
  },true);
  el.addEventListener('pointerdown',e=>{
    if(!ready()||!e.isPrimary||e.button!==0)return;
    down=pick(e);
    if(down===intake){
      pressId=e.pointerId;el.setPointerCapture(pressId);flow(true);pulse();
    }
  },true);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
    if(e.pointerId===pressId)release();
  });
  window.addEventListener('blur',release);
  el.addEventListener('click',e=>{
    if(!ready())return;
    const target=down;down=null;
    if(!target)return;
    e.stopImmediatePropagation();
    if(target===intake||pick(e)!==target)return;
    inspect();
  },true);
  const keys=labels.map((name,i)=>{
    const b=document.createElement('button');b.hidden=true;b.textContent=name;b.className='playground-key';
    b.style.left=[30,45,66][i]+'%';main.append(b);
    if(i===0){
      b.onkeydown=e=>{
        if(!ready()||![' ','Enter'].includes(e.key))return;
        e.preventDefault();pressId='key';flow(true);pulse();
      };
      b.onkeyup=b.onblur=release;
    }else b.onclick=inspect;
    return b;
  });
  new MutationObserver(()=>{
    for(const key of keys)key.hidden=main.dataset.act!=='6';
    release();down=null;split=false;open(false);
  }).observe(main,{attributes:true,attributeFilter:['data-act']});
  let quietTick;
  function syncReduced(){
    clearInterval(quietTick);
    if(reduced.matches&&main.dataset.act==='6'){
      quietTick=setInterval(()=>animate(performance.now()/1000),60);
    }
  }
  reduced.addEventListener('change',syncReduced);
  new MutationObserver(syncReduced).observe(main,{attributes:true,attributeFilter:['data-act']});
  return {inspect,transition:breathing.transition};
}
