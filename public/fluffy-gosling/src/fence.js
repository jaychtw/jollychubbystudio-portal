/* The ridge gateway has two clear widths: 2.5 m through the opening, 28 m
   from end to end. The three meshes use a single repeatable timber map. */
(() => {
  'use strict';
  const T=THREE, {min,max,PI,sin,cos,abs,sqrt}=Math;
  const TAU=2*PI;
  const clamp=x=>max(0,min(1,x));
  const color=c=>new T.Color(c);
  function seeded(seed) {
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }

  // Warped growth rings, streaks of pale sapwood, two knots and fine checks.
  function grain() {
    const width=512, height=128, data=new Uint8Array(width*height*4);
    const random=seeded(30148);
    const lines=Float32Array.from({length:height},()=>random()-.5);
    for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
      const u=i/width,v=j/height, phase=u*TAU;
      let t=v+.013*sin(2*phase+v*TAU)+.005*sin(3*phase-v*TAU);
      let dark=0;
      for(let n=0;n<2;n++){
        const x=(u-(n ? .769:.245))*3.77, y=v-(n ? .747:.276);
        const r=sqrt(x*x+y*y);
        if(r<.19) {
          t+=Math.sign(y)*.043*clamp(1-r/.19)**2;
          dark+=clamp(1-r/.057)*.62+clamp(1-r/.19)*.13*cos(176*r);
        }
      }
      const strand=lines[(Math.floor(t*height)+height)%height];
      const ring=sin(t*TAU*14+1.1*sin(t*TAU*5)+.23*sin(phase*5));
      const check=max(0,sin(t*TAU*23+.185*sin(phase*4)))**19 * max(0,sin(phase*5+t*TAU));
      const value=.866+.085*sin(t*TAU*4)+.206*strand+.072*ring-.081*ring**6
        -.243*check+.088*(random()-.5)-dark;
      const k=4*(j*width+i);
      data[k]=255*clamp(value);
      data[k+1]=255*clamp(value*.953);
      data[k+2]=255*clamp(value*.903);
      data[k+3]=255;
    }
    const map=new T.DataTexture(data,width,height);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true; map.colorSpace=T.SRGBColorSpace;
    map.needsUpdate=true;
    return map;
  }

  class Surface {
    constructor(){this.pos=[];this.uv=[];this.rgb=[];this.idx=[];}
    point(x,y,z,col,lum=1,u=0,v=0) {
      const i=this.pos.length/3;
      this.pos.push(x,y,z); this.uv.push(u,v);
      this.rgb.push(col.r*lum,col.g*lum,col.b*lum);
      return i;
    }
    quad(a,b,c,d) {this.idx.push(a,b,c,a,c,d);}
    finish(parent,name,mat) {
      const g=new T.BufferGeometry();
      for(const [key,values,size] of [['position',this.pos,3],['color',this.rgb,3],['uv',this.uv,2]])
        g.setAttribute(key,new T.Float32BufferAttribute(values,size));
      g.setIndex(this.idx);g.computeVertexNormals();
      const m=new T.Mesh(g,mat);
      m.name=name;m.receiveShadow=true;m.castShadow=name!=='Harebells and daisies';
      parent.add(m);
    }
  }

  window.createFence = function() {
    const root=new T.Group(), random=seeded(24061), map=grain();
    root.name='Ridge gate';
    const wood=new Surface(), nails=new Surface(), meadow=new Surface();
    const jitter=amount=>(random()-.5)*amount;
    const timber=[0xb98e69,0xb08b6c,0xb89778,0xc09d7f,0x98735a];
    const iron=color(0x342921), rim=color(0x695143);
    function bolt(x,y,z) {
      const points=[];
      const center=nails.point(x,y,z+.014,rim);
      for(let i=0;i<9;i++){
        const a=TAU*i/9;
        points.push([nails.point(x+.021*cos(a),y+.021*sin(a),z-.002,iron,.67),
          nails.point(x+.014*cos(a),y+.014*sin(a),z+.011,rim,1+.44*sin(a))]);
      }
      points.forEach(([a,b],i)=>{
        const [c,d]=points[(i+1)%9];
        nails.quad(a,c,d,b); nails.idx.push(b,d,center);
      });
    }

    // Octagonal sections yield a narrow sunlit bevel along all four edges.
    function plank(vertical,x,y,z,length,w,h,lean=0) {
      const col=color(timber[Math.floor(random()*timber.length)]);
      const u=random(), v=random(), curve=jitter(.025);
      const a=w*.5,b=h*.5, e=vertical ? .017:.012;
      const cross=[[-a,-b+e],[-a+e,-b],[a-e,-b],[a,-b+e],[a,b-e],[a-e,b],[-a+e,b],[-a,b-e]];
      const stops=[0,.012,.077,.24,.55,.78,.94,.986,1];
      const rings=stops.map((t,k)=>{
        const end=k===0||k===stops.length-1;
        const taper=end ? (vertical ? .835:.882):1;
        const warp=sin(t*PI)*curve;
        return cross.map(([a,b])=>{
          const p=a*taper+jitter(.0024), q=b*taper+jitter(.0021);
          return vertical ? [x+p+lean*t,y+t*length,z-q+.62*warp] :
            [x+t*length,y+p+warp+t*lean,z+q+warp*.41];
        });
      });
      for(let j=0;j<8;j++) {
        let prev;
        for(let k=0;k<rings.length;k++) {
          const t=stops[k], lum=(j%2 ? 1:1.21)*(vertical ? .46+.54*clamp(t*3.96):
            .855+.145*sin(t*PI))*(k===0||k===rings.length-1 ? .841:1);
          const current=[0,1].map(side=>{
            const m=(j+side)%8;
            return wood.point(...rings[k][m],col,lum,
              u+t*length*.403,v+.168*j+side*(j%2 ? .452:.054));
          });
          if (prev) wood.quad(prev[0],prev[1],current[1],current[0]);
          prev=current;
        }
      }
      for(let k of [0,rings.length-1]) {
        const cap=rings[k].map((p,m)=>wood.point(...p,col,k ? 1.17:.43,
          u+cross[m][0],v+2*cross[m][1]));
        if (!k) cap.reverse();
        for(let j=1;j<7;j++)wood.idx.push(cap[0],cap[j],cap[j+1]);
      }
    }

    const leaf=color(0x648334), stem=color(0x56712e), tip=color(0xaac453);
    function tuft(x,z,height,n) {
      for(let i=0;i<n;i++) {
        const a=TAU*random(),s=sin(a),c=cos(a);
        const h=height*(.37+.69*random()),w=.006+.011*random();
        const lean=h*(.227+.746*random());
        const x0=x+jitter(.074),z0=z+jitter(.074), glow=.53+.63*random();
        const p=meadow.point(x0-w*s,0,z0+w*c,stem,.43);
        const q=meadow.point(x0+w*s,0,z0-w*c,stem,.43);
        const r=meadow.point(x0+.29*lean*c+w*s,.61*h,z0+.29*lean*s-w*c,leaf,glow);
        const t=meadow.point(x0+.29*lean*c-w*s,.61*h,z0+.29*lean*s+w*c,leaf,glow);
        const end=meadow.point(x0+c*lean,h,z0+s*lean,tip,glow);
        meadow.quad(p,q,r,t); meadow.idx.push(t,r,end);
      }
    }
    function bloom(x,z,h,petal,n) {
      const x1=x+jitter(.122), r=.029+.027*random();
      const rootL=meadow.point(x-.004,0,z,stem,.46), rootR=meadow.point(x+.004,0,z,stem,.53);
      const headL=meadow.point(x1-.003,h,z,leaf),headR=meadow.point(x1+.003,h,z,leaf);
      meadow.quad(rootL,rootR,headR,headL);
      const tilt=.397+.789*random(),c=cos(tilt),s=sin(tilt);
      const yellow=color(0xffbc1f),seed=meadow.point(x1,h+r*.31*s,z+r*.31*c,yellow,1.57);
      const points=[];
      for(let i=0;i<n;i++) {
        const angle=i*TAU/n, a=cos(angle),b=sin(angle);
        const point=(u,v,d,col,l=1)=>meadow.point(x1+r*(a*u-b*v),
          h+r*(c*(b*u+a*v)+d*s),z+r*(-s*(b*u+a*v)+d*c),col,l);
        const width=1.92/n;
        const p=point(.08,0,0,petal,.56),q=point(.637,-width,.067,petal),
          t=point(.637,width,.067,petal),end=point(.986,0,.204,petal,1.2);
        meadow.quad(p,q,end,t);
        points.push(point(.333,0,.117,yellow));
      }
      points.forEach((a,i)=>meadow.idx.push(seed,a,points[(i+1)%n]));
    }
    function flowers(x,z) {
      const [hue,petals]=[[0xfff7e7,9],[0xffc41f,6],[0x6482f2,5],
        [0xf298ad,6],[0xfffcec,8]][Math.floor(5*random())];
      const pigment=color(hue),height=.175+random()*.216;
      for(let i=0;i<5;i++) tuft(x+jitter(.37),z+jitter(.135),height*.68,8);
      for(let i=0;i<6;i++) bloom(x+jitter(.35),z+jitter(.161),
        height*(.636+.431*random()),pigment,petals);
    }

    for(const sign of [-1,1]) {
      let previous;
      for(let i=0;i<=5;i++){
        const x=sign*(1.351+i*(13.899-1.351)/5);
        const lean=i===0||i===5 ? 0:jitter(.046);
        plank(true,x,0,0,1.22-(i===0 ? 0:random()*.041),.198,.205,lean);
        for (const y of [.403,.892]) {
          if(previous!==undefined)
            plank(false,min(previous,x),y,.105,abs(x-previous),.167,.091,jitter(.013));
          bolt(x+lean*.69+(i===5 ? -sign:sign)*.041,y,.151);
          if(i!==0&&i!==5) bolt(x+lean*.69-sign*.031,y,.151);
        }
        for(let n=0;n<3;n++) tuft(x+(i===5 ? -sign:sign)*(.176+.083*n),.124+jitter(.09),.243,13);
        if (i!==5) {
          flowers(x+sign*.368,.215);
          flowers(x+sign*(1.23+jitter(.732)),.175);
          flowers(x+sign*(1.91+jitter(.332)),-.14);
          for(let n=0;n<12;n++) tuft(x+sign*(.175+n*.19),jitter(.36),.113,8);
        }
        previous=x;
      }
    }
    wood.finish(root,'Silvered larch',new T.MeshStandardMaterial({
      map,vertexColors:true,roughness:.89,bumpMap:map,bumpScale:.017
    }));
    nails.finish(root,'Iron studs',new T.MeshStandardMaterial({
      vertexColors:true,roughness:.47,metalness:.23
    }));
    meadow.finish(root,'Harebells and daisies',new T.MeshStandardMaterial({
      vertexColors:true,roughness:.95,side:T.DoubleSide
    }));
    return root;
  };
})();
