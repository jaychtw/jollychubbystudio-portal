/* The valley lives in three depth ranges. Physical surface detail on the road,
   fogged terrain in the middle distance, a photographic plate past the treeline. */
(function(T){
'use strict';
const {PI,sin,cos,exp,min,max,pow}=Math,sat=x=>min(1,max(0,x)),smooth=x=>(x=sat(x))*x*(3-2*x);
const skies=['sky','moor','dusk','moor','tower'];
const light=[
 // fog, density, sky, bounce, hemi, warm key, intensity, exposure, env
 [0xadbfbe,.029,0xe2f0ff,0xb6987e,.97,0xffe2b6,3.36,.983,.97],
 [0xc1c4c3,.023,0xd4e4fb,0xa88e6f,1.34,0xffebbc,3.52,.98,1.03],
 [0xb17055,.03,0xe0beaf,0xce6743,1.31,0xff964e,3.6,1.05,.74],
 [0xa5b5b9,.049,0xc3dbe8,0x918c7a,1.43,0xe5eef3,2.01,1.03,1.02],
 [0x667789,.036,0x9db8d7,0x847975,1.51,0xb8d6f4,2.67,1.03,.85]
];
function studio(renderer){
 const cv=document.createElement('canvas');cv.width=768;cv.height=384;
 const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,384);
 for(let [p,col] of [[0,'#829fb4'],[.28,'#ccdee5'],[.43,'#eff6ff'],[.5,'#343d40'],[.55,'#211a16'],[.7,'#5e5441'],[1,'#2d2118']])g.addColorStop(p,col);
 c.fillStyle=g;c.fillRect(0,0,768,384);
 for(let i=0;i<170;i++){let f=.5+.5*sin(i*13.7);c.fillStyle='rgba(17,26,31,'+(.44+.25*f)+')';c.fillRect(i*4.66,155+27*sin(i*.09)-17*f,3+i%8,51)}
 for(let [x,y,w,h] of [[84,97,130,72],[301,110,61,60],[492,76,146,95],[637,90,39,54],[521,224,75,8]]){c.fillStyle='#fff3dd';c.fillRect(x,y,w,h)}
 const t=new T.CanvasTexture(cv);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;
 const gen=new T.PMREMGenerator(renderer),rt=gen.fromEquirectangular(t);
 gen.dispose();t.dispose();return rt.texture;
}
window.soilNormal=function(tex){
 let cv=document.createElement('canvas');cv.width=cv.height=1024;
 let c=cv.getContext('2d');c.drawImage(tex.image,0,0,1024,1024);
 let data=c.getImageData(0,0,1024,1024).data,buf=new Uint8Array(data.length);
 const h=(x,y)=>data[4*((x&1023)+((y&1023)<<10))+1];
 for(let y=0,k=0;y<1024;y++)for(let x=0;x<1024;x++){
   const dx=h(x-1,y)-h(x+1,y)+.6*(h(x-3,y)-h(x+3,y)),dy=h(x,y+1)-h(x,y-1)+.6*(h(x,y+3)-h(x,y-3));
   const n=127/Math.hypot(dx,dy,74);buf[k++]=128+n*dx;buf[k++]=128+n*dy;buf[k++]=128+n*74;buf[k++]=255;
 }
 const t=new T.DataTexture(buf,1024,1024);t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
};
window.makeWorld=function(renderer,tex,lite=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,16/9,.075,104);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 if(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')){
  scene.environment=studio(renderer);
 }
 const skyMat=new T.MeshBasicMaterial({map:tex.sky,depthWrite:false,toneMapped:false,fog:false});
 const sky=new T.Mesh(new T.PlaneGeometry(1,1),skyMat);sky.frustumCulled=false;sky.renderOrder=-1000;sky.visible=false;
 const key=new T.DirectionalLight(),hemi=new T.HemisphereLight(),rim=new T.DirectionalLight(0xb9d7fa,1.1);
 scene.add(key,key.target,hemi,rim);
 rim.position.set(-9,5,4);key.position.set(8,14,-12);key.target.position.set(0,0,-6);
 key.castShadow=true;key.shadow.mapSize.setScalar(lite?1024:2048);Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:11,near:.2,far:46});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00027;key.shadow.normalBias=.021;
 const terrain=makeTerrain(scene,sky),men=makeRomans(scene),enemy=makeEnemies(scene),fx=window.makeVFX?.(scene,lite);
 let level=0,focal=0,base=0;
 function render(s,aspect=16/9){
  const i=s.level-1,ls=light[i],end=s.phase==='end',rise=end?(s.reduce?1:smooth(s.elapsed/4.35)):0;
  terrain.update(s);men.update(s);s.frontZ=men.frontZ();enemy.update(s);
  if(s.level!==level){
   level=s.level;scene.fog=new T.FogExp2(ls[0],ls[1]);hemi.color.set(ls[2]);hemi.groundColor.set(ls[3]);hemi.intensity=ls[4];
   key.color.set(ls[5]);key.intensity=ls[6];rim.intensity=[1.1,1,.37,.8,.62][i];
   scene.background=skyMat.map=tex[skies[i]];skyMat.color.set(0xffffff);skyMat.needsUpdate=true;
   scene.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.envMapIntensity=ls[8]});
  }
  const age=s.elapsed,hit=s.phase==='impact'||s.phase==='rout',kick=hit&&!s.reduce?exp(-age*6.7)*(s.threat===4?1.38:s.threat===2?.62:1):0;
  let step=s.distance*10.13,travel=s.reduce?0:s.speed/1.55;
  let pulse=(s.phase==='threat'?.12*s.progress:hit?.12*exp(-age*2):0);
  const width=Math.min(1.78,Math.max(1.33,aspect));
  const offset=(s.stance===3?.235:s.stance===2?.08:0);
  focal+=(offset-focal)*(1-exp(-s.dt*4));
  const look=-.157-focal*.18+.149*rise;
  camera.fov=47+Math.max(0,1.76-width)*17-2*pulse;
  camera.aspect=aspect;camera.updateProjectionMatrix();
  camera.position.set(.023*sin(.5*step)*travel+.055*kick*sin(age*74),2.95+focal+.026*sin(step)*travel+.077*kick*cos(65*age)+5.8*rise,3.88+(1.78-width)*.7+.32*kick-pulse-7*rise);
  camera.rotation.set(look+.0065*kick*sin(age*77),0,.009*kick*sin(age*36));
  const skyWidth=2*78*Math.tan(camera.fov*PI/360)*Math.max(aspect,1.74);
  sky.scale.set(skyWidth*1.035,skyWidth*.582,1);sky.position.set(0,camera.position.y+skyWidth*(i===0?.131:.099),camera.position.z-78);
  // Map the physical horizon to the background quad, drawn by Three before geometry.
  const plate=skyMat.map, yy=sky.position.y-camera.position.y, pitch=camera.rotation.x;
  const tangent=Math.tan(camera.fov*PI/360);
  const lower=.5+(78*Math.tan(pitch-camera.fov*PI/360)-yy)/sky.scale.y;
  const upper=.5+(78*Math.tan(pitch+camera.fov*PI/360)-yy)/sky.scale.y;
  const fitted=2*78*tangent*aspect/sky.scale.x;
  plate.offset.set(.5-.5*fitted,lower);plate.repeat.set(fitted,upper-lower);
  scene.fog.density=ls[1]*(1-rise*.59);skyMat.color.setScalar(i===3?.78:1);
  const lightning=i===4&&!s.reduce?pow(max(0,cos(1.2*s.t)),142)*.18:0;
  renderer.toneMappingExposure=ls[7]+lightning+(hit?.11*exp(-s.elapsed*10):0);
  fx?.update(s,camera);
  renderer.render(scene,camera);
 }
 return {render,scene,camera};
};
})(THREE);
