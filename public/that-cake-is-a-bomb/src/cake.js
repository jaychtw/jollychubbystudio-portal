// The whole cake uses a single generated albedo atlas and one indexed batch
// per removable wedge. All measures are in table-space units (1 tier = 1.06).
function makeCake(THREE, level, n, toppings) {
  const {sin,cos,PI,sqrt,pow,floor,abs,max,min} = Math;
  const tau=2*PI, step=tau/n, height=1.06, radii=[1.32,2.12,2.92];
  const group=new THREE.Group(),slices=[[],[],[]];
  const [icing,trim,cream,accent,cake,fill,glaze]=[
    [0x91d6f1,0xbceaff,0xfff6e4,0xf5c572,0xffcc80,0xfff3dc,0x67bbde],
    [0xff96ad,0xffd4ca,0xfff4df,0xfe826e,0xffce91,0xffb8be,0xd84264],
    [0x734032,0xcd7b48,0xffe7bd,0xffbf45,0x9d5034,0xffd898,0x3d1915]
  ][level];
  let seed=15687 + level*167;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const colors = new Map();
  function rgb(hex) {
    if(!colors.has(hex)) colors.set(hex,new THREE.Color(hex));
    return colors.get(hex);
  }
  const clamp=x=>min(1,max(0,x));

  // UV bands: fresh cut, palette-knife frosting, turned oak and plain sugar.
  function makeAtlas() {
    const W=1024,H=512, data=new Uint8Array(W*H*4);
    const sponge=rgb(cake), custard=rgb(fill), jam=rgb(level===2?0xa41d3b:0xef4654);
    const bits=[];
    for(let layer=0;layer<2;layer++)for(let j=0;j<7;j++){
      bits.push([(j+.4+.5*random())/7,.32+layer*.35+.025*random(),.018+random()*.022,.036+random()*.027]);
    }
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
      let c=rgb(0xffffff),value=1;
      const idx=(x+W*y)*4,u=x/W,v=y/H;
      if(y<226) {
        let t=(y-5)/214+.009*sin(u*47)+.004*sin(u*109)+.003*sin(u*237)+.004*random();
        const layer=t<.5?.34:.69;
        const delta=t-layer;
        if(abs(delta)<.067){
          c=custard;
          value=.94+.06*sin((delta+.04)*38)+.03*random();
          if(delta<-.051) {c=jam;value=.77;}
          for(let k=(t<.5?0:7);k<(t<.5?7:14);k++){
            const b=bits[k], dx=(u-b[0])/b[2],dy=(t-b[1])/b[3];
            const d=dx*dx+dy*dy;
            if(d<1 && dy<.89+.13*sin(dx*5)) {
              c=jam;value=.7+.26*d+.14*random();
            }
          }
        } else {
          c=sponge;
          const crumb=sin(225*u+71*t)*sin(163*t-67*u)+sin(619*u+189*t)*sin(330*t+39*u);
          value=.84+crumb*.10+random()*.24;
          if(abs(delta)<.08||t>.935||t<.04) value*=.69;
        }
      } else if (y<440) {
        const t=(y-230)/201;
        const wave=t+.022*sin(u*10+t*6)+.017*cos(u*23-t*9)+.006*sin(u*31+t*17);
        value=.957+.018*sin(wave*61)+.012*cos(wave*125)+.047*(random()-.5);
        const d=(wave*8+2)%1;
        value-=.09*Math.exp(-d*d*80);
        value+=.05*Math.exp(-(d-.91)*(d-.91)*95);
        if(random()<.004)value*=.7;
      } else if(y<495) {
        const grain=y*2.7+8*sin(18*u+v*6)+4*cos(u*35+v*25);
        value=.74+.1*sin(grain)+.05*sin(grain*.47)+.13*random();
      }
      data[idx]=255*clamp(c.r*value); data[idx+1]=255*clamp(c.g*value);
      data[idx+2]=255*clamp(c.b*value); data[idx+3]=255;
    }
    for(let i=0;i<2800;i++) {
      const x=floor(random()*(W-6))+3,y=floor(random()*214)+5;
      const t=y/214;
      if(abs(t-.36)<.07||abs(t-.71)<.07)continue;
      const r=1+random()**3*2;
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
        if(a*a+b*b*1.4>r*r)continue;
        const p=4*(x+a+W*(y+b));
        const k=b>0?.43:b===0?.73:1.24;
        for(let ch=0;ch<3;ch++) data[p+ch]=min(255,data[p+ch]*k);
      }
    }
    const map=new THREE.DataTexture(data,W,H,THREE.RGBAFormat);
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    map.anisotropy=2;
    map.needsUpdate=true;
    return map;
  }
  const map=makeAtlas();

  // Grid builder with optional normal repair for periodic seams.
  let points=[],uv=[],indices=[],tint=[],seams=[];
  function point(x,y,z,col,k=1,u=.5,v=.987) {
    const c=rgb(col);
    points.push(x,y,z);
    uv.push(u,v);
    tint.push(c.r*k,c.g*k,c.b*k);
  }
  function grid(nx,ny,vertex,reverse=false,closed=false) {
    const base=points.length/3;
    for(let j=0;j<=ny;j++){
      const start=base+j*(nx+1);
      if(closed) seams.push(start,start+nx);
      for(let i=0;i<=nx;i++){
        vertex(i/nx,j/ny,i,j);
        if(i===nx||j===ny) continue;
        const a=start+i,b=a+1,c=a+nx+1,d=c+1;
        if(reverse)indices.push(a,c,b,b,c,d);
        else indices.push(a,b,c,b,d,c);
      }
    }
  }
  function finish(parent,name) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const norm=g.getAttribute('normal');
    for(let i=0;i<seams.length;i+=2){
      const a=seams[i],b=seams[i+1];
      const x=norm.getX(a)+norm.getX(b), y=norm.getY(a)+norm.getY(b), z=norm.getZ(a)+norm.getZ(b);
      const l=1/(Math.hypot(x,y,z)||1);
      norm.setXYZ(a,x*l,y*l,z*l);
      norm.setXYZ(b,x*l,y*l,z*l);
    }
    const m=new THREE.MeshPhongMaterial({map,vertexColors:true,specular:0x303030,shininess:39});
    const model=new THREE.Mesh(g,m);
    model.name=name;
    model.receiveShadow=true;
    model.castShadow=true;
    parent.add(model);
    points=[];uv=[];indices=[];tint=[];seams=[];
    return model;
  }
  function ball(x,y,z,w,h,d,c,seg=10,rows=7,brightness=1) {
    grid(seg,rows,(s,t)=>{
      const lat=(t-.5)*PI,r=cos(lat);
      point(x+w*r*sin(s*tau),y+h*sin(lat),z+d*r*cos(s*tau),c,brightness*(.77+.27*t));
    },false,true);
  }
  // A tapering, fluted tube with a moving local frame.
  function strand(steps,sides,curve,col,ridges=0,twist=0) {
    const path=Array.from({length:steps+1},(_,i)=>curve(i/steps));
    const tangent=new THREE.Vector3(),N=new THREE.Vector3(),B=new THREE.Vector3();
    grid(sides,steps,(s,t,i,j)=>{
      const [x,y,z,r,k=1]=path[j];
      if(!i){
        const a=path[max(0,j-1)], b=path[min(steps,j+1)];
        tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        if(!j)N.set(0,Math.abs(tangent.y)<.94?1:0,Math.abs(tangent.y)<.94?0:1);
        B.crossVectors(tangent,N).normalize();
        N.crossVectors(B,tangent);
      }
      const a=s*tau+twist*t;
      const l=r*(ridges?1+.15*cos(ridges*s*tau):1),p=l*cos(a),q=l*sin(a);
      const dy=N.y*p+B.y*q;
      point(x+N.x*p+B.x*q,y+dy,z+N.z*p+B.z*q,col,k*(.91+.11*dy/max(r,.0001)));
    },false,true);
  }
  function ring(profile,resolution=96) {
    grid(resolution,profile.length-1,(u,v,i,j)=>{
      const [r,y,c,f=1,wood=false]=profile[j];
      point(r*sin(u*tau),y,r*cos(u*tau),c,f,wood?u:.5,wood?.865+y*.36:.987);
    },false,true);
  }
  function turntable() {
    const oak=0xb46a3f,brass=0xf8c571,china=0xfff5df;
    ring([[0,.012,oak,.45],[3.11,.012,oak,.6],[3.22,.044,oak,.69,true],
      [3.26,.08,oak,.94,true],[3.27,.115,oak,1,true],[3.27,.18,oak,1,true],
      [3.255,.205,oak,1.2,true],[3.23,.226,oak,1.12,true],[3.2,.233,oak,.96,true],
      [3.14,.233,oak,.83,true],[3.06,.233,oak,.61,true],[0,.233,oak,.6]]);
    ring([[3.269,.116,brass,.66],[3.275,.123,brass,1.1],[3.275,.14,brass],
      [3.269,.145,brass,.95]]);
    ring([[0,.236,china,.6],[3.04,.236,china,.7],[3.12,.261,china,.87],
      [3.153,.296,china],[3.154,.31,brass],[3.14,.323,brass,1.18],
      [3.12,.319,china,1.06],[3.065,.29,china],[3.022,.28,china,.90],
      [2.946,.28,china,.67],[2.905,.28,china,.77],[2.49,.28,china,1.05],
      [2.17,.28,china,.85],[2.117,.28,china,.58],[0,.28,china,.5]]);
    finish(group,'Gilded cake turntable');
  }

  // Cylindrical supports stay beneath the next tier when a front slice is gone.
  function core(r,base){
    for(let arc=0;arc<6;arc++)grid(16,8,(u,t)=>{
      const shade=.61+.36*sin(t*PI);
      const a=(u+arc)*tau/6;
      point(r*sin(a),base+.002+(height-.004)*t,r*cos(a),0xffffff,shade,.015+u*.95,.011+.414*t);
    });
    ring([[r,base+height-.002,icing,.78],[r-.04,base+height-.002,icing,.95],
      [r-.34,base+height-.002,icing,.92],[.001,base+height-.002,icing,.78]]);
    finish(group,'Inner sponge');
  }
  function wedge(tier,r,ri,base) {
    const arc=r*step, count=Math.ceil(arc/.092);
    const a0=step/2;
    const angle=(v,rad)=>(v*2-1)*(a0-.012/max(.09,rad));
    const upper=base+height;
    const inward=tier===0?.007:ri;
    // Rounded buttercream lip and spatula ripples on the vertical surface.
    const profile=[[r-.032,0,.52],[r-.010,.012,.64],[r,.028,.75],[r,.08,.86],
      [r,.13,.98],[r,.26,1],[r,.35,1],[r,.42,1],[r,.54,1],[r,.65,1],
      [r,.78,1],[r,.89,1],[r,.95,.92],[r-.002,1,.87],
      [r-.009,1.023,.92],[r-.022,1.043,.9],[r-.051,1.059,.9],[r-.080,1.06,.89]];
    grid(count,profile.length-1,(u,v,i,j)=>{
      const [rad,y,value]=profile[j],a=angle(u,rad);
      const slop=.006*sin(y*19+sin(8*a)+r*4)*sin(PI*u);
      const R=rad+slop, h=base+y+slop*.4;
      const edge=(i===0||i===count)?.77:1;
      point(R*sin(a),h,R*cos(a),icing,value*edge,.02+u*.96,.452+.386*y/height);
    });
    // The top carries baked contact shadows beneath piping and garnish.
    const fr=r-(tier===0?.454:.371);
    grid(count,13,(u,v,i)=>{
      const R=r-.08-(r-.08-inward)*v,a=angle(u,R),x=R*sin(a),z=R*cos(a);
      const d=x*x+(z-fr)*(z-fr);
      const k=(1-.42*Math.exp(-d*13))*(1-.18*Math.exp(-v*19));
      const shadow=tier===0?.97:1-.29*v**6;
      point(x,upper,z,icing,k*shadow*((i===0||i===count)?.81:1),.02+.96*u,.454+.37*v);
    });
    grid(count,1,(u,v)=>{
      const R=inward+v*(r-.032-inward),a=angle(u,R);
      point(R*sin(a),base,R*cos(a),icing,.56);
    });
    grid(count,1,(u,v)=>{
      const a=angle(u,inward);
      point(inward*sin(a),upper-height*v,inward*cos(a),cake,.54);
    });
    // Separate front and back cut planes preserve crisp boundaries and
    // reveal layers of crumb, jam, and custard when the slice slides out.
    for(const sign of [-1,1]){
      const side=(sign+1)*.5;
      const start=.018+random()*.27;
      function panel(ra,rb,ya,yb,bare=false){
        grid(bare?4:2,bare?4:yb-ya>.8?7:1,(u,v)=>{
          const y=ya+(yb-ya)*v;
          let R=ra+(rb-ra)*u;
          if(y>1.018) R-=(max(0,R-(r-.07))/.07)*.052*((y-1.018)/.042)**2;
          if(y<.03)R-=max(0,R-(r-.07))/.07*.032*(1-y/.03);
          const a=angle(side,R),shade=.79+.21*sin(PI*v);
          point(R*sin(a),base+y,R*cos(a),bare?0xffffff:icing,bare?shade:.89,
            bare?start+(R-inward)*.49:.5,bare?.012+y*.389:.987);
        },sign>0);
      }
      panel(inward,r-.072,.04,height-.076,true);
      panel(inward,r-.072,0,.04);
      panel(inward,r-.072,height-.076,height);
      panel(r-.072,r,0,height);
    }
    return fr;
  }
  function borders(tier,r,base) {
    const upper=base+height;
    // Small individually fluted fan shells, as piped with an open-star tip.
    for(let row=0;row<2;row++) {
      const R=r+(row===0?.008:-.04),y=row===0?base+.067:upper-.001;
      const w=Math.max(3,Math.round(step*R/.276));
      const half=step*.5-.03/r,span=half*2/w;
      for(let j=0;j<w;j++){
        const sc=.94+.10*random();
        strand(6,10,t=>{
          const a=-half+(j+t)*span;
          const rho=sc*(.002+.092*pow(sin(PI*pow(t,.67)),.62)*(1-.22*t));
          const h=y+.016*sin(PI*t)-.012*t;
          return [R*sin(a),h,R*cos(a),rho,1-.12*t];
        },row===0 && level===2?glaze:trim,5,.47);
      }
    }

    const half=step/2-.098/r;
    if(level>0) {
      // Glossy uneven ganache flows over the upper lip.
      const drops=Math.max(2,Math.floor(step*r/.45));
      const lengths=Array.from({length:drops},()=>.08+random()*.22);
      grid(drops*12,5,(u,v,i,j)=>{
        const a=(2*u-1)*(step*.5-.015/r);
        const q=min(u*drops,drops-1e-5), d=q-floor(q)-.5;
        const drip=(.118+lengths[floor(q)]*Math.exp(-d*d*32));
        const h=[.027,.01,-.035,-drip*.6,-drip,-drip-.011][j];
        const R=r+[-.095,-.01,.021,.025,.028,-.008][j];
        point(R*sin(a),upper+h,R*cos(a),glaze,1-.17*v*v);
      },true);
    }
    if(tier===0) return;
    const gap=level===0?.0:.12;
    const colors=level===2?[accent,trim]:[trim,cream];
    for(let j=0;j<2;j++) {
      strand(16,7,t=>{
        const a=half*(t*2-1),R=r+.008;
        const h=base+.784-gap-.081*j-(.363-gap*.45)*pow(sin(PI*t),.77);
        return [R*sin(a),h,R*cos(a),j===0?.041:.022,1];
      },colors[j]);
    }
    for(let side of [-1,1]){
      const a=side*half;
      strand(7,10,t=>{
        const p=a+side*.02*sin(PI*t)/r;
        return [(r+.009)*sin(p),base+.59-gap+.266*t,(r+.009)*cos(p),
          .001+.068*pow(sin(PI*pow(t,1.56)),.62)];
      },trim,5,.24);
      ball((r+.078)*sin(a),base+.772-gap,(r+.078)*cos(a),.032,.032,.032,accent,7,5);
    }
  }

  function rosette(y,z,topping) {
    grid(27,9,(s,t)=>{
      const a=tau*s+1.76*t;
      const r=.236*pow(sin(PI*(.02+.98*t**.53)),.63)
              *(1+.115*cos(9*tau*s))*(1-.24*t);
      const k=.89+.13*sin(PI*t)+.055*cos(9*tau*s);
      point(r*sin(a),y+.233*t,z+r*cos(a),cream,k);
    },false,true);
    if(topping==='cherry') {
      const dir=random()<.5?-1:1;
      grid(22,14,(s,t)=>{
        const a=tau*s,lat=(t-.5)*PI;
        const r=.175*cos(lat)*(1+.1*t)*(1-.047*cos(2*a));
        const h=.284+.175*sin(lat)-.058*t**10;
        point(r*sin(a),y+h,z+r*cos(a),0xc91837,.52+.6*t+.09*sin(a-.4));
      },false,true);
      strand(11,7,t=>[dir*(.065*t+.121*t*t),y+.397+.36*t-.072*t**3,z-.10*t+.015*t*t,
          .013-.005*t],0x654220);
      ball(dir*.186,y+.686,z-.085,.013,.019,.012,0x624329,7,4);
      ball(-.086,y+.378,z+.102,.025,.022,.018,0xffd6cc,7,5);
      ball(-.046,y+.383,z+.12,.009,.011,.009,0xffc0ae,5,4);
    } else if(topping==='berry') {
      const lean=(random()-.5)*.106;
      const radius=t=>.203*pow(max(0,sin(PI*pow(t,.548))),.63)*(1+.04*sin(t*6));
      const h=.437;
      grid(20,13,(s,t)=>{
        const a=tau*s,r=radius(t);
        point(lean*t+r*sin(a),y+.118+h*t,z+r*cos(a),0xf43736,.72+.39*t+.057*sin(a));
      },false,true);
      for(let row=0;row<5;row++) {
        const count=12-row;
        for(let k=0;k<count;k++) {
          const a=(k+row*.48)*tau/count, t=.176+.154*row+random()*.042;
          const r=radius(t);
          ball(lean*t+r*sin(a),y+.118+h*t,z+r*cos(a),.011,.018,.011,0xffca62,4,2);
        }
      }
    } else {
      // Folded, tapering blades with a central rib and lateral veins.
      for(let k=0;k<3;k++){
        const dir=[-1,1,.17][k],green=[0x5ba823,0x77b92c,0x469631][k];
        const pos=(t,b)=>{
          const w=.144*pow(max(0,sin(PI*t)),.68);
          const x=dir*[.31,.34,.22][k]*t+b*w*(k===2?1:.55);
          const h=[.29,.225,.406][k]*t-.11*t**3+.066*sin(PI*t)-b*w*dir*.72;
          return [x,y+.174+h,z+.074-[.124,.024,.26][k]*t+.016*sin(t*PI)+.052*b*b*sin(PI*t)];
        };
        for(let back of [true,false]){
          grid(6,12,(u,t)=>{
            const b=u*2-1,p=pos(t,b);
            point(...p,green,(.69+.36*t+.12*abs(b))*(back?.87:1));
          },back);
        }
        strand(9,5,t=>{
          const p=pos(t,0);
          return [p[0],p[1]+.002,p[2]+.004,.009-.006*t];
        },0xc9e353);
        for(let side of [-1,1]) for(let j=1;j<4;j++) {
          strand(3,4,t=>{
            const p=pos(.145*j+t*.241,side*.92*t);
            return [p[0],p[1]+.002,p[2]+.003,.004-.003*t];
          },0xa4cf43);
        }
      }
    }
  }
  turntable();
  for(let tier=0;tier<3;tier++) {
    const r=radii[tier],base=.28+(2-tier)*height;
    const ri=tier===0?0:radii[tier-1]+.005;
    if(tier>0) core(ri-.004,base);
    for(let i=0;i<n;i++){
      const piece=new THREE.Group();
      piece.name='Tier '+tier+', slice '+i;
      piece.rotation.y=step*i;
      group.add(piece);
      slices[tier].push(piece);
      const fr=wedge(tier,r,ri,base);
      borders(tier,r,base);
      rosette(base+height,fr,toppings[tier][i]);
      finish(piece,'Buttercream and '+toppings[tier][i]);
    }
  }
  return {group,slices};
}
