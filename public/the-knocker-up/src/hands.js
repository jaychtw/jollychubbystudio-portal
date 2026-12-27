// Camera-space props, dimensioned in millimetres. Both grips are built around
// the implement's centre line. The jacket follows the moving wrist socket.
function createHands(renderer, envMap, alley) {
  const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(53,1,18,5500);
  const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const X = V(1), Y = V(0,1), Z = V(0,0,1), pi = Math.PI, tau=pi*2;
  const {sin, cos, sqrt, max, min, exp, abs} = Math;
  const clamp=x=>min(1,max(0,x)), lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>(t=clamp(t), t*t*(3-2*t));
  let seed=67531;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const group=p=>{const g=new T.Group();p.add(g);return g};
  if(envMap)scene.environment=envMap;
  const fill = new T.HemisphereLight(0xffefde,0x817276,1.15);
  const key = new T.DirectionalLight(0xffdfaf,2.1);
  const rim = new T.DirectionalLight(0xd1ebff,1.5);
  const bounce = new T.DirectionalLight(0xffbe78,0.55);
  key.position.set(-.65,1,.45); rim.position.set(.5,.65,-1); bounce.position.set(1,-.1,.5);
  scene.add(fill,key,rim,bounce);
  const lampRay=V(), worldSun=V();
  function followLight(daylight){
    if(!alley?.lamps||!alley.camera)return;
    // A weighted warm source tracks the lamps in eye space. Broken lamps
    // stop contributing at the same time as the pools of light in the street.
    const eye=alley.camera.matrixWorldInverse;
    let power=0;
    bounce.position.set(.33,-.05,.18);
    for(const lamp of alley.lamps){
      if(lamp.gone||!lamp.light.intensity)continue;
      lampRay.copy(lamp.pos).applyMatrix4(eye);
      lampRay.y+=.2;lampRay.z+=.65;
      const r2=lampRay.lengthSq();
      const part=.53*lamp.light.intensity*max(0,1-r2/52)**2/(r2+2.7);
      power+=part;
      bounce.position.addScaledVector(lampRay.normalize(),part);
    }
    bounce.intensity=.39+power;
    key.position.set(-.65,1,.45).addScaledVector(
      worldSun.set(6,10,-7).transformDirection(eye),daylight*.76);
  }

  // The weave, grain, nicks and patina tile in object coordinates. Plate
  // polish is confined to raised faces and turned edges.
  function texture(kind){
    const c=document.createElement('canvas'); c.width=c.height=256;
    const pen=c.getContext('2d'), data=pen.createImageData(256,256), d=data.data;
    const lengths=Array.from({length:256},()=>rand());
    for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i+=4){
      let a=230, b=0;
      const t=x*tau/256, u=y*tau/256;
      if(kind==='tweed'){
        let slope=(x&16)?-1:1;
        const thread=cos((x+slope*y)*pi*.5);
        a=155+thread*50+cos(y*pi)*33+sin(x*pi*.5)*25+rand()*69;
        b=(x&32)?8:-9;
        if(x%64===2||y%64===1){a-=36;b+=25}
        if(x%64===37||y%64===32){a+=34;b-=11}
      }else if(kind==='knit'){
        const stitch=x%12<6?1:-1;
        a=175+cos(t*32)*32+cos(t*21+u*32*stitch)*20+rand()*35;
      }else if(kind==='cane'){
        a=173+sin(t*4+sin(u)*.32)*26+sin(t*15+sin(u*2)*.44)*14
          +sin(t*57+sin(u))*14+lengths[x]*39+rand()*18;
        b=9+sin(t*5)*5;
      }else if(kind==='leather'){
        a=196+rand()*40+sin(t*13+sin(u*2))*8+sin(t*4+cos(u*3))*7;
      }else if(kind==='brass'){
        a=236+rand()*12+sin(t*4+sin(u*3))*6+cos(t*7+sin(u*4))*5;
        if(rand()<.017)a*=.56;
      }
      d[i]=a+b; d[i+1]=a; d[i+2]=a-b; d[i+3]=255;
    }
    pen.putImageData(data,0,0);
    if(kind==='brass'||kind==='cane'||kind==='leather'){
      const h=kind==='brass';
      for(let j=0;j<(h?230:140);j++){
        pen.strokeStyle=rand()<.5?'rgba(53,31,9,.24)':'rgba(255,245,199,.36)';
        const x=rand()*256,y=rand()*256;
        pen.lineWidth=.35+rand()*.75;
        pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+(h?rand()*14:rand()*2-1),y+rand()*(h?5:24));pen.stroke();
      }
    }
    const tex=new T.CanvasTexture(c);
    tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.anisotropy=2;
    return tex;
  }
  const caneTex=texture('cane'), woolTex=texture('tweed'), knitTex=texture('knit'),
        metalTex=texture('brass'),hideTex=texture('leather');
  function material(color, roughness, metalness=0, map=null, bumpScale=0){
    const mat=new T.MeshStandardMaterial({color,roughness,metalness,map,vertexColors:true,
      ...(bumpScale?{bumpMap:map,bumpScale}:{}),envMapIntensity:.82});
    // A fine sepia edge, strongest on silhouettes. Keep it tied to the
    // original surface normal so threads do not acquire noisy outlines.
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'float edge = dot(nonPerturbedNormal, geometryViewDir);\n'+
        'outgoingLight *= mix(vec3(.075,.049,.037),vec3(1.),smoothstep(.06,.46,edge));\n'+
        '#include <opaque_fragment>');
    };
    return mat;
  }
  const brass=material(0xe5a953,.32,.73,metalTex,.14),
        gold=material(0xffd877,.23,.8,metalTex,.09),
        aged=material(0xa7682c,.43,.62,metalTex,.14),
        bronze=material(0x714324,.49,.53,metalTex),
        steel=material(0x37363b,.35,.72,metalTex),
        dark=material(0x251913,.69,.06),
        cane=material(0xb4894c,.46,.055,caneTex,.62),
        node=material(0x996337,.60,0,caneTex),
        wood=material(0x7f3f21,.45,.02,caneTex,.22),
        skin=material(0xdd9274,.59),
        nail=material(0xe2a489,.47),
        crease=material(0xb2644c,.68),
        glove=material(0x493729,.88,0,knitTex,.65),
        rib=material(0x85694b,.87,0,knitTex,.55),
        tweed=material(0x77614c,.89,0,woolTex,.94),
        leather=material(0x653720,.64,.02,hideTex,.46),
        welt=material(0x9f6440,.57,0,hideTex),
        flax=material(0xd2ae72,.77),
        hair=material(0x644333,.77);

  // Build static parts into one indexed mesh per material per articulation.
  function batch(host){
    const layers=new Map();
    function layer(mat){
      if(!layers.has(mat))layers.set(mat,{position:[],uv:[],color:[],index:[],seams:[]});
      return layers.get(mat);
    }
    // stations [x, y, z, radius along reference, cross radius, local shade].
    // The first meridian is projected onto the normal plane of the path.
    function sweep(mat,s,ref=Y,N=16,u=1,v=1,sub=1,shadeFn=null){
      const b=layer(mat), start=b.position.length/3;
      const path=s.map(p=>V(...p));
      const curve=new T.CatmullRomCurve3(path,false,'centripetal');
      const count=(s.length-1)*sub;
      const normal=V(),cross=V(),p=V();
      let length=0; for(let i=1;i<path.length;i++)length+=path[i].distanceTo(path[i-1]);
      let covered=0, last=path[0];
      for(let j=0;j<=count;j++){
        const t=j/count, w=j/sub, k=min(s.length-2,Math.floor(w)), q=w-k;
        const a=s[k], d=s[k+1];
        const r1=lerp(a[3],d[3],q),r2=lerp(a[4]??a[3],d[4]??d[3],q);
        const shade=lerp(a[5]??1,d[5]??1,q);
        const pos=curve.getPoint(t), tangent=curve.getTangent(t);
        covered+=pos.distanceTo(last); last=pos;
        normal.copy(ref).addScaledVector(tangent,-ref.dot(tangent)).normalize();
        cross.crossVectors(tangent,normal);
        const row=start+j*(N+1);
        b.seams.push(row,row+N);
        for(let n=0;n<=N;n++){
          const phi=tau*n/N;
          p.copy(pos).addScaledVector(normal,r1*cos(phi)).addScaledVector(cross,r2*sin(phi));
          b.position.push(p.x,p.y,p.z);
          b.uv.push(n/N*u,covered/length*v);
          const l=shade*(shadeFn?shadeFn(t,phi,p):1);
          b.color.push(l,l,l);
          if(j>0&&n<N){
            const ix=row+n;
            b.index.push(ix-N-1,ix-N,ix, ix,ix-N,ix+1);
          }
        }
      }
    }
    function turn(mat,profile,x=0,z=0,n=22,u=1,v=1,y=0){
      sweep(mat, profile.map(([h,r,c])=>[x,h+y,z,r,r,c]), X,n,u,v);
    }
    function barrel(mat,profile,y=0,x=0,n=22,u=1,v=1){
      sweep(mat,profile.map(([h,r,c])=>[x,y,-h,r,r,c]),Y,n,u,v);
    }
    function bead(mat,x,y,z,rx,ry=rx,rz=rx,c=1,segments=16){
      const size=max(rx,ry,rz), lat=size<3?4:size<11?7:10;
      if(size<11)segments=min(segments,size<3?6:12);
      const s=[];for(let i=0;i<=lat;i++){
        const a=i*pi/lat;s.push([x,y-ry*cos(a),z,rx*max(.001,sin(a)),rz*max(.001,sin(a)),c]);
      }
      sweep(mat,s,X,segments);
    }
    function cord(mat,points,r=1,ref=Y,n=7,sub=2){
      sweep(mat,points.map(p=>[...p.slice(0,3),p[3]??r]),ref,n,1,1,sub);
    }
    // A nail is a shallow plate on the last joint. Sample its arc in the
    // same frame as the finger to keep the edges flush around the pad.
    function plate(stations,ref,start,end,angle,width){
      const b=layer(nail), base=b.position.length/3, cols=10;
      const curve=new T.CatmullRomCurve3(stations.map(p=>V(...p)));
      const meridian=V(),cross=V(),p=V();
      const outline=[[0,.34],[.06,.72],[.19,.94],[.42,1],[.72,.97],
        [.88,.91],[.95,.79],[1,.36]];
      for(const [j,[t,w]] of outline.entries()){
        const u=lerp(start,end,t), k=Math.floor(u), h=u-k;
        const a=stations[k],d=stations[k+1], f=u/(stations.length-1);
        const pos=curve.getPoint(f), tangent=curve.getTangent(f);
        meridian.copy(ref).addScaledVector(tangent,-ref.dot(tangent)).normalize();
        cross.crossVectors(tangent,meridian);
        const wide=lerp(a[3],d[3],h), deep=lerp(a[4],d[4],h);
        for(let i=0;i<=cols;i++){
          const x=2*i/cols-1;
          const phi=angle+x*Math.asin(min(.88,width*w/wide));
          const edge=max(abs(x)**5,abs(t*2-1)**7);
          const height=lerp(.55,-.3,edge), shade=1.02-.19*edge;
          p.copy(pos).addScaledVector(meridian,(wide+height)*cos(phi))
            .addScaledVector(cross,(deep+height)*sin(phi));
          b.position.push(p.x,p.y,p.z);
          b.uv.push(i/cols,t);
          b.color.push(shade,shade,shade);
          const ix=base+j*(cols+1)+i;
          if(i<cols&&j)b.index.push(ix-cols-1,ix-cols,ix,ix,ix-cols,ix+1);
        }
      }
    }
    function close(){
      for(const [mat,b] of layers){
        const g=new T.BufferGeometry();
        for(const attr of ['position','uv','color'])g.setAttribute(attr,new T.Float32BufferAttribute(b[attr],attr==='uv'?2:3));
        g.setIndex(b.index);g.computeVertexNormals();
        const A=g.attributes.normal, v=V(), w=V();
        for(let i=0;i<b.seams.length;i+=2){
          const a=b.seams[i], d=b.seams[i+1];
          v.fromBufferAttribute(A,a).add(w.fromBufferAttribute(A,d)).normalize();
          A.setXYZ(a,v.x,v.y,v.z);A.setXYZ(d,v.x,v.y,v.z);
        }
        host.add(new T.Mesh(g,mat));
      }
      layers.clear();
    }
    return {sweep,turn,barrel,bead,cord,plate,close};
  }

  const right=group(scene),left=group(scene);
  const stick=group(right),gun=group(left),sleeve=group(scene),sleeveL=group(scene);
  const rHand=group(right),lHand=group(left);
  lHand.scale.x=-1; sleeveL.scale.x=-1;
  function fist(holder,trigger){
    const {sweep,bead,cord,plate,close}=batch(holder);
    const skinAO=(t,a)=>.42+.58*(1-abs(cos(a))**3);
    // Ribbed fingerless glove, narrowed through the web of the thumb.
    sweep(glove,[
      [62,-57,1,30,27,.48],[46,-38,1,36,32,.8],[37,-18,0,38,30,.91],
      [34,2,-1,39,28],[32,24,-2,35,24],[31,38,-4,24,16,.9],[30,44,-4,.3,.4,.5]
    ],Z,24,1,.5,2);
    bead(glove,24,4,-21,31,39,18,.9);
    bead(glove,36,7,22,23,33,19,.95);
    sweep(leather,[[54,-42,1,30,31,.7],[48,-34,1,33,32],[44,-25,1,36,32,.9]],Z,20);
    for(let i=0;i<4;i++){
      if(trigger&&i===0){
        // The index finger extends through the trigger guard.
        const indexFinger=[[28,27,-16,11,12,.5],[22,30,-31,11,11,.82],[12,33,-43,10,10],
          [0,33,-46,10,10],[-9,33,-45,9,9,.72],[-17,32,-41,9,9],
          [-21,31,-36,8.8,8.6],[-22.5,30,-32,8.25,8.1],[-23,29.7,-29,7.2,7.1],
          [-23.31,29.5,-27,5.96,5.86],[-23.61,29.3,-25,3.3,3.3],[-23.73,29.22,-24.2,.1,.1]];
        sweep(skin,indexFinger,Y,18,1,1,3,skinAO);
        plate(indexFinger,Y,5.55,8.65,1.47,5.45);
        sweep(glove,[[30,27,-13,13.8,14],[21,30,-33,13,13],[17,31,-38,11,11,.57]],Y,16);
        continue;
      }
      if(trigger){
        // Each fingertip stops on the side of the rosewood, before the
        // backstrap. The little finger closes higher and short of the ring.
        const u=i-1;
        const [h,base,radius,rise,s,offset,curl,grip,press]=[
          [10,12,10.6,.2,.916,.25,2.1,0,1.5],
          [-10,10,10.15,1,.844,0,3.9,.95,1.62],
          [-28.6,7,9.05,2.3,.67,1.75,7,1.55,2.56]
        ][u];
        const finger=[
          [base,h+2,-24,12,12,.47],[1,h+3,-28,radius+1,radius,.76],
          [-12,h+2,-26,radius+.7,radius-.15,.92],
          [-21,h+1,-19,radius+.35,radius-.15,1],
          [-24.4,h,-13,radius+.15,radius-.35,.94],
          [-26.1,h-.65,-7,radius+.45,radius+.22,.98],
          [-26.45,h-.92,-4,radius+.46,radius+.12,.93],
          [-26.5,h-1.2,-.4,radius-.42,radius-.47,1],
          [-26,h-1.55,6*s,radius-.72,radius-1,.96],
          [-25.1,h-1.8,10*s,radius-.5,radius-.5,.94],
          [-24.105,h-1.8,13*s,radius-.33,radius-.28,.93],
          [-22.7,h-1.8,15.7*s,radius-1.12,radius-1.05,.99],
          [-20.3,h-1.9,19.7*s,radius-1.1,radius-1.4,1],
          [-17.3,h-2,22.5*s,radius-1.33,radius-1.68,.99],
          [-14,h-2.2,24.5*s,radius-1.8,radius-2.35,.94],
          [-11.6,h-2.15,25.7*s,radius-2.65,radius-3.6,.88],
          [-9.8,h-2,26.4*s,radius-4.75,radius-5.18,.81],
          [-8.6,h-1.85,26.8*s,3.4,3.1,.79],
          [-8,h-1.75,27*s,.16,.16,.77]
        ];
        for(const [j,p] of finger.entries()){
          const bend=smooth((j-6)/9);
          p[1]+=rise*bend;
          p[0]-=bend*curl;
          p[2]+=offset;
          // Compress the pads against the narrower shaft and flared heel.
          const inset=smooth((j-1)/4)*(grip+press*smooth((j-5)/8));
          const scale=1-inset/Math.hypot(p[0],p[2]);
          p[0]*=scale;
          p[2]*=scale;
        }
        const fold=(t,a)=>{
          const k=t*(finger.length-1)-.35*cos(a);
          const crease=exp(-((k-6.6)**2)*9)+exp(-((k-10.2)**2)*8)+.57*exp(-((k-9.47)**2)*10);
          return skinAO(t,a)*(1-.41*crease*max(0,sin(a))**3);
        };
        sweep(skin,finger,Y,20,1,1,3,fold);
        plate(finger,Y,12.05,15.58,1.27+u*.08,radius*.54);
        const cuff=finger.slice(0,5).map(([x,y,z],j)=>
          [x,y,z,radius+3.1,radius+3.28,j===4?.77:1]);
        const rimX=finger[4][0]+24.4;
        cuff.push([-25+rimX,h-.22,-11.7+offset,radius+2.85,radius+3.1,.85],
          [-25.4+rimX,h-.36,-11+offset,radius+1.93,radius+2.3,.68],
          [-25.6+rimX,h-.46,-10.6+offset,radius-.78,radius-.72,.4]);
        sweep(glove,cuff,Y,16,.38,.29,2);
        continue;
      }
      // Four independently sized fingers. Tip pads flatten against
      // the wrapped shaft. Darker underside values pick out contact.
      const h=33-i*21, r=[11.25,11.5,10.9,9.7][i], f=i===3?2:0;
      const points=[
        [22,h,-20,r+1,r+1,.5],[4,h+1,-29,r+1,r,.75],[-11,h+1,-27,r+.5,r,.9],
        [-22,h,-20,r+.5,r+1],[-28+f,h-1,-10,r-.5,r,.82],[-29+f,h-1,-7,r+.1,r,.76],
        [-29+f,h-1,-3,r+.5,r,1.02],[-28+f,h,6,r,r+.5],
        [-23+f,h,16,r-.65,r-.4,.9],[-21+f,h,18,r-.72,r-.62,.62],
        [-18+f,h,21,r+.2,r,1],[-9+f,h+1,26,r+.25,r-.35,1.08],
        [1+f,h+2,28,r-.8,r-1,.94],[6+f,h+2,28,r-2.5,r-2.4,.82],
        [9+f,h+2,28,r-5,r-5,.72],[10+f,h+2,28,.3,.3,.65]
      ];
      const lift=[2,1.35,.05,-1.1][i], reach=[-.5,1,.1,-2.75][i];
      for(const [k,p] of points.entries()){
        p[1]+=lift*smooth((k-7)/6);p[0]+=reach*smooth((k-8)/6);
      }
      sweep(skin,points,Y,16,1,1,2,skinAO);
      const gauntlet=points.slice(0,5).map((p,j)=>[...p.slice(0,3),r+3,r+3.25,j===4?.5:1]);
      sweep(glove,gauntlet,Y,12,.38,.29,1);
      for(const off of [-2,1.4]){
        const b=-23+f+off;
        cord(crease,[[b-1.4,h-5,24-f,.19],[b,h,26+off-f,.42],[b+.3,h+6,25+off-f,.17]],.5,X);
      }
      bead(nail,-2+f+reach,h+1+lift,37.2-(i===3?1.8:0),r*.63,r*.55,1.38,.98,14);
    }
    // Thumb crosses the stack, with a raised cuticle and separate nail.
    const thumb=trigger?
      [[42,2,19,15,14,.66],[32,20,29,15,14],[26,36,32,14,13],
       [23,43,30.5,13,12],[22.8,49,28,12.1,11.6,.91],[23.2,53,26,12.5,11.8],
       [24.8,60,22,11.5,10.9],[25.6,65,18,10.1,9.3],[25.7,69,14,7.2,7.1],
       [25.7,70.8,12.3,4.5,4.5],[25.7,71.6,11.5,.25,.25]]:
      [[43,7,19,16,16,.64],[34,22,32,15,14],[21,34,41,14,13],
       [13,38,43,13.5,11.5,.86],[9,39,43,13.8,11.6,.92],[1,41,41,13.5,12,1.05],
       [-9,42,39,12,11.8],[-16,42,37,10,10],[-20,42,35,6,6],[-21,42,34,.3,.3]];
    sweep(skin,thumb,trigger?X:Y,20,1,1,2);
    const gusset=thumb.slice(0,3).map(([x,y,z],i)=>[x,y,z,19-i,19-i,i===2?.7:1]);
    const neck=trigger?[24.5,38,32,13,13,.53]:[19,35,41,13,13,.5];
    sweep(glove,[...gusset,neck],trigger?X:Y,20,.5,.35,2);
    if(!trigger){
      // The worn welt along the reinforced thumb gusset.
      cord(glove,[[56,-18,33,1],[48,1,37,1.5],[43,14,42,1.6],[32,25,47,1.4],
        [24,36,52,.5]],1,X,6);
      for(let j=0;j<5;j++){
        const x=51-4.5*j,y=3+6*j,z=36+3.1*j;
        cord(rib,[[x,y,z],[x-2,y+3,z+1.3]],.7,X,5,1);
      }
    }
    if(trigger){
      plate(thumb,X,5.4,8.05,-1.25,6.9);
    }else{
      sweep(nail,[[-18,43,46.1,.4,.6],[-16,43,47.2,6,1.25],[-10,43,50,8,1.6],
        [-4,43,51.7,7,1.65],[-2,43,52.1,5,.85],[-1,43,52.4,.2,.15]],Y,14);
      cord(crease,[[8,45,53.4,.2],[11,39,54.35,.55],[11,33,52.6,.2]],.45,X);
    }
    close();
  }
  fist(rHand,false); fist(lHand,true);
  {
    const {turn,bead,cord,sweep,close}=batch(sleeve);
    turn(glove,[[-26,19,.42],[-18,28,.66],[-11,33],[-3,35],[9,37],[20,37,.69],[24,37,.42],[30,37]],0,0,24,1.4,.46);
    turn(rib,[[9,36,.5],[11,40],[15,41],[23,41],[25,40,.7],[36,40,.48]],0,0,28,1.6,.19);
    turn(tweed,[[23,38,.42],[24,45,.65],[28,48],[32,48,.87],[39,47,.8],
      [64,49],[78,51],[82,50,.67],[87,48,.72],[96,55],[106,57],[114,55,.74],
      [120,53,.65],[132,58],[156,61],[161,59,.71],[170,57,.58],[180,60],[195,64],[240,73],[350,76]],0,0,36,1.5,1.5);
    turn(leather,[[29,48,.66],[31,49],[35,49],[36,47,.6]]);
    // Hand-stitched leather tab, two raised shank buttons.
    sweep(leather,[[-48,33,0,1,12],[-48,37,0,3,13],[-50,65,0,3,14],[-50,76,0,3,10],[-50,82,0,2,.2]],X,15);
    for(const h of [44,66]){
      bead(bronze,-53,h,0,3,8,8);
      bead(brass,-55,h,0,2.8,6.8,6.8);
      bead(aged,-56,h,0,2.1,5.25,5.25);
      for(const d of [-2,2])bead(dark,-58,h,d,.95,1.25,1.25);
    }
    for(const z of [-10,10]){
      for(let i=0;i<7;i++){
        const y=38+i*5,x=-49-i*.32;
        cord(flax,[[x,y,z],[x-.35,y+2.6,z]],.56,Z,5,1);
      }
    }
    close();
    sleeveL.copy(sleeve);sleeveL.scale.x=-1;
  }

  const headH=2030, knob=group(stick), tuft=group(stick), rubberPads=group(knob);
  knob.position.y=headH;knob.rotation.set(.28,0,-.47);knob.scale.setScalar(1.14);
  tuft.position.set(0,headH-5,0);
  {
    const {turn,cord,close}=batch(stick);
    turn(cane,[[-236,17],[-136,18],[-57,18,.76],[-40,18,.5],[48,18,.44],[56,18,.82],
      [83,18],[110,18.2],[156,18.5],[240,18.4],[320,18.1],[430,18.8],[520,19.3],
      [580,19.5],[723,19.7],[950,20.3],[1075,20.85],[1420,22],[1550,22],[1740,22.1],[1910,22.6],[2010,22.6,.63]],0,0,28,1,5);
    turn(aged,[[-249,.1],[-248,14],[-244,18],[-241,19.4],[-232,19.4],[-225,19],[-222,17]]);
    turn(brass,[[-246,15],[-243,19],[-241,20],[-234,20],[-233,18.8]]);
    turn(dark,[[-250,.1],[-249.8,10],[-248,11],[-247,10]]);
    for(const h of [-135,149,491,907,1381,1812]){
      const r=18+max(h,0)*.0025;
      turn(node,[[-9,r-.35,.53],[-5,r+.9,.74],[-3,r+1.9],[-1,r+2.4,.83],[2,r+2,.88],
        [5,r+1,.8],[7,r,.54],[8,r-.3,.55]],0,0,28,1,.2,h);
      turn(cane,[[0,r+2,.5],[1.33,r+2.77],[3.85,r+2.27],[4.35,r+1.1,.7]],0,0,28,1,.1,h);
    }
    // Binding ends above and below the hand. The grip is visibly scuffed.
    turn(leather,[[-92,18],[-88,19],[65,19],[70,18]]);
    for(let j=-88;j<62;j+=11)if(abs(j)>33)turn(welt,[[j,19,.6],[j+1,19.35],[j+2,19.5],[j+3,19]],0,0,20);
    for(const h of [-97,66]){
      turn(aged,[[-3,18,.54],[-1,20],[0,20.45],[7,20.45],[10,19.75],[12,18,.66]],0,0,30,1,1,h);
      turn(gold,[[1,20,.6],[2,20.88],[5,20.88],[6,20,.6]],0,0,30,1,1,h);
    }
    turn(aged,[[1900,21,.6],[1905,25.1],[1912,26],[1932,25],[1994,27],[2013,26]]);
    turn(brass,[[1914,25,.64],[1916,27],[1932,27],[1935,25,.55],[1973,26],[1976,31],[1988,31],[1990,25,.56]]);
    turn(gold,[[1979,30],[1980,32],[1984,32],[1985,30]]);
    // Small dark grain scars.
    for(const y of [105,245,340,635,792,1510]){
      const r=18+max(y,0)*.0025;
      cord(node,[[0,y,r,.2],[-2,y+10,r,1.1],[-3,y+24,r,.28]],1,X,6);
    }
    close();
  }
  {
    const {turn,close}=batch(knob);
    turn(bronze,[[-107,.1],[-106,21],[-98,27],[-93,27],[-91,26],[-88,23],[-80,23],
      [-76,22],[-70,21],[-51,20],[-43,21],[45,21],[56,20],[74,20],[80,23],[92,25],[98,25],[101,.1]]);
    turn(brass,[[-83,22],[-80,25],[-73,26],[-62,25],[-46,25],[-42,25],[-37,31],[-31,34],
      [-17,35],[20,35],[35,32],[39,26],[43,24],[68,24],[82,26],[88,24,.75]]);
    for(const sign of [-1,1]){
      const h=sign*73;
      turn(gold,[[-8,25,.64],[-6,30],[-4,31],[5,31],[8,29],[10,25,.6]],0,0,32,1,1,h);
      turn(aged,[[-5,29],[-3,32],[0,32],[2,30]],0,0,32,1,1,sign*36);
      turn(dark,[[-8,24],[-7,29],[6,29],[9,26],[10,.05]],0,0,28,1,1,sign*93);
    }
    turn(gold,[[-5,35],[-3,36],[3,36],[5,35]]);
    close();
  }
  {
    const {turn,close}=batch(rubberPads);
    const rubber=material(0x283438,.74,0,hideTex,.22);
    for(const sign of [-1,1]){
      const profile=[[76,26],[79,33],[82,34],[90,34],[92,33],[96,34],[110,34],[115,31],[118,26],[119,.1]];
      if(sign<0)profile.reverse();
      turn(rubber,profile.map(([t,r])=>[sign*t,r]));
      turn(brass,[[-4,33],[-3,35],[2,35],[3,33]],0,0,22,1,1,sign*85);
    }
    close();
  }
  {
    const {cord,close}=batch(tuft);
    for(let i=0;i<30;i++){
      const dx=48+rand()*105,dy=60+rand()*121,z=-35-rand()*100;
      cord(i%4?hair:flax,[[13,-6,0,2.3],[dx*.48,-dy*.38+13,z*.3,2.4],[dx,-dy,z,.78]],1,Z,5);
    }
    close();
  }

  // Peashooter: chased receiver, turned bell, folded trigger guard,
  // percussion lever, rosewood handle and a side-mounted pea purse.
  const hammer=group(gun),purse=group(gun);hammer.position.set(1,85,12);
  {
    const {sweep,turn,barrel,bead,cord,close}=batch(gun);
    sweep(wood,[[1,-72,9,.1,.1],[0,-69,9,15,19],[0,-65,8,18,23],
      [0,-49,4,18,21],[0,-22,0,16,20],[0,15,0,17,20],[0,30,-3,16,23],[0,51,-9,14,27]],X,24,1,.75);
    turn(brass,[[-72,.01],[-71,15],[-68,21],[-65,22],[-62,22],[-60,19]],0,8,28);
    turn(gold,[[-66,21],[-65,22.4],[-63,22.4],[-62,21]],0,8);
    sweep(brass,[[0,27,-1,17,20],[0,41,-11,17,29],[0,50,-15,19,34],[0,61,-13,19,34]],X,24);
    cord(brass,[[0,15,-7,4],[0,10,-35,3.7],[0,14,-62,3.3],[0,28,-73,3.6],[0,51,-63,6]],4,X,10,3);
    cord(steel,[[0,52,-34,5],[0,46,-32,4],[0,31,-39,3],[0,26,-47,2]],3,X,10,3);
    // Rolled brass vent slots and concentric fillets.
    barrel(aged,[[-30,.3],[-28,10],[-24,17],[-19,21],[-12,22],[-4,22],[1,21],[78,21],[83,20],[92,16],[102,14]],63);
    barrel(brass,[[-28,10],[-25,17],[-20,21],[-16,22],[-9,22],[0,21,.82],[2,23],[13,24],[76,24],[87,21],[88,17]],63);
    barrel(gold,[[-11,22],[-9,23.3],[-7,23.3],[-6,22],[0,21,.63],[3,25],[8,25],[10,23.5]],63);
    for(let i=0;i<10;i++){
      const a=i*tau/10+.17,dx=sin(a),dy=cos(a);
      function slit(mat,r,h,margin){
        const ring=[26+margin,29+margin,32+margin,60-margin,64-margin,66-margin];
        sweep(mat,ring.map((z,i)=>[r*dx,63+r*dy,-z,.54,h*[.03,.83,1,1,.83,.03][i]]),V(dx,dy,0),10);
      }
      slit(gold,23.83,5.5,0);slit(bronze,24.13,4.65,1);slit(dark,24.45,3.6,2);
    }
    barrel(gold,[[74,23,.7],[77,25],[81,25],[84,22,.84],[85,21,.5],[90,21],[92,19],[96,14]],63);
    barrel(aged,[[88,13],[95,16],[101,16],[105,15],[111,14],[141,14],[171,18],[199,23],[204,24]],63);
    barrel(brass,[[100,14],[102,18],[107,18],[109,15,.83],[121,14.7],[146,15],[157,16],[180,20],[192,24],[199,26],[201,25]],63);
    barrel(bronze,[[129,14],[131,15.6],[136,15.6],[139,14]],63);
    barrel(gold,[[130,14],[131,16.25],[133,16.25],[134,15]],63);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      const thread=[];
      for(let j=0;j<=9;j++){
        const r=15.9+j*.41, t=a+sin(j*.55)*.22;
        thread.push([r*sin(t),63+r*cos(t),-154-2.6*j,j===0||j===9?.12:.74]);
      }
      cord(aged,thread,.95,X,5,1);
    }
    barrel(gold,[[192,24,.62],[194,27],[196,28],[202,28],[205,26],[207,22]],63);
    barrel(dark,[[195,22],[207,22],[208,.1]],63);
    for(const h of [-1,1]){
      bead(bronze,h*17,43,0,4,12,12);
      bead(gold,h*20,43,0,2.3,10,10);
      bead(steel,h*22,43,0,2.1,5,5);
      cord(bronze,[[h*24,41,3],[h*24,45,-3]],.9,X);
    }
    // Copper pea reservoir with a leather purse.
    barrel(aged,[[98,.1],[101,9],[106,12],[133,12],[139,9],[141,.1]],38);
    barrel(gold,[[110,11],[111,13],[113,13],[115,11]],38);
    cord(leather,[[7,24,-107],[13,32,-107],[13,45,-107],[0,50,-107]],3,Z,8);
    close();
  }
  {
    const {sweep,cord,bead,close}=batch(purse),sx=13;
    sweep(leather,[[sx,-26,-116,1,1],[sx,-24,-116,17,18],[sx,-16,-116,22,25],
       [sx,8,-116,22,25],[sx,19,-116,20,24],[sx,28,-116,16,22],[sx,33,-116,10,15]],X,22);
    for(const side of [-1,1]){
      cord(welt,[[sx+side*6,-25,-98],[sx+side*9,-19,-93],[sx+side*9,2,-93],[sx+side*8,22,-94]],1.29,X,7);
    }
    sweep(welt,[[sx+2,31,-116,23,10],[sx+16,28,-116,24,9],[sx+22,20,-116,24,5],
      [sx+23,12,-116,24,4],[sx+23,4,-116,20,3],[sx+23,-2,-116,5,.9]],Z,18);
    for(let h=-1;h<=1;h+=2){
      for(let j=0;j<4;j++){
        const y=8+4*j;
        cord(flax,[[sx+26.25,y,-116+h*16],[sx+26.25,y+2,-116+h*16]],.65,X,5,1);
      }
    }
    bead(bronze,sx+27,3,-116,3.5,6.8,6.8);
    bead(gold,sx+30,3,-116,3.5,5,5);
    close();
  }
  {
    const {cord,bead,close}=batch(hammer);
    cord(steel,[[0,-5,0,7],[0,10,0,6],[0,18,-9,5],[0,17,-18,4]],5,X,12,3);
    bead(brass,0,15,-18,6,7,6);bead(gold,0,20,-10,5,4,9);close();
  }

  // Bake local crevice shading once, around each grip only. A small occupancy
  // field lets the leather, nails and brass soften each other's contact lines
  // without any per-frame shadow maps on the camera overlay.
  function shadeGrip(root){
    const grid=new Uint8Array(64*80*104), meshes=[];
    const vector=V(), a=V(), b=V(), c=V(), sample=V(), normal=V();
    const addr=(x,y,z)=>(x+32)+64*(y+32+80*(z+72));
    root.updateMatrixWorld(true);
    root.traverse(node=>{
      if(!node.isMesh)return;
      const geo=node.geometry, pos=geo.attributes.position;
      const mesh={geo,world:node.matrixWorld,normalMatrix:new T.Matrix3().getNormalMatrix(node.matrixWorld)};
      meshes.push(mesh);
      const ids=geo.index.array;
      for(let j=0;j<ids.length;j+=3){
        a.fromBufferAttribute(pos,ids[j]).applyMatrix4(mesh.world);
        if(a.y>159||a.y< -100)continue;
        b.fromBufferAttribute(pos,ids[j+1]).applyMatrix4(mesh.world);
        c.fromBufferAttribute(pos,ids[j+2]).applyMatrix4(mesh.world);
        const steps=max(1,min(14,Math.ceil(max(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c))/3)));
        b.sub(a); c.sub(a);
        for(let k=0;k<=steps;k++)for(let l=0;l<=steps-k;l++){
          sample.copy(a).addScaledVector(b,k/steps).addScaledVector(c,l/steps).multiplyScalar(.25);
          if(abs(sample.x)<31&&abs(sample.y)<31)grid[addr(Math.round(sample.x),Math.round(sample.y),Math.round(sample.z))]=1;
        }
      }
    });
    for(const {geo,world,normalMatrix} of meshes){
      const {position:p,normal:n,color}=geo.attributes;
      for(let i=0;i<p.count;i++){
        vector.fromBufferAttribute(p,i).applyMatrix4(world).multiplyScalar(.25);
        if(vector.y>30||vector.y< -23)continue;
        normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
        const x=Math.round(vector.x),y=Math.round(vector.y),z=Math.round(vector.z);
        let shadow=0;
        for(let k=-3;k<=3;k++)for(let l=-3;l<=3;l++){
          let ix=addr(x-3,y+l,z+k);
          for(let j=-3;j<=3;j++,ix++){
            if(!grid[ix])continue;
            const A=x+j-vector.x,B=y+l-vector.y,C=z+k-vector.z;
            const r2=A*A+B*B+C*C;
            if(r2<.87||r2>11)continue;
            shadow+=max(0,(normal.x*A+normal.y*B+normal.z*C)/sqrt(r2)-.25)*(1/r2-.09);
          }
        }
        const ao=.22+.78*exp(-.51*shadow);
        color.setXYZ(i,color.getX(i)*ao,color.getY(i)*ao,color.getZ(i)*ao);
      }
    }
  }
  shadeGrip(right);shadeGrip(left);

  // A trace follows the last fraction of the actual swing. Strike and
  // parry both evaluate the same pose as the rigid bamboo, at prior times.
  const slices=15, bands=[[.3,.96,.035,.23],[.93,.984,.14,.86],[.79,.82,.11,.56]];
  const trailGeo=new T.BufferGeometry(), count=(slices+1)*bands.length*2;
  const trailPos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const trailCol=new T.BufferAttribute(new Float32Array(count*4),4);
  const triangles=[];
  for(let b=0;b<bands.length;b++){
    for(let k=0;k<=slices;k++){
      const i=(b*(slices+1)+k)*2, fade=(1-k/slices)**1.6;
      trailCol.setXYZW(i,1,.75,.35,fade*bands[b][2]);
      trailCol.setXYZW(i+1,1,.92,.66,fade*bands[b][3]);
      if(k<slices)triangles.push(i,i+1,i+2,i+1,i+2,i+3);
    }
  }
  trailGeo.setIndex(triangles);trailGeo.setAttribute('position',trailPos);trailGeo.setAttribute('color',trailCol);
  const trail=new T.Mesh(trailGeo,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,
    vertexColors:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true}));
  trail.frustumCulled=false;scene.add(trail);
  const smoke=document.createElement('canvas');smoke.width=smoke.height=128;
  const ctx=smoke.getContext('2d');
  for(let i=0;i<24;i++){
    const theta=rand()*tau,r=18+rand()*21,x=64+r*cos(theta),y=64+r*sin(theta);
    const g=ctx.createRadialGradient(x,y,0,x,y,10+rand()*20);
    g.addColorStop(0,'rgba(255,250,211,.74)');g.addColorStop(1,'rgba(252,238,211,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  const puff=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(smoke),transparent:true,depthWrite:false}));
  const muzzle=V(), puffAxis=V(), arc=V();
  scene.add(puff);
  let kind='',elapsed=10,recoil=10,reach=0,cocked=0,previous=0;
  let walking=0,phase=0,sx=0,sy=0,lastTime=0;
  const wrist=V(57,-44,0), wristL=V(-57,-44,0), elbow=V(), axis=V();
  function follow(arm,hand,at,side,f){
    arm.position.copy(at).applyQuaternion(hand.quaternion).add(hand.position);
    elbow.set(side*356*f,-421,-379).sub(arm.position).normalize();
    arm.quaternion.setFromUnitVectors(Y,elbow);
  }
  function act(action,distance){
    if(action==='shoot'){
      muzzle.set(0,63,-218).applyQuaternion(left.quaternion).add(left.position);
      puffAxis.set(0,0,-1).applyQuaternion(left.quaternion);
      recoil=0;return;
    }
    kind=action;elapsed=0; previous=cocked;
    reach=Number.isFinite(distance)?clamp(distance/5):1;
  }
  function muzzlePoint(worldCamera){
    // The field of view of the overlay differs from that of the alley.
    // Unproject the barrel opening onto the gameplay camera's 78 cm plane.
    const tip=V(0,63,-218).applyQuaternion(left.quaternion).add(left.position);
    if(tip.z>-50)tip.set(-91,-139,-838);
    tip.project(cam);tip.z=.5;
    tip.applyMatrix4(worldCamera.projectionMatrixInverse);
    return tip.multiplyScalar(-.78/tip.z).applyQuaternion(worldCamera.quaternion).add(worldCamera.position);
  }
  function render(dt,state){
    const {time=0,walk=0,charge=0,toss=0,daylight=0,reduce=false,dx=0,dy=0}=state;
    const aspect=renderer.domElement.width/renderer.domElement.height;
    if(cam.aspect!==aspect){
      cam.aspect=aspect;
      cam.fov=53+max(0,1.10-aspect)*24;
      cam.updateProjectionMatrix();
    }
    const f=min(1,aspect/1.19);
    fill.intensity=.67+daylight*.33;
    key.intensity=1.84+daylight*.56;
    key.color.setRGB(1,.735+.16*daylight,.5+.26*daylight);
    rim.intensity=1.45+.34*daylight;
    followLight(daylight);
    rubberPads.visible=!!state.gear?.includes(0);
    const extra=state.gear?.includes(2)?1:0;
    purse.scale.set(1+.13*extra,1+.37*extra,1+.1*extra);
    purse.position.set(-1.69*extra,-10.36*extra,11.6*extra);
    if(time<lastTime){
      elapsed=recoil=10;kind='';previous=cocked=walking=phase=sx=sy=0;
    }
    lastTime=time;
    elapsed+=dt;recoil+=dt;
    const d=1-exp(-dt*11),stabilise=reduce?0:1;
    walking=lerp(walking,clamp(walk),d);
    phase+=dt*3.26*max(0,walk)*pi;
    sx=lerp(sx,min(4,max(-4,dx)),d);
    sy=lerp(sy,min(4,max(-4,dy)),d);
    const bx=(sin(phase)*walking*8+sin(time*1.33)*1.5-sx*2.5)*stabilise;
    const by=(cos(phase*2)*walking*4+sin(time*2.03)*2.1-sy*2.1)*stabilise;
    const bz=(sin(phase)*walking*8)*stabilise;
    const whack=kind==='whack', spin=kind==='swoosh', poke=kind==='tap';
    const struck=whack||poke, contact=whack?.2:.12;
    cocked=lerp(cocked,charge,1-exp(-dt*22));
    const throwOut=smooth(toss*1.6);
    const strength=reduce?.4:1;
    trail.visible=!reduce && !toss && ((spin&&elapsed<.62)||(whack&&elapsed<.56));
    for(let k=trail.visible?slices:0;k>=0;k--){
      const age=max(0,elapsed-k/slices*(spin?.094:.061)), after=age-contact;
      const aim=struck?(after<0?smooth((age/contact-.08)/.92):1-smooth((after-.024)/(whack?.39:.23))):0;
      const snap=struck&&after>0?sin(after*36)*exp(-after*12):0;
      const sweep=whack?sin(clamp(after/.28)*pi):0;
      const rot=smooth(age/.60)*tau, twirl=spin?sin(clamp(age/.60)*pi):0;
      const wind=whack&&after<=0?lerp(max(previous,.86),0,smooth(age/.20)):cocked*(1-aim);
      const jab=aim*(.68+.32*reach);
      arc.set(
        133*f+bx+wind*64*f*strength-jab*34*f-sweep*68*f*strength-twirl*89*f,
        -230+by+wind*39*strength+jab*36+twirl*96+sweep*7-toss*220,
        -625+bz+wind*53*strength-jab*(98+reach*37)-twirl*95+snap*9);
      const startX=.003*f + .004*sin(time*1.9)*stabilise + (.42*wind-.40*sweep)*strength*f;
      const startY=.353+.002*sin(time*1.36)*stabilise + wind*.12*strength+.1*sweep*strength;
      const twist=twirl*strength;
      axis.set(lerp(startX,-arc.x/headH,aim)+sin(rot)*.79*twist,
        lerp(startY,-arc.y/headH,aim)+(cos(rot)-1)*.35*twist+snap*.037,0);
      axis.z=-sqrt(max(.04,1-axis.x*axis.x-axis.y*axis.y));axis.normalize();
      if(trail.visible){
        for(let b=0;b<bands.length;b++)for(let l=0;l<2;l++){
          const i=(b*(slices+1)+k)*2+l, dist=bands[b][l]*headH;
          trailPos.setXYZ(i,arc.x+axis.x*dist,arc.y+axis.y*dist,arc.z+axis.z*dist);
        }
      }
      if(k===0){
        right.position.copy(arc);right.quaternion.setFromUnitVectors(Y,axis);
        tuft.rotation.z=.05*sin(time*2)*stabilise+snap*.36+sin(rot)*twirl*.72+wind*.24;
        const kick=sin(clamp(recoil/.26)*pi)*exp(-recoil*8)*strength;
        left.position.set(-183*f+bx*.7,-236+by*.66+kick*10-aim*9-twirl*128-toss*190,-649-bz+kick*56);
        left.rotation.set(.16+kick*.29+by*.001,-.47*f+kick*.06,-.025+bx*.0015+kick*.085,'YXZ');
      }
    }
    if(trail.visible)trailPos.needsUpdate=true;
    stick.position.set(-throwOut*290,throwOut*1470,throwOut*85);
    stick.rotation.z=throwOut*.83;
    stick.visible=toss<.7;
    puff.visible=recoil<.2;
    if(puff.visible){
      const t=recoil*5;
      puff.position.copy(muzzle).addScaledVector(puffAxis,t*113*strength);
      puff.position.y+=t*t*56*strength;
      puff.scale.setScalar(42+sqrt(t)*78*strength);
      puff.material.opacity=.82*(1-smooth(t));
      puff.material.rotation=t*.57;
    }
    hammer.rotation.x=-.58+smooth(recoil/.03)*.77-.77*smooth((recoil-.035)/.13);
    follow(sleeve,right,wrist,1,f);
    follow(sleeveL,left,wristL,-1,f);
    renderer.clearDepth();
    renderer.render(scene,cam);
  }
  return {act,render,muzzlePoint};
}
