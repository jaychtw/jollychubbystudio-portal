/* Vienna Stampede. Road, verge, crops and shadows share a scrolling world coordinate
   and the same lateral deformation. Mag stays near the origin at all distances. */
(function () {
'use strict';
const T=THREE, {sin,cos,abs,PI,pow,sqrt,min,max,round}=Math,TAU=2*PI;
const sat=x=>max(0,min(1,x)),lerp=(a,b,u)=>a+(b-a)*u;
const ease=x=>{x=sat(x);return x*x*(3-2*x)};
const C=hex=>new T.Color(hex), V=(x,y,z)=>new T.Vector3(x,y,z);
const plain=0xffffff;
class Batch{
  constructor(){this.p=[];this.c=[];this.uv=[];this.ix=[]}
  vertex(x,y,z,col,u=0,v=0){
    this.p.push(x,y,z);this.c.push(col.r,col.g,col.b);this.uv.push(u,v);
  }
  tri(a,b,c,col,lum=1){
    const n=this.p.length/3;
    this.vertex(...a,col);this.vertex(...b,col);this.vertex(...c,col.clone().multiplyScalar(lum));
    this.ix.push(n,n+1,n+2);
  }
  quad(a,b,c,d,col,top=col,u=0,v=0,s=1,t=1){
    const n=this.p.length/3;
    this.vertex(...a,col,u,v);this.vertex(...b,col,s,v);this.vertex(...c,top,s,t);this.vertex(...d,top,u,t);
    this.ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  card(tile,x,y,z,w,h,angle,lum=1,tilt=0,tint=plain){
    const u=(tile%4)/4+.0017,v=1-(1+Math.floor(tile/4))/4+.0017,dx=w*.5*cos(angle),dz=w*.5*sin(angle);
    const top=C(tint).multiplyScalar(lum),low=top.clone().multiplyScalar(tile<4?.6:.46);
    this.quad([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx+tilt,y+h,z+dz],[x-dx+tilt,y+h,z-dz],low,top,u,v,u+.2466,v+.2466);
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,ar,n] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(ar,n));
    g.setIndex(this.ix);return g;
  }
}
window.makeTrack=function makeTrack(scene,camera,season,textures,low){
  const S=Number(season),spring=S===0,summer=S===1,fall=S===2,winter=S===3;
  let seed=123431+S*47807;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const r=(a,b)=>lerp(a,b,random()),flip=()=>random()<.5?1:-1;
  const group=new T.Group();group.name='Vienna • Hungarian plain';scene.add(group);
  const own=new Set();
  const keep=o=>(own.add(o),o);
  const mesh=(parent,geo,mat,order=0)=>{const o=new T.Mesh(keep(geo),keep(mat));o.renderOrder=order;o.frustumCulled=false;parent.add(o);return o};
  const prior={fog:scene.fog,background:scene.background,fov:camera.fov,near:camera.near,far:camera.far};
  const oldcam=camera.position.clone(),oldturn=camera.quaternion.clone();
  const haze=[0x95a569,0xe4bd6a,0xd49851,0xdeebff][S];
  scene.background=C(haze);
  scene.fog=new T.Fog(haze,7,70);
  const key=new T.DirectionalLight([0xffefca,0xffebba,0xffcd88,0xffefdb][S],[2.18,2.44,2.36,1.82][S]);
  const skyAmbient=new T.HemisphereLight(winter?0xf3f9ff:0xfffaff,[0xa09869,0xc2926a,0xb37352,0xc0d5ee][S],winter?1.71:1.42);
  const rim=new T.DirectionalLight(winter?0xc5dfff:0xffdd98,fall?1.85:.97);
  key.position.set(5.4,fall?5:7.4,3.2);rim.position.set(-1.6,2.8,-5.0);
  group.add(key,skyAmbient,rim);
  // Sky plate is placed in projection space and kept aligned to the vanishing point.
  const skyUniform={
    vista:{value:textures['hill'+S]},origin:{value:new T.Vector2()},span:{value:new T.Vector2()},
    base:{value:(spring||fall)?.766:.709}
  };
  const sky=mesh(group,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:skyUniform,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 co;
      void main(){co=uv;gl_Position=vec4(position.xy,0.999,1.0);}`,
    fragmentShader:`varying vec2 co;uniform sampler2D vista;uniform vec2 origin;uniform vec2 span;uniform float base;
      void main(){
        vec2 t=(co-origin)/span+vec2(.5,1.-base);
        gl_FragColor=texture2D(vista,t);
        #include <colorspace_fragment>
      }`
  }),-1000);
  const L=72; // metres per module
  const scrolled=new T.Group();group.add(scrolled);
  const travel={value:0},castOffset={value:new T.Vector2()},castAxis={value:new T.Vector2()},wind={value:0};
  function bend(mat,order){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.magDistance=travel;
      shader.uniforms.breeze=wind;
      if(order===-22)shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        diffuseColor.rgb/=mix(.37,1.,diffuseColor.a);`);
      if(order===-30||order===-40){
        // Project the torso and head onto the road under the sun. Mag supplies
        // the moving, tight hoof shadows separately.
        shader.uniforms.castOffset=castOffset;
        shader.uniforms.castAxis=castAxis;
        const varying='varying vec3 trackP; varying vec2 runner;\n';
        shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          trackP=position;runner=(modelMatrix*vec4(position,1.)).xz;`);
        shader.fragmentShader=varying+'uniform vec2 castOffset; uniform vec2 castAxis;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec3 p=trackP;
          float g=sin(p.z*7.1+p.x*4.)+sin(p.x*3.6-p.z*2.4);
          float groove=sin(492.*p.x+328.*p.z+2.*g+1.3*sin(p.y*19.))+sin(128.*p.z-p.x*173.+p.y*6.);
          float dapple=sin(p.z*1.48353+p.x*1.4)*sin(.69813*p.z-p.x*2.7);
          diffuseColor.rgb*=1.+dapple*.065;
          ${order===-40?'diffuseColor.rgb*=1.+.035*g;':`if(p.y>.14){
            float wood=sin(p.y*365.0+g+p.z*4.+sin(p.z*8.3)*1.8);
            diffuseColor.rgb*=1.+.072*groove+.071*wood+.037*g;
          }`}
          vec2 toPig=runner+castOffset;
          vec2 q=vec2(dot(toPig,castAxis),dot(toPig,vec2(castAxis.y,-castAxis.x)));
          float core=length(q/vec2(.365,.679));
          float head=length((q-vec2(.035,.55))/vec2(.247,.35));
          float umbra=1.-smoothstep(.85,1.16,min(core,head)+.012*groove);
          diffuseColor.rgb*=mix(vec3(1.),${winter?'vec3(.42,.51,.71)':'vec3(.31,.33,.395)'},umbra);
        `);
      }
      shader.vertexShader='uniform float magDistance; uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float ahead = -(modelMatrix*vec4(transformed,1.)).z;
        float dist=magDistance+ahead;
        float deflect=2.19*(sin(.095*dist)-sin(.095*magDistance))+.68*(sin(.193*dist+1.1)-sin(.193*magDistance+1.1));
        transformed.x+=smoothstep(1.,23.,ahead)*deflect;
        ${order===-22?`transformed.y *= 1.0-smoothstep(42.,62.,ahead);
          transformed.x+=.031*max(0.,transformed.y)*sin(position.z*2.18+position.x*1.86+breeze*1.8);`:''}`);
    };
    mat.customProgramCacheKey=()=> 'mag-road-'+S+'-'+order;
    return mat;
  }
  function lateral(ahead,distance){
    const f=s=>2.19*sin(.095*s)+.68*sin(.193*s+1.1);
    return (f(distance+ahead)-f(distance))*ease((ahead-1)/22);
  }
  const ranges=[];
  const module=(batch,opts={},order=0)=>{
    if(!batch.ix.length)return;
    // Bin triangles by metre once. Both loop instances share the same GPU
    // buffers and take independent visible ranges as the road passes Mag.
    const bins=Array.from({length:L},()=>[]),offsets=[0];
    for(let i=0;i<batch.ix.length;i+=3){
      const j=min(L-1,max(0,Math.floor(-batch.p[batch.ix[i]*3+2])));
      bins[j].push(batch.ix[i],batch.ix[i+1],batch.ix[i+2]);
    }
    batch.ix=[];
    for(const bin of bins){
      batch.ix.push(...bin);offsets.push(batch.ix.length);
    }
    const mat=bend(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...opts}),order);
    const g=batch.geometry(),copy=new T.BufferGeometry().setIndex(g.index);
    for(const key in g.attributes)copy.setAttribute(key,g.attributes[key]);
    const a=mesh(scrolled,g,mat,order),b=mesh(scrolled,copy,mat,order);
    b.position.z=-L;
    const limit=order===1?32:order===-23?35:order===-40?73:65;
    for(const obj of [a,b])ranges.push({obj,limit,offsets});
  };
  const dirt=textures[winter?'trackSnow':'trackDirt'],flora=textures.trackPlants;
  dirt.wrapT=T.RepeatWrapping;dirt.anisotropy=low?2:8;dirt.needsUpdate=true;
  flora.anisotropy=low?1:2;
  const strip=new Batch(),stems=new Batch(),field=new Batch(),solid=new Batch(),shadow=new Batch(),foliage=new Batch();
  // Trees are rigid vertical cards. Only their roots follow the road bend.
  // Keep both sides at the same view depth so the crown keeps its proportions.
  // Fade in through haze instead of stretching the trunk up from the ground.
  const trees=[];
  function tree(tile,x,y,z,width,height,angle,lum=1,tilt=0){
    const first=foliage.p.length/3;
    // Use the sampled angle to vary the width of the canopy, never its orientation.
    foliage.card(tile,0,0,0,width*(.93+.07*cos(angle)),height,0,lum,tilt);
    trees.push({first,x,y,z,depth:0});
  }
  function grove(){
    // A quad clipped to the four viewport edges has at most eight vertices.
    const geometry=new T.BufferGeometry();
    function attribute(name,stride){
      const a=new T.BufferAttribute(new Float32Array(trees.length*8*stride),stride).setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(name,a);return a;
    }
    const vertices=attribute('position',3),uv=attribute('uv',2),color=attribute('color',4);
    const indices=new T.BufferAttribute(new Uint16Array(trees.length*18),1).setUsage(T.DynamicDrawUsage);
    geometry.setIndex(indices);
    const material=new T.MeshBasicMaterial({map:flora,vertexColors:true,side:T.DoubleSide,
      transparent:true,forceSinglePass:true,depthWrite:false,alphaTest:.006});
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.rgb/=mix(.37,1.,diffuseColor.a);
        diffuseColor.a=smoothstep(.10,.93,diffuseColor.a);`).replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          float faded=smoothstep(fogNear,fogFar,vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,faded*.43);
        #endif`);
    };
    material.customProgramCacheKey=()=> 'mag-upright-grove';
    const obj=mesh(group,geometry,material,-21);
    obj.name='Vienna • seasonal groves';
    // Clip in the plane of the card, keeping UVs in step with the silhouette.
    // This prevents a large crown losing entire triangles at the frame corners.
    const view=new T.Matrix4(),frustum=new T.Frustum();
    const polygon=()=>Array.from({length:8},()=>({p:V(),u:0,v:0}));
    const a=polygon(),b=polygon();
    function clip(src,dst,len,plane){
      let n=0,last=src[len-1],d=plane.distanceToPoint(last.p)-.0001;
      for(let j=0;j<len;j++){
        const cur=src[j],e=plane.distanceToPoint(cur.p)-.0001;
        if((e<0)!==(d<0)){
          const t=d/(d-e),q=dst[n++];
          q.p.lerpVectors(last.p,cur.p,t);
          q.u=lerp(last.u,cur.u,t);q.v=lerp(last.v,cur.v,t);
        }
        if(e>=0){
          const q=dst[n++];q.p.copy(cur.p);q.u=cur.u;q.v=cur.v;
        }
        last=cur;d=e;
      }
      return n;
    }
    return (distance,yaw)=>{
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const dx=cos(yaw),dz=-sin(yaw),cam=camera.position;
      for(const tree of trees){
        // Each tree wraps once per module outside the visible interval [-7,65).
        const ahead=(((-tree.z-distance)%L+L)%L)-7;
        tree.ahead=ahead;
        tree.root=tree.x+lateral(ahead,distance);
        tree.depth=(ahead+cam.z)*dx+(tree.root-cam.x)*dz;
      }
      // All cards share the same orientation, so sort the entire quads back to front.
      trees.sort((a,b)=>b.depth-a.depth);
      let n=0,base=0;
      for(const {first,root,y,ahead,depth} of trees){
        const alpha=ease((65-ahead)/28)*ease((ahead+7)/5);
        if(depth<camera.near||alpha<=0)continue;
        for(let j=0;j<4;j++){
          const k=first+j,side=foliage.p[k*3],q=a[j];
          q.p.set(root+dx*side,y+foliage.p[k*3+1],-ahead+dz*side);
          q.u=foliage.uv[k*2];q.v=foliage.uv[k*2+1];
        }
        let len=4;
        for(let j=0;j<4&&len;j++)len=clip(j%2?b:a,j%2?a:b,len,frustum.planes[j]);
        if(len<3)continue;
        for(let j=0;j<len;j++){
          const {p,u,v}=a[j],i=base+j;
          const light=lerp(foliage.c[first*3],foliage.c[first*3+6],(p.y-y)/foliage.p[first*3+7]);
          vertices.setXYZ(i,p.x,p.y,p.z);
          uv.setXY(i,u,v);color.setXYZW(i,light,light,light,alpha);
          if(j>=2){indices.setX(n++,base);indices.setX(n++,i-1);indices.setX(n++,i)}
        }
        base+=len;
      }
      obj.visible=n>0;geometry.setDrawRange(0,n);
      uv.needsUpdate=vertices.needsUpdate=color.needsUpdate=indices.needsUpdate=true;
    };
  }
  // Contact and cast shadows. Shared softly feathered black footprint.
  const canvas=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
  const stamp=canvas(96,96),sg=stamp.getContext('2d'),gradient=sg.createRadialGradient(48,48,0,48,48,47);
  for(const [n,a] of [[0,1],[.38,.88],[.72,.38],[1,0]])gradient.addColorStop(n,'rgba(255,255,255,'+a+')');
  sg.fillStyle=gradient;sg.fillRect(0,0,96,96);
  const sm=keep(new T.CanvasTexture(stamp)),shade=C(winter?0x445b85:0x251e19);
  function shadowAt(x,z,w,length,strength=1,angle=0,y=.003){
    const l=cos(angle)*w,s=sin(angle)*w,m=cos(angle)*length,t=sin(angle)*length;
    const col=shade.clone().lerp(C(0x595143),1-strength);
    shadow.quad([x-l+t,y,z-s-m],[x+l+t,y,z+s-m],[x+l-t,y,z+s+m],[x-l-t,y,z-s+m],col);
  }
  // Raised verges. The central lane stays level to maintain hoof contact.
  function groundAt(x,along){
    const a=abs(x),k=ease((a-1.52)/.83),d=TAU*along/L;
    return k*((winter?.126:.038)+(.048+.082*ease((a-2.5)/5))*sin(6*d+x*.72)+.016*sin(12*d+x*2.2))
      +ease((a-3)/12)*(.49+.21*sin(2*d-.3*x)+.31*sin(x*.58+d*3))-.008;
  }
  const cols=[-49,-28,-17,-13,-10,-7,-5.4,-4.2,-3.6,-3.1,-2.8,-2.5,-2.2,-2,-1.83,-1.65,-1.5,-1.2,-.8,-.4,0];
  cols.push(...cols.slice(0,-1).reverse().map(x=>-x));
  const tint=[0xfffdf4,0xfff5db,0xffdfb4,plain][S],pasture=[0xd6ecbd,0xffe598,0xf2b47e,plain][S];
  // A coarse backing below the road keeps the lane opaque even on software
  // OpenGL implementations that drop individual clipped edge triangles.
  for(const backing of [false,true]){
   const row=backing?[-3.2,-2.1,-.94,0,.94,2.1,3.2]:cols;
   const step=backing?1.5:.5;
   for(let i=0;i<=L/step;i++)for(let j=0;j<row.length;j++){
    const x=row[j],a=abs(x),along=i*step,d=along*TAU/L,k=ease((a-1.4)/1.8);
    const shade=.963+.018*sin(4*d+x*2)+.04*cos(x*3-6*d)+.017*cos(d*17+x*1.2)+k*.08*sin(6*d-2*x);
    let u=x/6.4+.5+.011*sin(d*6)+.007*sin(3*d+1);
    if(a>2.97)u=x<0?.052+.046*sin(3*x+d*4):.948+.046*sin(3*x+d*4);
    const tone=C(tint).lerp(C(pasture),k).multiplyScalar(shade*((winter?.98:1.018+.24*(1-k))*(1-(winter?.11:.37)*Math.exp(-(((a-2.19)/.56)**2)))));
    strip.vertex(x,groundAt(x,along)-(backing?.005+.04*k:0),-along,tone,u,along/L*6+.021*sin(x*2+4*d));
    const n=strip.p.length/3-1,pre=n-row.length;
    if(i&&j)strip.ix.push(pre-1,pre,n,n, n-1,pre-1);
   }
  }
  module(strip,{map:dirt},-40);
  function rock(x,s,w,h,col){
    const z=-s,y=groundAt(x,s),a=r(0,TAU),q=[x+w*.22,y+h,z+w*.06];
    const b=[];for(let j=0;j<5;j++)b.push([x+cos(a+TAU*j/5)*w,y-.003,z+sin(a+TAU*j/5)*w*.77]);
    for(let j=0;j<5;j++)solid.tri(b[j],q,b[(j+1)%5],col.clone().multiplyScalar(.71+.42*cos(a+TAU*j/5+.58)),1.43);
  }
  for(let i=0;i<(winter?150:low?690:1330);i++){
    const x=flip()*r(.02,2.11),s=r(0,L),w=r(.005,.044)*(.71+pow(abs(x)*.47,3)*1.6),k=r(.63,1.31);
    rock(x,s,w,w*r(.35,.98),C(winter?0xdce9f6:random()<.62?0xbb9268:0x987f69).multiplyScalar(k));
    if(w>.014)shadowAt(x-w*.44,-s-w*.26,w*1.92,w*1.35,.7,.26,groundAt(x,s)+.0014);
  }
  function post(x,y,z,w,h,col,tilt=0){
    const b=[],t=[],r0=r(-.2,.2);
    for(let j=0;j<5;j++){
      const a=j*TAU/5+r0,xx=x+w*cos(a),zz=z+w*sin(a);
      b.push([xx,y,zz]);t.push([xx+tilt,y+h+r(-.01,.011),zz]);
    }
    for(let j=0;j<5;j++){
      const l=(j+1)%5,k=.72+.45*cos(j*TAU/5+r0+.18);
      solid.quad(b[j],b[l],t[l],t[j],col.clone().multiplyScalar(.52*k),col.clone().multiplyScalar(1.31*k));
      solid.tri(t[j],t[l],[x+tilt,y+h+.01,z],winter?C(0xf0f5fe):C(0xc6a276));
      const u=b[j],v=b[l],k0=r(.14,.77);
      solid.tri([lerp(u[0],v[0],k0)+w*.026*cos(j*TAU/5),y+.018,lerp(u[2],v[2],k0)+w*.026*sin(j*TAU/5)],
       [lerp(u[0],v[0],k0-.1)+tilt,y+h*.94,lerp(u[2],v[2],k0-.1)],t[j],col.clone().multiplyScalar(k*.54));
    }
  }
  for(const sign of [-1,1]){
    const spacing=fall?3:3.6,n=round(L/spacing),x=sign*(fall?2.62:2.45);
    for(let j=0;j<n;j++){
      const s=(j+.23)*spacing,z=-s,y=groundAt(x,s)-.07,w=r(.056,.08),h=r(.94,1.11);
      post(x,y,z,w,h,C(winter?0x665244:0x8c6647).multiplyScalar(r(.75,1.31)),r(-.056,.056));
      shadowAt(x-.33,z-.21,.71,.097,1,.5,y+.078);
      shadowAt(x,z,.23,.195,1,0,y+.076);
      for(let l=0;l<3;l++){
        const h=.24+l*.247,half=fall?.042:.005,wood=C(fall?0x865c3f:0x55483e);
        for(let p=0;p<3;p++){
          const ta=p/3,tb=(p+1)/3;
          const edge=(t,up)=>[x-sign*w*.59,groundAt(x,s+t*spacing)+h+up-(fall?0:sin(PI*t)*.061),z-t*spacing];
          solid.quad(edge(ta,-half),edge(tb,-half),edge(tb,half),edge(ta,half),wood,wood.clone().multiplyScalar(1.58));
          if(fall)solid.quad(edge(ta,half),edge(tb,half),[x,edge(tb,half)[1],z-tb*spacing],[x,edge(ta,half)[1],z-ta*spacing],C(0xcfa272));
        }
      }
    }
    if(!winter)for(let i=0;i<(low?3100:7300);i++){
      const s=r(0,L),x=sign*(1.47+.85*sqrt(random())),y=groundAt(x,s)-.012;
      let h=r(.077,.293)*ease((abs(x)-1.38)/.681),w=r(.0017,.0078);
      const col=C(fall?0xb68029:summer?0xc9af56:0x809729).multiplyScalar(r(.66,1.66));
      stems.tri([x-w,y,-s],[x+w,y,-s+.006],[x+h*r(-.47,.47),y+h,-s+r(-.05,.07)],col.clone().multiplyScalar(.49),3.17);
    }
    const step=low?.41:.238;
    if(!winter)for(let s=0;s<L;s+=step){
      let x=sign*r(1.89,2.51),y=groundAt(x,s);
      let i=fall?9:(random()<.12?10:4);
      let h=r(.157,.478);
      field.card(i,x,y-.086,-s,flip()*r(.19,.44),h,sign*r(-.72,1.33),r(.67,1.18),r(-.071,.071));
      if(spring&&random()<.19)field.card(15,x,y-.052,-s,.423,h*1.21,r(-.91,.91),r(.76,1.16));
      if(fall&&random()<.36)rock(x,s,r(.11,.38),r(.055,.156),C(0x97846a));
      if(summer&&random()<.7)field.card(6,sign*(abs(x)+.5),y-.08,-s,.42,r(.41,.86),r(-1.16,1.06),r(.84,1.32));
    }
    // Registered rows of seasonal crops. Vary the stems, density and depth.
    const rows=low?5:8;
    for(let j=0;j<rows;j++){
      const scale=1+j*.071;
      const width=scale*(summer?1.05:winter?.612:fall?1.124:.89),stride=(summer?.79:.56)*scale;
      for(let s=r(0,.12);s<L;s+=stride*r(.87,1.15)){
        let x=sign*(2.92+j*(.79+j*.046)+r(-.33,.3));
        let h=summer?r(.79,1.24):fall?r(.96,1.53):winter?r(.23,.69):r(.258,.677);
        let tile=spring?(random()<.64?5:10):summer?(sign===1?7:6):fall?8:11;
        if(winter&&random()<.924)continue;
        const angle=sign*(fall?r(1.36,1.71):r(-.23,1.04));
        if(fall){x=sign*(3.64+j*1.72);h=1.069+.179*sin(s*.77)}
        field.card(tile,x,groundAt(x,s)-.105,-s,width*flip()*r(1,1.37),h,angle,r(.74,1.22),r(-.11,.09));
        if(summer&&j===0&&sign===1&&random()<.51)field.card(14,x-.28,groundAt(x,s)-.082,-s,flip()*r(.52,.88),h*r(1.16,1.52),.34,r(.85,1.16));
      }
    }
    // Irregular distant groves retain a view through the middle to the plateau.
    const num=fall?9:winter?4:summer?2:3;
    for(let i=0;i<num;i++){
      const s=(i+r(.08,.96))*L/num,x=sign*(fall?(i%3===0?r(4.8,7.85):r(11,19)):winter?r(6.9,22):r(13,24));
      const y=groundAt(x,s),h=r(3.36,6.641);
      const j=fall?1:winter?(random()<.82?2:3):0;
      tree(j,x,y-.23,-s,flip()*h*r(.92,1.26),h,r(-.74,-.24),r(.76,1.21),r(-.23,.22));
      shadowAt(x-.8,-s-.15,h*.56,h*.31,1,-.16,y+.02);
      if(i%3===2){
        const xx=x+sign*r(1.5,2.7),ss=s-r(-.66,1.76);
        tree(j,xx,groundAt(xx,ss)-.29,-ss,h*.84,h*.74,-.24,r(.62,1.09));
      }
    }
  }
  if(fall)for(let i=0;i<(low?620:1520);i++){
     const x=flip()*pow(random(),.73)*2.02,s=r(0,L),w=r(.015,.06),y=groundAt(x,s)+.008;
     const t=r(0,TAU),a=sin(t)*w,b=cos(t)*w,col=C([0xb74b0d,0xdb8d18,0xffb532,0x9d3d13][i%4]).multiplyScalar(r(.71,1.26));
     solid.quad([x-a,y,-s-b],[x-b*.7,y+.004,-s+a*.7],[x+a,y+.001,-s+b],[x+b*.59,y+.002,-s-a*.59],col,col.clone().multiplyScalar(.62));
  }
  module(solid,{},-30); module(stems,{},-23);
  module(field,{map:flora,alphaTest:.38},-22);
  const updateGrove=grove();
  module(shadow,{map:sm,transparent:true,opacity:.45,depthWrite:false,forceSinglePass:true},1);
  // The launch gate is a one-off landmark, separate from the endless modules.
  const gate=new T.Group();group.add(gate);
  const box=(p,a,b,c,x,y,z,color)=>{
    const m=mesh(p,new T.BoxGeometry(a,b,c),new T.MeshLambertMaterial({color}));m.position.set(x,y,z);return m;
  };
  for(let side of [-1,1]){
    box(gate,.16,2.76,.16,side*1.91,1.33,0,0x88603e);
    box(gate,.21,.13,.22,side*1.91,2.73,0,0xfacb73);
    box(gate,.2,.35,.19,side*1.91,.17,0,0x8a735b);
    box(gate,.2,.12,.19,side*1.91,1.16,0,0xa42721);
    box(gate,.2,.12,.19,side*1.91,1.04,0,0xffecd1);
    box(gate,.2,.12,.19,side*1.91,.92,0,0x336848);
    box(gate,1.05,.084,.082,side*1.61,2.25,0,0x86512f).rotation.z=side*.79;
  }
  box(gate,4.12,.19,.18,0,2.56,0,0x8a562f);
  const flags=new Batch();
  for(let i=0;i<15;i++){
    const x=3.62*(i/14-.5),y=2.43-.17*cos(x*.84);
    flags.tri([x-.129,y,0],[x+.129,y,0],[x,y-.258,0],C([0xca2525,0xfff6dd,0x3b7642][i%3]),.81);
  }
  mesh(gate,flags.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  function pennant(endFlag){
    const pivot=new T.Group();group.add(pivot);
    const cloth=canvas(512,256),tex=keep(new T.CanvasTexture(cloth));tex.colorSpace=T.SRGBColorSpace;
    const pole=box(pivot,.019,1.61,.019,0,.796,0,0x795139);
    const fin=mesh(pivot,new T.SphereGeometry(.037,10,6),new T.MeshBasicMaterial({color:0xf1bb56}));fin.position.y=1.60;
    const fg=new T.PlaneGeometry(1.09,.545,12,1);
    const fabric=mesh(pivot,fg,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,alphaTest:.32,fog:false}));
    fabric.position.set(.545,1.284,0);
    let last='';
    function label(num,lang){
      const text=(lang==='zh-TW'?(endFlag?'終點':'最佳'):(endFlag?'FINISH':'BEST'))+'|'+Math.floor(num);
      if(text===last)return;
      last=text;
      const g=cloth.getContext('2d');
      g.clearRect(0,0,512,256);
      const cl=g.createLinearGradient(0,0,465,220);cl.addColorStop(0,endFlag?'#114270':'#c12022');cl.addColorStop(.48,endFlag?'#206fa1':'#f54229');cl.addColorStop(1,endFlag?'#102f55':'#b3221b');
      g.fillStyle=cl;g.strokeStyle=endFlag?'#ffe189':'#fff2dd';g.lineWidth=9;
      g.beginPath();g.moveTo(7,8);g.lineTo(497,122);g.lineTo(7,246);g.closePath();g.fill();g.stroke();
      g.textBaseline='middle';g.fillStyle='#fffce3';g.font='900 66px Arial, "PingFang TC", "Heiti TC", sans-serif';g.fillText(text.split('|')[0],33,88,181);g.font='900 78px Arial,sans-serif';g.fillText(Math.floor(num)+'m',31,159,217);tex.needsUpdate=true;
    }
    function show(x,z,scale,num,lang,time,reduce){
      pivot.visible=true;pivot.position.set(x,0,z);pivot.scale.setScalar(scale);
      const shift=endFlag?0:ease((-z-6)/14)*.426;
      fabric.position.y=1.284-shift;fin.position.y=1.6-shift;pole.scale.y=(1.6-shift)/1.6;pole.position.y=.796-shift*.5;
      pivot.rotation.y=Math.atan2(camera.position.x-x,camera.position.z-z);
      label(num,lang);
      const attr=fg.attributes.position;
      for(let i=0;i<attr.count;i++){
        const t=(i%13)/12;
        attr.setZ(i,.049*t*sin(t*12-(reduce?0:time*7)));
        attr.setY(i,(i<13?1:-1)*.2725+.032*t*sin(t*9-(reduce?0:time*6)));
      }
      attr.needsUpdate=true;
    }
    return {pivot,show};
  }
  const bestFlag=pennant(false),endFlag=pennant(true);
  let stopAge=0;
  const count=fall?(low?47:112):winter?(low?110:230):spring?59:37;
  const flutter=new T.BufferGeometry(),coords=new Float32Array(count*3),colors=new Float32Array(count*3);
  const flakes=Array.from({length:count},(_,i)=>{
    const col=C((fall?[0xd56121,0xffac26,0x973214]:winter?[0xffffff,0xecfaff]:[0xffffbd,0xffea93])[i%(fall?3:2)]);
    col.toArray(colors,i*3);
    return [r(-5.3,5.3),r(.08,4.6),r(0,19),r(0,6.28),r(.61,1.42)];
  });
  flutter.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
  flutter.setAttribute('color',new T.BufferAttribute(colors,3));
  const drift=new T.Points(keep(flutter),keep(new T.PointsMaterial({vertexColors:true,size:fall?.133:winter?.035:.022,transparent:true,depthWrite:false,opacity:fall?.92:.79,map:sm})));
  drift.frustumCulled=false;group.add(drift);
  function update(distance,speed,time,dt,best,finish,lang,reduce){
    const percent=sat(speed/14),t=reduce?0:time,stopped=finish!=null;
    stopAge=stopped?stopAge+min(dt,.1):0;
    const easeOut=ease(stopAge/.72),aspect=camera.aspect,wide=sat((aspect-.62)/1.09);
    const fov=lerp(56,43,wide)+(reduce?0:percent*2.6),tan=Math.tan(fov*PI/360),ang=lerp(.13,.37,wide)+easeOut*.22+sin(t*.69)*.009*percent;
    const side=lerp(.181,.607,wide)+easeOut*.22+(reduce?0:.015*sin(time*1.12)*percent);
    const radius=lerp(2.84,2.57,wide)+max(0,.62-aspect)*4.21+(reduce?0:.084*percent)+easeOut*(1.-wide)*1.05;
    const y=lerp(.765,.707,wide)+easeOut*.17+(reduce?0:.010*sin(distance*2.48)*percent);
    camera.near=.045;camera.far=168;camera.fov=fov;
    camera.position.set(radius*sin(side),y,radius*cos(side));
    const pitch=-.055+sin(t*1.36)*.004*percent-.096*easeOut;
    camera.rotation.set(pitch,ang,reduce?0:.003*sin(t*1.7)*percent,'YXZ');
    camera.updateProjectionMatrix();
    const vp=.5+Math.tan(ang)/(2*tan*aspect);
    skyUniform.origin.value.set(min(.677,lerp(.5,vp,.642)),.5-Math.tan(pitch)/(2*tan)+.026);
    skyUniform.span.value.set(max(1.38,1.932/aspect),max(.789,.426*aspect));
    updateGrove(distance,ang);
    travel.value=distance;scrolled.position.z=7+(distance%L);
    wind.value=t;
    castOffset.value.set(.247,-.12).multiplyScalar(1.-.44*easeOut);
    const yaw=(aspect<1.16?.47:.39)+.18*easeOut;
    castAxis.value.set(cos(yaw),sin(yaw));
    for(const {obj,limit,offsets} of ranges){
      const z=scrolled.position.z+obj.position.z;
      const start=offsets[max(0,min(L,Math.floor(z-7)))];
      const end=offsets[max(0,min(L,Math.ceil(z+limit)))];
      obj.visible=end>start;
      if(obj.visible)obj.geometry.setDrawRange(start,end-start);
    }
    gate.position.z=distance-6.7;gate.visible=distance<10.6;
    bestFlag.pivot.visible=false;endFlag.pivot.visible=false;
    const remain=best-distance;
    if(best>0&&remain>=-1.24&&remain<53&&(!stopped||remain>4)){
      const factor=ease((53-remain)/7)*max(.86,.124*remain);
      bestFlag.show(-1.785+lateral(remain,distance),-remain,factor,best,lang,t,reduce);
    }
    if(stopped){
      endFlag.show(lerp(.832,.992,wide),0,lerp(.556,.672,wide)*(reduce?1:ease(stopAge/.241)),finish,lang,t,reduce);
      endFlag.pivot.scale.x*=lerp(.73,1.,wide);
    }
    drift.visible=!reduce;
    if(!reduce){
      for(let i=0;i<count;i++){
        const [x,v,z,p,f]=flakes[i],d=(z+distance+f*time*.21)%19;
        coords[i*3]=x+sin(time*1.61+p)*.55;
        coords[i*3+1]=fall||winter?((v-f*time*.422)%4.6+4.6)%4.6:.36+v*.54+sin(p+time*f)*.25;
        coords[i*3+2]=d-17.91;
      }
      flutter.attributes.position.needsUpdate=true;
    }
  }
  function dispose(){
    scene.remove(group);
    for(const res of own)res.dispose();
    own.clear();scene.fog=prior.fog;scene.background=prior.background;
    camera.position.copy(oldcam);camera.quaternion.copy(oldturn);
    camera.fov=prior.fov;camera.near=prior.near;camera.far=prior.far;camera.updateProjectionMatrix();
  }
  update(0,0,0,0,0,null,'en',false);
  return {update,dispose};
};
})();
