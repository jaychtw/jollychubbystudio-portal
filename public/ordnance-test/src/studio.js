// Inspection studio. Models stay in metres locally. One studio unit is one specimen length.
(function(T){
 const V=T.Vector3,B=T.Box3;
 function makeFinish(){
  let seed=8562,r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const d=512, pixels=new Uint8Array(d*d*4);
  for(let i=0;i<pixels.length;i+=4){
   pixels[i]=255*r();pixels[i+1]=255*r();pixels[i+2]=255*r();pixels[i+3]=255;
  }
  const texture=new T.DataTexture(pixels,d,d,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.needsUpdate=true;return texture;
 }
 const grain=makeFinish();
 function dress(o,d){
  const mat=o.material;
  if(!mat || mat.userData.atlasFinish)return;
  mat.userData.atlasFinish=true;
  if(/^(Label|Groove)/.test(mat.name))return;
  let fill=/^Amber/.test(mat.name),metal=/^(Bare|Section)/.test(mat.name);
  if(fill){mat.emissive.setHex(0x321800);mat.roughness=.54}
  mat.onBeforeCompile=s=>{
   s.uniforms.noiseMap={value:grain};s.uniforms.specimenSpan={value:d};
   s.vertexShader='uniform float specimenSpan;varying vec3 atlasCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n atlasCoord=position/specimenSpan;');
   s.fragmentShader='uniform sampler2D noiseMap; varying vec3 atlasCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=atlasCoord.xy+atlasCoord.z*vec2(.319,1.121);
    vec3 fine=texture2D(noiseMap,p*2.1).rgb-.5;
    vec3 grain=texture2D(noiseMap,p*.29).rgb-.5;
    float tone=texture2D(noiseMap,p*.026).g-.5;
    float mottling=dot(fine,vec3(.33))+grain.g*.41+tone*.28;
    diffuseColor.rgb*=1.+mottling*.36;
    `+(fill?`
     float pattern=abs(fract((p.x-p.y)*91.)-.5);
     diffuseColor.rgb*=.82+.18*smoothstep(.07,.17,pattern);
    `:metal?`
     diffuseColor.rgb*=1.+.26*(texture2D(noiseMap,p*vec2(2.75,.021)).g-.5);
    `:`
     float wear=texture2D(noiseMap,p*vec2(.048,1.38)).r;
     diffuseColor.rgb+=vec3(.11,.095,.076)*smoothstep(.56,.78,dot(grain,vec3(.48))+wear*.4);
    `)).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+mottling*.21,.19,.95);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+fine*.087+grain*.037);');
  };
  mat.customProgramCacheKey=()=>[fill,metal].join('-');
 }
 function figure(){
  // Silhouette profile, proportions relative to the 1.8 m reference.
  const shape=new T.Shape(),half=[[0,1],[.032,.991],[.043,.959],[.04,.921],[.023,.89],[.026,.868],[.093,.842],[.111,.81],[.119,.725],[.134,.668],[.147,.564],[.164,.511],[.154,.476],[.142,.47],[.133,.49],[.122,.553],[.098,.628],[.087,.68],[.076,.73],[.073,.614],[.087,.554],[.091,.46],[.077,.32],[.081,.235],[.063,.082],[.061,.043],[.087,.019],[.086,0],[.03,0],[.025,.032],[.024,.144],[.011,.24],[.015,.31],[0,.46]];
  shape.moveTo(0,1);half.slice(1).forEach(([x,y])=>shape.lineTo(x,y));half.slice(0,-1).reverse().forEach(([x,y])=>shape.lineTo(-x,y));
  return new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xa1afbb,side:T.DoubleSide,transparent:true,opacity:.65}));
 }
 window.createStudio=()=>{
  const scene=new T.Scene(),base=new T.Group(),human=figure();
  scene.add(base,human);
  scene.add(new T.HemisphereLight(0xeff6ff,0x857867,.32));
  function spot(x,y,z,c,intensity){let l=new T.DirectionalLight(c,intensity);l.position.set(x,y,z);scene.add(l)}
  spot(-3,5,2,0xfff2d7,1.37);spot(3,2,-3,0xd6e9ff,2.16);spot(1,.3,4,0xd2e5ff,.31);
  spot(-2,.35,-3,0xffecd4,1.04);spot(.6,-3,1,0xb7b1a4,.13);
  const clay=new T.MeshStandardMaterial({color:0xc3c2bb,roughness:.8,metalness:.06,side:T.DoubleSide});
  const wire=new T.MeshBasicMaterial({color:0x9ebeca,transparent:true,opacity:.68,wireframe:true});
  const floor=new T.Mesh(new T.PlaneGeometry(15,15),new T.ShaderMaterial({
   transparent:true,depthWrite:false,extensions:{derivatives:true},
   uniforms:{spread:{value:1},ratio:{value:1},foot:{value:new T.Vector2(.45,.12)}},
   vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float spread,ratio;uniform vec2 foot;
    void main(){
     float r=length(p)/spread;
     vec2 u=p*14./ratio,dd=max(fwidth(u),vec2(.0001)),g=abs(fract(u-.5)-.5)/dd;
     float line=1.-min(min(g.x,g.y),1.);
     float gr=line*.105*(1.-smoothstep(.0,1.55,r))*(1.-smoothstep(.3,1.,max(dd.x,dd.y)));
     float ring=1.-smoothstep(0.,max(fwidth(r)*1.2,.0005),abs(r-.593));
     float ring2=1.-smoothstep(0.,max(fwidth(r)*1.2,.0005),abs(r-.609));
     float tick=step(.74,fract(atan(p.y,p.x)*22.9183))*(1.-smoothstep(.005,.008,abs(r-.601)));
     vec2 a=p/foot;
     float shadow=.64*exp(-dot(a,a)*1.5);
     float glow=gr+.16*ring+.065*ring2+.12*tick;
     gl_FragColor=vec4(mix(vec3(.003,.007,.015),vec3(.57,.7,.8),glow/(.0001+glow+shadow)),min(.93,glow+shadow));
    }`
  }));
  floor.rotation.x=-Math.PI/2;scene.add(floor);
  const dash=new T.Line(new T.BufferGeometry().setFromPoints([new V(-1,0,0),new V(1,0,0)]),new T.LineDashedMaterial({color:0xcda24d,dashSize:.016,gapSize:.013,opacity:.66,transparent:true}));
  dash.computeLineDistances();scene.add(dash);
  let model,ref,pins=[],bounds=new B(),all=new B(),length,center=new V(),size=new V();
  function load(obj,data){
   ref=data;length=data.lengthM;
   if(model)base.remove(model);
   model=obj.clone(true);base.add(model);base.scale.setScalar(1/length);
   model.traverse(o=>{if(o.isMesh){o.paint=o.material;dress(o,length);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()}});
  }
  function layout(amount,section,scale,style,exploded){
   if(!model)return;
   pins=poseAtlas(model,ref.index,amount,section);base.updateMatrixWorld(true);
   bounds.makeEmpty();
   model.traverse(o=>{
    if(!o.isMesh)return;
    o.material=style===1?clay:style===2?wire:o.paint;
    if(o.visible)bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
   });
   bounds.getSize(size);bounds.getCenter(center);all.copy(bounds);
   let span=Math.max(size.x,size.y,size.z),units=Math.max(span,scale?1.8/length:0);
   floor.position.set(center.x,bounds.min.y-.07*units,center.z);
   floor.scale.setScalar(units);floor.material.uniforms.ratio.value=1;
   floor.material.uniforms.foot.value.set(.42*size.x/units,Math.max(.065,.54*size.z/units));
   dash.visible=exploded;dash.scale.x=size.x*.59;
   human.visible=scale;
   if(scale){
    const h=1.8/length;human.scale.setScalar(h);
    human.position.set(bounds.max.x+.22*h+.025,bounds.min.y,0);
    all.expandByObject(human);
   }
  }
  function frame(camera,orbit,w,h){
   // Derive the minimum distance to contain all projected box corners at this angle.
   let target=all.getCenter(new V()),s=all.getSize(new V());
   let sx=Math.sin(orbit.yaw),cx=Math.cos(orbit.yaw),sy=Math.sin(orbit.pitch),cy=Math.cos(orbit.pitch);
   const forward=new V(sx*cy,sy,cx*cy),right=new V(cx,0,-sx),up=new V().crossVectors(forward,right);
   const f=Math.tan(camera.fov*Math.PI/360),fx=f*camera.aspect*.87,fy=f*Math.max(.46,Math.min(.73,1-165/h));
   let dist=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,vertices=[];
   for(let x of [-.5,.5])for(let y of [-.5,.5])for(let z of [-.5,.5]){
    let a=new V(x*s.x,y*s.y,z*s.z),u=a.dot(right),v=a.dot(up),q=a.dot(forward);
    vertices.push([u,v,q]);dist=Math.max(dist,q+Math.max(Math.abs(u)/fx,Math.abs(v)/fy));
   }
   for(let [u,v,q] of vertices){
    minX=Math.min(minX,u/(dist-q));maxX=Math.max(maxX,u/(dist-q));minY=Math.min(minY,v/(dist-q));maxY=Math.max(maxY,v/(dist-q));
   }
   target.addScaledVector(right,dist*((minX+maxX)*.43+orbit.x*f*camera.aspect));
   target.addScaledVector(up,dist*((minY+maxY)*.42+orbit.y*f));
   camera.position.copy(target).addScaledVector(forward,dist/orbit.zoom);
   camera.lookAt(target);camera.near=dist*.001;camera.far=dist*55;camera.updateProjectionMatrix();camera.updateMatrixWorld();
   human.quaternion.copy(camera.quaternion);
   return {bounds,pins:pins.map(v=>v.clone().multiplyScalar(1/length)),center,size};
  }
  return {scene,load,layout,frame,base,human,dash,floor};
 };
})(THREE);
