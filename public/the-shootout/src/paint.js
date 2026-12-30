// A small spatial index serves the reticle, flying fruit, and conforming decals.
// Paint on the animals lives in their own coordinate systems.
(() => {
'use strict';
const T=THREE, V=T.Vector3, rand=Math.random, TAU=Math.PI*2;
function surfaceIndex(scene){
  const cell=1.7, bins=new Map(), verts=[], key=(i,j,k)=>i+128*(j+64*k);
  function cells(x,y,z,X,Y,Z,fn){
    for(let i=Math.floor(x/cell);i<=X/cell;i++)
      for(let k=Math.floor(z/cell);k<=Z/cell;k++)
        for(let j=Math.floor(y/cell);j<=Y/cell;j++) fn(key(i,j,k));
  }
  const a=new V(),b=new V(),c=new V(),p=new V(), w=new T.Matrix4(),mat=new T.Matrix4();
  const box=new T.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse(m=>{
    if(!m.isMesh||m.userData.clean||!m.visible||m.material.transparent||m.material.isShaderMaterial)return;
    const g=m.geometry, attr=g.attributes.position, idx=g.index?.array;
    for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
      if(m.isInstancedMesh){m.getMatrixAt(i,mat);w.multiplyMatrices(m.matrixWorld,mat)}
      else w.copy(m.matrixWorld);
      const n=idx?idx.length:attr.count;
      for(let t=0;t<n;t+=3){
        a.fromBufferAttribute(attr,idx?idx[t]:t).applyMatrix4(w);
        b.fromBufferAttribute(attr,idx?idx[t+1]:t+1).applyMatrix4(w);
        c.fromBufferAttribute(attr,idx?idx[t+2]:t+2).applyMatrix4(w);
        box.min.copy(a).min(b).min(c); box.max.copy(a).max(b).max(c);
        let {x,y,z}=box.min,{x:X,y:Y,z:Z}=box.max;
        if(x>18||X< -18||y>11||Y<-.04||z>18||Z< -18)continue;
        const id=verts.length;
        verts.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
        cells(Math.max(-18,x),Math.max(-.1,y),Math.max(-18,z),Math.min(18,X),Math.min(11,Y),Math.min(18,Z),k=>{
          if(!bins.has(k)) bins.set(k,[]);
          bins.get(k).push(id);
        });
      }
    }
  });
  const data=new Float32Array(verts), seen=new Uint32Array(data.length/9);
  verts.length=0;
  let pass=0;
  function visit(k,fn){
    const list=bins.get(k);
    if(!list)return;
    for(const id of list){
      if(seen[id/9]===pass)continue;
      seen[id/9]=pass;
      fn(a.fromArray(data,id),b.fromArray(data,id+3),c.fromArray(data,id+6));
    }
  }
  const r=new T.Ray(),dir=new V(),end=new V(),hit=new V(),normal=new V();
  function ray(o,d,len){
    pass++;r.set(o,d);
    let found=false, best=len;
    function test(a,b,c){
      if(!r.intersectTriangle(a,b,c,false,p))return;
      const dist=p.distanceTo(o);
      if(dist>best||dist<.0001)return;
      best=dist;found=true;hit.copy(p);
      T.Triangle.getNormal(a,b,c,normal);
      if(normal.dot(d)>0) normal.negate();
    }
    // Walk small, contiguous boxes along the ray. Visit a triangle only once.
    for(let s=0;s<best;s+=cell){
      dir.copy(o).addScaledVector(d,s);end.copy(o).addScaledVector(d,Math.min(best,s+cell));
      const {x,y,z}=dir,{x:X,y:Y,z:Z}=end;
      cells(Math.min(x,X),Math.min(y,Y),Math.min(z,Z),Math.max(x,X),Math.max(y,Y),Math.max(z,Z),k=>visit(k,test));
    }
    return found?{p:hit.clone(),n:normal.clone(),dist:best}:null;
  }
  function near(p,size,fn){
    pass++;const {x,y,z}=p;
    cells(x-size,y-size,z-size,x+size,y+size,z+size,k=>visit(k,fn));
  }
  return {ray,near};
}
function canvas(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d');
}
function dab(c,x,y,w,h,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
  const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  const n=9+Math.floor(rand()*6),d=TAU/n;
  const spots=[];
  c.beginPath();c.moveTo(.5,0);
  for(let i=0;i<n;i++){
    const a=d*(i+.5),l=.57+rand()*.33,b=d*(.09+rand()*.12);
    c.bezierCurveTo(...polar(a-.21*d,.46),...polar(a-b,l*.83),...polar(a-b,l*.93));
    c.bezierCurveTo(...polar(a-b,l*1.08),...polar(a+b,l*1.08),...polar(a+b,l*.93));
    c.bezierCurveTo(...polar(a+b,l*.83),...polar(a+.2*d,.46),...polar(a+.5*d,.5));
    if(rand()<.68)spots.push([...polar(a+d*.42,.66+rand()*.25),.019+rand()*.045]);
  }
  c.closePath();
  for(const [X,Y,r] of spots){c.moveTo(X+r,Y);c.arc(X,Y,r,0,TAU)}
  c.fillStyle=color;c.fill();
  c.lineJoin='round';c.lineWidth=.028;c.strokeStyle='rgba(86,22,52,0.27)';c.stroke();
  c.save();c.clip();
  const glow=c.createLinearGradient(0,-.7,0,.76);
  glow.addColorStop(0,'#ffffff55');glow.addColorStop(.4,'#ffffff08');glow.addColorStop(1,'#41082d42');
  c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
  c.fillStyle='#fffceabf';
  for(const [X,Y,r] of spots){c.beginPath();c.arc(X-r*.24,Y-r*.32,r*.32,0,TAU);c.fill()}
  for(const [X,Y,r] of [[-.25,-.31,.105],[-.38,-.19,.036],[.27,.31,.055]]){
    c.beginPath();c.ellipse(X,Y,r,.023,-.65,0,TAU);c.fill();
  }
  c.restore();
}
function coat(rig){
  const c=canvas(512,384),map=new T.CanvasTexture(c.canvas),inverse=new T.Matrix4();
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  rig.root.traverse(m=>{
    if(!m.isMesh||m.userData.clean)return;
    const mat=m.material;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.ink={value:map};
      shader.vertexShader='attribute vec3 animalBind; varying vec3 animalPos;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\n animalPos=animalBind;');
      shader.fragmentShader='uniform sampler2D ink; varying vec3 animalPos;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        vec2 coatUV=vec2(0.5+atan(animalPos.x,animalPos.z+0.00001)/6.283185,animalPos.y/2.55);
        vec4 jelly=texture2D(ink,coatUV);
        float keep=smoothstep(0.009,0.04,dot(diffuseColor.rgb,vec3(.333)));
        diffuseColor.rgb=mix(diffuseColor.rgb,jelly.rgb,keep*.89*jelly.a);`);
    };
  });
  function update(){rig.root.updateMatrixWorld(true);inverse.copy(rig.root.matrixWorld).invert()}
  function paint(point,f){
    update();
    const p=point.clone().applyMatrix4(inverse);
    if(p.y>1.03)rig.head.worldToLocal(p.copy(point)).add(new V(0,1.402,-.015));
    else rig.body.worldToLocal(p.copy(point)).y+=.72;
    const x=512*(.5+Math.atan2(p.x,p.z)/TAU),y=384*(1-Math.max(.22,Math.min(1.84,p.y))/2.55);
    const w=47+rand()*28, h=50+rand()*33;
    const ctx=canvas(180,180);
    dab(ctx,90,90,w,h,rand()*TAU,'#'+fruits[f].color.toString(16).padStart(6,'0'));
    for(const off of [-512,0,512])c.drawImage(ctx.canvas,x+off-90,y-90);
    map.needsUpdate=true;
  }
  return {update,paint,reset(){c.clearRect(0,0,512,384);map.needsUpdate=true}};
}
// Clip triangles before baking the decal, even on a floor built from two triangles.
function clip(poly,i,sign,limit){
  if(!poly.length)return poly;
  const out=[];
  let prev=poly[poly.length-1],a=limit-prev[i]*sign;
  for(const cur of poly){
    const b=limit-cur[i]*sign;
    if((a>=0)!==(b>=0)){
      const k=a/(a-b);
      out.push(prev.map((v,j)=>v+(cur[j]-v)*k));
    }
    if(b>=0)out.push(cur);
    prev=cur;a=b;
  }
  return out;
}
function makePaint(scene){
  const index=surfaceIndex(scene);
  const sheet=canvas(1280,1024);
  fruits.forEach((f,i)=>{for(let j=0;j<4;j++)dab(sheet,128+i*256,128+j*256,123,123,0,'#'+f.color.toString(16).padStart(6,'0'))});
  const tex=new T.CanvasTexture(sheet.canvas);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,depthWrite:false,alphaTest:.46,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  // Recycling whole ordered batches limits allocation over long sessions.
  const chunks=[],cap=18000,limit=24;
  function next(){
    let m;
    if(chunks.length>=limit)m=chunks.shift();
    else{
      const g=new T.BufferGeometry();
      for(const [name,n] of [['position',3],['normal',3],['uv',2]])
        g.setAttribute(name,new T.BufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage));
      m=new T.Mesh(g,material);m.receiveShadow=true;m.frustumCulled=false;scene.add(m);
    }
    m.geometry.setDrawRange(0,0);chunks.push(m);
    chunks.forEach((o,i)=>o.renderOrder=2+i);return m.geometry;
  }
  const u=new V(),v=new V(),tmp=new V(),face=new V();
  function splash(p,n,f,size){
    const j=Math.floor(rand()*4),spin=rand()*TAU;
    u.set(0,1,0);if(Math.abs(n.y)>.93)u.set(1,0,0);
    u.cross(n).normalize().applyAxisAngle(n,spin);
    v.crossVectors(n,u).normalize();
    function project(q){
      tmp.subVectors(q,p);
      return [tmp.dot(u)/size,tmp.dot(v)/size,tmp.dot(n)/size,q.x,q.y,q.z];
    }
    index.near(p,size*1.12,(a,b,c)=>{
      T.Triangle.getNormal(a,b,c,face);
      if(Math.abs(face.dot(n))<.2)return;
      let poly=[project(a),project(b),project(c)];
      for(let i=2;i>=0;i--){
        const L=i===2?.32:1;
        if(poly.every(q=>q[i]>L)||poly.every(q=>q[i]<-L))return;
        poly=clip(clip(poly,i,1,L),i,-1,L);
        if(poly.length<3)return;
      }
      let g=chunks.at(-1)?.geometry;
      if(!g||g.drawRange.count+(poly.length-2)*3>cap)g=next();
      const {position,normal,uv}=g.attributes;
      for(let k=1;k<poly.length-1;k++){
        for(const q of [poly[0],poly[k],poly[k+1]]){
          const i=g.drawRange.count++;
          position.setXYZ(i,q[3]+n.x*.004,q[4]+n.y*.004,q[5]+n.z*.004);
          normal.setXYZ(i,face.x,face.y,face.z);
          uv.setXY(i,(f+.5+q[0]*.5)/5,1-(j+.5-q[1]*.5)/4);
        }
      }
      position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true;
    });
  }
  return {ray:index.ray,splash,reset(){for(const chunk of chunks){scene.remove(chunk);chunk.geometry.dispose()}chunks.length=0}};
}
window.Juice={coat,makePaint};
})();
