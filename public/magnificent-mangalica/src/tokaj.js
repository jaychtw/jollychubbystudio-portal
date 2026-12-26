/* Tokaj Hill. Local metre coordinates, with north along -Z. The lit meadow, cellar
   walls and trees share a small set of buffers, so the terrain needs no shadow map. */
(function(){
'use strict';
window.makeTokaj=function makeTokaj(scene,camera,season,textures,low){
 const T=THREE,V=T.Vector3,PI=Math.PI,TAU=PI*2,{cos,sin,pow,abs,max,min,sqrt,floor}=Math;
 const bg=scene.background,fog=scene.fog;
 const root=new T.Group(); root.name='Tokaj • Hercegkút'; scene.add(root);
 const autumn=season===2,snow=season===3,summer=season===1,bounds=[-6.6,6.6,-3.2,3.2],items=[];
 let seed=791731;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const range=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)],clamp=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+t*(b-a);
 const C=(rgb,f=1)=>new T.Color(rgb).multiplyScalar(f);
 function hash(x,y){let n=Math.imul(x,668265263)^Math.imul(y,374761393); n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 function noise(x,z,s=1){
  const ix=floor(x*=s),iz=floor(z*=s);let f=x-ix,g=z-iz;f*=f*(3-2*(x-ix));g*=g*(3-2*(z-iz));
  return lerp(lerp(hash(ix,iz),hash(ix+1,iz),f),lerp(hash(ix,iz+1),hash(ix+1,iz+1),f),g)
 }
 const meshes=new Set(),mats=new Set(),maps=new Set(),buckets=[];
 function texture(w,h,paint,repeating=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=low?1:4;if(repeating)t.wrapS=t.wrapT=T.RepeatWrapping;maps.add(t);return t
 }
 const basic=(map,props={})=>new T.MeshBasicMaterial({map:map||null,vertexColors:true,side:T.DoubleSide,...props});
 const lit=(props={})=>new T.MeshLambertMaterial({vertexColors:true,...props});
 function add(g,m,p=root){const o=new T.Mesh(g,m);p.add(o);meshes.add(g);mats.add(m);return o}
 function buffer(m){
  const data={m,p:[],c:[],uv:[],i:[]};
  buckets.push(data);return data
 }
 function vert(B,x,y,z,c,u=0,v=0){B.p.push(x,y,z);B.c.push(c.r,c.g,c.b);B.uv.push(u,v)}
 function quad(B,a,b,c,d,col,cu=1,cv=1,co=col){
  let i=B.p.length/3;
  vert(B,...a,col);vert(B,...b,col,cu);vert(B,...c,co,cu,cv);vert(B,...d,co,0,cv);
  B.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 function emit(B,parent=root){
  if(!B.p.length)return;
  const g=new T.BufferGeometry();
  for(let [name,data,n] of [['position',B.p,3],['color',B.c,3],['uv',B.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  g.setIndex(B.i);if(!B.m.isMeshBasicMaterial)g.computeVertexNormals();B.p=[];B.c=[];B.uv=[];B.i=[];
  return add(g,B.m,parent)
 }
 function card(B,x,y,z,w,h,theta,c,colorTop=c,lean=0,slope=0){
  const a=cos(theta)*w*.5,b=sin(theta)*w*.5;
  quad(B,[x-a,y-slope,z-b],[x+a,y+slope,z+b],[x+a+lean,y+h+slope,z+b],[x-a+lean,y+h-slope,z-b],c,1,1,colorTop)
 }
 function egg(B,x,y,z,a,b,d,c,n=8,l=5,yaw=0,pitch=0,rough=0){
  const offset=B.p.length/3,cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  for(let j=0;j<=l;j++){
   const u=PI*j/l,h=-cos(u),r=sin(u),t=c.clone().multiplyScalar(.31+.72*j/l);
   for(let k=0;k<n;k++){
    const ang=TAU*k/n,s=rough?(1+rough*(R()-.5)*r):1;
    const dx=a*r*cos(ang)*s,dy=b*h*s,dz=d*r*sin(ang)*s,X=dx*cp-dy*sp,Y=dy*cp+dx*sp;
    vert(B,x+X*cy-dz*sy,y+Y,z+dz*cy+X*sy,t,k/n,j/l);
    if(j){
     const i=offset+(j-1)*n+k,o=offset+(j-1)*n+(k+1)%n;
     if(j>1)B.i.push(i,i+n,o);
     if(j<l)B.i.push(o,i+n,o+n)
    }
   }
  }
 }
 function tube(B,points,base,n=8,rate=1,rough=.04){
  let ring=B.p.length/3,u=new V(0,0,1),v=new V(),prev,f=0;const seed=range(0,32);
  const p=points.map(a=>new V(a[0],a[1],a[2]));
  for(let j=0;j<p.length;j++){
   const z=p[j],dir=p[min(p.length-1,j+1)].clone().sub(p[max(0,j-1)]).normalize();
   if(abs(u.dot(dir))>.98)u.set(1,0,0);
   v.crossVectors(dir,u).normalize();u.crossVectors(v,dir);
   if(prev)f+=prev.distanceTo(z)*rate;
   for(let k=0;k<=n;k++){
    const t=k/n*TAU,r=points[j][3]*(1+rough*sin(5*t+seed)+rough*.4*cos(7*t+seed+.4*j)),h=r*cos(t),a=r*sin(t);
    vert(B,z.x+u.x*h+v.x*a,z.y+u.y*h+v.y*a,z.z+u.z*h+v.z*a,base,k/n*(points[0][3]>.13?2:1),f);
    let b=ring+j*(n+1)+k;if(k<n&&j)B.i.push(b-n-1,b-n,b,b,b-n,b+1);
   }prev=z
  }
 }
 function patch(g,x,y,rx,ry,color,rot=0){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,TAU);g.fill()}
 function grain(g,w,h,amount){
  const img=g.getImageData(0,0,w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){let u=(R()-.5)*amount;d[i]+=u;d[i+1]+=u;d[i+2]+=u}
  g.putImageData(img,0,0)
 }
 scene.fog=new T.FogExp2([0xfff0d1,0xffeac3,0xffdfaf,0xf2f6fc][season],.035);
 const ourFog=scene.fog;scene.background=C(snow?0xe5f5ff:0xfff6d7);
 const sun=new T.DirectionalLight(snow?0xfff4db:0xffe5b8,snow?1.92:2.06);
 sun.position.set(6,8,3);root.add(sun);
 root.add(new T.HemisphereLight(snow?0xecf4ff:0xfff8e7,snow?0xc2c9db:0xa9926e,1.82));
 const rim=new T.DirectionalLight(snow?0xbeddff:0xffefb6,1.12);rim.position.set(1,3,-5);root.add(rim);
 const geo=buffer(lit()),twig=buffer(lit());
 const shade=texture(128,128,g=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#fff');grad.addColorStop(.47,'#ffffffaa');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(0,0,128,128)
 });
 const ao=buffer(basic(shade,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,color:0x130c03,opacity:.85}));
 function shadow(x,y,z,w,d,B=ao){quad(B,[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],C(0xffffff))}
 const soil=texture(512,512,(g,w,h)=>{
  g.fillStyle='#d9d5ca';g.fillRect(0,0,w,h);
  for(let i=0;i<45000;i++){
   let x=R()*w,y=R()*h,len=i<1300?range(1,16):range(.3,2.45);
   patch(g,x,y,len,len*range(.14,1),pick(['#56523b4b','#493d304c','#faf5d35d','#ffffff8c','#ffffff53']),range(0,TAU));
  }
  for(let i=0;i<12000;i++){
   let x=R()*w,y=R()*h;g.strokeStyle=pick(['#18100326','#54432c25','#4328132b','#fff2c648']);g.lineWidth=range(.3,2.2);
   g.beginPath();g.moveTo(x,y);g.lineTo(x+range(-3,3),y-range(1.1,7.2));g.stroke();
  }
  grain(g,w,h,77)
 },true);
 const terrain=buffer(basic(soil));
 const field=[0x89a440,0x939933,0xab8537,0xd0ddec][season],lightGrass=[0xb6d649,0xf3db5e,0xfaad3e,0xfcfaff][season];
 const pathColor=[0xac7951,0xaa7b54,0xb17841,0xd9dbde][season];
 const grassColor=[0x546425,0x898133,0x825b28,0xbbc6d8][season];
 const cellars=[];
 for(let j=0;j<3;j++)for(let i=-5;i<=5;i++){
  let x=(i+(j%2)*.5)*(4.38+j*.22)+range(-.32,.32),z=-4.95-7.7*j+range(-.24,.04),s=range(.62,.825);
  if(j===0&&i===0){x=.12;z=-5.09;s=.768}
  cellars.push({x,z,s,j,idx:i,w:s*1.595,h:s*2.22,y:j*1.37,variant:(i+j+12)%3})
 }
 function height(x,z){
  // Tiered slopes rise behind the paths. Ridge lines follow the individual doors.
  if(z>-3.8)return 0;
  const t=(-z-4.94)/7.7,J=min(2,max(0,floor(t+.075))),q=clamp(t-J),j=J*1.37;
  let b=1.37*q*q*(3-2*q),mound=0;
  const near=Math.round(x/(4.38+J*.22)-(J%2)*.5);
  for(let k=near-1;k<=near+1;k++){
   if(abs(k)>5)continue;
   const c=cellars[J*11+k+5],u=(c.z-z);
   const width=abs(x-c.x);
   const west=clamp((u-.008)/.15);
   
   const v=clamp((u-.03)/1.76),cross=lerp(c.h+.05-width*1.262,c.h*.77-.166*width*width,v);
   const roof=max(0,cross+min(.193,u*.084))*west;
   mound=max(mound,roof);
  }
  const a=clamp((q-.19)*1.75);
  let bump=lerp(mound,b,a*a*(3-2*a));
  const blend=clamp(q*3)*clamp((1-q)*4);
  let y=j+max(b,bump)*(1+blend*.1*(noise(x,z,.72)-.5));
  return y+blend*.13*(noise(x,z,2)-.5)
 }
 const mudX=-2.5,mudZ=-.73;
 const mudDistance=(x,z)=>Math.hypot((x-mudX)/1.18,(z-mudZ)/.83)+.064*sin(x*7-z*3)+.038*cos(z*12);
 function footpath(x,z){
  let line=abs(z-.33*sin(x*1.1)-.12*sin(x*2.8));
  line=min(line,abs(z+3.13-.23*cos(x)),abs(x-1.18*sin(z*.71)+.4)*.96);
  let u=abs((x+12.5)%4.24-2.12);
  if(z<-2)line=min(line,abs(u-1.34),abs(u-2.11)*1.34);
  return clamp(1.5-1.91*line+1.27*(noise(x,z,1.24)-.5)+.43*(noise(x,z,5)-.5))
 }
 function shadeAt(x,z){
  let r=clamp((abs(x)-2)*.32)+clamp(.34+z*.21)-.31;
  const n=noise(x+.6*z,z*.87,.67)*.54+noise(x*1.1-4,z-1,1.96)*.26+noise(x,z,4.5)*.19+noise(x,z,15)*.09;
  let shade=clamp((n-.405-r*.107)*9.35);
  shade=shade*shade*(3-2*shade);
  let shadowed=clamp(.47+r*.58);
  const floor=clamp(1.26-(3.9+z)*.81);
  const ambient=snow? .589:.345;
  const v=(ambient+(1.62-ambient)*shade)*(.88+noise(x,z,.31)*.18);
  return z<-3.95?lerp(.84,1.32,noise(x,z,.93)):(v*(1-.46*shadowed))*(1-.25*floor)
 }
 function baseColor(x,z,y){
  const n=noise(x,z,1.2),k=shadeAt(x,z);
  let soil=C(grassColor).lerp(C(field),n);
  if(z>-4.3){
   let dirt=footpath(x,z);
   soil.lerp(C(pathColor),dirt);
   const r=mudDistance(x,z);
   if(r<1.33)soil.lerp(C(snow?0xe6eeff:0x62432d),clamp(4.1*(1.33-r)))
  }else{
   const lit=clamp(.49+1.1*(height(x-.3,z+.06)-y));
   soil.lerp(C(lightGrass),.12+.28*lit).multiplyScalar(.58+.82*lit)
  }
  return soil.multiplyScalar(k*(snow?1.27:1.08))
 }
 const nX=low?124:179,nZ=low?109:160;
 for(let i=0;i<=nZ;i++){
  const f=i/nZ;
  let z=f<.55?lerp(6.8,-6.25,f/.55):lerp(-6.25,-29,(f-.55)/.45);
  for(let j=0;j<=nX;j++){
   let u=2*j/nX-1,x=(11.91+6.09*u*u)*u,y=height(x,z);
   vert(terrain,x,y,z,baseColor(x,z,y),x*.49,z*.48+y*.262);
   if(j<nX&&i<nZ){let a=i*(nX+1)+j,b=a+nX+1;terrain.i.push(a,a+1,b,a+1,b+1,b)}
  }
 }
 // Dry, cleft oak boards, then battens, nail heads and wrought-iron hinges.
 function doorTexture(g,w,h,variant){
  g.fillStyle='#161414';g.fillRect(0,0,w,h);
  if(variant<2){
   for(let i=0;i<9;i++){
    let x=i*w/9;
    g.fillStyle=pick(['#5b3e2a','#694b32','#453428','#65513d','#614832']);g.fillRect(x+1,0,w/9-2,h);
    g.fillStyle='#aa967b';g.fillRect(x+3,0,1,h);
    for(let j=0;j<28;j++){
     g.strokeStyle=pick(['#0e060344','#25190845','#cdab713a']);g.beginPath();
     let a=range(2,w/9-2)+x,y=range(0,h);
     g.moveTo(a,y);g.bezierCurveTo(a+2,y+37,a-1,y+68,a,y+120);g.stroke();
    }
   }
   for(let t of [.32,.76]){
    const y=t*h;g.fillStyle='#1c1917';g.fillRect(0,y,w*.78,13);
    patch(g,w*.78,y+6,9,9,'#1b1411');g.fillStyle='#b09a76';g.fillRect(0,y,w*.75,1);
    for(let i=0;i<5;i++)patch(g,10+i*w*.17,y+5,2,2,'#918374')
   }
  }else{
   g.lineWidth=5;g.fillStyle='#101416';g.fillRect(0,0,w,h);
   for(let i=0;i<12;i++){
    g.fillStyle='#625244';g.fillRect(w*i/11,0,7,h);
    g.fillStyle='#262321';g.fillRect(w*i/11,0,5,h)
   }
   for(let i of [.36,.7,.92]){g.fillStyle='#362e28';g.fillRect(0,h*i,w,10)}
   for(let i=0;i<11;i++){g.strokeStyle='#5a5149';g.beginPath();g.arc(w*(i+.5)/11,h*.29,11,0,TAU);g.stroke()}
  }
  const grad=g.createRadialGradient(.73*w,.67*h,.1*w,w*.5,h*.5,h*.53);
  grad.addColorStop(0,'#03091200');grad.addColorStop(1,'#0b0704bc');g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.strokeStyle='#b1a07c';g.lineWidth=4;g.beginPath();g.arc(w*.81,h*.58,11,0,TAU);g.stroke();
  grain(g,w,h,22);
 }
 function masonry(g,w,h){
  g.fillStyle='#8a755a';g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   let y=i*h/16;
   for(let x=range(-100,-22);x<w;){
    const l=range(49,127),s=h/16-2;
    const v=[[x+4,y+4],[x+l-6,y+2],[x+l-3,y+8],[x+l-4,y+s-4],[x+l-11,y+s],[x+6,y+s-1],[x+2,y+s-7]];
    g.beginPath();for(let [a,b] of v)g.lineTo(a+range(-3,3),b+range(-2,2));g.closePath();
    let tone=pick(['#b8a88f','#c5b493','#9d8c7a','#b2a497','#baa994','#897b66','#af9e86','#968574']);
    const grad=g.createLinearGradient(x,y,x+s*.31,y+s*1.04);grad.addColorStop(0,'#dfcfab');grad.addColorStop(.14,tone);grad.addColorStop(.86,tone);grad.addColorStop(1,'#534638');
    g.fillStyle=grad;g.fill();g.strokeStyle='#443c2abe';g.lineWidth=1.8;g.stroke();
    x+=l;
   }
  }
  for(let i=0;i<11600;i++)patch(g,R()*w,R()*h,range(.6,6),range(.4,3),pick(['#493b281c','#fffee92d','#00000027']),R()*PI);
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#36271db5');grad.addColorStop(.26,'#d8bb6d11');grad.addColorStop(.76,'#36241322');grad.addColorStop(1,'#21190ac9');g.fillStyle=grad;g.fillRect(0,0,w,h);
  grain(g,w,h,42);
 }
 const wall=buffer(basic(texture(1024,704,masonry)));
 const doors=[0,1,2].map(i=>buffer(basic(texture(256,512,(g,w,h)=>doorTexture(g,w,h,i)))));
 const stone=buffer(basic(soil)),roof=buffer(basic(soil));
 function cellar(c){
  const {x,w,y,h,j,s}=c,z=c.z+.187,r=.427*s,d=1.045*s;
  const warm=C(pick([0xf4e3cf,0xfff5e1,0xddd8c6]),range(.71,1.01)),shadowed=C(0x6b5946);
  let i=wall.p.length/3;
  vert(wall,x-w,y-.055,z,warm,0,0);vert(wall,x+w,y-.055,z,warm,1,0);vert(wall,x,y+h,z,warm,.5,1);wall.i.push(i,i+1,i+2);
  // Archway, recessed gate and projecting voussoirs.
  const pts=[];
  for(let k=0;k<23;k++){
   let a=k*PI/22,ax=cos(a)*r,ay=d+sin(a)*r;
   pts.push([ax,ay]);
   if(k===0) continue;
   const D=doors[c.variant],v=D.p.length/3;
   vert(D,x,y+d,z+.014,warm,.5,d/(d+r));
   for(let j=k-1;j<=k;j++){let p=pts[j];vert(D,x+p[0],y+p[1],z+.014,warm,.5+p[0]/r*.5,p[1]/(d+r))}
   D.i.push(v,v+1,v+2)
  }
  quad(doors[c.variant],[x-r,y-.015,z+.014],[x+r,y-.015,z+.014],[x+r,y+d,z+.014],[x-r,y+d,z+.014],warm,1,d/(d+r));
  function block(p,q,r,t){
   let color=C(pick([0xd9cbb0,0xdcc398,0xd8caae,0xbbb09b,0xa89577]),range(.78,1.2));
   const dz=range(.103,.141)*s,f=a=>[x+a[0],y+a[1],z+dz],b=a=>[x+a[0],y+a[1],z+.003];
   quad(stone,f(p),f(q),f(r),f(t),color,.27,.21);
   quad(stone,b(p),b(q),f(q),f(p),shadowed,.3,.4);
   quad(stone,b(q),b(r),f(r),f(q),C(0xd6c397),.3,.4);
   quad(stone,b(t),b(p),f(p),f(t),C(0x726450),.3,.4);
  }
  for(let sign of [-1,1]){
   for(let k=0;k<6;k++){
    let dy=d/6*k,u=r*sign,v=sign*(r+range(.129,.184)*s),fy=dy+d/6-.007;
    block([u,dy],[v,dy],[v,fy],[u,fy])
   }
   const dx=sign*w/nGable;
   for(let k=0;k<nGable;k++){
    let x0=k*dx,x1=(k+.96)*dx,y0=h*(1-k/nGable),y1=h*(1-(k+.96)/nGable);
    block([x0,y0],[x1,y1],[x1,y1+.093*s],[x0,y0+.093*s])
   }
   const top=snow?0xf2f6ff:(autumn?0xad7132:0x81912f);
   for(let k=0;k<12;k++){
    const u=k/12;
    const a=[x+sign*w*u,y+h*(1-u)+.095,z+.02],b=[x+sign*w*(u+1/12),y+h*(1-u-1/12)+.095,z+.02];
    quad(roof,a,b,[b[0],b[1]+.14,z-.55],[a[0],a[1]+.14,z-.55],C(top),.4,.6)
   }
  }
  for(let k=0;k<13;k++){
   let a=PI*k/13,b=PI*(k+.965)/13,tr=r+s*(k===6? .205:.158);
   const at=(t,s)=>[cos(t)*s,d+sin(t)*s];
   block(at(a,r),at(b,r),at(b,tr),at(a,tr));
  }
  shadow(x-.14,y+.018,z+.046,w*1.28,.51);
  shadow(x,y+.023,z+.12,w*.64,.36);
  for(let l=0;l<17;l++){
   let dx=range(.41,w);
   if(l%2===0)dx*=-1;
   let r=range(.042,.142);
   egg(geo,x+dx,y+.012,z+.067+r*.6,r,r*range(.54,.91),r*.64,C(snow?0xeaeff7:pick([0xa79972,0x675742,0x88765c])),6,4,.23,0,.36)
  }
  if(j===0&&abs(x)<7.1)items.push({type:'cellar',x,z:-3.13,used:false});
 }
 const nGable=10;
 for(let c of cellars)if(abs(c.x)<16.5)cellar(c);
 // Silhouette atlases for compound oak branches and blades. These are crossed
 // cutouts in the meadow and overlapping sprays only at the tips of tree limbs.
 function bark(g,w,h){
  g.fillStyle='#715947';g.fillRect(0,0,w,h);
  for(let i=0;i<2500;i++){
   let x=R()*w,y=range(-90,h),s=range(14,111);
   g.strokeStyle=pick(['#3c291ead','#211e156a','#cbbda549','#271e16a6','#f1eabf47']);
   g.lineWidth=range(.5,4.5);g.beginPath();
   g.moveTo(x,y);g.lineTo(x+sin(y)*3.7,y+s*.36);g.lineTo(x+range(-3,4),y+s*.91);g.stroke();
  }
  grain(g,w,h,43)
 }
 const barkMap=texture(256,512,bark,true);
 const trunks=buffer(lit({map:barkMap,side:T.DoubleSide}));
 function leafAtlas(g,w,h){
  // Outward sprays and pockets of sky keep the crowns light at the perimeter.
  for(let n=0;n<156;n++){
   const a=n*2.4,l=pow(R(),.6),x=(.5+cos(a)*l*.406)*w,y=(.53+sin(a)*l*.396)*h;
   const base=lerp(238,91,y/h)*range(.76,1.35);
   if(snow||n%3===1){
    g.strokeStyle=snow?'#695240':'#5e5333';g.lineWidth=snow?2:3.9;g.beginPath();g.moveTo(w*.49,h*.89);g.quadraticCurveTo(x*.56+w*.208,h*.65,x,y);g.stroke()
   }
   for(let i=0;i<(snow?10:65);i++){
    const f=R()*TAU,r=R()**.67,w1=range(2.5,8.1),lx=x+w*.094*r*cos(f),ly=y+h*.079*r*sin(f);
    if(snow){g.strokeStyle='#7f705f';g.lineWidth=.82;g.beginPath();g.moveTo(x,y);g.lineTo(lx,ly);g.stroke();if(R()>.75)continue}
    const k=floor(min(255,base*range(.67,1.38)));
    g.fillStyle=snow?'#e6f0fc':'rgb('+k+','+min(255,k+6)+','+k+')';g.beginPath();
    g.ellipse(lx,ly,w1,range(1.4,4.1),f*.51,0,TAU);g.fill()
   }
  }
 }
 const foliage=buffer(basic(texture(512,512,leafAtlas),{alphaTest:.375}));
 const groveColors=[ [0x597525,0x8aaa3b,0x516829,0xb5ca56,0x7d992d],[0x606621,0x979c36,0x778338,0xc4bd51,0x93a135],[0xd8611b,0xdea335,0x85380e,0xf79920,0xaa4b15],[0xbad1ed,0xf4fcff,0xe2e5ef,0xd9e3fb] ][season];
 function tuft(x,y,z,r,depth){
  const f=depth?1:1.3;
  const c=C(pick(groveColors),range(.88,1.68)*f);
  card(foliage,x,y-.48*r,z,r*range(.88,1.26),r,range(-.85,.85),c.clone().multiplyScalar(.55),c.clone().multiplyScalar(1.27),range(-.15,.15)*r,range(-.12,.12)*r);
 }
 function oak(x,z,s,big=false){
  const y=height(x,z),shade=C(0xcab99b,range(.85,1.12)),pos=(dx,dz,dy,r)=>[x+dx*s,y+dy*s,z+dz*s,s*r];
  tube(trunks,[pos(0,0,-.14,.45),pos(.023,.01,.25,.37),pos(-.063,.01,.9,.30),pos(.014,0,1.7,.28),pos(.12,.022,2.15,.25),pos(.045,.16,3,.186),pos(.27,.17,4.48,.075),pos(.57,.28,5.46,.02)],shade,big?16:9,.58,.098);
  shadow(x,y+.013,z,1.3*s,.91*s);
  if(big)for(let j=0;j<10;j++){
   let a=TAU*j/10,b=cos(a),d=sin(a);
   tube(trunks,[pos(0,0,range(.4,.75),.183),pos(b*.28,d*.28,.154,.152),pos(b*.53,d*.53,.045,.081),pos(b*.81,d*.81,-.041,.024)],shade,7,.86)
  }
  const n=big?16:(z<-21?4:8);
  for(let j=0;j<n;j++){
   let a=j*2.39,L=range(1.6,3.31),u=cos(a),v=sin(a),h=range(1.76,3.4),he=h+range(1.35,2.84),r=range(.108,.195);
   if(big&&v>0)h+=.58;
   let ax=u*L,az=v*L;
   tube(trunks,[pos(.08,.095,h,r),pos(ax*.32,az*.27,h+.42,r*.79),pos(ax*.56,az*.61,h+.61,r*.51),pos(ax*.72,az*.86,he-.45,r*.27),pos(ax,az,he,.023)],shade,big?8:5,.61);
   for(let k=0;k<(big?3:2);k++){
    let dx=ax*range(.57,1.12)+range(-.74,.74),dz=az*range(.61,1.2)+range(-.74,.74),dy=he+range(-.41,.72);
    tube(trunks,[pos(ax*.56,az*.61,h+.61,r*.37),pos(dx*.92,dz*.93,dy-.34,.043),pos(dx,dz,dy,.012)],shade,5,.63);
    tuft(x+dx*s,y+dy*s,z+dz*s,range(1.64,2.71)*s,0);
   }
   tuft(x+ax*s,y+he*s,z+az*s,range(1.86,3.18)*s,1)
  }
  if(big)for(let j=0;j<17;j++){const a=j*2.4;tuft(x+cos(a)*s*1.8,y+s*range(3.1,4.12),z+sin(a)*s*1.8,s*1.71,0)}
 }
 oak(-5.21,-2.64,1.06,true);oak(7.53,-2.02,1.05,true);
 oak(-7.65,1.61,1.11,true);oak(7.96,1.45,1.28,true);
 for(let [x,z,s] of [[-11,-7,.87],[10.88,-6.79,1.11],[-2.12,-9.4,.93],[6.56,-11.45,.68],[-8.89,-12,.76],[2.95,-16.17,.81],[-6.4,-16,.83]])oak(x,z,s);
 for(let i=0;i<17;i++)oak((i-8)*2.72,range(-27,-24),range(.7,1.63));
 for(let i=0;i<65;i++)tuft(range(-20,20),range(4,7),range(-23,-20),range(2.3,5.5),1);
 items.push({type:'oak',x:-4.73,z:-1.99,used:false},{type:'oak',x:6.49,z:-1.92,used:false});
 // Understory, pasture fencing and vines.
 const leafColors=[0x779531,0x608034,0x9eb840,0x829b3a,0x576d29];
 const vine=buffer(basic(soil));
 function broadleaf(x,y,z,size,dir,top){
  const l=cos(dir)*size,a=sin(dir)*size,w=range(.27,.44),rise=size*range(.17,.7);
  const c=C(snow?0xe4ecf3:autumn?pick([0xc75313,0xf09026,0xcd843c]):pick(leafColors),range(.87,1.35));
  const b=[x,y,z],e=[x+l,y+rise,z+a],m=[x+l*.52,y+rise*.7,z+a*.52];
  for(let sign of [-1,1]){
   const p=[x+l*.46+sign*a*w,y+rise*.84+top*.15,z+a*.46-sign*l*w],i=vine.p.length/3;
   for(let [pt,uv] of [[b,[0,0]],[p,[.3,.63]],[e,[.45,1]],[m,[.4,.5]]])vert(vine,...pt,sign>0?c:c.clone().multiplyScalar(.69),...uv);
   vine.i.push(i,i+1,i+3,i+1,i+2,i+3)
  }
 }
 for(let dir of [-1,1]){
  const x=dir*7.22,c=C(0xe0c58d);
  for(let i=-6;i<=3;i++){
   const z=i*1.37;
   tube(trunks,[[x,-.12,z,.069],[x+.05,.88,z,.054]],c,7,1);
   if(i<3)for(let j of [.31,.68])tube(trunks,[[x,j,z,.044],[x,j,z+1.37,.046]],c,6,.8);
  }
  for(let n=0;n<125;n++){
   let x1=x+.24*dir+range(-.19,.27),z=range(-5,5.8),y=range(.47,1.5);
   tube(twig,[[x1,.08,z,.023],[x1-.02,.32,z+.027,.013],[x1-.07,y,z,.015]],C(0x896340),5);
   if(!snow)for(let k=0;k<8;k++)broadleaf(x1,range(.6,1)*y,z,range(.18,.41),R()*TAU,.22);
  }
  for(let i=0;i<28;i++)tuft(dir*range(8.3,11.8),range(.29,2.05),range(-13,4),range(1.6,3.3),1)
 }
 // Hand-painted blade silhouettes keep the sunlit tips dense on both render tiers.
 function blades(g,w,h){
  g.fillStyle='#000';g.fillRect(0,0,w,h);
  for(let i=0;i<57;i++){
   let x=range(.105,.895)*w,dx=range(-.19,.195)*w,dy=pow(R(),.79)*h*(.93-abs(x/w-.5)*.95),wd=range(.54,3.64);
   g.beginPath();g.moveTo(x,h);
   g.quadraticCurveTo(x+dx*.17,h-dy*.8,x+dx,h-dy);
   g.quadraticCurveTo(x+dx*.19+wd,h-dy*.72,x+wd,h+2);
   g.closePath();
   let t=~~range(174,255);g.fillStyle='rgb('+t+','+t+','+t+')';g.fill()
  }
 }
 const grassMask=texture(256,128,blades);
 grassMask.colorSpace=T.NoColorSpace;
 const grass=buffer(basic(grassMask,{alphaMap:grassMask,alphaTest:.219}));
 function grasscard(x,y,z,s,r,k,theta=0){
  const color=C(snow?0xdce9f4:pick([field,lightGrass,grassColor]),k*range(.91,1.33));
  const rootColor=color.clone().multiplyScalar(snow? .85:.53);
  const buried=z<-4.7?min(.094,r*.47):min(.016,r*.21);
  card(grass,x,y-buried,z,s,r,theta,rootColor,color.clone().multiplyScalar(1.38))
 }
 for(let c of cellars){
  if(abs(c.x)>14.7)continue;
  for(let k=0;k<42;k++){
   const u=range(-1,1);
   grasscard(c.x+c.w*u,c.y+c.h*(1-abs(u))+.079*c.s,c.z+.202,.173,range(.076,.174),1.26,range(-.44,.44))
  }
 }
 for(let i=0;i<(low?6110:13500);i++){
  let x=range(-9.7,9.7),z=i%4===1?range(-14,-4.4):range(-4.5,5.5),y=height(x,z);
  if(mudDistance(x,z)<1.15||z>-4.36&&R()<footpath(x,z)*.98)continue;
  if(z<-4.36&&cellars.some(c=>abs(c.z-z)<.4&&abs(c.x-x)<c.w-.07&&y<c.y+.36))continue;
  let s=range(.138,.394),h=range(.097,.221)*(snow? .57:1);
  if(z>-3.5&&abs(x)<5.7)h*=.66;
  grasscard(x,y,z,s,h,shadeAt(x,z),range(-1.3,1.3));
  if(i%10===0&&z>-4)for(let k=0;k<4;k++)broadleaf(x,.018,z,h*range(.45,1.25),k*2.4,h*.5)
 }
 if(!snow&&textures.trackPlants){
  const flowers=buffer(basic(textures.trackPlants,{alphaTest:.4}));
  for(let i=0;i<(low?106:172);i++){
   let x=range(-8,8),z=range(-8,3.6),y=height(x,z);
   if(mudDistance(x,z)<1.22||R()<footpath(x,z)*.97)continue;
   const size=range(.17,.41)*(z<-4?1.5:1);
   const tile=autumn?(R()>.24?9:10):(R()>.35?10:5);
   const c=C(0xffffff,range(.75,1.3)*shadeAt(x,z));
   const i0=flowers.p.length/3;
   card(flowers,x,y-.026,z,size,size,range(-.63,.63),c.clone().multiplyScalar(.63),c);
   for(let j=i0*2;j<i0*2+8;j+=2){
    flowers.uv[j]=(tile%4)/4+.003+flowers.uv[j]*.244;
    flowers.uv[j+1]=.753-floor(tile/4)*.25+flowers.uv[j+1]*.244
   }
  }
 }else if(!snow){
  for(let i=0;i<(low?246:428);i++){
   let x=range(-8,8),z=range(-4.51,4),y=height(x,z);
   if(mudDistance(x,z)<1.08||R()<footpath(x,z))continue;
   let h=range(.08,.235),w=range(.012,.038),f=R();
   const stem=C(0x6a862d);
   quad(twig,[x,y,z],[x+.009,y,z],[x+.017,h,z],[x+.012,h,z],stem);
   egg(geo,x+.018,h,z,w,w*.64,w,C(autumn?0xdb6a25:f<.34?0xffdb46:f<.7?0xffeed2:0xc42712,1.38),5,3)
  }
 }
 // Sun-speckled wallow with shallow reflected rings and damp, broken banks.
 const puddle=buffer(basic(null));
 const mudColor=snow?0xaccfe7:0x573822,skyTint=snow?0xecfbff:0xe3dcb3;
 const nr=12,ns=67;
 for(let i=0;i<=nr;i++){
  let f=i/nr;
  for(let j=0;j<=ns;j++){
   const a=j/ns*TAU,r=f*(1+sin(a*7)*.037+cos(a*4)*.067),x=mudX+r*cos(a)*1.17,z=mudZ+r*sin(a)*.777;
   let value=noise(x,z,.96)*.64+noise(x,z,2.7)*.24+.12*noise(x,z,8.25);
   const col=C(mudColor).lerp(C(skyTint),clamp((value-.37)*1.36)*(1-f**5)).multiplyScalar(shadeAt(x,z)*1.13);
   vert(puddle,x,.014,z,col);
   if(i<nr&&j<ns){const k=i*(ns+1)+j;puddle.i.push(k,k+1,k+ns+1,k+ns+1,k+1,k+ns+2)}
  }
 }
 const ripples=buffer(basic(null,{transparent:true,opacity:.58,depthWrite:false}));
 for(let j=0;j<95;j++){
  const a=R()*TAU,f=.84*sqrt(R()),x=mudX+cos(a)*f*1.06,z=mudZ+sin(a)*f*.84,l=range(.01,.134);
  quad(ripples,[x,.018,z],[x+l,.018,z-.004],[x+l*.85,.018,z+.007],[x,.018,z+.012],C(pick([0xe9eca8,0xfff6e9,0xc5f3ff]),1.34))
 }
 const shimmer=emit(ripples);
 for(let i=0;i<85;i++){
  const a=R()*TAU,f=range(.95,1.21),x=mudX+1.16*cos(a)*f,z=mudZ+.814*sin(a)*f,r=range(.035,.124);
  shadow(x-.013,.015,z,r*1.57,r*1.13);
  egg(geo,x,.007,z,r,r*.52,r*.87,C(snow?0xe3e9ef:pick([0x83674a,0x70523a,0x533822])),7,4,a,0,.33)
 }
 if(!snow)items.push({x:mudX,z:mudZ,type:'mud',used:false});
 for(let i=0;i<(low?310:630);i++){
  const x=range(-7.2,7.2),z=range(-4.4,4.65),r=range(.004,.039);
  if(mudDistance(x,z)<1||R()>.23+footpath(x,z))continue;
  egg(geo,x,.004,z,r,r*range(.29,.68),r*range(.71,1.4),C(snow?0xb8b8a7:pick([0x7e6d52,0x776146,0x564028,0x998269,0x8f7464])),5,3,R()*TAU,0,.39);
  shadow(x-r*.5,.003,z,r*1.9,r*1.1)
 }
 // Food sits above the cover grass. The visible bunch and its contact shadow
 // share an index span so a collected item disappears in one update.
 const food=buffer(new T.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x372c21})),foodShade=buffer(basic(shade,{transparent:true,depthWrite:false,color:0x160c08,opacity:.89})),collectibles=[];
 function acorn(B,x,y,z,t,r){
  shadow(x-.029,.015,z+.014,r*2.75,r*1.69,foodShade);
  const m=r/2,c=C(pick([0x974b18,0x9d592a,0xb06e20,0x894b18])),cap=C(0x6b4427);
  egg(B,x,y,z,1.48*r,r,r,c,11,7,t,.07,.05);
  egg(B,x+cos(t)*r,y+.12*r,z+sin(t)*r,m*1.65,r*1.107,r*1.108,cap,13,6,t,0,.21);
  for(let j=0;j<13;j++){
   const f=TAU*j/13,dx=.72*r,dz=.99*r*cos(f);
   egg(B,x+dx*cos(t)-dz*sin(t),y+r*(.11+.99*sin(f)),z+dx*sin(t)+dz*cos(t),r*.24,r*.146,r*.155,cap.clone().multiplyScalar(range(.61,1.13)),5,3,t)
  }
  let p=x+cos(t)*r*2,q=z+sin(t)*r*2;
  tube(B,[[p-.4*r*cos(t),y+.12*r,q-.4*r*sin(t),m*.33],[p+.47*r*cos(t),y+r*.58,q+.49*r*sin(t),m*.18]],cap,5)
 }
 function bunch(B,x,z,purple,s=1){
  shadow(x-.028,.014,z+.01,.235*s,.188*s,foodShade);
  const t=R()*TAU,dx=.062*cos(t)*s,dz=.062*sin(t)*s;
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)for(let k=0;k<(4-i-j);k++){
   let r=range(.036,.045)*s,u=i-1.1,v=j-.4*(3-i)+.47*k;
   let c=purple?pick([0x932857,0x522553,0x723b62,0x9f477b,0x674c7f]):pick([0xc0c436,0xacc459,0xd2d960,0x8eb345]);
   egg(B,x+u*dx-v*dz,.056+k*.052*s,z+u*dz+v*dx,r,r*1.09,r,C(c,range(.95,1.4)),8,5)
  }
  tube(B,[[x-dx,.09,z-dz,.011],[x-2*dx,.19,z-2*dz,.009],[x-2.35*dx,.19,z-2.7*dz,.004]],C(0x72712a),5)
 }
 let foodMesh,shadeMesh;
 function rebuildFood(){
  for(const B of [food,foodShade]){B.p=[];B.c=[];B.uv=[];B.i=[]}
  if(foodMesh){for(const mesh of [foodMesh,shadeMesh]){root.remove(mesh);meshes.delete(mesh.geometry);mesh.geometry.dispose()}}
  for(let it of collectibles){
   if(it.used){it.hidden=true;continue}
   let {x,z,type}=it;it.start=food.p.length/3;it.shade=foodShade.p.length/3;
   shadow(x-.038,.013,z,.51,.34,foodShade);
   if(type==='grape'){
    bunch(food,x+.13,z+.029,true,1.27);bunch(food,x-.144,z-.024,false,1.01)
   }else if(type==='truffle'){
    egg(food,x,.083,z,.148,.128,.13,C(0x311c17),11,8,.1,.35,.31);
    for(let j=0;j<23;j++){
     let a=TAU*R(),q=R()*1.69,r=range(.02,.052);
     egg(food,x+cos(a)*.131*sin(q),.078+.112*cos(q),z+sin(a)*.12*sin(q),r,r,r,C(pick([0x522b1e,0x68462d,0x78461d])),6,4)
    }
   }else{
    acorn(food,x-.154,.083,z-.023,-1.15,.076);acorn(food,x+.006,.074,z+.104,.24,.069);acorn(food,x+.144,.073,z-.102,.64,.065)
   }
   it.end=food.p.length/3;it.shadeEnd=foodShade.p.length/3;it.hidden=false;
  }
  foodMesh=emit(food);shadeMesh=emit(foodShade)
 }
 function spawn(type,x,z){
  const it={x,z,type,used:false};items.push(it);collectibles.push(it)
 }
 const row=[[.933,.13],[-.61,-1.64],[-3.74,-2.55],[-5.61,.29],[-4.37,1.91],[-1.53,2.7],[.75,1.97],[2.76,2.54],[4.98,2.47],[3.18,-.64],[1.65,-2.42],[5.72,-.21]];
 if(autumn)row.push([-5.4,2.74],[3.6,-2.48],[6.12,.91]);
 for(let a of row)spawn('acorn',...a);
 for(let a of [[1.46,-.42],[2.81,-2.77],[5.93,1.79],[-5.98,1.73],[-1.7,-2.73],[-2.92,2.1],...(autumn?[[5.65,-2.585],[3.55,1.45]]:[])])spawn('grape',...a);
 for(let a of [[-4.02,.34],[4.72,.61]])spawn('truffle',...a);
 rebuildFood();
 function drop(x,z){
  const dir=x<0?1:-1;
  spawn('acorn',x+dir*.83,z+.81);spawn('acorn',min(bounds[1]-.02,x-dir*.19),z+.88);rebuildFood();
 }
 // Subtle, unbaked surface detail for the closest metres. Re-use the coat
 // study's tile in monochrome on the small flock grazing on the terraces.
 function surface(material,tag,source,uniforms={}){
  material.customProgramCacheKey=()=>tag;
  material.onBeforeCompile=shader=>{
   for(const [k,v] of Object.entries(uniforms))shader.uniforms[k]=v;
   shader.vertexShader='varying vec3 hillPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hillPoint=position;');
   shader.fragmentShader='varying vec3 hillPoint;\n'+(tag==='shear'?'uniform sampler2D shearMap;\n':tag==='wallow'?'uniform float tokajWind;\n':'')+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+source)
  }
 }
 const sunBranch=`
   vec3 h=hillPoint;
   float v=sin(h.x*4.1+h.z*3.1+h.y*4.2)+cos(h.x*6.1-h.y*4.7+h.z*2.5);
   float d=sin(h.x*21.3-h.y*13.8+h.z*7.4)+cos(h.x*42.1+h.z*23.+h.y*16.1);
   float f=sin(h.x*72.7+h.y*62.4+h.z*54.)*sin(h.x*49.+h.z*103.116-h.y*68.);
   float sunlight=smoothstep(-.44,.54,v+.39*d+.77*f);
   diffuseColor.rgb*=mix(vec3(.61,.65,.68),vec3(1.22,1.17,.98),sunlight);
 `;
 surface(wall.m,'facade',sunBranch+`
   float edge=sin(hillPoint.x*149.+hillPoint.y*106.)*sin(hillPoint.y*102.+hillPoint.x*124.);
   diffuseColor.rgb*=1.+.098*edge;
 `);
 surface(stone.m,'stone',sunBranch);
 surface(trunks.m,'trunk',sunBranch+`
   diffuseColor.rgb*=mix(.63,1.11,smoothstep(-.025,.7,hillPoint.y));
 `);
 const rolling={value:0};
 surface(puddle.m,'wallow',`
   vec3 p=hillPoint;
   float t=tokajWind;
   vec2 uv=p.xz-vec2(-2.5,-.73);
   float u1=length(uv-vec2(.31,.19));
   float u2=length(uv+vec2(.52,-.32));
   float a=sin(64.*u1-3.*t)+sin(52.*u2-2.6*t);
   float b=sin(101.*uv.y+uv.x*21.92+.43*a+2.*t);
   float c=sin(uv.x*33.12-uv.y*131.1+t)*cos(uv.x*23.-uv.y*321.-t*.91);
   float r=.72*b+.35*a+.32*c;
   float leaf=sin(24.*uv.x+11.3*uv.y+r*1.8)+sin(41.*uv.x+24.21*uv.y+.54*c+r*2.26);
   float halo=smoothstep(.05,.49,u1);
   float dark=smoothstep(.4,1.61,leaf+sin(uv.x*6.871+uv.y*14.+b));
   float spark=smoothstep(.89,1.5,r)*(1.-halo);
   diffuseColor.rgb*=mix(vec3(.43,.46,.37),vec3(1.36,1.37,1.4),.66-.47*dark+.139*r);
   diffuseColor.rgb+=vec3(.89,.85,.71)*spark;
 `,{tokajWind:rolling});
 function shearMaterial(){
  const m=lit();
  if(textures.fleece)surface(m,'shear',`
   vec3 z=hillPoint;
   vec3 r=abs(normalize(z-vec3(0.,.54,0.)));
   vec3 w=r*r*r*r;
   w/=max(.000001,dot(w,vec3(1.)));
   vec3 coord=z*2.51+vec3(1.,.05,.17);
   float f=texture2D(shearMap,coord.xy).g*w.z+texture2D(shearMap,coord.zy).g*w.x+texture2D(shearMap,coord.xz).g*w.y;
   float pattern=.66+.77*f+.61*smoothstep(.06,.48,f);
   diffuseColor.rgb*=mix(1.,pattern,smoothstep(.36,.57,diffuseColor.r));
  `,{shearMap:{value:textures.fleece}});
  return m
 }
 // Grazing sheep. A shared fleece and head mesh permits a slow, independent
 // nod for each animal without rebuilding the pasture or simulation data.
 function sheepForms(){
  const fleece=buffer(shearMaterial()),head=buffer(lit()),ivory=C(0xe9dfc8),muzzle=C(0xb9a68b),dark=C(0x241d19);
  egg(fleece,0,.556,0,.464,.294,.251,ivory,low?26:42,low?18:27,0,0,.105);
  for(let s of [-1,1])for(let q of [-1,1]){
   const x=s*.289,z=q*.123,legX=x+q*.034;
   const front=s<0;
   tube(fleece,[[legX,.034,z,.029],[legX+.024,.133,z,.033],[legX+(front? .012:.058),.19,z,.039],[legX-.011,.32,z,.056],[x,.391,z,.089],[x,.507,z,.092]],muzzle,9);
   egg(fleece,legX-.018,.038,z,.051,.036,.038,dark,8,5);
   egg(fleece,x,.423,z,.105,.14,.083,ivory,12,8,.1,.17,.068)
  }
  egg(fleece,.427,.498,0,.06,.141,.064,ivory,9,6,0,.22);
  egg(head,-.086,-.084,0,.125,.212,.134,ivory,17,10,0,-.37,.032);
  egg(head,-.197,-.232,0,.103,.18,.096,muzzle,15,11,0,-.59);
  egg(head,-.263,-.345,0,.086,.069,.068,C(0x7d695a),13,7);
  egg(head,-.307,-.355,0,.048,.037,.064,dark,10,6);
  for(let s of [-1,1]){
   egg(head,-.125,-.129,s*.131,.103,.031,.044,C(0xbaa489),10,5,s*.803,.14);
   egg(head,-.235,-.214,s*.088,.023,.018,.014,dark,10,6);
   egg(head,-.245,-.202,s*.098,.005,.005,.006,C(0xffffff),6,4);
   egg(head,-.244,-.181,s*.081,.046,.019,.028,C(0xb39b83),9,5)
  }
  egg(head,-.20,-.14,0,.087,.066,.096,ivory,14,9,0,.11,.12);
  return [emit(fleece),emit(head)]
 }
 const sheepParts=sheepForms(),sheep=[];
 function grazing(x,z,yaw,size,active=false){
  const o=new T.Group();root.add(o);o.position.set(x,height(x,z),z);o.rotation.y=yaw;o.scale.setScalar(size);
  let [body,head]=sheep.length?sheepParts.map(a=>a.clone()):sheepParts;
  head.position.set(-.307,.465,0);o.add(body,head);sheep.push({head,shift:R()*6.28});
  shadow(x-.089,o.position.y+.025,z,.92*size,.38*size);shadow(x-.08,o.position.y+.026,z,.68*size,.29*size);
  if(active)items.push({x:x-.73,z:z+.29,type:'sheep',used:false});
 }
 grazing(4.76,-1.78,.41,1.05,true);
 grazing(2.12,-6.22,2.83,.91);grazing(-2.76,-7.86,2.74,.86);grazing(6.37,-7.16,.2,.88);grazing(-6.59,-6.35,2.6,.86);grazing(-.85,-13.71,2.9,.94);
 // A low cool draft at the cellar sills, pollen motes in the shafts of sunlight.
 const vapour=buffer(basic(shade,{transparent:true,opacity:.148,depthWrite:false}));
 for(let k=-1;k<=1;k++){
  const c=cellars[5+k];
  for(let j=0;j<6;j++)card(vapour,c.x+range(-.59,.28),.008,c.z+range(.12,.49),range(.43,.91),range(.17,.49),range(-.45,.45),C(0x9ac8db),C(0xd1f3ff))
 }
 // Late morning light through a break in the far canopy.
 const haze=buffer(basic(shade,{transparent:true,opacity:snow? .21:.43,depthWrite:false,fog:false,blending:T.AdditiveBlending}));
 const gold=snow?0xe3f4ff:0xffdc8d;
 card(haze,2.72,1.3,-12.8,8.54,6.93,0,C(gold,.43));
 card(haze,2.74,3.01,-12.8,3.72,3.72,0,C(gold,.83));
 card(haze,2.78,4.46,-12.8,.85,.85,0,C(0xfffbdb));
 const breeze=emit(vapour),dustPositions=new Float32Array((low?90:210)*3);
 for(let i=0;i<dustPositions.length;i+=3){dustPositions[i]=range(-9,8);dustPositions[i+1]=range(-.44,4);dustPositions[i+2]=range(-7,3.8)}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(dustPositions,3));
 const pm=new T.PointsMaterial({color:snow?0xf3fcff:0xffef9c,size:snow? .041:.023,map:shade,transparent:true,opacity:snow? .86:.71,depthWrite:false});
 const dust=new T.Points(pg,pm);meshes.add(pg);mats.add(pm);root.add(dust);
 for(const B of buckets)if(B.p.length)emit(B);
 // Interior movement eases to a slightly wider view, leaving the closest
 // foreground available for touch controls.
 let px=0,pz=0,travel=0,cx=0,cz=0,initial=true;
 function update(x,z,time,dt,reduce){
  const t=reduce?0:time; rolling.value=snow?0:t;
  for(let it of collectibles)if(it.used&&!it.pendingBite&&!it.hidden){
   const p=foodMesh.geometry.attributes.position,a=shadeMesh.geometry.attributes.position;
   for(let i=it.start;i<it.end;i++)p.setY(i,-2);
   for(let i=it.shade;i<it.shadeEnd;i++)a.setY(i,-2);
   p.needsUpdate=a.needsUpdate=true;it.hidden=true
  }
  for(let {head,shift} of sheep)head.rotation.z=.095*sin(t*1.74+shift)-.55*pow(max(0,sin(t*.82+shift)),7);
  breeze.position.x=sin(.79*t)*.163;breeze.position.y=.032+.027*sin(t*1.03);
  shimmer.position.x=.029*sin(.91*t);shimmer.material.opacity=.44+.16*sin(t*1.96);
  if(!reduce){
   const pa=pg.attributes.position;
   for(let i=0;i<pa.count;i++){
    let y=pa.getY(i)+dt*(snow?-.39-.19*sin(i):.064+.091*sin(i+t*.84));
    pa.setY(i,y<-.43?3.3:y>3.3?-.43:y)
   }pa.needsUpdate=true;dust.position.x=sin(.39*t)*.64
  }
  const amount=clamp(Math.hypot(x-px,z-pz)/max(.00001,dt*1.27));
  travel=reduce? .6:lerp(travel,amount,1-Math.exp(-dt*(amount>travel?4.15:1.82)));
  const blend=initial||reduce?1:1-Math.exp(-12*dt);
  cx=lerp(cx,x,blend);cz=lerp(cz,z,blend);px=x;pz=z;initial=false;
  const aspect=camera.aspect,fac=clamp((1.42-aspect)*.9),edge=clamp((-cz-1.76)*.75);
  const distance=3.41+.81*travel+fac*1.68+max(0,.68-aspect)*5.2;
  const lift=1.164+travel*.84+fac*.41;
  const centerX=cx+(.417-.32*travel)*(1-.76*fac)*clamp(1-abs(cx)*.24);
  camera.position.set(centerX,lift,cz+distance);
  camera.fov=38+fac*8;camera.near=.055;camera.far=85;camera.updateProjectionMatrix();
  camera.lookAt(centerX,.759+.034*travel+.074*edge,cz);camera.updateMatrixWorld();
 }
 function dispose(){
  root.removeFromParent();for(let g of meshes)g.dispose();for(let m of mats)m.dispose();for(let t of maps)t.dispose();
  if(scene.fog===ourFog){scene.fog=fog;scene.background=bg}
 }
 update(0,0,0,1/60,false);
 return {update,items,bounds,drop,dispose,obstacles:[[-5.21,-2.64,.89],[4.76,-1.78,.86]]};
};
})();
