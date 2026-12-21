// A continuous tessellated belt, with directional shading baked into each strip.
(function(){
  const T=THREE, PI=Math.PI, {sin,cos}=Math;
  const rgb=c=>new T.Color(c).convertSRGBToLinear();
  function tex(w,h,paint,repeat=false){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;
    if(repeat)t.wrapT=t.wrapS=T.RepeatWrapping;
    return t;
  }
  function rubber(c,w,h){
    let seed=12;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    const g=c.createLinearGradient(0,0,w,0);
    ['#10141b','#3c434a','#424950','#33373e','#454d56','#323740','#42484f','#394047','#10151c'].forEach((s,i)=>g.addColorStop(i/8,s));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let j=0;j<16;j++){
      const y=64*j;
      c.fillStyle='rgba(160,192,216,'+random()*.065+')';c.fillRect(0,y,w,64);
      c.fillStyle='#101319';c.fillRect(0,y,w,5);
      c.fillStyle='#606873';c.fillRect(0,y+5,w,1.6);
      c.fillStyle='#252c32';c.fillRect(0,y+62,w,2);
      for(let i=0;i<2;i++){
        const x=i?w-30:30;
        c.fillStyle='#222832';c.fillRect(x-12,y+16,24,36);
        c.fillStyle='#7c7f80';c.fillRect(x-12,y+16,24,2);
        c.fillStyle='#616873';c.beginPath();c.arc(x,y+34,5,0,2*PI);c.fill();
        c.fillStyle='#2c3032';c.fillRect(x-2,y+32,4,4);
      }
    }
    for(let i=0;i<26000;i++){
      c.fillStyle=(random()>.43?'rgba(255,255,255,':'rgba(5,16,24,')+random()*.13+')';
      c.fillRect(random()*w,random()*h,random()*2,random()*24);
    }
    for(let x of [53,w-61]){
      c.fillStyle='#ffb836';c.fillRect(x,0,7,h);
      c.fillStyle='#eef8ff';for(let y=0;y<1024;y+=256)c.fillRect(x===53?x+14:x-18,y,4,72);
    }
    c.fillStyle='#d6dae130';c.font='bold 23px Arial';
    c.fillText('B12    /    08',88,558);c.fillText('TPE    //    JA 812',w-246,110);
    for(let i=0;i<2000;i++){
      c.fillStyle='rgba(248,247,223,'+random()*.21+')';
      c.fillRect(random()*w,random()*h,random()*40,random()*.75);
    }
  }
  function steel(c,w,h){
    const g=c.createLinearGradient(0,0,w,0);
    ['#313c44','#798b98','#a3b1bb','#434e56','#b7c8d2','#f0f7ff'].forEach((s,i)=>g.addColorStop(i/5,s));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      c.fillStyle=i%2?'#3641531a':'#ffffff1c';c.fillRect(Math.random()*w,Math.random()*h,1,70*Math.random());
    }
    c.fillStyle='#292e34';c.fillRect(0,0,w,5);
    for(let y of [31,h-25])for(let x of [20,w-21]){
      c.fillStyle='#282d36';c.beginPath();c.arc(x,y,7,0,PI*2);c.fill();c.fillStyle='#b4bec5';c.fillRect(x-4,y,8,4);
    }
  }
  function stripes(c,w,h){
    c.fillStyle='#15191d';c.fillRect(0,0,w,h);c.fillStyle='#ffbe19';
    for(let i=-h;i<w+h;i+=64){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+32,0);c.lineTo(i+32-h,h);c.lineTo(i-h,h);c.fill();
    }
  }
  function decal(c,w,h){
    c.fillStyle='#ac7444';c.fillRect(0,0,w,h);
    c.fillStyle='#e5b47d';c.fillRect(4,4,w-8,h-8);
    for(let i=0;i<9000;i++){
      c.fillStyle=i%3?'#7d37170d':'#ffefd024';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*6,1);
    }
    c.fillStyle='#bd8043b8';c.fillRect(w*.39,0,w*.22,h);
    c.fillStyle='#fff2d4';c.fillRect(24,34,190,105);
    for(let i=0;i<54;i++){
      c.fillStyle='#241b1c';c.fillRect(32+i*3.2,45,Math.random()*2.8+.35,56);
    }
    c.font='bold 18px Arial';c.fillText('TPE   0483 00312',36,125);
    c.save();c.translate(260,301);c.rotate(-.104);
    c.fillStyle='#c22b17';c.fillRect(-211,-68,422,132);c.strokeStyle='#fff9dd';c.lineWidth=4;c.strokeRect(-201,-58,402,112);
    c.fillStyle='#fffae7';c.textAlign='center';c.font='900 85px Arial';c.fillText('FRAGILE',0,29,377);c.restore();
    c.font='bold 44px Arial';c.fillStyle='#572b20';c.fillText('↑↑',396,101);c.fillText('JA 812',28,479);
  }
  function arrow(c,w,h,orange){
    const bg=orange?'#ff6800':'#00ccff',bg2=orange?'#84270a':'#063475';
    c.fillStyle=bg2;c.fillRect(0,0,w,h);
    c.strokeStyle=bg;c.lineWidth=18;c.strokeRect(10,10,w-20,h-20);
    for(let y=44;y<h-60;y+=151){
      c.beginPath();c.moveTo(26,y+86);c.lineTo(128,y);c.lineTo(230,y+86);c.lineTo(230,y+137);c.lineTo(128,y+51);c.lineTo(26,y+137);c.closePath();
      c.fillStyle='#f8ffff';c.shadowBlur=20;c.shadowColor=bg;c.fill();
    }
  }
  function sign(c,w,h,label,id){
    c.fillStyle='#090f19';c.fillRect(0,0,w,h);
    c.lineWidth=6;c.strokeStyle='#5e6c79';c.strokeRect(4,4,w-8,h-8);
    c.fillStyle='#ffbf16';c.fillRect(13,13,226,h-26);
    c.fillStyle='#0a1119';c.font='900 108px Arial';c.fillText('B12',30,144);
    c.fillStyle='#f8fcff';c.font='bold 72px Arial';c.fillText(label,274,136,610);
    c.fillStyle='#ffc223';c.font='bold 96px Arial';c.fillText('↑',909,138);
    c.fillStyle='#8596a8';c.font='bold 24px Arial';c.fillText('JA   812      /      '+id,278,50);
  }
  function mat(hex,r=.42,m=.22,map=null){
    return new T.MeshPhongMaterial({color:rgb(hex),map,specular:new T.Color(.044+m*.39,.05+m*.41,.067+m*.44),shininess:10+48*(1-r)});
  }
  function lit(hex,map=null,options={}){
    return new T.MeshBasicMaterial({color:rgb(hex),map,...options});
  }
  const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry();
  function put(root,geo,m,x,y,z,w,h,d){
    const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.scale.set(w,h,d);root.add(obj);return obj;
  }
  const box=(g,m,...args)=>put(g,cube,m,...args);
  const plane=(g,m,...args)=>put(g,flat,m,...args,1);
  const horizontal=(g,m,...args)=>{const obj=plane(g,m,...args);obj.rotation.x=-PI/2;return obj;};
  function along(s,x,y=0){
    const f=frame(s);return new T.Vector3(f.x+x*cos(f.yaw),f.y+y,f.z-x*sin(f.yaw));
  }
  function position(g,s,x=0,y=0){
    g.position.copy(along(s,x,y));g.rotation.order='YXZ';g.rotation.y=frame(s).yaw;
    g.rotation.x=Math.atan2(frame(s+.6).y-frame(s-.6).y,1.2);
  }
  function makeTrack(scene){
    const belt=mat(0xffffff,.46,.20,tex(1024,1024,rubber,true));belt.vertexColors=true;
    const rail=mat(0xffffff,.33,.58,tex(128,512,steel,true));rail.vertexColors=true;rail.side=T.DoubleSide;
    const edge=lit(0xffffff,tex(64,512,(c,w,h)=>{
      c.fillStyle='#171f2b';c.fillRect(0,0,w,h);c.fillStyle='#72eaff';c.fillRect(0,8,w,320);
      c.fillStyle='#fbad1f';c.fillRect(0,344,w,45);c.fillRect(0,410,w,45);c.fillRect(0,476,w,35);
    },true));edge.side=T.DoubleSide;
    const striped=mat(0xffffff,.48,.09,tex(512,128,stripes,true));striped.side=T.DoubleSide;
    const black=mat(0x202a35),metal=mat(0x9eabb8,.32,.6),light=lit(0xbcf9ff),red=lit(0xff3612),yellow=mat(0xffb000);
    const glow=tex(128,128,(c)=>{
      const grad=c.createRadialGradient(64,64,0,64,64,64);
      ['#fff','#ffffff8e','#ffffff29','#ffffff0b','#ffffff00'].forEach((v,i)=>grad.addColorStop([0,.16,.49,.78,1][i],v));
      c.fillStyle=grad;c.fillRect(0,0,128,128);
    });
    const halo=(color,opacity=1)=>lit(color,glow,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity});
    const cyanGlow=halo(0x00dbff,.9),redGlow=halo(0xff2400,.86),amberGlow=halo(0xff9a22),greenGlow=halo(0x17ff91);
    const contact=lit(0x020411,glow,{transparent:true,depthWrite:false,opacity:.88});
    const sections=[];
    function strip(root,start,end,m,lines,pitch,flag=false){
      const verts=[],uv=[],indices=[],shade=[];
      const steps=Math.ceil((end-start)/.85);
      for(let j=0;j<=steps;j++){
        const s=start+(end-start)*j/steps,f=frame(s);
        let value=s>=864?1.07:.65+.17*cos(s*.43)+.16*cos(s*.774);
        const blue=s>165&&s<340;
        for(let line=0;line<lines.length;line++){
          const [a,b,k=1]=lines[line];
          let i=verts.length/3;
          for(const [u,[x,y]] of [a,b].entries()){
            verts.push(f.x+x*cos(f.yaw),f.y+y,f.z-x*sin(f.yaw));
            uv.push(u,s/pitch);
            const brightness=(value+.2*Math.sin(s*.32+x*.65))*k;
            shade.push(brightness*(blue?.38:.94),brightness*(blue?1.25:1),brightness*(blue?1.65:1.07));
          }
          if(j<steps){
            const n=i+2*lines.length;
            if(flag&&line===0)indices.push(i,n,i+1,n,n+1,i+1);
            else indices.push(i,i+1,n,n,i+1,n+1);
          }
        }
      }
      const geo=new T.BufferGeometry();
      for(const [name,arr,n] of [['position',verts,3],['uv',uv,2],['color',shade,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n));
      geo.setIndex(indices);geo.computeVertexNormals();root.add(new T.Mesh(geo,m));
    }
    for(let start=-26;start<1062;start+=36){
      const end=Math.min(start+36,1062),root=new T.Group();
      strip(root,start,end,belt,[[[-4.2,0],[4.2,0]]],8.3);
      const panels=[],led=[],border=[];
      for(let d of [-1,1]){
        panels.push([[4.15*d,-.41],[4.2*d,.37]],[[4.2*d,.37],[4.44*d,.37],1.5],[[4.44*d,.37],[4.44*d,-.41]]);
        led.push([[4.173*d,.192],[4.173*d,.248]]);
        border.push([[4.19*d,.374],[4.28*d,.374]]);
      }
      strip(root,start,end,rail,panels,3.7);
      strip(root,start,end,edge,led,4.12);
      strip(root,start,end,striped,border,1.45);
      scene.add(root);sections.push({root,start,end});
    }
    const gates=[];
    const signs=['CHECK-IN','X-RAY TUNNEL','BARCODE ARCH','SORTING','HANDLER PIT','APRON','CARGO HOLD'];
    function gate(s,idx,scanner=false,code=''){
      const g=new T.Group();position(g,s);scene.add(g);gates.push({g,s});
      const arch=idx===2?red:light,glare=idx===2?redGlow:cyanGlow;
      for(const d of [-1,1]){
        const x=d*4.82;
        box(g,metal,x,2.28,0,.94,4.6,scanner?2:.56);
        box(g,black,x,1.35,.34,1,2.64,.56);
        box(g,striped,x,1.2,.635,.82,1.73,.07);
        if(scanner){
          box(g,arch,4.357*d,2.51,1.01,.117,4.8,.12);
          plane(g,glare,4.29*d,2.5,1.15,1.8,9);
          box(g,black,x,3.42,1.04,.55,1.4,.13);
          for(let i=0;i<3;i++)box(g,[red,yellow,lit(0x3aff86)][i],x,3.88-i*.46,1.135,.28,.29,.05);
          box(g,metal,4.2*d,4.62,0,1.64,.85,2.04).rotation.z=d*PI/4;
          box(g,arch,4.03*d,4.47,1.039,.105,.93,.12).rotation.z=d*PI/4;
        }else box(g,yellow,x,3.57,.28,.4,1.7,.07);
      }
      box(g,black,0,5.36,0,10.55,1.55,scanner?2:.66);
      if(scanner){
        box(g,arch,0,4.776,1.02,7.56,.1,.12);
        plane(g,glare,0,4.75,1.24,15,2.45);
        horizontal(g,glare,0,.035,.62,10.4,9.5);
        const beam=lit(idx===2?0xff4c27:0x2fddff,tex(256,128,(c,w,h)=>{
          for(let i=0;i<w;i++){
            c.fillStyle='rgba(255,255,255,'+(Math.random()*.075+.024)+')';c.fillRect(i,0,1,h);
          }
          c.fillStyle='#ffffff37';for(let i=0;i<w;i+=16)c.fillRect(i,0,1,h);
        }),{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
        plane(g,beam,0,2.38,.085,8.55,4.77);
      }
      if(idx>=0){
        const board=lit(0xffffff,tex(1024,256,(c,w,h)=>{c.scale(1,h/208);sign(c,w,208,signs[idx],code||('0'+(idx+1)));}));
        plane(g,board,0,5.56,scanner?1.21:.481,7.59,1.51);
      }else box(g,striped,0,5.47,1.106,7,.48,.08);
    }
    gate(16,0,true);gate(92,1);gate(164,1,true);
    for(let s of [198,249,291,318])gate(s,-1,true);
    gate(340,2,true);gate(414,2,true);gate(490,3);gate(568,3,true);gate(699,4);gate(812,5);gate(858,5,true);
    gate(1012,6,false,'FINAL CALL');
    const checks=lit(0xffffff,tex(512,64,(c,w,h)=>{
      c.fillStyle='#fff';c.fillRect(0,0,w,h);
      c.fillStyle='#151721';for(let j=0;j<3;j++)for(let i=j%2;i<24;i+=2)c.fillRect(i*w/24,j*h/3,w/24+1,h/3+1);
    }));
    for(const s of [1.65,1048]){
      const line=horizontal(scene,checks,0,0,0,8.25,1.03);
      position(line,s,0,.047);line.rotation.x-=PI/2;
    }
    const sticker=tex(512,512,decal);
    const parcel=mat(0xffffff,.8,0,sticker);
    const makeObstacle=type=>{
      const g=new T.Group();
      if(type==='box'){
        horizontal(g,contact,0,.016,0,3.7,2.9);
        box(g,parcel,0,.573,0,1.33,1.15,1.03);
        box(g,lit(0xffbc61),0,.025,.63,1.33,.036,.036);
      }
      if(type==='arm'){
        box(g,black,0,.644,0,2,1.12,.61);
        box(g,striped,0,.668,.33,1.98,.74,.09);
        for(let x of [-.96,.96])box(g,red,x,.655,0,.09,1.22,.75);
        box(g,red,0,1.19,.21,2,.08,.26);
        plane(g,redGlow,0,1.25,.39,4,1.6);
        horizontal(g,redGlow,0,.02,.53,3,3);
      }
      if(type==='med'){
        const inner=new T.Group();g.add(inner);inner.position.y=.89;
        const green=lit(0x12fc9d);
        put(inner,new T.CylinderGeometry(.518,.518,.127,6),black,0,0,0,1,1,1).rotation.x=PI/2;
        put(inner,new T.TorusGeometry(.512,.044,5,6),green,0,0,0,1,1,1);
        box(inner,green,0,0,0,.61,.19,.215);box(inner,green,0,0,0,.19,.61,.208);
        plane(g,greenGlow,0,.89,-.1,2.39,2.39);horizontal(g,greenGlow,0,.024,0,2.6,2.98);
      }
      if(type==='ramp'||type==='pad'){
        const ramp=type==='ramp';
        const ar=lit(0xffffff,tex(256,512,(c,w,h)=>arrow(c,w,h,ramp)));
        const len=ramp?2.73:3.56;
        horizontal(g,ar,0,ramp?.25:.035,0,2.17,len).rotation.x+=ramp?.162:0;
        if(ramp)box(g,striped,0,.025,0,2.18,.41,len).rotation.x=.162;
        horizontal(g,ramp?amberGlow:cyanGlow,0,.04,0,4.5,6);
      }
      return g;
    };
    const assets={};
    const nodes=course.hazards.map(o=>{
      const prototype=assets[o.type]||(assets[o.type]=makeObstacle(o.type));
      const model=prototype.clone();position(model,o.s,o.x);scene.add(model);
      if(o.type==='box')model.rotation.y+=sin(o.s*1.54)*.22;
      return model;
    });
    return function update(race){
      const s=race.me.s,t=race.time,far=s>814?275:108;
      for(let a of sections)a.root.visible=a.start<s+far&&a.end>s-11;
      for(let a of gates)a.g.visible=a.s<s+far&&a.s>s-6.25;
      race.objects.forEach((o,i)=>{
        const m=nodes[i],d=o.s-s;
        m.visible=d<Math.min(far,126)&&d>-5.4;
        if(!m.visible)return;
        if(o.type==='arm'){
          const b=course.obstacle(o,t);position(m,o.s,b.x);m.scale.x=b.w;
        }else if(o.type==='med'){
          m.visible=!(o.used&1);m.children[0].position.y=.91+.11*sin(t*4+o.s);m.children[0].rotation.y=.48*sin(t*4);
        }else if(o.type==='box'){
          if(o.used&1){
            const age=Math.max(0,1.02-d)/8;position(m,o.s,o.x+age*(o.x>=race.me.x?3:-3),Math.max(0,age*(3.6-4*age)));m.rotation.z=age*4;
          }else{position(m,o.s,o.x);m.rotation.y+=sin(o.s*1.54)*.22;m.rotation.z=0;}
        }
      });
    };
  }
  Object.assign(window,{makeTrack,along,position,paintTexture:tex});
})();
