/* Illustrative range films. All motion is a function of the playhead so
   scrubbing, slow motion and restart give the same shot. Distances and
   timings are staged for the camera, not historical flight parameters. */
(function (T) {
  'use strict'
  const PI = Math.PI, TAU = 2*PI, V = T.Vector3
  const sat = n => Math.max(0, Math.min(1,n))
  function ease(a,b,x) { const t=sat((x-a)/(b-a)); return t*t*(3-2*t) }
  const mix = (a,b,f) => a+(b-a)*f

  // Normalized airframe studies. Stations run from nose (-X) to tail (+X).
  // Merge the static skin by material. Only propellers remain articulated.
  function aircraft(n) {
    const transport=n===8||n===9, vintage=n===7, wing=n===6, heavy=n===10
    const group=new T.Group(), parts=[], props=[], skins=new Map(), nav=[]
    group.name=['','','','','Strike aircraft','Strike aircraft','Flying wing','Twin-tail bomber','Air transport','Air transport','Swept bomber'][n]
    function paint(color, gloss=.55, metal=.22) {
      const key=[color,gloss,metal].join()
      if (!skins.has(key)) skins.set(key,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:gloss,metalness:metal,side:T.DoubleSide}))
      return skins.get(key)
    }
    const skin=paint(vintage?0x514d38:wing?0x3f4852:heavy?0xe2e0d4:transport?0x727e82:n===4?0xa1abb4:0x737e87)
    const trim=paint(vintage?0x232728:wing?0x2f3942:heavy?0xa8aeb1:transport?0x515d60:0x535f6d)
    const dark=paint(0x1e252a,.55,.35), black=paint(0x0e1417,.7,.1), glass=paint(0x204660,.14,.42)
    const alloy=paint(0x7d8285,.32,.64), red=paint(0xa52b29), white=paint(0xeae8d7)
    const tip=paint(0xe4b84c), olive=paint(0x3b4837), faded=paint(0xc0c5c2)
    function add(geo,mat,x=0,y=0,z=0,rz=0,ry=0,rx=0,parent) {
      const m=new T.Mesh(geo,mat)
      m.rotation.set(rx,ry,rz,'ZYX'); m.position.set(x,y,z)
      if (parent) parent.add(m)
      else parts.push(m)
      return m
    }
    function box(mat,x,y,z,w,h,d,rz=0,ry=0,rx=0,parent) {
      return add(new T.BoxGeometry(w,h,d),mat,x,y,z,rz,ry,rx,parent)
    }
    function panel(mat,pts,z,w) {
      const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
      return add(new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false}),mat,0,0,z-w/2)
    }
    // Compact, hand-set airframe serials without a texture fetch.
    function serial(mat,str,x,y,z,scale) {
      const bars=[
        [0,1,.84,.145],[.38,.52,.15,.87],[.38,-.52,.15,.87],
        [0,-1,.84,.145],[-.38,-.52,.15,.87],[-.38,.52,.15,.87],[0,0,.84,.145]
      ]
      const digits=['012345','12','01643','01623','5612','05623','056234','012','0123456','012356']
      for (let i=0;i<str.length;i++) for (const b of digits[str[i]]) {
        const [u,v,w,h]=bars[b]
        box(mat,x+(u+(i-(str.length-1)/2)*1.36)*scale,y+v*scale,z,w*scale,h*scale,.016)
      }
    }
    function disk(mat,x,y,z,r,d,side=false,parent) {
      return add(new T.CylinderGeometry(r,r,d,24),mat,x,y,z,side?0:PI/2,0,side?PI/2:0,parent)
    }
    // Loft between rings. Indices remain shared across the curved surfaces.
    function loft(rings,rev=false) {
      const cols=rings[0].length, pts=[], idx=[]
      rings.forEach((ring,k)=>ring.forEach(([x,y,z],i)=>{
        pts.push(x,y,z)
        if (!k) return
        const a=(k-1)*cols+i,b=(k-1)*cols+(i+1)%cols,c=a+cols,d=b+cols
        if (rev) idx.push(a,c,b,b,c,d)
        else idx.push(a,b,c,b,d,c)
      }))
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
      geo.setIndex(idx); geo.computeVertexNormals()
      return geo
    }
    // Body sections are [longitudinal, vertical radius, half beam, centerline].
    function body(mat,stations,y=0,z=0,k=24) {
      return add(loft(stations.map(([x,h,w=h,cy=0])=>Array.from({length:k},(_,i)=>{
        const t=i*TAU/k
        return [x,h*Math.cos(t)+cy,w*Math.sin(t)]
      }))),mat,0,y,z)
    }
    function foil(mat,stations,sign,vertical=false,z0=0) {
      const shape=[[0,0],[.025,.55],[.14,.95],[.31,1],[.65,.59],[1,.04],[1,-.04],[.72,-.46],[.29,-.69],[.12,-.63],[.025,-.35]]
      const path=stations.concat([stations.at(-1).slice(0,4).concat(.001)])
      const rings=path.map(([s,l,r,y,h])=>shape.map(([u,v])=>vertical?[mix(l,r,u),s,z0+y+h*v]:[mix(l,r,u),y+h*v,s*sign]))
      add(loft(rings,vertical?false:sign===1),mat)
    }
    const both=(mat,stations)=>{foil(mat,stations,1);foil(mat,stations,-1)}
    const fin=(mat,stations,z=0)=>foil(mat,stations,1,true,z)
    function canopy(x,y,l,r,h) {
      const seg=[[-.5,0],[-.38,.66],[-.26,.94],[0,1],[.36,.67],[.5,0]]
      body(glass,seg.map(([dx,s])=>[x+dx*l,h*s,r*s]),y)
      for (let j of [1,3,4]) {
        const [dx,s]=seg[j], u=x+dx*l
        body(trim,[[u-.025,h*s+.018,r*s+.018],[u+.025,h*s+.018,r*s+.018]],y)
      }
    }
    function insignia(x,y,z,r,s,raf=false) {
      if (raf) {
        ;[tip,paint(0x263c5e),white,red].forEach((m,i)=>disk(m,x,y,z+i*.008*s,r*[1,.9,.53,.35][i],.02,true))
      } else {
        const navy=paint(0x293e53)
        box(navy,x,y,z,3.9*r,.77*r,.016)
        box(faded,x,y,z+s*.008,3.65*r,.53*r,.016)
        box(red,x,y,z+s*.014,3.64*r,.16*r,.015)
        disk(navy,x,y,z+s*.025,r,.02,true)
        const star=new T.Shape()
        for(let i=0;i<10;i++) {
          const a=TAU*i/10, k=i%2?.36:.94
          star[i?'lineTo':'moveTo'](Math.sin(a)*k*r,Math.cos(a)*k*r)
        }
        star.closePath()
        add(new T.ShapeGeometry(star),faded,x,y,z+s*.038)
      }
    }
    function lights(x,y,z,s) {
      const mat=new T.MeshBasicMaterial({color:s>0?0xff391b:0x80ffb6})
      const m=add(new T.SphereGeometry(.045,8,6),mat,x,y,z,0,0,0,group)
      nav.push(m)
    }
    function rotor(x,y,z,r,k) {
      const hub=new T.Group()
      hub.position.set(x,y,z);group.add(hub)
      props.push(hub)
      disk(alloy,0,0,0,r*.11,.17,false,hub)
      add(new T.ConeGeometry(.135,.24,14),vintage?dark:trim,-.2,0,0,PI/2,0,0,hub)
      for(let i=0;i<k;i++) {
        const a=i*TAU/k
        box(dark,0,Math.cos(a)*r*.49,Math.sin(a)*r*.49,.038,r*.90,r*.101,0,0,a,hub)
        box(tip,0,Math.cos(a)*r*.97,Math.sin(a)*r*.97,.037,r*.060,r*.08,0,0,a,hub)
      }
      add(new T.CircleGeometry(r,48),new T.MeshBasicMaterial({color:0x68737f,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),0,0,0,0,PI/2,0,hub)
    }
    function exhaust(x,y,z,r) {
      disk(alloy,x,y,z,r,.14)
      disk(dark,x+.19,y,z,r*.99,.27)
      disk(alloy,x+.32,y,z,r*.94,.06)
      disk(black,x+.36,y,z,r*.86,.025)
      disk(trim,x+.39,y,z,r*.41,.04)
    }

    if (wing) {
      // Low-contrast flying wing with a sawtooth rear edge.
      const stations=[[0,-5,3.95,0,.81],[1.5,-3.84,2.56,.02,.75],[2.8,-2.84,3.78,.06,.614],[4.6,-1.42,2.1,.09,.43],[6.5,.08,3.68,.18,.31],[8.35,1.54,2.14,.24,.19],[11.9,4.35,4.98,.41,.055]]
      both(skin,stations)
      both(trim,stations.map(([z,l,r,y,h])=>[z,l-.026,mix(l,r,.085),y+h*.03,h*.56+.02]))
      both(trim,stations.map(([z,l,r,y,h])=>[z,mix(l,r,.83),r+.03,y+h*.08,h*.27+.015]))
      body(skin,[[-5,.01,.02],[-4.18,.75,1],[-3.45,1.04,1.52],[-2.8,1.14,1.76],[-.3,1.02,1.8],[2,.56,1.5],[4,.01,.03]])
      canopy(-3.18,.84,1.99,.82,.485)
      for (let s of [-1,1]) {
        body(trim,[[-2.02,.04,.17],[-1.75,.4,.99],[-.9,.53,1.01],[.9,.34,.94],[2.54,.01,.76]],.55,2.52*s)
        box(black,-1.84,.81,s*2.5,.18,.28,1.41,-.49)
        box(black,2.06,.66,s*2.5,1.38,.065,1.23,-.24)
        box(dark,0,-.69,s*.58,4.37,.78,.093,0,0,-s*.15)
        box(alloy,.1,-1.052,s*.64,4.13,.035,.059)
        lights(4.59,.42,11.9*s,s)
      }
    } else if (transport || vintage) {
      if (vintage) {
        body(trim,[[-5,.04,.03],[-4.95,.25,.25],[-4.84,.39,.35],[-4.48,.53,.48],[-3,.58,.53],[.38,.62,.55],[1.5,.50,.47,.06],[3.3,.37,.30,.17],[4.71,.23,.2,.3],[5,.03,.02,.32]])
        body(skin,[[-4.7,.17,.35],[-4.21,.28,.49],[-2.4,.32,.53],[.8,.29,.535],[3.3,.1,.3],[4.6,.04,.19]],.32)
        canopy(-2.62,.5,2.48,.46,.49)
        canopy(-4.38,.36,.83,.33,.32)
        canopy(-4.78,.1,.64,.353,.349)
        canopy(1.13,.56,.76,.31,.26)
        canopy(4.72,.35,.58,.206,.19)
        both(skin,[[0,-2.15,.93,.06,.27],[2.9,-1.99,.84,.07,.23],[5.64,-1.48,.38,.43,.12],[6.97,-1.22,.08,.63,.073],[7.18,-1.10,-.43,.665,.055],[7.24,-.98,-.66,.67,.03]])
        both(olive,[[0,3.22,4.66,.31,.135],[2.6,3.66,4.48,.4,.06],[2.84,3.89,4.33,.42,.03]])
        for (let s of [-1,1]) {
          fin(olive,[[-.22,4.12,4.75,0,.015],[-.12,3.85,4.87,0,.058],[.53,3.63,4.88,0,.1],[1.20,3.76,4.81,0,.08],[1.44,3.89,4.64,0,.046],[1.51,4,4.45,0,.02]],s*2.4)
          ;[red,white,paint(0x263c5e)].forEach((m,i)=>box(m,4.14+.131*i,.97,s*2.49,.132,.42,.025))
          insignia(.72,-.03,s*.543,.36,s,true)
          serial(faded,'72',1.77,-.024,s*.464,.093)
          for(let i=0;i<4;i++)box(black,1.6+.37*i,.17,s*(.486-i*.036),.145,.12,.08)
          box(olive,-.92,.3,s*3.6,1.2,.135,1.06,.02,-s*.2,s*.14)
          disk(paint(0x233859),-.52,.578,s*5.84,.488,.024)
            .rotation.set(-s*.14,0,-.066)
          disk(red,-.52,.598,s*5.84,.211,.021)
            .rotation.set(-s*.14,0,-.066)
          lights(-.76,.661,7.24*s,s)
        }
      } else {
        body(skin,[[-5,.04,.03,-.25],[-4.94,.265,.28,-.23],[-4.72,.51,.56,-.18],[-4.18,.796,.7,-.03],[-3.68,.924,.812],[-2.8,.953,.84],[1.25,.953,.84],[1.78,.74,.77,.2],[2.75,.46,.61,.46],[3.92,.27,.32,.63],[5,.034,.05,.7]])
        body(trim,[[-5.015,.03,.04,-.24],[-4.939,.279,.292,-.233],[-4.726,.528,.566,-.179]])
        body(glass,[[-4.61,.01,.16,.237],[-4.28,.20,.537,.36],[-3.87,.196,.736,.422],[-3.35,.154,.796,.417]])
        box(skin,-4.32,.436,0,.78,.055,.051,.67)
        for (let s of [-1,1]) {
          box(skin,-4.07,.44,s*.58,.076,.453,.08,-.11,0,s*.4)
          box(skin,-3.62,.435,s*.72,.083,.407,.08,-.1,0,s*.46)
          body(trim,[[-2.59,.016,.04],[-2.02,.337,.292],[.68,.365,.3],[1.62,.12,.145],[1.9,.033,.04]],-.51,.74*s)
          for(let i=0;i<6;i++)disk(glass,-2.96+i*.61,.09,s*.833,.084,.031,true)
          insignia(-1.15,-.125,s*.855,.223,s)
          box(trim,-2.47,-.068,s*.839,.027,.92,.018)
          box(trim,-3.23,-.06,s*.82,.027,.92,.018)
          box(trim,-2.85,-.512,s*.753,.79,.025,.054)
          lights(.27,.98,6.67*s,s)
        }
        both(skin,[[0,-1.56,.86,.74,.255],[2.4,-1.53,.84,.75,.21],[5.83,-1.09,.77,.926,.124],[6.61,-.865,.71,.98,.073],[6.7,-.64,.49,.984,.042]])
        both(trim,[[0,2.94,4.94,.72,.152],[2.69,3.6,4.63,.86,.075],[2.91,3.79,4.56,.86,.046]])
        fin(skin,[[.41,2.43,4.75,0,.175],[1.27,2.83,4.71,0,.131],[2.99,3.61,4.64,0,.092],[3.13,3.81,4.59,0,.045]])
        fin(trim,[[2.89,3.56,4.65,0,.109],[3.12,3.77,4.61,0,.05]])
        // Recess the dark cabin in a sloping aperture above the rear ramp.
        panel(black,[[1.18,-.926],[1.29,.062],[2.43,.088],[2.1,-.888]],0,1.18)
        for(let s of [-1,1]) {
          panel(trim,[[1.02,-.89],[1.36,.12],[2.88,.21],[2.2,-.32],[1.95,-.93]],.63*s,.113)
          panel(skin,[[1.03,-.89],[1.27,.28],[2.72,.22],[2.14,-.327],[1.73,-.94]],.67*s,.149)
          serial(dark,n===8?'283':'510',4.034,2.469,s*.113,.152)
          box(trim,4.051,2.04,s*.122,.871,.037,.023)
          box(trim,4.037,2.78,s*.113,.825,.047,.031)
          box(alloy,2.145,-.62,s*.7,.898,.047,.055,-.876)
        }
        box(trim,3.23,-1.05,0,3.17,.115,1.459,-.096)
        for(let s of [-1,1]) box(alloy,3.23,-.989,s*.69,3.2,.078,.066,-.095)
      }
      for(let s of [-1,1]) for(let j=0;j<2;j++) {
        const x=transport?-2.69:.05-3.47+j*.35
        const z=s*(vintage?(j?3.81:1.74):(j?4.15:2.18))
        const cy=vintage?(.014+j*.181):(.54+j*.072)
        body(vintage?olive:skin,[[x+.095,.055,.12],[x+.154,.269,.263],[x+.436,.356,.318],[x+1.79,.343,.314],[x+2.51,.252,.218],[x+3.121,.012,.04]],cy,z)
        disk(trim,x+.171,cy,z,.299,.12)
        if(vintage) {
          box(trim,x+.88,cy-.267,z,1.321,.344,.51)
          box(black,x+.236,cy-.281,z,.133,.201,.396)
          for(let k=0;k<6;k++) box(dark,x+.4+k*.1,cy+.08,z+s*.318,.06,.081,.046,.37)
        } else {
          box(black,x+.424,cy-.297,z,.34,.142,.299)
          disk(trim,-.106,cy-.18,z,.147,.501)
          disk(black,.152,cy-.18,z,.128,.027)
        }
        rotor(x,cy,z,vintage?.918:1.012,vintage?3:4)
      }
    } else if (heavy) {
      body(skin,[[-5,.018,.019],[-4.3,.214,.216],[-3.57,.36,.32],[-2.74,.445,.426],[-1,.545,.607],[1.6,.482,.57],[3.48,.289,.346,.064],[4.89,.077,.071,.134],[5,.01,.02,.143]])
      canopy(-3.025,.312,1.437,.345,.283)
      both(skin,[[0,-2.16,2.28,.12,.252],[1.2,-1.41,2.148,.134,.212],[4.44,1.792,3.41,.17,.106],[5.08,2.49,3.58,.181,.036]])
      both(skin,[[0,2.86,4.56,.193,.084],[1.99,4.3,4.99,.217,.035]])
      fin(skin,[[.16,2,4.765,0,.122],[1.3,3.51,4.71,0,.079],[1.692,3.866,4.699,0,.042]])
      for(let s of [-1,1]) {
        box(red,4.26,1.24,s*.08,.71,.128,.021)
        box(trim,4.11,.796,s*.109,.94,.061,.027)
        panel(trim,[[-.72,.014],[2.589,.021],[2.72,-.436],[1.18,-.546],[-.58,-.536]],s*.929,.939)
        panel(skin,[[-.745,.109],[2.542,.123],[2.689,-.355],[.79,-.469],[-.613,-.451]],s*1.36,.169)
        box(black,-.71,-.269,s*.931,.101,.41,.792,-.19)
        box(trim,-.754,-.253,s*.927,.057,.432,.045,-.19)
        for(let i=0;i<4;i++)box(alloy,.032+i*.115,-.172,s*1.447,.05,.212,.011,-.24)
        serial(red,'04',-2.18,.061,s*.52,.08)
        for(let j of [.719,1.161]) exhaust(2.64,-.267,s*j,.216)
        lights(3.13,.18,s*5.08,s)
      }
    } else {
      body(skin,[[-5,.015,.015],[-4.7,.21,.225],[-4.23,.388,.393],[-3.61,.435,.464],[-2.41,.446,.493],[-1.37,.555,.654],[.79,.575,.884],[2.39,.469,.882],[3.368,.315,.715,.056],[3.981,.103,.218,.13],[4.485,.021,.076,.184]])
      body(dark,[[-5.014,.014,.014],[-4.7,.218,.247],[-4.223,.394,.404]])
      disk(alloy,-5.155,0,0,.027,.423)
      canopy(-2.553,.409,2.275,.417,.43)
      both(skin,[[0,-1.432,2.212,.017,.181],[1.69,-.46,2.178,.03,.137],[2.149,-.142,2.126,.044,.095],[3.49,1.377,2.568,.372,.057]])
      both(trim,[[0,2.747,4.591,.16,.108],[2.07,4.14,4.959,-.469,.043]])
      fin(skin,[[.13,1.513,4.272,0,.158],[1.246,2.534,4.43,0,.126],[2.21,3.578,4.49,0,.078],[2.274,3.683,4.469,0,.029]])
      fin(trim,[[1.978,3.315,4.472,0,.095],[2.269,3.666,4.47,0,.059]])
      for (let s of [-1,1]) {
        body(trim,[[-1.558,.437,.283],[-.866,.5,.38],[1.631,.498,.397],[2.793,.412,.378],[3.272,.357,.329]],-.039,.651*s)
        box(dark,-1.519,-.027,s*.648,.104,.797,.559,.31)
        box(black,-1.612,-.046,s*.647,.089,.664,.475,.31)
        panel(skin,[[-1.51,.458],[-.648,.49],[-.44,-.366],[-1.212,-.397]],.917*s,.166)
        for (let j=0;j<5;j++) box(trim,-1.031-j*.075,.192,s*1.004,.034,.328,.012,.3)
        insignia(-2.146,0,s*.516,.146,s)
        serial(n===4?dark:white,n===4?'124':'376',3.625,1.426,s*.133,.138)
        box(trim,3.578,1.118,s*.128,.719,.027,.029)
        for(let j=0;j<3;j++)box(alloy,-3.105-j*.118,-.211,s*.411,.066,.052,.023)
        box(n===4?red:trim,3.756,1.776,s*.087,1.113,.116,.018)
        body(trim,[[.855,0],[1.207,.091],[2.637,.083],[2.744,0]],.353,3.466*s,12)
        lights(1.952,.406,3.503*s,s)
        exhaust(3.052,-.077,s*.469,.378)
      }
      panel(trim,[[-1.2,-.391],[.953,-.4],[.663,-.788],[-.726,-.788]],0,.153)
    }

    // Batch by material to keep the flyover inexpensive on mobile.
    const buffers=new Map()
    for (let m of parts) {
      const g=m.geometry
      if(!buffers.has(m.material)) buffers.set(m.material,{p:[],n:[],i:[]})
      const {p,n,i}=buffers.get(m.material), base=p.length/3
      m.updateMatrix()
      g.applyMatrix4(m.matrix)
      p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array)
      if (g.index) for (const j of g.index.array) i.push(base+j)
      else for (let j=0;j<g.attributes.position.count;j++) i.push(base+j)
      g.dispose()
    }
    buffers.forEach(({p,n,i},mat)=>{
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      g.setIndex(i)
      group.add(new T.Mesh(g,mat))
    })
    group.traverse(m=>{ if(m.isMesh && !m.material.transparent) {m.castShadow=true;m.receiveShadow=true} })
    return {group,animate(t){
      props.forEach((p,i)=>p.rotation.x=(52*t+i*.7))
      nav.forEach((p,i)=>p.scale.setScalar(.7+1.25*Math.pow(Math.max(0,Math.sin(t*6.7+i*PI)),20)))
    }}
  }

  // Pleated canopy and suspension lines, with separate inflation axes.
  function canopyRig() {
    const rig=new T.Group(), p=[], c=[], idx=[], lines=[]
    const bands=24, around=bands*5, rings=12
    const cream=new T.Color(0xede1bd).convertSRGBToLinear(), sage=new T.Color(0xa6a180).convertSRGBToLinear()
    for(let j=0;j<=rings;j++) for(let i=0;i<around;i++) {
      const a=TAU*i/around, dip=.068+1.5*j/rings, f=Math.sin((i%5)*PI/5)
      const r=(1.82+.12*f)*Math.sin(dip), y=2.93+(1.43+.085*f)*Math.cos(dip)
      const x=r*Math.cos(a), z=r*Math.sin(a)
      p.push(x,y,z)
      const col=(i%15<5?sage:cream)
      c.push(col.r,col.g,col.b)
      if (!j) continue
      const b=j*around+i,d=j*around+(i+1)%around
      idx.push(b-around,d-around,b,b,d-around,d)
      if(j===rings&&i%5===0) lines.push(0,0,0,x,y,z)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    const silk=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:8}))
    silk.castShadow=true
    const strings=new T.BufferGeometry()
    strings.setAttribute('position',new T.Float32BufferAttribute(lines,3))
    rig.add(silk,new T.LineSegments(strings,new T.LineBasicMaterial({color:0x534d40})))
    return rig
  }

  const home=new V(0,4.8,20), focus=new V(0,2.4,0)
  window.createDelivery=function(scene,n,object) {
    const group=new T.Group(), payload=new T.Group()
    group.name='Delivery film'; scene.add(group)
    group.add(payload); payload.add(object)
    object.traverse(m=>{if(m.isMesh) m.castShadow=true})
    const size=[0,.37,1.22,.98,1.43,1.95,2.18,2.56,1.42,2.45,1.73][n]
    const plane=n>=4?aircraft(n):null
    const airScale=[0,0,0,0,.855,.926,.694,.866,.927,.956,1.088][n]
    const cargo=n===8||n===9, early=n===6||n===7, chute=n===8?canopyRig():null
    if(plane) {group.add(plane.group);plane.group.scale.setScalar(airScale)}
    if(chute) group.add(chute)
    payload.scale.setScalar(size)
    // Sitting height of the stationary exhibit, including its feet.
    const feet=n===2?-(new T.Box3().setFromObject(payload)).min.y:0
    const point=payload.position, aim=new V(), offset=new V()
    const contact=early?-.65:0
    const release=-3.13, height=22.5, endY=n===10?2:n>=8?1.7:0

    function update(time,camera) {
      const t=Math.max(-4,time)
      if(t>=0) {group.visible=false;return}
      group.visible=true
      const framing=sat((1.51-camera.aspect)/.95)
      const blend=ease(early?-1.78:-1.5,early?-.73:-.45,t)
      payload.visible=t<contact
      if (n===1) {
        const arc=sat((t+4)/2.46)
        const dt=t+1.54
        // The throw enters from beyond the near side of the frame.
        const b1=sat(dt/.72), b2=sat((dt-.72)/.36), b3=sat((dt-1.08)/.22)
        const travel=1.97*b1+.68*b2+.195*b3+.055*ease(-.24,0,t)
        const x=-2.9-10.95*(1-arc)+travel
        const y=.173+arc*(1-arc)*13.6+1.33*(1-arc)+2.89*b1*(1-b1)+.785*b2*(1-b2)+.177*b3*(1-b3)
        point.set(x,y,-x*.237)
        payload.rotation.set(-.18*Math.sin(6*t),.34,-arc*12.21-travel*4.87,'YZX')
        offset.set(1.47-2.84*arc,.15+.54*arc,2.1+2.04*arc).multiplyScalar(1+.49*framing)
        aim.copy(point);aim.x+=.31+1.94*(1-ease(-4,-3.55,t))
      } else if(n===2) {
        point.set(0,feet-.017,0)
        payload.rotation.y=PI*.5
        const a=mix(1.42,.4,ease(-4,-1.22,t))
        offset.set(Math.sin(a)*2.82,.71+.54*ease(-3.81,-1.2,t),Math.cos(a)*2.82).multiplyScalar(1+.64*framing)
        aim.copy(point)
      } else if(n===3) {
        const s=sat((t+4)/4)
        point.set(-(1-s)*11.4,(1-s)*(18.8+7*s),(1-s)*3.61)
        payload.rotation.set(1.56*t,-.297,PI-.92-.24*s,'YZX')
        offset.set(-1.16+2.91*s,-2.83+4.7*s,3.46+.54*s).multiplyScalar(1+.51*framing)
        aim.copy(point)
      } else {
        const elapsed=t-release
        const u=sat(elapsed/(contact-release))
        const rollOut=cargo?ease(-3.91,release,t):1
        const rackX=cargo?mix(3.48,5.28,rollOut)*airScale:0
        const rackY=[0,0,0,0,.896,.945,.882,.8,.912,1.047,.665][n]*airScale
        const speed=n===8?4.09:n===7||cargo?4.57:6.06
        const forward=speed*(contact-t)
        const air=plane.group
        air.visible=t<-1.03
        air.position.set(forward-(cargo?5.28*airScale:0),height+rackY,0)
        const bank=(n===6?.18:cargo?-.088:.21)*(1-ease(-4,-2.99,t))
        air.rotation.x=bank+.251*ease(-2.8,-1.35,t)
        plane.animate(t)
        let fall=u*u
        if (chute) {
          // Downward acceleration gives way to a slow, swaying descent.
          const v=sat((u-.43)/.57)
          fall=u<.43?2.49*u*u: .460401+.539599*(1-Math.pow(1-v,2.26)*.69-(1-v)*.31)
        }
        const flight=cargo?2.14*ease(release-.11,release+.66,t)*(1-u):0
        const ramp=cargo?.173*airScale*(1-rollOut):0
        point.set(air.position.x+rackX+flight,height-(height-endY)*fall+rackY*(1-Math.cos(bank))+ramp,-rackY*Math.sin(bank))
        const pitch=(chute?1.58*ease(.035,.47,u):1.36*ease(0,.94,u))-(cargo?.096*(1-ease(0,.15,u)):0)
        payload.rotation.set(bank+.19*Math.sin(u*7),0,pitch,'ZYX')
        if(chute) {
          const out=ease(.23,.46,u), billow=ease(.29,.48,u)
          chute.visible=out>0
          const sway=.091*Math.sin(11*u)*billow
          payload.rotation.z+=sway
          chute.position.copy(point).addScaledVector(offset.set(Math.cos(payload.rotation.z),Math.sin(payload.rotation.z),0),size*.44)
          chute.rotation.z=payload.rotation.z-PI*.5
          chute.scale.set((.06+billow)*out,out,(.06+billow)*out)
        }
        // First frame the airframe, then follow the falling exhibit. Pivot from
        // the underside to a brief high tracking angle before the wide shot.
        const chase=ease(-3.74,early?-2.37:-2.21,t)
        const dolly=ease(-4,early?-2.10:-1.92,t)
        const pitchDown=ease(-2.62,early?-1.61:-1.24,t)
        const open=chute?ease(.21,.4,u):0
        aim.copy(air.position).lerp(point,chase)
        aim.y+=open*2.11
        aim.x-=(cargo||n===6?0:1.12)*(1-chase)
        const scale=(n===6?1.47:n===7?1.16:1)*airScale
        const firstX=cargo?8.63:n===6?-16.8:-8.12
        const firstY=n===6?6.96:cargo?-2.94:-.61
        const near=Math.max(3.9,size*2.13)
        offset.set(
          mix(firstX*scale,cargo?1.32:-1.12,dolly)+pitchDown*1.17,
          mix(firstY*scale,-1.63,ease(-4,-2.78,t))+pitchDown*4.94,
          mix((n===6?6.14:11.54)*scale,near,dolly)+open*6.88
        ).multiplyScalar(1+(1.06-.53*dolly)*framing)
      }
      if (t<-.45) {
        const portrait=Math.max(1,1.25/camera.aspect)
        home.set(0,2.4+2.4*portrait,20*portrait)
        camera.position.copy(aim).add(offset).lerp(home,blend)
        // Tilt down slightly after the pull back to retain the falling object.
        camera.lookAt(aim.lerp(focus,n>=3?blend*blend*blend:blend))
      }
    }
    function dispose(){
      scene.remove(group)
      payload.remove(object) // GLB materials and geometries belong to the atlas.
      const resources=new Set()
      group.traverse(m=>{
        if (m.geometry) resources.add(m.geometry)
        if (m.material) resources.add(m.material)
      })
      resources.forEach(r=>r.dispose())
    }
    return {group,update,dispose}
  }
})(THREE)
