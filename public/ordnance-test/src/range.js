/* Empty survey range, drawn in compressed exhibition space. All moving
   geometry is a function of the playhead so reverse seeking is lossless. */
(function (T) {
  'use strict';
  const V = T.Vector3, C = T.Color, PI = Math.PI, TAU = PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const color = hex => new C(hex).convertSRGBToLinear();
  const vec = (x,y,z) => new V(x,y,z);
  const up = vec(0,1,0);
  function noiseSource(seed) {
    return () => ((seed = Math.imul(seed,1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  }
  // Periodic value noise, with a separate high-frequency aggregate channel.
  let tile;
  function grit() {
    if (tile) return tile;
    const rand = noiseSource(46), size = 512, data = new Uint8Array(size*size*4);
    const field = new Float32Array(size*size);
    for (let f=4;f<=size;f*=2) {
      const cells = Float32Array.from({length:f*f}, () => rand()-.5);
      for (let y=0;y<size;++y) {
        const v = f*y/size, a = Math.floor(v)*f, b = (a+f)%(f*f), fy = smooth(v%1);
        for (let x=0;x<size;++x) {
          const u=f*x/size, i=Math.floor(u), j=(i+1)%f, fx=smooth(u%1);
          const lo = cells[a+i]*(1-fx) + cells[a+j]*fx;
          const hi = cells[b+i]*(1-fx) + cells[b+j]*fx;
          field[y*size+x] += (lo*(1-fy)+hi*fy)*Math.pow(f/4,-.61);
        }
      }
    }
    for (let i=0;i<field.length;i++) {
      const r=rand();
      data[i*4] = clamp(.5+.64*field[i])*255;
      data[i*4+1] = rand()*255;
      data[i*4+2] = (r<.02?rand()*.2:r>.96 ? .95 : .39+rand()*.19)*255;
      data[i*4+3] = 255;
    }
    return tile = data;
  }
  function canvasMap(w,h,paint) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.encoding=T.sRGBEncoding;
    map.anisotropy=4;
    return map;
  }
  function geo(p, idx, uv, col) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    if(idx)g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // Clip one Voronoi cell at its neighbours' perpendicular bisectors.
  function cell(points,i,w,h) {
    const a = points[i];
    let poly=[[0,0],[w,0],[w,h],[0,h]];
    for(const b of points) {
      if(a===b)continue;
      const diff = p => (b[0]-a[0])*(2*p[0]-b[0]-a[0]) + (b[1]-a[1])*(2*p[1]-b[1]-a[1]);
      const clipped=[];
      for(let j=0;j<poly.length;j++) {
        const v=poly[j],u=poly[(j+1)%poly.length],dv=diff(v),du=diff(u);
        if(dv<=0)clipped.push(v);
        if((dv>0)!==(du>0))clipped.push([v[0]+(u[0]-v[0])*dv/(dv-du),v[1]+(u[1]-v[1])*dv/(dv-du)]);
      }
      poly=clipped;
    }
    return poly;
  }
  window.createRange=function createRange(scene, specimen) {
    const rand = noiseSource(5581);
    const group=new T.Group(), pieces=[];
    const oldFog=scene.fog,oldBackground=scene.background;
    const small=specimen<3, penetrator=specimen===6||specimen===7;
    const strength = [0,.07,.22,.32,.47,.65,.85,.95,.88,1,1][specimen];
    const sensor=specimen===2?vec(3.32,2.54,1.28):vec(3.22,2.54,2.45);
    const sensorRadius=Math.hypot(sensor.x,sensor.z);
    const splitAt=d=>Math.pow(d/12,1/.78);
    const dye = new T.DataTexture(grit(),512,512,T.RGBAFormat);
    dye.wrapS=dye.wrapT=T.RepeatWrapping;
    dye.magFilter=T.LinearFilter; dye.minFilter=T.LinearMipMapLinearFilter;
    dye.generateMipmaps=true;dye.needsUpdate=true;
    group.name='Dry lake • instrument field';
    scene.add(group);
    scene.background=color(0xdecfba);
    // Three r128 applies fog after output encoding, so this color is already sRGB.
    scene.fog=new T.Fog(0xdedbd2,16,133);
    const hemi=new T.HemisphereLight(0xc1d9f9,0xbda184,.76);
    group.add(hemi);
    const sun = new T.DirectionalLight(0xffe5c2,1.31);
    sun.position.set(-10,10.2,3.8);
    sun.castShadow=true;
    const shadow=sun.shadow;
    shadow.mapSize.set(1536,1536);
    Object.assign(shadow.camera,{left:-13,right:13,bottom:-12,top:12,near:.6,far:40});
    shadow.camera.updateProjectionMatrix();
    shadow.bias=-.00024;
    shadow.normalBias=.011;
    shadow.radius=1.4;
    group.add(sun);
    const boxGeom = new T.BoxGeometry(1,1,1);
    function surface(hex, opts) {return new T.MeshPhongMaterial({color:color(hex),specular:0x080808,shininess:18,...opts});}
    function obj(parent,x=0,y=0,z=0) {
      const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
    }
    function mesh(parent,g,m,x=0,y=0,z=0,cast=true) {
      const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=cast;parent.add(o);return o;
    }
    function box(parent,m,x,y,z,w,h,d) {
      const o=mesh(parent,boxGeom,m,x,y,z);
      o.scale.set(w,h,d);return o;
    }
    function cyl(parent,m,x,y,z,r,h,rt=r,sides=12) {
      return mesh(parent,new T.CylinderGeometry(rt,r,h,sides),m,x,y,z);
    }
    function beam(parent,m,a,b,w,d=w) {
      const p=a.clone().add(b).multiplyScalar(.5), q=b.clone().sub(a);
      const o=box(parent,m,p.x,p.y,p.z,w,q.length(),d);
      o.quaternion.setFromUnitVectors(up,q.normalize());
      return o;
    }
    // Merge fixed parts by material to keep the distant survey hardware inexpensive.
    function combine(root) {
      const sets=new Map();
      root.updateMatrixWorld(true);
      const inv=root.matrixWorld.clone().invert();
      root.traverse(o=>{
        if(!o.isMesh)return;
        let s=sets.get(o.material);
        if(!s)sets.set(o.material,s={p:[],n:[],uv:[],cast:o.castShadow});
        const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
        s.p.push(...g.attributes.position.array);s.n.push(...g.attributes.normal.array);s.uv.push(...g.attributes.uv.array);
        g.dispose();
        if(o.geometry!==boxGeom)o.geometry.dispose();
      });
      root.clear();
      sets.forEach((s,m)=>{
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));
        mesh(root,g,m,0,0,0,s.cast);
      });
    }
    const sky=mesh(group,new T.SphereGeometry(310,42,23),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      uniforms:{grain:{value:dye}},
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        }`,
      fragmentShader:`
        varying vec3 ray;
        uniform sampler2D grain;
        void main(){
          vec3 v=normalize(ray);
          vec3 toward=normalize(vec3(-10.,10.2,3.8));
          float h=max(v.y,0.);
          float scatter=clamp(dot(v,toward),0.,1.);
          vec3 sky=mix(vec3(.77,.74,.66),vec3(.134,.321,.564),smoothstep(-.055,.245,h));
          sky=mix(sky,vec3(.035,.154,.337),smoothstep(.09,.92,h));
          sky+=vec3(.075,.07,.062)*pow(scatter,4.);
          vec2 uv=(v.xz/(.035+h))*vec2(.081,.136)+vec2(.15,.31);
          vec2 warp=vec2(texture2D(grain,uv*.55).r,texture2D(grain,uv*.88+vec2(.71)).r);
          float clouds=texture2D(grain,uv+.126*warp).r+.29*texture2D(grain,uv*2.3+.16*warp).r;
          float w=smoothstep(.68,1.07,clouds)*smoothstep(.022,.176,h);
          sky=mix(sky,vec3(.9,.872,.815),w*.57);
          sky+=vec3(1.,.94,.8)*(pow(scatter,28.)*.25+pow(scatter,750.)*.58+smoothstep(.9998,.99995,scatter));
          gl_FragColor=vec4(sky,1.);
          #include <encodings_fragment>
        }`}),0,0,0,false);
    sky.frustumCulled=false;sky.renderOrder=32;
    // Layered dry ridgelines. Height and erosion change continuously around the orbit.
    function foothills(rank) {
      const count=680, depth=11, p=[],indices=[],uv=[],col=[];
      const r0=[48,66,86][rank], baseHue=color([0x997154,0x766057,0x4b4b5b][rank]);
      const phase=rank*4.34;
      const heights=[];
      for(let i=0;i<count;i++){
        const a=i/count*TAU;
        const profile=.46+.19*Math.cos(9*a+phase)+.11*Math.sin(14*a+phase)+.13*Math.cos(4*a+phase)+.04*Math.sin(40*a+phase);
        heights.push((.06+Math.min(.645,profile)+rand()*.029)*[5.9,10.6,16.82][rank]);
      }
      const rows=depth+4;
      for(let j=0;j<=rows;j++) {
        const v=Math.min(j/depth,1),slope=smooth((j-depth)/4);
        for(let i=0;i<count;i++) {
          const a=TAU*i/count, k=j*count+i,n=j*count+(i+1)%count;
          const e=.57*Math.sin(a*72)+.22*Math.sin(a*141)+.14*Math.sin(a*193);
          const edge=.68+.09*Math.sin(a*12+phase);
          const dist=r0+slope*7+v*(rank?13:10)+2.5*Math.sin(a*6+phase)+Math.sin(a*19)+e;
          const crest=smooth((v-.08)/.81)*.46+smooth((v-edge)*11)*.36+smooth((v-.29)*9)*.18;
          const y=(1-slope)*crest*heights[i]+e*(1-v)*.41+rand()*.182-.24;
          p.push(dist*Math.sin(a),y,-dist*Math.cos(a));
          uv.push(a*3,y*.086);
          const tint=baseHue.clone().multiplyScalar(.75+rand()*.12+.16*Math.sin(y*7+Math.sin(a*10)*2)+v*.12);
          col.push(tint.r,tint.g,tint.b);
          if(j<rows)indices.push(k,n,k+count,n,n+count,k+count);
        }
      }
      const matter = surface(0xffffff,{vertexColors:true,side:T.DoubleSide,flatShading:true});
      matter.onBeforeCompile=shader=>{
        shader.uniforms.grain={value:dye};
        shader.fragmentShader='uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>

          vec2 uv=vUv*vec2(1.7,5.25);
          vec3 n=texture2D(grain,uv).rgb;
          vec3 q=texture2D(grain,uv*vec2(2.7,.23)).rgb;
          float layers=sin(uv.y*26.+q.r*5.);
          diffuseColor.rgb*=.41+.57*n.r+.385*q.r+.29*(n.g-.5)+.22*(q.b-.5)+.11*layers;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.311,.26),.7*(1.-smoothstep(0.,.31,vUv.y)));
        `).replace('#include <fog_fragment>',`
          #include <fog_fragment>
          float aerial=.21*smoothstep(6.,26.,cameraPosition.y);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.826,.815,.792),aerial);
        `);
      };
      matter.defines={USE_UV:''};
      const strata=geo(p,indices,uv,col);
      mesh(group,strata,matter,0,0,0,false);
    }
    for(let n=2;n>=0;n--)foothills(n);
    const radius=[0,.49,.52,1.03,1.61,2.11,2.8,3.14,2.21,2.36,2.68][specimen];
    const depth=[0,.09,.08,.41,.63,.83,1.76,1.93,.28,.4,.42][specimen];
    function terrain() {
      const p=[],tris=[],uv=[],colors=[],cut=[],tints=[];
      const n=176;
      const sootUniform={value:0},cloudShadow={value:new V(0,0,0)};
      const ground=surface(0xc7a985,{vertexColors:true,shininess:6,specular:0x000000});
      ground.defines={USE_UV:''};
      ground.onBeforeCompile=shader=>{
        shader.uniforms.grain={value:dye};
        shader.uniforms.sensorSite={value:new T.Vector2(sensor.x,sensor.z)};
        shader.uniforms.charred=sootUniform;
        shader.uniforms.cloudShadow=cloudShadow;
        shader.uniforms.bowl={value:radius};
        shader.fragmentShader='uniform sampler2D grain; uniform vec2 sensorSite; uniform float charred; uniform float bowl; uniform vec3 cloudShadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=vUv;
          vec3 f=texture2D(grain,p*.41).rgb;
          float rough=texture2D(grain,p*.098).r;
          float stain=texture2D(grain,p*vec2(.017,.041)+.007*f.rg).r;
          float chalk=smoothstep(.55,.8,stain+.22*(rough-.5)+.17*(f.r-.5));
          vec3 grit=texture2D(grain,p*vec2(.071,.14)).rgb;
          float stones=(grit.b-.5)*.68+(grit.g-.5)*.14+(f.b-.505)*.55;
          diffuseColor.rgb*=mix(vec3(.735,.717,.69),vec3(.975,1.026,1.16),chalk)
                            *(.67+.31*rough+.18*stain+.27*f.r+stones*1.29);
          float road=abs(.16*p.y-p.x+9.3+1.4*sin(p.y*.15)-.2*rough);
          float mark=abs(road-.83)+.035*(f.r-.5);
          float chevron=step(.42,fract(p.y*5.75+mark*3.));
          float tires=(1.-smoothstep(.10,.185,mark))*(.1+.095*chevron)+.08*(1.-smoothstep(.94,1.7,road));
          diffuseColor.rgb*=1.-tires;
          // Contact dirt underneath the slab, feet and gauge foundation.
          vec2 c=p-vec2(6.35,-.9);
          c=mat2(.858,-.514,.514,.858)*c;
          float trench=length(max(abs(c)-vec2(1.96,.435),vec2(0.)));
          vec2 b=p-vec2(-5.95,-.85);
          b=abs(mat2(.913,.408,-.408,.913)*b);
          float base=length(max(abs(b-vec2(1.34,.88))-vec2(.209,.21),vec2(0.)));
          float pad=length(max(abs(p-sensorSite)-vec2(.38,.404),vec2(0.)));
          float d=min(pad,min(trench,base));
          float dirt=1.-smoothstep(0.,1.,d*(.95+.5*f.r));
          diffuseColor.rgb*=1.-dirt*.26-.41*(1.-smoothstep(0.,.115,d));
          // windblown ash concentrated around the lip
          vec2 radial=normalize(p+vec2(.001));
          float ash=texture2D(grain,.7*radial+.015*p).r*.68+rough*.32;
          float width=length(p)/(bowl*(.99+ash*.87));
          float mask=1.-smoothstep(.52,1.36,width+.14*(f.r-.5));
          diffuseColor.rgb*=1.-mask*charred*(.51+.33*ash);
          float drift=length(p-cloudShadow.xy)/max(bowl,1.2);
          diffuseColor.rgb*=1.-cloudShadow.z*(1.-smoothstep(.57,2.68,drift+.46*(rough-.5)));
        `).replace('#include <fog_fragment>',`
          #include <fog_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.873,.857,.825),smoothstep(87.,141.,length(vUv)));
        `);
      };
      for(let j=0;j<=104;j++) {
        const r=j<60?j*.08:4.8+Math.pow((j-60)/44,2)*157;
        for(let i=0;i<n;i++) {
          const a=TAU*i/n,x=r*Math.sin(a),z=-r*Math.cos(a);
          const bump=(.1*Math.sin(x*1.7+z*.03)+.045*Math.sin(z*.84+x*.36)+.15*Math.cos(x*.65+z*.52)+.048*rand())*smooth((r-9)/8);
          const base=bump+(rand()-.5)*.011*smooth(r/.5);
          const grain=rand(),v=r/radius*(1+.068*Math.sin(a*5)+.044*Math.cos(a*8)+.04*Math.sin(a*19)+(grain-.5)*.067);
          const hole=-depth*(1-smooth((v-.14)/.93))+.195*depth*Math.exp(-Math.pow((v-.98)/.25,2));
          const h=base+hole+(grain-.5)*Math.min(.16,.15*depth)*(1-smooth((v-1)/.42));
          const soot=(.63+.37*grain)*(.82*(1-smooth((v-.27)/1.14))+.36*(1-smooth((v-.8)/.89)));
          const c=color(0xFFFFFF).lerp(color(0x281910),Math.min(.974,soot));
          p.push(x,base,z);cut.push(x,h,z);uv.push(x,z);
          colors.push(1,1,1);tints.push(c.r,c.g,c.b);
          const k=j*n+i,m=j*n+(i+1)%n;
          if(j<104)tris.push(k,m,n+k,m,n+m,n+k);
        }
      }
      const g=geo(p,tris,uv,colors),end=geo(cut,tris);
      const {position,normal,color:rgb}=g.attributes;
      const smoothNormals=normal.array.slice(),finalNormals=end.attributes.normal.array;
      end.dispose();
      const floor=mesh(group,g,ground,0,0,0,false);
      floor.receiveShadow=true;
      let prior=0;
      return t=>{
        const s=smooth(t/(penetrator ? .51 : .26));
        const shade=.46*Math.sqrt(strength)*smooth((t-.11)/.72)*(1-smooth((t-2)/4.8));
        cloudShadow.value.set(Math.max(0,t)*1.51,-Math.max(0,t)*.61,shade);
        if(s===prior)return;
        prior=s;
        sootUniform.value=s;
        for(let i=0;i<68*n*3;i++) {
          position.array[i]=p[i]+(cut[i]-p[i])*s;
          normal.array[i]=smoothNormals[i]+(finalNormals[i]-smoothNormals[i])*s;
          rgb.array[i]=1+(tints[i]-1)*s;
        }
        position.needsUpdate=rgb.needsUpdate=normal.needsUpdate=true;
      };
    }
    const updateGround=terrain();
    const dark=surface(0x35373a),steel=surface(0x89929a,{specular:0x373c43,shininess:42});
    const bright=surface(0xe6dfcb),red=surface(0xc84627),yellow=surface(0xdf9518);
    const feet=surface(0x918575),black=surface(0x212326);
    // Repeated engineering reference markers and silent perimeter instrumentation.
    const field=obj(group);
    for(let i=0;i<28;i++) {
      const a=i*TAU/28,d=15+rand()*3,x=Math.sin(a)*d,z=-Math.cos(a)*d;
      if(z>7&&Math.abs(x)<6)continue;
      const marker=obj(field,x,0,z);
      marker.rotation.y=-a;
      box(marker,feet,0,.07,0,.45,.15,.36);
      box(marker,dark,0,.58,0,.065,1,.06);
      for(let k=0;k<4;k++)box(marker,k%2?red:bright,0,.67+k*.15,.01,.14,.151,.076);
    }
    for(let i=0;i<10;i++) {
      const a=TAU*i/10+.18,d=29+rand()*7;
      const tower=obj(field,Math.sin(a)*d,0,-Math.cos(a)*d);
      tower.rotation.y=-a;
      const height=2.7+rand()*2.8;
      // Deep footings intersect the undulating ground from every camera angle.
      box(tower,feet,0,-.085,0,1.71,.68,1.71);
      for(let k=0;k<4;k++){
        const u=k*PI/2+PI/4,x=Math.sin(u),z=Math.cos(u);
        const s=vec(x*.82,0,z*.82),e=vec(x*.26,height,z*.26);
        beam(tower,dark,s,e,.06);
        for(let j=0;j<3;j++)beam(tower,dark,s.clone().lerp(e,j/3),vec(z*.82,0,-x*.82).lerp(vec(z*.26,height,-x*.26),(j+1)/3),.035);
      }
      box(tower,dark,0,height,0,1.08,.14,1.08);
      cyl(tower,red,0,height+.48,0,.054,.96);
      box(tower,bright,0,height+.34,0,.42,.38,.39);
      box(tower,black,0,height+.34,.195,.26,.22,.07);
      for(let j=0;j<4;j++) {
        box(tower,feet,2+j*1.84,.17,1+j*.13,1.8,1.27,.43);
        box(tower,dark,2+j*1.84,.73,1.235+j*.13,1.8,.061,.033);
        box(tower,bright,2.72+j*1.84,.72,1.261+j*.13,.105,.174,.036);
      }
    }
    combine(field);
    field.children.forEach(o=>{o.castShadow=false;});
    const temp=new T.Object3D();
    function instance(g,m,count,shadows) {
      const o=new T.InstancedMesh(g,m,count);
      o.frustumCulled=false;
      o.castShadow=shadows;o.receiveShadow=true;
      group.add(o);
      return o;
    }
    const chips = instance(new T.DodecahedronGeometry(1,0),surface(0xffffff,{flatShading:true}),1420,false);
    for(let i=0;i<chips.count;i++) {
      const a=rand()*TAU,d=radius*1.21+rand()**.67*18.4,size=.014+rand()**3*.086;
      const x=Math.sin(a)*d,z=-Math.cos(a)*d;
      const ground=(.1*Math.sin(x*1.7+z*.03)+.045*Math.sin(z*.84+x*.36)+.15*Math.cos(x*.65+z*.52)+.028)*smooth((d-9)/8);
      temp.position.set(x,ground-.005,z);
      temp.rotation.set(rand()*.4,rand()*6,rand()*.6);
      temp.scale.set(size,.55*size,size*(.55+rand()*.6));
      temp.updateMatrix();chips.setMatrixAt(i,temp.matrix);
      chips.setColorAt(i,color(rand()>.33?0x8e7660:0xb99f81).multiplyScalar(.6+rand()*.66));
    }
    // Wood grain and cast concrete are mapped to fractured surfaces before separation.
    const grainMap=canvasMap(128,512,(c,w,h)=>{
      c.fillStyle='#b89161';c.fillRect(0,0,w,h);
      for(let i=0;i<730;i++){
        c.strokeStyle=rand()>.64?'rgba(253,226,186,.13)':'rgba(77,38,15,.11)';
        const x=rand()*w,y=rand()*h;
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+rand()*6,y+55,x-rand()*7,y+150,x,y+rand()*275);c.stroke();
      }
      for(let i=0;i<8;i++){
        c.fillStyle='#57331773';c.beginPath();c.ellipse(w*rand(),h*rand(),rand()*5,rand()*12,0,0,TAU);c.fill();
      }
      c.fillStyle='#4f361e88';c.fillRect(0,0,3,h);c.fillRect(w-3,0,3,h);
      for(const y of [10,h-10])for(const x of [32,80]){
        c.fillStyle='#333';c.beginPath();c.arc(x,y,4,0,TAU);c.fill();
      }
    });
    const lumber=surface(0xffffff,{map:grainMap});
    const siding=surface(0xfff1ce,{map:grainMap});
    const wallMap=canvasMap(768,512,(c,w,h)=>{
      c.fillStyle='#b7b4aa';c.fillRect(0,0,w,h);
      for(let i=0;i<2600;i++){
        c.fillStyle=rand()>.36?'rgba(68,62,53,.037)':'rgba(255,249,232,.055)';
        c.fillRect(rand()*w,rand()*h,rand()*13,rand()*109);
      }
      // Direct grain pass avoids hundreds of thousands of Canvas draw calls.
      const slab=c.getImageData(0,0,w,h);
      for(let i=0;i<160000;i++) {
        const tint=rand()>.5?-1:1, x=rand()*w|0,y=rand()*h|0;
        const amp=tint*(9+rand()*24),size=rand()>.65&&x<w-1?2:1;
        for(let k=0;k<size;k++){
          const j=(y*w+x+k)*4;
          slab.data[j]+=amp;slab.data[j+1]+=amp*.98;slab.data[j+2]+=amp*.92;
        }
      }
      c.putImageData(slab,0,0);
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#2e2b2855');grad.addColorStop(.07,'#c4b79600');grad.addColorStop(.72,'#55351e00');grad.addColorStop(1,'#48362c91');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let j=0;j<3;j++) {
        c.fillStyle='#37303060';c.fillRect(0,j*h/3,w,3);
        for(let i=0;i<6;i++) {
          const x=i*w/6+w/12,y=(j+.5)*h/3;
          c.fillStyle='#e5dfca';c.beginPath();c.arc(x,y+2,6,0,TAU);c.fill();
          c.fillStyle='#413d38';c.beginPath();c.arc(x,y,5,0,TAU);c.fill();
        }
      }
      c.fillStyle='#262924e0';c.font='bold 70px monospace';c.fillText('C–01',w-224,h-43);
      for(let i=0;i<16;i++){
        c.fillStyle=i%2?'#efe7ca':'#242524';c.fillRect(0,i*32,33,32);
      }
      c.fillStyle='#2b2c2ad9';c.fillRect(0,0,w,46);
      c.fillStyle='#e8ae36';
      for(let i=0;i<w;i+=100) {
        c.beginPath();c.moveTo(i,0);c.lineTo(i+48,0);c.lineTo(i+18,46);c.lineTo(i-30,46);c.fill();
      }
    });
    const concrete=surface(0xffffff,{map:wallMap});
    // Every element follows its own ballistic arc, bounce and stable rest pose.
    // Surface vertices are used to compute final clearance for irregular rubble.
    function throwPiece(node,dist,delta,turn,lift,duration,settle=true,lag=0) {
      const p=node.position.clone(),q=node.quaternion.clone(),
            target=new T.Quaternion().setFromEuler(turn);
      let bed=-.013;
      if(settle) {
        const pts=node.geometry.attributes.position, v=new V();
        for(let i=0;i<pts.count;i++) {
          v.fromBufferAttribute(pts,i).multiply(node.scale).applyQuaternion(target);
          bed=Math.max(bed,-v.y);
        }
      }
      const dest=p.clone().add(delta);
      if(settle)dest.y=bed-.009;
      const start=splitAt(dist)+lag;
      const wobble=rand()*1.2-.6;
      pieces.push((time,r)=>{
        const u=r<dist?0:clamp((time-start)/duration);
        const fly=Math.min(1,u*1.38);
        const bounce=u<.725?0:Math.sin((u-.725)/.275*PI);
        node.position.lerpVectors(p,dest,settle?1-(1-u)**1.45:u);
        node.position.y=p.y+(dest.y-p.y)*fly*fly+4*lift*fly*(1-fly)+bounce*lift*.16;
        node.quaternion.copy(q).slerp(target,clamp(fly-.05*bounce));
        node.rotateY(Math.sin(PI*fly)*wobble);
      });
    }
    const panelX=6.35,panelZ=-.9, panelD=Math.hypot(panelX,panelZ);
    const wall=obj(group,panelX,0,panelZ);
    wall.rotation.y=-.54;
    const foundation=obj(wall);
    box(foundation,feet,0,.14,0,3.96,.28,.88);
    box(foundation,dark,0,.26,0,3.7,.08,.47);
    for(const s of [-1,1])for(const x of [-1.6,-.65,.65,1.6])cyl(foundation,steel,x,.302,s*.32,.052,.07);
    combine(foundation);
    const w=3.6,h=2.48,d=.32;
    const sites=Array.from({length:38},(_,i)=>i<29?[rand()*w,rand()*h]:[1.3+rand()*.86,.87+rand()*.9]);
    const splitFaces=[];
    sites.forEach(([cx,cy],i)=>{
      const poly=cell(sites,i,w,h);
      const pts=[],uv=[],idx=[],colors=[];
      function vert([x,y],z,edge) {
        pts.push(x-cx,y-cy,z);
        if(edge) {
          uv.push(.13+rand()*.24,.24+rand()*.37);
          const a=.32+rand()*.53;colors.push(a,a,a);
        } else {uv.push(x/w,y/h);colors.push(1,1,1);}
      }
      for(const sign of [1,-1]) {
        const offset=pts.length/3;
        poly.forEach(v=>vert(v,sign*d/2,false));
        for(let k=2;k<poly.length;k++) {
          if(sign>0)idx.push(offset,offset+k-1,offset+k);
          else idx.push(offset,offset+k,offset+k-1);
        }
      }
      for(let k=0;k<poly.length;k++) {
        const a=poly[k],b=poly[(k+1)%poly.length],off=pts.length/3;
        vert(a,d/2,true);vert(a,-d/2,true);vert(b,-d/2,true);vert(b,d/2,true);
        idx.push(off,off+1,off+2,off,off+2,off+3);
      }
      const block=mesh(wall,geo(pts,idx,uv,colors),concrete,cx-w/2,.295+cy,0);
      const hit=Math.hypot(cx-1.65,cy-1.28);
      const falls=specimen>=6?cy>.4||rand()>.35:hit<(specimen===2 ? .26 : strength*1.52);
      const dist=panelD+(cx-w/2)*.53;
      if(falls) {
        const impulse=.8+strength*3;
        const spread=.82+rand()*.73;
        throwPiece(block,dist,vec(impulse*spread*.62+(cx-1.65)*.6,0,-impulse*(.46+rand())+rand()-.5),
          new T.Euler((rand()>.5?1:-1)*PI/2,0,TAU*rand()),.17+rand()*.78*strength,
          .85+rand()*.83,true,rand()*.11);
      } else {
        splitFaces.push({block,dist,k:(.03+rand()*.15)*strength,tilt:(rand()-.5)*strength*.29});
      }
    });
    concrete.vertexColors=true;
    // Bent reinforcing stubs remain attached to the concrete foundation.
    if(specimen>=6){
      const rods=obj(wall), corrosion=surface(0x553a2a);
      for(let j=0;j<9;j++) {
        const x=-1.38+j*.346, y=.51+.09*Math.sin(j*4.1);
        beam(rods,corrosion,vec(x,.22,0),vec(x,y,0),.028);
        beam(rods,corrosion,vec(x,y,0),vec(x+.12+.091*Math.sin(j),y+.09+.11*Math.cos(j),-.251),.028);
      }
      combine(rods);
      pieces.push((t,r)=>{
        rods.visible=r>=panelD;
        rods.scale.y=.6+.4*smooth((t-splitAt(panelD))/.36);
      });
    }
    const stains=canvasMap(384,256,(ctx,w,h)=>{
      for(let i=0;i<45;i++) {
        const a=rand()*TAU,r=rand()**.58;
        const x=w*(.42+.32*r*Math.cos(a)),y=h*(.5+.4*r*Math.sin(a));
        const g=ctx.createRadialGradient(x,y,0,x,y,6+rand()*7);
        g.addColorStop(0,'#211c18');g.addColorStop(.32,'#463d35f3');g.addColorStop(1,'#5a555100');
        ctx.fillStyle=g;ctx.fillRect(x-15,y-15,30,30);
        ctx.strokeStyle='#423d35aa';ctx.beginPath();ctx.moveTo(x,y);
        for(let k=1;k<6;k++)ctx.lineTo(x+Math.cos(a)*k*7+rand()*8,y+Math.sin(a)*k*6+rand()*8);
        ctx.stroke();
      }
    });
    const sootLevel={value:0};
    concrete.onBeforeCompile=shader=>{
      shader.uniforms.pits={value:stains};
      shader.uniforms.coverage=sootLevel;
      shader.fragmentShader='uniform sampler2D pits; uniform float coverage;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec4 craters=texture2D(pits,vUv);
        float darken=1.-smoothstep(.03,.51,distance(vUv,vec2(.46,.5)));
        diffuseColor.rgb*=1.-coverage*(.33*darken+.74*craters.a);
      `);
    };
    pieces.push((time,r)=>{
      splitFaces.forEach(({block,dist,k,tilt})=>{
        const s=r<dist?0:smooth((time-splitAt(dist))/.26);
        block.position.z=-k*s;block.rotation.x=tilt*s;
      });
      sootLevel.value=r>=panelD?(specimen===1 ? .67 : 1):0;
    });
    // Static scuffed bases stay put when the light timber trestle shears away.
    const timber=obj(group,-5.95,0,-.85);timber.rotation.y=.42;
    const base=obj(timber);
    const woodPieces=[];
    function board(a,b,w=.13,d=.13,mat=lumber){
      woodPieces.push(beam(timber,mat,a,b,w,d));
    }
    for(const x of [-1.34,1.34])for(const z of [-.88,.88]){
      box(base,feet,x,.12,z,.45,.24,.48);
      box(base,dark,x,.295,z,.226,.21,.205);
      board(vec(x,.34,z),vec(x,2.94,z),.156,.156);
      board(vec(x,1.97,z),vec(x*.45,2.75,z),.098,.105);
    }
    combine(base);
    for(const z of [-.88,.88]) {
      board(vec(-1.52,2.79,z),vec(1.52,2.79,z),.22,.16);
      board(vec(-1.41,.67,z),vec(1.41,.67,z),.145,.083);
    }
    for(const x of [-1.34,1.34]){
      board(vec(x,.45,-.88),vec(x,2.65,.88),.116,.104);
      board(vec(x,.45,.88),vec(x,2.65,-.88),.116,.104);
      board(vec(x,2.785,-1.1),vec(x,2.785,1.1),.133,.127);
    }
    for(let i=0;i<9;i++)board(vec(-1.54,2.987,-1+i*.25),vec(1.54,2.987,-1+i*.25),.102,.241,i%2?siding:lumber);
    for(let i=0;i<7;i++)board(vec(-1.3,.88+i*.26,-.94),vec(1.3,.88+i*.26,-.94),.222,.073,i%3?siding:lumber);
    for(let i=0;i<5;i++)board(vec(-1.34,.92+i*.32,.981),vec(-.54,.92+i*.32,.981),.289,.072,siding);
    const witness=canvasMap(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#e3d5bc';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#282826';
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0)ctx.fillRect(i*64,j*64,64,64);
      ctx.fillStyle='#ca4723';ctx.fillRect(122,0,12,256);ctx.fillRect(0,122,256,12);
    });
    woodPieces.push(box(timber,surface(0xffffff,{map:witness}),.54,1.82,-.845,1.13,1.13,.044));
    woodPieces.forEach(o=>{
      const d=6.02-o.position.x*.68;
      if(specimen===2 || (small&&rand()>.13))return;
      const force=.6+strength*3.65,lift=(.22+.94*rand())*force*.35;
      const dir=rand()*2-1;
      throwPiece(o,d,vec(-force*(.37+rand())+rand()-.5,0,dir*(1.52+1.2*strength)),
        new T.Euler(PI/2,TAU*rand(),(rand()>.5?1:-1)*PI/2,'YXZ'),
        lift,.89+rand()*.79,true,rand()*.14);
    });
    // A hinged instrument pole with a vented sensor head and a pivoting flag.
    const mast=obj(group,sensor.x,0,sensor.z);
    const pad=obj(mast);
    box(pad,feet,0,.13,0,.78,.26,.82);
    box(pad,dark,0,.286,0,.52,.09,.53);
    for(const x of [-.2,.2])for(const z of [-.2,.2])cyl(pad,steel,x,.35,z,.042,.09);
    cyl(pad,steel,0,.435,0,.121,.235);
    combine(pad);
    const hinge=obj(mast,0,.5,0),arm=obj(hinge);
    for(let j=0;j<8;j++)cyl(arm,j%2?bright:red,0,.124+j*.228,0,.074,.232);
    for(const y of [.04,.39,1.81])cyl(arm,dark,0,y,0,.084,.095);
    cyl(arm,dark,0,1.93,0,.13,.26);
    box(arm,steel,0,2.052,0,.55,.35,.275);
    box(arm,dark,0,2.052,.143,.51,.27,.043);
    for(let i=0;i<4;i++)box(arm,bright,-.15+i*.103,2.05,.17,.03,.13,.025);
    box(arm,bright,0,2.246,0,.62,.061,.36);
    cyl(arm,dark,.16,2.535,0,.021,.55);
    cyl(arm,red,.16,2.772,0,.044,.128);
    cyl(arm,steel,-.39,2.08,0,.091,.26).rotation.z=PI/2;
    cyl(arm,dark,-.535,2.08,0,.13,.04).rotation.z=PI/2;
    box(arm,dark,.07,.681,0,.29,.34,.257);
    box(arm,yellow,.07,.681,.14,.21,.23,.03);
    combine(arm);
    // The status lamp travels with the sensor and changes at the pressure front.
    const indicator=new T.MeshBasicMaterial({color:color(0x76debb)});
    const lamp=cyl(arm,indicator,.16,2.85,0,.05,.052);
    lamp.castShadow=lamp.receiveShadow=false;
    const inactive=color(0x76debb),loaded=color(0xff853e);
    const sensorAt=splitAt(sensorRadius);
    pieces.push((t,r)=>{
      const elapsed=Math.max(0,t-sensorAt);
      indicator.color.copy(r>=sensorRadius?loaded:inactive);
      const kick= smooth(elapsed/.27), bend=(.124+strength*1.26)*kick;
      const motion=Math.sin(elapsed*22)*Math.exp(-elapsed*3.6)*(.1+strength*.24);
      hinge.rotation.z=r<sensorRadius?0:-bend-motion;
      hinge.rotation.x=r<sensorRadius?0:bend*.27;
      sensor.set(0,2.052,0).applyQuaternion(hinge.quaternion).add(hinge.position).add(mast.position);
    });
    // Lumps of soil and chipped mortar, with seeded spin and individual bounce.
    const bits=instance(new T.DodecahedronGeometry(1,0),surface(0xffffff,{flatShading:true}),210,true);
    const flights=[];
    for(let i=0;i<bits.count;i++) {
      const rock=i<153;
      const dir=specimen===2?PI/2+(rand()-.5)*1.05:rand()*TAU;
      const fly=.35+rand()*1.55, start=rock?rand()*.128:splitAt(panelD)+rand()*.22;
      const r0=rock?radius*(.56+.44*rand()):0;
      const size=(.018+rand()**2*.143)*(rock ? .45+strength : .32+strength*.48);
      const path=(rock?radius*.87+.52:1.58)*(.61+rand()*(specimen===2?2.9:1.79));
      const x0=rock?r0*Math.sin(dir):panelX-1.32+rand()*2.3;
      const z0=rock?r0*Math.cos(dir):panelZ+.11;
      const y0=rock ? .04 : .64+rand()*1.88;
      const arc=rock?(.47+rand())*(penetrator?3.55:.56+strength):.55*rand();
      flights.push({fly,start,size,path,x0,y0,z0,arc,dx:Math.sin(dir),dz:Math.cos(dir)});
      bits.setColorAt(i,color(rock?0x785339:0xaaa08d).multiplyScalar(.46+rand()*.72));
    }
    function debris(t) {
      bits.visible=t>=0;
      if(t<0)return;
      flights.forEach(({fly,start,size,path,x0,y0,z0,arc,dx,dz},i)=>{
        const u=clamp((t-start)/fly), v=Math.min(1,u*1.24);
        const distance=path*(1-(1-u)**1.4);
        const bounce=u<.807?0:.094*Math.sin((u-.807)/.193*PI);
        temp.position.set(x0+dx*distance,.36*size+y0*(1-v*v)+(4*v*(1-v)+bounce)*arc,z0+dz*distance);
        temp.rotation.set(i+v*7.3,v*6.9,i*.77);
        if(t<start)temp.scale.setScalar(.00001);else temp.scale.set(size*.91,size*.69,size*1.18);
        temp.updateMatrix();bits.setMatrixAt(i,temp.matrix);
      });
      bits.instanceMatrix.needsUpdate=true;
    }
    let lastT=NaN,lastR=NaN;
    function update(t,r) {
      if(t===lastT&&r===lastR)return;
      lastT=t;lastR=r;
      updateGround(t);
      for(const change of pieces)change(t,r);
      debris(t);
    }
    update(-1,0);
    function dispose(){
      const geometries=new Set(),materials=new Set(),maps=new Set([dye,stains]);
      group.traverse(o=>{
        if(o.geometry)geometries.add(o.geometry);
        if(o.material)materials.add(o.material);
        if(o.isInstancedMesh)o.dispose?.();
      });
      scene.remove(group);scene.fog=oldFog;scene.background=oldBackground;
      materials.forEach(m=>{if(m.map)maps.add(m.map);m.dispose();});
      geometries.forEach(g=>g.dispose());
      maps.forEach(m=>m.dispose());
      shadow.map?.dispose();
    }
    return {update,dispose,sensor,sensorRadius,craterRadius:radius,craterDepth:depth};
  };
})(window.THREE);
