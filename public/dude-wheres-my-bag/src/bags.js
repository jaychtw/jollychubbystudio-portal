// Gate B12 luggage workshop. Geometry is generated once, batched by finish and shared by clones.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, sides = [-1,1], presets = new Map(), paints = new Map();
  const rubber = 0x171922, ink = 0x10111a, trim = 0x333641, steel = 0xcbd3dd, white = 0xfff7df;
  const orange = 0xff5807, gold = 0xecad55;
  const clamp = (x,l,h) => Math.min(h,Math.max(l,x));
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const linear = c => new T.Color(c).convertSRGBToLinear();
  const texture = (w,h,draw) => {
    const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'));
    const t = new T.CanvasTexture(canvas);
    t.encoding=T.sRGBEncoding; t.anisotropy=4;
    return t;
  };
  // A single sheet of die-cut, hand-drawn souvenirs, sewn patches and thermal luggage labels.
  function patches(c) {
    let seed=17;
    const navy='#131d35', cream='#fff6dc', red='#e94623', teal='#008797', sun='#ffb934';
    function tile(i,draw) {
      c.save(); c.translate((i%4)*256+5, (i>>2)*256+5); c.scale(2.46,2.46);
      c.beginPath();c.rect(0,0,100,100);c.clip();draw();c.restore();
    }
    function rect(color,x,y,w,h,r=0) {
      c.fillStyle=color; c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    }
    function dot(color,x,y,r) {
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
    }
    function poly(color,...pts) {
      c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();
    }
    function text(msg,color,x,y,h,w=94,italic=false){
      c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle';
      c.font=(italic?'italic ':'')+'900 '+h+'px Arial Black,Arial,sans-serif';
      c.fillText(msg,x,y,w);
    }
    function stripe(a,b,x,y,w,h){
      for(let i=0;i<w-1;){
        seed=(seed*16807)%2147483647;
        let tw=.44*(1+seed%4);
        rect(a,x+i,y,tw,h); i+=tw+.44*(1+((seed>>3)%3));
      }
      if(b)text(b,a,x+w/2,y+h+7,10,w);
    }
    tile(0,()=>{
      dot(cream,50,50,50);dot(red,50,50,47);dot(cream,50,50,41);dot(red,50,50,39);
      c.clip();dot(sun,36,41,22);rect(navy,0,65,100,38);
      for(let i=0;i<9;i++)rect(navy,i*12,56-(i*71%16),10,30);
      rect(navy,54,28,9,45);rect(navy,57,9,3,30);rect(navy,55,16,7,14);
      for(let j=0;j<5;j++)poly(cream,50,23+j*7,67,23+j*7,65,29+j*7,52,29+j*7);
      rect(cream,50,59,17,10);
      text('TAIPEI',cream,50,75,16,65);
    });
    tile(1,()=>{
      rect(cream,0,0,100,100,7);rect(navy,3,4,94,92,4);rect('#89deed',6,9,88,55);
      dot(sun,70,28,15);poly(teal,6,46,21,17,55,64,6,64);poly(navy,9,64,39,15,58,44,73,31,94,58,94,64);
      poly('white',22,43,39,15,52,35,42,29,39,39,35,32);text('ROCKIES',cream,50,81,27,82);
    });
    tile(2,()=>{
      dot(cream,50,50,49);dot(navy,50,50,46);dot(sun,50,50,43);c.clip();
      dot(red,60,50,26);rect(teal,0,55,100,50);rect(cream,0,54,100,4);
      poly(navy,0,82,40,63,100,71,100,100,0,100);poly(navy,22,75,32,47,46,29,36,47,32,74);
      poly(navy,43,31,16,37,30,28,39,29,29,16,41,20,45,27,53,19,65,21,54,25,49,29,61,30,70,41,51,34,53,45);
      text('ALOHA',cream,55,73,26,72,true);
    });
    tile(3,()=>{
      rect('#f8f5e5',0,0,100,100,2);
      rect(navy,3,6,24,87); text('B12','white',15,32,29,20); text('TPE',sun,15,69,27,21);
      stripe('#090b11','0037 5219 862',31,11,65,58);
      text('JC AIR    /    PRIORITY',navy,63,91,11,63);
    });
    tile(4,()=>{
      poly(cream,50,0,100,100,0,100);poly('#172945',50,6,96,97,4,97);
      poly(red,50,13,91,91,9,91);poly(cream,50,29,57,76,43,76);rect(cream,37,60,26,4);rect(cream,39,70,21,8);rect(red,48,68,4,11);
      rect(cream,7,77,86,19);text('PARIS',navy,50,87,22,71);
    });
    tile(5,()=>{
      rect(cream,1,2,98,96,5);rect(red,4,7,92,86,4);text('FRAGILE','white',50,40,41,85);
      text('HANDLE WITH CARE',cream,50,75,18,84);
    });
    tile(6,()=>{
      rect(navy,0,0,100,100,7);rect('#f4d7a3',3,6,94,88,4);rect(navy,5,12,90,76,3);
      for(let j=0;j<3;j++) {
        rect(cream,10+3*j,28+14*j,29-3*j,9);rect(cream,61,28+14*j,29-3*j,9);
      }
      poly(sun,50,17,62,48,50,83,38,48);
    });
    tile(7,()=>{
      rect(cream,2,2,96,96,12);rect(navy,6,6,88,88,9);
      text('EXPRESS',cream,50,23,16,73); text('27',cream,46,63,65,76,true);
    });
    tile(8,()=>{
      rect(navy,0,0,100,100,8);rect(cream,3,4,94,92,6);rect(navy,6,8,88,84,5);
      poly(cream,8,61,42,15,54,35,66,22,90,61,71,61,60,42,51,53,43,38,25,61);
      text('ASCENT',cream,50,78,22,72);
    });
    tile(9,()=>{
      rect('#f6efda',0,0,100,100,3);rect(sun,1,1,98,17);text('PRIORITY',navy,50,10,12,77);
      text('TPE',navy,37,35,26,55);text('B12',navy,80,35,18,29);rect(navy,7,48,86,1);
      stripe('#0d0d11','0037 5219 862',9,54,82,29);
    });
    tile(10,()=>{
      rect('#242835',0,0,100,100);rect('#04050a',2,9,96,82);
      text('C A R G O',cream,50,51,47,84);
    });
    // The three destinations on the canary case also appear in the title illustration.
    function branches() {
      poly(navy,0,96,29,65,24,78,43,69,37,75,28,83,23,89);
      for(const [x,y,r] of [[9,76,6],[23,72,5],[21,86,4],[33,78,5],[42,69,4],[10,92,7]]){
        for(let i=0;i<5;i++)dot(i%2?'#ffc1ba':'#fff4da',x+r*Math.cos(i*1.257),y+r*Math.sin(i*1.257),r*.78);
        dot(red,x,y,r*.63);
      }
    }
    tile(11,()=>{
      rect(cream,1,2,98,96,16);rect('#577699',4,6,92,88,13);c.clip();
      rect('#f59464',0,30,100,65);rect('#ffc878',0,41,100,28);
      dot(cream,31,36,15);
      poly('#73556d',1,51,29,38,49,58,72,34,100,49,100,91,1,90);
      for(let j=0;j<14;j++)rect(j%3?navy:'#474264',j*8-2,68-(j*71%26),9,39);
      rect(navy,48,24,7,51);rect(navy,50,6,3,21);rect(navy,47,16,9,8);
      for(let j=0;j<5;j++)poly(navy,44,27+j*8,59,27+j*8,57,34+j*8,46,34+j*8);
      for(let j=0;j<5;j++)rect('#54b9be',46,25+j*8,11,2);
      rect(navy,42,64,20,23);rect(navy,0,70,100,30);
      text('TAIPEI',cream,65,82,20,53);branches();
    });
    tile(12,()=>{
      rect(cream,1,0,98,99,[50,50,9,9]);rect(red,4,3,92,92,[50,50,6,6]);c.clip();
      dot(sun,66,45,29);
      for(let j=0;j<6;j++) rect(cream,-10,30+j*5,50-j*6,1);
      poly('#174067',0,85,0,65,26,49,40,32,52,32,70,50,100,63,100,100,0,100);
      poly('#42849a',0,85,28,47,43,32,24,65,40,57);
      poly(cream,19,55,40,31,53,31,76,54,53,42,58,53,47,39,43,51,39,43);
      rect(teal,0,77,100,28);rect(cream,0,75,100,2);
      for(let j=0;j<4;j++)rect('#64b9c3',0,80+j*4,52-j*9,1);
      rect(red,62,58,4,33);rect(red,82,58,4,33);rect(red,57,63,34,3);
      poly(navy,51,51,74,53,97,51,95,55,53,55);rect(red,55,55,38,5);
      branches();
    });
    tile(13,()=>{
      rect(cream,4,4,92,92);for(let j=0;j<10;j++){
        for(let f of [5,95]){dot(cream,j*10+5,f,4);dot(cream,f,j*10+5,4)}
      }
      rect('#90b4cb',9,9,82,82);rect('#f8b783',9,41,82,47);dot(cream,31,44,13);
      for(let j=0;j<9;j++)rect('#9f6354',j*9+9,69-(j*7%12),10,15);
      rect(navy,9,66,82,25);
      poly(navy,29,69,43,50,48,25,49,15,51,15,55,43,62,57,74,69,60,69,52,59,48,59,43,69);
      rect(navy,34,52,33,4);rect(navy,41,40,19,3);rect(cream,49,45,3,6);
      text('PARIS',cream,50,80,20,61);
    });
  }
  function weave(c,leather) {
    let seed=13;
    const pixels=c.createImageData(128,128);
    for(let x=0;x<128;x++)for(let y=0;y<128;y++){
      seed=(seed*16807)%2147483647;
      const i=(x+128*y)*4;
      const b=leather?253-(seed%43):250-(seed%22)-((x+y)%4<2?11:0)-((x%16===0||y%16===0)?20:0);
      pixels.data.set([b,b,b,255],i);
    }
    c.putImageData(pixels,0,0);
  }
  function paint(type) {
    if(paints.has(type)) return paints.get(type);
    const [roughness,metalness]={
      hard:[.234,.09], rubber:[.49,.09], metal:[.205,.77], fabric:[.82,0],
      leather:[.39,.04], patch:[.52,.02], alu:[.30,.62]
    }[type];
    const p = new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,envMapIntensity:.7});
    if(type==='patch'){
      p.map=texture(1024,1024,patches);p.alphaTest=.46;p.side=T.DoubleSide;
    } else if(type==='fabric'||type==='leather'){
      p.map=texture(128,128,c=>weave(c,type==='leather'));
      p.map.wrapS=p.map.wrapT=T.RepeatWrapping;
      p.map.repeat.set(2.7,2.7);
    }
    paints.set(type,p);return p;
  }

  function workshop(id,hi) {
    const out=new T.Group(),batches=new Map(),rotation=new T.Euler(),point=vec(),normal=vec();
    function batch(type,color){
      if(!hi) type=type==='patch'?'patch':type==='metal'||type==='alu'?'alu':'rubber';
      if(!batches.has(type))batches.set(type,{p:[],n:[],c:[],uv:[],i:[]});
      const b=batches.get(type),rgb=linear(color);
      return {b,start:b.p.length/3,vertex(x,y,z,nx,ny,nz,u,v,s=1){
        const light = s*(.84+.16*clamp(y*2,0,1));
        b.p.push(x,y,z);b.n.push(nx,ny,nz);
        b.c.push(rgb.r*light,rgb.g*light,rgb.b*light);
        b.uv.push(u,v);
      }};
    }
    function add(type,color,geo,x=0,y=0,z=0,rot) {
      const {b,vertex,start}=batch(type,color),{position:p,normal:n,uv}=geo.attributes;
      if(rot)rotation.set(...rot);
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i); normal.fromBufferAttribute(n,i);
        if(rot){point.applyEuler(rotation);normal.applyEuler(rotation)}
        vertex(point.x+x,point.y+y,point.z+z,normal.x,normal.y,normal.z,uv.getX(i),uv.getY(i));
      }
      if(geo.index){for(const i of geo.index.array)b.i.push(start+i)}
      else for(let i=0;i<p.count;i++)b.i.push(start+i);
      geo.dispose();
    }
    function quad(list,a,b,c,d){list.push(a,b,c,a,c,d)}
    // Beveled boxes. Samples are concentrated along edges to keep broad panels planar.
    function box(type,color,x,y,z,w,h,d,r=.001,rot,steps) {
      r=Math.min(r,w*.4999,h*.4999,d*.4999);
      if(r<.003||(!hi&&r<.022)){
        add(type,color,new T.BoxGeometry(w,h,d),x,y,z,rot);return;
      }
      const {b,vertex}=batch(type,color);
      const dim=[w/2,h/2,d/2],n=hi?(steps||(r>.095?4:r>.036?2:1)):r>.095?2:1;
      const pt=[0,0,0],center=[0,0,0];
      if(rot)rotation.set(...rot);
      // Flat regions share enough subdivisions for corner deformation to carry across
      // the shell and its webbing without adding general-purpose tessellation.
      const samples=dim.map(R=>{
        const a=[];
        for(let t=0;t<=n;t++)a.push(-R+r*t/n);
        if(hi&&R-r>.285)a.push((r-R)*.5,0,(R-r)*.5);
        for(let t=n;t>=0;t--)a.push(R-r*t/n);
        return a;
      });
      for(let k=0;k<3;k++)for(const sign of sides) {
        const i=(k+1)%3,j=(k+2)%3;
        let start=b.p.length/3;
        pt[k]=sign*dim[k];
        for(let v=0;v<samples[j].length;v++)for(let u=0;u<samples[i].length;u++){
          pt[i]=samples[i][u];pt[j]=samples[j][v];
          for(let l=0;l<3;l++)center[l]=clamp(pt[l],-dim[l]+r,dim[l]-r);
          normal.set(pt[0]-center[0],pt[1]-center[1],pt[2]-center[2]).normalize();
          point.set(...center).addScaledVector(normal,r);
          if(rot){normal.applyEuler(rotation);point.applyEuler(rotation)}
          vertex(point.x+x,point.y+y,point.z+z,normal.x,normal.y,normal.z,pt[i],pt[j]);
          if(u&&v){
            const a=start+v*samples[i].length+u,t=a-samples[i].length;
            if(sign>0)quad(b.i,t-1,t,a,a-1);else quad(b.i,t-1,a-1,a,t);
          }
        }
      }
    }
    function cyl(type,col,x,y,z,r,h,axis='x',n=16){
      const cuts=hi&&h>.44?(axis==='y'?2:4):1;
      add(type,col,new T.CylinderGeometry(r,r,h,hi?n:Math.max(7,n>>1),cuts),x,y,z,axis==='x'?[0,0,PI/2]:axis==='z'?[PI/2,0,0]:null);
    }
    function hose(type,col,r,path,segments=14,closed=false,round=7) {
      const spline=new T.CatmullRomCurve3(path.map(p=>vec(...p)),closed);
      add(type,col,new T.TubeGeometry(spline,hi?segments:Math.max(6,segments>>1),r,hi?round:4,closed));
    }
    function patch(index,x,y,z,w,h,a=0) {
      const {b,vertex,start}=batch('patch',0xffffff);
      for(let v=0;v<=1;v++)for(let u=0;u<=1;u++){
        const dx=(u-.5)*w,dy=(v-.5)*h;
        const xx=x+Math.cos(a)*dx-Math.sin(a)*dy, yy=y+Math.sin(a)*dx+Math.cos(a)*dy;
        vertex(xx,yy,z,0,0,1,
          ((index%4)+.01+u*.98)/4,1-((index>>2)+.99-.98*v)/4);
      }
      quad(b.i,start,start+1,start+3,start+2);
    }
    function enclosed(type,col,x,y,z,w,h,d,r=.01){
      box(type,col,x,y,z,w,h,d,r);
      if(hi)for(let s of sides)cyl('metal',steel,x+s*(w/2-.021),y,z+d/2,.008,.005,'z',8);
    }
    // Double spinners with recessed hubs and pivot forks.
    function wheels(dx,dz,accent) {
      for(let s of sides)for(let f of sides){
        const x=s*dx,z=f*dz;
        box('rubber',rubber,x,.185,z,.158,.105,.152,.035);
        if(hi){
          cyl('metal',steel,x,.158,z,.054,.034,'y');
          box('rubber',trim,x,.119,z,.067,.101,.085,.026);
          for(let a of sides)cyl('rubber',ink,x+a*.046,.077,z,.077,.043,'x',22);
          cyl('metal',steel,x+s*.068,.077,z,.049,.007,'x');
          cyl('rubber',rubber,x+s*.071,.077,z,.038,.009,'x');
          cyl('metal',accent,x+s*.077,.077,z,.022,.006,'x');
        }else cyl('rubber',ink,x,.077,z,.077,.12,'x');
      }
    }
    function upright() {
      const silver=id===4,purple=id===5;
      const body=silver?0xbfc7d2:purple?0xa442ec:0xffb400;
      const lip=silver?0x535d6f:purple?0x641fb4:0xdf7800;
      const accent=silver?orange:body, surface=silver?'alu':'hard';
      wheels(.399,.225,accent);
      box('rubber',ink,0,.84,0,1.02,1.29,.36,.143);
      box('rubber',trim,0,.84,0,1.029,1.299,.288,.132);
      box('rubber',ink,0,.84,0,1.032,1.3,.23,.109);
      for(let s of sides) {
        box(surface,body,0,.84,s*.191,1.05,1.32,.302,.127);
        if(hi)box('rubber',lip,0,.84,s*.145,1.043,1.312,.237,.113);
      }
      // Molded ridges with blended ends. Paper stickers bridge the raised peaks.
      const spacing=silver?.093:.118, amplitude=silver?.013:.010;
      const rib=(x,y)=>{
        const mask=clamp((.52-Math.abs(y-.84))*15,0,1);
        const t=Math.abs(x/spacing-Math.round(x/spacing));
        return Math.abs(x)>.395?0:amplitude*mask*Math.pow(.5+.5*Math.cos(2*PI*t),2.7);
      };
      for(const s of sides) {
        if(!hi&&s===-1)continue;
        let {b,vertex,start}=batch(surface,body);
        const nx=hi?(silver?112:84):42,ys=[.32,.34,.38,.41,1.27,1.30,1.34,1.36];
        for(let j=0;j<ys.length;j++)for(let i=0;i<=nx;i++){
          const x=.784*(i/nx-.5),y=ys[j],z=rib(x,y);
          normal.set((rib(x-.002,y)-rib(x+.002,y))/.004,(rib(x,y-.002)-rib(x,y+.002))/.004,s).normalize();
          vertex(x,y,s*(.3425+z),normal.x,normal.y,normal.z,x,y,1-.14*Math.sin(PI*z/amplitude));
          if(i&&j){
            const a=start+j*(nx+1)+i,t=a-nx-1;
            if(s>0)quad(b.i,t-1,t,a,a-1);else quad(b.i,t-1,a-1,a,t);
          }
        }
      }
      function sticker(index,x,y,w,h,a){
        patch(index,x,y,.344+amplitude,w,h,a);
      }
      if(silver){
        for(let s of sides){
          const y=s>0?1.158:.498;
          box('rubber',rubber,0,y,0,1.072,.126,.744,.018);
          box('hard',orange,0,y,0,1.083,.073,.755,.016);
          box('rubber',ink,s*.267,y,.382,.216,.149,.042,.016);
          enclosed('metal',trim,s*.267,y,.402,.142,.080,.025);
          if(hi)box('hard',orange,s*.267,y,.418,.054,.04,.013);
        }
        enclosed('rubber',ink,0,.85,.361,.43,.15,.034);
        patch(10,0,.85,.38,.36,.13);
        sticker(3,-.072,.661,.27,.112,-.115);
      } else {
        enclosed('metal',0x676878,0,1.268,.352,.188,.052,.026);
        patch(6,0,1.268,.366,.145,.043);
        sticker(11,-.191,1.10,.346,.204,.23);
        sticker(12,.179,.978,.301,.277,-.21);
        sticker(2,.181,.71,.208,.132,-.16);
        sticker(3,.115,.485,.31,.137,.294);
        sticker(13,-.222,.605,.229,.235,.113);
        sticker(5,-.164,.844,.248,.096,-.169);
        // A folded thermal label curls from the left telescoping tube.
        if(hi){
          const {b,vertex,start}=batch('patch',0xffffff);
          for(let i=0;i<=16;i++){
            const t=i/16;
            for(let k=0;k<2;k++){
              const edge=(k-.5)*.112;
              vertex(-.178-.475*t,1.55+.126*Math.sin(3.6*t)-edge*.73,.19+.149*t+edge*.79,
                0,.75,.661,.99-.228*t,.99-k*.232);
            }
            if(i){const a=start+2*i;quad(b.i,a-2,a,a+1,a-1)}
          }
        }
      }
      // Protective wraparound corner guards and exposed fasteners.
      for(let s of sides)for(let v of sides)for(let f of sides){
        if(!hi&&f<0)continue;
        let x=s*.41,y=.84+v*.545,z=f*.226;
        box('rubber',silver?rubber:0x352f2f,x,y,z,.253,.253,.258,.103,null,hi?3:1);
        if(hi){
          cyl('rubber',ink,s*.389,y-.018*v,f*.355,.021,.005,'z',10);
          cyl('metal',steel,s*.389,y-.018*v,f*.358,.013,.004,'z',10);
          cyl('metal',steel,s*.537,y,f*.218,.013,.004,'x',10);
        }
      }
      for(let s of sides){
        const x=s*.184;
        box('rubber',ink,x,1.486,.166,.084,.071,.106,.028);
        cyl('metal',steel,x,1.763,.166,.026,.48,'y',14);
        if(hi){
          cyl('metal',0x8997ad,x,1.868,.166,.029,.006,'y',12);
          cyl('rubber',trim,x,1.953,.166,.032,.049,'y',12);
        }
        box('rubber',rubber,x,1.994,.166,.075,.105,.095,.033);
        box('rubber',rubber,x*.84,1.521,-.12,.089,.077,.097,.03);
      }
      box('rubber',rubber,0,2.015,.166,.448,.084,.103,.04);
      box('rubber',trim,0,2.031,.166,.275,.062,.1,.026);
      box('metal',steel,0,2.062,.166,.112,.018,.045,.009);
      box('rubber',rubber,0,1.555,-.12,.337,.054,.086,.021);
      box('rubber',rubber,0,1.477,.17,.508,.064,.164,.032);
      if(id===0&&hi) {
        for(let i=0;i<3;i++){
          const loop=new T.TorusGeometry(.041,.021,8,16);
          add('rubber',[0xb93317,0xf59414,0x007771][i],loop,.184,1.689+i*.028,.166,[PI/2,.08,.19]);
        }
        box('rubber',0xeb4a1b,.245,1.718,.178,.088,.102,.101,.038,[.042,.08,-.22]);
        box('rubber',0xffb732,.249,1.718,.179,.017,.108,.106,.008,[.042,.08,-.22]);
      }
      // TSA lock, side handle, zipper scales.
      for(let v of sides){
        box('rubber',rubber,.531,.851+.17*v,.162,.073,.089,.084,.022);
        if(hi)for(let f of sides)box('rubber',rubber,-.526,.84+.348*v,.163*f,.045,.094,.087,.019);
      }
      box('rubber',rubber,.558,.851,.162,.053,.337,.083,.023);
      box('rubber',ink,.53,1.195,-.087,.043,.267,.117,.019);
      if(hi){
        for(let j=0;j<3;j++)cyl('rubber',trim,.551,1.259-j*.034,-.088,.024,.026,'y',10);
        box('hard',0xc73420,.554,1.107,-.087,.018,.03,.03,.008,[PI/4,0,0]);
        for(let s of sides){
          box('metal',steel,.523,.44+s*.025,-.015,.036,.039,.056,.011);
          box('metal',0xadb6c4,.535,.389+s*.025,-.015,.018,.11,.028,.007,[0,0,.231]);
        }
      }
    }
    function duffel() {
      const blue=id===6,color=blue?0x1558df:0xe52c14,shade=blue?0x092a91:0x851915,light=blue?0x438cff:0xff5036;
      wheels(.511,.24,white);
      box('rubber',ink,0,.214,0,1.28,.15,.678,.068);
      box('fabric',color,0,.565,0,1.395,.813,.772,.308,null,5);
      box('fabric',shade,0,.507,0,1.42,.623,.783,.214,null,4);
      box('fabric',color,0,.544,0,1.4,.645,.817,.233,null,4);
      // Rolled end compartments with double piping.
      for(let s of sides){
        box('fabric',shade,.578*s,.565,0,.292,.749,.769,.135);
        box('fabric',color,.664*s,.555,0,.188,.668,.632,.091);
        if(hi) {
          const pts=[[.529,.955,0],[.531,.933,.186],[.538,.883,.302],[.541,.784,.385],[.541,.646,.397],
            [.541,.456,.397],[.541,.344,.356],[.54,.251,.284],[.531,.189,.166],[.53,.177,0]];
          const path=pts.concat(pts.slice(1,-1).reverse().map(([x,y,z])=>[x,y,-z])).map(([x,y,z])=>[x*s,y,z]);
          hose('rubber',ink,.017,path,46,true);
          hose('fabric',white,.012,path.map(([x,y,z])=>[x-.019*s,y,z]),46,true);
          box('fabric',rubber,.758*s,.555,0,.033,.096,.42,.014);
          box('fabric',white,.777*s,.555,0,.013,.034,.405,.004);
          box('metal',steel,.761*s,.724,0,.018,.03,.394,.006);
          box('metal',steel,.776*s,.685,.125,.017,.099,.029,.006);
        }
      }
      // Carry handles with wraparound racing webbing.
      for(const z of sides){
        for(const s of sides){
          let x=s*.305;
          box('fabric',0x162030,x,.538,.404*z,.138,.523,.03,.013);
          box('fabric',white,x,.538,.42*z,.085,.523,.009,.004);
          if(hi)box('fabric',light,x,.538,.427*z,.017,.523,.006,.002);
          let path=[[x,.783,.407*z],[x,.869,.355*z],[x,.938,.228*z],[x,.957,.154*z],[.245*s,1.13,.071*z],[.145*s,1.191,.053*z]];
          hose('fabric',ink,.04,path,16);
          if(hi)hose('fabric',white,.013,path.map(([px,py,pz])=>[px,py+.02,pz+.027*z]),16);
          box('rubber',rubber,x,.302,.41*z,.146,.106,.056,.018);
          if(z>0&&hi)cyl('metal',steel,x,.311,.44,.014,.006,'z',10);
        }
        box('rubber',rubber,0,1.197,.051*z,.359,.09,.097,.04);
      }
      box('fabric',shade,0,.971,0,.973,.032,.114,.016);
      box('rubber',ink,0,.992,0,.937,.014,.028,.005);
      box('metal',steel,.273,1.019,0,.115,.019,.03,.005);
      box('fabric',shade,0,.534,.41,.483,.423,.038,.019);
      box('fabric',color,0,.521,.426,.453,.363,.052,.026);
      box('rubber',ink,0,.686,.449,.411,.023,.016,.006);
      patch(7,0,.510,.455,.232,.232,-.045);
      if(hi){
        box('metal',steel,.142,.65,.468,.026,.091,.013,.006,[0,0,-.33]);
        box('fabric',light,0,.297,.387,.437,.024,.02,.007);
        for(let i=0;i<3;i++)box('fabric',white,.468,.432+i*.05,.395,.09,.018,.01,.003,[0,0,.21]);
      }
      patch(9,-.351,.713,.441,.177,.263,.24);
    }
    function vintage() {
      const hide=0xa9542b,edge=0x49221d,belt=0x6d3323,brass=0xefae54;
      wheels(.532,.245,brass);
      box('leather',edge,0,.559,0,1.446,.773,.761,.106);
      box('leather',hide,0,.462,0,1.446,.587,.769,.096);
      box('leather',hide,0,.808,0,1.446,.317,.769,.073);
      box('leather',edge,0,.672,0,1.456,.059,.779,.027);
      if(hi)box('leather',belt,0,.672,0,1.465,.037,.784,.018);
      for(let s of sides)for(let f of sides){
        let x=s*.627,z=f*.297;
        for(let v of sides){
          let y=.572+v*.307;
          box('leather',edge,x,y,z,.225,.212,.207,.076);
          if(hi){
            box('metal',brass,s*.651,y+.021*v,z+f*.016,.187,.184,.185,.07,null,3);
            cyl('metal',brass,x-.088*s,y,z+f*.104,.011,.008,'z',9);
          }
        }
      }
      for(let s of sides){
        const x=s*.388;
        box('leather',edge,x,.577,0,.144,.842,.811,.057);
        box('leather',belt,x,.577,0,.109,.855,.823,.052);
        if(hi){
          for(let a of sides){
            for(let j=0;j<17;j++)box('rubber',0xb67945,x+a*.043,.251+.039*j,.412,.004,.022,.003,0);
            cyl('metal',brass,s*.732,.55,a*.11,.041,.025,'x');
          }
          hose('leather',belt,.03,[[s*.73,.55,-.11],[s*.794,.566,-.076],[s*.794,.566,.076],[s*.73,.55,.11]],10);
        }
        box('metal',brass,x,.663,.424,.162,.179,.035,.017);
        box('leather',edge,x,.662,.441,.127,.134,.024,.012);
        box('leather',belt,x,.585,.459,.094,.278,.024,.012);
        box('metal',brass,x,.683,.47,.151,.021,.031,.01);
        cyl('metal',brass,x,.633,.472,.012,.009,'z',10);
        box('leather',edge,x,.532,.477,.131,.034,.029,.009);
        box('metal',brass,s*.209,.979,0,.108,.057,.118,.021);
      }
      box('metal',brass,0,.658,.404,.158,.153,.041,.018);
      box('metal',0x93632b,0,.714,.426,.111,.036,.022,.009);
      cyl('metal',0x825127,0,.640,.427,.038,.019,'z',14);
      cyl('rubber',ink,0,.641,.439,.013,.005,'z',12);
      hose('leather',edge,.04,[[-.207,.987,0],[-.165,1.097,0],[0,1.11,0],[.165,1.097,0],[.207,.987,0]]);
      box('leather',belt,0,1.115,0,.302,.089,.089,.041);
      patch(2,-.153,.388,.388,.244,.149,.246);
      patch(4,.162,.455,.388,.205,.197,-.138);
      patch(3,.052,.306,.39,.207,.087,-.181);
      patch(1,-.172,.818,.394,.188,.114,.084);
      patch(0,.164,.818,.394,.158,.158,-.214);
    }
    function trekking() {
      const lime=id===7,body=lime?0xa0ce23:0x008f88,canvas=lime?0x638a1a:0x065a61;
      const pocket=lime?0xbee832:0x17b5a1,leather=0x9b512f,strap=0xd48744,roll=lime?0x6422b0:0xff8531;
      wheels(.301,.207,strap);
      box('rubber',0x1d2131,0,.205,0,.824,.127,.623,.059);
      box('fabric',canvas,0,.735,-.012,.937,1.182,.685,.239,null,4);
      box('fabric',body,0,.757,.067,.931,1.084,.623,.195,null,4);
      box('leather',leather,0,.3,.015,.879,.262,.683,.119);
      box('fabric',canvas,0,1.15,.085,.993,.403,.791,.176);
      box('fabric',pocket,0,1.103,.154,.959,.32,.719,.145);
      box('fabric',body,0,.585,.382,.674,.481,.344,.134);
      box('fabric',canvas,0,.688,.41,.727,.207,.314,.082);
      box('fabric',pocket,0,.723,.432,.696,.197,.315,.094);
      for(const s of sides) {
        const x=s*.239;
        box('fabric',canvas,s*.445,.61,.037,.296,.544,.453,.133);
        box('fabric',pocket,s*.464,.687,.044,.294,.173,.465,.082);
        box('leather',strap,s*.596,.62,.073,.029,.218,.057,.011);
        box('rubber',rubber,s*.613,.594,.073,.026,.071,.097,.013);
        box('leather',leather,x,1.071,.502,.091,.361,.046,.022);
        box('leather',strap,x,.968,.52,.073,.252,.04,.018);
        box('rubber',rubber,x,.983,.539,.118,.124,.037,.018);
        box('rubber',trim,x,.983,.56,.068,.071,.026,.013);
        box('leather',leather,x,.677,.579,.083,.319,.029,.013);
        box('leather',strap,x,.619,.587,.065,.238,.037,.017);
        box('metal',gold,x,.687,.608,.098,.089,.027,.013);
        box('leather',leather,x,.687,.627,.067,.052,.013,.006);
        if(hi){
          cyl('metal',gold,x,.536,.609,.011,.007,'z',8);
          hose('fabric',ink,.037,[[s*.27,1.174,-.304],[s*.317,1.02,-.42],[s*.33,.469,-.428],[s*.265,.328,-.286]],14);
          hose('fabric',ink,.016,[[s*.514,.766,.081],[s*.503,1.01,.051],[s*.431,1.296,.058]],12);
        }
      }
      // A rolled sleeping mat with visible winding on each end.
      cyl('fabric',roll,0,1.400,.035,.183,1.222,'x',32);
      for(let s of sides){
        let x=s*.308;
        cyl('leather',leather,x,1.4,.035,.192,.13,'x',28);
        cyl('leather',strap,x,1.4,.035,.196,.085,'x',28);
        box('rubber',ink,x,1.367,.236,.126,.089,.03,.013);
        box('rubber',trim,x,1.367,.252,.086,.044,.014,.007);
        cyl('fabric',lime?0x391856:0xa9421a,s*.615,1.4,.035,.164,.018,'x',32);
        if(hi){
          const turns=[];
          for(let i=0;i<65;i++){
            let a=i*.309,r=.012+.00225*i;
            turns.push([.629*s,1.4+Math.sin(a)*r,.035+Math.cos(a)*r]);
          }
          hose('fabric',roll,.019,turns,88,false,5);
        }
      }
      patch(8,0,1.109,.519,.232,.161);
      patch(4,-.049,.711,.593,.144,.129,.084);
      patch(2,.049,.54,.563,.218,.129,-.139);
      if(hi) {
        box('fabric',ink,0,.443,.536,.374,.028,.022,.007);
        box('metal',steel,.122,.404,.555,.027,.087,.016,.007,[0,0,-.226]);
      }
    }
    if(id===0||id===4||id===5)upright();
    else if(id===1||id===6)duffel();
    else if(id===2)vintage();
    else trekking();
    for(const [type,b] of batches) {
      let g=new T.BufferGeometry();
      for(const [a,n,size] of [['position','p',3],['normal','n',3],['color','c',3],['uv','uv',2]]){
        g.setAttribute(a,new T.Float32BufferAttribute(b[n],size));
      }
      g.setIndex(b.i);
      const mesh=new T.Mesh(g,paint(type));mesh.name='Bag · '+type;
      out.add(mesh);
    }
    return out;
  }
  let silk;
  function scarf(out) {
    if(!silk) {
      const map=texture(512,128,c=>{
        c.fillStyle='#007577';c.fillRect(0,0,512,128);
        function oval(x,y,a,w,h,col){
          c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fillStyle=col;c.fill();
        }
        for(let i=0;i<31;i++)for(const s of sides){
          let x=i*18,y=(57*i)%151,a=i*3.03;
          oval(x,y,a,41,12,s===1?'#085368':'#04b6a0');
          oval(x+5,y,a+.13,41,2,'#00afa7');
        }
        for(let i=0;i<8;i++){
          let x=i*71+8,y=10+i*67%117;
          for(let j=0;j<5;j++){
            const a=j*PI*.4+i;
            oval(x+26*Math.cos(a),y+26*Math.sin(a),a,29,18,'#ffb746');
            oval(x+22*Math.cos(a),y+22*Math.sin(a),a,25,14,i%3?'#ed3d19':'#fff2c0');
            oval(x+11*Math.cos(a),y+11*Math.sin(a),a,16,6,'#b11424');
          }
          oval(x,y,.4,8,7,'#ffc347');
        }
        c.fillStyle='#ff7924';c.fillRect(0,0,512,5);c.fillRect(0,123,512,5);
      });
      silk=new T.MeshStandardMaterial({map,roughness:.63,side:T.DoubleSide});
    }
    const cols=24,rows=5,cloth=new T.PlaneGeometry(1,1,cols,rows);
    const mesh=new T.Mesh(cloth,silk),pos=cloth.attributes.position;
    mesh.name='Hibiscus scarf';mesh.frustumCulled=false;out.add(mesh);
    out.userData.tick=(time,speed=0)=>{
      const wind=clamp(speed/15,0,1);
      for(let i=0;i<=cols;i++) {
        const t=i/cols,move=t*10-time*6,fold=Math.sin(move)*(.105+.15*wind);
        const x=.194+t*(.59+.16*wind);
        const y=1.719-t*t*(.75-.63*wind)+Math.sin(move)*(.04+.04*wind)*t;
        const z=.168+t*(.27+.28*wind)+t*fold*.31;
        for(let j=0;j<=rows;j++){
          const u=j/rows-.5;
          const w=u*(.048+.166*Math.sin(t*2));
          pos.setXYZ(j*(cols+1)+i,x-w*(.14+t*(1-wind)),y-w,z+Math.sin(u*6+move)*t*.021-w*fold*2.2);
        }
      }
      pos.needsUpdate=true;cloth.computeVertexNormals();
    };
    out.userData.tick(0,0);
  }

  // Abrasions accumulate at the bottom and exposed corners first. The three channels
  // store early smudges, exposed fibres and deeper scrapes in that order.
  let wearMap;
  function wearMask(c) {
    c.fillStyle='#000';c.fillRect(0,0,512,512);
    c.globalCompositeOperation='lighter';
    let seed=1265;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(const [x,y,a,r,early] of [
      [32,476,-.74,1,true],[483,446,.69,.78,true],[442,57,-.25,.88,true],
      [132,486,-.32,.73,false],[48,190,.57,.61,false],[504,268,-.78,.87,false],
      [195,315,.46,.61,false],[377,355,-.69,.86,false],[115,9,-.29,.61,false]
    ]){
      c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
      const base=early?'#f00':'#00f';
      for(let i=0;i<850;i++){
        const u=(rand()+rand()+rand()-1.5)*90,v=(rand()+rand()-1)*75;
        c.fillStyle=base;c.globalAlpha=rand()*.73;
        c.beginPath();c.ellipse(u,v,rand()*6+.35,.5+rand()*2,0,0,2*PI);c.fill();
      }
      for(let i=0;i<27;i++){
        const u=(rand()-.78)*119,v=(rand()-.5)*89,l=rand()*123+20,w=rand()*4.5+.9;
        c.globalAlpha=.42+rand()*.5;c.fillStyle=base;
        c.beginPath();c.moveTo(u,v);c.lineTo(u+l*.31,v-w);c.lineTo(u+l,v+rand()*4);
        c.lineTo(u+l*.23,v+w*.5);c.fill();
        if(i%3===0){
          c.globalAlpha=.33+rand()*.41;c.fillStyle='#0f0';
          c.beginPath();c.moveTo(u,v);c.lineTo(u+l*.38,v+w);
          c.lineTo(u+l*.88,v+2);c.lineTo(u+l*.22,v+w*.28);c.fill();
        }
      }
      c.restore();
    }
  }
  function weather(out,id) {
    if(!wearMap){
      wearMap=texture(512,512,wearMask);wearMap.encoding=T.LinearEncoding;
    }
    const dims=new T.Vector2([1.05,1.46,1.45,1.06,1.05][id],[1.32,.8,.8,1.13,1.32][id]);
    const wear={value:0};
    for(const mesh of out.children) {
      const material=mesh.material.clone();
      mesh.material=material;
      material.onBeforeCompile=shader=>{
        shader.uniforms.bagWear=wear;
        shader.uniforms.bagDims={value:dims};shader.uniforms.abrasion={value:wearMap};
        const common='uniform float bagWear; varying vec2 bagUV;\n';
        shader.vertexShader=common+'uniform vec2 bagDims;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          bagUV=(position.xy-vec2(0.0,0.18))/bagDims+vec2(0.5,0.0);
          float crush=smoothstep(0.1,1.0,bagWear);
          float pinch=smoothstep(0.75,0.98,bagUV.x)*smoothstep(0.4,1.0,bagUV.y);
          transformed.y-=0.09*crush*pinch;
          transformed.x-=0.035*crush*pinch;
          transformed.x+=0.038*crush*(1.0-smoothstep(0.0,0.22,bagUV.x))*
            (1.0-smoothstep(0.0,0.26,abs(bagUV.y-0.23)));
          transformed.x+=0.47*crush*max(0.0,position.y-1.763);
          bagUV.x+=(abs(position.z)-0.37)*sign(position.x)*0.38;
          bagUV.y+=max(0.0,0.3-abs(position.z))*0.28;
        `);
        shader.fragmentShader=common+'uniform sampler2D abrasion;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(bagWear>0.0){
            vec3 marks=texture2D(abrasion,bagUV).rgb;
            float edge=smoothstep(-0.03,0.02,bagUV.y)*(1.0-smoothstep(1.0,1.04,bagUV.y));
            float scuff=marks.r*min(1.0,bagWear*2.45)+marks.b*smoothstep(0.18,0.88,bagWear);
            diffuseColor.rgb*=1.0-clamp(scuff*edge,0.0,0.96);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.88,0.78,0.63),
              edge*marks.g*min(1.0,bagWear*1.43));
          }
        `);
      };
    }
    return wear;
  }

  window.makeBag=(id,detail=true)=>{
    const key=id+(detail?'hi':'lo');
    if(!presets.has(key))presets.set(key,workshop(id,detail));
    const bag=presets.get(key).clone();
    if(!detail)return bag;
    const wear=weather(bag,id);
    if(id===0)scarf(bag);
    const wave=bag.userData.tick;
    bag.userData.tick=(time,speed,integrity=100)=>{
      wear.value=clamp(1-integrity*.01,0,1);wave?.(time,speed);
    };
    return bag;
  };
})();
