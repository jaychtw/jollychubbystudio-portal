/* Articulated players. Dimensions in metres, +Z forward.
   One indexed, vertex-painted surface per moving part. No texture fetches. */
(() => {
  'use strict';
  const T=THREE, PI=Math.PI, tau=2*PI, {sin,cos,sqrt,abs,max,min}=Math;
  const tones=new Map();
  function linear(hex) {
    if(!tones.has(hex))tones.set(hex,new T.Color(hex).convertSRGBToLinear());
    return tones.get(hex);
  }
  function group(parent,x=0,y=0,z=0) {
    const obj=new T.Group(); obj.position.set(x,y,z); parent.add(obj); return obj;
  }

  // A profile is a sequence of [height, half width, half depth, z, x, occlusion].
  // Vary the rings by angle for asymmetric anatomy, clothing and hair.
  function batch() {
    const positions=[],indices=[],colors=[];
    function pt(x,y,z,col,k=1) {
      const c=linear(col);
      positions.push(x,y,z); colors.push(c.r*k,c.g*k,c.b*k);
    }
    function loft(col,rows,n=12,deform=null) {
      let base=positions.length/3;
      for(let j=0;j<rows.length;j++){
        const [y,w,d,z=0,x=0,k=1]=rows[j];
        for(let i=0;i<n;i++) {
          const a=tau*i/n,s=sin(a),c=cos(a);
          const p={x:x+w*s,y,z:z+d*c,k,col};
          if(deform)deform(p,a,s,c,j);
          pt(p.x,p.y,p.z,p.col,p.k);
          if(j) {
            const u=base+(j-1)*n+i,v=base+(j-1)*n+(i+1)%n;
            indices.push(u,v,u+n,v,v+n,u+n);
          }
        }
      }
    }
    function oval(col,x,y,z,w,h,d,n=10,slant=0,tilt=0) {
      let rows=[];
      for(let i=0;i<=6;i++){
        let a=(i/6-.5)*PI,v=h*sin(a);
        rows.push([y+v,w*cos(a),d*cos(a),z+v*tilt,x+v*slant,.90+.11*sin(a)]);
      }
      loft(col,rows,n);
    }
    function band(col,y,w,d,h,z=0,x=0,n=12) {
      loft(col,[[y-h/2,w,d,z,x,.87],[y+h/2,w,d,z,x]],n);
    }
    // Small lines for lashes, seams and laces. Tube cross section lies in YZ.
    function stitch(col,r,points,n=5) {
      let base=positions.length/3;
      for(let j=0;j<points.length;j++){
        const [x,y,z,scale=1]=points[j];
        for(let i=0;i<n;i++){
          let a=tau*i/n;
          pt(x,y+r*cos(a)*scale,z+r*sin(a)*scale,col);
          if(j) {
            const u=base+(j-1)*n+i,v=base+(j-1)*n+(i+1)%n;
            indices.push(u,v,u+n,v,v+n,u+n);
          }
        }
      }
    }
    function mount(parent,material) {
      let g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(indices);g.computeVertexNormals();
      const m=new T.Mesh(g,material); m.castShadow=m.receiveShadow=true; parent.add(m);
      return m;
    }
    return {pt,loft,oval,band,stitch,mount,indices,positions};
  }

  function headShape(child,team,skin,hair) {
    const b=batch();
    // Broad zygoma, narrow jaw, brow ledge and recessed orbits
    b.loft(skin,[
      [.003,.012,.014,.066,0,.6],[.014,.039,.038,.047,0,.76],
      [.031,.061,.062,.029,0,.94],[.052,.072,.079,.013],
      [.077,.079,.087,.006],[.094,.082,.093,.001],
      [.112,.081,.093,-.002,0,.84],[.129,.080,.100,-.002],
      [.151,.084,.102,-.006],[.176,.081,.093,-.008],
      [.2,.064,.077,-.009],[.219,.036,.043,-.007],[.225,0,0]
    ],26,(p,a,s,c,j)=>{
      if(c>0){
        const cheek=Math.exp(-Math.pow((abs(s)-.55)*5,2));
        if(j>=4&&j<=5){
          p.z+=cheek*(child?.009:.006);
          if(cheek>.7)p.col=child?0xe2976e:team===0?0xcd8359:0xc2774d;
        }
        p.z+=max(0,.9-c)*.012*c;
      }
      if(child&&j<5)p.x*=1.08;
      if(team===1&&!child&&j>0&&j<4)p.x*=1.08;
    });
    for(let side of [-1,1]){
      b.oval(skin,side*.082,.087,-.007,.015,.029,.018,10,side*.1);
      b.oval(0xa85842,side*.089,.089,.002,.007,.019,.011,8,side*.09);
      const ex=side*.034,ey=.108;
      b.loft(0xd2b4a2,[[ey-.0055,0,0],[ey-.003,.012,.003],[ey+.001,.016,.004],[ey+.005,.009,.002],[ey+.006,0,0]],10,
        p=>{p.z+=.086-p.x*side*.44;p.x+=ex;});
      b.oval(0x392520,ex,ey+.0005,.089,child?.0067:.0059,.0059,.0036,10);
      b.oval(0xfff5dc,ex-.002,ey+.0015,.0925,.0011,.0012,.001,6);
      b.stitch(0x422725,.0022,[[-.018,0,.001,.2],[0,.004,.002,1],[.017,0,.001,.22]].map(([dx,dy,dz,k])=>[ex+dx,ey+dy,.089+dz-dx*side*.42,k]));
      b.stitch(hair,child?.0029:.0038,[[-.022,-.001,.002,.2],[-.008,.003,.001,1],[.009,.005,0,1],[.026,.001,-.004,.10]].map(([dx,dy,dz,k])=>[ex+dx*side,ey+.015+dy,.093+dz-dx*.44,k]).sort((a,b)=>a[0]-b[0]));
    }
    b.loft(skin,[[.07,0,0,.097],[.075,.013,.01,.096,0,.78],[.082,.010,.012,.099],[.107,.007,.008,.092],[.128,.006,.005,.092]],12);
    for(const s of [-1,1])b.oval(skin,.01*s,.078,.098,.006,.005,.007,8);
    b.stitch(0x8d493b,.0039,[[-.024,.054,.09,.15],[-.011,.052,.093],[0,.053,.094],[.012,.052,.093],[.024,.054,.09,.15]]);
    b.stitch(0x532f2a,.0019,[[-.023,.055,.091,.1],[0,.054,.097],[.023,.055,.091,.1]]);
    // Crop, fringe and asymmetric part. The hairline drops toward the nape.
    const fringe=team===1?-1:1;
    b.loft(hair,[
      [.084,.075,.081,-.008,0,.7],[.093,.087,.101,-.009],
      [.13,.090,.109,-.008],[.168,.094,.112,-.008],
      [.197,.086,.102,-.009],[.22,.07,.082,-.01],
      [.237,.042,.054,-.007],[.245,0,0,-.002]
    ],40,(p,a,s,c,j)=>{
      const front=max(0,c),back=max(0,-c);
      const k=.92+.21*sin(17*a+j*.44)+.11*sin(10*a-j);
      let dr=.002*sin(10*a+j*.5)+.001*sin(16*a+j*.31);
      p.x+=s*dr-.009*fringe*j/7; p.z+=c*dr;
      if(j<4){
        const ragged=(.002*sin(18*a)+.003*sin(9*a))*front;
        const h=.085*front**.47-.058*back**.65+ragged+
           (.009*sin(5*a+fringe)-.018*front**2)*(child?1:.35);
        p.y+=h*[1,.88,.54,.21][j];
        p.z+=front*(child?.009:.003);
      } else p.y+=.005*sin(4*a)*s;
      p.k*=k;
    });
    // Framing locks are swept towards the part, with shorter temple strands.
    const count=child?12:8;
    for(let i=0;i<count;i++){
      const t=(2*i/(count-1)-1)*.85, a=Math.asin(t),
        x=.092*t,y=.151+(child?-.009:.008)+.008*sin(5*a+fringe)+.003*sin(13*a),
        z=.107*cos(a)-.004,shift=.014*fringe-.022*t;
      b.loft(i%2?hair:team===1?0x30241c:0x241e20,[
        [y-.007,.001,.001,z,x,0.64],[y+.008,.010,.005,z+.003,x+.2*shift],
        [y+.024,.012,.008,z-.003,x+.5*shift],[y+.039,.008,.007,z-.034,x+shift],
        [y+.043,.001,.001,z-.052,x+shift]],7,
        (p,a,s,c,j)=>{p.z-=(p.x-x)*t*.76;});
    }
    if(team===2 && child) {
      b.oval(hair,0,.139,-.112,.043,.042,.04);
      b.oval(hair,0,.065,-.147,.046,.112,.038,12,.1,.28);
    }
    return b;
  }

  // Block numerals, projected directly onto curved fabric.
  const digits={
    0:['1111','1001','1001','1001','1001','1001','1111'],
    7:['1111','0001','0001','0010','0010','0100','0100'],
    1:['0010','0110','0010','0010','0010','0010','0111'],
    9:['1111','1001','1001','1111','0001','0001','1111'],
    2:['1111','0001','0001','1111','1000','1000','1111']
  };
  function print(b,rows,num,col,side,size,cy) {
    function surface(x,y) {
      let j=1;
      while(j<rows.length-1&&rows[j][0]<y)j++;
      let l=rows[j-1],r=rows[j],k=(y-l[0])/(r[0]-l[0]);
      const v=i=>(l[i]||0)*(1-k)+(r[i]||0)*k;
      return v(3)+side*(.0038+v(2)*sqrt(max(.01,1-(x/v(1))**2)));
    }
    for(let a=0;a<2;a++){
      let glyph=digits[num[a]];
      glyph.forEach((row,j)=>{
        for(let i=0;i<4;i++)if(row[i]==='1'){
          const x=(a*5+i-4.5)*size, y=cy+(2.5-j)*size;
          let n=b.positions.length/3;
          for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++){
            let u=side*(x+dx*size*1.01),v=y+dy*size*1.01;
            b.pt(u,v,surface(u,v),col);
          }
          b.indices.push(n,n+1,n+2,n+1,n+3,n+2);
        }
      });
    }
  }

  function createAthlete(child=false,team=0) {
    const root=new T.Group(), scale=child?1.48/1.82:1,
      rig=group(root),pelvis=group(rig),torso=group(pelvis),neck=group(torso,0,.61,.025);
    rig.scale.setScalar(scale);
    const skin=[0xdb9266,child?0xd28a5e:0xc57c52,0xe5a47b][team],
      hair=[0x211b1c,0x261d17,0x191619][team],
      ivory=0xf5e9d4,gold=0xf2aa24,teal=0x087e79,navy=0x102143,
      shirt=[ivory,child?0xf6b82f:navy,0xd25a38][team],
      sleeve=[child?ivory:teal,child?0xf6b82f:gold,0xd25a38][team],
      trim=[teal,child?navy:gold,ivory][team],
      short=[teal,navy,0x33405b][team],
      piping=[ivory,gold,ivory][team],
      sock=team===1&&!child?navy:ivory,
      shoe=team===1?0x292d3f:0xeee7d4,
      number=['07','19','22'][team],
      fabric=new T.MeshPhongMaterial({vertexColors:true,shininess:16,specular:0x070707});
    const anatomy=child?.87:1;
    neck.scale.set(child?1.175:1,child?1.115:1,child?1.15:1);
    headShape(child,team,skin,hair).mount(neck,fabric);

    const top=batch();
    top.loft(skin,[[.493,.077,.07,.008,0,.7],[.592,.059,.059,.012,0,.89],[.668,.056,.059,.018,0,.65],[.716,.061,.060,.017,0,.5]]);
    const profile=[
      [.063,.14,.098,0,0,.68],[.071,.19,.119,.001,0,.77],
      [.09,.195,.127,.002],[.118,.198,.13,.006],[.133,.192,.124,.006,0,.89],
      [.163,.188,.126,.004],[.21,.176,.116,.001],
      [.284,.187,.118,.003],[.363,.214,.136,.008],
      [.422,.226,.14,.009],[.476,.226,.126,.007],
      [.516,.216,.112,.002],[.548,.174,.096,0],
      [.576,.095,.082,.007],[.58,.063,.067,.009,0,.82]
    ];
    top.loft(shirt,profile,28,(p,a,s,c,j)=>{
      // Horizontal bunching above waistband, short folds at side seams
      let fold=(sin(11*a+j*.6)+sin(a*8-j*.76))*(j<=6?.004:.002);
      if(j>1&&j<12){
        p.x+=fold*s; p.z+=fold*c;
        p.k*=1+fold*8;
        if(abs(c)<.19&&!child)p.col=team===1?0x233760:teal;
      }
      if(j<5)p.y+=.008*sin(3*a+.2*j);
      if(j>10)p.y-=.025*max(0,c)**3*(j-10)/4;
    });
    top.loft(trim,[[.568,.09,.083,.008,0,.78],[.578,.086,.079,.009],[.59,.078,.072,.009],[.591,.065,.066,.009]],20,
      (p,a,s,c)=>{p.y-=.03*max(0,c)**3;});
    if(child){
      for(let j=0;j<2;j++) {
        const r=.014*j;
        top.loft(j?trim:team===0?0xe6ac34:ivory,[[.404+r,.231,.146,.009],[.417+r,.231,.146,.009]],28);
      }
    } else print(top,profile,number,trim,1,.0125,.359);
    print(top,profile,number,trim,-1,.020,.354);
    top.mount(torso,fabric);
    if(child)torso.scale.set(.95,.96,.96);

    const hip=batch();
    hip.loft(short,[[-.086,.072,.045,0,0,.6],[-.052,.158,.098,-.014,0,.86],
      [.009,.18,.117,-.01],[.076,.177,.114,-.002],[.109,.17,.101,0,0,.68],[.12,.15,.09]],20);
    hip.mount(pelvis,fabric);
    const sides=[];
    for(let s of [-1,1]){
      const thigh=group(pelvis,s*.093,0,0), shin=group(thigh,0,-.434,0),ankle=group(shin,0,-.43,0),
        arm=group(torso,s*.219,.482,.003),forearm=group(arm,0,-.315,0);
      const leg=batch(),calf=batch(),foot=batch(),brach=batch(),wrist=batch();
      leg.loft(skin,[
        [-.486,0,0],[-.474,.044,.047,.01],[-.442,.061,.07,.008],[-.412,.063,.072,.006],
        [-.374,.064,.071,.004],[-.336,.077,.083,.008,0,.9],[-.248,.089,.103,.008,0,.73],
        [-.145,.1,.11,.004],[-.08,.1,.116,0]
      ]);
      const hem=child?-.244:-.295;
      leg.loft(short,[
        [hem,.087,.105,.008,0,.54],[hem,.098,.117,.008,0,.9],
        [hem+.022,.097,.116,.008],[hem+.038,.094,.113,.009,0,.87],
        [-.169,.102,.121,.003],[-.084,.109,.123,-.002],
        [-.028,.109,.13,-.011],[.031,.099,.124,-.012],[.083,.072,.099,0,0,.83],[.093,0,0]
      ],24,(p,a,x,c,j)=>{
        p.y+=s*x*.012;
        if(j>1&&j<7) {
          let f=.004*cos(6*a+j*.7);
          p.z+=c*f; p.k+=f*12;
        }
        if(j>4) {
          p.z+=c*max(0,-s*x)*.065;
          p.x-=s*(j-4)*.004;
        }
        if((x*s>.9&&abs(c)<.15)||j===1)p.col=piping;
      });
      leg.mount(thigh,fabric);
      calf.loft(skin,[
        [-.419,.036,.038],[-.305,.043,.052,-.009],[-.26,.049,.063,-.013],
        [-.185,.064,.079,-.018],[-.121,.066,.079,-.016],[-.087,.059,.069,-.009],
        [-.051,.055,.063,-.003,0,.9],[-.007,.061,.064,.004],[.033,.042,.045],[.046,0,0]
      ]);
      const cuff=child?-.274:-.205;
      calf.loft(sock,[[-.461,.041,.044,.003],[-.403,.046,.047],[-.384,.049,.049,0,0,.86],
        [-.373,.047,.047],[-.347,.046,.049,-.005],[cuff-.03,.055,.071,-.014],[cuff,.065,.079,-.016],
        [cuff+.005,.052,.07,-.016,0,.63]]);
      calf.band(team===1?gold:teal,cuff-.014,.064,.078,.013,-.016);
      calf.band(team===1?gold:teal,cuff-.034,.057,.075,.006,-.014);
      calf.mount(shin,fabric);
      // Curved rubber soles, ankle opening, stitched vamp and separate laces.
      foot.loft(shoe,[
        [-.097,0,0,.06],[-.096,.057,.139,.062,0,.71],[-.09,.062,.145,.063],
        [-.066,.063,.148,.062],[-.056,.061,.142,.061],[-.042,.059,.132,.053],
        [-.023,.057,.094,.025],[.008,.056,.075,.009],[.027,.052,.065,.003],[.03,.036,.04]
      ],16,(p,a,x,c,j)=>{
        p.x-=s*.012*c;
        p.y+=.019*max(0,c)**4;
        if(j<2)p.col=0x594235;
        if(j===2||j===3)p.col=ivory;
        if(j===7||j===8)p.col=team===1?gold:teal;
      });
      for(let i=0;i<4;i++)foot.stitch(ivory,.0033,[[-.03,-.014-i*.009,.08+i*.018],[0,-.009-i*.009,.081+i*.018],[.03,-.014-i*.009,.08+i*.018]]);
      foot.mount(ankle,fabric);
      brach.loft(skin,[
        [-.359,0,0],[-.344,.039,.038,-.004],[-.317,.047,.048,-.006],[-.293,.048,.05],
        [-.236,.053,.065,.002],[-.19,.058,.071,.005],[-.121,.061,.07,0,0,.7],[-.08,.066,.069]
      ]);
      brach.loft(sleeve,[
        [-.196,.058,.073],[ -.196,.074,.084,0,0,.82],[-.171,.074,.086],
        [-.154,.072,.086],[-.118,.075,.091,0,0,.91],[-.079,.079,.093],
        [-.019,.077,.092,0,-.01*s],[.025,.064,.081,0,-.023*s],[.048,.042,.066,0,-.044*s],[.062,0,0,0,-.053*s]
      ],14,(p,a,x,c,j)=>{if(j===1||j===2)p.col=child?trim:shirt;});
      brach.mount(arm,fabric);
      wrist.loft(skin,[
        [-.325,.024,.025,.002],[-.265,.029,.035],[-.232,.031,.038],
        [-.16,.041,.045,.008],[-.106,.048,.053,.008],[-.069,.051,.053,.007],
        [-.044,.047,.048,.002],[-.012,.044,.043,-.006],[.023,.029,.035,-.005]
      ]);
      if(!child&&s===(team===1?-1:1))wrist.band(ivory,-.232,.035,.041,.052);
      wrist.oval(skin,0,-.304,.002,.026,.054,.045);
      for(let i=0;i<4;i++)wrist.oval(skin,-.012*s,-.353,.03-.018*i,.013,.032-.002*i,.012,7,s*.42);
      wrist.oval(skin,-.022*s,-.32,.045,.015,.031,.015,8,s*.33,-.45);
      wrist.mount(forearm,fabric);
      if(child) {
        thigh.traverse(m=>{if(m.geometry)m.geometry.scale(anatomy,1,anatomy);});
        arm.traverse(m=>{if(m.geometry)m.geometry.scale(.89,1,.89);});
      }
      sides.push({s,thigh,shin,ankle,arm,forearm});
    }

    const clamp=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
    const aim=new T.Vector3(),out=new T.Vector3(),down=new T.Vector3(),side=new T.Vector3(),front=new T.Vector3();
    const inverse=new T.Quaternion(),frame=new T.Matrix4();
    // Transform the prop's nearest grip from model coordinates to the shoulder.
    // This keeps the hands on the same edge throughout a running cycle.
    function grip(s,arm,forearm,kind) {
      const wide=kind==='stool'||kind==='box',half=wide?.395:kind==='shoe'?.142:.128,
        reach=wide?(child?.337:.37):kind==='shoe'?.442:child?.486:.503;
      aim.set(s*half/scale,.58*1.82,reach/scale);
      aim.sub(pelvis.position).applyQuaternion(inverse.copy(pelvis.quaternion).invert());
      aim.applyQuaternion(inverse.copy(torso.quaternion).invert()).divide(torso.scale).sub(arm.position);
      const distance=aim.length(),extension=min(1.09,max(1,distance/.629));
      arm.scale.setScalar(extension);
      aim.normalize();
      out.set(s*.52,-1,-.68);
      side.crossVectors(aim,out).normalize();
      out.crossVectors(side,aim);
      const l=.315, r=.33, d=min(l+r-.001,distance/extension),
        a=Math.acos((l*l+d*d-r*r)/(2*l*d)),
        flex=Math.acos((d*d-l*l-r*r)/(2*l*r));
      down.copy(aim).multiplyScalar(-cos(a)).addScaledVector(out,-sin(a));
      front.crossVectors(side,down);
      frame.makeBasis(side,down,front);
      arm.quaternion.setFromRotationMatrix(frame);
      forearm.rotation.set(-flex,0,0);
    }
    function pose(q={},time=0) {
      const airborne=clamp((q.jump||0)*4.25), running=clamp(q.speed||0),
        stride=q.runTime??(time*14),breath=sin(time*3.2+team*1.7),
        // The simulation records release on the first frame. Start at contact.
        kick=clamp(q.kick||0),follow=sin(PI*kick),
        strike=kick?cos(kick*PI*.5):0,
        passing=clamp(q.throw||0),toss=passing?cos(PI*.5*passing):0,
        victory=q.win?1:0,limp=q.limp?1:0,
        loaded=!!q.hold,
        play=running*(1-.92*airborne)*(1-.93*strike)*(1-victory),
        sway=cos(stride)*play, bounce=cos(2*stride)*play,
        hop=(1-cos(time*16))*.04*limp,
        crouch=.06*play-.025*bounce+.098*strike-.044*follow+.064*airborne+.025*toss,
        hipHeight=.953-crouch+.003*breath+hop;
      pelvis.position.set(.018*play*sin(stride)+.034*strike+.038*limp,hipHeight,.123*strike);
      pelvis.rotation.set(0,-.092*sway+.255*strike,.022*sway);
      torso.rotation.set(.06+(child&&loaded?.12:0)+play*(loaded?.10:.20)+.04*airborne-.14*follow+.08*strike+.11*toss-.13*victory,
        (loaded?.105:.22)*sway-.45*strike,-.033*sway-.11*strike-.035*limp);
      neck.rotation.set(.053-.55*torso.rotation.x+.13*strike-.25*victory-.025*breath,
        -.105*sway+.2*strike+sin(time*1.4)*.065*(1-play),-.02*breath);
      for(const {s,thigh,shin,ankle,arm,forearm} of sides) {
        // Solve the shoe's arc back to hip and knee so the standing leg stays planted.
        const c=s*cos(stride),r=s*sin(stride),swing=max(0,-r),
          lift=swing**1.15*play*(.265-.114*c), back=max(0,-c);
        let z=play*.392*c-.01+s*.016, off=lift;
        let pitch=play*(swing**.9*(.47-.51*c)+.16*back**4-.12*max(0,c)**5);
        off+=.15*max(0,pitch-.2)*play*(1-swing)+.026*play*max(0,c)**5;
        if(s<0) {
          z=mix(z,.34,airborne); off=mix(off,.32,airborne);
          z=mix(z,.505+.348*follow,strike);
          off=mix(off,.074+.467*follow,strike);
          pitch=mix(pitch,.245+.105*follow,strike);
          if(limp){z=-.33; off=.28; pitch=.94;}
        } else {
          z-=.13*strike;
          z=mix(z,-.32,airborne); off=mix(off,.22,airborne); pitch=mix(pitch,.85,airborne);
        }
        const roll=s*(.058-.05*play+.078*strike+.033*toss)+.04*limp;
        const down=hipHeight-hop-.098-off+pelvis.rotation.z*s*.093;
        const flex=Math.acos(min(.9995,Math.hypot(down,z)/.864));
        thigh.rotation.set(-Math.atan2(z,down)-flex,0,roll,'ZXY');
        shin.rotation.x=2*flex;
        ankle.rotation.set(pitch-thigh.rotation.x-shin.rotation.x,s*(.085-.052*play),-roll-pelvis.rotation.z);
        // Contralateral arm drive, guard when carrying, and two-handed release.
        let shoulder=.18+.76*s*sway+.03*breath, elbow=-.38-play*.91-.17*airborne,
          spread=s*(.14+.05*play+.58*strike+.32*airborne+.54*limp), yaw=0;
        if(loaded&&!passing&&!victory){grip(s,arm,forearm,q.hold);continue;}
        arm.scale.setScalar(1);
        if(passing) {
          const release=sin(PI*passing);
          shoulder=mix(shoulder,-.82-.92*release,toss);
          elbow=mix(elbow,-.47+.38*release,toss);
          spread=mix(spread,s*.18,toss);
          yaw=-s*.18*toss;
        }
        if(victory) {
          shoulder=-2.69-.14*breath;elbow=-.49+.18*breath;spread=-s*(.52-.2*breath);
        }
        arm.rotation.set(shoulder,yaw,spread,'YZX');
        forearm.rotation.set(elbow,0,s*(loaded?0:-.045));
      }
    }
    pose();
    return {root,pose};
  }
  window.createAthlete=createAthlete;
})();
