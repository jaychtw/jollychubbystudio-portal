const saveKey='jc.borrowed-moon.1'
const main=document.querySelector('main'),canvas=document.querySelector('canvas'),live=document.querySelector('#live')
const pen=canvas.getContext('2d',{alpha:false}), pictures={}
let c=pen,H=810,ratio=1,ui=1,portrait=false,still=matchMedia('(prefers-reduced-motion: reduce)').matches
let scene='title',sheet='',returnTo='',time=0,age=0,trip,scenery,focusID='',hoverID='',selected=0
let hidden=false,clickables=[],held=0,drag=null,toasts='',ttl=0,lastStatus='',lastCue=-3
let prefs={}
try{prefs=JSON.parse(localStorage.getItem(saveKey))||{}}catch{}
let lang=prefs.lang==='zh'||(prefs.lang!=='en'&&/^zh/i.test(navigator.language))?'zh':'en'
let volume=[0,.35,.7,1].includes(prefs.volume)?prefs.volume:.7
let medals=crossings.map((_,i)=>[1,2].includes(prefs.medals?.[i])?prefs.medals[i]:0)
let available=()=>medals.indexOf(0)===-1?8:medals.indexOf(0)
let stars=()=>medals.filter(m=>m===2).length
let finished=()=>medals[8]!==0
const T=(en,zh)=>lang==='zh'?zh:en
const roman=['I','II','III','IV','V','VI','VII','VIII','IX']
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({...prefs,medals,lang,volume}))}catch{}
}
function notice(message,seconds=2.1){
  ttl=seconds;toasts=message;announce(message)
}
function announce(s){
  if(s!==lastStatus){live.textContent=s;lastStatus=s}
}
function clearInput(){drag=null;held=0;hoverID='';focusID=''}
function openSheet(s){
  clearInput();sheet=s;ttl=0
  if(s==='menu'||((s==='map'||s==='help')&&scene==='play'))foley.suspend()
  else if(!s)foley.resume()
}
function switchScene(s){
  scene=s;openSheet('');age=0;selected=0
  main.setAttribute('aria-label',T('Borrowed Moon','借月'))
}
function start(index){
  if(index<0||index>available())return
  switchScene('play')
  trip={l:crossings[index],path:[0],q:0,target:0,log:[],leap:null,land:0,got:false,atHome:0,
    facing:1,flocks:[],particles:[],hint:null,idle:0,ready:[],ticket:0}
  buildScenery()
  updateMoves()
  announce(trip.l[lang]+' · '+task())
}
function undo(){
  const g=trip
  if(!g||g.atHome||!g.log.length)return
  const snapshot=g.log.pop()
  if(!g.leap)g.path.pop()
  Object.assign(g,snapshot,{leap:null,target:snapshot.q,hint:null,land:0,flocks:[],particles:[],idle:0,ticket:0})
  selected=0;clearInput();ttl=0
  updateMoves();foley.play('undo');announce(task())
}
function point(i,q=trip.q){
  const p=trip.l.points[i]
  return [at(p,q),Y(p[1])]
}
function here(){return trip.path[trip.path.length-1]}
function updateMoves(){
  const g=trip
  g.moves=choices(g.l,g.path,g.q)
  let prev=g.ready
  g.ready=g.moves.filter(m=>m.ready).map(m=>m.i)
  if(!g.ready.includes(selected))selected=g.ready[0]||0
  if(prev.join(',')!==g.ready.join(',')&&!g.leap)announce(task())
  if(g.ready.some(i=>!prev.includes(i))&&time-lastCue>.38&&!g.leap){
    foley.play('ready',selected?point(selected)[0]/720-1:0);lastCue=time
  }
}
function moveMoon(q,immediate){
  const g=trip
  if(g.leap||g.atHome||sheet)return
  g.target=clamp(q,-1,1)
  if(!here())g.idle=0
  if(immediate)setMoon(g.target)
}
function setMoon(t){
  const g=trip,lo=min(g.q,t),hi=max(g.q,t)
  if(!still&&Math.abs(t-g.q)>.004 && g.particles.length<100){
    const mx=moonX(g.q),my=moonY(g.q)
    for(let i=0;i<2;i++){
      const a=Math.random()*TAU
      g.particles.push({x:mx+cos(a)*73,y:my+sin(a)*73,dx:cos(a)*19,dy:sin(a)*19,life:.39+Math.random()*.4})
    }
  }
  g.q=t;ttl=0
  if(here()===g.l.host&&!g.got){
    let a=point(here(),lo)[0],b=point(here(),hi)[0]
    if(g.l.star>=min(a,b)-36&&g.l.star<=max(a,b)+36)collect()
  }
  updateMoves()
}
function collect(){
  const g=trip
  g.got=true;g.ticket=1
  burst(g.l.star,Y(g.l.points[g.l.host][1])-55,23);foley.play('star',g.l.star/720-1)
  announce(T('Star caught','摘到星星了'))
}
function burst(x,y,n){
  if(still)return
  for(let i=0;i<n;i++){
    let a=Math.random()*TAU,r=35+Math.random()*100
    trip.particles.push({x,y,dx:cos(a)*r,dy:sin(a)*r-55,life:.55+Math.random()*.6})
  }
}
function hint(){
  const g=trip
  if(g.atHome||g.leap)return
  ttl=0;g.hint=nextStep(g.l,g.path)
  if(!g.hint){notice(T('No route from here. Undo a jump.','這條路走不通了，請退回上一步。'),3);return}
  const {i,range}=g.hint
  moveMoon((range[0]+range[1])/2,false)
  selected=i
}
function jump(i){
  const g=trip
  if(g.atHome||g.leap||sheet||!i||i===here())return
  const end=i===g.l.last
  if(!g.ready.includes(i)){
    const opt=g.moves.find(m=>m.i===i)
    if(opt)notice(g.q<opt.range[0]?T('Move the moon farther right.','把月亮再往右移。'):T('Move the moon farther left.','把月亮再往左移。'))
    else if(!g.moves.length)notice(task())
    else if(end)notice(T('Wake every fish before you leave.','先喚醒所有的魚，才能離開。'))
    else notice(T('Too far. Try another fish.','太遠了，試試別條魚。'))
    return
  }
  held=0;drag=null;g.target=g.q;ttl=0
  g.log.push({q:g.q,got:g.got,facing:g.facing})
  const [x,y]=point(here()),[tx,ty]=point(i)
  g.hint=null;g.facing=tx<x?-1:1
  g.leap={from:here(),to:i,elapsed:0,dur:still?.16:.45+Math.hypot(tx-x,ty-y)*.00048}
  foley.play('jump',x/720-1)
  if(here()){
    g.flocks.push({p:here(),q:g.q,t:0})
    burst(x,y,12);foley.play('release',x/720-1)
  }
}
function land(){
  const g=trip,{to}=g.leap,[x,y]=point(to)
  g.path.push(to);g.leap=null;g.land=.23;g.idle=0;selected=0
  burst(x,y,12);foley.play('land',x/720-1)
  if(to===g.l.last){
    g.atHome=.001;g.facing=1;g.ready=[];g.moves=[]
    medals[g.l.index]=max(medals[g.l.index],g.got?2:1);save()
    foley.play('home');announce(T('Crossing complete','順利抵達'))
  }else{
    setMoon(g.q)
    announce(task())
  }
}
function step(dt){
  if(sheet||hidden)return
  time+=dt;age+=dt;ttl=max(0,ttl-dt)
  if(scene!=='play')return
  const g=trip
  g.idle+=dt
  g.land=max(0,g.land-dt);g.ticket=max(0,g.ticket-dt)
  for(const f of g.flocks)f.t+=dt
  g.flocks=g.flocks.filter(f=>f.t<1.45)
  for(const p of g.particles){p.x+=dt*p.dx;p.y+=dt*p.dy;p.dy+=67*dt;p.life-=dt}
  g.particles=g.particles.filter(p=>p.life>0)
  if(g.atHome){
    g.atHome+=dt
    if(g.atHome>(still?.55:1.65)){
      if(g.l.index===8){switchScene('end');foley.play('purr')}
      else {openSheet('won');announce(bedtime[g.l.index][lang].join(' '))}
    }
  }else if(g.leap){
    g.leap.elapsed+=dt
    if(g.leap.elapsed>=g.leap.dur)land()
  }else{
    if(held)g.target=clamp(g.target+held*dt*1.38,-1,1)
    if(g.q!==g.target){
      setMoon(g.q+clamp(g.target-g.q,-dt*3.9,dt*3.9))
      if(g.hint&&g.ready.includes(g.hint.i))selected=g.hint.i
    }
  }
}
function task(){
  const g=trip,n=g.l.index,aboard=here(),last=g.path.length===g.l.last
  if(g.atHome)return T('Safe and sound','平安抵達')
  if(g.leap)return ''
  if(!g.moves.length)return T('A dead end. Undo your last jump.','走不通了，退回上一步吧。')
  if(g.hint&&g.ready.includes(g.hint.i))return T('Jump to the marked spot.','跳到標記的位置。')
  if(n===2&&aboard===2&&!g.got)return T('Ride through the star to catch it.','騎著魚穿過星星，就能摘下它。')
  if(g.ready.length){
    if(last)return T('Jump to the window.','跳到窗邊吧。')
    if(n===0)return T('Tap the glowing fish to jump.','點發光的魚，跳到牠背上。')
    return g.ready.length>1?T('Choose a glowing fish.','選一條發光的魚。'):T('Jump to the glowing fish.','跳到發光的魚背上。')
  }
  if(n===0)return aboard?T('Drag the moon left to ride the fish.','把月亮往左拉，搭魚回家。'):T('Drag the moon to the right.','把月亮往右拉。')
  if(n===1&&!aboard)return T('Wake both fish before you leave.','喚醒兩條魚，再跳到窗邊。')
  if(n===3&&!aboard)return T('Each fish carries you only once.','每條魚只能載你一次。')
  if(last)return T('Ride closer to the window.','往窗邊靠近。')
  return T('Move the moon to bring a fish close.','移動月亮，讓魚靠近你。')
}
