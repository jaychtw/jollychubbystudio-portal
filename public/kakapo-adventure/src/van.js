/* The cargo bay. Dimensions in metres. All surface detail is synthesized locally. */
(() => {
'use strict';
const T=THREE, {PI,sin,cos,abs,min,max,pow}=Math, V=T.Vector3;
const clamp=x=>min(1,max(x,0)),ease=x=>clamp(x)**2*(3-2*clamp(x)), lerp=(a,b,t)=>a+(b-a)*t;
window.makeVan=function(scene) {
 let seed=120943;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group;a.position.set(x,y,z);parent.add(a);return a};
 const root=group(scene),fixed=group(root), cargo=group(root), cage=group(root),gate=group(cage,-.47,.024,-.45),
  box=group(root),strap=group(root),wheel=group(root), left=group(root,-1.379,0,-.006),right=group(root,1.379,0,-.006), latch=group(right,-1.359,.83,.115);
 function mesh(parent,geo,mat,x=0,y=0,z=0){
   const m=new T.Mesh(geo,mat);
   m.position.set(x,y,z); parent.add(m);m.receiveShadow=!mat.transparent;m.castShadow=!mat.transparent; return m;
 }
 // Chamfered box with face-continuous highlights and UVs.
 function block(parent,mat,x,y,z,w,h,d,r=0){
   const g=new T.BoxGeometry(w,h,d,r?5:1,r?5:1,r?5:1);
   if(r>0){
     const a=g.attributes.position,n=g.attributes.normal,v=new V,b=new V,ext=new V(w/2,h/2,d/2);
     r=min(r,.495*w,.495*h,.495*d);
     for(let i=0;i<a.count;i++){
       v.fromBufferAttribute(a,i); b.copy(v);
       for(const k of ['x','y','z']){
         if(abs(v[k])<ext[k]*.999) v[k]=Math.sign(v[k])*(ext[k]-(abs(v[k])>ext[k]*.5?.48:1)*r);
         b[k]=Math.sign(v[k])*min(abs(v[k]),ext[k]-r);
       }
       v.sub(b).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(b);a.setXYZ(i,v.x,v.y,v.z);
     }
   }
   if(mat.map&&z>0){
     // Reverse UVs between stamped sections to break up repeating wear.
     const u=g.attributes.uv, flipX=sin(23*x+9*z)<0,flipY=cos(19*y+7*z)<0;
     for(let i=0;i<u.count;i++)u.setXY(i,flipX?1-u.getX(i):u.getX(i),flipY?1-u.getY(i):u.getY(i));
   }
   return mesh(parent,g,mat,x,y,z);
 }
 function cyl(parent,mat,x,y,z,r,h,axis='y',n=12,base=r){
   let m=mesh(parent,new T.CylinderGeometry(r,base,h,n),mat,x,y,z);
   if(axis==='x')m.rotation.z=PI/2;
   if(axis==='z')m.rotation.x=PI/2;
   return m;
 }
 function wire(parent,mat,ps,r,soft=false,n=7){
   let curve;
   if(soft)curve=new T.CatmullRomCurve3(ps.map(p=>new V(...p)));
   else {curve=new T.CurvePath; for(let i=1;i<ps.length;i++)curve.add(new T.LineCurve3(new V(...ps[i-1]),new V(...ps[i])))}
   return mesh(parent,new T.TubeGeometry(curve,soft?ps.length*4:ps.length-1,r,n,false),mat);
 }
 function torus(parent,mat,x,y,z,r,t,n=32,arc=PI*2){
   return mesh(parent,new T.TorusGeometry(r,t,10,n,arc),mat,x,y,z)
 }
 function outline(s,w,h,r,x=0,y=0){
    let l=x-w/2,b=y-h/2,t=y+h/2,q=x+w/2;
    return s.moveTo(l+r,b).lineTo(q-r,b).quadraticCurveTo(q,b,q,b+r).lineTo(q,t-r).quadraticCurveTo(q,t,q-r,t).lineTo(l+r,t).quadraticCurveTo(l,t,l,t-r).lineTo(l,b+r).quadraticCurveTo(l,b,l+r,b);
 }
 function panel(parent,mat,x,y,z,w,h,r,d,hole,bevel=.005) {
    let s=outline(new T.Shape(),w,h,r);
    if(hole)s.holes.push(outline(new T.Path(),...hole));
    let g=new T.ExtrudeGeometry(s,{curveSegments:5,depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
    let a=g.attributes.position,u=g.attributes.uv;
    for(let i=0;i<a.count;i++)u.setXY(i,a.getX(i)/w+.5,a.getY(i)/h+.5);
    return mesh(parent,g,mat,x,y,z);
 }
 // Batch changing rigid parts independently. Discard intermediate geometry.
 function merge(p,fade=false) {
   const data=new Map(),old=[];
   p.updateWorldMatrix(true,true);const inv=p.matrixWorld.clone().invert();
   p.traverse(o=>{
     if(!o.isMesh||o.material.transparent||o.userData.skip)return;
     let a=data.get(o.material); if(!a)data.set(o.material,a={v:[],n:[],u:[],i:[],s:false});
     let g=o.geometry;g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
     const {position,normal,uv}=g.attributes,base=a.v.length/3;
     for(let i=0;i<position.count;i++){
       a.v.push(position.getX(i),position.getY(i),position.getZ(i));a.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));a.u.push(uv.getX(i),uv.getY(i));
     }
     if(g.index){for(let i of g.index.array)a.i.push(base+i)}
     else for(let i=0;i<position.count;i++)a.i.push(base+i);
     a.s||=o.castShadow;old.push(o);
   });
   old.forEach(o=>{o.removeFromParent();o.geometry.dispose()});
   for(let [m,a] of data){
      const g=new T.BufferGeometry();
      for(let [id,arr,b] of [['position',a.v,3],['normal',a.n,3],['uv',a.u,2]])g.setAttribute(id,new T.Float32BufferAttribute(arr,b));
      g.setIndex(a.i);
      if(fade)m=m.clone();
      let o=mesh(p,g,m);o.userData.skip=true;o.castShadow=a.s;
   }
 }
 function canvas(N=512,M=N){
    const c=document.createElement('canvas');c.width=N;c.height=M;return c.getContext('2d')
 }
 function texture(ctx,grayscale=false){
    const t=new T.CanvasTexture(ctx.canvas);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(!grayscale)t.colorSpace=T.SRGBColorSpace;return t;
 }
 const noise=Float32Array.from({length:65536},()=>rand()*2-1);
 function fb(x,y){
   let ix=Math.floor(x),iy=Math.floor(y);const dx=x-ix,dy=y-iy;
   let k=(ix+256*iy)&65535;
   return lerp(lerp(noise[k],noise[k+1&65535],dx),lerp(noise[k+256&65535],noise[k+257&65535],dx),dy);
 }
 function surface(kind){
   const floor=kind==='floor',wood=kind==='wood',red=kind==='red',n=floor?1024:512;
   const c=canvas(n),h=canvas(n),pix=c.createImageData(n,n),z=h.createImageData(n,n),a=pix.data,b=z.data;
   for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
     const u=i/n,v=j/n,r=rand()-.5;
     const dark=fb(u*6,v*5),grain=fb(37*u,32*v),crust=fb(152*u,129*v);
     const edge=min(u,v,1-u,1-v), seam=clamp(1-edge*31);
     let dirt=dark*.32+grain*.24+crust*.24+.29*r+fb(81*u,5*v)*.12;
     let m=173+73*dirt-34*seam-22*clamp(1-v*4);
     const rust=clamp((dirt+seam*.28+.1*fb(u*20,v*3)-.46)*8);
     if(wood){
        const g=v+fb(4*u,2*v)*.04+sin(u*8)*.01;
        m+=55*fb(u*4,g*111)+20*fb(14*u,g*302)+25*sin(g*129+dark*6);
        a[k]=m*1.09;a[k+1]=m*.82;a[k+2]=m*.56;
     }else if(red){
        a[k]=lerp(m*1.13,142,rust);a[k+1]=lerp(m*.283,101,rust);a[k+2]=lerp(m*.239,74,rust);
     }else{
        if(floor)m+=37*fb(u*172,v*17)+19*crust+20*r-35*abs(u-.5);
        a[k]=lerp(m*.975,98,rust);a[k+1]=lerp(m,57,rust);a[k+2]=lerp(m*.982,31,rust);
     }
     a[k+3]=b[k+3]=255;b[k]=b[k+1]=b[k+2]=128+60*crust+47*r-rust*47+40*grain+(wood?fb(4*u,v*152)*46:0);
   }
   c.putImageData(pix,0,0);h.putImageData(z,0,0);
   // Fine abrasion, edge chips and runoff.
   for(let i=0;i<(floor?5700:1300);i++){
      const x=rand()*n,y=rand()*n,sz=rand()**4*46,dir=wood?rand()*.08:floor?1.56+rand()*.4:rand()*PI;
      c.strokeStyle=rand()>.55?'rgba(255,255,248,.4)':'rgba(30,21,13,.38)';
      c.lineWidth=.3+rand()**4*1.6;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+sz*cos(dir),y+sz*sin(dir));c.stroke();
   }
   for(let i=0;i<300;i++){
      let x=rand()*n,y=rand()*n;if(i%2)y=(rand()<.5?0:n)+rand()*21-10;else x=(rand()<.5?0:n)+rand()*21-10;
      c.fillStyle=rand()>.5?'rgba(59,32,18,.55)':'rgba(210,188,157,.36)';
      c.fillRect(x,y,rand()*6,rand()*4);
   }
   const bumpMap=texture(h,true);
   return {map:texture(c),bumpMap,roughnessMap:bumpMap,bumpScale:wood?.005:.0028};
 }
 const enamel=surface('metal'),oak=surface('wood'),paint=surface('red'),deck=surface('floor');
 function std(color,roughness=.6,metalness=.1,maps={}){return new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.34,...maps})}
 const steel=std(0xc9c7bb,1.05,.38,enamel), dark=std(0x38352f,.61,.47),
 trim=std(0x6e6d65,1.05,.63,enamel), silver=std(0xababa3,.33,.68),
 rubber=std(0x181918,.91,0), gap=std(0x0a0a09,.88,.01),wood=std(0xb2987e,1.65,.02,oak),
 red=std(0xd5b9a8,.93,.18,paint),wireMat=std(0x6e5642,.53,.69), brass=std(0x9e7a55,.54,.53);
 function spriteTex(inner=.06,shadow=false) {
  let c=canvas(128),g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');g.addColorStop(inner,'rgba(255,255,255,.78)');g.addColorStop((1+inner)*.5,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128);return texture(c,true);
 }
 const haze=spriteTex(),occlusion=spriteTex(.44);
 function glow(p,x,y,z,w,h,color,opacity){
   let m=new T.Sprite(new T.SpriteMaterial({map:haze,color,transparent:true,blending:T.AdditiveBlending,opacity,depthWrite:false,fog:false}));
   m.position.set(x,y,z);m.scale.set(w,h,1);p.add(m);return m;
 }
 function contact(p,x,y,z,w,d,opacity=.8){
    let m=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:occlusion,color:0x050301,transparent:true,depthWrite:false,opacity}),x,y,z);
    m.rotation.x=-PI/2;return m;
 }
 const matFloor=std(0xada99c,.89,.47,deck);
 // Form the floor from a ribbed cross section to keep reflections uninterrupted.
 {
   const pos=[],uv=[],idx=[];
   for(let n=0,i=0;n<34;n++){
     for(const [s,y] of [[0,-.010],[.14,-.01],[.22,-.009],[.27,-.003],[.30,0],[.37,.0006],[.87,.0006],[.93,0],[.98,-.007],[1,-.01]]){
       let u=(n+s)/34;
       pos.push((u-.5)*3.31,y,0,(u-.5)*3.31,y,6.6);uv.push(u,.013,u,.995);
       if(i>0)idx.push(i-2,i-1,i,i,i-1,i+1);i+=2;
     }
   }
   let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(fixed,g,matFloor);
 }
 block(fixed,trim,0,-.044,.012,3.31,.088,.092,.012);
 block(fixed,gap,0,-.12,.06,3.3,.15,.18,.015);
 for(let i=-13;i<=13;i+=2)cyl(fixed,silver,i*.094,.002,.021,.012,.006,'y',6);
 // Interior panels, pressed vertical struts and perforated tie-down tracks.
 for(let s of [-1,1]){
    block(fixed,rubber,s*1.653,1.17,3.3,.041,2.376,6.6);
    block(fixed,trim,s*1.59,.054,3.3,.128,.08,6.6,.012);
    block(fixed,steel,s*1.545,2.272,3.3,.26,.122,6.6,.033).rotation.z=s*-.78;
    for(let i=0;i<6;i++){
      let z=.64+1.095*i;
      block(fixed,steel,s*1.635,1.17,z,.043,2.28,1.08,.013);
      block(fixed,steel,s*1.59,1.15,z-.54,.108,2.18,.15,.024);
      block(fixed,trim,s*1.526,1.15,z-.54,.027,2.1,.029,.006);
      for(let y of [.19,.72,1.52,2.01])cyl(fixed,dark,s*1.523,y,z-.58,.015,.03,'x',6);
      for(let y of [.61,1.65])block(fixed,steel,s*1.611,y,z,.044,.79,.82,.021);
    }
    block(fixed,dark,s*1.522,1.167,3.37,.04,.164,6.45,.007);
    for(let y of [1.119,1.224])block(fixed,silver,s*1.482,y,3.37,.049,.033,6.45,.006);
    for(let n=0;n<75;n++){
      const z=.221+.085*n; block(fixed,trim,s*1.481,1.174,z,.047,.091,.057);
      if(n%5===0)cyl(fixed,dark,s*1.451,1.221,z,.009,.015,'x',6);
    }
    block(fixed,steel,s*1.454,.167,2.5,.506,.39,1.28,.15);
    for(let k=0;k<7;k++)block(fixed,steel,s*1.202,.115,2.099+k*.133,.009,.208,.022,.004);
    contact(root,s*1.52,.006,2.5,1.03,2.08,.85);
 }
 block(fixed,trim,0,2.38,3.3,3.36,.077,6.6);
 for(let i=0;i<6;i++)block(fixed,steel,0,2.316,.33+i*1.16,3.14,.081,.178,.031);
 block(fixed,steel,0,1.17,6.6,3.3,2.37,.05);
 panel(fixed,steel,0,1.18,-.071,3.36,2.36,.23,.175,[2.765,2.103,.172,0,-.134],.018);
 panel(fixed,dark,0,1.038,.111,2.862,2.182,.17,.023,[2.748,2.074,.14],.009);
 panel(fixed,trim,0,1.039,.13,2.889,2.227,.18,.037,[2.841,2.171,.15],.004);
 // Rounded door returns, molded rubber gaskets, rain on dark glass.
 const glassCtx=canvas(512,384);
 for(let i=0;i<2300;i++){
   const x=rand()*512,y=rand()*384,r=.4+rand()**3*2;
   glassCtx.fillStyle='rgba(110,130,145,.52)';glassCtx.beginPath();glassCtx.ellipse(x,y,r,r*1.27,0,0,PI*2);glassCtx.fill();
   glassCtx.fillStyle='rgba(234,248,255,.87)';glassCtx.fillRect(x-.45*r,y+.41*r,r*.85,r*.62);
   if(i%55===0)glassCtx.fillRect(x,y-rand()*88,.9,58);
 }
 const glass=new T.MeshStandardMaterial({color:0x425972,roughness:.19,metalness:.37,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide,envMapIntensity:.23});
 const drops=new T.MeshBasicMaterial({map:texture(glassCtx),opacity:.245,transparent:true,depthWrite:false,side:T.DoubleSide});
 const lamps=[];
 const brakeSpill=new T.MeshBasicMaterial({map:haze,color:0xff4c2c,depthWrite:false,blending:T.AdditiveBlending,transparent:true,opacity:0,side:T.DoubleSide});
 for(let s of [-1,1]){
   let p=s<0?left:right,x=-.684*s;
   panel(p,steel,x,1.045,-.057,1.342,2.04,.098,.116,[1.023,.847,.099,0,.453],.011);
   panel(p,trim,x,1.494,.064,1.14,.965,.13,.022,[1.013,.85,.088],.012);
   panel(p,rubber,x,1.494,.087,1.05,.896,.108,.022,[.969,.808,.072],.009);
   panel(p,glass,x,1.494,.067,1.022,.856,.088,.001,null,0);
   panel(p,drops,x,1.494,.071,1.022,.856,.088,.001,null,0);
   panel(p,trim,x,.405,.058,1.08,.612,.072,.016,[1.021,.557,.043],.008);
   panel(p,steel,x,.402,.064,1.023,.551,.04,.013,null,.006);
   block(p,dark,-s*1.34,1.04,.074,.041,1.973,.023,.006);
   for(let h of [.285,.76,1.167,1.73,1.898]){
     cyl(p,brass,-1.307*s,h,.086,.019,.026,'z',8);
     cyl(p,silver,-1.307*s,h,.102,.011,.014,'z',6);
   }
   for(let h of [.36,1.55]){
     block(p,dark,-s*.064,h,.071,.108,.198,.039,.005);
     cyl(fixed,trim,1.382*s,h,.111,.036,.205);
     cyl(fixed,silver,1.382*s,h,.117,.038,.035);
   }
   for(let h of [.218,.41,.637,1.19,1.398,1.632,1.858,2.06]){
     panel(fixed,trim,1.534*s,h,.108,.137,.153,.037,.011,null,.007);
     panel(fixed,gap,1.534*s,h,.12,.115,.128,.032,.003,null,.005);
   }
   for(let k=0;k<4;k++)cyl(fixed,dark,1.445*s,.26+.563*k,.158,.013,.021,'z',7);
   block(fixed,dark,s*1.537,.888,.139,.108,.247,.069,.02);
   const tail=std(0x82190c,.3,0,{emissive:0xff2110});tail.emissiveIntensity=.08;
   block(fixed,tail,s*1.537,.889,.179,.088,.199,.044,.021);
   lamps.push({mat:tail,glow:glow(root,s*1.537,.886,.22,.55,.69,0xff2d14,.36)});
   mesh(root,new T.PlaneGeometry(2.25,.63),brakeSpill,s*1.503,.887,.484).rotation.y=-s*PI/2;
   mesh(root,new T.PlaneGeometry(.735,1.32),brakeSpill,s*1.273,.011,.154).rotation.x=-PI/2;
   contact(root,s*1.39,.006,.26,1.26,1.15);
 }
 // Cast handle and sprung center lock. Separate tread responds to Kapo's weight.
 const tread=group(latch);
 block(left,dark,1.19,.83,.086,.31,.193,.042,.014);
 panel(left,trim,1.19,.83,.1,.307,.192,.041,.017,[.238,.115,.019]);
 block(right,trim,-1.31,1.032,.108,.033,1.946,.037,.009);
 cyl(right,brass,-1.279,1.024,.111,.018,1.914,'y',14);
 for(let h of [.201,.698,1.034,1.887]){
   block(right,trim,-1.272,h,.129,.134,.056,.04,.009);
   cyl(right,silver,-1.227,h,.153,.012,.013,'z',6);
 }
 block(tread,brass,.017,-.058,.03,.198,.132,.113,.015);
 block(tread,silver,-.014,-.012,.205,.372,.025,.414,.009);
 for(let s of [-1,1])block(tread,brass,s*.147,-.067,.181,.022,.042,.307,.01).rotation.x=-.22;
 for(let i=0;i<6;i++)block(tread,dark,-.147+.05*i,.002,.247,.015,.005,.306);
 cyl(tread,brass,-.189,-.052,.075,.029,.29,'x');
 block(tread,dark,-.322,-.05,.075,.115,.067,.081,.012);
 // Low shipping crate, cleats, steel protectors, marks and nails.
 const crate=group(cargo,-.94,0,4.39);
 block(crate,dark,0,.177,0,1.054,.334,.821);
 for(let s of [-1,1]){
   for(let i=0;i<3;i++){
     block(crate,wood,0,.068+i*.11,.429*s,1.066,.107,.035,.006);
     block(crate,wood,.543*s,.068+i*.11,0,.038,.107,.885,.005);
   }
   for(let z of [-.412,.412]){
      block(crate,brass,.55*s,.173,z,.035,.327,.08,.005);
      block(crate,trim,.518*s,.173,Math.sign(z)*.45,.094,.327,.023,.006);
      for(let h of [.071,.28]){
        cyl(crate,dark,.571*s,h,z,.009,.015,'x',9);
        cyl(crate,dark,.519*s,h,.464*Math.sign(z),.009,.012,'z',9);
      }
   }
   for(let y of [.046,.299]){
     block(crate,wood,0,y,.459*s,.937,.087,.035,.006);
     block(crate,wood,.568*s,y,0,.023,.087,.745,.004);
   }
   for(let x of [-.266,.272])block(crate,trim,x,.169,s*.478,.045,.304,.007);
   block(crate,wood,0,.342,.219*s,1.128,.036,.435,.005);
   block(crate,dark,.574*s,.18,.014,.015,.043,.253,.006);
 }
 contact(root,-.94,.003,4.39,1.84,1.46);
 // Cage. The near wall thins to reveal Kapo when the camera is directly behind.
 const nearWall=group(cage), top=group(cage), sideGate=group(cage,.47,0,.45);
 block(cage,trim,0,.017,0,.968,.032,.922,.012);
 block(cage,wood,0,.032,0,.908,.017,.885,.006);
 for(let s of [-1,1]){
    for(let h of [.064,.754]) block(cage,wireMat,s*.472,h,0,.032,.036,.928,.012);
    for(let z of [-.45,.45])cyl(cage,wireMat,s*.47,.41,z,.015,.73);
    const p=s>0?sideGate:cage,x=s>0?0:-.47,z=s>0?-.45:0;
    for(let j=0;j<13;j++)cyl(p,wireMat,x,.406,z+.071*(j-6),.0047,.69,'y',7);
    for(let j=0;j<9;j++)cyl(p,wireMat,x,.091+.079*j,z,.0047,.9,'z',7);
    if(s>0){
      for(let h of [.147,.635])cyl(sideGate,brass,0,h,0,.022,.108);
      cyl(sideGate,wireMat,0,.406,-.89,.011,.676);
    }
 }
 for(let i=0;i<12;i++){
   cyl(top,wireMat,0,.757,(i-5.5)*.075,.0047,.94,'x',7);
   cyl(top,wireMat,(i-5.5)*.075,.757,0,.0047,.898,'z',7);
 }
 for(let [p,x,y,z] of [[gate,.462,0,0],[nearWall,0,0,.451]]){
    for(let j=0;j<12;j++)cyl(p,wireMat,x+(j-5.5)*.078,.393,z,.0046,.688,'y',7);
    for(let j=0;j<9;j++)cyl(p,wireMat,x,.069+.08*j,z,.0047,.918,'x',7);
    for(let xx of [-.454,.454])cyl(p,brass,x+xx,.39,z,.011,.7);
    for(let yy of [.05,.735])cyl(p,wireMat,x,yy,z,.014,.937,'x');
 }
 for(let h of [.148,.636])cyl(cage,brass,-.47,h,-.45,.021,.115);
 block(gate,brass,.873,.326,-.013,.115,.141,.056,.01);
 block(gate,dark,.91,.326,-.058,.146,.033,.028,.006);
 const cShadow=contact(root,-.75,.004,3.4,1.52,1.25);
 // Toolbox with worn red enamel, folded lid, plated clasps and rubber grip.
 block(box,red,0,.163,0,.525,.314,.779,.029);
 block(box,dark,0,.31,0,.537,.021,.794,.008);
 block(box,red,0,.379,0,.544,.126,.806,.048);
 for(let s of [-1,1]){
    block(box,trim,-.274,.302,.235*s,.019,.149,.069,.006);
    block(box,silver,-.29,.317,.235*s,.017,.065,.055,.006);
    cyl(box,brass,-.292,.288,.235*s,.012,.076,'z');
    for(let y of [.251,.358])cyl(box,dark,-.304,y,.235*s,.007,.012,'x',7);
    block(box,dark,.014,.439,s*.159,.091,.022,.075,.007);
    cyl(box,silver,.014,.485,s*.159,.015,.103);
    for(let k of [-1,1])block(box,brass,.254*k,.047,.353*s,.027,.064,.071,.009);
 }
 cyl(box,dark,.014,.543,0,.026,.323,'z');
 block(box,brass,-.267,.174,-.035,.007,.066,.144);
 block(box,trim,-.271,.174,-.035,.005,.051,.13);
 const bShadow=contact(root,0,.008,0,.88,1.36),pad=contact(root,1.389,.368,2.5,.52,1.14,.91);
 let hook=group(root,.935,.684,2.717);
 const cord=std(0xffd65d,1.15,.035,{...enamel,emissive:0x462300,emissiveIntensity:.55}),fray=std(0xf6d692,.84,.01);
 for(let z of [2.27,2.72]){

    wire(strap,cord,[[1.47,1.218,z],[1.079,.808,z],[1.013,.76,z],[.984,.654,z],[1.055,.386,z],[1.247,.35,z]],.014,true);
    wire(strap,dark,[[1.411,1.163,z],[1.472,1.218,z],[1.492,1.19,z],[1.469,1.162,z],[1.438,1.181,z]],.009,true);
    wire(strap,brass,[[.995,.757,z],[.934,.692,z],[.936,.647,z],[.973,.648,z],[.999,.667,z]],.014,true);
    for(let i=0;i<28;i++)cyl(strap,brass,1.083+i*.013,.815+i*.0136,z,.0148,.003).rotation.z=-.75;
    for(let i=0;i<7;i++)wire(strap,fray,[[.987,.725,z],[.956,.738+rand()*.045,z+rand()*.031-.015],[.905+rand()*.059,.717+rand()*.05,z+rand()*.05-.025]],.0017);
 }
 // Tire cross-section lathed for a rolled sidewall. Split chevron tread.
 const tyre=std(0x525250,1.38,.05,enamel),alloy=std(0xb49d82,.86,.62,enamel);
 let points=[[.202,-.083],[.206,-.105],[.253,-.123],[.3,-.125],[.353,-.122],[.382,-.107],[.397,-.083],[.399,.081],[.384,.108],[.358,.125],[.293,.123],[.228,.113],[.202,.096],[.202,-.083]];
 mesh(wheel,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),56),tyre);
 for(let i=0;i<47;i++){
    const a=PI*2*i/47;
    for(let s of [-1,1]){
      let m=block(wheel,tyre,.397*sin(a),s*.062,.397*cos(a),.032,.087,.016);
      m.rotation.order='YXZ';m.rotation.y=a;m.rotation.z=s*.34;
    }
 }
 for(let s of [-1,1]){
   for(let d of [.217,.234,.315,.363])torus(wheel,rubber,0,.122*s,0,d,.003,48).rotation.x=PI/2;
   torus(wheel,silver,0,.096*s,0,.21,.011,48).rotation.x=PI/2;
   torus(wheel,brass,0,.076*s,0,.163,.014,48).rotation.x=PI/2;
   cyl(wheel,alloy,0,.056*s,0,.185,.034,'y',48);
   cyl(wheel,dark,0,.081*s,0,.083,.052,'y',32);
   cyl(wheel,gap,0,.112*s,0,.061,.021,'y',32);
   for(let i=0;i<10;i++) {
     let a=i*PI/5;
     cyl(wheel,gap,.128*sin(a),s*.08,.128*cos(a),.022,.014,'y',10);
     if(i%2===0)cyl(wheel,brass,.086*sin(a),s*.111,.086*cos(a),.013,.026,'y',6);
   }
 }
 const tyreShadow=contact(root,0,.005,0,1.19,1.28);
 // Ceiling luminaire, cage guard, kick and bounce. One shadow map.
 const bulb=std(0xf4c790,.56,.02,{emissive:0xffc678,emissiveIntensity:3.9});
 cyl(fixed,dark,0,2.263,.739,.151,.097,'y',32);
 cyl(fixed,silver,0,2.221,.739,.132,.024,'y',32);
 const lamp=mesh(fixed,new T.SphereGeometry(.113,28,12),bulb,0,2.207,.739);
 lamp.scale.y=.50;lamp.castShadow=false;
 for(let i of [-1,0,1])wire(fixed,dark,[[.058*i,2.225,.624],[.058*i,2.16,.642],[.058*i,2.142,.739],[.058*i,2.16,.829],[.058*i,2.225,.848]],.004,true);
 torus(fixed,brass,0,2.177,.739,.113,.005,36).rotation.x=PI/2;
 const halo=glow(root,0,2.113,.79,1.19,.85,0xffaa58,.62);
 let sky=new T.HemisphereLight(0xb4c9dd,0xb39a81,.85);root.add(sky);
 let tungsten=new T.PointLight(0xffcb92,1.8,4.8,1.8);tungsten.position.set(0,2.044,.856);root.add(tungsten);
 let wash=new T.PointLight(0xbcdafc,3.2,5.8,1.5);wash.position.set(-.299,1.79,4.771);root.add(wash);
 let moon=new T.SpotLight(0xa9d9ff,26,9,.71,.68,1.6);
 moon.position.set(.541,1.911,.215);moon.target.position.set(-.092,.06,2.893);
 moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.bias=-.00036;moon.shadow.normalBias=.009;moon.shadow.camera.near=.09;moon.shadow.camera.far=7;
 root.add(moon,moon.target);
 // Translucent dusty light cone with a noise-broken penumbra.
 const veil=canvas(256);let d=veil.createImageData(256,256);
 for(let y=0,k=0;y<256;y++)for(let i=0;i<256;i++,k+=4){
   let v=y/255,u=i/255,r=(u-.5)/(.24+.73*v),f=pow(clamp(1-abs(r)*2),2)*sin(PI*pow(v,.54));
   d.data[k]=d.data[k+1]=d.data[k+2]=255;
   d.data[k+3]=255*clamp(f*(1.33+.47*fb(r*27,v)+.28*fb(r*8,v*4)+rand()*.087));
 }
 veil.putImageData(d,0,0);
 let rayMat=new T.MeshBasicMaterial({map:texture(veil),depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xb4dafa,opacity:.3,side:T.DoubleSide});
 const ray=mesh(root,new T.PlaneGeometry(2.93,3.19),rayMat,.404,1.037,1.172);ray.rotation.x=-.828;ray.rotation.z=.114;
 let diff=glow(root,.486,1.771,.163,1.86,1.1,0xaedfff,.34);
 const pts=new T.BufferGeometry(),arr=new Float32Array(3*120);
 for(let i=0;i<arr.length;i+=3) {arr[i]=rand()*1.71-.605;arr[i+1]=rand()*1.68+.1;arr[i+2]=rand()*1.892+.151}
 pts.setAttribute('position',new T.BufferAttribute(arr,3));
 let dust=new T.Points(pts,new T.PointsMaterial({size:.0044,color:0xc6e8ff,opacity:.46,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));root.add(dust);
 // Draw batches. Fading parts retain private materials.
 for(let p of [fixed,box,wheel,strap,tread,left,right])merge(p);
 for(let p of [cargo,nearWall,top,gate,sideGate,cage])merge(p,true);
 function alpha(p,v){
   p.visible=v>.005;
   if(!p.visible)return;
   for(let o of p.children)if(o.isMesh){
      let m=o.material;
      if(m.transparent!==(v<.995)){m.transparent=v<.995;m.depthWrite=!m.transparent;m.needsUpdate=true}
      m.opacity=v;
   }
 }
 const tmp=new V();
 let released=0;
 function update({t=0,dt=0,rock=0,fall=0,snaps=0,slide=0,stomp=0,open=0,shake=0,exit=0,camera}={}){
   const f=ease(fall/.583),drop=ease((fall-.41)/.255);
   const recoil=sin(clamp((fall-.66)/.34)*PI*2)*pow(1-clamp((fall-.66)/.34),1.4);
   cage.position.set(-.94+.19*f,.36*(1-drop)+.093*sin(PI*f)+.103*abs(rock)*(1-f)+.104*abs(recoil),4-.6*f);
   cage.rotation.z=-.228*rock*(1-f)+.23*sin(PI*f)-.151*recoil;
   cage.rotation.x=-.38*sin(PI*drop)+.16*recoil;
   gate.rotation.y=1.432*ease((fall-.581)/.388)+.117*sin(PI*clamp((fall-.75)/.25));
   sideGate.rotation.y=-1.516*ease((fall-.66)/.302)-.168*sin(PI*clamp((fall-.832)/.168));
   cShadow.material.opacity=.8*drop;
   let v=1;
   if(camera){
     tmp.copy(camera.position);root.worldToLocal(tmp);
     // A close chase camera may pass through the crate during the release.
     v=ease((Math.hypot((tmp.x-cage.position.x)*1.4,tmp.z-cage.position.z)-.84)/.78);
     v*=1-(1-ease((tmp.x+.19)/.39))*(1-ease((tmp.z-3.8)/.49))*.88;
     if(tmp.z<cage.position.z+.37&&fall>=.95)v=0;
     v=lerp(1,v,ease((fall-.78)/.22));
   }
   alpha(nearWall,.235*v);alpha(top,.64*v);alpha(cage,v);alpha(gate,v);
   alpha(sideGate,v*(1-.86*ease((fall-.86)/.14)));alpha(cargo,v);
   const s=ease(slide/.755),out=ease((slide-.196)/.285),j=sin(PI*clamp((slide-.481)/.306)*2);
   box.position.set(1.28-2.46*s,.357*(1-out)+.004+.058*sin(PI*out)+.039*abs(j),2.5-.92*s-.401*sin(s*PI)-.292*sin(PI*clamp((slide-.248)/.707)));
   box.rotation.y=-.304*sin(PI*s)-.16*s;box.rotation.z=sin(PI*out)*.27+j*.09;
   bShadow.position.x=box.position.x;bShadow.position.z=box.position.z;
   bShadow.material.opacity=.19+.72*out;pad.material.opacity=.91*(1-out);
   // The broken cord pivots from the rail, snaps upward and hangs clear.
   released=snaps>=3?min(1,released+dt*2.35):0;
   const slack=.014*snaps+.096*shake;
   const twist=slack+.573*ease(released*2.25)+.301*sin(PI*released*2)*(1-released);
   strap.rotation.z=twist;
   strap.position.set(1.47-1.47*cos(twist)+1.218*sin(twist),1.218-1.47*sin(twist)-1.218*cos(twist),0);
   const tip=ease((slide-.582)/.418);
   wheel.rotation.x=PI*.5*(1-tip);wheel.rotation.z=-.264*(1-tip);wheel.rotation.y=.51*(1-tip);
   const ny=abs(tmp.set(0,1,0).applyQuaternion(wheel.quaternion).y);
   wheel.position.set(-1.10+.72*tip,.13*ny+.40*Math.sqrt(max(0,1-ny*ny))-.023*sin(PI*tip),.63+.10*tip);
   tyreShadow.position.x=wheel.position.x;tyreShadow.position.z=wheel.position.z;
   tread.rotation.x=(.43+.86*ease(open*1.8))*stomp;tread.position.y=-.05*stomp;
   const swing=1.394*ease(open)+.132*sin(PI*clamp((open-.67)/.33));
   left.rotation.y=swing;right.rotation.y=-swing;
   brakeSpill.opacity=.31*open;
   for(let a of lamps){a.mat.emissiveIntensity=.062+open*4.6;a.glow.material.opacity=.029+open*.98}
   const fade=1-ease(exit),flicker=.981+.012*sin(44*t)+.006*sin(69*t)-.23*shake;
   tungsten.intensity=1.59*fade*flicker;halo.material.opacity=.64*flicker;
   wash.intensity=3.7*fade;sky.intensity=.898*fade;moon.intensity=(20.8+open*5)*fade;
   rayMat.opacity=.317*(1-open);diff.material.opacity=.279*(1-open);
   dust.position.x=.043*sin(1.56*t);dust.position.y=.058*sin(.7*t)+.07*shake; dust.position.z=.092*cos(t*.762);
 }
 update();
 return {root,cage,hook,latch,update};
};
})();
