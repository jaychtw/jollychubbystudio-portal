// Garments keep the same vertices from the line to the pavement. A slit in
// the triangle grid lets the two legs fold in different directions.
function makeFabric(w,h,pants){
 const nx=16,ny=16,geo=new THREE.PlaneGeometry(w,h,nx,ny),p=geo.attributes.position;
 const faces=[],edges=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const k=i+j*(nx+1),u=i/nx,v=j/ny;
  let x=w*(u-.5)*(pants?1-.1*v:1),y=-h*v;
  p.setXYZ(k,x,y-.018*Math.sin(Math.PI*u)*(1-v),(.024+.012*v)*Math.sin(x*38+y*2)+.024*Math.sin(y*9));
  const gap=pants&&j>=5&&i>=7&&i<9;
  if(i<nx&&j<ny&&!gap)faces.push(k,k+nx+1,k+1,k+nx+1,k+nx+2,k+1);
  const link=(other,stiffness)=>edges.push([k,other,stiffness]);
  if(i<nx&&!gap)link(k+1,.94);
  if(j<ny)link(k+nx+1,.96);
  if(i<nx&&j<ny&&!gap){link(k+nx+2,.44);edges.push([k+1,k+nx+1,.44])}
  if(j<ny-2)link(k+3*(nx+1),.19);
  if(i<nx-2&&!(pants&&j>=5&&i>=5&&i<9))link(k+3,.16)
 }
 geo.setIndex(faces);geo.computeVertexNormals();
 geo.userData.edges=edges;
 return geo
}

function makeStreet(a,g,sfx){
 const T=THREE,V=(...x)=>new T.Vector3(...x),up=V(0,1,0),step=1/90;
 const {scene}=a,bodies=[],cloth=[],motions=[];
 const temp=V(),rot=new T.Quaternion(),mat=new T.Matrix4();
 const ground=x=>Math.abs(x)>2.48?.132:0;
 let debt=0;
 function reset(){
  for(let b of bodies){scene.remove(b.model);if(b.shadow)scene.remove(b.shadow)}
  bodies.length=cloth.length=motions.length=0;debt=0
 }
 function motion(q,length,fn){
  for(let i=motions.length-1;i>=0;i--)if(motions[i].q===q)motions.splice(i,1);
  motions.push({q,length,fn,start:g.t})
 }
 function wobble(q,dir,strength=.088){
  const axis=V(dir.z,0,-dir.x).normalize(),initial=q.home.angle;
  motion(q,.52,(u)=>{
   q.model.quaternion.setFromAxisAngle(axis,Math.sin(u*14)*strength*(1-u)**2).multiply(initial)
  })
 }
 // Lamps and the pillar box pivot over the lip of their foot. Keep the arc
 // inside the yard and off the masonry, with a single rebound at contact.
 function tip(q,dir){
  const lamp=q.kind==='standard',m=q.model,s=Math.sign(q.pos.x);
  const along=Math.abs(dir.z)>.19?Math.sign(dir.z):q.pos.z>0?-1:1;
  const d=V(-s*(lamp?.84:.49),0,along).normalize(),axis=V(d.z,0,-d.x),r=lamp?.222:.305;
  const length=lamp?3.84:1.49,initial=q.home.foot;
  q.gone=true;
  let struck=false;
  motion(q,lamp?1.29:.93,u=>{
   const progress=Math.min(1,u/.77),bounce=Math.max(0,(u-.77)/.23);
   const ang=(Math.PI/2+(lamp?.004:.063))*progress**1.65-.115*Math.sin(Math.PI*bounce)*(1-bounce);
   m.quaternion.setFromAxisAngle(axis,ang).multiply(q.home.angle);
   m.position.copy(initial).addScaledVector(d,r*(1-Math.cos(ang)));
   m.position.y+=(r+(lamp?.145:0))*Math.sin(ang);
   q.shade.position.copy(q.shadowHome).addScaledVector(d,Math.sin(ang)*length*.52);
   q.shade.position.y=ground(q.shade.position.x)+.011;
   q.shade.scale.x=1+Math.sin(ang)*length;
   q.shade.rotation.z=Math.atan2(-d.z,d.x);
   if(progress===1&&!struck){struck=true;sfx('thud',q)}
  })
 }
 function hop(q){
  q.shade.visible=true;q.trigger=g.t;
  motion(q,.86,u=>{
   let m=q.model;
   m.position.copy(q.home.foot).addScaledVector(temp.set(-1.09,0,-1.24),u);
   m.position.y=.865*(1-u)+2.86*u*(1-u);
   m.rotation.x=-.29*Math.sin(u*2*Math.PI);
   m.rotation.y=-1.14-.91*u;
   q.pos.copy(m.position);q.pos.y+=q.size.y/2;q.bounds.setFromCenterAndSize(q.pos,q.size);
   q.shade.position.set(q.pos.x,.008,q.pos.z);q.shade.scale.setScalar(1/(1+m.position.y))
  })
 }
 // Fragment meshes share immutable source geometry. Each keeps its own
 // velocity, angular momentum, support dimensions and resting orientation.
 function launch(model,type,half,velocity,spin,keep=false){
  model.userData.fragment=type;scene.add(model);
  const axis=half.y<=half.x&&half.y<=half.z?V(0,1,0):half.x<half.z?V(1,0,0):V(0,0,1);
  let shadow=null;
  if(keep){
   shadow=a.props.find(q=>q.shade).shade.clone();
   const size=half.clone().toArray().sort((a,b)=>b-a);
   shadow.scale.set((size[0]+.04)*2.25,(size[1]+.03)*2.86,1);scene.add(shadow)
  }
  const omega=spin.length();spin.normalize();
  bodies.push({model,type,half,velocity,spin,axis,omega,shadow,hits:0,
    start:g.t,end:keep?Infinity:g.t+6+Math.random()*2})
 }
 function burst(q,dir,strong){
  const pieces=breakupParts(q.kind),energy=(strong?1:.82)*(g.reduce?.76:1);
  q.model.updateWorldMatrix(true,false);
  let count=0;
  for(let {model:m,type,half} of pieces){
   m.position.applyMatrix4(q.model.matrixWorld);m.quaternion.premultiply(q.model.quaternion);
   const delta=m.position.clone().sub(q.pos),random=()=>Math.random()-.5;
   const radial=V(delta.x+random()*.11,0,delta.z+random()*.11).normalize();
   let light=type==='pea',heavy=type==='hoop'||type==='lid',milk=type==='bottle';
   const speed=light?2.4:milk?1.24:heavy?1:1.86;
   const vel=radial.multiplyScalar(speed*(1+random()*.72)).addScaledVector(dir,milk?1.29:1.56);
   vel.y=(milk?1.21:light?3.4:heavy?1.65:2.15)+Math.random()*(milk?.9:2)+delta.y*1.6;
   vel.multiplyScalar(energy);
   const spin=V(vel.z*.97+random()*2,random()*2,-vel.x*.97+random()*2).normalize().multiplyScalar((heavy?4:7)+Math.random()*6);
   launch(m,type,half,vel,spin,milk||(type==='stave'&&count++%7===0)||(type==='hoop'&&delta.y<-.24))
  }
  if(q.bird){hop(q.bird);sfx('rooster',q.bird)}
  if(q.spill)q.spill.model.visible=true
 }
 function dislodge(q,dir){
  let m=q.model.clone(),nest=q.kind==='nest';
  m.visible=true;
  if(nest){
   m.position.y+=.09;
   const side=-Math.sign(q.pos.x);m.position.x+=side*.13;
   launch(m,'nest',V(.264,.117,.264),V(side*1.58,1.78,dir.z*1.39),V(3,2,5))
  }else{
   const s=-Math.sign(q.pos.z);
   launch(m,'sign',q.size.clone().multiplyScalar(.5),V(dir.x,.63,s*1.43),V(s*4.75,.48,-.9),true)
  }
 }
 function simulateBody(b){
  if(b.rest)return;
  const {model:m,velocity:v,half:h}=b,p=m.position;
  v.y-=9.81*step;p.addScaledVector(v,step);
  m.quaternion.premultiply(rot.setFromAxisAngle(b.spin,b.omega*step));
  // Reflect at the brick faces and the two closed gates.
  for(let k of ['x','z']){
   const limit=(k==='x'?3.86:11.88)-Math.min(.3,Math.max(h.x,h.y,h.z));
   if(Math.abs(p[k])>limit){const side=Math.sign(p[k]);p[k]=limit*side;v[k]=-side*Math.abs(v[k])*.41}
  }
  const e=mat.makeRotationFromQuaternion(m.quaternion).elements;
  const extent=b.type==='hoop'||b.type==='lid'?Math.hypot(e[1],e[9])*h.x+Math.abs(e[5])*h.y:
   Math.abs(e[1])*h.x+Math.abs(e[5])*h.y+Math.abs(e[9])*h.z;
  const surface=ground(p.x),floor=surface+extent+.009;
  if(p.y<floor){
   p.y=floor;
   if(v.y<0){
    const hard=v.y<-1.6;
    if(hard&&b.hits===0&&(b.type==='sign'||b.type==='nest'))sfx('thud',{pos:p});
    v.y*=-.29;v.x*=hard?.73:.88;v.z*=hard?.73:.88;
    b.omega*=hard?.61:.79;b.hits++
   }
   if(b.hits>=2&&v.y<.68){
    const normal=temp.copy(b.axis).applyQuaternion(m.quaternion);
    if(normal.y<0)normal.negate();
    rot.setFromUnitVectors(normal,up).multiply(m.quaternion);
    m.quaternion.slerp(rot,.21);
    if(b.hits>20&&v.lengthSq()<.018)b.rest=true
   }
  }
  if(b.shadow){
   b.shadow.visible=p.y<surface+extent+.16;
   b.shadow.position.set(p.x,surface+.005,p.z);
   temp.set(h.x>=h.y?1:0,h.x>=h.y?0:1,0).applyQuaternion(m.quaternion);
   b.shadow.rotation.z=Math.atan2(-temp.z,temp.x)
  }
 }
 // Verlet distances retain the woven cloth's area while the looser
 // diagonal and three-row constraints allow shearing, twisting and folding.
 function drop(q,dir,at){
  const m=q.model,geo=q.fabric.geometry,attr=geo.attributes.position;
  m.updateWorldMatrix(true,true);
  for(const peg of q.pegs){
   const piece=peg.clone();piece.position.setFromMatrixPosition(peg.matrixWorld);piece.quaternion.copy(m.quaternion);
   peg.visible=false;
   launch(piece,'peg',V(.016,.057,.032),V(Math.sign(peg.position.x)*.87,1,dir.z*1.25),V(8,4,6))
  }
  const points=[],previous=[];
  for(let i=0;i<attr.count;i++){
   const p=V().fromBufferAttribute(attr,i).applyMatrix4(q.fabric.matrixWorld);
   const impulse=Math.exp(-p.distanceToSquared(at)*10);
   const velocity=dir.clone().multiplyScalar(.74+impulse*1.55);
   velocity.y=.23+impulse*.55;velocity.z+=(p.y-q.pos.y)*.65;
   previous.push(p.clone().addScaledVector(velocity,-step));points.push(p)
  }
  const links=geo.userData.edges.map(([i,j,k])=>[points[i],points[j],points[i].distanceTo(points[j]),k*.5]);
  m.quaternion.identity();
  cloth.push({q,points,previous,links,age:0})
 }
 function simulateCloth(c){
  c.age+=step;
  const {points,previous,links,q}=c;
  for(let i=0;i<points.length;i++){
   const p=points[i],prev=previous[i];
   temp.subVectors(p,prev).multiplyScalar(.987);
   prev.copy(p);
   temp.x+=step*step*(1.15+1.66*Math.sin(g.t*5+p.y*3.4));
   temp.z+=step*step*(1.88*Math.cos(g.t*7.6+p.x*5)-.62);
   temp.y-=step*step*9.81;p.add(temp)
  }
  for(let n=0;n<3;n++){
   for(let k=0;k<links.length;k++){
    const [p,r,len,gain]=links[n===1?links.length-1-k:k];
    const dist=temp.subVectors(p,r).length();
    temp.multiplyScalar(gain*(1-len/Math.max(.00001,dist)));
    p.sub(temp);r.add(temp)
   }
   for(let i=0;i<points.length;i++){
    const p=points[i],floor=ground(p.x)+.013;
    if(p.y<floor){p.y=floor;previous[i].lerp(p,.54)}
    p.x=T.MathUtils.clamp(p.x,-3.8,3.8);
    p.z=T.MathUtils.clamp(p.z,-11.8,11.8)
   }
  }
 }
 function syncCloth(c){
  let geo=c.q.fabric.geometry,attr=geo.attributes.position,center=c.q.model.position;
  center.setScalar(0);
  for(let p of c.points)center.add(p);
  center.divideScalar(c.points.length);
  for(let i=0;i<c.points.length;i++){
   temp.subVectors(c.points[i],center);
   attr.setXYZ(i,temp.x,temp.y,temp.z)
  }
  attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
 }
 function update(dt){
  for(let i=motions.length-1;i>=0;i--){
   let e=motions[i],u=Math.min(1,(g.t-e.start)/e.length);e.fn(u);
   if(u>=1)motions.splice(i,1)
  }
  if(!bodies.length&&!cloth.length)return;
  debt+=Math.min(dt,.1);
  while(debt>=step){
   for(const b of bodies)simulateBody(b);
   for(const c of cloth)simulateCloth(c);
   debt-=step
  }
  for(let i=cloth.length-1;i>=0;i--){
   syncCloth(cloth[i]);
   if(cloth[i].age>2.6)cloth.splice(i,1)
  }
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i],remain=b.end-g.t;
   if(remain<=0){scene.remove(b.model);bodies.splice(i,1)}
   else if(remain<.56)b.model.scale.setScalar(remain/.56)
  }
 }
 return {reset,update,wobble,tip,burst,drop,dislodge}
}
