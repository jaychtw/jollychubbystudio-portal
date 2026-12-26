/* Curbside cast. Baked geometry is shared across parking rows and repeat runs. */
(() => {
  'use strict';
  const T=THREE, templates=new Map(), shapes=new Map(), sides=[-1,1], pi=Math.PI;
  const black=0x191924, tire=0x22232a, rubber=0x323039, nickel=0xb4ada7, steel=0x66606b, white=0xf8ebd3;
  const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.08,roughness:.49,side:T.DoubleSide});
  const lacquer=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const on=new T.MeshBasicMaterial({color:0xffb021,side:T.DoubleSide});
  const off=new T.MeshBasicMaterial({color:0x873626,side:T.DoubleSide});
  const boxGeometry=new T.BoxGeometry(1,1,1);
  let contact;
  function shade(w,l){
    if(!contact){
      const c=document.createElement('canvas');c.width=c.height=96;
      const g=c.getContext('2d'),v=g.createRadialGradient(48,48,0,48,48,48);
      v.addColorStop(0,'rgba(14,9,23,.93)');v.addColorStop(.51,'rgba(13,8,18,.72)');v.addColorStop(.82,'rgba(13,9,19,.39)');v.addColorStop(1,'rgba(13,9,19,0)');
      g.fillStyle=v;g.fillRect(0,0,96,96);
      contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
      contact.rotation.x=-pi/2;contact.position.y=.048;
    }
    let m=contact.clone();m.scale.set(w,l,1);return m;
  }
  const axis=new T.Vector3(0,1,0);
  function makePart(){
    const pos=[],norm=[],rgb=[],ix=[],tmp=new T.Color(),M=new T.Matrix4(),V=new T.Vector3(),N=new T.Matrix3();
    function add(base,c,x,y,z,w,h,d,rot){
      const start=pos.length/3;
      const v=base.attributes.position,n=base.attributes.normal,ic=base.index.array;
      M.compose(new T.Vector3(x,y,z),rot||new T.Quaternion(),new T.Vector3(w,h,d));
      N.getNormalMatrix(M);tmp.set(c);
      for(let k=0;k<v.count;k++){
        V.fromBufferAttribute(v,k).applyMatrix4(M);
        pos.push(V.x,V.y,V.z);
        const ao=Math.min(1,.59+V.y*.58);
        rgb.push(tmp.r*ao,tmp.g*ao,tmp.b*ao);
        V.fromBufferAttribute(n,k).applyNormalMatrix(N);
        norm.push(V.x,V.y,V.z);
      }
      for(let i=0;i<ic.length;i++)ix.push(start+ic[i]);
    }
    function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
      add(boxGeometry,c,x,y,z,w,h,d,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
    }
    function egg(c,x,y,z,w,h,d,n=8,rx=0) {
      const id='s'+n;
      if(!shapes.has(id))shapes.set(id,new T.SphereGeometry(.5,n,Math.max(4,Math.floor(n*.63))));
      add(shapes.get(id),c,x,y,z,w,h,d,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),rx));
    }
    function disc(c,x,y,z,w,d,n=10){
      const id='d'+n;
      if(!shapes.has(id))shapes.set(id,new T.CircleGeometry(.5,n));
      add(shapes.get(id),c,x,y,z,w,d,1,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-pi/2));
    }
    function tube(c,a,b,r,n=7,rTop=r) {
      const v=new T.Vector3(...a),u=new T.Vector3(...b).sub(v),mid=v.addScaledVector(u,.5);
      const id=n+'-'+(rTop/r).toFixed(3);
      if(!shapes.has(id))shapes.set(id,new T.CylinderGeometry(rTop/r,1,1,n));
      add(shapes.get(id),c,mid.x,mid.y,mid.z,r,u.length(),r,new T.Quaternion().setFromUnitVectors(axis,u.normalize()));
    }
    // Rounded rectangles lofted up through the body, waist, glazing and roof.
    function body(c,levels) {
      function section([y,w,front,rear,k]){
        const x=w*.5,f=front,b=rear;
        return [[-x+k,y,b],[x-k,y,b],[x,y,b-k],[x,y,f+k],[x-k,y,f],[-x+k,y,f],[-x,y,f+k],[-x,y,b-k]];
      }
      function quad(a,b,c,d){
        const k=pos.length/3;
        const u=new T.Vector3(...b).sub(new T.Vector3(...a)),v=new T.Vector3(...d).sub(new T.Vector3(...a));
        u.cross(v).normalize();
        for(let p of [a,b,c,d]){
          pos.push(...p);norm.push(u.x,u.y,u.z);
          let l=Math.min(1,.55+p[1]*.58);rgb.push(tmp.r*l,tmp.g*l,tmp.b*l);
        }
        ix.push(k,k+1,k+2,k,k+2,k+3);
      }
      tmp.set(c);let p=section(levels[0]);
      for(let j=1;j<levels.length;j++){
        const s=section(levels[j]);
        for(let i=0;i<8;i++){const b=(i+1)%8;quad(p[i],p[b],s[b],s[i])}
        p=s;
      }
      quad(p[0],p[1],p[4],p[5]);quad(p[1],p[2],p[3],p[4]);quad(p[5],p[6],p[7],p[0]);
    }
    function finish(mat=paint){
      if(!pos.length)return;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setIndex(ix);return new T.Mesh(geo,mat);
    }
    return {box,egg,tube,body,finish,disc};
  }
  function sedan(m,lights,signals,i){
    const {box,body,tube,egg}=m;
    const col=[0x4391ae,0xa84e45,0xe1e2cf,0x4078a1][i%4];
    body(black,[[.23,1.88,-1.93,1.88,.2],[.44,1.99,-2.02,1.99,.19]]);
    body(col,[[.31,1.94,-2,1.95,.2],[.49,2.04,-2.04,2,.19],[.8,2.01,-1.99,1.95,.21],[.99,1.92,-.99,1.83,.19]]);
    body(0x243344,[[.97,1.93,-1.05,1.84,.19],[1.45,1.68,-.49,1.43,.2],[1.52,1.54,-.39,1.19,.15]]);
    body(col,[[1.455,1.75,-.5,1.48,.18],[1.525,1.62,-.36,1.34,.17],[1.56,1.43,-.25,1.24,.16]]);
    for(let side of sides){
      const s=side;
      for(let z of [-1.27,1.27]){
        let ax=(c,r,x,b,n=14)=>tube(c,[s*x,.36,z],[s*b,.36,z],r,n);
        ax(black,.408,.952,1.027,18);
        ax(tire,.349,.91,1.058,18);
        ax(steel,.248,1.055,1.065);
        ax(nickel,.213,1.062,1.079);
        ax(black,.16,1.076,1.084);
        for(let n=0;n<3;n++)box(nickel,s*1.09,.36,z,.016,.065,.386,n*pi/3);
        ax(steel,.087,1.085,1.105,10);
      }
      box(nickel,s*.969,.967,.4,.035,.035,2.49);
      box(rubber,s*1.008,.55,0,.019,.074,1.7);
      box(black,s*1.016,.38,0,.029,.054,1.8);
      for(let z of [.07,1])box(nickel,s*.994,.87,z,.036,.042,.18);
      tube(col,[s*.79,.976,-.96],[s*.662,1.49,-.46],.06);
      tube(col,[s*.81,.968,1.74],[s*.68,1.49,1.37],.105);
      tube(black,[s*.963,.98,.21],[s*.838,1.48,.23],.055);
      tube(rubber,[s*.93,1,-.72],[s*1.084,1.095,-.75],.031);
      egg(col,s*1.105,1.106,-.765,.25,.138,.195);
      box(0x769097,s*1.105,1.11,-.68,.168,.086,.017);
      box(black,.67*s,.765,1.947,.5,.18,.08,.24);
      lights.box(0xff3826,.62*s,.769,1.986,.32,.122,.056,.24);
      signals.box(0xffba13,.875*s,.765,1.975,.156,.153,.084,.24);
      signals.box(0xffba13,.887*s,.691,-1.995,.135,.12,.087,-.22);
      lights.box(0xfff6d2,.59*s,.69,-2.008,.445,.133,.04,-.15);
      box(0x93272a,s*.837,.422,1.988,.153,.061,.052);
    }
    box(rubber,0,.421,2,1.69,.104,.061);
    box(nickel,0,.656,1.986,1.26,.036,.053);
    box(black,0,.576,1.988,.518,.194,.034,.18);
    box(white,0,.577,2.021,.47,.155,.019,.18);
    for(let j=0;j<6;j++)box(0x323644,(j-2.5)*.066,.577,2.037,.038,.072,.013);
    box(black,0,.562,-2.022,1.023,.28,.056);
    for(let j=0;j<4;j++) box(steel,0,.49+j*.064,-2.056,.904,.022,.024);
    egg(nickel,0,.768,1.977,.16,.125,.063);
    box(black,0,1.032,1.799,.83,.036,.032,0,0,.04);
    box(col,0,1.452,1.48,1.59,.064,.202);
    lights.box(0xf02a22,0,1.461,1.585,.55,.034,.013);
  }
  function scooter(m,lights,i,driven){
    const {box,body,egg,tube}=m;
    const c=driven?0xf4712b:[0xa83631,0x2c5664,0xe4d3b6,0x4e445d,0x616d7e,0x2d313a][i%6];
    for(let z of [-.617,.623]){
      const axle=(col,r,w)=>tube(col,[-w,.247,z],[w,.247,z],r,12);
      axle(tire,.246,.078);axle(nickel,.149,.081);axle(rubber,.104,.084);axle(steel,.066,.104);
    }
    box(tire,0,.289,-.131,.449,.085,.681);
    body(c,[[.298,.411,-.44,.416,.08],[.386,.473,-.39,.434,.091]]);
    body(c,[[.34,.271,.01,.59,.07],[.59,.525,-.046,.871,.105],[.756,.456,.02,.839,.088]]);
    body(rubber,[[.723,.453,.016,.813,.091],[.802,.455,-.017,.827,.094],[.869,.39,.002,.774,.105]]);
    body(c,[[.304,.344,-.51,-.31,.052],[.663,.53,-.754,-.424,.092],[.937,.357,-.65,-.43,.074]]);
    egg(c,0,.49,-.616,.292,.135,.562);
    tube(black,[0,.865,-.52],[0,1.055,-.485],.045);
    tube(rubber,[-.379,1.026,-.485],[.379,1.026,-.485],.028);
    egg(c,0,1.031,-.522,.456,.171,.262);
    lights.egg(0xfff6d5,0,1.05,-.626,.278,.138,.086);
    box(steel,0,.524,.874,.252,.254,.052,-.24);
    box(white,0,.457,.918,.224,.115,.03,-.24);
    lights.box(0xff3d29,0,.673,.859,.302,.103,.071);
    for(let side of sides){
      tube(nickel,[side*.111,.245,-.611],[side*.111,.616,-.496],.03);
      tube(steel,[side*.111,.283,.62],[side*.191,.662,.451],.03);
      tube(black,[side*.248,1.023,-.495],[side*.353,1.23,-.552],.012,5);
      egg(rubber,.36*side,1.242,-.566,.158,.096,.07,6);
      box(0xacc4c7,side*.36,1.244,-.527,.107,.067,.013);
      box(nickel,side*.238,.575,.458,.018,.035,.464,-.175);
      lights.box(0xfba846,side*.188,.661,.843,.075,.075,.057);
    }
    tube(black,[.172,.278,.267],[.183,.376,.883],.072);
    tube(nickel,[.2,.302,.42],[.2,.371,.806],.073);
    if(!driven)return;
    const vest=i%2?0x2d9d96:0xd94339;
    egg(0x1b2535,0,.93,.065,.47,.33,.439);
    egg(vest,0,1.224,-.022,.539,.691,.384,-.22);
    tube(0xb88262,[0,1.428,-.072],[0,1.594,-.082],.121);
    egg(0xc17c51,0,1.649,-.094,.344,.401,.349,10);
    egg(0xffce3c,0,1.737,-.091,.428,.411,.473,10);
    egg(0x172233,0,1.724,-.205,.421,.224,.274,10);
    box(white,0,1.762,.122,.173,.04,.019);
    for(let s of sides){
      tube(0x2b3544,[s*.14,.946,.08],[s*.23,.79,-.322],.099);
      tube(0x394657,[s*.23,.797,-.322],[s*.214,.443,-.198],.072);
      egg(tire,s*.214,.422,-.238,.161,.102,.243);
      tube(vest,[s*.193,1.395,-.028],[s*.295,1.156,-.224],.078);
      tube(0xe6ae82,[s*.295,1.156,-.224],[s*.315,1.059,-.454],.054);
      egg(black,s*.318,1.056,-.466,.122,.105,.118);
    }
    box(vest,0,1.11,.525,.634,.557,.587);
    box(black,0,.851,.525,.64,.048,.596);
    box(black,0,1.312,.525,.648,.04,.599);
    box(vest,0,1.358,.526,.66,.066,.61);
    for(let s of sides)box(rubber,s*.279,1.092,.821,.025,.434,.025);
    box(white,0,.935,.82,.526,.045,.019);
    // A bowl and two chopsticks on the rear of the delivery box.
    tube(white,[0,1.032,.825],[0,1.145,.825],.075,10,.153);
    for(let k of [0,.056])tube(white,[k-.03,1.129,.831],[k+.071,1.262,.831],.012,5);
  }


  function lowProp(type,m,light,i){
    const {box,tube,egg}=m;
    if(type==='stool'){
      const c=0xd93626;
      tube(c,[0,.392,0],[0,.454,0],.233,12,.219);
      tube(0x811d24,[0,.451,0],[0,.456,0],.046,8);
      for(let s of sides){
        for(let j of sides)tube(c,[s*.194,.016,j*.194],[s*.133,.409,j*.133],.033,5,.05);
        box(c,s*.169,.164,0,.027,.034,.342);
        box(c,0,.164,s*.169,.341,.036,.027);
      }
    } else if(type==='trash'){
      for(let [x,z,h,c] of [[-.42,.17,.74,0x5798c8],[.39,-.25,.64,0xee7594],[.07,.3,.52,0x6ca29d]]){
        egg(c,x,h*.448,z,h*.92,h*.86,h*.94,8);
        tube(c,[x,h*.7,z],[x+.07,h,z+.02],h*.29,8,.033);
        tube(black,[x+.07,h*.965,z],[x+.07,h*1.015,z],.055);
        tube(c,[x+.07,h,z],[x+.14,h*1.17,z],.033,6,h*.146);
      }
      box(0xb38961,.523,.201,.205,.447,.387,.394,0,.27);
      box(0xe8c594,.521,.395,.21,.447,.012,.07,0,.27);
      tube(0xc4442b,[-.19,.083,.81],[.053,.083,.74],.079,9);
      tube(nickel,[.035,.083,.746],[.061,.083,.736],.08,9);
    }else{
      for(let [x,z,w,d] of [[0,0,1.99,1.44],[-.54,.38,.94,.89],[.47,-.44,1.19,1],[-.61,-.69,.51,.31],[.758,.38,.594,.577],[.482,.839,.268,.16],[-1.17,.02,.244,.271]]){
        m.disc(0x4a8a1c,x,.034,z,w,d,14);
        light.disc(0x92d832,x,.049,z,w*.928,d*.91,14);
        light.disc(0xd7ff87,x+w*.267,.057,z+d*.194,w*.17,d*.136,8);
      }
      for(let [x,z] of [[-.66,.35],[.452,-.47],[.11,.06]]) {
        egg(0x9ce53f,x,.099,z,.152,.132,.152);
        light.egg(0xe9ffab,x+.047,.147,z+.007,.061,.026,.038,6);
      }
    }
  }
  function template(kind,i){
    const model=new T.Group(),m=makePart(),light=makePart(),signals=makePart();
    if(kind==='car')sedan(m,light,signals,i);
    else if(kind==='delivery'||kind==='park')scooter(m,light,i,kind==='delivery');
    else lowProp(kind,m,light,i);
    const body=m.finish(),lamps=light.finish(lacquer),blink=signals.finish(on);
    model.add(body);if(lamps)model.add(lamps);
    if(blink){blink.name='signals';model.add(blink)}
    if(kind==='park'){
      const frame=new T.Group();
      frame.rotation.y=1.13+.06*(i%3);frame.rotation.z=.114;
      frame.position.y=.013;frame.add(model);frame.updateMatrix();
      for(let p of model.children)p.geometry.applyMatrix4(frame.matrix);
      frame.remove(model);
    }
    if(kind!=='splash'){
      const size=kind==='stool'?[.85,.75]:kind==='car'?[3.7,6]:kind==='trash'?[2.6,2.25]:kind==='park'?[2.55,1.37]:[1.41,2.6];
      model.add(shade(...size));
    }
    model.name=kind;
    return model;
  }
  window.buildProp=function(kind,index=0){
    const i=Math.abs(index|0)%(kind==='car'?4:kind==='park'?6:kind==='delivery'?2:1),key=kind+i;
    if(!templates.has(key))templates.set(key,template(kind,i));
    const model=templates.get(key).clone();
    if(kind==='car'){
      const signals=model.getObjectByName('signals');
      model.userData.update=t=>{signals.material=((t*2.7+i*.21)|0)%2?off:on};
    }
    return model;
  };
})();

