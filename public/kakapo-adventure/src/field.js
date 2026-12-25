/* A three-quarter portrait and turntable sharing the live game rigs.
   The creek is a parked chase camera, with an independent clock and route. */
(()=>{
'use strict';
window.makeFieldGuide=function(world,renderer){
 const T=THREE,pi=Math.PI;
 const stage=new T.Scene(),cam=new T.PerspectiveCamera(22,16/9,.05,15);
 const sky=document.createElement('canvas');sky.width=960;sky.height=540;
 const c=sky.getContext('2d'),grad=c.createRadialGradient(576,255,23,562,252,570);
 grad.addColorStop(0,'#798075');grad.addColorStop(.39,'#425753');grad.addColorStop(.8,'#152927');grad.addColorStop(1,'#071513');
 c.fillStyle=grad;c.fillRect(0,0,960,540);
 const shade=c.createLinearGradient(0,340,0,540);
 shade.addColorStop(0,'#a1ab8800');shade.addColorStop(.34,'#adb69725');shade.addColorStop(1,'#001312a6');
 c.fillStyle=shade;c.fillRect(0,340,960,200);
 const bg=new T.CanvasTexture(sky);bg.colorSpace=T.SRGBColorSpace;
 stage.background=bg;stage.environment=world.scene.environment;
 const key=new T.DirectionalLight(0xfff4de,2.48);
 key.position.set(-1.65,2.25,1.65);key.target.position.y=.28;
 Object.assign(key.shadow.camera,{left:-.96,right:.96,top:.89,bottom:-.89,near:.1,far:7});
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.002;key.shadow.bias=-.0003;
 const outline=new T.DirectionalLight(0xffedbe,2.64);
 outline.position.set(1.05,1.4,-1.25);
 const fill=new T.DirectionalLight(0xd9f0ff,.75);
 fill.position.set(1.3,.84,1.16);
 stage.add(key,key.target,outline,fill,new T.HemisphereLight(0xe8f6ff,0xd4c5aa,1.4));
 const ground=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({color:0x0b1811,opacity:.24}));
 ground.rotation.x=-pi/2;ground.receiveShadow=true;ground.position.y=-.002;stage.add(ground);
 const under=kapoShadow(stage,.89,.72);under.material.opacity=.76;
 const foot=kapoShadow(stage,.5,.29);foot.material.opacity=.85;foot.position.y=.005;
 const run=new KapoGame.Journey();run.reset(true);
 const still=Object.assign(run.s,{distance:617.65,biome:1,speed:0,x:1.1024,land:0,wet:.67,look:-.36});
 const mount=new T.Group();stage.add(mount);
 let current=-1,model=null,home=null,angle=0,target=0,air=0,time=0,pose=0,portrait=1,dragged=false;
 function release(){
   if(model){
     world.scene.add(model.root);
     model.root.position.copy(home.position);model.root.rotation.copy(home.rotation);
     model.root.scale.copy(home.scale);model.root.visible=home.visible;
   }
   model=null;current=-1
 }
 function select(index){
   release();current=index;pose=0;dragged=false;
   angle=target=pi-.68;air=0;portrait=1;
   if(index===2)return;
   model=index?world.mother:world.bird;
   const a=model.root;
   home={position:a.position.clone(),rotation:a.rotation.clone(),scale:a.scale.clone(),visible:a.visible};
   mount.add(a);a.scale.setScalar(1);a.visible=true;a.position.set(0,0,0);a.rotation.set(0,0,0)
 }
 function turn(view){
   pose=view;dragged=false;
   const next=[pi-.68,pi,pi*.5,0,.16][view];
   target=angle+Math.atan2(Math.sin(next-angle),Math.cos(next-angle))
 }
 function drag(amount){if(model){angle+=amount;target=angle;dragged=true}}
 function draw(dt,quality,reduce){
   if(current<0)return;
   if(!reduce)time+=dt;
   if(current===2){
     still.t=68+time;
     world.render(still,dt,quality,reduce);
     return
   }
   const rate=reduce?1:1-Math.exp(-dt*9.5);
   air+=((pose===4?1:0)-air)*rate;
   angle+=(target-angle)*rate;
   portrait+=((pose===0&&!dragged?1:0)-portrait)*rate;
   const rotation=1.12*air;
   model.update({phase:"display",t:time,glide:air,look:rotation,wet:.035,dt});
   model.root.rotation.y=angle;
   // Keep the feet on the floor when Kapo displays the flight feathers.
   const z=2.16+.37*air-.92*portrait;
   cam.position.set(0,.487+.54*air+.051*portrait,z);
   cam.lookAt(-.071*portrait,.30+.121*portrait,0);
   cam.setViewOffset(1600,900,-142,0,1600,900);
   under.rotation.z=foot.rotation.z=-angle;
   if(renderer)renderer.render(stage,cam);
 }
 return {select,turn,draw,drag,release,stage,cam,get index(){return current},get pose(){return dragged?-1:pose}}
}
})();
