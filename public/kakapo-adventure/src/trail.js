/* The runner's surface, reflected world, obstacles, pickups and wet-weather effects. */
(function(){
'use strict';
const T=THREE,{animalX,clamp,smooth,mix,rampHeight}=KapoGame,{sin,cos,PI,abs}=Math;
const V=(...p)=>new T.Vector3(...p);
const mat=(color,details={})=>new T.MeshStandardMaterial({color,roughness:.74,...details});
function group(parent){const g=new T.Group();parent.add(g);return g}
function mesh(parent,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o}
function radial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 let c=canvas.getContext('2d'),p=c.createRadialGradient(64,64,1,64,64,63);
 for(let [n,a] of [[0,1],[.24,.73],[.57,.3],[1,0]])p.addColorStop(n,'rgba(255,255,255,'+a+')');
 c.fillStyle=p;c.fillRect(0,0,128,128);return new T.CanvasTexture(canvas)
}
const circle=radial();
function glow(parent,color,size,x,y,z,opacity=.35){
 let s=new T.Sprite(new T.SpriteMaterial({map:circle,color,blending:T.AdditiveBlending,transparent:true,opacity,depthWrite:false}));
 s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);return s;
}
window.kapoShadow=function(parent,w,h){
 const o=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:circle,color:0x0c0804,opacity:.94,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 o.rotation.x=-PI/2;o.position.y=.009;return o
};
function ground(parent,tex){
 const gravel=tex('gravel'),track=tex('track');
 const mirror=new T.WebGLRenderTarget(512,288,{depthBuffer:true});
 const reflectionCam=new T.PerspectiveCamera();
 const creek=KapoCreek.make(parent,mirror.texture);
 const m=mat(0xcfcac2,{map:gravel,roughness:.86,bumpMap:gravel,bumpScale:.025,envMapIntensity:.4,vertexColors:true});
 const g=new T.PlaneGeometry(7.6,80,64,320).rotateX(-PI/2),p=g.attributes.position,uv=g.attributes.uv,cols=[];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),fringe=smooth((abs(x)-2.56)/1.22),k=1-.67*fringe;
   uv.setXY(i,x/4.25+.5,-z/5);
   p.setY(i,-.006+fringe*.063*(.48+sin(x*8+z*PI*.65)*sin(z*PI*.275)));
   cols.push(k*(1-.19*fringe),k,k*(1-.39*fringe));
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
 const surface=mesh(parent,g,m,0,0,-32);
 const u={dirtTrack:{value:track},trailBlend:{value:0},trailWet:{value:1},reflection:{value:mirror.texture},hasMirror:{value:0},clockW:{value:0},patternOffset:{value:0}};
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec4 clipSpace;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nclipSpace = gl_Position;');
  shader.fragmentShader='varying vec4 clipSpace; uniform sampler2D dirtTrack,reflection; uniform float trailBlend,trailWet,hasMirror,clockW,patternOffset;\n'+shader.fragmentShader
  .replace('#include <map_fragment>',[
    'vec2 q=vMapUv;',
    'vec3 broad=texture2D(dirtTrack,q*.39+vec2(.23,.49+patternOffset)).rgb;',
    'vec3 soil=mix(texture2D(map,q).rgb, texture2D(dirtTrack,q).rgb,trailBlend);',
    'float puddle=(1.-smoothstep(.056,.117,broad.g*.85+soil.g*.14))*(.22+.78*trailWet);',
    'float shade=.64+.36*smoothstep(.014,.15,broad.r);',
    'diffuseColor.rgb*=soil*shade*(1.-.42*puddle);'
  ].join('\n'))
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.91,.21,puddle);')
  .replace('#include <opaque_fragment>',[
    'vec2 refUV=clipSpace.xy/clipSpace.w*vec2(-.5,.5)+.5;',
    'refUV.y+=.012*(soil.g-.14)+.0011*sin(320.*q.y+clockW*4.);',
    'float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);',
    'vec3 mirrorLight=texture2D(reflection,clamp(refUV,.002,.998)).rgb;',
    'outgoingLight=mix(outgoingLight,mirrorLight,puddle*hasMirror*(.10+edge*.50));',
    '#include <opaque_fragment>'
  ].join('\n'));
 };
 let nth=0,strip,cut=false;
 const baseY=Float32Array.from({length:p.count},(_,i)=>p.getY(i));
 function lowerCrossing(d){
   const origin=Math.trunc(d/5)*5+32;
   if(origin===strip)return;
   strip=origin;
   const c=KapoCreek.section(origin-40,origin+40);
   if(!cut&&!c)return;
   for(let i=0;i<p.count;i++){
     const a=KapoCreek.depth(p.getX(i),origin-p.getZ(i),c);
     p.setY(i,baseY[i]-a*.42)
   }
   p.needsUpdate=true;g.computeVertexNormals();cut=!!c;
 }
 function reflect(renderer,scene,camera){
   if(!renderer)return;
   const visible=creek.mesh.visible;
   if(nth++%2&&u.hasMirror.value&&!visible)return;
   const c=reflectionCam;c.copy(camera);
   const forward=camera.getWorldDirection(V()),up=V(0,1,0).applyQuaternion(camera.quaternion);
   c.position.y=(visible?2*KapoCreek.level:0)-c.position.y;up.y*=-1;forward.y*=-1;c.up.copy(up);c.lookAt(c.position.clone().add(forward));
   const auto=renderer.shadowMap.autoUpdate;
   surface.visible=creek.mesh.visible=false;renderer.shadowMap.autoUpdate=false;
   try{
     renderer.setRenderTarget(mirror);renderer.render(scene,c);u.hasMirror.value=1;
   }finally{
     renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=auto;
     surface.visible=true;creek.mesh.visible=visible;
   }
 }
 return {surface,creek,reflect,reflectionCam,update(d,t,day,quality){
   lowerCrossing(d);creek.update(d,t,day,quality);if(quality<=.61)u.hasMirror.value=0;
   surface.position.z=-32+d%5;u.trailBlend.value=smooth((d-370)/260);u.trailWet.value=1-.86*smooth((d-680)/850);u.clockW.value=t;u.patternOffset.value=(Math.trunc(d/5)*.39)%1;
   m.bumpMap=d>550?track:gravel;
 }}
}
window.makeTrail=function(scene,tex){
 const root=group(scene),road=ground(root,tex),bits=group(root),rain=group(root);
 let seed=1183;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const moss=mat(0xb3a584,{map:tex('moss'),bumpMap:tex('moss'),bumpScale:.043}),wood=mat(0xaf9372,{map:tex('bark'),bumpMap:tex('bark'),bumpScale:.06}),
  bole=mat(0xe8d7c3,{map:tex('bark'),roughness:.81}),end=mat(0xcca87a),iron=mat(0xc2c8c8,{roughness:.21,metalness:.68}),
  paint=mat(0xffdb80,{emissive:0x925018,emissiveIntensity:.54}),stone=mat(0xa59a85,{map:tex('gravel'),roughness:.53}),
  mud=mat(0x503625,{roughness:.18,bumpMap:tex('track'),bumpScale:.026}),
  skin=mat(0xff3714,{roughness:.18,emissive:0xed2406,emissiveIntensity:.49}),stalk=mat(0xa1ae45);
 const sphere=new T.SphereGeometry(1,14,10),base=new T.BoxGeometry(1,1,1);
 const block=(parent,m,x,y,z,w,h,d)=>{const o=mesh(parent,base,m,x,y,z);o.scale.set(w,h,d);return o};
 const oval=(parent,m,x,y,z,w,h,d)=>{const o=mesh(parent,sphere,m,x,y,z);o.scale.set(w,h,d);return o};
 const twig=(p,m,points,r)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>V(...q))),14,r,7,false),m);
 function model(type){
   const a=new T.Group();
   if(type==='berry'){
     for(const [x,y,z,r] of [[-.097,.018,0,.088],[.1,.014,-.006,.079],[.013,.067,-.056,.079],[.006,-.07,.05,.094]]){
       oval(a,skin,x,y,z,r,r*1.13,r);oval(a,paint,x-r*.35,y+r*.6,z+r*.76,.015,.016,.012)
     }
     for(const k of [-1,1])oval(a,stalk,k*.078,.146,0,.10,.021,.044).rotation.z=.39*k;
     glow(a,0xff6427,.85,0,0,0,.42);glow(a,0xffca71,.25,-.08,.086,.075,.54)
   }else if(type==='ramp'){
     const gg=new T.PlaneGeometry(2.25,4.4,20,36).rotateX(-PI/2),p=gg.attributes.position;
     for(let j=0;j<p.count;j++){
       const x=p.getX(j),z=p.getZ(j)+2.2,fr=smooth((abs(x)-.81)/.32);
       p.setXYZ(j,x,rampHeight(-z)*(1-.94*fr)+.027*random(),z);
     }
     gg.computeVertexNormals();mesh(a,gg,moss);
     for(const k of [-1,1]){
       twig(a,bole,[[k*.93,0,4.4],[k*.96,.24,2.3],[k*.87,.63,0]],.075);
       for(let j=0;j<4;j++)block(a,paint,k*.93,rampHeight(-(.3+j*.91))+.061,.3+j*.91,.14,.07,.21).rotation.x=.16
     }
     for(let j=0;j<3;j++)for(const k of [-1,1]){
       const z=1+j*.97,x=k*.25;
       const o=block(a,paint,x,rampHeight(-z)+.046,z,.59,.014,.084);o.rotation.order='XYZ';o.rotation.x=.182;o.rotation.y=-.43*k;
     }
     oval(a,stone,0,.16,.18,1.03,.42,.35)
   }else if(type==='fence'){
     for(let x of [-3.48,-1.15,1.15,3.48]){
       block(a,wood,x,.57,0,.18,1.3,.22);block(a,paint,x,1.05,.01,.19,.084,.237)
     }
     for(let j=0;j<2;j++)block(a,bole,0,.38+j*.49,.132,7.45,.185,.16).rotation.z=(j-.5)*.032;
   }else if(type==='log'){
     let bark=mesh(a,new T.CylinderGeometry(.335,.31,2.6,17),bole,0,.296,0);bark.rotation.z=1.54;
     for(let k of [-1,1]){
       const cap=mesh(a,new T.CylinderGeometry(.286,.29,.012,20),end,k*1.301,.296-.04*k,0);cap.rotation.z=1.54;
       twig(a,wood,[[k*.2,.44,.02],[k*.54,.59,.1],[k*.79,.73,.08]],.052)
     }
     oval(a,moss,-.13,.574,0,.94,.1,.19);kapoShadow(a,3.64,1.28);
   }else if(type==='root'){
     for(let i=0;i<3;i++){
       let z=i*.19-.2;
       twig(a,i===1?moss:bole,[[-1.2,0,z],[-.7,.14,z+.04],[0,.24-i*.057,z-.15],[.5,.11,z],[1.16,0,z-.2]],.088)
     }
     kapoShadow(a,2.57,1.18);
   }else if(type==='bridge'){
     // Each span sits above a cut channel. Extend supports into the stream bed.
     for(const k of [-1,1])block(a,wood,k*.88,-.129,0,.19,.21,12.7);
     // Grain runs along the board, with a new strip of weathered wood for each plank.
     for(let j=0;j<26;j++){
       const board=base.clone(),uv=board.attributes.uv;
       for(let i=0;i<uv.count;i++){
         const u=uv.getX(i),v=uv.getY(i);
         uv.setXY(i,v*.16+j*.163,u*.97+j*.23);
       }
       const o=mesh(a,board,j%3===0?wood:bole,0,-.033,-6.125+.49*j);
       o.scale.set(2.52+random()*.08,.086,.458);o.rotation.y=.021*(random()-.5);
     }
     for(let k of [-1,1]){
       block(a,bole,k*1.235,.062,0,.104,.13,12.5);
       for(let z=-6;z<=6;z+=3){
         block(a,wood,k*1.26,-.025,z,.172,.88,.182);block(a,paint,k*1.26,.337,z,.181,.065,.19);
         const boulder=oval(a,stone,KapoCreek.rockX(k,z),-.076,z+.31,.3,.167+.07*random(),.45);
         boulder.rotation.set(.05*z,k*.61,z*.097)
       }
     }
   }else if(type==='snare'){
     const ring=mesh(a,new T.TorusGeometry(.51,.047,7,28),iron,0,.065,0);ring.rotation.x=PI/2;
     for(let j=0;j<14;j++){let u=j*PI/7;mesh(a,new T.ConeGeometry(.069,.198,5),iron,.49*cos(u),.15,.49*sin(u))}
     twig(a,iron,[[0,.083,.5],[-.68,.077,.32],[-.95,.03,-.24]],.023);
     glow(a,0xffda94,.42,.23,.134,.46,.84);kapoShadow(a,1.52,1.52)
   }else if(type==='mud'){
     oval(a,mud,0,-.046,0,1.06,.083,1.62);
     for(let j=0;j<12;j++){const u=j*PI/6;oval(a,mud,.86*cos(u),-.046,1.32*sin(u),random()*.29+.14,.11,.32)}
   }
   return a
 }
 const ids=['berry','ramp','fence','log','root','bridge','snare','mud'],pools={};
 for(let id of ids){
   const template=model(id),n=id==='berry'?12:id==='ramp'||id==='bridge'?2:3;
   pools[id]=Array.from({length:n},()=>{const a=template.clone();bits.add(a);return a});
 }
 const animals={};
 for(const id of ['dog','stoat']){
   let a=makeAnimal(id);bits.add(a.root);animals[id]=a;
   kapoShadow(a.root,id==='dog'?1.75:1.1,.69)
 }
 const arr=new Float32Array(3*2*1040),geom=new T.BufferGeometry(),attr=new T.BufferAttribute(arr,3);
 geom.setAttribute('position',attr);const rainfall=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xc5eaff,transparent:true,opacity:.29,depthWrite:false}));
 rainfall.frustumCulled=false;rain.add(rainfall);
 const drops=Array.from({length:1040},()=>[random()*15-7.5,random()*11,random()*27-4,10+random()*8]);
 const dust=new T.InstancedMesh(new T.IcosahedronGeometry(.018),mat(0xfff3c2,{emissive:0xe9b456,emissiveIntensity:.31}),48);
 dust.frustumCulled=false;root.add(dust);
 const tmp=new T.Object3D(),puffs=[];let index=0;
 function puff(x,y,n=14){
   for(let i=0;i<n;i++)puffs[index++%48]={x,y,life:0,vx:random()*3-1.5,vy:random()*2.2+.28,vz:random()*2.4+.48}
 }
 function update(s,dt,day,quality,reduced,offset=0){
   const d=s.distance,t=s.t;
   road.update(d+offset,t,day,quality);
   for(let id of ids)for(const item of pools[id])item.visible=false;
   for(let key in animals)animals[key].root.visible=false;
   const used={};
   bits.visible=s.phase==='run'||s.phase==='caught';
   if(bits.visible)for(const o of s.tracks){
     if(o.used||o.d<d-9||o.d>d+47)continue;
     const id=o.type;
     if(animals[id]){
       const a=animals[id],x=animalX(o,d);
       a.root.visible=true;a.root.position.set(x,0,d-o.d);a.root.rotation.y=o.side>0?PI:0;
       a.update({t,speed:abs(x-animalX(o,d+.1))*s.speed*10});continue
     }
     const p=pools[id][used[id]||0];if(!p)continue;
     used[id]=(used[id]||0)+1;p.visible=true;p.position.set(o.x,0,d-o.d);if(id==="ramp")p.children[0].material=d<504?stone:moss;
     if(id==='berry'){p.position.y=o.h+.04*sin(t*3+o.d);p.rotation.y=sin(t*2+o.d)*.46}
   }
   rain.visible=day<.64;
   if(rain.visible){
     rainfall.material.opacity=.34*(1-smooth(day/.64));
     geom.setDrawRange(0,reduced?410:quality>.62?2080:1000);
     for(let j=0;j<drops.length;j++){
       const [x,a,b,v]=drops[j],y=10-(a+t*v)%11,z=4-((b+54-(d+offset)%27)%27);
       attr.setXYZ(j*2,x,y,z);attr.setXYZ(j*2+1,x+.027,y-.21,z+.076)
     }
     attr.needsUpdate=true
   }
   let n=0;
   for(const p of puffs)if(p&&p.life<.6){
     const f=p.life+=dt;
     tmp.position.set(p.x+p.vx*f,p.y+p.vy*f-3.65*f*f,p.vz*f+1.68*f);
     tmp.scale.setScalar(Math.max(.01,1-f*1.65));tmp.scale.z*=2;
     tmp.updateMatrix();dust.setMatrixAt(n++,tmp.matrix)
   }
   dust.count=n;dust.instanceMatrix.needsUpdate=true
 }
 return {root,road,puff,update}
}
})();
