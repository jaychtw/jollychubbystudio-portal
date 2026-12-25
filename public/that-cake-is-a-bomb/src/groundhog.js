// Five groundhogs share a skeleton. Vertex-painted markings, short fur and
// custom profiles keep their silhouettes soft at portrait and tabletop sizes.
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
      v=.76*v+(rand()-.5)*.45;
      const q=Math.round(255*clamp(.923+v*.34));
      grain.set([q,q,q,255],(y*256+x)*4);
    }
  }
  const fur = new T.DataTexture(grain,256,256);
  fur.wrapS = fur.wrapT = T.RepeatWrapping;
  fur.repeat.set(2.2,1.2);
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
    return mesh(parent,geo,material,col,0,0,0);
  }
  function ring(parent, x,y,z, a,b,c, width, col, material=skin) {
    const geo=new T.TorusGeometry(1,width,10,32);
    const m=mesh(parent,geo,material,col,x,y,z);
    m.scale.set(a,b,c);
    return m;
  }
  const taper=t=>.035+pow(sin(t*PI),.5);
  const point=t=>.02+pow(1-t,.68);
  const box=(x,y,z)=>[round(x,.44),round(y,.43),round(z,.45)];

  const group=joint(), rig=joint(group), body=joint(rig), head=joint(body,0,1.914,0);
  group.name=['Bella','Pippa','Momo','Theo','Bruno'][id];
  const tail=joint(body,0,.325,-.36);
  tail.scale.set(.88,1,.83);
  const eyes=[], lids=[], brows=[], arms=[], feet=[];

  // A soft pear-shaped torso, with a continuous light bib on its front.
  oval(body,0,.814,0,.569,.763,.509,(x,y,z)=>{
    const mask=(x/.751)**2+((y+.13)/.90)**2;
    return base.clone().lerp(cream,step(1.09,.94,mask)*step(.2,.5,z))
      .multiplyScalar(1.09-.34*step(.32,.83,y)-.32*step(-.48,-1,y)-.16*step(-.18,-1,z));
  },velvet,(x,y,z)=>[x*(1-.21*y),y,z*(1-.23*y)+.04],64);

  // Short, dark-tipped tail curls away behind the right haunch.
  sweep(tail,[[0,0,0],[.35,-.091,-.24],[.61,.004,-.344],[.8,.25,-.35],[.78,.39,-.29]],
    .177,(x,y)=>base.clone().lerp(dark,.13+.74*step(.09,.35,y)).multiplyScalar(.93),
    velvet,t=>.03+pow(sin(PI*(.08+.92*t)),.63),24,16);
  for(const s of [-1,1]){
    const foot=joint(rig,s*.33,.087,.135);
    foot.rotation.y=s*.21;
    feet.push(foot);
    oval(foot,0,0,.025,.164,.09,.265,shade,velvet,null,20);
    for(let j=-1;j<=1;j++){
      const len=.257-.023*abs(j);
      oval(foot,j*.087,-.011,len,.058,.059,.098,dark.clone().lerp(base,.17),velvet);
      oval(foot,j*.09,-.021,len+.078,.025,.026,.054,'#502719',skin,
        (x,y,z)=>[x*(1-.43*z),y-.19*z*z,z],10);
    }
    oval(body,s*.403,.419,-.054,.226,.305,.318,(x,y,z)=>
      base.clone().lerp(dark,.22*step(.5,-1,y)+.23*step(.2,-.8,z)),velvet,null,24)
      .rotation.z=-s*.27;
  }

  // Full cheeks, cream chin, soft warm cheek colour and shaded eye sockets.
  oval(head,0,0,0,.616,.559,.552,(x,y,z)=>{
    const ax=abs(x), front=step(.16,.63,z);
    const c=base.clone().multiplyScalar(1.07+.1*y);
    const mask=(x/.889)**2+((y+.634)/.57)**2;
    c.lerp(cream,step(1.13,.83,mask)*front);
    const blush=exp(-((ax-.643)**2/.037+(y+.213)**2/.029));
    c.lerp(rose,blush*.69*front);
    c.lerp(dark,.28*front*exp(-((ax-.455)**2/.077+(y-.118)**2/.115)));
    return c.multiplyScalar(1-.14*step(-.4,-1,y));
  },velvet,(x,y,z)=>{
    const puff=exp(-(((y+.285)/.38)**2));
    return [x*(1+.098*puff-.035*y),y,z*(1+.048*puff)];
  },72);

  for(const s of [-1,1]){
    const ear=joint(head,s*.467,.360,-.018);
    ear.rotation.y=s*.63;
    ear.rotation.z=-s*.52;
    oval(ear,0,.033,0,.158,.167,.084,dark,velvet,null,24);
    oval(ear,0,.033,.014,.146,.162,.083,base,velvet,null,24);
    oval(ear,0,.037,.071,.112,.124,.036,(x,y,z)=>
      rose.clone().lerp(dark,.22+.52*step(.4,-.85,y)),skin,null,24);
    ring(ear,0,.032,.07,.115,.128,.108,.17,base.clone().lerp(cream,.28),velvet);

    const eye=joint(head,s*.275,.038,.497);
    eyes.push(eye);
    eye.rotation.y=s*.38;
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
    const lid=joint(head,s*.275,.03,.504);
    lids.push(lid);
    lid.rotation.y=s*.38;
    sweep(lid,[[-s*.104,-.021,.01],[0,.027,.026],[s*.115,-.019,.01]],.016,
      "#331713",skin,taper,16,7);
    const arch=joint(head,s*.27,.24,.417);
    brows.push(arch);
    arch.rotation.y=s*.41;
    sweep(arch,[[-s*.087,-.009,.014],[0,.026,.019],[s*.099,-.021,.017]],
      .022,brow,skin,taper);
    // Sweep the edge of each cheek into two short tufts.
    for(let j=0;j<2;j++){
      const tuft=oval(head,s*(.559-j*.021),-.11-.099*j,.016,.112,.111,.135,
        base.clone().lerp(cream,j*.25),velvet,(x,y,z)=>[x,y*(1-.57*s*x),z*(1-.6*s*x)],12);
      tuft.rotation.z=s*(-.18-.35*j);
    }
  }
  for(let i=-1;i<=1;i++){
    const tuft=oval(head,.098*i,.525-.017*abs(i),.079,.071,.107-.024*abs(i),.085,
      base.clone().lerp(cream,.106),velvet,(x,y,z)=>[x*(1-.64*y),y,z*(1-.56*y)],14);
    tuft.rotation.z=.67+i*.28;
    tuft.rotation.x=.11;
  }

  const mouth=joint(head,0,-.252,.529);
  mouth.rotation.x=.47;
  oval(mouth,0,0,0,.153,.124,.045,'#45191C',skin,
    (x,y,z)=>[x*(1+.16*y),y+.39*x*x,z],24);
  oval(mouth,0,-.062,.025,.091,.04,.020,'#EF7276',skin,null,18);
  const teeth=joint(head,0,-.221,.615);
  for(const s of [-1,1]){
    const tooth=oval(teeth,s*.039,0,0,.037,.056,.024,'#FFF6DB',skin,box,16);
    tooth.rotation.x=.31;
    tooth.rotation.z=-s*.055;
    oval(head,s*.119,-.116,.551,.17,.11,.114,(x,y,z)=>
      milk.clone().lerp(cream,.21+.46*step(.45,-1,y)),velvet,null,28);
    for(const [x,y,z] of [[.162,-.094,.663],[.208,-.129,.646],[.145,-.151,.66]]){
      oval(head,s*x,y,z,.009,.009,.005,shade,skin,null,8);
    }
  }
  // A broad, chocolate-coloured button nose.
  oval(head,0,-.038,.653,.115,.081,.081,'#41211C',glass,
    (x,y,z)=>[x*(1+.3*y),round(y,.77),z],24);
  oval(head,-.027,-.006,.728,.032,.012,.006,'#C6866C',skin,null,12);
  for(const s of [-1,1]) oval(head,s*.054,-.065,.714,.018,.011,.007,'#281914',skin,null,10);

  for(const s of [-1,1]){
    const arm=joint(body,s*.353,1.217,.118);
    arms.push(arm);
    // The inside bend places both paws together in front of the bib.
    sweep(arm,[[0,-.005,0],[s*.064,-.145,.132],[s*.021,-.218,.285],
      [-s*.131,-.185,.398],[-s*.226,-.137,.451]],.144,
      (x,y,z)=>base.clone().lerp(dark,.08+.5*step(.225,.485,z)).multiplyScalar(.85+.22*step(-.33,-.1,y)),
      velvet,t=>.021+pow(sin(t*PI),.28)*(1.20-.39*t),22,16);
    oval(arm,-s*.232,-.137,.428,.126,.114,.104,dark.clone().lerp(base,.37),velvet,null,18);
    for(let j=-1;j<=1;j++){
      const x=-s*(.269-.017*abs(j)),y=-.122+j*.048;
      oval(arm,x,y,.487,.086,.036,.044,dark.clone().lerp(base,.29),velvet,null,12)
        .rotation.z=s*.33;
      oval(arm,x-s*.066,y-.023,.508,.029,.02,.016,'#623426',skin,null,10)
        .rotation.z=s*.38;
    }
  }

  function neckBand() {
    ring(body,0,1.415,.006,.439,.432,.408,.246,trim).rotation.x=PI/2;
    const cloth=ring(body,0,1.416,.017,.449,.444,.332,.241,accent);
    cloth.rotation.x=PI/2-.122;
    cloth.rotation.y=.055;
    const fold=ring(body,0,1.468,.012,.462,.449,.307,.201,accent);
    fold.rotation.x=PI/2-.112;
    fold.rotation.y=-.077;
    const flap=oval(body,0,1.287,.429,.26,.173,.061,accent,skin,
      (x,y,z)=>[x*(.74+.63*y),round(y,.65),z],22);
    flap.rotation.x=-.407;
    const knot=oval(body,.457,1.434,-.116,.117,.106,.13,accent);
    knot.rotation.z=-.52;
    for(let i=0;i<2;i++) {
      const bow=oval(body,.602,1.408+i*.108,-.18,.219,.083,.056,accent,skin,
        (x,y,z)=>[x,y*(1-x*x*.63),z-.58*x*x],20);
      bow.rotation.z=i?.524:-.579;
      bow.rotation.y=.316;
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
  if(id===0 || id===3) neckBand();
  if(id===1) {
    bowTie(head,.376,.391,.26,.412,-.45,.902);
    ring(body,0,1.415,0,.437,.442,.291,.182,accent).rotation.x=PI/2-.075;
    oval(body,0,1.353,.51,.062,.063,.026,'#F5B445',glass);
  }
  if(id===2) {
    const hat=joint(head,-.082,.465,-.006);
    hat.rotation.z=.19;
    oval(hat,0,0,0,.454,.104,.446,trim);
    oval(hat,-.035,.093,0,.545,.173,.489,accent,velvet,
      (x,y,z)=>[x-.29*y,y,z],36);
    oval(hat,-.076,.285,0,.036,.059,.041,trim);
    // Little pearl clasp.
    ring(body,0,1.423,0,.454,.447,.292,.164,trim).rotation.x=PI/2-.117;
    for(let j=-2;j<=2;j++) oval(body,j*.082,1.346+.007*j*j,.492-.008*j*j,
      .043,.043,.043,j?'#FFEACB':accent,glass);
  }
  if(id===3){
    const strap=ring(head,0,.253,0,.554,.501,.433,.129,'#623421');
    strap.rotation.x=PI/2+.132;
    for(const s of [-1,1]){
      const lens=joint(head,s*.194,.356,.36);
      lens.rotation.x=-.572;
      lens.rotation.y=s*.25;
      oval(lens,0,0,0,.186,.154,.089,'#4A2B22');
      ring(lens,0,0,.059,.151,.123,.144,.172,'#E9AC50',glass);
      oval(lens,0,0,.057,.14,.11,.039,(x,y)=>color('#13303D').lerp(color('#7ECCCE'),step(.74,-1,y)),glass);
      oval(lens,-.045,.04,.092,.047,.013,.009,'#BAE3EC',gleam).rotation.z=.36;
    }
    oval(head,0,.341,.401,.066,.039,.051,'#AF7334',skin,box);
  }
  if(id===4){
    bowTie(body,0,1.371,.453,0,0,1.11);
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
    tail.rotation.z=.118*sin(t*3.5)+.227*joy+.382*surprise;
    tail.rotation.y=.151*sin(t*2.2);

    head.rotation.x=-.173-.028*sin(t*2.22)*calm+.093*nibble-.082*surprise-.068*joy+.095*dive;
    head.rotation.y=.062*sin(t*1.213)*calm+.08*wiggle;
    head.rotation.z=.043*sin(t*1.76)*calm+.08*wiggle+.066*surprise;
    head.position.z=.034*calm+.041*chew-.058*surprise;
    mouth.scale.set(1-.38*surprise+.095*joy,
      1-.795*nibble+.256*surprise+.116*joy+.122*dive,1);
    teeth.position.y=-.22+.043*nibble+.027*surprise;
    teeth.scale.y=1-.55*nibble-.51*surprise;
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      lids[i].visible=squint>.54;
      eyes[i].visible=!lids[i].visible;
      eyes[i].scale.set(1+.091*surprise,1-1.29*squint+.101*surprise,.99-.31*squint);
      eyes[i].rotation.z=-s*(.071-.224*joy);
      brows[i].position.y=.239+.011*breath+.052*surprise-.022*nibble+.019*joy;
      brows[i].position.z=.427-.041*surprise+.014*nibble;
      brows[i].rotation.z=s*(.192*joy-.215*surprise)+.065*calm*sway;
      const lift=.085*breath*calm+.53*chew+.81*dive+1.34*surprise+joy*(1.19+.16*sin(t*12+s*.8));
      arms[i].rotation.set(-lift,s*(1.27*dive+.48*surprise+1.18*joy),
        s*(.029*calm+.099*chew+.103*surprise+1.179*joy),'YXZ');
      feet[i].rotation.x=.692*dive+.099*joy*(.5+.5*s*sin(t*12));
    }
  }
  pose();
  return {group,pose};
}
