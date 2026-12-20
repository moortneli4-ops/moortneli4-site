// The original five unmasked Cubism drawables share one atlas. Render them to
// a transparent texture in the stage context, keeping the existing cutout as fallback.
window.mountGaze=async function(T,renderer,face){
 const SDK=window.Live2DCubismCore;
 const image=new Image();image.src=guestModel[1];await image.decode();
 const moc=SDK.Moc.fromArrayBuffer(Uint8Array.from(atob(guestModel[0]),c=>c.charCodeAt(0)).buffer);
 const model=SDK.Model.fromMoc(moc),d=model.drawables,params=model.parameters;
 const atlas=new T.Texture(image);atlas.colorSpace=T.SRGBColorSpace;atlas.needsUpdate=true;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-.5,.5,.5,-.5,.01,3);
 cam.position.z=1;
 const rt=new T.WebGLRenderTarget(768,768,{depthBuffer:false});
 const meshes=d.vertexPositions.map((v,i)=>{
  const geo=new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(d.indices[i].slice(),1));
  geo.setAttribute('uv',new T.BufferAttribute(d.vertexUvs[i].slice(),2));
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(v.length/2*3),3));
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,transparent:true,depthTest:false,side:T.DoubleSide}));
  o.frustumCulled=false;o.material.forceSinglePass=true;scene.add(o);return o
 });
 let lastX,lastY,lastPat=0;
 const stand=face.parent.parent;
 function update(x,y){
  const t=stand.userData.pat||0;
  if(t===lastPat&&Math.abs(lastX-x)<.003&&Math.abs(lastY-y)<.003)return;
  lastX=x;lastY=y;lastPat=t;
  const envelope=(1-t)**2;
  params.values[params.ids.indexOf('Param3')]=.85*Math.sin(t*15)*envelope;
  params.values[params.ids.indexOf('Param4')]=.54*Math.sin(t*12)*envelope;
  for(const [key,value] of Object.entries({ParamEyeBallX:-x,ParamEyeBallY:y,ParamAngleX:-23*x,ParamAngleY:22*y})){
   params.values[params.ids.indexOf(key)]=value
  }
  model.update();
  meshes.forEach((o,i)=>{
   const p=o.geometry.attributes.position,v=d.vertexPositions[i];
   for(let k=0;k<p.count;k++)p.setXYZ(k,-.927*v[k*2],.927*v[k*2+1]+.012,0);
   p.needsUpdate=true;o.renderOrder=d.renderOrders[i];o.material.opacity=d.opacities[i]
  });
  const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),prev=renderer.getRenderTarget();
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.render(scene,cam);
  renderer.setRenderTarget(prev);renderer.setClearColor(color,alpha)
 }
 update(0,0);
 const mat=face.material;
 mat.map=rt.texture;
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 art=texture2D(map,vMapUv);
    float rim=0.;
    if(art.a<.96) {
      for(int i=0;i<16;i++){
        float a=float(i)*.392699;
        rim=max(rim,texture2D(map,vMapUv+vec2(cos(a),sin(a))*.014).a);
      }
    }
    diffuseColor*=vec4(art.rgb+(1.-art.a)*vec3(1.,.946,.84),max(art.a,rim));
  `)
 };
 mat.needsUpdate=true;return update;
}
