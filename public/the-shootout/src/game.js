(() => {
'use strict';
const T=THREE,V=T.Vector3,pi=Math.PI,rand=Math.random;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,r)=>a+(b-a)*r;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const down=new V(0,-1,0);
const lineup=['panda','bunny','shiba','raccoon','cat'];
const spawn=[[0,8,0],[1.26,1.4,pi],[-.56,-2.9,pi+.4],[4.4,-6.3,pi-.24],[4.1,2.4,pi-.54]];
const sizes=[1.03,1.26,1.09,.77,1.0],speeds=[23,20,26,30,22],cadence=[.22,.34,.24,.135,.38];
const look=new V(),axis=new V(),right=new V(),forward=new V(),temp=new V(),aimAt=new V();
const circle=new T.Sphere(new V(),1),ray=new T.Ray(),cross=new V();
function inFootprint(b,x,z,r=0){return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r}
function height(b,z){return b.ramp?b.h*clamp(.5+(b.z-z)/b.d,0,1):b.h}
function floorAt(solids,x,z,maxY=100){
  let h=0;
  for(const b of solids)if(inFootprint(b,x,z,.02)){
    const top=height(b,z);
    if(top<=maxY)h=Math.max(h,top);
  }
  return h;
}
function shadow(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const p=c.getContext('2d'),g=p.createRadialGradient(48,48,5,48,48,48);
  g.addColorStop(0,'#55212ac0');g.addColorStop(.55,'#48141766');g.addColorStop(1,'#44150300');
  p.fillStyle=g;p.fillRect(0,0,96,96);
  const m=new T.Mesh(new T.PlaneGeometry(1.53,1.28),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
  m.rotation.x=-pi/2;m.renderOrder=48;
  return m;
}
function createGame(renderer,sfx,reduced){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,16/9,.045,160);
  scene.background=new T.Color(0xa8e4ff);scene.fog=new T.Fog(0xc6efff,22,60);
  const sun=new T.DirectionalLight(0xfff1d4,2);
  sun.position.set(-10,18,8);sun.castShadow=true;
  const low=matchMedia('(pointer:coarse)').matches;
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.05,far:60});
  sun.shadow.mapSize.setScalar(low?1024:2048);
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.014;sun.shadow.camera.updateProjectionMatrix();
  scene.add(new T.HemisphereLight(0xfffaff,0xffddc0,1.8),sun);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const world=makeOrchard(scene),solids=world.solids;
  const paint=Juice.makePaint(scene),effects=makeEffects(scene);
  const animals=lineup.map((kind,i)=>{
    const rig=makeAnimal(kind),shade=shadow();
    scene.add(rig.root,shade);
    return {i,rig,shade,coat:Juice.coat(rig),p:rig.root.position,vel:new V(),goal:new V(),to:new V()};
  });
  let hero=animals[0];
  const shots=[],rack=fruits.map(()=>[]),controls={x:0,z:0,fire:false,jump:false};
  let t=0,yaw=0,pitch=0,chatter=0,camDist=3.55,focus=false;
  function choose(a,f){
    a.f=f;a.rig.setColor(fruits[f].color);
  }
  function reset(player=0){
    // Keep identities stable for portraits and paint. Only the two spawn
    // assignments change when a different animal holds the camera.
    hero=animals[player]||animals[0];
    while(shots.length)stash(shots.pop());
    paint.reset();effects.reset();scene.fog.near=22;
    t=yaw=0;pitch=-.126;chatter=2;camDist=camera.aspect<1.02?4.95:3.55;
    Object.assign(controls,{x:0,z:0,fire:false,jump:false});
    for(const a of animals){
      const slot=a===hero?0:a.i===0?hero.i:a.i;
      const [x,z,rotation]=spawn[slot];
      a.rig.root.visible=true;
      a.p.set(x,floorAt(solids,x,z),z);
      a.rig.root.rotation.y=rotation;
      a.vel.set(0,0,0);
      Object.assign(a,{kick:0,hit:0,speed:0,cd:slot?.47+slot*.29:0,wait:.62+slot*.46,
        standing:true,opponent:hero,aim:0,retarget:.92+slot*.31});
      a.goal.copy(a.p);
      choose(a,[0,4,1,3,2][slot]);a.coat.reset();
      pose(a,0,false);
    }
    cameraFollow(0);sight();
  }
  function pose(a,dt,cheer){
    a.kick=Math.max(0,a.kick-dt*5.8);a.hit=Math.max(0,a.hit-dt*3.7);
    a.rig.animate(t,dt,a.speed,a.aim,a.kick,a.hit,cheer&&!reduced,a===hero);
    a.coat.update();
    const p=a.p,ground=floorAt(solids,p.x,p.z,p.y+.25);
    a.shade.position.set(p.x,ground+.014,p.z);
    a.shade.material.opacity=.7/(1+Math.abs(p.y-ground));
    const ramp=solids.find(b=>b.ramp&&inFootprint(b,p.x,p.z));
    a.shade.rotation.x=-pi/2+(ramp?Math.atan(ramp.h/ramp.d):0);
  }
  function slide(a,k,dist){
    const other=k==='x'?'z':'x',dim=k==='x'?'w':'d',p=a.p;
    let n=clamp(p[k]+dist,-13.75,13.75);
    for(const b of solids){
      const width=b[dim]/2+.366,depth=b[dim==='d'?'w':'d']/2;
      if(Math.abs(n-b[k])>=width||Math.abs(p[other]-b[other])>=depth+.359)continue;
      let top=height(b,k==='z'?n:p.z);
      if(top<=p.y+.245)continue;
      if(!b.ramp&&solids.some(r=>r.ramp&&inFootprint(r,p.x,p.z,.41)&&Math.abs(top-p.y)<.42))continue;
      if(Math.abs(p[k]-b[k])<width-.007&&Math.abs(n-b[k])>=Math.abs(p[k]-b[k]))continue;
      n=b[k]+Math.sign(p[k]-b[k]||1)*width;
    }
    p[k]=n;
  }
  function move(a,x,z,speed,dt){
    const p=a.p,beforeX=p.x,beforeZ=p.z;
    const factor=1-Math.exp(-16*dt),m=speed/Math.max(1,Math.hypot(x,z));
    a.vel.x=mix(a.vel.x,x*m,factor);a.vel.z=mix(a.vel.z,z*m,factor);
    let dx=a.vel.x*dt,dz=a.vel.z*dt;
    for(const b of animals){
      if(a===b||Math.abs(b.p.y-p.y)>1.3)continue;
      const vx=p.x-b.p.x,vz=p.z-b.p.z,d=Math.hypot(vx,vz);
      const radius=b===hero?2.58:1.44;
      if(d<radius&&d>.001){
        const push=(radius-d)*Math.min(dt*7,.44)/d;
        dx+=vx*push;dz+=vz*push;
      }
    }
    slide(a,'x',dx);slide(a,'z',dz);
    const y=floorAt(solids,p.x,p.z,p.y+.26);
    a.vel.y-=dt*19.8;p.y+=a.vel.y*dt;
    a.standing=p.y<=y+.001||(a.standing&&a.vel.y<=0&&p.y-y<.18);
    if(a.standing){p.y=y;a.vel.y=0}
    a.speed=clamp(Math.hypot(p.x-beforeX,p.z-beforeZ)/Math.max(dt*speed,.001),0,1);
  }
  function cameraFollow(dt){
    // Offset the pivot so the crosshair stays clear of the player's head and ears.
    const narrow=camera.aspect<1.02;
    right.set(Math.cos(yaw),0,-Math.sin(yaw));
    forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
    look.copy(forward).multiplyScalar(Math.cos(pitch));look.y=Math.sin(pitch);
    axis.copy(hero.p);axis.y+=1.48;
    const arm=(narrow?.88:Math.min(1.39,camera.aspect*.8));
    const shoulder=paint.ray(axis,right,arm+.12);
    axis.addScaledVector(right,shoulder?Math.max(.05,shoulder.dist-.18):arm);
    const max=narrow?4.95:3.55;
    const back=temp.copy(look).negate();
    const obstacle=paint.ray(axis,back,max+.22);
    const desired=obstacle?Math.max(.13,obstacle.dist-.22):max;
    camDist=desired<camDist?desired:mix(camDist,desired,1-Math.exp(-8*dt));
    camera.position.copy(axis).addScaledVector(back,camDist);
    camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0,'YXZ');
    hero.rig.root.visible=camDist>(narrow?1.55:1.02);
    camera.updateMatrixWorld();
  }
  function actorRay(o,d,length,owner,padding){
    let best=null;
    ray.set(o,d);
    for(const a of animals){
      if(owner===a)continue;
      for(const [dy,r] of [[1.41,.56],[.78,.42],[.35,.32]]){
        circle.center.copy(a.p);circle.center.y+=dy;circle.radius=r+padding;
        if(!ray.intersectSphere(circle,cross))continue;
        const distance=cross.distanceTo(o);
        if(distance>length||distance>=(best?.dist??Infinity))continue;
        best={a,p:cross.clone(),dist:distance,n:cross.clone().sub(circle.center).normalize()};
      }
    }
    return best;
  }
  function sight(){
    const origin=camera.position;
    const wall=paint.ray(origin,look,38);
    const actor=actorRay(origin,look,wall?.dist||38,hero,.115);
    focus=!!actor;
    if(actor)aimAt.copy(actor.p);
    else if(wall)aimAt.copy(wall.p);
    else aimAt.copy(origin).addScaledVector(look,35);
    // When aiming down at the feet, do not fire backwards through the player.
    if(temp.subVectors(aimAt,hero.p).dot(forward)<.4)aimAt.addScaledVector(forward,.63);
  }
  function stash(b){b.obj.visible=false;rack[b.f].push(b.obj)}
  function fire(a,destination){
    const f=a.f,from=a.rig.muzzle.getWorldPosition(new V());
    const obj=rack[f].pop()||fruits[f].make();
    if(!obj.parent)scene.add(obj);
    obj.visible=true;obj.position.copy(from);obj.rotation.set(rand(),rand(),rand());
    const d=destination.clone().sub(from).normalize();
    const start=a.p.clone();start.y+=.98;
    const barrel=from.clone().sub(start),blocked=paint.ray(start,barrel.clone().normalize(),barrel.length());
    const wall=blocked||paint.ray(from,d,46);
    const b={a,obj,d,f,wall,left:blocked?0:wall?.dist??46,speed:speeds[f]*(a===hero?1:.69),drip:0};
    shots.push(b);
    a.kick=1;
    sfx.trigger('launch',f,a===hero?1:.38/(1+hero.p.distanceTo(a.p)*.18));
    effects.burst(from,d,f,.43);
  }
  function impact(b,hit){
    const {p,n,a}=hit,f=b.f,sz=sizes[f];
    if(a){
      a.coat.paint(p,f);a.hit=1;
      if(!reduced&&a!==hero)effects.heart(a);
      const drip=paint.ray(p,down,4);
      if(drip)paint.splash(drip.p,drip.n,f,sz*(.46+rand()*.39));
    }else paint.splash(p,n,f,sz*(.87+rand()*.29));
    effects.burst(p,n,f,sz);
    sfx.trigger('splash',f,b.a===hero?.82:1/(1+p.distanceTo(hero.p)*.29));
  }
  function updateShots(dt){
    for(let i=shots.length-1;i>=0;i--){
      const b=shots[i],p=b.obj.position,step=Math.min(b.left,dt*b.speed);
      const actor=actorRay(p,b.d,step,b.a,.1);
      b.left-=step;
      if(actor||b.left<=.0001){
        const hit=actor||b.wall;
        if(hit)impact(b,hit);
        stash(b);shots.splice(i,1);continue;
      }
      p.addScaledVector(b.d,step);b.obj.rotation.x+=dt*8;b.obj.rotation.y+=dt*5;
      b.drip-=dt;
      if(b.drip<0){effects.burst(p,b.d,b.f,.089,true);b.drip=.022}
    }
  }
  function think(a,dt){
    a.wait-=dt;a.retarget-=dt;a.cd-=dt;
    if(a.wait<=0){
      const b=rand()<.46?hero:animals[Math.floor(rand()*animals.length)];
      for(let i=0;i<7;i++){
        a.goal.set(clamp(b.p.x+rand()*15-7.5,-11,11),0,clamp(b.p.z+rand()*15-7.5,-11,11));
        if(!solids.some(o=>inFootprint(o,a.goal.x,a.goal.z,.51)))break;
      }
      a.wait=1.5+rand()*2.8;
    }
    if(a.retarget<=0){
      const near=animals.filter(b=>b!==a&&a.p.distanceTo(b.p)<14);
      const list=near.length?near:animals.filter(b=>b!==a);
      a.opponent=list[Math.floor(rand()*list.length)];a.retarget=1.4+rand()*3.3;
      if(rand()<.35)choose(a,Math.floor(rand()*5));
    }
    const g=a.goal,p=a.p;
    move(a,g.x-p.x,g.z-p.z,2.44,dt);
    if(a.speed<.14&&a.wait>1.2&&g.distanceTo(p)>2)a.wait=.39;
    const to=a.opponent.p;
    const theta=Math.atan2(p.x-to.x,p.z-to.z);
    a.rig.root.rotation.y+=angle(a.rig.root.rotation.y,theta)*(1-Math.exp(-7*dt));
    a.aim=Math.atan2(to.y-p.y+.09,Math.hypot(to.x-p.x,to.z-p.z));
    pose(a,dt,false);
    if(a.cd<=0&&Math.abs(angle(a.rig.root.rotation.y,theta))<.37){
      const aim=a.to.copy(to),spread=rand()<.5?.45:2.9;
      aim.y+=rand()<.22?-.7:.56+rand()*1.03;
      aim.x+=(rand()-.5)*spread;aim.z+=(rand()-.5)*spread;
      aim.addScaledVector(a.opponent.vel,Math.min(p.distanceTo(to)/25,.45));
      fire(a,aim);a.cd=.85+rand()*1.75;
    }
  }
  function update(dt){
    t+=dt;world.tick(t,dt);scene.fog.near=22;
    chatter-=dt;if(chatter<0){sfx.trigger('bird');chatter=3+rand()*6}
    if(controls.jump&&hero.standing){hero.vel.y=7.15;hero.standing=false;sfx.trigger('jump')}
    controls.jump=false;
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    move(hero,cs*controls.x-sn*controls.z,-sn*controls.x-cs*controls.z,5.68,dt);
    hero.rig.root.rotation.y=yaw;hero.aim=pitch+.07;
    pose(hero,dt,false);
    for(const a of animals)if(a!==hero)think(a,dt);
    cameraFollow(dt);sight();
    hero.cd=Math.max(0,hero.cd-dt);
    if(controls.fire&&!hero.cd){
      fire(hero,aimAt);hero.cd=cadence[hero.f];
      if(hero.f===4){
        for(const s of [-1,1])fire(hero,aimAt.clone().addScaledVector(right,s*aimAt.distanceTo(hero.p)*.082));
      }
    }
    updateShots(dt);effects.tick(dt);
  }
  const tours=[];
  const length=22;
  function finish(){
    // Finish every shot that left a launcher before the bell.
    for(const a of animals){
      a.p.y=floorAt(solids,a.p.x,a.p.z,a.p.y+.26);
    }
    for(let i=0;i<170&&shots.length;i++)updateShots(.024);
    effects.reset();hero.rig.root.visible=true;
    for(const a of animals){a.speed=a.aim=a.kick=a.hit=0;pose(a,0,false)}
    tours.length=0;
    for(const a of [...animals.filter(other=>other!==hero),hero]){
      const center=a.p.clone();center.y+=1.09;
      const facing=a.rig.root.rotation.y;
      let best=-Infinity,theta=facing;
      for(let k=-10;k<=10;k++){
        const candidate=facing+k*.3;
        let score=10-Math.abs(k)*.52;
        for(let d of [-.27,0,.27]){
          const view=new V(-Math.sin(candidate+d),.25,-Math.cos(candidate+d)).normalize();
          const obj=paint.ray(center,view,4.6);
          const cast=actorRay(center,view,4.6,a,.38);
          if(obj)score-=4.6-obj.dist;
          if(cast)score-=5;
        }
        if(score>best){best=score;theta=candidate}
      }
      tours.push({center,theta,id:a.i});
    }
    tour(0,0);
  }
  function tour(time,dt){
    t+=dt;world.tick(t,dt);
    for(const a of animals)pose(a,dt,true);
    const wide=camera.aspect>=1, n=clamp((time-4)/2.8,0,5);
    let id=-1;
    scene.fog.near=time>=4&&time<18?22:(wide?29:41);
    if(time>=4&&time<18){
      const index=Math.floor(n),{center,theta,id:actor}=tours[index];id=actor;
      const s=reduced?.5:n-index;
      const a=theta+(index%2?-1:1)*(.46*s-.23);
      const dir=new V(-Math.sin(a),.26-s*.11,-Math.cos(a)).normalize();
      const dist=(wide?3.6:4.45)-.63*s;
      const wall=paint.ray(center,dir,dist+.17);
      camera.position.copy(center).addScaledVector(dir,wall?Math.max(1.35,wall.dist-.17):dist);
      camera.lookAt(center);
    }else{
      const last=time>=18;
      const s=reduced?.5:clamp(last?(time-18)/4:time/4,0,1);
      const a=last?-.9+s*.43:.56-s*.59;
      const dist=(last?10+s*5:15-3*s)*(wide?1:1.12);
      camera.position.set(Math.sin(a)*dist,(last?10+11*s:14-s*5)*(wide?1:1.55),Math.cos(a)*dist);
      camera.lookAt(0,.4,0);
    }
    camera.updateMatrixWorld();
    return id;
  }
  return {
    reset,update,controls,finish,tour,length,
    get focused(){return focus},
    get player(){return hero.i},
    look(dx,dy){yaw-=dx;pitch=clamp(pitch-dy,-1.14,.76)},
    select(i){choose(hero,i)},
    resize(w,h){
      camera.aspect=w/h;camera.fov=w/h<1?66:53;
      camera.updateProjectionMatrix();
    },
    render(){renderer.render(scene,camera)}
  };
}
window.createGame=createGame;
})();
