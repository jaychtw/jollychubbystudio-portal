// Little Orchard • articulated, vertex-painted characters. All pieces are built
// in local space and packed by joint, including the silhouette ink.
(() => {
'use strict';
const T = THREE, pi = Math.PI, tau = 2*pi, V = (x,y,z) => new T.Vector3(x,y,z);
const brown = 0x502f32, ink = 0x342538, cream = 0xfff1cc, white = 0xfffcf1,
      gold = 0xffbc3b, pink = 0xff8282, leaf = 0x56a75b, sea = 0x2e6969;
const colors = {
 // coat, shadow fur, paw, shirt, trim, leather, ear, muzzle
 panda:   [0xee7328,0xa5371c,0x4c302c,0x379ada,0xfbc744,0x724532,0x693738,0xffedd1],
 bunny:   [0xfff7e9,0xe6af9d,0xffefe7,0xe54779,0xffbb4b,0xa54852,0xff969e,0xfff9e9],
 shiba:   [0xf59736,0xb74c1e,0xffe5aa,0x24a785,0xf85f41,0x764723,0xe46339,0xffefc9],
 raccoon: [0x92858a,0x403343,0x403243,0x965bcd,0x78d8b8,0x514379,0x613941,0xffefde],
 cat:     [0x8487af,0x363458,0xfff5e4,0xffaf33,0x52c5c3,0xab582d,0xfc9097,0xfff3e2]
};
const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
function joint(parent,x=0,y=0,z=0) {
 const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
const primitives=new Map();
function template(key,build) {
 if(!primitives.has(key)) primitives.set(key,build());
 return primitives.get(key);
}
function part(parent,draw,clean=false,basic=false) {
 const pos=[],norm=[],col=[],index=[];
 const vc=new T.Color(), outline=new T.Color(ink);
 function add(geo,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,line=0) {
  const scale=V(sx,sy,sz), q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')), u=new T.Vector3(), n=new T.Vector3();
  const v=geo.attributes.position, a=geo.attributes.normal, id=geo.index?.array;
  const first=pos.length/3;
  vc.set(c);
  for(let i=0;i<v.count;i++) {
   u.fromBufferAttribute(v,i).multiply(scale).applyQuaternion(q);
   n.fromBufferAttribute(a,i); n.set(n.x/sx,n.y/sy,n.z/sz).normalize().applyQuaternion(q);
   pos.push(u.x+x,u.y+y,u.z+z); norm.push(n.x,n.y,n.z);
   const shade=1+Math.min(0,n.y)*.21;
   col.push(vc.r*shade,vc.g*shade,vc.b*shade);
  }
  const count=id?id.length:v.count;
  for(let i=0;i<count;i++) index.push(first+(id?id[i]:i));
  if(line) {
   for(let i=0;i<v.count;i++) {
    const j=3*(first+i);
    for(let k=j;k<j+3;k++){ pos.push(pos[k]+norm[k]*line); norm.push(-norm[k]); }
    col.push(outline.r,outline.g,outline.b);
   }
   for(let i=count-1;i>=0;i--) index.push(first+v.count+(id?id[i]:i));
  }
 }
 function ball(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,line=0,res=10) {
  if(Math.max(w,h,d)<.065) res=7; else if(Math.max(w,h,d)<.115) res=9;
  add(template('o'+res,()=>new T.SphereGeometry(1,res,Math.max(5,Math.round(.60*res)))),c,x,y,z,w,h,d,rx,ry,rz,line);
 }
 // Squared-off spheres for bags, soles, padded handles and buckles.
 function soft(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,line=0) {
  const g=template('pad',()=>{
   const b=new T.BoxGeometry(2,2,2,3,3,3), p=b.attributes.position, n=b.attributes.normal;
   for(let i=0;i<p.count;i++) {
    const v=V(p.getX(i),p.getY(i),p.getZ(i)).multiplyScalar(1.86).clampScalar(-1,1), a=v.clone().clampScalar(-.63,.63), dir=v.sub(a).normalize();
    n.setXYZ(i,dir.x,dir.y,dir.z);
    a.addScaledVector(dir,.37); p.setXYZ(i,a.x,a.y,a.z);
   }
   return b;
  });
  add(g,c,x,y,z,w,h,d,rx,ry,rz,line);
 }
 function disc(c,x,y,z,r,len,rx=pi/2,ry=0,rz=0,line=0,r2=r) {
  add(template('c'+(r2/r),()=>new T.CylinderGeometry(r2/r,1,1,16)),c,x,y,z,r,len,r,rx,ry,rz,line);
 }
 function path(c,r,coords,line=0,seg=6) {
  const curve=new T.CatmullRomCurve3(coords.map(p=>V(...p)));
  add(new T.TubeGeometry(curve,seg,r,6,false),c,0,0,0,1,1,1,0,0,0,line);
 }
 function grid(c,cols,rows,fn,rev=false,line=0) {
  const p=[], ix=[], stride=cols+1;
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
   p.push(...fn(i/cols,j/rows));
   if(i<cols&&j<rows){
    const a=j*stride+i, b=a+1, d=a+stride, e=d+1;
    if(rev) ix.push(a,d,b,b,d,e); else ix.push(a,b,d,b,e,d);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3)); geo.setIndex(ix); geo.computeVertexNormals();
  // Smooth the longitudinal seam of closed rings, especially across the crown.
  const normals=geo.attributes.normal, left=new T.Vector3(),right=new T.Vector3();
  for(let j=0;j<=rows;j++){
   const a=j*stride,b=a+cols;
   if(left.fromArray(p,3*a).distanceToSquared(right.fromArray(p,3*b))>1e-12)continue;
   left.fromBufferAttribute(normals,a).add(right.fromBufferAttribute(normals,b)).normalize();
   normals.setXYZ(a,left.x,left.y,left.z);normals.setXYZ(b,left.x,left.y,left.z);
  }
  add(geo,c,0,0,0,1,1,1,0,0,0,line);
 }
 draw({add,ball,soft,path,disc,grid});
 const g=new T.BufferGeometry();
 for(const [name,arr] of [['position',pos],['normal',norm],['color',col]]) g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
 g.setIndex(index);
 const mesh=new T.Mesh(g,new (basic ? T.MeshBasicMaterial : T.MeshLambertMaterial)({vertexColors:true}));
 mesh.castShadow=!clean; mesh.receiveShadow=false; mesh.userData.clean=clean;
 parent.add(mesh);return mesh;
}

window.makeAnimal=function(kind='panda') {
 const panda=kind==='panda', bunny=kind==='bunny', rac=kind==='raccoon', dog=kind==='shiba', cat=kind==='cat';
 const [fur,shade,paw,shirt,trim,leather,inside,milk]=colors[kind];
 const root=new T.Group(), body=joint(root,0,.72,0), head=joint(body,0,.682,-.015),
   ears=joint(head,0,.29,0), eyes=joint(head,0,-.024,0), tail=joint(body,0,-.278,.192),
   aim=joint(body,0,.083,-.108), gun=joint(aim,.431,.084,-.51), muzzle=joint(gun,0,0,-.49);
 const legs=[-1,1].map(s=>joint(body,.15*s,-.287,.003));
 const sides=[-1,1], H=.469, W=bunny ? .512 : .568, D=.492;
 const fullness=y=>Math.sqrt(Math.max(0,1-(y/H)**2));
 const width=y=>W*fullness(y)*(1-.089*y/H+.044*Math.exp(-(((y+.092)/.124)**2)));
 const face=(x,y,d)=>-D*fullness(y)*Math.sqrt(Math.max(.001,1-(x/width(y))**2))-d;
 part(head,({ball,grid,path,soft,disc})=>{
  grid(fur,36,22,(u,v)=>{
   const y=H*Math.sin((v-.5)*pi),a=u*tau;
   return [width(y)*Math.sin(a),y,D*fullness(y)*Math.cos(a)];
  },false,.009);
  function patch(c,x0,y0,w,h,d,tilt=0,bend=0) {
   grid(c,14,3,(u,v)=>{
    const a=u*tau,l=v*Math.cos(a),x=x0+w*l,y=y0+h*v*Math.sin(a)+l*tilt+bend*l*l;
    return [x,y,face(x,y,d)];
   });
  }
  if(!bunny){
   // The cheek bib rolls around the jaw so the cream profile reads from behind.
   grid(milk,38,10,(u,v)=>{
    const a=(u-.5)*3.87, b=Math.abs(a);
    const top=-.048-.084*Math.exp(-(((b-.43)/.27)**2))+.09*Math.exp(-(((b-1.22)/.35)**2))-.035*b;
    const y=H*Math.sin(-pi*.5+v*(pi*.5+Math.asin(top/H)));
    return [(width(y)+.007)*Math.sin(a),y-.009*(1-v),-(D*fullness(y)+.007)*Math.cos(a)];
   },true);
  }
  if(cat) {
   for(let i=-1;i<=1;i++) patch(shade,i*.107,.264+Math.abs(i)*.029,.034,.108,.004,i*.024);
   grid(milk,10,6,(u,v)=>{
    const y=-.146+v*.262,x=(2*u-1)*(.018+.166*(1-v)**1.7);
    return [x,y,face(x,y,.008)];
   },true);
  }
  if(rac) patch(shade,0,.015,.2,.069,.01,0,-.024);
  for(const s of sides){
   if(panda||rac) {
    patch(shade,s*.228,-.037,rac?.214:.152,rac?.132:.142,.011,-s*.053,.016);
    patch(milk,s*.21,.145,rac?.109:.09,.038,.008,-s*.002,-.008);
   }
   if(dog) patch(milk,s*.215,.12,.061,.036,.008,-s*.003);
   if(bunny||cat) patch(shade,s*.205,.117,.044,.013,.008,s*.008,-.008);
   patch(bunny?0xffa3a1:0xff9894,s*.336,-.132,.087,.039,.017,s*.022);
   for(let j=-1;j<=1;j++) patch(0xe36c68,s*.336+.029*j,-.13+.006*s*j,.0045,.018,.022,.007);
   if(cat) for(let j=0;j<2;j++){
    const y=-.17+j*.055;
    path(shade,.006,[[s*.36,y,face(.36,y,.022)],[s*.478,y+.006,face(.478,y,.026)],[s*.634,y+j*.047-.021,-.168]],0,4);
   }
   if(panda || cat || rac){
    ball(fur,s*(W-.065),-.115,-.023,.136,.061,.161,.02,0,-s*.27,.006);
    ball(fur,s*(W-.104),-.189,-.006,.129,.067,.137,0,0,-s*.31,.006);
   }
   // Sculpted split muzzle.
   ball(milk,s*.064,-.146,-.455,.106,.084,.077,0,-s*.10,0,0,14);
  }
  if(panda) {
   // Pilot's strap, buckle and two enameled lenses on the forehead.
   const strapY=a=>.194-.12*Math.cos(a);
   const band=(c,offset,h,d)=>{
    grid(c,36,2,(u,v)=>{
     const a=tau*u,y=strapY(a)+offset+h*(v-.5);
     return [(width(y)+d)*Math.sin(a),y,(D*fullness(y)+d)*Math.cos(a)];
    });
   };
   band(ink,0,.103,.008);band(0x613b2a,0,.083,.013);
   band(0xad7049,.028,.008,.016);
   soft(brown,0,.074,.51,.089,.063,.013,0,0,0,.005);
   soft(gold,0,.074,.526,.079,.053,.012);
   soft(leather,0,.074,.539,.06,.035,.008);
   soft(gold,-.046,.074,.547,.036,.007,.006);
   path(brown,.029,[[-.102,.348,-.31],[0,.364,-.341],[.102,.348,-.31]]);
   for(const s of sides) {
    const x=s*.175,y=.333,z=-.32,rx=-pi/2+.715,ry=-s*.34;
    const lens=(c,r,l,o,line=0)=>{
     disc(c,x+s*.24*o,y+.65*o,z-.717*o,r,l,rx,ry,0,line);
    };
    lens(brown,.162,.107,0,.008);lens(gold,.15,.036,.055);
    lens(ink,.125,.02,.077);lens(0x3685a8,.11,.016,.091);
    ball(0x64cfe8,x+s*.025,.395,-.392,.099,.098,.022,.715,ry,0,0,16);
    const glass=new T.Euler(.715,ry,0,'YXZ');
    for(const [i,j,w,h] of [[-.03,.04,.028,.018],[.006,.024,.01,.009]]) {
     const v=V(i,j,-.019).applyEuler(glass);
     ball(white,x+s*.025+v.x,.395+v.y,-.392+v.z,w,h,.006,.715,ry,-.4);
    }
    soft(0xd67c39,s*.548,.141,-.06,.025,.06,.072,.145,0,s*.31,.005);
    disc(gold,s*.57,.158,-.06,.026,.014,0,0,pi/2);
   }
  }
  if(bunny) {
   grid(0xe54570,38,3,(u,v)=>{
    const a=tau*u,y=.185-.048*Math.cos(a)+.088*(v-.5);
    return [(width(y)+.012)*Math.sin(a),y,(D*fullness(y)+.012)*Math.cos(a)];
   });
   for(const s of sides) ball(0xf45081,-.455+s*.079,.26,-.206,.116,.09,.071,0,.67,s*.37,.006);
   ball(gold,-.45,.256,-.273,.052);
  }
  if(rac||cat||dog){
   for(const s of sides) ball(fur,s*.042,.452,.005,.051,.11,.064,.22,0,s*-.76,.005);
  }
  if(rac){
   ball(shirt,0,.407,-.035,.345,.127,.333,.08,0,.065,.009,16);
   ball(trim,0,.534,-.013,.058,.021,.058);
   ball(0x593589,0,.341,-.325,.308,.023,.151,.22,0,0,.006,16);
   ball(gold,0,.42,-.359,.039,.038,.014,.23);
  }
  if(cat) {
   for(let i=0;i<5;i++) ball(0xfff3da,.334+Math.cos(tau*i/5)*.06,.261+Math.sin(tau*i/5)*.06,-.296,.04,.043,.034);
   ball(gold,.334,.261,-.332,.047);
  }
 });
 // Leave eyes and mouth visible through even the juiciest splashes.
 part(eyes,({ball})=>{
  for(const s of sides) {
   const x=.208*s,z=face(x,-.024,-.005),ry=-s*.349;
   const iris=(c,dx,y,d,w,h,depth,rz=0)=>ball(c,x+dx+s*.318*d,y,z-d+s*.34*dx,w,h,depth,0,ry,rz,0,14);
   iris(ink,0,0,.018,.082,.103,.029);
   iris(cat?0x347f80:0x894628,0,-.018,.035,.065,.077,.021);
   iris(0x291c2d,0,.009,.044,.058,.074,.017);
   iris(white,-.021,.042,.06,.026,.027,.008);
   iris(0xffe4a4,.016,-.055,.055,.012,.01,.004);
   if(bunny||cat) iris(ink,s*.069,.049,.021,.039,.011,.01,s*.53);
  }
 },true,true);
 const happy=part(head,({path})=>{
  for(const s of sides){
   const arch=[];
   for(let i=-2;i<=2;i++){
    const x=s*.208+i*.034,y=-.014-.013*i*i;
    arch.push([x,y,face(x,y,.034)]);
   }
   path(ink,.018,arch,0,10);
  }
 },true,true);
 part(head,({ball,path})=>{
  ball(ink,0,-.192,-.517,.063,.062,.012);
  ball(0xff8280,0,-.222,-.526,.043,.024,.01);
  for(const s of sides){
   ball(milk,s*.05,-.152,-.527,.054,.042,.009);
   path(ink,.007,[[0,-.144,-.54],[s*.014,-.176,-.54],[s*.054,-.19,-.537],[s*.091,-.168,-.529]],0,7);
  }
  ball(bunny||cat?0xb45156:ink,0,-.121,-.536,.049,.031,.024,0,0,0,0,12);
  ball(0xffefdb,-.013,-.111,-.559,.012,.005,.004);
 },true,true);
 part(ears,({ball,grid})=>{
  for(const s of sides) {
   if(bunny) {
    const a=-s*(s===1?.26:.163);
    ball(fur,s*.226,.28,.002,.127,.44,.093,.04,0,a,.008,16);
    ball(inside,s*.228,.302,-.048,.074,.349,.056,.04,0,a,0,16);
    ball(0xffc4ba,s*.226,.294,-.099,.028,.197,.018,.04,0,a);
   } else {
    // Rounded triangular ears with a raised border and inset fur.
    const r=rac?.155:panda?.202:.173, h=rac?.294:panda?.36:.39;
    const ear=(c,scale,depth,off,line)=>{
     grid(c,14,8,(u,v)=>{
      const a=tau*u,t=.5-.5*Math.cos(pi*v),rr=Math.sqrt(1-(t*2-1)**2)*(1.16-.71*t);
      return [s*(.355+.108*t)+Math.cos(a)*r*scale*rr, h*((t-.5)*scale+.49)-.083,off+depth*rr*Math.sin(a)+.034*t];
     },true,line);
    };
    ear(panda?cream:fur,1,.108,0,.009);
    ear(panda?0x874631:shade,.825,.077,.044,.003);
    ear(inside,.743,.066,-.063,0);
    if(!rac) ear(panda?0x99605a:0xffab8e,.547,.043,-.089,0);
    for(let j=0;j<3;j++) ball(panda?cream:milk,s*(.354+.038*j),.012-.01*j,-.108,.027,.053,.023,0,0,s*(.21-.27*j));
   }
  }
 });
 const denim=0x344163;
 part(body,({ball,soft,path,disc})=>{
  ball(denim,0,-.214,.006,.304,.181,.259,0,0,0,.008,16);
  ball(shirt,0,-.001,.003,.335,.294,.275,0,0,0,.009,16);
  ball(leather,0,-.153,.003,.336,.071,.284,0,0,0,.006,16);
  soft(gold,0,-.154,-.274,.083,.048,.021);
  soft(0x925134,0,-.154,-.294,.057,.028,.014);
  for(const s of sides) {
   path(leather,.044,[[.211*s,-.131,-.184],[.188*s,.146,-.211],[.19*s,.232,.001],[.197*s,.183,.28],[.18*s,-.11,.29]],.004,10);
   soft(gold,.183*s,.051,-.234,.056,.051,.015,.1,-s*.45);
   soft(leather,.183*s,.052,-.248,.034,.027,.012,.1,-s*.45);
   soft(0xa76335,.309*s,-.154,.044,.061,.097,.091,0,0,0,.006);
   soft(0xd1924e,.342*s,-.118,.045,.04,.041,.088);
   ball(gold,.381*s,-.123,.047,.012,.021,.021);
  }
  ball(trim,0,.196,-.005,.333,.096,.281,0,0,0,.006,16);
  ball(trim,-.058,.118,-.256,.102,.11,.024,.055,.081,.497);
  if(panda) {
   // Little canvas foraging pack, round leaf badge and stitched pockets.
   const khaki=0xbebe57, olive=0x69773b, seam=0x625334;
   path(leather,.021,[[-.083,.178,.33],[-.062,.25,.33],[.074,.25,.33],[.093,.17,.33]]);
   soft(olive,0,-.007,.32,.269,.253,.152,0,0,0,.009);
   soft(khaki,0,-.015,.342,.255,.239,.147);
   soft(seam,0,.095,.412,.279,.132,.102,0,0,0,.005);
   soft(0xdfd678,0,.099,.42,.275,.13,.104);
   soft(0x879a4c,0,-.126,.454,.191,.101,.065,0,0,0,.006);
   soft(0xc2be64,0,-.104,.491,.19,.05,.042);
   for(const s of sides){
    soft(leather,.182*s,.044,.523,.028,.094,.018,0,0,0,.003);
    soft(gold,.182*s,.035,.541,.037,.031,.007);
    soft(olive,.182*s,.035,.548,.025,.019,.005);
    for(let j=0;j<3;j++) soft(cream,.182*s,.087+.021*j,.003+.538,.007,.006,.002);
   }
   disc(olive,0,.112,.523,.1,.018);disc(cream,0,.112,.534,.088,.017);
   ball(leaf,.022,.127,.545,.032,.064,.013,0,0,-.72);
   ball(0x98ca44,-.032,.116,.546,.019,.041,.011,0,0,.81);
   path(olive,.006,[[-.018,.057,.556],[.001,.105,.557],[.041,.15,.556]],0,4);
   soft(leather,0,-.12,.535,.028,.053,.009);
   ball(gold,0,-.146,.547,.013);
   ball(0xff5a39,.245,-.047,.366,.081,.088,.073,0,0,0,.004);
   for(const s of sides) ball(leaf,.245+.035*s,.038,.369,.026,.054,.018,.22,0,-s*1.055);
   soft(olive,.244,-.17,.374,.084,.078,.082,0,0,0,.005);
   soft(khaki,.244,-.103,.372,.091,.028,.088);
  } else {
   soft(leather,0,-.019,.308,.221,.196,.103,0,0,0,.008);
   soft(trim,0,.047,.355,.223,.113,.076);
   for(let i=0;i<4;i++) ball(cream,.05*Math.sin((i-1.5)*.68),.061+.05*Math.cos((i-1.5)*.68),.432,.017,.022,.01,0,0,-(i-1.5)*.58);
   ball(cream,0,.045,.432,.043,.036,.009);
   soft(gold,0,-.069,.429,.039,.033,.01);
  }
 });
 legs.forEach((leg,i)=>part(leg,({ball,soft})=>{
  ball(paw,0,-.17,.014,.103,.185,.104,0,0,0,.007);
  ball(denim,0,-.063,0,.147,.13,.129,0,0,0,.007);
  ball(trim,0,-.13,.001,.142,.041,.127);
  ball(leather,0,-.329,-.042,.138,.098,.181,0,0,0,.006,12);
  ball(shirt,0,-.317,-.061,.135,.096,.182);
  ball(cream,0,-.388,-.052,.14,.043,.189,0,0,0,.006,12);
  ball(cream,0,-.349,-.143,.132,.059,.108);
  soft(trim,0,-.287,-.159,.081,.012,.046,.53);
  ball(gold,(i?1:-1)*.124,-.313,-.035,.016,.025,.026);
 }));
 part(tail,({ball,grid})=>{
  if(bunny) {
   ball(white,0,-.028,.158,.176,.165,.159,0,0,0,.008,12);
   return;
  }
  const points=dog?[[0,0,0],[-.15,.022,.277],[-.352,.163,.319],[-.383,.329,.301],[-.239,.37,.29],[-.214,.253,.301]]:
   cat?[[0,0,0],[-.125,-.078,.248],[-.433,-.054,.44],[-.674,.116,.462],[-.738,.352,.416],[-.602,.496,.351]]:
   [[0,0,0],[-.131,-.068,.268],[-.416,-.077,.464],[-.712,.031,.504],[-.895,.238,.468]];
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))), m=36;
  const frames=curve.computeFrenetFrames(m,false);
  const ring=(u,t)=>{
   const i=Math.round(t*m), p=curve.getPointAt(t);
   const a=u*tau,r=(dog?.121:cat?.079:rac?.158:.169)*(.574+.53*Math.sin(t*2.57))*Math.sqrt(1-Math.pow(clamp(1-(1-t)*(dog?6:cat?11:5),0,.999),2));
   return p.addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r).toArray();
  };
  let stripes=dog?[fur,fur,fur,milk,milk,milk]:cat?[fur,shade,fur,shade,fur,milk]:[shade,fur,shade,fur,shade,fur,shade];
  const bands=stripes.length;
  for(let i=0;i<bands;i++){
   const a=Math.round(i*m/bands),b=Math.round((i+1)*m/bands);
   grid(stripes[i],12,b-a,(u,v)=>ring(u,(a+(b-a)*v)/m),false,.007);
  }
 });
 const enamel=0x2e5362;
 part(aim,({ball,path,soft})=>{
  // Two hands travel with the blaster. Shoulder pivots overlap the shirt.
  path(paw,.093,[[-.281,.035,.065],[-.33,-.093,-.09],[-.262,-.167,-.233],[-.098,-.159,-.327],[.049,-.087,-.417]],.006,10);
  path(paw,.092,[[.275,.045,.039],[.416,-.106,.042],[.47,-.129,-.052],[.481,-.093,-.281]],.006,9);
  soft(enamel,.143,-.112,-.436,.147,.036,.047,.17,0,-.1,.005);
  soft(gold,.08,-.087,-.431,.042,.105,.033,.21,0,0,.005);
  ball(trim,-.068,-.148,-.345,.043,.111,.11,-.1,.55,.24,.004);
  ball(paw,.063,-.087,-.429,.114,.122,.112,0,0,0,.005);
  ball(paw,.109,-.039,-.497,.077,.052,.061,.23,0,-.27,.004);
  for(let i=0;i<2;i++) path(shade,.005,[[.017+i*.041,-.115,-.527],[.02+i*.041,-.147,-.519],[.026+i*.041,-.16,-.5]],0,3);
  for(const s of sides){
   ball(shirt,.317*s,.003,.043,.141,.147,.144,0,0,0,.007);
   ball(trim,.356*s,-.067,.004,.138,.062,.137,.218,0,.38*s,.004);
  }
  ball(paw,.453,-.097,-.276,.119,.114,.115,0,0,0,.007);
  ball(paw,.339,-.059,-.537,.115,.108,.117,0,0,0,.006);
  ball(paw,.504,-.014,-.341,.063,.053,.087);
  ball(paw,.294,-.004,-.552,.062,.067,.078);
 });

 part(gun,({ball,soft,disc,path})=>{
  disc(enamel,0,0,.032,.137,.71,pi/2,0,0,.007);
  soft(leather,0,-.074,.291,.068,.13,.085,.19,0,0,.006);
  soft(0x925435,0,.009,.338,.099,.115,.124,0,0,0,.006);
  soft(ink,0,.014,.448,.108,.124,.042);
  disc(cream,0,0,.197,.15,.071);
  disc(gold,0,0,.221,.155,.026);
  disc(ink,0,0,-.304,.159,.047);
  disc(cream,0,0,-.348,.177,.054,pi/2,0,0,.006);
  disc(ink,0,0,-.444,.185,.069,pi/2,0,0,.006);
  disc(gold,0,0,-.475,.176,.022);
  disc(ink,0,0,-.49,.128,.014);
  for(const s of sides){
   for(let i=0;i<3;i++) soft(sea,.13*s,.034,-.225+.044*i,.016,.045,.012,-.23);
   disc(enamel,s*.151,-.104,-.042,.143,.055,0,0,pi/2,.005);
   disc(gold,s*.181,-.104,-.042,.121,.022,0,0,pi/2);
   disc(cream,s*.196,-.104,-.042,.098,.014,0,0,pi/2);
   disc(leaf,s*.209,-.103,-.042,.043,.021,0,0,pi/2);
  }
  soft(enamel,0,.141,.057,.047,.033,.119);
  disc(enamel,0,.196,.068,.06,.174,pi/2,0,0,.005);
  disc(gold,0,.196,.137,.072,.032);
  disc(0x84dfe4,0,.196,.16,.048,.02);
  ball(white,-.016,.213,.17,.017,.012,.004);
  disc(0x84dfe4,0,.196,-.026,.047,.022);
  ball(white,-.016,.213,-.036,.017,.012,.004);
  path(white,.011,[[.074,.137,-.386],[.111,.109,-.392],[.143,.057,-.394]],0,4);
 });
 const accent=part(gun,({disc,ball})=>{
  disc(0xffffff,0,0,-.037,.141,.406);
  disc(0xffffff,0,0,-.39,.166,.051);
  disc(0xffffff,0,0,-.499,.072,.011);
  disc(0xffffff,0,-.111,-.042,.168,.249,0,0,pi/2,.004);
  for(const s of sides) disc(0xffffff,.204*s,-.103,-.042,.08,.015,0,0,pi/2);
  ball(0xffffff,0,.009,.487,.052,.051,.019);
 });
 const setColor=hex=>accent.material.color.set(hex);
 setColor(trim);
 // In the shoulder view the little pilot leans across the center line.
 // Counterturn the feet and blaster so the pack and the sights both read.
 function brace(amount){
  body.rotation.y-=amount;
  head.rotation.y+=amount*.34;
  legs[0].rotation.y=legs[1].rotation.y=amount;
  aim.rotation.y+=amount*.47;
  aim.position.x+=amount*.121;
  gun.rotation.y=amount*.206;
  tail.rotation.z-=amount*.34;
 }
 let phase=0,offset=Object.keys(colors).indexOf(kind)*1.37;
 function animate(t,dt,speed,pitch,kick,hit,cheer,player=false){
  phase+=dt*(speed?8.8+speed*5.4:0);
  const step=Math.sin(phase)*speed, joy=cheer?1:0, idle=t*3.64+offset;
  const bounce=Math.max(0,Math.sin(1.55*idle))*joy;
  const lift=.059*Math.abs(step)+.164*bounce*bounce+.044*hit;
  const sway=Math.sin(idle), hop=Math.sin(idle*1.55);
  body.position.y=.72+lift;
  body.rotation.set(-.084*speed+.041*kick+.089*hit,.086*step+.18*joy*sway,.058*step+.048*joy*sway);
  head.position.y=.682+.013*sway-.023*kick;
  head.rotation.set(.54*pitch+.029*Math.cos(idle)+.14*hit+.23*joy*bounce,-.105*step+.079*sway*(1-speed),-.051*sway-.188*hit+.118*joy*hop);
  ears.rotation.x=.063*Math.sin(idle-.65)+.22*Math.abs(step)+.19*hit+.18*kick;
  happy.visible=hit>.2||bounce>.36;
  eyes.visible=!happy.visible;
  eyes.scale.y=1-.934*Math.pow(Math.max(0,Math.cos(1.92*t+offset)),220);
  tail.rotation.set(.142*Math.cos(idle)+.119*step,.25*sway+.229*step,-.116*sway-.109*Math.cos(idle*2));
  legs[0].rotation.x=.72*step+.28*bounce;legs[1].rotation.x=-.72*step-.28*bounce;
  const elevation=clamp(pitch,-.89,1.1)+.091*speed+.021*Math.cos(idle)+kick*.066+joy*(.14+.21*hop);
  aim.rotation.set(elevation,-.26*joy,0,'YXZ');
  aim.position.x=Math.max(0,pitch)*.077+.053*bounce;
  gun.position.z=-.51+.113*kick;
  brace(player?.35*(1-joy):0);
 }
 // Anchor the juice texture to skin, clothes and equipment through every pose.
 root.updateMatrixWorld(true);
 root.traverse(m=>{
  if(!m.isMesh||m.userData.clean)return;
  const g=m.geometry, rest=g.attributes.position.clone().applyMatrix4(m.matrixWorld);
  g.setAttribute('animalBind',rest);
 });
 animate(0,0,0,0,0,0,false);
 return {root,head,body,muzzle,animate,setColor};
};
})();
