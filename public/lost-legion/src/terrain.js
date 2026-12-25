// Lost Legion | Caledonian road. All landscape geometry and detail fields are seeded.
// The track, strata, foliage and roadside props share one local coordinate frame.
(function(T){
'use strict';
const PI=Math.PI,TAU=PI*2,{min,max,floor,sin,cos,abs,sqrt,pow,exp}=Math;
const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
const hash=rng(8334),table=Float32Array.from({length:256*256},hash);
function noise(x,y,wrap=256){
  const a=floor(x),b=floor(y),ux=smooth(x-a),uy=smooth(y-b);
  const ii=a&(wrap-1),jj=(a+1)&(wrap-1),kk=(b&(wrap-1))*256,ll=((b+1)&(wrap-1))*256;
  return mix(mix(table[kk+ii],table[kk+jj],ux),mix(table[ll+ii],table[ll+jj],ux),uy);
}
function color(c){return new T.Color(c)}
function canvas(w,h,draw){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  const ctx=a.getContext('2d');draw(ctx,w,h);const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
class Batch {
  constructor(){this.p=[];this.c=[];this.u=[];this.i=[];}
  vertex(x,y,z,c,m=1,u=0,v=0){this.p.push(x,y,z);this.c.push(c.r*m,c.g*m,c.b*m);this.u.push(u,v);return this.p.length/3-1;}
  quad(a,b,c,d){this.i.push(a,b,d,b,c,d);}
  card(x,y,z,w,h,angle,col,r=1,lean=0,tip=1,side=0){
    const a=cos(angle)*w*.5,b=sin(angle)*w*.5,mid=.5*side,V=this.vertex(x-a,y,z-b,col,r,mid,0);
    this.vertex(x+a,y,z+b,col,r,.5+mid,0);this.vertex(x+a+lean,y+h,z+b,col,r*tip,.5+mid,1);this.vertex(x-a+lean,y+h,z-b,col,r*tip,mid,1);this.quad(V,V+1,V+2,V+3);
  }
  finish(root,mat,shadow=false,receive=true,skyNormal=false){
    if(!this.i.length)return null;
    const g=new T.BufferGeometry();g.setIndex(this.i);g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    if(skyNormal){const n=new Float32Array(this.p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new T.BufferAttribute(n,3));}
    else g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=receive;mesh.castShadow=shadow;root.add(mesh);
    this.p=this.c=this.i=this.u=null;return mesh;
  }
}
// Seamless weathering fields. Height drives chipped edge relief, open pores and slick clay.
function weathering(){
  const N=512,A=N*N,rough=new Uint8Array(A*4),normal=new Uint8Array(A*4),height=new Float32Array(A),r=rng(8932);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const t=j*N+i,u=i/N,v=j/N,g=r()-.5,a=noise(u*8,v*8,8),b=noise(u*16,v*16,16),c=noise(u*32,v*32,32),d=noise(u*64,v*64,64),e=noise(u*128,v*128,128),f=noise(u*256,v*256,256);
    const veins=abs(b*.5+c*.25+d*.19+e*.06-.56),crease=smooth(1-veins*15);
    const h=.32*a+.26*b+.17*c+.13*d+.08*e+.04*f;
    height[t]=.65*h+.08*e+.07*f+.095*g-.094*crease+.08*smooth((d-.61)*5);
    rough[4*t]=255*clamp(h*1.52-.23+.14*g);
    rough[4*t+1]=255*clamp(.14+h*.61+d*.14+e*.11-.14*crease+.15*g);
    rough[4*t+2]=255*clamp(.43*e+.4*f+.15*d+.5*g);
    rough[4*t+3]=255;
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i,x=(height[j*N+((i-1)&511)]-height[j*N+((i+1)&511)])*3.25,y=(height[((j-1)&511)*N+i]-height[((j+1)&511)*N+i])*3.25;
    const s=127/sqrt(x*x+y*y+1);normal[4*k]=128+x*s;normal[4*k+1]=128+y*s;normal[4*k+2]=128+s;normal[4*k+3]=255;
  }
  function data(arr){
    const m=new T.DataTexture(arr,N,N,T.RGBAFormat);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.anisotropy=4;m.needsUpdate=true;return m;
  }
  return {rough:data(rough),normal:data(normal)};
}
function plants(){
  const r=rng(901);
  const grass=canvas(768,256,(c,w,h)=>{
    for(let side=0;side<2;side++){
      const offset=side*w*.5;
      c.save();c.beginPath();c.rect(offset,0,w*.5,h);c.clip();
      for(let tuft=0;tuft<16;tuft++){
        let bx=offset+50+r()*280,bend=(r()-.45)*82;
        for(let b=0;b<22;b++){
          const x=bx+(r()-.5)*34,y=h+3,dx=(r()-.5)*125+bend,dy=(.15+pow(r(),1.5)*.83)*(side?196:250),sw=.4+r()*2.65;
          const value=92+r()*163;
          const g=c.createLinearGradient(x,y,x+dx,y-dy);g.addColorStop(0,'rgb(72,66,53)');g.addColorStop(.52,'rgb('+value+','+value+','+value+')');g.addColorStop(1,'white');
          c.fillStyle=g;c.beginPath();c.moveTo(x-sw,y);c.quadraticCurveTo(x+dx*.2,y-dy*.63,x+dx,y-dy);c.quadraticCurveTo(x+sw+dx*.29,y-dy*.6,x+sw,y);c.fill();
          if(side&&b%4===0){
            for(let n=0;n<11;n++){let q=(n-5)*2,ox=x+dx+q*dx/100;c.fillStyle=n%2?'#ffdbd1':'#ae877f';c.beginPath();c.ellipse(ox+(r()-.5)*8,y-dy-q,2.4+r()*1.9,3,.4,0,TAU);c.fill();}
          }
        }
      }c.restore();
    }
  });
  const pines=canvas(1024,512,(c,w,h)=>{
    for(let s=0;s<2;s++){
      const ox=s*512+256;
      function shoot(x,y,a,l,b,order,v){
        const x1=x+cos(a)*l,y1=y+sin(a)*l,shade=20+v*176;
        c.strokeStyle='rgb('+shade+','+shade+','+shade+')';c.lineWidth=b;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x1)/2,(y+y1)/2+l*.12,x1,y1);c.stroke();
        if(order>0){
          const n=order===2?16:6;
          for(let k=0;k<n;k++){
            let t=(k+r())/n,px=mix(x,x1,t),py=mix(y,y1,t)+l*.23*t*(1-t);
            shoot(px,py,a+(k%2?1:-1)*(.35+r()*.8),l*(.11+.38*r())*(1-t*.53),order===1?2+r()*3:b*.63,order-1,.3+r()*.8);
          }
        }
      }
      c.save();c.beginPath();c.rect(s*512,0,512,512);c.clip();c.fillStyle='#414141';c.fillRect(ox-4,10,8,495);
      for(let i=0;i<65;i++){
        let q=i/65,l=(.089+.92*pow(q,.81))*(66+143*r()),x=ox+(r()-.5)*12,y=10+q*423;
        shoot(x,y,i%2?.06+r()*.41:PI-.06-r()*.41,l,3+r()*5,2,.21+r()*.32);
      }c.restore();
    }
  });
  const ao=canvas(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'#000d');g.addColorStop(.5,'#0009');g.addColorStop(.77,'#0004');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const corona=canvas(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'#fff');g.addColorStop(.17,'#fff9');g.addColorStop(.49,'#fff2');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,w,h)});
  return {grass,pines,ao,corona};
}
function surface(kind,maps,wet){
  const track=kind<2&&window.LLtex?.ground;
  const relief=kind===0&&track&&window.LLtex.normal?window.LLtex.normal:maps.normal;
  if(track){for(const t of [track,relief]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;t.needsUpdate=true;}}
  const m=new T.MeshStandardMaterial({vertexColors:true,normalMap:relief,normalScale:new T.Vector2(kind===0?.65:.72,kind===0?.65:.72),roughness:.85});
  m.customProgramCacheKey=()=> 'Caledonian'+kind;
  m.onBeforeCompile=shader=>{
    shader.uniforms.soil={value:maps.rough};shader.uniforms.rain=wet;
    if(track)shader.uniforms.track={value:track};
    shader.fragmentShader='uniform sampler2D track;uniform sampler2D soil;uniform float rain;\n'+shader.fragmentShader;
    const field=kind===0?`
      vec2 P=vec2(vNormalMapUv.x-vNormalMapUv.y,vNormalMapUv.x+vNormalMapUv.y)*1.97990;
      vec3 largeN=texture2D(soil,P*vec2(.079,.046)).rgb;
      vec3 noiseN=texture2D(soil,vNormalMapUv).rgb;
      vec3 fineN=texture2D(soil,vNormalMapUv*3.1).rgb;
      float warp=(largeN.x-.5)*.29;
      float x=abs(P.x)+warp+.041*(noiseN.g-.5);
      float path=1.-smoothstep(4.6,6.,x);
      float wheel=exp(-pow(abs(x-2.8)*3.,2.))+.7*exp(-pow(abs(x-3.54)*3.8,2.))+.38*exp(-pow(abs(x-.85)*4.,2.));
      float water=smoothstep(.751,.809,.68*largeN.x+.3*noiseN.x+.07*fineN.y+.27*wheel+rain*.128)*path;
      float wet=clamp(.26*rain+.36*wheel+water,0.,1.)*path;
      float fleck=smoothstep(.72,.83,noiseN.b+.12*fineN.b);
      vec3 dry=diffuseColor.rgb*(.18+.51*largeN.x+.64*noiseN.g+.35*fineN.g+fleck*.24);
      dry*=mix(vec3(.62,.77,.63),vec3(1.),smoothstep(.31,.59,largeN.g+path*.11));
      dry*=.79+.21*path;
      ${track?'dry*=.068+texture2D(track,vNormalMapUv).rgb*9.47;':''}
      diffuseColor.rgb=mix(dry,dry*vec3(.44,.47,.58),wet);
    `:`
      vec3 weather=texture2D(soil,vNormalMapUv).rgb;
      vec3 speck=texture2D(soil,vNormalMapUv*3.3).rgb;
      float vein=smoothstep(.62,.67,weather.x+speck.y*.13);
      float wet=rain*.62;
      diffuseColor.rgb*=(.055+.84*weather.g+.59*speck.g+.16*vein+.15*speck.b)*(1.-wet*.37);
      ${track?'float inclusion=dot(texture2D(track,vNormalMapUv*.53).rgb,vec3(2.33)); diffuseColor.rgb*=.32+inclusion; diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.81,.24),smoothstep(.65,.88,.68*weather.r+.49*speck.g));':''}
      ${kind===2?'float knot=texture2D(soil,vNormalMapUv*vec2(1.53,.35)).r; diffuseColor.rgb*=.56+.71*knot+.17*sin(vNormalMapUv.x*230.+knot*4.);':''}
    `;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+field)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.84,.155,wet);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,wet*.93));');
  };
  return m;
}
function wind(tex,alpha,clock,amp){
  const m=new T.MeshLambertMaterial({vertexColors:true,map:tex,side:T.DoubleSide,alphaTest:alpha});
  m.customProgramCacheKey=()=> 'wind'+amp;
  m.onBeforeCompile=s=>{
    s.uniforms.windClock=clock;
    s.vertexShader='uniform float windClock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+='+amp+'*uv.y*uv.y*(sin(windClock*2.1+position.x*.33+position.z*.8)+.42*sin(windClock*3.55+position.z*1.93));');
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);');
  };return m;
}
// Split and weathered strata. The darkness near each bed and the moss at its crown
// are per-vertex, so the stone can pick up the moving key light independently.
function crag(batch,r,x,y,z,sx,h,sz,c,detail=0,lean=0,moss=.22){
  const n=detail===2?10:detail===1?7:5,ang=r()*PI,shear=(r()-.5)*.32,deep=r()*10;
  const f=detail===2?[0,.1,.46,.56,.91,1]:detail===1?[0,.73,1]:[0,1];
  const thickness=detail===2?[1.04,1,.95,.86,.81,.58]:detail===1?[1.01,.91,.56]:[1,.49];
  let ring=[];
  for(let j=0;j<n;j++){
    const a=ang+TAU*(j+r()*.42)/n,irregular=.72+r()*.46;
    ring.push([sx*cos(a)*irregular,sz*sin(a)*irregular,r()*.20,.72+.47*r()]);
  }
  for(let i=0;i<f.length;i++){
    let q=f[i],bright=(i===0?.42:i===f.length-1?1.28:i===3?.67:.91);
    for(let j=0;j<n;j++){
      const v=ring[j],sc=thickness[i]*(.935+.13*r()),X=v[0]*sc+q*lean,Y=h*(q+v[2]+r()*.054)+v[0]*shear-(detail&&i===0?sx*.63:0),Z=v[1]*sc;
      let shade=c;
      if(i===f.length-1&&moss>0)shade=c.clone().lerp(color(0x54511d),moss*(.15+.85*r()));
      const id=batch.vertex(x+X,y+Y,z+Z,shade,bright*v[3],deep+(.46*X+.35*Z),.46*Y-.19*Z+.28*X);
      if(i){let o=(j===n-1?1-n:1);batch.quad(id-n,id,id+o,id-n+o);}
    }
  }
  const top=batch.vertex(x+lean,y+h*1.09,z,c,1.15,deep+.46*lean,.46*h+.28*lean);
  for(let j=0;j<n;j++)batch.i.push(top,top-n+((j+1)%n),top-n+j);
}
// Tapered wood, lashings and fractured branches, arbitrary axes.
function rod(batch,x,y,z,X,Y,Z,a,b,c,n=6,base=.58,end=1){
  let dx=X-x,dy=Y-y,dz=Z-z,h=sqrt(dx*dx+dy*dy+dz*dz);if(h<.001)return;
  dx/=h;dy/=h;dz/=h;let ux=dz,uy=0,uz=-dx,ul=sqrt(ux*ux+uz*uz);
  if(ul<.001){ux=1;uz=0;ul=1;}ux/=ul;uz/=ul;
  const vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux,id=batch.p.length/3;
  for(let k=0;k<=n;k++){
    const t=k*TAU/n,q=cos(t),s=sin(t),cx=ux*q+vx*s,cy=uy*q+vy*s,cz=uz*q+vz*s;
    const d=batch.vertex(x+a*cx,y+a*cy,z+a*cz,c,base,k/n,h*.26);
    batch.vertex(X+b*cx,Y+b*cy,Z+b*cz,c,end,k/n,0);
    if(k)batch.quad(d-2,d,d+1,d-1);
  }
  for(let j=2;j<n;j++)batch.i.push(id+1,id+j*2-1,id+j*2+1);
}
function slab(batch,x,y,z,w,h,d,c,tilt=0,sc=1){
  const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  for(const a of [[0,3,2,1],[4,5,6,7],[1,2,6,5],[0,4,7,3],[3,7,6,2],[0,1,5,4]]){
    const v=batch.p.length/3;
    for(const j of a){
      const [X,Y,Z]=p[j];batch.vertex(x+X*w*.5,y+Y*h*.5+tilt*X,z+Z*d*.5,c,Y===1?1:.51,(Z+Y*.11)*sc,(X*.23+Y*.08)*sc);
    }
    batch.quad(v,v+1,v+2,v+3);
  }
}
function contact(batch,x,y,z,rx,rz,c){
  const v=batch.vertex(x-rx,y,z+rz,c,1,0,0);
  batch.vertex(x+rx,y,z+rz,c,1,1,0);batch.vertex(x+rx,y,z-rz,c,1,1,1);batch.vertex(x-rx,y,z-rz,c,1,0,1);
  batch.quad(v,v+1,v+2,v+3);
}
function growPine(bark,needles,r,x,y,z,h,radius,dead,far){
  const col=color(0x433a36).multiplyScalar(.62+.8*r()),slope=(r()-.5)*.12;
  const X=x+slope*h,Y=y+h;
  rod(bark,x,y-.23,z,X,Y,z,radius,.025,col,far?5:9,.33,1);
  if(!far){
    for(let j=0;j<5;j++){
      const a=TAU*j/5;rod(bark,x,y+.83,z,x+cos(a)*.76,y-.17,z+.76*sin(a),radius*.57,.045,col,5,.77,.43);
    }
    for(let j=0;j<16;j++){
      const t=.13+r()*.69,xx=x+t*h*slope,yy=y+h*t,a=j*2.4+r()*.42,l=(.28+r()*1.91)*(1-.6*t),dir=dead?.32+r()*.52:r()*.36-.23;
      const ex=xx+cos(a)*l,ey=yy+dir*l,ez=z+sin(a)*l,rad=radius*(.08+.22*r());
      rod(bark,xx,yy,z,ex,ey,ez,rad,.014,col,4,.7,.73);
      if(dead||r()<.35){
        const z1=z+sin(a)*l*.56;
        rod(bark,mix(xx,ex,.56),mix(yy,ey,.56),z1,ex+.21,ey+.38+r()*.26,z1+.36,rad*.59,.008,col,4,.67,.95);
      }
    }
  }
  if(!dead){
    const w=h*(.4+r()*.32),ch=h*(.6+r()*.28),tint=color(0x405647).multiplyScalar(.62+r()*.7);
    const lean=slope*ch;for(let j=0;j<(far?1:3);j++){
      const a=far?0:(j-1)*.97+r()*.29;
      needles.card(X-lean,Y-ch,z,w,ch,a,tint,1,lean,1.4,r()<.5?0:1);
    }
  }
}
// Slate beds tilt along the road and break into irregular ledges. Independent
// per-face normals leave a fine bevel on each shelf instead of rounded stones.
function shale(out,r,side,x,z,dz,h){
  const n=4+floor(3*r()),bands=2+floor(2*r()),slope=(r()-.49)*.52;
  const xx=[],zz=[],yy=[],c=color(r()<.45?0x464443:0x484f53);
  for(let i=0;i<=n;i++){
    const t=i/n;xx.push(x+side*(.49*r()-.23+.24*abs(2*t-1)));
    zz.push(z-dz*t);yy.push(.17*r()+slope*(t-.5));
  }

  for(let k=0;k<bands;k++){
    const layer=(k+1)/bands,delta=.4*r()-.18;
    const deep=c.clone().multiplyScalar(.53+r()*.4);
    const moss=color(0x454823).lerp(c,.24*r());
    let row=[];
    for(let j=0;j<=n;j++){
      const top=h*layer+yy[j],base=h*(layer-1/bands)+yy[j]-.06;
      const edge=xx[j]+side*(delta+.21*r()+.19*layer);
      const f=[ [edge+.19*side,k?base-.045:-.32,.19,deep],
                [edge-.03*side,base+.051,.59,deep],
                [edge+.032*side,top-.076-.07*r(),1.23,deep],
                [edge+.19*side,top,1.21,k===bands-1||r()<.32?moss:deep],
                [side*8.3,top-.02,.69,moss] ];
      row.push(f);
    }
    for(let j=0;j<n;j++)for(let i=0;i<4;i++){
      const start=out.p.length/3;
      for(let [a,b] of [[j,i],[j+1,i],[j+1,i+1],[j,i+1]]){
        const [X,Y,m,col]=row[a][b];
        out.vertex(X,Y,zz[a],col,m,(zz[a]+X*.23)*.41,Y*.58+X*.28);
      }
      if(side<0)out.quad(start,start+1,start+2,start+3);else out.quad(start+3,start+2,start+1,start);
    }

  }
}
function buildWild(level,root,mats){
  const r=rng(69174+211*level),pine=level===1,moor=level===2,bridge=level===3,fog=level===4,wall=level===5;
  const arch=[0,21.3,33.7,33.7,27.5,21.3][level];
  const road=new Batch(),stone=new Batch(),shadows=new Batch(),grass=new Batch(),bark=new Batch(),needles=new Batch(),gravel=new Batch();
  const slate=color(0x504d48),dark=color(0x423d3a),greystone=color(0x545961),moss=color(0x514d32),soil=color(0x685948),shade=color(0);
  function ledge(z,x){return smooth((9.8+1.7*sin(x*23)-abs(-z-arch))*.47);}
  function high(x,z){
    const u=abs(x),side=x<0?-1:1,k=noise(x*.18,z*.21),v=noise(x*.54,z*.6);
    if(u<5.35)return -.012;
    if(bridge&&z>-57&&u<7.78)return -2.9;
    const raised=ledge(z,side);
    let base=(pine?1.28:fog?.68:moor?.17:.55)+(moor?.79:1.32)*k+.44*v;
    base+=smooth((u-8.9)*.35)*(pine?4.7:fog?3.8:moor?2.45:3.17)*noise(x*.065,z*.089);
    let toe=.83*(noise(x*.16,z*.2)-.46)*(1-raised);
    let crown=smooth((u-5.27+toe)*.39),rockRise=mix(base,3.255,raised*(1-smooth((u-10)*.4)));
    if(!moor&&u>10)rockRise+=.09*(u-10);
    let earth=crown*rockRise;
    if(u>10&&moor)earth*=.77;
    if(z<-45&&!bridge)earth*=.3+.7*smooth((z+75)/30);
    return earth-.01+(noise(x*1.97,z*2.21)-.5)*.21*crown*(1-raised);
  }
  const half=[.55,1.1,1.76,2.27,2.81,3.3,3.85,4.3,4.69,5.05,5.35];
  for(let k=1;k<26;k++)half.push(5.35+k*.214);
  half.push(11.1,11.7,12.4,13.2,14.4,15.81,17.5,19.67,22.5,26.2,31.1,35.7,41);
  const Xs=half.map(x=>-x).reverse().concat(0,half);
  for(let j=0;j<=157;j++){
    let z=4-j*.45-max(0,j-111)*.52;
    for(let i=0;i<Xs.length;i++){
      const x=Xs[i],a=abs(x),n=noise(x*.3,z*.33),d=noise(x*.9,z*.88),k=noise(x*.12,z*.11);
      let y=high(x,z),col=soil.clone().lerp(dark,.2+k*.51).lerp(moss,smooth((a-3.91+.92*n)*.69));
      if(moor)col.lerp(color(0x85694c),.27);
      const darken=smooth((a-4.4)/2.85)*(1-smooth((a-7)*.77));
      let weight=(.64+(.51*n+.32*d)+.39*(k-.5))*(1-.65*darken);
      let canopy=noise(x*.28,z*.19)*.61+noise(x*.72,z*.38)*.28+.11*d;
      if(pine||fog||wall)weight*=.63+.37*smooth((canopy-.27)*2.91);
      if(bridge&&z>-57&&a<5.6)y=-2.9;
      if(a<5.35&&!bridge)y+=(n-.5)*.019+(d-.5)*.016;
      const v=road.vertex(x,y,z,col,weight*(1-.34*smooth((a-4.24)*.73)*(1-smooth((a-6.65)*.93))),(x-z)*.252538,(-x-z)*.252538),N=Xs.length;
      if(i&&j)road.quad(v-N-1,v-N,v,v-1);
    }
  }
  road.finish(root,mats.earth,false,true);
  function oneRock(x,y,z,size,detail=1){
    let h=size*(.44+r()*.75),sx=size*(.58+r()*.39),sz=size*(.5+r()*.77),c=(r()<.49?slate:greystone).clone().multiplyScalar(.41+r()*.57);
    const heel=abs(x)>5.21?(1.05+1.25*noise(x,z)):0;
    crag(stone,r,x,y-.38*h-heel*size,z,sx,h+heel*size*.84,sz,c,detail,(r()-.5)*sx*.42,.41);
  }
  for(let side of [-1,1]){
    // Angular, projecting ledge fronts supporting the enemies' foot line.
    for(let z=-4;z>-61;z-=1.27+r()*.99){
      const x=side*(7.47+r()*.37),h=high(side*8.65,z)-.12;
      if(moor&&abs(z+arch)>8.7&&noise(z,side*3)>.21)continue;
      if(!bridge){
        crag(stone,r,x,-.18,z,1.04+r()*.61,h*(abs(z+arch)<9?.877:1.12),1.2+r()*.73,(r()<.48?slate:greystone).clone().multiplyScalar(.43+r()*.49),2,.39*side,.6);
        for(let j=0;j<3;j++){
          const X=side*(6.45+r()*.71),Z=z+r()*1.64,s=.45+r()*.72;
          oneRock(X,high(X,Z)-.11,Z,s,2);
        }
      }
      for(let j=0;j<3;j++){
        let X=side*(10.9+r()*6.4),Z=z+r()*2.26,s=.74+r()*(pine?3.51:2.72);
        if(abs(arch+Z)<11)X=side*max(abs(X),10.2+1.33*s);
        if(!bridge||r()<.36)oneRock(X,high(X,Z),Z,s,2);
      }
    }
    if(!bridge){
      // Break the banks into bands of scree and clumps of long grass.
      for(let j=0;j<(moor?286:422);j++){
        let z=-r()*58,x=(4.89+2.46*r()+.67*(noise(z*.33,side*5)-.5))*side,size=.105+.55*pow(r(),2);
        if(abs(x)<5.04)size*=.37;
        oneRock(x,high(x,z),z,size,1);
      }
      for(let j=0;j<(moor?3300:2760);j++){
        const z=-.5-r()*61,x=(4.26+pow(r(),1.61)*8+.77*(noise(z*.35,6*side)-.5))*side,u=abs(x),a=noise(x*1.9,z*.62),b=noise(x*.77,z*.48);
        if((u<5.18&&a<.36+.47*(5.18-u))||b<.2)continue;
        let y=high(x,z),h=(.18+r()*.47)*(.54+a)*min(1,max(.17,(u-4.21)*1.02));
        if(u>8&&u<10&&ledge(z,side)>.9)h*=.41;
        const heather=moor&&b>.63, c=color(heather?0x984c5e:moor?0xb3924d:pine?0x747b40:fog?0x758057:0x756c43).lerp(moss,.36*r()).multiplyScalar(.6+r()*.87);
        for(let n=0;n<(u<7.5?2:1);n++)grass.card(x,y-.067,z,h*(1.78+r()*.93),h,(n===0?.43:1.28)+(r()-.5)*1.05,c,1,.045,1.58,heather?1:0);
      }
    }
    const count=pine?163:moor?26:bridge?41:fog?105:59;
    if(!bridge){
      const local=rng(9383+level*94+side);
      const sprout=rng(7353+level*34+side);
      for(let k=0;k<320;k++){
        const x=side*(4.59+sprout()*2.29),z=-sprout()*45,base=high(x,z)-.033;
        const h=(.13+.46*sprout())*clamp(abs(x)-4.42),tone=color(moor?0xa79c5a:0x647839);
        for(let j=0;j<8;j++){
          const a=sprout()*TAU,u=x+cos(a)*.07,v=z+sin(a)*.08;
          const rise=(.35+sprout()*.63)*h,d=.4*h*sprout();
          const id=grass.vertex(u-.013,base,v,tone,.42,.23,.15);
          grass.vertex(u+.013,base,v,tone,.42,.23,.15);
          grass.vertex(u+cos(a)*d,base+rise,v+sin(a)*d,tone,1.71,.23,.15);
          grass.i.push(id,id+1,id+2);
        }
      }
      for(let z=-5;z>-54;){
        const dz=2.1+local()*3.65,x=side*(6.05+.96*local()),height=high(8.61*side,z-dz*.5);
        if((pine||wall||abs(arch+z)<10||fog)&&local()>.12)
          shale(stone,local,side,x,z,dz*1.18,height*(.73+.26*local()));
        z-=dz;
      }
      for(let i=0;i<(pine?15:fog?11:moor?1:5);i++){
        let z=-9-44*local(),x=side*(10.3+1.58*local()),h=1.89+5.49*local();
        growPine(bark,needles,local,x,high(x,z),z,h,h*.015,false,false);
      }
    }
    for(let j=0;j<count;j++){
      const near=j<count*.22,x=side*((moor?15:10.64)+(near?3.7:20)*r()),z=-8-r()*69,h=(6.3+11*r())*(moor?.45:1);
      growPine(bark,needles,r,x,high(x,z),z,h,h*(.009+r()*.009),r()<(wall?.51:bridge?.72:.105),!near||z<-43);
    }
  }
  if(!bridge){
    for(let j=0;j<2050;j++){
      const z=-r()*48,x=(r()>.5?1:-1)*(r()>.62?5.31*r():4.61+1.26*(r()-.35)+.76*(noise(z*.56,1.6)-.5));
      const size=.016+pow(r(),3.8)*(.063+(abs(x)>4?.16:0)),w=size*(.67+r()*.59),l=size*(.64+r()*.51);
      const y=high(x,z),h=size*(.26+.58*r());
      crag(gravel,r,x,y-.31*h,z,w,h,l,(r()>.65?slate:dark).clone().multiplyScalar(.57+r()*.94),0,.009,0);
      if(size>.044&&abs(x)<5.47)contact(shadows,x-.14*w,max(.004,y+.015),z,1.8*w,1.77*l,shade);
    }
  }
  stone.finish(root,mats.stone,true,true);gravel.finish(root,mats.stone,false,true);
  grass.finish(root,mats.grass,false,true,true);shadows.finish(root,mats.ao,false,false);
  bark.finish(root,mats.bark,true,true);needles.finish(root,mats.needles,false,true,true);
}
// Diverging flame tongues move up each card, with a broader, depth-tested corona.
function fires(maps,clock){
  const flame=new T.ShaderMaterial({
    uniforms:{phase:clock,detail:{value:maps.rough}},
    vertexShader:`attribute vec3 color;
      varying vec3 tint; varying vec2 st; varying float fade;
      void main(){
        st=uv; tint=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(1.,6.,-p.z)*(1.-smoothstep(22.,63.,-p.z));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`uniform float phase;uniform sampler2D detail;
      varying vec3 tint;varying vec2 st;varying float fade;
      void main(){
        float time=phase+tint.b;
        vec2 uv=vec2(st.x*4.,st.y);
        float a=uv.x-1.;float b=uv.y;
        float w=texture2D(detail,vec2(.14*a,.2*b-time*.43)).r;
        float bend=(texture2D(detail,vec2(.08*a+time*.12,.19*b-time*.32)).r-.5)*.83*b;
        float q=abs(a+bend-.18*b);
        float h=b+.26*(w-.34);
        q+=.079*(.25+b)*sin(time*7.2-9.*b+11.*a)+.15*(w-.54);
        float core=1.-smoothstep(.44,.7,h*.64+q*1.53);
        float outer=1.-smoothstep(.6,.8,h*.77+q*.99);
        float g=exp(-q*q*4.-(b-.22)*(b-.22)*4.);
        float start=smoothstep(0.,.09,b);
        vec3 c=vec3(1.,.19,.016)*(outer+.39*g)+vec3(1.,.88,.32)*core;
        float edge=(1.-smoothstep(.73,1.,abs(a)))*(1.-smoothstep(.82,.993,b));
        gl_FragColor=vec4(c,start*edge*fade*tint.r*(.61+.55*w));
      }`,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide
  });
  flame.forceSinglePass=true;return flame;
}
function fortify(level,root,mats){
  const bridge=level===3, r=rng(80218),wood=new Batch(),iron=new Batch(),fire=new Batch(),glow=new Batch();
  const oak=color(0x74513b),charcoal=color(0x463932),gold=color(0x9e6a3d),metal=color(0x352e28),rope=color(0x967b59);
  function burn(x,y,z,h,k=1){
    let c=color(0xffffff);c.r=k;c.b=95*r();
    fire.card(x,y-h*.04,z,h*.92,h,0,c);
    glow.card(x,y-h*.71,z,h*2,h*2,.01,color(0xff5217),k*.72);
    for(let j=1;j<7;j+=2)glow.u[glow.u.length-1-j]*=2;
  }
  function torch(x,y,z,h,k){
    rod(wood,x,y,z,x,y+h,z,.095,.082,charcoal,8);
    rod(iron,x,y+h-.28,z,x,y+h,z,.09,.165,metal,7);
    for(let j=0;j<3;j++)rod(iron,x,y+h-.1+j*.046,z,x,y+h-.078+j*.046,z,.155,.16,gold,8);
    burn(x,y+h-.045,z,k);
  }
  if(bridge){
    // Split planks on broad stringers. Nail heads and charred ends pick up raking light.
    slab(wood,0,-.29,-26,12.48,.52,60,charcoal);
    for(let z=3;z>-56.7;){
      const len=.29+r()*.21,split=r()*4-2;
      for(let s of [-1,1]){
        const width=6.19-s*split, x=split+s*width*.5;
        slab(wood,x,-.112+r()*.015,z,width,.194,len-.015,oak.clone().multiplyScalar(.64+.65*r()),.012*(r()-.5),.9+r()*.29);
        for(let xx of [split+s*.21,s*4.81])rod(iron,xx,-.022,z,xx,.005,z,.031,.029,metal,6);
      }
      z-=len;
    }
    for(let s of [-1,1]){
      const x=s*6.03;
      for(let j=0;j<18;j++){
        const z=2-j*3.44, top=1.44+r()*.28;
        slab(wood,x,-.21,z,.33,3.61,.33,charcoal);
        rod(wood,x,1.61,z,x,1.83,z,.226,.056,oak,4);
        for(let d=0;d<4;d++)rod(wood,x,1.2+d*.047,z,x,1.235+d*.047,z,.251,.252,rope,9);
        for(let y of [.4,1.12])slab(wood,x,y,z-1.72,.17,.16,3.47,charcoal,.04);
        rod(wood,x,.2,z,x,1.1,z-3.44,.085,.085,oak);
        rod(wood,x,1.1,z,x,.2,z-3.44,.085,.085,oak);
        if((j+(s>0?1:0))%3===0){
          torch(x,1.51,z,.78,1.32);
          for(let n=0;n<5;n++){
            const zz=z-r()*2.6,h=.85+r()*1.87;
            burn(x-.14*s,n%2?1.05:.12,zz,h,.78);
            if(n%2===0)rod(wood,x,.2,zz,x+r()*.33,1.3+r()*.61,zz-.65,.25,.12,charcoal,5);
          }
        }
      }
      // Raised timber walkway for the ledge archers.
      for(let j=0;j<7;j++){
        const zz=-23-j*3.17;
        slab(wood,8.93*s,3.07,zz,2.96,.35,3.2,oak);
        for(let xx of [7.62,10.1]){
          slab(wood,xx*s,.17,zz+1.53,.39,6.43,.33,charcoal);
          rod(wood,xx*s,-.54,zz+1.51,xx*s,2.9,zz-1.66,.159,.159,oak);
        }
        slab(wood,8.93*s,2.73,zz+1.53,3.36,.31,.37,charcoal);
        if(j%3===0)torch(s*10.07,3.22,zz,1.06,.88);
      }
    }
  }else{
    // A line of abandoned frontier stakes and the opening to a silent outpost.
    for(let s of [-1,1]){
      for(let j=0;j<10;j++){
        const z=-6-j*5.45;
        torch(s*5.98,.21,z,1.8+.56*r(),1.02+r()*.42);
        if(j%3===0){
          const x=s*5.77;
          for(let k=0;k<4;k++){
            const xx=x+s*r()*.31,zz=z-k*.41-.43,h=1.3+r()*.59;
            rod(wood,xx,-.43,zz,xx+s*.14,h,zz-.24,.159,.115,charcoal);
            rod(wood,xx+s*.14,h,zz-.24,xx+s*.16,h+.32,zz-.29,.115,.015,rope);
          }
          rod(wood,x+.11*s,.92,z-.42,x+.11*s,1,z-1.86,.12,.11,oak);
        }
      }
      for(let k=0;k<35;k++){
        const x=(5.3+k*.49)*s,z=-54+.1*r(),h=4.91+r()*.56;
        rod(wood,x,-.55,z,x,h,z,.296,.255,oak.clone().multiplyScalar(.52+r()*.66),7);
        rod(wood,x,h,z,x,h+.56,z,.25,.018,rope,7);
      }
      torch(s*5.38,3.81,-53.4,1.86,1.51);
      for(let y of [1.7,4.01])slab(wood,s*13.58,y,-53.72,17.19,.3,.26,charcoal);
    }
  }
  wood.finish(root,mats.bark,true,true);
  iron.finish(root,mats.metal,false,true);
  fire.finish(root,mats.flame,false,false);
  glow.finish(root,mats.glow,false,false);
}

// At long range the atmospheric color converges on the matching pixel of the sky
// plate. A flat fog color would burn pale silhouettes into the distant tree line.
function tieHorizon(m,plate){
  if(!plate?.material?.map)return;
  const modify=m.onBeforeCompile;
  m.onBeforeCompile=shader=>{
    modify(shader);
    shader.uniforms.valleyPlate={get value(){return plate.material.map}};
    shader.uniforms.valleyPosition={value:plate.position};
    shader.uniforms.valleySize={value:plate.scale};
    shader.uniforms.valleyTint={value:plate.material.color};
    shader.vertexShader='varying vec3 valleyRay;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvalleyRay=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;');
    shader.fragmentShader='uniform sampler2D valleyPlate; uniform vec3 valleyPosition,valleySize,valleyTint; varying vec3 valleyRay;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        vec3 center=valleyPosition-cameraPosition;
        vec2 p=(valleyRay.xy*center.z/min(-.01,valleyRay.z)-center.xy)/valleySize.xy+.5;
        vec3 farSky=linearToOutputTexel(texture2D(valleyPlate,p)*vec4(valleyTint,1.)).rgb;
        float skyBlend=smoothstep(9.,30.,vFogDepth);
        float attenuation=1.-exp(-.73*fogDensity*fogDensity*vFogDepth*vFogDepth);
        vec3 haze=mix(fogColor,farSky,skyBlend);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,max(attenuation,smoothstep(30.,53.,vFogDepth)));
      #endif
    `);
  };
}
window.makeTerrain=function(scene,plate=scene.getObjectByProperty('renderOrder',-1000)){
  const root=new T.Group();root.name='Caledonian march';scene.add(root);
  const maps=weathering(),tex=plants(),clock={value:0},wet={value:0};
  const mats={
    flame:fires(maps,clock),metal:new T.MeshStandardMaterial({metalness:.71,roughness:.4,vertexColors:true}),
    glow:new T.MeshBasicMaterial({map:tex.corona,vertexColors:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:.85}),
    earth:surface(0,maps,wet),stone:surface(1,maps,wet),bark:surface(2,maps,wet),
    grass:wind(tex.grass,.24,clock,.049),needles:wind(tex.pines,.41,clock,.094),
    ao:new T.MeshBasicMaterial({map:tex.ao,transparent:true,depthWrite:false,opacity:.64})
  };
  for(const m of [mats.earth,mats.stone,mats.bark,mats.grass,mats.needles])tieHorizon(m,plate);
  let current=0;
  function update(s){
    if(current!==s.level){
      current=s.level;root.traverse(o=>{if(o.geometry)o.geometry.dispose()});root.clear();
      wet.value=current===5?1:current===4?.46:current===2?.16:.32;
      buildWild(current,root,mats);
      if(current===3||current===5)fortify(current,root,mats);
    }
    root.position.z=s.distance;clock.value=s.reduce?0:s.t;
  }
  return {update};
};
})(THREE);
