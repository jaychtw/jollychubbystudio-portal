/* One continuous block of Taiwan at dusk. All surfaces, shop art, lighting and
   clutter are generated here. Street blocks share a single painted atlas. */
(() => {
  'use strict';
  const T=THREE, W=2048, PI=Math.PI;
  const businesses=[
    ['阿財麵店','牛肉麵','BEEF NOODLES','#952c2b','#ffdda3'],
    ['好飲茶坊','珍珠奶茶','BOBA TEA','#ffe3ae','#613132'],
    ['美美理髮','家庭理髮','BARBER SHOP','#1b6f7d','#d5fafa'],
    ['永盛車業','機車行','AUTO REPAIR','#244b85','#ffd383'],
    ['好鄰居','24 MART','24 MART','#fcf7d9','#d53f2e'],
    ['幸福餅舖','鳳梨酥','BAKERY','#f6c277','#682922'],
    ['圓仔冰','豆花','SHAVED ICE','#226a67','#c0fff0'],
    ['阿婆水餃','手工水餃','DUMPLINGS','#b34421','#ffe4a2'],
    ['林家便當','排骨飯','BENTO','#ffe6ae','#96362b'],
    ['永安藥局','藥局','PHARMACY','#156656','#f5ffd3'],
    ['金龍海產','熱炒','SEAFOOD','#8e2134','#ffde94'],
    ['早安美食','早餐店','BREAKFAST','#efc670','#772727'],
    ['小巷咖啡','咖啡','COFFEE','#503139','#ffe5be'],
    ['台灣小吃','滷肉飯','TAIWAN','#ffb546','#802420'],
    ['華新書局','書局','BOOKS','#304674','#ade5fa'],
    ['老街夜市','夜市','NIGHT MARKET','#b42326','#ffea98']
  ];
  function randomGenerator(seed) {
    return (a=0,b=1)=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return a+(b-a)*seed/4294967296;
    };
  }
  function canvas(width,height){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    return c;
  }
  function paintAtlas(){
    const atlas=canvas(W,W), g=atlas.getContext('2d'), r=randomGenerator(40788),pick=a=>a[Math.floor(r(0,a.length))];
    const tiles={};
    function tile(id,x,y,w,h,paint){
      tiles[id]=[x,y,w,h];
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();paint();g.restore();
    }
    function rect(x,y,w,h,c) {g.fillStyle=c;g.fillRect(x,y,w,h)}
    function fade(x,y,w,h,...cols) {
      const v=g.createLinearGradient(x,y,x,y+h);
      cols.forEach((c,i)=>v.addColorStop(i/(cols.length-1),c));
      rect(x,y,w,h,v);
    }
    function glow(x,y,w,c='#ffb75099') {
      const v=g.createRadialGradient(x,y,0,x,y,w);
      v.addColorStop(0,c);v.addColorStop(1,c.slice(0,7)+'00');
      rect(x-w,y-w,w*2,w*2,v);
    }
    function line(x,y,x1,y1,c,w=1) {g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()}
    function disc(x,y,d,c){
      g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,2*PI);g.fill();
    }
    function label(txt,x,y,size,c,w) {
      g.font='900 '+size+'px "Arial Black", "PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", ConvoyTC, sans-serif';
      if(/[^\x00-\x7F]/.test(txt))g.font='bold '+size+'px "Heiti TC", "PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", ConvoyTC, sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(txt,x,y,w);
    }
    function masonry(w,h,sw,sh){
      for(let x=0;x<w;x+=sw) {
        for(let y=0;y<h;y+=sh) rect(x,y,sw,sh,r()<.45?'#ddaea10d':'#311f2809');
        rect(x,0,1,h,'#24172d59');rect(x+1,0,1,h,'#fff4c52a');
      }
      for(let y=0;y<h;y+=sh) {rect(0,y,w,1,'#24172d59');rect(0,y+1,w,1,'#fff4c52e')}
      for(let i=0;i<90;i++)rect(r(0,w),r(0,h),r(1,7),r(12,66),'#2c25340b');
    }
    function aircon(x,y,n){
      g.save();g.translate(x,y);g.scale(n,n);
      rect(-4,3,68,44,'#180c2680');rect(0,0,62,40,'#493e46');
      fade(1,2,60,35,'#c4b5a6','#756972');
      rect(1,0,60,2,'#e1cdb5');disc(22,19,16,'#575363');disc(22,19,14,'#2c2c39');
      for(let k=0;k<12;k++)line(22,19,22+14*Math.sin(k*PI/6),19+14*Math.cos(k*PI/6),'#6e646c',1.2);
      disc(22,19,4,'#94868a');
      for(let k=0;k<8;k++)rect(43,12+2.7*k,14,1.3,'#534f57');
      rect(46,5,11,4,'#803b30');g.restore();
    }
    const walls=['#a38375','#9e9690','#927a7b','#807678','#9d816e','#857778','#a99e97','#ae887d','#737284','#aa997d','#856c6b','#afa39a'];
    for(let i=0;i<12;i++)tile('flat'+i,512*(i%4),256*(i>>2),512,256,()=>{
      rect(0,0,512,256,walls[i]);masonry(512,256,i%3===1?17:11,10);
      const count=i%4===0?2:3,w=count===3?107:166;
      for(let j=0;j<count;j++){
        const x=256+(j-(count-1)*.5)*490/count-w/2,y=i%2?58:46,h=i%2?130:146;
        const lit=r()<.36,shade=lit?pick(['#ffc078','#ffe0a5','#ed955c','#c2ccc2']):pick(['#35303d','#294052','#3a3c49','#47404c']);
        rect(x-4,y-4,w+8,h+10,'#554a52');rect(x-3,y-4,w+6,2,'#c7b5a5');
        rect(x-1,y-1,w+2,h+2,'#1f1f2c');fade(x+4,y+4,w-8,h-8,'#17182b',shade,lit?'#c67647':'#262839');
        rect(x+8,y+10,w-16,h*.24,lit?'#fee7b1a1':'#a7b9c929');
        if(lit){
          rect(x+15,y+12,w*.35,4,'#fff6cc');
          glow(x+w*.3,y+h*.34,w*.63,'#ffcb786e');
        }
        for(const a of [-1,1]){
          const b=x+(a===1?w:0),cw=r(7,29);
          for(let h1=0;h1<cw;h1+=3)rect(b-a*(5+h1),y+5,-a*3,h-9,pick(['#edd3aa30','#5839453b','#b9afa725']));
        }
        rect(x+4,y+h-26,w-8,21,'#18162d45');
        for(let j0=0;j0<4;j0++){
          const u=x+r(9,w-23);rect(u,y+h-r(10,28),r(5,18),r(8,15),'#2e263451');
        }
        rect(x+w*.5-2,y,5,h,'#2b2631');rect(x+w*.5-2,y,1.5,h,'#92898c');
        rect(x,y+h*.28,w,4,'#2c2935');rect(x,y+h*.28,w,1,'#a79d92');
        rect(x-6,y+h,w+12,5,'#baa99d');fade(x-6,y+h+4,w+12,23,'#231e2acc','#231e2a00');
        if((i+j)%4!==1){
          for(let u=0;u<=w;u+=8){
            const p=x+u;
            rect(p-2,y-1,3,h+2,'#241e2944');rect(p,y-3,1.6,h+5,'#36303a');rect(p+1.5,y-3,.9,h+4,'#bbb0a4b3');
          }
          for(let v of [-2,h*.28,h*.76,h-1]){
            rect(x-3,y+v,w+7,3,'#2d2634');rect(x-3,y+v,w+7,1,'#a39b93');
          }
          if(i%2)for(let u=7;u<w-5;u+=16){
            line(x+u-6,y+h*.48,x+u,y+h*.60,'#312736',1.7);
            line(x+u+6,y+h*.48,x+u,y+h*.60,'#312736',1.7);
          }
        }
        if(r()<.38)aircon(x+w-54,y+h-30,r(.8,1.08));
      }
      for (let x of [5,13,482]){
        rect(x,0,6,256,'#2c25335a');rect(x+3,0,4,256,'#60565d');rect(x+4,0,1.6,256,'#cbad9890');
        for(let y of [70,177])rect(x+1,y,9,6,'#534753');
      }
      fade(0,0,512,256,'#1b142c7c','#30263815','#2a203223','#201f335c');
      rect(0,0,512,3,'#c5b6a5');rect(0,3,512,3,'#5d4d57');
      fade(0,6,512,21,'#150c1fc7','#18182700');
    });
    // Recessed businesses: custom signage, shop lighting, racks and display cases.
    for(let i=0;i<12;i++)tile('shop'+i,(i%4)*512,768+(i>>2)*224,512,224,()=>{
      const [cn,_,en,bg,fg]=businesses[i],mart=i===4;
      rect(0,0,512,224,'#422e32');
      fade(0,40,512,184,...(mart?['#778d88','#f7f4cf','#80b7ad','#5a626b']:['#2f212e','#fcb064','#b47359','#43313b']));
      for(let j=0;j<5;j++){
        let x=j*109-10;
        if(j===2)continue;
        rect(x,91,101,111,'#614337a0');
        for(let k=1;k<5;k++){
          let y=87+25*k;
          rect(x,y,99,5,'#392e3a');rect(x,y,99,2,'#f8e2bc');
          let c=pick(['#bd4627','#efad54','#cf6148','#b0b85a','#3d524b','#ddd4ac','#467a90']);
          for(let l=0;l<9;l++){
            let u=x+10*l+4,v=r(8,18);
            rect(u,y-v,8,v,c);rect(u+2,y-v-3,4,3,'#694139');rect(u,y-v+2,8,v*.37,'#ffe9d38f');
            rect(u,y-v,2,v,'#fcefb251');if(r()<.2)c=pick(['#b14f3c','#bfb279','#467a90']);
          }
        }
      }
      // Through the glass, arcades alternate between food counters, a garage,
      // retail aisles and mirrored barber chairs. Draw dishes at menu scale.
      if([0,1,6,7,8,10,11].includes(i)){
        const c=i===6||i===1?'#36786c':'#822f24';
        for(let x of [26,321]){
          fade(x,92,170,108,'#9c593c','#d89956','#58342e','#241f30');
          rect(x,95,170,29,'#ffe598');
          for(let j=0;j<5;j++){
            let u=x+18+j*33;
            disc(u,109,11,'#fff5d8');disc(u,109,8,c);disc(u-2,105,4,'#cf943b');
            rect(u+13,99,1,20,'#b96331');
            if(j%2===0){
              rect(u-3,129,6,15,'#dbba72');rect(u-5,135,10,9,'#9d3322');
            }
          }
          rect(x,144,170,6,'#ecd4a7');rect(x,150,170,17,c);rect(x,167,170,3,'#f2d5a0');
          rect(x+18,172,40,6,'#a62b22');rect(x+21,177,4,19,'#aa4332');rect(x+51,177,4,19,'#aa4332');
          rect(x+113,172,40,6,'#a62b22');rect(x+116,177,4,19,'#aa4332');rect(x+146,177,4,19,'#aa4332');
        }
      }
      if(i===2){
        fade(22,89,181,112,'#424857','#cf8e64','#3b2c34');
        for(let x of [39,124]){
          rect(x,99,63,49,'#f4c96f');fade(x+3,102,57,43,'#b4c0c5','#787782','#adb9b9');
          rect(x+9,151,45,24,'#7d2024');rect(x+24,175,12,17,'#b1a4a2');
        }
      }
      if(i===3){
        fade(21,94,470,109,'#373044','#625260','#292837');
        for(let j=0;j<4;j++){
          const x=62+j*102;
          for(let k=0;k<2;k++){
            disc(x+31*k,173,19,'#201b26');disc(x+31*k,173,10,'#b2b0af');disc(x+31*k,173,6,'#584c4a');
          }
          rect(x-7,149,55,21,j%2?'#aa4734':'#4f839a');rect(x-7,143,42,8,'#2d2530');
          line(x+39,160,x+24,123,'#817b78',5);rect(x+17,123,19,7,'#292431');
        }
      }
      if(!mart&&i%3===2){
        fade(322,55,184,155,'#493741','#a78c79','#6b625f');
        for(let y=62;y<210;y+=4){rect(322,y,184,1,'#2d263478');rect(322,y+1,184,1,'#c9afa457')}
      }
      for(let k=0;k<4;k++){
        rect(128*k+21,75,90,5,'#fffbd8');glow(128*k+61,80,78,mart?'#fff7d2ba':'#ffce82a6');
      }
      for(let u of [7,128,206,255,310,386,500]){
        rect(u,46,7,178,'#362e37');rect(u+1,46,2,177,'#cdac84');
      }
      rect(0,87,512,5,'#3a3340');rect(0,92,512,1,'#deb078');
      rect(0,196,512,28,'#392e37');rect(0,196,512,2,'#b89479');
      for(let x of [120,298])line(x,95,x-65,192,'#fff1d425',40);
      for(let u of [151,341,24]){
        let y=r(99,124);
        rect(u,y,32,48,'#fff3bc');rect(u+2,y+2,28,12,'#bc3f2e');
        label(pick(['特價','新品','優惠','好康']),u+16,y+8,11,'#fff4b1',29);
        disc(u+15,y+27,10,pick(['#d88538','#ac413a','#748043']));
        rect(u+3,y+40,26,3,'#86402a');
      }
      if(i===2){
        rect(427,92,32,93,'#f6e6cb');
        for(let j=0;j<5;j++)line(427,110+j*17,459,95+j*17,j%2?'#d73426':'#25639e',7);
        rect(424,85,38,10,'#382634');rect(424,181,38,10,'#382634');
      }else if(i===3||i===5){
        const sx=i===3?302:27;
        fade(sx,60,185,158,'#483841','#8c7c78','#574954');
        for(let y=63;y<216;y+=5){rect(sx,y,185,1,'#2d263478');rect(sx,y+1,185,1,'#f1b89e68')}
        label(i===3?'機車維修':'每日現烤',sx+92,141,30,'#423340',145);
      }
      for(let x of [0,491]){
        rect(x,0,21,224,'#746166');rect(x+4,55,13,168,'#aa9080');
        rect(x,203,21,21,'#4b424a');
      }
      rect(0,0,512,60,'#26232f');rect(5,3,502,51,bg);
      if(mart){
        rect(5,6,502,9,'#e99c38');rect(5,20,502,12,'#178c7e');rect(5,37,502,11,'#d5472a');
        rect(161,3,190,51,'#fff4da');label('24 MART',256,29,43,fg,180);
      }else{
        label(cn,149,30,43,fg,250);label(en,375,31,26,fg,208);
        rect(8,7,496,1.5,fg);rect(8,49,496,1.5,fg);
        for(let x of [18,481])disc(x+4,29,5,fg);
      }
      fade(5,4,502,48,'#080e251e','#fff7d612','#41213227');
      fade(0,59,512,25,'#160f25b6','#29142500');
      fade(0,145,512,79,'#1b162700','#241f328c');
    });
    for(let i=0;i<16;i++)tile('sign'+i,i*100,1440,100,360,()=>{
      const [cn,v,en,bg,fg]=businesses[i];
      rect(0,0,100,360,'#2c2430');rect(4,4,92,352,'#eab581');rect(6,6,88,348,bg);
      rect(10,11,80,338,fg);rect(12,13,76,334,bg);
      if(i===4){
        for (let y of [18,289]) ['#f3ab49','#0f8277','#d14228'].forEach((c,k)=>rect(8,y+k*18,84,13,c));
        label('24',50,114,69,fg,75); label('MART',50,160,28,fg,80);
        label('超',50,211,47,'#177161',70);label('商',50,258,47,'#177161',70);
      }else{
        disc(50,54,31,fg);disc(50,54,29,bg);
        label(i===9?'✚':cn[0],50,55,41,fg,49);
        for(let k=0;k<v.length;k++)label(v[k],50,91+(k+.5)*216/v.length,Math.min(60,196/v.length),fg,65);
        label(en,50,325,17,fg,77);
      }
      fade(6,6,88,348,'#33132438','#ffebae09','#fffbd927','#30142c43');
      rect(5,3,90,4,'#fff3c8');
    });
    tile('wall',1600,1440,448,360,()=>{
      rect(0,0,448,360,'#a89b92');masonry(448,360,11,11);
      fade(0,0,448,360,'#3326392b','#241e2a68');
    });
    tile('floor',0,1800,512,248,()=>{
      fade(0,0,512,248,'#988181','#776767','#635662','#32293a');
      masonry(512,248,29,28);
      rect(0,32,512,8,'#c1905c87');rect(0,44,512,8,'#c1905c87');
      for(let k=0;k<700;k++)rect(r(0,512),r(0,248),r(1,3),1,'#321e312f');
    });
    tile('sky',512,1800,512,248,()=>{
      fade(0,0,512,248,'#564e66','#42394f');
      for(let x=6;x<505;x+=14) for(let y=10;y<240;y+=18){
        rect(x,y,9,12,r()<.2?pick(['#c69b84','#a88178','#9291a4']):'#312f44');
      }
    });
    tile('awning',1024,1800,256,248,()=>{
      fade(0,0,256,248,'#736370','#ebd7b8','#fff6ce','#655765');
      for(let x=0;x<256;x+=16)rect(x,0,7,248,'#20162d2b');
    });
    tile('air',1280,1800,128,90,()=>{rect(0,0,128,90,'#443849');aircon(0,0,2.1)});
    tile('white',1280,1890,128,158,()=>rect(0,0,128,158,'white'));
    tile('lamp',1408,1800,128,248,()=>{
      fade(0,0,128,248,'#71142b','#ea3920','#ff6b22','#ffb343','#ed4a1c','#8d0e2c');
      for(let y=4;y<248;y+=14)rect(0,y,128,2,'#61141d7d');
      label('福',64,126,84,'#622328',87);
    });
    tile('metal',1536,1800,256,248,()=>{
      const grd=g.createLinearGradient(0,0,256,0);
      ['#292639','#8d8290','#c3a19a','#776e75','#363143'].forEach((c,i)=>grd.addColorStop(i/4,c));
      rect(0,0,256,248,grd);
      for(let y=9;y<248;y+=45){rect(0,y,256,3,'#30213184');rect(0,y-3,256,3,'#ffebcd42')}
    });
    tile('grate',1792,1800,256,248,()=>{
      g.clearRect(0,0,256,248);
      for(let x=0;x<256;x+=13){rect(x,0,4,248,'#2b2931');rect(x+3,0,1,248,'#bbb0a3')}
      for(let y=0;y<248;y+=61){rect(0,y,256,6,'#302837');rect(0,y,256,2,'#948b8b')}
    });
    const tex=new T.CanvasTexture(atlas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return {tex,tiles};
  }


  function makeBatch(tiles){
    const pos=[],uv=[],rgb=[],ix=[],tmp=new T.Color(),cache=new Map();
    function col(c){
      let v=cache.get(c);
      if(!v){v=tmp.set(c).toArray().map(a=>Math.round(a*255));cache.set(c,v)}
      return v;
    }
    function quad(a,b,c,d,color,tx='white',shade=1) {
      const i=pos.length/3,[x,y,w,h]=tiles[tx],l=(x+2)/W,r=(x+w-2)/W,t=1-(y+2)/W,bm=1-(y+h-2)/W;
      const cc=col(color),rr=Math.floor(cc[0]*shade),gg=Math.floor(cc[1]*shade),bb=Math.floor(cc[2]*shade);
      if(tx==='floor'){
        // Split paving at even intervals so a tight chase camera can clip
        // the nearest edge without losing the whole sidewalk slab.
        for(let row=0;row<=3;row++)for(let col=0;col<=3;col++){
          let u=col/3,v=row/3;
          for(let j=0;j<3;j++)pos.push((a[j]*(1-u)+b[j]*u)*(1-v)+(d[j]*(1-u)+c[j]*u)*v);
          rgb.push(...cc);uv.push(l+(r-l)*u,bm+(t-bm)*v);
          if(row*col>0){let k=i+row*4+col;ix.push(k-5,k-4,k,k-5,k,k-1)}
        }
        return;
      }
      pos.push(...a,...b,...c,...d);rgb.push(rr,gg,bb,rr,gg,bb,...cc,...cc);
      uv.push(l,bm,r,bm,r,t,l,t);ix.push(i,i+1,i+2,i,i+2,i+3);
    }
    function finish(material) {
      let geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(ix);geo.computeBoundingSphere();
      return new T.Mesh(geo,material);
    }
    return {quad,finish};
  }
  function makeFlares(){
    // Camera-facing glows and pools of light on the paving share a single draw.
    const xyz=[],offset=[],colors=[],idx=[],tmp=new T.Color();
    function add(center,dx,dy,color,ground=false,brightness=1) {
      const i=xyz.length/3;
      tmp.set(color).multiplyScalar(brightness);
      for(let x of [-1,1])for(let y of [-1,1]){
        xyz.push(...center);offset.push(x*dx,y*dy,ground?1:0);colors.push(tmp.r,tmp.g,tmp.b);
      }
      idx.push(i,i+1,i+2,i+1,i+2,i+3);
    }
    function finish() {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('offset',new T.Float32BufferAttribute(offset,3));
      geo.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
      geo.setIndex(idx);
      const material=new T.ShaderMaterial({
        blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,toneMapped:false,
        vertexShader:`
          attribute vec3 offset;
          attribute vec3 tint;
          varying vec3 radiance;
          varying vec2 v;
          varying float floorLight;
          void main() {
            vec4 p=modelViewMatrix*vec4(position,1.);
            v=sign(offset.xy);floorLight=offset.z;
            if(offset.z<.5){
              p.xy+=offset.xy;
              p.z+=.18;
            }else{
              p.xyz+=mat3(modelViewMatrix)*vec3(offset.x,0.,offset.y);
            }
            radiance=tint*(1.-smoothstep(55.,165.,-p.z));
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader:`
          varying vec3 radiance;
          varying vec2 v;
          varying float floorLight;
          void main() {
            float d=length(v);
            float a=max(0.,1.-d);
            float f=floorLight>.5 ? a*a : a*a/(1.+10.*d);
            gl_FragColor=vec4(radiance*f,1.);
          }`
      });
      material.forceSinglePass=true;
      return new T.Mesh(geo,material);
    }
    return {add,finish};
  }

  window.buildCity=function(scene,road) {
    const r=randomGenerator(60817),pick=a=>a[Math.floor(r(0,a.length))],coin=p=>r()<p;
    const {tiles,tex}=paintAtlas(),group=new T.Group(),flares=makeFlares(),pieces=[];
    const mat=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.35,toneMapped:false});
    const L=road.length,fork=road.forks[0],sectionCount=Math.ceil(L/48);
    const sections=Array.from({length:sectionCount},()=>makeBatch(tiles));
    function block(s){return sections[Math.floor(((s%L)+L)%L/L*sectionCount)%sectionCount]}
    function point(s,side,x,y,alley=false) {
      const p=road.at(s,x*side,alley);
      return [p.x,y,p.z];
    }
    function ribbon(batch,a,b,dx,dy,dz,col){
      batch.quad(a,b,[b[0]+dx,b[1]+dy,b[2]+dz],[a[0]+dx,a[1]+dy,a[2]+dz],col);
    }
    function cable(batch,a,b,sag,thick=.026,steps=6){
      let p=a;
      for(let j=1;j<=steps;j++){
        const t=j/steps,q=a.map((v,k)=>v+(b[k]-v)*t-(k===1?sag*4*t*(1-t):0));
        ribbon(batch,p,q,0,thick,0,0x32273a);p=q;
      }
    }
    function floorStrip(start,end,side,dist0,dist1,alley=false){
      let n=Math.ceil((end-start)/4.4);
      for(let k=0;k<n;k++){
        const a=start+(end-start)*k/n,b=start+(end-start)*(k+1)/n;
        const p=(s,x,y)=>{
          if(alley&&side>0&&x===dist0){
            const dist=Math.min(s-start,end-s);
            x+=1.71*Math.max(0,1-dist/18);
          }
          return point(s,side,x,y,alley);
        };
        const batch=block(a);
        // Tile along the bend, avoiding intersecting pavement at the mouth of the shortcut.
        batch.quad(p(a,dist1,.158),p(b,dist1,.158),p(b,dist0,.158),p(a,dist0,.158),0xffffff,'floor');
        if(alley&&side>0&&(a<start+18||b>end-18))
          batch.quad(p(a,dist0,.003),p(b,dist0,.003),p(b,dist0,.158),p(a,dist0,.158),0x8a514f);
      }
    }
    let latest=0;
    function frontage(s0,s1,side,offset,alley=false) {
      const s=(s0+s1)*.5, batch=block(s),q=batch.quad;
      const a=road.at(side>0?s0:s1,offset*side,alley),b=road.at(side>0?s1:s0,offset*side,alley);
      let width=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/width,uz=(b.z-a.z)/width;
      // Local frame: horizontal along façade, vertical, depth towards carriageway.
      function P(u,y,d) {return [a.x+u*ux+d*uz,y,a.z+u*uz-d*ux]}
      function face(x,y,d,w,h,col,tx='white',shade=1){
        q(P(x+w,y,d),P(x,y,d),P(x,y+h,d),P(x+w,y+h,d),col,tx,shade);
      }
      function end(x,y,d,w,h,col,tx='white',shade=1) {
        let u=side===1?d+w:d,v=side===1?d:d+w;
        q(P(x,y,u),P(x,y,v),P(x,y+h,v),P(x,y+h,u),col,tx,shade);
      }
      function plane(x,y,d,w,deep,col,tx='white',dy=0){
        q(P(x,y,d),P(x+w,y,d),P(x+w,y+dy,d+deep),P(x,y+dy,d+deep),col,tx);
      }
      function slab(x,y,d,w,h,deep,top,front,dark,tx='white') {
        face(x,y,d,w,h,front,tx,.82);
        end(x,y,d-deep,deep,h,dark);end(x+w,y,d-deep,deep,h,dark);
        plane(x,y+h,d-deep,w,deep,top);plane(x,y,d-deep,w,deep,dark);
      }
      function post(u,d,y,h,r,col,light) {
        face(u-r,y,d,r*2,h,col,'white',.6);end(u,y,d-r,r*2,h,light||col,'white',.6);
      }
      function lantern(u,y,d,scale=1) {
        const w=.22*scale;
        let p=(k,v,h)=>P(u+Math.sin(PI*k/3)*v,y+h*scale,d+Math.cos(PI*k/3)*v);
        const rings=[[-.32,.6],[-.18,1],[.18,1],[.32,.6]];
        for(let k=0;k<6;k++){
          for(let i=0;i<3;i++){
            const [a,wa]=rings[i],[b,wb]=rings[i+1];
            q(p(k,w*wa,a),p(k+1,w*wa,a),p(k+1,w*wb,b),p(k,w*wb,b),i===1?0xffffff:0xb64616,i===1?'lamp':'white',.8);
          }
        }
        post(u,d,y+.32*scale,.26*scale,.018,0x3f2132);
        post(u,d,y-.53*scale,.21*scale,.032,0xbd2e20);
        flares.add(P(u,y,d+.1),1.07*scale,1.07*scale,0xff4c10,false,.54);
      }
      function plant(u,d,y=0,size=1) {
        const w=.245*size,v=.42*size;
        slab(u-w,y,d+w,w*2,v,w*2,0x69484a,pick([0x8c493c,0x734039,0x6d4b40]),0x422c35);
        const color=pick([0x65723a,0x42633c,0x5e6d37,0x6c713d,0x4c7147]);
        for(let j=0;j<6;j++){
          const x=u+r(-.44,.44)*size,h=y+(r(.79,1.42)-.29*Math.abs(u-x))*size,z=d+r(-.38,.38)*size;
          const top=P(x,h,z);
          const base=P(u-.014,y+.36*size,d),mid=P((u+x)*.5,h*.41+y*.59+.32*size,(z+d)*.5);
          q(base,P(x+.088*size,h-.23*size,z-.105),top,mid,color,'white',.22);
          q(base,mid,top,P(x-.093*size,h-.18*size,z+.093),0x577b42,'white',.26);
        }
      }
      let y0=4.35,w=width;
      // Residents start up to eight metres along the pavement from a truck.
      const inPit=side===1&&!alley&&road.pits.some(t=>s0<t+road.pitHalf+8&&s1>t-road.pitHalf-8);
      const mart=inPit&&road.pits.some(t=>s0<=t&&t<s1);
      let shop=mart?4:pick([0,1,2,3,5,6,7,8,9,10,11]);
      if(shop===latest)shop=(shop+6)%12===4?8:(shop+6)%12;
      latest=shop;
      const units=alley?Math.floor(r(2,5)):Math.floor(r(2,7));
      const tint=pick([0xfff1ea,0xf2ecfa,0xe5e9fc,0xcad3ef,0xffece1,0xd5d5e7]);
      const bay=(r()*12)|0, h=r(3.1,3.72),top=y0+h*units;
      const setback=alley?.12:r(.14,.75),d=-setback,depth=alley?2.3:5.5;
      // Street-level arcade, projecting fabric or sheet-metal awning.
      face(-.03,.15,d,w+.06,y0-.15,mart?0xffffff:pick([0xfdf6f4,0xffefdb,0xf2ece9]),'shop'+shop);
      face(-.8,.12,d-1.23,w+1.6,top-.12,0x68586c,'wall',.51);
      end(0,.13,d-depth,depth,top-.13,0x817587,'wall',.52);
      end(w,.13,d-depth,depth,top-.13,0x817587,'wall',.52);
      for(let u of [0,w-.22]){
        slab(u,.16,d+.34,.22,y0-.16,.53,0x786363,0x766160,0x4d434c);
      }
      if(mart){
        slab(-.18,3.17,1.12,w+.36,1.2,1.35,0xcfd4ca,0xffffff,0x27444b,'mart');
        // The projecting 24 MART fascia repeats on both ends for a curbside approach.
        face(-.16,3.19,1.17,w+.32,1.16,0xffffff,'mart');
        for(let u of [-.185,w+.185])end(u,3.2,-.16,1.28,1.15,0xfdf8cc,'martSide');
        face(.12,3.05,1.115,w-.24,.09,0xffffde);
        flares.add(P(w*.52,2.2,1.14),4.8,3,0xffe8a7,false,.16);
      }else if(coin(.87)){
        let reach=alley?.67:r(1.12,1.92),color=pick([0x557e76,0x498077,0xb75349,0x33666f,0x934744,0x536077,0xe6ac61]);
        plane(.08,3.17,d+.06,w-.16,reach-d,color,'awning',-.44);
        face(.08,2.51,reach+.06,w-.16,.22,color,'awning',.59);
        face(.08,2.72,reach+.06,w-.16,.035,0x4c3032);
        for(let u of [.09,w-.09]){
          q(P(u,2.59,d),P(u,2.59,reach+.06),P(u,2.74,reach+.06),P(u,3.17,d),color,'white',.6);
        }
        if((shop===0||shop===7||shop===10||coin(alley?.45:.09))&&w>4&&!inPit)
          for(let i=0;i<4;i++)lantern((i+.5)*w/4,2.24,reach+.05,.79);
      }
      if(!inPit&&coin(.72))plant(.68,d+.73,.16,r(.8,1.47));
      if(!inPit&&coin(.42)){
        const u=w-1.18;
        slab(u,.18,.5,.82,.54,.63,0xc79562,0x9e7550,0x594134);
        slab(u+.16,.73,.43,.63,.42,.53,0xa58264,0x956847,0x6e4a37);
        face(u+.4,.16,.514,.08,.57,0x795637);
      }
      if(!alley&&coin(.5)&&!inPit){
        // Glass-framed pavement menu on folding legs.
        let u=w*.8;
        for(let x of [u-.34,u+.34])post(x,1.44,.16,.98,.025,0x383142);
        face(u-.36,.36,1.45,.72,1.04,0x392d40);
        face(u-.32,.41,1.46,.64,.94,0xffde99);
        for(let j=0;j<6;j++)face(u-.26,.5+.125*j,1.47,.51,.043,j===5?0x9d3628:0x684039);
      }
      flares.add(P(w*.5,.19,1.33),Math.min(5,w*.56),3.35,mart?0xffe8bd:0xffa454,true,mart?.29:.23);
      // Recessed pipework, tiled slabs and barred balconies.
      for(let i=0;i<units;i++){
        let y=y0+i*h;
        face(-.025,y,d,w+.05,h+.01,tint,'flat'+((bay+i%3*4)%12),.83);
        if(i===0||i===units-1||coin(.33))slab(-.09,y-.18,d+.25,w+.18,.22,.5,0xac9488,0x66535c,0x473a48);
        if(i<4&&bay%4===0&&w>5){
          const x=.14*w,bw=.76*w;
          slab(x,y,d+.8,bw,.16,.84,0x867671,0x8a7872,0x483d4f);
          slab(x,y+h-.1,d+.83,bw,.15,.86,0x947c77,0x725f60,0x493f50);
          for(let u of [x,x+bw])post(u,d+.77,y,h,.044,0x524959,0x282c3e);
          face(x,y+.14,d+.81,bw,h-.23,0xebe1da,'grate');
          face(x,y+.14,d+.82,bw,.43,0x625058);
          if(coin(.4))plant(x+.54,d+.49,y+.16,.86);
        }else if(coin(.48)){
          let u=pick([.13,w-1.29,w*.5-1]);
          slab(u,y+.29,d+.42,1,.62,.54,0x938482,0xe4d4be,0x615662,'air');
        }
      }
      for(let u of [.1,w-.16]){
        post(u,d+.09,3.28,top-3.56,.05,0x6e5f65,0x433747);
      }
      slab(-.16,top-.15,d+.26,w+.32,.36,.74,0xc4a699,0x846d72,0x3e3544);
      plane(-.03,top,d-depth,w+.06,depth,0x504354);
      if(coin(.43)){
        const u=w*.42;
        slab(u,top,d-.63,w*.51,r(1,2.5),1.35,0x746675,0x4d4454,0x403c4e);
        if(!alley)post(u+1,d-.6,top,r(2.7,5.2),.032,0x342b41);
      }
      if(coin(.3)){
        const u=w*.23;
        face(u-.87,top+.1,d-.79,1.74,2.35,0xaaa3b5,'metal');
        end(u,top+.1,d-1.64,1.74,2.35,0x9894a5,'metal');
      }
      if(!alley&&coin(.33)&&Math.abs(road.bend(s))<.025) {
        let ht=top+r(3,25);
        if(side===-1||s<fork.start-8||s>fork.end+8){
        face(-4,0,-15,w+12,ht,0xaab2d7,'sky');
        end(-3,0,-23,8,ht,0x756c9e,'sky');
        end(w+7,0,-23,8,ht,0x756c9e,'sky');
        }
      }
      if(mart||coin(alley?.52:.66)){
        let blade=mart?4:coin(.42)?pick([12,13,14,15]):shop;
        const x=side>0?w-.58:.47;
        const reach=alley?1.33:r(2.17,3.15),bw=alley?.84:r(.94,1.33),bh=bw*r(3.12,3.95),sy=mart?4.71:r(3.85,5.85);
        for(let y of [sy+.3,sy+bh-.42]){
          end(x,y,d,reach,.1,0x392c3e);face(x-.12,y,d+.1,.24,.16,0x433948);
        }
        end(x,sy,reach-bw,bw,bh,0xffffff,'sign'+blade);
        end(x+.21,sy,reach-bw,bw,bh,0xffffff,'sign'+blade);
        face(x,sy,reach,.21,bh,0x532e31,'white',.82);
        face(x-.02,sy+.09,reach+.022,.055,bh-.18,0xdd9661);
        plane(x,sy,reach-bw,.21,bw,0x42333f);
        plane(x,sy+bh,reach-bw,.21,bw,0xc49c89);
        flares.add(P(x+.1,sy+bh*.47,reach-bw*.51),bw*1.61,bh*.88,businesses[blade][3],false,.36);
      }
    }


    // Streetlamps curve away from their poles. A pair of slack power runs
    // follows each sidewalk, joined by transformer branches across the avenue.
    function lamp(s,side,H=7.55){
      const batch=block(s),q=batch.quad;
      const p=(x,y,u=0)=>point(s+u,side,x,y);
      function shaft(x0,y0,x1,y1,width,c) {
        q(p(x0,y0,-width),p(x0,y0,width),p(x1,y1,width),p(x1,y1,-width),c,'white',.67);
        q(p(x0-width,y0),p(x0+width,y0),p(x1+width,y1),p(x1-width,y1),0x655764,'white',.75);
      }
      shaft(9.18,.15,9.18,H-.74,.086,0x423948);
      shaft(9.18,.15,9.18,.92,.145,0x615567);
      shaft(9.18,H-.78,8.56,H-.31,.073,0x5b4b58);
      shaft(8.56,H-.31,6.8,H,.073,0x5b4b58);
      shaft(7.04,H,6.44,H,.165,0x674954);
      q(p(7.21,H+.12),p(6.14,H+.08),p(6.24,H-.08),p(7.15,H-.08),0x674f53);
      q(p(6.23,H-.12,-.22),p(6.23,H-.12,.22),p(7.1,H-.12,.22),p(7.1,H-.12,-.22),0xffffdf);
      q(p(6.26,H-.2),p(7.07,H-.2),p(7.09,H-.06),p(6.2,H-.06),0xfff8bd);
      flares.add(p(6.65,H-.15),2.84,2.75,0xff9d34,false,.86);
      flares.add(p(6.65,H-.15),1.08,.64,0xfff0bd,false,1.8);
      flares.add(p(6.65,H-.15),4.7,.21,0xffcd85,false,.45);
      flares.add(p(6.65,.038),5.7,5.7,0xffb755,true,.225);
      flares.add(p(9.54,.18),3.44,3.44,0xffca73,true,.2);
      for(let h of [H-.94,H-1.33])q(p(8.8,h),p(9.68,h),p(9.68,h+.09),p(8.8,h+.09),0x372e41);
    }
    function row(start,end,side,offset,alley=false){
      let s=start;
      while(s<end-.01){
        let size=r(7.2,10.5)*(alley?fork.factor*.79:1);
        if(!alley)size/=Math.max(.69,1-side*offset*road.bend(s+4));
        let w=end-s<size+6?end-s:size;
        frontage(s,s+w,side,offset,alley);
        s+=w;
      }
    }
    tiles.mart=[0,768+224,512,59];tiles.martSide=[29,768+224,111,59];
    // Offsets measured from the outer kerb keep poles out of residents' throwing lanes.
    const enter=fork.start,exit=fork.end,by0=enter+39,by1=exit-40;
    floorStrip(0,L,-1,8.59,15);row(0,L,-1,12.5);
    for(const [a,b] of [[0,enter],[by0,by1],[exit,L]]){
      floorStrip(a,b,1,8.59,13.2);row(a,b,1,12.41);
    }
    floorStrip(enter,exit,1,2.35,8.45,true);row(enter,exit,1,7.78,true);
    floorStrip(enter+44,exit-44,-1,2.35,5.45,true);
    row(enter+44,exit-44,-1,4.95,true);
    for(let side of [-1,1]){
      const n=Math.round(L/28),gap=L/n;
      for(let i=0;i<n;i++){
        const s=(i+(side===1?.69:.21))*gap,ss=s+gap;
        const valid=m=>!(side===1&&m>enter-3&&m<exit+3&&(m<by0||m>by1));
        if(!valid(s))continue;
        if(side<0||!road.pits.some(t=>Math.abs(t-s)<road.pitHalf+8))lamp(s,side);
        if(valid(ss)) {
          for(let j=0;j<3;j++){
            const h=6.48+j*.37,x=9.1+j*.21;
            cable(block(s),point(s,side,x,h),point(ss,side,x,h),.43+j*.13,.033+j*.011);
          }
        }
        if(side===1&&coin(.82)){
          const u=s+r(-3,3);
          for(let j=0;j<3;j++)cable(block(s),point(s+.08*j,side,9.16,6.8+.2*j),point(u+j,-1,11.62,7.43+.28*j),.81+.06*j,.042);
        }
      }
    }
    // Recessed tarmac beneath the two mouths of the lane fills leftover wedges.
    
    for(let j=0;j<24;j++){
      const a=enter+(exit-enter)*j/24,b=enter+(exit-enter)*(j+1)/24;
      block(a).quad(point(a,1,8.47,-.032),point(b,1,8.47,-.032),point(b,1,7.8,-.032,true),point(a,1,7.8,-.032,true),0x544956);
    }
    for(let j=0;j<8;j++){
      const s=enter+(exit-enter)*(j+.5)/8;
      for(let i=0;i<3;i++)cable(block(s),point(s+i*.16,-1,5.24,7.78+.32*i,true),point(s+2+i*.4,1,7.41,8.1+.32*i,true),1.02,.036);
    }
    for(let i=0;i<sectionCount;i++){
      const mesh=sections[i].finish(mat);
      group.add(mesh);pieces.push({mesh,s:(i+.5)*L/sectionCount});
    }
    group.name='Dusk streets';
    const light=flares.finish();group.userData.glow=light;
    group.add(light);scene.add(group);
    function update(t,s){
      for(const p of pieces)p.mesh.visible=Math.abs(road.delta(p.s,s))<225;
    }
    update(0,0);
    return {group,update};
  };
})();

