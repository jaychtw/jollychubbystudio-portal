/* Screen-facing ground mist, water, cinders and sharply timed contact effects.
   Buffers are fixed size. Simulation time can stop independently of presentation. */
(function(T){
'use strict';
const {PI,sin,cos,exp,min,max,pow}=Math,rand=i=>{let v=sin(i*157.839+12.437)*9182.773;return v-Math.floor(v)};
const sat=x=>max(0,min(1,x)),frac=x=>x-Math.floor(x);
function texture(flare=false){
 const cv=document.createElement('canvas');cv.width=cv.height=128;
 const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
 for(let [x,a] of (flare?[[0,1],[.06,.97],[.19,.53],[.4,.18],[1,0]]:[[0,.71],[.5,.32],[1,0]]))g.addColorStop(x,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 if(!flare){
  let data=c.getImageData(0,0,128,128);
  for(let i=0;i<128*128;i++){
   let x=i%128,y=i>>7;
   data.data[i*4+3]*=.7+.12*sin(.114*x+.18*y)+.19*sin(.174*x-.061*y+.75*cos(.22*x))+.09*sin(.367*y+.184*x)+.1*rand(i);
  }
  c.putImageData(data,0,0);
 }
 return new T.CanvasTexture(cv);
}
window.makeVFX=function(scene,lite){
 const cloud=texture(),glint=texture(true);
 function bill(count,map,add,order){
  let geo=new T.PlaneGeometry(),m=new T.MeshBasicMaterial({transparent:true,map,depthWrite:false,fog:false,toneMapped:false,blending:add?T.AdditiveBlending:T.NormalBlending});
  let mesh=new T.InstancedMesh(geo,m,count);mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);
  let matrix=new T.Matrix4(),rot=new T.Quaternion(),p=new T.Vector3(),q=new T.Vector3(),col=new T.Color();
  geo.setAttribute('particleAlpha',new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage));
  m.onBeforeCompile=sh=>{
   sh.vertexShader='attribute float particleAlpha; varying float vAlpha;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAlpha=particleAlpha;');
   sh.fragmentShader='varying float vAlpha;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vAlpha;');
  };
  mesh.setColorAt(0,col);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {
   start(){mesh.count=0},
   place(x,y,z,w,h,angle,color,alpha){
    if(alpha<.003||mesh.count>=count)return;
    let i=mesh.count++;p.set(x,y,z);q.set(w,h,1);rot.set(0,0,sin(angle/2),cos(angle/2));
    mesh.setMatrixAt(i,matrix.compose(p,rot,q));mesh.setColorAt(i,col.set(color));geo.attributes.particleAlpha.setX(i,alpha);
   },
   finish(){mesh.visible=mesh.count>0;geo.attributes.particleAlpha.needsUpdate=true;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true}
  };
 }
 const mist=bill(115,cloud,false,4),flashes=bill(235,glint,true,5);
 const lineGeo=new T.BufferGeometry(),arr=new Float32Array(6*(lite?480:940)),att=new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage);
 lineGeo.setAttribute('position',att);
 const rain=new T.LineSegments(lineGeo,new T.LineBasicMaterial({color:0xb3c7d6,transparent:true,opacity:.31,depthWrite:false}));
 rain.frustumCulled=false;rain.renderOrder=6;scene.add(rain);
 function update(s){
  const t=s.reduce?1:s.t,i=s.level,age=s.elapsed,dusk=i===3,fog=i===4;
  const light=dusk?0xc59773:i===5?0x8ea4b6:0xdfe5df,smoke=dusk?0x93654e:0xa39279;
  mist.start();flashes.start();
  for(let j=0;j<34;j++){
   let k=43*j+33,x=rand(k)*36-18+sin(t*.39+j)*1.38,z=-11-rand(k+1)*25+1.1*cos(.41*t+2*j);
   const w=6+rand(k+2)*9;
   let a=(fog?.35:dusk?.21:i===5?.16:.155)*(.8+.2*cos(t*.6+k));
   if(fog&&s.phase==='threat')a*=1-.63*sat(2*s.progress);
   mist.place(x,.32+rand(k+3)*2.24,z,w,w*(.15+rand(k+4)*.21),.03*sin(j),light,a);
  }
  // Catch cool light in the high fog, including the exposed strip of sky.
  if(fog){
   for(let j=0;j<12;j++){
    const k=97+j*43,x=rand(k)*36-18+1.5*sin(t*.14+j),z=-16-rand(k+2)*10;
    mist.place(x,4.2+rand(k+3)*3.1,z,24,7,.03*sin(j),0xc1cfd8,.21);
   }
  }
  for(let j=0;j<(dusk?96:43);j++){
   let k=17+j*43,v=frac(rand(k+3)+t*(.047+.09*rand(k))),x=rand(k+1)*23-11.5+v*3+.4*sin(k+t),y=dusk?v*6:1.4+5*v,z=-rand(k+7)*15;
   let size=(dusk?.067:.032)+.08*rand(k+5);
   flashes.place(x,y,z,size,size*(dusk?2:1),sin(t+k),dusk?0xff9d44:0xffefc9,(dusk?.93:.32)*sin(PI*v));
  }
  const impact=s.phase==='impact'||s.phase==='rout',p=impact?1:s.phase==='threat'?s.progress:0;
  if((s.threat===4||s.threat===1)&&p>0){
   for(let j=0;j<26;j++){
    const k=50+j*13,z=s.frontZ-(1-p)*16-1.3-rand(k)*4;
    mist.place(10*rand(k+1)-5+cos(t+j),.22+rand(k+2)*.48,z,2.8+2*rand(k+5),1+rand(k+4),.1*j,smoke,.39*p*(impact?sat(1-age):1));
   }
  }
  if(impact&&age<1.36){
   let roof=s.threat===2&&s.phase==='impact';
   for(let j=0;j<12;j++){
    const k=600+j*23,side=j%2===0?1:-1,x=side*(.52+rand(k)*2.7);
    const z=roof?-3.43-rand(k+1)*4.39:s.frontZ-(s.threat===4?1.2:.51)+(s.threat===3?.62*Math.abs(x):.1);
    const y=roof?2.096:s.threat===4?1.35:1.57;
    let u=age-rand(k+3)*.23;
    if(u<0)continue;
    let blink=exp(-12*u),size=2.3+u*5;
    flashes.place(x,y,z,size,size,.2,0xffad42,blink*1.12);
    flashes.place(x,y,z,2.4,.28,.13,0xffefd1,blink);
    mist.place(x+side*.74*u,y+.47*u,z,1+4*u,1+3*u,u,0xd1b89a,.45*(1-u));
    if(!roof)mist.place(x+side*u,.41+.54*u,z+.2,1.5+4*u,1+2*u,u,smoke,.65*(1-u));
    for(let v=0;v<13;v++){
     let id=j*13+v,dx=(rand(id*20)-.5)*13,dy=1+rand(id*17+3)*7,dz=rand(id+13)*5;
     let f=sat(1-u*(1.8+rand(id+1)*3.3));
     flashes.place(x+u*dx,y+u*(dy-8*u),z+dz*u,.041+.027*f,.30+f*.64,-Math.atan2(dx,dy-16*u),v%4===0?0xffb45f:0xffe5ac,1.36*f);
    }
   }
  }
  rain.visible=i===5&&!s.reduce;if(rain.visible){
   for(let j=0;j<arr.length;j+=6){
    let x=rand(j)*24-12,y=frac(rand(j+1)-t*(1.43+.41*rand(j+2)))*9,z=2.7-rand(j+3)*22;
    arr[j]=x+.21*y;arr[j+1]=y;arr[j+2]=z;arr[j+3]=x+.21*y-.07;arr[j+4]=y-.31;arr[j+5]=z+.018;
   }att.needsUpdate=true;
  }
  mist.finish();flashes.finish();
 }
 return {update};
};
})(THREE);
