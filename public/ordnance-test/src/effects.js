// A deterministic cloud of animated, pre-lit volume slices. All timing and
// distances here are artistic controls in compressed stage units.
(function(T){
const V=T.Vector3, tau=Math.PI*2,cl=x=>Math.min(1,Math.max(0,x)),smooth=t=>cl(t)**2*(3-2*cl(t));
window.createBurst=function(scene,id,map){
 let state=72023+id,random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const small=id<3,fan=id===2,deep=id===6||id===7,air=id>=8,thermal=id===10;
 const scale=[0,.39,.44,.65,.97,1.15,1.09,1.24,1.04,1.24,1.39][id],height=thermal?2:air?1.7:0;
 let group=new T.Group();scene.add(group);
 const light=new T.PointLight(0xffa344,0,26);light.position.set(0,2+height,0);group.add(light);
 const layer=new T.InstancedBufferGeometry().copy(new T.PlaneBufferGeometry(1,1));
 const buf=()=>new T.InstancedBufferAttribute(new Float32Array(620*4),4).setUsage(T.DynamicDrawUsage);
 const geo=buf(),pose=buf(),mix=buf();
 layer.setAttribute("cloud",geo);layer.setAttribute("transform2",pose);layer.setAttribute("params",mix);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{stamp:{value:map},age:{value:0}},vertexShader:`
 attribute vec4 cloud,transform2,params;
 varying vec2 tex;varying vec4 control;varying float altitude;
 void main(){
 vec4 p=modelViewMatrix*vec4(cloud.xyz,1.);
 vec2 q=position.xy*vec2(cloud.w,transform2.x);
 float c=cos(transform2.y),s=sin(transform2.y);
 vec2 off=mat2(c,s,-s,c)*q;
 altitude=cloud.y+viewMatrix[1].x*off.x+viewMatrix[1].y*off.y;
 p.xy+=off;
 gl_Position=projectionMatrix*p;
 tex=vec2(mod(transform2.z,2.),floor(transform2.z*.5))*.5+uv*.496+.002;
 control=params;
 }`,fragmentShader:`
 uniform sampler2D stamp;uniform float age;
 varying vec2 tex;varying vec4 control;varying float altitude;
 void main(){
 vec4 v=texture2D(stamp,tex);
 float a=control.x*v.a*smoothstep(0.,.06+.31*step(1.5,control.z),altitude);
 if(a<.008)discard;
 float hot=control.y,kind=control.z;
 float s=v.r;float heat=clamp(v.g*1.12+v.b*.18-.16,0.,1.);
 vec3 shadow=vec3(.105,.091,.088);
 vec3 lit=vec3(.435,.414,.39);
 if(kind>0.5){shadow=vec3(.21,.147,.106);lit=vec3(.856,.745,.6);}
 if(kind>1.5){shadow=vec3(.402,.34,.27);lit=vec3(.98,.875,.722);}
 if(kind>2.5){shadow=vec3(.52,.59,.62);lit=vec3(1.);}
 vec3 color=mix(shadow,lit,clamp(s*1.2+control.w-.5,0.,1.));
 if(hot>0.){
 float f=clamp(heat*1.34+hot*1.57-1.275,0.,1.5);
 vec3 flame=mix(vec3(.49,.065,.009),vec3(1.,.255,.006),smoothstep(.04,.40,f));
 flame=mix(flame,vec3(1.,.785,.085),smoothstep(.37,.78,f));
 flame=mix(flame,vec3(1.,.995,.815),smoothstep(.76,1.24,f));
 color+=vec3(.24,.068,.012)*hot*hot;
 color=mix(color,flame,smoothstep(.01,.29,f));
 }
 gl_FragColor=vec4(color,a);
 }`});
 const clouds=new T.Mesh(layer,mat);clouds.frustumCulled=false;clouds.renderOrder=8;group.add(clouds);
 const fragments=new T.InstancedMesh(new T.DodecahedronBufferGeometry(1),new T.MeshStandardMaterial({color:0x463121,roughness:1}),172);
 fragments.frustumCulled=false;group.add(fragments);
 const points=new Float32Array(250*6),colors=new Float32Array(250*6),linesG=new T.BufferGeometry();
 linesG.setAttribute('position',new T.BufferAttribute(points,3));linesG.setAttribute('color',new T.BufferAttribute(colors,3));
 const lines=new T.LineSegments(linesG,new T.LineBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending}));
 lines.frustumCulled=false;lines.renderOrder=9;group.add(lines);
 const ring=new T.Mesh(new T.RingBufferGeometry(.928,1,144),new T.MeshBasicMaterial({color:0xffeaca,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.055;group.add(ring);
 const mist=new T.Mesh(new T.SphereBufferGeometry(1,64,28),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{alpha:{value:0}},
    vertexShader:`varying float edge;void main(){vec4 p=modelViewMatrix*vec4(position,1.);edge=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying float edge;uniform float alpha;void main(){gl_FragColor=vec4(.94,.97,1.,alpha*(.08+.74*pow(1.-edge,3.)));}`
 }));group.add(mist);mist.renderOrder=10;
 const glow=new T.Mesh(new T.PlaneBufferGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{brightness:{value:0}},
 vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;uniform float brightness;void main(){float f=max(0.,1.-length(q));gl_FragColor=vec4(1.,.57,.195,brightness*f*f*f);}`}));
 glow.renderOrder=11;group.add(glow);
 const seeds=Array.from({length:700},(_,i)=>({a:i*2.39996+random()*.6,b:random(),c:random(),d:random(),e:random(),k:Math.floor(random()*4)}));
 const tmp=new T.Object3D(),view=new V(),lst=[];
 function puff(i,x,y,z,w,h,rot,a,fire,kind=0,shade=.5){
  if(a<.01||w<.01)return;
  lst.push({x,y,z,w,h,rot,k:seeds[i].k,a:cl(a),fire,kind,shade,depth:x*view.x+y*view.y+z*view.z});
 }
 function update(t,r,camera,lowMotion){
  group.visible=t>=(deep?-.65:thermal?-.62:0);
  if(!group.visible)return 0;
  view.set(0,0,1).applyQuaternion(camera.quaternion);
  const f=Math.max(0,t),bang=t<0?0:Math.exp(-f*(small?19:deep?11:6.8));
  const inc=cl(1-Math.exp(-f*(small?10:3.6)));
  const decay=cl(1-f/(small?.5:deep?.43:thermal?2.9:air?2.35:1.76));
  const rise=scale*(1-Math.exp(-f*1.8))*(deep?3.1:1.55)+f*1.14;
  const s=scale*(.08+.92*inc);
  light.intensity=(lowMotion?.35:1)*(bang*(small?3:10)+decay*inc*(deep?.5:small?.7:2.1));
  glow.visible=t>=0;glow.position.copy(view).multiplyScalar(s*2.8);glow.position.y+=height+rise*.64;
  glow.quaternion.copy(camera.quaternion);glow.scale.setScalar((3+s*15));
  glow.material.uniforms.brightness.value=(lowMotion?.22:.8)*(bang*3.5+decay*decay*(deep?.2:1));
  ring.visible=t>0&&r<24;ring.material.opacity=.38*(1-smooth(r/19));ring.scale.setScalar(r);
  mist.visible=t>0&&t<1.5;mist.scale.set(r,r*(air?.74:.36),r);mist.position.y=height*.5;
  mist.material.uniforms.alpha.value=(air?.74:.27)*(1-smooth(t/1.15));
  lst.length=0;
  if(deep||thermal){
    const u=cl((t+.65)/.65);
    for(let i=0;i<23;i++){
      const {a,b,c,d}=seeds[i];let rad=(thermal?3.1:.85)*u*b;
      puff(i,Math.cos(a)*rad,height+u*c*(thermal?1:.68),Math.sin(a)*rad,(1.5+c)*u*(thermal?1.45:.65),(.8+b)*u,d*6+u,.58*(1-smooth(f/.34)),0,thermal?3:2);
    }
  }
  if(t>=0){
    // Rolling cap with a darker advancing edge, bright centre and rising wisps.
    for(let i=0;i<53;i++){
      const {a,b,c,d,e}=seeds[i];let u=f-(i<12?0:.34*b);
      if(u<0)continue;
      let k=cl(1-Math.exp(-u*(small?12:4)));
      let size=scale*(.1+k*(i<10?3.45:1.25+1.85*d))*(1+.14*u);
      let radial=k*scale*(i<10?.88:(.74+b*1.82))*(thermal?1.35:deep?.69:1);
      const x=radial*Math.cos(a)+.34*f*f/(1+f),z=radial*Math.sin(a);
      const y=height+rise*(.64+.62*c)+k*scale*(c*1.85-.22);
      let hot=decay*(.92+.33*e-(i>=10?.22*b:0));
      puff(i,x,y,z,size,size*(deep?1.35:.93),a+Math.sign(x)*(-1.18*k-.22*f),
       (1-smooth((f-1.3-d*2)/4))*(small?.76:1.05),hot,deep?1:0,.36+.23*c);
    }
    // Dense stem and upward earth jets.
    for(let i=53;i<82;i++){
      const {a,b,c,d}=seeds[i],rad=(.1+b*1.17)*s;
      let y=(height+rise*.83)*c+(deep?Math.sin(Math.PI*cl(f/2))*4*c:0);
      puff(i,Math.cos(a)*rad+.16*f,y,Math.sin(a)*rad,(1.32+d)*s,(2.3+c)*s,a*.11,
        .86*(1-smooth((f-1.1)/3.9)),deep?0:decay*(1.12-.36*c),deep?1:0,.34+.22*c);
    }
    for(let i=82;i<161;i++){
      const {a,b,c,d,e}=seeds[i];
      let rad=(1-Math.exp(-f*(1.55+b*1.35)))*(3.8+4.15*c)*Math.sqrt(scale)+f*.45;
      if(thermal)rad-=1.55*smooth((f-.95)/.82);
      const sz=(.25+inc)*(1.53+2.1*e)*(.72+f*.23)*Math.sqrt(scale);
      puff(i,Math.cos(a)*rad+.26*f,sz*.142+d*f*.12,Math.sin(a)*rad,sz,sz*(.43+d*.21),b*.9-.45,
       (.45+.45*b)*(1-smooth((f-.75-c*1.9)/3.48)),decay*.34,2,.45+.14*d);
    }
    // Filament trails from the fastest ejecta.
    for(let j=0;j<19;j++){
      const {a,b,c,d}=seeds[j+177];const theta=fan?(d-.5)*1.05:a;
      for(let m=0;m<13;m++){
       const u=Math.min(.87,f)*(.11+.074*m),rad=(3+b*9)*u*Math.sqrt(scale);
       let y=height+(deep?7+11*c:2+7*c)*u-5.5*u*u;
       if(y<0)continue;
       const sz=(deep?1.21:.76)*(.47+(13-m)/13)*Math.sqrt(scale)+.6*f;
       puff(199+j*13+m,Math.cos(theta)*rad,y,Math.sin(theta)*rad,sz,sz,a+f,
        (deep?.86:.41)*(1-smooth((f-.25-d*.44)/(deep?1.36:.8))),.31*decay,deep?1:2,.44);
      }
    }
  }
  lst.sort((a,b)=>a.depth-b.depth);
  lst.forEach((p,i)=>{
    geo.setXYZW(i,p.x,p.y,p.z,p.w);pose.setXYZW(i,p.h,p.rot,p.k,0);mix.setXYZW(i,p.a,p.fire,p.kind,p.shade)
  });
  layer.instanceCount=lst.length;geo.needsUpdate=pose.needsUpdate=mix.needsUpdate=true;
  let nl=0,nf=0;
  if(t>=0)for(let i=0;i<244;i++){
    const {a,b,c,d,e}=seeds[i+410];const dir=fan?(c-.5)*1.05:a;
    const speed=fan?11+16*b:small?7+17*b:4+11*b,vy=fan?1+d*3.3:(deep?2+14*d:1+8*d);
    let u=f-e*.113,life=(small?.39:.92)*(.3+c);
    if(u<0)continue;
    const X=Math.cos(dir)*speed,Z=Math.sin(dir)*speed;
    if(u<life&&(!deep||i<48)){
      let y=height+vy*u-4*u*u;
      if(y>.04){
        const k=Math.max(0,u-.012-.058*b);
        points.set([X*u,y,Z*u,X*k,height+vy*k-4*k*k,Z*k],nl*6);
        let v=cl((1-u/life)*2);
        colors.set([2*v,1.38*v,.52*v,.14*v,.05*v,0],nl++*6);
      }
    }
    if(i>=172||air&&i>48)continue;
    const ground=(vy+Math.sqrt(vy*vy+19.6*height))/9.8;
    if(u>=ground)continue;let age=Math.min(u,ground);
    tmp.position.set(X*age*.53,Math.max(.047,height+age*vy-4.9*age*age),Z*age*.53);
    tmp.rotation.set(c+age*9,d+age*6.44,a-age*4.5);
    const size=(.01+e*e*.098)*scale*(deep?1.43:.84);
    tmp.scale.set(size*1.48,size,size*.75);tmp.updateMatrix();fragments.setMatrixAt(nf++,tmp.matrix);
  }
  fragments.count=nf;fragments.instanceMatrix.needsUpdate=true;
  linesG.setDrawRange(0,2*nl);linesG.attributes.position.needsUpdate=linesG.attributes.color.needsUpdate=true;
  return lowMotion?0:bang*(small?.28:.65);
 }
 return {update,dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.dispose?.()});scene.remove(group)}};
};
})(THREE);
