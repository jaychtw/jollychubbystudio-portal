// The storybook inset has an independent profile drawing, but shares the
// approach's one-dimensional altitude, so a flip never shifts the timing cue.
const Profile = (() => {
  'use strict';
  const ink='#6e3926', bean='#4c291e', milk='#fff6df', paths=new Map();
  function bounds(w,h,state){
    const tall=w<=h;
    const width=tall?Math.min(w*.295,h*.20):Math.min(w*.225,h*.37);
    const right=Math.max(state.right||0,w*(tall?.024:.026));
    const x=w-width-right, y=tall?Math.max((state.safe||0)+Math.max(58,Math.min(76,w*.064+12)),h*.092):
      h-width*224/240-Math.max(state.bottom||0,.04*h);
    return {x,y,width,height:width*224/240};
  }
  function draw(c,w,h,state,f,zone){
    if(!w||!h)return;
    const {x,y,width}=bounds(w,h,state);
    c.save();
    c.translate(x,y);c.scale(width/240,width/240);
    c.lineJoin='round';c.lineCap='round';
    function skyRamp(y1,y2,...colors){
      const g=c.createLinearGradient(0,y1,0,y2);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    function path(d,fill,edge=ink,lw=2.5){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      const p=paths.get(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(edge){c.lineWidth=lw;c.strokeStyle=edge;c.stroke(p);}
    }
    function line(d,col=ink,lw=2.5){path(d,null,col,lw);}
    function oval(X,Y,rx,ry,fill,edge,lw=2.4,r=0){
      c.beginPath();c.ellipse(X,Y,rx,ry,r,0,2*Math.PI);
      c.fillStyle=fill;c.fill();
      if(edge){c.lineWidth=lw;c.strokeStyle=edge;c.stroke();}
    }
    function frame(pad,radius){
      c.beginPath();c.roundRect(pad,pad,240-2*pad,224-2*pad,radius);
    }
    function eye(X,Y){
      oval(X,Y,2.9,3.7,bean);
      oval(X-.5,Y-1,1.1,1.2,'#fffef0');
    }
    c.save();c.shadowColor='#5e392d70';c.shadowBlur=width*.047;c.shadowOffsetY=width*.022;
    frame(1,20);c.fillStyle='#fff9e4';c.fill();c.restore();
    frame(1,20);c.strokeStyle='#93543171';c.lineWidth=1.5;c.stroke();
    frame(7,15);c.clip();
    const night=state.sky==='twilight',dusk=state.sky==='sunset';
    c.fillStyle=skyRamp(0,218,...(night?['#5c6ab3','#b8a8ee','#ffe4d8']:
      dusk?['#ed99a7','#ffd2ab','#fff2d0']:['#77b8e2','#b2dff8','#ecfcfa']));
    c.fillRect(0,0,240,224);
    const clouds=skyRamp(36,75,'#fffef8ea','#fff8e28c');
    path('M0 43Q20 26 33 53Q48 46 58 59Q70 56 75 68L0 69Z',clouds,null);
    path('M254 58Q232 38 218 61Q197 58 193 77L254 78Z',clouds,null);
    path('M245 146Q225 136 215 151Q202 142 190 158Q173 156 166 170H241Z','#fffdf2ac',null);
    path('M-4 145Q14 134 22 150Q41 148 48 163H-4Z','#fffdf299',null);
    path('M0 192Q70 176 134 198T256 191V230H0Z','#bddbb0',null);
    path('M0 193Q83 173 168 220H0Z',skyRamp(185,222,'#d7e991','#80b365'),'#759959',2);
    line('M17 195L14 189M17 195L21 185M17 195L25 191M120 206L124 197M120 206L116 201M120 206L129 201M32 208L36 201M33 207L28 203','#6d9b4d',2.5);
    for(const [X,Y] of [[102,199],[111,205],[23,204],[49,211]]){
      for(let i=0;i<5;i++)oval(X+Math.cos(i*1.257)*2.4,Y+Math.sin(i*1.257)*2.4,1.8,1.8,'#fffadb');
      oval(X,Y,1.9,1.9,'#ffc04d');
    }

    const band=117,span=85,half=.10*span;
    const tint=zone?'#ffaf56':'#ffdb78';
    c.fillStyle=skyRamp(band-22,band+22,tint+'00',tint+'ee',tint,tint+'ee',tint+'00');
    c.fillRect(0,band-22,240,44);
    c.save();
    c.strokeStyle=zone?'#fffce6':'#fffbe4c0';c.lineWidth=zone?2.5:1.7;
    c.setLineDash([4,5]);
    for(const Y of [band-half,band+half]){
      c.beginPath();c.moveTo(0,Y);c.lineTo(240,Y);c.stroke();
    }
    c.restore();

    // Show the path ahead. Leave the final few pixels clear of the toy.
    const altitude=Math.max(0,f.z),toX=a=>115+32*a+40*a*a;
    if(altitude>.40){
      c.save();
      c.setLineDash([4,7]);c.lineWidth=2.9;c.strokeStyle='#644d42c4';
      c.beginPath();c.moveTo(toX(.218),band-span*.218);
      for(let z=.228;z<altitude-.16;z+=.018)c.lineTo(toX(z),band-span*z);
      c.stroke();c.restore();
      line('M121 90L122 99L132 96','#6a5144',3.2);
    }

    const id=state.hug;
    const bear=id==='bear',frog=id==='frog',robot=id==='robot',panda=id==='panda';
    const ochre=skyRamp(100,186,'#fcdc91','#d28a4f','#b86139');
    const fur=robot?skyRamp(85,179,'#ffed9a','#ffbc58','#ef8645'):
      frog?skyRamp(86,185,'#d5ee83','#98d96a','#6aba69'):
      panda?skyRamp(90,142,'#ffbc69','#e86735'):ochre;
    const limb=panda?'#87412e':fur;
    const scarf=bear?'#799f42':frog?'#e85f40':'#48bbaa';
    const stretch=state.open||0;
    oval(69,193,31,5,'#55432758');
    // Tail, back paw, far foot and belly in profile.
    if(panda){
      line('M52 158Q22 177 21 146',ink,19);
      line('M52 158Q22 177 21 146','#fb893f',14);
      line('M30 155L20 161M38 156L37 169','#99452d',5);
    }
    if(bear)oval(40,166,7,8,ochre,ink);
    c.save();c.translate(76,145);c.rotate(-.12*stretch);
    path('M-2 -5L13 -18Q23 -24 25 -15Q27 -7 8 6Z',limb);c.restore();
    path('M62 166L65 188Q66 194 84 192Q90 188 81 182L82 163Z',limb);
    path('M52 135C44 147 37 166 47 178L48 189Q48 196 66 194Q72 192 65 185Q95 184 85 154L76 132Z',limb);
    path('M77 146Q97 176 69 181Q60 160 77 146Z',robot?'#8fd8c8':milk,null);
    if(robot){
      line('M54 118L41 94',ink,4);oval(40,91,5,5,'#ff7a70',ink);
    }else{
      path('M76 139L85 144L82 155Q63 152 51 143L34 148L40 137L33 131L52 134Z',scarf,ink,2);
    }
    // Upturned head, nose and ears.
    c.save();c.translate(67,121);c.rotate(-.43);
    if(robot){
      path('M-14 -23H16Q28 -23 28 -9V10Q28 22 15 22H-14Q-26 22 -26 10V-10Q-26 -23 -14 -23Z',fur);
      path('M12 -16H27V14H13Q6 14 6 5V-6Q6 -14 12 -16Z','#423042',ink,1.8);
      oval(20,-4,3,6,'#9affdf');
      line('M19 7Q23 9 25 6','#ffe19f',2.2);
      oval(-17,1,9,12,'#77cfb8',ink);
    }else if(frog){
      oval(1,4,27,19,fur,ink);
      oval(13,-10,12,13,fur,ink);
      oval(14,-11,8,9,milk);
      eye(17,-12);oval(1,4,6,3,'#fb9582');
      line('M12 6Q21 12 28 3',bean,2.6);
    }else{
      if(bear)oval(-15,-19,9,9,fur,ink);
      else path('M-19 -8L-21 -28Q-19 -35 -2 -21Z',milk);
      oval(-1,0,25,23,fur,ink);
      if(panda){
        path('M-15 12Q2 -10 10 -15Q23 -4 18 16Q0 28 -15 12',milk,null);
        path('M-19 -10L-22 -27Q-20 -33 -7 -18Z',milk,ink);
        oval(11,-4,6,9,'#994c32');
      }else{
        oval(-17,-14,9,10,fur,ink);oval(-17,-14,5,5,'#ed9971');
      }
      oval(21,5,10,10,milk,ink,2);
      oval(28,1,4,3,bean);
      eye(12,-6);oval(3,5,6,4,'#f3876f');
      line('M17 5Q21 11 25 7',bean,2.1);
    }
    c.restore();
    const py=band-span*f.z;
    const px=toX(altitude)+6*Math.max(0,-f.z)+12*(f.x||0);
    c.save();c.translate(px,py);
    if(!state.low)c.rotate(Math.sin(f.angle||0)*.19);
    const cream=skyRamp(-19,19,'#fffef5','#ffdeaa');
    const fire=skyRamp(-17,15,'#ffdd84','#f38733');
    switch(state.friend){
      case 'starship':
        path('M-8 1L-16 19L-7 17H7L16 19L8 1L12 -7L3 -16Z','#8294ae','#413848');
        path('M0 -22Q12 -12 9 17L4 21H-4L-9 17Q-13 -12 0 -22Z','#d8e5ee','#413848');
        line('M-9 -2L5 -2','#35445b',10);
        oval(-5,-3,1.9,2.6,milk);oval(0,10,3,3,'#f1b449');
        line('M-8 17L7 17','#435370',4);
        if(f.cue>.25){oval(-3,24,4,4,'#fffdf1');oval(4,28,5,4,'#fffbe9');}
        break;
      case 'kitten':
        line('M8 8Q22 12 19 -5',ink,8);line('M8 8Q22 12 19 -5','#ffae52',4);
        path('M-16 -3L-17 -16L-9 -13Q-5 -15 2 -12L9 -17L9 -5Q15 10 -4 10Q-21 10 -16 -3Z',fire);
        oval(-11,1,6,5,milk);eye(-9,-5);oval(-16,0,2,2,bean);
        path('M-24 9L20 4L10 17L-5 15Z',milk,ink,2);
        path('M-24 9L2 12L17 5','#ffcc97',ink,1.7);
        break;
      case 'puppy':
        line('M8 5Q23 7 18 -2',ink,7);line('M8 5Q23 7 18 -2','#ffcd75',3);
        oval(5,6,11,10,fire,ink);oval(-6,-5,13,12,cream,ink);
        oval(5,-6,7,11,'#8d482f',ink);
        eye(-10,-7);oval(-19,-4,3.3,2.7,bean);
        line('M-6 6L-14 11',ink,8);line('M-6 6L-14 11',milk,4);break;
      case 'cloud':
        path('M-21 1Q-25 -9 -12 -10Q-6 -22 5 -12Q14 -15 17 -5Q28 -1 18 9Q11 14 5 10Q-5 20 -12 11Q-20 12 -21 1Z','#fffcf6');
        eye(-12,-2);oval(-4,3,4,2.8,'#ff9783');
        path('M7 -12L10 -18L13 -12L19 -11L14 -7L16 0L10 -3L4 0L5 -7L1 -11Z','#ffcf54','#aa5627',1.5);
        break;
      default:
        path('M-19 3C-19 -7 -6 -10 -4 -16Q-2 -21 1 -16Q6 -19 8 -11C26 1 19 16 0 16Q-18 15 -19 3Z',cream);
        line('M-2 -13L-6 -7M3 -13L7 -7','#da9862',2);
        eye(-11,-1);oval(-3,4,4,2.7,'#ff9b80');
        path('M5 5Q2 10 11 10Q16 10 15 6',cream,ink,2);
    }
    c.restore();
    // Front arm overlaps the bottom of the toy when it reaches the hugger.
    c.save();c.translate(63,151);c.rotate(-stretch*.125);
    path('M-5 4C-10 -3 -1 -8 6 -9Q19 -11 31 -24C40 -34 51 -25 43 -16Q28 4 7 7Q-2 8 -5 4Z',limb);
    if(robot)line('M24 -18L32 -5','#65bda9',5);
    else line('M3 -3Q14 -4 20 -9','#fff2bc75',3.4);
    c.restore();

    const compact=width<165&&!state.lang;
    c.font=state.lang?'700 23px "PingFang TC", "Microsoft JhengHei", "IBM Plex Sans TC", system-ui, sans-serif':
      compact?'700 24px Fredoka, sans-serif':'700 20px Fredoka, sans-serif';
    c.textBaseline='middle';c.textAlign='center';
    c.lineWidth=4;c.strokeStyle='#fff7ca';c.fillStyle='#7b411b';
    function label(text,Y){
      c.strokeText(text,184,Y,86);c.fillText(text,184,Y,86);
    }
    if(compact){label('HUG',band-9);label('ZONE',band+12);}
    else label(state.lang?'擁抱區':'HUG ZONE',band+1);
    if(zone){
      path('M20 111C10 101 2 114 20 126C38 114 30 101 20 111Z','#ff7352','#a64628',1.6);
      if(!compact)line('M142 132L224 132','#fff9cb',2.5);
    }
    c.restore();
  }
  return {draw,bounds};
})();

