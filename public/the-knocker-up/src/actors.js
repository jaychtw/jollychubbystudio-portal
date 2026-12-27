/* The residents and their constable. Sculpted in local metres, batched by joint.
   +Y up, +Z out of the window. Movement follows the shift clock only. */
;(() => {
  const T=THREE, V=T.Vector3, {PI,sin,cos,min,max,abs,sqrt}=Math, TAU=PI*2,
    sat=x=>min(1,max(0,x)), smooth=x=>sat(x)**2*(3-2*sat(x)),
    fade=(a,b,t)=>smooth((t-a)/(b-a)),
    arc=(a,b,c,d,t)=>fade(a,b,t)*(1-fade(c,d,t)),
    rgb=x=>new T.Color(x), tint=(x,k)=>rgb(x).multiplyScalar(k),
    sides=[-1,1], up=new V(0,1,0);
  const ink=0x25171c, gold=0xe5ae51, glint=0xffefbe, enamel=0xfbf0da,
    midnight=0x18263b, blue=0x243957, coal=0x131722;
  const material=new T.MeshPhongMaterial({
    vertexColors:true, shininess:18, specular:0x15100d,
    side:T.DoubleSide
  });
  // Damp the specular response on cloth and keep facial features legible
  // under a cool overcast sky. Colors remain coupled to daylight and fog.
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vSculpt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSculpt = position;');
    shader.fragmentShader='varying vec3 vSculpt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight += diffuseColor.rgb * vec3(.21,.16,.135);
      float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
      float hatch = dot(vSculpt, vec3(431.,-795.,327.));
      float tooth = sin(hatch)*cos(572.*vSculpt.y+238.*vSculpt.x);
      outgoingLight *= 1. - .58 * pow(clamp(edge,0.,1.),3.25)
        + .095 * tooth * (1.-smoothstep(.6,3.9,fwidth(hatch)));
      #include <opaque_fragment>`);
  };
  function joint(parent,x=0,y=0,z=0){
    const g=new T.Group(); g.position.set(x,y,z); if(parent) parent.add(g);
    return g;
  }
  // Indexed sweeps avoid one draw call per button, eyelid or pinstripe.
  class Sculpt {
    constructor(){this.xyz=[];this.colors=[];this.indices=[]}
    face(n,rows,fn){
      const start=this.xyz.length/3;
      for(let j=0;j<rows;j++) for(let i=0;i<n;i++){
        const [x,y,z,c]=fn(i*TAU/n,j,i);
        this.xyz.push(x,y,z); this.colors.push(c.r,c.g,c.b);
        if(j){
          const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;
          this.indices.push(a,b,a+n,b,b+n,a+n);
        }
      }
      return this;
    }
    // Row = y, horizontal radius, depth radius, z offset, x offset, tint.
    loft(rows,color,n=20,paint=null){
      const base=rgb(color);
      return this.face(n,rows.length,(a,j,i)=>{
        const [y,w,d=w,z=0,x=0,k=1]=rows[j],
          c=base.clone().multiplyScalar(k*(.90+.1*cos(a)));
        let v=[x+w*sin(a),y,z+d*cos(a),c];
        if(paint)paint(v,a,j,i);
        return v;
      });
    }
    oval(x,y,z,w,h,d,col,rz=0,rx=0,ry=0,n=12){
      const c=rgb(col), m=max(5,n*.625|0);
      const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
      const v=new V();
      return this.face(n,m+1,(a,j)=>{
        const b=(j/m-.5)*(PI-.001), r=cos(b);
        v.set(sin(a)*r*w,sin(b)*h,cos(a)*r*d).applyMatrix4(transform);
        return [v.x,v.y,v.z,c.clone().multiplyScalar(.95+.22*sin(b)+.08*cos(a))];
      });
    }
    // Variable radius sweep. Transport the section normal along the path.
    tube(path,col,n=7){
      const color=rgb(col),p=path.map(v=>new V(...v));
      const t=new V(),u=new V(),v=new V();
      return this.face(n,p.length,(a,j,i)=>{
        if(i===0){
          t.subVectors(p[min(p.length-1,j+1)],p[max(j-1,0)]).normalize();
          if(!j)u.set(0,0,1);
          if(abs(u.dot(t))>.995)u.set(1,0,0);
          u.addScaledVector(t,-u.dot(t)).normalize();
          v.crossVectors(t,u);
        }
        const r=path[j][3],s=p[j].clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
        return [s.x,s.y,s.z,color.clone().multiplyScalar((path[j][4]??1)*(.85+.15*cos(a)))];
      });
    }
    box(x,y,z,w,h,d,col,rz=0,rx=0){
      const c=rgb(col),v=new V(),m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz)).setPosition(x,y,z);
      const g=new T.BoxGeometry(w,h,d);
      const i=this.xyz.length/3;
      for(let j=0;j<24;j++){
        v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);
        this.xyz.push(v.x,v.y,v.z);this.colors.push(c.r,c.g,c.b);
      }
      for(const j of g.index.array)this.indices.push(i+j);
      return this;
    }
    build(parent,x=0,y=0,z=0){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      g.setIndex(this.indices);g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
  }
  const profiles=[
    // Skin, hair, eyes, shirt, stripes / piping, face width, torso width
    [0xe19466,0x49251b,0x4e655a,blue,midnight,1.02,1.10], // constable
    [0xedab7c,0x7d6652,0x477277,0xbcb49f,0x796f62,.98,1.04],
    [0xe3915d,0x3d2119,0x4b3b25,0xf4eee1,0x416082,1.07,1.18],
    [0xf4b77d,0x915329,0x4c805d,0xe2c49c,0xf9e7c5,.91,.90],
    [0xe7a376,0x3f241c,0x496079,0x7891a4,0xabc3c9,.89,.90],
    [0xf0a377,0x794734,0x607452,0xa43f64,0xf1a3ac,1.04,1.03],
    [0xba7250,0x301e18,0x5f3a1c,0x6b837f,0xd5d5ad,1.0,1.06]
  ];
  function hairdo(b,id,hair){
    const hi=tint(hair,1.8),shadow=tint(hair,.48);
    b.oval(0,.05,-.079,.23,.238,.172,hair,0,0,0,18);
    for(const s of sides){
      b.oval(s*.205,.065,-.018,.04,.12,.106,hair,s*.12);
      b.oval(s*.212,-.013,.072,.02,id===6?.12:.055,.04,hair,-s*.17);
    }
    if(!id){ // Metropolitan custodian helmet: comb, raised crown, brim and star plate.
      b.loft([[.112,.235,.247,.003,0,.45],[.123,.299,.322,.043],[.136,.299,.32,.043,0,1.5],
        [.155,.26,.262,.008],[.18,.26,.262,.006],[.191,.253,.25],[.267,.24,.235],
        [.333,.213,.207],[.414,.149,.149],[.439,.087,.094],[.447,.01]],midnight,32,
        (p,a,j)=>{if(j<=3)p[1]-=.04*max(0,cos(a))**4});
      b.loft([[.149,.268,.269,.005],[.167,.268,.269,.005],[.174,.265,.266,.005]],coal,26);
      b.loft([[.172,.267,.269,.005],[.18,.267,.269,.005]],gold,26);
      b.oval(0,.448,0,.098,.025,.098,coal);
      b.oval(0,.464,0,.056,.024,.056,gold);
      b.oval(0,.275,.215,.058,.066,.036,midnight);
      for(let k=0;k<10;k++){
        const a=k*PI/10;
        b.oval(0,.27,.252,.013,.095,.012,k%2?gold:glint,a,-.295,0,7);
      }
      b.oval(0,.27,.261,.061,.067,.019,0x7d492a);
      b.oval(0,.27,.268,.054,.059,.016,gold);
      b.oval(0,.27,.272,.044,.048,.016,midnight);
      for(let i=-1;i<=1;i++)b.box(i*.021,.27,.29,.014,i===0?.056:.042,.006,glint,i*-.25);
      for(const s of sides)b.oval(s*.256,.147,.017,.018,.031,.032,gold);
    } else if(id===2||id===3||id===6){
      const main=id===2?0x496b87:id===6?0x922934:0xf7ddac, line=id===6?0xe3a15d:enamel;
      b.loft([[.132,.23,.22,0,0,.4],[.152,.243,.231],[.171,.25,.237],[.222,.25,.228],
        [.272,.228,.204,-.01,.021],[.32,.182,.165,-.027,.057],[.353,.137,.119,-.058,.098],
        [.372,.086,.082,-.070,.133],[.383,.008,.008,-.079,.139]],main,28,
        (v,a,j)=>{if(j>3){v[0]+=.002*cos(a*8);v[2]+=.003*sin(a*8)}v[1]+=.032*sin(a)});
      for(const y of [.16,.193,.245,.29]){
        if(id!==2&&y>.2)continue;
        let rad=y<.22?.25:y<.26?.247:.221, x=y<.22?0:y<.26?.013:.042;
        b.loft([[y,rad,rad*.946,0,x],[y+.006,rad+.004,rad*.946+.004,0,x],[y+.021,rad+.002,rad*.946+.002,0,x]],line,28,
          (p,a)=>{p[1]+=.032*sin(a)});
      }
      b.tube([[.06,.282,-.09,.1],[.147,.289,-.11,.103],[.24,.277,-.13,.08],[.317,.228,-.122,.058],
        [.359,.157,-.105,.043],[.361,.087,-.078,.009]],main,14);
      b.oval(.362,.074,-.075,.05,.054,.05,line);
    } else if(id===5){
      // A houseful of rose-coloured rollers.
      b.oval(0,.19,-.051,.276,.161,.23,hair);
      for(let i=-3;i<=3;i++){
        let a=i*.47,x=.23*sin(a),z=.221*cos(a),y=.147+.056*cos(a),r=i%2?.065:.057;
        b.oval(x,y,z-.037,r*1.32,r*1.3,r,hair);
        b.oval(x,y,z+.002,r,r,r,hi);
        b.oval(x,y,z+.021,r*.94,r*.97,r,0xba426c);
        b.oval(x,y,z+.033,r*.89,r*.91,r,0xf798a0);
        b.oval(x,y,z+.074,r*.53,r*.54,.04,0x69344a);
      }
      for(const s of sides){
        b.oval(s*.222,.068,.089,.06,.061,.056,shadow);
        b.oval(s*.247,.067,.111,.053,.056,.05,0xb94164);
        b.oval(s*.261,.067,.134,.041,.046,.044,0xfba4ae);
        b.oval(s*.268,.068,.163,.026,.027,.02,0x63283f);
      }
    } else if(id===4){
      b.oval(0,.153,.027,.225,.151,.18,hair,0,0,0,18);
      for(let i=-3;i<=3;i++){
        let x=.055*i, y=.24-.009*i*i;
        b.tube([[x*.65,y-.076,.077,.079],[x,y,.076,.083],[x+.078,y+.08,.068,.047],
          [x+.075,y+.14,.084,.017],[x+.034,y+.18,.111,.001]],i%2?hair:hi,12);
        b.tube([[x-.047,y-.04,.143,.001],[x-.021,y-.006,.157,.021],[x+.047,y+.016,.155,.022],
          [x+.113,y+.056,.173,.001]],i%2?hi:hair);
      }
      b.tube([[-.133,.218,.148,.056],[-.057,.179,.189,.043],[.031,.149,.219,.022],[.041,.07,.223,.001]],hair,10);
    } else {
      for(const s of sides){
        for(let i=0;i<4;i++){
          const x=s*(.162+.018*i),y=.16-.021*i;
          b.tube([[x,y-.058,.103,.002],[x,y,.11,.057],[x+s*.036,y+.071,.061,.052],[x+s*.048,y+.073,-.096,.024],
            [x+s*.011,y+.023,-.172,.001]],i%2?hair:hi,10);
        }
        b.oval(s*.204,-.066,.029,.032,.086,.057,hair,-.24*s);
      }
      b.tube([[-.193,.17,.084,.05],[-.122,.235,.108,.037],[-.017,.267,.091,.018],
        [.089,.238,.083,.003]],hi,9);
    }
  }
  function portrait(parent,id){
    const [skin,hair,iris,,,width]=profiles[id],s=joint(parent),
      blush=rgb(skin).lerp(rgb(0xc23b27),.53),shade=tint(skin,.42),
      nighthair=tint(hair,.56), eyes=[],lids=[],brows=[],moustache=id===0||id===2||id===6;
    s.scale.x=width;
    const jaw=[1.1,1.01,1.1,.91,.84,1.04,1.03][id];
    const mask=[
      [-.274,.016,.021,.094,0,.42],[-.266,.087*jaw,.092,.085,0,.63],
      [-.236,.143*jaw,.141,.056],[-.216,.16*jaw,.154,.054],[-.181,.175*jaw,.166,.036],
      [-.158,.184*jaw,.181,.021],[-.12,.199,.203,.008],[-.074,.216,.213,-.002],
      [-.035,.225,.21,-.005],[.013,.224,.202,-.01],[.05,.222,.205,-.011],
      [.082,.221,.217,-.009],[.113,.216,.22,-.006],[.17,.205,.207,-.011],
      [.217,.168,.168,-.021],[.259,.103,.104,-.036],[.274,.014,.017,-.029]];
    const strength=(x,y,r)=>Math.exp(-(x*x+y*y)/r);
    // Local vertex painting: compressed eye sockets, cheek flush and beard shadow.
    const face=new Sculpt();
    face.loft(mask,skin,36,(v,a,j)=>{
      const [x,y,z,c]=v,d=abs(x);
      if(z<.001)return;
      const cheek=strength(d-.137,y+.057,.0027), eye=strength(d-.094,y-.04,.0033);
      v[2]+=.026*cheek-.018*eye+.012*strength(d-.117,y+.16,.004);
      c.lerp(blush,cheek*.94).multiplyScalar(1-.54*eye);
      if(j<=5&&id!==5)c.lerp(rgb(hair),id===1||id===6?.35:.11);
    });
    for(const side of sides){
      // Outer helix, ear bowl, folded lobe.
      face.oval(side*.226,-.028,.003,.052,.078,.039,blush,-side*.32);
      face.oval(side*.239,-.027,.023,.033,.051,.027,shade,-side*.32);
      face.oval(side*.215,-.041,.036,.024,.043,.023,skin,-side*.22);
      face.oval(side*.221,-.081,.018,.034,.035,.03,skin);
      if(id===5)face.oval(side*.232,-.112,.046,.023,.025,.022,gold);
      const x=side*.094;
      face.oval(x,.019,.177,.086,.067,.032,shade,.22*side);
      face.oval(x,.018,.18,.084,.051,.039,blush,.22*side);
      face.tube([[x-.055*side,-.015,.212,.002],[x,-.032,.205,.006],
        [x+.046*side,-.025,.174,.005],[x+.082*side,-.005,.136,.001]],shade,6);
      face.tube([[.062*side,-.057,.218,.002],[.101*side,-.084,.204,.005],
        [.124*side,-.12,.179,.003],[.126*side,-.155,.167,.001]],shade,6);
      const closed=new Sculpt();
      closed.tube([[-.057*side,.002,.007,.001],[-.033*side,-.006,.019,.005],[0,-.013,.021,.006],
        [.041*side,-.008,.016,.005],[.073*side,.005,-.012,.001]],nighthair);
      const lid=closed.build(s,x,.035,.205);lid.rotation.y=side*.29;
      lids.push(lid);
      const e=new Sculpt();
      e.oval(0,0,-.006,.076,.062,.044,ink);
      e.oval(0,-.002,-.002,.072,.057,.046,enamel,0,0,0,16);
      e.oval(-side*.009,-.007,.035,.034,.041,.017,ink);
      e.oval(-side*.009,-.009,.039,.031,.036,.016,iris);
      e.oval(-side*.01,-.005,.049,.019,.028,.009,coal);
      e.oval(.001-side*.01,.009,.057,.007,.009,.003,0xffffff,0,0,0,8);
      e.oval(-.014-side*.01,-.019,.055,.004,.004,.002,enamel,0,0,0,7);
      const eye=e.build(s,x,.032,.194); eye.rotation.y=side*.29;
      eyes.push(eye);
      const brow=new Sculpt(), thickness=id===5?.018:.026;
      brow.tube([[-.087*side,0,.002,.008],[-.066*side,0,.004,thickness],
        [-.024*side,.008,.005,thickness*1.06],[.042*side,.011,-.011,thickness*.87],
        [.072*side,.003,-.027,thickness*.55],[.103*side,-.015,-.052,.002]],nighthair,10);
      brow.tube([[-.058*side,.01,.021,.003],[-.013*side,.021,.018,.007],
        [.049*side,.023,.002,.001]],hair);
      brows.push(brow.build(s,x,.096,.217));
      if(moustache){
        const r=id===6?.032:.043;
        face.tube([[.001*side,-.078,.238,.022],[.038*side,-.082,.25,r],
          [.09*side,-.084,.236,r*.93],[.134*side,-.101,.217,r*.67],
          [.169*side,id===0?-.085:-.135,.206,.016],[.19*side,id===0?-.034:-.154,.222,.001]],hair,12);
        face.tube([[.021*side,-.083,.279,.001],[.06*side,-.073,.28,.006],
          [.12*side,-.084,.256,.002]],tint(hair,1.84));
      }
      if(id===1){
        const rim=[];
        for(let k=0;k<=23;k++){
          const a=TAU*k/23;
          rim.push([side*(.094+.081*sin(a)),.022+.077*cos(a),.257-.024*sin(a),.006]);
        }
        face.tube(rim,0x594338,7);
        face.tube([[side*.011,.03,.263,.005],[side*.025,.036,.276,.006],[0,.05,.271,.007]],gold);
        face.tube([[side*.17,.026,.23,.006],[side*.209,.023,.146,.006],
          [side*.228,.05,.041,.005],[side*.239,.021,-.014,.003]],0x584732);
        face.tube(rim.slice(19),0xd9b776,5);
      }
      if(id===6){
        face.tube([[.19*side,.018,.055,.025],[.19*side,-.075,.076,.044],
          [.15*side,-.16,.106,.042],[.094*side,-.22,.114,.033],[0,-.239,.14,.032]],hair,10);
        face.tube([[.196*side,-.075,.11,.002],[.17*side,-.144,.129,.007],
          [.095*side,-.211,.142,.002]],tint(hair,2.35));
      }
      if(id===3||id===4){
        for(let j=0;j<4;j++)face.oval(side*(.101+.016*j),-.048-(j%2)*.017,.206-j*.009,
          .005,.004,.005,shade,0,0,0,6);
      }
    }
    // A flush running from the bridge down to the nose tip.
    face.loft([[-.076,.009,.02,.232,0,.5],[-.066,.042,.046,.244,0,.7],
      [-.043,.062,.066,.248],[-.021,.056,.066,.248],[.018,.039,.054,.222],[.076,.032,.027,.193],
      [.108,.014,.021,.194]],skin,19,(v,a,j)=>v[3].lerp(blush,max(0,.92-j*.16)));
    for(const side of sides){
      face.oval(side*.049,-.048,.234,.033,.027,.04,blush);
      face.oval(side*.047,-.063,.257,.015,.009,.011,shade,.12*side);
    }
    face.oval(.009,-.023,.312,.017,.006,.004,tint(skin,1.4));
    if(id===1||id===4||id===0)
      for(const y of [.127,.153])face.tube([[-.103,y-.009,.181,.001],[-.044,y,.206,.004],
        [.039,y+.001,.207,.004],[.105,y-.007,.181,.001]],tint(skin,.55),6);
    hairdo(face,id,hair);
    face.build(s);
    const m=new Sculpt();
    m.oval(0,0,-.006,.12,.081,.028,id===5?0xb9313f:0xab503b,0,0,0,18);
    m.oval(0,0,0,.11,.072,.026,0x371720,0,0,0,18);
    m.oval(0,.005,.007,.09,.045,.02,0x200f18);
    m.oval(0,-.042,.016,.067,.024,.014,0xe3646a);
    m.oval(0,.039,.018,.086,.024,.014,enamel);
    const mouth=m.build(s,0,-.145,.20);
    const foam=new Sculpt();
    for(let j=-7;j<8;j++){
      const a=j*.183;
      foam.oval(.17*sin(a),-.251+.18*(1-cos(a)),.216*cos(a)+.027,.047,.046,.045,
        j%2?enamel:0xe2e5dd,0,0,0,8);
    }
    const soap=foam.build(s);soap.visible=false;
    return {head:s, express(t,anger,sleep,smile,speech,shaving=false){
      const blink=1-sat((cos(t*2.9+id*2)-.989)*140);
      for(let i=0;i<2;i++){
        const side=sides[i],eye=eyes[i],b=brows[i];
        eye.scale.y=max(.04,(1-.18*anger-.31*smile)*(1-.95*sleep)*blink);
        eye.visible=eye.scale.y>.25;
        lids[i].visible=!eye.visible;
        eye.rotation.z=side*(.30*anger-.2*sleep);
        b.position.y=.105-.036*anger+.01*smile+.009*sin(t*4+i*2+id);
        b.position.z=.222+.012*anger;
        b.rotation.z=side*(.53*anger-.25*sleep-.17*smile);
      }
      mouth.scale.y=.22+speech*.83;
      mouth.scale.x=.88+.15*anger+.15*smile-.35*sleep;
      mouth.position.y=-.131-speech*.019-(moustache?.014:0);
      soap.visible=shaving;
    }};
  }
  function costume(parent,id){
    const [skin,,,shirt,trim,,w]=profiles[id],b=new Sculpt(),uniform=!id;
    const cotton=0xf1ddbb,clothShadow=tint(shirt,.62);
    // The waist retreats behind the sill. A separate placket, darts and
    // rolled piping define the fabric even in a small silhouette.
    b.loft([[uniform?-.127:-.25,.22,.155,-.04,0,.34],[uniform?-.109:-.14,.307,.2,-.025,0,.48],[-.012,.316,.198,-.066,0,.69],
      [.052,.291,.187,-.047,0,.83],[.104,.298,.193,-.037,0,.53],[.157,.322,.198,-.043,0,.91],
      [.26,.327,.216,-.026],[.367,.342,.216,-.015],[.421,.364,.207,-.017],[.481,.348,.173,-.023],
      [.523,.284,.134,-.019],[.559,.148,.128,0,0,.7],[.57,.058,.08,0,0,.62]],
      shirt,36,(v,a,j,i)=>{
        v[0]*=w;
        if(id===5&&j<10)v[2]*=.89;
        if(j>5)v[3].multiplyScalar(1-.51*max(0,1-abs(v[0])/.34)*fade(.21,.48,v[1]));
        v[3].multiplyScalar(.974+.044*cos(11*a+.65*j));
        if(id===1||id===4){
          if(i%2===0)v[3].lerp(rgb(trim),.82);
          if(i%2===1)v[2]+=.003;
        }
        if(j===3||j===4)v[1]+=.021*sin(4*a);
      });
    b.loft([[.466,.131,.131,.016,0,.54],[.57,.123,.127,.02,0,.86],
      [.668,.111,.126,.021,0,.62],[.71,.14,.13,.021,0,.44]],skin,17);
    if(uniform){
      b.loft([[.481,.157,.147,.008],[.502,.16,.15,.008],[.572,.159,.146,.008],
        [.588,.138,.139,.008]],midnight,24);
      b.loft([[.577,.159,.15,.008],[.587,.157,.15,.008]],gold,22);
      b.loft([[-.057,.324,.207,-.048,0,.75],[-.039,.329,.211,-.045],[.042,.323,.205,-.04],
        [.047,.312,.196,-.04]],coal,23);
      b.box(0,-.01,.18,.137,.091,.03,gold).box(0,-.01,.198,.108,.069,.018,0x835328);
      b.oval(0,-.01,.211,.035,.034,.007,gold);
      b.tube([[.035,.456,.185,.008],[.087,.385,.225,.008],[.155,.358,.224,.008],
        [.223,.378,.211,.008],[.243,.425,.171,.007]],gold);
      for(const s of sides){
        b.box(s*.267,.513,-.01,.195,.032,.212,midnight,-.2*s);
        b.oval(s*.209,.543,-.001,.03,.018,.03,gold);
        b.box(s*.194,.314,.18,.15,.106,.04,blue,.02*s);
        b.box(s*.194,.364,.203,.155,.037,.027,midnight,.02*s);
        b.oval(s*.197,.35,.225,.013,.012,.009,gold);
        b.box(s*.292,-.025,.069,.145,.16,.105,coal);
        b.box(s*.292,.032,.105,.147,.064,.051,midnight);
        b.oval(s*.292,.02,.132,.014,.016,.007,gold);
      }
      for(let i=0;i<5;i++){
        let y=.092+i*.095,z=.158+.044*sin(i*PI/4);
        b.oval(0,y,z,.029,.028,.017,0x96572f);
        b.oval(0,y+.002,z+.007,.023,.024,.017,gold);
        b.oval(.007,y+.009,z+.023,.008,.008,.003,glint);
      }
    } else if(id===5){
      b.loft([[-.149,.338,.22,-.068,0,.48],[-.011,.335,.218,-.054,0,.66],[.056,.32,.207,-.049],
        [.096,.32,.21,-.046,0,.8],[.16,.344,.223,-.033],[.295,.338,.228,-.01],[.358,.324,.227,.002],
        [.428,.304,.186,.008]],0xd9c9af,32,(p,a)=>{
          p[0]*=.86;
          p[2]+=.007*cos(11*a);p[3].multiplyScalar(.93+.08*cos(12*a));
        });
      for(const side of sides){
        b.tube([[side*.189,.344,.186,.035],[side*.189,.439,.17,.037],
          [side*.183,.528,.10,.037],[side*.175,.542,-.036,.034]],0xe4d2b5,10);
        b.oval(side*.188,.414,.201,.021,.022,.012,gold);
      }
      b.loft([[.497,.17,.146],[.54,.162,.141],[.563,.15,.137]],trim,20);
      b.oval(0,.502,.154,.036,.043,.02,gold);
      b.oval(0,.505,.169,.025,.031,.014,0x315557);
    } else {
      b.loft([[.476,.16,.158],[.535,.145,.149],[.583,.139,.132]],trim,23);
      for(const s of sides){
        b.tube([[.154*s,.531,.094,.016],[.12*s,.498,.158,.031],[.063*s,.427,.192,.023],
            [0,.341,.205,.009]],trim,9);
        b.tube([[.127*s,.535,.108,.007],[.096*s,.49,.178,.008],
            [.042*s,.398,.201,.005]],clothShadow,7);
      }
      b.tube([[0,.508,.159,.021],[0,.405,.19,.024],[0,.28,.196,.023],[0,.179,.163,.02],
        [0,.08,.16,.019]],trim,9);
      for(let i=0;i<4;i++){
        const y=.161+i*.085,z=.189+.027*sin(i*PI/3);
        b.oval(0,y,z,.017,.018,.009,0x70573a);
        b.oval(0,y+.004,z+.005,.013,.014,.009,cotton);
      }
      if(id===1||id===4||id===6){
        const px=.177*w;
        b.box(px,.278,.169,.121,.119,.019,shirt);
        b.box(px,.339,.184,.13,.027,.018,trim);
        b.oval(px,.319,.199,.012,.012,.009,cotton);
      }
    }
    return b.build(parent);
  }
  function armParts(parent,id,side){
    const [skin,,,shirt,trim,,width]=profiles[id],
      sleeve=new Sculpt(),fore=new Sculpt(),hand=new Sculpt(),c=id===2?skin:shirt,
      button=id===0?gold:enamel;
    sleeve.loft([[-.097,.025],[-.074,.083],[-.01,.112],[.061,.118],[.122,.115],
      [.19,.11,.11,0,0,.79],[.22,.114],[.237,.104,.104,0,0,.73],[.273,.102],
      [.32,.096,.096,0,0,.72],[.343,.059]],shirt,16,(p,a,j,i)=>{
        if(id===1||id===4){if(i%2)p[3].lerp(rgb(trim),.78)}
        if(id===2&&j>=5)p[3].copy(rgb(skin));
        if(id===2&&j===4)p[3].copy(rgb(trim));
        if(id===2&&j===5)p[1]=.173;
        if(j===6||j===7)p[1]+=.017*cos(a);
        p[0]*=width;p[2]*=width;
      });
    fore.loft([[-.054,.039],[-.029,.081],[.019,.095],[.077,.097],[.126,.09,.09,0,0,.72],
      [.15,.097],[.174,.083],[.241,.082],[.263,.084],[.298,.08],[.304,.076,.076,0,0,.63],[.329,.054]],
      c,14,(p,a,j,i)=>{
        if(id===1||id===4){if(i%2)p[3].lerp(rgb(trim),.78)}
        if(j===4||j===5)p[1]+=.018*sin(a);
        if(id===2){p[0]*=1.07;p[2]*=1.07}
      });
    if(id===2){
      sleeve.loft([[.115,.146],[.123,.148],[.154,.146],[.161,.138]],trim,18);
      sleeve.loft([[.158,.14],[.168,.142],[.175,.138],[.181,.134]],shirt,18);
    }
    if(id!==2){
      fore.loft([[.245,.085],[.258,.091],[.307,.089],[.32,.084]],trim,15);
      fore.loft([[.255,.092],[.267,.092]],id===0?gold:shirt,15);
      fore.oval(side*.084,.287,.028,.012,.015,.015,button);
    }
    hand.oval(0,0,0,.081,.072,.077,skin);
    for(let i=0;i<4;i++){
      let x=side*(i-1.5)*.036,z=.063-.009*abs(i-1.5);
      hand.oval(x,-.002,z,.023,.052,.039,tint(skin,.93),0,-.31);
      hand.oval(x,.019,z+.016,.02,.031,.026,skin);
    }
    hand.oval(-side*.059,.025,.045,.038,.037,.066,skin,.02,.29,-.5*side);
    const upper=sleeve.build(parent),lower=fore.build(parent),palm=hand.build(parent);
    return {upper,lower,palm};
  }
  const delta=new V();
  function stretch(mesh,from,to,base){
    delta.subVectors(to,from);
    mesh.scale.y=delta.length()/base;
    mesh.quaternion.setFromUnitVectors(up,delta.normalize());
    mesh.position.copy(from);
  }
  function playArm(arm,shoulder,hand,side,raise){
    // Two-link elbow solver. The pole vector blends out from the ribs to
    // the side on a wind-up and down below the wrist after release.
    const direction=delta.subVectors(hand,shoulder),distance=direction.length();
    direction.normalize();
    const elbow=arm.lower.position.set(side*(.63+raise*.44),-.88,-.28-raise*.37);
    elbow.addScaledVector(direction,-elbow.dot(direction)).normalize()
      .multiplyScalar(sqrt(max(.001,.328*.328-distance*distance*.25)))
      .addScaledVector(direction,distance*.51).add(shoulder);
    elbow.y=max(.072,elbow.y);
    stretch(arm.upper,shoulder,elbow,.306);
    stretch(arm.lower,elbow,hand,.32);
    arm.palm.position.copy(hand);
    arm.palm.rotation.set(.42-raise*.64,-side*.2,.2*side);
  }
  function mug(parent){
    const b=new Sculpt();
    b.loft([[-.099,.002],[-.092,.077],[-.076,.085],[.085,.091],[.102,.087],[.105,.079],[.078,.076]],enamel,18);
    b.loft([[.08,.001],[.079,.08]],0x553020,18);
    b.loft([[.08,.091],[.089,.093],[.098,.089]],0x38657a,18);
    b.tube([[.075,.061,0,.014],[.115,.064,0,.016],[.142,.031,0,.015],
      [.135,-.031,0,.016],[.095,-.059,0,.014],[.073,-.051,0,.011]],enamel,9);
    return b.build(parent);
  }
  function razor(parent){
    const b=new Sculpt();
    b.oval(0,.072,0,.024,.13,.016,0x763521,.17);
    b.box(-.046,.278,0,.061,.182,.025,0xcbd9e2,.32);
    b.box(-.078,.278,.012,.013,.173,.009,0xf7f7f7,.32);
    b.oval(-.02,.188,.016,.019,.019,.008,gold);
    return b.build(parent);
  }
  function bucket(parent){
    const b=new Sculpt();
    b.loft([[-.172,.002],[-.171,.183],[-.102,.193],[.156,.218],[.168,.215],[.166,.194],
      [-.123,.161],[-.142,.001]],0x9e6035,32,(p,a,j,i)=>{
        if(i%2)p[3].multiplyScalar(.61);
        if(j>=5)p[3].multiplyScalar(.35);
      });
    for(const y of [-.136,.104]){
      let r=.21+y*.087;
      b.loft([[y-.021,r-.008],[y-.018,r],[y+.014,r],[y+.022,r-.006]],0x49413b,32);
      b.loft([[y+.011,r+.001],[y+.018,r+.001]],0xb0a38b,32);
      for(let i=0;i<12;i++)b.oval(r*sin(i*PI/6),y,r*cos(i*PI/6),.007,.008,.007,0x908476,0,0,0,7);
    }
    return b.build(parent);
  }
  function createTenant(id) {
    const root=joint(),person=joint(root),chest=joint(person),body=costume(chest,id),face=portrait(chest,id),
      arms=sides.map(s=>armParts(person,id,s)),tea=mug(person),blade=razor(person),pail=id===1?bucket(person):null;
    const goal=new V(),shoulder=new V(),hand=new V(),track=new V(),w=profiles[id][6];
    root.name='Tenant '+id;
    face.head.position.set(0,.798,.09);
    function update(t,mode='angry',age=1,cameraPosition,closing=0){
      const sleeping=mode==='sleep',paid=mode==='wake',food=mode==='breakfast',shaving=mode==='shave',
        happy=paid||mode==='laugh',laughing=mode==='laugh',fight=mode==='angry'||mode==='argue'||mode==='late',
        pouring=pail&&fight,
        // Ease forward as the lower sash clears, then load and release.
        appear=fade(.15,.55,age)*(age>.55?1-fade(0,.5,closing):1),wind=arc(.33,.59,.62,.748,age),cast=arc(.60,.742,.77,1.15,age),
        hurl=fight||paid,swing=hurl?cast:0,
        angry=fight?1:(food||shaving)?.64:0,yawn=paid?arc(.68,1.02,1.49,2.02,age):0,
        churn=sin(16*t+id),breath=sin(t*3.5+id),idle=sin(t*1.8+id*.7),
        snore=sleeping?1:yawn*.92,
        speaking=sleeping?.05+.07*(1+breath):laughing?.6+.3*churn:paid?.18+.76*yawn:.67+.21*churn,
        bob=laughing?.032*churn:.01*breath;
      person.position.set(.018*idle,-.22*(1-appear),-.81*(1-appear));
      chest.position.set(.029*idle,bob-.041*wind,-.199-.097*wind+.044*swing);
      chest.rotation.set(.29+.116*swing-.16*wind+.018*breath, .044*idle+.187*(wind-swing),.027*idle-.042*wind);
      chest.updateMatrix();
      let yaw=0,pitch=.285;
      if(cameraPosition?.isVector3){
        root.worldToLocal(track.copy(cameraPosition));
        yaw=max(-1.19,min(1.19,Math.atan2(track.x,max(.001,track.z))));
        pitch=max(-.18,min(.9,Math.atan2(.84-track.y,max(.05,Math.hypot(track.x,track.z)))));
      }
      face.head.rotation.order='YXZ';
      face.head.rotation.set(pitch-chest.rotation.x+.031*breath+.138*swing+.24*sleeping-.35*yawn-.18*laughing,
        yaw-chest.rotation.y+.075*idle-.19*wind,.078*idle-.097*wind+.24*sleeping+.045*laughing*churn);
      face.express(t,angry,snore,happy?1:0,speaking,shaving);
      tea.visible=food;blade.visible=shaving;
      if(pail)pail.visible=!!pouring;
      for(let i=0;i<2;i++){
        const s=sides[i];
        shoulder.set(s*.33*w,.431,-.006).applyMatrix4(chest.matrix);
        goal.set(s*(.402+.018*idle),.083,.146);
        let raise=0;
        if(pouring){
          const tip=arc(.47,.77,.99,1.71,age);
          goal.set(s*.226,.293+tip*.068-bob,.374+tip*.16);
          pail.position.copy(goal);pail.position.x=0;
          pail.rotation.set(.39+1.73*tip+.056*breath,0,.05*idle);
        } else if(i===0&&hurl){
          const gesture=arc(.21,.47,.94,1.40,age);
          const recovery=angry?.5+.09*churn:0;
          goal.set(-.455-.032*idle,.177+recovery,.191+.082*breath);
          goal.lerp(hand.set(-.526,.609,.289),gesture);
          goal.lerp(hand.set(-.48,.86,.064),wind);
          goal.lerp(hand.set(-.245,.517,.724),swing);
          if(paid){
            hand.set(-.105,.025,.307).applyEuler(face.head.rotation)
              .add(face.head.position).applyMatrix4(chest.matrix);
            goal.lerp(hand,yawn);
          }
          raise=min(1,gesture+recovery+yawn);
        } else if(i===1&&shaving){
          goal.set(.349+.034*idle,.418+.047*breath,.408);
          blade.position.copy(goal);blade.rotation.set(-.12,.1,.19+.09*breath);raise=.58;
        } else if(i===1&&(food||paid&&id===3)){
          tea.visible=true;
          const sip=food?.5+.5*breath:0;
          goal.set(.259,.31+.021*breath+.094*sip,.437); 
          tea.position.copy(goal);tea.position.x-=.134;tea.rotation.set(-.21*sip,0,-.061+.03*idle);
        } else if(laughing&&i===0){
          goal.set(-.158,.227+.026*churn,.282);raise=.4;
        }
        playArm(arms[i],shoulder,goal,s,raise);
      }
    }
    update(0,'sleep',0);
    return {root,update};
  }
  globalThis.createTenant=createTenant;
  function makeLeg(root,side){
    const a=new Sculpt(),b=new Sculpt(),c=new Sculpt();
    a.loft([[-.067,.095],[-.015,.135],[.095,.129],[.242,.102],[.271,.113],[.303,.105],
      [.33,.109],[.371,.093],[.396,.05]],midnight,16);
    b.loft([[-.046,.042],[0,.099],[.082,.105],[.132,.102],[.199,.091],[.26,.073],[.31,.066],
      [.347,.058]],midnight,16);
    a.tube([[.134*side,.022,0,.004],[.13*side,.082,0,.005],[.108*side,.204,0,.005],
      [.109*side,.331,0,.004]],0x405370,5);
    b.tube([[.1*side,.022,0,.003],[.105*side,.082,0,.005],[.09*side,.204,0,.005],
      [.074*side,.265,0,.002]],0x405370,5);
    c.loft([[-.114,.01,.012,.057],[-.112,.091,.17,.057],[-.094,.1,.181,.057],
      [-.074,.1,.18,.057],[-.07,.098,.177,.057],[-.047,.099,.172,.057],[-.026,.089,.158,.053],
      [-.009,.086,.129,.028],[.035,.085,.097,.004],[.09,.09,.095],[.112,.092,.096]],0x24212a,22,
      (v,a,j)=>{if(j<=3)v[3].multiplyScalar(.37);if(j===4)v[3].lerp(rgb(0x574339),.9)});
    c.loft([[.085,.094,.101],[.098,.099,.103],[.115,.099,.105],[.122,.091,.098]],coal,18);
    for(let i=0;i<4;i++){
      let z=.124-.009*i,y=.026*i-.009;
      c.tube([[-.046,y,z-.016,.005],[0,y+.002,z,.006],[.046,y,z-.016,.005]],0x635449,6);
    }
    c.oval(.019,-.034,.184,.04,.005,.018,0x574e46,0,.37,0,8);
    return {thigh:a.build(root),shin:b.build(root),foot:c.build(root)};
  }
  function makeBaton(root){
    const b=new Sculpt();
    b.loft([[-.18,.001],[-.173,.047],[-.162,.053],[-.141,.05],[-.13,.036],
      [.051,.036],[.056,.051],[.069,.051],[.079,.041],[.376,.046],[.41,.043],
      [.427,.03],[.437,.002]],0x5f301e,17,(v,a,j,i)=>{
        if(i%2===0)v[3].multiplyScalar(.75);
        if(j>2&&j<7)v[3].copy(rgb(coal));
      });
    for(const y of [-.148,.062,.342])b.loft([[y,.051],[y+.006,.052],[y+.018,.052],[y+.021,.049]],gold,14);
    return b.build(root);
  }
  function createBobby(){
    const root=joint(),chest=joint(root),head=portrait(chest,0),arms=sides.map(s=>armParts(root,0,s)),
      legs=sides.map(s=>makeLeg(root,s)),truncheon=makeBaton(root);
    costume(chest,0);
    root.name='Constable';
    head.head.position.set(0,.782,.075);
    const hips=new V(),ankle=new V(),knee=new V(),shoulder=new V(),hand=new V(),bend=new V();
    let last=-1,phase=0,spin=0;
    function update(t,speed=0,catchProgress=0){
      const dt=last<0?0:min(.15,max(0,t-last));last=t;
      // Travel advances phase; each planted foot travels backwards at the
      // same speed as the root advances for the entire stance half-cycle.
      const catchPose=fade(0,.66,catchProgress),walk=sat(abs(speed)/.29),
        stride=1.14,extent=stride*.25;
      phase=(phase+abs(speed)*dt/stride)%1;
      spin=(spin+dt*(.71+.3*abs(speed)))%1;
      const sway=sin(TAU*phase),swing=cos(TAU*phase),bob=.026*walk*sway*sway;
      chest.position.set(-sway*.031*walk,.782+bob+.006*sin(t*3.5)-.061*catchPose,.021*walk);
      chest.rotation.set(.072*walk+.28*catchPose,-.145*swing*walk+.24*catchPose,.042*sway*walk);
      chest.updateMatrix();
      head.head.rotation.set(.042*sin(t*4)-.22*catchPose,-chest.rotation.y*.77+.051*cos(t*2),-.03*sway*walk);
      head.express(t,.87,0,0,.09+(.17+.11*sin(18*t))*walk+.48*catchPose);
      for(let i=0;i<2;i++){
        const leg=legs[i],s=sides[i],step=(phase+i*.5)%1,swinging=step>.5,
          p=swinging?2*step-1:step*2,lift=swinging?sin(PI*p)**2:0,
          z=(swinging?2*smooth(p)-1:1-2*p)*extent*walk;
        const roll=swinging?walk*(.39*sin(TAU*p)+.11*lift):0;
        // Toe-off and heel-strike pivot around different ends of the sole.
        const clearance=max(roll*.235,-roll*.119,.151*lift*walk);
        ankle.set(.159*s,.115+clearance,z);
        hips.set(s*.149,.048,.002).applyMatrix4(chest.matrix);
        knee.addVectors(ankle,hips).multiplyScalar(.5);
        const d=hips.distanceTo(ankle),legLength=.392;
        delta.subVectors(hips,ankle).normalize();
        knee.addScaledVector(bend.set(0,-delta.z,delta.y),sqrt(max(.002,legLength**2-d*d*.25)));
        stretch(leg.thigh,hips,knee,.362);
        stretch(leg.shin,knee,ankle,.344);
        leg.foot.position.copy(ankle);
        leg.foot.rotation.set(roll,s*.103,0);
        shoulder.set(s*.354,.438,0).applyMatrix4(chest.matrix);
        hand.set(s*(i?.423:.54),.817+(i?-.19:.22)+walk*(.076-.083*s*swing),.27-z);
        hand.lerp(delta.set(i?.143:-.494,i?1.47:1.08,i?.83:.384),catchPose);
        playArm(arms[i],shoulder,hand,s,.36+catchPose*.59);
        if(!i){
          truncheon.position.copy(hand);
          truncheon.position.x-=.041;
          truncheon.rotation.set(.15+TAU*smooth((spin-.17)/.72),.055,-.09-.056*walk*sway,'YXZ');
        }
      }
    }
    update(0,0,0);last=-1;
    return {root,update};
  }
  globalThis.createBobby=createBobby;
})();
