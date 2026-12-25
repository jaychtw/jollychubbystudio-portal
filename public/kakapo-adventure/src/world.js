/* One camera and one bird across the entire escape and pursuit. */
(function(){
'use strict';
const T=THREE, V=(...q)=>new T.Vector3(...q),C=v=>new T.Color(v);
const {clamp,mix,smooth}=KapoGame,{sin,cos,PI,abs}=Math;
function environment(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
 const grad=g.createLinearGradient(0,0,0,256);
 for(const [a,col] of [[0,'#6f8197'],[.38,'#74828c'],[.45,'#364146'],[.57,'#25282a'],[1,'#443426']])grad.addColorStop(a,col);
 g.fillStyle=grad;g.fillRect(0,0,512,256);
 for(const [x,y,w,h] of [[77,39,101,24],[310,62,40,39],[432,86,38,16],[166,50,15,57]]){
  g.fillStyle='#e3eee9';g.fillRect(x,y,w,h);
 }
 const env=new T.CanvasTexture(c);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;return env
}
function hollow(scene,tex){
 const root=new T.Group();scene.add(root);
 const cameraShadow=kapoShadow(root,1.17,1.51);cameraShadow.position.set(.58,.011,-.87);
 const bark=new T.MeshStandardMaterial({map:tex('bark'),bumpMap:tex('bark'),bumpScale:.093,color:0x857562});
 const green=new T.MeshStandardMaterial({map:tex('moss'),bumpMap:tex('moss'),bumpScale:.053,color:0x8f993f});
 const fern=new T.MeshLambertMaterial({map:tex('fern'),alphaTest:.34,side:T.DoubleSide,color:0xabb784});
 const add=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o};
 const trunk=add(new T.CylinderGeometry(.87,1.75,10,27,12),bark,2.11,4.58,-2.48);trunk.rotation.z=-.084;
 for(let i=0;i<14;i++){
   const u=i/14*PI*2,x=2.21+cos(u)*2.5,z=-2.53+sin(u)*2.51;
   const path=new T.CatmullRomCurve3([V(2+cos(u)*1.14,3.8,-2.44+sin(u)),V(2+cos(u)*1.5,1.46,-2.45+sin(u)*1.4),V(x,.16,z),V(x+cos(u)*1.55,-.16,z+sin(u)*.86)]);
   add(new T.TubeGeometry(path,27,.205+.072*sin(i),9),i%4?bark:green);
   if(i%2===0)add(new T.TubeGeometry(path,22,.17,8),green,-.046,.081,.043)
 }
 const arch=new T.CatmullRomCurve3([V(-1.42,.05,-3.4),V(.55,1.75,-2.96),V(1.48,1.58,-2.68),V(2.21,.17,-1.79)]);
 add(new T.TubeGeometry(arch,32,.31,11),green);
 add(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0x18150d}),.95,.46,-2.77).scale.set(1.21,1.1,.76);
 for(let i=0;i<30;i++){
  const x=(i%2?-1:1)*(1.3+sin(i*1.94)*.41),z=-2.4+cos(i*4.05)*1.86;
  const o=add(new T.SphereGeometry(1,11,7),green,x,-.08,z);o.scale.set(.57,.19+sin(i*3.8)*.12,.63);
  for(let j=0;j<3;j++){
   let f=add(new T.PlaneGeometry(.48,.92).translate(0,.46,0),fern,x,.03,z);
   f.rotation.set(-.53+sin(i)*.4,i+j*2,.54*sin(i*6.1+j),'YXZ')
  }
 }
 return root
}
window.makeWorld=function(renderer,tex){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.027,132);
 scene.background=C(0x385269);scene.fog=new T.FogExp2(0x334b62,.046);scene.environment=environment();
 const bird=makeKapo(),mother=makeKapo({adult:true}),shadow=kapoShadow(scene,.81,1.1);
 scene.add(bird.root,mother.root);mother.root.scale.setScalar(1.44);
 const van=makeVan(scene),out=new T.Group();scene.add(out);
 const wild=makeWilds(out,tex),trail=makeTrail(out,tex),sanctuary=hollow(out,tex);
 const sky=new T.Mesh(new T.PlaneGeometry(198,108),new T.MeshBasicMaterial({map:tex('sky'),fog:false,depthWrite:false,toneMapped:false}));
 const mask=document.createElement('canvas');mask.width=8;mask.height=256;
 const ctx=mask.getContext('2d'),fade=ctx.createLinearGradient(0,0,0,256);fade.addColorStop(0,'white');fade.addColorStop(.264,'white');fade.addColorStop(.422,'black');fade.addColorStop(1,'black');
 ctx.fillStyle=fade;ctx.fillRect(0,0,8,256);
 sky.material.alphaMap=new T.CanvasTexture(mask);sky.material.transparent=true;sky.renderOrder=-30;sky.position.set(0,-10,-83);scene.add(sky);
 const lights=new T.Group();scene.add(lights);
 const hemi=new T.HemisphereLight(0xcadffe,0xc4a275,1.45),sun=new T.DirectionalLight(0xffe1b4,2.64);
 sun.position.set(3,6,-7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:8,bottom:-8,near:.4,far:32});sun.shadow.normalBias=.014;sun.shadow.bias=-.00037;
 sun.target.position.set(0,0,-2);lights.add(hemi,sun,sun.target);
 const headlights=[-1,1].map(k=>{
  const a=new T.SpotLight(0xffe6b2,19,28,.43,.54,1.5);a.position.set(1.46*k,1.21,3.89);
  a.target.position.set(k*1.29,0,-3.16);lights.add(a,a.target);return a
 });
 const beam=new T.SpotLight(0xffecc1,0,34,.275,.69,1.38);
 beam.position.set(3,5.4,4.1);lights.add(beam,beam.target);
 const projected=V();let prev='',lastT=0,roll=0,airCam=0,smoothY=0;
 function screen(x,y,z){
  projected.set(x,y,z).project(camera);
  return [clamp((projected.x+1)*50,14,86),clamp((1-projected.y)*50,19,71)]
 }
 function render(s,dt=1/60,quality=1,reduced=false){
   const {phase,step:k,t}=s,inside=phase==='van',leap=phase==='leap',finish=phase==='home'||phase==='result';
   const change=prev!==phase||lastT>t;prev=phase;lastT=t;
   const d=s.distance,day=.37*smooth((d-158)/754)+.63*smooth((d-951)/728),farm=smooth((d-475)/61)*(1-smooth((d-1088)/55));
   const u=leap?clamp(s.age*.5):inside?0:1,blend=smooth(u),rise=inside?0:leap?.83:0;
   const travel=leap?3.75*u*u:0;
   van.root.visible=inside||leap&&u<.92;
   van.root.position.set(0,rise,travel);out.position.y=inside?-.83:0;
   lights.visible=!inside||k>=10;out.visible=!inside||k>=10;sky.visible=out.visible;
   if(inside&&k<10)scene.background.set(0x324655);else scene.background.set(0x4c6272);
   sky.material.color.setRGB(.055,.16,.285).lerp(C(0x98c7f1),smooth(day*2.1)).lerp(C(0xfffaf0),smooth((day-.43)*2.1));
   const fill=inside?s.open*.62:leap?.62+.38*blend:1;
   scene.fog.color.setHex(0x324e67).lerp(C(0x7998ac),smooth(day*2.27)).lerp(C(0xc1ac8b),smooth((day-.47)*2));
   scene.background.copy(scene.fog.color);
   sky.material.opacity=.14+day*.62;
   scene.fog.density=inside?.025:.047-day*.009;
   hemi.color.set(0x88b5e6).lerp(C(0xcce3ff),day);hemi.groundColor.set(0x6c7187).lerp(C(0xc29e68),day);
   hemi.intensity=fill*(1.16+.36*day);sun.intensity=fill*(1.68+day*1.48);
   sun.color.set(0xb6deff).lerp(C(0xffd791),smooth((day-.26)/.6));
   for(let j=0;j<2;j++){
     const a=headlights[j],v=(j?1:-1);a.position.x=s.x*.4+v*1.51;
     a.target.position.x=s.x*.55+v*(s.danger?.74:1.42);
     a.intensity=fill*(8.1*(1-day)+(s.danger?35:0)+s.danger*7)*(finish?0:1)
   }
   beam.intensity=fill*(s.danger>=2?109:25*farm);beam.target.position.set(s.danger>=2?s.x:4.6*sin(t*1.55),.11,s.danger>=2?0:-7.2);
   const shake=(reduced?0:s.shake),cx=sin(t*61)*shake*.029,cy=cos(t*66)*shake*.037;
   let x=s.x,y=s.y,z=s.z+travel,yaw=s.yaw,look=s.look,glide=s.glide;
   // Match road motion across the cut from a retreating van to the landing.
   const retreat=age=>12-12*(1-Math.exp(-age*.78));
   let offset=inside?retreat(k===10?s.age:1.39+s.age):leap?(retreat(1.39+(s.doorWait||0))-sin(PI*u)*2.4)*(1-blend):0;
   if(out.visible){
     wild.update({distance:d+offset,t,dt,day,farm,quality});trail.update(s,dt,day,quality,reduced,offset)
   }
   sanctuary.visible=finish;mother.root.visible=finish;
   const momT=phase==='result'?7.2:s.age;
   if(inside||leap){
     const pre=clamp(1-s.fall),h=k<=1?.395*pre:k===7||k===9||k===8||k===10?s.y*.58:k===6||k===5?.11:0;
     const camX=s.x*(k===0||k===1?.26:.50);
     const camZ=s.z+travel+1.82;
     const shift=leap?0:k===11?.08:0;
     camera.position.set(camX+cx,.936+h*.58+cy+rise+shift,camZ);
     // Pan up to the latch, stay inside the walls and see the landing at the same horizon.
     camera.fov=55+3*s.open;camera.lookAt(s.x*.4,.59+h*.79+rise,z-1.42);
     if(leap){
       camera.position.set(.08*(1-blend),mix(1.84,1.18,blend)+sin(u*PI)*.31,z+mix(1.82,2.24,blend));
       camera.lookAt(0,mix(1.14,.40,blend),-1.85);
       camera.fov=mix(58,53,blend)
     }
     van.update({...s,camera});
     if(k<=1){
       const q=van.cage.localToWorld(V(0,.037,0));x=q.x;y=q.y;z=q.z;
       bird.root.rotation.z=van.cage.rotation.z;bird.root.rotation.x=van.cage.rotation.x
     }else bird.root.rotation.x=bird.root.rotation.z=0;
   }else if(finish){
     // A three-quarter reverse angle makes both faces legible as they nuzzle.
     const f=clamp(momT/2.9),v=1-(1-f)**2,settle=smooth((momT-2.26)/1.84),meet=smooth((momT-3.4)/1.2);
     x=mix(-.95,-.085,v);z=mix(1.17,-.64,v);y=.01;yaw=mix(-.31,-1.22,settle);look=-.15;
     glide=(1-v)*.45+sin(settle*PI)*.5;
     mother.root.position.set(.66-.105*meet,.005,-.88);
     mother.root.rotation.set(0,1.99+.13*settle,0);
     mother.update({t,dt,look:-.16+.08*sin(t*2),wet:.13,land:.45*meet,freeze:0});
     const h=smooth(momT/6.6);
     camera.position.set(mix(-.73,-.24,h),mix(1.06,.706,h),mix(3.03,1.24,h));
     camera.lookAt(mix(-.09,.176,h),.415,-.704);
     camera.fov=mix(51,41,h)
   }else{
     if(change)airCam=smoothY=0;
     airCam=mix(airCam,s.glide,1-Math.exp(-5.4*dt));smoothY=mix(smoothY,s.y,1-Math.exp(-8.5*dt));
     camera.fov=53+(reduced?0:airCam*2+(s.rush>0?1.7:0));const tilt=smoothY*.78;
     camera.position.set(s.x*.82+cx,1.18+tilt+airCam*.54+cy,2.24+airCam*.38);
     camera.lookAt(s.x*.65+.19*s.turn,.40+tilt*.59,-1.85);
     roll=mix(roll,reduced?0:-s.turn*.032,1-Math.exp(-dt*6));camera.rotateZ(roll)
   }
   const wading=(phase==='run'||phase==='caught')?trail.road.creek.contact(s):0;
   bird.root.position.set(x,y-.146*wading,z);bird.root.rotation.y=yaw;
   bird.update({...s,dt,look,glide});
   const under=inside?(k<=1?y:k>=6&&k<=9?s.y:0):s.onRamp?y:0;
   const gap=clamp(y-under);const pursuit=(s.phase==="run"||s.phase==="caught")?s.danger:0;
   shadow.position.set(x,under+.014,z+.046-.35*pursuit*(1-gap));
   shadow.visible=!(inside&&(k===1||k>=7&&k<=10));shadow.material.opacity=(.94-.73*gap)*(1-wading);
   shadow.scale.set(1+gap*.34,(1+gap*.54)*(1+.99*pursuit*(1-gap)),1);
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   if(renderer){
     if(!inside&&!leap&&!finish&&quality>.61)trail.road.reflect(renderer,scene,camera);
     renderer.render(scene,camera)
   }
 }
 return {scene,camera,render,screen,trail,bird,mother,van,wild};
};
})();
