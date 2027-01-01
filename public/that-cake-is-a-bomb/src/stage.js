function Bakery(canvas,select,turn) {
  const T=THREE, vec=(...xs)=>new T.Vector3(...xs);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(24,1,.2,64);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const ray=new T.Raycaster(), cursor=new T.Vector2();
  const tau=2*Math.PI, clamp=x=>Math.max(0,Math.min(x,1));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const angle=.325,distance=17.5,center=1.55;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const blast=cakeBlast(document.querySelector('#blast'));
  const impactPoint=vec(),impactEdge=vec();
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true});
  let width,height,spacing,shiftY,xHome,model,hog,board,game,sl,rot=0,goal=0,drag=null;
  let bite=null,scan=null,animTime=0,last=0,dirty=true,marks=[],faces=[],highlight;
  const radii=[1.32,2.12,2.92],base=t=>.28+(2-t)*1.06;
  camera.position.set(0,center+distance*Math.sin(angle),distance*Math.cos(angle));
  camera.lookAt(0,center,0);
  function lights(parent,shadow){
    const sky=new T.HemisphereLight(0xfff8ee,0xffddc8,1.73);
    const key=new T.DirectionalLight(0xffedd8,2.06);
    key.position.set(-4.6,8,5);key.castShadow=shadow;
    Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.2,far:23});
    key.shadow.mapSize.set(1024,1024);
    key.shadow.normalBias=.016; key.shadow.bias=-.00027;
    const back=new T.DirectionalLight(0xffebbf,2.36);
    back.position.set(3.8,5,-5);
    const fill=new T.DirectionalLight(0xe1f5ff,.67);
    fill.position.set(3,4,4);
    parent.add(key,back,sky,fill);
  }
  lights(scene,true);
  function free(group){
    const items=new Set();
    group.traverse(o=>{if(o.geometry)items.add(o.geometry);if(o.material){items.add(o.material);if(o.material.map)items.add(o.material.map)}});
    items.forEach(x=>x.dispose());group.removeFromParent();
  }
  const portraitCache=[];
  function portrait(id){
    if(portraitCache[id])return portraitCache[id];
    const room=new T.Scene(), cam=new T.OrthographicCamera(-.9,.9,.9,-.9,.1,15);
    const actor=makeHog(T,id);
    lights(room,false);room.add(actor.group);actor.pose(.4);
    cam.position.set(0,2.55,6);cam.lookAt(0,1.82,0);
    const target=new T.WebGLRenderTarget(192,192,{samples:renderer.capabilities.isWebGL2?4:0});
    target.texture.colorSpace=T.SRGBColorSpace;
    renderer.setRenderTarget(target);renderer.render(room,cam);
    const rgba=new Uint8Array(192*192*4);
    renderer.readRenderTargetPixels(target,0,0,192,192,rgba);renderer.setRenderTarget(null);
    const img=document.createElement('canvas');img.width=img.height=192;
    const ctx=img.getContext('2d'),data=ctx.createImageData(192,192);
    for(let i=0;i<192;i++)data.data.set(rgba.subarray(i*768,(i+1)*768),(191-i)*768);
    ctx.putImageData(data,0,0);
    target.dispose();free(actor.group);
    return portraitCache[id]=img.toDataURL();
  }
  function shadow(w,h,strength,edge){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'#351409');gradient.addColorStop(edge,'#381406d0');gradient.addColorStop(1,'#38140600');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:strength,depthWrite:false}));
    mesh.rotation.x=-Math.PI/2;scene.add(mesh);return mesh;
  }
  shadow(7.55,7.55,.88,.82);
  const foot=shadow(2.59,1.68,.84,.4);
  const plane=new T.Mesh(new T.PlaneGeometry(24,15),new T.ShadowMaterial({opacity:.22}));
  plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;plane.position.y=-.01;scene.add(plane);
  const bits=[];
  for(let i=0;i<25;i++){
    const piece=new T.Mesh(new T.DodecahedronGeometry(.05,0),new T.MeshStandardMaterial({color:[0xffd378,0xffeded,0xd18b3b,0xff6557,0xffcd58][i%5]}));
    piece.visible=false;scene.add(piece);bits.push(piece);
  }
  function resize(){
    dirty=true;
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!height||!width)return;
    const narrow=width/height<=1.14;
    spacing=narrow?Math.max(9.45*height/width,11.95):Math.max(7.11,11.88*height/width);
    const shiftX=narrow?.407:.498;
    shiftY=narrow?(width/height<.65?.464:.433):.468;
    xHome=narrow?4.16:Math.min(4.83,spacing*width/height*.348);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.9,Math.sqrt(3200000/(height*width))));
    renderer.setSize(width,height,false);
    camera.fov=360/Math.PI*Math.atan(spacing/(2*distance));
    camera.setViewOffset(width,height,width*(.5-shiftX),height*(.5-shiftY),width,height);
    camera.updateProjectionMatrix();
  }
  function cast(event){
    const rect=canvas.getBoundingClientRect();
    cursor.set(2*(event.clientX-rect.left)/width-1,1-2*(event.clientY-rect.top)/height);
    ray.setFromCamera(cursor,camera);
    const hit=ray.intersectObjects(model.group.children.filter(o=>o.visible),true).find(h=>h.object.isMesh&&h.object.visible);
    for(let o=hit?.object;o;o=o.parent)if(o.userData.slice)return o.userData.slice;
  }
  function contact(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.abs(e.clientX-drag.x)>6||Math.abs(e.clientY-drag.y)>8)drag.moved=true;
    if(drag.moved){dirty=true;rot=goal=drag.start+(e.clientX-drag.x)*spacing/height*.56;}
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag||bite||scan||game?.status!=='play')return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:rot,moved:false};
  };
  canvas.onpointermove=contact;
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(e.type==='pointerup'&&!d.moved){
      const result=cast(e);if(result){select(...result);return}
    }
    const n=board.n;const index=(-Math.round(rot*n/tau)%n+n)%n;
    select(sl[0],index);
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
  window.addEventListener('blur',()=>{if(drag){drag=null;goal=rot+wrap(-tau*sl[1]/board.n-rot)}});
  function mesh(parent,geometry,color,x,y,z,unlit=false){
    const item=new T.Mesh(geometry,unlit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.37}));
    item.position.set(x,y,z);parent.add(item);return item;
  }
  function marker(bomb){
    const g=new T.Group();
    if(bomb){
      mesh(g,new T.SphereGeometry(.218,24,16),0x282533,0,-.035,0);
      mesh(g,new T.CylinderGeometry(.083,.095,.09,16),0x54424b,0,.169,0);
      const spark=new T.QuadraticBezierCurve3(vec(0,.191,0),vec(.03,.33,0),vec(.145,.31,0));
      mesh(g,new T.TubeGeometry(spark,10,.022,6),0x8b4b18,0,0,0);
      mesh(g,new T.OctahedronGeometry(.064),0xffc926,.145,.31,0,true);
      mesh(g,new T.SphereGeometry(.035,8,8),0xffefc8,-.09,.05,.184,true);
      mesh(g,new T.TorusGeometry(.36,.014,8,40),0x84ffff,0,.02,-.04,true);
    }else{
      mesh(g,new T.CylinderGeometry(.023,.023,.61,8),0x783917,-.13,0,0);
      mesh(g,new T.SphereGeometry(.044,10,8),0xffc72f,-.13,.31,0);
      const s=new T.Shape();s.moveTo(-.12,.27);s.bezierCurveTo(.06,.37,.12,.16,.33,.26);
      s.lineTo(.33,-.03);s.bezierCurveTo(.14,-.13,.06,.1,-.12,-.01);s.closePath();
      mesh(g,new T.ExtrudeGeometry(s,{depth:.018,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),0xff284b,0,-.04,0);
    }
    scene.add(g);return g;
  }
  function outline(){
    if(highlight){free(highlight);highlight=null}
    const [t,i]=sl;
    if(game.eaten[t][i])return;
    const g=highlight=new T.Group(),r=radii[t]+.036,y=base(t)+.037,h=y+1.046,a=Math.PI/board.n-.004;
    const p=(rad,b,l)=>vec(rad*Math.sin(b),l,rad*Math.cos(b));
    const line=(points,thick=.017)=>{
      const curve=new T.CatmullRomCurve3(points);
      mesh(g,new T.TubeGeometry(curve,Math.max(3,points.length*2),thick,6),game.flags[t]===i?0xff5377:0xfff192,0,0,0,true);
    };
    for(const l of [y,h])line(Array.from({length:22},(_,j)=>p(r,-a+2*a*j/21,l)));
    for(const side of [-1,1]){
      line([p(r,a*side,y),p(r,a*side,h)]);
      line([p(r,a*side,h),p(t===0?.02:radii[t-1],a*side,h)]);
    }
    model.slices[t][i].add(g);
  }
  function choose(t,i){
    dirty=true;
    drag=null;sl=[t,i];
    goal=rot+wrap(-i*tau/board.n-rot);
    if(reduced.matches)rot=goal;
    outline();
  }
  function flagUpdate(){
    dirty=true;
    marks.forEach(m=>free(m.g));marks=[];
    game.flags.forEach((i,t)=>{
      if(i!==-1)marks.push({t,i,g:marker(game.scans[t]||game.status!=='play')});
    });
    outline();
  }
  function changeHog(id){
    dirty=true;
    if(hog)free(hog.group);
    hog=makeHog(T,id);scene.add(hog.group);
  }
  function load(g){
    game=g;board=game.board;drag=bite=scan=null;blast.hide();
    if(model)free(model.group);
    model=makeCake(T,board.level,board.n,board.toppings);scene.add(model.group);
    faces=[];
    model.slices.forEach((row,t)=>row.forEach((slice,i)=>{
      slice.userData.slice=[t,i];slice.visible=!game.eaten[t][i];
      faces.push({slice,i,t,m:slice.children[0].material});
    }));
    goal=rot=0;highlight=null;choose(0,0);flagUpdate();
  }
  function dive(t,i,bomb,done,fast=false){
    drag=null;choose(t,i);
    bite={t,i,bomb,done,start:null,duration:reduced.matches?.21:fast?.63:1.36,hit:false};
  }
  function drawImpact(y,z,phase){
    // Measure a world unit at the cut face, including the mobile camera offset.
    impactPoint.set(0,y,z).project(camera);
    impactEdge.set(1,y,z).project(camera);
    const unit=(impactEdge.x-impactPoint.x)*width/2;
    const r=Math.min(1.36*unit,.212*height,.186*width);
    blast.draw((1+impactPoint.x)*width/2,(1-impactPoint.y)*height/2,
      reduced.matches?r*.72:r,reduced.matches?.21:phase);
  }
  function xray(t,i,done){
    drag=null;choose(t,i);flagUpdate();
    scan={t,i,start:animTime,duration:reduced.matches?.25:1.52,done};
  }
  function frame(now){
    const dt=Math.min(reduced.matches?.25:.10,(now-last)/1000);last=now;
    if(!model||!hog||(!dirty&&!bite&&!scan&&(reduced.matches||document.querySelector("dialog").open))){requestAnimationFrame(frame);return}
    dirty=false;
    if(!drag)rot+=(goal-rot)*(1-Math.exp(-dt*14));
    if(Math.abs(goal-rot)<.0005)rot=goal;
    model.group.rotation.y=rot;animTime+=dt;
    const time=reduced.matches?0:animTime;
    let x=xHome,y=0,z=.99,yaw=-.59,pitch=0,scale=1,chew=0,joy=0,surprise=0,reach=0;
    const speed=reduced.matches?1:1-Math.exp(-dt*18);
    let scanU=scan?clamp((animTime-scan.start)/scan.duration):0;
    for(const {slice,i,t,m} of faces){
      if(!slice.visible)continue;
      const active=sl[0]===t&&sl[1]===i;
      const marked=game.flags[t]===i;
      const dist=active?.185:0;
      slice.position.x+=(Math.sin(i*tau/board.n)*dist-slice.position.x)*speed;
      slice.position.z+=(Math.cos(i*tau/board.n)*dist-slice.position.z)*speed;
      slice.position.y+=((active?.042:0)-slice.position.y)*speed;
      const scanning=scan?.t===t;
      m.emissive.setHex(scanning?0x0ad7ff:marked?0xff1844:active?0xffc32d:0);
      m.emissiveIntensity=scanning?.45:marked?.23:active?.16+.035*Math.sin(time*3):0;
      if(scanning!==m.transparent){m.transparent=scanning;m.depthWrite=!scanning;m.needsUpdate=true}
      m.opacity=scanning?1-.60*Math.sin(Math.PI*scanU):1;
    }
    for(const {g,t,i} of marks){
      const theta=rot+i*tau/board.n;
      const r=radii[t]+.13+(sl[0]===t&&sl[1]===i?.18:0);
      g.position.set(r*Math.sin(theta),base(t)+.60+.024*Math.sin(time*2.5),r*Math.cos(theta));
      g.rotation.y=theta;
    }
    bits.forEach(p=>p.visible=false);
    if(bite){
      const b=bite;
      if(b.start===null&&Math.abs(goal-rot)<.09)b.start=animTime;
      const u=b.start===null?0:clamp((animTime-b.start)/b.duration);
      const forward=ease((u-.08)/.36)-ease((u-.54)/.46);
      const spring=Math.sin(Math.PI*clamp((u-.08)/.37))+.86*Math.sin(Math.PI*clamp((u-.56)/.44));
      const target=base(b.t)+.59, depth=radii[b.t]+.32;
      if(!reduced.matches){
        reach=forward; yaw-=.90*forward;pitch=forward*1.10;
        x+=(1.73-x)*forward;z+=(depth+.21-z)*forward;
        y=forward*(target-.18)+spring*1.33-.14*Math.sin(Math.PI*clamp(u/.11));
        scale=1-.10*forward;
      }
      if(u>=.435&&!b.hit){
        b.hit=true;
        if(!b.bomb)model.slices[b.t][b.i].visible=false;
        else{
          b.hitAt=animTime;
          b.sign=marker(true);b.sign.visible=false;
          marks.push({t:b.t,i:b.i,g:b.sign});
        }
        b.onImpact?.();
      }
      let complete=u>=1;
      if(b.hit){
        const v=clamp((u-.435)/.565);
        if(!reduced.matches)bits.forEach((item,j)=>{
          const phi=j*2.4,rad=v*(1.18+(j%7)*.14)*(b.bomb?1.65:1);
          item.visible=true;
          item.position.set(Math.cos(phi)*rad,target+v*(2.96+(j%4)*.7)-v*v*5,depth+.12+Math.sin(phi)*rad);
          item.scale.setScalar((b.bomb?2.7:1.42)*(1-v));item.rotation.set(v*9+j,v*7,j);
        });
        if(b.bomb){
          surprise=1;
          // Give Feast the same impact time as a manual bite. A slow frame
          // that crosses the hit threshold still draws the entire reaction.
          const phase=clamp((animTime-b.hitAt)/(reduced.matches?.38:.94));
          b.sign.visible=phase>=.46;
          if(!reduced.matches){
            const recoil=ease(phase/.18)*(1-ease((phase-.18)/.52));
            x+=.27*recoil;pitch-=.29*recoil;
          }
          if(phase<1){complete=false;drawImpact(target,depth,phase)}
          else blast.hide();
        }else chew=1-ease((u-.9)/.1);
      }
      if(complete){
        bite=null;dirty=true;b.done();
      }
    }
    if(scan&&scanU>=1){const f=scan.done;scan=null;dirty=true;f()}
    if(game.status==='lost')surprise=1;
    if(game.status==='won'){joy=1;y+=Math.abs(Math.sin(time*6))*.21}
    hog.group.rotation.set(pitch,yaw,0,'YXZ');hog.group.scale.setScalar(scale);
    hog.group.position.set(x,y,z);hog.pose(time,reach,chew,surprise,joy);
    foot.position.set(x,.005,z);foot.material.opacity=.88*(1-reach);
    if(!bite&&!scan&&Math.abs(goal-rot)>.001)dirty=true;
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  resize();window.addEventListener('resize',resize);
  requestAnimationFrame(frame);
  return {load,choose,changeHog,flagUpdate,dive,xray,portrait,impact:fn=>{if(bite)bite.onImpact=fn}};
}
