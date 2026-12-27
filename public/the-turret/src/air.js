// Post II. Wing and fuselage stations adapted from the studio's Window Playing III
// Bf 109 miniature. Everything here is in flight trim. Positive Z points forward.
function makeAir(kind) {
  const T = THREE, fw = kind === 'fw', PI = Math.PI;
  const cache = makeAir.prototypes || (makeAir.prototypes = {});
  const fighter = (cache[kind] || (cache[kind] = airframe())).clone();
  const prop = fighter.getObjectByName('Propeller');
  const phase = Math.random() * 2 * PI;
  // Head-on view, negative X first. The pilot's port is the viewer's right.
  fighter.userData.wings = ['Starboard', 'Port'].map(id => fighter.getObjectByName(id));
  fighter.userData.animate = (t, speed=1) => {
    // The exposure integrates most of a rotation. Only the difference between
    // shaft speed and shutter cadence is visible in the soft blade shadows.
    prop.rotation.z = phase - t * speed * (fw ? 11.1 : 12.6);
  };
  return fighter;

  function canvasTexture(canvas) {
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  // One deterministic atlas for both sides of a type. The first strip wraps
  // the hull. Separate upper and lower wing strips meet at the leading edge.
  function enamel() {
    const c = document.createElement('canvas');
    c.width=c.height=1024;
    const p=c.getContext('2d');
    let seed=fw ? 8291 : 2359;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const dark=fw?'#414b50':'#394438', light=fw?'#737b78':'#777860';
    function poly(color, ...pts) {
      p.fillStyle=color;
      p.beginPath();
      for(let i=0;i<pts.length;i+=2)p.lineTo(pts[i],pts[i+1]);
      p.closePath();p.fill();
    }
    function stripe(x,y,w,h,col) {p.fillStyle=col;p.fillRect(x,y,w,h)}
    function cross(x,y,size) {
      p.save();p.translate(x,y);p.scale(size,size);
      for(const [color,d] of [['#dddacd',.16],['#202323',.087]]){
        stripe(-.5,-d,1,d*2,color);stripe(-d,-.5,d*2,1,color);
      }
      p.restore();
    }
    function seam(x1,y1,x2,y2) {
      for(const [o,col] of [[1.5,'#fffce447'],[0,'#12191e9a']]) {
        p.strokeStyle=col;p.lineWidth=1.4;p.beginPath();
        p.moveTo(x1+o,y1+o);p.lineTo(x2+o,y2+o);p.stroke();
      }
      const count=Math.hypot(x1-x2,y1-y2)/8;
      p.fillStyle='#10161c83';
      for(let i=1;i<count;i++)p.fillRect(x1+4+(x2-x1)*i/count,y1+4+(y2-y1)*i/count,1.65,1.65);
    }
    stripe(0,0,1024,1024,'#adb5b2');
    // Broken mottle, upper surface splinter camouflage, aft recognition band.
    stripe(0,0,1024,110,dark);
    for(let i=0;i<1250;i++){
      const y=76+random()**2*156;
      p.globalAlpha=(.26+random()*.55)*(1-(y-76)/265);
      p.beginPath();p.ellipse(random()*1024,y,4+random()*11,5+random()*15,random()-.5,0,2*PI);
      p.fillStyle=random()>.5?light:dark;p.fill();
    }
    p.globalAlpha=1;
    poly(light,130,0,350,0,284,127,152,113);
    poly(light,500,0,765,0,801,93,670,119);
    poly(dark,735,45,1024,5,1024,111,876,101);
    stripe(198,0,52,401,fw?'#8c3026':'#d9af39');
    if(!fw)poly('#e7b542',807,307,1024,206,1024,403,810,403);
    cross(339,181,94);
    for(const x of [113,185,263,332,397,477,542,654,739,819,953])seam(x,0,x,398);
    for(const y of [78,255,334])seam(0,y,1024,y);
    const exhaust=fw?769:873;
    const soot=p.createLinearGradient(471,0,exhaust,0);
    soot.addColorStop(0,'#281e1300');soot.addColorStop(1,'#171712df');
    poly(soot,470,155,exhaust,126,exhaust,191,473,219);
    for(let i=0;i<94;i++){
      const y=115+random()*(fw?120:85);
      p.globalAlpha=.18*random();
      stripe(exhaust,y,-random()*266,random()*9,'#130d08');
    }
    p.globalAlpha=1;
    // Decals and control surfaces track the local wing chord.
    for(const top of [true,false]){
      p.save();p.translate(0,top?406:714);
      stripe(0,0,1024,307,top?light:'#a3adb1');
      if(top){
        poly(dark,0,0,223,0,437,156,190,305,0,305);
        poly(dark,454,0,623,0,855,161,689,307,492,307,593,145);
        poly(dark,821,0,1024,0,1024,138,930,162);
        const shade=p.createLinearGradient(0,0,260,0);
        shade.addColorStop(0,'#191614ce');shade.addColorStop(1,'#19161400');
        stripe(0,0,260,307,shade);
      }else{
        stripe(866,0,158,307,fw?'#859092':'#d8aa39');
        p.fillStyle='#475054';p.beginPath();p.ellipse(258,118,65,49,0,0,2*PI);p.fill();
        p.fillStyle='#929da2';p.beginPath();p.ellipse(258,118,61,45,0,0,2*PI);p.fill();
      }
      p.save();p.translate(685,143);p.scale(1,1.13);cross(0,0,157);p.restore();
      for(let x=116;x<1010;x+=98)seam(x,0,x,223);
      seam(0,42,1024,42);seam(0,223,1024,223);seam(462,223,462,305);
      stripe(0,222,1024,4,'#24242493');
      stripe(0,0,1024,5,'#e9d9b77e');
      p.restore();
    }
    // Scuffs gather around access panels, wing roots and leading edges.
    for(let i=0;i<3000;i++){
      const trailing=i<1300;
      const x=random()*(trailing?1024:317),y=(random()>.5?410:718)+random()**(trailing?4:1)*218;
      stripe(x,y,random()*6+1,random()*2+1,random()>.35?'#d9ddd975':'#1b181849');
    }
    return canvasTexture(c);
  }

  function rotor(radius,nose) {
    const c=document.createElement('canvas');
    c.width=c.height=256;
    const ctx=c.getContext('2d');
    ctx.translate(128,128);
    for(let blade=0;blade<3;blade++){
      // Overlap successive angular samples to blur each blade along its arc.
      for(let i=-15;i<=15;i++){
        ctx.save();ctx.rotate(i*.023);
        ctx.fillStyle='rgba(10,13,18,'+(.040*Math.exp(-i*i/86))+')';
        ctx.beginPath();ctx.moveTo(10,-4);
        ctx.bezierCurveTo(40,-11,78,-15,122,-4);
        ctx.quadraticCurveTo(131,1,122,5);
        ctx.bezierCurveTo(80,3,58,11,10,4);ctx.fill();
        ctx.restore();
      }
      ctx.rotate(PI*2/3);
    }
    ctx.beginPath();ctx.arc(0,0,124,0,2*PI);ctx.fillStyle='#0b151c18';ctx.fill();
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.arc(0,0,119,-.5,.5);
      ctx.lineWidth=2;ctx.strokeStyle='#ffcb5532';ctx.stroke();ctx.rotate(PI*2/3);
    }
    const disc=new T.Mesh(new T.PlaneGeometry(radius*.2,radius*.2),
      new T.MeshBasicMaterial({map:canvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide}));
    disc.material.forceSinglePass=true;
    disc.position.set(0,.005,nose*.1);
    disc.name='Propeller';
    return disc;
  }

  function airframe(){
    const frame=new T.Group();
    frame.name=fw?'Fw 190':'Bf 109';
    const skin=new T.MeshPhongMaterial({map:enamel(),vertexColors:true,shininess:29,specular:0x565854});
    const trim=new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x71736e});
    const glazing=new T.MeshPhongMaterial({color:0x395968,specular:0xe0efff,shininess:71,
      transparent:true,opacity:.64,depthWrite:false});
    const graphite=0x262a2a, edge=0xabb0ad, steel=0x596265, black=0x101314;
    const color=new T.Color();
    // Batch geometry by finish and moving part. Units are tenths of wingspan.
    function batch(group,material) {
      const positions=[],normals=[],colors=[],uv=[],indices=[];
      function add(g,col) {
        const a=g.attributes;
        const base=positions.length/3;
        color.setHex(col);
        for(let i=0;i<a.position.count;i++){
          positions.push(a.position.getX(i)/10-group.position.x,a.position.getY(i)/10-group.position.y,a.position.getZ(i)/10-group.position.z);
          normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
          colors.push(color.r,color.g,color.b);
          if(material.map)uv.push(a.uv.getX(i),a.uv.getY(i));
        }
        for(const i of g.index.array)indices.push(i+base);
      }
      function end(){
        const g=new T.BufferGeometry();
        for(const [name,data,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]]){
          if(data.length)g.setAttribute(name,new T.Float32BufferAttribute(data,size));
        }
        g.setIndex(indices);g.computeBoundingSphere();
        group.add(new T.Mesh(g,material));
      }
      return {add,end};
    }
    const shell=batch(frame,skin), fittings=batch(frame,trim), windows=batch(frame,glazing);
    function oval(x,y,z,rx,ry,rz,col,b=fittings){
      b.add(new T.SphereGeometry(1,10,7).scale(rx,ry,rz).translate(x,y,z),col);
    }
    function rod(a,b,r,col,out=fittings,r2=r,n=7){
      const p=new T.Vector3(...a),q=new T.Vector3(...b).sub(p);
      const g=new T.CylinderGeometry(r2,r,q.length(),n);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.normalize()));
      g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
      out.add(g,col);
    }
    function loft(out,rows,mode,col,dir=1,n=32){
      // Station, offset along chord, height / center, half chord, airfoil depth.
      const pos=[],uv=[],tri=[],tail=mode==='tail',wing=mode==='wing'||tail,fin=mode==='fin',hood=mode==='hood';
      const reverse=fin||wing&&dir===1;
      const stride=wing?n+2:hood?n+1:n;
      for(let j=0;j<rows.length;j++){
        const [a,b,y,r,h]=rows[j];
        for(let i=0;i<stride;i++){
          // Independent rows at each feather edge keep the two UV islands
          // separate. No interpolated sliver of insignia on the wing's rim.
          const lower=wing&&i>n/2;
          const theta=(lower?i-1:i)*(hood?PI:2*PI)/n,co=Math.cos(theta),si=Math.sin(theta);
          if(wing){
            pos.push(dir*a,y+h*si*(1+.42*co),b+r*co);
            uv.push((tail?316+a*142:2+a*204)/1024,1-((lower?718:410)+(1-co)*149)/1024);
          }else if(fin){
            pos.push(b+r*co,a,y+h*si);
            uv.push((338+154*a)/1024,1-(410+(1-si)*149)/1024);
          }else{
            pos.push(b+r*co,y+h*si,a);
            uv.push((a+5.4)/9.7,1-(5+Math.acos(si)/PI*389)/1024);
          }
          if(j && (wing?i!==n/2&&i<stride-1:i<n)){
            const u=(j-1)*stride+i,v=(j-1)*stride+(i+1)%stride;
            if(reverse)tri.push(u,u+stride,v,v,u+stride,v+stride);
            else tri.push(u,v,u+stride,v,v+stride,u+stride);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(tri);g.computeVertexNormals();
      if(wing){
        const v=g.attributes.normal;
        for(let j=0;j<rows.length;j++){
          const start=j*stride;
          for(const [u,w] of [[start,start+stride-1],[start+n/2,start+n/2+1]]){
            const normal=new T.Vector3().fromBufferAttribute(v,u).add(new T.Vector3().fromBufferAttribute(v,w)).normalize();
            v.setXYZ(u,normal.x,normal.y,normal.z);
            v.setXYZ(w,normal.x,normal.y,normal.z);
          }
        }
      }
      out.add(g,col);
    }
    const hull=fw?
      [[-4.38,.1,.03,.04],[-4.16,.13,.145,.23],[-3.57,.13,.24,.34],[-2,.08,.4,.49],[-1,.04,.485,.57],[-.05,0,.53,.65],[.91,0,.585,.67],[1.7,.025,.59,.64],[2.05,.05,.624,.625],[2.48,.05,.644,.636],[3.27,.05,.64,.641],[3.48,.05,.605,.605],[3.52,.05,.557,.556]]:
      [[-5.14,.04,.03,.04],[-4.85,.02,.14,.22],[-3.8,.02,.235,.33],[-2.2,.02,.38,.5],[-1,.01,.485,.59],[-.35,0,.54,.62],[.6,0,.55,.63],[1.7,0,.51,.61],[2.95,0,.46,.54],[3.65,.02,.39,.46],[4.1,.05,.35,.35]];
    loft(shell,hull.map(([z,y,r,h])=>[z,0,y,r,h]),'body',0xffffff,1,48);
    const main=fw?
      [[.20,.77,-.33,1.34,.17],[.69,.77,-.32,1.26,.17],[1.07,.78,-.29,1.12,.153],[3.86,.53,-.02,.72,.09],[4.78,.46,.077,.59,.065],[4.96,.45,.094,.48,.041],[5,.44,.10,.08,.009]]:
      [[.20,.56,-.33,1.47,.19],[.66,.56,-.32,1.47,.18],[1.32,.53,-.27,1.18,.16],[4.42,.25,.018,.71,.078],[4.82,.21,.054,.43,.055],[4.97,.22,.067,.19,.034],[5,.22,.07,.02,.009]];
    const back=fw?.66:0;
    const fin=fw?
      [[.10,0,-3.47,.117,.91],[.4,0,-3.63,.097,.78],[1.42,0,-3.89,.056,.515],[1.51,0,-3.91,.038,.38],[1.55,0,-3.93,.008,.15]]:
      [[0,0,-4.05,.13,1.04],[.45,0,-4.32,.095,.78],[1.31,0,-4.62,.055,.48],[1.49,0,-4.68,.04,.36],[1.58,0,-4.69,.022,.21],[1.61,0,-4.69,.009,.04]];
    loft(shell,fin,'fin',0xf6f6f1);
    for(const s of [-1,1]){
      const part=new T.Group();
      part.position.set(.052*s,-.031,.059);part.name=s<0?'Starboard':'Port';
      frame.add(part);
      const painted=batch(part,skin),hardware=batch(part,trim);
      loft(painted,main,'wing',0xffffff,s,40);
      loft(shell,[[0,-4.22+back,.13,.89,.11],[1.51,-4.49+back,.20,.53,.056],[1.83,-4.57+back,.21,.34,.04],[1.90,-4.61+back,.22,.02,.01]],'tail',0xf6f6f1,s,20);
      oval(4.923*s,.062,fw?.85:.43,.052,.047,.096,s<0?0x386953:0x9a3730,hardware);
      if(fw){
        for(const [x,z,y] of [[.84,2.30,-.30],[2.32,1.82,-.18]]){
          rod([s*x,y,z-.65],[s*x,y,z],.042,graphite,hardware,.036,9);
          rod([s*x,y,z-.08],[s*x,y,z+.008],.047,steel,hardware,.047,9);
        }
        for(let i=0;i<4;i++){
          const z=1.64+i*.124;
          rod([s*.519,-.27,z],[s*.577,.308,z-.026],.047,graphite);
          rod([s*.563,-.22,z+.031],[s*.602,.224,z+.014],.019,steel);
        }
      }else{
        oval(s*1.18,-.436,.08,.398,.14,.676,0x7e8783,hardware);
        oval(s*1.18,-.45,.594,.309,.091,.14,graphite,hardware);
        for(let i=0;i<6;i++){
          const z=2+i*.205,x=s*(.568-.014*i);
          rod([x*.70,.104,z],[x,.136,z-.161],.068,0x6d5341);
          oval(x,.145,z-.171,.053,.047,.032,black);
        }
        oval(.47*s,.284,1.76,.13,.136,.369,0x61634f);
      }
      painted.end();hardware.end();
      // Rudder hinge follows the fin taper.
      for(let i=1;i<fin.length;i++){
        const hinge=([y,x,z,r,h])=>[s*r*.91,y,z-h*.49];
        rod(hinge(fin[i-1]),hinge(fin[i]),.009,graphite);
      }
    }
    if(!fw){
      oval(-.557,.025,2.08,.158,.149,.49,0x656b56);
      oval(-.562,.04,2.48,.12,.099,.062,black);
      oval(0,-.443,3.09,.319,.267,.675,0xd5a639);
      oval(0,-.501,3.6,.241,.107,.109,black);
      rod([0,.55,-.85],[0,1.26,-.95],.043,steel,fittings,.022);
    }
    rod([0,fw?.98:1.26,-.95],[0,1.50,-4.58+back],.007,graphite);
    const hood=fw?
      [[-1.81,0,.484,.07,.054],[-.98,0,.533,.308,.433],[-.45,0,.561,.42,.597],[.055,0,.571,.417,.569],[.433,0,.585,.369,.50],[.89,0,.554,.298,.061]]:
      [[-1.02,0,.488,.262,.12],[-.658,0,.507,.39,.51],[.197,0,.501,.405,.524],[.52,0,.501,.371,.448],[.911,0,.471,.325,.063]];
    loft(windows,hood,'hood',0xffffff,1,16);
    for(let j=0;j<hood.length;j++){
      const at=(k,phi)=>[Math.cos(phi)*hood[k][3],hood[k][2]+Math.sin(phi)*hood[k][4],hood[k][0]];
      if(j===1||j===hood.length-2||!fw&&j===2){
        for(let i=0;i<12;i++)rod(at(j,i*PI/12),at(j,(i+1)*PI/12),.021,steel);
      }
      if(j)for(const a of [0,PI,.24*PI,.76*PI]){
        if(!fw||a===0||a===PI||j===hood.length-1)rod(at(j-1,a),at(j,a),.022,graphite);
      }
      if(j===0||j===hood.length-1)rod(at(j,0),at(j,PI),.032,steel);
    }
    oval(0,.592,0,.368,.13,.82,black);
    oval(0,.699,-.429,.296,.27,.094,0x322d27);
    oval(0,.829,-.202,.146,.167,.146,0x46392c);
    oval(0,.854,-.1,.137,.067,.065,black);
    const nose=fw?3.655:4.145;
    if(fw){
      rod([0,.05,3.34],[0,.05,3.483],.587,black,fittings,.558,40);
      for(let i=0;i<14;i++){
        const a=i*PI/7;
        rod([.259*Math.sin(a),.05+.259*Math.cos(a),3.52],[.531*Math.sin(a+.2),.05+.531*Math.cos(a+.2),3.52],.042,0x474948,fittings,.025);
      }
      const lip=new T.TorusGeometry(.562,.037,7,40);
      fittings.add(lip.translate(0,.05,3.505),0xbb9251);
      fittings.add(new T.TorusGeometry(.606,.014,6,40).translate(0,.05,3.47),edge);
      fittings.add(new T.TorusGeometry(.643,.013,6,40).translate(0,.05,2.91),steel);
    }else{
      rod([0,.05,4.1],[0,.05,4.129],.352,graphite,fittings,.35,32);
    }
    const radius=fw?.293:.339;
    for(const [z0,z1,r0,r1,col] of [[-.044,.072,1,1,fw?0x8b3026:graphite],[.072,.105,1,.98,edge],[.105,.245,.98,.84,graphite],[.245,.391,.84,.56,0x2d3030],[.391,.464,.56,.242,graphite],[.464,.476,.242,.129,edge]]){
      rod([0,.05,nose+z0],[0,.05,nose+z1],r0*radius,col,fittings,r1*radius,32);
    }
    oval(0,.05,nose+.472,.043,.043,.013,black);
    frame.add(rotor(fw?1.535:1.49,nose));
    shell.end();fittings.end();windows.end();
    return frame;
  }
}
