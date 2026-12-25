/* Shallow braided creek. Uses the layered current and reflected-view approach
   from Jolly Chubby Studio's fish racer, tuned for a cross-current at dawn.
   Geometry and waves share route-space coordinates with the bridge triggers. */
(function(){
'use strict';
const T=THREE,{crossings,smooth}=KapoGame;
const level=-.082;
// Keep the downstream eddies anchored to the mesh positions.
const rockX=(side,z)=>side*(2.16+.36*Math.sin(1.31*z+side*1.92));
const section=(start,end)=>crossings.find(c=>c.d>=start-8&&c.d<=end+8);
function depth(x,along,c){
 if(!c)return 0;
 const r=along-c.d;
 const bend=.19*Math.sin(x*1.63+c.d)+.086*Math.sin(x*4.1+r*.76);
 const reach=5.86+.19*Math.sin(2.77*x-r*.7)+.09*Math.cos(x*5.9);
 return smooth((reach+.51-Math.abs(r+bend))/.86)*(1-smooth((Math.abs(x)-4.2)*.54))
}
// Keep the collision plane stable. Only the feet sink as the runner leaves
// the boards, until take-off or the far bank breaks water contact.
function wade(d,x,height){
 const c=section(d,d);
 if(!c)return 0;
 return depth(x,d,c)*smooth((Math.abs(x-c.x)-1.26)/.21)*(1-smooth(height/.14))
}
// A farm mesh can be reused at several different stations. Restore original
// heights on every move, keeping the side channel open below the bridge.
function cutBank(group,start,length){
 if(group.userData.station===start)return;
 group.userData.station=start;
 const c=section(start,start+length);
 for(const m of group.children){
  if(!['moss','stone','grass','reed'].includes(m.name))continue;
  const g=m.geometry,p=g.attributes.position;
  if(!c&&!m.userData.original)continue;
  const y=m.userData.original??=Float32Array.from({length:p.count},(_,i)=>p.getY(i));
  const drop=m.name==='moss'?.54:m.name==='stone'?.21:1.36;
  for(let i=0;i<p.count;i++)p.setY(i,y[i]-drop*depth(p.getX(i),start-p.getZ(i),c));
  p.needsUpdate=true;
  if(m.name==='moss')g.computeVertexNormals();
  g.computeBoundingSphere()
 }
}
// Pack continuous periodic slopes, height and the foam filament mask. Three
// moving samples can then share a single mip chain at oblique camera angles.
function field(){
 const size=256,values=new Float32Array(size*size),data=new Uint8Array(4*size*size);
 let state=877621;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let cells=4;cells<=128;cells*=2){
  const g=Float32Array.from({length:cells*cells},()=>rand()-.5),a=.53*(4/cells)**.76;
  for(let j=0;j<size;j++){
   const v=j*cells/size,row=Math.floor(v),fy=smooth(v-row),y0=cells*row,y1=cells*((row+1)%cells);
   for(let i=0;i<size;i++){
    const u=i*cells/size,x0=Math.floor(u),x1=(x0+1)%cells,fx=smooth(u-x0);
    const r=g[y0+x0]*(1-fx)+g[y0+x1]*fx,s=g[y1+x0]*(1-fx)+g[y1+x1]*fx;
    values[j*size+i]+=a*(r+(s-r)*fy);
   }
  }
 }
 const h=(x,y)=>values[(y&255)*size+(x&255)],byte=v=>Math.round(Math.max(0,Math.min(1,v))*255);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const j=4*(y*size+x),z=h(x,y);
   data[j]=byte(.5+10*(h(x+1,y)-h(x-1,y)));
   data[j+1]=byte(.5+10*(h(x,y+1)-h(x,y-1)));
   data[j+2]=byte(.5+1.65*z);data[j+3]=byte(1-13*Math.abs(z-.035));
 }
 const map=new T.DataTexture(data,size,size);
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;return map
}
const vertexShader=`
uniform float uTime, uTravel;
varying vec3 w;
varying vec4 mirrorClip;
varying vec2 site;
void main(){
  w=(modelMatrix*vec4(position,1.)).xyz;
  float s=uTravel-w.z;
  site=vec2(900.,0.);
  ${crossings.map(({d,x})=>'if(abs(s-'+d.toFixed(1)+')<abs(site.x))site=vec2(s-'+d.toFixed(1)+','+x.toFixed(4)+');').join('\n  ')}
  mirrorClip=projectionMatrix*viewMatrix*vec4(w,1.);
  float t=uTime;
  vec2 q=vec2(w.x,s)-vec2(1.23,.12)*t;
  float roll=sin(3.65*q.x+2.5*q.y+.31*sin(5.*w.x))+ .54*sin(6.75*q.x-4.7*q.y+1.9*t);
  w.y+=.018*roll+.005*sin(10.1*q.y+4.3*q.x-1.6*t);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const fragmentShader=`
uniform sampler2D uReflection,uFlow;
uniform float uTime,uTravel,uDay,uMirror,uBirdX,uWade;
varying vec3 w;
varying vec4 mirrorClip;
varying vec2 site;
float sat(float x){return clamp(x,0.,1.);}
void main(){
  float t=uTime,reach=abs(site.x);
  float crossFlow=1.-smoothstep(5.35,7.1,reach);
  float x=w.x, s=uTravel-w.z;
  vec2 q=vec2(x,s);
  // Curl streamlines around each pier. Flow is from left to right.
  vec2 local=vec2(x-site.y,site.x);
  float island=abs(local.x)-1.26;
  float seam=mod(local.y+1.5,3.)-1.5;
  vec2 pier=vec2(sign(local.x)*island,seam);
  float r=length(pier);
  float pierZone=1.-smoothstep(5.9,6.48,reach);
  float bow=(1.-smoothstep(.05,.63,r))*pierZone;
  float wake=max(0.,1.-abs(abs(seam)-.072-.205*pier.x)*8.)*
             smoothstep(-.05,.22,pier.x)*(1.-smoothstep(.38,1.72,pier.x))*pierZone;
  float side=sign(local.x);
  float stoneZ=clamp(3.*floor((local.y+1.81)/3.),-6.,6.);
  float stoneX=side*(2.16+.36*sin(-1.31*stoneZ+side*1.92));
  vec2 stone=local-vec2(stoneX,stoneZ-.31);
  float radial=length(stone*vec2(1.,.78));
  float eddy=1.-smoothstep(.19,.77,radial);
  float tail=(1.-smoothstep(.07,.31,abs(abs(stone.y)-.26-.17*stone.x)))*
             smoothstep(-.2,.31,stone.x)*(1.-smoothstep(.37,1.35,stone.x));
  vec2 bend=pier*(bow/(.13+r))*.32+stone*eddy*.52;
  // Blend advected fields, so a long run never stretches the texture at a confluence.
  vec2 uv=q-bend;
  vec2 flow=vec2(1.32,.082)*t;
  vec2 drift=vec2(.08,.76)*t;
  vec4 broad=mix(texture2D(uFlow,(uv-drift)*vec2(.081,.118)),
                 texture2D(uFlow,(uv-flow)*vec2(.081,.118)),crossFlow);
  vec4 broken=texture2D(uFlow,(uv.yx-flow.yx*.69)*vec2(.164,.224)+.048*(broad.rg-.5));
  vec4 cap=texture2D(uFlow,(uv-flow*1.17)*vec2(.48,.41)+broken.gr*.027);
  float shore=1.-smoothstep(.03,.82,abs(reach-5.88));
  shore=max(shore,(1.-crossFlow)*(1.-smoothstep(.03,.54,abs(abs(x)-4.02))));
  vec2 slope=(broad.rg-.5)*.47+(broken.gr-.5)*.31+(cap.rg-.5)*.16;
  slope*=1.05+.54*bow+.28*shore+.17*wake+.74*eddy+.4*tail;
  slope+=vec2(.03*sin(4.*x-5.*t+s),.044*sin(3.*s+3.4*x-2.7*t));
  vec3 N=normalize(vec3(slope.x,1.,-slope.y));
  vec3 eye=normalize(cameraPosition-w);
  vec3 ray=reflect(-eye,N);
  float rim=pow(1.-sat(dot(N,eye)),3.1);
  // The reflected camera has an inverted up vector. Its horizontal axis
  // is reversed, and its vertical axis already matches the main view.
  vec2 uvR=.5+vec2(-.5,.5)*mirrorClip.xy/mirrorClip.w;
  uvR+=vec2(-.119,.19)*slope+vec2(0.,.004);
  vec3 reflectance=texture2D(uReflection,clamp(uvR,.002,.998)).rgb;
  vec3 sky=mix(vec3(.068,.132,.189),vec3(.50,.614,.69),smoothstep(-.05,.66,ray.y));
  vec3 reflection=mix(sky,mix(sky,reflectance,.74),uMirror);
  float variation=texture2D(uFlow,q*.052+vec2(.028,.22)).b;
  float shallows=sat(.49*variation+.28*broad.b+.33*shore+.1);
  vec3 water=mix(vec3(.004,.024,.033),vec3(.027,.168,.154),shallows);
  float net=texture2D(uFlow,.31*q+vec2(-.083*t,.02*t)+.082*slope).a;
  water+=vec3(.052,.082,.067)*net*net*shallows;
  float glint=max(dot(ray,normalize(vec3(.24,.45,-.86))),0.);
  vec3 col=mix(water,reflection,.175+.56*rim);
  col+=vec3(1.,.889,.673)*(.85*pow(glint,264.)+.122*pow(glint,41.));
  float sheen=max(dot(ray,normalize(vec3(-.48,.28,-.82))),0.);
  col+=vec3(.64,.86,.94)*(.36*pow(sheen,238.)+.07*pow(sheen,41.));
  col*=1.-.63*(1.-smoothstep(.22,.62,length((stone+vec2(.04,.123))*vec2(1.,.69))));
  col*=1.-.46*(1.-smoothstep(1.12,1.72,abs(local.x-.08)))*crossFlow;
  float crest=.41*broad.b+.32*broken.b+.27*cap.b;
  float aeration=crest+.24*shore+.33*bow+.19*wake+.06*broken.a+.33*eddy+.17*tail;
  float foam=smoothstep(.74,.96,aeration)*(.45+.55*cap.a)+.31*bow*cap.a+.4*wake*broken.a+.32*(eddy+tail)*cap.a;
  if(uWade>0.){
    vec2 foot=vec2(x-uBirdX-.11*max(0.,w.z),w.z);
    float vee=abs(abs(foot.x)-.125-.32*foot.y);
    float frothBand=(1.-smoothstep(.02,.17,vee))*smoothstep(-.24,.04,foot.y)*(1.-smoothstep(.08,1.1,foot.y));
    foam+=uWade*frothBand*(.27+.67*cap.b+.36*broken.a);
    col*=1.-.58*uWade*(1.-smoothstep(.07,.38,length(foot*vec2(1.,.69))));
  }
  vec3 froth=vec3(.63,.78,.78)*(.72+.35*cap.b);
  col=mix(col,froth,sat(foam));
  float dist=length(cameraPosition-w);
  float haze=1.-exp(-dist*dist*.00184);
  vec3 fog=mix(vec3(.034,.085,.137),vec3(.19,.314,.409),smoothstep(0.,.44,uDay));
  col=mix(col,fog,haze);
  gl_FragColor=vec4(1.055*pow(max(col,vec3(.00313)),vec3(1./2.4))-.055,1.);
}`;
function make(parent,reflection){
 const uniforms={uFlow:{value:field()},uReflection:{value:reflection},uTime:{value:0},uTravel:{value:0},uDay:{value:0},uMirror:{value:0},uBirdX:{value:0},uWade:{value:0}};
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,toneMapped:false});
 const geom=new T.PlaneGeometry(15.4,65,86,264).rotateX(-Math.PI/2);
 const mesh=new T.Mesh(geom,material);mesh.name='Mill Creek';mesh.position.set(0,level,-24);parent.add(mesh);
 function update(d,t,day,quality){
   mesh.visible=d>455&&d<1127;
   if(mesh.visible){
     uniforms.uTime.value=t;uniforms.uTravel.value=d;uniforms.uDay.value=day;
     uniforms.uMirror.value=quality>.61?1:0
   }
 }
 function contact(s){
   uniforms.uBirdX.value=s.x;
   return uniforms.uWade.value=wade(s.distance,s.x,s.y);
 }
 return {mesh,update,contact}
}
window.KapoCreek={make,depth,section,cutBank,level,rockX,wade}
})();
