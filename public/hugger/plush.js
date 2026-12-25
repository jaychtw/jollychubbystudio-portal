// Original plush characters. All joints use a 200-unit square with the origin at its center.
const Plush = (() => {
  'use strict';
  const sin=Math.sin,cos=Math.cos,pi=Math.PI,tau=2*pi;
  const ink='#75351f',bean='#482319',vanilla='#fff1d3';
  const fur={
    bear:['#ffe092','#f7a552','#be592e'],
    leaf:['#d9e676','#7ba23d','#415c2b'],
    frog:['#e0f595','#9fda6a','#539e61'],
    panda:['#ffbb63','#f57437','#aa362a'],
    robot:['#fff8cf','#ffc759','#e17532'],
    kitten:['#ffdf95','#ffa23b','#e16926'],
    puppy:['#fff0ba','#f7c069','#d4743e'],
    milk:['#fffef7','#fff2d7','#f3bc94'],
    cream:['#fffdf6','#fff4df','#facf9d'],
    cocoa:['#bc7653','#83432f','#502629'],
    mint:['#d2fbda','#79d7c4','#358ba0'],
    rose:['#ffc19a','#ff5f59','#ca2e31'],
    cloud:['#fff','#fff8ee','#c6d9f8'],
    steel:['#f1fbff','#a8bddd','#6578a0'],
  };
  let c;
  function set(ctx){c=ctx;c.lineJoin='round';c.lineCap='round';}
  function place(x,y,a=0,sx=1,sy=sx){ c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy); }
  function end(){ c.restore(); }
  function grad(stops,x,y,X,Y){
    const g=c.createLinearGradient(x,y,X,Y);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }
  function coat(type,y=-75,h=150){return grad(fur[type],-10,y,15,y+h);}
  function paint(fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke && w){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  }
  function oval(x,y,rx,ry,fill,stroke=null,w=3,a=0){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);paint(fill,stroke,w);
  }
  function box(x,y,w,h,r,fill,stroke,lw=3){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,stroke,lw);
  }
  const paths=new Map();
  function path(d,fill,stroke=null,w=3){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}
  }
  function line(d,col,w=2){path(d,null,col,w);}
  function pair(f){for(const i of [-1,1]){place(0,0,0,i,1);f(i);end();}}
  function star(x,y,r,fill='#ffe278',stroke='#b75c22'){
    c.beginPath();
    for(let j=0;j<10;j++){
      const a=pi*j/5,d=r*(j%2?.57:1);
      c.lineTo(x+d*sin(a),y-d*cos(a));
    }
    c.closePath();paint(fill,stroke,r*.17);
  }
  function heart(ctx,x,y,r,a=0,color='#fa6262'){
    set(ctx);place(x,y,a,r/20);
    path('M0 -10C-14 -30 -38 -5 0 20C38 -5 14 -30 0 -10',color,'#b53639',2.1);
    oval(-10,-9,4.5,2.5,'#fff7df',null,0,-.58);end();
  }
  function cheek(x,y,w,h){
    oval(x,y,w,h,'#ff877aaf');
    place(x,y,0,w/10,h/6);
    line('M-6 2L-3 -2 M-1 2L2 -2 M4 2L7 -2','#ed6352a8',1.25);end();
  }
  function eye(mood,t,look=0){
    const dy=mood==='watch'?-3:0;
    if(mood==='laugh')line('M-8 1Q0 -11 8 1',bean,4.3);
    else if(mood==='snug'||mood==='sleep'||sin(t*1.9)>.994)line('M-8 0Q0 8 8 0',bean,3.4);
    else{
      place(look,dy);
      const wide=mood==='oh'?1.18:1;
      oval(0,0,7.7*wide,9.8*wide,grad(['#321711','#54291c','#924021'],0,-9,0,10),bean,1.25);
      oval(-2,-4,3.2,3.3,'#fff');oval(2,5,1.6,1.5,'#ffca8b');end();
    }
  }
  function face(x,y,s,mood,t,nose=false,look=0){
    place(x,y,0,s);
    pair(i=>{
      cheek(42,13,11.7,7.7);place(28,0);eye(mood,t,i*look);end();
      if(mood==='oh')line('M23 -19Q28 -23 33 -20',bean,2.5);
    });
    if(nose){
      path('M-6 0Q-6 -5 0 -5Q7 -5 6 0Q1 7 -2 4Z',nose==='cat'?'#ed7764':bean);
      oval(-2,-2,1.8,1,'#fff1cfbd');line('M0 3L0 8',bean,1.9);
    }
    place(0,nose?9:7);
    if(mood==='oh')oval(0,7,5.3,6.3,'#853835',bean,2);
    else if(mood==='snug'||mood==='sleep')line(nose?'M-10 0Q-6 8 0 1Q6 8 10 0':'M-8 0Q0 10 8 0',bean,2.6);
    else{
      const laughing=mood==='laugh';place(0,0,0,laughing?1.15:1,laughing?1.17:1);
      path('M-13 0Q-6 3 0 -1Q6 3 13 0C13 28 -13 28 -13 0Z','#952f2a',bean,2.2);
      path('M-10 11Q0 3 10 11Q0 25 -10 11','#ff8381');end();
    }
    end();end();
  }
  function dumpling(t,mood){
    const rim='#895334',bun=soft(['#fffef3','#fff8df','#f3d8ac','#c8946f'],-4,-33,109);
    const dough='M-71 7C-73 -24 -42 -39 -29 -49Q-21 -66 -10 -60Q-1 -72 8 -60Q18 -63 26 -50C51 -34 72 -22 71 7C70 49 34 64 0 64C-32 64 -71 50 -71 7Z';
    path(dough,bun,rim,2.5);
    path('M-49 -25Q-21 -48 -20 -52Q-20 -37 -49 -25M-23 -30Q-6 -49 -8 -55Q-2 -39 -23 -30M3 -56Q14 -49 9 -35Q4 -38 3 -56M17 -52Q36 -42 36 -31Q23 -38 17 -52','#eac18c');
    line('M-50 -23Q-42 -24 -33 -32 M-18 -29Q-8 -35 -6 -43M1 -50L2 -39','#fffef8',3);
    pair(i=>{
      place(64,7,.12*sin(6*t+i));
      path('M0 -14Q8 -24 11 -15C27 -27 36 -12 18 3Q13 8 3 11',grad(['#fffbdf','#fff9e2','#e3c297'],7,-16,7,10),rim,2.2);
      end();blush(38,0,14);
      place(24,-10,0,.84);eye(mood,t);end();
    });
    if(mood==='snug'||mood==='sleep')line('M-10 1Q0 14 10 1',bean,3);
    else if(mood==='oh')oval(0,5,5,6,'#7f3522');
    else {
      path('M-12 -4Q0 -1 12 -4Q12 13 0 13Q-12 13 -12 -4Z','#893828',bean,1.9);
      path('M-9 7Q0 2 9 7Q0 17 -9 7','#f07a6a');
    }
  }
  function kitten(t,mood){
    place(33,21,.16*sin(4*t));
    const tail='M0 0C44 3 51 -32 44 -45';
    line(tail,ink,23);line(tail,'#ffaf4d',17);
    line('M41 -29L53 -31M32 -14L43 -10M17 -7L22 6','#cf5d23',4);end();
    oval(0,19,50,36,coat('kitten',-12,60),ink);
    path('M-91 28L0 51L92 28L0 85Z','#d69e6f',ink);
    path('M-97 25L2 8L96 26L7 53L0 84L-9 53Z',coat('cream',12,55),ink,3.3);
    path('M0 82L-21 32L1 22L19 33Z','#fffdf2',ink,2.5);
    line('M-6 50L0 73L5 49','#f4c58c',3);
    place(0,-23,.06*sin(t*2.9));
    const head=coat('kitten',-65,125);
    pair(()=>{
      path('M24 -43Q40 -64 58 -60Q69 -53 56 -9Z',head,ink,3.5);
      path('M35 -37Q45 -50 54 -51Q56 -43 50 -25Z','#ff8e83');
    });
    path('M-65 1C-65 -23 -36 -49 0 -49C36 -49 65 -23 65 1C67 64 -67 64 -65 1',head,ink,3.4);
    path('M-57 19C-48 -4 -20 4 -10 -12Q0 -30 11 -12C23 5 46 -4 57 19C47 53 -44 53 -57 19','#fff4dd');
    pair(()=>{
      path('M13 -46Q24 -48 29 -42L18 -26Q12 -20 13 -46M62 -8L45 -10L63 0M62 2L49 6L62 11','#d76320');
      line('M49 7L72 2M50 14L71 18','#853920',2.3);
    });
    path('M-7 -47Q0 -8 7 -47','#d76320');
    face(0,-.3,.89,mood,t,'cat');end();
    pair(()=>{oval(33,25,16,12,coat('milk',13,26),ink,3,-.2);line('M28 31L29 36M36 32L38 35','#b2764a',1.7);});
  }
  function cloud(t,mood){
    place(-7,12,.26*sin(2*t));
    pair(()=>{line('M22 18L31 55','#92535a',2);star(31,59,12);});end();
    path('M-62 -16C-58 -55 -29 -61 -14 -52C6 -84 56 -68 56 -26C92 -30 101 15 75 31Q66 51 40 45C33 67 -14 67 -26 47Q-51 59 -66 36C-101 33 -101 -12 -62 -16Z',coat('cloud',-40,107),'#745061',3.5);
    line('M-53 -23Q-46 -47 -25 -43M-9 -41Q6 -66 30 -53','#fff',6);
    pair(i=>{place(59,24,.14*sin(t*4+i));path('M-6 -1C-4 -21 29 -19 19 1Q14 10 4 11',coat('cloud',-6,23),'#82616e',2.4);end();});
    star(49,-34,14);face(0,-3,1,mood,t);
  }
  function puppy(t,mood){
    const f=coat('puppy',-85,140);
    place(0,0,0,.88,.88);
    place(28,43,.5*sin(t*12));line('M0 7Q20 -17 42 -1',ink,19);line('M0 7Q20 -17 42 -1','#f0a357',13);end();
    oval(0,46,47,38,f,ink);oval(0,50,30,30,vanilla);
    pair(i=>{
      oval(33,71,19,19,coat('puppy',52,42),ink);
      oval(33,75,9,8,'#ef8264');
      place(39,27,.36*sin(t*10+i));
      oval(14,0,23,15,coat('milk',-15,30),ink,3,-.4);end();
    });
    path('M-46 15Q0 25 46 15Q40 41 5 54Q-30 48 -46 15',coat('mint',16,40),ink);star(5,41,9);
    place(0,-17,.08*sin(t*7));oval(0,-4,68,56,f,ink,3.7);
    pair(i=>{
      place(49,-38,.33*sin(t*10+i));path('M-6 -5C27 -40 62 9 45 27Q27 45 10 17Z',coat('cocoa',-20,50),ink);end();
    });
    path('M-40 26Q-46 1 -17 -6Q-7 -9 -7 -58L8 -58Q5 -6 20 -5Q43 -3 40 23Q7 66 -40 26',vanilla);
    face(0,-4,1.1,mood,t,true);
    if(mood==='laugh'||mood==='happy')path('M-9 25Q-12 40 1 41Q12 40 10 24','#ff7971',ink,1.8);
    end();end();
  }
  // Embroidered heat shield, paired flaps, cloth tag and soft engine bells.
  function starship(t,mood){
    const steel=coat('steel',-80,158),edge='#423346';
    pair(()=>{
      place(19,46,.09*sin(t*4));
      path('M5 -27Q19 -27 30 -6L43 20Q46 38 30 33L7 26Z',steel,edge,3.3);
      path('M14 -21L34 25L9 20Z','#687795');
      c.setLineDash([2,4]);line('M22 -9L38 24L35 28L18 24','#fffbec',2);end();
      path('M22 -59Q29 -64 35 -54L50 -27Q56 -12 29 -21Z',steel,edge);
      path('M33 -47L44 -26L31 -29Z','#6e809d');
    });
    place(36,44,-.22);box(0,-6,17,12,2,vanilla,edge,1.6);heart(c,10,0,4);end();
    for(const x of [-19,0,19]){
      place(x,73);path('M-6 -5L-10 11Q-9 17 9 12L6 -5',coat('steel',0,24),edge,3);
      oval(0,12,7,3,'#ffae7d',edge,1.7);end();
    }
    const hull='M0 -90C24 -89 36 -47 36 -17L36 60Q36 79 0 78Q-36 79 -36 60L-36 -17C-36 -47 -24 -89 0 -90Z';
    path(hull,grad(['#8d9bb5','#eff9ff','#fffaf0','#abbdd3','#637797'],-37,0,43,0),edge,3.4);
    c.save();c.clip(paths.get(hull));
    path('M-33 -17Q6 -11 18 -23L9 -30Q29 -28 26 -80L46 -80L44 84L22 80L25 24Q8 11 -34 20Z','#38435d');
    box(-36,-24,72,52,19,'#354056');
    line('M-28 -42Q0 -37 31 -42M-36 38Q0 45 36 38M-35 60Q0 65 35 60','#627089ac',1.2);
    for(let j=0;j<4;j++)box(-19+j*10,-52,7,7,2,'#384661');
    c.setLineDash([2,3]);
    line('M-29 -10Q-30 -19 -15 -19H16Q30 -19 30 -8V6Q30 22 16 22H-16Q-31 22 -30 7Z','#c3d2e0',1.3);
    line('M-28 30V57Q-28 71 0 71Q27 71 27 57V29M-25 -32Q-24 -65 -3 -85','#596884',1.7);
    line('M31 32V58Q31 66 22 71M29 -31L18 -60','#fff',1.6);end();
    star(0,51,9,'#ffcd66','#86502e');
    pair(()=>{
      cheek(20,8,5.5,3.5);
      if(mood==='snug'||mood==='sleep')line('M8 -3Q13 3 18 -3','#fefbee',2.8);
      else if(mood==='laugh')line('M8 -2Q13 -9 18 -2','#fefbee',2.8);
      else{oval(13,-3,3.8,5.4,'#fff8d8');oval(14,-5,1.4,1.4,'#fff');}
    });
    if(mood==='oh')oval(0,8,3,3.5,'#ffcdbe');
    else if(mood==='laugh')path('M-6 5Q0 8 6 5Q0 24 -6 5','#ff958d','#fff',1.7);
    else line('M-5 6Q0 13 5 6','#ffecd2',2.3);
  }
  const tint = id=>id==='panda'?'cocoa':id;
  function pads(type){
    const color=type==='frog'?'#ffe889':type==='panda'?'#ffa68b':'#fc8e77';
    oval(0,3,9,8.5,color);
    oval(-10,-6,4.4,4.7,color); oval(0,-11,4.7,4.7,color);oval(10,-6,4.4,4.7,color);
  }
  function hugger(type,t,mood,hugging,look){
    const watching=mood==='watch';
    const base=tint(type),metal=type==='robot';
    if(type==='panda') {
      const tail='M20 52Q82 83 75 12';line(tail,ink,36);line(tail,'#f37830',30);
      line('M48 42L41 69M62 37L77 57M61 23L89 22','#943e2b',9);
    }
    oval(0,39,51,43,coat(base,5,83),ink);
    oval(0,50,31,26,vanilla);
    if(metal) heart(c,0,46,13);
    pair(i=>{
      place(40,64,.35+.12*cos(t*3+i));
      oval(0,0,24,23,coat(base,-28,51),ink);
      oval(0,2,18,18,metal?'#748692':vanilla);
      if(metal)star(0,1,9);else pads(type);end();
    });
    if(!metal) {
      const color=type==='panda'?'mint':type==='bear'?'leaf':'rose';
      place(27,20,.18*sin(t*4));
      path('M0 3Q18 -12 32 1T65 3Q58 35 32 25T0 5',coat(color,-5,38),ink,2.6);end();
      path('M-45 6Q-46 31 4 38Q19 41 41 12Z',coat(color,11,31),ink,2.5);
      oval(21,30,11,10,coat(color,20,19),ink,2);
    }
    place(0,watching?-25:-23,.045*sin(t*2)+.014*look);
    portrait(type,t,mood,look);
    end();if(hugging)return;
    pair(i=>{
      place(43,27,-.3+.15*sin(4*t+i));
      oval(13,4,24,17,coat(base,-21,45),ink);oval(28,-2,19,18,metal?'#91e8df':vanilla,ink);
      if(metal)heart(c,28,-2,10);else {place(28,-1,.9);pads(type);end();}end();
    });
  }
  function portrait(type,t,mood,look){
    const f=coat(type,-60,119),metal=type==='robot',watching=mood==='watch';
    if(type==='frog'){
      path('M-66 8Q-70 -11 -48 -30C-59 -80 -3 -78 0 -48C6 -78 56 -79 51 -28Q74 -9 68 14C60 64 -60 63 -66 8Z',f,ink,3.4);
      oval(0,23,54,21,'#f7ffca');
      pair(i=>{oval(28,-39,17,18,'#ffffe9');place(28,-39);eye(mood,t,i*look);end();cheek(44,3,12,8);});
      if(watching||mood==='laugh'||mood==='happy')path('M-26 1Q0 7 26 1Q0 53 -26 1','#ff7565',ink);
      else line('M-31 0Q0 24 31 0',bean,3);
      star(51,-50,12);
    } else if(metal){
      line('M0 -42L0 -60',ink,6);oval(0,-60,10,10,coat('rose',-70,19),ink);
      pair(()=>box(48,-23,21,43,9,coat('mint',-23,42),ink));
      box(-60,-47,120,90,30,f,ink,3.5);
      box(-51,-34,102,63,24,'#423042',ink);
      pair(i=>{
        if(mood==='snug')line('M14 -8Q20 1 28 -8','#97ffda',4);
        else if(mood==='laugh')line('M14 -7Q20 -18 28 -7','#97ffda',4);
        else box(16+i*look,watching?-20:-15,10,17,5,'#97ffda');
        oval(31,6,8,4,'#f68e81');
      });line('M-9 4Q0 19 9 4','#ffe29f',3.8);
      line('M-44 -33Q-39 -40 -26 -40','#ffffd8',3.4);
    } else {
      pair(()=>{
        if(type==='panda'){
          path('M24 -38Q58 -83 63 -58Q68 -41 54 -9Z','#fff0cc',ink);
          path('M37 -37Q58 -65 56 -50L50 -23Z','#8b4736');
        }else{
          oval(46,-38,25,24,coat('bear',-63,49),ink);
          oval(46,-38,14,14,'#ff9481','#a64d2c',2);
        }
      });
      path('M-66 4Q-63 -43 -16 -49Q-2 -67 -5 -52Q9 -63 9 -49Q56 -49 66 -1C80 69 -80 67 -66 4Z',f,ink,3.3);
      line('M-55 -16Q-44 -36 -22 -40','#ffe49b',3.4);
      if(type==='panda'){
        pair(()=>{
          path('M10 6Q34 -9 45 -27Q76 -4 56 25L32 37Z',vanilla);
          oval(24,-14,9,5,vanilla,null,0,.1);
          oval(27,10,11,16,'#9c472d',null,0,-.38);
        });
      }else pair(()=>line('M21 -16Q26 -20 32 -17',ink,2.7));
      oval(0,17,26,24,vanilla);
      face(0,watching?-2:1,.96,mood,t,true,look);
    }
  }
  const friends={dumpling,kitten,cloud,puppy,starship};
  function draw(ctx,id,x,y,size,angle=0,t=0,mood='happy',stretch=1,hugging=false,look=0,pose=null) {
    set(ctx);place(x,y,angle,size/200/Math.sqrt(stretch),size/200*stretch);
    if(pose)tower(id,t,mood,look,pose);
    else if(friends[id])friends[id](t,mood);else hugger(id,t,mood,hugging,look);
    end();
  }
  // The camera sits below the shoulders. The much closer belly continues
  // through the bottom edge, even at the deepest point of a catch.
  const pelts={
    bear:['#ffda85','#d88b48','#af5f32','#80412a'],
    panda:['#ffbd75','#eb6d37','#af422b','#7a3425'],
    frog:['#e7f79e','#a4d96a','#6baf5b','#397551'],
    robot:['#fff6c4','#ffc655','#ed9539','#ad532a']
  };
  const binding={bear:'#784127',panda:'#6f3226',frog:'#346849',robot:'#883f27'};
  function soft(stops,x,y,r){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }
  function blush(x,y,r){
    place(x,y,0,r/12,r/18);
    oval(0,0,16,16,soft(['#ff8a79eb','#ff837880','#ff876c00'],0,0,16));
    line('M-5 -1L-3 2 M-1 -1L1 2 M3 -1L5 2','#ffd8a883',1.1);end();
  }
  function scarf(type){
    const green=type==='bear',mint=type==='panda';
    const cloth=green?['#394925','#709234','#bbcb51','#638530']:
      mint?['#286961','#41aa9f','#a5eed2','#318682']:['#a63532','#e35443','#ffb37b','#cd4936'];
    const edge=green?'#484223':mint?'#245450':'#943b2e';
    path('M-59 -13Q-41 19 4 39Q39 19 60 -12Z','#53261952');
    path('M-59 -17Q-42 14 4 34Q41 14 59 -17Q8 -2 -59 -17',grad(cloth,0,-9,0,34),edge,2);
    path('M-51 -9Q1 18 50 -9Q14 16 4 16Q-15 14 -51 -9',cloth[0]+'90');
    line('M-26 11Q-3 23 4 23Q18 19 30 10',cloth[2]+'bd',2.4);
  }
  function tower(type,t,mood,look,p){
    const {dx,dy,lean,depth,squash}=p;
    const metal=type==='robot',red=type==='panda',frog=type==='frog';
    const edge=binding[type],colors=pelts[type];
    const base=red?fur.cocoa:colors;
    // Keep the base planted. Only the top follows the head and shoulders.
    const foot=Math.max(150,depth+30);
    c.beginPath();c.moveTo(dx-54,dy-12);
    c.bezierCurveTo(dx-81,dy+25,-101,87,-105,foot);
    c.lineTo(105,foot);c.bezierCurveTo(101,87,dx+81,dy+25,dx+54,dy-12);
    c.quadraticCurveTo(dx,dy-51,dx-54,dy-12);
    paint(soft(red?base:[colors[1],colors[1],colors[2],colors[3]],dx*.6,dy+68,118),edge,2.3);
    place(dx*.5,dy);
    if(metal){
      box(-68,11,136,foot+30,38,coat('steel',0,152),edge,2.5);
      box(-58,21,116,foot+8,30,coat('mint',12,131),edge,2);
      heart(c,0,53,18);
      pair(()=>oval(43,37,4,4,'#ffffc4',edge,1.7));
    }else{
      c.beginPath();c.moveTo(-68,foot+40);
      c.bezierCurveTo(-77,29,-37,9,0,9);
      c.bezierCurveTo(37,9,77,29,68,foot+40);
      paint(soft(frog?['#fffde1','#e5f5ac','#93cf6a']:['#ffe6a9','#efbb75','#bc7647'],0,65,96));
      pair(()=>line('M33 24Q49 34 55 53','#ffebbb48',2.2));
    }
    end();
    place(dx,dy,lean,1+squash*.5,1-squash);
    if(!metal)scarf(type);
    if(frog||metal){
      place(0,metal?-47:-46,0,1,metal?.91:.89);
      portrait(type,t,mood,look);end();
    }else{
      place(0,-48,.012*look);
      pair(()=>{
        if(red){
          path('M23 -29Q60 -76 61 -48Q64 -27 52 -10Z',coat('cream',-58,36),edge,2);
          path('M34 -32Q56 -57 54 -42L49 -18Z','#893c2d');
        }else{
          oval(44,-22,16.6,17,grad(colors,45,-39,45,-5),edge,1.7);
          oval(44,-22,9.1,10,grad(['#92442a','#f6ae70'],45,-31,45,-12),edge,1.3);
          line('M37 -35Q45 -40 53 -33','#ffe8aa9c',2);
        }
      });
      const head='M-60 4Q-68 8 -59 -2C-45 -33 -26 -37 -8 -39Q-1 -41 3 -46Q6 -47 4 -42Q21 -47 12 -40C33 -37 47 -26 59 -2Q68 8 60 4C76 39 21 47 0 47C-21 47 -76 39 -60 4Z';
      path(head,soft([colors[0],colors[1],colors[2],colors[3]],-7,-33,83),edge,1.9);
      line('M-51 -13Q-37 -34 -14 -36 M17 -36Q38 -32 48 -16','#fff0b875',2);
      if(red)pair(()=>{
        path('M12 3Q34 -5 43 -24Q64 -6 57 17L31 34Z',vanilla);
        oval(27,-7,13,14,'#873c2d',null,0,-.3);
        oval(25,-23,8,4,vanilla,null,0,.22);
      });
      place(look*.85,-4);
      oval(0,13,28,25,'#75381e35');
      oval(0,11,26.7,23.6,grad(['#ffe0a1','#edb57a','#d18c59'],0,-12,2,35),'#97522a86',1);
      pair(i=>{
        blush(40,4,14);
        if(!red)line('M21 -21Q26 -22 30 -18','#834328',2.5);
        place(26,-8);
        if(mood==='watch'||mood==='oh'){
          if(mood==='watch'&&sin(t*2.3)>.985)line('M-5 0Q0 4 5 0',bean,3);
          else {place(i*look*.6,-1,0,.7);eye('oh',0);end();}
        }else line(mood==='snug'?'M-6 -2Q0 5 12 -4':'M-6 1Q0 -7 11 2',red?'#fff4ce':bean,3);
        end();
      });
      path('M-9 -7C-9 -13 9 -13 9 -7Q8 -2 0 -1Q-8 -2 -9 -7Z',grad(['#795036','#371a15'],0,-12,0,-1),bean,1.1);
      oval(-2,-9,4.4,1.2,'#fff1bfcb');
      line('M0 -1L0 5',bean,1.6);
      if(mood==='oh')oval(0,11,4.5,5.5,'#712e22',bean,1.7);
      else if(mood==='snug')line('M-14 6Q-9 14 0 5Q9 14 14 6',bean,2.1);
      else{
        path('M-16 6Q-9 10 0 5Q9 10 16 6C11 28 -11 28 -16 6Z','#6c2821',bean,1.6);
        path('M-10 17Q0 11 10 17Q0 26 -10 17Z','#ee8370','#592420',.9);
        line('M-16 6L-19 4 M16 6L19 4',bean,1.8);
      }
      end();end();
    }
    end();
  }
  // A foreshortened upper arm and a round forearm meet in one soft
  // contour. The elbow swings out as the two wrists fold back in.
  function reach(ctx,type,x,y,size,angle,side,pose,part='all'){
    set(ctx);place(x,y,angle,side*size/200,size/200);
    const {sx,sy,wx,wy,ex,ey,turn,roll}=pose;
    const metal=type==='robot',frog=type==='frog',red=type==='panda';
    const colors=red?['#e49761','#a85836','#773725','#472022']:pelts[type];
    const edge=binding[type],r=(frog?24:metal?26:30)-roll*3;
    if(part==='sleeve'){
      const a=Math.atan2(wy-sy,wx-sx),nx=-sin(a),ny=cos(a);
      const mx=(sx+2*ex+wx)/4,my=(sy+2*ey+wy)/4;
      function limb(col,w){
        c.beginPath();c.moveTo(sx,sy);
        c.quadraticCurveTo(ex,ey,wx,wy);
        c.lineWidth=w;c.strokeStyle=col;c.stroke();
      }
      limb(edge,r*2+4);
      limb(grad(colors,mx-nx*r,my-ny*r,mx+nx*r,my+ny*r),2*r);
      if(metal){
        place(mx,my,a);
        box(-17,-28,34,56,10,coat('steel',-27,59),edge,2);
        box(-7,-28,14,56,4,coat('mint',-28,55),edge,1.5);end();
      }else if(!frog&&roll<.25){
        place(mx,my,a);
        path('M-23 -30Q-10 -32 0 -34L-4 -31L11 -31Q14 -31 22 -30L11 -26Z',colors[0]);
        line('M-23 -30Q-10 -32 0 -34L-4 -31L11 -31Q14 -31 22 -30',edge,1.6);
        line('M7 -24L25 -22 M-19 -24L-11 -26','#fff1b755',1.7);
        end();
      }
      end();return;
    }
    place(wx,wy,turn,1-roll*.19,1-roll*.15);
    const skin=grad([colors[0],colors[1],colors[1],colors[2],colors[3]],-39,-18,40,14);
    if(metal){
      box(-34,-36,68,71,23,skin,edge,2);
      box(-27,-30,54,56,19,coat('mint',-30,60),edge,2);
      if(roll<.6)heart(c,0,-3,16);else oval(0,0,15,15,coat('steel',-16,32),edge,1.5);
    }else{
      const paw=frog?'M-24 21C-33 12 -32 3 -33 -8Q-49 -27 -32 -31Q-21 -35 -16 -18Q-11 -10 -11 -29C-11 -49 13 -50 13 -29L12 -18Q14 -13 19 -22C30 -43 50 -19 34 -9Q31 15 24 22':
        'M-30 20C-43 9 -51 -13 -40 -18Q-32 -22 -27 -12L-27 -21C-30 -39 -13 -44 -6 -33C0 -49 21 -45 22 -28C42 -33 45 -11 37 -3Q36 12 30 22';
      if(roll<.84){
        path(paw,skin,edge,1.9);
        // Blend the wrist without a transverse seam.
        const taper=grad(['#ffffff00',colors[1]+'00',colors[1]+'a9',colors[1]+'00'],0,0,0,31);
        oval(0,16,24,15,taper);
        if(!frog)line('M-23 -28Q-20 -36 -13 -34 M1 -37Q11 -44 18 -33','#ffe7b885',2);
        c.save();c.globalAlpha=1-Math.min(1,roll*1.6);
        const pad=frog?['#fff7af','#ffd35b','#e29530']:red?['#ffa98d','#eb7c78','#994843']:['#b46b3d','#8a452b','#703620'];
        function toe(x,y,rx,ry,a){
          oval(x,y,rx,ry,grad(pad,x,y-ry,x+2,y+ry),pad[2],1,a);
        }
        toe(-1,3,15.5,14,-.32);
        toe(frog?-31:-16,frog?-20:-23,6,7,-.24);
        toe(frog?0:7,frog?-31:-28,7,8,.12);
        toe(frog?30:27,frog?-19:-16,6.4,7.2,.48);
        c.restore();
      }
      if(roll>.55){
        c.save();c.globalAlpha=Math.min(1,(roll-.55)/.28);
        path('M-26 23C-50 -12 -30 -40 -14 -32Q-3 -42 11 -34Q40 -34 33 9L26 23',skin,edge,2);
        line('M-14 -32L-15 -23M11 -34L10 -26',edge,1.7);
        line('M-26 -20Q-22 -26 -20 -25 M-3 -33L3 -33','#ffe1af8a',2.6);
        c.restore();
      }
    }
    end();end();
  }
  function embrace(ctx,type,x,y,size,t,ship){
    set(ctx);place(x,y,0,size/200);
    const base=tint(type),coatColor=coat(base,12,55);
    // One arm wraps around the back, the other tucks under the chin.
    place(0,0,.03*sin(4*t));
    path('M-54 9C-87 26 -39 70 5 63Q36 56 15 36C-7 22 -29 38 -39 15',coatColor,ink,2.5);
    line('M8 38Q16 41 14 45M6 44Q15 48 12 51',ink,1.35);
    line('M-47 23Q-42 31 -29 34','#fff3c976',3.5);end();
    place(ship?-17:0,0,-.03*sin(t*4));
    path('M68 22C93 28 75 66 51 62Q37 60 42 45Q45 38 55 35Q60 29 68 22',coatColor,ink,2.5);
    line('M42 45Q47 40 52 41M42 51Q47 45 51 47',ink,1.35);end();
    end();
  }
  return {draw,reach,heart,embrace};
})();
