/* Soft vinyl riders. +Z faces the crowd and y=0 is the seat surface.
   Facial markings are projected over the cheek contours, so expressions
   follow the head from any camera angle without billboards or textures. */
function makeRider(id) {
  const T=THREE, V=T.Vector3, {sin,cos,PI}=Math;
  const panda=id==='panda', bunny=id==='rabbit', peng=id==='penguin',
        pig=id==='pig', sloth=id==='sloth';
  const ink=0x212032, white=0xfffbeb, apricot=0xffa631;
  const coat=panda?0x272638:bunny?0xfff3df:peng?0x213458:pig?0xff99a2:0xaf744c;
  const belly=panda||peng?white:bunny?0xfffdf7:pig?0xffc8ad:0xe8b885;
  const limb=pig?0xf98992:sloth?0x996042:coat;
  const pad=pig?0xb54760:sloth?0x633c30:0xf98a94;
  const cream=0xffedd1, face=panda?white:coat;
  const meshCache={}, materials={};
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group(); if(parent) parent.add(g); g.position.set(x,y,z); return g;
  }
  function mat(col){
    if(typeof col!=='number') return col;
    if(!materials[col]) materials[col]=new T.MeshPhongMaterial({
      color:col, specular:0x12111a, shininess:18, vertexColors:true
    });
    return materials[col];
  }
  // Cool form shadow on undersides; warmer contact shading at joints.
  function shade(geo, fn){
    const xyz=geo.attributes.position, cl=[];
    for(let i=0;i<xyz.count;i++){
      const s=fn(xyz.getX(i),xyz.getY(i),xyz.getZ(i));
      cl.push(1-.94*s,1-s,1-.77*s);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(cl,3)); return geo;
  }
  function mesh(parent,geo,color,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat(color));
    parent.add(m); m.position.set(x,y,z);
    m.castShadow=true;
    return m;
  }
  function ball(p,col,x,y,z,w,h=w,d=w,form=''){
    const n=form==='head'?44:w>=.36?28:w>=.1?20:12;
    const key=n+form;
    if(!meshCache[key]){
      const geo=new T.SphereGeometry(1,n,n*0.75);
      shade(geo,(_,v,f)=>.24*Math.max(0,-v)+(form==='body'?.44*Math.max(0,(v-.28)*1.4):0));
      if(form){
        const arr=geo.attributes.position;
        for(let i=0;i<arr.count;i++){
          const v=arr.getY(i);
          let r=1-(form==='head'?.115:form==='body'?.145:form==='ear'?-.21:form==='tuft'?.5:0)*v;
          arr.setX(i,arr.getX(i)*r); arr.setZ(i,arr.getZ(i)*r);
        }
        geo.computeVertexNormals();
      }
      meshCache[key]=geo;
    }
    const b=mesh(p,meshCache[key],col,x,y,z); b.scale.set(w,h,d); return b;
  }
  const axis=new V(0,1,0), delta=new V();
  function link(part,a,b,r){
    delta.copy(b).sub(a);
    part.position.copy(a).addScaledVector(delta,.5);
    part.scale.y=.5*delta.length()+r;
    part.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  function stroke(parent,col,points,size){
    const path=new T.CatmullRomCurve3(points);
    const geo=new T.TubeGeometry(path,points.length*2,size,8,false);
    mesh(parent,shade(geo,()=>0),col);
    for(const pt of [points[0],points[points.length-1]]) ball(parent,col,pt.x,pt.y,pt.z,size);
  }
  const root=group(), body=group(root), neck=group(body,0,1.015,.006),
        head=group(neck,0,.437,.03);
  const hrx=panda?.745:peng?.681:.718,hry=bunny?.59:.617,hrz=peng?.588:.628;
  const bw=peng?.535:bunny?.556:sloth?.598:.635;
  ball(body,coat,0,.58,0,bw,.59,.553,'body');
  ball(body,belly,0,panda?.472:.532,.152,bw*(panda?.995:.916),panda?.476:.517,.511,'body');
  ball(head,face,0,0,0,hrx,hry,hrz,'head');
  if(!sloth){
    const tail=group(body,0,.36,-.49);
    if(pig) {
      stroke(tail,coat,Array.from({length:14},(_,i)=>new V(.09*sin(i*.63),.11-.105*cos(i*.63),-.025*i)),.034);
    } else ball(tail,bunny?white:coat,0,0,-.03,bunny?.195:.154,.151,peng?.242:.173);
  }
  function front(x,y,depth=0){
    const v=y/hry, r=1-.115*v, u=x/(hrx*r);
    return new V(x,y,hrz*r*Math.sqrt(Math.max(.001,1-v*v-u*u))+depth);
  }
  function patch(par,col,x,y,rx,ry,angle=0,z=.006,shape=null) {
    const geo=new T.SphereGeometry(1,24,16), a=geo.attributes.position;
    shade(geo,(_,v)=>.105*Math.max(0,-v));
    for(let i=0;i<a.count;i++){
      let u=a.getX(i),v=a.getY(i),d=a.getZ(i);
      if(shape) v=shape(u,v);
      const P=front(x+rx*u*cos(angle)-ry*v*sin(angle), y+rx*u*sin(angle)+ry*v*cos(angle), z+.013*d);
      a.setXYZ(i,P.x,P.y,P.z);
    }
    geo.computeVertexNormals();
    const m=mesh(par,geo,col); m.castShadow=false; return m;
  }
  const gloss=new T.MeshPhongMaterial({color:0x161326,shininess:64,specular:0x665961}),
    spark=new T.MeshBasicMaterial({color:0xfffef5});
  const awake=group(head),smile=group(head),mouth=group(head),
        grin=group(head),gasp=group(head);
  // Caps and contrasting masks are molded to the same surface as the cheeks.
  if(sloth) patch(head,cream,0,-.018,.62,.505,0,.009);
  if(peng) patch(head,white,0,-.085,.579,.447,0,.008,(u,v)=>v+.15*(1-Math.exp(-18*u*u))*Math.max(0,v));
  const arms=[],ears=[];
  for(const s of [-1,1]){
    const ear=group(head,s*(bunny?.224:pig?.495:.491),bunny?.445:.407,-.103);
    ears.push({ear,s});
    if(panda){
      ball(ear,coat,0,.062,0,.206,.208,.152);
      ball(ear,0x443646,0,.069,.059,.158,.157,.109);
      patch(head,coat,.315*s,.021,.162,.217,.58*s,.008);
    }else if(bunny){
      ball(ear,coat,0,.28,0,.157,.447,.137,'ear');
      ball(ear,0xffa2ac,0,.305,.056,.105,.348,.097,'ear');
    }else if(pig){
      ball(ear,limb,0,.064,0,.166,.225,.093,'tuft');
      ball(ear,0xd95a72,0,.061,.052,.109,.149,.053,'tuft');
    }else if(sloth){
      patch(head,0x734531,.382*s,.008,.199,.138,-.4*s,.032);
    }
    const ex=(peng?.257:sloth?.307:panda?.299:.293)*s,ey=sloth?.047:.039;
    const Z=panda||sloth?.061:.041;
    const line=[];
    for(let i=-4;i<=4;i++) {
      const u=i/4;
      line.push(front(ex+u*.075,ey-.026+.063*(1-u*u),Z));
    }
    stroke(smile,panda||sloth?white:ink,line,.021);
    const at=front(ex,ey,Z-.003), eye=group(awake,at.x,at.y,at.z);
    eye.rotation.y=.35*s;
    if(panda||sloth) ball(eye,white,0,0,-.001,.087,.104,.037);
    ball(eye,gloss,0,.002,.012,.073,.094,.042);
    ball(eye,spark,-.021,.044,.049,.023);
    ball(eye,spark,.024,-.026,.052,.009);
    patch(head,pig?0xff536a:0xff98a1,(panda?.442:.414)*s,panda?-.195:-.135,.081,.042,.12*s,sloth?.034:peng?.026:.009);
    // Connected two-segment arms let the grips follow fixed rope positions.
    const upper=ball(body,limb,0,0,0,peng?.128:.168,.26,peng?.102:.171),
          lower=ball(body,limb,0,0,0,peng?.133:.164,.29,peng?.111:.163),
          paw=group(body),
          foot=group(body);
    ball(paw,pig?pad:limb,0,0,0,.166,.172,peng?.128:.163);
    if(pig) ball(paw,0x763445,0,.087,.137,.014,.048,.012);
    if(sloth) for(let j=-1;j<=1;j++) ball(paw,cream,.053*j,.073,.128,.022,.063,.026).rotation.x=-.38;
    const thigh=ball(body,peng?apricot:limb,0,0,0,.211,.27,.186);
    const fc=peng?apricot:pig?pad:limb;
    ball(foot,fc,0,0,0,peng?.217:.201,peng?.139:.244,.173);
    if(peng){
      for(let j=-1;j<=1;j++) ball(foot,apricot,j*.123,.026,.092,.097,.115,.118);
    }else if(pig){
      ball(foot,0x853044,0,.106,.136,.018,.086,.03);
    }else {
      ball(foot,pad,0,-.042,.15,.107,.084,.032);
      for(let j=-1;j<=1;j++) ball(foot,pad,j*.083,.086-.027*j*j,.149,.035,.042,.023);
    }
    arms.push({s,upper,lower,paw,foot,thigh,shoulder:new V(s*(bw-.158),.74,.053),
      hip:new V(.292*s,.337,.25),elbow:new V()});
  }
  if(!bunny){
    for(let j=0;j<2;j++){
      const tuft=ball(head,face,.022-.1*j,hry-.028-.013*j,-.034,.058,.113-.024*j,.075,'tuft');
      tuft.rotation.z=-.57-.22*j; tuft.rotation.x=-.39;
    }
  }
  if(peng){
    ball(gasp,0x672033,0,-.146,.637,.122,.091,.11);
    ball(gasp,0xed7017,0,-.208,.625,.129,.047,.117);
    ball(grin,0xed7017,0,-.114,.625,.138,.078,.13);
    ball(head,apricot,0,-.066,.632,.164,.069,.154);
  }else{
    const Y=pig?-.252:sloth?-.146:-.119;
    patch(mouth,0x672033,0,Y-.032,.131,.089,0,.037,(u,v)=>v*(.59+.25*Math.max(0,-v))+.437*u*u);
    patch(mouth,0xff6273,0,Y-.075,.074,.026,0,.052,(u,v)=>v+.26*u*u);
    patch(gasp,0x672033,0,Y-.035,.064,.071,0,.038);
    patch(gasp,0xff6273,0,Y-.072,.034,.018,0,.056);
    stroke(grin,0x542733,Array.from({length:13},(_,i)=>{
      const u=i/6-1;
      return front(.153*u,Y+.049*u*u-.006,sloth?.051:.029);
    }),.012);
    if(pig){
      ball(head,0xf2617e,0,-.084,.621,.208,.137,.117);
      ball(head,0xff8395,0,-.077,.659,.191,.125,.092);
      for(const s of [-1,1]) ball(head,0x962e50,.072*s,-.078,.742,.034,.051,.018);
    }else{
      const v=sloth?1.48:bunny?.765:1;
      ball(head,bunny?0xdb636c:ink,0,-.036,.645,.079*v,.051*v,.052*v,'ear');
    }
  }
  // Little landing rewards are attached to the moving paw/head rig.
  const shades=group(head), snack=group(body), cup=group(body);
  for(const s of [-1,1]){
    const frame=group(shades,.285*s,.034,.646);
    frame.rotation.y=s*.27;
    ball(frame,0x121427,0,0,0,.262,.206,.056);
    ball(frame,0x264873,0,.002,.026,.229,.175,.044);
    ball(frame,0x9cf2ff,-.082,.02,.07,.019,.117,.008).rotation.z=-.52;
    ball(frame,0x9cf2ff,-.023,.055,.07,.011,.086,.008).rotation.z=-.52;
    ball(frame,0x121427,s*.216,.059,-.193,.036,.035,.225).rotation.y=s*-.42;
  }
  ball(shades,0x121427,0,.073,.68,.169,.038,.033);
  function cylinder(parent,col,rb,rt,h,y) {
    return mesh(parent,shade(new T.CylinderGeometry(rt,rb,h,24),(_,v)=>.12-.13*v),col,0,y,0);
  }
  if(panda){
    cylinder(snack,0x70ad32,.053,.052,.97,-.025);
    for(const h of [-.385,-.04,.285])cylinder(snack,0xb5dd58,.058,.059,.042,h);
    ball(snack,0x4a9533,.105,.328,0,.057,.194,.026,'tuft').rotation.z=-.81;
    ball(snack,0x9aca44,.136,.284,0,.054,.17,.027,'tuft').rotation.z=-1.38;
  }else if(bunny){
    ball(snack,0xff7d1f,0,.119,0,.119,.343,.119,'tuft');
    for(const s of [-1,1]) ball(snack,0x48a637,.061*s,-.286,0,.056,.195,.032,'tuft').rotation.z=s*.426;
    ball(snack,0x83c92d,0,-.287,.006,.06,.21,.032,'tuft');
  }else if(sloth){
    cylinder(snack,0x4c991a,.019,.016,.77,.01);
    ball(snack,0x68b12b,0,.192,0,.154,.304,.038,'tuft');
    ball(snack,0xb9d532,0,.129,.03,.012,.27,.013);
    for(let i=0;i<3;i++) for(const s of [-1,1]) {
      ball(snack,0xb9d532,.05*s,.07+i*.081,.033,.009,.072,.009).rotation.z=-s*.79;
    }
  }else if(pig){
    for(const s of [-1,1])ball(snack,0xe92e31,s*.069,.138,0,.171,.213,.207,'ear');
    cylinder(snack,0x583521,.026,.02,.114,.365);
    ball(snack,0x6bba30,.096,.386,0,.052,.126,.036,'tuft').rotation.z=-1.31;
    ball(snack,0xffb6a6,.117,.24,.172,.022,.051,.011).rotation.z=.517;
  }else{
    ball(snack,0x56bec5,0,.139,0,.157,.307,.109);
    for(const s of [-1,1]){
      ball(snack,0x3672a6,s*.07,-.229,0,.066,.177,.052).rotation.z=.61*s;
      ball(snack,white,0,.307,s*.089,.042,.044,.026);
      ball(snack,ink,0,.312,s*.11,.022,.022,.012);
    }
    ball(snack,0x3672a6,.041,.116,.095,.052,.101,.021).rotation.z=.52;
  }
  cylinder(cup,0x1c9797,.13,.198,.23,0);
  cylinder(cup,cream,.203,.201,.031,.115);
  cylinder(cup,0xa74b26,.179,.179,.018,.128);
  cylinder(cup,0x0b6065,.135,.135,.047,-.12);
  ball(cup,cream,0,0,.166,.062,.061,.015);
  ball(cup,0xec632c,0,0,.177,.033,.03,.01);
  const steam=[];
  for(let i=-1;i<=1;i++) steam.push(ball(cup,white,.06*i,.28,.006,.012,.054,.016));
  // Limb targets are expressed in torso space. The paws never chase
  // springy head and ear motion while the rider is holding the swing.
  function pose({mode='swing',time=0,t=0,speed=0,lean=0,style='glide',landing=''}) {
    const air=mode==='fly', land=mode==='land', L=land?landing:'';
    const tuck=air&&style==='tuck', star=air&&style==='pose', swing=!air&&!land;
    const wave=sin(time*(sloth?1.6:bunny?3.48:2.54));
    const hit=land?Math.exp(-t*7)*sin(18*t):0;
    const pop=land?Math.min(1,t*4):0;
    const nap=L==='nap', nibble=L==='snack', sip=L==='tea';
    const munch=nibble?.5+.5*sin(time*12):sip?.5+.5*sin(time*3.24):0;
    const dazed=(air&&(tuck||speed>.76)||swing&&speed>.73)&&!sloth;
    gasp.visible=dazed; grin.visible=!dazed;
    const happy=nap||nibble||sip||L==='plant'||swing&&speed<.35||
      (sloth&&speed<.62)||air&&!dazed||L==='gym'||L==='chill'||L==='round'||L==='bounce';
    const cycle=(time*1.04+(bunny?1.77:pig?2.8:0))%5.6;
    smile.visible=happy?cycle<4.55||nap||nibble||sip:cycle<.128;
    awake.visible=!smile.visible;
    mouth.visible=!nap&&!dazed&&!(sip&&munch>.5)&&!(nibble&&munch>.7);
    body.scale.y=1-.165*hit+(nap?.024:.009)*wave;
    body.scale.x=1+.087*hit;
    body.rotation.z=L==='hero'?-.194-.046*hit:0;
    neck.rotation.x=(tuck?.26:star?-.17:air?-.14:nap?-.19:L==='hero'?.5-.46*pop:.025)
      +.022*wave-.072*lean+.11*hit+.082*munch;
    neck.rotation.z=(swing?-.084+.078*wave-.09*lean:nap?.19:L==='chill'?.23:air?.061*wave:.046*wave);
    neck.rotation.y=nap?.312:L==='hero'?-.31*pop:swing?.085*sin(time*.91):.046*wave;
    for(const {ear,s} of ears){
      ear.rotation.z=-s*(bunny?.245:pig?.833:.514)-.09*lean+(bunny?.082:.025)*sin(4*time+s);
      ear.rotation.x=bunny?-.163-.54*speed+.158*sin(4.68*time+s)+.47*hit:pig?.486+.13*sin(5*time+s):.04;
    }
    shades.visible=L==='shades';
    shades.position.y=.534*(1-pop);
    snack.visible=nibble; cup.visible=sip;
    snack.position.set(.212,(pig?.883:.889)+munch*.034,.784);
    snack.rotation.z=.495+.068*munch;
    cup.position.set(0,.947+.173*munch,.841);
    cup.rotation.x=-.36*munch;
    if(sip) steam.forEach((w,i)=>{
      const phase=(time*1.48+i*.333)%1;
      w.position.y=.185+phase*.18;
      w.position.x=(i-1)*.053+.024*sin(6.28*phase);
      w.scale.y=.042*sin(phase*PI);
    });
    for(const {s,upper,lower,paw,foot,thigh,shoulder,hip,elbow} of arms){
      const kick=sin((sloth?2.06:bunny?6.12:4.92)*time+s*1.48);
      let x=.87,y=.85/body.scale.y,z=.12;
      let fx=.37,fy=peng?.18:.251,fz=.743,splay=.264,pitch=.043;
      if(swing){
        fy+=(.5+.5*kick)*(.102+.2*speed);
        pitch+=.13*kick+.16*speed;
      }else if(air){
        if(tuck){ x=.454; y=.699; z=.689; fx=.314; fy=.612; fz=.815; pitch=.398; }
        else if(star){ x=.768; y=1.354+.06*kick; z=.16; fx=.526; fy=.051; fz=.56; splay=.579; }
        else { x=1.035; y=.815+.12*kick; z=.035; fy=.026+.084*kick; fz=.379; pitch=-.59; }
      }else{
        x=.63;y=.451;z=.339;
        if(L==='round'){ x=.87; y=.85/body.scale.y; z=.12; }
        if(L==='gym'||L==='bounce'){ x=.792; y=1.347+.071*wave; z=.18; }
        if(L==='plant'||L==='splash'){ x=.926; y=.727; z=.404; fy=.22+.165*kick; fz=.544; }
        if(L==='hero'){
          x=s===1?.736:.996; y=s===1?.327:1.024; z=s===1?.769:-.296;
          if(s===1){fx=.194; fy=.303; fz=.674;} else {fx=.701; fy=.101; fz=.299; splay=.438;}
        }
        if(L==='slide'){x=.808; y=.312; z=-.184; pitch=.112; fx=.446;}
        if(L==='shades'){x=.688; y=s===1?1.368-.74*pop:.521; z=.308;}
        if(nap||L==='chill'){ x=nap?.285:.327; y=.629+.035*wave; z=.627;}
        if(sip){x=.245; y=.923+.17*munch; z=.792;}
        if(nibble){ x=s===1?(pig?.33:.304):.489; y=s===1?(pig?.936:.758)+.031*munch:.426; z=s===1?.791:.451; }
        if(L==='hay'){x=.81; y=1.004+.187*kick; z=.215;}
      }
      paw.position.set(x*s,y,z); paw.rotation.set(.12*speed,0,-s*(y-.72));
      elbow.set((x*.55+.34)*s,(.74+y)*.5-(swing||L==='round'?.203:.115),z*.45+.043);
      link(upper,shoulder,elbow,.113); link(lower,elbow,paw.position,.122);
      foot.position.set(s*fx,fy,fz);
      foot.rotation.set(pitch,s*splay,-s*.193);
      link(thigh,hip,foot.position,.12);
    }
  }
  pose({});
  return {root,pose};
}
