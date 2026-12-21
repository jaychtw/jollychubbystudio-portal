/*
 * Taiwan Brawl • World-space animation
 *
 * The frame of the simulation controls the choreography of a connected super.
 * Hit sparks use a separate age, so they bloom during hitstop but stop on pause.
 * All repeated marks have stable seeds. Redrawing the scene never consumes RNG.
 */
(function (root) {
'use strict';

const {sin,cos,PI}=Math, TAU=2*PI, floor=795, paper='#fffade', white='#ffffff', ink='#0c1224';
// Each combination is accent, shadow, secondary.
const hues=[
  ['#36f6f1','#004fad','#ff7a1b'], ['#ffc34b','#ce2445','#ff7cac'],
  ['#ffda42','#915120','#61d6ff'], ['#ff5121','#a51123','#ffdb33'],
  ['#57ffe1','#007876','#ff6034'], ['#ff87b9','#7d2857','#fdd35c'],
  ['#f14fff','#7519d7','#00f6ff'], ['#61d4ff','#1554da','#6cffb9']
];
const normal=['#ffb62e','#bf2516','#ffef6f'], block=['#71eeff','#255be9','#bdffff'];
const wheel=['#ff2966','#ff9122','#ffed33','#37ff95','#22ebff','#a370ff','#ff47f1'];
const clamp=v=>Math.max(0,Math.min(1,v)), range=(v,start,end)=>clamp((v-start)/(end-start));
const ease=q=>1-(1-clamp(q))**3, mix=(a,b,t)=>a+(b-a)*t;
const ramp=(t,a,b,c,d)=>range(t,a,b)*(1-range(t,c,d));
const seeds=Array.from({length:256},(_,i)=>Math.abs(sin(i*41.653+93.27)*3983.3)%1);
const rand=i=>seeds[i&255];
const reduced=()=>typeof G!=='undefined'&&G.reduced;

function drawPath(c,fill,stroke,w=1) {
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function path(c,p,fill,stroke,w) {
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();drawPath(c,fill,stroke,w);
}
function line(c,x,y,x2,y2,w,col) {
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);drawPath(c,null,col,w);
}
function rect(c,x,y,w,h,col,border,weight=1) {
  c.fillStyle=col;c.fillRect(x,y,w,h);
  if(border){c.strokeStyle=border;c.lineWidth=weight;c.strokeRect(x,y,w,h)}
}
function oval(c,x,y,rx,ry,col,border,weight) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);drawPath(c,col,border,weight);
}
function fade(c,x,y,w,h,col) {
  if(w<=0||h<=0)return;
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(.5,col+'66');g.addColorStop(1,col+'00');
  rect(c,-1,-1,2,2,g);c.restore();
}
function caption(c,msg,x,y,size,color,width,flip=1) {
  c.save();c.translate(x,y);c.scale(flip,1);c.textBaseline='middle';c.textAlign='center';
  c.font='700 '+size+'px Display, "PingFang TC", "Microsoft JhengHei", sans-serif';
  c.fillStyle=color;c.fillText(msg,0,0,width);c.restore();
}
// Draw a trimmed prop with its centre at (x,y), fitting the longer dimension.
function item(c,n,x,y,size,angle=0,flip=1,filter='') {
  const r=typeof ATLAS!=='undefined'&&ATLAS.props?.[n];
  if(!r||!art.props||size<=0)return;
  const s=size/Math.max(r[2],r[3]),w=r[2]*s,h=r[3]*s;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(flip,1);
  if(filter)c.filter=filter;
  c.drawImage(art.props,...r,-w/2,-h/2,w,h);c.restore();
}
function glint(c,x,y,w,h,col=white) {
  path(c,[x-w,y,x-w*.08,y-h*.12,x,y-h,x+w*.08,y-h*.12,x+w,y,x+w*.08,y+h*.12,x,y+h,x-w*.08,y+h*.12],col);
}
// Swept ink stroke. Inner glint and rough trailing edge share the same curve.
function scythe(c,x,y,len,bow,wide,angle,col) {
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(-len*.28,bow+wide,-len,bow*.25);
  c.quadraticCurveTo(-len*.53,bow,-len*.4,bow*.57);
  c.lineTo(-len*.69,bow*.37-wide*.25);
  c.quadraticCurveTo(-len*.24,bow-wide,0,0);
  drawPath(c,col);c.restore();
}
function rays(c,x,y,scale,col) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(let j=0;j<7;j++){
    c.rotate(TAU/7);path(c,[0,-10,93+82*rand(j),3,0,18],col);
  }
  c.restore();
}

// Counter and impact marks stay legible even against the market's lit signs.
function strike(c,e,t) {
  const parry=e.type==='parry',guard=e.type==='block'||e.type==='clash'||e.armor;
  const h=guard?block:e.type==='backfire'?hues[7]:e.heavy||e.super||parry?hues[e.id]:normal;
  const u=ease(t),a=1-t,core=1-range(t,.08,.45),heavy=e.heavy||parry||e.super;
  let size=(e.super&&e.last?1.45:parry?1.22:heavy?1:.75)*(e.last===false?.76:1);
  if(reduced())size*=.74;
  c.scale(size,size);c.globalAlpha*=1-t*t;
  if(guard||parry) {
    c.save();c.scale(.62,1);c.rotate(.19+u*.5);
    const r=45+103*u;
    for(let i=0;i<3;i++) {
      const f=r*(1-i*.16);
      c.beginPath();c.arc(0,0,f,.16*i,.16*i+TAU-.13*(i+1));
      drawPath(c,i?null:h[0]+'38',i===1?white:h[0],(i+1)*2.7*a);
    }
    c.restore();
    if(parry&&e.id===6)for(let i=0;i<7;i++){
      c.rotate(TAU/7);glint(c,103*u,0,212*a,13*a,wheel[i]);
    }
    if(parry&&e.id===4) {
      c.save();c.translate(0,-142-u*100);c.rotate(-.14);c.scale(e.dir||1,1);
      rect(c,-119,-23,238,46,'#004951','#aaffee',4);
      caption(c,'♪  DING-DONG',0,1,30,white,214);c.restore();
    }
  }
  if(core) {
    c.save();c.globalAlpha*=core;
    fade(c,0,0,221,156,h[0]);c.rotate(rand(e.seed)*1.91);
    rays(c,0,0,core,h[1]);c.rotate(.06);rays(c,0,0,core*.97,h[0]);
    rays(c,0,0,core*.71,paper);glint(c,0,0,212*core,105*core);c.restore();
  }
  if(reduced())return;
  const count=heavy?21:12;
  for(let i=0;i<count;i++) {
    const k=e.seed+i*7,ang=(i+.75*rand(k))*TAU/count;
    const dx=cos(ang),dy=sin(ang),d=25+u*(63+rand(k+1)*216);
    const x=dx*d+45*t, y=dy*d*.76+98*t*t;
    const w=(2+rand(k+3)*5)*a,l=(23+rand(k+2)*92)*a;
    const col=[h[0],paper,h[2]][i%3];
    if(i%5===0)glint(c,x,y,w*2,w*4,col);
    else path(c,[x,y,x-dx*5+dy*w,y-dy*5-dx*w,x-dx*l,y-dy*l,x-dx*12-dy*w,y-dy*12+dx*w],col);
  }
}
function splash(c,t,col,width=1) {
  c.save();c.scale(width,1);c.globalAlpha*=1-t*t;
  const u=ease(t);
  for(let i=0;i<19;i++) {
    const dx=(rand(i*9)-.5)*402,dy=-286*rand(i*9+1)+120;
    const x=dx*u,y=dy*u+199*t*t,r=(5+rand(i)*18)*(1-t);
    if(t<.35&&i%3===0) {
      c.beginPath();c.moveTo(0,20);c.quadraticCurveTo(x*.45,y*1.34,x,y);
      c.quadraticCurveTo(x*.5,y*.7,3,37);drawPath(c,col);
    }
    oval(c,x,y,r,r*1.28,col);oval(c,x+r*.23,y-r*.49,r*.49,r*.21,paper);
  }
  c.restore();
}
function ground(c,e,t,front) {
  const dash=e.type==='dash',big=e.type==='down',r=ease(t),a=1-t,neon=dash&&e.id===6;
  c.globalAlpha*=a;
  if(!front) {
    const ring=35+(big?273:165)*r;
    oval(c,0,0,ring,ring*.17,null,'#ffeece',5*a);
    if(dash&&!reduced())for(let j=0;j<7;j++){
      const y=-46-j*55;
      scythe(c,72,y,230+r*217+rand(j)*105,sin(j+t*4)*40,neon?31:12,-.02,neon?wheel[j]:'#ffdec8');
      if(neon)scythe(c,76,y,280+r*196,sin(j+t*4)*40,5,-.02,white);
    }
  }
  if(reduced())return;
  for(let j=front?0:1;j<16;j+=2) {
    const k=e.seed+j*5,d=dash?-1:j%4<2?1:-1;
    const x=d*(33+r*(69+rand(k)*169)),y=-sin(t*PI)*(32+rand(k+1)*(big?122:65));
    if(j%3===0)fade(c,x,y*.42,55,32,'#fee5bc');
    else path(c,[x,y,x-d*14*a,y+8*a,x-d*7*a,y+15*a],big?'#785e55':paper,'#fff3cd',1.4);
  }
}
function curl(c,x,y,w,t) {
  c.save();c.translate(x,y);c.globalAlpha*=.67;
  for(let i=0;i<7;i++){
    const u=(t*.026+i*.29)%1;
    const dx=(rand(i+4)-.5)*w+16*sin(u*7+i);
    c.save();c.globalAlpha*=sin(u*PI);
    fade(c,dx,-u*138,19+35*u,42+33*u,paper);c.restore();
  }
  c.restore();
}
function receipt(c,t) {
  const len=435*clamp((1-t)*2);
  c.save();c.translate(-len*.76,0);
  for(let j=0;j<25;j++) {
    const a=j/25,b=(j+1)/25,x=a*len,r=b*len;
    const y=53*sin(a*6.6+t*9)*(1-a),q=53*sin(b*6.6+t*9)*(1-b);
    path(c,[x-1,y-22,r,q-22,r,q+22,x-1,y+22],paper);
    if(j%6!==0)line(c,x,y-14,x,y+rand(j)*12+3,2,'#4a5b63');
  }
  c.restore();
}
function swing(c,e,t) {
  const h=hues[e.id],k=e.move,strong=e.heavy||e.super;
  const u=ease(t),a=1-t;
  c.globalAlpha*=a;
  c.translate(61*u,0);
  if(k==='whip'){receipt(c,t);glint(c,30,0,47,63,h[0]);return}
  const high=k==='duster'||k==='driver',low=['low','sweep','slide','glass'].includes(k);
  const angle=high?-.94:low?.05:k==='cleave'?.92:k==='air'||k==='dive'?.56:
    (e.beat%2?-.21:.24);
  const l=high||k==='cleave'?405:strong?323:211,b=strong?129:60,w=strong?56:24;
  if(k==='glass') {
    for(let i=0;i<7;i++)scythe(c,30,12*i-45,l+rand(i)*121,-4,16,angle,wheel[i]);
  } else if(k==='flurry') {
    for(let i=-1;i<=1;i++){
      scythe(c,31,66*i,l,i*b,34,angle*.6,h[0]);scythe(c,48,66*i,l+40,i*b,18,angle*.6,paper);
    }
  } else {
    const d=k==='cleave'||e.beat===2?-1:1;
    scythe(c,8,-4,l,d*b,w,angle,h[1]);
    scythe(c,15,-6,l+17,d*b,w*.78,angle,h[0]);
    scythe(c,31,-7,l+11,d*b,w*.28,angle,paper);
    scythe(c,-28,18*d,l*.92,d*b*1.3,w*.18,angle,h[2]);
  }
  if(k==='cleave'||k==='duster'||k==='bag')for(let i=0;i<7;i++){
    const x=rand(i*3)*192-93,y=(rand(i*9)-.5)*236*u;
    glint(c,x,y,9*a,21*a,i%2?h[0]:paper);
  }
}

// The collision object owns the path. Spin, vapour and reflections are visual.
function scooter(c,x,y,t,flip,atFrontWheel=false) {
  // The prop is wider than it is tall. Measure helmet to tires, not its width.
  const [,,w0,h0]=ATLAS.props[0],h=290*h0/Math.max(w0,h0);
  const scale=.8*standingHeight(0)/h;
  c.save();c.translate(x,y);c.scale(flip*scale,scale);
  // Keep the leading wheel at the projectile contact edge in either direction.
  if(atFrontWheel)c.translate(-103,0);
  oval(c,0,0,156,13,'#0b1223bb');
  for(let j=0;j<5;j++) {
    const q=(t*.08+j*.2)%1;
    const rx=-123-123*q,ry=-23-23*q*rand(j);
    if(!reduced())fade(c,rx,ry,66,24,'#c4e4eb');
    line(c,rx,ry,rx-49*q,ry+5*q,2,j%2?paper:'#ff9923');
  }
  const lampY=-.43*h;
  const beam=c.createLinearGradient(92,0,290,0);
  beam.addColorStop(0,'#fff8b46b');beam.addColorStop(1,'#fff59e00');
  path(c,[84,lampY,290,lampY+56,290,lampY-20],beam);
  item(c,0,0,-h*.5,290);
  fade(c,103,lampY,52,24,'#ffde6a');glint(c,103,lampY,56,22);
  c.restore();
}
function shot(c,p,t,yellow) {
  const k=p.move||p.data.key,dir=p.dir||1,h=hues[p.id],q=p.age||t;
  if(k==='scooter'){
    const lane=(p.beat-2)*22;
    scooter(c,p.x+dir*p.r,floor+lane,q,dir,true);
    return;
  }
  c.save();c.translate(p.x,p.y);c.scale(dir,1);
  if(k==='laser'){
    c.rotate(Math.atan2(p.vy,Math.abs(p.vx)));line(c,-107,0,12,0,13,'#00d8ff');line(c,-103,0,10,0,5,white);
    glint(c,10,0,39,21);c.restore();return;
  }
  fade(c,-8,0,106,78,k==='glitch'?'#ff5c24':h[0]);
  for(let j=0;j<3;j++) {
    const y=(j-1)*28;
    scythe(c,0,y,134+63*rand(j),sin(q*.18+j)*19,9-j,0,j===1?paper:h[0]);
  }
  switch(k) {
    case 'tea':item(c,1,0,0,132,.33*sin(q*.14));break;
    case 'crepe':item(c,2,0,0,123,q*.29);break;
    case 'slipper':item(c,6,0,0,155,q*.34);break;
    case 'seal':item(c,9,0,0,163,.28*sin(q*.28),dir);break;
    case 'egg':item(c,11,0,0,89,q*.15);curl(c,-11,-26,41,q);break;
    case 'feed':item(c,p.beat===1?15:16,0,0,p.beat===1?146:112,.53*sin(q*.19));break;
    case 'volley':item(c,19,0,0,100,q*.31);break;
    case 'wafer':
      item(c,20,0,0,139,q*.18);
      glint(c,46*cos(q*.18),46*sin(q*.18),32,43);break;
    case 'glitch':{
      item(c,22,0,0,138,.36*sin(q*.18),dir,yellow?'hue-rotate(-55deg) saturate(1.8)':'hue-rotate(-108deg) saturate(2)');
      for(let j=0;j<6;j++)rect(c,(rand(j+q)-.5)*120,j*21-42,22,4,j%2?'#ff4212':'#ffef51');
      break;
    }
  }
  c.restore();
}

function condition(c,f,t,front) {
  const a=f.action,h=hues[f.id],H=f.stats.height;
  if(!front&&f.blessed>0&&Number.isFinite(f.greenX)) {
    fade(c,f.greenX,floor-32,155,88,'#49ff92');
    oval(c,f.greenX,floor,97,19,null,'#8dff7c',4);item(c,22,f.greenX,floor-55,116);
  }
  if(front&&f.turret) {
    const d=f.turret;
    fade(c,d.x,d.y,86,51,'#3ceeff');item(c,21,d.x,d.y+sin(t*.19)*5,153,0,d.dir||1);
    glint(c,d.x+(d.dir||1)*13,d.y+27,17,8,'#ff455e');
  }
  c.save();c.translate(f.x,f.y);c.scale(f.dir,1);
  if(!front) {
    const charge=a?.special&&f.phase==='windup';
    if(f.trance||f.armor||charge) {
      const size=charge?1.15:1;
      c.save();
      c.globalAlpha*=f.super?.94:.66;
      fade(c,0,-H*.39,206*size,H*.74,h[0]);
      const r=159+19*sin(t*.21);
      oval(c,0,-2,r,28,null,h[0],4);oval(c,0,0,r+22,33,null,paper,2);
      if(!reduced())for(let j=0;j<12;j++){
        const u=(t*.033+rand(j))%1;
        const x=(j%2?1:-1)*(58+93*rand(j*5));
        scythe(c,x,-u*H*.94,H*.41*u,x*.33,20*(1-u),-PI/2,j%2?paper:h[0]);
      }
      c.restore();
    }
    if(a?.key==='parry'||a?.key==='strobe'){
      for(let j=0;j<3;j++){
        const r=135+j*42;
        oval(c,76,-H*.54,r*.72,r,null,f.id===4?'#85fff0':wheel[j*2],3);
      }
    }
    if(f.trance)for(let j=0;j<4;j++) {
      const z=.043*t+TAU*j/4;
      item(c,9,225*sin(z),-H*.7+89*cos(z),97,.5*sin(z),f.dir);
    }
  } else {
    if(a?.special&&f.phase==='windup') {
      const u=clamp(f.frame/a.start),r=35+u*44;
      fade(c,146,-H*.53,r*1.4,r,h[0]);
      glint(c,146,-H*.53,r,r*.7);
    }
    if(a?.key==='chug') {
      const q=ramp(f.frame,0,8,a.total-10,a.total);
      // Lift by the neck, invert, then return to a low carry.
      item(c,7,122-16*q,-H*(.53+.34*q),134,-2.15*q,f.dir);
    }
    if(a?.key==='trance') {
      const u=range(f.frame,0,Math.max(a.start,1)),d=sin(u*PI);
      const x=69+180*d,y=-H*.56-153*d;
      line(c,124,-H*.54,x,y,6,'#403a3a');line(c,124,-H*.54,x,y,2,'#fdb166');
      item(c,10,x,y,158,.43+u*TAU);
      if(u===1)glint(c,63,-H*.54,71,44,'#ffdd4a');
    }
    if(f.stunned) {
      const y=-H*.46;
      fade(c,11,y,84,62,'#91b314');
      for(let j=0;j<3;j++){
        const z=t*.12+j*TAU/3;
        glint(c,88*cos(z),-H+28*sin(z),15,27,'#eaff6d');
      }
    }
    if(f.sealed) {
      const y=-H*.57;
      for(let i=-1;i<=1;i++)item(c,9,i*92,y+Math.abs(i)*50,174,i*.4,f.dir);
      oval(c,0,y,163,164,null,'#ffe874',3);
      oval(c,0,y,152,153,null,'#ef441b',5);
    }
    if(f.full&&!f.knock&&f.state!=='down') {
      for(let j=0;j<3;j++){
        const u=(t*.023+j/3)%1;
        const x=-117-j*20,y=-H*.4+u*H*.33;
        c.save();c.globalAlpha*=sin(u*PI);
        path(c,[x-18,y-10,x,y,x+18,y-10,x,y+14],'#ffc87b',ink,2);c.restore();
      }
    }
    if(f.blind)for(let j=0;j<7;j++){
      const z=j*TAU/7+t*.072;
      glint(c,115*cos(z),-H*.9+42*sin(z),15,36,wheel[j]);
    }
    if(f.glitched)for(let j=0;j<11;j++) {
      const x=(rand(j+Math.floor(t/5))-.5)*230,y=-H*(.14+.7*rand(j*5));
      rect(c,x,y,27+38*rand(j),4+7*rand(j*3),j%2?'#ed265cbb':'#02eccdbb');
    }
  }
  c.restore();
}

// All cinematic motifs use the defender's feet as the origin, +x towards
// the defender. At lock the attacker is at (-380,0), regardless of side.
function focus(c,id,t) {
  const h=hues[id],alpha=ramp(t,0,10,109,120);
  c.save();c.globalAlpha*=alpha;
  rect(c,-1900,-1020,3500,1410,'#060b1dcc');
  c.save();c.globalAlpha*=.47;
  fade(c,0,-241,775,510,h[1]);fade(c,-380,-100,430,411,h[0]);c.restore();
  if(!reduced())for(let i=0;i<39;i++){
    const z=i*TAU/39,u=(rand(i)*2+t*.024)%1;
    const r=290+440*u;
    const x=cos(z)*r-125,y=sin(z)*r*.75-238;
    c.save();c.globalAlpha*=.68*sin(u*PI);
    scythe(c,x,y,158+rand(i*7)*434,rand(i*3)*36,5+rand(i*5)*22,z+PI,i%5? h[0]:paper);
    c.restore();
  }
  c.restore();
}
function motorcade(c,t,front) {
  if(!front){
    const g=c.createLinearGradient(0,-445,0,0);
    g.addColorStop(0,'#03264100');g.addColorStop(.7,'#0a687f');g.addColorStop(1,'#020a18');
    rect(c,-1293,-445,2490,554,g);
    for(let j=0;j<10;j++)rect(c,((t*44+j*221)%2210)-1315,42,141,7,'#ffe190');
  }
  // Rear traffic and the foreground convoy have different lane depths.
  for(let j=0;j<11;j++){
    if((j%2===0)!==front)continue;
    const q=t-(j*11.5+2),dir=j%4===1?-1:1;
    const x=q*(front?46:54)*dir;
    if(Math.abs(x)>1330)continue;
    scooter(c,x,front?11:-100,t+j,dir);
  }
}
function breakfast(c,t,front) {
  if(!front)return;
  const u=ease(t/14);
  item(c,5,6,163-u*258,479);
  curl(c,0,17-u*213,345,t);
  for(let j=0;j<7;j++){
    const q=range(t,j*12+4,j*12+24);
    if(!q||q===1)continue;
    item(c,j%2?4:3,-298+294*q,-225-148*sin(q*PI)-j%3*45,121+65*q,q*4);
  }
  if(t>71) {
    const q=range(t,74,108);
    item(c,1,-261+167*q,-236-252*sin(q*PI),181+100*q,q*2.9);
    if(t>=99){c.save();c.translate(-52,-262);splash(c,(t-99)/24,'#f4bb81',1.7);c.restore()}
  }
}
function fracture(c,t) {
  const q=ease(t/12);
  for(let j=0;j<11;j++){
    const a=j*TAU/11,x=cos(a)*q*285,y=sin(a)*q*62;
    path(c,[0,0,x*.44-13,y*.6,x*.35,y*.42,x,y,x*.56+15,y*.57,x*.65,y*.67],'#120d1c','#ffdb75',1.7);
  }
  for(let j=0;j<18;j++){
    const u=clamp(t/29);
    const x=(rand(j*3)-.5)*493*u,y=-sin(u*PI)*(28+156*rand(j*5));
    const r=(7+18*rand(j))*sin(u*PI);
    path(c,[x-r,y,x+r*.23,y-r,x+r,y-r*.36,x+r*.41,y+r],'#a79f93','#352b36',2);
  }
}
function renewal(c,t,front) {
  if(t<44)return;
  if(!front){
    fracture(c,t-44);
    const u=ease((t-53)/34);
    if(u>0) {
      // Enter from the far lane, then rock the entire chassis under load.
      const drop=range(t,90,96)**2-.43*sin(range(t,96,116)*PI);
      const x=849-559*u;
      item(c,8,x,-331+103*drop,764,.32-.61*drop,-1);
      if(t>66)for(let i=0;i<5;i++){
        const x1=x-266+((t*4+i*53)%263);
        path(c,[x1,-15,x1+27,-15,x1+41,7,x1+14,7],i%2?ink:'#ffdc46');
      }
    }
  }else if(t>=96) {
    fracture(c,t-96);
    for(let i=0;i<6;i++) {
      const q=range(t,96,120);
      c.save();c.globalAlpha*=.84*sin(q*PI);
      fade(c,(i-2.5)*124*q,-q*(47+91*rand(i)),96+q*88,117,'#d1b89d');c.restore();
    }
  }
}
function firewalk(c,t,front,dir) {
  const r=ramp(t,0,16,111,120);
  if(!front) {
    // The bright tongues are nested in a darker bank of flame. The same
    // phase drives both edges, so a crest bends as it rises off the coals.
    const count=45,hot=c.createLinearGradient(0,-226,0,4);
    hot.addColorStop(0,'#ff2d04a9');hot.addColorStop(.46,'#ff7413');hot.addColorStop(.88,'#ffce21');hot.addColorStop(1,'#fff3a1');
    fade(c,-218,-93,1021,232,'#fa4211');
    for(let i=0;i<count;i++) {
      const x=-1161+i*44,y=-11+12*sin(i),phase=i*29+t*.13;
      const height=(86+146*rand(i)+47*sin(phase))*r;
      for(let j=0;j<2;j++) {
        const h=height*(j?.59:1),d=(j?-1:1)*sin(phase*.68),w=j?25:55;
        c.beginPath();c.moveTo(x-w,y+12);
        c.bezierCurveTo(x-w*1.3,y-h*.55,x-w*.27+d*95,y-h*.61,x+d*77,y-h);
        c.bezierCurveTo(x+d*106,y-h*.56,x+24*d,y-h*.75,x+13*d,y-h*.27);
        c.quadraticCurveTo(x+d*29,y-h*.55,x+w,y-h*.46);
        c.quadraticCurveTo(x+w*.59,y-h*.21,x+w,y+8);
        drawPath(c,j?'#fff685c9':hot);
      }
    }
    fade(c,-118,-86,874,163,'#ffb71d');
    for(let i=0;i<11;i++){
      const u=(t*.008+rand(i))%1;
      item(c,9,754*rand(i+3)-594,-76-u*492,80+55*rand(i),sin(i+t*.09)*.74,dir);
    }
  }else {
    for(let j=0;j<56;j++){
      const x=j*31-995,y=-2+rand(j)*35;
      const h=9+rand(j*7)*25,w=18+rand(j*6)*9;
      path(c,[x-w,y+6,x-19,y-h*.66,x+2,y-h,x+w,y-8,x+9,y+7],j%3?'#401429':'#d83d09','#ff8912',2);
      line(c,x-16,y-h*.63,x+2,y-h,3,'#ffd647');
      const z=(t*.018+rand(j*2))%1;
      glint(c,x+45*z,-12-z*215,3,9,j%2?paper:'#ff991d');
    }
    const beat=t%24,u=beat/24;
    if(t>13){
      c.save();c.rotate((Math.floor(t/24)%2?1:-1)*.52);
      scythe(c,364+u*240,-247,760,102,107*(1-u),0,'#ff4008');
      scythe(c,381+u*240,-247,827,98,52*(1-u),0,'#fff1a1');
      c.restore();
    }
  }
}
function register(c,t,front,dir) {
  const microwave=ramp(t,17,31,65,76);
  if(!front){
    if(microwave) {
      item(c,12,66,-229,645*ease(microwave));
      rect(c,-174*microwave,-229-129*microwave,348*microwave,258*microwave,'#0c1d33','#c5d5df',6);
    }
    return;
  }
  if(t<24) {
    const y=-451+range(t,0,24)*375;
    path(c,[-140,-427,159,y-34,159,y+35],'#ff173f66');
    for(let j=0;j<45;j++)line(c,-151+7*j,y-35,-151+7*j,y+35,j%3+1,paper);
    line(c,-140,-427,160,y,9,'#ff273d');line(c,-140,-427,160,y,3,white);
    glint(c,-140,-427,50,68);
  }
  if(microwave) {
    c.save();c.translate(0,-229);c.scale(microwave,microwave);
    rect(c,-174,-129,348,258,'#10456857','#06172e',12);
    for(let j=0;j<21;j++)line(c,-170,-125+j*12,168,-125+j*12,2,'#b4edff52');
    path(c,[-165,-124,-36,-124,-159,67],'#d9f5ff2e');
    rect(c,197,-98,107,57,'#05262a','#77929f',3);
    caption(c,'0:0'+Math.ceil(Math.max(0,64-t)/6),251,-71,38,'#7aff9f',94,dir);
    c.restore();
  }
  if(t>=64&&t<=98) {
    item(c,13,-173,-257,216,.75*range(t,63,82));curl(c,-143,-300,169,t);
    if(t>=70){c.save();c.translate(-74,-244);splash(c,(t-70)/30,'#ef9540');c.restore()}
  }
  if(t>=85) {
    const drop=ease((t-85)/12);
    const up=ease((t-99)/14);
    item(c,14,-16,-779+drop*292-up*269,249,-.16);
    if(t>=96){
      c.save();c.translate(50,-441);c.rotate(-.17);c.scale(dir,1);
      rect(c,-89,-34,178,68,'#fff0d3f5','#d61926',7);
      rect(c,-81,-26,162,52,'#ffefe6','#d61926',2);
      caption(c,'已取件',0,1,43,'#d61926',146);
      c.restore();
    }
  }
}
function feast(c,t,front) {
  // Earliest plates form the rear of the pile. Later dishes stack against it.
  for(let i=0;i<38;i++) {
    if(front===(i%4===0))continue;
    const q=range(t,i*2.12,i*2.12+31);
    if(q<=0)continue;
    const layer=Math.floor(i/7);
    const tx=(i%7-3)*(75-6*layer)+(rand(i*3)-.5)*52;
    const ty=-42-layer*59-Math.max(0,2-Math.abs(i%7-3))*18;
    const x=mix(-313,tx,q),y=mix(-237,ty,q)-(275+rand(i+3)*135)*sin(q*PI);
    const r=(1-q)*5.7+(rand(i*3)-.5)*.55;
    item(c,[15,16,17,18,13,15,17][i%7],x,y,(88+94*rand(i+7))*(.65+.45*q),r);
  }
  if(front&&t>85) {
    const q=range(t,85,113);
    item(c,18,17,-909+q*q*516,285,-.1+(1-q)*2);
  }
}
function prism(c,t,front,dir) {
  const u=ramp(t,0,14,98,111);
  if(u>0) {
    const y=-566*ease(u),angle=t*(reduced()?.003:.062);
    if(!front){
      oval(c,0,0,256,53,'#84156e','#fd62fc',9);
      rect(c,-192,y,384,-y,'#142546d6');
      fade(c,0,-234,338,373,'#2747aa');
    }
    for(let i=0;i<4;i++) {
      const a=angle+i*PI/2,b=a+PI/2;
      const x=242*cos(a),z=35*sin(a),x2=242*cos(b),z2=35*sin(b);
      if((z+z2>0)!==front)continue;
      const n=wheel[(i+Math.floor(t/11))%7];
      path(c,[x,y+z,x2,y+z2,x2,z2,x,z],n+'16',n,10);
      line(c,x,y+z,x,z,3,paper);
      line(c,x,y+z,x2,y+z2,3,paper);
      path(c,[x,y+z,x*.72+x2*.28,y+z*.72+z2*.28,x,.45*y+z],'#c6ffff33');
      if(front&&Math.abs(x-x2)>242){
        c.save();c.translate((x+x2)/2,y+25+(z+z2)/2);c.scale(dir,1);
        rect(c,-89,-29,178,58,'#39165b','#ff4eec',5);
        caption(c,typeof G!=='undefined'&&G.zh?'檳 榔':'BETEL',0,0,40,'#e1fff8',154);
        c.restore();
      }
    }
    if(!front)for(let j=0;j<7;j++){
      const a=angle*1.4;
      scythe(c,0,-197+j*11,614,105,9,a,wheel[j]);
    }
  }
  if(t>=96&&front) {
    const q=range(t,96,120);
    for(let i=0;i<16;i++){
      const d=i*TAU/16;
      c.save();c.globalAlpha*=.84*sin(q*PI);
      fade(c,399*q*cos(d),-243+235*q*sin(d),104+94*q,98+65*q,i%2?'#ee073e':'#ab114b');c.restore();
      glint(c,417*q*cos(d),-243+268*q*sin(d),11,23,i%2?paper:'#ff5588');
    }
  }
}
function crash(c,t,front,dir) {
  const u=ease(t/16);
  if(!front){
    c.save();c.translate(0,-249);c.scale(dir*u,u);
    rect(c,-398,-282,796,549,'#0749c9','#61deff',6);
    rect(c,-389,-273,778,531,'#0c43a9','#fff9bd',2);
    caption(c,':(', -284,-161,117,white,103);
    caption(c,'FATAL ERROR',58,-222,42,white,439);
    caption(c,'FAB 07    /    LINE STOPPED',61,-168,23,'#a4fffb',419);
    caption(c,'0x00000000   •   KERNEL PANIC',0,203,23,'#d4eeff',649);
    c.restore();
    return;
  }
  for(let j=0;j<13;j++) {
    const q=ease((t-19-5*j)/18);
    if(q<=0)continue;
    const x=(j%2?1:-1)*(234-11*j);
    const y=-742+q*(355+22*j);
    c.save();c.translate(x,y);c.scale(dir,1);
    rect(c,-103,-48,206,96,'#e1e0d3','#061030',4);
    rect(c,-99,-44,198,29,'#0350af');
    caption(c,'ERR_'+(132+j),-41,-30,21,white,101);
    rect(c,73,-41,22,22,'#cc3120');caption(c,'×',84,-29,21,white,23);
    oval(c,-66,13,18,18,'#df2518');caption(c,'×',-66,13,23,white,32);
    caption(c,'LINE OFFLINE',25,13,20,ink,113);
    c.restore();
  }
  if(t>=37){
    const drop=range(t,37,69),slam=range(t,90,115);
    const y=-920+452*drop+146*slam*slam;
    item(c,23,39,y,516,.08*sin(t*.16));
    if(t>78)for(let j=0;j<12;j++) {
      const k=Math.floor(t/3)+7*j;
      rect(c,(rand(k)-.5)*615,-rand(k+1)*464,47+rand(k+3)*75,5+rand(k+5)*12,j%2?'#58fff5':'#ff194c');
    }
  }
}
const motifs=[motorcade,breakfast,renewal,firewalk,register,feast,prism,crash];
function cinema(c,sim,front) {
  const lock=sim.cinematic,b=sim.fighters[lock.target],{t,id,dir}=lock;
  c.save();c.translate(b.x,b.y);c.scale(dir,1);
  if(!front)focus(c,id,t);
  c.globalAlpha*=1-range(t,116,120);
  motifs[id](c,t,front,dir);
  c.restore();
}

// Place only a temporary draw copy. Collision, meter, facing and the round
// clock stay entirely under the simulation's control.
function place(c,paint,f,index,x,y,dir,rot=0,s=1) {
  const cy=y-f.stats.height*.5;
  c.save();c.translate(x,cy);c.rotate(rot);c.scale(s,s);c.translate(-x,-cy);
  paint({...f,x,y,dir,spriteIndex:index});
  c.restore();
}
function wrestle(c,sim,f,paint) {
  const {t,target,dir}=sim.grab;
  if(f.side!==target)return place(c,paint,f,t<5?5:t<29?7:2,f.x,f.y,dir);
  const lift=sin(PI*clamp(t/34)),r=ease(t/14);
  const down=t>=32;
  // Pivot at the shoulders rather than rotating the feet clear of the stage.
  place(c,paint,f,down?10:9,f.x,f.y+125*lift,f.dir,down?0:PI*r*dir,1-.22*lift);
}
function action(c,sim,f,paint) {
  const {id,dir,target,t}=sim.cinematic;
  const b=sim.fighters[target],beat=t%24,wave=Math.floor(t/24);
  const right=f.side===target;
  let frame=right?9:7,x=right?0:-380,y=0,angle=0,mirror=1,scale=1;
  if(right){
    const bump=1-range(beat,0,11);
    angle=.105*bump;x=24*bump;
    switch(id){
      case 0:
        y=-93*sin(beat*PI/24);frame=beat>10?21:9;break;
      case 2:
        if(t<46){
          const q=range(t,7,47),up=sin(q*PI);
          x-=up*83;y-=up*165;angle+=ease(q*1.4)*PI;scale-=up*.23;
        }else{frame=10;angle=0}
        break;
      case 4:{
        const closed=ramp(t,18,30,67,76);
        scale-=.55*closed;
        y=closed*(.5*f.stats.height-229);
        frame=closed===1?21:9;
        angle+=closed*t*.16;break;
      }
      case 5:scale-=range(t,57,103)*.27;break;
      case 6:angle*=wave%2?-1:1;y=-73*sin(beat*PI/24);break;
      case 7:
        if(t>84){scale-=range(t,84,116)*.35;y+=range(t,84,116)*80}
        break;
    }
  }else{
    switch(id){
      case 0:frame=t<17?5:t<95?7:11;break;
      case 1:frame=t>75?7:[4,15,5,14][Math.floor(t/5)%4];x+=28*sin(t*.3);break;
      case 2:
        x+=ramp(t,0,10,35,55)*146;y-=64*sin(PI*range(t,9,44));
        frame=t<8?5:t<40?7:t<53?2:t<96?11:5;break;
      case 3:{
        const q=range(t,12,108),pass=Math.min(3,Math.floor(q*4));
        const u=clamp(q*4-pass);mirror=pass%2?-1:1;
        const travel=reduced()?0:u*u*(3-2*u);
        x=reduced()?-304:mix(-380,235,mirror===1?travel:1-travel);
        frame=t<9?7:t>=103?5:u<.21?1:u<.36?13:u<.69?7:5;
        if(t>=108){x=-380+144*ease((t-108)/12);mirror=1}
        angle=.07*mirror;
        break;
      }
      case 4:frame=t<24?7:t<67?0:t<91?4:7;x-=119*ramp(t,23,34,59,73);break;
      case 5:frame=t<23?5:t<87?7:11;x-=59*ease(t/38);break;
      case 6:{
        const q=range(t,14,110),pass=Math.min(3,Math.floor(q*4)),u=clamp(q*4-pass);
        mirror=pass%2?-1:1;
        if(reduced()){mirror=1;x=-262}
        else {
          const travel=u*u*(3-2*u);
          x=mix(-366,234,mirror===1?travel:1-travel);
        }
        frame=u<.25?3:u<.62?6:17;y=-127*sin(PI*u);angle=-.11*mirror;
        if(t>109){frame=6;x=-331+134*ease((t-109)/8);mirror=1;angle=0}
        break;
      }
      case 7:frame=t<44?7:t<87?0:5;x-=98*ease(t/19);break;
    }
  }
  const direction=(right?-dir:dir)*mirror;
  const px=b.x+dir*x,py=b.y+y;
  if(!right&&!reduced()&&(id===3||id===6)&&t<99){
    for(let i=2;i>0;i--) {
      c.save();c.globalAlpha*=.19/i;
      place(c,paint,f,frame,px-direction*i*68,py,direction,angle*dir,scale);
      c.restore();
    }
  }
  place(c,paint,f,frame,px,py,direction,angle*dir,scale);
  if(!right&&id===3&&frame===7){
    const ex=px+direction*92,ey=py-f.stats.height*.78;
    fade(c,ex,ey,73,25,'#ff4d19');glint(c,ex,ey,51,7,'#ffe462');
  }
}

const lifetime={hit:21,block:15,parry:29,clash:19,backfire:28,swing:12,dash:15,jump:14,land:15,down:25};
class BrawlEffects {
  constructor(){this.events=[];this.tick=0;this.serial=0;this.yellow=[false,false]}
  push(event,sim) {
    // Alternate red and yellow Kuai Kuai. Leave both packets equally unsafe.
    if(event.type==='shot'&&event.move==='glitch')this.yellow[event.side]=!this.yellow[event.side];
    let ttl=lifetime[event.type];
    if(!ttl)return;
    if(event.type==='hit'&&event.heavy)ttl=event.last===false?16:event.super?30:24;
    if(event.type==='swing'&&event.move==='whip')ttl=16;
    if(this.events.length>=40)this.events.shift();
    this.events.push({...event,ttl,age:0,seed:++this.serial*37});
  }
  step() {
    this.tick++;
    let n=0;
    for(const e of this.events)if(++e.age<e.ttl)this.events[n++]=e;
    this.events.length=n;
  }
  actor(c,sim,f,paint) {
    if(sim.cinematic)return action(c,sim,f,paint);
    if(sim.grab)return wrestle(c,sim,f,paint);
    return paint(f);
  }
  draw(c,sim,front) {
    c.save();c.lineJoin='round';
    if(sim.cinematic)cinema(c,sim,front);
    else {
      if(!sim.grab)for(const f of sim.fighters)condition(c,f,this.tick,front);
      if(front)for(const p of sim.shots)shot(c,p,this.tick,this.yellow[p.side]);
    }
    for(const e of this.events){
      const type=e.type,t=e.age/e.ttl;
      if(!front&&!['dash','down','jump','land'].includes(type))continue;
      c.save();c.translate(e.x,e.y);c.scale(e.dir||1,1);
      switch(type){
        case 'swing':swing(c,e,t);break;
        case 'hit':case 'clash':case 'block':case 'parry':case 'backfire':
          strike(c,e,t);
          if(type==='hit'&&e.move==='tea')splash(c,t,'#efb177');
          if(type==='backfire')for(let j=0;j<11;j++){
            const i=j+Math.floor(e.age/2);
            rect(c,356*(rand(i)-.5),312*(rand(i+9)-.5),61*(1-t),11,j%2?'#ff2458':'#5cf7ff');
          }
          break;
        default:ground(c,e,t,front);
      }
      c.restore();
    }
    c.restore();
  }
}
root.BrawlEffects=BrawlEffects;
})(globalThis);
