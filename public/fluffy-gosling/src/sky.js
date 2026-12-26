// Distant paintings, moving cloud banks and a height field sharing the flight coordinates.
(function(){
'use strict';
const T=THREE,{sin,cos,abs,max,floor,PI}=Math,{ease,curve,wave,ground,width,mix,ZONE}=Surf;
const fract=x=>x-floor(x), hash=i=>fract(sin(i*57.171+134)*3481.1);

function cloudsMap(){
  // Periodic, multi-octave gradient field. Store the slopes as well as the height.
  const N=512, h=new Float32Array(N*N), bytes=new Uint8ClampedArray(N*N*4);
  for(let grid=8;grid<=256;grid*=2){
    const table=new Float32Array(grid*grid);
    for(let i=0;i<table.length;i++)table[i]=hash(i+grid);
    const amp=.78*Math.pow(8/grid,1.12);
    for(let y=0;y<N;y++){
      const v=y*grid/N,Y=floor(v)*grid,Z=(Y+grid)%table.length,fy=ease(fract(v));
      for(let x=0;x<N;x++){
        const u=x*grid/N,i=floor(u),j=(i+1)%grid,fx=ease(fract(u));
        h[y*N+x]+=amp*(mix(mix(table[Y+i],table[Y+j],fx),mix(table[Z+i],table[Z+j],fx),fy)-.5);
      }
    }
  }
  const p=(x,y)=>h[(y&511)*N+(x&511)];
  for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++){
    bytes[k++]=Math.max(0,Math.min(255,128+200*p(x,y)));
    bytes[k++]=128+1360*(p(x+1,y)-p(x-1,y));
    bytes[k++]=128+1360*(p(x,y+1)-p(x,y-1));
    bytes[k++]=255;
  }
  const t=new T.DataTexture(new Uint8Array(bytes.buffer),N,N);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}
window.createSky=function(scene,tex) {
  const colors={dawn:{value:0},dusk:{value:0},d:{value:0},time:{value:0},hero:{value:new T.Vector3()}};
  const skyU={...colors,a:{value:tex.ridge},b:{value:tex.alps},c:{value:tex.sunset},
    farm:{value:tex.farm},home:{value:tex.far||tex.home},groundMix:{value:0},end:{value:0},
    pan:{value:new T.Vector2()},scale:{value:.9}};
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:skyU,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.999,1.0);}`,
    fragmentShader:`uniform sampler2D a,b,c,farm,home;
      uniform float dawn,dusk,groundMix,scale,end;uniform vec2 pan;varying vec2 st;
      void main(){
        vec2 p=(st-.5)*scale+.5+pan;
        vec3 col=mix(texture2D(a,p).rgb,texture2D(b,p).rgb,dawn);
        col=mix(col,texture2D(c,p).rgb,dusk);
        if(groundMix>0.)col=mix(col,mix(texture2D(farm,p).rgb,texture2D(home,p).rgb,end),groundMix);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);

  const map=cloudsMap();
  const deck=new T.Mesh(new T.PlaneGeometry(2,2,84,210),new T.ShaderMaterial({
    uniforms:{...colors,mist:{value:map}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`uniform float d;uniform sampler2D mist;
    varying vec3 p; varying vec3 norm;varying float edge;
    float path(float z){return 5.4*sin(.0105*z)+2.6*sin(.022*z+.3);}
    float sizeAt(float z){return 8.65-2.65*smoothstep(.4,2.8,z/1170.)-1.15*pow(max(0.,cos(z*.041)),4.)*smoothstep(1170.,1340.,z);}
    float surface(float z){
      float q=z*.0805536578;
      return (1.44+.78*smoothstep(.44,1.34,z/1170.))*cos(q)+.51*sin(.47*q+.2)+.44*cos(q*.22);
    }
    void main(){
      float z=floor(d/.75)*.75-5.25+uv.y*157.5;
      float x=position.x*(sizeAt(z)+3.);
      edge=abs(x)/sizeAt(z);
      vec2 coord=vec2(x+path(z),z);
      float n=texture2D(mist,coord*.026).r-.5;
      float h=surface(z)-.018*x*x+n*(.87+edge*1.57)-smoothstep(.7,1.36,edge)*2.8;
      norm=normalize(vec3(.036*x,1.,(surface(z+.5)-surface(z-.5))));
      p=vec3(coord.x,h,z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xy,d-z,1.);
    }`,
    fragmentShader:`uniform sampler2D mist; uniform float d,time,dawn,dusk;uniform vec3 hero;
    varying vec3 p; varying vec3 norm;varying float edge;
    void main(){
      float z=p.z-d;
      vec2 q=p.xz*.039;
      vec3 n=texture2D(mist,q).rgb-.5;
      vec3 n2=texture2D(mist,q*2.9+vec2(.05,.11)+n.r*.12).rgb-.5;
      vec3 n3=texture2D(mist,q*8.5+n.rg*.035).rgb-.5;
      vec3 N=normalize(norm+vec3(-n.g-.44*n2.g-.21*n3.g,0.,n.b+.44*n2.b+.21*n3.b)*1.45);
      float light=dot(N,normalize(vec3(1.,.61,-.73)));
      float brightness=.46+.38*light+.76*n.r+.23*n2.r+.10*n3.r-.31*edge*edge;
      vec3 shade=mix(vec3(.34,.415,.63),vec3(.61,.34,.52),dusk);
      vec3 sun=mix(vec3(1.,.986,.917),vec3(1.,.80,.57),dawn*.39+dusk*.6);
      vec3 rgb=mix(shade,sun,smoothstep(-.23,1.05,brightness));
      rgb+=vec3(.09,.062,.033)*max(0.,light);
      float crest=abs(mod(p.z+39.,78.)-39.);
      float hit=exp(-.055*crest*crest)*(1.-smoothstep(.3,1.15,edge));
      rgb=mix(rgb,vec3(1.,.795,.35),hit*.40);
      rgb+=vec3(.23,.175,.071)*hit*exp(-1.4*crest*crest);
      vec2 toSeb=vec2((p.x-hero.x)*.82,z*.68);
      rgb*=1.-.28*exp(-dot(toSeb,toSeb)*1.36)*exp(-.46*hero.y);
      vec2 coords=fract(p.xz*vec2(.059,.076)+.1*n.gb);
      vec2 tiled=abs(coords-.5);
      float clouds=texture2D(mist,vec2(.13)+tiled*.64).x;
      rgb+=.09*(clouds-.55);
      rgb-=.055*vec3(1.,.86,.27);
      float density=(1.-smoothstep(.28,1.025,edge-.27*n.r-.11*n2.r))*(1.-smoothstep(22.,78.,z));
      gl_FragColor=vec4(rgb,density);
    }`
  }));
  deck.frustumCulled=false;deck.renderOrder=-30;scene.add(deck);

  // Staggered, depth-sorted billows. Each bank moves continuously past the camera.
  const plane=new T.PlaneGeometry(1,1,10,8);
  const banks=[];
  for(let i=0;i<54;i++){
    const mat=new T.MeshBasicMaterial({map:tex.cloud,transparent:true,depthWrite:false});
    const mesh=new T.Mesh(plane,mat);scene.add(mesh);
    banks.push(mesh);
  }
  function update(f,t,settings){
    const {d,x,air}=f,{field=0,end=false,fold=false,pan=0,pitch=0,zoom=.885,thermal=0}=settings;
    colors.d.value=d;colors.time.value=t;colors.hero.value.set(curve(d)+x,air,0);
    colors.dawn.value=ease((d-ZONE+118)/236);
    const dusk=colors.dusk.value=end?1:ease((d-2*ZONE+145)/290);
    skyU.groundMix.value=field;skyU.end.value=end?1:0;
    skyU.pan.value.set(pan,pitch);skyU.scale.value=zoom;
    deck.visible=!fold;
    for(let i=0;i<banks.length;i++){
      const mesh=banks[i], row=floor(i/2),side=i%2?1:-1;
      mesh.visible=!fold;
      if(fold)continue;
      const k=row%3,span=144,seed=floor((d+12-row*5.33)/span)+1;
      const z=seed*span+row*5.33-d-2*hash(i*2+3);
      const rand=hash(i+seed*37+11);
      const wx=k===1?23+rand*19:k===2?32+rand*25:9+rand*12;
      const px=curve(d+z)+(k===1?15+rand*9:k===2?29+rand*16:width(d+z)+rand*2.7)*side;
      const h=k===1?-.225*wx:k===2?(-.27+rand*.16)*wx:-.235*wx;
      mesh.position.set(px,wave(d+z)+h+.4*sin(i+t*.31)+thermal*1.7,-z);
      mesh.scale.set((i%7===0?-1:1)*wx,wx*(.39+.13*hash(i*3+10)),1);
      mesh.rotation.set(-.23,.1*side,(hash(i)*.26-.13)+sin(i+t*.13)*.03);
      mesh.material.opacity=ease((z+4)/8)*(1-ease((z-84)/45))*(k===0?.9:.98);
      mesh.material.color.setRGB(.81+.18*colors.dawn.value+.09*rand,.91-.17*dusk+.08*rand,1.04-.38*dusk);
      mesh.renderOrder=k===0?-28:-33;
    }
  }
  return update;
};
})();
