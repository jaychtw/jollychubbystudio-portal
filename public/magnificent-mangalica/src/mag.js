/* The two primitives in Mag.glb use one 18-joint skin. This small reader only
   handles the packed, local glTF accessors emitted by tools/mag.py. */
(function(T){
'use strict';
const {sin,cos,sqrt,PI,atan2,min,max}=Math, TAU=2*PI;
const mix=(a,b,t)=>a+(b-a)*t, clamp=(x)=>min(1,max(0,x));
function meshData(buf){
 const dv=new DataView(buf);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(8,true)!==buf.byteLength)throw Error('Invalid Mag.glb');
 const size=dv.getUint32(12,true),start=28+size;
 const info=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,size)));
 if(info.skins[0].joints.length!==18)throw Error('Unexpected joint count');
 function attribute(id){
  const a=info.accessors[id], view=info.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  const F={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new T.BufferAttribute(new F(buf,start+view.byteOffset,n*a.count),n,!!a.normalized);
 }
 return info.meshes[0].primitives.map(p=>{
  const g=new T.BufferGeometry();
  for(const [key,field] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'pigment',TEXCOORD_0:'uv',_PATTERN:'layer',JOINTS_0:'joint',WEIGHTS_0:'weight'}))g.setAttribute(field,attribute(p.attributes[key]));
  g.setIndex(attribute(p.indices));g.computeBoundingSphere();g.boundingSphere.radius+=.45;return g;
 });
}
const vert=`
attribute vec4 joint, weight, layer, pigment;
uniform mat4 bones[18];
uniform float time, wind, loft;
varying vec4 vLayer;
varying vec3 vPos, vNormal, vColor, vBindN, vView;
varying vec2 vUV;
void main(){
 mat4 skin=bones[int(joint.x)]*weight.x+bones[int(joint.y)]*weight.y+bones[int(joint.z)]*weight.z+bones[int(joint.w)]*weight.w;
 vLayer=layer; vColor=pigment.rgb;vBindN=normal;vPos=position;vUV=uv;
 vec3 p=position;
 float wave=sin(p.x*24.+time*17.+p.z*7.);
 if(layer.w>.022&&layer.w<.025){p.x+=wind*.032*sin((p.y-.56)*34.+time*7.)*(1.-smoothstep(.34,.57,p.y));}
 p+=normal*layer.r*(loft+.0026*wind*wave);
 #ifdef STRANDS
 p+=uv.y*wind*vec3(-.010,.009*wave,.003*cos(time*22.+p.y*24.));
 #endif
 vec4 wp=modelMatrix*skin*vec4(p,1.);
 vNormal=normalize(mat3(modelMatrix)*mat3(skin)*normal);
 vView=cameraPosition-wp.xyz;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const frag=`
uniform sampler2D fleecemap, shadeMap;
uniform float mud, breed;
uniform vec3 sun;
varying vec4 vLayer;
varying vec3 vPos,vNormal,vColor,vBindN,vView;
varying vec2 vUV;
float hash(vec2 p){
 vec3 x=fract(vec3(p.xyx)*.1031);
 x+=dot(x,x.yxz+33.33);return fract((x.x+x.y)*x.z);
}
float fb(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 p=vPos, n=normalize(vNormal),V=normalize(vView);
 float kind=floor(vLayer.w*255.+.5),curly=vLayer.x;
 vec3 w=pow(abs(mix(vBindN,normalize((p-vec3(.03,.535,0.))*vec3(.27,1.,1.)),.83*curly)),vec3(7.));w/=max(.00001,dot(w,vec3(1.)));
 vec3 uv=p*2.76+vec3(.76,.61,.19);
 uv+=.022*sin(uv.yzx*6.3+uv.zxy*3.8);
 vec3 tile=texture2D(fleecemap,uv.xy).rgb*w.z+texture2D(fleecemap,uv.zy).rgb*w.x+texture2D(fleecemap,uv.xz).rgb*w.y;
 float wool=clamp(.53+2.58*(tile.g-.223)+.52*(tile.r-.35),.0,1.);
 float detail=fb(vec2(p.x*273.+p.y*83.+p.z*260.,p.y*1169.+p.z*469.));
 float tone=mix(.436+.175*(detail-.5),wool,curly);
 #ifdef STRANDS
 float spread=abs(vUV.x-.50)*2.;
 float fibre=hash(vec2(floor(vUV.x*24.),0.));
 float edge=spread+.115*sin(vUV.y*8.+fibre*3.)+vUV.y*vUV.y*.61;
 if(edge>.917+fibre*.19||fibre<.13)discard;
 tone=mix(tone,.44+.18*vUV.y+.12*(fibre-.5),.29);
 #endif
 vec3 base=vColor;
 float rough=.74;
 if(kind<2.5||kind==6.||kind==7.){
  vec3 under=texture2D(shadeMap,vec2(tone,.125)).rgb;
  vec3 light=texture2D(shadeMap,vec2(tone,.375)).rgb;
  vec3 fine=texture2D(shadeMap,vec2(tone,.625)).rgb;
  float shade=clamp(vColor.r/mix(.495,.794,curly),.012,1.4);
  base=mix(fine,under,curly);
  if(breed==2.)base=mix(base,light,smoothstep(.29,.78,vLayer.y+.13*(tone-.5)));
  if(kind==1.){
    vec2 a=(p.xy-vec2(.532,.57))/vec2(.099,.074);
    base*=1.-.74*exp(-dot(a,a))*smoothstep(.04,.11,abs(p.z));
  }
  if(kind==2.){
   float crimp=1.-smoothstep(.011,.04,abs(p.y-.618));
   base=mix(base,under,.29)*(.72+.46*crimp)*vec3(1.04,.925,.85);
  }
  base*=mix(.038,1.06,shade);
  if(kind==7.)base*=.243;
  if(kind==6.)base=mix(base,vec3(.009,.005,.004),1.-smoothstep(.301,.353,p.y));
  base=mix(base,vec3(.82,.736,.51),smoothstep(.16,.5,vLayer.z));
 } else if(kind==3.){
  base=mix(vColor,vec3(.049,.044,.046),.18)*(.68+detail*.61);rough=.37;
 } else if(kind==4.){base*=.85+.21*detail;rough=.416;}
 else if(kind==5.)rough=.176;
 else if(kind==9.)base*=.23;
 float wet=0.;
 if(mud>0.){
  vec2 a=(p.xy+vec2(p.z*.6,p.z*.48));
  float level=.307+.117*(fb(a*22.)-.38)+.091*(fb(a*110.)-.56)-.09*smoothstep(.29,.8,p.x);
  wet=mud*.866*(1.-smoothstep(level-.025,level+.01,p.y));
  base=mix(base,vec3(.107,.049,.017)*(.53+.93*fb(a*109.)),wet);rough=mix(rough,.276,wet);
 }
 vec3 L=normalize(sun),H=normalize(L+V);
 float diffuse=clamp(.20+.80*dot(n,L),0.,1.);
 float sky=n.y*.5+.5;
 float occ=mix(.54,1.,smoothstep(.008,.38,p.y));
 vec3 c=base*(mix(vec3(.357,.274,.193),vec3(.707,.748,.823),sky)+diffuse*vec3(1.14,1.01,.822))*occ;
 float sheen=pow(max(0.,1.-abs(dot(n,V))),3.6);
 c+=vec3(1.,.894,.707)*(.012+.095*curly)*sheen*(.25+.75*sky);
 float spec=pow(max(0.,dot(H,n)),mix(179.,13.,rough*rough))*(1.-rough);
 c+=vec3(1.,.988,.961)*spec*(kind==5.?1.22:.081+wet*.13);
 if(kind==5.)c+=.93*vec3(1.,.947,.91)*pow(max(0.,dot(normalize(V+vec3(.4,.31,.36)),n)),310.);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
// Four tiny albedo lookup textures share the same physical detail map.
const palettes=[
 ['774318 d1a665 fff1ca','c29164 eac395 fff6da','71401d c49466 ffdfa1'],
 ['441d0d a94e22 f3ad69','945539 d69260 fbd08d','582810 a96640 e3a969'],
 ['0a080a 292629 666267','8d704b f2d7aa fff9dd','100d0f 423833 6a5947'],
 ['07070a 1d1c20 51494a','1b1b1d 282626 62564d','0d0d10 322f30 655b53']];
function ramp(colors){
 const data=new Uint8Array(256*4*4);
 for(let j=0;j<4;j++){
  let cols=colors[min(j,2)].split(' ').map(s=>parseInt(s,16));
  for(let i=0;i<256;i++){
   let k=i>=128?1:0,t=i/127.5-k;
   for(let a=0;a<3;a++){const shift=16-a*8;data[(256*j+i)*4+a]=mix((cols[k]>>shift)&255,(cols[k+1]>>shift)&255,t)}
   data[(256*j+i)*4+3]=255;
  }
 }
 const tex=new T.DataTexture(data,256,4);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function shade(){
 let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(23,11,4,.96)');g.addColorStop(.48,'rgba(29,14,4,.63)');g.addColorStop(.83,'rgba(23,12,4,.14)');g.addColorStop(1,'rgba(25,12,4,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 return new T.CanvasTexture(c);
}
window.makeMag=function(buf,texture,low=false){
 const root=new T.Group(),joint=Array.from({length:18},()=>new T.Matrix4());
 const maps=palettes.map(ramp);
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;texture.anisotropy=4;texture.needsUpdate=true;
 const u={bones:{value:joint},time:{value:0},wind:{value:0},loft:{value:0},shadeMap:{value:maps[0]},fleecemap:{value:texture},breed:{value:0},mud:{value:0},sun:{value:new T.Vector3(.48,.95,.31)}};
 for(const [i,g] of meshData(buf).entries()){
  const m=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,defines:i?{STRANDS:1}:{},uniforms:u,side:i?T.DoubleSide:T.FrontSide});
  const obj=new T.Mesh(g,m);obj.name=i?'Mag • curled tufts':'Mag • shared skin';root.add(obj);
 }
 const shadowTexture=shade(),quad=new T.PlaneGeometry(1,1,5,4);
 function shadow(x,z,w,h,opacity){
  const q=new T.Mesh(quad,new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  q.rotation.x=-PI/2;q.material.color.set(0x33271a);q.scale.set(w*1.22,h*1.22,1);q.position.set(x,.014,z);q.renderOrder=1;root.add(q);return q;
 }
 const big=shadow(.038,-.022,1.96,.811,.8),feet=[0,1,2,3].map(()=>shadow(0,0,.241,.141,.91));
 const z0=new T.Vector3(),z1=new T.Vector3(),euler=new T.Euler(),quat=new T.Quaternion(),one=new T.Vector3(1,1,1);
 function set(j,px,py,pz,x,y,z,rx=0,ry=0,rz=0){
  quat.setFromEuler(euler.set(rx,ry,rz));z0.set(px,py,pz).applyQuaternion(quat);
  joint[j].compose(z1.set(x-z0.x,y-z0.y,z-z0.z),quat,one);
 }
 function child(j,parent,x,y,z,rx=0,ry=0,rz=0){
  set(j,x,y,z,x,y,z,rx,ry,rz);joint[j].premultiply(joint[parent]);
 }
 const legs=[[.151,.091,.133,.15],[.275,.297,.341,-.149],[-.395,-.526,-.497,.144],[-.319,-.344,-.251,-.141]];
 const vec=new T.Vector3();
 function pose({time:t,dt=.016,phase=0,pace=0,run=false,slide=0,flop=0,rooting=0,feedPhase=null,wallow=0,scratch=0,rest=0,breed=0,mud=false,winter=false,reduce=false}){
  const sc=[1,1.06,.96,1][breed];
  root.scale.set(sc,sc,breed===1?1.018:breed===2?.99:1);
  u.breed.value=breed;u.shadeMap.value=maps[breed];u.mud.value=+mud;
  u.time.value=t;u.wind.value=reduce?0:pace*(run?1:.32);u.loft.value=winter?.008:0;
  // The dip, tiny nudge and recovery follow this bite's clock. Resting
  // breathing fades out during contact so it cannot push the nose underground.
  const bite=feedPhase==null?0:clamp(feedPhase);
  if(feedPhase!=null){
   const reach=clamp(bite/.39),back=clamp((1-bite)/.43);
   rooting=reach*reach*(3-2*reach)*back*back*(3-2*back);
  }
  const a=TAU*phase,air=run?max(0,cos(a-.31)):0;
  const lift=pace*(run?.078*air-.014:.013*sin(a*2))+.006*sin(t*2.13)*(1-rooting);
  const lean=(run?.071*sin(a-.51):.015*sin(2*a))*pace;
  const fall=max(slide,wallow*.88,rest*.91);
  const roll=.066*sin(a)*pace+scratch*.209*sin(t*16)+wallow*.29*sin(t*8)+flop*.23;
  const y=lift*(1-fall)-.255*fall-.021*rooting-.023*flop;
  const tilt=lean*(1-fall)-.082*rooting-.064*slide+.03*flop+.035*scratch*sin(t*18);
  set(0,0,.538,0,0,.538+y,0,roll,.025*sin(a)*pace,tilt);
  const idle=sin(t*3.9)*.026-.034+pace*.043*sin(a-.97)+.071*slide+.074*rest;
  const nod=reduce?0:cos(TAU*3*(bite-.42));
  const pitch=mix(idle,-.486-.011*nod,rooting);
  child(1,0,.352,.443,0,0,mix(.042*sin(t*1.7),.019*sin(TAU*2*bite),rooting),pitch);
  child(2,1,.765,.437,0,0,0,mix(.037*sin(t*7.1),-.017*nod,rooting));
  for(let k=0;k<2;k++){
   const side=k?-1:1;
   child(3+k,1,.487,.624,.112*side,side*(-.128+.052*sin(t*4+k)+.305*pace*sin(a-1.3+k*.35)+.259*scratch*cos(t*18)+.134*rooting),-side*.255*pace,.063*sin(a)*pace);
  }
  child(5,0,-.489,.59,0,-.25*sin(t*6.14)-pace*.33*cos(a+.52),.153*cos(t*5),-.407-1.045*pace-.158*cos(t*4));
  // Planar inverse kinematics. Feet move back during stance, then flex and swing clear.
  for(let i=0;i<4;i++){
   const [hx,kx,fx,side]=legs[i],fore=i<2,hy=.426,ky=fore?.208:.211,fy=.044;
   const stride=run?[.0,.18,.54,.7][i]:[0,.5,.5,0][i];
   const angle=a+TAU*stride, stance=cos(angle);
   let ax=mix(fx,hx+stance*(run?.298:.136),pace),ay=fy+max(0,-sin(angle))*pace*(run?.087:.058);
   ax=mix(ax,hx+(fore?.35:-.338),fall);ay=mix(ay,fy+.011,fall);
   vec.set(hx,hy,side).applyMatrix4(joint[0]);
   const dx=ax-vec.x,dy=ay-vec.y,dist=Math.hypot(dx,dy);
   let l1=Math.hypot(kx-hx,ky-hy),l2=Math.hypot(fx-kx,fy-ky);
   const scale=max(1,dist/(l1+l2-.001));l1*=scale;l2*=scale;
   const along=(l1*l1-l2*l2+dist*dist)/(2*dist),bend=(fore&&i===1&&pace<.04?1:-1)*sqrt(max(0,l1*l1-along*along));
   const mx=vec.x+(along*dx-bend*dy)/dist,my=vec.y+(along*dy+bend*dx)/dist;
   const upper=atan2(my-vec.y,mx-vec.x)-atan2(ky-hy,kx-hx),lower=atan2(ay-my,ax-mx)-atan2(fy-ky,fx-kx);
   const j=6+i*3,ang=-.52*pace*max(0,-sin(angle))*(1-fall)+fall*(fore?.47:-.52);
   set(j,hx,hy,side,vec.x,vec.y,vec.z,0,0,upper);
   set(j+1,kx,ky,side,mx,my,side,0,0,lower);
   set(j+2,fx,fy,side,ax,ay,side,0,0,ang);
   feet[i].position.set(ax,.016,side);feet[i].material.opacity=clamp(.93-(ay-fy)*6);
  }
  big.material.opacity=.765-.29*pace*air+.16*fall;
 }
 pose({time:0});return {root,pose,uniforms:u};
};
})(THREE);
