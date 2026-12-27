// The walls, ground and furnishings share a palette and a reflection environment.
function makeAlley(atlas) {
 const T=THREE, v=(...a)=>new T.Vector3(...a), pi=Math.PI, rand=(()=>{let s=248159;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)})();
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.045,90);
 const root=new T.Group();scene.add(root);
 const place=(p,e,x=0,y=0,z=0)=>{p.add(e);e.position.set(x,y,z);return e};
 const group=(p,...a)=>place(p,new T.Group(),...a);
 const standard=(color,opt)=>new T.MeshStandardMaterial({color,roughness:.78,envMapIntensity:.26,...opt});
 const unlit=(color,opt)=>new T.MeshBasicMaterial({color,...opt});
 const mesh=(p,g,m,...a)=>place(p,new T.Mesh(g,m),...a);
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const flat=(p,m,x,y,z,w,h)=>mesh(p,new T.PlaneGeometry(w,h,Math.ceil(w/1.5),Math.ceil(h/1.5)),m,x,y,z);
 const cyl=(p,m,x,y,z,a,b,h,n=12)=>mesh(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z);
 const ball=(p,m,x,y,z,r)=>mesh(p,new T.SphereGeometry(r,14,10),m,x,y,z);
 function line(p,m,a,b,r){let n=v(...b).sub(v(...a)),o=cyl(p,m,...v(...a).addScaledVector(n,.5).toArray(),r,r,n.length(),8);o.quaternion.setFromUnitVectors(v(0,1,0),n.normalize());return o}
 function texture(w,h,paint,srgb=true){
  let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');paint(g,w,h);
  let t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function tiled(t,x,y){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);return t}
 const env=texture(256,128,(g,W,H)=>{g.scale(.25,.25);const w=1024,h=512;
  let c=g.createLinearGradient(0,0,0,h);for(let [q,k] of [[0,'#a9d6ff'],[.32,'#f8f9ed'],[.4,'#ffe1b7'],[.415,'#42322e'],[.66,'#48382a'],[.7,'#676667'],[1,'#36343d']])c.addColorStop(q,k);g.fillStyle=c;g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){g.fillStyle=i%2?'#ffdda3':'#12111a';g.fillRect(i*64,198,18+rand()*27,113)}
 });env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;
 const hemi=place(scene,new T.HemisphereLight(0xd2e3ff,0xc89172,1.64)),sun=place(scene,new T.DirectionalLight(0xffe6be,1.3),6,10,-7);
 const sky=new T.Color(0xa2b4c9);scene.background=sky;scene.fog=new T.FogExp2(sky,.058);
 const brickMap=tiled(texture(1254,616,g=>g.drawImage(atlas,0,4,1254,616,0,0,1254,616)),1,1);
 const roadMap=tiled(texture(1254,630,g=>g.drawImage(atlas,0,624,1254,630,0,0,1254,630)),1,1);
 // Relief follows mortar and grit. Quieter, broader normals on stone keep the wet highlights intact.
 function relief(map,brick){
  const c=map.image,w=c.width,h=c.height;
  return tiled(texture(w,h,g=>{g.drawImage(c,0,0);let pixels=g.getImageData(0,0,w,h),d=pixels.data;
   for(let i=0;i<d.length;i+=4){let l=(d[i]+d[i+1]+d[i+2])/3,s=d[i]-d[i+2];let k=brick?Math.min(212,Math.max(0,2.2*s+.26*l)):Math.min(210,Math.max(0,(l-28)*2));d[i]=d[i+1]=d[i+2]=k}
   g.putImageData(pixels,0,0);g.filter='blur(1.6px)';g.drawImage(g.canvas,0,0)
  },false),1,1)
 }
 const brick=standard(0xb5a59e,{map:brickMap,bumpMap:relief(brickMap,true),bumpScale:.012,roughness:.89,envMapIntensity:.17});
 const cobble=standard(0xb5b8bb,{map:roadMap,bumpMap:relief(roadMap,false),bumpScale:.014,roughness:.57,envMapIntensity:.23});
 const stone=standard(0x877b6d,{map:roadMap,bumpMap:cobble.bumpMap,bumpScale:.002});
 const grit=tiled(texture(512,512,(g,w,h)=>{g.fillStyle='#c5beb2';g.fillRect(0,0,w,h);
 for(let i=0;i<1700;i++){
   g.fillStyle=i%2?'#ebe6e017':'#140f1319';g.fillRect(rand()*w,rand()*h,rand()*48,rand()*21)
 }
 for(let i=0;i<8;i++){g.strokeStyle='#151b1d4b';g.lineWidth=1.4;g.beginPath();let x=i*w/8,y=rand()*h;g.moveTo(x,y);for(let j=0;j<11;j++){x+=rand()*10-3;y+=rand()*6-2;g.lineTo(x,y)}g.stroke()}
 let edge=g.createLinearGradient(0,0,0,h);edge.addColorStop(0,'#fff7ea40');edge.addColorStop(.045,'#efdbbe00');edge.addColorStop(.9,'#11233700');edge.addColorStop(1,'#160a0491');g.fillStyle=edge;g.fillRect(0,0,w,h);
 for(let i=0;i<40000;i++){g.fillStyle=rand()<.5?'#fff2':'#201c2220';g.fillRect(rand()*w,rand()*h,rand()*4,rand()*3)}}),1,1);
 const limestone=standard(0xc9bb9f,{map:grit,bumpMap:grit,bumpScale:.006}),slab=standard(0x858184,{map:grit,bumpMap:grit,bumpScale:.004,roughness:.48});
 // Age the paint in long streaks. Small timber bevels catch grazing highlights.
 const woodMap=tiled(texture(256,512,(g,w,h)=>{
  g.fillStyle='#d1c7b9';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=i%2?'#fff7e624':'#29181023';g.fillRect(rand()*w,rand()*h,rand()*1.8,9+rand()*106)}
 }),1,1);
 const coal=standard(0x302e2c),iron=standard(0x343637,{metalness:.54,roughness:.43,envMapIntensity:.7}),brass=standard(0xd7a357,{metalness:.7,roughness:.31,envMapIntensity:1}),paint=standard(0x375149,{map:woodMap}),wine=standard(0x6d3d2c,{map:woodMap}),timber=standard(0x77553b,{map:woodMap}),slate=standard(0x404650),black=standard(0x120f12);
 function sheet(p,m,x,y,z,w,h,s,t,ox=0,oy=0){
  let a=flat(p,m,x,y,z,w,h),uv=a.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,ox+uv.getX(i)*s,oy+uv.getY(i)*t);
  return a
 }
 function sign(p,word,x,y,z,w,h,bg,fg='#ffe4ad',font='Georgia'){
  let map=texture(Math.round(256*w/h),256,(g,W,H)=>{
   if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='#b89154';g.lineWidth=9;g.strokeRect(12,12,W-24,H-24);g.lineWidth=3;g.strokeRect(24,24,W-48,H-48)}
   g.textAlign='center';g.textBaseline='middle';g.font='bold '+(bg?138:230)+'px '+font;
   g.shadowBlur=6;g.shadowColor='#190f0a';g.shadowOffsetY=5;g.fillStyle=fg;g.fillText(word,W/2,137,W*.9);
   g.shadowBlur=0;g.shadowOffsetY=0;g.globalCompositeOperation='source-atop';
   for(let i=0;i<W*2;i++){g.fillStyle='#2515103b';g.fillRect(rand()*W,rand()*H,rand()*6,rand()*5)}
  });return flat(p,unlit(0xffffff,{map,transparent:!bg}),x,y,z,w,h)
 }
 function halo(inner,mid,end){return texture(128,128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,inner);a.addColorStop(.34,mid);a.addColorStop(1,end);g.fillStyle=a;g.fillRect(0,0,128,128)})}
 const shadow=unlit(0x100c12,{map:halo('#ffffffef','#ffffffad','#ffffff00'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const contact=(p,x,y,z,w,d)=>{let a=flat(p,shadow,x,y+.008,z,w,d);a.rotation.x=-pi/2;return a}
 const luminous=halo('#fff8de','#ffbc5d78','#ff882000');
 const soot=texture(256,256,(g,w,h)=>{let a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#140f1200');a.addColorStop(.85,'#140f125a');a.addColorStop(1,'#100d11dc');g.fillStyle=a;g.fillRect(0,0,w,h)});
 const grime=unlit(0xffffff,{map:soot,transparent:true,depthWrite:false});
 
 // Four strips limit the perspective gradient at the near edge.
 for(let j=0;j<4;j++){
  let road=sheet(root,cobble,0,0,-9.375+6.25*j,8.6,6.25,2.2,3);road.rotation.x=-pi/2;
 }
 box(root,slate,0,-.056,0,8.55,.086,25);
 
 const blockers=[],targets=[],windows=[],props=[],lamps=[],laundry=[],drops=[],clouds=[];
 // The reflection band tracks each light's position, viewing angle, and the stone relief.
 const lampDims={value:new T.Vector3(1,1,1)};
 cobble.onBeforeCompile=shader=>{
  shader.uniforms.lampDims=lampDims;
  shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vGround = (modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform vec3 lampDims; varying vec3 vGround;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vGround-cameraPosition);
   
   vec3 surface=inverseTransformDirection(normal,viewMatrix);
   vec3 refl=reflect(eye,surface);
 
   vec2 st=vGround.xz;
   
   float relief=texture2D(bumpMap,vBumpMapUv).r;
   float pools=sin(st.x*2.2+st.y*.95)+cos(st.y*3.1+st.x*.81)+.45*sin(st.x*7.2-st.y*4.)+.19*sin(st.y*21.+st.x*14.);
   float wet=smoothstep(.93,1.31,pools-.67*relief);
   float glint=smoothstep(.27,.6,relief);
   refl=normalize(mix(refl,reflect(eye,vec3(0.,1.,0.)),wet*.8));
 
   vec3 accent=vec3(0.);
   for(int i=0;i<3;i++){
    vec3 pt=i==0?vec3(-2.75,3.14,5.14):i==1?vec3(2.63,3.14,-2.9):vec3(-2.63,3.14,-9.4);
    vec3 l=normalize(pt-vGround);
    float a=max(0.,dot(refl,l));
    accent+=lampDims[i]*vec3(1.,.58,.18)*(.056*pow(a,20.)+.28*pow(a,146.));
   }
   
   float fresnel=pow(1.-abs(eye.y),2.);
   outgoingLight*=mix(.46,1.12,glint)*mix(1.,.71,smoothstep(1.79,2.62,abs(st.x)));
   outgoingLight+=accent*(.085+.48*glint+wet)+wet*vec3(.108,.157,.23)*(.41+fresnel);
 
   #include <opaque_fragment>`);
 };
 
 const curtainMap=texture(256,512,(g,w,h)=>{
  let grad=g.createLinearGradient(0,0,w,0);for(let i=0;i<=36;i++)grad.addColorStop(i/36,['#4b3831','#aa8866','#eed9ae','#957452'][i%4]);g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=4;i<h;i+=14)for(let j=0;j<w;j+=12){g.fillStyle='#fbefd54d';g.beginPath();g.arc(j+(i%4)*3,i,3,0,2*pi);g.fill()}
 });
 function frame(side,z,id,h){
  const p=group(root,side*4.17,h,z);p.rotation.y=-side*pi/2;
  const trim=id%2?paint:coal;
  
  flat(p,shadow,0,.81,.006,3.9,3.9);
  flat(p,shadow,0,-.21,.016,3.62,.46);
  flat(p,shadow,0,1.86,.021,2.88,.89);
  for(let s of [-1,1]){
   box(p,limestone,s*.762,-.245,.234,.176,.31,.283);
   box(p,limestone,s*.762,-.403,.186,.145,.051,.244);
   box(p,stone,s*.762,-.49,.143,.104,.126,.192);
  }
 
  box(p,black,0,.83,.04,1.92,1.98,.06);
  const room=unlit(0x221517,{map:woodMap});flat(p,room,0,.87,.08,1.69,1.74);
  const drape=standard(id%3===0?0x884d43:0x917454,{map:curtainMap,side:T.DoubleSide,roughness:1});
  for(let s of [-1,1]){
   let a=flat(p,drape,.69*s,.87,.105,.31,1.75);a.rotation.z=s*-.055;
   box(p,trim,.88*s,.83,.18,.13,1.98,.26);
   box(p,timber,.907*s,.85,.316,.035,1.87,.035)
  }
  box(p,limestone,0,-.089,.2,2.13,.17,.62);
  box(p,limestone,0,-.038,.226,2.17,.055,.638);
  box(p,limestone,0,-.124,.227,2.14,.026,.61);
 
  box(p,stone,0,-.22,.145,1.96,.1,.39);
  flat(p,grime,0,-.49,.012,1.96,.47).rotation.z=pi;
  box(p,trim,0,1.76,.19,1.89,.13,.24);
  for(let j=-6;j<=6;j++){let x=.157*j;let a=box(p,j===0?limestone:stone,x,2.08-.11*x*x,.166,.149,j===0?.42:.29,.26);a.rotation.z=-.235*x}
  const n=-side;sign(p,String(id),n*1.48,1.14,.084,.85,.94,null,'#efe0c3');
  const pane=standard(0x647383,{roughness:.18,metalness:.25,envMapIntensity:.6,emissive:0x231f19,emissiveMap:curtainMap,map:curtainMap});
  const lift=group(scene,side*3.955,h,z);lift.rotation.y=-side*pi/2;
  const glass=box(lift,pane,0,.855,.005,1.64,1.71,.045);
  for(let y of [.04,.84,1.66])box(lift,trim,0,y,.05,1.69,.084,.091);
  box(lift,trim,0,.85,.043,.051,1.65,.07);box(lift,brass,0,.094,.119,.19,.039,.061);
  // The sash retracts into a lintel pocket. Never paint it on the brickwork above.
  const limit=[new T.Plane(v(0,-1,0),h+1.715)];
  const movingFrame=trim.clone(),movingHandle=brass.clone();
  for(let part of lift.children){
   if(part.material===trim)part.material=movingFrame;
   if(part.material===brass)part.material=movingHandle;
   part.material.clippingPlanes=limit;
  }
  const actor=createTenant(id);place(scene,actor.root,side*3.807,h,z);actor.root.rotation.y=-side*pi/2;actor.root.visible=false;
  const q={kind:'window',id,pos:v(side*3.89,h+.81,z),size:v(.42,1.96,1.84),lift,h,glass,actor,room,pane,side};
  windows.push(q);targets.push(q);
 }
 function door(p,x,i){
  
  let col=i%2?wine:paint;flat(p,shadow,x,1.36,.019,2.94,4.3);
  box(p,timber,x,2.866,.245,1.92,.066,.31);
  for(let k of [-1,1]){box(p,timber,x+.645*k,1.379,.219,.037,2.17,.032);box(p,limestone,x+.78*k,2.556,.169,.178,.129,.338)}
  let knocker=mesh(p,new T.TorusGeometry(.079,.014,7,18),brass,x,1.706,.234);
  ball(p,brass,x,1.79,.24,.046);
  for(let y of [.6,2.184])box(p,iron,x-.535,y,.24,.204,.059,.025);
 
  box(p,coal,x,1.43,.03,1.59,2.86,.15);
  box(p,col,x,1.32,.126,1.36,2.44,.09);
  for(let s of [-1,1]){box(p,limestone,x+.78*s,1.44,.143,.123,2.64,.23);
   for(let j of [.77,1.93]){
    box(p,coal,x+s*.307,j,.18,.526,.975,.033);box(p,col,x+s*.307,j,.212,.439,.881,.061)
   }
  }
  box(p,limestone,x,.17,.27,1.69,.22,.66);box(p,stone,x,2.84,.17,1.83,.222,.35);
  box(p,black,x,1.23,.219,.363,.127,.1);box(p,brass,x,1.26,.281,.352,.047,.033);
  ball(p,brass,x+.492,1.32,.29,.073);
 }
 function city(){
  for(let s of [-1,1]){
   let p=group(root,4.2*s,0,0);p.rotation.y=-s*pi/2;
   sheet(p,brick,0,4.78,0,25,9.6,7.5,6);
   flat(p,grime,0,1,.006,25,2);
   for(let y of [.63,4.148,9.37]){
    box(p,limestone,0,y,.097,25,.052,.202);
    flat(p,grime,0,y-.175,.009,25,.307).rotation.z=pi;
   }
   for(let x of [-9,-2.09,4.45,10.87]){
    let v=group(p,x,.915,.043);box(v,coal,0,0,.036,.58,.223,.056);
    for(let j=-5;j<=5;j++)box(v,iron,j*.046,0,.069,.014,.217,.016);
   }
 
   for(let i=0;i<3;i++){
    let z=6.3-i*6.3,id=i*2+(s<0?1:2);
    frame(s,z,id,[1.64,1.68,1.9,1.84,2.27,2.34][id-1]);
    door(p,s*z+s*2.48,id);
   }
   for(let i=-3;i<=3;i++){
    for(let j of [5.55,8.15]){
     let x=i*3.55-.2;
     box(p,coal,x,j,.055,1.47,1.891,.16);flat(p,rand()<.25?lit:dim,x,j,.143,1.28,1.7);
     box(p,iron,x,j,.179,.066,1.68,.078);box(p,paint,x,j,.178,1.298,.085,.088);
     box(p,limestone,x,j-.99,.136,1.62,.128,.346)
    }
   }
   for(let y of [.32,.46,4.23,9.48])box(p,y===.32?coal:stone,0,y,.05,25,y===.32?.64:.11,.123);
   for(let x of [-10.7,-4.1,2.19,8.49]){
    cyl(p,iron,x,4.8,.166,.09,.091,9.58);
    for(let y=.62;y<9.5;y+=1.91){cyl(p,iron,x,y,.166,.123,.119,.155);cyl(p,coal,x,y+.082,.166,.128,.128,.022)}
    let d=group(p,x,.153,.443);box(d,black,0,0,0,.59,.04,.44);
    for(let j=-3;j<=3;j++)box(d,iron,j*.083,.03,0,.034,.036,.442)
   }
   for(let j=-12;j<=12;j++){
    
    box(p,stone,j,.041,1.51,.989,.174,.206);
    box(p,slab,j,.087,1.55,.991,.089,.142);
    for(let k=0;k<4;k++){
     let leaf=flat(p,k%2?timber:limestone,j+rand()-.5,.014,1.69+rand()*.33,.021+rand()*.036,.061+rand()*.066);leaf.rotation.set(-pi/2,0,rand()*pi)
    }
 
    for(let u of [0,1])box(p,slab,j,.043,.38+.688*u,.987,.147+.012*rand(),.675);
   }
   
   flat(p,grime,0,.131,.43,25,.86).rotation.x=-pi/2;
   flat(p,grime,0,.012,1.788,25,.354).rotation.set(-pi/2,0,pi);
 
   for(let i=0;i<10;i++){let x=i*2.62-12;
    house(s*7,0,x,rand()*3+7.8,-s*pi/2)}
  }
  
  for(let x of [-2.22,3.27,8.78]){
   let h=12+rand()*3; cyl(root,timber,x,h*.5,-25,.44,.866,h,16);
   cyl(root,coal,x,h,-25,.53,.532,.186,16);cyl(root,stone,x,h-.39,-25,.49,.5,.16,16);
  }
  for(let i=-4;i<=4;i++){house(i*4.84,0,-19-rand()*3,5.65+rand()*3,0);house(i*4.84,0,17+rand()*3,4+rand()*3,pi)}
  for(let j of [-1,1]){
   let p=group(root,0,0,12.12*j);p.rotation.y=j>0?pi:0;
   for(let s of [-1,1]){
    box(p,stone,s*3,1.07,0,2.91,2.14,.41);sheet(p,brick,s*3,1.07,.214,2.91,2.11,.88,1.32);
    box(p,limestone,s*3,2.16,.035,3.05,.14,.502);
    box(p,stone,1.617*s,1.52,0,.53,3.04,.57);box(p,limestone,1.617*s,3,.031,.63,.14,.672);
    ball(p,iron,1.617*s,3.21,0,.166)
   }
   for(let i=-9;i<=9;i++){let x=i*.149,y=2.26-.32*x*x;
    cyl(p,iron,x,y/2,0,.025,.025,y);cyl(p,brass,x,y+.08,0,0,.057,.178,5)}
   for(let y of [.12,1.61])box(p,iron,0,y,0,3.15,.09,.1);
   if(j>0){box(p,paint,0,2.55,.12,3.72,.79,.22);sign(p,'KNOCKER-UP  •  STATION',0,2.55,.245,3.658,.735,'#152f2b')}
   const [word,x,y,z,w,h,color]=j>0?['CLOCK OUT',0,1.327,12.01,1.97,.513,'#552214']:['BELL  YARD',-2.86,1.566,-11.85,2.02,.456,'#19313a'];
   let m=group(scene,x,y,z);m.rotation.y=j>0?pi:0;
   box(m,timber,0,0,0,w,h,.071);sign(m,word,0,0,.037,w,h,color);
   for(let s of [-1,1])ball(m,brass,s*w*.439,.01,.037,.022);
   targets.push({kind:'sign',model:m,pos:m.position.clone(),size:v(w,h,.091)})
  }
 }
 const lit=unlit(0xffce8a,{map:curtainMap}),dim=standard(0x514e4c,{map:curtainMap,metalness:.27,roughness:.26});
 function house(x,y,z,h,rot){
  let p=group(root,x,y,z);p.rotation.y=rot;
  box(p,timber,0,h*.5,-2,4.84,h,4);sheet(p,brick,0,h*.5,.008,4.84,h,1.5,h*.625);
  let a=box(p,slate,0,h+.525,-.92,5,.18,2.61);a.rotation.x=.484;
  a=box(p,slate,0,h+.525,-3.08,5,.18,2.61);a.rotation.x=-.484;
  for(let u of [-1,1])for(let j=h-1.44;j>.9;j-=2.38){
   box(p,coal,u*1.11,j,.036,1.184,1.49,.144);
   box(p,rand()<.26?lit:dim,u*1.11,j,.133,1,1.32,.04);
   box(p,iron,u*1.11,j,.167,.064,1.32,.04);box(p,iron,u*1.11,j,.167,1,.065,.04)
  }
  let a1=rand()*1.62+1.2;box(p,timber,1.64,h+a1*.5,-1.63,.915,a1,.64);box(p,coal,1.64,h+a1,-1.63,1.004,.152,.77);
  for(let s of [-1,1])cyl(p,timber,s*.2+1.64,h+a1+.222,-1.63,.111,.166,.51);
  if(rot===0||rot===pi){let cloud=place(scene,new T.Sprite(new T.SpriteMaterial({map:halo('#a0a4aaff','#a0a4aab0','#85879100'),transparent:true,opacity:.45,depthWrite:false})),x,h+a1+1,z);clouds.push({cloud,x,y:h+a1+.8})}
 }
 city();


 function lamppost(x,z){
  let p=group(root),br=group(scene,x,3.14,z);
  for(let [a,b,y,h,m] of [[.19,.24,.21,.31,iron],[.13,.18,.51,.37,iron],[.052,.106,1.65,2.15,iron],[.19,.086,2.77,.17,iron],[.244,.18,2.87,.05,brass],[.07,.376,3.56,.231,iron],[.08,.1,3.712,.12,brass]])cyl(p,m,0,y,0,a,b,h,12);
  for(let y of [.37,.68,.79,2.47,2.64])cyl(p,brass,0,y,0,y<.71?.151:.092,y<.71?.151:.092,.044);
  ball(p,iron,0,3.83,0,.081);
  for(let i=0;i<6;i++){let u=Math.cos(i*pi/3),d=Math.sin(i*pi/3);line(p,iron,[.214*u,2.88,.214*d],[.343*u,3.46,.343*d],.022)}
  const pane=unlit(0xffe2aa);cyl(br,pane,0,.026,0,.326,.206,.565,6).rotation.y=pi/6;
  const glow=place(br,new T.Sprite(new T.SpriteMaterial({map:luminous,color:0xffd58b,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),0,0,0);
  glow.scale.set(3.4,3.4,1);
  const light=place(scene,new T.PointLight(0xffb35b,17,7.9,1.69),x,3.12,z);
  let q={kind:'lamp',pos:v(x,3.14,z),size:v(.8,1,.8),model:br,glow,pane,light};
  const pole=group(scene,x,0,z);bake(p,pole);
  let base={kind:'standard',pos:v(x,1.39,z),size:v(.234,2.52,.234),model:pole,glass:q,shade:contact(scene,x,.13,z,1,1)};
  blockers.push([x,z,.22,base]);lamps.push(q);targets.push(q,base);
 }
 lamppost(-2.75,5.14);lamppost(2.63,-2.9);lamppost(-2.63,-9.4);
 function prop(kind,x,z,y,w,h,r=0,rot=0){
  let m=place(scene,createProp(kind),x,y,z);m.rotation.y=rot;
  let q={model:m,kind,pos:v(x,y+h/2,z),size:v(w,h,w)};
  if(w)targets.push(q);
  if(r)blockers.push([x,z,r,q]);
  if(y<.2)q.shade=contact(scene,x,y,z,Math.max(.63,r*4),Math.max(.54,r*3.1));
  if(kind==='crate'){
   // A compact, tappable pile remains after the loose peas finish bouncing.
   const pile=group(root),model=group(scene,x,y,z);
   for(let i=0;i<74;i++){
    let a=i*2.4,r=.031*Math.sqrt(i);
    ball(pile,i%2?peasA:peasB,r*Math.cos(a),.021+Math.max(0,.077-r*.34),r*Math.sin(a),.028)
   }
   bake(pile,model);model.visible=false;
   q.spill={kind:'spill',model,pos:v(x,y+.08,z),size:v(.74,.21,.74)};
   q.spill.bounds=new T.Box3().setFromCenterAndSize(q.spill.pos,q.spill.size)
  }
  props.push(q);return q
 }
 for(let [x,z] of [[-3.39,4.79],[3.17,-5.25],[2.02,7.19],[2.045,-7.33],[-3.19,-8.62]]){
  prop('barrel',x,z,Math.abs(x)>2.59?.125:0,.73,.887,.377)
 }
 let rooster=prop('rooster',2.02,7.19,.865,.856,.788,0,-1.14);
 rooster.shade=contact(scene,2.02,0,7.19,.95,.65);
 props.find(q=>q.kind==='barrel'&&q.pos.z===rooster.pos.z).bird=rooster;
 prop('post',3.3,1.57,.129,.635,1.55,.285,-.83);
 prop('tree',3.15,-9.99,.122,1.78,3.64,.261);
 const peasA=standard(0x9ca54d),peasB=standard(0xb7b550);
 prop('crate',-2.24,7.97,.012,.69,.515,.31,.58);
 prop('crate',1.842,-8.4,.012,.69,.515,.31,-.46);
 for(let [x,z] of [[-3.39,8.4],[3.41,2.21],[-3.4,-4.06]])prop('milk',x,z,.137,.697,.474,0,-x*.37);
 for(let [x,z] of [[-3.83,2.16],[3.83,-4.1]]){
  box(root,stone,x,3.43,z,.69,.125,.63);prop('nest',x,z,3.48,.713,.426)
 }
 for(let i=0;i<4;i++){
  let m=place(scene,createProp('coin'),i%2?2.337:-2.28,.096,5.96-i*4.28);m.scale.setScalar(1.5);drops.push(m)
 }
 const cat=place(scene,createProp('cat'),2.723,.13,-9.61);cat.visible=false;
 function lineWash(z,height){
  let point=x=>[x,height+.048*x*x,z+x*.147];
  for(let i=-8;i<8;i++)line(root,timber,point(i*.515),point((i+1)*.515),.013);
  for(let i=-3;i<=3;i++){
   let x=i*.778,m=group(scene,...point(x));m.rotation.z=.095*x;m.rotation.y=-.143;
   let cloth=standard([0x968371,0x697487,0xbbb5a0,0x52453b,0x8c4435,0xccc6b5,0x636b71][i+3],{map:grit,side:T.DoubleSide});
   let w=.41+.21*rand(),h=.62+.33*rand();
   const pants=i===0||i===2;
   if(pants)h=.883;
   const fabric=mesh(m,makeFabric(w,h,pants),cloth),pegs=[];
   for(let s of [-1,1])pegs.push(box(m,timber,s*w*.41,.008,0,.032,.114,.064));
   let q={kind:'laundry',pos:v(x,height+.048*x*x-h/2,z+x*.147),size:v(w+.23,h+.16,.59),model:m,
    fabric,pegs,phase:i+3,original:fabric.geometry.attributes.position.array.slice()};
   targets.push(q);laundry.push(q)
  }
 }
 lineWash(-7.35,4.77);lineWash(1.28,4.95);
 // Merge static models by material. Armatures, interactive objects and lights remain separate.
 function bake(p,destination=scene){
  p.updateMatrixWorld(true);const batches=new Map();
  p.traverse(o=>{if(!o.isMesh)return;let m=o.material;if(!batches.has(m))batches.set(m,[]);batches.get(m).push(o)});
  for(const [m,objects] of batches){
   const positions=[],normals=[],uvs=[],indices=[];let nv=0;
   for(let o of objects){const g=o.geometry;g.applyMatrix4(o.matrixWorld);
    const a=g.attributes;positions.push(...a.position.array);normals.push(...a.normal.array);uvs.push(...a.uv.array);
    if(g.index)for(let i of g.index.array)indices.push(nv+i);else for(let i=0;i<a.position.count;i++)indices.push(nv+i);
    nv+=a.position.count;g.dispose()
   }
   let b=new T.BufferGeometry();for(let [k,ar,n] of [['position',positions,3],['normal',normals,3],['uv',uvs,2]])b.setAttribute(k,new T.Float32BufferAttribute(ar,n));
   b.setIndex(indices);mesh(destination,b,m)
  }p.removeFromParent()
 }
 bake(root);
 windows.sort((a,b)=>a.id-b.id);
 const bobby=createBobby();scene.add(bobby.root);bobby.root.visible=false;
 const bootShadow=contact(scene,0,0,0,1.51,1.15);
 for(let q of targets){
  q.bounds=new T.Box3().setFromCenterAndSize(q.pos,q.size);
  if(q.model)q.home={foot:q.model.position.clone(),angle:q.model.quaternion.clone(),center:q.pos.clone()};
  if(q.shade)q.shadowHome=q.shade.position.clone()
 }
 const cast=new T.Raycaster(),ray=cast.ray,test=v(),intersections=[];
 function aim(){
  ray.origin.copy(camera.position);camera.getWorldDirection(ray.direction);
  let best=null,dist=100;
  for(let target of targets){
   let q=target.gone?target.spill:target;
   if(!q||!ray.intersectBox(q.bounds,test))continue;
   let d=test.distanceTo(ray.origin);
   if(q.fabric){
    q.model.updateWorldMatrix(true,true);intersections.length=0;
    cast.intersectObject(q.model,true,intersections);
    if(!intersections.length)continue;
    d=intersections[0].distance
   }
   if(d<dist){dist=d;best=q}
  }
  if(!best){
   // Stop missed shots on brick, paving or the closed end of the yard.
   const d=ray.direction,o=ray.origin;
   let wall=(Math.sign(d.x)*3.92-o.x)/d.x,gate=(Math.sign(d.z)*11.86-o.z)/d.z;
   if(wall>0&&Math.abs(o.z+wall*d.z)<12&&o.y+d.y*wall<9.5)dist=wall;
   if(gate>0&&Math.abs(o.x+gate*d.x)<4&&o.y+d.y*gate<2.53)dist=Math.min(dist,gate);
   if(d.y<0){
    let floor=-o.y/d.y;
    if(Math.abs(o.x+floor*d.x)>2.48)floor=(.13-o.y)/d.y;
    if(floor>0&&Math.abs(o.z+floor*d.z)<12)dist=Math.min(dist,floor)
   }
  }
  return {q:best,dist,at:ray.at(Math.min(28,dist),v())}
 }
 function reset(){
  for(let q of targets){
   q.gone=q.broken=false;q.trigger=q.rewardTime=-100;q.hits=q.coins=0;q.mode='';q.thrown=false;
   if(q.model){
    q.model.visible=true;q.model.position.copy(q.home.foot);q.model.quaternion.copy(q.home.angle);
    q.pos.copy(q.home.center);q.bounds.setFromCenterAndSize(q.pos,q.size)
   }
   if(q.spill)q.spill.model.visible=false;
   if(q.shade){q.shade.visible=q.kind!=='rooster';q.shade.position.copy(q.shadowHome);q.shade.scale.setScalar(1);q.shade.rotation.set(-pi/2,0,0)}
   if(q.actor){q.actor.root.visible=false;q.lift.position.y=q.h;q.glass.visible=true}
   if(q.fabric){
    const geo=q.fabric.geometry,p=geo.attributes.position;
    p.array.set(q.original);p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    q.pegs.forEach(m=>m.visible=true)
   }
  }
  drops.forEach(m=>m.visible=true);cat.visible=false;bobby.root.visible=false
 }
 const night=new T.Color(0x889fb9),day=new T.Color(0xc1d9e7),dawnSun=new T.Color(0xffcea0),daySun=new T.Color(0xfff1da);
 function animate(g,dt){
  let t=g.t,daylight=T.MathUtils.smoothstep(g.min,246,402),power=1-T.MathUtils.smoothstep(g.min,363,390);
  sky.copy(night).lerp(day,daylight);scene.fog.color.copy(sky);
  scene.fog.density=g.day===3?.119-.061*daylight:.047-.02*daylight;
  hemi.intensity=1.48+daylight*.84;sun.intensity=.77+daylight*1.47;sun.color.copy(dawnSun).lerp(daySun,daylight);
  for(let [i,q] of lamps.entries()){
   let k=q.gone?0:power*(.983+.017*Math.sin(t*13+i));
   q.light.intensity=20*k;q.pane.color.setRGB(.21+.79*k,.236+.5*k,.27+.09*k);
   q.glow.material.opacity=.72*k;q.glow.position.copy(camera.position).sub(q.model.position).normalize().multiplyScalar(.42);
   lampDims.value.setComponent(i,k)
  }
  for(let [i,q] of windows.entries()){
   let age=t-q.trigger,warm=q.mode||i===1||i===4;
   let up=q.mode?Math.min(1,age*2.9,Math.max(0,(q.duration-age)*2.75)):0;
   if(g.riot)up=1;
   q.lift.position.y=q.h+T.MathUtils.smoothstep(up,0,1)*1.63;
   q.glass.visible=!q.broken;
   q.actor.root.visible=!!q.mode&&up>.32;
   if(q.actor.root.visible){q.actor.root.position.y=q.h-.19*(1-up);q.actor.update(t,q.mode,age,camera.position,1-up)}
   if(q.mode&&age>q.duration&&!g.riot)q.mode='';
   
   q.pane.emissive.setHex(warm?0xffbc72:0x242126).multiplyScalar((.29+.71*power)*(warm?1.42:.55));
   q.room.color.setHex(q.mode?0x70432c:0x251c1b)
  }
  for(let q of props)q.model.userData.animate?.(t,Math.max(0,1-(t-q.trigger)*.53));
  for(let m of drops){m.rotation.y=t*2+m.position.z;m.position.y=.068+Math.sin(t*3+m.position.z)*.044}
  cat.rotation.y=-.42;cat.position.y=.13*Math.max(0,1-(t-(g.catTime||0))*5);cat.userData.animate(t,cat.visible?1:0,t-(g.catTime||0));cat.position.z=-9.4+Math.min(3.7,(t-(g.catTime||0))*3.7);cat.position.x=2.62-Math.min(1.5,(t-(g.catTime||0))*2);
  for(let q of laundry)if(!q.gone)q.model.rotation.x=.155*Math.sin(t*1.77+q.phase);
  for(let [i,o] of clouds.entries()){let a=(t*.15+i*.81)%1;o.cloud.position.y=o.y+a*3.2;o.cloud.position.x=o.x-a*2.9;o.cloud.scale.setScalar(.66+a*2);o.cloud.material.opacity=.53*(1-a)}
  bootShadow.visible=bobby.root.visible;bootShadow.position.copy(bobby.root.position);bootShadow.position.y+=.017;
  return daylight
 }
 return {scene,camera,env,targets,windows,lamps,props,drops,cat,bobby,blockers,aim,reset,animate,contact}
}

