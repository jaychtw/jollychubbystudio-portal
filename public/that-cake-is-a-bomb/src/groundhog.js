// Five groundhogs share an articulated rig. Hand-shaped cheeks, fur and
// broad haunches keep a compact outline in the portrait and on the table.
function makeHog(T, id = 0) {
  const coats = [
    ['#C78042','#F9D69B','#844321','#FFB0A0','#D53336','#7C181D'],
    ['#F4C88F','#FFF0CB','#B76840','#FFABA5','#FB709B','#AE325C'],
    ['#8D402A','#EBA570','#552518','#FF9B85','#B999F8','#744FA2'],
    ['#B8632D','#F6C889','#703418','#F29C7D','#458D63','#195243'],
    ['#74422F','#DCAB79','#411E17','#E68970','#358CCC','#16417B']
  ];
  const [coat,bib,shade,pink,accent,trim] = coats[id] || coats[0];
  const color = value => new T.Color(value);
  const base = color(coat), cream = color(bib), dark = color(shade);
  const rose = color(pink), brow = dark.clone().multiplyScalar(.54);
  const milk = cream.clone().lerp(color(0xfff7e0),.36);
  const {sin, cos, PI, exp, abs, pow} = Math;
  const clamp = x => Math.max(0,Math.min(1,x));
  const step = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
  const round = (x, e=.65) => Math.sign(x) * pow(abs(x),e);

  const mat = roughness => new T.MeshStandardMaterial({roughness,vertexColors:true});
  const skin = mat(.72), velvet = mat(.89), glass = mat(.24);
  const gleam = new T.MeshBasicMaterial({vertexColors:true});
  // A tiny, deterministic directional grain follows the UVs of each tuft.
  let seed=439;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const grain = new Uint8Array(256*256*4);
  for(let x=0;x<256;x++) {
    let v=0;
    for(let y=0;y<256;y++) {
      v=.81*v+(rand()-.5)*.53;
      const q=Math.round(255*clamp(.831+v*.708));
      grain.set([q,q,q,255],(y*256+x)*4);
    }
  }
  const fur = new T.DataTexture(grain,256,256);
  fur.wrapS = fur.wrapT = T.RepeatWrapping;
  fur.repeat.set(1.56,.84);
  fur.generateMipmaps = true;
  fur.magFilter=T.LinearFilter;
  fur.minFilter=T.LinearMipmapLinearFilter;
  fur.needsUpdate=true;
  velvet.map=fur;
  velvet.onBeforeCompile = shader => {
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
       float fluff=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);
       outgoingLight+=fluff*(.31*diffuseColor.rgb+vec3(.09,.05,.024));
       #include <opaque_fragment>
    `);
  };

  function joint(parent, x=0, y=0, z=0) {
    const g=new T.Group();
    g.position.set(x,y,z);
    if(parent) parent.add(g);
    return g;
  }
  function mesh(parent,geo,material,col,x,y,z){
    const {position:p}=geo.attributes;
    const c=new Float32Array(p.count*3), solid=typeof col!=='function'&&color(col);
    for(let i=0; i<p.count; ++i)
      (solid||col(p.getX(i),p.getY(i),p.getZ(i))).toArray(c,3*i);
    geo.setAttribute('color',new T.BufferAttribute(c,3));
    const m=new T.Mesh(geo,material);
    m.position.set(x,y,z);
    m.castShadow=material!==gleam;
    m.receiveShadow=material!==gleam;
    parent.add(m);
    return m;
  }
  function oval(parent, x,y,z, a,b,c, col, material=skin, shape=null, n=16){
    const rows=Math.ceil(n*.65), geo=new T.SphereGeometry(1,n,rows);
    if(shape){
      const p=geo.attributes.position;
      for(let i=0; i<p.count; ++i)
        p.setXYZ(i,...shape(p.getX(i),p.getY(i),p.getZ(i)));
      geo.computeVertexNormals();
      // Smooth the duplicate vertices along the texture seam.
      const normals=geo.attributes.normal, vec=new T.Vector3(), other=new T.Vector3();
      for(let j=0;j<=rows;j++){
        let i=j*(n+1);
        vec.fromBufferAttribute(normals,i).add(other.fromBufferAttribute(normals,i+n)).normalize();
        normals.setXYZ(i,vec.x,vec.y,vec.z);
        normals.setXYZ(i+n,vec.x,vec.y,vec.z);
      }
    }
    const m=mesh(parent,geo,material,col,x,y,z);
    m.scale.set(a,b,c);
    return m;
  }
  function sweep(parent, pts, radius, col, material=skin, profile=null, segments=15, sides=8){
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const geo=new T.TubeGeometry(path,segments,radius,sides,false);
    if(profile) {
      const p=geo.attributes.position;
      const v=new T.Vector3();
      for(let i=0;i<=segments;i++){
        const t=i/segments, origin=path.getPointAt(t), scale=profile(t);
        for(let j=0;j<=sides;++j){
          let k=i*(sides+1)+j;
          v.fromBufferAttribute(p,k).sub(origin).multiplyScalar(scale).add(origin);
          p.setXYZ(k,v.x,v.y,v.z);
        }
      }
    }
    if(profile)geo.computeVertexNormals();
    return mesh(parent,geo,material,col,0,0,0);
  }
  function ring(parent, x,y,z, a,b,c, width, col, material=skin) {
    const geo=new T.TorusGeometry(1,width,10,32);
    const m=mesh(parent,geo,material,col,x,y,z);
    m.scale.set(a,b,c);
    return m;
  }
  const taper=t=>.035+pow(sin(t*PI),.5);
  const point=t=>.025+pow(1-t,.62);
  const box=(x,y,z)=>[round(x,.44),round(y,.43),round(z,.45)];


  // The hips carry the silhouette. The head sinks into the shoulders, while
  // the wrists, feet and short brush move independently of the breathing rig.
  const group=joint(),rig=joint(group),body=joint(rig),head=joint(body,0,1.865,.023);
  group.name=['Bella','Pippa','Momo','Theo','Bruno'][id];
  const eyes=[], lids=[], brows=[], arms=[], feet=[];
  const paw=dark.clone().lerp(base,id===1?.62:.11);
  const claw=color(id===1?'#9F6845':'#48261D');
  const bellyTone=cream.clone().lerp(base,[.10,.02,.57,.20,.29][id]);
  // Feathered changes of coat colour and a low-frequency mottled undercoat
  // keep the belly and cheek markings continuous across the moving surfaces.
  function tips(x,y,z) {
    const v=13*x+2*y+7*z;
    return .043*sin(v*3.1+.7*cos(y*19))+.031*sin(7.8*v+.8*sin(y*30))+.019*cos(89*z+31*y);
  }
  function tuft(parent,x,y,z,w,h,d,yaw,lean,c,n=9){
    const lock=oval(parent,x,y,z,w,h,d,c,velvet,
      (u,v,k)=>[u*(1-.7*v),v,k*(1-.66*v)+v*v*.25],n);
    lock.rotation.set(0,yaw,lean,'YZX');
    return lock;
  }
  oval(body,0,.793,0,.739,.766,.635,(x,y,z)=>{
    const k=tips(x,y,z),front=step(.24,.53,z);
    const edge=(x/.736)**2+((y+.145)/.94)**2;
    const coatColor=base.clone().lerp(dark, .12+.19*step(.04,-.84,z)+.07*sin(7*y+2*x));
    coatColor.lerp(bellyTone,front*step(1.05,.82,edge+1.35*k));
    return coatColor.multiplyScalar(1.12+.44*k-.4*step(.24,.84,y)
      -.32*step(-.42,-1,y)-.18*step(-.18,-1,z));
  },velvet,(x,y,z)=>{
    const wide=1-.226*y+.03*exp(-((y+.58)**2)/.09);
    const lump=.0045*(sin(24*x+8*z)+sin(13*y-11*z));
    return [x*(wide+lump),round(y,.91),z*(1-.18*y+lump)+.034];
  },76);
  // Curved but blunt-tipped brush. Most of its length sits behind the haunch.
  const tail=joint(body,.349,.307,-.25);
  oval(tail,.291,.057,-.206,.345,.226,.209,
    (x,y,z)=>base.clone().lerp(dark,.33+.5*step(-.14,.87,x)).multiplyScalar(.93+.17*y),
    velvet,(x,y,z)=>[round(x,.91),y+.37*x+.26*x*x,z-.72*x],26);
  for(let j=0;j<11;j++){
    const f=j/10;
    tuft(tail,.46+.052*sin(PI*f),.172+.074*rand(),-.46+.227*f,.057+.018*rand(),
      .086+.083*rand(),.064,-.24,-.5-.37*rand(),dark.clone().lerp(base,.12+.19*rand()));
  }
  for(const s of [-1,1]){
    // Weight rests on the whole foot, with short, separated digging toes.
    const foot=joint(rig,s*.465,.084,.152);
    foot.rotation.y=s*.33;
    feet.push(foot);
    oval(foot,0,.008,.029,.197,.096,.292,paw,velvet,null,20);
    for(let j=0;j<4;j++){
      const u=j-1.5,len=.295-.032*u*u;
      oval(foot,u*.088,-.009,len,.059,.064,.117,paw,velvet,null,12);
      oval(foot,u*.096,-.031,len+.105,.033,.027,.062,claw,skin,
        (x,y,z)=>[x*(1-.42*z),y-.36*z*z,z],10).rotation.y=.14*u;
    }
    oval(body,s*.494,.44,-.008,.314,.365,.445,(x,y,z)=>
      base.clone().lerp(dark,.09+.33*step(.5,-1,y)+.23*step(.2,-.8,z)),
      velvet,(x,y,z)=>[x*(1-.13*y),y,z],30).rotation.z=-s*.21;
    for(let j=0;j<8;j++){
      const f=j/7,y=.866-f*.36;
      const x=.665+.074*sin(f*PI)+rand()*.017;
      tuft(body,s*x,y,-.04+.047*rand(),.065,.078+.026*rand(),.073,
        s*.34,s*(-2.3-.48*f),base.clone().lerp(dark,.07+rand()*.2));
    }
  }

  // A deep ruff bridges the shoulders and jaw, even with the head tilted.
  oval(body,0,1.304,.012,.544,.31,.533,(x,y,z)=>
    base.clone().lerp(bellyTone,step(.38,.89,z)).multiplyScalar(.85-.23*step(.18,.63,y)),
    velvet,(x,y,z)=>[x*(1-.146*y),y,z*(1-.14*y)],34);
  // A squared, low jaw flares under the eyes. An additional forward bulge
  // along the cheek line gives the jowls volume in the three-quarter view.
  const cheek=cream.clone().lerp(base,[.14,.035,.36,.18,.13][id]);
  oval(head,0,0,0,.643,.551,.568,(x,y,z)=>{
    const ax=abs(x), front=step(-.19,.52,z);
    const k=tips(x,y,z);
    const c=base.clone().multiplyScalar(1.07+.12*y+.52*k);
    const edge=y+.036+.19*step(.83,1.19,ax)+.051*step(.2,.4,ax);
    c.lerp(cheek,step(.08,-.061,edge+k*.74)*front);
    const blush=exp(-((ax-.718)**2/.043+(y+.221)**2/.021));
    c.lerp(rose,blush*(id===3?.17:.51)*front);
    c.lerp(dark,.32*front*exp(-((ax-.467)**2/.052+(y-.094)**2/.051)));
    return c.multiplyScalar(1-.21*step(-.51,-1,y)-.19*step(.12,-.68,z));
  },velvet,(x,y,z)=>{
    const puff=exp(-(((y+.284)/.444)**2));
    const cheeks=exp(-(((abs(x)-.58)/.45)**2));
    return [x*(1+.196*puff-.026*y),round(y,.89),
      z*(1+.186*puff*cheeks)+.024*puff];
  },80);
  for(const s of [-1,1]){
    // Groundhog ears are small, rounded and close to the crown.
    const ear=joint(head,s*.486,.298,-.046);
    ear.rotation.y=s*.57;
    ear.rotation.z=-s*.59;
    oval(ear,0,.026,0,.135,.151,.09,dark,velvet,null,24);
    oval(ear,0,.026,.014,.126,.142,.086,base,velvet,null,22);
    oval(ear,0,.036,.069,.094,.112,.04,(x,y,z)=>
      rose.clone().lerp(dark,.30+.54*step(.52,-.85,y)),skin,null,20);
    ring(ear,0,.034,.077,.095,.109,.093,.18,base.clone().lerp(cream,.15),velvet);
    for(let k=0;k<6;k++){
      const f=k/5, yy=.056-f*.339,xx=.579+.088*sin(f*2.60+.18);
      const tone=base.clone().lerp(cheek,.29*step(.18,.87,f));
      tuft(head,s*xx,yy,.112+.033*rand(),.052+.012*rand(),.08+.028*rand(),
        .101,s*.06,-s*(2.08+.29*f),tone,11);
    }


    const eye=joint(head,s*.276,.053,.554);
    eyes.push(eye);
    eye.rotation.y=s*.34;
    eye.rotation.z=-s*.071;
    oval(eye,0,0,0,.119,.147,.055,'#351D18',skin,null,24);
    oval(eye,0,-.007,.008,.113,.136,.054,'#FFF0D9',skin,null,24);
    oval(eye,-s*.009,.004,.021,.103,.13,.054,(x,y,z)=>
      color('#281314').lerp(color(id===2?'#7B4D36':'#B8672E'),.84*step(.34,-.99,y)),glass,null,24);
    oval(eye,-s*.012,.015,.043,.085,.102,.037,'#1D1111',glass,null,20);
    oval(eye,-.035,.068,.076,.030,.035,.012,'#FFFDF1',gleam);
    oval(eye,.04,-.02,.077,.012,.013,.006,'#FDE7C9',gleam,null,10);
    if(id<3){
      sweep(eye,[[s*.072,.095,.02],[s*.111,.094,.015],[s*.142,.126,.008]],.014,
        '#321A14',skin,point,8,5);
    }
    const lid=joint(head,s*.276,.044,.562);
    lids.push(lid);
    lid.rotation.y=s*.38;
    sweep(lid,[[-s*.104,-.021,.01],[0,.027,.026],[s*.115,-.019,.01]],.016,
      "#331713",skin,taper,16,7);
    const arch=joint(head,s*.27,.24,.43);
    brows.push(arch);
    arch.rotation.y=s*.39;
    sweep(arch,[[-s*.087,-.009,.014],[0,.026,.019],[s*.099,-.021,.017]],
      .022,brow,skin,taper);

    // Short guard hairs on the sides of the jaw, well behind the muzzle.
    if(id===3)for(let j=0;j<3;j++) {
      const y=-.167-j*.056;
      sweep(head,[[s*.39,y,.533-j*.006],[s*.548,y+.044,.505-j*.012],
        [s*(.731-j*.037),y+.055-.034*j,.383]],.005,
        dark.clone().lerp(cream,.127),skin,point,8,4);
    }
  }
  if(id<2)for(let j=-1;j<=1;j++) {
    tuft(head,.089*j,.518-.009*abs(j),.076,.062,.114-.026*abs(j),.082,
      .10,.86+j*.20,base.clone().lerp(cream,.085),14);
  }

  // The split incisors stay visible under the muzzle even when nibbling.
  const mouth=joint(head,0,-.258,.543);
  mouth.rotation.x=.50;
  oval(mouth,0,0,0,.215,.163,.044,'#461A1A',skin,
    (x,y,z)=>[x*(1+.22*y),y+.48*x*x,z],32);
  oval(mouth,0,-.082,.023,.107,.043,.022,'#F78080',skin,null,22);
  const teeth=joint(head,0,-.237,.625);
  oval(teeth,0,.004,-.022,.108,.069,.043,'#643829',skin,box);
  for(const s of [-1,1]){
    const tooth=oval(teeth,s*.052,0,0,.049,.08,.033,
      (x,y)=>color('#FFFDF1').lerp(color('#EACB95'),step(.18,1,y)*.65),
      skin,box,18);
    tooth.rotation.x=.18;
    tooth.rotation.z=-s*.047;
    oval(head,s*.14,-.115,.571,.189,.126,.129,(x,y,z)=>
      milk.clone().lerp(cheek,.17+.55*step(.47,-1,y)),velvet,
      (x,y,z)=>[x,y+.14*s*x,z-.23*s*x],32);
    for(const [x,y,z] of [[.182,-.089,.691],[.23,-.132,.67],[.149,-.146,.699]]){
      oval(head,s*x,y,z,.009,.009,.006,shade,skin,null,8);
    }
  }
  // Round-edged triangular nose above two ivory whisker pads.
  const noseColor=id===1?'#8B493F':'#3D211E';
  oval(head,0,-.036,.696,.109,.074,.07,noseColor,glass,
    (x,y,z)=>[x*(1+.35*y),round(y,.81),z],28);
  oval(head,-.027,-.007,.762,.031,.01,.006,'#C6866C',skin,null,12);
  for(const s of [-1,1])oval(head,s*.052,-.058,.751,.016,.011,.007,'#281914',skin,null,10);

  // Stout digging arms. Each pose brings the wrists to a different spot on
  // the bib. Wrist space is local to the shoulder so the claws rise together.
  for(const s of [-1,1]){
    const low=[0,.035,.16,.295,.125][id], spread=[0,.012,.093,.22,.158][id];
    const arm=joint(body,s*.459,1.166,.143);
    arms.push(arm);
    const wx=-s*(.302-spread), wy=-.168-low, wz=.55-.48*spread;
    sweep(arm,[[0,0,0],[s*.089,-.121-.44*low,.107],
      [s*(.084+.17*spread),-.235-.47*low,.28],
      [s*(-.065+.6*spread),-.241-.78*low,.438],[wx,wy,wz]],.162,
      (x,y,z)=>base.clone().lerp(dark,.06+.54*step(.30,.54,z))
        .multiplyScalar(.83+.23*step(-.51,-.09,y)),
      velvet,t=>.025+pow(sin(t*PI),.30)*(1.41-.52*t),24,20);
    const wrist=joint(arm,wx,wy,wz);
    wrist.rotation.z=s*[.14,.24,.55,1.22,.45][id];
    wrist.rotation.y=-s*.18;
    oval(wrist,0,0,0,.151,.117,.105,paw,velvet,null,20);
    for(let j=0;j<4;j++){
      const f=j-1.5,u=.104-.013*f*f;
      oval(wrist,-s*u,.049*f,.039,.071,.034,.05,
        paw.clone().lerp(base,.12),velvet,null,12).rotation.z=s*.074*f;
      oval(wrist,-s*(u+.062),.052*f-.011,.057,.047,.017,.025,claw,skin,
        (x,y,z)=>[x,y*(1+.38*s*x)-.57*x*x,z*(1+.34*s*x)],10).rotation.z=s*.16;
    }
  }
  // The knitted scarf wraps round both shoulders and hangs over the bib.
  function scarf(){
    const wool=color(accent);
    // Knit ribs are part of each rolled edge, so they follow the bend.
    for(let j=0;j<2;j++){
      const geo=new T.TorusGeometry(1,.236,14,144);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=Math.atan2(p.getY(i),p.getX(i));
        const k=1+.011*cos(36*a+6*p.getZ(i));
        p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i));
      }
      geo.computeVertexNormals();
      const hem=color(trim);
      const band=mesh(body,geo,velvet,(x,y,z)=>wool.clone().lerp(hem,
        .14*(1-j)+.27*step(-.4,-.99,cos(36*Math.atan2(y,x)+6*z))),
        0,1.296+j*.104,.014);
      band.scale.set(.533,.527,.413);
      band.rotation.x=PI/2-.091;
      band.rotation.y=.051-j*.068;
    }
    const ends=joint(body,.304,1.371,.536);
    ends.rotation.z=.14;
    const fold=(u,v,k)=>[.105*round(u,.5)+.021*sin(PI*v),-.348+.35*round(v,.45),
      .136*(1-v)*.5+.066*round(k,.7)+.05*(1-v*v)];
    oval(ends,0,0,0,1,1,1,(x,y)=>wool.clone().lerp(color(trim),.33*(cos(57*x)**10+cos(34*y)**12)),
      velvet,fold,42);
    for(let i=-3;i<=3;i++)
      sweep(ends,[[i*.028,-.673,.13],[i*.028,-.715,.139],[i*.032,-.793+.018*rand(),.131]],
        .016,i%2?wool:color(trim).lerp(wool,.62),velvet,t=>1-.23*t,6,6);
    oval(body,.482,1.354,-.235,.155,.128,.136,accent,velvet);
    for(const i of [-1,1]){
      const end=oval(body,.678,1.356+i*.053,-.268,.185,.068,.067,accent,velvet,
        (x,y,z)=>[x,y*(1-.6*x*x),z-.52*x*x],18);
      end.rotation.z=i*.4;
    }
  }
  function kerchief() {
    const band=ring(body,0,1.34,.014,.513,.504,.347,.219,accent);
    band.rotation.x=PI/2-.131;
    oval(body,0,1.144,.581,.54,.238,.051,
      (x,y)=>color(accent).lerp(color(trim),.12+.27*pow(cos(y*16-abs(x)*5),8)),
      velvet,(x,y,z)=>[round(x,.77)*(.69+.745*y),round(y,.69),z-1.93*y-5.1*x*x*(1+.87*y)],34);
    oval(body,.49,1.325,-.232,.163,.15,.13,accent);
    for(const i of [-1,1]){
      const end=oval(body,.696,1.326+i*.077,-.23,.206,.086,.057,accent,skin,
        (x,y,z)=>[x,y*(1-x*x*.66),z-.58*x*x],20);
      end.rotation.z=i*.51;
    }
  }

  function bowTie(parent,x,y,z,yaw,roll,scale=1) {
    const knot=joint(parent,x,y,z);
    knot.rotation.y=yaw;
    knot.rotation.z=roll;
    knot.scale.setScalar(scale);
    for(const s of [-1,1]){
      oval(knot,s*.139,0,0,.14,.124,.068,accent,skin,
        (x,y,z)=>[round(x),round(y)*(.807+.405*s*x),z],18).rotation.z=s*.152;
      sweep(knot,[[s*.059,0,.064],[s*.119,.022,.072],[s*.184,.043,.063]],
        .011,trim,skin,taper,8,6);
    }
    oval(knot,0,0,.038,.073,.075,.074,accent,skin,box);
  }
  if(id===0)scarf();
  if(id===1){
    bowTie(head,.394,.403,.255,.47,-.413,1);
    ring(body,0,1.336,.009,.506,.495,.302,.163,accent).rotation.x=PI/2-.094;
    ring(body,0,1.209,.57,.083,.084,.102,.17,'#C7862D',glass);
    oval(body,0,1.209,.572,.082,.083,.032,'#FFBE47',glass);
  }
  if(id===2){
    const hat=joint(head,-.072,.466,-.006);
    hat.rotation.z=.20;
    oval(hat,0,0,0,.484,.106,.468,trim);
    oval(hat,-.032,.092,0,.59,.171,.507,accent,velvet,
      (x,y,z)=>[x-.34*y,y,z],36);
    oval(hat,-.076,.279,0,.036,.064,.041,trim);
    for(let j=-9;j<=9;j++){
      const a=j*.182;
      oval(body,(.535+.029*cos(a))*sin(a),1.377-.136*cos(a),.571*cos(a),.057,.057,.058,
        color(accent).lerp(milk,j%2?.17:.035),glass,null,12);
    }
  }
  if(id===3){
    kerchief();
    const strap=ring(head,0,.253,0,.573,.514,.433,.129,'#623421');
    strap.rotation.x=PI/2+.132;
    for(const s of [-1,1]){
      const lens=joint(head,s*.203,.399,.366);
      lens.rotation.x=-.572;
      lens.rotation.y=s*.25;
      oval(lens,0,0,0,.186,.154,.089,'#4A2B22');
      ring(lens,0,0,.059,.151,.123,.144,.172,'#E9AC50',glass);
      oval(lens,0,0,.057,.14,.11,.039,(x,y)=>color('#13303D').lerp(color('#7ECCCE'),step(.74,-1,y)),glass);
      oval(lens,-.045,.04,.092,.047,.013,.009,'#BAE3EC',gleam).rotation.z=.36;
    }
    oval(head,0,.366,.411,.066,.039,.051,'#AF7334',skin,box);
  }
  if(id===4){
    bowTie(body,0,1.241,.546,0,0,1.14);
    const hat=joint(head,.013,.468,-.013);
    hat.rotation.z=-.14;
    oval(hat,0,.038,0,.398,.152,.377,'#FFEDCE',skin,box,28);
    ring(hat,0,-.011,0,.386,.355,.284,.093,accent).rotation.x=PI/2;
    for(let j=0;j<7;j++) {
      const a=2*PI*j/7;
      oval(hat,.279*sin(a),.221+.017*sin(3*a),.246*cos(a),
        .203,.191,.209,'#FFF8E9',skin,null,20);
    }
    oval(hat,0,.309,0,.317,.178,.309,'#FFF8E9',skin,null,22);
  }

  // Bake static details together per moving part and material. No additional
  // geometry utilities or loaders are required in the offline version.
  function bake(root){
    const batches=new Map();
    for(const obj of [...root.children]){
      if(obj.isGroup) { bake(obj); continue; }
      let batch=batches.get(obj.material);
      if(!batch) batches.set(obj.material,batch=[]);
      batch.push(obj);
    }
    for(const [material, batch] of batches) {
      if(batch.length<2) continue;
      let vertices=0,indices=0;
      for(const m of batch) {
        vertices+=m.geometry.attributes.position.count;
        indices+=m.geometry.index.count;
      }
      const geometry=new T.BufferGeometry();
      const ids=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
      for(const key of ['position','normal','color','uv']) {
        const size=key==='uv'?2:3;
        geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(vertices*size),size));
      }
      let vi=0,ii=0;
      for(const m of batch){
        m.updateMatrix();
        const g=m.geometry.applyMatrix4(m.matrix);
        for(const key in geometry.attributes) {
          const attr=geometry.attributes[key];
          attr.array.set(g.attributes[key].array,vi*attr.itemSize);
        }
        for(const index of g.index.array) ids[ii++]=index+vi;
        vi+=g.attributes.position.count;
        root.remove(m);
        g.dispose();
      }
      geometry.setIndex(new T.BufferAttribute(ids,1));
      const merged=new T.Mesh(geometry,material);
      merged.castShadow=merged.receiveShadow=material!==gleam;
      root.add(merged);
    }
  }
  bake(group);
  rig.scale.setScalar(id===4 ? .91 : id===2 ? .963 : 1);

  function pose(time=0,dive=0,chew=0,surprise=0,joy=0){
    const t=time+.71*id;
    const breath=sin(t*2.64), sway=sin(t*1.74);
    const calm=1-Math.max(dive,chew,surprise,joy);
    const nibble=chew*(.5+.5*cos(time*32));
    const wiggle=joy*sin(t*12);
    const eyelid=(t+.11*sin(t*1.82))%3.83;
    const blink=step(.077,.017,abs(eyelid-2.133));
    const squint=clamp(Math.max(blink*.978,chew*.829,joy*.725)*(1-surprise));
    body.position.y=.012*breath*calm-.028*nibble+.032*wiggle+.023*surprise;
    body.scale.y=1+.006*breath*calm+.022*surprise;
    body.rotation.z=.015*sway*calm+.033*wiggle;
    tail.rotation.z=.083*sin(t*3.5)+.146*joy+.21*surprise;
    tail.rotation.y=.083*sin(t*2.2);

    head.rotation.x=-.185-.028*sin(t*2.22)*calm+.093*nibble-.082*surprise-.068*joy+.095*dive;
    head.rotation.y=.062*sin(t*1.213)*calm+.08*wiggle;
    head.rotation.z=.043*sin(t*1.76)*calm+.08*wiggle+.066*surprise;
    head.position.z=.034*calm+.041*chew-.058*surprise;
    mouth.scale.set(1-.38*surprise+.095*joy,
      1-.795*nibble+.256*surprise+.116*joy+.122*dive,1);
    teeth.position.y=-.237+.038*nibble+.006*surprise;
    teeth.scale.y=1-.35*nibble-.16*surprise;
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      lids[i].visible=squint>.54;
      eyes[i].visible=!lids[i].visible;
      eyes[i].scale.set(1+.091*surprise,1-1.29*squint+.101*surprise,.99-.31*squint);
      eyes[i].rotation.z=-s*(.071-.224*joy);
      brows[i].position.y=.239+.011*breath+.052*surprise-.022*nibble+.019*joy;
      brows[i].position.z=.44-.041*surprise+.014*nibble;
      brows[i].rotation.z=s*(.192*joy-.215*surprise)+.065*calm*sway;
      const lift=.085*breath*calm+.31*chew+.88*dive+1.11*surprise+joy*(1.19+.16*sin(t*12+s*.8));
      arms[i].rotation.set(-lift,s*(1.27*dive+.48*surprise+1.18*joy),
        s*(.029*calm+.099*chew+.103*surprise+1.179*joy),'YXZ');
      feet[i].rotation.x=.692*dive+.099*joy*(.5+.5*s*sin(t*12));
    }
  }
  pose();
  return {group,pose};
}
