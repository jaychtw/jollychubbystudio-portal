// The Knocker-Up prop shop. Dimensions are in metres. All castings and textile/wood
// surfaces are generated here and shared across the alley and thrown instances.
(function (T) {
  'use strict';
  const pi = Math.PI, tau = 2*pi, sin = Math.sin, cos = Math.cos;
  const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const group = (parent,name,x=0,y=0,z=0)=>{
    const p = new T.Group(); p.position.set(x,y,z); p.name=name;
    if(parent) parent.add(p); return p;
  };
  const finishes = {
    satin: [.62,.02], metal:[.31,.68], worn:[.55,.35], enamel:[.28,.14], water:[.1,.25],
    oak:[.72,.01], leather:[.54,.025], bark:[.88,0], feather:[.49,.055], iron:[.54,.25],
    plate:[.43,.15], dial:[.5,.025], stamp:[.38,.5], peas:[.75,0], crest:[.44,.035]
  };
  const materials = new Map(), models = new Map();
  let seed=11;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function pick(palette){return palette[~~(rand()*palette.length)];}
  function texture(name){
    const cv=document.createElement('canvas'), sz=cv.width=cv.height=256;
    const c=cv.getContext('2d');
    function fill(color){c.fillStyle=color;c.fillRect(0,0,sz,sz);}
    function stroke(col,width=2){c.strokeStyle=col;c.lineWidth=width;c.stroke();}
    function circle(x,y,r,col,width=2){c.beginPath();c.arc(x,y,r,0,tau);stroke(col,width);}
    function writing(str,x,y,size,color,f='Georgia,serif'){
      c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px '+f;c.fillText(str,x,y);
    }
    function speckle(count,alpha,size=1){
      for(let i=0;i<count;i++){
        c.fillStyle=rand()<.45?'rgba(255,244,202,'+rand()*alpha+')':'rgba(44,18,9,'+rand()*alpha+')';
        c.fillRect(rand()*256,rand()*256,rand()*size+.6,rand()*size+.6);
      }
    }
    const burg='#401c11', gilt='#ffd797', sepia='#f8e7bc';
    if(name==='oak'||name==='bark'){
      fill('#f3e7d1');
      for(let j=0;j<360;j++){
        const x=rand()*276-10,y=rand()*300-65, a=rand()*(name==='oak'?6:17);
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-a,y+50,x+1,y+89,x+a,y+110);
        stroke(rand()<.4?'rgba(255,245,208,.4)':'rgba(71,40,21,'+rand()*.43+')',.5+rand()**4*5);
      }
      for(let i=0;i<5;i++){
        c.save(); c.translate(rand()*235+10,rand()*235+10); c.scale(.37,1);
        for(let r=2;r<17;r+=3)circle(0,0,r,'rgba(72,34,13,.24)',1.8);
        c.restore();
      }
      speckle(22000,.19);
    } else if (name==='leather'||name==='iron'){
      fill('#f3e6d7');
      speckle(24000,.24,1.1);
      for(let j=0;j<230;j++){
        const x=rand()*256,y=rand()*256;
        c.beginPath();c.moveTo(x,y); c.lineTo(x+rand()*25,y+rand()*13);
        stroke(rand()<.42?'rgba(59,28,11,.22)':'rgba(255,255,233,.45)',.7);
      }
    } else if(name==='feather'){
      fill('#fff6eb');
      for(let y=0;y<310;y+=4){
        c.beginPath(); c.moveTo(0,y-48);c.quadraticCurveTo(100,y-29,128,y);
        c.quadraticCurveTo(148,y-25,256,y-48);stroke('rgba(37,19,11,.16)',2);
      }
      speckle(1800,.12);
    } else if(name==='dial'){
      fill('#fff0ce'); circle(128,128,120,burg,2); circle(128,128,78,'#ae8a4a');
      for(let i=0;i<60;i++){
        c.save(); c.translate(128,128); c.rotate(i*pi/30); c.fillStyle=burg;
        c.fillRect(-1.4,-118,2.8,i%5===0?9:4); c.restore();
        if(i%5===0)writing(i?i/5:12,128+sin(i*pi/30)*93,138-cos(i*pi/30)*93,30,burg);
      }
      writing('WESTBURY',128,88,13,burg); writing('PATENT',128,188,12,burg); speckle(4900,.12);
    } else if(name==='stamp'){
      fill('#d99645');circle(128,128,115,'#603510',3);circle(128,128,111,'#ffe6a4',2);
      for(let i=0;i<66;i++)circle(128+sin(i*tau/66)*121,128+cos(i*tau/66)*121,1.25,gilt,1.8);
      writing('ONE',128,71,30,burg);writing('1',130,165,124,burg); writing('1',128,161,124,gilt);
      writing('PENNY',128,194,26,burg);writing('1899',128,215,15,burg);
      for(const side of [-1,1])for(let i=0;i<9;i++){
        const a=side*(.82+i*.196);
        c.save();c.translate(128+sin(a)*91,128+cos(a)*91);c.rotate(-a+side*.72);
        c.beginPath();c.ellipse(0,0,4,11,0,0,tau);c.fillStyle=gilt;c.fill();stroke(burg,1);c.restore();
      }
      speckle(5400,.18);
    } else if(name==='peas'){
      fill('#3a502d'); c.strokeStyle=gilt;c.lineWidth=4;c.strokeRect(7,9,242,238);
      writing('DRIED',128,64,38,sepia); writing('PEAS',128,146,77,gilt);
      writing('•  No. 1  •',128,207,34,sepia); speckle(6700,.36,3);
    } else if(name==='plate'){
      fill('#e3c999');c.strokeStyle=burg;c.lineWidth=4;c.strokeRect(9,8,238,240);
      writing('LAST POST',128,49,30,burg);writing('WEEKDAYS',128,97,22,burg);
      writing('8.30 PM',128,131,34,burg); writing('SUNDAYS',128,177,22,burg);
      writing('5.00 PM',128,211,31,burg);speckle(4400,.25);
    } else if(name==='crest'){
      fill('#9e2019'); writing('V R',129,175,131,'#5a1512');writing('V R',126,171,131,gilt);
      c.fillStyle=gilt;
      c.beginPath();c.moveTo(91,78);c.lineTo(81,41);c.lineTo(107,59);c.lineTo(128,28);
      c.lineTo(149,59);c.lineTo(175,41);c.lineTo(165,78);c.closePath();c.fill();
      c.fillRect(91,82,74,5);for(const [x,y] of [[81,41],[128,28],[175,41]])circle(x,y,4,gilt,4);
      writing('POST OFFICE',128,226,28,gilt);speckle(3700,.21);
    } else return null;
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4; return tex;
  }
  function material(type){
    if(!materials.has(type)){
      const [roughness,metalness]=finishes[type], old=seed; seed=type.length*111;
      const map=texture(type); seed=old;
      const mat=new T.MeshStandardMaterial({map,roughness,metalness,vertexColors:true,envMapIntensity:.4+.84*metalness});
      if(['oak','leather','iron','bark'].includes(type)){mat.bumpMap=map; mat.bumpScale=type==='bark'?.014:.002;}
      materials.set(type,mat);
    }
    return materials.get(type);
  }

  // Parts sharing a surface and an articulation are merged once into indexed batches.
  // The small value gradient is painted occlusion, not a baked directional highlight.
  function part(parent,geo,tint,finish='satin',x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const m=new T.Mesh(geo,material(finish));m.userData.tint=tint;
    m.position.set(x,y,z);m.rotation.set(rx,ry,rz);parent.add(m);return m;
  }
  function batch(root){
    const parts=new Map();
    for(const p of [...root.children]){
      if(p.isGroup){batch(p); continue;}
      const g=p.geometry, {position:P,normal:N,uv:U}=g.attributes;
      if(!parts.has(p.material)) parts.set(p.material,{xyz:[],rgb:[],uv:[],no:[],idx:[]});
      const {xyz,rgb,uv,no,idx}=parts.get(p.material), offset=xyz.length/3, v=V(), n=V();
      p.updateMatrix();const nm=new T.Matrix3().getNormalMatrix(p.matrix);
      const col=new T.Color(p.userData.tint);
      for(let i=0;i<P.count;i++){
        v.fromBufferAttribute(P,i).applyMatrix4(p.matrix);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();
        xyz.push(v.x,v.y,v.z);no.push(n.x,n.y,n.z);uv.push(U.getX(i),U.getY(i));
        let b=.82+.18*n.y;
        if(root.name==='barrel'||root.name==='crate'||root.name==='post'||root.name==='milk'){
          const h=v.y/(root.name==='post'?1.5:root.name==='barrel'?.86:.46);
          b*=.57+.43*Math.min(1,Math.max(0,h*2.1));
          if(root.name==='barrel'&&h>.93)b*=.78;
        }
        rgb.push(col.r*b,col.g*b,col.b*b);
      }
      if(g.index)for(const i of g.index.array)idx.push(i+offset);
      else for(let i=0;i<P.count;i++)idx.push(i+offset);
      root.remove(p);
    }
    for(const [mat,{xyz,rgb,uv,no,idx}] of parts){
      const g=new T.BufferGeometry();
      for(const [k,a,d] of [['position',xyz,3],['color',rgb,3],['uv',uv,2],['normal',no,3]])
        g.setAttribute(k,new T.Float32BufferAttribute(a,d));
      g.setIndex(idx); const mesh=new T.Mesh(g,mat);
      mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
    }
  }
  const spheres=new Map(),cube=new T.BoxGeometry(),up=V(0,1,0);
  function oval(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,f='satin',seg=12){
    if(!spheres.has(seg)) spheres.set(seg,new T.SphereGeometry(1,seg,Math.max(4,Math.round(seg*.6))));
    const m=part(p,spheres.get(seg),c,f,x,y,z,rx,ry,rz);m.scale.set(w,h,d);return m;
  }
  function box(p,c,x,y,z,w,h,d,f='satin',rx=0,ry=0,rz=0){
    const m=part(p,cube,c,f,x,y,z,rx,ry,rz);m.scale.set(w,h,d);return m;
  }
  function rod(p,c,a,b,r,q=r,f='satin',n=8){
    const v=V(...a),w=V(...b),mid=v.clone().lerp(w,.5);
    const m=part(p,new T.CylinderGeometry(q,r,v.distanceTo(w),n),c,f,mid.x,mid.y,mid.z);
    m.quaternion.setFromUnitVectors(up,w.sub(v).normalize()); return m;
  }
  function wire(p,c,pts,r,f='satin',n=12){
    return part(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),n,r,5,false),c,f);
  }
  function band(p,c,x,y,z,r,t,f='metal',rx=pi/2,ry=0){
    return part(p,new T.TorusGeometry(r,t,r<.08?4:5,r<.06?16:24),c,f,x,y,z,rx,ry);
  }
  function disc(p,f,y,z,r,away=false){
    return part(p,new T.CircleGeometry(r,36),0xffffff,f,0,y,z,0,away?pi:0);
  }
  function plane(p,f,y,z,w,h){part(p,new T.PlaneGeometry(w,h),0xffffff,f,0,y,z);}
  function revolve(p,c,rings,f='satin',n=24,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    return part(p,new T.LatheGeometry(rings.map(([r,h])=>new T.Vector2(r,h)),n),c,f,x,y,z,rx,ry,rz);
  }
  // Elliptical cross-sections along local Y or Z. [height, radiusX, radiusB, centreB, centreX].
  function loft(p,c,rings,f='satin',n=16,axis='y',start=0,sweep=tau){
    const vertices=[],uv=[],idx=[],zAxis=axis==='z';
    rings.forEach(([h,a,b,d=0,x=0],k)=>{
      for(let i=0;i<=n;i++){
        const u=i/n, angle=start+sweep*u, cx=x+a*sin(angle), cb=d+b*cos(angle);
        vertices.push(cx,zAxis?cb:h,zAxis?h:cb);uv.push(u,k/(rings.length-1));
        if(i<n&&k){
          const b=k*(n+1)+i,a=b-n-1;
          if(zAxis)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,b,a+1,b+1);
        }
      }
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    if(sweep===tau){
      const a=g.attributes.normal;
      for(let i=0;i<a.count;i+=n+1){
        const v=V().fromBufferAttribute(a,i).add(V().fromBufferAttribute(a,i+n)).normalize();
        a.setXYZ(i,v.x,v.y,v.z);a.setXYZ(i+n,v.x,v.y,v.z);
      }
    }
    return part(p,g,c,f);
  }

  // Red pillar box with a curved letter slot, Royal Cypher and sprung access door.
  function post(p){
    const red=0xb8241b, edge=0xdc3d29, dark=0x411d1b;
    revolve(p,0x242329,[[.289,0],[.303,.018],[.303,.048],[.293,.061],[.279,.069],[.277,.189],[.286,.20],[.286,.226],[.27,.24]],'iron',36);
    revolve(p,red,[[.27,.21],[.28,.22],[.278,.248],[.254,.26],[.254,1.284],[.27,1.3],[.265,1.336],[.292,1.348],[.32,1.357],[.326,1.38],[.321,1.4],[.29,1.413],[.28,1.435],[.19,1.469],[.11,1.485],[0,1.49]],'iron',36);
    for(const [y,r,t] of [[.26,.257,.007],[1.284,.254,.008],[1.34,.291,.01],[1.404,.308,.007]]) band(p,edge,0,y,0,r,t,'worn');
    for(const [c,r,b,t,w] of [[dark,.257,.302,1.24,.69],[red,.262,.31,1.23,.655],[0x20181b,.266,1.055,1.18,.535],[edge,.28,1.178,1.209,.585]]){
      const g=new T.CylinderGeometry(r,r,t-b,24,1,true,-w,2*w);
      part(p,g,c,'iron',0,(b+t)/2,0);
    }
    for(const [r,b,t,w,f] of [[.264,.36,.71,.536,'crest'],[.265,.765,1.012,.404,'plate']])
      part(p,new T.CylinderGeometry(r,r,t-b,24,1,true,-w,2*w),0xffffff,f,0,(b+t)/2,0);
    box(p,dark,0,1.185,.261,.302,.036,.038,'iron');
    box(p,edge,0,1.208,.258,.317,.026,.063,'iron');
    for(const y of [.43,1.064])rod(p,red,[-.162,y-.055,.211],[-.162,y+.055,.211],.022,.022,'worn',12);
    oval(p,0xd7a653,.142,.93,.229,.02,.034,.012,0,.5,0,'metal');
    oval(p,0x1c1818,.147,.93,.241,.005,.011,.004,0,.5,0,'iron');
    for(let j=0;j<12;j++)oval(p,0x696357,.28*sin(j*pi/6),.126,.28*cos(j*pi/6),.009,.009,.009,0,0,0,'metal',7);
  }
  function clock(p){
    const gold=0xe0ab57, ink=0x2f261d, brass=0x9f6730;
    const y=.144;
    revolve(p,brass,[[0,-.048],[.091,-.048],[.108,-.042],[.117,-.03],[.117,.04],[.113,.046],[0,.046]],'metal',32,0,y,0,pi/2);
    for(const z of [-.032,.039])band(p,gold,0,y,z,.117,.005,'metal',0);
    band(p,ink,0,y,.045,.104,.009,'satin',0);band(p,gold,0,y,.05,.111,.006,'metal',0);
    disc(p,'dial',y,.051,.1);
    for(const [a,h,w] of [[.53,.073,.004],[-1.04,.05,.0065],[2.78,.082,.0018]]){
      const c=h>.08?0xb52e21:ink;
      rod(p,c,[-.012*sin(a),y-.012*cos(a),.054],[h*sin(a),y+h*cos(a),.054],w,.001,'worn');
    }
    oval(p,gold,0,y,.057,.009,.009,.004,0,0,0,'metal');
    for(const s of [-1,1]){
      rod(p,brass,[.048*s,.067,0],[.084*s,.009,0],.009,.012,'metal',12);
      oval(p,gold,s*.084,.009,0,.016,.009,.015,0,0,0,'metal');
      rod(p,gold,[.046*s,.206,0],[.098*s,.304,0],.006,.006,'metal');
      revolve(p,gold,[[0,0],[.058,0],[.059,.005],[.055,.01],[.05,.011],[.045,.032],[.029,.047],[.014,.052],[0,.053]],'metal',24,.073*s,.255,0,0,0,-.49*s);
      oval(p,gold,s*.1,.308,0,.01,.01,.01,0,0,0,'metal');
      rod(p,brass,[.04*s,.083,-.044],[.04*s,.083,-.063],.012,.01,'metal');
      box(p,gold,.04*s,.083,-.063,.031,.014,.006,'metal',0,0,.31*s);
    }
    wire(p,gold,[[-.047,.228,-.012],[-.042,.302,-.012],[0,.329,-.012],[.042,.302,-.012],[.047,.228,-.012]],.005,'metal',18);
    rod(p,ink,[0,.234,0],[0,.277,0],.005);rod(p,gold,[-.022,.277,0],[.022,.277,0],.013,.013,'metal');
  }
  function pin(p){
    const mid=.049;
    revolve(p,0xeab268,[[0,-.179],[.037,-.179],[.046,-.175],[.049,-.169],[.049,.169],[.046,.175],[.037,.179],[0,.179]],'oak',28,0,mid,0,0,0,-pi/2);
    for(const s of [-1,1]){
      revolve(p,0x9d5232,[[.014,.17],[.014,.187],[.021,.191],[.021,.196],[.016,.2],[.022,.244],[.023,.263],[.017,.275],[.009,.28],[0,.28]],'oak',16,0,mid,0,0,0,-pi/2*s);
      for(const x of [.161,.153])band(p,0x8b532b,s*x,mid,0,.0487,.0015,'satin',0,pi/2);
      band(p,0xd8a856,s*.186,mid,0,.015,.003,'metal',0,pi/2);
    }
  }
  function coin(p){
    const y=.085;
    revolve(p,0xe5ac54,[[.077,-.006],[.085,-.006],[.085,.006],[.077,.006]],'metal',36,0,y,0,pi/2);
    for(const s of [-1,1]){
      disc(p,'stamp',y,s*.005,.082,s<0);band(p,0xffce6a,0,y,s*.005,.081,.003,'metal',0);
    }
  }
  function boot(p){
    const trim=0xb37244, heel=0x30231e, dark=0x452b21, leather=0x834626;
    // A lasted, asymmetrical high boot. Forefoot curves up away from the heel.
    const sole=[[-.135,0,.002,.03],[-.126,.046,.016,.028],[-.105,.062,.018,.029],[-.04,.062,.018,.029],[.005,.057,.016,.03],[.05,.07,.019,.020],[.105,.077,.019,.019],[.162,.074,.018,.022],[.199,.06,.016,.026],[.219,.03,.011,.032],[.224,0,.003,.034]];
    loft(p,heel,sole,'leather',12,'z');
    loft(p,0x221c19,sole.slice(0,4).map(([z,x])=>[z,x*.97,.013,.013]),'satin',10,'z');
    loft(p,trim,sole.map(([z,x,r,y])=>[z,x*1.01,r*.34,y+.013]),'leather',14,'z');
    loft(p,leather,[[-.13,0,0,.068],[-.122,.042,.039,.076],[-.104,.058,.051,.084],[-.037,.061,.063,.09],[.018,.058,.06,.086],[.057,.065,.047,.073],[.104,.071,.04,.069],[.166,.068,.038,.069],[.2,.052,.031,.068],[.218,.023,.015,.06],[.221,0,0,.059]],'leather',20,'z');
    const shaft=[[.044,.057,.067,-.052],[.086,.064,.084,-.045],[.118,.063,.079,-.049],[.137,.061,.068,-.056],[.15,.065,.068,-.059],[.158,.062,.063,-.061],[.2,.061,.062,-.062],[.242,.068,.061,-.061],[.249,.067,.062,-.061],[.249,.059,.055,-.061],[.21,.059,.055,-.061],[.18,.001,.001,-.061]];
    loft(p,leather,shaft,'leather',24);
    loft(p,dark,[[.222,.068,.063,-.061],[.227,.07,.065,-.061],[.244,.071,.064,-.061],[.25,.067,.063,-.061],[.25,.058,.054,-.061],[.227,.058,.055,-.061]],'leather',24);
    loft(p,0x251811,[[.246,.059,.056,-.061],[.218,.057,.054,-.061],[.213,.001,.001,-.061]],'satin',16);
    wire(p,trim,[[0,.218,-.125],[0,.26,-.137],[0,.27,-.115],[0,.244,-.11]],.006,'leather');
    const eyelets=[[.102,.091,.034],[.116,.065,.032],[.129,.042,.031],[.145,.022,.03],[.166,.014,.029],[.19,.012,.029],[.214,.009,.03],[.237,.007,.031]];
    wire(p,dark,eyelets.map(([y,z])=>[0,y-.017,z-.021]),.041,'leather');
    for(const s of [-1,1]){
      wire(p,trim,eyelets.map(([y,z,x])=>[s*(x+.008),y-.003,z-.008]),.0043,'leather');
      for(const [i,[y,z,x]] of eyelets.entries()){
        const angle=i<3?-.8:-.28;
        oval(p,0xe5b462,s*x,y,z,.008,.008,.004,angle,.28*s,0,'metal',8);
        oval(p,0x26180c,s*x,y+.001,z+.003,.004,.004,.003,angle,.28*s,0,'satin',7);
        if(i){
          const [Y,Z,X]=eyelets[i-1];
          wire(p,0xe7c995,[[-s*X,Y+.002,Z+.004],[0,(y+Y)/2+.005,(z+Z)/2+.011+.002*s],[s*x,y+.002,z+.004]],.003,'satin',4);
        }
      }
      wire(p,0xd7af79,[[0,.235,.023],[s*.043,.254,.028],[s*.05,.229,.039],[0,.234,.022],[s*.042,.209,.028],[s*.065,.17,.024]],.003,'satin');
      wire(p,dark,[[s*.061,.042,-.087],[s*.064,.099,-.075],[s*.061,.129,-.067]],.003,'leather');
      wire(p,trim,[[s*.059,.042,-.089],[s*.064,.089,-.092],[s*.059,.126,-.095]],.0015,'satin');
      for(let i=0;i<17;i++){
        const z=-.094+i*.017;
        const [,,ra,ya]=sole[sole.findIndex(v=>v[0]>z)-1];
        const x=.06+Math.max(0,.013-(z-.13)**2*1.8);
        rod(p,0xe0b876,[x*s,ya+ra,z],[x*s,ya+ra,z+.009],.0014);
      }
    }
    const toe=[];
    for(let i=0;i<=14;i++){const a=i*pi/14;toe.push([.0715*cos(a),.064+.044*sin(a),.13-.017*sin(a)]);}
    wire(p,dark,toe,.0028,'leather',16);
    wire(p,trim,toe.map(([x,y,z])=>[x,y,z+.008]),.001,'satin',16);
    for(const z of [-.08,.05,.09,.13,.17])box(p,heel,0,z<-.02?.005:.006,z,.105,.01,.022,'leather');
  }
  // A freed stave exposes its inner face and two freshly exposed radial edges.
  // Build them only on the breakup model, where the dark lining no longer exists.
  function stave(p,color,profile,a,sweep){
    const inside=profile.map(([h,r])=>[h,r-.018,r-.018]);
    loft(p,color,[...profile,...inside.slice().reverse(),profile[0]],'oak',2,'y',a,sweep);
    for(const angle of [a,a+sweep]){
      const xyz=[],uv=[],idx=[];
      for(const [h,r] of profile){
        const i=xyz.length/3;
        for(const d of [r,r-.018])xyz.push(sin(angle)*d,h,cos(angle)*d);
        uv.push(0,h,1,h);
        if(i) idx.push(i-2,i-1,i,i,i-1,i+1);
      }
      if(angle===a) idx.reverse();
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
      g.computeVertexNormals();part(p,g,0xd19657,'oak');
    }
  }
  function cooper(p,bucket,piece){
    const oak=[0xac6733,0x935226,0x8a512a,0xb77942,0xa86532,0xbd8147], count=bucket?15:20;
    const sections=bucket?[[0,.136],[.03,.142],[.24,.176],[.31,.184],[.319,.185]]:[[0,.302],[.055,.315],[.205,.344],[.43,.36],[.655,.344],[.805,.315],[.86,.302]];
    const last=sections[sections.length-1],f=last[0];
    const profile=sections.map(([h,r])=>[h,r,r]);
    if(!piece)loft(p,0x40251b,profile.map(([h,r])=>[h,r-.004,r-.004]),'satin',count*2);
    for(let j=0;j<count;j++){
      const a=j*tau/count,rr=last[1]-.018,sweep=tau/count-.012;
      if(piece){
        stave(piece('stave',0,a+sweep/2),pick(oak),profile,a,sweep);
        continue;
      }
      loft(p,pick(oak),[...profile,[f+.001,rr,rr],[f-.068,rr-.004,rr-.004]],'oak',2,'y',a,sweep);
      rod(p,0xdaa164,[sin(a)*profile[0][1],.009,cos(a)*profile[0][1]],[sin(a)*profile[1][1],profile[1][0],cos(a)*profile[1][1]],.0015);
    }
    for(const [y,r,w] of bucket?[[.043,.149,.025],[.271,.185,.025]]:[[.064,.326,.056],[.226,.354,.043],[.633,.354,.043],[.796,.326,.056]]){
      const slope=bucket?.15:y<.43?.15:-.15,ring=piece?piece('hoop'):p;
      const rim=[[r-.008-slope*w*.5,-w*.5],[r-slope*w*.5,-w*.5],[r+slope*w*.5,w*.5],[r-.008+slope*w*.5,w*.5]];
      if(piece)rim.push(rim[0]);
      revolve(ring,0x62584b,rim,'iron',32,0,y);
      const trim=piece?'iron':'metal';
      band(ring,0x908577,0,y+w*.49,0,r+slope*w*.49,.0028,trim);
      for(let i=0;i<6;i++)oval(ring,0xb1a189,r*sin(i*pi/3),y,r*cos(i*pi/3),w*.19,w*.19,w*.19,0,0,0,trim,6);
    }
    if(bucket){
      revolve(p,0x548793,[[.168,.28],[.154,.282],[.143,.278],[0,.279]],'water',32);
      for(let j=0;j<5;j++){
        const a=.6+j*.71,d=.011+rand()*.012;
        oval(p,0xb8d7da,sin(a)*.132,.28,cos(a)*.132,d,.001,.004,0,a,0,'water',8);
      }
      for(const s of [-1,1])oval(p,0x9d856e,s*.184,.262,0,.012,.021,.02,0,0,0,'metal');
      wire(p,0x554839,[[-.195,.26,0],[-.171,.353,.057],[0,.412,.098],[.171,.353,.057],[.195,.26,0]],.005,'metal',18);
      rod(p,0xb37540,[-.053,.409,.098],[.053,.409,.098],.014,.014,'oak');
    } else {
      if(piece){
        rod(piece('lid'),0x8f542c,[0,.012,0],[0,.046,0],.281,.281,'oak',32);
        p=piece('lid');
      }
      rod(p,0x57351c,[0,.8,0],[0,.833,0],.284,.284,'oak',32);
      for(let i=-4;i<=4;i++){
        const x=i*.061,span=Math.sqrt(.278**2-(Math.abs(x)+.03)**2);
        box(p,pick(oak),x,.836,0,.059,.01,span*2,'oak');
      }
      rod(p,0x754828,[.125,.84,0],[.125,.852,0],.032,.03,'oak',12);
      band(p,0x362617,0,.84,0,.282,.004,piece?'oak':'satin');
    }
  }
  function milk(p,piece){
    for(const [x,z,yaw] of [[-.084,.019,-.2],[.049,.048,.08],[.061,-.084,.43]]){
      if(piece)p=piece('bottle');
      revolve(p,0xf6eed6,[[0,0],[.052,0],[.058,.006],[.06,.014],[.06,.169],[.056,.195],[.035,.238],[.029,.268],[.029,.304],[.034,.31],[.034,.323],[0,.323]],'enamel',20,x,0,z);
      for(const [y,r,size] of [[.012,.058,.003],[.181,.058,.002],[.299,.03,.002],[.319,.033,.003]])
        band(p,0xfdfaf1,x,y,z,r,size,'enamel');
      revolve(p,0xc34e35,[[.036,.315],[.037,.319],[.036,.33],[.029,.333],[0,.333]],'worn',20,x,0,z);
      oval(p,0xc68043,x,.333,z,.02,.001,.02,0,0,0,'worn');
      oval(p,0x83a4af,x+.061*sin(yaw),.119,z+.059*cos(yaw),.028,.036,.003,0,yaw,0,'enamel');
      oval(p,0xeee3c8,x+.063*sin(yaw),.119,z+.062*cos(yaw),.023,.031,.003,0,yaw,0,'enamel');
      oval(p,0x55778a,x+.066*sin(yaw),.119,z+.065*cos(yaw),.011,.015,.003,0,yaw,0,'enamel');
    }
  }
  function crate(p,piece){
    const woods=[0xcf9556,0xae713b,0xc98343,0xc38c54];
    if(piece)box(piece('plank',pi/2),0x8a5935,0,.018,0,.575,.029,.452,'oak');
    else box(p,0x624327,0,.211,0,.575,.4,.452,'oak');
    for(const s of [-1,1]){
      for(const t of [-1,1])box(piece?piece('plank',0,0,pi/2):p,pick(woods),s*.278,.225,t*.2,.062,.45,.052,'oak');
      for(let j=0;j<4;j++){
        const y=.059+j*.113,slat=piece?piece('plank'):p;
        box(slat,pick(woods),0,y,.244*s,.65,.107,.029,'oak');
        box(piece?piece('plank',0,pi/2):p,pick(woods),.307*s,y,0,.03,.107,.455,'oak');
        for(const t of [-1,1])oval(slat,0x43372e,.264*t,y,.258*s,.011,.011,.005,0,0,0,piece?'oak':'worn',7);
      }
    }
    if(piece)p=piece('plank');
    box(p,0x784925,0,.225,.26,.318,.214,.009,'oak');plane(p,'peas',.225,.266,.305,.197);
    if(!piece)box(p,0x75853e,0,.407,0,.565,.022,.397,'satin');
    const peaColors=[0x91a047,0x91b142,0x72882b,0xc8c75d,0xb6b447,0x94983a];
    for(let j=-4;j<=4;j++)for(let i=-6;i<=6;i++){
      const x=i*.042+rand()*.014,z=j*.043+rand()*.01, r=.021+.01*rand();
      const color=pick(peaColors),y=.419+rand()*.024+.033*Math.max(0,1-16*x*x-36*z*z),angle=rand();
      // Sample the intact surface so the volley stays cheap even with both boxes open.
      if(piece&&(j%3||i%4))continue;
      oval(piece?piece('pea'):p,color,x,y,z,r,r*.93,r,0,angle,0,'satin',7);
    }
  }
  // Hollow, keeled feather vane. A pinched tip, raised rachis and a tapered
  // section work from both sides as the wing rolls through the upstroke.
  function vane(p,c,a,b,d,w,axis=[0,1,0],f='feather'){
    const v=V(...a),u=V(...b),q=V(...d),dir=V(...axis).normalize(),verts=[],uv=[],ix=[];
    const curve=new T.QuadraticBezierCurve3(v,u,q);
    const rings=f==='satin'?[.02,.91,.76,.01]:[.02,.54,.86,.98,.89,.69,.39,.01];
    for(let i=0;i<rings.length;i++){
      const t=i/(rings.length-1), m=curve.getPoint(t), z=curve.getTangent(t);
      const normal=z.clone().cross(dir).normalize(),span=normal.clone().cross(z).normalize();
      for(let j=0;j<5;j++){
        const angle=j*pi/2;
        const r=m.clone().addScaledVector(span,cos(angle)*w*rings[i]).addScaledVector(normal,sin(angle)*w*rings[i]*.31);
        verts.push(r.x,r.y,r.z);uv.push(j/4,t);
        if(i&&j){
          const k=i*5+j;ix.push(k-6,k-5,k,k-6,k,k-1);
        }
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();part(p,g,c,f);
  }
  function nest(p){
    const straw=[0x76442a,0x996238,0x663e27,0xad7c47,0x5b3620,0xd1a460];
    revolve(p,0x644027,[[0,0],[.108,.01],[.201,.086],[.222,.123],[.202,.141],[.158,.135],[.132,.085],[0,.067]],'bark',24);
    for(let j=0;j<75;j++){
      const angle=tau*rand(),h=.039+rand()*.105,r=.107+h*.76, bend=rand()-.5;
      const trail=[];
      for(let k=-2;k<=2;k++){
        const a=angle+k*.41, radius=r+.016*rand()+.006*k*k;
        trail.push([sin(a)*radius,h+bend*k*.027+rand()*.019,cos(a)*radius]);
      }
      wire(p,pick(straw),trail,.003+rand()*.0048,'satin',6);
      if(j%3===0)rod(p,pick(straw),trail[3],trail[4].map((v,i)=>v+(i===1?.032:.014)),.004,.001,'satin',5);
    }
    for(const [x,z,ang] of [[-.059,.036,.34],[.059,.047,-.32],[0,-.064,-.26]]){
      oval(p,0xb9d5c9,x,.149,z,.053,.078,.054,.2,0,ang,'satin',14);
      for(let j=0;j<13;j++){
        const a=rand()*tau,t=.12+rand()*1.32;
        oval(p,0x856855,x+sin(a)*sin(t)*.053-ang*.071*cos(t),.149+.075*cos(t),z+cos(a)*sin(t)*.054+.012*cos(t),.003,.003,.003,0,0,0,'satin',5);
      }
    }
  }
  function rooster(p){
    const gold=0xf9b440, red=0xd9311c;
    for(const s of [-1,1]){
      const x=s*.065,z=s*.027;
      rod(p,0xd38929,[x,.164,z-.019],[x,.023,z+.013],.015,.01,'satin',8);
      for(let j=0;j<3;j++){
        const a=[x,.024,z+.013],b=[x+.034*(j-1),.009,z+.082-.013*Math.abs(j-1)];
        rod(p,gold,a,b,.009,.006);
        rod(p,0xeac376,b,[b[0]+.004*(j-1),.003,b[2]+.017],.006,.001);
      }
      rod(p,0xd48221,[x,.027,z],[x,.007,z-.048],.009,.004);
      oval(p,0x4b3026,x,.177,z-.03,.057,.08,.063,.37,0,0,'feather');
    }
    const ink=[0x223649,0x254650,0x286c68,0x2b3f55,0x357573];
    oval(p,0x243540,0,.274,-.024,.15,.156,.226,-.08,0,0,'feather',18);
    oval(p,0x7b331f,0,.343,.005,.141,.102,.209,.02,0,0,'feather',18);
    for(let i=0;i<11;i++){
      const x=(i-5)*.022;
      vane(p,pick(ink),[x*.6,.312,-.145],[x,.735-1.12*Math.abs(x),-.386],[x*1.54,.289-1.2*Math.abs(x),-.431+Math.abs(x)*.59],.046,[1,.8,.5]);
      vane(p,pick(ink),[x*.7,.281,-.117],[x,.501,-.321],[x*1.22,.229,-.395+.45*Math.abs(x)],.031,[1,.54,0]);
      vane(p,pick([0xb95121,0xd77528,0xeb8d25]),[x*.5,.38,-.051],[x*1.2,.459,-.174],[x*1.27,.287,-.285],.037,[1,1,0]);
    }
    for(const s of [-1,1]){
      const wing=group(p,'wing'+s,s*.1,.34,.068);
      for(let j=0;j<11;j++){
        const t=j/10;
        vane(wing,pick(ink),[s*.011,.004,0],[s*.108,.057-.134*t,-.18],[s*(.287-.129*t),.236-.306*t,-.337+.171*t],.043,[0,1,.31]);
      }
      for(let j=0;j<8;j++){
        const t=j/7;
        vane(wing,pick([0x873a18,0xa34518,0xbf6824,0xd8832b]),[s*.01,.017,0],[s*.085,.043-.085*t,-.083],[s*(.193-.082*t),.136-.228*t,-.211+.114*t],.039,[0,1,.23]);
      }
      
      for(let j=0;j<7;j++){
        const u=j/6;
        vane(wing,pick([0xc9691f,0xb34419,0x843f19]),[-s*.021,.044,.041],[s*.11,.069-.098*u,-.018],[s*(.144-.069*u),.077-.165*u,-.136+.091*u],.025,[0,1,.5]);
      }
      oval(wing,0xa45420,.013*s,.007,.005,.047,.044,.054,.35,0,0,'feather');
    }
    const neck=group(p,'neck',0,.308,.102);
    loft(neck,0xc96219,[[-.093,.033,.031,-.043],[-.073,.074,.065,-.032],[-.036,.11,.09,-.016],[.011,.118,.102,.001],[.085,.098,.09,.02],[.15,.075,.069,.045],[.222,.062,.063,.057],[.264,.035,.041,.058]],'feather',18);
    for(let j=0;j<18;j++){
      const a=tau*j/18,h=.183+rand()*.026;
      vane(neck,pick([0xeb7a1c,0xea9328,0xdc7019,0xffb237,0xc3591a]),[sin(a)*.058,h,.055+cos(a)*.063],[sin(a)*.105,.071,.019+cos(a)*.104],[sin(a)*.132,-.048-.036*rand(),-.027+cos(a)*.11],.029,[cos(a),0,-sin(a)]);
    }
    const face=group(neck,'face',0,.233,.067);
    oval(face,0xf49b2f,0,0,0,.077,.081,.087,.1,0,0,'feather',16);
    oval(face,red,0,.067,-.006,.025,.032,.08,-.1,0,0,'satin');
    for(let j=0;j<5;j++){
      const h=j===0?.048:j===4?.048:.076;
      rod(face,0xeb321b,[0,.07,.051-.029*j],[0,.06+h,.059-.038*j],.02,.008);
      oval(face,0xe1331b,0,.06+h,.059-.038*j,.008,.012,.009);
    }
    for(const s of [-1,1]){
      oval(face,red,.052*s,-.001,.047,.027,.05,.045,.22,.26*s,0,'satin');
      oval(face,0x9a2a15,.062*s,-.027,.002,.017,.028,.019,.24,0,0,'satin');
      oval(face,0xffdda3,.072*s,-.026,.003,.012,.017,.014,.33,0,0,'satin');
      oval(face,0x46130b,.068*s,.017,.057,.014,.02,.021,0,s*.46,0,'enamel');
      oval(face,0xf4c145,.073*s,.017,.06,.014,.016,.016,0,s*.46,0,'enamel');
      oval(face,0x201816,.08*s,.017,.067,.009,.011,.01,0,s*.46,0,'enamel');
      oval(face,0xfffcec,.085*s,.023,.073,.004,.004,.004,0,0,0,'enamel',6);
      oval(face,0xbf2113,.019*s,-.063,.067,.023,.051,.019,-.24,0,0,'satin');
    }
    loft(face,0xffb626,[[.055,.039,.02,-.007],[.092,.035,.021,.003],[.147,.009,.008,-.012],[.156,0,0,-.024]],'satin',10,'z');
    const jaw=group(face,'jaw',0,-.021,.063);
    rod(jaw,0xe99b26,[0,0,0],[0,-.002,.08],.024,.003).scale.x=1.3;
  }
  function pigeon(p){
    const slate=0x6c8091;
    oval(p,slate,0,.082,.002,.061,.062,.135,-.08,0,0,'feather');
    for(let j=-3;j<=3;j++){
      const x=j*.012;
      vane(p,j%2?0x3c4754:0x435362,[x*.47,.078,-.043],[x,.074,-.142],[x*1.65,.104,-.207+.14*Math.abs(x)],.016,[1,0,0]);
    }
    oval(p,0x32635f,0,.109,.088,.052,.063,.058,.55,0,0,'feather');
    oval(p,0x435263,0,.14,.121,.045,.044,.049,.3,0,0,'feather');
    rod(p,0x353440,[0,.132,.153],[0,.124,.195],.016,.002);
    oval(p,0xf4dcbc,0,.145,.167,.013,.008,.011);
    for(const s of [-1,1]){
      oval(p,0xf39731,.039*s,.148,.137,.007,.01,.011,0,0,0,'enamel',8);
      oval(p,0x100f0d,.044*s,.148,.139,.005,.007,.006,0,0,0,'enamel',7);
      rod(p,0xb56046,[.026*s,.046,-.018],[.029*s,.019,-.056],.006,.004);
      const wing=group(p,'wing'+s,.038*s,.104,.031);
      for(let j=0;j<11;j++){
        const a=j/10;
        vane(wing,pick([0x394b5d,0x46596e,0x637a8f]),[0,0,0],[s*(.215-.142*a),.04,.057-.176*a],[s*(.303-.216*a**1.55),-.01,-.134-.087*a],.031,[0,.14,1]);
      }
      for(let j=0;j<9;j++){
        const a=j/8;
        vane(wing,pick([0x8296a8,0x8c9ba9,0x9ba6af]),[0,.002,0],[s*(.134-.109*a),.037,.05-.109*a],[s*(.238-.191*a),.026,-.032-.125*a],.031,[0,.07,1]);
      }
      for(let j=0;j<2;j++)vane(wing,0x29394b,[s*(.189-.04*j),.036,-.019],[s*(.161-.05*j),.044,-.067],[s*(.11-.053*j),.027,-.108],.011,[1,.12,0]);
    }
  }
  function cat(parent){
    const p=group(parent,'leap');
    const fore=group(p,'fore',0,.231,.12), hind=group(p,'hind',0,.19,-.13);
    const fur=0xd9873b, stripe=0x79391f, cream=0xfce0ad;
    oval(p,fur,0,.233,-.04,.104,.123,.199,-.36,0,0,'feather',16);
    oval(p,cream,0,.227,.098,.087,.129,.071,.44,0,0,'feather');
    for(const s of [-1,1]){
      oval(hind,fur,.071*s,-.068,.001,.074,.108,.103,-.69,0,0,'feather');
      oval(hind,cream,.094*s,-.16,.067,.048,.03,.065);
      oval(fore,fur,.045*s,-.092,0,.036,.128,.039,-.067,0,0,'feather');
      for(let j=0;j<2;j++)oval(fore,stripe,.045*s,-.087+j*.039,.001,.037,.011,.04,-.067);
      oval(fore,cream,.045*s,-.198,.023,.04,.033,.056);
      for(let j=-1;j<=1;j++)oval(fore,cream,.045*s+j*.022,-.209,.059,.018,.02,.026);
      for(let i=0;i<4;i++){
        const z=.026-i*.048,y=.378-.023*i;
        wire(p,stripe,[[0,y,z],[.069*s,y-.034,z-.012],[.099*s,y-.101,z+.014]],.011,'satin',6);
      }
    }
    const tail=group(p,'tail',0,.116,-.17);
    const points=[[0,0,0],[.06,.03,-.079],[.178,.06,-.057],[.243,.147,-.041],[.258,.252,-.067],[.211,.305,-.058]];
    wire(tail,fur,points,.026,'feather',22);
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    for(let i=0;i<6;i++){
      const t=.34+.119*i;
      rod(tail,stripe,curve.getPoint(t).toArray(),curve.getPoint(t+.051).toArray(),.028,.028,'satin',10);
    }
    oval(tail,cream,.212,.305,-.058,.028,.027,.028);
    const head=group(p,'face',0,.37,.139);
    oval(head,fur,0,0,0,.134,.111,.107,.13,0,0,'feather',18);
    const jaw=group(head,'jaw',0,-.046,.067);
    oval(jaw,0x421917,0,-.003,.021,.041,.027,.04);
    oval(jaw,0xef8477,0,-.012,.039,.023,.009,.022);
    oval(jaw,cream,0,-.024,.012,.046,.017,.04);
    for(const s of [-1,1]){
      loft(head,fur,[[.022,.052,.042,.001,s*.074],[.067,.048,.026,-.008,s*.079],[.15,.008,.008,-.018,s*.11],[.155,0,0,-.019,s*.11]],'feather',10);
      loft(head,0xd7816e,[[.046,.033,.014,.016,s*.074],[.067,.028,.013,.014,s*.081],[.135,0,0,-.009,s*.107]],'satin',9);
      for(let i=0;i<3;i++){
        const y=.02-i*.024;
        vane(head,stripe,[.123*s,y,.028],[.111*s,y+.006,.054],[.074*s,y-.013,.086],.009);
      }
      oval(head,0x42261f,.055*s,.012,.089,.037,.039,.016,0,s*.52,s*.2,'enamel');
      oval(head,0xd3d058,.055*s,.012,.094,.032,.033,.015,0,s*.52,s*.2,'enamel');
      oval(head,0x1c1917,.052*s,.012,.103,.013,.028,.011,0,s*.52,0,'enamel');
      oval(head,0xffffff,.047*s,.025,.115,.006,.006,.005,0,0,0,'enamel',7);
      oval(head,stripe,.05*s,.049,.084,.05,.011,.012,0,s*.47,s*.38);
      oval(head,cream,.028*s,-.035,.092,.044,.031,.037,0,.25*s);
      rod(head,0xfffdec,[.025*s,-.046,.109],[.026*s,-.079,.113],.008,.001);
      for(let i=0;i<3;i++){
        const y=-.026-.009*i;
        wire(head,0xf2dea8,[[s*.046,y,.121],[s*.126,y+.013,.123],[s*.19,y+.037-.028*i,.11]],.0015,'satin',5);
        oval(head,stripe,s*.043,y,.126,.0025,.0025,.0025,0,0,0,'satin',5);
      }
    }
    for(let i=-1;i<=1;i++)wire(head,stripe,[[i*.033,.106,.002],[i*.028,.09,.061],[i*.022,.058,.091]],.01,'satin',7);
    loft(head,0xa9564b,[[-.039,0,0,.127],[-.017,.022,.012,.124],[-.011,.016,.009,.124],[-.01,0,0,.124]],'enamel',8);
  }
  function tree(p){
    const wood=0x6e4c33;
    loft(p,wood,[[0,.206,.195],[.154,.149,.137,-.026],[.56,.113,.116,-.034,.03],[1.14,.094,.091,.012,-.035],[1.62,.088,.091,.063,-.048],[2,.071,.072,.077,.038],[2.48,.048,.055,.096,.026],[2.82,.015,.015,.148,-.136]],'bark',14);
    const crown=group(p,'crown',0,1.5,0);
    const leaf=[0x628038,0x7b913e,0x9aa847,0x526d35,0x8b963c,0xb69c40,0x76913c,0x728a32];
    for(let j=0;j<12;j++){
      const a=j*2.403,r=j<8?.58:j<11?.37:.05,h=j<8?.83+rand()*.43:j<11?1.44:1.72;
      const tip=V(r*sin(a),h,r*cos(a)),knot=V(.36*sin(a),h-.51,.35*cos(a)),begin=V(-.039,h-.955,.046);
      rod(crown,wood,begin.toArray(),knot.toArray(),.055,.038,'bark',9);
      rod(crown,wood,knot.toArray(),tip.toArray(),.039,.013,'bark',8);
      for(const s of [-1,1]){
        const end=tip.clone().add(V(s*.26*cos(a),-.11,-s*.26*sin(a)));
        rod(crown,wood,knot.toArray(),end.toArray(),.023,.009,'bark',7);
      }
      const sz=.415+rand()*.094;
      const hull=new T.IcosahedronGeometry(sz,1);
      const pos=hull.attributes.position;
      for(let i=0;i<pos.count;i++){
        const v=V().fromBufferAttribute(pos,i);
        v.multiplyScalar(.94+.10*sin(48*v.x+21*v.y)*cos(32*v.z-29*v.y));
        pos.setXYZ(i,v.x,v.y,v.z);
      }
      hull.computeVertexNormals();
      part(crown,hull,pick([0x4f672c,0x5f7835,0x49692d,0x657b31]),'satin',...tip.toArray(),rand(),rand(),rand());
      for(let k=0;k<56;k++){
        const y=1-2*k/56,radius=Math.sqrt(1-y*y),u=2.4*k+rand()*.2;
        const normal=V(sin(u)*radius,y,cos(u)*radius), tangent=V(cos(u),.3,-sin(u));
        const middle=tip.clone().addScaledVector(normal,sz*(.98+rand()*.15));
        const start=middle.clone().addScaledVector(tangent,-.087).addScaledVector(normal,-.091);
        const end=middle.clone().addScaledVector(tangent,.098);end.y-=.04+rand()*.08;
        const mid=middle.clone().addScaledVector(normal,.036);mid.y+=.12*rand();
        vane(crown,pick(leaf),start.toArray(),mid.toArray(),end.toArray(),.061+rand()*.024,[.15,.79,.45],'satin');
      }
    }
  }
  function animate(p,kind){
    const bone=n=>p.getObjectByName(n), left=bone('wing-1'),right=bone('wing1');
    if(kind==='rooster'){
      const neck=bone('neck'),head=bone('face'), jaw=bone('jaw');
      return (t,a=0)=>{
        const beat=sin(t*18),pulse=.5+.5*sin(t*4.8);
        neck.rotation.x=.05*sin(t*3.5)-.49*a;
        head.rotation.set(.07*sin(t*3.5+.42)-.39*a+.055*a*beat,.37*sin(t*2.32)*(1-a),.074*sin(t*2.1));
        jaw.rotation.x=a*(.61+.24*pulse+.06*beat);
        right.rotation.z=-.89+.043*sin(t*3.61)+a*(1.23+.41*beat);
        left.rotation.z=-right.rotation.z;
      };
    }
    if(kind==='pigeon'){
      return (t,a=1)=>{
        const cycle=t*27, spread=.44+.56*a;
        right.rotation.z=spread*(.13+1.07*sin(cycle));left.rotation.z=-right.rotation.z;
        left.rotation.x=right.rotation.x=.08+.26*cos(cycle);
        right.rotation.y=.035+.18*sin(cycle-.6);left.rotation.y=-right.rotation.y;
      };
    }
    if(kind==='cat'){
      const tail=bone('tail'),head=bone('face'),jaw=bone('jaw');
      const leap=bone('leap'),fore=bone('fore'),hind=bone('hind');
      return (t,a=0,age=1)=>{
        // Initial bound clears the pea crate before two shorter landing strides.
        const run=Math.min(1,Math.max(0,age));
        const u=run<.54?run/.54:((run-.54)/.23)%1;
        const h=4*u*(1-u), pitch=-sin(u*tau);
        leap.position.y=(run<.54?.685:.128)*h;
        leap.rotation.x=pitch*(run<.54?.26:.091);
        fore.rotation.x=-h*(run<.54?1.02:.45)+pitch*.23;
        hind.rotation.x=h*(run<.54?1.14:.58)+pitch*.19;
        leap.scale.z=1+.33*h;
        leap.scale.y=1-.11*h;
        head.rotation.set(-.11-.31*a+.061*sin(t*3.9),sin(t*2.24)*.26,sin(t*3.7)*.09);
        jaw.rotation.x=a*(.41+.17*sin(t*11));
        tail.rotation.y=.29*sin(t*3.7)+a*.36*sin(t*7.4)+h*.53;
        tail.rotation.z=.22*sin(t*3.7+.41)-.13;
      };
    }
    if(kind==='tree'){
      const crown=bone('crown');
      return (t,a=0)=>{
        crown.rotation.z=.012*sin(t*1.6)+.073*a*sin(t*26);
        crown.rotation.x=.008*sin(t*1.9+.24)+.04*a*sin(t*22);
      };
    }
  }
  const builders={rooster,pigeon,nest,boot,clock,pin,bucket:p=>cooper(p,true),milk,post,barrel:p=>cooper(p,false),crate,coin,tree,cat};
  // Run the intact model's recipe with separate batches for each moving body.
  // Local axes give staves and planks a common resting face even at the corners.
  const broken=new Map();
  function makeFragments(kind){
    const parts=[];
    function piece(type,rx=0,ry=0,rz=0){
      const model=group(null,kind);
      model.rotation.set(rx,ry,rz);
      parts.push({model,type});
      return model;
    }
    const old=seed;seed=42;
    if(kind==='barrel')cooper(null,false,piece);
    else if(kind==='milk')milk(null,piece);
    else if(kind==='crate')crate(null,piece);
    seed=old;
    for(const part of parts){
      const {model,type}=part;
      batch(model);
      model.name=type;
      const inverse=model.quaternion.clone().invert(),bounds=new T.Box3();
      for(const mesh of model.children){
        mesh.geometry.applyQuaternion(inverse);
        mesh.geometry.computeBoundingBox();
        bounds.union(mesh.geometry.boundingBox);
      }
      const mid=bounds.getCenter(V()),half=bounds.getSize(V()).multiplyScalar(.5);
      for(const mesh of model.children)mesh.geometry.translate(-mid.x,-mid.y,-mid.z);
      model.position.copy(mid).applyQuaternion(model.quaternion);
      part.half=half;part.radius=Math.min(half.x,half.y,half.z);
    }
    return parts;
  }
  globalThis.breakupParts=function breakupParts(kind){
    if(!broken.has(kind))broken.set(kind,makeFragments(kind));
    return broken.get(kind).map(({model,type,half,radius})=>({model:model.clone(),type,half:half.clone(),radius}));
  };
  globalThis.createProp=function createProp(kind){
    if(!models.has(kind)){
      if(!Object.prototype.hasOwnProperty.call(builders,kind)) throw new Error('Unrecognised prop '+kind);
      seed=42;const model=group(null,kind);
      builders[kind](model);batch(model);models.set(kind,model);
    }
    const instance=models.get(kind).clone(),pose=animate(instance,kind);
    if(pose){instance.userData.animate=pose;pose(0);}
    return instance;
  };
})(THREE);
