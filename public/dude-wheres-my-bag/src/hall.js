// Airport service galleries. Each bay is a single baked mesh plus light cards.
// The atlas is shared by all five interiors and survives a race restart.
(function () {
  'use strict';
  const T = THREE;
  const zones = [
    // end, spread, clear roof, wayfinding, structural steel, accent, glass
    [165, 18, 13.8, 'TRANSFER', 0x46596e, 0xffbd32, 0xb4ddfa],
    [340, 12, 10.3, 'SECURITY', 0x263c50, 0x2aeaff, 0x60e9ff],
    [495, 16, 13.3, 'BARCODE',  0x536373, 0xff693c, 0xc2e1f9],
    [704, 20, 11.9, 'SORTING',  0x343948, 0xfca13c, 0xed996a],
    [864, 20, 14.9, 'DISPATCH', 0x535668, 0xffba2f, 0xffe6b5]
  ];
  function materials(rand) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    function rect(x, y, w, h, color) { g.fillStyle=color; g.fillRect(x,y,w,h); }
    function grad(y,h,colors) {
      const fill=g.createLinearGradient(0,y,0,y+h);
      colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1), c));
      return fill;
    }
    function label(x,y,s,font,color,limit=240) {
      g.font='900 '+font+'px Arial, sans-serif'; g.fillStyle=color; g.fillText(s,x,y,limit);
    }
    function wallShade() {
      const v=grad(0,256,['#101828b0','#182d4161','#2835440f','#00000000','#15243324','#020c18b0']);
      rect(0,0,256,256,v);
      g.save();g.transform(1,0,-.61,1,50,0);
      rect(-34,0,98,256,'#17283a36');
      rect(66,0,6,256,'#12223849');
      rect(195,0,9,256,'#12223839');
      g.restore();
    }
    function tile(i, paint) {
      g.save(); g.translate(256*(i%4),256*Math.floor(i/4));
      g.beginPath(); g.rect(0,0,256,256); g.clip();
      paint(); g.restore();
    }
    function scratches(n, length) {
      for (let i=0; i<n; i++) {
        g.globalAlpha=rand()*.13;
        rect(rand()*256,rand()*256,1+rand()*length,1+rand()*1.5,rand()<.5?'#000':'#fff');
      }
      g.globalAlpha=1;
    }
    tile(0,()=>rect(0,0,256,256,'white'));
    tile(1,()=>{
      rect(0,0,256,256,grad(0,256,['#84888a','#c3c6c8','#ddd','#b5b7b9','#919498']));
      for(let i=0;i<256;i+=64) {
        rect(0,i,256,1,'#646668'); rect(i,0,1,256,'#66696d');
        rect(0,i+1,256,1,'#ffffff30'); rect(i+1,0,1,256,'#ffffff20');
      }
      scratches(4000,3);
      g.transform(1,0,-.35,1,38,0);
      for(let i=0;i<3;i++) {
        rect(64+i*68,0,29,256,'#ffffff38');
        rect(65+i*68,0,1,256,'#ffffff33');
      }
      rect(0,45,256,7,'#13233635'); rect(0,134,256,24,'#13233618');
    });
    tile(2,()=>{
      rect(0,0,256,256,grad(0,256,['#455262','#b2b6bc','#cccfd0','#717c87']));
      rect(0,47,256,7,'#545864'); rect(0,211,256,45,'#464d5b');
      for(let i=0;i<256;i+=32)rect(i,0,1,256,'#353c494f');
      rect(27,76,143,180,'#212a33'); rect(34,90,129,166,grad(90,166,['#313e4c','#a2aab1','#67727c']));
      for(let i=96;i<256;i+=6) rect(34,i,129,2,'#36404a9e');
      rect(34,145,129,16,'#2a3439');
      for(let i=38;i<161;i+=32) rect(i,147,24,11,'#89a9bf');
      rect(76,71,41,4,'#fffdea'); rect(182,155,31,101,'#373e4b');
      rect(185,159,25,93,'#58758b'); rect(189,164,17,24,'#bfdbea');
      rect(193,147,11,4,'#43ffbd'); rect(171,160,5,9,'#c3452a');
      rect(217,195,11,21,'#9c3521'); rect(219,187,6,4,'#28313c');
      scratches(900,2);wallShade();
    });
    tile(3,()=>{
      rect(0,0,256,256,grad(0,256,['#8698ac','#fff','#fff','#d5e7ec']));
      g.fillStyle=grad(0,256,['#12273b80','#7798a835','#00000000','#bed4e200','#0c2c4477']);
      g.fillRect(0,0,256,256);
      for(let i=0;i<70;i++) rect(i*4,126+rand()*14,10,155,'#fbffff31');
      g.save(); g.transform(1,0,-.53,1,85,0);
      for(let i=0;i<6;i++) rect(i*68,0,48,256,'#fff3');
      g.restore();
      for(let i=0;i<=256;i+=32){
        rect(i-1,0,2,256,'#263549'); rect(i-2,0,1,256,'#798899');
        rect(0,i*2-2,256,4,'#425465');
      }
      rect(0,0,256,5,'#4e5c68'); rect(0,251,256,5,'#4e5c68');
    });
    tile(4,()=>{
      rect(0,0,256,256,'#333e49');
      for(let i=0;i<256;i+=64)for(let j=0;j<256;j+=128){
        rect(i+1,j+1,62,126,grad(j,128,['#74828e','#d2d7db','#97a4af']));
        rect(i+6,j+8,50,38,'#28333d');
        for(let y=10;y<46;y+=4)rect(i+6,j+y,50,1,'#97a3ab');
        rect(i+6,j+96,12,5,'#e05530'); rect(i+6,j+106,21,2,'#4f5b65');
        rect(i+56,j+70,3,17,'#3e434c'); rect(i+4,j+67,11,4,'#a0e2ea');
      }
      scratches(2500,3);wallShade();
    });
    tile(5,()=>{
      rect(0,0,256,256,grad(0,256,['#6a7681','#bbc6d1','#a3acb8','#566270']));
      for(let i=0;i<256;i+=8){
        rect(i,0,3,256,'#3a495978'); rect(i+3,0,1,256,'#e9f3ff67');
        if(i%64===0)rect(0,i,256,3,'#3f4b5b');
      }
      scratches(800,4);
    });
    tile(6,()=>{
      rect(0,0,256,256,'#181c20'); g.transform(1,0,.75,1,0,0);
      for(let x=-256;x<256;x+=64)rect(x,0,32,256,'#ffc228');
      scratches(3000,2);
    });
    tile(7,()=>{
      rect(0,0,256,256,grad(0,256,['#252c35','#4e5560','#333742']));
      for(let i=0;i<256;i+=12){rect(0,i,256,2,'#10141a');rect(0,i+2,256,1,'#969aa1');}
      scratches(1000,4);
    });
    zones.forEach((z,i)=>tile(i+8,()=>{
      const color='#'+z[5].toString(16).padStart(6,'0');
      rect(0,0,256,256,'#142130'); rect(0,0,256,45,color);
      label(14,33,'TPE    /    ZONE',28,'#121b27',222);
      label(10,187,'0'+(i+1),180,'#fff',233);
      label(13,235,z[3],39,color,224);
      rect(12,198,229,2,'#c3ccd9');
    }));
    tile(13,()=>{
      rect(0,0,256,256,grad(0,256,['#c1966b','#e5b27f','#b4906e']));
      rect(97,0,43,125,'#9c6847'); rect(97,0,5,125,'#ffffff46');
      rect(143,57,86,57,'#fffcf1'); label(146,81,'JA 812',16,'#221e1c');
      for(let x=148;x<225;x+=4)rect(x,86,1+rand()*2,19,'#211c1a');
      g.save(); g.translate(18,151);g.rotate(-.058); rect(0,0,130,45,'#9d3f27');
      label(5,34,'FRAGILE',30,'#f7d5a8',120); g.restore();
      scratches(1800,2);
    });
    tile(14,()=>{
      let f=g.createRadialGradient(128,128,2,128,128,123);
      f.addColorStop(0,'#fff'); f.addColorStop(.28,'#ffffff8f'); f.addColorStop(.55,'#ffffff3d');
      f.addColorStop(1,'#ffffff00'); rect(0,0,256,256,f);
    });
    tile(15,()=>{
      const f=grad(0,256,['#ffffff00','#ffffffea','#ffffff80','#ffffff00']);
      rect(0,0,256,256,f); g.globalCompositeOperation='destination-in';
      const v=g.createLinearGradient(0,0,256,0);
      ['#ffffff00','#ffffff87','#fffffffd','#ffffffb2','#ffffff00'].forEach((s,i)=>v.addColorStop(i/4,s));
      rect(0,0,256,256,v);
    });
    const map=new T.CanvasTexture(c);
    map.encoding=T.sRGBEncoding;
    map.anisotropy=2;
    const opts={vertexColors:true,side:T.DoubleSide,map};
    return [
      new T.MeshBasicMaterial(opts),
      new T.MeshBasicMaterial({...opts,transparent:true,depthWrite:false,opacity:.18,blending:T.AdditiveBlending,fog:false}),
      new T.MeshBasicMaterial({...opts,transparent:true,depthWrite:false,opacity:.72})
    ];
  }

  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(p,s)=>[p[0]*s,p[1]*s,p[2]*s];
  const mid=(a,b)=>mul(add(a,b),.5);
  const cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=p=>mul(p,1/(Math.hypot(...p)||1));
  const up=[0,1,0], white=0xffffff, yellow=0xffb727, black=0x171f29;
  const colors=new Map();
  function linear(c) {
    if(!colors.has(c))colors.set(c,new T.Color(c).convertSRGBToLinear().toArray());
    return colors.get(c);
  }
  // A compact, indexed static buffer. Normals are implicit in the baked lighting.
  function batch() {
    const pos=[],rgb=[],uv=[],idx=[];
    function quad(a,b,c,d,color,tile=0,k=1,topK=k, t0=0,t1=1) {
      const offset=pos.length/3;
      pos.push(...a,...b,...c,...d);
      const [r,g,bv]=linear(color);
      const r0=r*k,g0=g*k,b0=bv*k,r1=r*topK,g1=g*topK,b1=bv*topK;
      rgb.push(r0,g0,b0,r0,g0,b0,r1,g1,b1,r1,g1,b1);
      const s=(tile%4)*.25, t=1-Math.floor(tile/4)*.25;
      const x0=s+.005+.24*t0, x1=s+.005+.24*t1;
      uv.push(x0,t-.245,x1,t-.245,x1,t-.005,x0,t-.005);
      idx.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
    }
    function draw(group, material) {
      if (!idx.length) return;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(idx); geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);
      group.add(mesh);
    }
    return {quad,draw};
  }

  window.makeHall = function (scene, frame) {
    let seed=16083;
    const rand=()=> (seed=(seed*16807)%2147483647)/2147483647;
    const mats=materials(rand);
    const hall=new T.Group(), pieces=[];
    hall.name='TPE · baggage services';
    scene.add(hall);

    function makeBay(start,end,index,zone,previous) {
      const [,width,H, ,iron,accent,light]=zones[zone];
      const [,oldWidth,oldH]=zones[previous];
      const scan=zone===1, sort=zone===3, sunset=zone===4;
      const steel=scan?0x537c99:sort?0x675b5a:0x8492a1;
      const warm=sort||sunset;
      const floor=-4, h=H-1.9;
      const F=frame(start), G=frame(end);
      const basis=f=>[Math.cos(f.yaw),0,-Math.sin(f.yaw)];
      const X=basis(F), X1=basis(G), Z=cross(up,X);
      const L=[F.x,0,F.z], R=[G.x,0,G.z];
      const at=(t,d,y)=>{
        const a=add(L,mul(X,d)), b=add(R,mul(X1,d));
        return [a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t];
      };
      const offset=(a,dx,dy=0,dz=0)=>[a[0]+X[0]*dx+Z[0]*dz,a[1]+dy,a[2]+X[2]*dx+Z[2]*dz];
      const group=new T.Group();
      const main=batch(), fx=batch(), shade=batch();
      const quad=main.quad;
      function panel(a,b,c,d,col,tile,k,k1) {
        // Split broad surfaces at the bracing so a tight turn never sends a
        // wall-sized triangle across the camera's near plane all at once.
        const u=sub(b,a),v=sub(c,d);
        for(let j=0;j<4;j++){
          const t=j/4,q=(j+1)/4;
          quad(add(a,mul(u,t)),add(a,mul(u,q)),add(d,mul(v,q)),add(d,mul(v,t)),col,tile,k,k1,t,q);
        }
      }
      function prism(o,x,y,z,c,k=1,tile=0) {
        const a=sub(sub(sub(o,x),y),z), b=add(a,mul(x,2)), d=add(a,mul(y,2)), e=add(b,mul(y,2));
        const z2=mul(z,2), f=add(a,z2), g=add(b,z2), j=add(d,z2), i=add(e,z2);
        quad(a,b,e,d,tile>=8&&tile<=12?white:c,tile,.80*k,1.18*k);
        quad(f,g,i,j,c,0,.55*k,.84*k);
        quad(a,f,j,d,c,0,.49*k,.66*k);
        quad(b,g,i,e,c,0,.68*k,.88*k);
        quad(d,e,i,j,c,0,1.56*k);
        quad(a,b,g,f,c,0,.34*k);
      }
      function box(o,w,y,d,c,k=1,tile=0) {
        prism(o,mul(X,w/2),[0,y/2,0],mul(Z,d/2),c,k,tile);
      }
      function beam(a,b,w,h,c,k=1) {
        const v=sub(b,a), x=Math.abs(v[0])+Math.abs(v[2])<.001?X:unit(cross(v,up));
        prism(mid(a,b),mul(x,w/2),mul(unit(cross(x,v)),h/2),mul(v,.5),c,k);
      }
      function tube(a,b,r,c) {
        const v=unit(sub(b,a)),x=unit(cross(v,up)),y=unit(cross(x,v));
        const n=10, bands=[.63,1.38,1.75,1.1,.86,.43,.29,.37,1.14,.58];
        let p=mul(x,r);
        for(let i=0;i<n;i++) {
          const t=(i+1)*Math.PI*2/n, q=add(mul(x,Math.cos(t)*r),mul(y,Math.sin(t)*r));
          quad(add(a,p),add(a,q),add(b,q),add(b,p),c,0,bands[i]);p=q;
        }
      }
      function card(batch,o,w,y,c,tile,k=1) {
        batch.quad(offset(o,-w/2,-y/2),offset(o,w/2,-y/2),offset(o,w/2,y/2),offset(o,-w/2,y/2),c,tile,k);
      }
      function spot(batch,o,w,d,c,k=1) {
        batch.quad(offset(o,-w/2,0,-d/2),offset(o,w/2,0,-d/2),offset(o,w/2,0,d/2),offset(o,-w/2,0,d/2),c,14,k);
      }
      function shaft(u,roof,w,shift) {
        fx.quad(at(.38,u+shift-w,floor),at(.38,u+shift+w,floor),at(.38,u+.47*w,roof),at(.38,u-.47*w,roof),light,14,.38,1.52);
        spot(fx,at(.38,u+shift,floor+.04),3*w,12,light,.95);
      }
      function channel(a,b,w,y,c) {
        beam(a,b,w*.66,y,c);
        for(const s of [-1,1]){
          const dy=[0,s*y*.5,0];
          beam(add(a,dy),add(b,dy),w,.06,c,1.5);
        }
      }
      function handrail(a,b,n) {
        for(const dy of [.53,1.03]) beam(add(a,[0,dy,0]),add(b,[0,dy,0]),.05,.049,yellow);
        for(let q=0;q<n;q++) {
          const base=add(a,mul(sub(b,a),q/n));
          beam(base,add(base,[0,1.04,0]),.056,.056,yellow);
        }
      }
      function crate(o,w,h,d,ang,caseColor) {
        const x=add(mul(X,Math.cos(ang)),mul(Z,Math.sin(ang))), z=cross(up,x);
        const loc=(a,b,c)=>add(add(o,mul(x,a)),add(mul(z,c),[0,b,0]));
        const obj=(a,b,c,W,H,D,color,k,tile=0)=>prism(loc(a,b,c),mul(x,W/2),[0,H/2,0],mul(z,D/2),color,k,tile);
        spot(shade,add(o,[0,.01,0]),w*2.7,d*2.2,0);
        if(!caseColor) {
          obj(0,h/2,0,w,h,d,0xb58655,.97);
          main.quad(loc(-w*.5,0,-d*.5-.006),loc(w*.5,0,-d*.5-.006),
            loc(w*.5,h,-d*.5-.006),loc(-w*.5,h,-d*.5-.006),white,13,.64,.86);
          obj(0,h+.005,0,w,.018,d,0xc39864,.9);
          obj(0,h+.016,0,w*.19,.01,d+.015,0x83552e);
        } else {
          // Molded cases with a chamfered shell, black zipper and paper tag.
          const P=(a,b,z)=>loc(a*w,b*h,z*d);
          const corners=[[-.4,0],[.4,0],[.5,.12],[.5,.88],[.4,1],[-.4,1],[-.5,.88],[-.5,.12]];
          for(let i=0;i<8;i++){
            const a=corners[i],b=corners[(i+1)%8],k=[.42,.52,.76,1.36,1.5,1.22,.88,.5][i];
            quad(P(...a,-.48),P(...b,-.48),P(...b,.48),P(...a,.48),caseColor,0,k);
          }
          for(const z of [-.48,.48]){
            quad(P(-.4,0,z),P(.4,0,z),P(.4,1,z),P(-.4,1,z),caseColor,0,.64,1.14);
            for(const t of [-1,1])quad(P(.4*t,0,z),P(.5*t,.12,z),P(.5*t,.88,z),P(.4*t,1,z),caseColor,0,.56,.91);
          }
          obj(0,h/2,0,w*1.012,h*1.026,.042,black,.85);
          obj(0,h+.045,0,.24,.061,.068,black,1.2);
          obj(.15,h*.62,-d*.49,.1,.19,.013,white,.86);
        }
      }

      // Concrete, expansion joints, floor paint and diffuse shadows beneath the belt.
      for(let i=0;i<4;i++) {
        const a=(i-2)*.5, b=a+.5;
        panel(at(0,oldWidth*a,floor),at(1,width*a,floor),at(1,width*b,floor),at(0,oldWidth*b,floor),
          scan?0x507697:warm?0xb6a79d:0x9caab4,1,.72,1);
      }
      shade.quad(at(0,-7.5,floor+.02),at(0,7.5,floor+.02),at(1,7.5,floor+.02),at(1,-7.5,floor+.02),0x071121,15);
      function ribbon(a,b,y,c,tile,k=1) {
        quad(at(0,a,y),at(0,b,y),at(1,b,y),at(1,a,y),c,tile,k);
      }
      for (const side of [-1,1]) {
        const S=(t,d,y)=>at(t,side*d,y);
        const longitudinal=(x,y,w,d,c,k=1)=>beam(S(0,x,y),S(1,x,y),w,d,c,k);
        for(const d of [5.2,9.3])ribbon(side*d,side*(d+.085),floor+.014,yellow);
        for(let k=0;k<4;k++)quad(S(k/4,10,floor+.02),S(k/4,10.14,floor+.02),S(k/4+.13,10.14,floor+.02),S(k/4+.13,10,floor+.02),white,0,.7);

        // Full-height loading bays, clerestory windows and galleries.
        const wall=(y0,y1,tile,c,k0,k1)=>panel(S(0,oldWidth,y0),S(1,width,y0),S(1,width,y1),S(0,oldWidth,y1),c,tile,k0,k1);
        wall(floor,4.5,(index+(side===1?1:0))%3===0?4:2,scan?0x84a5c4:warm?0xf1decb:0xdde5f0,.73,scan?.48:.83);
        wall(4.5,7,5,steel,.55,.94);
        panel(S(0,oldWidth,7),S(1,width,7),S(1,width,H),S(0,oldWidth,oldH),scan||sort?steel:light,scan||sort?4:3,scan||sort?.51:1.23,scan||sort?.78:1.02);
        const w0=oldWidth-.25,w1=width-.25;
        for(const y of [4.47,6.91])beam(S(0,w0,y),S(1,w1,y),.36,.28,iron);
        tube(S(0,w0-.18,3.85),S(1,w1-.18,3.85),.37,steel);
        longitudinal(10.4,4.68,1.86,.33,iron);
        longitudinal(9.49,4.45,.25,.45,steel);
        handrail(S(0,9.54,4.84),S(1,9.54,4.84),5);
        if(!scan&&index%3===1) {
          beam(S(0,9.7,4.45),S(.65,9.7,-2),.27,.37,iron);
          handrail(S(0,9.7,4.76),S(.65,9.7,-1.68),6);
          for(let j=0;j<12;j++){
            const t=.65*j/12;
            beam(S(t,9.8,4.38-6.45*j/12),S(t,11.45,4.38-6.45*j/12),.54,.1,steel);
          }
        }

        // Slab girder portals. Rubber hazard sleeves protect the bottom flange.
        const col=scan?8.45:9.64;
        const cy=(floor+oldH)/2;
        const pillar=S(0,col,cy);
        box(pillar,.59,oldH-floor,.65,iron);
        box(offset(pillar,-.34),.09,oldH-floor,.83,steel);
        box(offset(pillar,.34),.09,oldH-floor,.83,steel);
        box(S(0,col,floor+.32),1.16,.64,1.23,steel);
        spot(shade,S(0,col,floor+.028),4.2,3.8,0);
        beam(S(0,col,oldH-4.3),S(0,col-3.45,oldH-.98),.32,.44,iron);
        beam(S(0,col,2.55),S(0,col+2.35,4.58),.21,.28,iron);
        const ySleeve=F.y-.72;
        for(let j=-1;j<2;j++)card(main,offset(S(0,col,ySleeve+j*.98),0,0,-.42),.76,.985,white,6,.93);
        if(index%3!==2&&side===(sort?(index%2?-1:1):index%3?1:-1)){
          const level=F.y+2.82, place=scan?7.13:8.02;
          const face=offset(S(0,place,level),0,0,-.65);
          beam(offset(S(0,col,level),0,0,-.37),offset(face,0,0,.13),.13,.15,black);
          box(face,2.01,2.05,.19,black,1.15,8+zone);
          box(offset(face,0,1.05,-.08),1.75,.05,.15,white);
        }
        const lightY=F.y+1.46;
        box(offset(S(0,col,lightY),0,0,-.42),.56,.125,.083,accent,1.8);
        card(fx,offset(S(0,col,lightY),0,0,-.52),2.7,1.5,accent,14,1.3);
        // Service pipes run parallel to the sorter.
        const pipes=sort?3:2;
        for(let j=0;j<pipes;j++) {
          const x=7.8+j*.71, y=scan?7.5:sort?7.84:8.7;
          tube(S(0,x,y),S(1,x,y),j?.19:.31,j?iron:steel);
          tube(S(0,x,y),S(.016,x,y),j?.23:.35,iron);
        }

        // The two adjacent luggage lines climb and sink independently.
        function beltHeight(s,track) {return track.y-.55+1.02*Math.sin(.052*s+side*1.27);}
        const b0=beltHeight(start,F),b1=beltHeight(end,G), x=side===1?7.21:7.01;
        const B=(t,d,y)=>S(t,x+d,b0+(b1-b0)*t+y);
        quad(B(0,-.94,0),B(0,.94,0),B(1,.94,0),B(1,-.94,0),white,7,.76,1.27);
        for(const k of [-1,1]) {
          beam(B(0,k*.94,-.12),B(1,k*.94,-.12),.14,.49,steel,1.37);
          beam(B(0,k*.94,.133),B(1,k*.94,.133),.142,.034,0xdee5e8);
          beam(B(0,k*.94,-.31),B(1,k*.94,-.31),.15,.09,black);
          if(scan||sort)beam(B(0,k*.944,.06),B(1,k*.944,.06),.147,.055,accent,1.95);
        }
        for(let j=0;j<2;j++) {
          const t=j*.5+.12;
          beam(S(t,x,floor),B(t,0,-.29),.44,.46,iron);
          beam(B(t,-.95,-.34),B(t,.95,-.34),.44,.24,steel);
          spot(shade,S(t,x,floor+.027),2.4,2.1,black);
        }
        for(let j=0;j<(sort?3:2);j++) {
          const t=(j+.23+.43*rand())/(sort?3:2);
          const color=[0x6e412e,0x9d2144,0x214b71,0xf19c1e,0x1b807c][Math.floor(rand()*5)];
          const size=.58+.41*rand();
          crate(B(t,.49*rand()-.245,.045),size,size*(.56+rand()*.54),.55+rand()*.29,rand()*.48-.24,rand()<.52?color:null);
        }
        if(zone===2&&index%2===(side>0?1:0)) {
          // The secondary belts are scanned in parallel with the race lane.
          const t=.16;
          for(const n of [-1,1]) {
            beam(B(t,1.14*n,-.28),B(t,1.14*n,2.5),.28,.46,iron);
            beam(B(t,1.01*n,.15),B(t,1.01*n,2.11),.049,.4,0xff3d17,2.6);
          }
          beam(B(t,-1.27,2.38),B(t,1.27,2.38),.54,.54,iron);
          beam(B(t,-1.28,2.6),B(t,1.28,2.6),.58,.1,accent,1.5);
          beam(B(t,-1,2.09),B(t,1,2.09),.11,.13,0xff613b,2.7);
          for(let n=0;n<15;n++) {
            const x=(n-7)*.107;
            box(offset(B(t,x,2.35),0,0,-.33),n%2?.04:.082,.25,.017,white,1.4);
          }
          const lens=0xff1806;
          card(fx,offset(B(t,0,2.06),0,0,-.28),3.65,1.25,lens,14,2.54);
          card(fx,B(t,0,1.09),2.29,3.76,lens,15,1.69);
          spot(fx,B(t,0,.057),2.42,2.2,lens,2.32);
        }
        if(index%2===0&&!scan) {
          for(let i=0;i<4;i++){
            const p=S(.32+i%2*.15,13.6,floor+Math.floor(i/2)*1.16);
            crate(p,1.52,1.14,1.56,.06,null);
          }
        }
      }
      // Corrugated steel deck with longitudinal glass skylights and Warren trusses.
      for(let j=-2;j<=2;j++) {
        const a=(j-.5)/2.5,b=(j+.5)/2.5;
        const lit=!scan&&!sort&&(j===0||(sunset&&j===1));
        panel(at(0,a*oldWidth,oldH),at(1,a*width,H),at(1,b*width,H),at(0,b*oldWidth,oldH),
          lit?light:steel,lit?3:5,lit?1.65:.35,lit?1.41:.86);
        beam(at(0,a*oldWidth,oldH-.24),at(1,a*width,H-.24),.21,.44,iron);
      }
      channel(at(0,-oldWidth,oldH-1.59),at(0,oldWidth,oldH-1.59),.41,.38,iron);
      channel(at(0,-oldWidth,oldH-.17),at(0,oldWidth,oldH-.17),.47,.32,iron);
      for(let j=-7;j<7;j++) {
        const a=oldWidth*j/7,b=oldWidth*(j+1)/7;
        beam(at(0,a,oldH-(j%2?1.45:.25)),at(0,b,oldH-(j%2?.25:1.45)),.18,.18,steel);
      }
      for (const side of [-1,1]) {
        // Suspended strip lights and a little spill on the frame.
        const x=side*(scan?3.5:5.6);
        beam(at(.12,x,oldH-2.13),at(.86,x,H-2.13),.39,.17,black);
        beam(at(.135,x,oldH-2.24),at(.85,x,H-2.24),.27,.066,light,2.35);
        fx.quad(at(.12,x-1.4,oldH-2.3),at(.12,x+1.4,oldH-2.3),at(.86,x+1.4,H-2.3),at(.86,x-1.4,H-2.3),light,15,1.85);
      }
      if (!scan&&!sort&&index%3!==1) {
        shaft(-2,H,sunset?5.4:3.35,sunset?-9:7.7);
        if(sunset)shaft(3.58,H,1.32,-8.4);
      }
      if (scan) {
        // Luminous shields recessed outside the edges of the conveyor.
        for(const side of [-1,1]) {
          const a=side*5.86,b=side*4.26,y=F.y+5.45;
          beam(at(0,a,F.y-2.45),at(0,a,y),.82,.86,iron);
          beam(at(0,a,y),at(0,b,y+1.63),.84,.88,iron);
          beam(at(0,a-.44*side,F.y-2.45),at(0,a-.44*side,y),.16,.27,accent,1.5);
          beam(at(0,a-.44*side,y),at(0,b-.44*side,y+1.63),.16,.27,accent,1.5);
          card(fx,offset(at(0,a-.42*side,y-2.4),0,0,-.36),3.3,13,accent,14,2.1);
          spot(fx,at(0,a,floor+.04),9,10,accent,1.42);
        }
        beam(at(0,-4.4,F.y+7.21),at(0,4.4,F.y+7.21),.83,.83,iron);
        beam(at(0,-4,F.y+6.91),at(0,4,F.y+6.91),.87,.15,accent,1.68);
      } else if((sort&&index%2===0)||(!sort&&index%4===1)) {
        // A staff crossing suspended over the active lane.
        const y=F.y+7.2;
        box(at(0,0,y),19.4,.45,1.89,iron);
        channel(at(0,-9.7,y-.24),at(0,9.7,y-.24),.42,.49,steel);
        for(const t of [-.88,.88]) {
          handrail(offset(at(0,-9.7,y+.22),0,0,t),offset(at(0,9.7,y+.22),0,0,t),13);
          beam(offset(at(0,-9.7,y-.12),0,0,t),offset(at(0,9.7,y-.12),0,0,t),.18,.25,steel);
        }
        for(const side of [-1,1]) {
          const o=at(0,side*6,y);
          box(offset(o,0,-.58),3.4,.09,.48,light,2.6);
          card(fx,offset(o,0,-.66,-.94),6,1.87,light,14,1.66);
          beam(offset(o,0,-.17,-.82),offset(o,0,oldH-y-1.52,-.82),.19,.19,iron);
          card(main,offset(o,0,-.12,-1),3.1,.44,white,6);
        }
      }
      if(sort) {
        const s=index%2?1:-1;
        const u=at(0,s*6.3,F.y+3.4);
        box(u,1.72,1.4,1.4,iron);
        card(main,offset(u,0,-.29,-.71),1.7,.39,white,6);
        box(offset(u,0,.76),.49,.19,.53,accent,2.2);
        card(fx,offset(u,0,.83,-.77),3,3,accent,14,1.5);
        beam(offset(u,0,.34),at(0,s*8.8,h),.69,.58,yellow);
        beam(offset(u,-.29*s,.24),at(0,s*7.76,h),.18,.16,steel);
      }
      if (sunset&&index%2===0) {
        // Orange running beams of the airside lifting gantry.
        const side=index%4===0?1:-1;
        const a=at(0,7.95*side,oldH-2.12),b=at(0,15.7*side,oldH-2.12);
        channel(a,b,1.25,.75,yellow);
        const winch=mid(a,b);
        box(offset(winch,0,-.76),1.9,1.02,1.33,iron);
        card(main,offset(winch,0,-.76,-.68),1.8,.74,white,6);
        for(const x of [-.56,.56]){
          beam(offset(winch,x,-1.18),offset(winch,x,-3.78),.051,.06,black);
        }
        box(offset(winch,0,-3.78),1.58,.42,.43,yellow);
      }
      if(end===864) {
        // Frame the airside reveal. The open door is wider than the game lane.
        const E=(x,y)=>at(1,x,y);
        for(const side of [-1,1]){
          quad(E(side*6,floor),E(side*width,floor),E(side*width,H),E(side*6,H),steel,5,.65,1.1);
          beam(E(side*6,floor),E(side*6,H),.66,.54,iron);
          for(let y=-2;y<7;y+=2)card(main,offset(E(side*6,y+1),0,0,-.31),.69,2.02,white,6,1.25);
          beam(E(side*5.58,-1),E(side*5.58,7),.07,.07,light,1.55);
          const lamp=offset(E(side*6.88,4.83),0,0,-.37);
          box(lamp,.72,1.36,.41,black);
          box(offset(lamp,0,.28,-.22),.44,.41,.088,0x483429);
          box(offset(lamp,0,-.28,-.22),.44,.41,.088,0x4bf6a0,1.68);
          card(fx,offset(lamp,0,-.28,-.36),2.6,2.6,0x21ff9e,14,2.03);
        }
        quad(E(-6,7),E(6,7),E(6,H),E(-6,H),steel,5);
        quad(E(-6,floor),E(6,floor),E(6,-1.6),E(-6,-1.6),iron,4);
        beam(E(-6,7),E(6,7),.45,.39,iron);
        card(fx,offset(E(0,5),0,0,-1),20,14,light,14,1.26);
      }
      main.draw(group,mats[0]);
      fx.draw(group,mats[1]);
      shade.draw(group,mats[2]);
      hall.add(group);
      pieces.push({start,end,group});
    }
    let s=-26, id=0, old=0;
    zones.forEach(([end],zone)=>{
      const count=Math.ceil((end-s)/15.5),step=(end-s)/count;
      for(let i=0;i<count;i++) {
        const limit=i===count-1?end:s+step;
        makeBay(s,limit,id++,zone,old); old=zone;s=limit;
      }
    });
    function update(distance,time) {
      hall.visible=distance<883;
      if(!hall.visible)return;
      for(const p of pieces)p.group.visible=p.start<distance+112&&p.end>distance-19;
    }
    update(0,0);
    return update;
  };
})();
