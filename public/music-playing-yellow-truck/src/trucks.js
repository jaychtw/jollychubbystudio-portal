/* Fleet workshop. All dimensions in metres, cab forward along -Z.
   Each rigid part is baked once into a single indexed painted mesh. */
(() => {
'use strict';
const T=THREE, π=Math.PI, τ=2*π, sin=Math.sin,cos=Math.cos;
const yellow=0xffbc1b, amber=0xd08313, straw=0xffd14d, iron=0x53535a, dark=0x262731, silver=0xbdbbb4, rubber=0x23232a, white=0xf3f1e7, black=0x11111a;
const add=(a,b)=>a.map((n,i)=>n+b[i]), sub=(a,b)=>a.map((n,i)=>n-b[i]), mul=(a,k)=>a.map(n=>n*k), length=a=>Math.hypot(...a), unit=a=>mul(a,1/length(a));
const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X];
const tints=new Map();
function tint(c){if(Array.isArray(c)) return c; if(!tints.has(c))tints.set(c,new T.Color(c).toArray());return tints.get(c)}
const dim=(c,k)=>mul(tint(c),k);
const sides=[-1,1], up=[0,1,0], rear=[0,0,1], right=[1,0,0];
let seed=65485;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const TILE=256, NX=5, NY=5;
let enamel,shade;
function materials(){
 if(enamel) return;
 function sheet(w=TILE*NX,h=TILE*NY){const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
 const ink=sheet(), metal=sheet(), light=sheet();
 function tile(n,base,rough,met,lit='#000'){
   for(const g of [ink,metal,light]){if(n)g.restore();g.save();g.setTransform(1,0,0,1,n%NX*TILE,Math.floor(n/NX)*TILE);
    g.beginPath();g.rect(0,0,256,256);g.clip();g.fillStyle=g===ink?base:g===light?lit:'rgb(0,'+rough+','+met+')';g.fillRect(0,0,256,256)}
 }
 function grad(ctx,stops,x=0,y=256){let g=ctx.createLinearGradient(0,0,x,y);stops.forEach(([pos,col])=>g.addColorStop(pos,col));return g}
 function wash(stops){ink.fillStyle=grad(ink,stops);ink.fillRect(0,0,256,256)}
 function patina(count,alpha){
   for(let i=0;i<count;i++){
    const x=rand()*256,y=(1-rand()**2)*256;
    ink.fillStyle='rgba(45,28,14,'+rand()*alpha+')';ink.fillRect(x,y,Math.min(256-x,rand()**4*6+1),1+rand()*1.7);
   }
 }
 function label(text,x,y,size,col='#12121b'){ink.fillStyle=col;ink.textAlign='center';ink.font='900 '+size+'px Arial, '+L10n.font;ink.fillText(text,x,y,230)}
 tile(0,'#fff',144,24);
 tile(1,'#fff',117,56);
 wash([[0,'#eae7e4'],[.035,'#fff'],[.46,'#fff'],[.8,'#f9f7f3'],[.98,'#dfd8d0'],[1,'#c3bdb9']]);patina(165,.36);
 tile(2,'#fff',84,153);
 tile(3,'#fff',48,59);
 wash([[0,'#b3d1d8'],[.2,'#839fb1'],[.62,'#4b6372'],[1,'#253241']]);
 // Faint interior silhouettes, dashboard and steering wheel behind the glass.
 ink.fillStyle='#1a283357';
 for(const x of [36,153]){
  ink.beginPath();ink.moveTo(x,245);ink.lineTo(x+4,141);ink.quadraticCurveTo(x+4,121,x+19,119);ink.lineTo(x+54,119);ink.quadraticCurveTo(x+70,123,x+69,142);ink.lineTo(x+76,245);ink.fill();
  ink.beginPath();ink.moveTo(x+15,115);ink.lineTo(x+15,85);ink.quadraticCurveTo(x+36,61,x+55,85);ink.lineTo(x+57,115);ink.fill();
 }
 ink.fillStyle='#1425338a';ink.beginPath();ink.moveTo(0,244);ink.lineTo(15,206);ink.quadraticCurveTo(77,222,255,202);ink.lineTo(256,256);ink.lineTo(0,256);ink.fill();
 ink.strokeStyle='#19242b95';ink.lineWidth=6;ink.beginPath();ink.ellipse(70,213,32,35,-.18,0,τ);ink.stroke();
 ink.fillStyle='#d4fbff4f';ink.beginPath();ink.moveTo(15,0);ink.lineTo(71,0);ink.lineTo(28,256);ink.lineTo(0,256);ink.lineTo(0,100);ink.fill();
 ink.fillStyle='#fbffff26';ink.beginPath();ink.moveTo(78,0);ink.lineTo(88,0);ink.lineTo(45,256);ink.lineTo(35,256);ink.fill();
 for(let k=0;k<3;k++){
   tile(4+k,k===1?'#fffcee':'#ffda51',105,30,k===1?'#323029':'#402503');
   ink.fillStyle=k===2?'#292224':'#cd2320';
   for(let i=-4;i<9;i++){let x=i*46;ink.beginPath();ink.moveTo(x+80,0);ink.lineTo(x+102,0);ink.lineTo(x-58,256);ink.lineTo(x-80,256);ink.fill()}
   wash([[0,'#59441d63'],[.08,'#fffffa00'],[.84,'#fffffa00'],[1,'#46291877']]);patina(140,.45);
 }
 tile(7,'#fff',230,0);
 tile(8,'#fff',74,15,'#fff1bc');
 tile(9,'#ffb800',67,15,'#ff8109');
 tile(10,'#e5130e',63,16,'#b80503');
 tile(11,'#fff',154,16);
 for(let i=0;i<64;i++){ink.fillStyle='rgba(57,33,10,'+(.35*rand())+')';ink.fillRect(0,i*4,256,1.5)}
 for(let k=0;k<2;k++){
   tile(12+k,'#10151a',148,13);ink.fillStyle='#fbf8eb';ink.fillRect(13,13,230,230);
   label('0'+(k+1),128,198,202);
 }
 tile(14,'#262630',115,89);
 for(let j=0;j<9;j++)for(let i=0;i<8;i++){ink.fillStyle='#09080d';ink.fillRect(i*32+3,j*29+6,26,17)}
 tile(15,'#ecb331',150,15);ink.strokeStyle='#3e3431';ink.lineWidth=11;ink.beginPath();ink.moveTo(128,16);ink.lineTo(18,229);ink.lineTo(238,229);ink.closePath();ink.stroke();label('!',128,204,154);
 tile(16,'#ecebe5',143,20);label('TX • 088',128,189,176);
 tile(17,'#fff',102,50);label('保持距離',128,151,57);
 tile(18,'#fff',201,0);
 for(let i=0;i<130;i++){
  let x=rand()*228,y=rand()*215;
  ink.fillStyle=['#87b6cb','#6ba9bb','#91be87','#fff1bf','#d88974','#f0a837','#3f8880','#b6d7d9'][i%8];
  ink.beginPath();ink.ellipse(x+14,y+20,13,22,rand()*3,0,τ);ink.fill();
  ink.fillStyle='#ffffff65';ink.fillRect(x+9,y+8,5,13);
 }
 wash([[0,'#e7f6ff99'],[.75,'#ccddef40'],[1,'#73684faa']]);
 tile(19,'#fff',63,176);
 wash([[0,'#fafcfe'],[.29,'#fff'],[.43,'#cecdd1'],[.57,'#97959b'],[.78,'#e2dfd8'],[1,'#a6a6a6']]);
 tile(20,'#c49e69',189,6);
 ink.fillStyle='#dbbe95';ink.fillRect(107,0,43,256);label('↑↑',48,219,56);
 tile(21,'#fff',174,61);patina(1520,.43);wash([[0,'#1e14125c'],[.4,'#00000000'],[1,'#190f0c7a']]);
 tile(22,'#fff',149,26);
 ink.fillStyle='#363135';for(let i=0;i<8;i++)ink.fillRect(3,i*32+7,250,17);
 tile(23,'#ffdc56',97,12,'#423311');
 ink.fillStyle='#c01e1b';for(let i=0;i<2;i++){ink.beginPath();ink.moveTo(128,10);ink.lineTo(128,154);ink.lineTo(0,256);ink.lineTo(0,110);ink.fill();ink.translate(256,0);ink.scale(-1,1)}
 tile(24,'#fff',91,120);
 wash([[0,'#cccbcc'],[.07,'#fff'],[.4,'#fff'],[.66,'#c4c4c4'],[1,'#75767a']]);
 function map(canvas,srgb=true){let m=new T.CanvasTexture(canvas.canvas);if(srgb)m.colorSpace=T.SRGBColorSpace;m.anisotropy=2;return m}
 const orm=map(metal,false);
 enamel=new T.MeshStandardMaterial({map:map(ink),metalnessMap:orm,roughnessMap:orm,metalness:1,roughness:1,vertexColors:true,emissive:0xffffff,emissiveMap:map(light),side:T.DoubleSide});
 const sm=sheet(128,128);const g=sm.createRadialGradient(64,64,0,64,64,64);
 [[0,.9],[.46,.79],[.74,.36],[.962,0],[1,0]].forEach(([x,a])=>g.addColorStop(x,'rgba(16,8,13,'+a+')'));sm.fillStyle=g;sm.fillRect(0,0,128,128);
 shade=new T.MeshBasicMaterial({map:map(sm),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1,side:T.DoubleSide});
}
const plane=(axis,a,b,c)=>axis==='x'?[c,b,a]:axis==='y'?[a,c,b]:[a,b,c];
const flatten=(axis,p)=>axis==='x'?[p[2],p[1]]:axis==='y'?[p[0],p[2]]:[p[0],p[1]];
const rounded=(a,b,w,h,r=0)=>{
 const x=a-w/2,X=a+w/2,y=b-h/2,Y=b+h/2;
 return r?[[x+r,y],[X-r,y],[X,y+r],[X,Y-r],[X-r,Y],[x+r,Y],[x,Y-r],[x,y+r]]:[[x,y],[X,y],[X,Y],[x,Y]];
};
class Part{
 constructor(){this.p=[];this.u=[];this.c=[];this.i=[];this.n=[]}
 geom(){
  const g=new T.BufferGeometry();
  for(const [attr,data,size] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])g.setAttribute(attr,new T.Float32BufferAttribute(data,size));
  g.setIndex(this.i);return g;
 }
 point(p,c,tex,u,v,n){if(tex===2||tex===7||tex===8||tex===9||tex===10)u=v=.5;if(tex>=4&&tex<=6)v=.434+v*.132;this.p.push(...p);this.c.push(...tint(c));this.u.push((tex%NX+.024+u*.952)/NX,1-(Math.floor(tex/NX)+.024+v*.952)/NY);this.n.push(...n)}
 // Default quad order is clockwise from the upper left.
 face(a,b,c,d,color,tex=0,norm=null){
  const j=this.p.length/3,n=norm||unit(cross(sub(b,a),sub(c,a)));
  this.point(a,color,tex,0,0,n);this.point(b,color,tex,1,0,n);this.point(c,color,tex,1,1,n);this.point(d,color,tex,0,1,n);
  this.i.push(j,j+1,j+2,j,j+2,j+3);
 }
 decal(axis,at,x,y,w,h,color,tex=0){const a=x-w/2,b=x+w/2,v=y+h/2,t=y-h/2;
   this.face(...[[a,v],[b,v],[b,t],[a,t]].map(([u,v])=>plane(axis,u,v,at)),color,tex)
 }
 profile(axis,at,depth,q,color,tex=0,bevel=0,side=color,sideTex=0){
  let x=Infinity,y=x,X=-x,Y=-x;
  for(let [a,b] of q){x=Math.min(x,a);X=Math.max(X,a);y=Math.min(y,b);Y=Math.max(Y,b)}
  const contour=q.map(([x,y])=>new T.Vector2(x,y));
  const tris=T.ShapeUtils.triangulateShape(contour,[]),m=q.length;
  const inner=q.map(([a,b],i)=>{
   if(!bevel)return [a,b];
   const s=unit(sub(q[(i+1)%m],q[i])),t=unit(sub(q[i],q[(i+m-1)%m]));
   let k=bevel/Math.max(.25,1+s[0]*t[0]+s[1]*t[1]);return [a-(s[1]+t[1])*k,b+(s[0]+t[0])*k];
  });
  const ring=(v,d)=>v.map(([a,b])=>plane(axis,a,b,at+d));
  const width=depth/2-bevel;
  const top=ring(q,width),bot=ring(q,-width);
  if(width>.0001) for(let i=0;i<m;i++){let j=(i+1)%m;this.face(top[i],top[j],bot[j],bot[i],side,sideTex)}
  for(let s of sides){
   const pts=ring(inner,s*depth/2),edge=s>0?top:bot;
   const n=plane(axis,0,0,axis==='z'?1:-1),j=this.p.length/3;
   for(let i=0;i<m;i++)this.point(pts[i],color,tex,(inner[i][0]-x)/(X-x),(Y-inner[i][1])/(Y-y),n);
   for(const f of tris)this.i.push(...f.map(i=>j+i));
   if(bevel) for(let i=0;i<m;i++){let k=(i+1)%m;this.face(pts[i],pts[k],edge[k],edge[i],dim(color,.92))}
  }
 }
 box(x,y,z,w,h,d,color,tex=0,b=0,axis='z',r=0){
  const [cx,cy]=flatten(axis,[x,y,z]),[W,H]=flatten(axis,[w,h,d]),k=axis==='x'?0:axis==='y'?1:2;
  if(!r&&!b){
   for(let [a,i] of [['x',0],['y',1],['z',2]])for(let s of sides)this.decal(a,[x,y,z][i]+s*[w,h,d][i]/2,...flatten(a,[x,y,z]),...flatten(a,[w,h,d]),color,a===axis?tex:0);
   return;
  }
  const corner=Math.min(r||b*1.4,.49*W,.49*H);
  this.profile(axis,[x,y,z][k],[w,h,d][k],rounded(cx,cy,W,H,corner),color,tex,Math.min(b,w*.38,h*.38,d*.38,corner*.75));
 }
 lathe(center,axis,profile,color,tex=0,N=12,close=true){
  const A=unit(axis),U=unit(cross(A,Math.abs(A[1])>.85?right:up)),V=cross(A,U);
  const P=(i,[d,r])=>add(add(center,mul(A,d)),mul(add(mul(U,cos(τ*i/N)),mul(V,sin(τ*i/N))),r));
  let prev=Array.from({length:N},(_,i)=>P(i,profile[0]));
  for(let s=1;s<profile.length;s++){
   const next=Array.from({length:N},(_,i)=>P(i,profile[s]));
   const c=profile[s][2]??color,t=profile[s][3]??tex;
   if(N>=10){
    const [d0,r0]=profile[s-1],[d1,r1]=profile[s],off=this.p.length/3;
    for(let i=0;i<=N;i++){
      const a=τ*i/N,radial=add(mul(U,cos(a)),mul(V,sin(a)));
      const n=unit(add(mul(radial,d1-d0),mul(A,r0-r1)));
      this.point(prev[i%N],c,t,i/N,1,n);
      this.point(next[i%N],c,t,i/N,0,n);
      if(i<N){let k=off+2*i;this.i.push(k,k+2,k+3,k,k+3,k+1)}
    }
   }else for(let i=0;i<N;i++){let j=(i+1)%N;this.face(prev[i],prev[j],next[j],next[i],c,t)}
   prev=next;
  }
  if(close)for(const row of [profile[0],profile[profile.length-1]]){
    let j=this.p.length/3;
    for(let i=0;i<N;i++){this.point(P(i,row),row[2]||color,row[3]??tex,.5+.5*cos(τ*i/N),.5+.5*sin(τ*i/N),A);
      if(i>1)this.i.push(j,j+i-1,j+i)}
  }
 }
 rod(a,b,r,c,tex=0,N=8,R=r){let d=sub(b,a);this.lathe(a,d,[[0,r],[length(d),R]],c,tex,N)}
 cyl(x,y,z,axis,r,d,c,tex=0,N=10){this.lathe([x,y,z],axis,[[-d/2,r],[d/2,r]],c,tex,N)}
}


function wheel(g,rim){
 // Radial tread blocks and a stepped bead, with a recessed hub.
 const o=[0,0,0];
 g.lathe(o,right,[[-.207,.325],[-.207,.427],[-.164,.485],[.164,.485],[.209,.427],[.221,.337],[.201,.295],[.15,.285]],rubber,7,24);
 for(let i=0;i<24;i++){
   const a=τ*i/24;
   for(let s of sides){
    const x=s*.174,v=s*.012;
    const p=(x,t,r)=>[x,sin(a+t)*r,cos(a+t)*r];
    const A=p(v,-.12,.505),B=p(x,-.06,.505),C=p(x,.13,.505),D=p(v,.067,.505);
    g.face(A,B,C,D,0x333238,7);g.face(B,C,p(s*.205,.13,.46),p(s*.205,-.06,.46),rubber,7);
    for(let [a,b,t,T] of [[A,B,-.12,-.06],[D,C,.067,.13]])g.face(a,b,p(x,T,.48),p(v,t,.48),black,7);
   }
 }
 g.lathe(o,right,[[.193,.3],[.225,.299],[.229,.27],[.163,.249],[.15,.189],[.188,.15],[.19,.092]],rim,2,20);
 g.cyl(.213,0,0,right,.094,.073,iron,2,12);
 g.cyl(.252,0,0,right,.073,.013,silver,2,12);
 g.lathe(o,right,[[.211,.396],[.224,.377],[.219,.364]],0x353339,7,24,false);
 g.lathe(o,right,[[.221,.332],[.228,.322],[.218,.313]],0x302d2d,7,24,false);
 for(let i=0;i<8;i++){
   let a=τ*i/8,u=a+π/8;
   g.cyl(.201,.135*sin(a),.135*cos(a),right,.027,.052,silver,2,6);
   g.cyl(.168,.216*sin(u),.216*cos(u),right,.026,.019,dark,7,6);
 }
}
function arch(g,z,c=iron){
 const q=[[z-.716,.796],[z-.5,1.106],[z-.34,1.171],[z+.426,1.171],[z+.665,.956],[z+.715,.763],[z+.604,.77],[z+.561,.899],[z+.388,1.076],[z-.376,1.076],[z-.619,.808]];
 for(let s of sides){
  g.profile('x',1.004*s,.414,[...q].reverse(),c,1,.018);
  g.box(1*s,.535,z+.669,.398,.50,.055,dark,7);
  g.box(1*s,.726,z+.705,.396,.054,.035,iron,2);
 }
}
function lamp(g,x,y,z,w,h,tex=10){
 g.box(x,y,z,w+.06,h+.06,.085,0x553629,0,.013,'z',.039);
 g.box(x,y,z+.044,w+.019,h+.019,.042,dark,2,0,'z',.036);
 g.box(x,y,z+.067,w,h,.039,white,tex,.008,'z',.024);
 for(let s of sides)g.box(x+s*w*.33,y,z+.089,.015,h*.84,.007,tex===10?0xcd4333:straw,0);
}
function flash(g,x,y,z){
 g.cyl(x,y+.027,z,up,.14,.056,dark,7,12);
 g.lathe([x,y,z],up,[[.055,.118],[.197,.1],[.213,.076]],white,9,12);
 g.cyl(x,y+.138,z,up,.11,.023,white,8,12);
}
function horn(g,x,y,z,r,brass){
 const c=brass?0xe5a840:silver,mid=brass?0x8d5922:iron;
 const v=unit([x*.42,.104,-1]),o=[x,y,z];
 g.lathe(o,v,[[-.328,.092],[-.309,.109],[-.14,.109],[-.124,.085,mid],[-.03,.083],[.115,.52*r],[.236,.734*r],[.306,.984*r],[.314,1.06*r,mid],[.346,1.06*r],[.352,.957*r],[.279,.715*r,dim(c,.64)],[.157,.455*r,dim(c,.38)],[.105,0.071,dim(c,.2)]],c,2,16);
 g.lathe(o,v,[[.1,.055],[.236,.051],[.247,.039]],c,2,10);
 g.box(x,y-r*.56-.021,z-.013,.098,r*1.15,.103,dark,2);
 g.box(x,y-.012,z+.323,.096,.069,.06,dark);
}
function cabin(g,id,z0,melody){
 const small=id<2,heavy=id===4||id===5,wh=id===6;
 const paint=wh?white:yellow,top=heavy?2.828:2.744,w=small?1.045:1.104;
 const f=z0+.107,b=f+(small?1.875:1.795),k=heavy?.107:.304;
 g.profile('x',0,w*2,[[f+.036,.878],[f+.88,.878],[b-.09,1.06],[b,1.22],[b,top-.13],[b-.09,top-.02],[f+.17+k,top],[f+.035+k,top-.077],[f,1.738]],paint,1,.066,paint,1);
 // A convex truck nose, tinted windscreen, wiper pivots and rubber sill.
 g.box(0,1.264,f+.158,w*2-.038,.934,.368,paint,1,.078,'z',.154);
 g.box(0,top-.051,(f+b+k)/2,1.997,.082,b-f-k-.219,wh?0xa3a4a0:0xb5781d,1,.032,'y',.145);
 const far=f+k+.016;
 const glass=(x,y,z,W,Y,Z,c,t)=>g.face([-W,Y,Z],[W,Y,Z],[x,y,z],[-x,y,z],c,t);
 glass(w-.086,1.735,f-.018,w-.137,top-.111,far,dark,7);
 glass(w-.133,1.79,f-.017,w-.175,top-.156,far-.019,white,3);
 g.rod([-w+.183,top-.157,far-.023],[w-.183,top-.157,far-.023],.017,iron,2,6);
 for(let s of sides){
   const a=s*.437;
   g.rod([a+.171,1.693,f-.079],[a-.128,1.824,f-.063],.018,rubber,7,5);
   g.rod([a-.364,1.826,f-.063],[a+.225,1.822,f-.063],.024,dark,7,5);
   g.cyl(a+.17,1.692,f-.065,rear,.037,.068,black,7,8);
   // Body seams on the doors.
   const door=[[f+.113,1.287],[b-.202,1.287],[b-.142,top-.208],[f+.147+k,top-.205],[f+.113,1.79]];
   g.profile('x',s*(w+.004),.017,door,wh?0x797774:0x926223);
   g.profile('x',s*(w+.018),.014,[[f+.13,1.301],[b-.22,1.301],[b-.164,top-.223],[f+.164+k,top-.222],[f+.13,1.788]],paint,1);
   const win=(m,c,t,x)=>{
    let e=b-(heavy?.596:.227),v=top-.185;
    g.profile('x',s*(w+x),.021,[[f+.156+m,1.677+m],[f+.505,1.677+m],[f+.824,1.795+m],[e-.082-m,1.795+m],[e-m,1.873+m],[e-m,v-.091],[e-.069-m,v-m],[f+.202+k+m,v-m],[f+.156+m,1.793]],c,t)
   };
   win(0,dark,7,.029);win(.055,white,3,.046);
   if(heavy){
    g.box(s*(w+.036),2.252,b-.352,.07,.75,.36,dark,7,0,'x',.054);
    g.box(s*(w+.075),2.252,b-.352,.016,.656,.277,white,3,0,'x',.054);
   }
   g.box(s*(w+.065),1.62,b-(heavy?.711:.35),.071,.077,.201,dark,7,.014,'x');
   if(small){
    g.decal('x',s*(w+.026),f+.88,1.442,1.478,.094,white,4);
    g.decal('x',s*(w+.032),f+.907,1.488,-.374*s,.364,white,12+id);
   }else{
    g.decal('x',s*(w+.035),f+.636,1.466,-.285*s,.134,paint,17);
   }
   g.rod([s*(w-.06),1.656,f+.017],[s*(w+.214),1.744,f+.203],.028,dark,7);
   g.rod([s*(w+.209),1.744,f+.203],[s*(w+.244),2.093,f+.268],.029,dark,7);
   g.box(s*(w+.231),2.106,f+.254,.172,.452,.153,dark,7,.032,'z',.061);
   g.box(s*(w+.231),2.106,f+.334,.133,.39,.013,silver,2,0,'z',.041);
   // Sealed beams and indicators.
   if(heavy||small){
    g.cyl(s*(w-.268),1.168,f-.028,rear,.192,.095,dark,7,16);
    g.cyl(s*(w-.268),1.168,f-.086,rear,.17,.058,silver,2,16);
    g.cyl(s*(w-.268),1.168,f-.119,rear,.132,.023,white,8,16);
    if(heavy){
     g.box(s*.829,1.513,f-.037,.281,.137,.06,iron,0,.017);
     g.box(s*.829,1.513,f-.074,.24,.096,.035,white,9,.008);
    }
   }else{
    const X=s*.882;
    g.box(X,1.21,f-.019,.347,.524,.096,iron,2,.027,'z',.083);
    g.box(X,1.165,f-.073,.279,.289,.039,white,8,.012,'z',.053);
    g.box(X,1.39,f-.071,.282,.112,.031,white,9,.011);
   }
 }
 const gh=heavy?.638:wh?.4:.338, gy=heavy?1.246:1.184,gw=heavy?1.119:1.15;
 g.box(0,gy,f-.025,gw+.095,gh+.089,.097,silver,2,.038,'z',.127);
 g.box(0,gy,f-.084,gw,gh,.049,dark,14,.012,'z',.083);
 for(let y of [-1,0,1])g.box(0,gy+y*gh*.28,f-.113,gw-.041,.032,.031,wh?white:silver,2);
 if(heavy)g.box(0,gy,f-.143,.069,gh,.04,silver,2);
 g.cyl(0,gy+gh*.47,f-.163,rear,.096,.071,silver,2,14);
 g.cyl(0,gy+gh*.47,f-.202,rear,.057,.021,heavy?0xd03a28:iron,2,14);
 g.box(0,.729,z0+.118,2*w+.091,.39,.295,small?id===0?paint:iron:wh?white:silver,id===0?4:2,.061,'z',.079);
 g.box(0,.72,z0-.037,.517,.187,.026,dark,14,.007,'z',.035);
 for(let s of sides){
   g.box(s*.783,.726,z0-.041,.212,.139,.029,dark,0,.009);
   for(let y of [.647,.805])g.cyl(s*.954,y,z0-.037,rear,.021,.034,iron,2,6);
   g.box(s*(w+.048),1.271,f+.102,.045,.076,.135,white,9,.011,'x');
   g.box(s*.783,.726,z0-.066,.17,.1,.029,white,9,.008);
   if(heavy){
    g.cyl(s*.488,.733,z0-.04,rear,.085,.14,iron,2,10);
    g.rod([s*.488-.057,.735,z0-.107],[s*.488-.057,.565,z0-.176],.038,silver,2);
    g.rod([s*.488+.057,.735,z0-.107],[s*.488+.057,.565,z0-.176],.038,silver,2);
    g.box(s*.488,.565,z0-.176,.168,.069,.065,silver,2,.017);
   }
 }
 g.box(0,2.239,b+.026,1.097,.553,.071,white,3,.025);
 g.box(0,top-.024,(f+b+k)/2,1.955,.104,b-f-k-.27,paint,1,.039,'y',.118);
 const H=top+.028,A=f+k+.526;
 if(id===1){
  g.box(0,H+.064,b-.35,1.541,.104, .294,dark,7,.033);
  g.box(0,H+.147,b-.35,1.496,.139,.269,white,9,.049);
  g.box(0,H+.146,b-.35,.615,.144,.28,white,8,.017);
 }else if(!small)for(let s of sides)flash(g,s*.829,H,f+k+.442);
 if(melody===0){
  for(let s of sides)horn(g,s*.314,H+.272,A,.229,false);
 }else{
  g.box(0,H+.102,A,.807,.17,.242,iron,2,.019);
  horn(g,0,H+.444,A,.341,true);
  for(let s of sides)horn(g,s*.426,H+.242,A-.08,.154,true)
 }
 if(!small&&!wh){
  const x=-.938,z=b+.167;
  g.cyl(x,2.187,z,up,.095,1.383,iron,2,12);
  g.cyl(x,2.078,z,up,.136,.864,silver,14,14);
  g.rod([x,2.865,z],[x,3.007,z+.118],.094,iron,2,12);
  g.cyl(x,3.009,z+.117,rear,.081,.042,black,7,12);
 }
}


function chassis(g,id,start,end,axles,paint){
 g.box(0,.786,(start+end)/2,1.454,.411,end-start-.61,dark,7,.056);
 for(let z of axles){
   arch(g,z,id===0||id===6?paint:iron);
   g.cyl(0,.507,z,right,.139,1.978,iron,2,10);
 }
 const a=axles[0]+.725,b=axles[1]-.721,z=(a+b)/2;
 if(b>a+.2){
  for(let s of sides){
    let x=.867*s;
    g.cyl(x,.711,z,rear,.286,b-a,silver,24,14);
    for(let k of sides){
      g.cyl(x,.711,z+(b-a)*.31*k,rear,.299,.076,dark,7,14);
      g.cyl(x,.711,z+(b-a)*.31*k,rear,.302,.036,iron,2,14);
    }
    g.cyl(x,1.009,z,up,.076,.059,iron,2);
    if(id===6)for(let y of [.528,.92]){
      g.box(s*1.17,y,z,.062,.139,b-a,white,5,0,'x');
    }
  }
 }
}
function exhaust(g,z,count=3,y=.533){
 const jets=[];
 for(let i=0;i<count;i++){
   let x=(i-(count-1)/2)*(count===3?.373:1.145);
   g.lathe([x,y,z],rear,[[-.432,.121],[-.254,.153],[-.22,.139,0x918292],[-.117,.157],[-.084,.17,0xd2cac2],[-.039,.17,0x6f7888],[0,.167],[.014,.153],[.014,.128,0xdcd8d1],[-.016,.126,0x827478],[-.105,.119,0x482e33],[-.14,.11,black]],silver,2,16);
   g.cyl(x,y,z-.132,rear,.109,.021,0x35212b,7,12);
   jets.push([x,y,z+.028]);
 }
 return jets;
}
function compactor(g,id,gate,start,end){
 const heavy=id===4;
 const B=end-.107, Y=heavy?3.054:2.949, Z=B-1.159;
 // The rounded press shell, side jambs, forward band and wear strip.
 g.profile('z',(start+Z)/2,Z-start,[[ -1.093,1.162],[1.093,1.162],[1.15,1.378],[1.15,Y-.274],[1.068,Y-.054],[.891,Y],[-.891,Y],[-1.068,Y-.054],[-1.15,Y-.274],[-1.15,1.378]],yellow,1,.042,yellow,1);
 g.box(0,Y-.013,(start+Z)/2,1.623,.061,Z-start-.143,yellow,1,.024,'y');
 for(let z of [start+.261,Z-.279])g.box(0,Y+.031,z,1.821,.07,.062,straw,1,.018);
 for(let s of sides){
   const x=s*1.166;
   g.profile('x',x,.035,[[start+.119,1.252],[Z-.126,1.252],[Z-.095,Y-.24],[start+.138,Y-.24],[start+.097,Y-.392]],yellow,1,.008);
   for(let p of [start+.096,Z-.077]){
     g.box(x,2.008,p,.108,1.688,.133,straw,1,.021,'x');
     g.rod([s*1.156,2.799,p],[s*.953,Y+.018,p],.052,amber,2,8);
   }
   g.box(x*.77,Y+.038,(Z+start)/2,.084,.082,Z-start,iron,2,.016);
   g.box(x,1.311,(Z+start)/2,.065,.164,Z-start-.131,white,heavy?5:4,.008,'x');
   g.decal('x',s*1.187,start+.421,1.518,-.448*s,.123,yellow,17);
   g.decal('x',s*1.187,Z-.357,1.593,.205,.214,white,15);
   if(heavy && s===-1){
     for(let a of [.32,.69]){
       g.rod([x*1.073,1.14,start+a],[x*1.073,Y-.066,start+a],.032,silver,2);
       g.rod([x*1.073,Y-.066,start+a],[s*.94,Y+.117,start+a],.032,silver,2);
     }
     for(let k=0;k<7;k++)g.rod([x*1.073,1.26+k*.272,start+.3],[x*1.073,1.26+k*.272,start+.711],.027,silver,2,6);
   }
 }
 // Tailgate is an open cavity between two tapered cheeks.
 const Q=[[Z-.035,1.168],[Z+.424,.846],[B-.142,.796],[B,.94],[B,2.053],[B-.462,Y-.193],[B-.631,Y+.021],[Z-.084,Y+.019]];
 for(let s of sides){
   const x=1.001*s;
   g.profile('x',x,.221,Q,yellow,1,.032,amber,1);
   g.profile('x',.902*s,.047,[[Z+.06,.999],[B-.102,.999],[B-.049,1.19],[B-.413,1.644],[Z+.041,1.761]],0x554137,21,.013);
   g.profile('x',.885*s,.039,[[Z+.117,1.633],[B-.451,1.633],[B-.19,2.214],[B-.342,Y-.48],[Z+.107,Y-.427]],0x704826,21,.007);
   for(let j of [0,1,2,3])g.cyl(1.176*s,1.202+j*.396,B-.219-.13*j,right,.031,.094,iron,2,6);
   g.profile('x',s*1.123,.068,[[Z+.105,1.251],[Z+.464,.963],[B-.157,.956],[B-.102,1.071],[B-.105,2.006],[B-.539,Y-.271],[Z+.135,Y-.115]],amber,1,.014);
   // Tangential reinforcing ribs and polished lift strut.
   for(let j of [0,.406,.821]){
    g.rod([s*1.167,1.252+j,Z+.176],[s*1.167,1.38+j,B-.183-.172*j],.039,yellow,1,6)
   }
   const d=s*1.212;
   g.rod([d,Y-.136,Z+.041],[d,1.075,B-.258],.072,iron,2,10);
   g.rod([d,Y-.138,Z+.035],[d,2.028,B-.598],.093,yellow,1,10);
   g.rod([d,2.017,B-.6],[d,1.318,B-.34],.048,silver,2,10);
   for(let [a,b] of [[Z+.04,Y-.153],[B-.247,1.074],[B-.602,2.02]]){
    g.cyl(s*1.209,b,a,right,.122,.164,amber,1,14);
    g.cyl(s*1.297,b,a,right,.08,.036,iron,2,10);
    g.cyl(s*1.319,b,a,right,.047,.03,silver,2,6)
   }
   g.rod([x,Y-.077,Z+.398],[x,1.996,B+.007],.055,straw,1);
   g.box(s*1.106,1.798,B+.038,.165,.303,.061,iron,2,.016,'z',.048);
   g.box(s*1.106,1.803,B+.091,.124,.235,.06,white,10,.02);
   // Grab bars.
   for(let y of [2.26,1.93])g.rod([d,y,B-.136],[d,y,B+.027],.025,silver,2,6);
   g.rod([d,2.258,B+.027],[d,1.929,B+.027],.026,silver,2,6);
   g.box(s*1.039,.708,B-.179,.4,.092,.563,iron,2,.019);
   g.box(s*1.039,.761,B-.179,.391,.024,.53,silver,14);
   g.box(s*.99,.847,B-.257,.101,.267,.103,dark);
 }
 g.box(0,1.824,Z+.025,1.877,1.586,.166,iron,21,.021);
 for(let i=-2;i<=2;i++)g.box(.377*i,1.842,Z+.128,.128,1.076,.061,0x35333c,21,.014);
 for(let j=0;j<2;j++)g.cyl(0,1.624+j*.607,Z+.181,right,.106,1.839,0x383132,2,14);
 g.box(0,.919,Z+.557,1.961,.263,1.047,0x3d3332,21,.037,'y');
 for(let x of [-.641,-.321,0,.321,.641])g.box(x,1.056,Z+.807,.103,.026,.365,0x4c3a30,21,.007,'y');
 g.cyl(0,1.192,Z+.501,right,.154,1.785,iron,2,16);
 for(let s of sides){
   g.rod([.804*s,Y-.471,B-.378],[.804*s,1.666,B-.674],.062,dim(silver,.83),2,10);
   g.rod([.804*s,Y-.471,B-.378],[.804*s,2.079,B-.517],.079,dim(yellow,.83),1,10);
 }
 for(let s of sides){g.rod([s*.846,1.029,B-.047],[s*.846,1.532,Z+.284],.052,0x352b2a,2,8);g.rod([s*.732,1.032,B-.103],[s*.732,1.092,Z+.431],.043,0x655449,2,8)}
 for(let x of [-.62,0,.62])g.cyl(x,1.191,Z+.501,right,.162,.069,dark,7,10);
 // Hinge origin (Y-.39, B-.456), plate swings into the compactor at a stop.
 gate.box(0,-.508,-.039,1.694,1.012,.147,heavy?amber:iron,21,.026);
 for(let x of [-.75,-.473,.473,.75]){
   gate.box(x,-.498,.052,.092,.764,.078,heavy?yellow:0x8c837c,24,.012);
   gate.cyl(x,-.872,.104,rear,.035,.023,silver,2,6)
 }
 gate.box(0,-.532,.041,.545,.518,.042,0x453e3f,21,.01);
 gate.cyl(0,-.957,.059,right,.145,1.634,heavy?yellow:0x8e8276,2,18);
 for(let x of [-.81,.81])gate.cyl(x,-.954,.059,right,.159,.115,dim(iron,.78),2,14);
 gate.box(0,-1.048,-.012,1.655,.153,.148,dim(iron,.81),21,.012);
 g.profile('x',0,1.911,[[B-.688,Y-.547],[B-.186,Y-.547],[B-.447,Y-.033],[B-.56,Y+.01],[Z+.109,Y+.01],[Z+.109,Y-.318]],yellow,1,.033,yellow,1);
 g.rod([-.927,Y-.568,B-.193],[.927,Y-.568,B-.193],.047,iron,2,8);
 const stripe=(x,X,tex)=>g.face([x,Y-.34,B-.276],[X,Y-.34,B-.276],[X,Y-.517,B-.187],[x,Y-.517,B-.187],white,tex);
 if(heavy)stripe(-.921,.921,5);else{
  stripe(-.897,-.217,4);stripe(-.221,.221,23);stripe(.897,.217,4);
 }
 for(let s of sides) {
  lamp(g,s*.61,Y-.172,B-.383,.376,.144);
  flash(g,s*.71,Y+.004,Z+.389);
 }
 g.box(0,.945,B-.02,1.871,.244,.214,amber,1,.033);
 g.box(0,.947,B+.095,1.755,.169,.017,white,heavy?6:4);
 g.box(0,.708,B-.107,1.853,.163,.202,dark,7,.015);
 for(let s of sides)lamp(g,s*.735,.717,B+.018,.27,.112);
 return [0,Y-.469,B-.415];
}
function dumper(g,id,gate,a,b){
 g.box(0,1.135,(a+b)/2,2.187,.211,b-a,yellow,1,.043);
 g.box(0,1.248,(a+b)/2,2.105,.082,b-a-.142,0xa56a25,21,.014,'y');
 for(let i=-3;i<=3;i++)g.box(i*.268,1.301,(a+b)*.5,.084,.031,b-a-.423,0xae712d,1,.011,'y');
 g.box(0,1.931,a+.115,2.193,1.591,.175,yellow,1,.039);
 g.box(0,2.127,a+.232,1.441,.818,.106,dim(amber,.81),1,.025);
 g.box(0,2.143,a+.307,1.33,.711,.078,amber,1,.017);
 g.box(0,2.242,a+.351,1.006,.397,.043,dark,7,.015);
 g.box(0,2.242,a+.382,.934,.333,.042,white,3,.015);
 for(let s of sides)g.box(.456*s,1.806,a+.377,.071,.933,.065,straw,1,.019);
 let y=id===0?1.891:1.664, h=y-1.18;
 for(let s of sides){
   let x=s*1.046;
   g.box(x,1.18+h/2,(a+b)/2,.161,h,b-a-.031,yellow,1,.016,'x');
   g.box(x,y,(a+b)/2,.192,.104,b-a+.024,straw,1,.023);
   for(let z of [a+.112,b-.133])g.box(x,(1.116+y)/2,z,.217,y-1.004,.162,yellow,1,.027);
   for(let z of [a+.924,b-.926])g.rod([s*1.135,y-.019,z+.1],[s*1.135,1.169,z-.126],.046,straw,1,5);
   for(let z of [a+.308,b-.373])g.box(s*1.166,1.149,z,.053,.108,.141,amber,2,.013);
   g.box(s*.693,.832,b-.155,.593,.293,.162,iron,2,.027);
   lamp(g,s*.721,.839,b-.048,.37,.156);
   g.box(s*1.057,.972,b-.201,.105,.205,.263,dark,7);
 }
 gate.box(0,h*.5,-.012,1.973,h,.12,yellow,1,.037);
 gate.box(0,h,-.002,1.996,.085,.148,straw,1,.019);
 if(id===0){
   for(let s of sides){
    gate.box(.339*s,h/2,.071,.085,h,.074,straw,1,.016);
    gate.decal('z',.06,.664*s,h/2,.484*s,.346,white,4)
   }
   gate.decal('z',.061,0,h/2,.52,.346,white,23);
 }else gate.decal('z',.058,0,h/2,1.74,.188,white,4);
 for(let x of [-.637,.637])g.cyl(x,1.124,b,right,.065,.26,amber,2,10);
 g.box(0,.842,b-.012,.612,.201,.081,white,16,.018);
 return [0,1.175,b-.048]
}
function drums(g){
 const red=0xd74237,blue=0x306fb9,green=0x96bc44;
 for(let [x,z,c] of [[.513,.421,blue],[-.513,.42,blue],[.515,1.546,red],[-.515,1.546,blue]]){
  g.lathe([x,1.275,z],up,[[0,.374],[.033,.439],[.161,.448],[.352,.468],[.419,.452],[.831,.454],[.895,.478],[.964,.453],[1.244,.439],[1.293,.468],[1.356,.473],[1.377,.432],[1.346,.413],[1.196,.408,dim(c,.3)]],c,1,20);
  for(let h of [.369,.897,1.341])g.lathe([x,1.265+h,z],up,[[-.018,.478],[.018,.478]],dim(c,.72),2,20,false);
  g.cyl(x,2.613,z,up,.41,.031,green,1,20);
  g.cyl(x+.11,2.608,z-.207,up,.107,.027,0xb9cc51,7,10);
  g.rod([x-.063,2.605,z+.326],[x-.063,2.682,z+.481],.052,green,1);
  g.rod([x-.063,2.68,z+.478],[x-.027,2.458,z+.482],.052,green,1,8,.03);
  g.cyl(x-.031,2.457,z+.485,up,.041,.067,green,1);
  const s=Math.sign(x);
  g.rod([x+.18*s,2.611,z+.12],[x+.406*s,2.721,z+.18],.047,green,1);
  g.rod([x+.406*s,2.721,z+.18],[x+.51*s,2.653,z+.179],.047,green,1);
  g.rod([x+.51*s,2.653,z+.179],[x+.499*s,2.217,z+.181],.044,green,1,8,.026);
  g.cyl(x+.499*s,2.219,z+.181,up,.038,.067,green,1);
 }
 for(let s of sides){
   g.rod([s*1.101,1.663,-.09],[s*.911,2.442,2.026],.038,0x916646,11);
   g.rod([s*.911,2.447,2.026],[-s*.887,1.596,2.074],.039,0xc0905b,11);
   g.rod([s*.883,1.596,2.041],[s*1.084,1.645,1.89],.041,0x966c43,11);
   g.cyl(s*1.089,1.719,1.816,right,.082,.127,iron,2);
 }
}


function sweeper(g,gate,a,b){
 const Z=b-.128;
 g.profile('x',0,2.273,[[a,1.187],[Z-.176,1.187],[Z+.019,1.302],[Z+.03,2.612],[Z-.109,2.831],[Z-.384,2.921],[a+.287,2.921],[a+.133,2.842],[a,2.624]],yellow,1,.097,yellow,1);
 g.box(0,2.911,(a+Z)/2,1.681,.091,Z-a-.445,yellow,1,.028,'y',.156);
 g.cyl(0,2.958,.641,up,.246,.095,iron,2,16);g.cyl(0,3.012,.641,up,.213,.027,silver,2,16);
 for(let s of sides){
   const x=s*1.147;
   g.box(x,2.081,a+.441,.061,.858,.524,amber,0,.026,'x');
   g.box(x*1.02,2.081,a+.441,.058,.749,.443,yellow,22,.012,'x');
   g.box(x,2.186,a+1.666,.059,.671,1.501,amber,0,.018,'x');
   g.box(x*1.02,2.186,a+1.666,.048,.626,1.45,yellow,1,.013,'x');
   g.box(x*1.052,2.196,a+2.27,.055,.112,.059,dark,7);
   g.decal('x',x,a+2.1,2.708,.496,.203,yellow,22);
   g.decal('x',x,a+.478,1.385,.724,.126,white,4);
   for(let z of [a+.533,Z-.328])flash(g,.757*s,2.917,z);
   // Corrugated suction hose.
   const path=[[.293,.663],[.588,.847],[.896,1.583],[1.152,1.748],[2.169,1.748]];
   for(let i=1;i<path.length;i++){
     let from=[s*1.214,path[i-1][1],path[i-1][0]],to=[s*1.214,path[i][1],path[i][0]],v=sub(to,from),n=Math.ceil(length(v)/.093);
     g.rod(from,to,.133,dark,7,10);
     for(let j=0;j<n;j++)g.cyl(...add(from,mul(v,j/n)),v,.152,.063,0x71635b,2,8);
   }
   g.cyl(s*1.214,1.748,2.171,rear,.178,.351,silver,2);
   g.cyl(s*1.167,.542,.207,up,.116,.342,iron,2);
   g.rod([s*.676,.711,-2.327],[s*.916,.534,-2.935],.083,iron,2);
   g.cyl(s*.923,.472,-2.941,up,.122,.364,iron,2);
   g.cyl(s*.923,.676,-2.941,up,.087,.06,silver,2);
   lamp(g,s*.756,2.705,Z+.039,.323,.145);
   lamp(g,s*.776,1.008,Z+.065,.353,.159);
 }
 g.box(0,1.899,Z+.024,2.036,1.283,.117,dim(amber,.72),1,.043);
 g.box(0,.968,Z-.029,2.125,.481,.203,dark,7,.037);
 g.box(0,.99,Z+.088,.936,.289,.049,silver,22,.014);
 g.box(0,.733,Z+.061,2.293,.225,.142,iron,2,.041);
 gate.box(0,-.566,.033,1.952,1.163,.141,yellow,1,.046,'z',.103);
 for(let s of sides){
  gate.box(.668*s,-.329,.121,.073,.494,.069,straw,1,.018);
  gate.decal('z',.112,.533*s,-.872,.676*s,.242,white,4);
  gate.cyl(.704*s,-1.089,.139,right,.065,.179,amber,2);
 }
 gate.decal('z',.113,0,-.872,.41,.242,white,23);
 gate.box(0,-.118,.119,.367,.122,.131,iron,2,.026);
 gate.rod([0,-.126,.148],[.063,-.439,.195],.058,dark,7);
 return [0,2.472,Z+.067];
}
function brush(g){
 g.cyl(0,.02,0,up,.342,.088,iron,2,16);
 g.cyl(0,-.021,0,up,.377,.037,rubber,7,16);
 for(let i=0;i<36;i++){
    const p=(k,h,r)=>[r*sin(k*τ/36),h,r*cos(k*τ/36)];
    const c=i%9<4?yellow:iron;
    g.face(p(i,-.026,.316),p(i+.936,-.026,.316),p(i+1.354,-.299,.509),p(i+.374,-.31,.51),c,7);
    g.face(p(i,-.026,.316),p(i+.374,-.31,.51),p(i+.374,-.31,.418),p(i,-.026,.191),dim(c,.57),7);
 }
}
function cargo(g,a,b,whiteVan){
 const box=(x,y,z,w,h,d)=>g.box(x,y,z,w,h,d,white,20,.037);
 function paper(x,y,z,w,h,d){
   g.box(x,y+h/2,z,w,h,d,0xc69b72,11,.024);
   for(let s of sides)g.box(x+w*.27*s,y+.5*h,z,.039,h+.026,d+.021,0x855435,7);
   for(let i=0;i<4;i++)g.box(x,y+h*(i+.47)/4,z,w+.016,.026,d+.037,0x9e774f,0);
 }
 function sacks(x,y,z,r,h){
   // Shape the sack as a closed envelope and unwrap bottles around it.
   const q=[[0,.54],[.071,.85],[.252,.989],[.56,.88],[.76,.574],[.899,.111],[1,.288]];
   const N=11;
   const at=(i,k)=>{
     let [v,u]=q[k],f=r*u*(1+.056*sin(i*7+k))+r*.037*cos(i*.633);
     return [x+sin(i*τ/N)*f,y+v*h,z+cos(i*τ/N)*f]
   };
   for(let j=1;j<q.length;j++)for(let i=0;i<N;i++){
    const p=[at(i,j),at(i,j-1),at(i+1,j-1),at(i+1,j)],n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0]))),k=g.p.length/3;
    for(let m=0;m<4;m++)g.point(p[m],0xeeece5,18,((i+(m>=2?1:0))%12)/11,1-q[(m===0||m===3)?j:j-1][0],n);
    g.i.push(k,k+1,k+2,k,k+2,k+3)
   }
   g.cyl(x,y+.899*h,z,up,r*.16,.06,0x6e978c,7,8);
   g.cyl(x,y+.991*h,z,up,r*.251,.04,white,7,7)
 }
 function fan(x,y,z,r){
   const c=0x548d81;
   g.cyl(x,y+.046,z,up,r*.791,.098,c,1,16);
   g.cyl(x,y+.241,z,up,.059,.457,c,2,10);
   const h=y+.392+r*.804;
   g.cyl(x,h,z-.131,rear,r*.933,.243,iron,2,20);
   g.cyl(x,h,z+.015,rear,r*.968,.075,0x304348,7,20);
   for(let i=0;i<5;i++){
    const u=sin(i*τ/5),v=cos(i*τ/5);
    g.rod([x,h,z+.097],[x+u*.729*r,h+v*.729*r,z+.103],r*.091,c,1,7,r*.243);
   }
   g.lathe([x,h,z+.14],rear,[[-.076,r*1.051],[.023,r],[.027,r*.972],[-.041,r*.963]],silver,2,20,false);
   for(let i=0;i<14;i++)g.rod([x,h,z+.242],[x+r*sin(i*τ/14),h+r*cos(i*τ/14),z+.167],.009,silver,2,4);
   g.cyl(x,h,z+.223,rear,r*.271,.126,0xc3b69c,2,12)
 }
 if(whiteVan){
   paper(-.482,1.198,b-.771,.793,.547,.901);
   paper(.44,1.198,b-.774,.834,.62,.891);
   paper(-.522,1.756,b-.823,.776,.549,.886);
   fan(-.509,2.325,b-.831,.391);
   sacks(.491,1.846,b-.776,.468,1.031);
   paper(.162,1.288,a+.816,1.438,.932,1.117);
   paper(.242,2.256,a+.763,1.256,.961,.988);
   sacks(-.479,2.11,a+1.373,.502,1.302);
   sacks(.485,2.235,a+1.674,.439,1.254)
 }else{
   const y=1.244;
   box(-.641,y+.386,a+.568,.778,.783,.818);
   paper(.331,y,a+.665,1.093,.704,1.093);
   paper(-.572,y+.752,a+.648,.881,.559,.938);
   box(.214,y+1.035,a+.524,.769,.645,.844);
   box(.613,y+.477,b-1.461,.824,.926,1.098);
   paper(-.409,y,b-1.546,1.074,.64,.99);
   sacks(-.427,1.884,b-1.465,.594,1.29);
   box(.496,y+1.225,b-1.451,.822,.569,1.074);
   box(-.783,y+.331,b-.503,.473,.65,.755);
   fan(-.732,y+.69,b-.487,.335);
   paper(-.038,y,b-.542,.836,.716,.863);
   sacks(.704,y,b-.493,.413,1.188);
   for(let s of sides){
    let x=s*1.151;
    g.rod([x,1.213,b-.78],[x,2.161,b-1.22],.028,0x795639,11);
    g.rod([x,2.161,b-1.22],[s*.641,3.048,b-1.576],.028,0x795639,11);
    g.rod([s*.641,3.048,b-1.576],[-s*.641,3.048,b-1.576],.028,0x795639,11);
   }
 }
}
function recycle(g,id,gate,a,b){
 let van=id===6,y=van?3.087:1.869,h=y-1.133;
 g.box(0,1.145,(a+b)/2,2.205,.184,b-a,white,1,.031);
 g.box(0,1.139+h/2,a+.081,2.262,h,.135,white,1,.025);
 for(let s of sides){
   let x=s*1.088;
   g.box(x,1.133+h/2,(a+b)/2,.14,h,b-a,van?0xd6d4cd:white,1,.024,'x');
   if(!van)g.decal('x',s*1.165,(a+b)/2,1.454,b-a-.069,.119,white,4);
   for(let j=0;j<6;j++){
     const z=a+.065+(b-a-.13)*j/5;
     g.box(s*1.166,1.14+h/2,z,.104,h-.035,.081,white,2,.016);
     g.box(s*1.217,1.219,z,.063,.164,.113,silver,2,.009)
   }
   for(let H of [1.145,y])g.box(x,H,(a+b)/2,.236,.114,b-a+.062,white,2,.018);
   if(van){
     g.box(s*.996,2.764,b-.288,.112,.071,.53,iron,2);
     g.decal('x',s*1.166,a+.364,1.521,.226,.247,white,15);
     g.rod([s*1.068,1.523,b],[s*1.068,1.193,b+.419],.02,iron,2,6);
     g.rod([s*1.154,1.139,b-.29],[s*1.23,.895,b-.299],.028,0x927456,11);
     g.lathe([s*1.223,.374,b-.291],up,[[0,.139],[.1,.183],[.425,.161],[.553,.13]],0xdfcba7,1,8);
     g.cyl(s*1.233,.943,b-.29,up,.094,.107,0x81abab,7,8)
   }
   g.box(s*.794,.885,b-.119,.517,.341,.181,iron,2,.027);
   lamp(g,s*.758,.889,b-.014,.261,.182);
   lamp(g,s*.993,.889,b-.017,.128,.182,9);
 }
 g.box(0,.866,b-.128,.562,.226,.204,white,16,.015);
 g.box(0,.542,b-.224,1.786,.22,.234,iron,2,.015);
 g.decal('z',b-.101,0,.542,1.703,.157,white,5);
 const hh=van?.482:.711;
 gate.box(0,hh/2,0,2.015,hh,.109,white,1,.021);
 if(!van){
  gate.decal('z',.065,0,.283,1.915,.114,white,4);
  for(let s of sides)gate.box(s*.559,.337,.061,.115,.711,.076,silver,2,.012)
 }
 cargo(g,a,b,van);
 return [0,1.158,b+.028]
}


// Local billboards for the rotating safety lamps. Depth-tested against the shell.
function safetyLights(parent,id,f,end){
 const key='flash-'+id;
 if(!stock.has(key)){
  const p=[],uv=[],attributes=[],indices=[];
  function dot(x,y,z,r,t){
   let i=p.length/3;
   for(let j=0;j<4;j++){
    p.push(x,y,z);uv.push(j===0||j===3?-1:1,j<2?-1:1);
    attributes.push(r,t)
   }
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  for(let s of sides){
   if(id===1)dot(.56*s,2.944,f+1.632,.449,s);
   if(id>1)dot(s*.829,(id===4||id===5)?3.02:2.943,f+((id===4||id===5)?.656:.853),.453,s);
   if(id===2||id===4){
    const Y=id===4?3.054:2.949;
    dot(s*.71,Y+.127,end-.877,.509,s);
    dot(s*.61,Y-.172,end-.409,.293,0);
    dot(s*1.106,1.803,end-.016,.222,0)
   }else if(id===3){
    for(let z of [f+2.729,end-.456])dot(.757*s,3.04,z,.49,s);
    dot(s*.756,2.705,end-.041,.251,0)
   }else if(id<2)dot(s*.721,.839,end-.042,.273,0);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('signal',new T.Float32BufferAttribute(attributes,2));
  geometry.setIndex(indices);
  stock.set(key,geometry)
 }
 if(!stock.has('beacons')){
  stock.set('beacons',new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{clock:{value:0}},
   vertexShader:`attribute vec2 signal;
    uniform float clock;
    varying vec2 st;
    varying vec4 col;
    void main(){
     st=uv;
     float pulse=0.44+0.56*pow(0.5+0.5*sin(clock*7.5+signal.y),3.);
     col=abs(signal.y)>0.0?vec4(1.0,0.58,0.125,pulse):vec4(1.0,0.129,0.056,0.6);
     vec4 view=modelViewMatrix*vec4(position,1.);
     float size=length(modelViewMatrix[0].xyz);
     view.xyz+=vec3(uv*signal.x,0.135)*size;
     gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`varying vec2 st;
    varying vec4 col;
    void main(){
     float a=max(1.-length(st),0.);
     gl_FragColor=vec4(col.rgb,col.a*a*a);
    }`
  }))
 }
 const lights=new T.Mesh(stock.get(key),stock.get('beacons'));
 lights.name=key;parent.add(lights);return lights.material.uniforms.clock
}
const stock=new Map();
function mesh(parent,key,build,x=0,y=0,z=0){
 if(!stock.has(key)){
   const p=new Part();build(p);stock.set(key,p.geom());
 }
 const m=new T.Mesh(stock.get(key),enamel);
 m.name=key;m.position.set(x,y,z);parent.add(m);return m;
}
function shadows(parent,start,end,axles){
 let key='contact-'+start+'-'+end;
 if(!stock.has(key)){
   const p=new Part();
   const blob=(x,z,w,d)=>p.face([x-w,.035,z-d],[x+w,.035,z-d],[x+w,.035,z+d],[x-w,.035,z+d],0xffffff);
   blob(0,(start+end)/2,1.698,(end-start)*.633);
   for(let a of axles)for(let s of sides)blob(s*.949,a,.509,.631);
   // The contact map is separate from the paint atlas.
   for(let i=0;i<p.u.length;i++)p.u[i]=i%2?(1-p.u[i])*NY:p.u[i]*NX;
   stock.set(key,p.geom());
 }
 const m=new T.Mesh(stock.get(key),shade);m.name=key;parent.add(m);
}
const dimensions=[[2.04,4.1,.82],[2.04,4.2,.82],[2.46,5.4,1],[2.42,5.7,1],[2.82,6.35,1.134],[2.8,8,1.12],[2.46,5.5,1]];
const configurations=[];
function kit(id,start,end,axles,rearAxles,pivot){
 if(configurations[id])return configurations[id];
 const g=new Part(),t=new Part(),gate=new Part();
 let origin,jets;
 chassis(g,id,start,id===5?-.024:end,axles,id===6?white:yellow);
 const a=start+2.196;
 if(id===5) {
   chassis(t,id,.117,end,rearAxles,white);
   g.rod([0,.961,-1.344],[0,.989,pivot],.176,iron,2);
   g.cyl(0,1.085,pivot,up,.334,.174,dark,2);
   t.box(0,1.231,-.276,.862,.186,1.113,silver,2,.031);
   for(let s of sides)t.rod([s*.361,1.259,pivot],[s*.87,1.489,.246],.088,iron,2);
   origin=recycle(t,id,gate,.118,end-.142);
   jets=exhaust(t,end-.072,2,.415)
 }else if(id===6){
   origin=recycle(g,id,gate,a-.13,end-.497);
   jets=exhaust(g,end-.318,2,.397)
 }else if(id===0||id===1){
   origin=dumper(g,id,gate,a-.081,end-.067);
   if(id===1)drums(g);
   jets=exhaust(g,end-.021,2,.538)
 }else if(id===3){
   origin=sweeper(g,gate,a,end);
   jets=exhaust(g,end-.021,3,.488)
 }else{
   origin=compactor(g,id,gate,a,end);
   jets=exhaust(g,end-.021,3,.484)
 }
 stock.set('body-'+id,g.geom());stock.set('gate-'+id,gate.geom());
 if(id===5)stock.set('trailer',t.geom());
 return configurations[id]={origin,jets};
}
function group(parent,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
window.buildTruck=function buildTruck(id=2,melody=0){
 materials();
 id=Number(id);melody=Number(!!melody);
 const [width,len,scale]=dimensions[id],trailer=id===5;
 const end=len/scale*.5,start=-end,pivot=-.561;
 const axles=[start+.964,...(trailer?[-.711]:id===4?[.597,1.737]:[end-1.119])];
 const rearAxles=[1.521,2.636];
 const core=kit(id,start,end,axles,rearAxles,pivot);
 const root=new T.Group(),vehicle=group(root);vehicle.scale.setScalar(scale);
 const body=group(vehicle),hitch=trailer?group(vehicle,0,0,pivot):null;
 const trailerRig=trailer?group(hitch,0,0,-pivot):body;
 const wheels=[],brushes=[];
 mesh(body,'body-'+id);
 const cab=mesh(body,'cab-'+id+'-'+melody,g=>cabin(g,id,start,melody));
 const gate=mesh(trailerRig,'gate-'+id,null,...core.origin);
 const jets=core.jets.map(v=>mul(v,scale));
 const rim=id<4?yellow:silver;
 function setWheels(parent,a,front){
   for(let i=0;i<a.length;i++)for(let s of sides){
    const hub=group(parent,s*.946,.504,a[i]);
    const disk=mesh(hub,'wheel-'+rim,g=>wheel(g,rim));
    disk.scale.x=s;wheels.push({disk,hub,steer:front&&i===0})
   }
 }
 shadows(vehicle,start,trailer?-.078:end,axles);
 setWheels(vehicle,axles,true);
 if(trailer){
   mesh(trailerRig,'trailer');shadows(trailerRig,.122,end,rearAxles);setWheels(trailerRig,rearAxles,false)
 }
 if(id===3)for(let s of sides)for(let front of [true,false]){
   const m=mesh(body,'brush',brush,front?s*.923:s*1.18,.318,front?-2.941:.201);
   if(!front)m.scale.set(.84,1,.84);
   brushes.push({m,s})
 }
 const clock=id===0?null:safetyLights(body,id,start,end);
 let spin=0,open=0,roll=0;
 const height=(melody?3.673:3.343)*scale;
 root.name='Fleet-'+id;
 root.userData={width,length:len,height,jets,update(time,dt,speed=0,steer=0,drift=false,pit=false,boost=false){
   const moving=Math.min(1,Math.abs(speed)*.115);
   if(clock)clock.value=time;
   spin=(spin-speed*dt/(scale*.505))%τ;
   for(const w of wheels){
    w.disk.rotation.x=spin;
    if(w.steer)w.hub.rotation.y=-.287*steer;
   }
   for(const {m,s} of brushes)m.rotation.y=s*time*(13+Math.abs(speed)*.395);
   roll+=((.042+(drift?.033:0)+(id===1?.018:0))*steer*moving-roll)*(1-Math.exp(-dt*9));
   body.rotation.z=roll;
   body.position.y=(.002+moving*.011)*sin(21*time)+.004*sin(38*time);
   cab.rotation.z=boost?.0065*sin(time*71):0;
   open+=((pit?1:0)-open)*(1-Math.exp(-dt*7));
   if(id===2||id===4)gate.rotation.x=.276+.931*open;
   else if(id===3)gate.rotation.x=-.88*open;
   else gate.rotation.x=(id===6?1.48:0)+(id===6?.25:1.018)*open;
   if(hitch){
    const turn=-steer*moving*(drift?.559:.148);
    hitch.rotation.y+=(turn-hitch.rotation.y)*(1-Math.exp(-dt*(drift?7:4.6)));
    for(let i=0;i<jets.length;i++){
     const [x,,z]=core.jets[i],a=hitch.rotation.y;
     jets[i][0]=(x*cos(a)+(z-pivot)*sin(a))*scale;
     jets[i][2]=((z-pivot)*cos(a)-x*sin(a)+pivot)*scale
    }
   }
 }};
 root.userData.update(0,0);
 return root;
};
})();

