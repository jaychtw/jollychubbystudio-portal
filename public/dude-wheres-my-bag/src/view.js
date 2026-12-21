(function(){
  'use strict';
  const T=THREE,{sin,cos,PI,max,min,abs}=Math;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x));
  function studio(r){
    const room=new T.Scene(), white=new T.PlaneGeometry(1,1);
    room.background=new T.Color(.18,.23,.32);
    for(let [x,y,z,w,h,power] of [
      [0,8,0,8,13,1.3],[0,-6,0,20,18,.058],[7,2,-1,4,11,2.8],[-6,1,3,3,8,2.4],
      [0,4,8,8,2,1.5],[-2,2,-8,11,3,2.7],[0,-1,-6,12,1,.85],[6,0,6,.6,8,2.6],
      [-4,4,-4,.27,7,5],[1,7,-2,1.5,5,4],[-2,6,1,1,9,4]
    ]){
      const card=new T.Mesh(white,new T.MeshBasicMaterial({color:new T.Color(power,power,power)}));
      card.position.set(x,y,z);card.lookAt(0,0,0);room.add(card);
    }
    const pm=new T.PMREMGenerator(r),map=pm.fromScene(room,0,.1,25);
    pm.dispose();white.dispose();for(let p of room.children)p.material.dispose();
    return map.texture;
  }
  function lightScene(scene,env){
    scene.environment=env;
    const hemi=new T.HemisphereLight(0xe6f5ff,0x8d919f,1.55);
    const sun=new T.DirectionalLight(0xfff1d5,2.32);sun.position.set(-5,6.5,-4);
    const fill=new T.DirectionalLight(0xe5f3ff,.91);fill.position.set(-6,4,6);
    scene.add(hemi,sun,fill);
    return {hemi,sun,fill};
  }
  function shadowMap(){
    const tx=paintTexture(128,128,c=>{
      let g=c.createRadialGradient(64,64,0,64,64,64);
      for(let [n,a] of [[0,.97],[.38,.94],[.58,.67],[.72,.31],[.88,.11],[1,0]])g.addColorStop(n,'rgba(2,6,12,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    return new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false});
  }
  function effects(scene){
    // Short luminous ballistic wheel streaks and glowing dust.
    const capacity=225,verts=new Float32Array(capacity*6),cols=new Float32Array(capacity*6);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(verts,3));g.setAttribute('color',new T.BufferAttribute(cols,3));
    const lines=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    lines.frustumCulled=false;scene.add(lines);
    const pool=Array.from({length:capacity},()=>({life:0}));
    const sparkMap=paintTexture(128,128,c=>{
      let f=c.createRadialGradient(64,64,0,64,64,64);
      for(const [x,color] of [[0,'#fff'],[.075,'#fff9da'],[.17,'#ffffffbc'],[.35,'#ffffff47'],[.7,'#ffffff15'],[1,'#ffffff00']])f.addColorStop(x,color);
      c.fillStyle=f;c.fillRect(0,0,128,128);
    });
    const glows=[-1,1].map(side=>{
      const material=new T.SpriteMaterial({map:sparkMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
      const light=new T.Sprite(material);
      scene.add(light);
      return {side,light};
    });
    let intensity=0;
    let finger=0;
    function spray(r,n,boost=false){
      if(r.y>.24)return;
      let yaw=frame(r.s).yaw;
      for(let i=0;i<n;i++){
        const p=pool[finger++%capacity],d=Math.random()>.5?1:-1;
        p.a=along(r.s-.24,r.x+r.radius*.75*d,.086);
        p.life=.09+.28*Math.random();p.start=p.life;
        const u=d*(Math.random()-.25)*(boost?2:6),v=2+Math.random()*8;
        p.v=new T.Vector3(cos(yaw)*u+sin(yaw)*v,Math.random()*(boost?1.5:3),-sin(yaw)*u+cos(yaw)*v);
        p.rgb=boost?[.15,1.45,3.6]:[4,Math.random()*1.34+.45,.14];
      }
    }
    return {spray,clear(){intensity=0;pool.forEach(p=>p.life=0);g.setDrawRange(0,0);},update(r,dt){
      const boosted=r.onBoost||r.surge>.05;
      const sliding=clamp((abs(r.lean)-.25)*1.4);
      intensity+=((r.y>.13?0:r.bump>.14?1:boosted?.96:sliding)-intensity)*clamp(dt*18);
      for(const {side,light} of glows){
        light.visible=intensity>.03;
        if(!light.visible)continue;
        const k=(.86+.12*sin(r.s*5.37+side))*intensity;
        light.material.color.setRGB(...(boosted?[.18,1.2,2.8]:[2.8,.68,.12]));
        light.material.opacity=k;
        light.scale.set(.92+k*.52,.53+k*.15,1);
        light.position.copy(along(r.s-.39, r.x+r.radius*.77*side,.095));
      }
      if(r.speed>4&&dt>0)spray(r,Math.ceil(dt*(boosted?295:sliding>0?238:13)),boosted);
      let j=0;
      for(let a of pool){
        if(a.life<=0)continue;
        a.life-=dt;
        const p=a.a,v=a.v,f=clamp(a.life/a.start);
        a.v.y-=9*dt;p.addScaledVector(v,dt);
        verts[j]=p.x;verts[j+1]=p.y;verts[j+2]=p.z;
        verts[j+3]=p.x-v.x*.023;verts[j+4]=p.y-v.y*.023;verts[j+5]=p.z-v.z*.023;
        for(let k=0;k<3;k++){cols[j+k]=a.rgb[k]*f;cols[j+3+k]=a.rgb[k]*f*.074;}
        j+=6;
      }
      g.setDrawRange(0,j/3);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
    }};
  }
  function makeView(renderer){
    const env=studio(renderer);
    const shop=new T.Scene(),room=lightScene(shop,env);
    room.fill.intensity=1.85;room.hemi.intensity=1.35;
    const camera=new T.PerspectiveCamera(49,16/9,.05,620);
    const modelCam=new T.PerspectiveCamera(31,1,.05,28);
    const selector=Array.from({length:5},(_,i)=>makeBag(i));
    shop.add(...selector);
    const shadow=shadowMap();
    const under=new T.Mesh(new T.PlaneGeometry(1,1),shadow);under.rotation.x=-PI/2;shop.add(under);
    const vendorHeights=[2.07,1.24,1.16,1.6,2.07];
    const scene=new T.Scene();
    const {hemi,fill,sun}=lightScene(scene,env);
    scene.fog=new T.Fog(new T.Color(0xb2c6d7).convertSRGBToLinear(),25,100);
    scene.background=new T.Color(0xabc6dc);
    let hall,track,apron,fx,loaded=false;
    let visuals=[],hero=-1,smoothedX=0;
    function load(){
      if(loaded)return;
      hall=makeHall(scene,frame);track=makeTrack(scene);apron=makeApron(scene,frame);
      fx=effects(scene);
      for(let i=0;i<8;i++){
        const group=new T.Group(),holder=new T.Group();
        const spot=new T.Mesh(new T.PlaneGeometry(1,1),shadow.clone());
        group.add(holder,spot);spot.rotation.x=-PI/2;spot.position.y=.024;
        scene.add(group);visuals.push({holder,spot,group,hi:i<5?makeBag(i):null,lo:makeBag(i,false)});
      }
      loaded=true;
    }
    function reset(race){
      load();fx.clear();smoothedX=0;hero=race.id;
      for(let i=0;i<8;i++){
        const v=visuals[i];v.holder.clear();v.bag=i===hero?v.hi:v.lo;v.holder.add(v.bag);
      }
    }
    // WebGL viewport is counted from bottom left. Model sizing is in CSS pixels.
    function preview(id,cx,cy,size,t,yaw,thumb=false){
      const ratio=renderer.getPixelRatio(),height=renderer.domElement.height/ratio;
      for(let i=0;i<selector.length;i++)selector[i].visible=i===id;
      const bag=selector[id],h=vendorHeights[id];
      bag.rotation.y=yaw;bag.rotation.z=-.014;
      bag.userData.tick?.(t,thumb?3:6);
      const volume=thumb?(id===0||id===4?2.58:id===3?2.16:2.12):(id===0||id===4?2.7:id===3?2.38:2.42);
      const dist=volume/(2*Math.tan(modelCam.fov*PI/360));
      modelCam.position.set(0,h*.48+.24*dist,dist);modelCam.lookAt(0,h*.48,0);
      under.scale.set(2.3,1.56,1);under.position.set(0,.005,0);
      renderer.setViewport(cx-size/2,height-cy-size/2,size,size);renderer.render(shop,modelCam);
    }
    function draw(race,dt,calm=false,rollout=0){
      if(!loaded||hero!==race.id)reset(race);
      const p=race.me,s=p.s+rollout,t=race.time;
      hall(s,t);track(race);apron(s,t);
      const day=clamp((s-806)/56),tunnel=clamp(min((s-148)/26,(345-s)/23)),warm=clamp(min((s-483)/34,(859-s)/80));
      scene.fog.near=21+105*day;scene.fog.far=97+374*day;
      scene.fog.color.setRGB(.31+.46*day-.27*tunnel+.09*warm,.45+.32*day-.22*tunnel-.15*warm,.59+.2*day-.24*tunnel-.33*warm);
      hemi.intensity=1.45+day*.3-tunnel*.38;sun.intensity=2.15+day*.58-tunnel*.64;
      fill.intensity=1.38+day*.15;
      const w=renderer.domElement.width,h=renderer.domElement.height,ratio=w/h;
      const portrait=clamp((1.32-ratio)/.79);
      smoothedX+=(p.x-smoothedX)*(1-Math.exp(-dt*11.25));
      const kick=calm?0:p.bump*p.bump*1.1;
      const surge=calm?0:clamp((p.speed-14)/6);
      const offset=5.08+portrait*2.12+surge*.46;
      const cam=along(s-offset,smoothedX*.87,2.86+portrait*.55+p.y*.23+kick*sin(t*78));
      const look=along(s+5.65,smoothedX*.71,.94+p.y*.23+portrait*.14);
      camera.position.copy(cam);camera.aspect=ratio;
      camera.fov=48.5+portrait*12.6+surge*6.8;
      camera.updateProjectionMatrix();camera.lookAt(look);
      camera.rotation.z+=(calm?0:p.lean*.04+kick*.09*cos(t*75)+(frame(s+4).yaw-frame(s-2).yaw)*.13);
      for(let r of race.racers){
        const {group,holder,spot,bag}=visuals[r.type],player=!r.i;
        const d=r.s-s;
        group.visible=player||(d<104&&d>-2.25&&!r.done&&(d>-.28||abs(r.x-p.x)>1.88));
        if(!group.visible)continue;
        position(group,r.s+(player?rollout:0),r.x,.014);
        const wobble=sin(t*28+r.i)*.006*min(1,r.speed/8);
        const corner=clamp((frame(r.s+2).yaw-frame(r.s-2).yaw)*r.speed*r.speed*.006,-.21,.21);
        const a=r.lean*(r.type===0||r.type===4?.24:.16)-corner;
        holder.position.y=r.y+abs(a)*r.radius*.77+r.tilt*.24+(r.flip?.4:0)+wobble;
        holder.rotation.set(-r.dy*.028+r.tilt+(r.onBoost?.085:0),-.36*r.lean+sin(t*34)*r.bump*.6,a+wobble+r.roll,'YXZ');
        holder.scale.y=1-r.tilt*.47;
        spot.material.opacity=max(.28,1-r.y*.35);
        spot.scale.set(r.radius*4.92,1.95,1);
        bag.userData.tick?.(t,r.speed,r.integrity);
      }
      fx.update(p,dt);
      renderer.setViewport(0,0,w/renderer.getPixelRatio(),h/renderer.getPixelRatio());renderer.render(scene,camera);
    }
    return {preview,load,reset,draw,spray:(...args)=>fx?.spray(...args),scene,camera};
  }
  window.makeView=makeView;
})();
