// Orchard fair. Geometry is baked into shared static meshes, including the
// painted timber, foliage and flowers. The paint system sees world coordinates.
(() => {
'use strict';
const T = THREE, PI = Math.PI, TAU = PI * 2, V = T.Vector3, C = T.Color;
window.makeOrchard = function makeOrchard(scene) {
  let seed = 2039;
  function rnd(a=0,b=1) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  const choose = items => items[Math.floor(rnd(0,items.length))];
  const solids = [], shade = [], buckets = [], world = new T.Group();
  world.name = 'Orchard fair';
  scene.add(world);
  function block(x,z,w,d,h,ramp=false) {
    solids.push({x,z,w,d,h,ramp});
    shade.push([x,z,w*.78+.28,d*.78+.28,.35]);
  }
  function tex(w,h,fn) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return t;
  }
  function mesh(g,m,casts,receives,clean) {
    const o=new T.Mesh(g,m);o.castShadow=casts;o.receiveShadow=receives;
    o.userData.clean=clean;world.add(o);return o;
  }
  function batch(name,opts={}) {
    const b={name,opts,p:[],n:[],c:[],uv:[],i:[]};buckets.push(b);return b;
  }
  const props=batch('Fruit & fixtures'), wood=batch('Timber'),
    garden=batch('Garden',{clean:true,cast:false,side:T.DoubleSide}), skyLine=batch('Village',{clean:true,cast:false,receive:false}),
    flags=batch('Bunting',{clean:true,side:T.DoubleSide,cast:false}), fruitArt=batch('Cut fruit');
  // Weld the small repeated details before batching. Each bud, bolt or flower
  // petal needs just twelve vertices and shares a rounded shading normal.
  function budShape(){
    const src=new T.IcosahedronGeometry(1).attributes.position,g=new T.BufferGeometry();
    const data=[],ids=[],byPosition=new Map();
    for(let i=0;i<src.count;i++){
      const p=[src.getX(i),src.getY(i),src.getZ(i)],key=p.join(',');
      if(!byPosition.has(key)){byPosition.set(key,data.length/3);data.push(...p)}
      ids.push(byPosition.get(key));
    }
    g.setIndex(ids);g.setAttribute('position',new T.Float32BufferAttribute(data,3));
    g.setAttribute('normal',g.attributes.position);return g;
  }
  const unitBox=new T.BoxGeometry(), egg=new T.SphereGeometry(1,10,7), berry=new T.SphereGeometry(1,7,5), bud=budShape(),
    trunk=new T.CylinderGeometry(.24,.51,3.6,9), cane=new T.CylinderGeometry(1,1,1,7), pin=new T.CylinderGeometry(1,1,1,5),
    disk=new T.CircleGeometry(1,48), ring=new T.CylinderGeometry(1,1,1,48,1,true), band=new T.CylinderGeometry(1,1,1,3,1,true,0,.24);
  const up = new V(0,1,0), place=new T.Matrix4(), model=new T.Matrix4(), nmat=new T.Matrix3(),
    pt=new V(),normal=new V(),quat=new T.Quaternion(),euler=new T.Euler(),scl=new V();
  let basis = new T.Matrix4();
  function local(x,y,z,angle,fn,scale=1) {
    const save=basis;
    basis=save.clone().multiply(new T.Matrix4().makeRotationY(angle).scale(new V(scale,scale,scale)).setPosition(x,y,z));
    fn();basis=save;
  }
  // A gentle hand-painted value gradient keeps the forms legible in shade.
  function put(b,g,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,gradient=0,tile=-1) {
    const {position:p,normal:n,uv}=g.attributes, offset=b.p.length/3,col=new C(color);
    if(rx?.isQuaternion) quat.copy(rx); else quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'));
    place.compose(pt.set(x,y,z),quat,scl.set(w,h,d));model.multiplyMatrices(basis,place);nmat.getNormalMatrix(model);
    for(let i=0;i<p.count;i++){
      pt.fromBufferAttribute(p,i).applyMatrix4(model);normal.fromBufferAttribute(n,i).applyNormalMatrix(nmat);
      const f=gradient*p.getY(i);
      b.p.push(pt.x,pt.y,pt.z);b.n.push(normal.x,normal.y,normal.z);
      b.c.push(col.r*(1+f*1.28),col.g*(1+f),col.b*(1+f*.35));
      if(tile>=0) b.uv.push((uv.getX(i)*.96+.02+tile)/4,uv.getY(i)*.96+.02);
    }
    const idx=g.index;
    for(let i=0;i<(idx?idx.count:p.count);i++) b.i.push(offset+(idx?idx.array[i]:i));
  }
  function box(b,x,y,z,w,h,d,color,rx=0,ry=0,rz=0) {
    put(b,unitBox,x,y,z,w,h,d,color,rx,ry,rz,.14,b===wood?Math.floor(rnd(0,4)):-1);
  }
  function orb(b,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,g=egg) {
    if(g===berry&&(w<.2||b===skyLine))g=bud;
    if(g===egg&&b===skyLine&&w<3)g=berry;
    put(b,g,x,y,z,w,h,d,color,rx,ry,rz,.26);
  }
  function rod(b,a,c,r,color,g=cane) {
    const v=new V(...a),delta=new V(...c).sub(v),length=delta.length();
    v.addScaledVector(delta,.5);
    put(b,g,v.x,v.y,v.z,r,length,r,color,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  function tri(b,a,c,d,color) {
    const va=new V(...a).applyMatrix4(basis),vc=new V(...c).applyMatrix4(basis),vd=new V(...d).applyMatrix4(basis);
    const k=b.p.length/3,n=new V().subVectors(vc,va).cross(new V().subVectors(vd,va)).normalize(),col=new C(color);
    b.p.push(...va,...vc,...vd);b.i.push(k,k+1,k+2);
    for(let i=0;i<3;i++){b.n.push(...n);b.c.push(...col)}
  }
  function finish() {
    for(const b of buckets) {
      if(!b.p.length)continue;
      const g=new T.BufferGeometry();
      for(const [name,values,k] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]]){
        if(values.length)g.setAttribute(name,new T.Float32BufferAttribute(values,k));
      }
      g.setIndex(b.i);
      const {cast=true,receive=true,clean=false,side=T.FrontSide,map=null}=b.opts;
      const o=mesh(g,new T.MeshLambertMaterial({vertexColors:true,side,map}),cast,receive,clean);
      o.name=b.name;
      b.p=b.n=b.c=b.i=b.uv=null;
    }
  }
  function oval(c,x,y,w,h,color,r=0) {
    c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=color;c.fill();
  }
  wood.opts.map=tex(1024,256,(c)=>{
    for(let k=0;k<4;k++){
      c.save();c.translate(k*256,0);
      c.fillStyle='#f9f3eb';c.fillRect(0,0,256,256);
      c.fillStyle='#fff';c.fillRect(0,5,256,18);
      c.fillStyle='#d6bba9';c.fillRect(0,239,256,17);
      for(let i=0;i<54;i++){
        const x=rnd(-60,210),y=rnd(0,256);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+65,y+rnd(-15,15),x+rnd(30,175),y+rnd(-7,7));c.lineTo(x+17,y+rnd(1,4));c.closePath();
        c.fillStyle=choose(['#9157351f','#ac6b3c17','#ffffffab']);c.fill();
      }
      const a=rnd(60,190),b=rnd(60,180);
      oval(c,a,b,22,11,'#89492522');oval(c,a,b,17,8,'#fff3e4');oval(c,a,b,11,6,'#87451e44');
      c.restore();
    }
  });
  // Painted citrus segments, kiwi, watermelon and apple stickers.
  fruitArt.opts.map=tex(2048,512,(c)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(i*512+256,256);
      c.fillStyle=['#ff9821','#95c82e','#398d48','#fff5da'][i];c.fillRect(-260,-260,520,520);
      oval(c,0,0,232,232,['#ffb52b','#ccdb48','#70c349','#fac535'][i]);
      oval(c,0,0,218,218,'#fff6c2');
      if(i===0) {
        for(let k=0;k<10;k++){
          c.rotate(TAU/10);
          c.beginPath();c.moveTo(25,0);c.arc(0,0,203,-.289,.289);c.closePath();
          c.fillStyle=choose(['#ff8b1e','#ff9c21','#ffab26']);c.fill();
          for(let j=0;j<30;j++){
            let a=rnd(-.26,.26),d=rnd(70,187);
            oval(c,d*Math.cos(a),d*Math.sin(a),rnd(4,16),rnd(1,4),'#ffe86c85',a);
          }
          c.strokeStyle='#ffd157';c.lineWidth=7;c.beginPath();c.arc(0,0,189,-.24,.19);c.stroke();
        }
      } else if(i===1){
        oval(c,0,0,214,214,'#a1d435');oval(c,0,0,186,186,'#bde548');oval(c,0,0,69,83,'#fff9bd');
        for(let k=0;k<31;k++){
          c.rotate(TAU/31);
          oval(c,122,0,rnd(47,69),rnd(5,11),'#f9ff9780');
          oval(c,rnd(91,118),0,14,7,'#533630');
        }
      } else if(i===2){
        oval(c,0,0,203,203,'#ff9c80');oval(c,0,0,191,191,'#ff5360');
        for(let k=0;k<15;k++){c.rotate(TAU/15);oval(c,k%2?105:152,0,14,8,'#5b3036');oval(c,k%2?101:148,2,6,2,'#f09788')}
      } else {
        oval(c,0,0,205,205,'#fffae3');
        for(const s of [-1,1])oval(c,s*41,31,103,111,'#e94b37',-s*.27);
        oval(c,-66,-21,29,13,'#ffb89b',-.7);oval(c,13,-90,12,45,'#774531',.3);oval(c,65,-101,48,23,'#70b93a',-.44);
      }
      c.restore();
    }
  });
  function fruitFace(b,x,y,z,r,i,ry=0) {
    put(b,disk,x,y,z,r,r,1,0xffffff,0,ry,0,0,i);
  }
  function slice(x,z,r,i,ry){
    const d=r*.75;
    local(x,0,z,ry,()=>{
      put(props,ring,0,r*.88,0,r,d,r,[0xff9422,0x99a64f,0x47b96d][i],PI/2,0,0,.1);
      if(i===2){
        for(let j=0;j<11;j++)put(props,band,0,r*.88,0,r*1.002,d,r*1.002,0x209452,PI/2,0,TAU*j/11);
      }
      for(let s of [-1,1])fruitFace(fruitArt,0,r*.88,s*d*.5,r,i,s<0?PI:0);
    });
    block(x,z,r*2*Math.abs(Math.cos(ry))+d*Math.abs(Math.sin(ry)),r*2*Math.abs(Math.sin(ry))+d*Math.abs(Math.cos(ry)),r*1.86);
  }
  function bunting(a,c,dip,count) {
    const points=[],colors=[0xff7162,0xffcc35,0x45cdbf,0xff899d,0xfff1c2];
    for(let i=0;i<=count;i++){
      const t=i/count, p=a.map((v,j)=>v+(c[j]-v)*t-(j===1?Math.sin(t*PI)*dip:0));points.push(p);
      if(i){
        const u=points[i-1], mid=p.map((v,j)=>(v+u[j])/2);
        rod(flags,u,p,.019,0x91613c,pin);
        const mix=t=>p.map((v,j)=>v+(u[j]-v)*t);
        mid[1]-=Math.min(.68,Math.hypot(p[0]-u[0],p[2]-u[2])*.88);mid[2]+=.15;
        tri(flags,mix(.87),mid,mix(.13),colors[i%colors.length]);
      }
    }
  }
  function crate(x,z,size,y=0) {
    const s=size;
    local(x,y,z,0,()=>{
      box(props,0,.5,0,.923,.92,.92,0x874328);
      for(let j=0;j<4;j++){
        local(0,0,0,j*PI/2,()=>{
          for(let k=0;k<5;k++)box(wood,0,.167+k*.164,.462,.87,.155,.031,choose([0xe7a464,0xe19952,0xe8aa63,0xd88f53]));
          for(const k of [-1,1]){
            box(wood,.45*k,.5,.45,.1,.979,.1,0xf6b866);
            box(wood,0,.5+k*.445,.48,.803,.11,.059,0xffc578);
            for(const t of [-1,1])orb(props,.45*k,.5+t*.417,.51,.021,.021,.009,0x694329,0,0,0,berry);
          }
          box(wood,0,.5,.485,1.052,.115,.04,0xf7b468,0,0,j%2?PI/4:-PI/4);
          if(j%2===0)fruitFace(fruitArt,0,.5,.515,.189,3);
        });
      }
      for(let k=-2;k<=2;k++)box(wood,0,.976,k*.157,.799,.046,.151,k%2?0xf8bd76:0xf3ad56);
    },s);
    block(x,z,s,s,s+y);
  }
  function deck() {
    const h=2.05;
    block(4.9,-7.4,5.6,3.6,h);block(4.85,-3.3,3.3,4.6,h,true);
    box(props,4.9,h*.45,-7.4,5.46,h*.9,3.45,0x784126);
    for(let j=0;j<10;j++)box(wood,4.9,h-.07,-9.02+j*.36,5.6,.14,.353,j%3?0xf1ae62:0xffc373);
    for(let side=0;side<4;side++){
      const w=side%2?3.52:5.54,d=side%2?5.44:3.43;
      local(4.9,0,-7.4,side*PI*.5,()=>{
        for(let j=0;j<7;j++)box(wood,0,.157+j*.266,d*.5,w,.257,.065,j%2?0xba6b3c:0xc47b44);
        for(let j=-1;j<=1;j++)box(wood,(w/2-.085)*j,.97,d*.5+.041,.171,1.94,.109,0xffb675);
        for(let j of [-1,1])box(wood,0,.985+.818*j,d*.5+.061,w,.18,.093,0xfbb16d);
        for(let j of [-1,1])box(wood,w*.25*j,.985,d*.5+.067,Math.hypot(w/2-.28,1.54),.137,.066,0xe09c5e,0,0,j*Math.atan2(1.54,w/2-.28));
      });
    }
    const angle=Math.atan2(h,4.6),len=Math.hypot(h,4.6);
    for(let j=0;j<15;j++){
      const u=(j+.5)/15;
      box(wood,4.85,h*u-.071,-1-4.6*u-.024,3.22,len/15-.01,.145,choose([0xffcb86,0xe7a35f,0xf3bb76]),angle-PI/2);
    }
    for(let s of [-1,1]){
      const x=4.85+s*1.51;
      for(let j=0;j<13;j++){
        const v=(j+1)/14;
        box(wood,x,h*v*.5-.083,-1-v*4.6,.12,h*v-.04,.31,j%2?0xcd8243:0xd9914d);
      }
      box(wood,x,.1,-3.58,.18,.19,4.26,0xea9d58);
      box(wood,4.85+s*1.585,h*.5-.037,-3.3,.145,.19,len,0xa25e32,angle);
      for(let i=0;i<8;i++){
        const t=(i+.5)/8;
        orb(props,4.85+s*1.585,h*t+.061,-1-4.6*t,.034,.022,.034,0x80512f,angle,0,0,berry);
      }
    }
    // Pennants live behind the deck, clear of the walking surface.
    for(let x of [2.22,7.58]){
      box(wood,x,2.62,-9.18,.119,1.43,.119,0xc0834d);
      orb(props,x,3.37,-9.18,.118,.118,.118,0xffdc4f);
    }
    bunting([2.22,3.22,-9.18],[7.58,3.22,-9.18],.28,9);
  }
  deck();
  crate(-4.76,-2.75,1.86);crate(-6.46,-2.79,1.42);crate(-6.43,-2.8,1.27,1.42);crate(-5.44,-1.16,1.15);
  crate(5.94,4.2,1.65);crate(7.5,4.15,1.4);crate(-6.84,5.15,1.62);crate(-7.24,6.68,1.34);
  crate(-2.78,10.68,1.42);crate(9.85,9.14,1.6);crate(-8.46,-10.37,1.40);
  slice(-8.82,-5.65,1.92,2,.49);slice(9.71,-2.62,2.09,0,-.48);slice(-2.31,-8.61,1.37,1,.27);
  slice(5.11,10.81,1.41,2,-.65);slice(-11.15,3.53,1.49,0,1.29);
  function tree(x,z,s,far=false){
    const b=far?skyLine:props;
    local(x,0,z,rnd(0,TAU),()=>{
      put(b,trunk,0,1.8,0,1,1,1,0x915736,0,0,.06,.14);
      const species=choose([0xff4932,0xfe7626,0xffca14,0xff5955]);
      if(far){
        for(let j=0;j<4;j++)orb(b,Math.sin(j*PI/2)*1.21,4.23+Math.sin(j*2.11)*.45,Math.cos(j*PI/2)*1.21,1.81,1.89,1.64,[0x75ad47,0x9ecf53,0x79b655,0x94c943][j]);
        orb(b,0,5.43,0,2.12,1.71,1.98,0xb0d657);
        return;
      }
      for(let j=0;j<6;j++){
        local(0,0,0,j*TAU/6,()=>{
          rod(b,[0,.59,0],[0,-.09,.83],.175,0x9d6142);
          rod(b,[0,1.92,0],[0,2.96,1.19],.189,0x85492c);
          rod(b,[0,2.91,1.14],[.24,3.89,1.48],.117,0xa2643d);
          const depth=rnd(1.04,1.59),y=rnd(3.58,4.23);
          orb(b,0,y,depth,1.49,1.31,1.21,choose([0x669f39,0x79ac37,0x68ad40,0x5ca549]),0,0,rnd(-.35,.35));
          orb(b,.3,y+1.03,depth-.5,1.38,1.33,1.25,choose([0x8bc93e,0x99d341,0x86bf38]),0,0,rnd(-.4,.4));
          // Sunlit leaf sprays around the crown, layered over the shade foliage.
          for(let i=0;i<11;i++){
            const t=i*2.4,w=.94*Math.sin(t),v=Math.cos(t)*.72;
            const h=y+1.15+v,zz=depth-.52+1.36*Math.sqrt(1-w*w*.46-v*v*.48);
            const color=v>0?0xb4db52:i%2?0x8abd37:0x99d048;
            tri(garden,[w-.25,h+.03,zz-.1],[w,h-.16,zz+.15],[w+.07,h+.13,zz],color);
            tri(garden,[w+.07,h+.13,zz],[w,h-.16,zz+.15],[w+.27,h+.08,zz-.06],color);
          }
          for(let i=0;i<20;i++){
            const a=rnd(-1.1,1),h=rnd(-.94,1.24),v=Math.sqrt(Math.max(.12,1-a*a*.36-h*h*.49));
            const k=rnd(.16,.36),color=h>.52?choose([0xa9d638,0xb5de46,0x82bd39]):choose([0x90c936,0x70b135,0x4b973b,0x7dc342]);
            const zz=depth+v*1.28;
            tri(garden,[a-k,y+h,zz-.12],[a,y+h-k*.72,zz+.13],[a+.08,y+h+.14,zz],color);
            tri(garden,[a+.08,y+h+.14,zz],[a,y+h-k*.72,zz+.13],[a+k,y+h+rnd(-.21,.15),zz-.10],color);
          }
          for(let k=0;k<2;k++){
            const q=k?.53:-.41, yy=y+(k?rnd(.04,.6):rnd(-.94,-.48)),zz=depth+(k?1.16:.99),r=rnd(.214,.313);
            orb(b,q,yy,zz,r,r,r,species);
            orb(b,q-.087,yy+.079,zz+r*.894,.057,.079,.032,0xffedaf,0,0,-.46,berry);
            rod(b,[q,yy+r*.9,zz],[q+.045,yy+r+.15,zz],.025,0x624124,pin);
            orb(b,q+.136,yy+r+.081,zz,.166,.057,.093,0x3b8e3b,0,0,.3,berry);
          }
        });
      }
      orb(b,0,5.35,0,1.73,1.54,1.89,0xaddb47);
    },s);
    if(!far){shade.push([x,z,2.3*s,2.3*s,.49]);block(x,z,.89*s,.89*s,3.2*s)}
  }
  for(const [x,z,s] of [[-10.2,.12,1.27],[10.7,2.42,1.18],[11.6,-9.86,1.07],[-11.7,-10.4,1.11],[-6.7,-12.24,.94],[-11.51,9.6,1.16],[10.9,11.5,1.16],[-5.91,12.34,1.04]])tree(x,z,s);
  const paint=[0xfa6c4c,0xffb524,0x37af96,0xf2748d];
  function barn(x,z,ry,s,wall,roof,windmill=false) {
    const b=skyLine;
    local(x,0,z,ry,()=>{
      box(b,0,2.15,0,6.5,4.3,5,wall);
      for(let i=-8;i<=8;i++)box(b,i*.38,2.18,2.513,.023,4.26,.05,new C(wall).multiplyScalar(.79));
      for(let i=-1;i<=1;i+=2){
        box(b,i*3.16,2.17,2.52,.236,4.27,.18,0xfff5d4);
        box(b,i*2.23,2.1,2.57,1.26,1.64,.1,0xfff3cd);
        box(b,i*2.23,2.14,2.63,1.04,1.42,.05,0x497480);
        box(b,i*2.23,2.14,2.664,.075,1.42,.04,0xffffd6);
        box(b,i*2.23,2.26,2.664,1.04,.075,.04,0xffffd6);
        box(b,i*2.23,1.26,2.77,1.32,.26,.42,0xbf6740);
        for(let j=-2;j<=2;j++)orb(b,i*2.23+j*.24,1.53,2.79,.188,.18,.19,j%2?0xffad31:0x8aca47,0,0,j,berry);
      }
      box(b,0,1.57,2.57,2.86,3.23,.17,0xffefc5);box(b,0,1.48,2.7,2.52,3,.13,0x844331);
      for(let i=-1;i<=1;i+=2){
        box(b,.64*i,1.5,2.77,1.21,2.95,.09,wall);
        box(b,.64*i,1.5,2.82,.12,3.14,.05,0xffeabe,0,0,i*.39);
        box(b,.64*i,1.5,2.82,.12,3.14,.05,0xffeabe,0,0,-i*.39);
      }
      box(b,0,4.08,2.63,6.64,.2,.3,0xfff7d6);
      // Gable, clay roof courses and cream gingerbread edging.
      for(let i=-1;i<=1;i+=2){
        tri(flags,[-3.26,4.1,i*2.5],[3.26,4.1,i*2.5],[0,6.82,i*2.5],wall);
        box(b,i*1.86,5.39,0,4.91,.27,6.08,roof,0,0,-i*.688);
        for(let k=0;k<9;k++)box(b,i*(.23+.426*k),6.87-.351*k,0,.58,.129,6.16,new C(roof).multiplyScalar(k%2?1.12:1.25),0,0,-i*.56);
        box(b,i*1.87,5.38,3.058,5.05,.253,.128,0xfff4cf,0,0,-i*.688);
      }
      box(b,0,7,0,.36,.21,6.24,0xf17642);
      box(b,-2.22,5.85,-1.26,.62,2,.67,0xcd7149);box(b,-2.22,6.82,-1.26,.79,.25,.87,0xf6c399);
      if(!windmill) {
        fruitFace(fruitArt,0,5.12,2.85,.86,3);
        rod(b,[0,6.88,0],[0,8.58,0],.048,0x844832);
        tri(flags,[0,8.56,0],[0,7.68,0],[1.28,8.13,0],0xff6455);
      } else {
        const rotor=new T.Group();rotor.position.set(x+Math.sin(ry)*s*3.33,s*5.41,z+Math.cos(ry)*s*3.33);
        rotor.rotation.order='YXZ';rotor.rotation.y=ry;rotor.scale.setScalar(s);world.add(rotor);
        const blades=new T.BufferGeometry(),parts=[],norms=[],tints=[];
        for(let j=0;j<4;j++){
          const a=j*PI/2,co=Math.cos(a),si=Math.sin(a);
          for(let k=0;k<2;k++){
            const color=new C(k?0xff8f67:0xfff7da),u=k?3.12:.18,v=k?3.78:3.12,w=k?.36:.302;
            const inner=k?.302:.075;
            for(const [xx,yy] of [[-inner,u],[inner,u],[w,v],[-inner,u],[w,v],[-w,v]]){
              parts.push(xx*co-yy*si,xx*si+yy*co,0);norms.push(0,0,1);tints.push(...color);
            }
          }
        }
        for(let [key,val] of [['position',parts],['normal',norms],['color',tints]])blades.setAttribute(key,new T.Float32BufferAttribute(val,3));
        const m=new T.Mesh(blades,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));m.userData.clean=true;
        rotor.add(m);wind.push(rotor);
        orb(b,0,5.41,3.42,.473,.473,.32,0xffb133);
      }
    },s);
  }
  const wind=[];
  barn(.06,-20,.02,1.18,0xe96643,0xad4133);
  barn(-22,-5.3,1.28,1.26,0xffd374,0x399997,true);
  barn(22,2.3,-1.67,1.28,0xffecb2,0xe66838);
  barn(2,22,PI,1.14,0xfabb6c,0x488f9c,true);
  function stall(x,z,angle,color) {
    local(x,0,z,angle,()=>{
      const b=skyLine;
      box(b,0,1.06,0,4.65,2.12,2.4,0xcc7447);
      for(let k of [-1,1])for(let j of [-1,1])box(b,k*2.24,2.2,j*1.06,.16,4.4,.16,0xaa5b41);
      for(let k=-4;k<=4;k++){
        const hue=k%2?color:0xfff6da;
        box(b,k*.606,4.45,0,.61,.18,3.73,hue,.21);
        box(b,k*.606,3.93,1.807,.606,.36,.18,hue);
        orb(b,k*.606,3.77,1.805,.304,.238,.09,hue);
      }
      for(let k=-9;k<=9;k++)orb(b,k*.24,2.25,.86,.19,rnd(.19,.36),.18,choose([0xffb429,0x9abe34,0xfb5943]),0,0,0,berry);
    });
  }
  for(let side=0;side<4;side++){
    const a=side*PI/2;
    local(0,0,0,a,()=>{
      for(let k=-6;k<=6;k++){
        const x=2.4*k;
        box(props,x,1,-14.75,.235,2,.224,0xaf6940);
        box(props,x,2.015,-14.75,.316,.156,.316,0xe39651);
        if(k<6){
          box(wood,x+1.2,.891,-14.78,2.35,1.5,.14,k%2?0xffe7ac:0xffefc6);
          for(let y of [.25,1.63])box(wood,x+1.2,y,-14.7,2.27,.157,.18,0xc88248);
          if((k+side)%3===0)fruitFace(fruitArt,x+1.2,.948,-14.69,.5,Math.abs(k+side)%4);
        }
      }
      for(let k=0;k<49;k++){
        const x=rnd(-15,15),z=rnd(-16.78,-16.13),r=rnd(.55,1.25);
        orb(skyLine,x,rnd(.82,1.46),z,r,r*.85,r,choose([0x76b541,0x64a440,0x5c9c41,0x9fc838]),0,0,0,berry);
      }
      for(let s of [-1,1]){
        box(wood,s*11.96,3.94,-14.76,.13,4.04,.13,0xa76532);
        orb(props,s*11.96,6,-14.76,.161,.161,.161,0xffc24d);
        if(s<0)stall(-7.47,-17.43,.12,paint[side]);
        else tree(9.09,-18.86,rnd(.96,1.3),true);
      }
      bunting([-11.96,5.82,-14.76],[11.96,5.82,-14.76],1.48,27);
      for(let k=0;k<6;k++)tree(rnd(-22,22),rnd(-26,-24),rnd(1.02,1.66),true);
    });
  }
  // Multiple layers of distant orchard country are visible over the rail.
  for(let k=0;k<25;k++){
    const a=k*TAU/25,r=rnd(33,43);
    local(Math.sin(a)*r,0,Math.cos(a)*r,a,()=>{
      orb(skyLine,0,-3,0,rnd(8,16),rnd(10,19),rnd(6,12),choose([0x77b3a5,0x639e96,0x87babb,0xb1d16f]));
    });
  }
  const sky=tex(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,64,0,532);
    g.addColorStop(0,'#357ad2');g.addColorStop(.55,'#4cadf7');g.addColorStop(.86,'#89dcff');g.addColorStop(1,'#e9ffff');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<25;i++){
      let x=rnd(0,w),y=rnd(287,467),s=rnd(.34,1.23);
      const puffs=[];
      for(let j=-4;j<=4;j++){
        const r=rnd(22,47)*(1-.139*Math.abs(j));
        puffs.push([j*15,rnd(-7,4)-r*.49,r]);
      }
      for(let q=-1;q<=1;q++){
        c.save();c.translate(x+q*w,y);c.scale(s*1.23,s);
        oval(c,0,-2,85,12,'#d1ecff');
        for(let k=0;k<=2;k++){
          for(const [px,py,r] of puffs)oval(c,px+k*3,py-k*r*.24,r*(1.1-.154*k),r*(1-.12*k),['#bde4ff','#e0f5ff','#ffffff'][k]);
        }
        oval(c,84,-17,14,4,'#ffffff');oval(c,-51,2,41,4,'#edfaff');
        c.restore();
      }
    }
  });
  sky.wrapS=T.RepeatWrapping;
  const dome=mesh(new T.SphereGeometry(1,40,28),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false}),false,false,true);
  dome.name='Clouds';dome.frustumCulled=false;dome.renderOrder=-10;
  dome.onBeforeRender=(_r,_s,camera)=>{
    dome.position.setFromMatrixPosition(camera.matrixWorld);dome.scale.setScalar(camera.far*.93);dome.updateMatrixWorld(true);
  };
  const patches=[[0,0,6.12,5.76],[.3,7.1,2.65,5.52],[-.9,-7,4.1,4.5],[6.16,.85,5.45,2.41],[-6.28,-.91,4.77,2.46],[-6.77,7.68,3.18,2.53],[8.58,-7.9,3.8,3.52],[9.24,7.12,3.4,2.73]];
  function edge(x,z){
    let e=25;
    for(const [a,b,w,h] of patches)e=Math.min(e,(Math.hypot((x-a)/w,(z-b)/h)-1)*Math.min(w,h));
    return e+.21*Math.sin(x*2+z)+.13*Math.cos(z*3)+.11*Math.sin(5*x-6*z);
  }
  const turf=tex(1536,1536,(c,w)=>{
    c.translate(w/2,w/2);c.scale(w/42,w/42);
    c.fillStyle='#9bd050';c.fillRect(-21,-21,42,42);
    for(let i=0;i<1700;i++)oval(c,rnd(-16,16),rnd(-16,16),rnd(.31,1.38),rnd(.18,.8),choose(['#68ad4c3c','#bfe34b72','#67b5454d','#f8ec6934']),rnd(-.42,.42));
    for(let pass=0;pass<3;pass++){
      const size=[.56,.47,.32][pass];
      for(let x=-13;x<14;x+=size*.71){
        for(let z=-13;z<14;z+=size*.71){
          const rx=x+rnd(-.11,.11),rz=z+rnd(-.11,.11);
          if(edge(rx,rz)>[.4,-.05,-.41][pass])continue;
          oval(c,rx,rz,size*rnd(.93,1.44),size*rnd(.76,1.28),choose([['#ccdb60a8','#cbd75da8','#ebd8769e'],['#f3d587d1','#f3d587cf','#eed178c2'],['#ffe2a5ad','#fbe0a2c9','#ffdc9cd4']][pass]),rnd(-.41,.42));
        }
      }
    }
    for(let i=0;i<16000;i++){
      const x=rnd(-15.6,15.6),z=rnd(-15.6,15.6),d=edge(x,z),s=rnd(.014,.089);
      if(d<0){
        oval(c,x,z,s*1.39,s*.8,choose(['#f5be773b','#fbeabb6e','#c4904829','#edb56951','#fffee46d']),rnd(-1,1));
        if(rnd()<.04){
          const k=s*2.8;
          oval(c,x,z,k,k*.62,'#da9c539c',-.19);oval(c,x-.03,z+.018,k*.83,k*.52,'#ffedae',-.19);
        }
      } else {
        const color=choose(['#e8f26477','#7db840aa','#609b4073','#d9ea61b5']);
        oval(c,x,z,s*1.5,s*.54,color,rnd(-1,1));oval(c,x+.055,z,s,s*.41,color,.73);
      }
    }
    for(const [x,z,a,b,opacity] of shade){
      c.save();c.translate(x,z);c.scale(a,b);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(79,42,15,'+opacity+')');g.addColorStop(.44,'rgba(98,54,17,'+opacity+')');g.addColorStop(1,'rgba(120,67,18,0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
  });
  const ground=mesh(new T.PlaneGeometry(42,42,42,42),new T.MeshLambertMaterial({map:turf}),false,true,false);
  ground.name='The green';ground.rotation.x=-PI*.5;
  // The visible meadow continues beyond the play fence.
  const meadow=mesh(new T.PlaneGeometry(96,96,12,12),new T.MeshLambertMaterial({color:0xa5ca5a}),false,false,true);
  meadow.rotation.x=-PI*.5;meadow.position.y=-.1;
  for(let i=0;i<1780;i++){
    const x=rnd(-14.5,14.5),z=rnd(-14.5,14.5),e=edge(x,z);
    if(e<.25||solids.some(b=>Math.abs(x-b.x)<b.w*.5&&Math.abs(z-b.z)<b.d*.5))continue;
    const s=rnd(.085,.26);
    for(let j=-1;j<=1;j++){
      const a=rnd(0,TAU),u=s*Math.sin(a),v=s*Math.cos(a);
      tri(garden,[x-u*.25,-.017,z-v*.25],[x+u*j,s*rnd(.6,1.34),z+v*j],[x+u*.27,-.017,z+v*.27],choose([0xd4ea53,0xb7dd34,0x82ba34,0x65a13b,0xa6d337]));
    }
    if(i%16===0){
      const hue=choose([0xfffbda,0xfe915a,0xfff7dc,0xffb1be,0xffdf33]);
      const h=s+.134;
      rod(garden,[x,0,z],[x,h,z],.016,0x5c9b3a,pin);
      for(let k=0;k<5;k++){
        const a=TAU*k/5;
        orb(garden,x+.074*Math.cos(a),h+Math.sin(a)*.051,z+.054*Math.sin(a),.061,.05,.059,hue,0,0,0,berry);
      }
      orb(garden,x,h+.012,z,.05,.05,.05,0xffb50d,0,0,0,berry);
    }
  }
  // Low blossoms sit where the turf meets the fruit wheels and crates.
  for(const [x,z] of [[-9,-4.22],[-7.7,-4.17],[7.66,-1.85],[10.82,-.48],[-6.02,.01],[5.19,4.98],[-3.65,-8.22],[4.89,9.62],[-6.12,4.56],[-10,1.25]]){
    for(let k=0;k<12;k++){
      const a=rnd(0,TAU),u=rnd(.2,.84),X=x+Math.cos(a)*u,Z=z+Math.sin(a)*u,h=rnd(.086,.23),col=k%3?0x87b534:0x6cab38;
      orb(garden,X,h*.47,Z,h*.62,h,h*.58,col,.23,a,.52,bud);
      if(k%4===0){
        const tint=k?0xfffcdb:0xffb23b;
        rod(garden,[X,0,Z],[X,h*1.48,Z],.015,0x5e9833,pin);
        for(let i=0;i<5;i++)orb(garden,X+Math.cos(TAU*i/5)*.078,h*1.48+Math.sin(TAU*i/5)*.033,Z+Math.sin(TAU*i/5)*.058,.07,.042,.068,tint,0,0,0,bud);
        orb(garden,X,h*1.48+.027,Z,.051,.042,.046,0xffb033,0,0,0,bud);
      }
    }
  }
  finish();
  // Airborne pollen. A single draw call with a slow drift.
  const particles=new T.BufferGeometry(),dust=[];
  for(let i=0;i<123;i++)dust.push(rnd(-15,15),rnd(.3,6.2),rnd(-15,15));
  particles.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  const pollen=new T.Points(particles,new T.PointsMaterial({size:.052,color:0xfff3ad,transparent:true,opacity:.81,depthWrite:false}));
  pollen.userData.clean=true;world.add(pollen);
  return {solids,tick(t){
    for(const rotor of wind)rotor.rotation.z=-t*.295;
    sky.offset.x=t*.0017;
    pollen.rotation.y=t*.034;pollen.position.y=Math.sin(t*1.14)*.34;
  }};
};
})();
