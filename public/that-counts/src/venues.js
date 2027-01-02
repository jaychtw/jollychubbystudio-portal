// That Counts?!  |  Both arenas share the same chalk-line footprint.
// Numbers in this file are metres. Every baked texture is drawn locally.
(function () {
'use strict'
window.makeVenue = function makeVenue(scene, stadium) {
  const T=THREE, pi=Math.PI, tau=2*pi, cos=Math.cos,sin=Math.sin
  let seed = stadium?2026:1986
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
        range=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)]
  const rgb=n=>new T.Color(n).convertSRGBToLinear()
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  const geom={
    cube:new T.BoxGeometry(), round:new T.SphereGeometry(.5,10,7),
    small:new T.SphereGeometry(.5,7,4), tube:new T.CylinderGeometry(.5,.5,1,10),
    disc:new T.CylinderGeometry(.5,.5,1,40),
    taper:new T.CylinderGeometry(.39,.5,1,9),
    rim:new T.CylinderGeometry(.5,.44,1,20),
    cap:new T.SphereGeometry(.5,8,4,0,tau,0,1.7)
  }
  const matte=new T.MeshLambertMaterial(), lit=new T.MeshBasicMaterial()
  const matrix=new T.Matrix4(), rotation=new T.Quaternion(), up=V(0,1,0)
  const batches=new Map(), actors=[], guests=[]
  let guestHead=null, guestTick=-1, seating=null
  function part(shape,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,mode=0) {
    const key=shape+mode
    if(!batches.has(key))batches.set(key,{shape,mode,c:[],m:[]})
    if(typeof rx==='object')rotation.copy(rx)
    else rotation.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    const a=batches.get(key)
    matrix.compose(V(x,y,z),rotation,V(w,h,d))
    if(seating)matrix.premultiply(seating)
    a.m.push(matrix.clone())
    a.c.push(rgb(col))
    if(guestHead)guestHead.parts.push({batch:a,index:a.m.length-1,rest:a.m[a.m.length-1]})
  }
  const box=(...a)=>part('cube',...a), ball=(...a)=>part('round',...a),
        rod=(...a)=>part('tube',...a), dot=(...a)=>part('small',...a)
  function stem(c,w,a,b,mode=0) {
    const dir=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]), len=dir.length()
    if(len<.00001)return
    rod(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,w,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),0,0,mode)
  }
  function flush() {
    for(const batch of batches.values()){
      const {shape,mode,m,c}=batch
      const mesh=new T.InstancedMesh(geom[shape],mode===1?lit:matte,m.length)
      m.forEach((v,i)=>{mesh.setMatrixAt(i,v);mesh.setColorAt(i,c[i])})
      batch.mesh=mesh
      mesh.castShadow=mode===0
      mesh.receiveShadow=mode===0||mode===2
      mesh.frustumCulled=false
      scene.add(mesh)
      if(mode>=3)actors.push({mesh,phase:mode*.91})
    }
    for(const batch of batches.values()){delete batch.c;delete batch.m}
    batches.clear()
  }
  function canvas(w,h) {
    const a=document.createElement('canvas')
    a.width=w;a.height=h
    return a.getContext('2d')
  }
  function texture(ctx) {
    const tex=new T.CanvasTexture(ctx.canvas)
    tex.encoding=T.sRGBEncoding
    tex.anisotropy=4
    return tex
  }
  function plane(map,x,y,z,w,h,rx=0,ry=0,illuminated=false){
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),illuminated?new T.MeshBasicMaterial({map}):new T.MeshPhongMaterial({map,shininess:11,specular:rgb(0x181512)}))
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,0)
    obj.receiveShadow=!illuminated
    scene.add(obj);return obj
  }
  const line=(c,x1,y1,x2,y2)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
  const arc=(c,x,y,r,a=0,b=tau)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
  const disk=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function halo(c,x,y,w,h,col) {
    c.save();c.translate(x,y);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function emblem(c,x,y,s,color) {
    c.save();c.translate(x,y);c.scale(s,s)
    c.strokeStyle=c.fillStyle=color;c.lineWidth=.11
    arc(c,0,.14,.74,-1.31,4.46)
    c.beginPath();c.moveTo(-.05,-.59);c.quadraticCurveTo(.04,-1.07,.68,-1);c.quadraticCurveTo(.50,-.55,-.05,-.59);c.fill()
    c.beginPath();c.ellipse(0,.14,1.16,.24,-.35,0,pi);c.stroke();c.restore()
  }
  function print(c,txt,x,y,size,fill,maxw) {
    c.font='900 '+size+'px "Helvetica Neue",Arial,"PingFang TC",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=fill;c.fillText(txt,x,y,maxw)
  }

  scene.background=rgb(stadium?0x0d2032:0xe9d9c3)
  scene.fog=new T.FogExp2(stadium?0x24465b:0xefd1af,stadium?.011:.007)
  const sky=new T.HemisphereLight(rgb(stadium?0xf5fbff:0xe9f2ff),rgb(stadium?0x86bdc2:0xe1c7b5),stadium?.795:.605)
  scene.add(sky)
  const sun=new T.DirectionalLight(rgb(stadium?0xfafaff:0xffd59e),stadium?.725:1.28)
  sun.position.set(...(stadium?[-6,12,4]:[-10,7,-5]))
  sun.castShadow=true
  const shadowResolution=typeof window.matchMedia==='function'&&window.matchMedia('(pointer: coarse)').matches?1024:1536
  sun.shadow.mapSize.set(shadowResolution,shadowResolution)
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.05,far:36})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.017;sun.shadow.bias=-.00024;sun.shadow.radius=2
  scene.add(sun)
  const rim=new T.DirectionalLight(rgb(stadium?0xb4eaff:0xfff2dd),stadium?.46:.14)
  rim.position.set(4,5,stadium?-7:5);scene.add(rim)

  // Paint the court, runoff and all contact shadows into one surface.
  const c=canvas(2048,1536)
  c.setTransform(80,0,0,80,1024,768)
  function grain(a,base) {
    // Use filtered, multi-scale value noise for stone or rubber granules.
    c.save();c.resetTransform()
    for(let n=0;n<a.length;n++) {
      const w=base<<n,h=w*.75,k=canvas(w,h), img=k.createImageData(w,h)
      for(let i=0;i<img.data.length;i+=4){
        const l=rnd()*255
        img.data[i]=img.data[i+1]=img.data[i+2]=l;img.data[i+3]=255
      }
      k.putImageData(img,0,0);c.globalAlpha=a[n];c.drawImage(k.canvas,0,0,2048,1536)
    }
    c.restore()
  }
  function rubber(){
    c.fillStyle='#094057';c.fillRect(-13,-10,26,20)
    c.fillStyle='#07526a';c.fillRect(-8.1,-5.05,16.2,10.1)
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(let i=0;i<3;i++){
        c.fillStyle=['#ffc154','#0e7987','#109399'][i]
        c.beginPath();c.moveTo(8.2+i*.36,-5);c.lineTo(8.5+i*.36,-5);c.lineTo(11+i*.36,5);c.lineTo(10.7+i*.36,5);c.fill()
      }
      c.restore()
    }
    c.fillStyle='#117886';c.fillRect(-7,-4,14,8)
    const grad=c.createLinearGradient(-7,0,7,0)
    grad.addColorStop(0,'#12798a');grad.addColorStop(.5,'#12a4a5');grad.addColorStop(1,'#12798a')
    c.fillStyle=grad;c.fillRect(-6.98,-3.98,13.96,7.96)
    c.save();c.beginPath();c.rect(-7,-4,14,8);c.clip()
    for(let i=-8;i<8;i++){
      c.fillStyle='rgba(0,21,65,.044)';c.beginPath();c.moveTo(i*2-1.5,-4);c.lineTo(i*2-.5,-4);c.lineTo(i*2+2.5,4);c.lineTo(i*2+1.5,4);c.fill()
    }
    for(let j of [-1,1]){
      c.save();c.scale(j,1)
      c.strokeStyle='rgba(199,255,241,.38)';c.lineWidth=.018
      for(let i=0;i<5;i++)arc(c,10,.2,4.5+i*.125,2,4.35)
      c.fillStyle='rgba(0,39,69,.23)';disk(c,7,0,2.15)
      c.strokeStyle='#efbc58';c.lineWidth=.045;arc(c,7,0,2.15,pi/2,1.5*pi)
      c.strokeStyle='#fff9df';c.lineWidth=.055
      for(let k of [-1,1]){
        arc(c,7,k*4,.42)
        line(c,4.86,k*4,4.86,k*3.73)
      }
      c.restore()
    }
    c.restore()
    c.strokeStyle='#fff8dd';c.lineWidth=.067;c.strokeRect(-7,-4,14,8)
    c.lineWidth=.035;arc(c,0,0,1.43)
    for(const s of [-1,1]){
      line(c,0,s*1.43,0,s*4)
      c.fillStyle='#ffd36d';disk(c,s*4.85,0,.068)
    }
    c.strokeStyle='#70cfbf';c.lineWidth=.014;arc(c,0,0,1.315)
    emblem(c,0,0,.86,'#7bcfbe')
    const courtMark=canvas(768,128)
    print(courtMark,'TAICHUNG   2026',384,64,76,'#e5f9ef',744)
    c.drawImage(courtMark.canvas,-2.1,4.11,4.2,.7)
    for(let s of [-1,1]){
      for(let k=0;k<4;k++){
        c.fillStyle=k>1?'#3ac8bc':'#eeb557'
        c.fillRect(s*(2.48+k*.44)-.19,4.44,.38,.065)
      }
    }
    c.save();c.globalAlpha=.065
    for(let i=0;i<470;i++){
      c.lineWidth=range(.004,.024);c.strokeStyle=pick(['#fff','#13212b'])
      let start=rnd()*tau
      arc(c,range(-7,7),range(-4,4),range(.06,.35),start,start+range(.13,1.55))
    }
    c.restore();grain([.017,.027,.05],512)
    for(let x of [-5,0,5])halo(c,x,-5.9,3.5,3.9,'rgba(48,203,255,.21)')
  }
  function concrete(){
    c.fillStyle='#ada596';c.fillRect(-13,-10,26,20)
    grain([.105,.092,.085,.084,.08,.073,.068,.078],16)
    c.save();c.globalCompositeOperation='multiply';c.fillStyle='#edebe7';c.fillRect(-13,-10,26,20);c.restore()
    for(let x=-13.5;x<13.6;x+=3){
      for(let z=-9.55;z<10;z+=2.7){
        c.fillStyle=pick(['#6333080a','#bdbdbd0b','#4335110c','#b9c6e208'])
        c.fillRect(x,z,3,2.7)
        c.strokeStyle='#33251a55';c.lineWidth=.013;c.strokeRect(x,z,3,2.7)
        c.strokeStyle='#ffeecc44';c.lineWidth=.016;c.strokeRect(x+.018,z+.018,2.96,2.66)
        if(rnd()<.42){
          let xx=x+range(.12,2.8),zz=z
          c.lineWidth=.01;c.strokeStyle='#352f2552';c.beginPath();c.moveTo(xx,zz)
          for(let j=0;j<range(9,26);j++){xx+=range(-.07,.13);zz+=range(.018,.12);c.lineTo(xx,zz)}
          c.stroke()
        }
      }
    }
    for(let i=0;i<240;i++){
      let x=range(-11,11),z=range(-6,6),r=range(.04,.56)
      halo(c,x,z,r,r*.75,pick(['#5a472b15','#f6edde1a','#4b473315']))
    }
    // Hand-drawn chalk perimeter with gaps and dust.
    c.lineJoin='round';c.lineCap='round'
    for(let j=0;j<8;j++){
      c.strokeStyle='rgba(255,251,229,.18)';c.lineWidth=range(.015,.062)
      for(let s of [-1,1]){
        for(let x=-7;x<7;x+=.61)line(c,x,4*s+range(-.032,.032),Math.min(x+range(.54,.82),7.1),4*s+range(-.028,.028))
        for(let z=-4;z<4;z+=.51)line(c,7*s+range(-.026,.026),z,7*s+range(-.026,.026),Math.min(z+range(.45,.7),4.12))
      }
    }
    for(let side of [-1,1]){
      for(let j=-6;j<6;j++){
        c.fillStyle='#4b4843';c.fillRect(side*7.72-.16,j+.015,.32,.97)
        for(let k=0;k<10;k++){c.fillStyle='#252526';c.fillRect(side*7.72-.102,j+.04+k*.093,.204,.056)}
      }
    }
    for(let i=0;i<1100;i++){
      const x=range(-10,10),z=range(-6,5.6)
      if(Math.abs(x)<6.65 && Math.abs(z)<3.7 && rnd()<.962)continue
      c.save();c.translate(x,z);c.rotate(tau*rnd());c.fillStyle=pick(['#9f1c17','#d6603a','#db6961','#e8ca7a','#eee4d4'])
      c.fillRect(0,0,range(.012,.066),range(.016,.048));c.restore()
    }
    for(let i=0;i<105;i++){
      const x=range(-9,9),z=range(-5.8,5.3)
      if(Math.abs(x)<6.6&&Math.abs(z)<3.4)continue
      c.save();c.translate(x,z);c.rotate(tau*rnd());c.fillStyle=pick(['#6d663c','#997642','#584c28'])
      c.beginPath();c.ellipse(0,0,.025,.083,0,0,tau);c.fill();c.restore()
    }
    // Shadows of trees overhanging the alley mouth.
    for(let [x,z,r] of [[-8.4,4.5,3.2],[-5.8,5.3,2.1],[6.8,5.3,3.6],[-8,-4.4,2.4]]){
      halo(c,x,z,r*1.2,r*1.24,'#24263199')
      for(let i=0;i<180;i++){
        let a=tau*rnd(),d=r*Math.sqrt(rnd())
        halo(c,x+cos(a)*d,z+sin(a)*d,.46,.36,'#20213044')
      }
    }
    halo(c,0,-7.8,24,4.4,'#34241cb4')
    // The nearby banyan casts cool shadows along the edge of the sunlit square.
    for(let s of [-1,1]){
      halo(c,s*9.8,3.2,5.55,8.8,'#0f272f8c')
      halo(c,s*7.4,-5.57,3.55,3.9,'#102d3559')
      for(let i=0;i<24;i++){
        const a=sin(i*2411.72),b=cos(i*33.38)
        halo(c,s*(8-b*.74),a*3.8,.67,.49,'#0c1f2c45')
      }
    }
    c.save();c.globalCompositeOperation='screen'
    halo(c,-1,-1,8.25,5.71,'#f29b3d30');c.restore()
  }
  function stadiumSet(){
    rubber()
    const banner=canvas(2048,128)
    const dark=banner.createLinearGradient(0,0,2048,0)
    dark.addColorStop(0,'#042242');dark.addColorStop(.6,'#064757');dark.addColorStop(1,'#071e36')
    banner.fillStyle=dark;banner.fillRect(0,0,2048,128)
    for(let j=0;j<2;j++) {
      const x=950+j*60;banner.fillStyle=j?'#f8be56':'#15bcad'
      banner.beginPath();banner.moveTo(x+58,0);banner.lineTo(x+88,0);banner.lineTo(x+30,128);banner.lineTo(x,128);banner.fill()
    }
    emblem(banner,147,64,48,'#ffc65a')
    print(banner,'TAICHUNG  2026',548,65,82,'#e4fffb',634)
    print(banner,'WORLD CHAMPIONSHIP',1544,68,69,'#d3fff7',830)
    banner.fillStyle='#021a2b3b';for(let y=0;y<128;y+=3)banner.fillRect(0,y,2048,1)
    const strip=texture(banner)
    for(let j=-1;j<=1;j++)plane(strip,j*12+2.83,.47,-5.52,12,.75,0,0,true)
    box(0x091931,0,.44,-5.66,36,.88,.24,0,0,0,2)
    box(0x7ad5ce,0,.87,-5.56,36,.02,.08,0,0,0,1)
    box(0x101c2e,0,.078,-5.5,36,.15,.21,0,0,0,2)
    box(0x095166,0,.113,-5.389,36,.052,.018,0,0,0,1)
    for(let side of [-1,1]){
      plane(strip,side*8.96,.43,-1.56,11.2,.7,0,-side*pi/2,true)
      box(0x07152a,side*9.1,.43,-1.56,.23,.86,11.21,0,0,0,2)
      box(0x61cccb,side*9,.858,-1.56,.07,.023,11.21,0,0,0,1)
    }
    // Recess the stands in a darker bowl. Group live supporters by cheer phase.
    const shirt=[0x123958,0x101f36,0x172236,0x3e495c,0x23304b,0x334544,0x293f52,0x143149]
    function fan(x,y,z,side,sideFacing=0){
      // Orient each supporter toward centre court before batching.
      const yaw=Math.atan2(-x,-z)*.84+.12*sin(x*95+z)
      seating=new T.Matrix4().makeRotationY(yaw)
      seating.setPosition(x-x*cos(yaw)-z*sin(yaw),0,z+x*sin(yaw)-z*cos(yaw))
      const g=3+Math.floor(rnd()*3)
      const skin=pick([0xa67b69,0x945740,0x835f55,0x754a37,0xb58b73,0x9f7565])
      const hair=pick([0x10151e,0x070a10,0x231f1c,0x261c1d])
      const col=rnd()<.55?pick(shirt):pick(side?[0x03767e,0x0c7369,0xa6c4ca,0x2b8087,0x939ab7]:[0x875321,0x543e20,0xb9792a,0x9b8771,0x354476])
      const h=y+range(.47,.67), width=range(.36,.51)
      const tilt=range(-.16,.16)
      part('taper',col,x,h-.19,z,width,.52,.32,-.13,0,tilt,g)
      dot(col,x,h,z,width+.054,.167,.32,-.13,0,tilt,g)
      const head=x+tilt*.1
      if(z>-7.3){
        ball(skin,head,h+.17,z+.031,.205,.263,.221,0,0,0,g)
        part('cap',hair,head,h+.198,z+.016,.228,.236,.263,-.31,0,0,g)
        for(let k of [-1,1])box(0x38282a,head+.039*k,h+.169,z+.13,.031,.014,.013,0,0,0,g)
        box(0x784539,head,h+.112,z+.126,.047,.014,.011,0,0,0,g)
      }else{
        dot(skin,head,h+.17,z+.031,.2,.285,.22,0,0,0,g)
        dot(hair,head,h+.235,z,.227,.208,.245,0,0,0,g)
      }
      if(rnd()<.17)dot(col,x,h+.263,z+.072,.25,.085,.34,0,0,0,g)
      const armsUp=rnd()<.16
      if(sideFacing!==0){
        // Knees and shin guards facing the court from the side bleachers.
        for(let s of [-1,1]){
          box(0x141d29,x+s*.097,y+.175,z+.113,.145,.17,.31,0,0,0,g)
          box(0x1c2836,x+s*.097,y+.068,z+.215,.129,.193,.112,0,0,0,g)
        }
      }
      if(armsUp){
        for(let s of [-1,1]){
          stem(col,.108,[x+s*.18,h,z],[x+s*.32,h+.18,z+.024],g)
          stem(skin,.08,[x+s*.32,h+.18,z+.024],[x+s*.36,h+.386,z+.12],g)
        }
        if(rnd()<.5)box(pick([0x36b1a7,0xf8b456]),x,h+.389,z+.12,.87,.112,.062,0,0,tilt,g)
      } else if(rnd()<.37){
        for(let s of [-1,1])stem(skin,.088,[x+s*.169,h-.143,z+.127],[x+s*.041,h+.04,z+.227],g)
      } else {
        for(let s of [-1,1])box(col,x+s*width*.47,h-.088,z+.044,.112,.24,.146,-.18,0,s*.25,g)
        for(let s of [-1,1])box(skin,x+s*width*.431,h-.236,z+.129,.075,.167,.087,-.77,0,-s*.26,g)
      }
      if(!sideFacing){
        box(0x131c2f,x,y+.123,z+.074,width,.243,.404,0,0,0,g)
      }
      seating=null
    }
    for(let row=0;row<8;row++){
      const y=.23+row*.4,z=-6.49-row*.79
      box(0x0a1727,0,y-.19,z,40,.39,.84,0,0,0,2)
      for(let i=-28;i<=28;i++){
        let x=.586*i+(row%2)*.12
        if(Math.abs(Math.abs(x)-6)<.54||Math.abs(Math.abs(x)-12)<.47)continue
        if(rnd()>.93)continue
        fan(x+range(-.04,.04),y,z+range(-.08,.08),i<0)
      }
    }
    for(let s of [-1,1]){
      for(let row=0;row<5;row++){
        const x=s*(9.76+row*.77),y=.26+row*.44
        box(0x0a1727,x,y-.22,-1.16,.83,.46,10.4,0,0,0,2)
        for(let i=0;i<17;i++)fan(x+range(-.07,.07),y,-5.44+i*.54,s<0,s)
      }
      box(0x0b1b27,s*16.05,1.1,-.55,5.5,2.2,10.52,0,0,0,2)
      for(let k=0;k<5;k++) {
        box(0x152a3b,s*(9.72+k*.77),.172+k*.44,3.88,.85,.47,.127,0,0,0,2)
        stem(0x415c70,.05,[s*(9.72+k*.77),.334+k*.44,3.88],[s*(9.72+k*.77),.852+k*.44,3.88],2)
      }
      stem(0x415c70,.05,[s*9,.462,3.88],[s*13.52,3.079,3.88],2)
      for(let i=0;i<3;i++){
        const x=s*(6+i*6)
        for(let row=0;row<8;row++){
          box(0x455965,x,.21+.4*row,-6.25-.79*row,.86,.048,.38,0,0,0,2)
          box(0x8fc8dc,x,.21+.4*row,-6.05-.79*row,.57,.036,.036,0,0,0,1)
        }
        for(let dx of [-.36,.36])stem(0x3a5764,.048,[x+dx,.8,-5.8],[x+dx,3.71,-11.54],2)
      }
    }
    box(0x050e1a,0,5.88,-13.15,44,5.1,1,0,0,0,2)
    for(let row=0;row<3;row++)box(row===1?0x006c77:0x124556,0,4.92+row*.22,-12.48,44,.15,.1,0,0,0,1)
    // Two supporters' flags bending along the free edge.
    for(let side of [-1,1]){
      const x=side*4.7,y=1.16,z=-6.63
      stem(0xabc9ca,.023,[x,y,z],[x+.14*side,y+1.20,z],2)
      const silk=canvas(256,128)
      silk.fillStyle=side<0?'#0e8379':'#dead3f';silk.fillRect(0,0,256,128)
      silk.fillStyle=side<0?'#d0e2dd':'#19305a';silk.fillRect(0,84,256,25)
      silk.fillRect(0,114,256,5)
      emblem(silk,side<0?192:64,43,31,silk.fillStyle)
      const flag=plane(texture(silk),x+side*.63,y+.963,z,.975,.524)
      flag.geometry.dispose()
      flag.geometry=new T.PlaneGeometry(.975,.524,12,1)
      flag.material.side=T.DoubleSide
      actors.push({flag,phase:side})
    }
    const sparks=canvas(64,64)
    const flare=sparks.createRadialGradient(32,32,0,32,32,32)
    ;[[0,'#edfffb'],[.07,'#b4f7ff'],[.2,'#91edffe6'],[.43,'#82ccff70'],[1,'#469bff00']].forEach(([p,col])=>flare.addColorStop(p,col))
    sparks.fillStyle=flare;sparks.fillRect(0,0,64,64)
    const lightMap=texture(sparks)
    for(let i=0;i<10;i++){
      const light=new T.Sprite(new T.SpriteMaterial({map:lightMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}))
      light.visible=false
      light.position.set(range(-11,11),range(1.36,2.05),range(-7.94,-6.09))
      scene.add(light)
      actors.push({light,phase:rnd()*90,period:range(2.5,5)})
    }
    for(let s of [-1,1]){
      for(let x of [2.6,9.6,15.9]){
        box(0x20364a,s*x,6,-12.12,3.1,.96,.16,0,0,0,2)
        for(let j=0;j<10;j++)for(let k=0;k<3;k++){
          const sx=s*x-1.32+j*.295
          box(0xefffff,sx,5.72+k*.287,-12,.228,.228,.074,0,0,0,1)
        }
        const light=new T.Sprite(new T.SpriteMaterial({map:lightMap,blending:T.AdditiveBlending,depthWrite:false,opacity:.46}))
        light.scale.set(8.1,3.4,1);light.position.set(s*x,6,-11.92);scene.add(light)
      }
    }
  }
  function banquet(){
    concrete()
    const seats=[0x971910,0xba2920,0x9c221e,0xca3020],skin=[0xcd926d,0xeea877,0xc4875c,0xe7ab83,0xd89d78]
    function stool(x,z,a){
      const red=pick(seats)
      part('disc',red,x,.41,z,.332,.073,.332)
      for(let j=0;j<4;j++){
        const b=a+j*pi/2
        stem(red,.059,[x+.122*cos(b),.42,z+.122*sin(b)],[x+.192*cos(b),.01,z+.192*sin(b)])
      }
      halo(c,x,z,.52,.36,'#241511aa')
    }
    function guest(x,z,a){
      const cloth=pick([0x356773,0x733339,0x33343a,0xead9be,0x3b485f,0x546159,0xe3d7ca,0xc37144,0xb06875,0x566a7a,0x99504c])
      const hair=pick([0x191517,0x241913,0x1c1b1c,0x1b1616,0x5a5048,0x140e0d])
      const derm=pick(skin),shoes=pick([0x3e3024,0x181318,0x271c1b]),pants=pick([0x182435,0x463e38,0x262927,0x31303a])
      const h=range(.85,1.025)
      const pos=(s,y,f)=>[x+s*cos(a)+f*sin(a),y,z+f*cos(a)-s*sin(a)]
      const turn=a+range(-.72,.72)
      part('taper',cloth,...pos(0,h*.5+.17,.016),.407,h-.32,.296,.127,a)
      ball(cloth,...pos(0,h-.049,.043),.446,.195,.286,.185,a)
      const trim=cloth===0xe3d7ca||cloth===0xead9be?0xfff3e2:cloth
      part('rim',trim,...pos(0,h+.022,.066),.177,.067,.159,.12,a)
      for(let k of [-1,1])box(trim,...pos(.048*k,h-.007,.142),.068,.079,.034,.12,a,k*.48)
      rod(derm,...pos(0,h+.06,.067),.116,.18,.116)
      const [hx,,hz]=pos(0,h+.18,.092)
      guestHead={parts:[],origin:V(hx,h+.072,hz),turn,phase:x*3+z}
      guests.push(guestHead)
      ball(derm,...pos(0,h+.18,.092),.211,.251,.226,.13,turn)
      part('cap',hair,...pos(0,h+.193,.075),.235,.267,.259,-.31,turn)
      dot(derm,...pos(.1,h+.166,.072),.052,.069,.045)
      dot(derm,...pos(-.1,h+.166,.072),.052,.069,.045)
      const face=(s,y,f)=>[hx+s*cos(turn)+f*sin(turn),h+y,hz+f*cos(turn)-s*sin(turn)]
      dot(derm,...face(0,.157,.106),.038,.047,.04,0,turn)
      for(let k of [-1,1])box(0x41291e,...face(k*.038,.178,.104),.031,.013,.013,0,turn)
      box(0x985a45,...face(0,.121,.097),.052,.011,.008,0,turn)
      if(rnd()<.45)ball(hair,...pos(0,h+.128,-.015),.233,.25,.174,.2,turn)
      if(rnd()<.23)dot(hair,...pos(0,h+.277,-.045),.145,.14,.124)
      guestHead=null
      for(let s of [-1,1]){
        stem(pants,.155,pos(.109*s,.475,0),pos(.123*s,.47,.403))
        stem(pants,.125,pos(.123*s,.47,.403),pos(.128*s,.085,.337))
        dot(shoes,...pos(.127*s,.063,.412),.119,.12,.265,0,a)
        stem(cloth,.119,pos(.18*s,h-.034,.045),pos(.235*s,.79,.211))
        const hand=s>0&&rnd()<.17?1.012:.825
        stem(derm,.079,pos(.235*s,.79,.211),pos(.119*s,hand,.393))
        dot(derm,...pos(.119*s,hand,.398),.099,.094,.105)
        if(s>0){
          for(let j=0;j<2;j++)stem(0x915d35,.008,pos(.084*s,hand+.051,.341),pos(.132*s+j*.024,hand-.032,.55))
        }
      }
    }
    function table(x,z,n){
      const cloth=pick([0xde525d,0xd05a53,0xe27e77,0xd8505b,0xd76667])
      part('disc',cloth,x,.694,z,1.91,.127,1.91)
      for(let i=0;i<23;i++){
        let a=i*tau/23
        part('small',cloth,x+.896*sin(a),.648,z+.896*cos(a),.326,.187,.113,0,a)
      }
      part('disc',0xe5cbc0,x,.771,z,1.098,.024,1.098)
      for(let side of [-1,1]){
        stem(0x38332e,.05,[x-.56,.013,z+side*.32],[x+.54,.68,z+side*.32])
        stem(0x38332e,.05,[x+.56,.013,z+side*.32],[x-.54,.68,z+side*.32])
      }
      halo(c,x,z,1.87,1.87,'#130e0bd1')
      for(let i=0;i<6;i++){
        const a=tau*i/6
        const xx=x+.346*cos(a),zz=z+.346*sin(a)
        part('rim',0xebe3d2,xx,.809,zz,.293,.036,.293)
        dot(pick([0x8a4722,0x8c9b46,0xab6c3e,0x642a1c,0xd58339]),xx,.831,zz,.239,.067,.194,0,a)
      }
      part('rim',0xfff4e9,x,.85,z,.347,.13,.347)
      part('tube',0x906041,x,.915,z,.313,.01,.313)
      for(let i=0;i<9;i++){
        const a=i*tau/9+n*.44
        const u=sin(a),v=cos(a)
        if(i!==4||rnd()>.53){
          stool(x+1.2*u,z+1.2*v,a)
          if(rnd()>.19&&i!==1)guest(x+1.2*u,z+1.2*v,a+pi+range(-.22,.22))
        }
        const xx=x+.78*u,zz=z+.78*v
        part('rim',0xecd9ca,xx,.777,zz,.186,.028,.186)
        part('rim',0xfff2e2,xx,.82,zz,.117,.067,.117)
        rod(0xe6bf91,xx+.141*v,.81,zz-.141*u,.063,.098,.063)
        if(i%3===0){
          const color=pick([0x144226,0xb24922,0x3c2c14,0x704118])
          const xx=x+.638*u,zz=z+.638*v
          rod(color,xx,.881,zz,.086,.256,.086)
          rod(color,xx,1.023,zz,.043,.085,.043)
          rod(pick([0xc52a1a,0xe3c890]),xx,.87,zz,.088,.097,.088)
        }
      }
    }
    for(let s of [-1,1]){
      table(4.88*s,-6.13,0);table(s*8.86,-6.57,1)
      table(s*9.07,-2.76,3);table(s*9.45,1.35,2)
    }
    table(0,-6.36,4)
    // Flower pots, planters and broad leaves along the shop fronts.
    function plant(x,z,size){
      halo(c,x,z,size*.51,size*.45,'#26231ddb')
      part('rim',0x98432c,x,.18*size,z,.422*size,.36*size,.422*size)
      rod(0xb8623b,x,.34*size,z,.45*size,.095*size,.45*size)
      for(let i=0;i<16;i++){
        let a=rnd()*tau,d=range(.08,.31)*size
        dot(pick([0x5b7026,0x305531,0x637a27,0x274930,0x4b7b42]),x+d*sin(a),range(.51,.81)*size,z+d*cos(a),.13*size,range(.53,.91)*size,.072*size,range(.25,1.35),a)
      }
    }
    for(const s of [-1,1]){
      plant(s*7.61,-4.92,1.25);plant(s*7.95,-4.44,.81)
      plant(s*2.82,-7.01,1.27);plant(s*2.34,-6.89,.94)
      plant(s*8.38,-.81,1.11);plant(s*8.46,3.06,1.36)
    }
    function board(txt,w,h,ink,bg,frame){
      const label=canvas(512,Math.floor(512*h/w))
      const hh=label.canvas.height
      label.fillStyle=bg;label.fillRect(0,0,512,hh)
      label.lineWidth=7;label.strokeStyle=frame;label.strokeRect(8,8,496,hh-16)
      if(w>=h)print(label,txt,256,hh*.54,hh*.67,ink,456)
      else [...txt].forEach((s,i)=>print(label,s,256,hh*(i+.5)/txt.length,Math.min(410,hh/txt.length*.82),ink,415))
      return texture(label)
    }
    // Draw the double-happiness ligature even on systems without a CJK font.
    const joyPaper=canvas(512,512)
    joyPaper.fillStyle='#ab1610';joyPaper.fillRect(0,0,512,512)
    joyPaper.fillStyle='#e5a949';disk(joyPaper,256,256,247)
    joyPaper.lineWidth=5;joyPaper.strokeStyle='#8b1717';arc(joyPaper,256,256,229)
    joyPaper.translate(66.56,66.56);joyPaper.scale(.74,.74)
    joyPaper.lineWidth=24;joyPaper.strokeStyle='#86150c'
    for(let x of [151,361]){
      line(joyPaper,x,57,x,141)
      line(joyPaper,x-102,90,x+102,90)
      line(joyPaper,x-86,141,x+86,141)
      joyPaper.strokeRect(x-70,191,140,55)
      for(let k of [-1,1])line(joyPaper,x+k*47,255,x+k*35,305)
      line(joyPaper,x-105,305,x+105,305)
      joyPaper.strokeRect(x-74,360,148,75)
    }
    const joy=texture(joyPaper)
    box(0x68463a,0,4.02,-8.88,6.57,8.04,.44,0,0,0,2)
    const curtain=canvas(512,256)
    for(let i=0;i<512;i++){
      const n=sin(i*.42)*7+sin(i*.135)*12+rnd()*7
      curtain.fillStyle='rgb('+Math.floor(133+n)+',19,24)';curtain.fillRect(i,0,1,256)
    }
    plane(texture(curtain),0,1.92,-8.33,6.05,3.84)
    const badge=plane(joy,0,1.98,-8.29,1.48,1.48)
    badge.geometry.dispose()
    badge.geometry=new T.CircleGeometry(.74,48)
    for(let j of [-1,1]){
      plane(board(j<0?'百年好合':'永結同心',1,4,'#f4b95e','#951815','#d6924a'),j*1.91,1.74,-8.28,.42,1.704)
      for(let i=0;i<38;i++){
        let a=i*.07
        dot(pick([0xffcb82,0xedc1a2,0xbe2931,0xde565f,0xefcece]),j*(3-i*.083),2.982-.257*sin(a),-8.24,.18,.18,.16)
      }
    }
    const metal=0x3d463e
    function house(x,name,bg,txt){
      box(0x9d9a81,x,3.7,-9.03,5.85,7.4,.61,0,0,0,2)
      box(0x848b83,x,1.66,-8.69,5.42,3.31,.111,0,0,0,2)
      for(let i=0;i<33;i++)box(0x566462,x,.084+i*.088,-8.62,5.26,.023,.05,0,0,0,2)
      for(let s of [-1,1]){
        box(0x918d74,x+s*2.707,1.71,-8.39,.365,3.42,.48)
        box(0x647772,x+s*2.707,.64,-8.36,.379,1.28,.53)
        box(0x2e3b3e,x+1.17*s,4.85,-8.71,1.91,1.82,.11,0,0,0,2)
        box(metal,x+1.17*s,4.14,-8.47,2.15,.103,.55,0,0,0,2)
        for(let i=0;i<12;i++)box(0x888b81,x+1.17*s-.91+.164*i,4.87,-8.47,.019,1.66,.02,0,0,0,2)
        for(let i=0;i<3;i++)box(0xbdbfb8,x+1.17*s,4.45+i*.67,-8.47,2.05,.025,.02,0,0,0,2)
      }
      box(0x625e4a,x,3.42,-8.32,5.86,.866,.82)
      plane(board(name,5.72,.767,txt,bg,txt),x,3.42,-7.893,5.72,.767)
    }
    for(let s of [-1,1]){
      house(s*5.962,s<0?'金   福   茶   行':'新   華   布   莊',s<0?'#034c42':'#7a2d22','#f6dfa7')
      house(s*11.782,s<0?'裕  泰  雜  貨  店':'美   都   照   相   館','#deb78f','#471e11')
      box(0x5b5b4f,s*7.781,2.87,-7.849,3.67,.097,1.32,.185)
      for(let j=0;j<17;j++){
        const xx=s*(6.103+j*.216)
        const color=[0xb44935,0xd9bea4,0x486780,0xd9bea4][j%4]
        box(color,xx,2.93,-7.84,.217,.028,1.36,.187)
        box(color,xx,2.706,-7.156,.217,.22,.057)
      }
    }
    // Narrow residential flanks visible from the wider broadcast angles.
    for(let s of [-1,1]){
      box(0x344334,s*12.12,3.55,-2.26,.62,7.1,15.24,0,0,0,2)
      box(0x94836b,s*11.545,4.33,-2.26,.56,.126,15.24,0,0,0,2)
      box(0x55807a,s*11.773,.59,-2.26,.083,1.18,15.24,0,0,0,2)
      for(let z=-7.95;z<=4.73;z+=2.62){
        box(0xc3a77d,s*11.74,2.16,z,.25,4.32,.29,0,0,0,2)
        box(0x273739,s*11.67,1.93,z+1.27,.09,1.67,1.98,0,0,0,2)
        box(0x767667,s*11.43,1.056,z+1.27,.62,.081,2.18,0,0,0,2)
        for(let k=0;k<14;k++)box(0x808370,s*11.41,1.89,z+.328+k*.145,.03,1.63,.03,0,0,0,2)
        for(let y=0;y<3;y++)box(0x817f77,s*11.41,1.11+y*.76,z+1.28,.036,.045,2,0,0,0,2)
        box(0x7e6252,s*11.23,3.21,z+1.27,1.33,.084,2.71,0,0,-s*.13,2)
      }
      box(0x5a4c42,s*10.61,1.88,-1.68,.153,3.76,.153,0,0,0,2)
      for(let z of [-4.43,-.17,3.57]){
        const x=s*10.943
        // Stacks of beverage crates beside the caterer's entrance.
        for(let row=0;row<2;row++){
          const col=s>0?0x977a32:0x255448,y=.158+row*.316
          box(col,x,y,z,.53,.309,.387)
          box(0x292823,x-.215*s,y+.048,z,.13,.06,.149)
          box(0x292823,x,y+.048,z+.146,.194,.059,.124)
          for(let k=0;k<5;k++)box(col,x-.216+k*.108,y,z+.196,.024,.296,.023)
          box(col,x,y+.127,z,.571,.041,.423)
        }
      }
      plant(s*10.952,-3.54,1.562);plant(s*10.73,.81,1.21)
    }
    // Paper lanterns: pleated silk, brass ribs and small tassels.
    function lantern(x,y,z,s){
      part('round',0xe43614,x,y,z,s,.976*s,s)
      for(let j=-3;j<=3;j++){
        let w=s*1.018*Math.sqrt(1-j*j*.068)
        rod(0xb0200d,x,y+s*.127*j,z,w,.016*s,w)
      }
      for(let j of [-1,1]){
        rod(0xe4a846,x,y+j*.437*s,z,.425*s,.067*s,.425*s)
        rod(0x792515,x,y+j*.495*s,z,.315*s,.061*s,.315*s)
      }
      rod(0xa22a19,x,y-.715*s,z,.105*s,.43*s,.105*s)
      rod(0xfbc051,x,y-.642*s,z,.116*s,.057*s,.116*s)
    }
    for(let j of [-1,1]){
      rod(metal,2.67*j,1.525,-6.85,.065,3.05,.065)
      rod(metal,7.405*j,1.59,-5.805,.065,3.18,.065)
      stem(0x1b2a1f,.025,[j*2.67,3.03,-6.85],[j*7.41,3.18,-5.8])
      stem(0x1b2a1f,.025,[j*7.41,3.18,-5.8],[j*11.5,3.32,-5.13])
      for(let k=0;k<6;k++){
        let x=j*(2.66+1.48*k),z=-6.85+k*.31,y=2.51+.084*k
        stem(metal,.011,[x,y,z],[x,3.04+k*.053,z])
        lantern(x,y,z,.497+.024*k)
      }
    }
  }
  if(stadium)stadiumSet()
  else banquet()
  plane(texture(c),0,0,0,25.6,19.2,-pi/2)
  box(stadium?0x12344d:0x8e877c,0,-.09,0,70,.14,55,0,0,0,2)
  flush()
  const gesture=new T.Matrix4(),angle=new T.Euler(),temp=V(0,0,0),dirty=new Set()
  // A shared, slow cadence lets guests look up from their plates without
  // paying for an independent skeleton or draw call per face.
  function conversation(t){
    const tick=Math.floor(t*12)
    if(tick===guestTick)return
    guestTick=tick
    for(const {parts,origin,turn,phase} of guests){
      const lean=.24*Math.max(0,sin(t*1.31+phase))+.046*sin(t*4+phase)
      const yaw=.31*sin(.91*t+phase)+.11*sin(1.8*t+phase*3)
      gesture.makeRotationFromEuler(angle.set(lean*cos(turn),yaw,-lean*sin(turn),'YXZ'))
      temp.copy(origin).applyMatrix4(gesture).negate().add(origin)
      gesture.setPosition(temp)
      for(const {batch,index,rest} of parts){
        batch.mesh.setMatrixAt(index,matrix.multiplyMatrices(gesture,rest))
        dirty.add(batch.mesh)
      }
    }
    for(const mesh of dirty)mesh.instanceMatrix.needsUpdate=true
  }
  return {
    update(timeSeconds,cheerAmount=0) {
      if(!stadium)conversation(timeSeconds)
      for(let a of actors){
        const {mesh,light,phase}=a
        if(mesh){
          mesh.position.y=.013*sin(3*timeSeconds+phase)+cheerAmount*.095*(1+sin(timeSeconds*8+phase))
          mesh.position.x=.022*sin(timeSeconds*1.75+phase)
        } else if(a.flag){
          const v=a.flag.geometry.attributes.position
          for(let i=0;i<v.count;i++){
            const u=.5+phase*v.getX(i)/.975
            const f=timeSeconds*4.3-5.3*u+phase
            v.setZ(i,u*.145*sin(f))
            v.setY(i,(i<13?.262:-.262)+u*(.114*sin(f+.75)-.04))
          }
          v.needsUpdate=true
        } else if(light){
          const f=(timeSeconds+phase)%a.period
          light.visible=f<.139
          if(!light.visible)continue
          light.material.opacity=Math.max(0,1-7.2*f)*(.54+cheerAmount*.45)
          light.scale.setScalar(.54+.74*cheerAmount)
        }
      }
    }
  }
}
})()
