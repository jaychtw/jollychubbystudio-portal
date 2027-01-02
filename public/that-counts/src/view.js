(function(){
'use strict';
const T=THREE, pi=Math.PI;
const color=c=>new T.Color(c).convertSRGBToLinear();
function group(parent){const g=new T.Group();if(parent)parent.add(g);return g}
function mesh(parent,geo,material,x=0,y=0,z=0){
 const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function paint(c,shiny=10){return new T.MeshPhongMaterial({color:color(c),shininess:shiny,specular:color(shiny>30?0x646464:0x242424)})}
function rect(g,mat,x,y,z,w,h,d){return mesh(g,new T.BoxGeometry(w,h,d),mat,x,y,z)}
function round(g,m,y,size,h,r){
 let shape=new T.Shape(),w=size/2;
 shape.moveTo(-w+r,-w);shape.lineTo(w-r,-w);shape.quadraticCurveTo(w,-w,w,-w+r);shape.lineTo(w,w-r);
 shape.quadraticCurveTo(w,w,w-r,w);shape.lineTo(-w+r,w);shape.quadraticCurveTo(-w,w,-w,w-r);
 shape.lineTo(-w,-w+r);shape.quadraticCurveTo(-w,-w,-w+r,-w);
 const obj=mesh(g,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:4}),m,0,y,0);
 obj.rotation.x=-pi/2;return obj;
}
function stool(){
 const g=group(),m=paint(0xeb3019,65),edge=paint(0xb61b11,42);
 round(g,m,.57,.695,.136,.065);
 round(g,edge,.567,.70,.014,.064);
 round(g,m,.68,.71,.022,.07);
 // Four moulded, splayed arch panels. Narrow side returns close each leg.
 let outline=new T.Shape();
 outline.moveTo(-.425,0);outline.lineTo(-.34,.615);outline.lineTo(.34,.615);
 outline.lineTo(.425,0);outline.lineTo(.285,0);outline.lineTo(.232,.36);
 outline.quadraticCurveTo(.22,.493,.12,.493);outline.lineTo(-.12,.493);
 outline.quadraticCurveTo(-.22,.493,-.232,.36);outline.lineTo(-.285,0);outline.lineTo(-.425,0);
 let geo=new T.ExtrudeGeometry(outline,{depth:.053,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:6});
 for(let i=0;i<4;i++){
   let q=group(g);q.rotation.y=pi*i/2;
   let leg=mesh(q,geo,m,0,.014,.366);leg.rotation.x=-.135;
   rect(q,edge,.349,.024,.353,.15,.035,.14);
 }
 return g;
}
function fruit(){
 let g=group(),m=paint(0xff8706,28);
 m.emissive=color(0x6f2900);
 let n=64,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d');
 ctx.fillStyle='#b5b5b5';ctx.fillRect(0,0,n,n);
 for(let i=0;i<570;i++){
   ctx.fillStyle=i%5?'#939393':'#eee';ctx.fillRect(i*83%64,Math.floor(i*i*1.375)%64,1,1)
 }
 m.bumpMap=new T.CanvasTexture(c);m.bumpScale=.004;
 let skin=mesh(g,new T.SphereGeometry(.188,28,18),m);skin.scale.y=.91;
 mesh(g,new T.CylinderGeometry(.014,.029,.056,7),paint(0x573713),0,.184);
 let leaf=mesh(g,new T.SphereGeometry(.087,10,8),paint(0x458626),.07,.195,0);
 leaf.scale.set(1,.14,.54);leaf.rotation.z=-.28;
 return g;
}
function box(){
 const g=group(),m=paint(0xd7a065),dark=paint(0x96673d);
 rect(g,dark,0,.025,0,.75,.04,.56);
 for(let i of [-1,1]){
   rect(g,m,.374*i,.238,0,.025,.47,.58);
   rect(g,m,0,.24,.28*i,.77,.465,.025);
   rect(g,dark,0,.24,.296*i,.107,.46,.006);
   rect(g,m,.438*i,.46,0,.148,.023,.551).rotation.z=-i*.26;
   rect(g,m,0,.475,.336*i,.748,.023,.133).rotation.x=i*.32;
   rect(g,paint(0xfbf1d6),-.187,.273,i*.298,.187,.114,.005);
 }
 return g;
}
function shoe(idx){
 let g=group(),ink=paint(0x122439),strap=paint(idx===4?0x2673bc:0x145790,40);
 let foot=mesh(g,new T.SphereGeometry(1,16,7),ink,0,.047,0);foot.scale.set(.144,.042,.278);
 let trim=mesh(g,foot.geometry,paint(0xfff5d2),0,.068,0);trim.scale.set(.144,.03,.276);
 mesh(g,new T.TorusGeometry(.119,.036,7,16,pi),strap,0,.07,.077).scale.set(1,.73,1.5);return g;
}
function flat(c,alpha){return new T.MeshBasicMaterial({color:color(c),transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide})}
function ring(scene,r,w,c,alpha){
 const g=mesh(scene,new T.RingGeometry(r-w,r,56),flat(c,alpha),0,.014,0);g.castShadow=g.receiveShadow=false;
 g.rotation.x=-pi/2;return g;
}
function contactTexture(){
 const c=document.createElement('canvas');c.width=c.height=96;
 const x=c.getContext('2d'),g=x.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'rgba(20,12,5,0.75)');g.addColorStop(.48,'rgba(20,12,5,.4)');g.addColorStop(1,'rgba(20,12,5,0)');
 x.fillStyle=g;x.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
function dispose(scene){
 const seen=new Set();
 function clear(m){if(!m||seen.has(m))return;seen.add(m);m.dispose&&m.dispose()}
 scene.traverse(o=>{if(o.isInstancedMesh)clear(o);clear(o.geometry);if(o.shadow)clear(o.shadow.map);
  for(let m of [].concat(o.material||[])){for(let x of Object.values(m))if(x?.isTexture)clear(x);clear(m)}
 });
}
function build(yard){
 const scene=new T.Scene(),venue=makeVenue(scene,!yard);
 const players=[0,1].map(i=>{let a=createAthlete(yard,i);scene.add(a.root);return a});
 const objects=[fruit(),stool(),stool(),box(),shoe(4),shoe(5)];objects.forEach(q=>scene.add(q));
 const shadowMap=contactTexture(),ao=[.82,.82,.57,1.3,1.3,1.12,.65,.65].map(size=>{
    let m=mesh(scene,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:shadowMap}));
    m.rotation.x=-pi/2;m.castShadow=m.receiveShadow=false;return m;
 });
 const halo=ring(scene,.48,.062,0xfffff5,.95),back=ring(scene,.505,.115,0x004445,.7),
    ball=ring(scene,.29,.039,0xffdb5f,1),reach=ring(scene,.59,.023,0xffffff,.68);
 const pin=mesh(scene,new T.ConeGeometry(.125,.186,4),flat(0xffcd4a,1));pin.rotation.z=pi;pin.castShadow=false;
 const guide=Array.from({length:12},(_,i)=>{const m=mesh(scene,new T.CircleGeometry(.04,9),flat(0xffffff,.94-.045*i));m.rotation.x=-pi/2;m.castShadow=false;return m});
 const trail=Array.from({length:8},(_,i)=>{let m=mesh(scene,new T.SphereGeometry(.119-.009*i,7,6),flat(0xffb139,.46-i*.05));m.castShadow=false;return m});
 const sign=yard?createAthlete(true,2):null;
 if(sign){scene.add(sign.root);sign.root.position.set(-1.88,0,-4.66);sign.root.rotation.y=.18}
 const helper=yard?createAthlete(true,1):null;
 if(helper){scene.add(helper.root);helper.root.position.set(1.75,0,-4.9);helper.root.rotation.y=-.17;helper.root.scale.setScalar(.92)}
 return {scene,venue,players,objects,ao,halo,back,ball,reach,pin,guide,trail,sign,helper};
}
function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const cam=new T.PerspectiveCamera(40,1,.06,130),ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
 let v,yard,w=0,h=0;
 function venue(isYard){
   if(v&&yard===isYard)return;
   if(v){dispose(v.scene);v=null}
   yard=isYard;v=build(yard);
 }
 function resize(width,height){
   const scale=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2230000/(width*height)));
   w=Math.floor(width*scale);h=Math.floor(height*scale);
   renderer.setSize(w,h,false);cam.aspect=w/h;
 }
 function render(core,frame=null,focus=null,cheer=0,axis=null){
   venue(core.yard);
   let {p,o,t}=frame||core;
   let a=p[0],f=o[0];
   let angle=TC.clamp((cam.aspect-1.78)/.36,0,1),y=10-1.02*angle;
   let z=13;
   cam.position.set(0,y,z);cam.lookAt(0,.24,0);
   cam.fov=Math.max(34.5,2*Math.atan(.602/cam.aspect)*180/pi+1.1);
   if(focus){
     let fx=focus.x*.68+f.x*.32,fz=focus.z*.68+f.z*.32;
     cam.position.set(fx+3.4,5.5,fz+8.4);cam.lookAt(fx,.6,fz);cam.fov=37.5;
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   v.venue.update(t,cheer);
   for(let i=0;i<2;i++){
     let a=p[i],b=v.players[i];b.root.position.set(a.x,a.y,a.z);b.root.rotation.y=a.face;
     b.pose({...a,jump:a.y,hold:o[a.held]?.k||''},t);
   }
   if(v.sign){
    const n=Object.keys(core.rules).length;
    v.sign.root.visible=n>0;v.helper.root.visible=n>2;
    v.sign.pose({win:cheer>.4},t);v.helper.pose({},t+.7);
   }
   for(let i=0;i<o.length;i++){
     let q=o[i],b=v.objects[i];b.position.set(q.x,q.y+(i===0?.171:0),q.z);if(!i)b.scale.setScalar(q.owner>=0?.72:1);
     b.rotation.set(q.k==='shoe'&&q.y>.05?q.spin:i===0?q.spin:q.tip?Math.min(1,(2.65-q.tip)*6,q.tip*4)*pi/2:0,q.rot,0,'YXZ');
     if(q.tip)b.position.y+=Math.abs(Math.sin(b.rotation.x))*.39;
     if(q.k==='shoe'&&q.owner<0&&q.age>6)b.rotation.y=i===4?1.2:-.83;
   }
   [...p,...o].forEach((q,i)=>{let b=v.ao[i];b.position.set(q.x,.008,q.z);b.material.opacity=.83/(1+q.y*3)});
   v.halo.position.set(a.x,.023,a.z);v.back.position.set(a.x,.017,a.z);
   v.pin.position.set(a.x,(yard?1.82:2.17)+a.y+.042*Math.sin(t*4),a.z);
   v.ball.position.set(f.x,.029,f.z);v.ball.scale.setScalar(1+.085*Math.sin(5*t));
   v.ball.visible=f.owner===-1;v.pin.visible=v.halo.visible=v.back.visible=!frame;
   let id=core.nearest(a,()=>true,1.3),near=o[id];
   v.reach.visible=!frame&&id>0&&a.held===-1&&TC.dist(a,f)>1.38;
   if(v.reach.visible)v.reach.position.set(near.x,.022,near.z);
   let aim=!frame&&a.held===-1&&f.owner===-1&&TC.dist(a,f)<1.38&&f.y<.6?core.target(a,axis):null;
   for(let i=0;i<12;i++){
     const m=v.guide[i];m.visible=!!aim;
     if(aim){let d=.36+(i+1)*Math.min(aim.d-.46,5)/12;m.position.set(f.x+aim.x*d,.031,f.z+aim.z*d)}
   }
   v.trail.forEach((m,i)=>{let pt=core.trace[core.trace.length-2-i];m.visible=!!pt&&!frame;if(m.visible)m.position.set(...pt)});
   renderer.render(v.scene,cam);
 }
 function ground(x,y){ray.setFromCamera({x,y},cam);return ray.ray.intersectPlane(floor,new T.Vector3())}
 return {resize,render,ground,venue,renderer,cam};
}
window.createView=createView;
})();
