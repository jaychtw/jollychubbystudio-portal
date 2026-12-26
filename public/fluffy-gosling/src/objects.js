(function(){
'use strict';
const T=THREE,{sin,cos,PI,floor,abs,max,min}=Math,{clamp,mix,ease,curve,wave,ground,width,ZONE,END,WAVE}=Surf;
const tau=2*PI;
// Painted sprites always face the lens, keeping the collection window easy to read.
function brush(size,paint){
  const a=document.createElement('canvas');a.width=a.height=size;
  const c=a.getContext('2d');c.translate(size/2,size/2);c.scale(size/256,size/256);
  paint(c);const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;return map;
}
function radial(c,r,colors){
  const g=c.createRadialGradient(0,0,0,0,0,r);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
}
function star(c,x,y,s,col){
  c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x+s*.09,y-s*.09,x+s*.78,y);
  c.quadraticCurveTo(x+s*.09,y+s*.09,x,y+s);c.quadraticCurveTo(x-s*.09,y+s*.09,x-s*.78,y);
  c.quadraticCurveTo(x-s*.09,y-s*.09,x,y-s);c.fillStyle=col;c.fill();
}
function disc(c,r,col){c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=col;c.fill()}
function paintItem(c,i){
  radial(c,127,[i===0?'#ffd09f':'#fff590','#ffde5be0','#ffcc3250','#ffaa0010','#fa910000']);
  c.shadowColor=i===0?'#da4d49':'#e69512';c.shadowBlur=6;
  if(!i){
    c.lineWidth=3.4;c.strokeStyle='#fffbe3';
    for(let k=0;k<5;k++){
      const g=c.createLinearGradient(0,0,0,-62);
      g.addColorStop(0,'#ffbc36');g.addColorStop(.52,'#ff6276');g.addColorStop(1,'#ffb5be');
      c.fillStyle=g;c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-51,-36,-12,-79,0,-53);c.bezierCurveTo(12,-79,51,-36,0,0);
      c.fill();c.stroke();c.rotate(tau/5);
    }
    disc(c,19,'#feab13');disc(c,14,'#fff495');star(c,-2,-2,16,'white');
  }else if(i===1){
    disc(c,52,'#fffbe1');const g=c.createRadialGradient(-16,-19,1,0,0,49);
    ['#fffff7','#fff9ae','#ffcc35','#ec9021','#ffdc60'].forEach((col,k)=>g.addColorStop(k/4,col));
    disc(c,47,g);c.shadowColor='#feffda';star(c,3,1,41,'white');star(c,39,-37,15,'white');
  }else if(i===2){
    c.rotate(.58);c.beginPath();c.moveTo(-4,47);
    c.bezierCurveTo(-49,6,-20,-65,14,-75);c.quadraticCurveTo(37,-26,27,-8);
    c.lineTo(17,-2);c.lineTo(26,-3);c.quadraticCurveTo(20,30,-4,47);
    const g=c.createLinearGradient(-29,-4,28,1);g.addColorStop(0,'#ffca31');g.addColorStop(.47,'#fffdb2');
    g.addColorStop(.5,'#ffb11e');g.addColorStop(1,'#ffe978');c.fillStyle=g;c.fill();
    c.lineWidth=3;c.strokeStyle='#fffdd4';c.stroke();c.beginPath();c.moveTo(-14,74);c.quadraticCurveTo(4,24,6,-36);c.stroke();
    star(c,-14,-42,14,'white');
  }
}
function paintRing(c){
  c.shadowColor='#ffa510';c.shadowBlur=20;
  for(const [r,w,col] of [[94,14,'#ffca2380'],[94,6,'#ffbd10'],[94,3,'#fffcd8'],[100,1,'#ffffcd'],[85,1,'#fffacf']]){
    c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  c.shadowBlur=6;
  for(let i=0;i<36;i++){c.rotate(tau/36);star(c,0,94,i%9===0?15:i%3?2:6,'#fffdeb')}
}
function flat(parent,map,order=0,plane=false){
  const opts={transparent:true,depthWrite:false,map};
  const m=plane?new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(opts)):new T.Sprite(new T.SpriteMaterial(opts));
  if(plane)m.rotation.x=-PI/2;
  m.renderOrder=order;parent.add(m);return m;
}
window.createFX=function(scene){
  const shadow=brush(96,c=>radial(c,128,['#221626e3','#2c2233ab','#3b27396a','#2a243020','#28263500']));
  const shades=[flat(scene,shadow,-9,true),flat(scene,shadow,-9,true)];
  const world=new T.Group();scene.add(world);
  const art=[0,1,2].map(i=>brush(256,c=>paintItem(c,i)));
  const ring=brush(512,paintRing);
  const flare=brush(128,c=>radial(c,128,['#ffffd5','#ffe779af','#ffcc4340','#ffb2170e','#ffaa0200']));
  const sparkle=brush(96,c=>{radial(c,127,['#ffff9e','#ffd644ac','#fff16720','#ffaa0000']);star(c,0,0,78,'white')});
  const aura=flat(world,flare,-4);
  const pool=(n,map,order)=>Array.from({length:n},()=>flat(world,map,order));
  const coins=pool(38,art[0],0),gates=pool(9,ring,1), dust=pool(54,sparkle,3);
  const rings=pool(7,ring,-2);for(const r of rings)r.material.depthTest=true;
  const marks=pool(6,flare,-10);for(const m of marks)m.scale.set(5,.33,1);
  const starlets=pool(20,sparkle,2);
  const ribbons=[];
  for(let i=0;i<6;i++){
    const g=new T.PlaneGeometry(1,1,1,44);
    const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{bright:{value:1}},vertexShader:`
        varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float bright;varying vec2 v;
        void main(){float u=abs(v.x-.5)*2.;
          float f=(1.-smoothstep(.0,1.,u))*(1.-smoothstep(.1,1.,v.y));
          gl_FragColor=vec4(mix(vec3(1.,1.,.84),vec3(1.,.71,.165),u),f*bright);}`
    });
    mat.forceSinglePass=true;const mesh=new T.Mesh(g,mat);
    mesh.renderOrder=-3;mesh.frustumCulled=false;world.add(mesh);ribbons.push(mesh);
  }
  function contact(i,x,y,z,w,opacity){
    const m=shades[i];m.visible=opacity>.01;m.position.set(x,y,z);m.scale.set(w,1.1*w,1);
    m.material.opacity=opacity;
  }
  function update(f,t,hero,mode,reduced,thermal){
    const hp=hero.position;
    const {air,x,d,glow,boost,puff,flash}=f;
    world.visible=mode==='run'||mode==='thermal'||mode==='launch';
    shades.forEach(m=>m.visible=false);
    if(!world.visible)return;
    const rising=mode==='thermal',launch=mode==='launch',normal=mode==='run';
    const energy=max(puff,boost>0?.77:0,glow,launch?.6:0,rising?1:0,f.save>0?1:0);
    aura.position.copy(hp);aura.position.y+=.91;aura.position.z-=1.95;
    aura.scale.setScalar(3.2+energy*3);aura.material.opacity=.2+.42*energy;
    let n=0,g=0,m=0;
    if(normal){
      contact(0,hp.x,ground(d,x)+.15,.1,2.82+air*.32,.42/(1+air));
      for(let j=f.first;j<f.trail.length;j++){
        const p=f.trail[j],z=p.d-d;
        if(z>86||n>=coins.length)break;
        if(p.taken)continue;
        const item=coins[n++],s=(p.zone===2?1.61:1.29)+z*.018;
        item.position.set(curve(p.d)+p.x,p.y+.06*sin(t*3+j*.8),-z);
        item.material.map=art[p.zone];item.material.opacity=1-ease((z-43)/42);
        item.material.rotation=.31*sin(t*2.1+j*.41)+(p.zone===0?t*.77:0);
        if(p.ring){
          const gate=gates[g++];gate.position.copy(item.position);gate.material.opacity=item.material.opacity;
          gate.material.rotation=t*.36;gate.scale.setScalar(6.6);
        }
        item.scale.setScalar(s);
      }
      const crest=Math.ceil((d-2)/WAVE)*WAVE;
      if(crest>=WAVE&&crest<END&&crest-d<47){
        for(const side of [-1,1])for(let j=0;j<3;j++){
          const obj=marks[m++],z=crest-j*.87,px=side*(width(z)*.51+j*.59);
          obj.position.set(curve(z)+px,ground(z,px)+.32,d-z);
          obj.material.rotation=.18*side;obj.material.opacity=(1-ease((crest-d-26)/21))*.94;
        }
      }
    }
    for(const [items,k]of [[coins,n],[gates,g],[marks,m]])items.forEach((obj,i)=>obj.visible=i<k);
    rings.forEach((obj,i)=>{
      obj.visible=rising;
      if(!rising)return;
      const u=(i/7+1-thermal*2%1)%1;
      obj.position.set(hp.x+sin(u*5.1)*2.5,hp.y+.75+u*11,-u*25+.8);
      obj.scale.setScalar(7+u*5.5);obj.material.opacity=(1-u)*ease(u/.15)*.70;obj.material.rotation=t+i;
    });
    starlets.forEach((obj,i)=>{
      const u=(i*.6187+t*.72)%1,ang=i*2.4367+.6*t;
      obj.visible=!reduced||i<5;
      obj.position.set(hp.x+(1.38+.37*sin(i*1.2)+u)*cos(ang),hp.y+.85+sin(ang)*(.6+u),hp.z-.5+u*1.0);
      obj.scale.setScalar((.11+.14*flash+.09*puff)*sin(u*PI));obj.material.opacity=.23+energy*.71;
    });
    dust.forEach((obj,i)=>{
      const u=(i*.617+t*(.91+sin(i*1.41)*.28))%1,side=i%2?1:-1;
      obj.visible=!reduced&&(!launch||hp.y<4);
      let xx=side*(.35+.91*u+sin(i*6.9)*.33),yy=.49+u*(.73+.47*sin(i*3.3))-.24*air*u,zz=4.1*u;
      if(boost>0&&i%3===0){xx*=3.1;yy+=sin(i)*1.65;zz-=2.6}
      if(rising){xx=2.8*cos(t*3+u*10+i);yy=6*u-2;zz=2.8*sin(t*3+u*10+i)}
      obj.position.set(hp.x+xx,hp.y+yy,hp.z+zz);
      obj.scale.setScalar((.071+energy*.083+flash*.079)*(.49+.5*sin(i*77))+.051);
      obj.material.opacity=sin(PI*u)*(.62+.38*energy);
    });
    ribbons.forEach((r,i)=>{
      const side=i%2?1:-1, k=floor(i/2);
      r.visible=!reduced&&(!launch||hp.y<4)&&(!k||k===1||boost>0||rising);
      if(!r.visible)return;
      const a=r.geometry.attributes.position;
      for(let j=0;j<45;j++){
        const u=j/44,phase=t*3.4-u*7+k;
        let xx=hp.x+side*(.19+.067*k+u*(1.12+.15*k)+.084*sin(phase))-(.32+.211*u)*f.turn-u*f.turn*1.23;
        let yy=hp.y+.65+.036*k+.073*cos(phase)+u*.08-.14*air*u-.26*f.tuck;
        let zz=hp.z+.19+u*(4+k*.36);
        if(k===2){xx+=side*2;yy+=.97+.55*sin(phase);zz-=6}
        if(rising){
          const theta=u*10+t*2.5+k*.27;
          xx=hp.x+side*(2.15+.15*k)*cos(theta);
          zz=hp.z+side*2.53*sin(theta);yy=hp.y-2+u*8;
        }
        const w=(k===0?.18:.054)*(1+glow);
        for(let o=0;o<2;o++){
          const j2=(44-j)*2+o,w2=(o-.5)*w;
          a.setXYZ(j2,xx+w2,yy+w2*.7*side,zz);
        }
      }
      a.needsUpdate=true;r.material.uniforms.bright.value=.48+energy*.51;
    });
  }
  return {update,contact};
};
})();
