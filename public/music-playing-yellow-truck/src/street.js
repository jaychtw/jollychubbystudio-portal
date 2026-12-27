(function(){
const T=THREE, PI=Math.PI;
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function texture(g,linear=false){const t=new T.CanvasTexture(g.canvas);if(!linear)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function surface(){
 const g=canvas(1024,1024);let state=12;
 function rnd(){state=(Math.imul(state,48271)+4321)>>>0;return state/4294967296}
 g.fillStyle='#67606a';g.fillRect(0,0,1024,1024);
 for(let n=0;n<1500;n++){
   let x=rnd()*1024,y=rnd()*1024,s=2+rnd()**4*130;
   let z=g.createRadialGradient(x,y,0,x,y,s);
   z.addColorStop(0,rnd()<.5?'#140f212e':'#b695812a');z.addColorStop(1,'#57474700');g.fillStyle=z;g.fillRect(x-s,y-s,s*2,s*2)
 }
 for(let j=0;j<9;j++){
   let x=50+rnd()*930,y=rnd()*740;
   for(let k=0;k<21;k++){
     let xx=x+(rnd()-.5)*24,yy=y+rnd()*17;
     g.strokeStyle='#110f1b7b';g.lineWidth=.5+rnd()*2;
     g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
     if(rnd()<.38){g.lineWidth=1;g.lineTo(xx+rnd()*20,yy+6);g.stroke()}x=xx;y=yy
   }
 }
 for(let x of [112,230,456,568,794,909]){
   let z=g.createLinearGradient(x-37,0,x+37,0);z.addColorStop(0,'#110f1900');z.addColorStop(.5,'#130d183a');z.addColorStop(1,'#110f1900');g.fillStyle=z;g.fillRect(x-37,0,74,1024)
 }
 let a=g.getImageData(0,0,1024,1024),d=a.data;
 for(let i=0;i<d.length;i+=4){
   let n=(rnd()+rnd()-1)*40+((rnd()-.5)**3)*190;
   d[i+3]=Math.min(255,Math.max(0,(d[i]-85)*6+n+50));
   d[i]+=n;d[i+1]+=n;d[i+2]+=n;
 }
 g.putImageData(a,0,0);let t=texture(g);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function sky(scene){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
  void main(){
    vec3 d=normalize(v); float y=max(0.,d.y);
    vec3 glow=vec3(1.,.388,.132);
    vec3 c=mix(glow,vec3(.256,.134,.248),smoothstep(-.05,.28,y));
    c=mix(c,vec3(.023,.047,.132),smoothstep(.13,.61,y));
    float s=pow(max(0.,dot(d,normalize(vec3(.14,.086,-1.)))),14.); c+=s*vec3(.76,.291,.08)*exp(-y*2.);
    vec2 p=(d.xz+vec2(.2,.5))/(.11+y)*vec2(3.,5.);
    float a=.47*noise(p)+.27*noise(p*2.18)+.15*noise(p*4.6)+.074*noise(p*9.3)+.038*noise(p*19.);
    c=mix(c,mix(vec3(.42,.144,.145),vec3(.035,.026,.087),smoothstep(.1,.33,y)),smoothstep(.47,.7,a)*smoothstep(.04,.24,y)*.8);
    c+=vec3(.48,.13,.032)*smoothstep(.54,.68,a)*(1.-smoothstep(.65,.72,a))*exp(-5.*y);
    gl_FragColor=vec4(mix(vec3(.089,.077,.081),c,smoothstep(-.08,.0,d.y)),1.);
    #include <colorspace_fragment>
  }`});
 const obj=new T.Mesh(new T.SphereGeometry(208,96,54),m);obj.renderOrder=-100;obj.frustumCulled=false;scene.add(obj);return obj
}
function env(){
 const g=canvas(512,256),z=g.createLinearGradient(0,0,0,256);
 [[0,'#8597ca'],[.24,'#b9b8d8'],[.46,'#ffe4cf'],[.51,'#efab7c'],[.58,'#605466'],[1,'#69606d']].forEach(([v,c])=>z.addColorStop(v,c));
 g.fillStyle=z;g.fillRect(0,0,512,256);
 for(let i=0;i<32;i++){let y=60+(i*29)%48;g.fillStyle=i%2?'#483e50':'#534857';g.fillRect(16*i,y,15,148-y);g.fillStyle='#ffd799';g.fillRect(16*i+2,y+9,11,3);g.fillStyle='#ffefe1';g.fillRect(16*i+2,123,10,7)}
 g.fillStyle='white';g.fillRect(32,35,160,25);g.fillRect(345,48,48,100);
 let t=texture(g);t.mapping=T.EquirectangularReflectionMapping;return t
}
window.streets=function(scene,r){
 scene.background=new T.Color(0x605777);scene.fog=new T.FogExp2(0xbe8981,.01055);
 scene.add(new T.HemisphereLight(0xffebe1,0xb3a3ce,1.74));
 let key=new T.DirectionalLight(0xffdcac,2.16);key.position.set(-5,7,3);scene.add(key);
 let rim=new T.DirectionalLight(0xb9d9ff,1.42);rim.position.set(4,3,-6);scene.add(rim);
 scene.environment=env();
 let dome=sky(scene),city=buildCity(scene,r),base=new T.Group();scene.add(base);
 let mirror=new T.WebGLRenderTarget(480,270,{depthBuffer:true}),cam=new T.PerspectiveCamera(),proj=new T.Matrix4();
 const paved=new T.ShaderMaterial({side:T.DoubleSide, uniforms:{asphalt:{value:surface()},reflectMap:{value:mirror.texture},refl:{value:proj},fogColor:{value:scene.fog.color},wet:{value:.85}},
 vertexShader:`uniform mat4 refl;varying vec4 reflPos;varying vec3 world;varying vec2 track;
 void main(){vec4 pos=modelMatrix*vec4(position,1.);world=pos.xyz;track=uv;reflPos=refl*pos;gl_Position=projectionMatrix*viewMatrix*pos;}`,
 fragmentShader:`uniform sampler2D asphalt,reflectMap;uniform float wet;uniform vec3 fogColor;varying vec4 reflPos;varying vec3 world;varying vec2 track;
 void main(){
   vec2 p=world.xz*.069;
   vec4 t=texture2D(asphalt,p);vec4 b=texture2D(asphalt,p*2.7);
   float d=length(cameraPosition-world),ex=abs(track.x);
   float occ=mix(1.,.56,smoothstep(6.9,8.75,ex));
   vec3 c=(t.rgb*.58+b.rgb*.18)*occ;
   float paint=1.-smoothstep(.04,.12,abs(ex-.16));
   float white=step(0.,1.-abs(ex-2.87)/.078)*step(5.,mod(track.y+1.,8.5));
   if(ex<9.){
     c=mix(c,vec3(.93,.56,.096),paint*(.53+t.r*.6));
     c=mix(c,vec3(.85,.77,.69),max(white,1.-smoothstep(.06,.11,abs(ex-8.12)))*(.47+t.r*.71));
   }
   float water=smoothstep(.18,.89,t.a*.8+b.a*.4);
   vec2 uv=reflPos.xy/reflPos.w*.5+.5;
   vec2 w=vec2((b.r-.11)*.032,(t.r+b.r-.25)*.18)*(1.2-water*.6);
   vec3 reflected=texture2D(reflectMap,clamp(uv+w,.002,.998)).rgb;
   float flicker=pow(1.-min(1.,abs(cameraPosition.y)/d),2.);
   c+=wet*reflected*(.073+.22*water+.1*flicker)*occ;
   c+=vec3(.084,.039,.011)*(1.-smoothstep(.1,2.6,abs(ex-5.4)))*pow(max(0.,sin(track.y*.249)),6.);
   c=mix(fogColor,c,exp(-.000111*d*d));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`});
 const marking=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const layer=new T.Group;scene.add(layer);
 function ribbon(s0,s1,x0,x1,h,mat,branch=false,col=null,parent=base){
  let count=Math.ceil(s1-s0),pos=[],uv=[],idx=[],colors=[];
  for(let k=0;k<=count;k++){
   let s=s0+(s1-s0)*k/count;
   for(let j=0;j<=8;j++){let x=x0+(x1-x0)*j/8;
    let p=r.at(s,x,branch);pos.push(p.x,h,p.z);uv.push(branch?14+x:x,s);if(col)colors.push(...new T.Color(col).toArray());
   }
   if(k)for(let j=0;j<8;j++){let i=9*k+j;idx.push(i-9,i-8,i,i-8,i+1,i)}
  }
  let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(col)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);let mesh=new T.Mesh(g,mat);parent.add(mesh);return mesh;
 }
 let f=r.forks[0];
 ribbon(0,r.length,-8.71,8.71,0,paved);
 ribbon(f.start,f.end,-2.48,2.48,.007,paved,true);
 let pos=[],col=[];
 function quad(a,b,c,d,color){
   let tint=new T.Color(color);
   for(let v of [a,b,c,b,d,c]){pos.push(...v);col.push(...tint.toArray())}
 }
 function point(s,x,y=.016,br=false){let p=r.at(s,x,br);return [p.x,y,p.z]}
 function paint(s,x,w,l,c,y=.016){quad(point(s,x,y),point(s,x+w,y),point(s+l,x,y),point(s+l,x+w,y),c)}
 function curb(a,b,w,br=false){
   for(let side of [-1,1])for(let s=a;s<b;s+=1.55){
    if(!br&&side>0&&s>f.start-3&&s<f.end+3&&Math.abs(r.at(s,8.6).x-4.55)<4.6)continue;
    if(br&&Math.abs(r.at(s,8.6).x-4.55)<3.45)continue;
    let e=Math.min(b,s+1.56),x=side*w,z=side*(w+.25);
    let clr=Math.floor(s/6.2)%4===0?'#a19b91':'#c43a33';
    quad(point(s,x,-.02,br),point(e,x,-.02,br),point(s,x,.16,br),point(e,x,.16,br),clr);
    quad(point(s,x,.16,br),point(e,x,.16,br),point(s,z,.16,br),point(e,z,.16,br),'#d2a195')
   }
 }
 curb(0,r.length,8.59);curb(f.start,f.end,2.35,true);
 const lastCrossing=r.pits[2]+r.pitHalf+6;
 for(let s of [42,318,472,657,891,1039,lastCrossing,1409]){
  for(let i=0;i<18;i++)paint(s,i*.92-8.22,.48,3.32,'#c1b7a9');
  paint(s-1,-8.45,16.9,.3,'#bab5b2');
  if(s===42||s===657||s===lastCrossing)for(let k=-8;k<9;k++){
    const spacing=2.6;
    for(let sign of [-1,1]){
     let x=k*spacing;
     let from=Math.max(-8,x-6),to=Math.min(8,x+6);
     if(from>=to)continue;
     let p=s+10+(from-x)*sign,q=s+10+(to-x)*sign;
     quad(point(p,from),point(p+.14,from),point(q,to),point(q+.14,to),'#c78836')
    }
  }
 }
 for(let k=0;k<32;k++)for(let j=0;j<3;j++)paint(32+j*.535,-8.56+k*.535,.536,.536,(k+j)%2?'#d9d7cc':'#242531');
 // Redraw the small sign canvases only when the language changes.
 const signs=[];let signLocale='';
 for(let p of r.pits){
   const entry=p-r.pitHalf,exit=p+r.pitHalf;
   for(let s=entry;s<exit;s++)for(let x of [3.12,8.16])paint(s,x,.18,1.02,'#ffcf30');
   for(let s of [entry,exit])paint(s,3.1,5.2,.23,'#ffe57b');
   // Short end marks make the six spaces legible without painting across the lane.
   for(let i=-3;i<=3;i++)for(let x of [3.3,7.44])paint(p+i*r.pitGap-.09,x,.72,.18,'#ffe57b');
   function chevron(s){for(let sign of [-1,1]){
     let x=3.2,z=x+sign*.94;
     quad(point(s,x),point(s+.5,x),point(s-.96,z),point(s-.46,z),'#ffdf48')
   }}
   chevron(entry-4);chevron(entry-2);
   for(let i=0;i<6;i++){let center=p+(i-2.5)*r.pitGap;chevron(center-1);chevron(center+1)}
   const g=canvas(512,256),map=texture(g);
   signs.push(()=>{
    g.clearRect(0,0,512,256);g.textAlign='center';g.fillStyle='#ffdb58';
    g.font=L10n.tw?'700 145px '+L10n.font:'italic 800 112px Barlow, Helvetica, sans-serif';
    g.fillText(L10n.tr('pitGate'),256,L10n.tw?178:151,505);map.needsUpdate=true
   });
   let panel=new T.Mesh(new T.PlaneGeometry(4.6,2.8),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));let m=r.at(entry+2,r.pitX);panel.position.set(m.x,.045,m.z);panel.rotation.order='YXZ';panel.rotation.y=m.yaw;panel.rotation.x=-PI/2;layer.add(panel)
 }
 const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));base.add(new T.Mesh(geo,marking));
 function gantry(s,x,w,h,txt,type){
  let gr=new T.Group,p=r.at(s,x,type===1);gr.position.set(p.x,0,p.z);gr.rotation.y=p.yaw;layer.add(gr);
  const g=canvas(1024,192),map=texture(g);
  signs.push(()=>{
  g.save();g.fillStyle=type===0?'#1e283e':type===1?'#371e1c':'#332531';g.fillRect(0,0,1024,192);
  g.strokeStyle=type?'#ffd279':'#ffb932';g.lineWidth=10;g.shadowColor='#fb8021';g.shadowBlur=20;g.strokeRect(8,8,1008,176);
  if(!type)for(let j=0;j<4;j++)for(let k=0;k<22;k++)if((k+j)%2===0&&(k<5||k>16)){g.fillStyle='#fff5db';g.fillRect(k*46+6,j*42+12,45,42)}
  g.textAlign='center';g.textBaseline='middle';g.font=L10n.tw?'700 129px Barlow, '+L10n.font:'italic 800 139px Barlow, Helvetica, sans-serif';
  g.fillStyle='#fff8c1';g.fillText(L10n.tr(txt),512,L10n.tw?91:104,type?932:510);g.restore();map.needsUpdate=true
  });
  let board=new T.Mesh(new T.BoxGeometry(w,w*.177,.22),new T.MeshBasicMaterial({map}));board.position.y=h;gr.add(board);
  const post=new T.MeshStandardMaterial({color:0x514957,metalness:.46,roughness:.45});
  if(type===2){
    // Cantilever from the sidewalk so the entrance stays open to merging trucks.
    const reach=9.06-x;
    const upright=new T.Mesh(new T.CylinderGeometry(.13,.18,h,10),post);
    upright.position.set(reach,h/2,-.22);gr.add(upright);
    const arm=new T.Mesh(new T.BoxGeometry(reach+.23,.23,.23),post);
    arm.position.set(reach/2,h,-.22);gr.add(arm);
    return
  }
  for(let dir of [-1,1]){
    let x=dir*(w/2-.13);
    let o=new T.Mesh(new T.CylinderGeometry(.084,.134,h,8),post);o.position.set(x,h/2,0);gr.add(o);
    if(type===1)for(let j=0;j<3;j++){
      let lantern=new T.Mesh(new T.SphereGeometry(.26,12,8),new T.MeshBasicMaterial({color:j===1?0xffb441:0xff6240}));lantern.scale.y=1.32;lantern.position.set(x,h-.97-j*.79,.12);gr.add(lantern);
    }
  }
 }
 gantry(32,0,17.5,6.88,'finishGate',0);
 gantry(f.start+26,0,5.22,5.36,'shortcutGate',1);
 for(let p of r.pits)gantry(p-r.pitHalf-1,5.65,5.44,5.45,'leftGate',2);
 const look=new T.Vector3;
 function update(t,s,camera,renderer,doReflect=true){
  if(signLocale!==L10n.lang){for(const draw of signs)draw();signLocale=L10n.lang}
  city.update(t,s);dome.position.copy(camera.position);
  if(doReflect){
   cam.copy(camera);cam.position.y*=-1;camera.getWorldDirection(look);look.y*=-1;look.add(cam.position);cam.lookAt(look);cam.updateMatrixWorld();
   proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   base.visible=false;
   let old=renderer.getRenderTarget();renderer.setRenderTarget(mirror);renderer.render(scene,cam);renderer.setRenderTarget(old);base.visible=true;
  }
 }
 return {update,base,layer,city,dome,key,rim,paved};
};
})();
