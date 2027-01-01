// Little valley. Build indexed batches by scenery strip, so the camera can
// cull the flowers independently of the more distant hills and villages.
function makeValley(scene) {
  const T=THREE, tau=2*Math.PI, white=0xfff4d8, red=0xe85034, brown=0x975337, ink=0x344e59;
  const meadow=new T.Group(); scene.add(meadow);
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,10,7),
    bud=new T.SphereGeometry(1,7,4), high=new T.SphereGeometry(1,18,10),
    disc=new T.CylinderGeometry(1,1,1,36), log=new T.CylinderGeometry(1,1,1,10), point=new T.CylinderGeometry(.06,1,1,10);
  const radial=document.createElement('canvas'); radial.width=radial.height=64;
  const rc=radial.getContext('2d'), grad=rc.createRadialGradient(32,32,1,32,32,32);
  [1,.91,.59,.21,0].forEach((a,i)=>grad.addColorStop(i/4,'rgba(255,255,255,'+a+')'));
  rc.fillStyle=grad;rc.fillRect(0,0,64,64);
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(radial),color:0x2b6231,transparent:true,opacity:.48,depthWrite:false});
  const spinners=[], colors=new Map(), basis=new T.Object3D(),normal=new T.Matrix3(), n=new T.Vector3(),v=new T.Vector3();
  let seed=3810, pos=[],rgb=[],norm=[],idx=[],sPos=[],uv=[],sIdx=[];
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  function pick(list){return list[Math.floor(rand()*list.length)]}
  function color(c){if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
  function add(g,c,x,y,z,a,b,d,rz=0,rx=0,ry=0) {
    const off=pos.length/3, p=g.attributes.position, ns=g.attributes.normal, j=g.index;
    const col=color(c);
    basis.position.set(x,y,z);basis.rotation.set(rx,ry,rz,'YXZ');basis.scale.set(a,b,d);
    basis.updateMatrix();normal.getNormalMatrix(basis.matrix);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(basis.matrix);
      n.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();
      pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);
      const k=g===cube?1:.91+.11*p.getY(i);
      rgb.push(col.r*k,col.g*k,col.b*k);
    }
    if(j)for(let i=0;i<j.count;i++)idx.push(off+j.array[i]);
    else for(let i=0;i<p.count;i++)idx.push(off+i);
  }
  function box(...args){add(cube,...args)}
  function oval(...args){add(ball,...args)}
  function peg(c,x,y,z,r,h){add(r>.99?disc:log,c,x,y,z,r,h,r)}
  function shadow(x,z,s,d,y=.014){
    const off=sPos.length/3;
    sPos.push(x-s,y,z+d,x+s,y,z+d,x+s,y,z-d,x-s,y,z-d);
    uv.push(0,0,1,0,1,1,0,1);sIdx.push(off,off+1,off+2,off,off+2,off+3);
  }
  function bake(parent=meadow){
    if(pos.length){
      let g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(idx);parent.add(new T.Mesh(g,paint));
      pos=[];norm=[];rgb=[];idx=[];
    }
    if(sPos.length){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(sPos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(sIdx);
      parent.add(new T.Mesh(g,shade));sPos=[];uv=[];sIdx=[];
    }
  }
  // Flowers have a curved scalloped rim and a warm honey centre.
  function flowerShape(){
    const g=new T.BufferGeometry(),p=[0,0,0],f=[];
    for(let i=0;i<24;i++){
      const r=[.46,.92,1,.92][i%4];
      p.push(Math.cos(tau*i/24)*r,Math.sin(tau*i/24)*r,.32*r*r);
      f.push(0,i+1,1+(i+1)%24);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals();
    return g;
  }
  const bloom=flowerShape(), pollen=new T.IcosahedronGeometry(.34,0);
  function flower(x,z,s,c){
    const r=s*(.275+rand()*.153),a=rand()*.86-.43,b=-.48-rand()*.67;
    box(0x569532,x,s*.49,z,s*.06,s,s*.06);
    add(blade,0x71aa39,x,0,z,s*.76,s*.62,s*.8,.24);
    shadow(x,z,s*.7,s*.39);
    add(bloom,c,x,s,z,r,r,r,rand(),b,a);
    add(pollen,c===0xffc323?0xff8333:0xffbd26,x,s+.09*r,z+.09*r,r,r,r);
  }
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([-.18,0,0, .14,0,0, .47,1,-.15, -.03,0,.02,-.51,.74,-.12,.23,0,.13, -.38,0,.04,.26,0,.03,-.22,.94,.01],3));blade.computeVertexNormals();
  function turf(x,z,s){
    add(blade,pick([0xc7e34b,0xffeb7e,0x76b636,0x65a832,0xadcf38]),x,0,z,s,s,s,0,0,rand()*2-.8);
  }
  function fence(x,z,i){
    for(let k=0;k<10;k++){
      const a=x+k*2;
      if(Math.abs(a-30)<5 || Math.abs(a-70)<3 || (a>=90&&a<=126))continue;
      box(0xfff4d5,a,.42,z,.16,.88,.16);
      add(point,0xffefcb,a,.905,z,.126,.12,.126);
      for(const y of [.26,.62]) {
        if(a!==24&&a!==66&&a!==88&&!(i%3===1&&k===5))box(0xffedc5,a+1,y,z-.08,2,.145,.085);
        box(0xab8652,a,y,z+.089,.049,.049,.024);
      }
      shadow(a+.07,z,.61,.3);
    }
  }
  function shrub(x,z,h){
    shadow(x,z,h*1.45,h*.8);
    for(let k=-1;k<=1;k++){
      const a=h*(k===0?1:.72);
      add(ball,pick([0x70be44,0x8fca34,0x5baf51,0x448f50]),x+k*h*.65,a*.23,z+rand()*.3,a*.82,a*.72,a*.66);
    }
  }
  function tree(x,z,h,pine=false,distant=false){
    shadow(x+.17*h,z,h*.6,h*.32);
    peg(0x905432,x,.27*h,z,h*.047,h*.54);
    if(pine){
      const b=pick([[0x287865,0x358a68,0x52aa63],[0x207666,0x36916a,0x5eb471],[0x357d52,0x519a4a,0x90ba44]]);
      for(let i=0;i<3;i++){
        const r=h*(.237-.034*i);
        add(point,b[i],x,(.421+i*.184)*h,z,r,h*.46,r);
      }
    }else{
      const tone=pick([[0x5f9d2e,0x88bc2e,0xa6d737],[0x4a9944,0x7fbc37,0xa4da3e],[0x328842,0x68b538,0x87c94f]]);
      for(let i=-1;i<=1;i++){
        const r=h*(i===0?.29:.212);
        if(!distant&&i)add(log,brown,x+h*.08*i,h*.382,z,h*.024,h*.292,h*.024,-i*.62);
        add(distant?bud:ball,tone[i+1],x+i*.142*h,h*(i===0?.735:.555+rand()*.1),z+i*.08*h,r,r*1.1,r);
      }
    }
  }
  function cabin(x,z,s){
    shadow(x,z,3.55*s,2.1*s);
    box(0xffdb96,x,s,z,3.86*s,2*s,2.75*s);
    const gable=new T.BufferGeometry();
    gable.setAttribute('position',new T.Float32BufferAttribute([-1.94,1.99,0, 1.94,1.99,0, 0,3.07,0],3));
    gable.computeVertexNormals();add(gable,0xffdb96,x,0,z+1.374*s,s,s,s);
    for(let k of [-1,1]){
      box(red,x+1.08*s*k,2.46*s,z,2.57*s,.22*s,3.48*s,-k*.524);
      box(white,x+1.08*s*k,2.454*s,z+1.75*s,2.63*s,.145*s,.1*s,-k*.524);
      const a=x+1.14*s*k;
      box(white,a,1.12*s,z+1.39*s,.87*s,.85*s,.14*s);
      box(ink,a,1.12*s,z+1.46*s,.69*s,.7*s,.09*s);
      box(white,a,1.12*s,z+1.53*s,.068*s,.74*s,.072*s);
      box(white,a,1.12*s,z+1.53*s,.73*s,.068*s,.072*s);
      box(red,a,.631*s,z+1.53*s,1.02*s,.2*s,.29*s);
      for(let j=-1;j<=1;j++){
        add(bud,0x62a232,a+j*s*.285,.797*s,z+1.565*s,.194*s,.134*s,.166*s);
        add(bud,j===0?0xffcc43:0xf75958,a+j*s*.285,.895*s,z+1.67*s,.114*s,.116*s,.098*s);
      }
      shrub(x+2*s*k,z+s,.89*s);
    }
    box(0x328580,x,.736*s,z+1.412*s,.72*s,1.46*s,.11*s);
    oval(0xffd83d,x+.24*s,.72*s,z+1.5*s,.072*s,.072*s,.072*s);
    box(brown,x+1.371*s,2.93*s,z-.28*s,.45*s,1.33*s,.49*s);
    box(red,x+1.371*s,3.59*s,z-.28*s,.63*s,.2*s,.59*s);
    oval(ink,x,2.256*s,z+1.417*s,.23*s,.23*s,.09*s);
  }
  function mill(x,z,s){
    bake();
    shadow(x,z,3*s,2*s);
    add(new T.CylinderGeometry(.83,1.41,4.25,16),white,x,2.125*s,z,s,s,s);
    peg(0xf99e52,x,3.89*s,z,s,.22*s);
    add(point,red,x,4.82*s,z,s*1.28,s*1.69,s*1.28);
    oval(0xffbc31,x,5.69*s,z,s*.14,s*.2,s*.14);
    for(let k of [-1,1])oval(0x69a63c,x+k*.88*s,.219*s,z+.97*s,.57*s,.43*s,.41*s);
    box(0x4e7067,x,.78*s,z+1.35*s,.89*s,1.56*s,.29*s);
    oval(0x4e7067,x,1.56*s,z+1.286*s,.445*s,.45*s,.21*s);
    oval(0xffcf4b,x+.26*s,.91*s,z+1.512*s,.082*s,.082*s,.077*s);
    for(const k of [-1,1])box(ink,x+.534*k*s,2.49*s,z+.99*s,.29*s,.46*s,.18*s);
    bake();
    const veer=new T.Group(); veer.position.set(x,3.96*s,z+1.74*s);veer.scale.setScalar(s);meadow.add(veer);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2, p=Math.cos(a),q=Math.sin(a);
      box(brown,p*1.495,q*1.495,0,3.14,.115,.16,a);
      box(white,p*2.09-q*.3,q*2.09+p*.3,-.018,1.94,.57,.086,a);
      for(let j=0;j<5;j++){
        const w=1.13+.479*j;
        box(j===4?red:0xe6ab64,p*w-q*.3,q*w+p*.3,.05,j===4?.13:.048,.578,.05,a);
      }
    }
    oval(brown,0,0,.09,.37,.37,.23);oval(0xffbd34,0,0,.236,.22,.22,.15);
    bake(veer);spinners.push(veer);
  }
  function picnic(x,z){
    for(let k=0;k<7;k++)for(let j=0;j<5;j++)
      box((k+j)%2?0xf84149:white,x+(k-3)*.46,.034,z+(j-2)*.42,.463,.04,.424);
    peg(brown,x,.18+1.27,z,.048,2.9);
    for(let k=0;k<10;k++){
      const g=new T.CylinderGeometry(0,1.79,.84,2,1,true,k*tau/10,tau/10);
      add(g,k%2?0xff554b:white,x,2.62,z,1,1,1);
    }
    oval(0xffcb38,x,3.06,z,.12,.12,.12);
    box(0xd58a46,x+.69,.31,z+.47,.83,.57,.57);
    box(brown,x+.69,.52,z+.47,.884,.12,.622);
    for(let k=0;k<3;k++)oval(k?0xff7024:red,x-.49-k*.26,.21,z+.5-.14*k,.16,.16,.16);
  }
  function campsite(x,z){
    for(const k of [-1,1])box(0xffaf2b,x+k*.75,1.02,z,.125,2.59,3.16,k*.632);
    for(let i=0;i<9;i++)box(0xf48439,x,i*.246+.123,z+1.49,3.17-.353*i,.25,.1);
    for(let i=0;i<6;i++)box(ink,x,i*.231+.115,z+1.58,1.4-.227*i,.248,.1);
    for(let k=0;k<3;k++)add(log,0x8a4f37,x+2.19,.178+.29*k,z,.188,1.39,.188,Math.PI/2);
    shadow(x,z,3.9,2.5);
  }
  function rail(x,z){
    for(let i=-1;i<=1;i++){
      const a=x+4.5*i;
      box(i===1?red:i?0x2c9e8f:0xffaf28,a,1.25,z,4.33,1.57,2);
      box(ink,a,2.09,z,4.465,.23,2.22);
      for(let k=-1;k<=1;k++){
        box(white,a+k*1.27,1.49,z+1.017,1.05,.8,.071);
        box(ink,a+k*1.27,1.49,z+1.07,.87,.64,.071);
        oval(ink,a+k*1.33,.523,z+.81,.417,.417,.234);
      }
    }
    box(0x418294,x+7.48,.888,z,1.72,.97,1.67);
    peg(ink,x+7.78,1.737,z,.29,1.13);peg(ink,x+7.78,2.18,z,.453,.31);
    box(brown,x,.13,z,27,.14,2.46);
  }
  function pond(){
    add(high,0xcadc52,30,-.025,0,4.37,.05,2.5);
    add(high,0x3ed2d8,30,-.01,0,4.11,.053,2.3);
    add(high,0x28bace,30,.006,0,3.8,.043,1.93);
    for(let i=0;i<17;i++){
      const a=rand()*tau,l=.42+.56*rand();
      add(bud,pick([0x75edee,0xd2fff4]),30+3.72*l*Math.cos(a),.054,1.86*l*Math.sin(a),.17+rand()*.31,.012,.047+rand()*.035);
    }
    for(let i=0;i<7;i++){
      let x=27.55+rand()*4.93;
      add(bud,0x8cc24a,x,.06,-1.36-.24*rand(),.24,.025,.2);
    }
    for(let i=0;i<8;i++){
      const x=26.7+rand()*6.6,z=-2.08-rand()*.39,h=.47+.41*rand();
      box(0x436c2a,x,h*.5,z,.033,h,.037);peg(0x915930,x,h,z,.06,.28);
    }
  }
  function hay(){
    add(high,0xf6ac2b,50,.008,0,3.17,.162,1.6);
    for(let k=0;k<90;k++){
      const x=47.09+rand()*5.8,z=rand()*2.06-1.03;
      const y=.157*Math.sqrt(Math.max(.04,1-((x-50)/3.3)**2-(z/1.77)**2));
      box(pick([0xffcf42,0xffe562,0xf49a22,0xffc344]),x,y,z,.37+rand()*.37,.052,.13,rand()*.18-.09,0,rand());
    }
    for(let k=-1;k<2;k++){
      const x=50+k*1.76,y=.77+(k===0?.44:0),z=-1.8;
      add(log,0xe69924,x,y,z,.83,1.7,.83,0,Math.PI/2);
      for(let j=0;j<4;j++)add(log,j%2?0xf5aa29:0xffca37,x,y,z+.861+.036*j,.768-.185*j,.042,.768-.185*j,0,Math.PI/2);
      shadow(x,z,1.52,.93);
    }
  }
  function trampoline(){
    peg(0xb04d2c,70,.068,0,2.14,.135);
    peg(0xff863b,70,.126,0,2.12,.076);
    peg(0x34496a,70,.147,0,1.834,.046);
    for(let i=0;i<18;i++){
      const a=i*tau/18;box(white,70+Math.sin(a)*1.965,.167,Math.cos(a)*1.965,.15,.014,.296,0,0,a);
    }
    peg(white,70,.173,0,.522,.011);peg(0x34496a,70,.182,0,.462,.011);
    shadow(70,0,2.57,2.57);
  }
  function harbor(){
    // The alpine lake beyond the station.
    box(0x2fc5dd,110,.002,-12.84,40,.041,18.56);
    for(let k=0;k<75;k++)
      add(bud,k%3?0x80e9ed:white,91+rand()*37,.026,-4.1-rand()*15,.18+rand()*.5,.015,.08);
    for(const x of [96,117,125]){
      const z=x===96?-11:-8;
      oval(red,x,.16,z,2.23,.59,1.01);
      box(white,x,.56,z,3.72,.12,1.32);
      peg(brown,x,2.23,z,.054,4.46);
      const sail=new T.BufferGeometry();
      sail.setAttribute('position',new T.Float32BufferAttribute([-.126,4.32,0,-2.24,.96,0,-.126,1,0,.1,3.5,0,.1,.91,0,1.94,.92,0],3));
      sail.computeVertexNormals();add(sail,x===117?0xffc03b:white,x,0,z,1,1,1);
      box(red,x+.352,4.34,z,.72,.29,.12);
      add(bud,0xbcf9eb,x,.06,z,2.64,.032,1.32);
    }
    const x=105,z=-10;
    oval(0x6f995a,x,.03,z,4.63,.83,3.45);
    for(let k=0;k<5;k++)peg(k%2?red:white,x,.5+k,z,1.16-.079*k,1.03);
    peg(ink,x,5.04,z,1.19,.25);
    peg(0xffdd48,x,5.65,z,.69,1.26);
    for(let k=0;k<6;k++)peg(ink,x+.723*Math.cos(k*tau/6),5.65,z+.723*Math.sin(k*tau/6),.054,1.24);
    add(point,red,x,6.63,z,1.12,.875,1.12);
    for(let k=0;k<13;k++)add(bud,k%3?0x79796d:0x95948a,101.6+k*.58,.28,-8.38+.12*Math.sin(k),.48,.39+.18*Math.sin(k),.68);
    for(const d of [-1,1])box(ink,105+d*.589,2.92,-9.081,.24,.61,.11);
    box(brown,105,1.41,-8.903,.76,1.29,.17);
    for(let k=0;k<20;k++){
      const a=92+k*1.84;
      add(bud,0x8dc14f,a,.12,-3.61,.89,.19,.75);
      if(k%2===0)for(let j=0;j<3;j++)turf(a+j*.32,-3.49,.54+.12*Math.sin(k));
    }
    for(let i=0;i<10;i++)box(brown,89.99,.26,-3.4-i*.63,2.2,.18,.58);
    for(let i=0;i<4;i++)for(let s of [-1,1])peg(0x91522f,90+s,.39,-3.4-i*1.89,.128,.79);
  }
  function marker(x){
    const z=x===30||x===70||x===50?-3.25:-1.78;
    shadow(x,z,.51,.25);
    box(brown,x,.39,z,.12,.78,.13);
    box(0xab643a,x,.78,z,1.29,.55,.135);
    box(0xf6b14f,x,1.055,z,1.37,.084,.2);
    const canvas=document.createElement('canvas'); canvas.width=224; canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#ffecbe';ctx.fillRect(0,0,224,96);
    ctx.font='bold 62px Arial, sans-serif';ctx.fillStyle='#663c25';ctx.textAlign='center';
    ctx.fillText(x+'m',112,71,209);
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
    const label=new T.Mesh(new T.PlaneGeometry(1.17,.448),new T.MeshBasicMaterial({map:t}));
    label.position.set(x,.779,z+.07);meadow.add(label);
  }
  // A continuous gradient ties the grass verges and the clearing together.
  const strips=[-160,-30,-20,-14,-10,-7,-5,-4,-3,-2,-1,0,1,2,3,4,5,8,32];
  const lawn=new T.PlaneGeometry(600,54,240,strips.length-1), lawnRGB=[];
  lawn.rotateX(-Math.PI/2);lawn.translate(30,0,-14);
  for(let i=0;i<lawn.attributes.position.count;i++){
    const x=lawn.attributes.position.getX(i), z=strips[Math.floor(i/241)];
    lawn.attributes.position.setZ(i,z);
    const t=.5+.2*Math.sin(x*.32+z*1.25)+.28*Math.cos(x*.65-z*.94)+.12*rand();
    const shade=color(0x62b75a).clone().lerp(color(0x98d74a),t);
    if(z<0)shade.lerp(color(0x3d9c5b),Math.min(.68,-z*.046));
    if(Math.abs(z)<1.1)shade.lerp(color(0xcedf66),z===0?.42:.16);
    lawnRGB.push(shade.r,shade.g,shade.b);
  }
  lawn.setAttribute('color',new T.Float32BufferAttribute(lawnRGB,3));
  meadow.add(new T.Mesh(lawn,paint));
  for(let i=-12;i<=15;i++){
    const x=i*20-10;
    add(high,pick([0x78c95c,0x73c455,0x66be64]),x+10,-.55,-27,16,2.16+rand()*2.97,13);
    for(let k=0;k<8;k++)tree(x+2.5*k,-20-rand()*9,(3+rand()*4.9)*(i===0?.72:1),true,true);
    if(i!==5&&i!==6)for(let k=0;k<7;k++){
      const a=x+k*3;
      if(Math.abs(a)<3.1||Math.abs(a-6.5)<4.3)continue;
      tree(a,-12-rand()*5,2.25+rand()*3.35,rand()<.51,true);
    }
    if(i===5||i===6){
      if(i===5)harbor();
    }else if(!i){
      cabin(-6.87,-10,.96);
      mill(8.27,-14,.836);
      cabin(11.23,-12,.84);
      tree(-3.83,-8.34,3.39,true);tree(-8.84,-5.88,4.6);
      tree(8.58,-5.57,4.24);tree(9.66,-6.2,5.35,true);
      add(high,0x83cd4a,0,-.77,-13.8,5.34,2.13,4.77);
      for(let i=0;i<7;i++)shrub(-3.99+i*.93,-8.06-.61*rand(),.54+.67*rand());
    }else{
      let u=x+9;
      switch((i+49)%7){
        case 0:cabin(u,-9,1.25);mill(u+6,-13,1.21);break;
        case 1:picnic(u-4,-4.42);campsite(u+2,-5.89);break;
        case 2:cabin(u,-7,1.24);cabin(u-6,-8,.93);break;
        case 3:cabin(u,-9,1.55);break;
        case 4:rail(u,-6);break;
        case 5:mill(u-5,-10,1.15);cabin(u,-8,1.11);break;
        case 6:campsite(u-2,-7);picnic(u+3,-5);break;
      }
      for(let k=0;k<3;k++)tree(x+rand()*3,-6.72-k,3.7+rand()*2.5,rand()>.43);
    }
    bake();
    fence(x,-3.11,i);
    if(i!==5&&i!==6)for(let k=0;k<9;k++)shrub(x+2.26*k,-4.48-rand()*1.28,.55+rand()*.79);
    for(let k=0;k<2;k++)if(x+10*k!==0)marker(x+k*10);
    if(!i) {
      for(let k=0;k<8;k++){
        const a=.85+.123*k;
        const h=.181+.128*(1+Math.sin(k*1.43));
        flower(a,.57+.12*Math.sin(k*1.34),h,k%2===1?0xffb32a:white);
        turf(a,.59,.2);
      }
    }
    if(i===2)pond();if(i===3)hay();if(i===4)trampoline();
    bake();
    for(let k=0;k<120;k++){
      const a=x+rand()*20,z=rand()*5.32-2.64;
      if(Math.abs(a-30)<4.25||Math.abs(a-50)<3.6||Math.abs(a-70)<2.21)continue;
      if(Math.abs(z)<1.15){
        const r=.06+rand()*.11;
        add(bud,pick([0x98d646,0xb8de6d,0xcde76d]),a,-.001,z,r,.012,r*.57);
      }else turf(a,z,.06+rand()*.165);
    }
    for(let k=0;k<26;k++){
      const a=x+rand()*20;
      const s=.136+rand()*.193;
      flower(a,-2.29-rand()*.6,s,pick([white,white,0xff732f,0xffca22]));
    }
    bake();
    for(let k=0;k<9;k++){
      const a=x+k*2.22+rand()*.74,z=1.65+rand()*1.26;
      if((Math.abs(a-30)<4||Math.abs(a-70)<2.4)&&z<2.5)continue;
      const c=pick([0xff5972,0xff6c53,0xffc323,white,white]);
      for(let j=0;j<6;j++)turf(a-.62+rand()*1.24,z+.15*rand(),.135+rand()*.226);
      for(let j=0;j<5;j++){
        let h=.21+rand()*.31;
        if(Math.abs(a)<2.2)h*=.63;
        flower(a-.57+j*.22+rand()*.11,z+rand()*.23,h,j===0?white:c);
      }
    }
    bake();
  }
  return function updateValley(x,time){
    for(const m of spinners)m.rotation.z=time*.31+.54;
  };
}
