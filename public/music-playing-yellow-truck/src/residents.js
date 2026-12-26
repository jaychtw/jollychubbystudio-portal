/* Curbside cast. One batch per rigid section, with reusable geometry across
   visits. Local -Z faces the truck. Distances are in metres. */
(() => {
 'use strict';
 const T=THREE, PI=Math.PI, tau=PI*2, sin=Math.sin, cos=Math.cos, sides=[-1,1];
 const mat=new T.MeshStandardMaterial({vertexColors:true, roughness:.81});
 const plastic=new T.MeshStandardMaterial({vertexColors:true, roughness:.4, metalness:.08});
 const cache=new Map(), templates=new Map();
 const ink=0x211925, white=0xfff9ea, ocean=0x175ac7, blue=0x71ceff, steel=0x425362;
 const ball=new T.SphereGeometry(1,10,7), pebble=new T.SphereGeometry(1,7,4), box=new T.BoxGeometry();
 const origin=new T.Vector3(), v=new T.Vector3(), n=new T.Vector3(), color=new T.Color();
 const rot=new T.Quaternion(), euler=new T.Euler(), scale=new T.Vector3(), pos=new T.Vector3();
 const mx=new T.Matrix4(), nx=new T.Matrix3(), up=new T.Vector3(0,1,0);
 const simple=(tag,make)=>{if(!templates.has(tag))templates.set(tag,make());return templates.get(tag)};
 class Batch{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
  put(g,c,x,y,z,rx,ry,rz,ax=0,ay=0,az=0){
   const q=ax instanceof T.Quaternion ? ax : rot.setFromEuler(euler.set(ax,ay,az));
   mx.compose(pos.set(x,y,z),q,scale.set(rx,ry,rz)); nx.getNormalMatrix(mx);
   color.set(c);
   const offset=this.p.length/3,p=g.attributes.position,normal=g.attributes.normal;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mx);
    n.fromBufferAttribute(normal,i).applyMatrix3(nx).normalize();
    let ao=.915+.085*n.y;
    this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);
    this.c.push(color.r*ao,color.g*ao,color.b*ao);
   }
   for(const index of g.index.array)this.i.push(index+offset);
  }
  oval(c,x,y,z,rx,ry,rz,ax,ay,az){this.put(Math.max(rx,ry,rz)<.087?pebble:ball,c,x,y,z,rx,ry,rz,ax,ay,az)}
  bar(c,x,y,z,w,h,d,ax,ay,az){this.put(box,c,x,y,z,w,h,d,ax,ay,az)}
  rod(c,a,b,r,t=1,s=7){
   const g=simple('c'+s+':'+t,()=>new T.CylinderGeometry(t,1,1,s));
   origin.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   const h=origin.length(); if(h<1e-5)return;
   rot.setFromUnitVectors(up,origin.normalize());
   this.put(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,rot);
  }
  ring(c,x,y,z,r,thick,ax=0,ay=0,az=0){
   const g=simple('r'+thick+':'+r,()=>new T.TorusGeometry(r,thick,5,16));
   this.put(g,c,x,y,z,1,1,1,ax,ay,az);
  }
  mesh(material){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   g.setIndex(this.i);g.computeBoundingSphere();
   return new T.Mesh(g,material);
  }
 }
 function part(tag,make,material=mat){
  if(!cache.has(tag)){const b=new Batch();make(b);cache.set(tag,b.mesh(material))}
  return cache.get(tag).clone(false);
 }
 const smooth=(lo,hi,t)=>{let a=Math.max(0,Math.min(1,(t-lo)/(hi-lo)));return a*a*(3-2*a)};
 const child=(base,o,x,y,z)=>{o.position.set(x,y,z);base.add(o);return o};
 const shadow=(()=>{
  let data=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++)data[i*4+3]=Math.round(135*Math.pow(Math.max(0,1-((i%32-15.5)**2+(Math.floor(i/32)-15.5)**2)/256),1.35));
  const tex=new T.DataTexture(data,32,32);tex.needsUpdate=true;tex.magFilter=T.LinearFilter;
  const geo=new T.PlaneGeometry(1.26,1.58);geo.rotateX(-PI/2);
  return new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
 })();

 const shirts=[0x0eb4a9,0xef664c,0xffdb8e,0x5e79e3,0xfa7fa0,0xff5728],
       pants=[0x253d65,0x343763,0x4399ae,0x30304a,0x515274,0x4e668e],
       skins=[0xf2ab70,0xffbc95,0xf7b07c,0xeea16d,0xffc098,0xd78156];
 function resident(kind,seed=0){
  seed=Math.abs(seed|0)%6;
  const uncle=kind==='pink',gran=kind==='granny',lady=gran||(!uncle&&seed%3===1);
  const key=gran?'gran':uncle?'uncle':'res'+seed;
  const hair=gran?0xb9b5b8:lady?0x483038:0x262331, skin=gran?0xf2b491:uncle?0xe8955b:skins[seed];
  const shirt=uncle?white:gran?0xffcca3:shirts[seed], pantsCol=uncle?0x355378:gran?0x786251:pants[seed];
  const belt=uncle?.244:gran?.187:.171, shoulder=uncle?.254:gran?.196:.189;
  const root=new T.Group();
  root.scale.setScalar(gran?.884:uncle?1.036:.97+seed*.012);
  child(root,shadow.clone(),0,.014,0);
  const hip=child(root,new T.Group(),0,.798,0);
  const torso=child(hip,part(key+' body',b=>{
   // Layer the hems over rounded clothes to keep joints under fabric.
   b.oval(pantsCol,0,.005,0,belt*1.02,.143,belt*.864);
   b.oval(shirt,0,.237,uncle?-.034:0,shoulder*1.04,.338,uncle?.266:.151);
   b.oval(shirt,0,.452,.009,shoulder*1.07,.175,uncle?.194:.146);
   b.rod(shirt,[0,.02,0],[0,.263,0],belt*1.07,.94,13);
   b.oval(skin,0,.61,0,.091,.129,.083);
   b.oval(uncle?skin:gran?0xe86765:white,0,.573,-.039,.106,uncle?.086:.033,.101);
   if(uncle){
    b.oval(shirt,0,.207,-.113,.274,.26,.225);
    for(let s of sides)b.rod(white,[s*.168,.396,-.113],[s*.123,.581,-.072],.066);
    for(let s of sides)b.oval(0x7b96b0,s*.138,-.033,-.147,.028,.027,.012);
   }else if(gran){
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
     let a=(i+j*.5)*tau/7, x=.19*sin(a), z=.147*cos(a), y=.12+j*.148;
     b.oval(j===1?0xef5366:0xd84b59,x,y,z,.034,.037,.033);
     b.oval(0xffcf4d,x*1.145,y,z*1.17,.018,.018,.018);
    }
   }else{
    // Small printed sun motif, stripe and collar.
    b.oval(white,0,.363,-.146,.083,.083,.013);
    b.oval(0xffaa1c,0,.363,-.156,.059,.059,.011);
    if(seed%2===0)b.rod(white,[0,.087,0],[0,.12,0],belt*1.075,.995,13);
   }
  }),0,0,0);
  const head=child(torso,part(key+' head',b=>{
   b.oval(skin,0,.055,0,.195,.225,.185);
   b.oval(skin,0,-.009,-.035,.188,.152,.161);
   const ear=uncle?.046:.039;
   for(const s of sides){
    b.oval(skin,.184*s,.006,0,ear,.058,ear);
    b.oval(0xcd7959,.199*s,.008,-.024,.021,.031,.02);
    b.oval(0xe6775e,.116*s,-.025,-.157,.04,.02,.014,0,-s*.55);
    const eye=s*.074;
    b.oval(white,eye,.026,-.172,.038,.045,.023);
    b.oval(ink,eye-.004,.028,-.188,.022,.032,.014);
    b.oval(white,eye-.009,.041,-.201,.008,.009,.005);
    b.oval(gran?steel:hair,eye,.086,-.176,.05,.014,.015,0,-s*.27,s*.19);
    if(gran){
     b.ring(0x623e30,eye,.022,-.203,.058,.007);
     b.rod(0x623e30,[s*.13,.025,-.193],[s*.193,.028,-.015],.006);
    }
   }
   if(gran)b.rod(0x623e30,[-.021,.019,-.202],[.021,.019,-.202],.006);
   b.oval(0xf6a468,0,-.01,-.196,.026,.023,.026);
   b.oval(0x5c1b26,0,-.076,-.18,.068,.039,.023);
   b.oval(white,0,-.063,-.199,.059,.012,.007);
   b.oval(0xff8384,0,-.094,-.195,.036,.012,.007);
   if(uncle)for(const s of sides)b.oval(hair,s*.036,-.045,-.194,.045,.014,.013,0,0,-s*.23);
   b.oval(hair,0,.124,.052,.207,.202,.166);
   for(let s of sides)b.oval(hair,s*.175,.093,.006,.035,.087,.077);
   if(uncle){
    b.oval(skin,0,.187,-.035,.162,.11,.15);
    for(let s of sides)b.oval(hair,s*.144,.181,-.02,.059,.09,.098);
   }else{
    for(let i=-2;i<=2;i++)b.oval(hair,.065*i,.201-.016*Math.abs(i),-.101,.08,.073,.078,.04,.26,i*.18);
    if(lady){
     b.oval(hair,0,.302,.157,.115,.114,.118);
     b.ring(gran?0x717380:0xff8a55,0,.249,.144,.088,.014,PI/2);
     if(!gran)b.oval(hair,0,.1,.23,.107,.218,.085,-.32);
    }else{
     b.oval(hair,.019,.277,-.024,.169,.068,.148,-.24,0,.22);
    }
   }
  }),0,.753,-.038);
  if(!uncle&&!lady&&seed%3===0){
    root.userData.cap=child(head,part('summer cap',b=>{
     b.oval(0xe95536,0,.063,.027,.228,.13,.221);
     b.oval(0xffbe48,0,.016,-.166,.207,.023,.176);
     b.oval(white,0,.082,-.183,.049,.046,.011);
    }),0,.23,0);
  }
  const limbs=[];
  let hand;
  for(const s of sides){
   const arm=child(torso,part(key+' sleeve',b=>{
    b.oval(uncle?skin:shirt,0,-.046,0,.091,.128,.095);
    b.rod(skin,[0,-.078,0],[0,-.274,0],uncle?.083:.064,.84);
    if(!uncle)b.rod(shirt,[0,-.025,0],[0,-.18,0],.089,.92);
    b.oval(skin,0,-.266,0,.061,.069,.06);
   }),s*shoulder,.47,0);
   const elbow=child(arm,part(key+' wrist'+s,b=>{
    b.rod(skin,[0,0,0],[0,-.249,0],uncle?.068:.059,.79);
    b.oval(skin,0,-.263,0,.069,.085,.07);
    b.oval(skin,-s*.034,-.251,-.049,.038,.046,.039);
    for(let i=0;i<3;i++)b.oval(skin,s*.032,-.286,.033*(i-1),.034,.047,.024);
   }),0,-.267,0);
   if(s===1)hand=child(elbow,new T.Object3D(),.011,-.282,-.036);
   const thigh=child(hip,part(key+' thigh',b=>{
    b.rod(pantsCol,[0,.015,0],[0,-.335,0],uncle?.122:.1,.85);
    b.rod(gran?pantsCol:skin,[0,-.288,0],[0,-.373,0],.076,.84);
    b.oval(gran?pantsCol:skin,0,-.36,0,.071,.073,.073);
   }),s*belt*.555,.017,0);
   const shin=child(thigh,part(key+' shin',b=>{
    b.rod(skin,[0,0,0],[0,-.35,0],uncle?.073:.063,.74);
    if(gran){
     b.rod(pantsCol,[0,.012,0],[0,-.252,0],.084,.84);
     b.rod(0x9d8272,[0,-.252,0],[0,-.293,0],.084);
    }
   }),0,-.36,0);
   const foot=child(shin,part(key+' shoe',b=>{
    b.oval(ocean,0,-.062,-.063,.094,.026,.157);
    b.oval(white,0,-.05,-.063,.095,.019,.155);
    b.oval(skin,0,-.012,-.049,.075,.045,.133);
    for(const side of sides){
     b.rod(ocean,[0,.024,-.137],[side*.08,-.037,-.039],.018);
     b.rod(blue,[0,.035,-.137],[side*.082,-.025,-.042],.008);
    }
   }),0,-.349,0);
   limbs.push({s,arm,elbow,thigh,shin,foot});
  }
  root.userData.hand=hand;
  root.userData.update=function(time,progress){
   const p=Math.max(0,Math.min(1,progress));
   const wind=smooth(.39,.545,p), launch=smooth(.54,.711,p), follow=smooth(.696,.88,p);
   const stride=1-.81*smooth(.395,.54,p)+.81*smooth(.695,.843,p);
   const beat=p*(uncle?6.3:gran?5.4:4.2)*tau+seed*.8;
   const bounce=Math.abs(sin(beat))*stride;
   const swing=sin(beat)*stride;
   let support=0;
   torso.rotation.set(-.17+.4*(wind-launch)-.38*(launch-follow)+.04*bounce,.165*swing-.57*(wind-launch)+.49*(launch-follow),.071*swing);
   head.rotation.set(.175+.074*cos(beat*2)-.1*(wind-launch),-.58*torso.rotation.y,-.054*swing);
   for(const {s,arm,elbow,thigh,shin,foot} of limbs){
    thigh.rotation.x=.22+s*swing*(uncle?.49:.72);
    shin.rotation.x=-.22-(.43+s*.6*cos(beat))*stride-.57*(wind-launch);
    support=Math.max(support,.36*cos(thigh.rotation.x)+.349*cos(thigh.rotation.x+shin.rotation.x));
    foot.rotation.x=-.63*(shin.rotation.x+thigh.rotation.x)-.11;
    if(s===1){
     // Keep the knot clear of the body, draw it back over the shoulder,
     // release above eye level and recover into a running arm swing.

     arm.rotation.set(-.27-.17*swing-1.48*wind-2.096*launch-2.97*follow,0,1.2-.38*wind-.58*follow,'XZY');
     elbow.rotation.set(-1.47+.49*wind+.883*launch+.99*follow,0,.06);
    }else{
     arm.rotation.set(-.16+.88*swing+1.25*(wind-launch)-.7*(launch-follow),0,-.26);
     elbow.rotation.x=1.02+.2*cos(beat);
    }
   }
   hip.position.y=.067+support+.066*bounce*bounce+.086*(launch-follow);
  };
  root.userData.update(0,0);
  return root;
 }
 function bag(kind='bag'){
  const special=kind==='stink', bulky=kind==='pink';
  const item=part('cargo'+kind,b=>{
   if(kind==='fan'){
    const teal=0x37bfbb, metal=0xd2efe2;
    b.rod(steel,[0,-.46,0],[0,-.83,0],.041,1.3);
    b.oval(teal,0,-.816,0,.274,.067,.163);
    b.oval(steel,0,-.85,0,.272,.043,.162);
    b.oval(teal,0,-.339,.095,.146,.134,.126);
    for(let i=0;i<4;i++){
     const a=PI/2*i;
     b.oval(teal,.136*sin(a),-.344+.136*cos(a),0,.096,.15,.041,.25,0,-a);
    }
    b.ring(steel,0,-.344,0,.321,.023);
    b.ring(metal,0,-.344,-.026,.317,.012);
    b.ring(steel,0,-.344,-.078,.176,.008);
    for(let i=0;i<12;i++){
     const x=.307*sin(i*tau/12),y=-.344+.307*cos(i*tau/12);
     b.rod(metal,[0,-.344,-.105],[x,y,-.036],.007);
    }
    b.oval(steel,0,-.344,-.093,.097,.097,.035);
    b.oval(0xf6bb66,0,-.344,-.124,.067,.067,.017);
    return;
   }
   if(kind==='can'){
    b.rod(0xc8d7e3,[0,-.506,0],[0,-.095,0],.133,.992,13);
    b.rod(0xe95c2a,[0,-.438,0],[0,-.161,0],.135,1,13);
    b.rod(steel,[0,-.523,0],[0,-.506,0],.136,1,13);
    b.rod(0x91a5bb,[0,-.094,0],[0,-.043,0],.128,.515,13);
    b.rod(0xf45541,[0,-.047,0],[0,0,0],.058);
    b.bar(white,0,-.305,-.134,.138,.138,.012,0,0,.785);
    b.bar(ink,0,-.285,-.143,.028,.071,.012);
    b.bar(ink,0,-.359,-.143,.026,.024,.012);
    return;
   }
   const bagCol=bulky?0xff629e:special?0x79d232:kind==='granny'?0xb294f7:0x259eed;
   const rim=bulky?0xffb5ce:special?0xd1ff43:kind==='granny'?0xded4ff:0x8cdcff;
   // Soft creases gathered at the neck, with a slack, lumpy base.
   const g=simple('sack',()=>{
    const geom=new T.SphereGeometry(1,24,12),p=geom.attributes.position;
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),angle=Math.atan2(z,x);
     const radius=(1-.37*y)*(1+(.077+.05*y)*sin(7*angle+.6*y)+.04*cos(4*angle));
     p.setXYZ(i,x*radius+.082*(1-y*y),y+.053*x*(1-y*y),z*radius);
    }
    geom.computeVertexNormals();
    return geom;
   });
   b.put(g,bagCol,0,-.343,0,.273,.323,.261);
   b.oval(rim,0,-.042,0,.071,.048,.075);
   for(const side of sides)b.oval(bagCol,.047*side,.003,0,.048,.086,.046,.19,0,-.78*side);
   if(special){
    for(const s of sides){
     const x=s*.232;
     b.oval(0x487c0f,x,-.541,0,.073,.136,.066);
     b.oval(0xceff33,x,-.771,0,.038,.064,.038);
     let a=[s*.24,-.22,0];
     for(let i=1;i<11;i++){
      const q=[s*(.248+.033*sin(i*.937)),-.22+.054*i,0];
      b.rod(0xbfff3b,a,q,.022,i===10?.3:1);
      a=q;
     }
    }
   }
  },plastic);
  if(bulky)item.scale.setScalar(1.55);
  return item;
 }
 window.buildResident=resident;
 window.buildBag=bag;
})();
