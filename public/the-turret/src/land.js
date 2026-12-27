/* The Turret · Castle Battlement
   The quarry train is built in metres, then fitted to the same one-unit-high
   envelope used by the lane solver. Shared geometry, one batch per moving part. */
globalThis.makeLand = (() => {
  'use strict';
  const T=THREE, V=T.Vector3, M=T.Matrix4, Q=T.Quaternion, E=T.Euler;
  const {sin,cos,hypot,min,max,PI,abs,sqrt}=Math, TAU=2*PI, Y=new V(0,1,0);
  const masters=Object.create(null);
  let seed=7;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function tint(hex,metal=.025,rough=.81,glow=0) {
    const c=new T.Color(hex);
    return [c.r,c.g,c.b,metal,rough,glow];
  }
  const shift=(c,k)=>[c[0]*k,c[1]*k,c[2]*k,c[3],c[4],c[5]];
  const oak=tint(0x8b6446), cedar=tint(0xb58b65), elm=tint(0x634636),
    ash=tint(0xc8a27c), pitch=tint(0x392a24), shadow=tint(0x241b19),
    rope=tint(0xa97949), hide=tint(0x4a2b20), mail=tint(0x535059,.35,.66),
    iron=tint(0x49474a,.48,.54), black=tint(0x302929,.31,.57),
    steel=tint(0x969698,.48,.36), silver=tint(0xcfced4,.52,.29),
    brass=tint(0xd89342,.43,.42), gold=tint(0xffca62,.34,.38),
    red=tint(0xb5251d), wine=tint(0x7c1713), linen=tint(0xecc79a),
    fire=tint(0xff5606,0,.95,2.5), spark=tint(0xffc331,0,.97,4);
  let grain;
  function material(){
    if(!grain){
      seed=113;
      const w=256, px=new Uint8Array(w*w*4),stain=new Float32Array(w*w);
      // Scoured fibres and irregular soot deposits across each length of oak.
      for(let j=0;j<350;j++){
        const x0=rand()*w,y0=rand()*w,r=5+rand()*30,ratio=1+rand()*4;
        const fade=rand()<.37?.24:-.235;
        for(let y=-r/ratio|0;y<r/ratio;y++)for(let x=-r|0;x<r;x++){
          const q=max(0,1-(x*x+y*y*ratio*ratio)/(r*r));
          const i=((x0+x+w)&255)+w*((y0+y+w)&255);
          stain[i]+=fade*q*q*(.59+.82*rand());
        }
      }
      for(let y=0;y<w;y++){
        const row=rand()*27;
        for(let x=0;x<w;x++){
          const u=x/w*TAU, v=y/w*TAU;
          const wavy=v*19+sin(2*u+cos(v)*3)+sin(u+sin(v*3)*2)*2;
          const n=204+row+rand()*57+sin(wavy)*34+sin(2*wavy)*15-83*max(0,sin(2*wavy+cos(u)))**12;
          const k=min(255,max(41,n*(1+stain[x+y*w]))), i=4*(x+y*w);
          px[i]=k;px[i+1]=k;px[i+2]=k;px[i+3]=255;
        }
      }
      grain=new T.DataTexture(px,w,w);
      grain.wrapS=grain.wrapT=T.RepeatWrapping;
      grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
      grain.generateMipmaps=true;grain.needsUpdate=true;
    }
    const m=new T.MeshStandardMaterial({vertexColors:true, map:grain, roughness:1, metalness:1, side:T.DoubleSide});
    // Grain follows the length of the boards. A per-vertex finish keeps the
    // rivets, hoardings and warm torchlight in one opaque draw.
    m.onBeforeCompile=s=>{
      s.vertexShader='attribute vec3 landFinish; varying vec3 surface;\n'+s.vertexShader
        .replace('#include <color_vertex>','#include <color_vertex>\nsurface=landFinish;');
      s.fragmentShader='varying vec3 surface;\n'+s.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *= surface.y;')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor *= surface.x;')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += surface.z*diffuseColor.rgb;');
    };
    m.customProgramCacheKey=()=> 'castle-wood-and-iron';
    return m;
  }
  const pose=(x,y,z,a=0,b=0,c=0)=>new M().makeRotationFromEuler(new E(a,b,c,'YXZ')).setPosition(x,y,z);
  function shaft(a,b){
    const A=new V(...a),B=new V(...b),v=B.clone().sub(A);
    const q=new Q().setFromUnitVectors(Y,v.normalize());
    return new M().makeRotationFromQuaternion(q).setPosition(A.lerp(B,.5));
  }
  class Workshop {
    pos=[]; col=[]; uv=[]; finish=[]; idx=[];
    point(p,c,k=1,u=0,v=0){
      this.col.push(c[0]*k,c[1]*k,c[2]*k);
      this.finish.push(c[3],c[4],c[5]);
      this.uv.push(u,v);
      return this.pos.push(p.x,p.y,p.z)/3-1;
    }
    quad(a,b,c,d){this.idx.push(a,b,c,a,c,d);}
    // Chamfer every visible arris. Grain direction follows the longest side.
    block(c,x,y,z,w,h,d,bevel=0,a=0,b=0,r=0){
      const transform=x instanceof M?x:pose(x,y,z,a,b,r);
      const half=[w*.5,h*.5,d*.5],ch=min(bevel,...half.map(q=>q*.47));
      const axis=(w>=h&&w>=d)?0:(h>=d?1:2),u=rand(),v=rand();
      const vertex=(coords,face,light)=>{
        const p=coords.map((sign,i)=>sign*(half[i]-(i===face?0:ch)));
        const j=axis===face?(face+1)%3:axis,k=3-j-face;
        const brightness=light*(.85+.22*rand())*(.84+.16*(p[1]/half[1]));
        return this.point(new V(...p).applyMatrix4(transform),c,brightness,u+p[j]*.39,v+p[k]*1.02);
      };
      for(let i=0;i<3;i++){
        const j=(i+1)%3,k=(i+2)%3;
        for(const s of [-1,1]){
          const coords=[];
          coords[i]=s;
          let p;
          for(const [t,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            coords[j]=t*s;coords[k]=q;
            p=vertex(coords,i,i===1&&s<0?.66:1);
          }
          this.quad(p-3,p-2,p-1,p);
          if(ch>0)for(const t of [-1,1]){
            coords[j]=t;coords[k]=-s*t;
            vertex(coords,i,1.28);vertex(coords,j,1.28);
            coords[k]=s*t;
            vertex(coords,j,1.28);p=vertex(coords,i,1.28);
            this.quad(p-3,p-2,p-1,p);
          }
        }
      }
      if(ch>0)for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
        const p=[a,b,c],i=vertex(p,0,1.10),j=vertex(p,1,1.10),k=vertex(p,2,1.10);
        this.idx.push(i,a*b*c>0?j:k,a*b*c>0?k:j);
      }
    }
    beam(c,a,b,w,h=w,ch=.018){
      this.block(c,shaft(a,b),0,0,w,new V(...a).distanceTo(new V(...b)),h,ch);
    }
    // Turned sections along Y, with optional oval profiles, creases and fluting.
    lathe(c,mat,rows,n=10,flute=0,cap=true){
      const p=new V();
      let first=this.pos.length/3;
      for(let j=0;j<rows.length;j++){
        const [y,w,d=w,light=1,dx=0,dz=0]=rows[j];
        for(let i=0;i<n;i++){
          const t=i*TAU/n,r=1+(i%2?flute:-flute);
          p.set(w*sin(t)*r+dx,y,d*cos(t)*r+dz).applyMatrix4(mat);
          const a=this.point(p,c,light*(.93+.13*rand())*(1+(r-1)*1.6),y*.6,t*.16);
          const b=a+1-(i===n-1?n:0);
          if(j)this.quad(a-n,b-n,b,a);
        }
      }
      if(cap){
        const end=first+(rows.length-1)*n;
        for(let i=2;i<n;i++)this.idx.push(first,first+i,first+i-1,end,end+i-1,end+i);
      }
    }
    rod(c,a,b,r,n=7,s=r){
      const half=new V(...a).distanceTo(new V(...b))*.5;
      this.lathe(c,shaft(a,b),[[-half,r,r,.8],[half,s]],n);
    }
    plate(c,shape,x,y,z,scale=1,bow=0){
      const start=this.pos.length/3;
      for(const [u,v] of shape)this.point(new V(x+scale*u,y+scale*v,z-bow*scale*u*u),c,1,u*.4,v*.4);
      for(let j=2;j<shape.length;j++)this.idx.push(start,start+j-1,start+j);
    }
    build(){
      const g=new T.BufferGeometry();
      for(const [k,a,s] of [['position',this.pos,3],['color',this.col,3],['uv',this.uv,2],['landFinish',this.finish,3]])
        g.setAttribute(k,new T.Float32BufferAttribute(a,s));
      g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingBox();
      return g;
    }
  }
  // Wheel masters are symmetrical, so both sides share the same geometry.
  function wheel(r){
    const g=new Workshop(), rot=pose(0,0,0,0,0,-PI/2).scale(new V(r,r,r));
    for(const [c,a,b,h] of [[elm,.73,.92,.19],[iron,.91,1,.166],[steel,.94,.99,.178]]){
      g.lathe(c,rot,[[-h,b],[h,b],[h,a],[-h,a],[-h,b]],18,0,false);
    }
    for(let k=0;k<10;k++){
      const y=sin(TAU*k/10),z=cos(TAU*k/10);
      g.beam(k%3?oak:cedar,[0,.1*r*y,.1*r*z],[0,.84*r*y,.84*r*z],.135*r,.1*r,.008);
      g.rod(steel,[-.208*r,.824*r*y,.824*r*z],[.208*r,.824*r*y,.824*r*z],r*.036,5);
    }
    g.lathe(cedar,rot,[[-.275,.22],[-.2,.25],[.2,.25],[.275,.22]],12);
    g.lathe(iron,rot,[[-.34,.12],[-.285,.21],[-.235,.23],[.235,.23],[.285,.21],[.34,.12]],12);
    g.lathe(brass,rot,[[-.365,.09],[.365,.09]],8);
    return g.build();
  }
  function runningGear(g,parts,wide,long,r,rate){
    const rim=wheel(r);
    for(const b of [-1,1]){
      g.rod(pitch,[-wide,r,b*long],[wide,r,b*long],r*.23,10);
      g.block(elm,0,r+.165,b*long,wide*1.9,.24,.26,.024);
      for(const a of [-1,1])parts.push({name:'oak wheel',geom:rim,x:wide*a,y:r,z:long*b,spin:rate/r});
    }
    for(const a of [-1,1]){
      g.block(elm,(wide-r*.48)*a,r+.275,0,.29,.29,2*long+.83,.027);
      for(const b of [-1,1])
        g.block(iron,(wide-r*.48)*a,r+.275,(long+.28)*b,.302,.302,.143,.015);
    }
  }
  function pennon(parts,x,y,z,scale=1){
    const g=new Workshop();
    // A double-folded, fork-tailed pennon, stitched on both edges.
    for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      let k;
      for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
        const u=(i+s)*.1,v=[0,.055,.32,.69,.945,1][j+t];
        const cut=max(0,(u-.65)/.35)*(1-abs(2*v-1))*.43;
        const p=new V(1.64*u-cut,.14*sin(5*u)-v*(.78-.26*u),.26*sin(9*u+.5*v)*u);
        k=g.point(p.multiplyScalar(scale),j===0||j===4?gold:red,.88+.31*cos(9*u),u,v);
      }
      g.quad(k-3,k-2,k-1,k);
    }
    parts.push({name:'guidon',geom:g.build(),x,y,z,flag:1});
  }
  function torch(g,parts,x,y,z,s){
    g.rod(pitch,[x,y-.45*s,z-.18*s],[x,y,z],.05*s);
    g.rod(iron,[x,y-.17*s,z-.07*s],[x,y,z],.09*s,7,.14*s);
    const m=pose(0,0,0).scale(new V(s,s,s)),flame=new Workshop();
    flame.lathe(fire,m,[[0,.11],[.2,.15],[.33,.075,.085,1,-.06],[.58,.002,.002,1,.02]],7);
    flame.lathe(spark,m,[[.02,.13,.135,1,0,.03],[.15,.09,.08,1,0,.095],[.36,.003,.003,1,-.045,.056]],6);
    parts.push({name:'sconce flame',geom:flame.build(),x,y,z,flame:true});
  }
  // Crimson livery with a gilt border and split kite device.
  function ensign(g,x,y,z,f){
    const cap=[[0,-.69],[.42,-.42],[.42,.61],[-.42,.61],[-.42,-.42]];
    g.plate(brass,cap,x,y,z,f);g.plate(red,cap,x,y+.01*f,z+.012*f,f*.91);
    g.plate(gold,[[0,.43],[-.19,.028],[0,-.36],[.19,.028]],x,y,z+.024*f,f);
    g.plate(wine,[[0,.2],[-.083,.028],[0,-.16],[.083,.028]],x,y,z+.031*f,f);
  }
  // Men inside the siege engines are mostly in deep shade. A glint off a
  // helmet and a red surcoat supply the scale cues through narrow openings.
  function crew(g,x,y,z,side,hauling){
    const m=pose(x,y,z,.11);
    g.lathe(shift(wine,.66),m,[[.41,.224,.136,.5],[.714,.17,.119],[1.024,.255,.158,.75],[1.121,.131,.109]],8,.081);
    g.lathe(iron,m,[[1.054,.145,.134],[1.302,.124,.127]],8);
    g.lathe(black,m,[[1.177,.127,.145],[1.285,.135,.139]],8);
    g.lathe(steel,m,[[1.276,.149,.172],[1.323,.141,.158],[1.429,.077,.098],[1.452,.016,.015]],10);
    g.lathe(silver,m,[[1.274,.17,.184],[1.306,.139,.152]],10);
    for(const a of [-1,1]){
      g.rod(shift(iron,.61),[x+a*.118,y+.082,z-a*.138],[x+a*.119,y+.583,z],.072,7,.09);
      g.rod(hide,[x+a*.118,y+.051,z-a*.138],[x+a*.118,y+.051,z-a*.138+.175],.089,7);
      const hand=x+a*.17-(hauling?side*.122:0);
      g.rod(mail,[x+a*.202,y+.995,z+.119],[x+a*.261,y+.748,z+.19],.087);
      g.rod(hide,[x+a*.261,y+.748,z+.19],[hand,y+.73,z+.419],.077);
    }
  }
  function tower(parts){
    const g=new Workshop();
    runningGear(g,parts,2.24,1.63,.64,.8);
    // Dark inner shaft and open rungs behind the ties.
    g.block(shadow,0,4.24,-.18,2.77,6.26,2.52);
    g.block(pitch,0,7.91,-.73,2.77,1.54,.17);
    for(let i=0;i<22;i++)g.block(elm,0,1.25+.273*i,1.19,1.04,.093,.12);
    for(const a of [-1,1]){
      g.block(oak,a*.46,4.14,1.24,.12,6.13,.12,.01);
      for(const b of [-1,1]){
        g.beam(oak,[a*1.922,.94,b*1.95],[a*1.52,7.49,b*1.54],.302,.302,.04);
        g.block(elm,a*1.69,8.04,b*1.69,.23,1.95,.23,.024);
        g.block(brass,a*1.69,8.67,b*1.69,.251,.091,.251);
      }
    }
    for(let i=0;i<=3;i++){
      const y=1.126+2.026*i,w=1.94-i*.126;
      g.block(pitch,0,y,0,2*w+.28,.294,2*w+.28);
      for(const a of [-1,1]){
        g.block(i===3?cedar:oak,0,y,a*(w+.18),2*w+.58,.276,.24,.026);
        g.block(elm,a*(w+.18),y,0,.24,.284,2*w+.58,.026);
        for(const b of [-1,1]){
          g.block(iron,b*w,y,a*(w+.29),.45,.292,.061,.013);
          g.rod(steel,[b*w,y,a*(w+.31)],[b*w,y,a*(w+.36)],.078,8);
          if(i!==3){
            g.beam(a===b?cedar:oak,[a*(w-.14),y+.09,b*(w+.03)],[a*(-w+.28),y+1.925,b*(w-.08)],.202,.145,.022);
            g.beam(b===1?oak:elm,[a*(w+.03),y+.11,b*(w-.13)],[a*(w-.09),y+1.93,b*(-w+.24)],.178,.197,.02);
          }
        }
      }
    }
    // Hinged drop bridge on the upper storey and a crenellated hoarding.
    for(let i=0;i<9;i++)g.block(shift(elm,.9+rand()*.51),(.283*i-1.132),6.31,1.896,.271,1.86,.14,.012);
    for(const a of [-1,1]){
      g.block(iron,0,6.29+a*.621,1.98,2.55,.11,.1,.01);
      g.block(oak,0,7.612,a*1.854,3.884,.814,.205,.019);
      g.block(elm,a*1.824,7.612,0,.205,.814,3.71,.019);
      g.block(iron,0,7.438,a*1.975,3.87,.089,.078);
      for(let i=0;i<13;i++){
        const u=(i-6)*.295,h=i%2===0?1.09:.77;
        g.block(shift(cedar,.56+.54*rand()),u,7.26+h*.5,a*1.98,.28,h,.106,.018);
        g.block(shift(oak,.71+.53*rand()),a*1.958,7.26+h*.5,u,.107,h,.28,.018);
      }
      g.block(elm,0,7.52,a*2.056,3.943,.148,.105,.011);
      g.block(oak,0,8.81,a*1.785,4.012,.2,.22,.014);
      g.block(elm,a*1.785,8.81,0,.22,.2,4.012,.014);
      crew(g,a*.823,7.278,1.106,a,false);
      g.rod(rope,[a*1.731,8.79,1.832],[a*1.189,5.431,2.1],.035,6);
      g.rod(rope,[a*1.814,3.12,2.07],[a*2.102,1.32,2.23],.044,6);
      torch(g,parts,a*1.48,6.58,2.26,.99);
      torch(g,parts,a*1.59,4.01,2.39,1.12);
      // Slightly uneven, overlapping pitched roof.
      for(let i=0;i<15;i++){
        const z=(i-7)*.312;
        g.block(shift(oak,.58+rand()*.62),a*1.09,9.139+rand()*.019,z,2.302,.105,.304,.013,0,0,-a*.201);
      }
      g.beam(cedar,[0,9.414,a*2.335],[a*2.264,8.94,a*2.335],.143,.151);
      g.block(elm,a*2.201,8.858,0,.153,.22,4.69,.023);
    }
    g.block(ash,0,9.46,0,.16,.136,4.74,.019);
    g.rod(oak,[0,9.402,0],[0,10.711,0],.054,8);
    g.rod(gold,[0,10.598,0],[0,10.875,0],.092,7,.004);
    pennon(parts,0,10.5,0,1.12);
    ensign(g,0,6.98,2.15,1.748);
    parts.push({name:'siege hoarding',geom:g.build()});
  }
  function ram(parts){
    const g=new Workshop(),log=new Workshop();
    runningGear(g,parts,1.41,1.548,.478,1.16);
    // Heavy leather-covered shelter, open throat and a pegged frame.
    g.block(shadow,0,.786,0,2.365,.177,4.094);
    g.block(pitch,0,1.649,-1.94,2.12,1.74,.137);
    for(let i=0;i<11;i++)g.block(shift(elm,.47+rand()*.34),0,.88,(i-5)*.37,2.354,.048,.356,.006);
    g.block(shift(oak,.65),0,.787,2.045,2.399,.206,.107,.019);
    for(const a of [-1,1]){
      crew(g,a*.634,.908,.46,a,true);
      g.rod(iron,[a*.845,1.635,.887],[a*.102,1.635,.887],.048,7);
      for(const z of [-1.841,-.62,.62,1.841]){
        g.block(oak,a*1.082,1.702,z,.217,2.071,.214,.021);
        g.block(iron,a*1.082,1.013,z,.237,.191,.231,.01);
        g.block(iron,a*1.082,2.294,z,.24,.185,.236,.01);
        g.beam(cedar,[a*1.32,2.495,z],[0,3.34,z],.133,.156);
        g.beam(ash,[a*1.003,1.89,z],[a*.548,2.48,z],.133,.105);
        g.block(elm,0,2.526,z,2.636,.215,.19,.02);
      }
      for(let i=0;i<6;i++)g.block(shift(elm,.72+rand()*.63),a*1.098,1.027+i*.186,0,.105,.183,3.543,.011);
      for(const b of [-1,1]){
        g.beam(oak,[a*1.205,.896,b*1.76],[a*1.205,2.383,b*.42],.127,.143);
        g.block(iron,a*1.096,1.035,b*1.964,.363,.2,.064,.012);
        g.rod(brass,[a*1.096,1.035,b*1.967],[a*1.096,1.035,b*2.037],.06,7);
      }
      g.block(elm,a*1.284,2.465,0,.18,.21,4.412,.02);
      g.beam(cedar,[0,3.427,a*2.169],[-1.435,2.525,a*2.169],.156,.176);
      g.beam(cedar,[0,3.427,a*2.169],[1.435,2.525,a*2.169],.156,.176);
      for(let i=0;i<15;i++)g.block(shift(oak,.66+.77*rand()),a*.731,3.013+rand()*.018,(i-7)*.29,1.768,.127,.283,.012,0,0,-a*.563);
      for(const b of [-1,1]){
        g.beam(iron,[0,3.571,b*1.845],[a*1.473,2.639,b*1.845],.077,.143,.009);
        g.rod(steel,[a*1.242,2.685,b*1.845],[a*1.334,2.803,b*1.845],.049,7);
      }
      g.block(iron,a*1.44,2.485,0,.082,.172,4.49,.011);
      g.block(iron,a*1.283,.865,0,.102,.124,4.022,.011);
      torch(g,parts,a*1.075,2.144,2.199,.672);
    }
    g.block(ash,0,3.55,0,.161,.132,4.516,.018);
    g.plate(elm,[[-1.179,2.618],[1.179,2.618],[0,3.37]],0,0,2.016);
    ensign(g,0,2.821,2.243,.806);
    // Pendulum log with iron collars, a broad forged beak and two slings.
    log.rod(cedar,[0,0,-2.272],[0,0,3.266],.205,15,.257);
    for(const z of [-2.23,-1.27,1.19,2.286,2.481])
      log.rod(z===2.481?brass:iron,[0,0,z-.065],[0,0,z+.065],.228+.011*(z+2.23),12);
    log.lathe(iron,pose(0,0,0,PI/2),[[2.708,.268],[2.79,.317],[3.346,.319],[3.42,.29],[3.472,.209]],12);
    for(const z of [2.83,3.308])log.rod(steel,[0,0,z-.038],[0,0,z+.038],.336,12);
    for(let i=0;i<8;i++){
      const x=.244*sin(TAU*i/8),y=.244*cos(TAU*i/8);
      log.rod(brass,[x,y,3.392],[x,y,3.46],.037,6);
    }
    log.rod(steel,[0,0,3.469],[0,0,3.552],.216,10,.157);
    for(const a of [-1,1])for(const b of [-1,1]){
      // Pivot points sit up inside the housing. Supports sway with the load.
      log.rod(steel,[a*.176,.018,b*1.236],[a*.594,1.018,b*1.236],.036,6);
      for(let i=0;i<8;i++)log.rod(iron,[a*(.18+.05*i),.02+.12*i,b*1.236],[a*(.212+.05*i),.088+.12*i,b*1.236],.058,6);
    }
    parts.push({name:'shelter',geom:g.build()},{name:'suspended ram',geom:log.build(),y:1.544,sway:true});
  }
  function vanguard(parts) {
    // Each row closes the gaps in front. The captain has a higher comb and
    // shorter sword. Pole arms in the rear row establish a second silhouette.
    const formation=[[0,.76],[-.84,.42],[.84,.42],[-.42,-.44],[.42,-.44],[-1.26,-.71],[1.26,-.71]];
    formation.forEach(([x,z],i)=>{
      const g=new Workshop(),captain=i===0,second=i>2,cloth=i%3===0?red:wine;
      const hat=captain?brass:steel, breast=captain?silver:iron;
      const body=pose(0,0,0);
      g.lathe(cloth,body,[[.49,.265,.17,.53],[.529,.264,.173,1.11],[.89,.171,.129,.73],[1.23,.218,.16],[1.437,.249,.162],[1.474,.144,.131,.67]],14,.075);
      g.lathe(mail,body,[[.617,.245,.164,.5],[.865,.189,.14],[1.25,.231,.163],[1.454,.241,.172],[1.522,.149,.133]],12);
      g.lathe(breast,body,[[1,.174,.152,.62],[1.087,.197,.158],[1.322,.254,.193],[1.45,.247,.156,1.1],[1.489,.151,.13,.66]],12);
      g.lathe(hide,body,[[.89,.198,.153],[.986,.2,.154]],12);
      g.block(brass,0,.94,.16,.125,.082,.033,.01);
      // Mail aventail below a flared helmet with a shadowed eye slit.
      g.lathe(mail,body,[[1.433,.202,.156,.66],[1.57,.145,.125],[1.76,.123,.139]],10,.058);
      g.lathe(black,body,[[1.546,.113,.137],[1.696,.136,.148],[1.739,.13,.143]],10);
      g.lathe(hat,body,[[1.687,.152,.171,.74],[1.733,.159,.169],[1.808,.127,.152],[1.866,.073,.081,1.18],[1.893,.014,.013]],12);
      g.lathe(silver,body,[[1.694,.157,.174],[1.714,.159,.179]],12);
      g.block(hat,0,1.65,.157,.032,.14,.033,.006);
      g.lathe(iron,pose(0,1.581,.005),[[-.044,.122,.138],[.018,.135,.149],[.049,.136,.152]],10);
      for(const a of [-1,1]){
        g.block(hat,a*.111,1.615,.086,.057,.17,.095,.009,0,a*.47,a*.12);
        g.rod(iron,[a*.207,1.382,0],[a*.294,1.037,.07],.078,8,.069);
        g.lathe(breast,pose(a*.244,1.382,0,0,0,a*.19),[[-.076,.106,.149,.72],[-.046,.119,.149],[.06,.113,.135],[.115,.059,.08]],8);
      }
      if(captain){
        g.lathe(red,pose(0,1.85,0),[[0,.04,.083],[.164,.049,.153,1,0,-.059],[.222,.037,.104,1.1,0,-.115]],8,.093);
        g.block(brass,0,1.878,0,.061,.067,.203,.013);
      }
      // The right hand is screen left because the soldiers face the viewer.
      const hand=-.355;
      g.rod(hide,[-.288,1.071,.058],[hand,1.21,.331],.087,7,.054);
      g.rod(steel,[hand,1.139,.327],[hand,1.267,.327],.066,8);
      if(captain){
        g.rod(hide,[hand,1.074,.327],[hand,1.347,.327],.028,6);
        g.rod(gold,[hand-.141,1.341,.327],[hand+.141,1.341,.327],.029,6);
        g.lathe(silver,pose(hand,1.336,.327),[[0,.038,.017],[.598,.036,.013],[.727,.001,.001]],4);
      }else{
        const tip=second?2.406+.103*sin(i):2.069;
        const lean=(i%2===0?.04:-.04);
        g.rod(oak,[hand-lean,.24,.176],[hand+lean,tip,.453],.024,6);
        g.rod(brass,[hand+lean,tip-.069,.446],[hand+lean,tip,.458],.034,6);
        g.lathe(silver,pose(hand+lean,tip,.459,.122),[[0,.027,.017],[.079,.06,.021],[.244,.002,.001]],4);
        if(second&&i%2===1){
          g.plate(red,[[0,0],[-.354,-.026],[0,-.154]],hand+lean,tip-.082,.456);
        }
      }
      g.rod(hide,[.282,1.062,.037],[.149,1.013,.242],.08,7,.065);
      const kite=[[0,-.601],[.171,-.43],[.302,-.138],[.343,.255],[.249,.41],[0,.462],[-.249,.41],[-.343,.255],[-.302,-.138],[-.171,-.43]];
      for(const [mat,s,depth] of [[iron,1.05,.295],[captain?gold:steel,1,.328],[cloth,.889,.343]]){
        for(let j=0;j<kite.length;j++){
          const k=(j+1)%kite.length;
          const start=g.pos.length/3;
          for(const [u,v] of [[0,0],kite[j],kite[k]]){
            const h=depth-s*(u*u*.621+v*v*.115);
            g.point(new V(.066+u*s,1.035+v*s,h),mat,1.05-.62*abs(u),u+i*.37,v+i*.27);
          }
          g.idx.push(start,start+1,start+2);
        }
      }
      const motif=captain?gold:linen;
      for(const a of [-1,1]){
        g.plate(motif,[[0,0],[a*.207,.208],[a*.214,.064],[a*.072,-.05]],.066,1.029,.357);
        g.plate(motif,[[0,0],[a*.154,-.106],[a*.123,-.151],[a*.034,-.084]],.066,1.032,.362);
      }
      g.plate(gold,[[0,.322],[-.061,.02],[0,-.336],[.061,.02]],.066,1.03,.37);
      g.lathe(hat,pose(.066,1.03,.369,PI/2),[[0,.102],[.043,.089],[.073,.053],[.078,.021]],8);
      parts.push({name:captain?'captain':'shield bearer',geom:g.build(),x,z,step:i+1});
    });
    const thigh=new Workshop(),shin=new Workshop(),boot=new Workshop();
    thigh.lathe(mail,pose(0,0,0),[[0,.073,.075,.61],[.088,.083,.092],[.392,.105,.113],[.422,.101,.109]],8);
    shin.lathe(hide,pose(0,0,0),[[0,.072,.078],[.171,.069,.073],[.31,.084,.089],[.385,.077,.087]],8);
    shin.lathe(iron,pose(0,0,.021),[[.122,.075,.073],[.316,.087,.09],[.388,.083,.083]],8);
    shin.lathe(steel,pose(0,.381,.038),[[-.044,.09,.076],[.021,.084,.072],[.063,.042,.054]],8);
    boot.lathe(hide,pose(0,0,.04),[[0,.082,.151,.43],[.059,.083,.15],[.105,.078,.128],[.151,.071,.073,1,0,-.045]],8);
    parts.push({name:'thigh',geom:thigh.build(),joint:1},{name:'greave',geom:shin.build(),joint:2},{name:'boot',geom:boot.build(),joint:3});
  }
  function makeLand(kind){
    if(!masters[kind]){
      seed=713;
      const parts=[];
      ({tower,ram,guard:vanguard})[kind](parts);
      masters[kind]={parts};
    }
    const {parts}=masters[kind],mat=material();
    const target=new T.Group(),rig=new T.Group(),legs=[],movers=[];
    target.name=kind;target.add(rig);
    for(const p of parts){
      const obj=p.joint?new T.InstancedMesh(p.geom,mat,14):new T.Mesh(p.geom,mat);
      obj.name=p.name;obj.position.set(p.x||0,p.y||0,p.z||0);
      if(p.joint){
        obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
        legs[p.joint-1]=obj;
      }else if(p.spin||p.flag||p.sway||p.step||p.flame)movers.push({p,obj});
      rig.add(obj);
    }
    const matrix=new M(),rot=new Q(),axis=new V(),ankle=new V(),knee=new V(),hip=new V();
    function limb(inst,index,from,to){
      axis.subVectors(to,from).normalize();
      rot.setFromUnitVectors(Y,axis);
      inst.setMatrixAt(index,matrix.makeRotationFromQuaternion(rot).setPosition(from));
    }
    function animate(t,speed=1){
      const time=t*speed;
      for(let i=0;i<movers.length;i++){
        const {p,obj}=movers[i];
        if(p.spin)obj.rotation.x=time*p.spin;
        else if(p.flag)obj.rotation.set(.031*sin(t*4.19),.186*sin(t*5.02),.085*sin(t*6.51));
        else if(p.flame){
          const wind=t*11.4+p.x*2+p.y;
          obj.scale.y=.88+.113*sin(wind)+.103*cos(wind*2.51);
          obj.rotation.z=.15*sin(wind*.61)+.092*cos(wind*1.65);
        }else if(p.sway){
          obj.position.z=.149*sin(time*2.54);obj.position.y=p.y+.011*sin(time*2.54)**2;
        }else{
          // Half a stride is a planted foot travelling back at uniform speed.
          // Solve the two rigid links through the knee in the sagittal plane.
          const phase=time*.935+p.step*.119, angle=phase*TAU;
          const lift=.033*sin(angle)**2,lateral=.021*sin(angle);
          obj.position.x=p.x+lateral;obj.position.y=lift;
          obj.rotation.y=.065*cos(angle)+p.x*.033;
          for(let foot=0;foot<2;foot++){
            const index=i*2+foot,side=foot*2-1,u=(phase+.5*foot)%1;
            const swing=max(0,2*u-1);
            const stride=u<.5?.244-.976*u:-.244*cos(PI*swing);
            ankle.set(p.x+side*.121,.098+.112*sin(PI*swing),p.z+stride);
            hip.set(ankle.x,.863+lift,p.z);
            const dy=hip.y-ankle.y,dz=hip.z-ankle.z,d=hypot(dy,dz);
            const along=(d*d+.385**2-.422**2)/(2*d),offset=sqrt(max(0,.385**2-along**2));
            knee.set(ankle.x,ankle.y+(dy*along-dz*offset)/d,ankle.z+(dz*along+dy*offset)/d);
            limb(legs[0],index,knee,hip);
            limb(legs[1],index,ankle,knee);
            matrix.makeRotationX(max(0,sin(PI*swing*2))*.27);
            matrix.setPosition(ankle.x,ankle.y-.098,ankle.z);
            legs[2].setMatrixAt(index,matrix);
          }
        }
      }
      for(let i=0;i<legs.length;i++)legs[i].instanceMatrix.needsUpdate=true;
    }
    animate(0);
    const box=new T.Box3().setFromObject(rig);
    const size=box.getSize(new V());
    rig.scale.setScalar(1/size.y);rig.position.copy(box.getCenter(new V())).multiplyScalar(-1/size.y);
    Object.assign(target.userData,{width:size.x/size.y,depth:size.z/size.y,animate});
    return target;
  }
  return makeLand;
})();
