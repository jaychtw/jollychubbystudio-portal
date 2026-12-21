/* Gate B12. Local origin is the cargo threshold, with the camera approaching from +Z. */
(() => {
  'use strict';
  window.makeApron = (scene, frame) => {
    const T = THREE, V = T.Vector3, pi = Math.PI, TAU = pi * 2;
    const {sin,cos,sqrt} = Math;
    const root = new T.Group(), start = frame(864);
    root.position.set(start.x, 0, start.z - 186);
    root.name = 'B12 · international apron';
    scene.add(root);
    const cache = new Map();
    const color = h => {
      if (!cache.has(h)) cache.set(h,new T.Color(h).convertSRGBToLinear());
      return cache.get(h);
    };
    let seed = 6381;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const texture = (w,h,paint) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      paint(c.getContext('2d'),w,h);
      const map = new T.CanvasTexture(c);
      map.encoding = T.sRGBEncoding;
      map.anisotropy = 4;
      return map;
    };
    function mesh(g,m,x=0,y=0,z=0) {
      const o = new T.Mesh(g,m);
      o.position.set(x,y,z);
      root.add(o); return o;
    }
    // Bake the apron into material batches. Draw count is independent of the
    // number of vehicles, gantry struts, safety markings, and turbine blades.
    function batch(material) {
      return {material,positions:[],normals:[],colors:[],uv:[]};
    }
    const type = (basic=false,params={}) => batch(basic ?
      new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...params}) :
      new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x151515,shininess:24,...params}));
    const paint = type(), lit = type(true), steel = type(false,{specular:0x696969,shininess:55});
    const glass = type(false,{specular:0x98b9cb,shininess:20});
    paint.material.color.setRGB(1.03,1.045,1.06);
    steel.material.color.setRGB(.98,1.02,1.14);
    glass.material.color.setRGB(.82,.95,1.12);
    const a = new V(), b = new V(), n = new V();
    function face(m,h,A,B,C,D=null,tex=null) {
      const c = color(h), [x,y,z] = A;
      a.set(B[0]-x,B[1]-y,B[2]-z);
      b.set(C[0]-x,C[1]-y,C[2]-z);
      n.crossVectors(a,b).normalize();
      const add = (p,u,v) => {
        m.positions.push(p[0],p[1],p[2]);
        m.normals.push(n.x,n.y,n.z);
        m.colors.push(c.r,c.g,c.b);
        if (tex) m.uv.push(u,v);
      };
      add(A,0,1);add(B,1,1);add(C,1,0);
      if (D) {add(A,0,1);add(C,1,0);add(D,0,0);}
    }
    function bake(m) {
      const g = new T.BufferGeometry();
      for (const [name,data,stride] of [['position',m.positions,3],['normal',m.normals,3],['color',m.colors,3],['uv',m.uv,2]])
        if (data.length) g.setAttribute(name,new T.Float32BufferAttribute(data,stride));
      const o = mesh(g,m.material);
      m.positions = m.normals = m.colors = m.uv = null;
      return o;
    }
    const box = (x,y,z,w,h,d,c,m=paint) => {
      const X=x+w/2,Y=y+h/2,Z=z+d/2;
      x-=w/2; y-=h/2; z-=d/2;
      const A=[x,y,z],B=[x,Y,z],C=[X,Y,z],D=[X,y,z],E=[x,y,Z],F=[x,Y,Z],G=[X,Y,Z],H=[X,y,Z];
      face(m,c,A,B,C,D);face(m,c,E,H,G,F);
      face(m,c,A,E,F,B);face(m,c,D,C,G,H);
      face(m,c,A,D,H,E);face(m,c,B,F,G,C);
    };
    // Varying-radius tubing along any axis, including tapered mechanical parts.
    const vec=(p)=>new V(...p);
    function tube(A,B,r,c,m=paint,k=8,R=r,ends=true) {
      const a=vec(A),b=vec(B),v=b.clone().sub(a).normalize(),u=new V(0,1,0);
      if(Math.abs(v.y)>.99)u.set(0,0,1);
      const w=new V().crossVectors(v,u).normalize();
      u.crossVectors(w,v).normalize();
      let L,H;
      for(let i=0;i<=k;i++) {
        const t=TAU*i/k,j=u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t));
        const l=a.clone().addScaledVector(j,r).toArray(),h=b.clone().addScaledVector(j,R).toArray();
        if(i) {
          face(m,c,L,l,h,H);
          if(ends) {face(m,c,A,l,L);face(m,c,B,H,h);}
        }
        L=l;H=h;
      }
    }
    const pillar = (x,y,z,r,h,c,m=paint,k=10,R=r) => tube([x,y,z],[x,y+h,z],r,c,m,k,R);
    const white=0xe9e7da,navy=0x132339,ink=0x111925,grey=0x8996a1,tire=0x151b24,orange=0xf46822,yellow=0xffba24,red=0xce3124,blue=0x167795;
    // Low-contrast concrete aggregate, seams, expansion joints and wheel scuffs.
    const concrete = texture(512,512,(g,W,H)=>{
      g.fillStyle='#89909a';g.fillRect(0,0,W,H);
      for(let i=0;i<4;i++) {
        const x=i%2*256,y=Math.floor(i/2)*256;
        g.fillStyle='rgba(245,234,201,'+(.04+rnd()*.2)+')';g.fillRect(x,y,256,256);
        g.strokeStyle='#606670';g.lineWidth=2;g.strokeRect(x,y,256,256);
        g.strokeStyle='#b5b8b7';g.lineWidth=1;g.strokeRect(x+2,y+2,252,252);
      }
      for(let i=0;i<120;i++){
        g.fillStyle='rgba(25,35,38,0.035)'; g.fillRect(rnd()*W,rnd()*H,1+rnd()*13,2+rnd()*30);
      }
      const p=g.getImageData(0,0,W,H);
      for(let i=0;i<p.data.length;i+=4) {
        const q=(rnd()-.5)*19;
        p.data[i]+=q;p.data[i+1]+=q;p.data[i+2]+=q;
      }
      g.putImageData(p,0,0);
    });
    concrete.wrapS=concrete.wrapT=T.RepeatWrapping;
    // Stop at the hall doors. Inside the building the floor drops to -4 m.
    concrete.repeat.set(48,34);
    const pavement=mesh(new T.PlaneGeometry(720,510,48,34),new T.MeshPhongMaterial({map:concrete,color:0xbab4ae,specular:0x090806,shininess:12}),0,-1.6,-69);
    pavement.rotation.x=-pi/2;
    const radial=(alpha) => texture(64,64,(g,w,h)=>{
      const gr=g.createRadialGradient(32,32,0,32,32,32);
      gr.addColorStop(0,'rgba(0,0,0,'+alpha+')');gr.addColorStop(.66,'rgba(0,0,0,'+alpha*.72+')');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
    });
    const shadows=type(true,{map:radial(.54),depthWrite:false,transparent:true});
    function shadow(x,z,w,d,c=0x000000,y=-1.57) {
      face(shadows,c,[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d],true);
    }
    shadow(21,-4,90,18);shadow(36,22,32,47);shadow(23,24,15,10);
    // Sharp-edged silhouettes cast by the conveyor and service equipment.
    const shade=type(true,{transparent:true,opacity:.30,depthWrite:false});
    const stripe=(x,z,w,d,c,m=paint,y=-1.54) => face(m,c,[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]);
    stripe(2.5,90,9,192,navy,shade,-1.48);
    face(shade,navy,[8,-1.47,-12],[48,-1.47,-12],[67,-1.47,82],[56,-1.47,82]);
    face(shade,navy,[-39,-1.47,-9],[95,-1.47,-9],[95,-1.47,6],[-25,-1.47,6]);
    for(let side of [-1,1]){
      const s=side;
      for(let i=0;i<6;i++){
        const z=15.5+i*31;
        stripe(s*12,z,12,31,0x5d6874);
        for(let x of [6.15,6.55,17.7])stripe(s*x,z,.17,31,x===6.55?yellow:white,paint,-1.52);
        stripe(s*19,z,1,31,red,paint,-1.52);
      }
      for(let i=0;i<20;i++)stripe(s*12,9+i*9,0.22,4,0xe4e4e1,paint,-1.52);
      for(let i=0;i<31;i++){
        const z=i*6;
        face(paint,white,[s*18.5,-1.5,z],[s*18.5,-1.5,z+1],[s*19.5,-1.5,z+2],[s*19.5,-1.5,z+1]);
      }
      stripe(s*39,93,.36,186,yellow);
      for(let i=0;i<12;i++)stripe(s*32,24+i*14,11,.24,white);
      for(let i=0;i<62;i++){
        const z=i*3;
        pillar(s*5.05,-1.6,z,.08,1.12,grey,steel,6);
        box(s*5.05,-.38,z,.22,.16,.29,i%3===0?yellow:0x37b6f9,lit);
      }
    }
    // A painted airliner skin mapped in side projection. All lettering, windows
    // and panel lines follow the actual rounded profile to the upper shoulder.
    const hullTex=texture(4096,512,(g,W,H)=>{
      g.setTransform(W/156,0,0,H/20,W*48/156,H/2);
      const bodyColor=g.createLinearGradient(0,-10,0,10);
      for(const [u,v] of [[0,'#c8d7e0'],[.16,'#ffffff'],[.33,'#eef2f6'],[.51,'#e9eef6'],[.64,'#a3b1c9'],[1,'#738399']])bodyColor.addColorStop(u,v);
      g.fillStyle=bodyColor;g.fillRect(-49,-11,158,22);
      g.fillStyle='#0d3453';
      g.beginPath();g.moveTo(-48,4);g.bezierCurveTo(35,8,57,3,83,-10);g.lineTo(110,-10);g.lineTo(110,11);g.lineTo(-48,11);g.fill();
      g.fillStyle='#00aebb';g.beginPath();g.moveTo(-48,4);g.bezierCurveTo(37,6,48,2,78,-10);g.lineTo(84,-10);g.bezierCurveTo(48,6,-8,7,-48,4.3);g.fill();
      g.fillStyle='#ff6425';g.beginPath();g.moveTo(22,4.9);g.bezierCurveTo(62,2,70,-3,86,-10);g.lineTo(110,-10);g.lineTo(110,11);g.lineTo(95,11);g.bezierCurveTo(73,6,69,4,22,4.9);g.fill();
      for(let x=-47;x<108;x+=3.1) {
        g.fillStyle='rgba(24,41,56,.09)';g.fillRect(x,-10,.026,20);
        g.fillStyle='rgba(252,253,255,.22)';g.fillRect(x+.03,-10,.03,20);
      }
      for(let y of [-6.7,-2.75,1.35,2.75,8.95]){
        g.fillStyle='rgba(24,41,56,.085)';g.fillRect(-48,y,156,.028);
      }
      function round(x,y,w,h,r,fill,stroke,lw=.05){
        g.beginPath();
        g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
        g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
        if(fill){g.fillStyle=fill;g.fill();}
        if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}
      }
      for(let i=-33;i<82;i+=1.65){
        if(Math.abs(i)<7 || [-30,13,37,65,78].some(x=>Math.abs(i-x)<1.55))continue;
        round(i-.48,-1.92,.96,1.31,.39,'#b9c4c8','#e4e8ec',.05);
        round(i-.415,-1.84,.83,1.17,.35,'#122332','#738699',.042);
        round(i-.35,-1.75,.7,.67,.27,'#264658');
      }
      for(let x of [-30,13,37,65,78]) {
        round(x-1,-2.65,2,4.6,.38,'#eaedf0','#5a6977',.072);
        round(x-.32,-1.83,.64,.85,.26,'#172537','#8a9aa3');
        round(x-.6,-.49,.8,.22,.1,'#74818b');
        g.fillStyle='#eb3f24';g.fillRect(x-.25,-2.38,.5,.18);
        g.fillRect(x-.65,1.32,.5,.08);
        g.fillStyle='#3a495b';g.fillRect(x-.65,.89,.72,.2);
      }
      // Fuselage wordmark, aft registration and forward airline emblem.
      g.save();g.translate(-1.45,-3.52);g.transform(1,0,-.18,.86,0,0);
      g.textAlign='right';g.font='900 5.2px Arial, sans-serif';g.fillStyle='#102e48';
      g.fillText('JOLLY',0,0);g.fillStyle='#f35421';g.textAlign='left';g.fillText('AIR',1,0);
      g.restore();
      g.fillStyle='#f25422';g.beginPath();
      g.moveTo(-25,-7.1);g.lineTo(-17,-7.1);g.lineTo(-21,-3);g.lineTo(-23.6,-3);
      g.lineTo(-21.5,-5.45);g.lineTo(-23.75,-5.45);g.fill();
      g.fillStyle='#183954';g.fillRect(-38.7,-.6,1.5,.8);
      g.fillStyle='#fb682f';g.fillRect(-38.7,-.6,1.5,.28);
      g.fillStyle='#17394a';g.font='bold .72px Arial';g.textAlign='center';g.fillText('B-1218',72,1.07);
      g.fillStyle='#1d3951';g.font='bold .43px Arial';g.fillText('JA 812',-35.5,1.65);
      for(let x of [-8.5,8.5]){
        round(x-1,.3,2,2.2,.22,'#eceeed','#768795',.05);
        round(x-.47,1.09,.96,.51,.19,'#728598','#62737d');
        g.fillStyle='#e04d22';g.fillRect(x-.36,.77,.72,.1);
      }
    });
    const CX=10.28,CZ=-8.38,R=9.45;
    // x, vertical radius, lateral radius, center height.
    const body=[
      [-47,.1,.14,8.66],[-46.3,1.32,1.78,8.7],[-45.2,2.33,3.46,8.75],
      [-43.6,3.49,4.85,8.95],[-42,4.41,5.78,9.17],[-39,6.55,7.28,9.67],
      [-36,8.05,8.43,9.98],[-32,9.08,9.19,10.2],[-27,R,R,CX],
      [-18,R,R,CX],[-11,R,R,CX],[-5.52,R,R,CX],[5.52,R,R,CX],
      [11,R,R,CX],[18,R,R,CX],[27,R,R,CX],[35,R,R,CX],[43,R,R,CX],[50,R,R,CX],[59,R,R,CX],[68,9.23,9.2,10.49],
      [77,8.41,8.25,11.13],[84,7.04,6.88,12.13],[93,4.85,5.3,13.41],
      [101,2.51,3.12,14.25],[106,1.49,1.68,14.38],[107,.62,.96,14.49]
    ];
    const thetaBottom=Math.asin((3.45-CX)/R), thetaTop=Math.asin((11.52-CX)/R);
    let hullP=[],hullUV=[],idx=[];
    const angles=Array.from({length:65},(_,i)=>pi*(i/32-.5)).concat(thetaBottom,thetaTop).sort((a,b)=>a-b);
    body.forEach(([x,ry,rz,y],i)=>{
      angles.forEach((t,j)=>{
        const p=hullP.length/3;
        hullP.push(x,y+ry*sin(t),CZ+rz*cos(t));
        hullUV.push((x+48)/156,.5+sin(t)*ry/20);
        if(!j||!i || (x===5.52&&t>thetaBottom&&t<=thetaTop))return;
        const l=p-angles.length;
        idx.push(l-1,p-1,p,l-1,p,l);
      });
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(hullP,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(hullUV,2));
    g.setIndex(idx);g.computeVertexNormals();
    mesh(g,new T.MeshPhongMaterial({map:hullTex,color:0xf1f6ff,specular:0x303f4b,shininess:48}));
    tube([-47.1,8.66,CZ],[-47,8.66,CZ],.12,white);
    tube([106.9,14.49,CZ],[107.2,14.49,CZ],.87,ink);
    // Flush, swept cockpit glazing on the changing curvature of the nose.
    function skinPoint(x,y,offset=.08) {
      const j=body.findIndex(p=>p[0]>=x), A=body[j-1],B=body[j],p=(x-A[0])/(B[0]-A[0]);
      const lerp=i=>A[i]+p*(B[i]-A[i]);
      return [x,y,CZ+lerp(2)*sqrt(Math.max(0,1-((y-lerp(3))/lerp(1))**2))+offset];
    }
    for(const [xl,xr,y1,y2,y3,y4] of [[-42,-40.22,13.5,14.6,12.55,12.25],[-40.04,-37.64,14.68,14.87,12.65,12.52],[-37.46,-35.13,14.87,14.72,13.16,12.7]]) {
      for(let i=0;i<6;i++)for(let j=0;j<6;j++) {
        const point=(i,j)=>skinPoint(xl+(xr-xl)*i/6,(y1*(6-i)+y2*i)*(6-j)/36+(y4*(6-i)+y3*i)*j/36,.095);
        face(glass,j<2?0x264a62:0x101e32,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
      }
    }
    // Swept wing airfoils with a metal leading edge, flaps, fairings and winglets.
    function wing(side,tail=false){
      const pts=tail?[[77,13,3,24,1.35],[91,14.5,24,12,.7],[102,16,36,5,.2]]:
        [[12,6.45,5,41,2.7],[20,6.8,29,28,1.65],[35,8.54,56,16,1.1],[53,12.55,83,6,.43],[56,14.2,86,4,.27]];
      const q=[[0,-.07],[.03,.23],[.13,.46],[.34,.54],[.73,.29],[1,0],[.77,-.12],[.3,-.41],[.07,-.32]];
      const pt=([x,y,z,w,h],[u,v])=>[x+u*w,y+v*h,CZ+z*side];
      for(let i=1;i<pts.length;i++) {
        const L=pts[i-1],H=pts[i];
        q.forEach((p,j)=>{
          const r=q[(j+1)%q.length];
          const isEdge=j===0||j===8;
          face(isEdge?steel:paint,isEdge?0xb1bfc9:j<5?0xebeeee:j===5?0x7c8b96:0xa9b6be,pt(L,p),pt(H,p),pt(H,r),pt(L,r));
        });
      }
      if(tail)return;
      for(let j=0;j<4;j++){
        const x=41+j*3.4,y=6.85+j*.68,z=CZ+(24+j*10)*side;
        tube([x,y,z],[x+13,y+.23,z],.75,0xafbdc7,paint,8,.2);
      }
      const z=CZ+side*86;
      const tipEdge=(t,a,b)=>[a+(b-a)*t,14+9*t,z+side*2*t];
      for(let [from,to,c] of [[0,.35,orange],[.35,.49,navy],[.49,1,orange]])
        face(paint,c,tipEdge(from,56,61),tipEdge(from,60,63),tipEdge(to,60,63),tipEdge(to,56,61));
      box(56,14.2,z,.35,.53,.4,side>0?0xff3434:0x3bff94,lit);
    }
    wing(1);wing(-1);wing(1,true);wing(-1,true);
    for(let side of [-1,1]){
      const tip=(x,y,d=0)=>[x,y,CZ+side*((45-y)*.042+d)];
      face(paint,orange,tip(67,17),tip(99,15),tip(102,44),tip(91,44));
      face(paint,navy,tip(72,19.5,.04),tip(99,15,.04),tip(101.7,42.4,.04),tip(90.2,42.4,.04));
      face(lit,0xf86a26,tip(77,21,.08),tip(98.9,15,.08),tip(101.5,39,.08),tip(87.8,39,.08));
      if(side===1){
        face(lit,white,[83.3,34,CZ+.93],[98.4,34,CZ+.93],[95,30.8,CZ+1],[85.5,30.8,CZ+1]);
        face(lit,white,[90.8,31,CZ+1],[95.5,31,CZ+1],[89,24.4,CZ+1.2],[84.6,24.4,CZ+1.2]);
      }
    }
    face(paint,orange,[67,17,CZ+1.19],[91,44,CZ+.06],[91,44,CZ-.06],[67,17,CZ-1.19]);
    // Nacelle under the near wing, with rolled lip, vortex spinner and cambered fan blades.
    function engine(x,y,z,r) {
      const shift=(X,Y,Z)=>[x+r*X,y+r*Y,z+r*Z];
      const band=(s,e,r1,r2,c,m=paint,ends=false)=>tube(shift(s,0,0),shift(e,0,0),r*r1,c,m,48,r*r2,ends);
      box(x+r*1.88,y+r*.92,z,r*2.8,r*.52,r*.34,0xb2beca);
      band(.3,2.28,.985,.86,0xf35721);
      band(.38,.7,1.002,.985,0x13354b);
      band(.69,.72,.987,.984,white);
      band(2.2,2.33,.88,.82,0x48545c,steel,true);
      band(2.27,3.3,.56,.38,0x66727a,steel,true);
      band(3.3,3.35,.32,.32,ink,paint,true);
      band(.1,.35,.99,1,0x99a4ad,steel);
      band(0,.1,.92,.99,0xdde4e7,steel);
      band(0,.08,.92,.841,0xb5c4cc,steel);
      band(.08,.55,.84,.828,0x394650,paint);
      band(.55,.59,.83,.83,0x081420,paint,true);
      for(let i=0;i<28;i++) {
        const t=i*TAU/28;
        const p=(a,l,d)=>shift(d,sin(t+a)*l,cos(t+a)*l);
        face(paint,0x607484,p(.08,.17,.4),p(.49,.83,.27),p(.32,.83,.39),p(0,.21,.5));
        face(paint,0x2b3746,p(.135,.18,.3),p(.64,.8,.43),p(.49,.83,.27),p(.08,.17,.4));
      }
      band(.15,.5,.03,.224,navy,paint,true);
      band(.15,.195,.03,.057,white,lit);
      band(.26,.295,.097,.117,white,lit);
      shadow(x+r*1.4,z+.7,r*3.1,r*1.6);
    }
    engine(10.9,3.18,21,4.26);
    function gear(x,z,r,pairs) {
      const y=-1.59+r;
      shadow(x,z,pairs*2.9,3.8);
      pillar(x,y,z,.41,4.72,0xc2c8cb,steel,12);
      pillar(x,y+2.3,z,.65,1.74,0x4c606f,steel,12);
      tube([x,y+.13,z],[x+3.77,y+4.32,z],.29,0x788a95,steel,8);
      box(x,y,z,pairs*2.36,.73,.87,grey);
      for(let i=0;i<pairs;i++)for(let side of [-1,1]){
        const X=x+(i-(pairs-1)*.5)*r*2.24;
        const axle=(z1,z2,l,c,m=paint)=>tube([X,y,z+z1*side],[X,y,z+z2*side],l*r,c,m,20);
        axle(0,1.38,.31,grey,steel);
        axle(.62,1.55,1,tire);
        axle(1.55,1.69,.9,0x202631);
        axle(1.69,1.72,.65,ink);
        axle(1.72,1.8,.52,0xb7c4c9,steel);
        axle(1.8,1.87,.27,0x536777);
      }
    }
    gear(-31.4,CZ,.89,1);gear(26,CZ+7,1.27,3);gear(26,CZ-7,1.27,3);
    // Exterior loading bay and open, upward-hinged hatch.
    const bayCaution=(x,y,z,w,h,rot=false)=>{
      const dx=rot?h:w,dy=rot?w:h;
      box(x,y,z,dx,dy,.07,yellow,lit);
      const count=Math.ceil(w/.78),step=w/count;
      const q=(u,v)=>rot?[x+v,y+u,z+.04]:[x+u,y+v,z+.04];
      for(let i=0;i<count;i++) {
        const u=-w/2+i*step;
        face(lit,ink,q(u,-h/2),q(u+.48*step,-h/2),q(u+.93*step,h/2),q(u+.45*step,h/2));
      }
    };
    box(0,3.76,-7.4,11.1,.29,15,0x242e3a);
    box(0,11.43,-6,11.3,.18,14.6,0x273748);
    box(0,7.59,-14.02,11.8,7.7,.54,0x202c3d);
    for(let s of [-1,1]){
      box(s*5.52,7.74,-6.49,.26,7.6,15.07,0x223240);
      box(s*5.41,7.75,1,.51,8.05,.89,0x717d80,steel);
      box(s*5.03,7.75,1.31,.3,8.05,.26,ink);
      box(s*5.03,7.75,1.5,.16,7.79,.12,0x59ebec,lit);
      bayCaution(s*5.38,7.75,1.53,7.71,.43,true);
      box(s*5.92,7.22,.91,.75,2.4,.59,navy);
      for(let i=0;i<3;i++)tube([s*5.92,7.96-.73*i,1.07],[s*5.92,7.96-.73*i,1.27],.24,[0x42505a,0x42505a,0x4effa7][i],lit,16);
      tube([s*5.26,8.47,1.6],[s*5.26,11.96,6.18],.125,grey,steel);
      tube([s*5.26,8.47,1.6],[s*5.26,10.51,4.2],.21,orange);
      for(let j=0;j<7;j++){
        const z=-j*2-.59;
        box(s*5.15,7.36,z,.34,7.39,.22,0x667481);
        box(s*5.22,6.5,z-.95,.17,.13,1.84,0xffa84c,lit);
        box(0,11.24,z,10.38,.29,.3,0x657382);
        box(s*3.15,11.07,z,.26,.076,1.74,0xcfffff,lit);
        box(s*5.11,5,z-.55,.22,.92,.38,0x465768);
      }
      // Recessed freight racks. The nearest face remains beyond the rail,
      // even through the full width of a shoulder-to-shoulder finish.
      for(let j of [1,2,4,5]){
        const z=-1.59-j*2,h=j%2?2.12:2.53;
        box(s*4.91,4+h*.5,z,.69,h,1.82,j%2?0x728da0:0x916c46);
        for(let side of [-1,1]){
          box(s*4.54,4+h*.5,z+side*.65,.08,h,.13,0x202c36);
          box(s*4.55,4+h*.5,z+side*.84,.058,h,.076,0xb1bdc2);
          box(s*4.49,4.85,z+side*.65,.03,.19,.12,yellow);
        }
        box(s*4.54,4.08,z,.073,.17,1.76,0xafb6ba);
        box(s*4.54,3.91+h,z,.08,.16,1.76,white);
        box(s*4.54,4.61,z,.09,.36,.52,white);
        box(s*4.48,4.68,z,.02,.097,.46,red);
      }
      for(let j=0;j<6;j++){
        const z=-1.59-j*2;
        box(s*5.16,8.6,z,.15,1.8,1.32,0x304254);
        for(let k=0;k<5;k++)box(s*5.08,8.12+k*.24,z,.07,.11,1.13,0x6c7b85);
        box(s*4.92,7.61,z,.12,.07,1.08,j%3===0?0xffac4f:0x6aebff,lit);
      }
    }
    for(let x=-5;x<5;x+=.83)box(x,7.7,-13.64,.1,7.6,.18,0x52616b);
    box(0,11.76,4.51,11.37,.37,7.6,0x647786,steel);
    for(let i=-5;i<=5;i++) {
      box(i,11.47,4.53,.19,.34,7.56,0x2b3d4a);
      if(i%2===0)box(i+.48,11.39,5.91,.23,.16,3.65,0xffedde,lit);
    }
    box(0,11.69,8.3,11.53,.94,.28,white);
    bayCaution(0,11.72,8.52,11.37,.51);
    const gates=type(true,{map:texture(1024,256,(g,w,h)=>{
      g.fillStyle='#162534';g.fillRect(0,0,w,h);
      g.fillStyle='#ffc044';g.fillRect(18,18,408,220);
      g.font='900 191px Arial, sans-serif';g.textAlign='center';g.fillStyle='#12222f';g.fillText('B12',222,196);
      g.fillStyle='#fdfaf1';g.font='bold 100px Arial, sans-serif';g.fillText('CARGO',725,124);
      g.fillStyle='#55efec';g.font='bold 66px Arial, sans-serif';g.fillText('LOADING',725,205);
    })});
    face(gates,0xffffff,[-3,9.33,-13.19],[3,9.33,-13.19],[3,7.83,-13.19],[-3,7.83,-13.19],true);
    // Control tower, service terminal, maintenance sheds and distant hangars.
    function controlTower(x,z) {
      pillar(x,-1.6,z,6,35,0xd1d7da,paint,12,3.8);
      pillar(x,23,z,4.63,3,0x40505d,paint,12,4.4);
      pillar(x,27.5,z,4.35,.86,orange,paint,12);
      pillar(x,32,z,4.2,4,0x9aa5b3,paint,12,8.7);
      pillar(x,35.5,z,9,1.43,0x404c5c,steel,12);
      pillar(x,36.93,z,8.8,1,white,paint,12);
      pillar(x,37.93,z,7.2,4.15,0x245373,glass,12,9.7);
      pillar(x,42.08,z,10.19,.92,navy,steel,12);
      pillar(x,43,z,10.5,.47,white,paint,12);
      pillar(x,43.47,z,4.33,3.2,grey,paint,12);
      pillar(x,46.67,z,4.35,.22,white,paint,12);
      for(let i=0;i<12;i++) {
        const t=i*pi/6;
        tube([x+sin(t)*7.25,37.93,z+cos(t)*7.25],[x+sin(t)*9.8,42.24,z+cos(t)*9.8],.155,grey,steel,6);
        if(i%2===0) {
          const X=x+6*sin(t),Z=z+6*cos(t);
          pillar(X,43.6,Z,.13,5,ink,paint,6);
          box(X,48.72,Z,.3,.3,.3,red,lit);
        }
      }
      for(let i=0;i<5;i++) pillar(x,46.87+i*2,z,.29-i*.042,2,i%2===0?red:white);
      box(x,57,z,.41,.38,.41,0xff3838,lit);
      shadow(x,z,14,10);
    }
    controlTower(-63,-24);
    const terminalMap = texture(1024,512,(g,w,h)=>{
      const grd=g.createLinearGradient(0,0,0,h);
      grd.addColorStop(0,'#39648b');grd.addColorStop(.59,'#95bdd0');grd.addColorStop(1,'#1d4154');
      g.fillStyle=grd;g.fillRect(0,0,w,h);
      for(let i=0;i<9;i++){
        const x=i*114;
        g.fillStyle='rgba(10,35,50,'+(rnd()*.45)+')';g.fillRect(x,0,114,h);
        for(let j=0;j<4;j++){
          g.fillStyle='#102739';g.fillRect(x,j*128,114,10);g.fillRect(x,0,7,h);
          g.fillStyle='#c8dce2';g.fillRect(x+5,0,3,h);g.fillRect(x,j*128,114,2);
          if(rnd()>.6){
            g.fillStyle='#ffe9b7';g.fillRect(x+12,j*128+19,91,5);
          }
        }
      }
      g.fillStyle='#cdd9df';g.fillRect(0,247,1024,43);g.fillRect(0,0,1024,32);
      g.fillStyle='#182c39';g.fillRect(0,287,1024,19);
      for(let i=0;i<6;i++){
        g.save();g.translate(i*172,0);g.transform(1,0,-.42,1,0,0);
        g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,51,512);g.restore();
      }
    });
    const terminal=type(true,{map:terminalMap});
    for(let i=0;i<12;i++){
      const z=-39+i*21,x=-82;
      box(x-13,5.3,z,25,14,21,0xabb9c0);
      face(terminal,0xffffff,[x,12.21,z+10.5],[x,12.21,z-10.5],[x,.32,z-10.5],[x,.32,z+10.5],true);
      box(x-12.57,12.74,z,31,.95,21.2,white);
      box(x+1,5.12,z-10.4,.55,14,.56,grey);
      if(i%3===0)box(x-13.6,14,z,18,3,11,grey);
    }
    for(let i=-5;i<=5;i++){
      const x=i*56,y=9+rnd()*13,z=-82-rnd()*34;
      box(x,y/2-1.6,z,53,y,39,0xb8c6ca);
      box(x,y-1,z,55,1.4,41,0x4b5e70);
      box(x,y/2-1,z+19.55,43,y-2,.37,0x5f7187);
      box(x,y*.8-1,z+19.98,43,.98,.38,i%2===0?orange:white);
      for(let j=-2;j<=2;j++)box(x+j*9,y*.47,z+20,.26,y-.54,.3,white);
      for(let j=-2;j<=2;j++)box(x+j*9,y*.5,z+20,8,2.3,.2,0x36556c);
    }
    // Low mast apron lighting and runway floodlights.
    for(let side of [-1,1]) for(let i=0;i<5;i++) {
      const z=44+i*32,x=side*(i%2===0?28:52)+(side===1?7:-8);
      pillar(x,-1.6,z,.5,22,0x5a6871,steel,8,.16);
      box(x,20.28,z,5,.26,.5,0x4d5961);
      for(let j=-2;j<=2;j++) {
        box(x+j*1.14,21,z,1,1.25,.62,0x354354);
        box(x+j*1.14,20.96,z+.32,.9,1.04,.05,0xffefd0,lit);
      }
      pillar(x,-1.6,z,.8,2.3,yellow);
      pillar(x,-.92,z,.81,.74,ink);
      shadow(x,z,2,2);
    }
    const blink = type(true);
    // Apron traffic. Vehicle dimensions are intentionally a little oversized,
    // to read even at racing speed. None intrudes onto the racing surface.
    function vehicle(x,z,kind=0) {
      const van=kind===0,cart=kind===2,d=van?6:4.1,w=van?2.9:2.54;
      const body=van?white:cart?0x84919e:yellow;
      shadow(x+.11,z+.03,w*.97,d*.84,0,-1.46);
      face(shade,0x142438,[x-w*.4,-1.44,z-d*.5],[x+w*.52,-1.44,z-d*.5],[x+w*1.26,-1.44,z+d*.79],[x+w*.19,-1.44,z+d*.79]);
      box(x,-.82,z,w,.66,d,body);
      box(x,-1.17,z,w-.45,.27,d-.26,ink);
      for(const s of [-1,1]){
        for(let dz of [-1,1]){
          const Z=z+dz*d*.31;
          tube([x+s*(w/2-.32),-1.12,Z],[x+s*(w/2+.06),-1.12,Z],.48,tire,paint,10);
          tube([x+s*(w/2+.06),-1.12,Z],[x+s*(w/2+.12),-1.12,Z],.25,grey,steel,10);
        }
      }
      if(cart) {
        box(x,-.42,z,w,.2,d,0x445669);
        box(x,-.98,z+d*.58,.21,.17,d*.28,ink);
        for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)box(x+i*1.19,.43,z+j*1.93,.086,1.93,.12,grey);
        for(let i=0;i<4;i++)for(let j=0;j<2;j++){
          const X=x+(j?-.53:.54),Z=z+(i-1.5)*.89,h=.66+rnd()*.69,c=[blue,orange,ink,0x977650,0x8e3434,yellow,0x077674][Math.floor(rnd()*7)];
          box(X,-.32+h/2,Z,1,h,.78,c);
          box(X,-.32+h/2,Z+.15,1.032,h+.036,.1,0x363c43);
          box(X,h-.286,Z,.34,.11,.34,tire);
          if(i%2===1)box(x+(j?-1.068:1.08),h-.58,Z-.17,.044,.17,.26,white);
        }
        box(x,1.38,z,w+.1,.14,d,white);
        box(x,1.52,z,w,.16,d,blue);
        return;
      }
      const Z=z+d/2;
      box(x,-.27,Z-.98,w-.15,.85,1.87,body);
      box(x,.76,Z-1.17,w-.22,1.29,1.56,0x173243,glass);
      box(x,.96,Z-.38,w-.32,.22,.043,0x5795ac,glass);
      box(x,1.47,Z-1.17,w,.2,1.82,body);
      box(x,-.52,Z+.08,w-.97,.38,.11,ink);
      box(x,.037,Z+.025,w-.3,.094,.12,grey);
      box(x,-.9,Z+.11,w,.17,.14,0x394b5a);
      box(x,-.74,Z+.17,.63,.18,.08,white);
      box(x,.69,Z-.36,.064,1.41,.08,navy);
      for(let i=0;i<3;i++)box(x,-.39-i*.086,Z+.14,w-1.08,.027,.02,0x556675);
      for(let s of [-1,1]){
        box(x+s*w*.35,-.46,Z+.09,.45,.29,.14,0xffedb8,lit);
        box(x+s*(w/2-.11),.77,Z-.41,.13,1.32,.1,body);
        box(x+s*(w/2+.1),.77,Z-.63,.31,.38,.13,ink);
        box(x+s*(w/2-.03),.72,Z-1.88,.15,1.48,.18,body);
        box(x+s*w*.5,-.13,Z-1.58,.067,.09,.34,ink);
        tube([x+s*.09,.1,Z-.33],[x+s*.81,.34,Z-.33],.027,ink,paint,4);
      }
      pillar(x,1.59,Z-1.27,.2,.29,orange,blink);
      if(van){
        box(x,.86,z-.96,w,2.68,3.97,white);
        box(x,.23,z-.96,w+.05,.37,3.98,orange);
        box(x,.5,z-.96,w+.052,.11,3.98,navy);
        for(let s of [-1,1]){
          box(x+s*1.46,1.36,z-.98,.07,.64,3.24,0x47677b,glass);
          for(let i=0;i<4;i++)box(x+s*1.5,1.36,z-2.5+i,.065,.68,.072,white);
          box(x+s*1.499,1.53,z-.99,.04,.09,3.03,0x7096ac);
        }
        box(x,1.91,z+1.06,1.32,.23,.085,ink);
        box(x,1.93,z+1.12,.94,.09,.037,0xffb946,lit);
      } else {
        box(x,-.18,z-1.03,w,.62,2,yellow);
        box(x,.03,z-1,w+.01,.24,1.82,navy);
      }
    }
    for(let [x,z] of [[-9,34],[10,102],[-10,153],[26,126],[-34,70]]){
      vehicle(x,z,1);
      for(let i=1;i<=3;i++)vehicle(x,z-i*4.68,2);
    }
    for(let [x,z] of [[9,57],[-14,75],[14,139],[-16,171],[26,92],[-24,105],[21,160],[-27,14]])vehicle(x,z);
    for(let side of [-1,1])for(let i=0;i<19;i++){
      const x=side*7.23,z=6+i*9;
      shadow(x+.24,z+.13,.75,.58,0,-1.43);
      box(x,-1.52,z,.57,.14,.57,tire);
      pillar(x,-1.46,z,.26,.86,orange,paint,8,.059);
      pillar(x,-1.09,z,.18,.18,white,paint,8,.123);
    }
    // A departing aircraft crosses the apron reveal. Tie its climb to course
    // distance so the composition also works on a paused frame or a replay.
    const flight=type(), fuselage=[[-20,.18],[-19,.86],[-17,1.33],[-14,1.89],
      [9,1.89],[15,1.52],[19,.84],[21,.22]];
    for(let i=1;i<fuselage.length;i++){
      const [a,ra]=fuselage[i-1],[b,rb]=fuselage[i];
      tube([a,0,0],[b,0,0],ra,i>4?0xd63b1e:0xc5d6dd,flight,12,rb,false);
    }
    face(flight,0xd43528,[10,1.1,.04],[16,8.1,.04],[19,8.1,.04],[20,.41,.04]);
    face(flight,navy,[-14,.63,1.83],[8,.63,1.83],[8,.2,1.91],[-14,.2,1.91]);
    face(flight,navy,[-18.4,.45,.94],[-16.7,.96,1.08],[-15.4,.96,1.25],[-16.6,.37,1.44]);
    for(let s of [-1,1]){
      face(flight,0x7e8d93,[-6,-.3,s],[3,-.4,s],[8,.46,s*17],[6,.46,s*17]);
      face(flight,0x8c9ca3,[12,0,s],[16,0,s],[20,.6,s*7],[18,.6,s*7]);
      tube([-5,-1.43,s*6.3],[-.23,-1.43,s*6.3],1.03,0x233749,flight,8,.91);
    }
    const outbound=bake(flight);
    outbound.rotation.set(.15,.08,-.13);
    // Far sky. Rendering at the far plane avoids any dependency on camera
    // range. Projected noise provides windblown, sunlit cloud layers.
    const noise=texture(128,128,(g,w,h)=>{
      const p=g.getImageData(0,0,w,h);
      for(let i=0;i<p.data.length;i+=4){
        p.data[i]=p.data[i+1]=p.data[i+2]=rnd()*255;p.data[i+3]=255;
      }
      g.putImageData(p,0,0);
    });
    noise.encoding=T.LinearEncoding;noise.wrapS=noise.wrapT=T.RepeatWrapping;
    const sky=mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,fog:false,uniforms:{pattern:{value:noise},clock:{value:0}},
      vertexShader:`varying vec3 dir;
        void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position=p.xyww;}`,
      fragmentShader:`uniform sampler2D pattern;uniform float clock;varying vec3 dir;
        float f(vec2 p){return texture2D(pattern,p/128.).x;}
        void main(){
          vec3 d=normalize(dir),sun=normalize(vec3(-.68,.31,-1.));
          float y=max(d.y,0.),s=max(dot(sun,d),0.);
          vec3 col=mix(vec3(.98,.83,.65),vec3(.21,.53,.9),smoothstep(0.,.25,y));
          col=mix(col,vec3(.018,.15,.45),smoothstep(.22,.73,y));
          col+=vec3(.57,.355,.175)*pow(s,9.);
          vec2 p=vec2(1.,1.53)*d.xz*2.76/(y+.015)+vec2(clock*.033,4.);
          float c=.49*f(p)+.27*f(p*2.12)+.14*f(p*4.13)+.069*f(p*8.74)+.031*f(p*18.2);
          vec3 clouds=mix(vec3(.49,.64,.76),vec3(.96,.986,1.),smoothstep(.44,.66,c))+vec3(.5,.3,.13)*pow(s,9.);
          col=mix(col,clouds,smoothstep(.49,.655,c)*smoothstep(.012,.103,y));
          col+=vec3(1.,.69,.38)*(.27*pow(s,28.)+.85*pow(s,230.)+2.7*pow(s,1900.));
          gl_FragColor=vec4(col,1.);
          #include <encodings_fragment>
        }`
    }));
    sky.frustumCulled=false;
    sky.renderOrder=4;
    for(const m of [paint,lit,steel,glass,shade,shadows,gates,terminal,blink])bake(m);
    root.visible=false;
    return (distance,time=0)=>{
      root.visible=distance>786;
      if(!root.visible)return;
      outbound.visible=distance>835&&distance<960;
      outbound.position.set(58-3.08*(distance-862),36+.48*(distance-862),-52);
      sky.material.uniforms.clock.value=time;
      blink.material.color.setScalar(sin(time*9.2)>.42?2.85:.57);
    };
  };
})();
