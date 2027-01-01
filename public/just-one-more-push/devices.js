// The contraptions are built once, in a local coordinate frame facing right.
// Keep the effect clock independent of the pendulum and release physics.
function makeDevices(scene) {
  const T = THREE, pi = Math.PI, tau = 2*pi;
  const {sin, cos, pow, min, max} = Math;
  const clamp = v => min(1,max(0,v));
  const ease = v => { v=clamp(v); return v*v*(3-2*v); };
  const paint = new Map();
  const red=0xf63a38, ruby=0x9d162c, teal=0x107683, mint=0x57d6d1;
  const navy=0x263b58, gold=0xffae15, yolk=0xffdb58, ivory=0xfff6da, steel=0xbad2dc;
  const group = (parent,x=0,y=0,z=0) => {
    const g=new T.Group();
    parent.add(g);
    g.position.set(x,y,z);
    return g;
  };
  function part(parent,shape,color,x=0,y=0,z=0) {
    if (!paint.has(color)) {
      paint.set(color, color.isMaterial ? color : new T.MeshPhongMaterial({
        color, shininess:36, specular:0x353641
      }));
    }
    const m=new T.Mesh(shape,paint.get(color));
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const white=new T.MeshBasicMaterial({color:0xfffdf2,side:T.DoubleSide});
  const yellow=new T.MeshBasicMaterial({color:0xffe65e,side:T.DoubleSide});
  const mist=new T.MeshBasicMaterial({color:0xaaefff,side:T.DoubleSide});
  const sphere=new T.SphereGeometry(1,22,15);
  function oval(parent,c,x,y,z,w,h,d) {
    const m=part(parent,sphere,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  // All barrels and rings share a horizontal axis.
  function tube(parent,c,x,l,r0,r1=r0,y=0,z=0) {
    const m=part(parent,new T.CylinderGeometry(r1,r0,l,32),c,x,y,z);
    m.rotation.z=-pi/2;
    return m;
  }
  function rim(parent,c,x,r,s) {
    const m=part(parent,new T.TorusGeometry(r,s,8,40),c,x);
    m.rotation.y=pi/2;
    return m;
  }
  function line(parent,c,pts,width,n=20) {
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    return part(parent,new T.TubeGeometry(curve,n,width,7,false),c);
  }
  function star(parent,c,r,x,y,z,count=5) {
    const s=new T.Shape();
    for(let i=0;i<=count*2;i++){
      const a=pi*i/count, rr=i%2 ? r*.44 : r;
      s[i?'lineTo':'moveTo'](sin(a)*rr,cos(a)*rr);
    }
    return part(parent,new T.ExtrudeGeometry(s,{depth:.018,bevelSize:.008,bevelThickness:.007,bevelSegments:1}),c,x,y,z);
  }
  const root=group(scene);
  const props={};
  for (const id of ['fan','glove','bellows','rocket','push']) props[id]=group(root);
  root.visible=false;

  // Large desk fan, curved blades, a wire cage, and a rubber-footed stand.
  const fan=group(props.fan,-2.15,0,-.06);
  fan.rotation.y=-.82;
  const drum=group(fan);
  tube(drum,ruby,-.31,.37,.27,.4);
  oval(drum,navy,-.52,0,0,.13,.25,.25);
  tube(drum,red,-.14,.20,.84,.87);
  tube(drum,navy,-.025,.035,.79);
  rim(drum,red,0,.86,.083);
  rim(drum,ivory,.058,.837,.025);
  const rotor=group(drum,.07);
  for(let i=0;i<4;i++) {
    const lobe=group(rotor);
    lobe.rotation.x=i*pi/2;
    const blade=oval(lobe,i%2?mint:0x24adaf,0,.431,.05,.046,.37,.192);
    blade.rotation.set(-.35,.14,0);
    oval(lobe,ivory,.045,.6,.01,.01,.072,.025).rotation.x=-.35;
  }
  for(let i=0;i<8;i++) {
    const support=group(drum);
    support.rotation.x=tau*i/8;
    line(support,steel,[[.27,.18,0],[.245,.53,0],[.18,.78,0],[.04,.86,0]],.015,9);
  }
  rim(drum,steel,.237,.55,.016);
  tube(drum,red,.236,.156,.225);
  rim(drum,ruby,.31,.206,.027);
  oval(drum,gold,.32,0,0,.075,.164,.164);
  for (const z of [-.97,.97]){
    oval(fan,navy,-.065,0,z,.137,.138,.09);
    oval(fan,gold,-.065,0,z*1.075,.077,.077,.039);
  }
  line(fan,teal,[[-.06,0,-.974],[-.24,-.82,-.974],[-.18,-1.033,-.8],[0,-1.06,0],[-.18,-1.033,.8],[-.24,-.82,.974],[-.06,0,.974]],.069,36);
  for(const z of [-.63,.63]) oval(fan,navy,-.07,-1.098,z,.39,.097,.123);

  // Boxing glove on a spring, with a star and gathered white cuff.
  const springBase=group(props.glove,-2.89);
  tube(springBase,teal,-.025,.21,.39,.45);
  rim(springBase,navy,-.127,.36,.047);
  rim(springBase,gold,.078,.41,.065);
  const helix=[];
  for(let i=0;i<=80;i++) helix.push([i/80,.225*cos(i*pi/8),.225*sin(i*pi/8)]);
  const spring=line(springBase,navy,helix,.049,112);
  spring.position.x=.1;
  const fist=group(springBase);
  tube(fist,ruby,.29,.49,.274,.38);
  tube(fist,ivory,.13,.245,.34);
  rim(fist,ruby,.013,.322,.048);
  rim(fist,red,.26,.334,.051);
  oval(fist,red,.811,.05,0,.566,.527,.454);
  oval(fist,red,.575,.066,0,.342,.392,.391);
  oval(fist,ruby,.651,-.222,.277,.321,.213,.197).rotation.z=-.15;
  oval(fist,red,.652,-.239,.306,.318,.197,.191).rotation.z=-.15;
  oval(fist,white,1.115,.32,.235,.085,.035,.023).rotation.z=-.58;
  star(fist,yolk,.171,.83,.156,.45).rotation.x=-.23;
  const burst=group(props.glove,-.79,.06,.545);
  for(let i=0;i<8;i++){
    const ray=group(burst);
    ray.rotation.z=(i<4?0:pi)+((i%4)-1.5)*.48;
    oval(ray,i%2?white:yellow,0,.47,0,.033,.122,.033);
  }

  // A concertina air pump with a moving handle, alternating folds and brass nozzle.
  const pump=group(props.bellows,-1.03);
  tube(pump,gold,-.266,.45,.28,.10);
  rim(pump,ruby,-.056,.112,.043);
  tube(pump,red,-.565,.165,.52);
  rim(pump,gold,-.49,.477,.065);
  const folds=group(pump,-.64);
  for(let i=0;i<8;i++) {
    tube(folds,i%2?0x14778d:0x32b7b9,-.061-i*.122,.122,i%2?.46:.26,i%2?.26:.46);
  }
  const handle=group(pump);
  tube(handle,red,0,.178,.50);
  rim(handle,gold,-.084,.46,.056);
  line(handle,navy,[[-.08,.265,0],[-.285,.255,0],[-.38,.19,0],[-.38,-.19,0],[-.285,-.255,0],[-.08,-.265,0]],.068,16);
  oval(handle,ivory,-.39,0,0,.09,.24,.09);

  // Brass porthole and cherry-red fins on a pocket-sized booster.
  const rocket=group(props.rocket,-1.37,.02,.01);
  oval(rocket,ivory,-.079,0,0,.547,.363,.344);
  tube(rocket,navy,-.532,.226,.236,.177);
  rim(rocket,gold,-.648,.225,.048);
  rim(rocket,red,-.399,.248,.052);
  tube(rocket,red,.405,.395,.341,.091);
  oval(rocket,red,.588,0,0,.078,.096,.096);
  rim(rocket,ruby,.207,.324,.026);
  for(const a of [-1,1]){
    const fin=oval(rocket,red,-.36,.313*a,0,.286,.117,.082);
    fin.rotation.z=.68*a;
  }
  oval(rocket,gold,-.074,0,.33,.195,.195,.049);
  oval(rocket,teal,-.074,0,.359,.137,.137,.059);
  oval(rocket,white,-.115,.06,.414,.036,.026,.013);
  const jet=group(rocket,-.664,0,0);
  tube(jet,new T.MeshBasicMaterial({color:0xff771b}),-.444,.90,.015,.199);
  tube(jet,yellow,-.327,.654,.025,.148,0,.071);
  tube(jet,white,-.178,.355,.015,.108,0,.14);
  const embers=[];
  for(let i=0;i<9;i++) embers.push(oval(jet,i%3?yellow:white,0,0,.024,.063,.025,.025));

  // Tapered trails remain legible against both sky and grass.
  function ribbon(parent,c,span,arc,width) {
    const verts=[],idx=[];
    for(let i=0;i<=20;i++) {
      const r=i/20,h=width*pow(sin(pi*r),.65), y=arc*sin(pi*r);
      verts.push((r-.5)*span,y+h,0,(r-.5)*span,y-h,0);
      if(i) idx.push(i*2-2,i*2-1,i*2,i*2-1,i*2,i*2+1);
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geom.setIndex(idx);
    return part(parent,geom,c);
  }
  const gust=group(root);
  const gusts=Array.from({length:7},(_,i)=>ribbon(gust,i%3?white:mist,.64+i%3*.1,.075*cos(i*8),.028));
  const swipes=Array.from({length:3},(_,i)=>ribbon(props.push,white,1.55-i*.13,.092*(i-1),.059));
  const glints=Array.from({length:4},(_,i)=>star(props.push,i%2?yellow:white,.132,0,0,.58,4));

  return function updateDevice({kind,t,time,x,y,z,dir}) {
    const duration={glove:.68,bellows:.85,rocket:1.2,push:.42,fan:Infinity}[kind];
    if(!duration || t<0 || t>=duration) {root.visible=false; return;}
    root.visible=true;
    root.position.set(x,y,z);
    root.scale.x=dir<0?-1:1;
    for(const id in props) props[id].visible=id===kind;
    const q=t/duration;
    const size=ease(t/.082)*ease((duration-t)/.128);
    props[kind].scale.setScalar(size);
    // Scale around the tool, not the rider's center.
    props[kind].position.x=(size-1)*(kind==='rocket'?1.37:kind==='push'?1.6:2.05);
    gust.visible=kind==='fan'||kind==='bellows';
    if(kind==='fan') {
      rotor.rotation.x=t*31;
      drum.rotation.z=.031*sin(time*47);
      fan.position.y=.06*sin(t*12);
    } else if(kind==='glove'){
      const impact=ease(t/.117)*(1-ease((t-.17)/.31));
      const length=.23+.573*impact+.033*sin(40*t);
      fist.position.x=.1+length;
      fist.scale.set(1-impact*.072,1+impact*.07,1);
      fist.rotation.z=.062*sin(t*21);
      spring.scale.x=length;
      burst.visible=t>.105&&t<.32;
      burst.scale.setScalar(1.24*ease((t-.105)/.052)*ease((.32-t)/.124));
    } else if(kind==='bellows') {
      const compression=pow(.5-.5*cos(t*16),2);
      folds.scale.set(1.024-.661*compression,1+compression*.22,1+compression*.22);
      handle.position.x=-.64-.975*folds.scale.x;
      pump.rotation.z=.065*cos(t*16);
    } else if(kind==='rocket') {
      rocket.rotation.z=.054*cos(time*50);
      rocket.position.y=.033*sin(t*58);
      jet.scale.set(.90+.095*sin(t*61),1+.15*sin(t*84),1);
      embers.forEach((spark,i)=>{
        const f=(i*.282+t*(2.1+i*.08))%1;
        spark.position.x=-f*1.05;
        spark.position.y=sin(i*1.97)*(f*.33+.135);
        spark.scale.set(.089*sin(f*pi),.022,.025);
      });
    } else {
      swipes.forEach((s,i)=>{
        s.position.set(-2.11+1.6*q-.16*(i%2),(.33+.165*q)*(i-1),.54);
        s.rotation.z=(1-i)*.195;
      });
      glints.forEach((g,i)=>{
        const a=i*pi/2+.36;
        g.position.set(-1.34+.6*q+cos(a)*.53,sin(a)*(.22+q*.68),.66);
        g.scale.setScalar(sin(pi*q)*(i%2?1.25:.882));
        g.rotation.z=pi*q/2;
      });
    }
    if(gust.visible){
      const isFan=kind==='fan';
      const pulse=isFan?1:clamp(.13+sin(16*t-1.37));
      gust.scale.setScalar(size);
      gust.position.x=props[kind].position.x;
      gusts.forEach((s,i)=>{
        const f=(i*.434+t*(isFan?1.81:2.56))%1;
        s.rotation.z=(i-3)*(isFan?.04:.137);
        s.position.set((isFan?-1.93:-1.016)+(isFan?1.59:.82)*f,(i-3)*(isFan?.159+.056*f:.022+.206*f)+.051*sin(9*t+i*4),.749);
        s.scale.setScalar(pulse*sin(pi*f));
      });
    }
  };
}
