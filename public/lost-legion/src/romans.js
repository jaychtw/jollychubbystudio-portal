/* Lost Legion • Legio IX
   One joint graph, batch per bone. Y is up, the century marches along -Z.
   All dimensions are metres. The armour, standard and shield graphics are built here. */
(function () {
'use strict';
const T=THREE, V=T.Vector3, M=T.Matrix4, Q=T.Quaternion, E=T.Euler;
const {sin,cos,sqrt,abs,PI,max,min,pow}=Math, TAU=PI*2;
const clip=x=>min(1,max(0,x)), smooth=x=>(x=clip(x),x*x*(3-2*x)), mix=(a,b,t)=>a+(b-a)*t;
let seed=77;
function rnd(){seed=(1664525*seed+1013904223)>>>0; return seed/4294967296;}
const random=(a,b)=>mix(a,b,rnd());
const patina=(hex,m=0,r=.78)=>{const c=new T.Color(hex);return [c.r,c.g,c.b,m,r];};
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f,c[3],c[4]];
const iron=patina(0x939ba0,.78,.39), steel=patina(0xcaccc2,.82,.29),
  brass=patina(0xe7ad4d,.75,.36), gold=patina(0xffd976,.71,.27), black=patina(0x251a16,.12,.74),
  bronze=patina(0x86603a,.69,.46), leather=patina(0x663824,.08,.65), hide=patina(0x45251b,.02,.64),
  crimson=patina(0x821e20), scarlet=patina(0xad2922), flesh=patina(0xac6846), hair=patina(0x30221b),
  wool=patina(0x8b7761), obsidian=patina(0x343a42,.71,.43), dark=shade(iron,.38),
  ash=patina(0x825032), silver=patina(0xc4c4b2,.76,.37), white=patina(0xffffff,.06,.51);
const up=new V(0,1,0);
const matrix=(x=0,y=0,z=0,a=0,b=0,c=0,sx=1,sy=sx,sz=sx)=>new M().compose(new V(x,y,z),new Q().setFromEuler(new E(a,b,c,'YXZ')),new V(sx,sy,sz));
function fromTo(a,b,r=1,h=1){let p=new V(...a),v=new V(...b).sub(p),d=v.length();return new M().compose(p,new Q().setFromUnitVectors(up,v.normalize()),new V(r,d/h,r));}
// Each vertex carries a finish as well as a base colour. Rings may have elliptical
// cross sections, offsets and radial pleats. Weld the seam unless a UV cut is needed.
class Forge {
  p=[]; col=[]; f=[]; idx=[]; uv=[];
  v(x,y,z,c,u=x*1.81+z*.72,v=y*1.87+z*1.12){
    this.col.push(c[0],c[1],c[2]);this.f.push(c[3],c[4]);this.uv.push(u,v);return this.p.push(x,y,z)/3-1;
  }
  quad(i,j,k,l){this.idx.push(i,j,k,i,k,l);}
  xform(start,m){
    if(m){const p=new V();for(let i=start;i<this.p.length;i+=3)p.fromArray(this.p,i).applyMatrix4(m).toArray(this.p,i);}
    return this;
  }
  turn(rings,n=10,mat,from=0,to=TAU,fn){
    let s=this.p.length,close=(to-from>=TAU-.0001),w=close?n:n+1;
    for(let j=0;j<rings.length;j++){
      const [y,a,b,c,dx=0,dz=0,p=0]=rings[j];
      for(let i=0;i<w;i++){
        let t=from+(to-from)*i/n,pl=1+(i%2?1:-1)*p, cc=p?shade(c,1+(i%2?.08:-.24)):c;
        let args=[dx+a*sin(t)*pl,y,dz+b*cos(t)*pl,cc];
        if(fn)fn(args,t,j,i);
        let q=this.v(...args);
        if(j && (close||i<n)){
          let k=q+1-(i===n-1&&close?w:0);this.quad(q-w,k-w,k,q);
        }
      }
    }
    return this.xform(s,mat);
  }
  orb(x,y,z,a,b,d,c,n=8,h=5,rot=0,yaw=0,tw=0){
    let r=[];for(let j=0;j<=h;j++){let t=(j/h-.5)*PI,sc=max(.006,cos(t));
      r.push([b*sin(t),a*sc,d*sc,shade(c,.83+.17*sin(t))]);}
    return this.turn(r,n,matrix(x,y,z,rot,yaw,tw));
  }
  rod(a,b,r,c,n=7,r2=r){return this.turn([[0,r,r,c],[1,r2,r2,c]],n,fromTo(a,b));}
  box(x,y,z,w,h,d,c,a=0,b=0,t=0){
    const s=this.p.length;
    for(const [l,i,j] of [[0,1,2],[1,2,0],[2,0,1]])for(let k of [-1,1]){
      let q;
      for(let [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const xyz=[];xyz[l]=k*.5;xyz[i]=k*u*.5;xyz[j]=v*.5;q=this.v(...xyz,c);
      }this.quad(q-3,q-2,q-1,q);
    }
    return this.xform(s,matrix(x,y,z,a,b,t,w,h,d));
  }
  build(){
    const g=new T.BufferGeometry();for(let [k,arr,n] of [['position',this.p,3],['color',this.col,3],['finish',this.f,2],['uv',this.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(arr,n));
    g.setIndex(this.idx);g.computeVertexNormals();return g;
  }
}
function tablet(w,h=w){
  const e=document.createElement('canvas');e.width=w;e.height=h;return e.getContext('2d');
}
function finish(tex,isShield=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,side:T.DoubleSide,map:tex});
  if(!isShield){m.bumpMap=tex;m.bumpScale=.00135;}
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 finish;varying vec2 vFinish;\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvFinish=finish;');
    s.fragmentShader='varying vec2 vFinish;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vFinish.x;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(vFinish.y+'+(isShield?'0.0':'(0.91-texture2D(map,vMapUv).r)*.68')+',.16,.98);');
    if(!isShield){
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
        #ifdef USE_INSTANCING_COLOR
          vec2 wearOffset = fract(instanceColor.rg*vec2(17.0,13.0));
          vMapUv+=wearOffset; vBumpMapUv+=wearOffset;
        #endif`);
    }
    if(isShield)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      if(!gl_FrontFacing){
        vec2 positionOnShield = abs(vMapUv - 0.5);
        float band=1.0-smoothstep(.018,.024,abs(positionOnShield.y-.305));
        vec3 wood=vec3(.119,.045,.022)*(.80+.17*sin(55.0*vMapUv.x))*(1.0-.83*positionOnShield.x);
        diffuseColor.rgb=mix(wood,vec3(.031,.016,.008),band);
      }`);
  };
  m.customProgramCacheKey=()=>isShield?'scutum':'lorica';return m;
}
function weather(){
  const ctx=tablet(256),data=ctx.createImageData(256,256);
  for(let y=0;y<256;y++){
    let grain=random(-8,8);
    for(let x=0;x<256;x++){
      let n=(y*256+x)*4;let k=214+grain+random(-24,24)+13*sin(TAU*5*y/256)*cos(TAU*2*x/256)+11*sin(TAU*(x+y)/41)+13*cos(TAU*(x-y)/19);
      k=min(255,max(92,k));
      data.data.set([k,k,k,255],n);
    }
  }
  ctx.putImageData(data,0,0);
  for(let i=0;i<580;i++){
    let x=rnd()*256,y=rnd()*256;ctx.strokeStyle=i%3?'#ffffffbe':'#24140d73';ctx.lineWidth=.51;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rnd()*18,y+rnd()*4);ctx.stroke();
  }
  for(let i=0;i<127;i++){
    const x=rnd()*256,y=rnd()*256;
    for(let j=0;j<12;j++){
      ctx.fillStyle=j%4?'rgba(48,32,23,.19)':'rgba(71,49,36,.31)';
      ctx.beginPath();ctx.arc(x+random(-6,6),y+random(-4,4),.38+1.11*rnd(),0,TAU);ctx.fill();
    }
  }
  const map=new T.CanvasTexture(ctx.canvas);map.wrapS=map.wrapT=T.RepeatWrapping;return map;
}
function blazon(){
  const g=tablet(512,768);const gold='#b27936',pale='#eaca7e';
  let r=g.createRadialGradient(210,340,21,265,353,445);r.addColorStop(0,'#a4281d');r.addColorStop(.72,'#6d1718');r.addColorStop(1,'#4e110f');
  g.fillStyle=r;g.fillRect(0,0,512,768);
  g.strokeStyle='#42241b';g.lineWidth=16;g.strokeRect(7,7,498,754);g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(16,16,480,736);g.lineWidth=1;g.strokeRect(22,22,468,724);
  g.translate(256,384);
  function design(d,col=gold,edge='#501e10',w=2){
    let p=new Path2D(d);if(col){g.fillStyle=col;g.fill(p);}if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p);}
  }
  for(let side of [-1,1])for(let inv of [-1,1]){
    g.save();g.scale(side,inv);
    design('M 0 0 L -7 279 L 0 342 L 7 279 Z',pale);
    design('M 11 64 L 84 137 L 59 160 L 116 215 L 86 212 L 130 306 L 59 196 L 84 201 L 29 155 L 57 138 Z',gold);
    design('M 11 64 L 84 137 L 59 160 L 116 215 M 130 306 L 86 212',null,pale,1.7);
    design('M 29 30 Q 133 49 178 150 Q 194 210 179 277 Q 175 192 67 132 Q 40 112 29 30 Z',gold);
    for(let j=0;j<10;j++){
      let y=20+j*9.2,x=69+j*4,tx=220-3*j,ty=147+j*14;
      design('M '+x+' '+y+' C 155 '+(y+5)+' '+(tx-4)+' '+(ty-88)+' '+tx+' '+ty+' Q '+(tx-38)+' '+(ty-91)+' '+x+' '+(y+13)+' Z',j%3===0?'#cf9c46':gold,'#783619',1.8);
    }
    design('M 14 10 Q 127 3 185 82 Q 134 31 64 40 Q 118 70 122 115 Q 63 107 14 10 Z',gold);
    design('M 14 10 Q 127 3 185 82 M 49 33 Q 97 50 118 98',null,pale,3);
    for(let k=0;k<9;k++){
      g.fillStyle='#6e3219';g.beginPath();g.arc(228,20+k*37,5,0,TAU);g.fill();
      g.fillStyle=pale;g.beginPath();g.arc(227,19+k*37,3.5,0,TAU);g.fill();
    }
    g.restore();
  }
  for(let i=0;i<7800;i++){
    let x=random(-250,250),y=random(-380,380),q=rnd();
    g.strokeStyle=i%3?'rgba(39,14,7,.29)':'rgba(251,214,151,.43)';g.lineWidth=random(.24,2.4);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(q-.52)*2,y+pow(q,12)*19+2);g.stroke();
  }
  // Lacquer fades at the upper lip, while the lower corners collect road dirt.
  const soot=g.createLinearGradient(0,-384,0,384);
  soot.addColorStop(0,'rgba(31,17,14,.33)');soot.addColorStop(.18,'rgba(36,17,13,.07)');
  soot.addColorStop(.65,'rgba(36,17,13,0)');soot.addColorStop(1,'rgba(25,14,9,.54)');
  g.fillStyle=soot;g.fillRect(-256,-384,512,768);
  for(let i=0;i<1150;i++){
    const x=random(-255,255),y=382-244*pow(rnd(),2.88);
    g.fillStyle=i%5?'rgba(45,26,14,.37)':'rgba(205,160,101,.25)';
    g.beginPath();g.arc(x,y,.74+pow(rnd(),5)*6,0,TAU);g.fill();
  }
  const tex=new T.CanvasTexture(g.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
// A curved laminate with a protruding central iron boss. Front points along +Z.
function shields(){
  const g=new Forge(),decal=new Forge(),n=16;
  for(let j=0;j<2;j++)for(let k=0;k<=n;k++){
    const t=(2*k/n-1)*.72;
    const x=sin(t)*.677, z=(cos(t)-1)*.677, y=(2*j-1)*(.622-.021*pow(t/.72,8));
    let u=decal.v(x,y,z,white,k/n,j);
    if(j&&k)decal.quad(u-n-2,u-n-1,u,u-1);
    if(k){
      let old=(2*(k-1)/n-1)*.72;
      g.rod([sin(old)*.677,(2*j-1)*(.622-.021*pow(old/.72,8)),(cos(old)-1)*.677],[x,y,z],.012,bronze,5);
    }
    if(!j&&(!k||k===n)){
      g.rod([x,y,z],[x,-y,z],.014,bronze,7);
      for(let sy of [y,-y])g.orb(x,sy,z,.014,.015,.014,brass,5,3);
    }
  }
  // Hand grip and iron stays on the shield's inner face.
  for(let side of [-1,1])g.rod([side*.141,0,-.013],[side*.102,0,-.129],.018,dark,5);
  g.rod([-.113,0,-.123],[.113,0,-.123],.022,hide,6);
  g.box(0,0,.007,.229,.272,.045,obsidian);
  g.box(0,0,.032,.209,.252,.009,dark);
  g.orb(0,0,.045,.122,.116,.072,bronze,10,5).orb(0,0,.059,.101,.097,.081,iron,12,6);
  for(let i of [-1,1])for(let j of [-1,1])g.orb(.087*i,.106*j,.04,.01,.01,.01,gold,5,3);
  return [g,decal];
}
function tunic(hero){
  const g=new Forge(),n=hero?40:24;
  // Linen folds, dark under-hem, metal-tipped leather pteruges.
  g.turn([[.613,.257,.191,shade(crimson,.36),0,.014,.052],[.625,.257,.194,scarlet,0,.014,.062],[.675,.253,.184,crimson,0,.014,.052],[.901,.186,.159,shade(crimson,.63),0,.004,.034],[1.02,.172,.134,shade(crimson,.3)]],n,null,0,TAU,(v,t)=>{v[1]+=.011*sin(t*3)+.007*sin(t*7);});
  for(let j=0;j<(hero?19:12);j++){
    let a=j*TAU/(hero?19:12),y=.74+.027*cos(a*4),l=(.974-y),x=sin(a),z=cos(a);
    g.box(.213*x,.973-l/2,.168*z,.037,l,.013,j%2?leather:hide,-.22,a);
    g.box(.235*x,y,.186*z,.039,.025,.014,bronze,0,a);
    if(hero)for(let y2 of [y+.047,y+.094])g.orb(.234*x,y2,.185*z,.006,.006,.006,brass,5,3);
  }
  return g;
}
function lorica(hero){
  const g=new Forge(),n=hero?24:12;
  g.turn([[.91,.182,.143,crimson],[1.02,.181,.132,black],[1.35,.242,.156,black],[1.48,.207,.124,shade(crimson,.6)],[1.52,.119,.109,crimson],[1.56,.097,.099,shade(crimson,.57)]],n);
  // Overlapping bands, with oxidised undersides and a brighter rolled lip.
  for(let i=0;i<7;i++){
    let y=.934+i*.0615, x=.184+.009*i+.003*cos(i), z=.137+i*.0055;
    const c=shade(iron,.49+.052*i);
    let rings=[[y,x,z,shade(c,.36)],[y+.009,x+.006,z+.005,hero?steel:c],[y+.066,x+.004,z+.003,shade(c,.77)]];
    if(hero)rings.push([y+.073,x-.003,z-.002,dark]);
    g.turn(rings,n);
    if(hero){
      for(let side of [-1,1])g.orb(side*.023,y+.032,z+.007,.0057,.0057,.0057,brass,6,3);
      g.box(0,y+.037,z+.004,.004,.061,.005,obsidian);
    }
  }
  g.turn([[1.32,.248,.177,dark],[1.345,.255,.177,iron],[1.427,.263,.17,iron],[1.477,.208,.143,steel],[1.493,.139,.123,dark]],n);
  for(let s of [-1,1]){
    // Articulated shoulder leaves arch over the top and trail down the upper arm.
    for(let i=0;i<4;i++){
      let x=.079+i*.065, d=.18-.008*i,y=1.391-i*i*.0064,c=shade(iron,1.03-i*.053);
      g.turn([[x,d+.006,.159,shade(c,.43)],[x+.009,d+.006,.159,c],[x+.062,d+.006,.159,c],[x+.068,d+.007,.164,steel],[x+.072,d+.003,.159,dark],[x+.073,d-.009,.15,obsidian]],hero?19:9,matrix(0,y,0,0,0,-s*PI/2),-.21,PI+.21,(p,t)=>{p[0]*=-s;});
      for(let dir of hero?[-1,1]:[1]){
        let px=s*(x+.046),py=y+.061,pz=dir*(d-.001);
        g.orb(px,py,pz,.01,.01,.007,brass,hero?8:5,3);
        if(hero)g.orb(px,y+.019,dir*(d+.005),.006,.006,.006,brass,6,3);
      }
    }
    if(hero){
      // Hammered corner plates and a second rivet on the hanging shoulder bands.
      for(let j=0;j<4;j++){
        const d=.188-j*.008,y=1.387-j*j*.0064;
        g.box(s*(.099+j*.065),y,d,.022,.042,.008,bronze);
        g.orb(s*(.099+j*.065),y+.011,d+.006,.005,.005,.004,gold,6,3);
        g.orb(s*(.099+j*.065),y-.011,d+.006,.005,.005,.004,gold,6,3);
      }
    }
    g.rod([s*.084,1.467,.175],[-s*.137,.971,.131],.021,hide,6);
    g.rod([s*.085,1.464,.182],[-s*.136,.976,.137],.018,leather,5);
    g.box(s*.064,1.418,.191,.048,.077,.014,brass,.08,0,-s*.44);
    g.box(s*.064,1.418,.201,.035,.052,.012,hide,.08,0,-s*.44);
    g.box(s*.077,1.283,.171,.038,.16,.012,hide,-.103,0,.015*s);
    for(let j=0;j<3;j++){
      let y=1.223+j*.052;
      g.box(s*.079,y,.179+.004*j,.03,.012,.009,bronze);
      if(hero)g.orb(s*.079,y,.185+.004*j,.005,.005,.005,gold,5,3);
    }
  }
  g.turn([[.911,.201,.165,black],[.925,.208,.167,bronze],[.934,.207,.165,hide],[.997,.204,.161,leather],[1.008,.206,.164,brass],[1.015,.2,.158,hide]],n);
  for(let j=-4;j<=4;j++){
    let t=j*.33;
    g.box(.208*sin(t),.965,.166*cos(t),.046,.046,.01,bronze,0,t);
    if(hero)g.orb(.215*sin(t),.965,.173*cos(t),.008,.008,.008,brass,6,3);
  }
  // Scabbard at right hip.
  const m=matrix(.215,.966,-.038,-.41,0,.14);
  g.turn([[-.564,.006,.006,brass],[-.521,.026,.042,bronze],[-.509,.023,.04,hide],[-.125,.027,.044,leather],[-.119,.029,.05,brass],[-.105,.029,.048,brass],[.019,.029,.043,hide],[.041,.031,.046,brass]],7,m);
  return g;
}
function galea(hero){
  const g=new Forge(),n=hero?32:14;
  // A rolled occipital guard, brow band, crown and three shallow reinforcing ribs.
  g.orb(0,1.654,-.014,.109,.139,.113,flesh,10,6);
  g.turn([[1.532,.108,.121,hair],[1.59,.12,.125,hair],[1.665,.111,.13,dark]],n,null,-1.76,1.76);
  g.turn([[1.531,.156,.203,obsidian],[1.535,.156,.2,hero?brass:steel],[1.541,.155,.196,steel],[1.557,.141,.171,iron],[1.594,.121,.131,dark],[1.605,.119,.129,iron],[1.624,.122,.13,iron]],n,null,-1.82,1.82,(p,t,i)=>{p[1]+=.018*(1-cos(t));});
  g.turn([[1.59,.115,.124,obsidian],[1.613,.125,.134,shade(iron,.8)],[1.621,.123,.132,dark],[1.63,.128,.137,steel],[1.636,.129,.14,brass],[1.645,.127,.136,bronze],[1.652,.125,.136,dark],[1.673,.129,.139,iron],[1.715,.127,.139,iron],[1.761,.112,.12,iron],[1.798,.079,.087,iron],[1.819,.042,.047,steel],[1.825,.004,.004,dark]],n);
  for(let s of [-1,1]){
    g.orb(.122*s,1.605,-.011,.019,.058,.041,bronze,8,4);
    g.orb(.127*s,1.603,-.011,.018,.043,.028,iron,8,4);
    g.box(.106*s,1.568,-.069,.019,.145,.079,iron,.32,.35*s);
    if(hero)for(let j=0;j<3;j++){
      let t=.11+j*.17;
      g.orb(.13*sin(t)*s,1.64,.138*cos(t),.0038,.0038,.0038,gold,6,3);
    }
  }
  for(let j of hero?[-1,0,1]:[0]){
    const d=.045*j;
    const w=j?.005:.009;
    g.turn([[d-w-.003,.139,.159,dark],[d-w,.145,.164,j?iron:steel],[d+w,.145,.164,j?iron:steel],[d+w+.003,.139,.159,dark]],hero?20:10,matrix(0,1.665,0,0,0,PI/2),-.081,PI+.081,(p,t)=>{
      const radius=Math.sqrt(1-(p[1]/.138)**2);
      p[0]*=radius;p[2]*=radius*(1+.086*Math.sin(2*t)**2);
    });
  }
  g.orb(0,1.831,0,.028,.013,.028,bronze,10,4);
  g.turn([[1.643,.134,.161,dark],[1.65,.141,.17,steel],[1.663,.134,.14,bronze]],8,null,1.8,4.48);
  if(hero){
    for(let j=-4;j<=4;j++){
      let a=j*.258;
      g.orb(.143*sin(a),1.545+.018*(1-cos(a)),.186*cos(a),.004,.004,.004,brass,5,3);
    }
    g.box(0,1.598,.135,.052,.022,.008,brass);
    for(let side of [-1,1])g.orb(.019*side,1.598,.14,.004,.004,.004,bronze,6,3);
  }
  return g;
}
function crest(){
  const g=new Forge();
  g.turn([[1.814,.045,.059,bronze],[1.866,.036,.044,brass],[1.891,.071,.054,gold]],12);
  // Transverse horsehair crest. Long tips arc down over the ears.
  let s=-1.51,e=1.51;
  for(let a=-1;a<=1;a++)g.turn([[-.022,.273,.276,bronze],[.004,.29,.277,gold],[.021,.291,.263,brass]],26,matrix(0,1.634,a*.03,PI/2),s,e);
  for(let i=0;i<73;i++){
    const t=s+(e-s)*i/72,r=random(.403,.435);
    g.rod([.272*sin(t),1.633+.272*cos(t),0],[r*sin(t),1.637+r*cos(t),random(-.015,.015)],.035,shade(scarlet,random(.57,1.21)),7,.026);
  }
  return g;
}
function pelt(){
  const g=new Forge();
  g.orb(0,1.753,0,.162,.217,.174,wool,16,10);
  for(let s of [-1,1]){
    g.rod([s*.092,1.847,0],[s*.172,2.071,-.049],.081,shade(wool,1.36),9,.002);
    g.rod([s*.117,1.903,.012],[s*.169,2.053,-.036],.048,shade(wool,.37),6,.002);
    g.orb(s*.091,1.856,-.023,.066,.075,.051,wool);
  }
  for(let i=0;i<148;i++){
    let a=random(-1.95,1.95),h=random(-.14,1),x=sin(a),z=cos(a);
    g.rod([x*(.126+.09*h),1.813-.41*h,z*(.131+.065*h)],[x*(.173+.11*h),1.682-.48*h,z*(.156+.112*h)],random(.022,.055),shade(wool,random(.19,1.62)),5,.001);
  }
  return g;
}
function cape(){
  const g=new Forge();
  g.turn([[-.992,.382,.298,shade(crimson,.45),0,.093,.12],[-.945,.378,.301,scarlet,0,.088,.1],[-.561,.344,.253,crimson,0,.061,.093],[-.08,.319,.226,scarlet,0,.01,.062],[.004,.255,.196,shade(scarlet,.67),0,0,.051],[.072,.137,.145,scarlet]],30,null,-1.72,1.72,(p,t,i)=>{p[1]+=.013*sin(5*t)+.089*(1-cos(t))*(1-i/5);});return g;
}
function limb(type,hero){
  let g=new Forge(),n=hero?11:7,r;
  // All profiles start at the joint, and taper towards the distal end.
  if(type==='upper')r=[[0,.061,.064,black],[.025,.08,.092,crimson],[.095,.089,.097,crimson],[.155,.096,.098,shade(crimson,.65)],[.173,.095,.096,scarlet],[.177,.073,.073,shade(flesh,.53)],[.216,.073,.073,flesh],[.261,.06,.058,flesh],[.317,.047,.049,shade(flesh,.74)]];
  if(type==='lower')r=[[-.038,.011,.014,shade(flesh,.53)],[.003,.054,.055,flesh],[.078,.064,.063,flesh],[.135,.056,.054,flesh],[.147,.055,.055,brass],[.16,.055,.055,hide],[.202,.049,.048,leather],[.239,.047,.047,bronze],[.245,.044,.043,hide],[.276,.039,.043,flesh]];
  if(type==='thigh')r=[[0,.101,.113,black],[.301,.087,.092,shade(flesh,.53)],[.36,.073,.081,flesh],[.434,.063,.073,shade(flesh,.68)]];
  if(type==='calf')r=[[-.038,.052,.051,flesh],[.019,.067,.074,flesh],[.126,.072,.08,flesh],[.23,.052,.054,flesh],[.277,.043,.05,leather],[.29,.055,.059,hide],[.312,.052,.056,leather],[.33,.058,.057,hide],[.35,.05,.054,leather],[.401,.049,.058,hide]];
  g.turn(r,n);
  if(type==='upper')g.orb(0,.31,0,.053,.048,.053,shade(flesh,.79),7,4);
  if(type==='upper')g.turn([[.051,.092,.099,iron],[.088,.098,.102,steel],[.094,.099,.103,dark]],n);
  if(type==='lower')g.orb(0,.292,0,.056,.067,.056,flesh,n,5);
  return g;
}
function sandal(){
  const g=new Forge();
  g.turn([[-.091,.059,.142,black,0,-.05],[-.065,.067,.145,hide,0,-.051],[-.028,.062,.135,leather,0,-.049],[.007,.058,.091,hide,0,-.022],[.046,.051,.062,hide]],8);
  for(let k=0;k<3;k++)g.box(0,-.006-k*.015,-.062-k*.038,.126,.026,.016,k===0?bronze:leather,.32);
  return g;
}
function pilum(){
  const g=new Forge();g.rod([0,-.66,0],[0,.967,0],.016,ash,7);
  g.turn([[.91,.02,.02,bronze],[.974,.023,.023,dark],[1,.016,.016,iron],[1.473,.012,.012,steel],[1.481,.042,.028,dark],[1.529,.034,.017,steel],[1.664,.001,.001,iron]],6);
  return g;
}
function staff(vine=false){
  const g=new Forge();
  if(vine){
    let last=[0,-.942,0];
    for(let i=0;i<17;i++){const next=[sin(i*1.77)*.018,-.83+i*.084,cos(i*1.41)*.014];g.rod(last,next,.022,ash,8,.027);last=next;}
    g.orb(.016,.548,0,.036,.062,.037,bronze);return g;
  }
  g.rod([0,-.96,0],[0,1.06,0],.022,ash,10);
  for(let j of [-.93,-.17,.093,.938])g.turn([[j,.027,.027,gold],[j+.015,.028,.028,bronze],[j+.079,.026,.026,brass],[j+.089,.028,.028,gold]],10);
  g.orb(0,1.065,0,.054,.064,.054,gold,16,9);return g;
}
function aquila(custom){
  const g=new Forge();
  g.rod([0,-.987,0],[0,2.419,0],.031,ash,12);
  for(let j of [-.96,-.241,.234,.978,1.123,2.269,2.407])g.turn([[j,.046,.046,bronze],[j+.031,.049,.049,brass],[j+.067,.041,.041,gold],[j+.084,.043,.043,bronze]],10);
  for(let j=0;j<4;j++){
    let y=1.338+.268*j;
    g.orb(0,y,0,.131,.131,.041,bronze,18,9);
    g.orb(0,y,.016,.119,.119,.042,gold,18,8);
    g.orb(0,y,.04,.102,.102,.026,bronze,16,8);
    g.orb(0,y,.049,.077,.077,.048,brass,14,7);
    g.orb(0,y,.093,.023,.023,.011,gold,10,5);
    for(let i=0;i<12;i++)g.orb(.11*cos(i*PI/6),y+.11*sin(i*PI/6),.039,.009,.009,.01,gold,5,4);
  }
  g.rod([-.347,2.348,0],[.347,2.348,0],.027,gold,10);
  for(let s of [-1,1]){
    g.orb(s*.35,2.348,0,.029,.031,.031,gold);

    if(custom)continue;
    g.rod([s*.063,2.571,0],[s*.269,2.707,.007],.068,brass,9,.071);
    for(let i=0;i<11;i++){
      const a=i/10;g.rod([s*(.077+.186*a),2.542+.13*a,.03],[s*(.241+.214*a),2.54+.262*a,.007],.033,shade(gold,.66+.34*a),7,.009);
    }
    g.rod([s*.04,2.456,0],[s*.088,2.544,0],.025,bronze);
  }
  if(custom)return g;
  g.orb(0,2.556,0,.1,.16,.077,brass,12,7).orb(.039,2.723,-.01,.064,.071,.059,gold,10,6);
  g.rod([.067,2.734,0],[.154,2.701,0],.032,bronze,8,.004);
  return g;
}
function ribbons(){
  const g=new Forge();
  for(let side of [-1,1])for(let i=0;i<=16;i++)for(let j=0;j<4;j++){
    const y=2.348-.915*i/16, x=.285*side+[-.047,-.041,.041,.047][j];
    const index=g.v(x,y,0,i===16?brass:j===0||j===3?bronze:scarlet);
    if(i&&j)g.quad(index-5,index-4,index,index-1);
  }
  return g;
}
function gladius(){
  let g=new Forge();
  g.turn([[-.104,.006,.006,brass],[-.087,.029,.029,gold],[-.058,.027,.027,bronze],[-.052,.017,.017,hide],[.068,.018,.018,leather],[.075,.046,.036,brass],[.112,.042,.03,bronze]],8);
  g.turn([[.104,.029,.008,iron],[.412,.024,.007,steel],[.525,.031,.009,steel],[.628,.001,.001,iron]],4);
  return g;
}
// Assign each soldier the nearest compatible place, then exchange pairs until
// nobody can shorten a move by trading positions. The same man always keeps
// the same four slots, even on an interrupted command.
function match(home,next){
  let cost=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2, slots=next.slice(),swap=true;
  while(swap){
    swap=false;
    for(let i=0;i<57;i++)for(let j=i+1;j<57;j++){
      if(cost(home[i],slots[i])+cost(home[j],slots[j])>cost(home[i],slots[j])+cost(home[j],slots[i])+.0001){
        [slots[i],slots[j]]=[slots[j],slots[i]];swap=true;
      }
    }
  }return slots;
}
function plots(k){
  let spots=[],widths=[null,[11,12,11,11,12],[9,8,8,8,8,8,8],[2,3,4,5,6,7,9,10,11],[9,8,8,8,8,8,8]][k];
  for(let row=0;row<widths.length;row++){
    let count=widths[row],last=row===widths.length-1,front=!row;
    for(let i=0;i<count;i++){
      const side=i-(count-1)*.5,edge=i===0||i===count-1;
      let dx=[0,.848,.766,.708,.802][k],x=(side+(front&&count%2===0?Math.sign(side)*.14:0))*dx,
        z=[0,-7.73+row*1.208,-7.872+row*.755,-9.69+row*.783,-7.856+row*.777][k];
      if(k===3)z+=.091*abs(side)-.011*row;
      if(front&&(k===1||k===4))x+=Math.sign(side)*.083;
      // Split the two central wedge slots fore and aft around the Signifer.
      if(k===3&&side===0){
        if(row===5)z-=.213;
        if(row===6)z+=.213;
      }
      const yaw=k===3?-.028*x:0, roof=k===2&&!last?1:0;
      const a=roof?-.4:(last&&(k===4||k===2))?0:
        front||k===4||k===1&&row===1?-PI:k===3&&edge?x>0?-PI-.54:-PI+.54:-1.97;
      spots.push({x,z,yaw,a,roof,brace:k===4?1:0,draw:(k===3||k===1)&&(front||k===3&&edge)?1:0,
        spear:k===4?-.799:k===2?-1.184:k===3?-1.14:-1.24,
        roofStep:roof?row/5:0, roll:k===4?-.107*x:0,rear:last&&(k===2||k===4)?1:0});
    }
  }
  return spots;
}
function officer(role,k){
  return {x:role===1?.025:0,z:role===1?[0,-4.714,-5.245,-5.445,-5.135][k]:role===2?[0,-8.49,-8.54,-10.58,-8.58][k]:0,
    a:role===2?-PI:-1.792,roof:0,brace:k===4&&role!==3?.58:0,draw:0,spear:0,roofStep:0,roll:0,rear:0,yaw:0};
}
function groundDisc(){
  const c=tablet(128),r=c.createRadialGradient(64,64,0,64,64,63);
  for(let [q,a] of [[0,.93],[.29,.79],[.67,.32],[1,0]])r.addColorStop(q,'rgba(14,9,5,'+a+')');
  c.fillStyle=r;c.fillRect(0,0,128,128);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(c.canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
}
window.makeRomans=function makeRomans(scene){
  seed=77;
  const group=new T.Group();group.name='Legio IX Hispana';scene.add(group);
  const metal=finish(weather()),red=finish(blazon(),true);
  const batches=[];
  function part(name,source,count=60,mat=metal,cast=true){
    const geo=source instanceof Forge?source.build():source;
    const mesh=new T.InstancedMesh(geo,mat,count);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name=name;mesh.frustumCulled=false;
    mesh.castShadow=cast;mesh.receiveShadow=cast;
    group.add(mesh);batches.push(mesh);return mesh;
  }
  const eagle=window.makeAquila?.();
  if(eagle){group.add(eagle);eagle.matrixAutoUpdate=false;}
  const [rim,face]=shields(), scutum=part('Scutum • rim and boss',rim),panel=part('Scutum • winged lightning',face,60,red),
    upper=part('Sleeve',limb('upper'),120),lower=part('Forearm',limb('lower'),120),
    thigh=part('Thigh',limb('thigh'),120),shin=part('Calf',limb('calf'),120),feet=part('Caligae',sandal(),120),
    pil=part('Pilum',pilum(),57),blade=part('Gladius',gladius(),60),
    staffParts=[null,part('Aquila',aquila(eagle),1),part('Vitis',staff(true),1),part('Hastile',staff(),1)],
    tapes=part('Standard ribbons',ribbons(),1),redCrest=part('Transverse crest',crest(),1), cloak=part('Centurion’s cloak',cape(),1), wolf=part('Wolf hood',pelt(),1),
    shadow=part('Contact',new T.PlaneGeometry(1,1).rotateX(-PI/2),180,groundDisc(),false);
  const tapePos=tapes.geometry.attributes.position,tapeRest=tapePos.array.slice();
  const kit=[false,true].map(hi=>{
    const cap=hi?3:57;
    return {cuirass:part('Lorica segmentata',lorica(hi),cap),helmet:part('Galea',galea(hi),cap),skirt:part('Tunic and pteruges',tunic(hi),cap)};
  });
  // The two rectangular stances share files so neighbours never trade places.
  // Give the wedge a weighted starting grid that keeps the lanes open on
  // approaches from both the broad wall and the two compact formations.
  const wall=plots(1),testudo=plots(2),box=match(wall,testudo),brace=plots(4);
  const grid=wall.map((u,i)=>({x:mix(u.x,box[i].x,.72),z:mix(u.z,box[i].z,.64)}));
  const sets=[null,wall,box,match(grid,plots(3)),box.map(u=>brace[testudo.indexOf(u)])];
  const unit=Array.from({length:60},(_,id)=>{
    let role=max(0,id-56);
    let tar=[null,...[1,2,3,4].map(k=>role?officer(role,k):sets[k][id])];
    const size=role?[1,1.031,1.072,1.045][role]:random(.956,1.025);
    const variation=random(.77,1.11);
    if(!role){
      const tone=new T.Color(variation,variation,variation);
      for(let o of [kit[0].cuirass,kit[0].helmet,kit[0].skirt,panel])o.setColorAt(id,tone);
    }
    return {id,role,size,tar,footPhase:0,cur:{...tar[1]},old:{...tar[1]},w:random(-.2,.2),seed:random(0,TAU),v:random(.91,1.08),scatter:Math.sign(tar[1].x||random(-1,1))*random(.8,2.9)};
  });
  let stance=0,change=0,lastPhase,front=-8.49,walk=1,previousDistance=0;
  // Scratch transforms are reused across every joint to avoid allocating on the main loop.
  const root=new M(),torso=new M(),pose=new M(),shift=new M(),tmp=new M(),rm=new M();
  const p=new V(),q=new Q(),euler=new E(),sc=new V(),delta=new V();
  const hip=new V(),knee=new V(),ankle=new V(),shoulder=new V(),elbow=new V(),hand=new V(),pole=new V(),left=new V(),right=new V();
  function trs(out,x,y,z,a=0,b=0,c=0,s=1,sy=s,sz=s){
    return out.compose(p.set(x,y,z),q.setFromEuler(euler.set(a,b,c,'YXZ')),sc.set(s,sy,sz));
  }
  function bind(mesh,index,parent,local){
    mesh.setMatrixAt(index,tmp.multiplyMatrices(parent,local));
  }
  function bone(mesh,index,a,b,height){
    delta.subVectors(b,a);const len=delta.length();
    rm.compose(a,q.setFromUnitVectors(up,delta.normalize()),sc.set(1,len/height,1));bind(mesh,index,root,rm);
  }
  function hinge(a,b,mid,d1,d2,x,y,z){
    delta.subVectors(b,a);let len=max(.001,delta.length()),dist=(len*len+d1*d1-d2*d2)/(2*len);delta.divideScalar(len);
    pole.set(x,y,z);pole.addScaledVector(delta,-delta.dot(pole)).normalize();
    mid.copy(a).addScaledVector(delta,dist).addScaledVector(pole,sqrt(max(.00016,d1*d1-dist*dist)));
  }
  function update(s){
    const t=s.t,dt=s.dt,phase=s.phase,k=s.stance||1,elapsed=s.elapsed;
    let start=!stance||lastPhase==='rout'&&phase!=='rout'||phase==='menu'&&lastPhase!=='menu';
    if(start||k!==stance){change=start?t-2:t;stance=k;for(let u of unit)Object.assign(u.old,u.cur);}
    const impact=phase==='impact',routed=phase==='rout';
    const order=s.orderAge??t-change;
    const marching=clip(s.speed/.36);
    const distance=s.distance||0,travel=start||distance<previousDistance?0:distance-previousDistance;
    previousDistance=distance;
    walk=start?marching:mix(walk,marching,1-Math.exp(-dt*10));
    for(const u of unit){
      const {id,role,size,cur,old,seed:A}=u,dest=u.tar[k],off=role>0,opt=role===3,cent=role===2,sig=role===1;
      const lag=opt?0:.008*abs(dest.z)+.016*(1+u.w*4),d=smooth((t-change-lag)/.589);
      for(const key in cur)cur[key]=mix(old[key],dest[key],d);
      const {x,z,yaw,brace,a,roof,rear,draw}=cur;
      const shuffle=4*d*(1-d);
      let route=routed?smooth((elapsed-.09-u.w*.48-.025*(z+8))/.894):0;
      let shock=impact?max(0,elapsed-.031*(z+8)):0;
      let push=impact?Math.exp(-6.7*shock)*sin(15*shock):0;
      let lunge=impact?smooth((shock-.145)/.208)*(1-smooth((shock-.4)/.348)):0;
      const strideLength=(1.231-.386*brace-.164*roof)/u.size;
      u.footPhase=(u.footPhase+travel/(strideLength*u.size))%1;
      const cadence=u.footPhase*TAU+u.w*3.35+.065*z+shuffle*.25;
      const gait=sin(cadence),sway=sin(t*2.97*u.v+A),rise=sin(t*2.3*u.v+A)*.006;
      let react=opt?sin(clip(order/.548)*PI):0;
      let stride=walk*(1-route);
      let bob=-.014*cos(2*cadence)*stride+.006*sway-.068*shuffle-.257*brace-.058*roof-.06*push-.079*lunge-.04*react;
      let cx=x+route*u.scatter+.016*gait*stride,cz=z+.16*push-.178*lunge+route*(1.51+u.v*.9);
      if(cent)front=cz;
      let heading=yaw+(.036*gait*stride+.018*sway)*(1-.83*roof)+route*(.72*u.scatter+.34*sway);
      trs(root,cx,0,cz,0,heading,0,size);
      let fall=route*(id%4===0?.96:.35);
      let lean=-.071-.219*brace-.091*draw-.074*roof+.192*push-.16*lunge-.128*react+.032*shuffle+.9*fall;
      const twist=.046*gait*stride-.206*react+.22*lunge;
      trs(torso,0,.948+bob-.51*fall,0,lean,twist,.02*gait*stride+.47*fall*Math.sign(u.scatter));
      torso.multiply(shift.makeTranslation(0,-.948,0));
      const body=kit[off?1:0],j=off?id-57:id;
      bind(body.cuirass,j,root,torso);
      trs(pose,0,.952+bob-.4*fall,0,.069*gait*stride+.38*fall,0,.053*sway*stride);
      pose.multiply(shift.makeTranslation(0,-.952,0));bind(body.skirt,j,root,pose);
      trs(pose,0,1.54,0,-lean*.68-.027*stride*cos(cadence*2)-.109*push,.098*sway-.32*react);
      pose.multiply(shift.makeTranslation(0,-1.54,0)).premultiply(torso);
      bind(body.helmet,j,root,pose);
      if(sig)bind(wolf,0,root,pose);
      if(cent){
        bind(redCrest,0,root,pose);
        trs(pose,0,1.445,0,lean*.21-.14-.155*stride+.078*sway+.22*push,.096*sway,-.064*gait);
        pose.premultiply(torso);bind(cloak,0,root,pose);
      }
      trs(pose,cx,.019,cz,0,0,0,1.185,1,1.104);shadow.setMatrixAt(id,pose);
      // Separate support and swing phases; each planted sole travels with the road.
      for(let b=0;b<2;b++){
        const side=b*2-1,idx=id*2+b;
        let step=((cadence/TAU+.5*b)%1+1)%1, swing=step>=.5?sin(TAU*(step-.5)):0;
        let longitudinal=(step<.5?step-.25:step-.25-smooth((step-.5)*2))*strideLength;
        let dx=dest.x-old.x,dz=dest.z-old.z,mag=max(.08,Math.hypot(dx,dz));
        const shiftStep=sin((t-change)*19.9+b*PI)*shuffle;
        hip.set(.113*side,.923+bob-.39*fall,0);
        ankle.set((.143+.096*brace)*side+.118*shiftStep*dx/mag,.092+.157*swing*stride+.104*max(0,shiftStep),longitudinal*stride+.12*shiftStep*dz/mag+.177*side*brace-.171*side*lunge+.32*fall);
        hinge(hip,ankle,knee,.444,.431,.179*side,0,-1);
        bone(thigh,idx,hip,knee,.434);bone(shin,idx,knee,ankle,.401);
        trs(pose,ankle.x,ankle.y,ankle.z,-.39*swing*stride,-.072*side);
        bind(feet,idx,root,pose);
        trs(pose,ankle.x,.018/size,ankle.z-.048,0,0,0,.353,1,.567);
        bind(shadow,60+idx,root,pose);
      }
      // Arm targets follow the weapon and shield grips. The shield arcs from
      // the left side through the outside of the arm before turning overhead.
      let theta=a-route*.79;
      let sy=1.019+bob+.042*gait*stride+.048*brace-.09*push-.311*fall;
      let sx=.421*sin(theta)-.037*(1-rear),sz=.497*cos(theta)+.072*(1-rear)-.149*lunge;
      sx=mix(sx,-.02,roof);sz=mix(sz,.011+.451*cur.roofStep,roof);
      sy=mix(sy,(1.964-.066*cur.roofStep)/size+rise*.4+.023*push,roof);
      sy+=.23*roof*(1-roof)+.123*shuffle*(1-roof)+.109*rear-.035*brace;
      let pitch=-1.536*roof-.081*(1-rear)*(1-roof)+.04*gait*stride+.143*push+.66*route;
      let angle=theta*(1-roof);
      trs(pose,sx,sy,sz,pitch,angle,.029*sway*(1-roof)+.077*push+.47*route,(.98-.075*rear-.102*roof)/mix(1,size,clip(roof+rear)),1-.025*roof,.98);
      bind(scutum,id,root,pose);bind(panel,id,root,pose);
      left.set(-.072,.33*cur.roofStep,-.128).applyMatrix4(pose);
      const staffX=sig?.402:opt?.438:.357;
      right.set(staffX+.018*sway+.055*react,1.104+bob+.046*gait*stride+.234*react+.086*brace-.412*fall,-.196-.146*gait*stride-.173*brace-.17*react-.093*draw-.194*lunge);
      if(off){
        const dip=.038*sway+.044*gait*stride+.191*react+.088*push;
        trs(pose,right.x,right.y,right.z,dip,0,-.022*sway-.17*react+.57*route);
        bind(staffParts[role],0,root,pose);
        if(sig){
          const strength=(s.reduce?.27:1)*(.058+.026*stride+.127*push);
          for(let t0=0;t0<tapePos.count;t0++){
            const x=tapeRest[t0*3],y=tapeRest[t0*3+1],f=(2.348-y)/.915,wave=sin(t*5.43+x*5.41-f*7.14);
            tapePos.setXYZ(t0,x+strength*f*(.64+.35*wave),y+strength*f*f*(.3+.18*wave),strength*f*(wave+stride));
          }
          tapePos.needsUpdate=true;tapes.geometry.computeVertexNormals();
          bind(tapes,0,root,pose);
        }
        if(sig&&eagle){
          eagle.matrix.multiplyMatrices(root,pose).multiply(shift.makeTranslation(0,2.46,0));eagle.matrixWorldNeedsUpdate=true;
        }
      }else{
        trs(pose,mix(right.x,.27,draw),mix(right.y,1.177+bob,draw),mix(right.z,.077,draw),mix(cur.spear+.059*gait*stride-.116*lunge,-1.167,draw)+.69*route,0,cur.roll+.022*sway+.083*push);
        bind(pil,id,root,pose);
      }
      trs(pose,mix(.225,right.x,draw),mix(1.049+bob,right.y,draw),mix(-.076,right.z,draw),mix(-PI-.38,-1.14-.41*lunge,draw),.08*sway,-.07*draw);
      bind(blade,id,root,pose);
      for(let b=0;b<2;b++){
        const side=2*b-1,index=id*2+b;
        hand.copy(b?right:left);
        shoulder.set(.253*side,1.377,0).applyMatrix4(torso);
        hinge(shoulder,hand,elbow,.317,.294,side*.47,-1,.53);
        bone(upper,index,shoulder,elbow,.317);bone(lower,index,elbow,hand,.292);
      }
    }
    for(const mesh of batches)mesh.instanceMatrix.needsUpdate=true;
    lastPhase=phase;
  }
  return {update,frontZ:()=>front};
};
})();
