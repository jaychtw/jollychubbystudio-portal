/* Real-time target rendering. A parallel projection lets the sights, masks and
   target geometry use exactly the same projected coordinate system. */
function makeWorld(renderer,plates) {
 const T=THREE,{W,H,configs,clamp}=Turret;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,W,H,0,1,7000);
 cam.position.z=4000;
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),rim=new T.DirectionalLight();
 const flash=new T.DirectionalLight(0xff731a,0);
 flash.position.set(0,.2,1);
 scene.add(hemi,sun,rim,flash);
 renderer.setClearColor(0,0);
 const palette=[
 [0xffebc6,0x946348,1.93,0xffd690,3.8,0xffdfcb,1.49,0xf0b68a],
 [0xe3efff,0xaa9e90,1.93,0xfff0d8,2.69,0xffd5a2,1.74,0xcfdeeb],
 [0xddefff,0x6597b4,2.13,0xffedd6,3.1,0xdffaff,2.1,0xc8ebff],
 [0xc6dcff,0x7654a8,1.78,0xffe2d9,2.9,0x66baff,3.9,0x48295f]
 ];
 let id=-1,crafts,byPost=[],water;
 function ocean(){
   const tex=new T.Texture(plates.sea);tex.needsUpdate=true;
   // Ray slopes change with distance. Moving normal bands perturb reflections
   // independently of the vessel wakes and leave the horizon motionless.
   const material=new T.ShaderMaterial({
     uniforms:{map:{value:tex},time:{value:0},boats:{value:Array.from({length:6},()=>new T.Vector4())}},
     vertexShader:'varying vec2 pos;void main(){pos=uv;gl_Position=vec4(uv*2.0-1.,.998,1.);}',
     fragmentShader:`
     varying vec2 pos;
     uniform float time; uniform sampler2D map;
     uniform vec4 boats[6];
     float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
     float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
     void main(){
       vec2 xy=vec2(pos.x,1.-pos.y)*vec2(1672,941);
       if(xy.y<275.){gl_FragColor=texture2D(map,pos);return;}
       float d=(xy.y-275.)/600., s=.08+d;
       vec2 p=vec2((xy.x-836.)*.012/s,8./s);
       float n=noise(p+vec2(time*.62,time*.56)), m=noise(p*vec2(3.,5.)-vec2(time*.8,time*.91));
       float swell=sin(p.x*.59+p.y*3.2+time*2.6+n*5.);
       vec2 uv=pos+vec2((n-.5)*.004,(swell*.003+(m-.5)*.003))*d;
       vec3 col=texture2D(map,uv).rgb*(.94+.15*m+.045*swell);
       float sparkle=smoothstep(.72,.99,m+.19*swell)*smoothstep(.35,1.,col.r+.24*n);
       col+=sparkle*.81;
       for(int j=0;j<6;j++){
         vec4 b=boats[j];vec2 v=(xy-b.xy)/max(1.,b.z); v.x*=b.w;
         if(v.x<.57 && v.x>-2.4 && abs(v.y)<.40 && b.z>0.){
           float f=noise(v*vec2(52.,86.)+vec2(time*6.,time*2.))*.55+.45*noise(v*vec2(130.,320.)+time*8.);
           float back=.32-v.x;
           float div=abs(v.y-.105*v.x-.02*(m-.5));
           float shade=length(vec2(v.x*1.8,v.y*7.));
           col*=.52+.48*smoothstep(.14,1.,shade);
           float wave=1.-smoothstep(.015,.074,abs(div-.075*back));
           float wash=(1.-smoothstep(.018,.13,div))*.62;
           float foam=clamp((wave+wash)*smoothstep(0.,.22,back)*(1.-smoothstep(.45,2.72,back))*(.2+1.1*f),0.,1.);
           col=mix(col,vec3(.84,.965,1.)*(.93+.24*f),foam);
         }
       }
       gl_FragColor=vec4(col,1.);
     }`,depthWrite:false,depthTest:false
   });
   const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;mesh.renderOrder=-10;scene.add(mesh);
   return mesh;
 }
 function setup(post){
   if(post===id)return;
   if(crafts)for(const obj of crafts)scene.remove(obj);
   id=post;
   const c=palette[id];
   hemi.color.set(c[0]);hemi.groundColor.set(c[1]);hemi.intensity=c[2];
   sun.position.set(...(id===0?[-5,3,-3]:[3,5,2]));
   rim.position.set(...(id===0?[3,2,4]:[-3,2,-3]));
   sun.color.set(c[3]);sun.intensity=c[4];rim.color.set(c[5]);rim.intensity=c[6];
   flash.color.set(configs[id].reflectionColor);
   scene.fog=new T.Fog(c[7],id===0?3290:3340,id===0?4330:4570);
   if(!water&&id===2)water=ocean();
   if(water)water.visible=id===2;
   crafts=byPost[id]??=configs[id].kinds.map(k=>{
     const model=[makeLand,makeAir,makeBoat,makeSpace][id](k);
     if(id===1)for(const w of model.userData.wings){w.home=w.position.clone();w.rot=w.rotation.clone()}
     return model;
   });
   for(const obj of crafts)scene.add(obj);
 }
 function draw(g,level){
   setup(g.id);const t=g.clock;
   flash.intensity=level*(Math.max(0,1-g.kick/.071)*.64+Math.max(0,1-g.shock/.14)*g.impulse*1.72);
   if(id===2)water.material.uniforms.time.value=t;
   for(let i=0;i<crafts.length;i++){
     const e=g.enemies[i],o=crafts[i],a=e.dead,fly=id===1&&a>0,k=e.z;
     const fade=id===0?clamp((e.p-.858)/.143):0;
     o.visible=(!a||fly&&a<.83)&&e.x+k*.65>0&&e.x-k*.65<W&&fade<.99;
     if(id===2)water.material.uniforms.boats.value[i].set(e.x,e.base,a?0:k,e.side);
     if(!o.visible)continue;
     o.userData.animate?.(t+3.6*i,1);
     o.scale.setScalar(k);
     const x=e.x+(fly?a*e.side*k*.50:0),y=e.y+e.lift+(fly?a*a*770:0);
     o.position.set(x,H-y,1380*e.p);
     if(id===0){
       const m=o.children[0].children[0].material;
       m.opacity=1-fade;
       if(m.transparent!==(fade>0)){m.transparent=fade>0;m.needsUpdate=true}
     }
     o.rotation.set(e.pitch+a*2.7,e.yaw-a*1.1*e.side,e.roll+a*e.sideHit*4.6,'ZXY');
     if(id===1)for(let j=0;j<2;j++){
       const w=o.userData.wings[j],dir=j?1:-1;
       w.position.copy(w.home);w.rotation.copy(w.rot);
       if(fly&&dir===e.sideHit){
         w.position.x+=dir*a*.94;w.position.y+=a*1.24;w.position.z-=a*1.51;
         w.rotation.x+=a*8;w.rotation.z+=dir*a*4;w.rotation.y+=a*2;
       }
     }
   }
   renderer.render(scene,cam);return renderer.domElement;
 }
 return {setup,draw};
}
