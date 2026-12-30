/* Fruit stickers and matching projectiles. All five use the same size and facing.
   The meshes share one geometry per fruit and one lighting material. */
(() => {
  'use strict';
  const T = THREE;
  const tau = Math.PI * 2;
  const ink = '#542d37';
  const leaf = '#60b239';
  const art = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"
    aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`.replace(/\.([0-9]{2})[0-9]+/g, '.$1');
  const path = (d, fill, width = 0, stroke = ink) =>
    `<path d="${d}" fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ''}/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const oval = (x, y, rx, ry, angle, fill) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${x} ${y})" fill="${fill}"/>`;
  const shine = (x, y, r = 1) =>
    oval(x, y, 5*r, 2.8*r, -38, '#fffceb') + dot(x-4*r, y+6.5*r, 1.7*r, '#fffceb');

  const strawberry = art(
    path('M41 16C32 7 15 11 10 26C6 37 8 52 13 56C19 62 42 56 51 45C62 31 54 19 41 16Z', '#ce174a', 3.6) +
    path('M41 18C30 8 15 16 11 29Q7 44 15 54C30 55 47 47 50 34Q52 21 41 18Z', '#ff3559') +
    path('M32 15Q14 12 10 32Q13 44 27 36Q39 28 32 15', '#ff6772') +
    [[15,38,4],[18,48,13],[26,32,16],[26,43,21],[30,51,27],[37,36,30],[39,45,38],[47,34,50]].map(([x,y,a]) =>
      oval(x,y+0.4,2.2,3.1,a,'#dc1744') + oval(x,y-0.5,1.5,2.3,a,'#fff2a1')).join('') +
    shine(19,22) +
    path('M38 13Q40 6 50 4L49 11Q46 11 44 15Q54 12 60 22Q55 24 48 23Q49 28 46 32Q38 29 36 23Q31 27 25 27Q25 20 32 17Q23 13 24 7Q33 6 38 13Z', leaf, 3.3) +
    path('M27 9Q32 8 39 16Q40 10 48 6L47 9Q42 10 41 18Q51 14 57 21Q46 17 43 21Q47 25 45 29Q39 25 38 20Q33 24 28 24L35 17Z', '#b0e747')
  );

  const orange = art(
    path('M31 16Q32 10 27 6', 'none', 5, ink) +
    path('M31 16Q32 10 27 6', 'none', 2, '#bd6932') +
    path('M31 13C16 10 6 22 6 35C6 49 17 60 32 60C47 60 58 49 58 35C58 21 46 10 31 13Z', '#ed5922', 3.6) +
    path('M31 15C17 11 8 23 8 35C8 45 18 54 30 54C43 54 53 44 53 32C53 22 45 13 31 15Z','#ff9b0e') +
    path('M8 35Q10 12 30 15Q42 13 49 23Q31 18 24 34Q11 44 8 35', '#ffc12b') +
    path('M18 52Q38 63 53 41Q46 57 28 57Q21 56 18 52','#ff8531') +
    [[38,47],[44,42],[44,48],[48,37],[50,42]].map(([x,y])=>dot(x,y,1.45,'#e45a0b')).join('') +
    shine(19,24,1.15) +
    path('M31 15Q36 0 57 6Q51 23 31 15Z',leaf,3.3) +
    path('M34 14Q39 4 54 7Q45 7 34 14', '#b5e848') +
    path('M31 15Q37 12 43 11','none',1.75,'#47712c')
  );

  const kiwi = art(
    path('M57 26C64 47 46 60 31 60C12 60 4 49 5 34C6 12 42 0 57 26Z','#a35c2c',3.6) +
    path('M12 46Q27 63 48 49Q32 65 12 46', '#e3a345') +
    '<g transform="translate(31 30) rotate(-29)">' +
    '<ellipse rx="27" ry="22" fill="#83cd28" stroke="#542d37" stroke-width="3.4"/>' +
    '<ellipse rx="23" ry="18.5" fill="#bcf040"/>' +
    Array.from({length:16},(_,i)=>{
      const a=tau*i/16, x=Math.cos(a), y=Math.sin(a);
      return path(`M-1 -1L${x*20} ${y*16}L2 1L${-y*2.4} ${x*2.4}Z`,'#fff989');
    }).join('') +
    '<ellipse rx="8.5" ry="6.8" fill="#fffdd4"/>' +
    Array.from({length:12},(_,i)=>{
      const a=tau*i/12;
      return oval(14*Math.cos(a),11*Math.sin(a),2.55,1.5,i*30,ink);
    }).join('') +
    path('M-20 -5Q-18 -11 -11 -13','none',3,'#fffdeb') + dot(-6,-15,1.5,'#fffdeb') + '</g>'
  );

  const blueberry = art(
    path('M31 12Q39 3 55 5Q55 19 37 22Z',leaf,3.4) +
    path('M35 12Q43 6 53 7L36 17Z','#aedd37') +
    path('M57 35C59 50 46 60 31 60C15 60 3 47 6 31C9 15 22 9 36 11C49 13 56 22 57 35Z','#353094',3.6) +
    path('M51 29C52 44 42 53 29 53C16 54 5 44 8 31C10 16 23 11 35 13Q49 16 51 29Z','#4757ef') +
    path('M42 18C44 29 34 47 13 43Q1 30 18 17Q30 8 42 18Z','#7088ff') +
    path('M18 19L19 12L26 15L34 11L35 18L42 20L34 25L32 31L25 27L16 29L18 23L12 22Z','#919bff',2.6) +
    path('M20 21L24 20L24 17L28 19L31 17L31 20L35 21L29 23L29 26L25 24L21 25L23 22Z','#262052',1) +
    shine(15,34,0.88) +
    oval(39,49,3.3,1.5,-36,'#9cb5ff') + dot(44,44,1.4,'#9cb5ff')
  );

  function grape(x,y,r) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#7a239f" stroke="${ink}" stroke-width="3"/>` +
      dot(x-1.35,y-1.4,r-1.25,'#b54bea') + dot(x-2.9,y-3,r*.48,'#d780ff') +
      oval(x-3.6,y-4,2.9,1.85,-35,'#fff7ff');
  }
  const grapes = art(
    path('M29 24Q29 13 40 6','none',7) +
    path('M29 24Q29 13 40 6','none',2.5,'#bc7836') +
    grape(26,50,10.6) + grape(19,36,11.2) + grape(38,39,11.3) +
    grape(17,23,11.75) + grape(47,25,11.4) + grape(31,26,12.35) +
    path('M31 16Q18 22 8 9Q22 -2 31 16Z',leaf,3.1) +
    path('M11 9Q22 2 28 14Q21 9 11 9Z','#b6ed47')
  );

  // Bake the tiny stems, pips and leaves into a single draw call per shot.
  const paint = new T.MeshLambertMaterial({ vertexColors:true });
  const green = 0x68cb28;
  const gold = 0xffefa2;
  // A pair of bright marks keeps the glossy silhouette legible in motion.
  function glint(ball, x, y, z, r) {
    ball(0xfffbed,x-.5*r,y+.43*r,z+.75*r,.18*r,.091*r,.055*r,-.44,-.58,.54,7);
    ball(0xfffbed,x-.685*r,y+.19*r,z+.715*r,.064*r,.068*r,.052*r,-.2,-.77,0,6);
  }
  function projectile(build) {
    let geometry;
    return function make() {
      if (!geometry) {
        const p = [], n = [], c = [], indices = [];
        const v = new T.Vector3(), tint = new T.Color();
        function add(g, color, x, y, z, rx=0, ry=0, rz=0, order='YXZ') {
          if (rx || ry || rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,order)));
          const offset = p.length/3;
          const {position, normal} = g.attributes;
          tint.setHex(color);
          for (let i=0; i<position.count; i++) {
            v.fromBufferAttribute(position,i);
            p.push(v.x+x,v.y+y,v.z+z);
            n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
            c.push(tint.r,tint.g,tint.b);
          }
          for (const i of g.index.array) indices.push(offset+i);
          g.dispose();
        }
        function oval3d(color,x,y,z,w,h,d,rx=0,ry=0,rz=0,sides=8,taper=0,order='YXZ') {
          const g = new T.SphereGeometry(1,sides,Math.max(4,sides*.65|0));
          if (taper) {
            const point = g.attributes.position;
            for(let i=0; i<point.count; i++){
              const s = 1+point.getY(i)*taper;
              point.setXYZ(i,point.getX(i)*s,point.getY(i),point.getZ(i)*s);
            }
            g.computeVertexNormals();
          }
          add(g.scale(w,h,d),color,x,y,z,rx,ry,rz,order);
        }
        function disk(color,radius,depth,z) {
          add(new T.CylinderGeometry(radius,radius,depth,20),color,0,0,z,Math.PI/2);
        }
        build(oval3d,disk);
        geometry = new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
        geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
        geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
        geometry.setIndex(indices);
        geometry.scale(.18,.18,.18);
        geometry.computeBoundingSphere();
      }
      return new T.Mesh(geometry,paint);
    };
  }

  const makeStrawberry = projectile(ball=>{
    ball(0xff2751,0,-.09,0,.8,.92,.8,0,0,0,16,.37);
    ball(0xfffbed,-.302,.492,.641,.147,.082,.045,-.52,-.44,.47,7);
    for (let j=0; j<3; j++) {
      const y = .48-j*.47;
      const radius = Math.sqrt(1-y*y)*.8*(1+y*.37);
      const count = 9-j;
      for (let i=0; i<count; i++) {
        const a = i*tau/count+j*.52;
        ball(gold,Math.sin(a)*radius,y*.92-.09,Math.cos(a)*radius,.05,.092,.042,.37-y,a,0,5);
      }
    }
    for(let i=0; i<6; i++){
      const a = i*tau/6;
      ball(i%2?green:0x9fe837,.42*Math.sin(a),.72,.42*Math.cos(a),.19,.074,.44,.33,a);
    }
    ball(0x499d29,.03,.87,0,.092,.22,.09,0,0,-.3);
  });

  const makeOrange = projectile(ball=>{
    ball(0xff9210,0,-.095,0,.93,.896,.93,0,0,0,18);
    glint(ball,0,-.095,0,.92);
    ball(0x8f532a,-.05,.85,0,.08,.22,.08,0,0,.24);
    ball(green,.35,.902,.02,.41,.22,.077,.46,0,.31);
    ball(0xb0e834,.331,.89,.079,.365,.038,.05,.46,0,.31);
  });

  const makeKiwi = projectile((ball,disk)=>{
    disk(0x9d5429,1,.66,0);
    disk(0x81d726,.937,.679,0);
    disk(0xbfea30,.76,.687,0);
    disk(0xfffbbc,.34,.692,0);
    for (let i=0; i<12; i++) {
      const a=tau*i/12;
      for(const side of [-1,1]) {
        ball(0x3e2324,.55*Math.cos(a),.55*Math.sin(a),side*.34,.12,.063,.04,0,0,a,5);
      }
    }
  });

  const makeBlueberry = projectile(ball=>{
    ball(0x4559ff,0,-.04,0,.955,.93,.955,0,0,0,18);
    glint(ball,0,-.04,0,.948);
    ball(green,.39,.789,-.075,.55,.24,.1,.58,0,.45);
    ball(0x261862,0,.74,.54,.36,.137,.36,.63);
    for(let i=0; i<5; i++) {
      const a = i*tau/5;
      const h = .401*Math.cos(a);
      ball(0x7580ff,.401*Math.sin(a),.739-.59*h,.54+.81*h,.144,.095,.262,.63,a,0,8,0,'XYZ');
    }
  });

  const makeGrapes = projectile(ball=>{
    ball(0x924622,0,.73,0,.065,.37,.06,0,0,-.34);
    ball(green,-.35,.84,0,.451,.215,.115,.32,0,-.31);
    ball(0xa831df,-.08,-.68,0,.375,.375,.375,0,0,0,10);
    glint(ball,-.08,-.68,0,.375);
    for (const [count, y, r, size] of [[3,-.2,.39,.403],[5,.34,.635,.417]]) {
      for (let i=0; i<count; i++) {
        const a=(i+(count === 3 ? .5 : 0))*tau/count;
        ball(i%2?0xae37f3:0xc14aef,Math.sin(a)*r,y,Math.cos(a)*r,size,size,size,0,0,0,10);
        if (Math.cos(a)>.15) glint(ball,Math.sin(a)*r,y,Math.cos(a)*r,size);
      }
    }
  });

  window.fruits = [
    { icon: strawberry, make: makeStrawberry, color: 0xff315f },
    { icon: orange, make: makeOrange, color: 0xff9816 },
    { icon: kiwi, make: makeKiwi, color: 0x81d726 },
    { icon: blueberry, make: makeBlueberry, color: 0x435bfd },
    { icon: grapes, make: makeGrapes, color: 0xbb48ed }
  ];
})();
