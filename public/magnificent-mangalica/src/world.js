(function(T){
'use strict';
const {PI,cos,sin,min,max,abs,random:R}=Math;
function dustMap(){
 const c=document.createElement('canvas');c.width=c.height=96;
 const x=c.getContext('2d'),g=x.createRadialGradient(48,48,1,48,48,48);
 g.addColorStop(0,'#ffffffee');g.addColorStop(.5,'#ffffff80');g.addColorStop(1,'#ffffff00');
 x.fillStyle=g;x.fillRect(0,0,96,96);return new T.CanvasTexture(c);
}
window.makeWorld=function(renderer,buf,textures,low){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,.04,170),mag=makeMag(buf,textures.fleece,low);
 scene.add(mag.root);
 const pool=[],tex=dustMap(),group=new T.Group();scene.add(group);
 const dirt=new T.DodecahedronGeometry(1,0),spark=new T.OctahedronGeometry(1);
 for(let i=0;i<(low?60:114);i++){
  const smoke=i%3===0,mat=smoke?new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}):new T.MeshBasicMaterial();
  const mesh=smoke?new T.Sprite(mat):new T.Mesh(dirt,mat);
  mesh.visible=false;group.add(mesh);pool.push({mesh,smoke,vel:new T.Vector3(),life:0});
 }
 const shades={grape:[0xffd24c,0xffef8d,0xffaf37],oak:[0xffe6ab,0xcfa26f,0x775131],acorn:[0x925022,0xba7c39,0xffcb72],mud:[0x593b26,0x77512f,0x9a733e],cellar:[0x76d9fe,0xe6ffff],sheep:[0xff6056,0xff988a],snow:[0xfffafa,0xdceafa],track:[0x805131,0x653b20,0xb17c4b]};
 function spray(x,y,z,kind,spread,count,speed=0){
  let run=speed>0;
  for(let p of pool){
   if(!count)break;
   if(p.life>0)continue;
   count--;const {smoke,mesh:m,vel:v}=p;
   m.visible=true;m.position.set(x+spread*(R()-.5),y+R()*.066,z+spread*(R()-.5));
   v.set((R()-.5)*(run?1.6:1),smoke?.17+R()*.45:.77+R()*1.51,(R()-.5)*.65+(run?speed*(.12+R()*.21):0));
   p.life=p.full=smoke?.48+R()*.32:.37+R()*.36;
   p.size=smoke?.33+R()*.37:.008+R()*.019;
   const palette=shades[kind]||shades.acorn;
   m.material.color.set(smoke?(run&&kind!=='snow'?0xf7d5a3:palette[1]):palette[Math.floor(R()*palette.length)]);
   if(smoke){m.material.rotation=R()*PI;p.alpha=run?.49:.24}
   else{m.geometry=kind==='grape'?spark:dirt;m.rotation.set(R(),R(),R())}
  }
 }
 let field,spin=0,emission=0,fieldType='',season=-1;
 function switchArea(g){
  const type=(g.state==='prep'||g.state==='menu')?'tokaj':'road';
  if(type===fieldType&&season===g.season&&!(type==='tokaj'&&g.state==='menu'&&field.items.some(i=>i.used||i.scratched)))return;
  field?.dispose();fieldType=type;season=g.season;
  field=(type==='tokaj'?makeTokaj:makeTrack)(scene,cam,season,textures,low);
  for(const p of pool){p.life=0;p.mesh.visible=false}
  emission=spin=0;
 }
 function burst(i,g){
  if(g.prefs.reduce)return;
  if(i.type==='oak'){spray(g.x,.74,g.z,'oak',.8,25);return}
  if(i.type==='sheep'||i.type==='cellar'){spray(g.x,.69,g.z,i.type,.35,19);return}
  spray(i.x,.095,i.z,i.type,.32,24);
 }
 function animate(g,dt){
  let t=g.time,reduced=g.prefs.reduce,race=fieldType==='road',winter=season===3,menu=g.state==='menu';
  const aspect=cam.aspect,portrait=aspect<1.16;
  let speed=g.speed,sliding=g.state==='slide';
  if(race){
   field.update(g.distance,speed,t,dt,g.prev,['result','finish'].includes(g.state)?Math.floor(g.distance):null,g.prefs.zh?'zh-TW':'en',reduced);
   mag.root.rotation.y=PI/2-(portrait?.47:.39)-.18*g.slide;
  }else{
   field.update(g.x,g.z,t,dt,reduced);
   if(menu){
    const tall=aspect<.76, off=portrait?0:.91*aspect/1.88;
    const z=portrait?max(5.58,3.36/aspect):3.09;
    cam.position.set(off,.998,z);cam.fov=portrait?37:32;
    cam.lookAt(off,portrait?.46-z*(tall?.049:.061):.675,0);cam.updateProjectionMatrix();
    mag.root.rotation.y=-.76+spin+(reduced?0:.056*sin(t*.57));
   }else mag.root.rotation.y=g.yaw;
  }
  mag.root.position.set(g.x,0,g.z);
  let action=g.task,amt=action?sin(PI*min(1,action.t/action.duration))**.62:0,id=action?.id;
  mag.pose({time:t,dt,phase:g.phase,pace:race?(g.state==='run'?min(speed/10,1):0):min(1,g.move*1.65),run:g.state==='run',slide:g.slide,flop:g.flop,
   feedPhase:action?.food?action.t/action.duration:null,wallow:id==='mud'?amt:0,scratch:id==='oak'?amt:0,rest:id==='sheep'?amt:0,
   breed:g.breed,mud:+g.mud,winter,reduce:reduced});
  if(race&&speed>.1&&!reduced){
   emission+=dt*(sliding?96:5.65*speed)*(low?.62:1);
   while(emission>=1){emission-=1;spray((R()-.5)*.31-.29,.072,.56,winter?'snow':g.breed===3&&R()<.56?'grape':'track',.23,1,speed)}
  }
  group.visible=!reduced;
  for(const p of pool){
   if(p.life<=0)continue;
   const m=p.mesh;p.life-=dt;
   const f=max(0,p.life/p.full);
   if(!p.smoke)p.vel.y-=dt*6.29;
   m.position.addScaledVector(p.vel,dt);
   if(m.position.y<0||p.life<=0){m.visible=false;p.life=0;continue}
   if(p.smoke){m.material.opacity=p.alpha*f;m.scale.setScalar(p.size*(1.44-f))}
   else{m.rotation.x+=dt*11;m.rotation.z-=dt*7;let r=p.size*min(f*3,1);m.scale.set(r,r*.64,r*.47)}
  }
  cam.updateMatrixWorld();
 }
 const v=new T.Vector3(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
 function project(x,y,z){
  v.set(x,y,z).project(cam);return [(v.x+1)/2,(1-v.y)/2,v.z<1&&v.z>0]
 }
 function pick(u,v0,sim){
  let best=.057,hit=null;
  for(const item of field.items){
   if(!sim.eligible(item))continue;
   const [x,y,ok]=project(item.x,({oak:.68,cellar:.54,sheep:.36,mud:.02})[item.type]||.162,item.z);
   const d=Math.hypot(cam.aspect*(x-u),y-v0)/({oak:2.3,cellar:2.7,sheep:2.3,mud:2.32}[item.type]||1.45);
   if(ok&&d<best){best=d;hit=item}
  }
  if(hit)return sim.aim(hit.x,hit.z,hit);
  ray.setFromCamera({x:2*u-1,y:1-2*v0},cam);
  const c=field.bounds;
  if(ray.ray.intersectPlane(ground,v))sim.aim(min(c[1],max(c[0],v.x)),min(c[3],max(c[2],v.z)));
  else sim.aim(min(c[1],max(c[0],sim.g.x+(u-.5)*7)),c[2]);
 }
 return {switchArea,field:()=>field,animate,burst,pick,project,orbit(dx){spin+=dx*5.1},
  resize(aspect){cam.aspect=aspect;cam.updateProjectionMatrix()},draw(){renderer.render(scene,cam)}}
};
})(THREE);
