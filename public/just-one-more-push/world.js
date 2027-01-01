function makeWorld(canvas){
 const T=THREE, V=T.Vector3, PI=Math.PI;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.06,240);
 function light(s){
   s.add(new T.HemisphereLight(0xfff9ef,0xf2dbcb,1.75));
   for(const [c,i,x,y,z] of [[0xfff2cc,2.05,-5,9,5],[0xfff4d8,1.3,3,4,-4]]){
     const sun=new T.DirectionalLight(c,i);sun.position.set(x,y,z);s.add(sun);
   }
 }
 light(scene);scene.fog=new T.Fog(0xc6ecf4,13,52);
 const riders={},avatars={},studio=new T.Scene(),cam=new T.OrthographicCamera(-.93,.93,.93,-.93,.1,20);
 light(studio);renderer.setSize(176,176,false);
 for(const id of species){
   const rig=makeRider(id);riders[id]=rig;
   rig.pose({mode:'swing',time:1,t:1,speed:0,lean:0,style:'glide'});
   studio.add(rig.root);cam.position.set(.1,id==='rabbit'?1.86:1.58,6);
   rig.root.position.y=id==='rabbit'?-.14:0;
   cam.lookAt(0,id==='rabbit'?1.57:1.43,0);renderer.render(studio,cam);
   avatars[id]=canvas.toDataURL();studio.remove(rig.root);rig.root.position.y=0;
 }
 const ball=new T.SphereGeometry(1,18,12),unit=new T.BoxGeometry(),base=new T.Group();
 scene.add(base);
 const matCache={};
 function mat(c){return matCache[c]||(matCache[c]=new T.MeshPhongMaterial({color:c,specular:0x101010}))}
 function mesh(g,c,parent,x=0,y=0,z=0,a=1,b=1,d=1){
   const m=new T.Mesh(g,c.isMaterial?c:mat(c));parent.add(m);m.position.set(x,y,z);m.scale.set(a,b,d);return m;
 }
 // Fake contact shadows fade and spread with height.
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const pen=shade.getContext('2d'),grad=pen.createRadialGradient(32,32,0,32,32,32);
 [1,.92,.66,.18,0].forEach((o,i)=>grad.addColorStop(i/4,'rgba(255,255,255,'+o+')'));
 pen.fillStyle=grad;pen.fillRect(0,0,64,64);
 const sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),color:0x334221,depthWrite:false,transparent:true,opacity:.46});
 const shadow=mesh(new T.PlaneGeometry(1,1),sm,scene);shadow.rotation.x=-PI/2;
 const swing=new T.Group();base.add(swing);
 const plank=new T.Shape();
 plank.moveTo(-1.06,-.58);plank.lineTo(1.06,-.58);plank.quadraticCurveTo(1.2,-.58,1.2,-.44);plank.lineTo(1.2,.44);plank.quadraticCurveTo(1.2,.58,1.06,.58);plank.lineTo(-1.06,.58);plank.quadraticCurveTo(-1.2,.58,-1.2,.44);plank.lineTo(-1.2,-.44);plank.quadraticCurveTo(-1.2,-.58,-1.06,-.58);
 const board=new T.ExtrudeGeometry(plank,{depth:.13,bevelThickness:.034,bevelSize:.035,bevelSegments:4});
 board.rotateX(-PI/2);mesh(board,0xcc6735,swing,0,-.167);
 mesh(new T.PlaneGeometry(2.35,1.19),sm.clone(),swing,0,.003,0).rotation.x=-PI/2;
 for(let i=0;i<6;i++)mesh(unit,i%2?0xf7a553:0x9e4a29,swing,-.88+.31*i,-.135+.018*(i%4),.618,.36,.009,.003);
 function cord(a,b,r,c,parent=swing){
   const d=b.clone().sub(a),p=a.clone().lerp(b,.5);
   const m=mesh(new T.CylinderGeometry(r,r,d.length(),12),c,parent,p.x,p.y,p.z);
   m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return m;
 }
 const ropes=[],extension=new T.Group();swing.add(extension);
 for(let k of [-1,1]){
   const x=k*.87,p=new V(x,.7,.12);
   for(let z of [-.4,.4]){
     cord(p,new V(x,-.25,z),.041,0xf6bb6d);
     mesh(ball,0xb2642e,swing,x,-.224,z,.085,.083,.085);
     mesh(ball,0xffc068,swing,x,.006,z,.085,.024,.081);
   }
   cord(new V(x,L-.02,.12),new V(x,L+5,.12),.051,0xe29542,extension);
   const line=new T.Group();swing.add(line);line.position.copy(p);ropes.push({line,k});
   cord(new V(),new V(0,L-.7,0),.051,0xe29542,line);
   // tightly twisted fibre highlight
   let pts=[];
   for(let j=0;j<=320;j++)pts.push(new V(.044*Math.sin(.54*j),(L-.7)*j/320,.044*Math.cos(.54*j)));
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),360,.013,5,false),0xffce79,line);
   for(let y of [.62,.675,.73,L-.1,L-.16,L-.22])mesh(new T.CylinderGeometry(.077,.077,.055,14),0xffcf77,line,0,y-.7,0);
 }
 const beam=new T.Group();scene.add(beam);beam.position.set(0,H,0);
 // Pivot hardware stays fixed while the axle turns.
 cord(new V(0,0,-1.45),new V(0,0,1.45),.128,0x895337,beam);
 for(let k of [-1,1]){
   mesh(ball,0xffb43c,beam,0,0,k*1.43,.155,.155,.078);
   cord(new V(0,.05,k*1.27),new V(0,12,k*1.65),.054,0xde9247,beam);
   for(let j of [-1,0,1])mesh(new T.TorusGeometry(.137,.029,7,16),0xffc360,beam,0,0,k*1.27+j*.05);
   const ring=mesh(new T.TorusGeometry(.156,.039,9,24),0x405467,beam,0,0,k*.87);
   mesh(ball,0xffca4a,beam,0,0,k*.87,.09,.09,.09);
 }
 // Gradient sky and layered distant peaks stay behind the entire course.
 const sky=mesh(new T.SphereGeometry(188,32,18),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 ray;void main(){vec3 d=normalize(ray);float h=smoothstep(-.13,.48,d.y);vec3 c=mix(vec3(.89,.989,.987),vec3(.205,.746,.972),pow(h,.72));c+=vec3(.09,.053,.015)*pow(max(0.,dot(d,normalize(vec3(-.4,.6,-1.)))),9.);gl_FragColor=vec4(c,1.);}'
 }),scene);
 const distant=new T.Group();scene.add(distant);
 let seed=64;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=-9;i<10;i++){
   const x=i*14+rand()*3,y=7+rand()*9,z=-46-rand()*11;
   const stone=new T.MeshBasicMaterial({color:[0x99d8dc,0x9acedc,0x7fc5d4][Math.floor(rand()*3)],fog:false});
   const peak=mesh(new T.ConeGeometry(1,1,10),stone,distant,x,(y-4)/2,z,14,y+4,9);
   // Continue the silhouettes down into the same haze as the distant ground.
   const skirt=new T.CylinderGeometry(1,1,17,10,4,true);
   const cc=[],tint=stone.color.clone(),haze=new T.Color(0xc6ecf4);
   for(let j=0;j<skirt.attributes.position.count;j++){
     const h=(8.5-skirt.attributes.position.getY(j))/17;
     const col=tint.clone().lerp(haze,clamp(h*1.25));cc.push(col.r,col.g,col.b);
   }
   skirt.setAttribute('color',new T.Float32BufferAttribute(cc,3));
   mesh(skirt,new T.MeshBasicMaterial({vertexColors:true,fog:false}),distant,x,-12.5,z,14,1,9);
   if(y>11)mesh(peak.geometry,new T.MeshBasicMaterial({color:0xeafafa,fog:false}),distant,x,y-(y+4)*.106,z,3.03,(y+4)*.212,1.96);
 }
 const cloudGeo=new T.SphereGeometry(1,14,10);
 const cloudMat=new T.MeshLambertMaterial({color:0xffffff,emissive:0x919fb1,fog:false});
 const cl=new T.InstancedMesh(cloudGeo,cloudMat,380),dum=new T.Object3D();let count=0;
 for(let i=0;i<62;i++){
    const x=(i%14-7)*16+rand()*7,y=5+Math.floor(i/14)*14+rand()*9,z=-19-rand()*40,r=1+rand()*1.7;
    for(let j=-2;j<3;j++){
      const a=r*(j===0?1:rand()*.58+.32);
      dum.position.set(x+j*r*1.12,y+a*.6,z+rand());dum.scale.set(a*1.89,a,a*1.26);
      dum.updateMatrix();cl.setMatrixAt(count++,dum.matrix);
    }
 }
 cl.count=count;distant.add(cl);
 const valley=makeValley(scene),device=makeDevices(scene),turn=new T.Group();scene.add(turn);
 const guide=[];
 const dot=new T.MeshBasicMaterial({color:0xfffcdd,transparent:true,depthWrite:false});
 for(let i=0;i<8;i++)guide.push(mesh(ball,dot.clone(),scene));
 const particles=[];
 for(let i=0;i<38;i++){
    let m=mesh(i%2?ball:unit,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),scene);
    m.visible=false;particles.push(m);
 }
 let burstAt=-10;
 function burst(s,clock){
   burstAt=clock;
   const colors=s.effect==='splash'?[0xffffff,0x62dfff,0x409de4]:s.effect==='hay'?[0xffd23b,0xffebac,0xed9630]:s.effect==='dust'||s.effect==='plant'?[0xffefd8,0xffe2bb]:[0xffd734,0xff795b,0x4de8da,0xffffff,0xff9ac4];
   particles.forEach((m,i)=>{
     const f=rand()*6.28;
     m.userData={origin:new V(s.x,s.y+.14,.1),v:new V(Math.cos(f)*(2+rand()*3),rand()*5+2,Math.sin(f)*2),size:.043+rand()*.076};
     m.material.color.setHex(colors[i%colors.length]);
   });
 }
 const wind=[];
 for(let i=0;i<20;i++)wind.push(mesh(ball,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.74}),scene));
 // Small, dimensional silhouettes for the finishing expressions.
 const emotes=new T.Group();scene.add(emotes);
 const star=new T.Shape();
 for(let i=0;i<8;i++){
   const a=PI*i/4,r=i%2?.28:1;star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a)*1.21);
 }
 star.closePath();
 const twinkle=new T.ExtrudeGeometry(star,{depth:.16,bevelThickness:.044,bevelSize:.06,bevelSegments:2});
 const sparks=Array.from({length:7},(_,i)=>mesh(twinkle,new T.MeshBasicMaterial({color:i%2?0xffde48:0xfff7bd}),emotes));
 const sleepy=new T.Group();scene.add(sleepy);
 const zs=Array.from({length:3},()=>{
   const g=new T.Group();sleepy.add(g);
   for(let k of [-1,1])mesh(unit,0x466386,g,0,k*.5,0,1.15,.26,.19);
   mesh(unit,0x466386,g,0,0,0,1.39,.26,.19).rotation.z=.85;return g;
 });
 let W=0,B=0,clock=0,cx=0,cy=0,cz=0,tilt=0;
 const proj=new V();
 let currentRig;
 function render(s,mode,dt,quiet){
   const ww=canvas.clientWidth,hh=canvas.clientHeight;
   if(ww!==W||hh!==B){
     W=ww;B=hh;camera.aspect=W/B;camera.updateProjectionMatrix();
     renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(W*B))));
     renderer.setSize(W,B,false);cz=0;
   }
   const ratio=W/B,portrait=ratio<.89,menu=mode==='home',result=mode==='result';
   const air=s.mode==='fly',ground=s.mode==='land',seated=s.mode==='swing',Landed=s.landing;
   const back=Landed==='round', motion=quiet?0:1;clock+=dt;
   const wiggle=quiet?0:Math.sin(clock*1.52);
   const elapsed=s.t+(s.airTime||0);
   const a=menu?.065*wiggle:seated?s.a:back?0:clamp((s.angle*Math.cos(elapsed*1.88)+s.w*.33*Math.sin(elapsed*1.88))*Math.exp(-elapsed),-cap,cap);
   const x=L*Math.sin(a),y=H-L*Math.cos(a), yaw=menu?-.26+.05*wiggle:.55;
   swing.position.set(x,y,0);swing.rotation.set(0,yaw,a,'ZXY');
   beam.visible=!menu;extension.visible=menu;beam.rotation.y=yaw+PI/2;
   beam.position.set(.12*Math.sin(yaw),H,.12*Math.cos(yaw));
   for(const {line,k} of ropes){
     const delta=new V(k*.87*Math.cos(yaw),0,-k*.87*Math.sin(yaw)).add(beam.position)
       .sub(swing.position).applyQuaternion(swing.quaternion.clone().invert()).sub(line.position);
     if(menu)delta.set(0,L-.7,0);
     line.scale.y=delta.length()/(L-.7);
     line.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());
   }
   const rig=riders[s.id];
   if(currentRig!==rig){
     turn.clear();turn.add(rig.root);currentRig=rig;rig.root.position.y=-1;
   }
   const speed=seated?Math.abs(s.w)/2.6:air?1:0,t=s.t;
   const px=menu?x:s.x,py=menu?y:s.y;
   rig.pose({mode:s.mode,time:quiet?1:clock,t,lean:seated?a:0,speed,style:s.style,landing:Landed});
   const released=air?clamp(t/.165):1;
   const airy=air?released*released*(3-2*released):1;
   if(seated||back){
     turn.rotation.copy(swing.rotation);
     turn.position.set(0,1,0).applyQuaternion(turn.quaternion).add(swing.position);
   }else if(air){
     let roll=-s.direction*s.spin;
     if(s.style==='glide')roll-=s.direction*.41;
     turn.rotation.set((s.style==='glide'?.17:-.09)*airy,mix(.55,.42*s.direction,airy),mix(s.angle,roll,airy),'ZXY');
     turn.position.set(px-(1-airy)*Math.sin(s.angle),py+mix(Math.cos(s.angle),1,airy),0);
   }else{
     const f=clamp(t/.34),hit=Math.sin(PI*clamp(t/.25)),lr=s.direction;
     let pitch=0,r=0,h=0,yaw2=.25*lr;
     if(Landed==='plant'){pitch=1.53*f;h=.68*f;yaw2=-.78*lr}
     if(Landed==='nap'){r=1.57*f;h=.694*f;yaw2=-.19}
     if(Landed==='roll')r=-lr*2*PI*clamp(t/.89);
     if(Landed==='slide')pitch=-.25*Math.exp(-t);
     if(Landed==='splash')h=-.37*(1-f)+.06*Math.sin(5*t);
     if(Landed==='gym')yaw2+=6.28*clamp(t/.68);
     turn.rotation.set(pitch,yaw2,r,Landed==='plant'?'YXZ':'ZXY');
     turn.position.set(0,1,0).applyQuaternion(turn.quaternion).add(new V(px+(Landed==='nap'?.96*f:Landed==='plant'?.66*f*lr:0),py+h,.01));
     if(Landed==='roll')turn.position.set(px,py+1.08,.01);
   }
   emotes.visible=ground&&['shades','gym','chill','hero','tea','round','bounce','plant'].includes(Landed);
   if(emotes.visible){
     emotes.position.set(px,py+.98,.12);
     sparks.forEach((m,i)=>{
       const angle=i*2*PI/7+.18+motion*.18*Math.sin(clock*2);
       const r=1.26+.12*Math.sin(4*angle);
       m.position.set(r*Math.cos(angle),.42+r*Math.sin(angle)*.8,.51);
       if(Landed==='plant')m.position.set(Math.cos(angle+clock*motion*2)*.85,.69+i*.027,.75*Math.sin(angle+clock*motion*2));
       m.scale.setScalar((.093+.055*Math.sin(clock*3*motion+i*8))*clamp(t*4));
       m.rotation.z=.35*Math.sin(angle+clock*motion);
     });
   }
   sleepy.visible=ground&&Landed==='nap';
   if(sleepy.visible)zs.forEach((z,i)=>{
     const q=(i/3+clock*.44*motion)%1;z.position.set(px-.94+.21*Math.sin(4*q),py+1.5+q*.79,.41);
     z.scale.setScalar((.15+.086*q)*Math.sin(q*PI));z.rotation.z=.28*q;
   });
   base.position.z=beam.position.z=(air||ground)&&!back&&!s.ready?-2.5*clamp((t+(s.airTime||0))/.42):0;
   beam.position.z+=.12*Math.cos(yaw);
   base.visible=beam.visible||menu;
   if(!seated&&!back){base.visible=beam.visible=Math.abs(s.x)<14&&s.y<12}
   shadow.position.set(px+.09,Math.abs(px-50)<3.23||Math.abs(px-70)<2.2?.203:Math.abs(px-30)<4.1?.08:.033,0);
   sm.opacity=.51*clamp(1-py*.092);shadow.scale.set(3+.2*py,1.9+.2*py,1);
   device({kind:seated?s.device:'',t:s.age,time:clock,x:x-Math.sin(a)*.86,y:y+.83,z:.05,dir:s.direction});
   let tx,ty,tz,tip;
   if(menu||result){
     tz=portrait?Math.max(result?9.35:s.id==='rabbit'?11.85:10.08,4.65/ratio):Math.max((menu&&s.id==='rabbit')||result?6.12:5.72,7.55/ratio);
     tx=(menu?0:px)+(portrait?0:-Math.min(tz*ratio*(result?.151:.142),3.24));
     ty=(menu?1.96:py+(Landed==='nap'||Landed==='plant'?.74:1.08))+(portrait?(menu?-.08:-tz*.114):0);
     tip=menu?.125:.176;
   }else if(seated){
     tz=portrait?Math.max(13.8,8.68/ratio):Math.max(11.95,16.85/ratio);
     tx=portrait?px*clamp(1-(tz*ratio*.29-1.42)/L,.35,.83):0;
     ty=portrait?1.42:2.09;tip=.132;
   }else{
     tz=Math.max(9.6,7.55/ratio)+Math.min(5,s.y*.39);
     tx=px+(air?clamp(s.vx*.095,-1.9,1.9)*Math.min(1,t*1.85):0);
     ty=py+1.19+(air?clamp(s.vy*.023,-.35,.35):0);
     tip=air?.16+clamp(py*.013,0,.36):.17;
     if(air&&t<.24){
       const u=clamp(t/.24);
       tx=mix(portrait?s.origin*.62:0,tx,Math.sqrt(u));ty=mix(portrait?1.42:2.09,ty,Math.sqrt(u));
     }
   }
   let blend=cz===0||quiet||dt===0?1:1-Math.exp(-dt*(air?13:6));
   if(seated&&portrait&&!menu)cx=tx;
   if(air||ground&&!result){
     cx=tx;cy=ty;
   }else{cx=mix(cx,tx,blend);cy=mix(cy,ty,blend)}
   cz=mix(cz,tz,blend);tilt=mix(tilt,tip,blend);
   scene.fog.near=Math.max(13,cz+2);scene.fog.far=scene.fog.near+39;
   camera.position.set(cx,cy+cz*Math.sin(tilt),cz*Math.cos(tilt));
   camera.lookAt(cx,cy,0);camera.updateMatrixWorld();
   sky.position.copy(camera.position);distant.position.set(cx*.77,py*.52,0);cl.position.x=motion*4*Math.sin(clock*.06);
   valley(cx,clock*motion);
   guide.forEach((m,i)=>{
     m.visible=seated&&!menu&&!s.drag&&Math.abs(s.w)>.24;
     if(m.visible){
       const v=L*s.w*(3.62+1.52*s.extra),u=(i+1)*.022+.032;
       m.position.set(x+v*u*Math.cos(a),y+1+v*u*Math.sin(a)-5.45*u*u,.23);
       m.scale.setScalar(.077-i*.003);m.material.opacity=1-i*.08;m.material.color.setHex(s.w>0&&s.a>.19&&s.a<1.08?0xffff48:0xfff8e5);
     }
   });
   if(s.effect){if(!quiet)burst(s,clock);s.effect=''}
   particles.forEach((m,i)=>{
     let b=clock-burstAt;m.visible=b<1.18&&!quiet&&!!m.userData.v;
     if(!m.visible)return;
     const {origin,v,size}=m.userData;m.position.copy(origin).addScaledVector(v,b);m.position.y-=6.2*b*b;
     m.material.opacity=clamp(1.25-b);m.scale.set(size,size*(i%2?.84:1.9),size*.77);m.rotation.z=b*i;
   });
   wind.forEach((m,i)=>{
     m.visible=air&&!quiet&&Math.abs(s.vx)>5;if(!m.visible)return;
     const q=(clock*1.9+.127*i)%1;
     m.position.set(px+(5-10*q)*s.direction,py+1+Math.sin(i*75)*3,-.7);
     m.scale.set(.47*Math.sin(PI*q),.023,.02);
   });
   renderer.render(scene,camera);
 }
 function pointerAngle(clientX){
   if(W/B<.89)return clamp((clientX-W/2)/(W*.395),-1,1)*cap;
   const ndc=proj.set(L,H-L,0).project(camera);
   const sx=(ndc.x+1)*W/2;
   return Math.asin(clamp((clientX-W/2)/Math.max(5,sx-W/2),-.993,.993));
 }
 return {render,avatars,pointerAngle};
}
