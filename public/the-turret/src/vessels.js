/* Procedural marine and orbital targets. Design units are hundredths of hull
   length (boats) or wingspan (craft). Smooth fittings and hand-lofted panels
   are collected by material once, then shared by the whole target pool. */
(function (T) {
  'use strict';
  const templates = new Map();
  const materials = {
    paint: [0.43, 0.16], steel: [0.31, 0.52], matte: [0.78, 0.035],
    lens: [0.11, 0.29], glass: [0.13, 0.13]
  };
  const v = p => new T.Vector3(...p), Z = [0,0,1];
  const halfPi = Math.PI * 0.5;

  function yard() {
    const batches = new Map();
    const shade = (col, value = 1) => new T.Color(col).multiplyScalar(value);
    function bucket(key) {
      if (!batches.has(key)) batches.set(key, {pos:[], normal:[], color:[], idx:[]});
      return batches.get(key);
    }
    function vertex(b, p, n, c) {
      b.pos.push(p.x,p.y,p.z);
      b.normal.push(n.x,n.y,n.z);
      b.color.push(c.r,c.g,c.b);
    }
    // Vertex-level wear tint along the reinforced edges of a metal panel.
    function plate(points, c, key = 'paint', tones) {
      const b=bucket(key), index=b.pos.length/3;
      const normal=new T.Triangle(...points.slice(0,3).map(v)).getNormal(new T.Vector3());
      points.forEach((p,i)=>vertex(b,v(p),normal,shade(c,tones?.[i])));
      for(let i=2;i<points.length;i++) b.idx.push(index,index+i-1,index+i);
    }
    // A set of polygonal cross sections. Separate strips allow recesses and
    // bright cut edges to pick up different reflections as the craft turns.
    function loft(rings, palette, key='paint', close=true) {
      const paint=Array.isArray(palette) ? palette : [palette];
      for(let i=1;i<rings.length;i++){
        const a=rings[i-1],b=rings[i];
        for(let j=0;j<a.length;j++) {
          const k=(j+1)%a.length;
          plate([a[j],a[k],b[k],b[j]],paint[j%paint.length],key,[.87,1,1.08,.96]);
        }
      }
      if(close) {
        plate(rings[0].slice().reverse(),paint[0],key);
        plate(rings[rings.length-1],paint[0],key);
      }
    }
    function geom(g, p, c, key='paint', rotation) {
      if(rotation) g.applyQuaternion(rotation);
      const b=bucket(key), offset=b.pos.length/3, col=shade(c);
      const {position, normal}=g.attributes;
      const pt=new T.Vector3(), n=new T.Vector3();
      for(let j=0;j<position.count;j++){
        pt.fromBufferAttribute(position,j);
        n.fromBufferAttribute(normal,j);
        pt.x+=p[0]; pt.y+=p[1]; pt.z+=p[2];
        vertex(b,pt,n,col);
      }
      const idx=g.index?.array;
      for(let i=0;i<(idx?.length??position.count);i++) b.idx.push(offset+(idx?idx[i]:i));
    }
    function box(p,w,h,d,c,key='paint',turn) {
      geom(new T.BoxGeometry(w,h,d),p,c,key,turn&&new T.Quaternion().setFromEuler(new T.Euler(...turn)));
    }
    function ball(p,x,y,z,c,key='paint',turn,seg=10) {
      geom(new T.SphereGeometry(1,seg,Math.max(5,Math.round(seg*.6))).scale(x,y,z),p,c,key,
        turn&&new T.Quaternion().setFromEuler(new T.Euler(...turn)));
    }
    function rod(a,b,r,c,key='steel',end=r,sides=8) {
      const vec=v(b).sub(v(a));
      geom(new T.CylinderGeometry(end,r,vec.length(),sides),
        v(a).lerp(v(b),.5).toArray(),c,key,
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize()));
    }
    function pipe(points,r,c,key='steel',sides=6) {
      for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c,key,r,sides);
    }
    function ring(x,y,z,R,r,c,key='steel',turn) {
      geom(new T.TorusGeometry(R,r,6,24),[x,y,z],c,key,
        turn&&new T.Quaternion().setFromEuler(new T.Euler(...turn)));
    }
    // Flare rings use a radial color ramp. Additive red light stays local to
    // the actual engine or sensor aperture even as the nose banks away.
    function halo(x,y,z,w,h,c) {
      const b=bucket('flare'), n=v(Z);
      const steps=[[0,1],[.19,.71],[.42,.20],[.67,.038],[1,0]];
      for(let i=0;i<steps.length;i++) {
        const [r,f]=steps[i];
        for(let j=0;j<24;j++) {
          const a=j*Math.PI/12,k=b.pos.length/3;
          // Keep the edge transparent as well as dark. This canvas is
          // composited onto a separate nebula layer after WebGL rendering.
          vertex(b,new T.Vector3(x+w*r*Math.cos(a),y+h*r*Math.sin(a),z),n,shade(c));
          b.color.push(f);
          if(i){
            const m=j===23?k-23:k+1;
            b.idx.push(k-24,k,m,m,m-24,k-24);
          }
        }
      }
    }
    // Mirror-friendly octagonal section along the longitudinal axis.
    function section(z,w,y,h,x=0,cut=.37) {
      return [[-1,cut-1],[cut-1,-1],[1-cut,-1],[1,cut-1],
        [1,1-cut],[1-cut,1],[cut-1,1],[-1,1-cut]].map(([u,v])=>[x+u*w,y+v*h,z]);
    }
    function bake(kind, boat) {
      const model=new T.Group(), bounds=new T.Box3();
      for(const [name,b] of batches) {
        const g=new T.BufferGeometry();
        for(const [key,data] of [['position',b.pos],['normal',b.normal],['color',b.color]])
          g.setAttribute(key,new T.Float32BufferAttribute(data,name==='flare'&&key==='color'?4:3));
        g.setIndex(b.idx);
        const opts={vertexColors:true,side:T.DoubleSide};
        let mat;
        if(name==='flare'||name==='lit') {
          if(name==='flare') Object.assign(opts,{
            transparent:true,depthWrite:false,forceSinglePass:true,fog:false,
            blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
            blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor
          });
          mat=new T.MeshBasicMaterial({...opts,toneMapped:false});
        } else {
          const [roughness,metalness]=materials[name];
          if(name==='glass')Object.assign(opts,{transparent:true,opacity:.63,depthWrite:false,forceSinglePass:true});
          mat=new T.MeshStandardMaterial({...opts,roughness,metalness});
        }
        const m=new T.Mesh(g,mat);
        m.name=kind+'-'+name;
        model.add(m);
        g.computeBoundingBox();
        bounds.union(g.boundingBox);
      }
      const ctr=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
      const factor=1/(boat?size.z:size.x);
      if(boat)ctr.y=0;
      for(const m of model.children) {
        m.geometry.translate(-ctr.x,-ctr.y,-ctr.z);
        m.geometry.scale(factor,factor,factor);
      }
      model.name=kind;
      model.userData.width=size.x*factor;
      model.userData.height=size.y*factor;
      model.userData.length=size.z*factor;
      return model;
    }
    return {plate,loft,box,ball,rod,pipe,ring,halo,section,bake};
  }

  function launch(kind) {
    const {plate,loft,box,ball,rod,pipe,ring,section,bake}=yard();
    const rib=kind==='rib';
    const skin=rib?0x676d64:0xd5d5bb, bottom=rib?0x253133:0x213840, trim=rib?0xc95123:0x9d2f25;
    const steel=0xb2b8b6, rubber=0x1d2323, vinyl=0x3a3c38, edge=0xf3eed7;
    // Each station defines z, chine half-beam, sheer height, and keel lift.
    const stations=[
      [-38,11.6,8,-.8],[-22,12.4,8.1,-.8],[0,12.6,8.4,-.7],[13,12.3,8.7,-.5],
      [23,11.8,9.3,0],[31,10.6,10.1,.65],[38,8.8,10.9,2],[44,6.5,11.85,3.6],
      [48,4.3,12.7,5.4],[50,2.4,13.2,8],[51,.91,13.25,9.9]
    ];
    const ribs=stations.map(([z,w,h,k])=>[
      [-w,h,z],[-w*.94,h*.6+k*.4,z],[-w*.77,h*.25+k*.75,z],[0,k,z],
      [w*.77,h*.25+k*.75,z],[w*.94,h*.6+k*.4,z],[w,h,z],[w-.65,h+.18,z],
      [w-.8,h-2.2,z],[0,k+(h-k)*.32,z],[.8-w,h-2.2,z],[.65-w,h+.18,z]
    ]);
    // Leave the well open, with a raised narrow toe rail on each side.
    const faces=[skin,skin,bottom,bottom,skin,skin,edge,skin,vinyl,vinyl,skin,edge];
    const values=[.64,.93,.72,.72,.93,.64,1.13,.64,.38,.38,.64,1.13];
    for(let i=1;i<ribs.length;i++) {
      const a=ribs[i-1],b=ribs[i];
      for(let j=0;j<12;j++){
        const next=(j+1)%12;
        const variation=values[j];
        plate([a[j],a[next],b[next],b[j]],faces[j],'paint',
          [variation,variation*.8,variation*.86,variation*1.08]);
      }
    }
    plate(ribs[0].slice(0,7).reverse(),skin);
    plate(ribs.at(-1).slice(0,7),skin);
    rod([0,9.8,50.91],[0,13.52,51],.46,steel,'steel',.83);
    for(let i=1;i<stations.length;i++) {
      const [z,w,h,k]=stations[i], [Z,W,H,K]=stations[i-1];
      const forward=z>23;
      const before=forward?H-.5:K+(H-K)*.54, after=forward?h-.5:k+(h-k)*.54;
      const a=W-.72,b=w-.72;
      plate([[-a,before,Z],[-b,after,z],[b,after,z],[a,before,Z]],forward?skin:0x565649,'matte',[.32,.57,.86,.61]);
      if(z===31)plate([[-a,4.4,Z],[a,4.4,Z],[a,before,Z],[-a,before,Z]],vinyl);
      for(const s of [-1,1]) {
        // Tapered spray rails and a painted boot stripe follow the bow rise.
        const p=(w,h,k,z,t)=>[s*w*(.77+.24*t),k+(h-k)*t,z];
        for(const [f,rad,col] of [[.23,.29,bottom],[.48,.17,rib?0x838778:0xffeee0],[.67,.38,trim],[.91,.27,rubber]])
          rod(p(W,H,K,Z,f),p(w,h,k,z,f),rad,col,'paint');
        if(rib) {
          const q=(w,h,z)=>[s*(w+.25),h-.5,z];
          const r=.28+Math.min(2.3,w*.65),R=.28+Math.min(2.3,W*.65);
          const a=q(W,H,Z), b=q(w,h,z);
          rod(a,b,R,0x414642,'matte',r,12);
          ball(b,r,r,r,0x414642,'matte');
          if(i%2===1 || i===2)rod(a,v(a).lerp(v(b),.17).toArray(),R+.13,i===3?trim:rubber,'matte',R+.13,12);
          rod([s*(W+.16+R),H-.54,Z],[s*(w+.16+r),h-.54,z],.28,rubber,'matte');
        }
      }
    }
    for(const s of [-1,1]) {
      if(rib) {
        const hand=stations.slice(0,8).map(([z,w,h])=>[s*(w+.25),h+2.15,z]);
        for(let i=1;i<hand.length;i++) {
          const p=hand[i-1],q=hand[i];
          const mid=v(p).lerp(v(q),.5).toArray();
          mid[1]-=.3; mid[0]+=.92*s;
          pipe([p,mid,q],.14,0xaa9d7c,'matte');
          ball(q,.6,.42,.77,rubber,'matte');
        }
      } else {
        const rail=stations.slice(4,10).map(([z,w,h])=>[s*(w-.72),h+2.58,z]);
        pipe(rail,.2,steel);
        for(const p of [rail[0],rail[2],rail[4],rail[5]])rod(p,[p[0],p[1]-2.68,p[2]],.2,steel);
        pipe([[s*7.5,8.4,-37],[s*11.4,10.8,-36],[s*11.6,11.1,-19],[s*11.6,8,-18]],.22,steel);
      }
      for(const z of [-30,-4,15]){
        box([s*10.3,8.5,z],1,.72,2.7,rubber);
        rod([s*10.3,9,z-1.9],[s*10.3,9,z+1.9],.27,steel);
      }
      if(!rib){
        for(const z of [-17,-14.8,-12.6]){
          const x=z=>s*(12.02+(z+17)*.01);
          plate([[x(z),4.48,z],[x(z)+s*.42,7.45,z+1.3],[x(z)+s*.42,7.45,z+2.42],[x(z),4.48,z+1.12]],trim);
        }
      }
    }
    box([0,10.9,35],10,.73,10,rubber,'matte',[-.1,0,0]);
    box([0,11.25,35],9,.75,9,rib?0x87866f:0xe1d9bf,'paint',[-.1,0,0]);
    box([0,11.82,33],2,.38,.73,steel,'steel');
    for(const s of [-1,1]) {
      rod([1.6*s,13.3,44],[1.6*s,11.2,44],.48,steel);
      for(const z of [32,38])box([s*3.17,11.65+(z-35)*.1,z],.69,.33,1.62,vinyl,'steel',[-.1,0,0]);
    }
    rod([-2.6,13.3,44],[2.6,13.3,44],.46,steel);
    // Outboard lower legs, cowls, broad silver graphics and hydraulic lines.
    for(const x of (rib?[-5.5,5.5]:[0])){
      const w=rib?3.5:4;
      box([x,5.7,-38.5],w*1.22,5.9,2.2,steel,'steel');
      rod([x,0,-43],[x,8,-44],1.7,rubber,'steel',w*.85);
      loft([section(-48,w*.69,9.45,2.1,x),section(-47,w,9.65,3.35,x),
        section(-42,w,9.9,3.8,x),section(-40.1,w*.86,9.6,3.25,x)],0x272c30);
      box([x,11,-47.92],w*1.33,.74,.25,rubber);
      for(const s of [-1,1]) {
        plate([[x+s*(w+.04),9,-47],[x+s*(w+.04),10.2,-47],[x+s*(w+.04),11.4,-42],[x+s*(w+.04),10.7,-42]],0xb2b6b3);
        rod([x+2*s,4,-38.2],[x+1.55*s,2,-43],.36,steel);
      }
      pipe([[x,9,-41],[x,10.8,-38],[x,8,-35],[x+3,6,-34]],.38,rubber,'matte');
    }
    // Leaning console, tinted, framed three-pane windscreen and wheel.
    const c=rib?3:7;
    loft([section(c-4,5.1,8.7,4.9),section(c+1,5.6,8.9,5.2),section(c+5,5.1,8.3,4.4)],skin);
    box([0,8.86,c+5.12],6.82,5,.42,vinyl);
    box([0,8.86,c+5.4],6.36,4.61,.16,rib?0x545752:0xafa785);
    box([0,10.46,c+5.61],1.69,.54,.38,steel,'steel');
    for(const s of [-1,1]){
      const a=[s*5.85,13,c+5.3], b=[s*5,18.9,c+2.4], d=[s*5.8,13.15,c-3];
      plate([a,b,d],0x65858b,'glass');
      pipe([a,b,d],.23,steel);
      box([s*5.6,11.2,c],.6,1.7,3.6,vinyl);
      for(let j=0;j<3;j++)box([s*5.97,11.2,c-1+j],.18,1.16,.32,rubber);
    }
    plate([[-5.85,13,c+5.3],[5.85,13,c+5.3],[5,18.9,c+2.4],[-5,18.9,c+2.4]],0x5f868f,'glass',[.52,.63,1.54,1.66]);
    rod([-5,18.9,c+2.4],[5,18.9,c+2.4],.28,steel);
    rod([0,13,c+5.3],[0,18.9,c+2.4],.18,steel);
    box([0,13.4,c-3.95],8,1.6,1.1,rubber);
    for(const x of [-2.7,0,2.7])rod([x,13.6,c-4.4],[x,13.6,c-4.7],.62,0x95ab9f);
    ring(0,13,c-6.2,2,.24,rubber,'matte',[.42,0,0]);
    rod([0,12,c-3.6],[0,13,c-6.2],.55,steel);
    for(const x of [-1,1]) rod([0,13,c-6.2],[2*x,13,c-6.2],.18,steel);
    // Raiders crouch behind their centre console or brace against the tube.
    function crew(x,z,side,driver,coat,hat){
      const cloth=0x323135, skin=0x915733;
      const height=driver?1.1:0;
      // The helmsman leans into the wheel. The crew brace on the outer rail.
      const at=(dx,y,dz)=>[x+dx,y+height,z+dz+Math.max(0,y-10)*(driver ? .155 : .09)];
      box([x,6.25,z-1.2],6.1,4.9,6.2,vinyl,'matte');
      box([x,8.7,z-1.05],6.3,1.1,6.2,0x696350,'matte');
      box([x,10.7,z-4.17],6.23,4.5,1.4,vinyl,'matte');
      for(const s of [-1,1]) {
        rod(at(s*1.6,9,.36),at(s*1.72,9,4.3),1.37,cloth,'matte',1.13);
        rod(at(s*1.72,9,4.3),at(s*1.64,5.2,3.8),1.22,cloth,'matte',.79);
        ball(at(s*1.6,5,4.6),.96,.88,1.62,rubber,'matte');
      }
      ball(at(0,12.43,.2),3.03,4.1,2.21,coat,'matte',[.28,0,-side*.17]);
      ball(at(0,12.85,.35),2.66,3.55,2.32,0x383831,'matte',[.28,0,-side*.17]);
      for(const s of [-1,1]){
        const shoulder=at(s*2.42+side*.6,15.2,1);
        const elbow=at(s*3.32+side*.8,12.2,driver?1.8:.63);
        const hand=driver?at(s*1.76,12.4,4.94):side===s?at(s*5.68,rib?10.4:side>0?9:11.1,2.83):at(s*2.21,9.55,3.91);
        ball(shoulder,1.33,1.43,1.25,coat,'matte');
        rod(shoulder,elbow,1.32,coat,'matte',.89);
        rod(elbow,hand,.94,coat,'matte',.61);
        ball(hand,.8,.91,.92,skin,'matte');
        rod(at(s*1.36+side*.6,15.9,1.72),at(s*1.3,11.3,2.21),.77,0x6b6044,'matte',.59);
      }
      const h=side*.78;
      ball(at(h,17.57,1.56),1.55,1.88,1.48,skin,'matte',[.17,0,0]);
      ball(at(h,18.45,1.32),1.78,1.62,1.72,hat,'matte',[.19,0,0]);
      ball(at(h+side*.53,18.47,2.53),1.72,.26,1.73,hat,'matte',[.18,side*.42,0]);
      ball(at(h+side*.55,17.8,2.7),1.38,.43,.58,0x181e21,'lens',[0,side*.42,0]);
      ball(at(h,16.28,1.63),1.87,1.26,1.54,cloth,'matte');
    }
    crew(0,c-11.26,0,true,0x3e4641,0x242423);
    crew(-6.1,-24,-1,false,rib?0xb44725:0x2f4244,0x515340);
    if(!rib)crew(6.35,15,1,false,0xa35831,0x7c3428);
    // Spare jerrycans lashed on the aft deck.
    for(let i=0;i<2;i++) {
      box([5.1+3.1*i,7.15,-27],2.95,6.15,5.5,i?trim:0x746447,'matte');
      box([5.1+3.1*i,9.97,-27],1.11,1.6,3.4,vinyl);
    }
    for(let z of [-28.4,-25.6])box([6.7,10.29,z],6.16,.32,.58,0xc8ac7d,'matte');
    return bake(kind,true);
  }

  function orbital(kind) {
    const {plate,loft,box,ball,rod,pipe,ring,halo,section,bake}=yard();
    const drone=kind==='drone';
    const dark=0x232739, graphite=0x424858, satin=0x818595, ash=0xaba99f;
    const red=0xc64321, rust=0x75241b, gold=0xcd8b4b, steel=0x9394a7, edge=0xd4d8dc;
    const black=0x0c1423, hot=0xff5014, white=0xffecb8;
    const shell=[graphite,dark,graphite,satin,edge,ash,edge,satin];
    function engine(x,y,z,r,l) {
      const point=(a,b=0,c=0)=>[x+r*b,y+r*c,z+r*a];
      // Segmented ceramic throat, copper heat shields and optical baffles.
      for (const [a,b,ra,rb,col] of [
        [0,.24,.92,.83,graphite],[.24,.5,.83,.88,gold],[.5,.82,.9,1.08,satin],
        [.82,l-1,1.08,1.06,dark],[l-1,l-.32,1.06,.91,steel],[l-.32,l,.91,.86,graphite]
      ])rod(point(a),point(b),r*ra,col,'steel',r*rb,16);
      for(const [q,c,w] of [[.24,steel,.87],[.48,black,.91],[1.1,gold,1.1],[l-.49,dark,.98],[l,edge,.85]])
        ring(...point(q),r*w,r*.054,c);
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        const at=(q,w)=>point(q,Math.sin(a)*w,Math.cos(a)*w);
        rod(at(.04,.93),at(.49,.87),r*.064,steel,'steel');
        rod(at(1.28,1.07),at(l-1,1.07),r*.077,graphite,'steel');
        rod(at(1.32,1.069),at(1.88,1.069),r*.042,i%3===0?red:satin,'paint');
      }
      rod(point(-.02),point(.03),r*.78,black);
      rod(point(-.04),point(-.02),r*.64,white,'lit',r*.64,20);
      ring(...point(-.06),r*.68,r*.08,hot,'lit');
      halo(...point(-.11),r*2.25,r*2.25,hot);
      halo(...point(-.12),r*3.7,r*.36,0xff914b);
      // Front inlet with a luminous ignition ring, dark turbine and spinner.
      rod(point(l),point(l+.035),r*.735,black,'matte',r*.735,16);
      ring(...point(l+.06),r*.6,r*.105,hot,'lit');
      ring(...point(l+.07),r*.47,r*.052,white,'lit');
      rod(point(l+.06),point(l+.43),r*.335,0x666677,'steel',r*.09,12);
      halo(...point(l+.27),r*2.45,r*1.95,hot);
      halo(...point(l+.28),r*2.94,r*.23,0xffc060);
    }

    // Thin, faceted lifting surfaces. Cross sections run from wing root to tip.
    // Each section is [lateral distance, height, trailing Z, leading Z, thickness].
    function blade(s,profiles,colors) {
      const skin=profiles.map(([x,y,a,b,h])=>[
        [s*x,y-h*.65,a],[s*x,y-h,a+(b-a)*.22],[s*x,y-h*.78,b-(b-a)*.21],[s*x,y-h*.23,b],
        [s*x,y+h*.23,b],[s*x,y+h,b-(b-a)*.33],[s*x,y+h*.82,a+(b-a)*.26],[s*x,y+h*.26,a]
      ]);
      loft(skin,colors);
    }
    function hardpoint(x,y,z,r,len) {
      const tip=z+len;
      rod([x,y,z],[x,y,tip],r,steel,'steel',r*.74,10);
      for(const [f,w,c] of [[.15,1.2,dark],[.36,1.13,satin],[.51,1.05,gold],[.93,.91,graphite]]) {
        const q=z+f*len;
        rod([x,y,q],[x,y,q+len*.09],r*w,c,'steel',r*w,10);
      }
      rod([x,y,tip],[x,y,tip+r*.42],r*.79,black);
      rod([x,y,tip+r*.42],[x,y,tip+r*.45],r*.51,hot,'lit');
    }
    if(!drone) {
      // Forward knife nose, recessed cockpit and dorsal spine.
      const sections=[[-31,3.2,.55,2.8],[-23,6.4,.1,4.35],[-13,7.9,0,5.3],
        [0,8.35,-.1,5.6],[10,7.2,-.12,4.86],[24,4.8,-1.2,3.62],[38,2.3,-2.31,2.09],
        [42,.7,-2.72,.72]];
      loft(sections.map(p=>section(...p)),shell);
      loft([section(-29,1.72,3.7,1.1),section(-21,3.55,5.2,1.28),section(-9,4.1,6.1,1.16),
            section(1,3.8,5.2,.98)],[dark,dark,satin,graphite,edge,red,edge,graphite]);
      for(let j=0;j<7;j++)box([0,6.36+j*.115,-20.2+j*1.64],4.81,.43,.89,graphite,'steel',[-.09,0,0]);
      ball([0,4.48,8.48],4.75,3.2,12.21,dark,'steel',[.13,0,0],16);
      ball([0,5.35,8.48],4.34,3.6,11.69,0x76301d,'lens',[.15,0,0],20);
      pipe([[-2.5,8.38,3.7],[-2.3,8.49,7.2],[-1.77,8.12,11.1]],.27,0xcb6f36,'lens');
      // Arch ribs and the slim beam at the crown of the canopy.
      for(const z of [3,12.2]) {
        const pts=[];
        for(let j=0;j<=10;j++) {
          const a=j*Math.PI/10,k=Math.sqrt(1-((z-8.48)/11.7)**2);
          pts.push([4.4*Math.cos(a)*k,5.43+3.72*Math.sin(a)*k-(z-8.48)*.155,z]);
        }
        pipe(pts,.23,steel);
      }
      pipe([[0,7.47,-.1],[0,8.91,3.8],[0,9.11,7.2],[0,8.24,12.45],[0,6.21,17.2],[0,4,20.2]],.21,gold);
      for(const s of [-1,1]) {
        plate([[s*1,2.56,23],[s*3.1,2.58,23],[s*1.45,-.08,38],[s*.5,-.08,38]],red);
        // Angled prow hazard stripe, instrument slot and chin-mounted barrel.
        pipe([[s*6.66,3.61,8],[s*4.66,1.09,24],[s*2.19,-1.13,38]],.32,red,'paint');
        pipe([[s*7.35,-.12,10],[s*4.57,-1.42,25],[s*3.89,-1.59,29]],.29,dark,'matte');
        rod([s*4.04,.46,28.9],[s*2.81,-.61,35.99],.45,0xff8930,'lit');
        hardpoint(s*6.1,-3.75,6.4,.94,20.32);
        // Cranked wings with leading-edge spars, warning bands and flaps.
        blade(s,[[5.4,.35,-24,14.3,2.85],[9,.62,-23.7,6.12,2.58],[14,.81,-23.4,4.61,2.53],[25,1.1,-22.6,2.4,1.99],
          [34,.56,-23.5,-4.8,1.44],[47,-3,-25.1,-15.7,.82],[50,-3.67,-25.35,-18,.55]],
          [graphite,graphite,red,edge,ash,satin,graphite,dark]);
        blade(s,[[31,.85,-23.33,-2.29,1.62],[34,.62,-23.65,-4.69,1.49],[36,.02,-24,-6.34,1.4]],
          [red,rust,red,red,red,red,rust,rust]);
        blade(s,[[37,-.24,-24.15,-7.18,1.42],[38,-.53,-24.18,-7.94,1.29]],
          [dark,dark,dark,dark,dark,dark,dark,dark]);
        pipe([[s*21,2.85,-1.3],[s*29,1.94,-7.51],[s*34,1.64,-11.63],[s*47,-2.26,-19.04]],.34,dark);
        pipe([[s*22,1.42,4.27],[s*34,.63,-4.69],[s*47,-2.98,-15.59]],.42,edge);
        pipe([[s*20,3.04,-17.24],[s*25,2.84,-17.53],[s*34,1.81,-18.46],[s*47,-2.24,-22.67]],.28,graphite);
        pipe([[s*29,2.39,-19.97],[s*29,2.42,-16.2],[s*29,2.44,-8.3],[s*29,1.12,-.64]],.17,dark);
        for(let j=0;j<3;j++)rod([s*(24+j*1.71),2.91-j*.097,-9.13-j*1.32],
          [s*(25+j*1.71),2.95-j*.097,-9.83-j*1.32],.28,gold);
        for(let j=0;j<4;j++)box([s*(23.2+j*1.69),2.45-j*.15,-15.8],1.04,.72,5.9,dark,'steel',[0,-s*.27,-s*.09]);
        hardpoint(s*42,-1.58,-21,.96,17.6);
        rod([s*45.8,-2.72,-14.23],[s*48.8,-3.37,-16.71],.64,hot,'lit');
        // Splayed twin tails with enamel tips and a recessed seam.
        const tail=[[s*12,1,-28],[s*21,13.5,-34],[s*22.2,14.9,-32.6],[s*22.2,14.9,-27.6],
          [s*18.6,10.11,-18],[s*12.2,2.32,-6]];
        loft([tail,tail.map(([x,y,z])=>[x+s*.98,y-.3,z])],[edge,edge,red,ash,steel,graphite]);
        for(const t of [0,1.02]) {
          const p=(x,y,z)=>[s*(x+t),y-t*.3,z];
          plate([p(19.31,11.07,-32.94),p(22.21,14.98,-32.62),p(22.21,14.98,-27.61),p(19.29,11.07,-20.11)],red);
        }
        engine(s*14.31,0,-30,5.72,6.62);
        loft([section(-23,2.7,4.6,1.7,s*14.3),section(-10,4.4,5.18,2.17,s*14.3),
          section(.92,4.1,4.64,1.52,s*14.3),section(6.41,2.45,4,1.12,s*14.3)],
          [dark,graphite,satin,red,edge,ash,edge,red]);
        for(let i=0;i<4;i++)box([s*14.3,7.34-i*.11,-10+i*1.65],5,.35,.8,dark,'steel',[.13,0,0]);
      }
      // Inverted keel counters the dorsal silhouette and supports a sensor.
      loft([section(-25,1.74,-4.27,1.48),section(-11,3.8,-5.52,2.1),
        section(7,3.1,-5.34,1.74),section(15,1.62,-4.23,1.31)],graphite,'steel');
      rod([0,-4.29,14.8],[0,-4.29,16.2],1.26,gold);
      rod([0,-4.29,16.2],[0,-4.29,16.4],.94,hot,'lit');
    } else {
      // Recon drone. A gimballed optical core hangs between two forward
      // sweeping scythes. Deep negative spaces distinguish it from the jet.
      ball([0,.4,-2],15,13.41,14.4,dark,'steel',null,20);
      // Aft heat exchange slats on the upper dome and a copper collar.
      for(let i=0;i<5;i++) {
        const a=-.47+i*.17;
        const points=[];
        for(let j=-4;j<=4;j++){
          const u=j*.146;
          points.push([15.3*Math.sin(u),.4+13.55*Math.cos(a)*Math.cos(u),-2+14.66*Math.sin(a)*Math.cos(u)]);
        }
        pipe(points,.47,i===0?gold:graphite);
      }
      const shield=[];
      for(let i=0;i<=16;i++) {
        const a=(i-8)*.117;
        shield.push([13.67*Math.sin(a),.4+12.34*Math.cos(a),4.02]);
      }
      pipe(shield,.41,gold);
      rod([0,0,4],[0,0,13],12,graphite,'steel',10.75,20);
      ring(0,0,9,11.95,1.6,ash);
      ring(0,0,11.3,10.64,.7,gold);
      ring(0,0,12.84,9.65,1.36,black,'matte');
      ring(0,0,13.19,8.16,.68,hot,'lit');
      ball([0,0,12.67],7.69,7.69,3.66,0x8e2713,'lens',null,22);
      ring(0,0,15.57,4.35,.72,0xff8024,'lit');
      ball([0,0,15.92],3.72,3.72,1.21,white,'lit',null,16);
      halo(0,0,17.4,16.5,15.51,hot);
      halo(0,0,17.52,28.49,1.41,0xffaf68);
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6,co=Math.cos(a),si=Math.sin(a);
        box([11.78*co,11.78*si,10.79],1.85,2.19,2.95,i%3===0?red:steel,'steel',[0,0,a]);
      }
      for(const s of [-1,1]) {
        rod([s*9,.13,-3],[s*30,.13,-3],5.16,graphite,'steel',3.71,12);
        for(let j=0;j<6;j++)ring(s*(13.47+1.71*j),0,-3,4.62-j*.181,.65,j%2?gold:dark,'steel',[0,halfPi,0]);
        engine(s*27.8,0,-22,6.23,4.2);
        blade(s,[[23,1.8,-15.4,-1.4,5.81],[27,1.6,-19,1.53,6.14],[35,.17,-20,8.1,6.25],
          [45,-2,-13,17,4.3],[50,-4,1,26,2.38]],[dark,graphite,satin,edge,ash,0xd4c5a9,steel,satin]);
        blade(s,[[38,-.42,-18.27,11.02,5.96],[42,-1.21,-15.67,14.55,5.13]],
          [rust,rust,red,red,red,red,rust,rust]);
        blade(s,[[43,-1.44,-15,15.49,4.92],[44,-1.65,-14.24,16.34,4.74]],dark);
        // Forked lower mandibles and crimson dorsal armor.
        blade(s,[[13,-2,-6,1,3.21],[22,-7.2,-9.5,7.1,3.7],[29,-12.1,-6,12,2.89],
          [33,-19.1,7,19.5,1.07]],[graphite,dark,red,edge,steel,ash,graphite,dark]);
        pipe([[s*26,-9.71,10],[s*29,-12.07,12.2],[s*33,-19.1,19.5]],.88,hot,'lit');
        blade(s,[[10,4.58,-10,-.2,2.81],[20,10.1,-17,1.32,3.81],[27,16.4,-24,-9,2.17],
          [29,18.43,-21.29,-17,1.59]],[black,graphite,steel,red,red,rust,graphite,dark]);
        for(let i=0;i<4;i++)box([s*(32.8+i*1.55),6.67-i*.34,-6],.86,1.22,8.2,graphite,'steel',[.07,.32*s,-s*.16]);
        pipe([[s*35,.21,8.22],[s*45,-1.96,17],[s*50,-4,26]],.77,hot,'lit');
        hardpoint(s*45,-2,10,1.52,15.43);
        rod([s*8,10,-10],[s*6,15,-14],1.2,steel);
      }
      rod([0,0,-12],[0,0,-18],7.41,graphite,'steel',6.26,16);
      ring(0,0,-18,5.76,.86,hot,'lit');
      halo(0,0,-18.4,14,14,hot);
    }
    return bake(kind,false);
  }

  function instance(kind, create) {
    if(!templates.has(kind)) templates.set(kind,create(kind));
    const group=templates.get(kind).clone();
    const flare=group.getObjectByName(kind+'-flare');
    if(flare) {
      flare.material=flare.material.clone();
      group.userData.animate=t=>{
        flare.material.opacity=.71+.09*Math.sin(18*t)+.06*Math.cos(29*t);
      };
    }
    return group;
  }
  globalThis.makeBoat=kind=>instance(kind,launch);
  globalThis.makeSpace=kind=>instance(kind,orbital);
})(THREE);
