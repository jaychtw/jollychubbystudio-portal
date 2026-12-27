/* Hand drawn light, silk and fish, all in the same scene coordinates. */
const PI=Math.PI, TAU=2*PI, {sin,cos,abs,min,max,sqrt}=Math
const clamp=(x,lo=0,hi=1)=>max(lo,min(x,hi)), mix=(a,b,t)=>a+(b-a)*t
function randomStream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
const skyRand=randomStream(2185)
const dust=Array.from({length:150},()=>[skyRand()*1440,skyRand(),skyRand(),skyRand()*6])
function circle(x,y,r,fill,stroke,w=1){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function gradient(g,colors){
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
}
function grad(y,yy,...colors){return gradient(c.createLinearGradient(0,y,0,yy),colors)}
function halo(x,y,r,col,opacity=1){
  c.save();c.globalAlpha*=opacity
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function stroke(color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function path(d,fill,edge,w){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
}
function star(x,y,r,col,wide=.62){
  c.save();c.translate(x,y);c.scale(r*wide,r);c.beginPath()
  c.moveTo(0,-1);c.quadraticCurveTo(.12,-.12,1,0);c.quadraticCurveTo(.12,.12,0,1)
  c.quadraticCurveTo(-.12,.12,-1,0);c.quadraticCurveTo(-.12,-.12,0,-1)
  c.fillStyle=col;c.fill();c.restore()
}
function sparkles(t,y1,y2,n,gold=false){
  for(let i=0;i<n;i++){
    let [x,y,r,o]=dust[i],u=(y+t*.021)%1,z=sin(u*PI)*(.62+.36*cos(o+t*(1.2+r)))
    c.save();c.globalAlpha*=z
    let xx=x+sin(o+t*.62)*18,yy=mix(y2,y1,u)
    if(i%8===0)star(xx,yy,3+5*r,gold?'#ffcd76':'#fffadd')
    else circle(xx,yy,.6+r*1.6,gold?'#ffcc68':'#fbfff6')
    c.restore()
  }
}
// The crater painting is static. Only the moon, its halo and sparks travel.
let moonDisc
function moonArt(x,y,r,t){
  c.save();c.translate(x,y);c.scale(r/80,r/80)
  halo(0,0,317,'#ffe5a6',.17);halo(0,0,151,'#ffda83',.42)
  if(!moonDisc){
    const previous=c
    moonDisc=document.createElement('canvas')
    moonDisc.width=moonDisc.height=512
    c=moonDisc.getContext('2d')
    c.translate(256,256);c.scale(3,3)
    circle(0,0,80,gradient(c.createRadialGradient(-10,-5,8,0,0,80),['#ffe7a1','#ffe7ae','#fff6d4']),'#fffad8',2)
    c.save();c.clip()
    const rng=randomStream(767)
    c.globalAlpha=.096
    for(let i=0;i<140;i++){
      const p=pickCrater(i),a=rng()*TAU,s=22*rng()
      circle(p[0]+s*cos(a),p[1]+s*sin(a),rng()*12+2,i%4?'#cc8c50':'#fffdd2')
    }
    c.globalAlpha=.3
    for(let i=0;i<460;i++)circle(rng()*160-80,rng()*160-80,rng()*1.3,'#fffde8')
    c.restore()
    c=previous
  }
  c.drawImage(moonDisc,-256/3,-256/3,512/3,512/3)
  circle(0,0,85,null,'#fff1c375',1.6)
  c.rotate(t*.035)
  for(let i=0;i<8;i++){
    c.rotate(PI/4);star(0,94,i%2?4:6,'#ffeda8')
  }
  c.restore()
}
const pickCrater=i=>[[-43,-9],[-19,-32],[-36,-22],[5,-28],[43,-8],[32,14],[-20,45],[34,-31],[47,21],[23,-41],[13,58]][i%11]
// A lit core, overlapping paper scales, articulated silk fins and a hanging knot.
function fish(x,y,size,dir,t,state){
  const lit=state==='lit',near=state==='near',warm=lit||near
  c.save();c.translate(x,y);c.scale(dir*size,size)
  c.lineCap='round';c.lineJoin='round'
  const trim=lit?'#ffeb94':near?'#fff2b3':'#90dbe5'
  const silk=lit?'#ff9332':near?'#ffde8d':'#52c9e5'
  const body=lit?['#ed4d1b','#ff9e26','#ffe878','#fff0a9']:near?['#164469','#1c6f90','#18b9b4','#92eed8']:['#0a1838','#0d305b','#12517b','#267da0']
  const a=sin(t*2),b=cos(t*2.3)
  halo(2,28,130,warm?'#ffd258':'#1acce3',lit?.63:near?.49:.19)
  c.save();c.translate(-42,30);c.rotate(.12*a)
  for(let k=0;k<3;k++){
    c.save();c.rotate((k-1)*.40+.065*b);c.scale(1-.08*abs(k-1),k===0?-1:1)
    c.beginPath();c.moveTo(5,5)
    c.bezierCurveTo(-13,-6,-25,-30,-68,-11+8*a)
    c.bezierCurveTo(-39,-12+5*a,-44,15,-16,9);c.quadraticCurveTo(-3,6,5,5)
    c.fillStyle=grad(-21,12,silk+'77',body[2]+'ba',body[0]+'dd');c.fill();stroke(trim,1.35)
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-21,-2+j*5,-30,-18+j*7,-54+j*8,-13+6*a+j*4);stroke(trim+'85',.9)
    }
    c.restore()
  }
  c.restore()
  path('M-29 8 Q-26 -3 -40 -11 Q-20 -9 -9 -13 Q4 -19 33 5 L-14 24 Z',body[1],trim,1.4)
  path('M-16 48 Q-15 72 -41 78 Q-23 66 -35 40',body[2],trim,1.2)
  c.save();c.beginPath();c.moveTo(-55,28);c.bezierCurveTo(-35,19,-28,-2,10,-2)
  c.bezierCurveTo(49,-3,59,14,64,26);c.quadraticCurveTo(69,31,61,31)
  c.bezierCurveTo(55,60,-1,64,-27,45);c.quadraticCurveTo(-45,33,-55,34);c.closePath()
  c.fillStyle=grad(-2,56,...body);c.fill();stroke('#07132e',5);stroke(trim,2.5);c.clip()
  halo(6,41,47,lit?'#fff593':'#3be3ec',lit?.93:.31)
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    let sx=-39+12*i,sy=2+j*12+(i%2)*6
    c.beginPath();c.arc(sx,sy,8.2,PI*.72,PI*1.28);stroke(trim+'96',1.3)
  }
  path('M38 -5 Q16 17 34 50 M33 -5 Q8 24 31 56',null,trim,1.6)
  path('M-22 6 Q17 5 33 6 Q15 14 -22 6','#ffffff70')
  c.restore()
  circle(46,19,9.3,'#081329',trim,2.2);circle(48,17,3.1,'#fffde6')
  path('M58 30 Q53 34 49 31',null,'#182744',1.8)
  c.save();c.translate(21,37);c.rotate(.14*a)
  path('M0 0 Q-21 -4 -32 30 Q-17 15 -11 17 Q2 12 0 0',body[2],trim,1.4)
  path('M-4 4 Q-13 8 -24 20',null,trim,1)
  c.restore()
  c.save();c.translate(33,51);c.rotate(.13*b+.13)
  path('M0 0V17',null,silk,1.8);circle(0,9,3.5,trim)
  path('M0 13 Q-2 24 -7 30 L3 30 Q6 21 0 13',lit?'#e44a20':silk)
  c.restore()
  if(warm)star(18,16,6,trim)
  c.restore()
}

function Y(y){
  const baseline=H*.63+(y-510)*(1+(H-810)/1270)
  const prompt=H-(ui>2.277?171:83)*ui
  return min(baseline,prompt-83-(665-y)*.87)
}
function moonY(q){return H*.21+(portrait?H*.055:0)+q*q*H*.063}
function moonX(q){return 720+q*571}
function buildScenery(){
  const l=trip.l
  scenery=document.createElement('canvas');scenery.width=canvas.width;scenery.height=canvas.height
  c=scenery.getContext('2d');c.scale(ratio,ratio)
  const img=pictures[['harbor','temple','dawn'][Math.floor(l.index/3)]]
  const height=min(max(810,H),2220),w=max(1440,height*(portrait?1.28:1.52))
  const offset=H-height
  c.fillStyle='#061333';c.fillRect(0,0,1440,H)
  c.drawImage(img,(1440-w)/2 + (l.index%3-1)*(w-1440)*.32,offset,w,height)
  if(offset>0){
    c.fillStyle=grad(offset-.5,offset+height*.26,'#061333','#06133300');c.fillRect(0,offset-1,1440,height*.27)
  }
  c.fillStyle=grad(0,H,'#020d288a','#00174113','#00133b32','#07183951','#020f2ba1')
  c.fillRect(0,0,1440,H)
  drawRoof(c,-58,289,Y(l.left),'start',l.index+1)
  drawRoof(c,1154,1498,Y(l.right),'goal',l.index+8)
  c.fillStyle=grad(H-176*ui,H,'#010b2000','#04132b63','#030e24ee')
  c.fillRect(0,H-176*ui,1440,176*ui)
  c=pen
}
// Flecks of reflected light and festival lanterns use the same crop as the painting.
function reflections(t,index){
  const h=min(max(810,H),2220),w=max(1440,h*(portrait?1.28:1.52))
  const x0=(1440-w)/2+(index%3-1)*(w-1440)*.32
  if(index>=3&&index<6){
    for(let i=0;i<12;i++){
      const [x,y,r,o]=dust[i],p=(y+t*(.006+r*.006))%1
      c.save();c.globalAlpha=sin(PI*p)*.72
      c.translate(300+x*.58+12*sin(t*.5+o),H*(.81-.69*p));c.scale(4+r*5,5+r*6)
      halo(0,0,4,'#ff883c',.54)
      path('M-1 -1Q0 -1.4 1 -1L.7 1H-.7Z',grad(-1,1,'#e55421','#ffdf78'))
      circle(0,.8,.36,'#fff6c2');c.restore()
    }
  }else{
    for(let i=0;i<55;i++){
      const [x,y,r,o]=dust[i],u=.44+x/1440*.21
      c.save();c.globalAlpha=(.2+.15*sin(t*2+o))*(.35+.6*r)
      c.fillStyle=i%2?'#ffdb97':'#cefaff'
      c.fillRect(x0+u*w+sin(o+t)*3,H-h*(.274-y*.05),r*11+3,1+r)
      c.restore()
    }
  }
}
function sky(t){
  const g=trip, mx=moonX(g.q),my=moonY(g.q),r=portrait?113:73
  c.drawImage(scenery,0,0,1440,H)
  reflections(t,g.l.index)
  sparkles(t,0,H*.7,portrait?150:115)
  c.beginPath()
  for(let i=-1;i<=1.0001;i+=.025)c.lineTo(moonX(i),moonY(i))
  stroke('#ffedbb38',1.6)
  for(let i=-8;i<=8;i++)circle(moonX(i/8),moonY(i/8),i%8?2:5,'#ffebbb92')
  if(g.l.index===0&&!g.ready.length&&!g.leap&&!g.atHome){
    let d=here()?-1:1,shift=(portrait?.155:.08)+.03*cos(t*4)
    for(let i=0;i<3;i++){
      let q=g.q+(shift+.13+(portrait?.07:.036)*i)*d
      c.save();c.translate(moonX(q),moonY(q));c.scale(d*ui,ui);c.globalAlpha=1-i*.25
      path('M-4 -8 L4 0 -4 8',null,'#fff6ce',3);c.restore()
    }
  }
  if(g.l.index>0){
    for(const m of g.moves){
      if(g.hint&&g.hint.i!==m.i)continue
      c.beginPath()
      const [lo,hi]=m.range
      for(let i=0;i<=32;i++){const q=mix(lo,hi,i/32);c.lineTo(moonX(q),moonY(q))}
      stroke(m.ready?'#fff6ca':'#ffdc967e',ui*3)
    }
  }
  moonArt(mx,my,r,t)
  if(!sheet&&!g.atHome&&!g.leap)control('moon',mx,my,r*2.1,r*2.1,T('Move the moon','移動月亮'),null)
}
function trajectory(i,t,marked){
  const [x,y]=point(here()),[tx,ty]=point(i)
  for(let j=1;j<10;j++){
    const a=j*.095+.026
    const xx=mix(x,tx,a),yy=mix(y,ty,a)-4*a*(1-a)*jumpHeight(y,ty)
    if(Math.hypot(x-xx,y-yy)<73)continue
    const d=2.4+sin(j*.8-t*4)
    circle(xx,yy,d*1.26,marked?'#fff1ac':'#ebfffe','#133455a6',1.4)
  }
}
function jumpHeight(y,ty){return min(145,85+abs(ty-y)*.32)}
function marker(x,y,t,chosen){
  const s=portrait?1.55:1
  c.save();c.translate(x,y+4*sin(4*t));c.scale(s,s)
  c.lineJoin='round'
  const d='M-12 -6 L0 3 L12 -6'
  path(d,null,'#102540',8);path(d,null,chosen?'#ffdf81':'#ffffff',4.3)
  if(chosen){path('M-9 -16L0 -10L9 -16',null,'#102540',7);path('M-9 -16L0 -10L9 -16',null,'#ffe6a3',3.6)}
  c.restore()
}
function catAndFerries(t){
  const g=trip,l=g.l,origin=here(),current=point(origin),size=portrait?1.18:H<780?.91:1
  const goal=l.last
  if(!g.leap&&!g.atHome){
    for(const i of g.ready)trajectory(i,t,i===selected)
  }
  for(let i=1;i<goal;i++){
    const on=i===origin&&!g.leap
    if(g.path.includes(i)&&!on)continue
    const [x,y]=point(i),p=l.points[i],active=g.ready.includes(i)&&!g.leap
    const hot=active&&(selected===i||hoverID==='go'+i)
    if(!g.leap&&!on){
      const col=active?'#ffefc3bd':'#b4e3ec70'
      c.beginPath();c.moveTo(p[0]-abs(p[2]),y+27);c.lineTo(p[0]+abs(p[2]),y+27)
      c.setLineDash([2.5,8]);stroke(col,2.5);c.setLineDash([])
      for(let k of [-1,1])circle(p[0]+k*p[2],y+27,3.4,col)
    }
    fish(x,y+(on?1:sin(t*2.2+i)*3),size*(hot?1.08:1),p[2]>0?-1:1,t+i,on?'lit':active?'near':'far')
    if(active)marker(x,y-15,t,hot)
    if(!g.leap&&!on&&!sheet)control('go'+i,x-14*Math.sign(-p[2]),y+21,188*size,131*size,
      T('Fish ','魚 ')+i+(active?T(' · jump','・跳躍'):T(' · out of reach','・距離太遠')),()=>jump(i))
  }
  const starOpen=!g.got&&(!g.path.includes(l.host)||origin===l.host&&!g.leap)
  if(starOpen){
    let x=l.star,y=Y(l.points[l.host][1])-59*size+sin(2.5*t)*4
    halo(x,y,54,'#ffbb22',.95);circle(x,y,21*size,'#bd742aa8','#ffe491b0',1.6)
    star(x,y,29*size,'#ffcf4e');star(x,y,18*size,'#fffdec')
    star(x-16,y-20,7,'#fff9d4');star(x+19,y+12,6,'#fff9d4')
  }
  if(!g.leap&&!g.atHome){
    const [x,y]=point(goal)
    if(g.ready.includes(goal)){
      halo(x,y-16,105,'#ffef89',.57)
      marker(x,y-30,t,true)
      for(let i=0;i<4;i++)star(x-33+i*21,y-6-abs(sin(t*2+i))*13,7,'#fff3a7')
    }
    if(!sheet)control('go'+goal,1292,y-53,300,203,T('Jump to the window','跳到窗邊'),()=>jump(goal))
  }
  for(const f of g.flocks){
    if(still)continue
    const [x,y]=point(f.p,f.q),u=clamp(f.t/1.44)
    c.save();c.globalAlpha=1-u*u
    const fx=mix(x,moonX(g.q),u*u),fy=mix(y,moonY(g.q),u)
    c.translate(fx,fy);c.rotate((fx>x?-1:1)*sin(u*PI)*.55)
    fish(0,0,(1-.91*u)*size,fx>x?1:-1,t+u*2,'lit')
    c.restore()
  }
  let [x,y]=current,pose=g.land?'land':!origin&&g.idle>2.2?'sit':'idle',phase=g.land?1-g.land/.23:0
  const catSize=74*size
  if(g.leap){
    const [tx,ty]=point(g.leap.to)
    const u=clamp(g.leap.elapsed/g.leap.dur)
    x=mix(x,tx,u);y=mix(y,ty,u)-4*u*(1-u)*jumpHeight(y,ty)
    phase=u;pose='leap'
  }else if(g.atHome){
    const walk=clamp((g.atHome-.17)/.93)
    x+=walk*125
    if(walk>0){pose=walk<1?'walk':'sit';phase=walk*125/(catSize*1.55)}
  }
  if(!g.leap){
    c.beginPath();c.ellipse(x,y+1,44*size,5*size,0,0,TAU);c.fillStyle='#0209198f';c.fill()
  }
  drawCat(c,x,y,catSize,g.atHome>1.18?-1:g.facing,pose,t,phase)
  for(const p of g.particles){
    star(p.x,p.y,p.life*6,'#ffe78d')
  }
}
