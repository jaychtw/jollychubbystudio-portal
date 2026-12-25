/* Kapo | anatomical mesh, plumage and procedural flightless gait. -Z forward.
   Plumes are laid along local growth directions. Two fitted surfaces carry the
   folded and outstretched geometry of each primary, secondary and covert. */
(() => {
  'use strict';
  const T=THREE, V=(...v)=>new T.Vector3(...v), C=x=>new T.Color(x), {sin,cos,abs,sqrt,pow,PI,exp}=Math;
  const lerp=(a,b,u)=>a+(b-a)*u, clamp=x=>Math.min(1,Math.max(0,x)), sm=x=>clamp(x)**2*(3-2*clamp(x));
  let seed=53, atlas;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const between=(a,b)=>lerp(a,b,rand());
  // One linear, mipmapped vane atlas shared by all birds. First row is down,
  // then speckled contour feathers, wing coverts, and barred flight feathers.
  function plumageMap(){
    if(atlas)return atlas;
    const n=192,w=4*n, pixels=new Uint8Array(w*w*4);
    for(let k=0;k<16;k++){
      const kind=k>>2, phase=k%4;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const p=4*((kind*n+j)*w+(k%4)*n+i);
        const u=(i+.5)*2/n-1, a=abs(u), v=(j+.5)/n;
        const b=v-(.075+(3-kind)*.105)*a*(1.35-.35*a)+.009*sin(9*u+10*v);
        const barb=sin(b*(kind===3?774:376)+3*sin(u*2))*.13+sin(b*202+u*8)*.075+between(-.084,.084);
        const flick=.58*sin(b*17+u*4+phase*11)+.32*sin(b*57+u*16+phase*6)
          +.20*sin(b*93+u*13+phase*39)+.14*sin(b*27+u*30)+barb*.91;
        // Dark transverse bars follow the arched vane. Narrow buff markings
        // survive mip filtering on the smaller coverts and rump.
        const wave=sin((v-.031*u*u+.006*sin(u*9+phase))*(kind===3?37:18)+.45*phase+.18*flick);
        const mark=sm((wave+.25+.21*flick)*1.24);
        const spot=kind===0?.86+.12*flick:kind===3?.24+.57*mark:
          kind===2?.26+.43*mark+.16*sm(flick+.6):
          .39+.45*sm((.46-flick)*.95)+.20*sm(.63+.6*sin(20*b+phase));
        const vane=(1+barb*.82)*spot*(.72+.28*sm(v*2.2))*(1-.27*a*a)
          *(1-.14*sm((v-.93)*14))+.2*sm((v-.937)*16)*(kind>1?1:0);

        const shaft=kind===0?0:exp(-a*a*1100)*(.7-.51*v);
        const f=vane+shaft;
        pixels[p]=Math.min(255,(f+.107*(1-spot))*230);
        pixels[p+1]=Math.min(255,f*235);
        pixels[p+2]=Math.min(255,(f+.04*(1-spot))*214);
        pixels[p+3]=(v<.82||v<.999-(kind===3?.012:.025)*(1+sin((u*77-v*56)*1.6))-.011*rand())?255:0;
      }
    }
    atlas=new T.DataTexture(pixels,w,w);
    atlas.anisotropy=4;atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
    atlas.needsUpdate=true; return atlas;
  }
  function group(parent,...p){const g=new T.Group();parent.add(g);if(p.length)g.position.set(...p);return g;}
  function mesh(parent,g,m){const obj=new T.Mesh(g,m);parent.add(obj);obj.castShadow=true;return obj;}
  function material(color,roughness=.75){return new T.MeshStandardMaterial({color,roughness})}
  function ellipsoid(parent,pos,r,m,tilt=0,seg=22){
    const o=mesh(parent,new T.SphereGeometry(1,seg,Math.round(seg*.7)),typeof m==='number'?material(m):m);
    o.position.set(...pos);o.scale.set(...r);o.rotation.x=tilt;return o;
  }
  function batch(){
    const xyz=[],uv=[],index=[],rgb=[],alt=[];
    function point(a,c,u=0,v=0,b){
      xyz.push(...a.toArray());rgb.push(c.r,c.g,c.b);uv.push(u,v);if(b)alt.push(...b.toArray());
    }
    function patch(n,m,f,reverse=false){
      let offset=xyz.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        f(i/n,j/m,j,i);
        if(i&&j){const e=offset+j*(n+1)+i,a=e-n-2,b=a+1,c=e-1;
          if(reverse)index.push(a,c,b,b,c,e);else index.push(a,b,c,b,e,c);
        }
      }
    }
    // Arc: (s along shaft, x across vane, normalized width, curvature)
    function plume(kind,col,fn,n=4,m=5,opened,tip=.07){
      const k=Math.floor(rand()*4),r=between(.79,1.10), sx=rand()>.5?-1:1, sy=between(.56,1);
      patch(n,m,(u,v)=>{
        const x=u*2-1, width=tip+(1-tip)*pow(Math.max(0,sin(PI*pow(v,1.26))),kind===3?.24:.38);
        const h=sin(PI*v)*.35+.65*(1-x*x)*width;
        const c=C(col).multiplyScalar((.31+.79*sm(v*1.45))*r*(1-.35*x*x));
        point(fn(v,x*width,h,x),c,(k+.5+sx*.485*x)/4,(kind+.986+(v-1)*sy*.961)/4,opened?.(v,x*width,h,x));
      });
    }
    function tube(points,radii,color,segments=8){
      const path=points.map(p=>V(...p));
      patch(segments,points.length-1,(u,v,j,i)=>{
        const vec=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(j-1,0)]).normalize();
        const x=V(1,0,0).cross(vec).normalize(), y=vec.clone().cross(x);
        const o=path[j].clone().addScaledVector(x,radii[j]*cos(2*PI*u)).addScaledVector(y,radii[j]*sin(2*PI*u));
        point(o,C(Array.isArray(color)?color[j]:color).multiplyScalar(.91+.09*sin(4*PI*u)));
      });
    }
    function done(parent,m){
      const g=new T.BufferGeometry();const attr=(data,size=3)=>new T.Float32BufferAttribute(data,size);
      g.setAttribute('position',attr(xyz));g.setAttribute('color',attr(rgb));g.setAttribute('uv',attr(uv,2));
      g.setIndex(index);g.computeVertexNormals();
      if(alt.length){
        const open=new T.BufferGeometry();open.setAttribute('position',attr(alt));open.index=g.index;open.computeVertexNormals();
        g.morphAttributes.position=[open.attributes.position];g.morphAttributes.normal=[open.attributes.normal];
      }
      return mesh(parent,g,m);
    }
    return {plume,done,patch,point,tube};
  }
  function mantle(parent,feather,adult){
    const skin=group(parent);skin.rotation.x=.48;
    ellipsoid(skin,[0,0,0],[.162,.169,.266],0x5e532a);
    // A fuller crop below the face tapers into a rounded, low belly.
    function contour(a,b,p){
      const y=cos(a)*cos(b),z=sin(a);
      const crop=sm((-z-.12)*1.9)*sm((.35-y)*1.8);
      return V((.165+p+.012*crop)*cos(a)*sin(b),(.171+p+.012*crop)*y,(.27+p)*z-.022*crop);
    }
    const plumage=batch();
    for(let row=0;row<18;row++){
      const a0=-1.43+.148*row;
      const count=Math.ceil(cos(a0+.16)*37)+4;
      for(let i=0;i<count;i++){
        const a=a0+between(-.032,.032),b=2*PI*(i+.5*(row%2)+between(-.08,.08))/count;
        const dorsal=sm(cos(b)*1.6+.4);
        const chest=sm((-a+.15)*1.45);
        const col=C(0x888743).lerp(C(adult?0xbdab73:0x9f9c59),chest*.8).lerp(C(adult?0x909d55:0x909e52),dorsal)
          .lerp(C(0x514b26),rand()*.49+sm((a-.22)*1.8)*.28);
        const d=between(.31,.39),swirl=between(-.08,.08);
        plumage.plume(cos(b)<-.15&&rand()>.7?0:1,col,(s,x,h)=>{
          const lat=a+s*d,lon=b+x*5.81/count+swirl*s;
          const puff=.002+.014*s+.006*h;
          return contour(lat,lon,puff);
        });
      }
    }
    // Neck hackles follow the sweep of the mantle, with smaller,
    // darker bars where the feathers emerge behind the facial disc.
    for(let row=0;row<7;row++){
      const n=26+row*2;
      for(let i=0;i<n;i++){
        const angle=(i+(row%2)*.5+between(-.1,.1))*2*PI/n;
        const length=between(.29,.4),offset=between(-.021,.021);
        const shade=C(adult?0xaa9357:0x9b985d).lerp(C(adult?0x849146:0x899342),sm(.66+cos(angle)))
          .lerp(C(0x453e23),rand()*.47);
        plumage.plume(1,shade,(s,x,h)=>{
          const a=angle+5.25*x/n+.029*s,t=.079*row+offset+length*s;
          const radius=.094+.061*t+.005*h+.01*s;
          const v=V(radius*sin(a),.208-.175*t+.023*cos(a),-.175+.105*t+.1*cos(a)*(1+.38*t));
          return v.applyAxisAngle(V(1,0,0),-.48);
        },4,5);
      }
    }
    const back=plumage.done(skin,feather);
    // Thin overlapping filaments soften the junction between mantle, neck and wing.
    const strands=batch();
    for(let i=0;i<4270;i++){
      const a=between(-1.49,.87),b=between(-PI,PI), up=cos(b);
      const color=C(0x84914e).lerp(C(0xd5c38a),sm(-a*1.6)*sm(.2-1.7*up)).lerp(C(0x534623),rand()*.73).multiplyScalar(between(.58,1.18));
      const d=between(.13,.28),sweep=between(-.037,.037),length=between(.010,.021),w=between(.007,.025);
      strands.patch(1,2,(x,s)=>{
        const lat=a+s*d,lon=b+sweep*s+(x-.5)*w*(1-.98*s);
        const puff=.009+length*s-.006*s*s;
        strands.point(contour(lat,lon,puff),color);
      });
    }
    strands.done(skin,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
    return back;
  }
  function adultBill(head,keratin,adult){
    const lower=group(head,0,-.056,0);
    function loft(parent,rows,sides,shade){
      const shell=batch();
      shell.patch(sides,(rows.length-1)*4,(u,v,j)=>{
        const i=Math.min(rows.length-2,Math.floor(j/4)),t=j*.25-i;
        const [y,z,w,d]=rows[i].map((b,k)=>{
          const a=rows[Math.max(0,i-1)][k],c=rows[i+1][k],e=rows[Math.min(rows.length-1,i+2)][k];
          return b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*b-a-3*c+e)));
        });
        const a=(u-.5)*2*PI,p=V(w*sin(a),y,z-d*cos(a));
        const col=shade(p,a);
        shell.point(p.multiplyScalar(.001),col);
      });
      shell.done(parent,keratin);
    }
    // The shell rolls down and back into a narrow horn tip.
    loft(head,[
      [13,-130,16,10],[5,-137,18,14],[-4,-140,23,19],[-18,-145,22,21],
      [-30,-149,20,21],[-42,-152,17,19],[-53,-153,13,15],[-65,-153,10,11],
      [-75,-151,5.6,6],[-83,-148,1.7,2],[-84,-147,.3,.3]
    ],56,(p,a)=>{
      const tint=C(0xb8b9ae).lerp(C(0xe7dfc4),sm((-p.y+3)/47)).lerp(C(0xc29d64),sm((-p.y-53)/31));
      const flute=.03*sin(29*a+.03*p.y)+.012*sin(64*a);
      p.x*=adult?1.075:1.09;
      p.z-=.11*Math.max(0,-p.y+4)+4*sm((-p.y+4)*.035);
      return tint.multiplyScalar(.67+.28*cos(a)+flute+.085*exp(-a*a*7)-.21*sm((p.y+10)/13));
    });
    loft(lower,[
      [35,-110,20,17],[23,-114,21,21],[12,-116,20,21],
      [1,-118,16,19],[-8,-118,10,12],[-12,-114,1,3]
    ],32,(p,a)=>C(0x786246).lerp(C(0xad926e),sm((5-p.y-6*cos(a))/12)).multiplyScalar(.74+.17*cos(a)));
    // A low, curved, slate-grey cere. Paired raised rims surround the deep
    // nostrils. Its scalloped lower edge sits over the base of the beak.
    const cere=batch();
    cere.patch(92,42,(u,v)=>{
      const a=(u-.5)*PI*2,b=(v-.5)*PI,x=29*sin(a)*cos(b);
      const y=8.7+12.5*sin(b)-4*(x/24)**2+1.7*cos(x*.21)*(1-.4*sin(b));
      const r=Math.hypot((abs(x)-16)/3.25,(y-5)/2.93);
      const lip=exp(-6*(r-1.28)**2),pore=1-sm((r-.53)*1.7);
      const z=-143-15*cos(a)*cos(b)+2.85*cos(x*.176)*cos(b)+6.4*pore-1.6*lip;
      const col=C(0x706e70).lerp(C(0x98989d),sm((y-2)*.09)).lerp(C(0x211d1b),sm((1.19-r)*3.1));
      cere.point(V(x,y,z).multiplyScalar(.001),col.multiplyScalar((.76+.24*cos(a)+.15*lip)*(1-.52*pore)));
    });
    cere.done(head,keratin);
    return lower;
  }
  function skull(parent,feather,keratin,adult){
    const head=group(parent,0,.178,-.162),cap=batch(),tufts=batch();
    const skin=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    const pad=(x,y)=>.014*exp(-((y+.046)**2/.0029+(abs(x)-.061)**2/.0038));
    const cheeks=(x,y)=>.009-.148*sqrt(Math.max(0,1-(x/.136)**2-((y+.006)/.134)**2))-pad(x,y);
    function surface(a,b,h){
      const x=(.136+h)*sin(a)*sin(b),y=(.134+h)*sin(a)*cos(b)-.006;
      return V(x,y,.009-(.148+h)*cos(a)-pad(x,y)*sm(cos(a)*3))
    }
    function color(p){
      const x=abs(p.x),y=p.y;
      const mask=sm((.91-(y+.009)/.107-.24*x/.11)*3.2)*sm((-p.z-.011)*21);
      const eye=sm((1.14-Math.hypot((x-.074)/.061,(y-.019)/.038))*2.6);
      const brow=sm((1.2-Math.hypot((x-.069)/.071,(y-.054)/.033))*2.9);
      const shade=sm((.075-y)*8);
      const moss=C(adult?0x909748:0x96a151).lerp(C(0x544723),rand()*.54).lerp(C(0xac9c44),brow*.84);
      const face=C(0xd5b773).lerp(C(0x85663d),.14+rand()*.4+.21*shade).lerp(C(0x604e35),eye*.88);
      return moss.lerp(face,mask)
    }
    const core=batch();
    core.patch(64,30,(u,v)=>{const p=surface(v*PI,u*PI*2,-.005);core.point(p,color(p).multiplyScalar(.68))});
    core.done(head,skin);
    for(let row=0;row<22;row++){
      const polar=.034+row*.136;
      const total=Math.ceil(sin(polar+.129)*38)+3;
      for(let i=0;i<total;i++){
        const a=polar+between(-.022,.022),b=2*PI*(i+.5*(row%2)+between(-.09,.09))/total;
        const arc=between(.29,.348),taper=between(-.056,.056);
        const tip=surface(a+.21,b,0);
        const col=color(tip);
        cap.plume(tip.z>-.026||tip.y>.068?1:0,col,(s,x,h)=>{
          return surface(a+s*arc,b+x*5.65/total+taper*s,-.011+s*.012+.003*h)
        },3,4);
      }
    }
    cap.done(head,feather);
    const eyes=[];
    const shiny=new T.MeshPhysicalMaterial({color:0x100e0d,roughness:.15,clearcoat:1,clearcoatRoughness:.11});
    const catchLight=new T.MeshBasicMaterial({color:0xe3e7eb});
    const iris=material(0x694d34,.34);
    const eyeX=adult?.059:.061,eyeY=.027;
    for(const side of [-1,1]){
      const eye=group(head,side*eyeX,eyeY,cheeks(eyeX,eyeY)+.0076);eye.rotation.y=-side*.48;
      eye.rotation.x=.21;
      if(!adult)eye.scale.setScalar(1.04);
      ellipsoid(eye,[0,0,.003],[.022,.019,.009],0x413122);
      const lids=group(eye);eyes.push(lids);
      ellipsoid(lids,[0,0,-.002],[.0152,.0149,.0095],0x211b16);
      ellipsoid(lids,[0,0,-.004],[.0128,.0131,.0095],iris);
      ellipsoid(lids,[0,0,-.007],[.0109,.0116,.009],shiny);
      ellipsoid(lids,[.0039,.005,-.0146],[.0018,.0016,.0013],catchLight,0,9);
      ellipsoid(lids,[-.0035,.007,-.0142],[.00085,.00085,.0008],catchLight,0,8);
      // Buff whiskers flow from the cere down and around each cheek. The
      // root layer is dark. Longer pale filaments form an owl-like disc.
      for(let i=0;i<1040;i++){
        const a=between(-1.64,.154),start=between(.011,.067),len=between(.033,.066);
        const posX=between(.009,.023),posY=between(-.024,.006);
        const curl=between(-.26,.05),width=between(.00055,.00195),bend=between(.002,.007);
        const gold=rand()>.21?C(0xd9bd8d).lerp(C(0x916c41),rand()*.61):C(0x8c724b);
        const lum=between(.69,1.12);
        tufts.patch(1,4,(j,s)=>{
          const angle=a+curl*s,edge=width*(j-.5)*(1-.95*s),dist=start+len*s;
          let x=posX+dist*cos(angle)-edge*sin(angle),y=posY+dist*sin(angle)+edge*cos(angle);
          const r=Math.hypot(x/.136,(y+.006)/.134);
          const k=r>.85?(.85+.142*(1-exp((.85-r)*7)))/r:1;
          x*=k;y=(y+.006)*k-.006;
          const z=cheeks(x,y)-.002-sin(PI*s)*bend-.004*s;
          const col=gold.clone().multiplyScalar((.59+.52*sm(s*2))*lum*(1-.39*sm((r-.59)*2.33))*(.68+.32*sm((x-.016)/.029)));
          tufts.point(V(side*x,y,z),col);
        });
      }
      // The eye patch carries short chestnut bristles under a pale brow.
      for(let i=0;i<490;i++){
        const a=rand()*PI*2,reach=between(.015,.046),sweep=between(-.31,.31);
        const w=between(.0006,.0021),shade=between(.58,1.17);
        const edge=C(sin(a)>.4?0xb49b4d:sin(a)<-.39?0xc0a26f:0x65513b).lerp(C(0x684931),rand()*.48);
        tufts.patch(1,3,(j,s)=>{
          const b=a+s*sweep,offset=(j-.5)*w*(1-.96*s);
          const x=eyeX+.0039+(.0118+s*reach)*cos(b)-offset*sin(b),y=eyeY+.0018+(.0118+s*reach*.78)*sin(b)+offset*cos(b);
          const z=cheeks(x,y)-.0038-.004*sin(s*PI);
          tufts.point(V(side*x,y,z),C(0x281e15).lerp(edge,sm(s*1.74)).multiplyScalar(shade));
        });
      }
    }
    // Fine down sweeps toward the nape over the marked olive crown.
    for(let i=0;i<3050;i++){
      const a=between(.064,2.56),b=between(0,2*PI),arc=between(.15,.34);
      const q=surface(a+arc,b,0);
      if(q.z<-.02&&q.y<.048&&abs(q.x)<.1&&abs(q.x)>.025)continue;
      const c=color(q).multiplyScalar(between(.49,1.42)),sweep=between(-.08,.08);
      const w=between(.005,.023),lift=between(.003,.009);
      tufts.patch(1,2,(x,s)=>{
        const p=surface(a+s*arc,b+sweep*s+(x-.5)*w*(1-.97*s),-.002+lift*s-.003*s*s);
        tufts.point(p,c);
      });
    }
    tufts.done(head,skin);
    return {head,eyes,lower:adultBill(head,keratin,adult)};
  }
  function wing(parent,side,feather,adult){
    const pivot=group(parent,.117*side,.083,-.118);
    pivot.scale.x=side;
    const feathers=batch();
    // Wrap a fitted wing around the oblique back, keeping the inner tips
    // either side of the spine. The longest primaries converge above the tail.
    function folded(u,q,h){
      const z=-.16+.515*u;
      const radius=((adult?.163:.160)+.013*sin(PI*u)-.026*(1-sm((u-.11)*4))-.015*sm((q-.74)*4))*sqrt(Math.max(.035,1-((z+.010)/.38)**2));
      const a=.43+1.72*q+.22*sin(PI*u)-.56*sm((u-.27)*1.48)-.50*q*sm((u-.24)*1.5);
      const x=(radius+h)*sin(a)+.002;
      const y=(radius+h)*cos(a)-.011*u-.01*sm((u-.6)*2.5);
      const c=cos(.48),s=sin(.48);
      return V(x-.117,c*y-s*z-.083,s*y+c*z+.118);
    }
    // The leading edge folds at the wrist. The primaries extend past it
    // while the shorter secondaries trail toward the rump.
    function fan(q,t,w,h){
      const f=sm((q-.39)*1.52);
      const baseX=.077+.382*q,baseY=.069+.075*sin(PI*q*.95)-.025*sm((q-.6)*2.5);
      const baseZ=-.133+.036*sin(PI*q*1.38);
      const tipX=.102+.486*(.484*q+.543*sin(1.99*q)+.042*sm((q-.45)*2));
      const tipY=-.017-.065*sin(q*PI)+.078*f-.038*q-.012*sm((q-.92)*12.5);
      const tipZ=.211+.106*sin(PI*q)-.031*q-.24*f;
      const angle=1.34*f+.18*q;
      const x=lerp(baseX,tipX,t)+w*cos(angle);
      const y=lerp(baseY,tipY,t)+.028*sin(PI*t)+h+.08*w*f;
      const z=lerp(baseZ,tipZ,t)-w*sin(angle);
      return V(x-.117,y-.083,z+.118);
    }
    // Each vane uses the same shaft, rim and UVs in both poses. A narrow
    // pale edge and darker underlap separate feathers even at chase distance.
    function vane(kind,color,closed,open,lSegments,offset){
      const k=Math.floor(4*rand()),sgn=rand()>.5?1:-1;
      const length=kind===3?between(.81,.92):between(.72,.907);
      feathers.patch(10,lSegments,(i,v,j)=>{
        // A rolled pale margin turns into the darker undersurface of each vane.
        const x=[-1,-.93,-.84,-.61,-.33,0,.33,.61,.84,.93,1][Math.round(i*10)];
        const s=j===lSegments?1:j===lSegments-1?.978:j===lSegments-2?.93:
          .875*j/(lSegments-3);
        const width=(sm(s*2.9)*.62+.38)*(1-.24*sm((s-.7)*3.33));
        const arc=1-sqrt(Math.max(0,1-x*x)),weight=sm((s-.51)*2.05);
        const p=s-(kind===3?.135:.25)*arc*weight;
        const bow=(.63*(1-x*x)+.52*x+.18)*width*(.61+.39*sin(PI*s));
        const c=color.clone().multiplyScalar((.29+.84*sm(s*1.8))*(1-.13*x)*(1-.39*x*x));
        const edge=Math.max(sm((abs(x)-.78)*7.3),sm((s-.907)*14.6));
        c.lerp(C(0xf8edcf),edge*(kind===3?.52:.42)*sm(s*1.77));
        if(abs(x)>.99||s===1)c.multiplyScalar(.14);
        if(x===0)c.lerp(C(0xe3d8be),.095);
        const a=closed(p,x*width,bow),b=open(p,x*width,bow);
        feathers.point(a,c,(k+.5+sgn*.485*x)/4,(kind+.965-offset+(p-1)*length)/4,b);
      });
    }
    const flights=15;
    for(let i=0;i<flights;i++){
      const q=i/(flights-1),outer=sm((q-.42)*1.7);
      const begin=.258+.085*q,end=.842+.152*q+.012*sin(i*8);
      const spreadEnd=.966+.036*sin(q*PI*1.33)+between(-.008,.008);
      const hue=C(0xa1996a).lerp(C(0x605041),outer*.89).multiplyScalar(between(.87,1.04));
      vane(3,hue,(s,x,h)=>{
        const u=lerp(begin,end,s);
        const a=lerp(.106+.94*q,.156+.476*q,s);
        return folded(u,a+x*(.063+.037*s),.007*h+.006-.005*q);
      },(s,x,h)=>{
        const w=(.031+.007*outer+.002*sin(PI*q))*x;
        return fan(q,spreadEnd*s,w,.014*h+.005*q);
      },16,.001);
    }
    // Overlapping shoulder, median, and greater coverts grow in staggered
    // tracts. Broad inner vanes extend down the back in two mirrored fans.
    for(let row=0;row<7;row++){
      const total=11-row,large=row>=4;
      for(let i=0;i<total;i++){
        const q=(i+.39+.20*(row%2))/total;
        const z=.084+row*.078;
        const end=z+.218+.035*row/6+between(-.012,.012)+.009*sin(PI*q)-.061*q;
        const c=C(0x999e51).lerp(C(0x66562e),.12+.13*q+.23*row/6+rand()*.25);
        if(large)c.lerp(C(0xb2a673),.13);
        const delta=between(-.013,.013);
        vane(large?2:1,c,(s,x,h)=>{
          const u=lerp(z,end,s);
          const a=.038+q*(.937-.11*s)+.015*s+delta+x*.707/total;
          return folded(u,a,.004+.0018*(6-row)+.013*h+.011*s-.022*sm((q-.68)*3.8));
        },(s,x,h)=>{
          const span=(.043+.942*q)*(1-.018*row);
          const t=-.074+.055*row+s*(.205+.017*row);
          return fan(span,t,x*.357/total,.013+.0013*(6-row)+.013*h+.012*s);
        },12,.002);
      }
    }
    const plumage=feathers.done(pivot,feather);
    return {pivot,plumage};
  }
  function train(parent,feather,adult){
    const tail=group(parent,0,-.029,.144);
    const plumes=batch();
    // Long paired rectrices sit beneath the central secondaries.
    for(let i=0;i<8;i++){
      const a=(i-3.5)/3.5,len=(adult?.368:.363)-.029*a*a+between(-.002,.002);
      const hue=C(0xa39a65).lerp(C(0x776343),rand()*.77);
      const variant=Math.floor(rand()*4),drift=between(.007,.095);
      plumes.patch(8,20,(u,v)=>{
        const x=[-1,-.92,-.81,-.47,0,.47,.81,.92,1][Math.round(u*8)];
        const t=v-.067*sm((v-.65)*3)*(1-sqrt(Math.max(0,1-x*x)));
        const w=x*.0153*(.47+.53*sm(t*1.8))*(1-.21*sm((t-.805)*5.13));
        const y=.012-.034*t-.016*a*a+.009*(1-x*x)-.006*a*x+.016*sin(t*PI);
        const c=hue.clone().multiplyScalar((.41+.52*sm(t*1.6))*(1-.66*x*x));
        c.lerp(C(0xe7d6ad),Math.max(sm((v-.93)*25),sm((abs(x)-.695)*6.78))*.33);
        if(abs(x)>.99||v===1)c.multiplyScalar(.11);
        if(x===0)c.lerp(C(0xe3d8be),.075);
        plumes.point(V(w+a*(.018+.054*t),y,len*t),c,(variant+.5+x*.487)/4,(3.02+.855*t+drift)/4);
      });
    }
    for(let row=0;row<4;row++)for(let i=0;i<8;i++){
      const a=(i-3.5)/3.5;
      plumes.plume(row<2?1:2,C(0x9c9f51).lerp(C(0x5f5630),rand()*.64),(s,x,h)=>{
        return V(.027*x+a*(.071+.018*s),.084-.028*a*a+.006*h+.010*sin(PI*s)-row*.015-.013*s,.026*row+.106*s-.029*a*a);
      },4,6);
    }
    plumes.done(tail,feather);
    return tail;
  }

  function foot(parent,side,keratin,feather){
    const ankle=group(parent,.078*side,.025,.006); ankle.scale.x=side;
    const toes=group(ankle);toes.scale.set(.89,1,.935);const t=batch();
    for(let j=0;j<4;j++){
      const back=j>1, z=[-.128,-.098,.068,.086][j],x=[-.041,.069,.046,-.023][j];
      const points=[],radii=[],cols=[];
      for(let i=0;i<=15;i++){
        const s=i/15;
        points.push([x*s,-.009+.004*cos(s*PI*2)-.004*s,z*s]);
        radii.push((back?.013:.0147)*(1-.49*s)*(i%2?.94:1.04));
        cols.push([0x4e4a45,0x666259][i%2]);
      }
      t.tube(points,radii,cols,7);
      t.tube([[x,-.01,z],[x*1.09,-.008,z*1.08],[x*1.18,-.011,z*1.16],[x*1.23,-.017,z*1.21],[x*1.25,-.025,z*1.235]],[.0085,.0075,.0055,.0036,.0003],0x332d25);
    }
    t.done(toes,keratin);
    const shin=group(ankle),b=batch(),pts=[],rads=[],colors=[];
    for(let i=0;i<=24;i++){
      const v=i/24;pts.push([-.014*v,.154*v,.009*sin(2.7*v)-.083*v]);
      rads.push((.021-.004*sin(v*PI))*(i%2?.989:1.014));colors.push(i%2?0x4c4945:0x64605b);
    }
    b.tube(pts,rads,colors,16);
    // Small overlapping scales on the forward face of the tarsus.
    for(let i=1;i<17;i++)for(let j=-3;j<=3;j++){
      const v=i/28,a=(j+.34*(i%2))*.405,c=C(0x897d72).lerp(C(0x483f34),rand()*.92);
      b.patch(3,2,(u,s)=>{
        const t=v+s*.043,phi=a+(u-.5)*.45,r=.0214-.004*sin(t*PI)+.0007*sin(PI*u);
        b.point(V(-.014*t+r*sin(phi),.154*t,.009*sin(2.7*t)-.083*t-r*cos(phi)),c);
      });
    }
    b.done(shin,keratin);
    ellipsoid(shin,[-.013,.13,-.025],[.06,.077,.072],0x6a5c27,.19);
    const hock=batch();
    for(let i=0;i<46;i++){
      const a=2*PI*i/15.333, row=Math.floor(i/15.333);
      hock.plume(i%3===0?1:0,C(0x8f7f37).lerp(C(0x655023),rand()),(s,x,h)=>{
        const phi=.85+row*.41+s*1.05,theta=a+x*.35;
        return V(-.013+(.064+.01*h)*sin(phi)*sin(theta),.13+.083*cos(phi),-.025+(.076+.01*h)*sin(phi)*cos(theta));
      },3,4);
    }
    hock.done(shin,feather);
    return {ankle,toes,shin,side};
  }
  // Place droplets on individual barbs so the marks stay put as the wing unfolds.
  // Shrinking the visible index range lets splashes dry in patches without blending.
  function splashes(target,material,count){
    const source=target.geometry,position=source.attributes.position,open=source.morphAttributes.position?.[0];
    const xyz=[],alt=[],colors=[],index=[];
    for(let i=0;i<count;i++){
      const j=Math.floor(rand()*position.count),anchor=V().fromBufferAttribute(position,j);
      const unfurled=open?V().fromBufferAttribute(open,j):null;
      const r=between(.0026,.008);
      const base=C(0x663f24).lerp(C(0x331e12),rand());
      for(let d=0;d<3;d++){
        const scale=d===0?r:r*between(.26,.68),k=xyz.length/3;
        const delta=V(between(-r,r),between(-r,r),between(-r,r)).multiplyScalar(d*.57);
        for(const sign of [-1,1])for(let axis=0;axis<3;axis++){
          const offset=V().setComponent(axis,sign*scale).add(delta);
          xyz.push(...anchor.clone().add(offset).toArray());
          if(open)alt.push(...unfurled.clone().add(offset).toArray());
          const c=base.clone().multiplyScalar(between(.73,1.24));
          colors.push(c.r,c.g,c.b);
        }
        for(const a of [0,3])for(const b of [1,4])for(const c of [2,5]){
          if((a+b+c)%2)index.push(k+a,k+c,k+b);else index.push(k+a,k+b,k+c);
        }
      }
    }
    const g=new T.BufferGeometry(),attr=data=>new T.Float32BufferAttribute(data,3);
    g.setAttribute('position',attr(xyz));g.setAttribute('color',attr(colors));g.setIndex(index);g.computeVertexNormals();
    if(open)g.morphAttributes.position=[attr(alt)];
    const o=mesh(target,g,material);o.castShadow=false;
    return amount=>{
      o.visible=amount>.02;
      if(o.visible){
        g.setDrawRange(0,Math.round(count*amount)*72);
        if(open)o.morphTargetInfluences[0]=target.morphTargetInfluences[0];
      }
    };
  }
  window.makeKapo=function({adult=false}={}){
    seed=5303;
    const root=new T.Group(), rig=group(root), body=group(rig,0,.289,0);
    const feather=new T.MeshStandardMaterial({map:plumageMap(),alphaTest:.48,side:T.DoubleSide,vertexColors:true,roughness:.88});
    const keratin=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.55});
    const back=mantle(body,feather,adult);
    const {head,eyes,lower}=skull(body,feather,keratin,adult);
    const wings=[-1,1].map(s=>wing(body,s,feather,adult)),tail=train(body,feather,adult);
    const feet=[-1,1].map(s=>foot(rig,s,keratin,feather));
    const white=C(0xffffff),muddy=C(0x745239);
    const dirt=[splashes(back,keratin,86),splashes(tail.children[0],keratin,49),...wings.map(w=>splashes(w.plumage,keratin,47))];
    let flight=0,wingTravel=0;
    function update({t=0,dt=0,phase,y=1,speed=0,stride=0,turn=0,air=0,glide=0,land=0,look=0,mud=0,wet=0,freeze=0,peck=0}={}){
      // Allow the legs to tuck and tips to fold over a few frames after contact.
      const footAir=air*(phase==='run'?sm(y/.13):1);
      if(dt>0&&phase==='run'){
        flight=lerp(flight,air,1-exp(-dt*27));
        wingTravel=lerp(wingTravel,glide,1-exp(-dt*(glide<wingTravel?18:37)));
        air=flight;glide=wingTravel;
      }else{flight=air;wingTravel=glide}
      const run=clamp(speed/1.6)*(1-air)*(1-freeze);
      const step=sin(stride)*run, lift=cos(2*stride)*run, breath=.003*sin(t*3.1)*(1-freeze);
      const strike=pow(sin(PI*peck),5),pre=sin(2*PI*peck);
      rig.position.y=.168*pow(sin(PI*peck),1.65);
      body.position.set(-.019*step,.285+lift*.011+breath-.04*land+.016*strike-.044*freeze,-.046*strike);
      body.rotation.set(-.247*run-.28*air-.115*glide+.081*strike-.058*pre+.077*land-.087*freeze,-.09*step,.069*step-.22*turn);
      body.scale.set((adult?.929:.865)+.08*freeze+.095*glide,1.02+.014*lift+.016*freeze,.83+.12*air+.075*run);
      head.position.set(.009*step,.214+.021*strike-.037*freeze-.011*lift,-.194-.096*strike+.021*pre+.025*freeze);
      head.scale.set(adult?.82:.88,adult?.866:.884,1.035);
      head.rotation.set(.23*run+.34*air+.277*strike-.164*pre+.034*sin(t*2.05)*(1-run),look+.108*step-.13*turn,.067*sin(t*1.85)-.065*step);
      if(adult){
        // Lower the head and flex the neck instead of tipping the feet off the ground.
        head.position.y+=.007-.059*land;
        head.position.z-=.076*land;
        head.rotation.x-=.025+.54*land;
        body.rotation.x-=.09*land;
      }
      const blink=Math.min(1,.07+abs((t+.8)%3.69-1.85)*17);
      for(const eye of eyes)eye.scale.y=blink;
      lower.position.y=-.056-.015*strike;
      tail.rotation.x=.601+.047*lift+.026*air-.145*land+.014*sin(t*3.7);
      tail.rotation.y=.13*step+.18*turn;
      tail.scale.x=1+.43*glide;
      for(const {pivot,plumage} of wings){
        const spread=Math.max(glide,.33*air);
        plumage.morphTargetInfluences[0]=spread;
        pivot.rotation.z=pivot.scale.x*((.12+(.12*sin(t*11.9)+.043*sin(t*21))*(phase==="display"?.15:1))*spread+.042*abs(step)+.043*freeze);
        pivot.rotation.x=.021*lift+.335*air;
      }
      for(const {ankle,toes,shin,side} of feet){
        // The grounded part of a step moves backward at the ground speed.
        // At racing speed, the stance shortens and the recovery arc gets higher.
        const phaseAngle=stride+(side<0?PI:0)+PI*.5;
        const q=Math.atan2(sin(phaseAngle),cos(phaseAngle));
        const racing=phase==='run',freq=racing?3.36:phase==='home'?11:13;
        const range=racing?.111:.101,half=range*freq;
        const sweep=clamp((abs(q)-half)/(2*(PI-half)));
        const airborne=sin(PI*sweep);
        const high=airborne*run;
        const reach=abs(q)<=half?q/freq:Math.sign(q)*range*cos(PI*sweep);
        const dz=reach*sm(speed/.46)*(1-air)*(1-freeze)+air*.118;
        ankle.position.set(side*(.078+.019*freeze),.025+.063*high+.021*air,dz+.012);
        toes.rotation.x=.45*high-.88*Math.min(air,footAir)-.35*strike;
        shin.rotation.x=-Math.atan2(dz,.14-.043*high);
        shin.scale.y=1+.13*abs(dz)*8-.21*high-.23*land;
      }
      for(const draw of dirt)draw(clamp(mud));
      feather.roughness=.88-.39*wet;
      feather.color.copy(white).lerp(muddy,mud*.48).multiplyScalar(1-.16*wet);
    }
    update();return {root,update};
  };
})();
