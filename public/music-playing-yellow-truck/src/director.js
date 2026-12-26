(function(){
 const T=THREE,PI=Math.PI,clamp=(n,a,b)=>Math.min(b,Math.max(n,a)),mix=(a,b,r)=>a+(b-a)*r;
 function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;
  let d=c.getContext('2d'),g=d.createRadialGradient(64,64,0,64,64,63);
  g.addColorStop(0,'#fff');g.addColorStop(.18,'#ffffffb8');g.addColorStop(.46,'#ffffff52');g.addColorStop(1,'#ffffff00');d.fillStyle=g;d.fillRect(0,0,128,128);return new T.CanvasTexture(c);
 }
 window.makeDirector=function(renderer,r){
  const scene=new T.Scene,cam=new T.PerspectiveCamera(54,1,.22,355);
  const street=streets(scene,r),objects=new T.Group,hazards=new T.Group;
  scene.add(objects,hazards);
  const pool=new Map,cache=new Map,texture=glowTexture(),parts=new Map;
  const origin=new T.Vector3,eye=new T.Vector3,aim=new T.Vector3;
  let current=null,garage=null,time=0,angle=0,look=0,pitMix=0,dolly=0,shake=0,frame=0,focus=0;
  const point=(s,x=0,y=0,branch=false)=>{let p=r.at(s,x,branch);return new T.Vector3(p.x,y,p.z)};
  function vehicle(id,m){
   let k=id*2+m;
   if(!cache.has(k))cache.set(k,buildTruck(id,m));
   let model=cache.get(k);objects.add(model);return model;
  }
  function clear(){
   objects.clear();garage=null;
   for(let p of parts.values())giveBack(p);parts.clear();
   current=null;pitMix=look=dolly=shake=0;
  }
  function reset(game){
   clear();current=game;
   for(let a of current.cars){a.obj=vehicle(a.id,a.m);a.obj.visible=true;a.obj.rotation.set(0,0,0);a.obj.userData.update(0,2,0,0,false,false,false)}
  }
  function grab(key,factory){
   let a=pool.get(key);if(!a)pool.set(key,a=[]);
   const item=a.pop()||factory();item.poolKey=key;item.visible=true;hazards.add(item);return item;
  }
  function giveBack(set){for(let it of set){hazards.remove(it);pool.get(it.poolKey).push(it)}}
  function spawnCloud(){
   let cloud=new T.Group;
   for(let i=0;i<7;i++){
    let s=new T.Sprite(new T.SpriteMaterial({map:texture,color:i%2?0x83cf19:0xc8ef4c,opacity:.68,depthWrite:false}));
    s.position.set(Math.sin(i*8)*1.44,.9+Math.sin(i*.5)*.8,Math.cos(i*8));s.scale.set(4.2,3.6,1);cloud.add(s)
   }return cloud;
  }
  function scenery(race,s,t){
   let used=new Set;
   for(let b of race.props){
    if(Math.abs(r.delta(s,b.s))>124||b.off>0&&!(b.off>6.5&&(b.kind==='stool'||b.kind==='park')))continue;
    let k=b.kind;
    if(!parts.has(b))parts.set(b,[grab(k+(k==='park'?Math.floor(b.seed%4):''),()=>k==='cloud'?spawnCloud():k==='bag'?buildBag('bag'):buildProp(k,Math.floor(b.seed%4)))]);
    let obj=parts.get(b)[0];used.add(b);
    let p=r.at(b.s,b.x,b.branch),h=k==='bag'?.88+.13*Math.sin(t*4):.018;
    obj.rotation.set(0,p.yaw+(k==='delivery'?-.34*Math.cos(b.seed+t*.87):0),0);
    obj.position.set(p.x,h,p.z);
    if(k==='park'&&b.x<0)obj.rotation.y+=PI;
    if(k==='cloud')obj.rotation.y+=t*.6;
    if(k==='bag')obj.rotation.y+=t*3;
    if(k==='park'||k==='stool')obj.children[obj.children.length-1].visible=b.off<=0;
    if(b.off>0){let q=(8-b.off)/1.5;
     obj.rotateZ(q*5*b.dir);obj.rotateX(q*3.2);obj.translateX(-b.dir*q*1.5);obj.position.y+=Math.sin(q*PI)*1.9;
     if(q>.82)obj.position.y-=10*(q-.82)
    }
    obj.userData.update?.(t);
   }
   for(let j of race.jobs){
    if(Math.abs(r.delta(s,j.a.s))>85)continue;
    if(!parts.has(j))parts.set(j,[grab('person'+j.kind+j.seed,()=>buildResident(j.kind,j.seed)),grab('item'+j.kind,()=>buildBag(j.kind))]);
    used.add(j);
    let [person,item]=parts.get(j),a=j.a;
    let u=j.progress,granny=j.kind==='granny',f=Math.min(1,u/.57),retreat=clamp((u-.81)/.19,0,1);
    let catchUp=clamp(Math.max(u*2.6,a.lift*2.5),0,1);
    let x=granny?mix(9.2,a.x+1.65,catchUp):mix(j.side,Math.max(a.x+a.w*.52+.34,8.34-.24*(j.seed%3)),f)+retreat*.94,
        ss=granny?mix(j.startS,a.s-a.l*.64,catchUp):mix(j.startS,a.s-a.l*.48+(j.endS-a.s)*.48+.35,f)+retreat*.9;
    let p=r.at(ss,x);
    person.position.set(p.x,x>8.55?.165:.012,p.z);
    person.rotation.y=p.yaw+(granny?.33:2.53-.94*f)-retreat*2.6;
    person.userData.update(t,granny?Math.min(.81,.46*catchUp+a.lift*.73):u);
    if(person.userData.cap){
     if(!j.fly&&race.cars.some(car=>car.boost>0&&car.chain>1&&Math.abs(r.delta(car.s,ss))<7))j.fly=t;
     const v=j.fly?Math.min(1,(t-j.fly)*1.6):0;
     const cap=person.userData.cap;cap.position.set(.43*v,.23+1.3*Math.sin(v*2.13),.71*v);cap.rotation.set(v*5.2,0,v*3.6)
    }
    person.userData.hand.getWorldPosition(item.position);
    if(j.air){
     if(!j.release)j.release=item.position.clone();
     let v=clamp((u-.64)/.36,0,1);
     let targetS=a.pit===j.p?a.s-a.l*.49:j.destS;
     let dest=point(targetS-Math.sin(v*PI)*1.16,a.pit===j.p?a.x:j.destX,a.id===6?2.56:a.cls===0?1.8:1.84);
     item.position.lerpVectors(j.release,dest,v);item.position.y+=Math.sin(v*PI)*1.36;
     item.rotation.set(0,p.yaw+v*4,v*1.38)
    }else item.rotation.set(.19*Math.sin(t*10),p.yaw+.6,.24*Math.cos(t*13));
    if(granny&&a.lift>.23){let v=clamp((a.lift-.23)/.27,0,1);item.position.lerp(point(a.s-a.l*.5,a.x,1.81),v);item.position.y+=Math.sin(v*PI)*.82}
    item.userData.update?.(t);
   }
   for(let [k,v] of parts)if(!used.has(k)){giveBack(v);parts.delete(k)}
  }
  function actors(race,t,dt,finish){
   for(let a of race.cars){
    const d=r.delta(a.s,race.me.s),obj=a.obj;
    if(a.idx&&(finish||a.done||d< -64||d>143)){obj.visible=false;continue}
    obj.visible=true;let p=race.pos(a),wobble=a.spin?Math.sin(10*a.spin)*Math.min(1,a.spin*4):0;
    obj.position.set(p.x,.023+Math.abs(Math.sin(a.spring*12))*a.spring*.27,p.z);
    obj.rotation.set(-.013*Math.sin(a.spring*15),p.yaw-clamp(a.vx*.025,-.4,.4)-a.steer*(a.drift?.23:.04)+wobble,a.skid*.03,'YXZ');
    obj.userData.update(t,dt,a.v,a.steer,a.drift,a.pit>=0,a.boost>0)
   }
  }
  function adjust(x,y){cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]-=x;cam.projectionMatrix.elements[9]-=y;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
  function showroom(g,t,dt,portrait){
   if(!garage||g.id!==garage.id||g.m!==garage.m){
    clear();garage={id:g.id,m:g.m,obj:vehicle(g.id,g.m)};garage.obj.visible=true;
   }
   let obj=garage.obj,info=obj.userData,ar=cam.aspect;
   let s=9,p=r.at(s,1.2);
   obj.position.set(p.x,.021,p.z);
   obj.rotation.set(0,p.yaw+2.31+(g.rotate||0)+.074*Math.sin(t*.57),0);info.update(t,dt,0,0,false,false,false);
   const h=info.height,w=info.length;
   const dist=Math.max(h*2.31,w*1.34,Math.sqrt(w*w+info.width*info.width)*1.18/(ar*(portrait?1.43:1)));
   let z=dist*(portrait?1.39:1.095);
   cam.fov=portrait?49:43;
   cam.position.copy(point(s-z,1.18,h*.48+z*.26));cam.lookAt(point(s,1.18,h*.46));
   adjust(portrait?0:.35,portrait?.42:.146);
   return s;
  }
  function follow(g,t,dt,portrait){
   let a=g.race.me,p=g.race.pos(a),tween=1-Math.exp(-dt*4);
   let yaw=p.yaw,rt=a.obj.userData;
   pitMix=mix(pitMix,a.pit>=0||a.granny?1:0,tween);
   dolly=mix(dolly,a.boost&&!a.wind?1:0,tween*1.2);
   let turn=a.branch?0:clamp(r.bend(a.s+7)*10,-.36,.36);
   look=mix(look,turn,tween);shake=Math.max(0,shake-3.2*dt);
   let behind=rt.length*.5+(portrait?8.75:7.26)+dolly*.33;
   let side=-(.88+look*4.1+a.steer*.52)*(1-pitMix)-4.75*pitMix;
   let h=4.05+.34*(rt.height-2.7)+pitMix*.38+(portrait?.55:0);
   let ahead=(.48-pitMix*.1);
   let hor=look*4.4+.4+a.vx*.034;
   let shakeX=g.reduced?0:Math.sin(t*87)*shake*.21;
   let shakeY=g.reduced?0:Math.cos(t*97)*shake*.16;
   const f=Math.min(1,(g.finishTime||0)*1.7);
   if(f){
    let ss=32;
    cam.position.copy(point(ss+8,7.3,2.92));cam.lookAt(point(ss,1.1,1.67));
    cam.fov=53+(portrait?15:0);
    adjust(0,.025);
    const white=g.arrival;
    a.obj.position.copy(point(32+Math.min(6.8,g.finishTime*5),-3.5,.018));
    a.obj.rotation.y=r.at(32).yaw;
    if(white){
     if(!white.obj)white.obj=vehicle(6,0);
     let pos=32+Math.min(1.95,(g.finishTime-2)*15.5);
     white.obj.visible=true;white.obj.position.copy(point(pos,2,.012));white.obj.rotation.set(0,r.at(pos).yaw,0);
     white.obj.userData.update(t,dt,pos>33.94?0:16)
    }
    return 32;
   }
   eye.set(p.x+Math.cos(yaw)*side+Math.sin(yaw)*behind,h+shakeY,p.z-Math.sin(yaw)*side+Math.cos(yaw)*behind);
   const d=5.05*(1-pitMix)+1.1*pitMix;
   let tx=hor*(1-pitMix)+1.75*pitMix;
   aim.set(p.x+Math.cos(yaw)*tx-Math.sin(yaw)*d+shakeX,rt.height*ahead+.33+pitMix*.1,p.z-Math.sin(yaw)*tx-Math.cos(yaw)*d);
   cam.position.copy(eye);cam.lookAt(aim);
   if(!g.reduced)cam.rotateZ(.013*look+.015*a.steer*(a.drift?1:.25));
   cam.fov=53+pitch(portrait)+dolly*(g.reduced?0:5)-pitMix*4;
   adjust(0,portrait?.04:-.008);
   return a.s;
  }
  function pitch(portrait){return portrait?10:0}
  const rearCam=new T.PerspectiveCamera(29,4.2,.22,220);
  const mini=new T.WebGLRenderTarget(420,100),vScene=new T.Scene(),vCam=new T.OrthographicCamera(-1,1,1,-1,.01,10);
  vCam.position.z=1;let twin=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:mini.texture,toneMapped:false}));twin.scale.x=-1;vScene.add(twin);
  function rear(g){
   let a=g.race.me,p=g.race.pos(a),yaw=p.yaw;
   const ray=(d,h)=>new T.Vector3(p.x+Math.sin(yaw)*d,h,p.z+Math.cos(yaw)*d);
   rearCam.position.copy(ray(.8,3.2));rearCam.lookAt(ray(16,1.7));a.obj.visible=false;
   renderer.setRenderTarget(mini);renderer.render(scene,rearCam);a.obj.visible=true;renderer.setRenderTarget(null);
   let wh=renderer.getSize(new T.Vector2),w=Math.round(wh.x*(cam.aspect<1?.37:.218)),h=Math.round(w/4.2);
   renderer.setViewport((wh.x-w)/2,wh.y-h-wh.y*.026,w,h);renderer.autoClear=false;
   renderer.clearDepth();renderer.render(vScene,vCam);renderer.autoClear=true;renderer.setViewport(0,0,wh.x,wh.y)
  }
  function draw(g,dt,w,h){
   let portrait=w/h<1.14;cam.aspect=w/h;
   time+=dt;frame++;street.layer.visible=!!g.race;
   let t=g.reduced?0:time,s;
   if(!g.race)s=showroom(g,t,dt,portrait);
   else{
    if(current!==g.race)reset(g.race);
    let a=g.race.me;
    actors(g.race,time,dt,!!g.finishTime);scenery(g.race,a.s,time);s=follow(g,time,dt,portrait);
   }
   const low=g.low;
   street.paved.uniforms.wet.value=low?.46:.87;
   street.update(time,s,cam,renderer,!low||frame%4===1);
   renderer.render(scene,cam);
   if(g.race&&g.mirror&&!g.finishTime&&g.count<=0&&g.race.me.pit<0&&g.mode!=='results')rear(g);
  }
  function project(pos,w,h){
   origin.copy(pos).project(cam);
   if(origin.z< -1||origin.z>1||Math.abs(origin.x)>1.4)return null;
   return [(1+origin.x)*.5*w,(1-origin.y)*.5*h]
  }
  function icons(){
   const iw=256,ih=164,target=new T.WebGLRenderTarget(iw,ih,{samples:0}),ic=new T.Scene();
   target.texture.colorSpace=T.SRGBColorSpace;ic.environment=scene.environment;for(let item of scene.children)if(item.isLight)ic.add(item.clone());
   let old=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),images=[];
   renderer.setClearColor(0x000000,0);renderer.setRenderTarget(target);
   const pixels=new Uint8Array(iw*ih*4);
   for(let id=0;id<7;id++){
    let o=buildTruck(id,0),d=o.userData,hh=Math.max(d.height*.68,d.length*.42);
    let c=new T.OrthographicCamera(-hh*iw/ih,hh*iw/ih,hh,-hh,.1,80);
    c.position.set(12,d.height*.48+5.2,-8);c.lookAt(0,d.height*.455,0);
    ic.add(o);renderer.render(ic,c);renderer.readRenderTargetPixels(target,0,0,iw,ih,pixels);
    let el=document.createElement('canvas');el.width=iw;el.height=ih;
    let col=el.getContext('2d'),dat=col.createImageData(iw,ih);
    for(let i=0;i<ih;i++)dat.data.set(pixels.subarray(i*iw*4,(i+1)*iw*4),(ih-1-i)*iw*4);
    col.putImageData(dat,0,0);images.push(el);ic.remove(o)
   }
   renderer.setRenderTarget(null);target.dispose();renderer.setClearColor(old,alpha);
   return images
  }
  return {scene,cam,street,draw,project,icons,shake:()=>{shake=1},point,clear}
 };
})();
