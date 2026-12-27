// Time is minutes after midnight. All action phases run in real seconds.
const ROUNDS=[
 [[3,270],[4,300]],
 [[1,260],[4,282,'H'],[5,320],[2,348,'H']],
 [[2,260],[5,284],[3,307,'H'],[6,333],[1,364]],
 [[3,257,'V'],[1,277,'H'],[5,300],[4,322,'V'],[6,344,'H'],[2,372,'V']],
 [[5,260,'V'],[6,260,'H'],[2,279],[1,282,'V'],[4,301,'H'],[3,302,'V']]
];
const money=g=>g.base+g.bonus+g.streak+g.tips-g.damage-g.fines-g.docks;
const stamp=m=>Math.floor(m/60)+':'+String(Math.floor(m)%60).padStart(2,'0');
const due=(j,m)=>j&&!j.result&&m>=j.at-j.span&&m<j.at+j.span+1;
const PEA_HITS={barrel:3,crate:3,lamp:2,post:4,standard:4,nest:1,sign:2,milk:1,tree:2};
function makeGame(a,hands,sound,onEnd,onMedal){
 const T=THREE,V=(...v)=>new T.Vector3(...v),{camera,scene,bobby}=a,hero=camera.position;
 const clamp=(x,b,c)=>Math.max(b,Math.min(c,x)),sfx=(name,q)=>sound.play(name,q?clamp((q.pos.x-hero.x)*Math.cos(g.yaw)/5+(hero.z-q.pos.z)*Math.sin(g.yaw)/5,-1,1):0);
 let g={},fx=[],trails=[],projectiles=[],wait=[],speed=V(),kit=[],puffGeo=new T.TetrahedronGeometry(1,0);
 const street=makeStreet(a,g,sfx);
 const puffMats={},ballGeo=new T.SphereGeometry(.046,7,6),peaMat=new T.MeshBasicMaterial({color:0xe1e777});
 function start(day=1,gear=[],reduced=false){
  kit=gear;let maxAmmo=gear.includes(2)?80:50;
  for(let x of [...fx,...trails,...projectiles])scene.remove(x.m);

  fx=[];trails=[];projectiles=[];wait=[];
  street.reset();a.reset();speed.setScalar(0);hero.set(0,1.68,11.18);
  let jobs=ROUNDS[day-1].map(([id,at,type])=>({id,at,type,span:type==='V'?5:10,primed:false,result:''}));
  Object.assign(g,{day,jobs,reason:null,net:0,reduce:reduced,t:0,min:240,base:0,bonus:0,streak:0,tips:0,damage:0,fines:0,docks:0,combo:0,rage:0,riot:false,wanted:false,swirl:0,
   sweep:0,charge:0,lock:0,nextTwirl:0,walk:0,yaw:0,pitch:-.079,kick:0,ammo:maxAmmo,maxAmmo,wrong:0,badShots:0,hitTypes:new Set(),projectiles,pops:[],toasts:[],stamp:null,
   ready:false,step:0,wet:0,cloth:0,lastTip:-10,alert:0,stun:0,done:false,cut:0,toss:0,dx:0,dy:0,entered:false,catTime:0,hot:false,fast:false,pace:1,rumble:0,task:jobs[0],hit:null});
  a.windows.forEach(q=>{q.job=jobs.find(j=>j.id===q.id);q.lastPea=-5;q.lastRiot=0});
  follow();g.hit=a.aim()
 }
 function follow(){
  camera.rotation.set(clamp(g.pitch+g.kick,-1.32,1.27),g.yaw,g.reduce?0:g.rumble*.038*Math.sin(g.t*46),'YXZ');
  camera.updateMatrixWorld()
 }
 function turn(dx,dy,immediate=true){
  if(g.cut||g.done)return;
  let gain=g.stun>g.t?.55:1;
  g.dx=dx*gain;g.dy=dy*gain;
  g.yaw-=g.dx;g.pitch=clamp(g.pitch-g.dy,-1.29,1.22);
  if(immediate)follow()
 }
 function medal(id){
  if(onMedal(id)){sfx('medal');g.toasts.push({id,expire:g.t+4.6});g.toasts=g.toasts.slice(-3)}
 }
 function pop(en,zh,pt=null,col='#ffedab',life=1.42){
  g.pops.push({en,zh,pos:pt?.clone(),col,start:g.t,life});g.pops=g.pops.slice(-5)
 }
 const note=(en,zh,life=2.5)=>g.stamp={en,zh,end:g.t+life};
 const later=(dt,action)=>wait.push([g.t+dt,action]);
 function puff(at,n,color,size=.08,force=2.8){
  let mat=puffMats[color]??=new T.MeshBasicMaterial({color});
  for(let i=0;i<(g.reduce?n*.35:n)&&fx.length<136;i++){
   let m=new T.Mesh(puffGeo,mat);scene.add(m);m.position.copy(at);m.scale.set(size*.67,size*(.41+Math.random()),size*.28);
   fx.push({m,vel:V(Math.random()-.5,Math.random()*.97,Math.random()-.5).multiplyScalar(force),end:g.t+.46+Math.random()*.5})
  }
 }
 function react(q,mode,throwIt=false,length=4.8){
  q.mode=mode;q.trigger=g.t;q.thrown=!throwIt;q.duration=length;sfx('open',q);
  let t=q.trigger;later(.31,()=>{if(t===q.trigger)sfx(({wake:'yawn',sleep:'snore',laugh:'coin',late:'alarm'})[mode]||'angry',q)});
  later(length-.31,()=>{if(t===q.trigger&&!g.riot)sfx('shut',q)})
 }
 function rage(n,q){
  g.rage=Math.min(100,g.rage+n*((g.day===4&&q?.id===5)?2:1));
  if(g.rage>=100&&!g.riot){
   g.riot=true;sfx('riot');g.combo=0;
   for(let w of a.windows){react(w,'angry',true);w.lastRiot=g.t+1.8+w.id*.29}
   note('RIOT! Run back to the station!','暴動啦！快跑回報到站！',4);if(g.wanted)medal(10)
  }
 }
 function send(m,from,to,length,height,cb,kind=''){
  scene.add(m);m.position.copy(from);trails.push({m,from,to,t:0,length,height,cb,kind})
 }
 function pay(q,amount){
  let from=q.pos.clone();from.x-=q.side*.62;from.y-=.16;
  let m=createProp('coin');m.scale.setScalar(1.48);let end=hero.clone().addScaledVector(camera.getWorldDirection(V()),.5);end.y-=.28;
  send(m,from,end,.68,.67,()=>sfx('coin'),'coin');puff(from,12,0xffda62,.049);
  pop('+'+amount+'p','+'+amount+'p',from,'#b2ff94')
 }
 function finishJob(q,how){
  let j=q.job;if(!j||j.result)return;
  j.result=how;
  if(how==='ok'){
   g.combo++;g.wrong=0;let wages=j.type==='V'?20:10,extra=Math.abs(Math.floor(g.min)-j.at)<=2?2:0,bonus=(g.combo-1)*2;
   g.base+=wages;g.bonus+=extra;g.streak+=bonus;react(q,'wake',false,6);
   later(.74,()=>pay(q,wages+extra+bonus));
   note('Unit '+q.id+' is up!  +'+wages+'p'+(extra?'  •  Perfect +2p':''),'第 '+q.id+' 戶起床了！ +'+wages+'p'+(extra?'  •  準時 +2p':''))
  }else if(how==='late'){
   g.combo=0;react(q,'late');pop('LATE!','遲到了！',q.pos,'#ffae78');note('Unit '+q.id+' overslept. No pay.','第 '+q.id+' 戶睡過頭了，拿不到工錢。')
  }else{
   g.combo=0;g.docks+=5;pop('EARLY!  −5p','太早了！ −5p',q.pos,'#ff9d78');react(q,'angry',true);rage(18,q)
  }
  g.task=g.jobs.find(j=>!j.result);if(!g.task){g.ready=true;g.entered=hero.z<10.44||Math.abs(hero.x)>1.94;note('Route complete. Head back or stay for mischief.','叫醒任務結束。回站結帳，或留下來搗蛋。',3.6)}
 }
 function shatter(q){
  if(q.broken)return;q.broken=true;g.damage+=5;g.combo=0;
  puff(q.pos,23,0xa5e6ff);sfx('glass',q);pop('CRASH!  −5p','鏗鏘！ −5p',q.pos,'#ffb595');rage(14,q);
  if(a.windows.every(w=>w.broken))medal(7)
 }
 function disturb(q,kind){
  let j=q.job,daytime=g.min>=390;
  if(kind==='shoot'){q.hits=g.t-q.lastPea<.84?q.hits+1:1;q.lastPea=g.t}
  if((kind==='whack'&&!kit.includes(0))||q.hits>=(kit.includes(0)?6:3)){
   shatter(q);q.hits=0
  }
  if(j&&!j.result){
   if(!due(j,g.min))return finishJob(q,'early');
   if(j.type==='H'&&!(j.primed&&kind==='shoot')){
    j.primed=j.primed||kind==='tap'||kind==='whack';
    react(q,'sleep',false,2);note(j.primed?'Still snoring! Fire a pea now.':'Heavy sleeper. Tap with the pole first.',j.primed?'還在打呼！快射一顆豌豆。':'熟睡中，先用竹竿輕敲。');return
   }
   return finishJob(q,'ok')
  }
  if(q.mode&&g.t-q.trigger<1.02&&kind!=='chain'){if(kind==='shoot')rage(2,q);return}
  g.combo=0;g.wrong++;if(g.wrong>=5)medal(0);if(kind==='shoot'&&++g.badShots>=3)medal(1);
  let night=daytime&&q.id===6;
  react(q,!daytime||night?'angry':['breakfast','shave','argue'][(q.id-1)%3],true);
  if(night)note('Night shift! Let him sleep.','他剛下夜班！讓他睡吧。');
  pop(night?'KEEP IT DOWN!':daytime?['MY TEA!','MY CHIN!','WHAT NOW?'][(q.id-1)%3]:['OI!','CLEAR OFF!','WHAT?!','GO AWAY!','GET LOST!','SHHH!'][q.id-1],night?'安靜點！':daytime?['我的茶！','我的下巴！','又怎麼了？'][(q.id-1)%3]:'吵死啦！',q.pos,'#ffb585');
  rage(night?(g.min>=600?58:34):12,q)
 }
 function police(q){
  g.fines+=12;g.combo=0;sfx('whistle');pop('FINE  −12p','罰款 −12p',q.pos,'#ffae88');rage(17);
  if(!g.wanted){
   g.wanted=true;bobby.root.visible=true;bobby.root.position.set(0,0,hero.z<0?11:-11);
   if(g.riot)medal(10)
  }
  note('Police! Keep moving. Lose him at the gate.','警察來了！別停下，快回大門。')
 }
 function remove(q){q.gone=true;q.model.visible=false;if(q.shade)q.shade.visible=false}
 function impact(q,kind,at,origin=hero){
  let strong=kind==='whack',pea=kind==='shoot';
  if(!q||q.gone){
   if(pea)rage(2);
   if(!q&&(at.y<=.16||Math.abs(at.x)>=3.88&&at.y<9.5||Math.abs(at.z)>=11.84&&at.y<2.53)&&at.distanceTo(origin)<27.99){
    sfx(pea?'tap':'thud',{pos:at});puff(at,strong?9:4,0xbb9e82,.029,strong?1.8:.86)
   }else if(!pea)sfx('miss');
   return
  }
  const dir=at.clone().sub(origin);dir.y=0;dir.normalize();
  if(!pea)sfx(strong?'whack':'tap',q);
  if(q.kind==='window'){if(pea)sfx('tap',q);puff(at,5,0xffe9b4,.032,1.05);disturb(q,kind);return}
  if(q.kind==='spill'||(q.kind==='crate'&&kind==='tap')){
   g.ammo=g.maxAmmo;puff(q.pos,10,0xb6b85a,.038);sfx('coin');note('Pea pouch refilled.','豌豆補滿了。');return
  }
  if(q.kind==='rooster'){
   if(g.t-q.trigger<1.5)return;q.trigger=g.t;sfx('rooster');pop('COCK-A-DOODLE-DOO!','喔喔喔！',q.pos);
   if(g.min<241)medal(2);else if(g.min<245&&Math.floor(g.min)>240)note('Upstaged by a rooster.','公雞搶走了你的工作。');
   rage(7);later(.59,()=>disturb(a.windows[1],'chain'));return
  }
  if(q.kind==='laundry'){
   q.gone=true;sfx('cloth',q);rage(3,q);
   if(pea){street.drop(q,dir,at);pop('PLUCK!','啪！',q.pos)}
   else{q.model.visible=false;g.cloth=4;note('Twirl the pole to shake it off!','轉動竹竿甩開衣物！')}
   return
  }
  // Light objects give way to a pea. Repeated shots loosen heavier fittings.
  let limit=PEA_HITS[q.kind];
  if(pea)q.hits++;
  if(!strong&&q.kind!=='milk'&&!(pea&&q.hits>=limit)){
   if(pea){sfx('thud',q);rage(1,q)}
   puff(at,6,q.kind==='tree'?0x97a152:0xc69b65,.035,1.45);
   if(q.kind==='tree')q.trigger=g.t-1.13;
   else if(q.kind!=='lamp')street.wobble(q,dir,q.kind==='standard'?.018:.092);
   if(!pea)note('Hold and release for a heavy whack.','按住再放開，即可重擊。',1.7);
   return
  }
  q.hits=0;
  if(q.kind==='lamp'||q.kind==='standard'){
   const glass=q.glass||q;
   if(q.glass)street.tip(q,dir);
   if(!glass.gone){
    remove(glass);puff(glass.pos,26,0xffd27b);sfx('glass',glass);police(q);
    if(g.min<390&&a.lamps.every(w=>w.gone))medal(5)
   }else sfx('thud',q);
   return
  }
  switch(q.kind){
   case 'barrel':
   case 'crate':{
    remove(q);street.burst(q,dir,strong);sfx('splinter',q);puff(at,12,0xdfaa60,.042,3);
    pop('CRACK!','喀嚓！',q.pos);rage(5,q);
    if(q.spill){
     g.ammo=g.maxAmmo;
     note('Pouch full. Tap the spilled peas to refill.','豌豆補滿了。輕敲地上的豌豆也能補充。')
    }
    break
   }
   case 'sign':remove(q);street.dislodge(q,dir);sfx('thud',q);rage(5,q);break;
   case 'post':street.tip(q,dir);puff(q.pos,10,0xa62e1a);police(q);break;
   case 'milk':remove(q);street.burst(q,dir,strong);puff(q.pos,15,0xfff7dd,.037);sfx('clatter',q);rage(7);
    disturb(a.windows.filter(w=>w.side===Math.sign(q.pos.x)).sort((u,v)=>Math.abs(u.pos.z-q.pos.z)-Math.abs(v.pos.z-q.pos.z))[0],'chain');break;
   case 'tree':if(g.t-q.rewardTime<2)return;q.trigger=q.rewardTime=g.t;puff(q.pos.clone().add(V(0,1,0)),32,0x99a549,.103,3.1);
    if(!a.cat.visible){a.cat.visible=true;g.catTime=g.t;rage(12);sfx('cat');pop('MIAOW!','喵嗚！',q.pos)}
    else if(q.coins++<3){g.tips++;pay(q,1)}break;
   case 'nest':remove(q);street.dislodge(q,dir);sfx('wing');rage(8);pop('FLAP!','撲啦！',q.pos);puff(q.pos,18,0xc8b38e);
    for(let i=0;i<6;i++)later(i*.125,()=>{let v=camera.getWorldDirection(V());let bird=createProp('pigeon');let goal=hero.clone().addScaledVector(v,-2.1);goal.y+=Math.random()*.88;goal.x+=Math.random()*1.1-.55;send(bird,q.pos,goal,1.15,.36,null,'pigeon')});
    if(a.props.filter(w=>w.kind==='nest').every(w=>w.gone))medal(6);break
  }
 }
 function act(kind){
  if(g.done||g.cut||g.lock>g.t)return;
  if(kind==='shoot'&&!g.ammo){note('Tap a crate or spilled peas to reload.','輕敲豌豆箱或地上的豌豆就能補充。');sfx('tick');return}
  let {q,dist,at}=a.aim();hands.act(kind,dist);g.charge=0;
  if(kind==='swoosh'){
   g.lock=g.t+.60;g.swirl=g.t+.65;g.cloth=0;sfx('swoosh');
   if(g.min>=390&&g.t>g.lastTip+4&&!g.riot){
    let person=a.windows.find(w=>w.mode&&w.pos.distanceTo(hero)<5.7&&g.t-w.trigger>1.1);
    if(person){react(person,'laugh');g.tips++;pay(person,1);g.lastTip=g.t}
   }
   return
  }
  if(kind==='shoot'){
   sfx('shoot');g.ammo--;g.lock=g.t+.216;
   let from=hands.muzzlePoint?.(camera)||V(-.126,-.154,-.783).applyQuaternion(camera.quaternion).add(hero);
   let pea=new T.Mesh(ballGeo,peaMat),origin=hero.clone();send(pea,from,at,clamp(dist/43,.065,.6),.04,()=>impact(q,kind,at,origin),'pea');return
  }
  let heavy=kind==='whack';g.lock=g.t+(heavy?.62:.36);
  later(heavy?.2:.12,()=>{
   let target=a.aim();
   if(target.dist>5.56){if(target.q)note('Move closer or fire a pea.','走近一點，或發射豌豆。');sfx('miss');return}
   impact(target.q,kind,target.at)
  })
 }
 const liquid=new T.MeshPhongMaterial({color:0xafdce4,specular:0xffffff,emissive:0x3f545c,shininess:100,transparent:true,opacity:.62,depthWrite:false});
 const foam=new T.MeshBasicMaterial({color:0xe1f9ff}),dropGeo=new T.SphereGeometry(1,7,5);
 function pour(){
  let p=new T.Group();
  for(let i=0;i<25;i++){
   let o=new T.Mesh(dropGeo,i%4?liquid:foam);p.add(o);
   let r=i<9?.042:i%4?.021:.011;
   o.scale.set(r,r,r*(i<9?3.79:1.83));
  }
  return p
 }
 // At each point on the trajectory the falling sheet thins and breaks into droplets.
 function spray(o,u){
  o.m.children.forEach((d,i)=>{
   let f=Math.max(0,u-(i<9?i/31:(i-9)/36)),width=(f+.12)*(i<9?.078:.41);
   d.position.lerpVectors(o.from,o.to,f).sub(o.m.position);
   d.position.x+=Math.sin(i*24.1)*width;
   d.position.z+=Math.cos(i*24.1)*width;
   d.position.y+=.295*4*f*(1-f)+Math.sin(i*53.8)*width;
   d.lookAt(o.to)
  })
 }
 function fling(q){
  const kind=['bucket','boot','clock','pin','pin','boot'][q.id-1];
  const from=V(q.side*3.12,q.h+.51,q.pos.z-q.side*.215),to=hero.clone();
  if(kind==='bucket'){from.y=q.h+.39;from.z=q.pos.z;to.y-=.18}
  else to.y-=.43
  let m=kind==='bucket'?pour():createProp(kind);scene.add(m);m.position.copy(from);if(kind!=='bucket')m.scale.setScalar(1.36);
  projectiles.push({m,kind,t:0,from,to,q,len:.84+from.distanceTo(hero)*.064});sfx(kind==='clock'?'alarm':'boot',q)
 }
 function collide(x,z,r,isCop=false){
  let p=V(clamp(x,-3.44,3.44),0,clamp(z,-11.32,11.53));
  for(let [bx,bz,rad,q] of a.blockers){
   if(q?.gone)continue;let dx=p.x-bx,dz=p.z-bz,dist=Math.hypot(dx,dz),limit=r+rad;
   if(dist>=limit)continue;
   if(isCop&&dist>0){let sign=bx>0?-1:1;p.x+=sign*.044;dx=p.x-bx;dist=Math.hypot(dx,dz)}
   let f=limit/Math.max(dist,.0001);p.x=bx+dx*f;p.z=bz+dz*f
  }
  p.x=clamp(p.x,-3.44,3.44);p.y=clamp((Math.abs(p.x)-2.41)*.62,0,.129);return p
 }
 function end(reason){
  if(g.done)return;g.done=true;g.reason=reason;
  if(reason==='station'&&g.rage===0&&g.jobs.every(j=>j.result==='ok'))medal(9);
  g.net=reason==='caught'?0:Math.max(0,money(g));onEnd(g)
 }
 function update(dt,input={}){
  if(g.done)return;g.t+=dt;
  let t=g.t,stun=g.stun>t;
  g.wet=Math.max(0,g.wet-dt);g.cloth=Math.max(0,g.cloth-dt);g.rumble=Math.max(0,g.rumble-2*dt);
  g.kick*=Math.exp(-dt*7);g.pops=g.pops.filter(x=>t<x.start+x.life);g.toasts=g.toasts.filter(x=>t<x.expire);
  if(g.cut){
   street.update(dt);
   g.cut+=dt;g.toss=clamp((g.cut-1.76)/.83,0,1);let d=clamp(g.cut/2,0,1),p=bobby.root.position;
   if(g.cut<=2.63)p.lerpVectors(g.cutFrom,g.cutTo,d);bobby.root.rotation.y=Math.atan2(hero.x-p.x,hero.z-p.z);
   bobby.update(t,d<1?2.15:0,g.toss);if(g.cut>2.63){
    let was=hero.clone();hero.lerp(V(0,1.67,10.5),dt*2.2);p.add(hero.clone().sub(was))
   }
   camera.lookAt(p.x,1.53,p.z);if(g.cut>3.66)end('noon');return
  }
  g.fast=!!input.fast&&!g.riot&&!g.wanted&&!projectiles.length;
  let rate=g.fast?(g.ready?24:7):g.pace;
  if(g.task&&g.fast&&g.jobs.some(j=>due(j,g.min)))rate=g.pace;
  g.min=Math.min(720,g.min+dt*rate);
  if(g.min>=720){
   g.cut=.001;medal(3);sfx('noon');sfx('bell');bobby.root.visible=true;
   g.cutFrom=V(0,0,hero.z>0?hero.z-5.9:hero.z+5.9);g.cutTo=hero.clone().lerp(g.cutFrom,.22);g.cutTo.y=0;
   note('NOON! Hand over the pole.','正午了！交出竹竿。',4);return
  }
  for(let j of g.jobs){
   if(!j.result&&g.min>=j.at+j.span+1)finishJob(a.windows[j.id-1],'late');
   if(due(j,g.min)&&!j.alarm){j.alarm=true;sfx('bell');note('Now knocking  •  Unit '+j.id,'該叫醒第 '+j.id+' 戶了！')}
  }
  if(g.min>=390&&!g.hot){g.hot=true;sfx('bell');note('Daylight! Mind the night worker in Unit 6.','天亮了！小心第 6 戶的夜班工人。')}
  turn(input.lookX||0,input.lookY||0,false);
  let dx=input.x||0,dz=input.z||0,mag=Math.max(Math.hypot(dx,dz),1),k=(input.run?5.61:3.26)/mag*(stun?.47:1),C=Math.cos(g.yaw),S=Math.sin(g.yaw);
  speed.lerp(V((dx*C-dz*S)*k,0,(-dz*C-dx*S)*k),1-Math.exp(-dt*15));
  let p=collide(hero.x+speed.x*dt,hero.z+speed.z*dt,.268),ds=Math.hypot(p.x-hero.x,p.z-hero.z);
  g.walk=clamp(ds/dt/3.26,0,1.4);g.step+=ds;
  if(g.step>=1){g.step%=1;sfx('steps')}
  hero.copy(p);hero.y+=1.68+(g.reduce?0:Math.sin(g.step*Math.PI*2)*.031*g.walk);
  follow();g.hit=a.aim();
  if(input.spin){
   if(t>=g.lock)act('swoosh');g.sweep+=dt;if(g.sweep>=10)medal(4)
  }else g.sweep=0;
  if(input.fire)act('shoot');
  if(input.hold)g.charge=Math.min(1,g.charge+dt*2.27);
  if(g.ready||g.riot||g.wanted){
   if(hero.z<10.38||Math.abs(hero.x)>1.95)g.entered=true;
   if((g.entered||(g.ready&&speed.z>.51))&&hero.z>10.61&&Math.abs(hero.x)<1.82)return end('station')
  }
  let passed=wait.filter(e=>e[0]<=t);wait=wait.filter(e=>e[0]>t);for(let e of passed)e[1]();
  for(let q of a.windows){
   if(q.mode&&!q.thrown&&t-q.trigger>=.74){q.thrown=true;fling(q)}
   if(g.riot&&t>=q.lastRiot){q.lastRiot=t+3.7+q.id*.109;react(q,'angry',true)}
  }
  if(g.wanted){
   let cop=bobby.root.position,to=hero.clone().sub(cop);to.y=0;g.policeDist=to.length();
   if(g.policeDist<.895)return end('caught');
   bobby.root.rotation.y=Math.atan2(to.x,to.z);to.normalize().multiplyScalar(1.54*dt);
   let next=collide(cop.x+to.x,cop.z+to.z,.31,true);let speed=next.distanceTo(cop)/dt;cop.copy(next);bobby.update(t,Math.min(2,speed),0)
  }
  for(let m of a.drops)if(m.visible&&Math.hypot(hero.x-m.position.x,hero.z-m.position.z)<.8){m.visible=false;g.tips++;sfx('coin');pop('+1p','+1p')}
  for(let i=projectiles.length-1;i>=0;i--){
   let o=projectiles[i],u=(o.t+=dt)/o.len,{kind,m}=o;
   m.position.lerpVectors(o.from,o.to,u);m.position.y+=.51*4*u*(1-u)-.11;
   if(kind==='bucket'){m.updateMatrixWorld();spray(o,u)}
   else {m.rotation.x=u*6;m.rotation.z=u*4}
   let dist=m.position.distanceTo(hero);
   if(dist<1.86&&t<=g.swirl&&kind!=='bucket'){
    projectiles.splice(i,1);sfx('parry');puff(m.position,9,0xffe475);pop('PARRY!','擋回去！');
    send(m,m.position.clone(),o.q.pos,.52,.52,()=>{if(kind==='boot')medal(4);sfx('tap');puff(o.q.pos,9,0xffdbac)},'return');continue
   }
   if(u<.99)continue;scene.remove(m);projectiles.splice(i,1);
   if(dist>1.07){
    if(kind==='bucket'){puff(V(o.to.x,.12,o.to.z),21,0xc9f6fc,.075);sfx('splash')}
    else {let ground=V(o.to.x,.12,o.to.z);send(m,m.position.clone(),ground,.32,.04,()=>sfx('hit'),'fall')}
    pop('DODGED!','閃開了！');continue}
   if(kind==='bucket'&&kit.includes(1)){pop('DRY!','滴水不沾！');sfx('parry');continue}
   g.hitTypes.add(kind);if(['bucket','boot','clock'].every(k=>g.hitTypes.has(k)))medal(8);
   if(kind==='bucket'){g.wet=2.36;sfx('splash');pop('SPLASH!','嘩啦！',null,'#92e9ff')}
   else {sfx('hit');g.stun=t+.37;if(!g.reduce){g.kick=.191;g.yaw+=o.q.side*.136;g.rumble=1}pop('BONK!','咚！',null,'#ffb97c')}
  }
  for(let i=trails.length-1;i>=0;i--){
   let o=trails[i],u=Math.min(1,(o.t+=dt)/o.length),m=o.m;
   m.position.lerpVectors(o.from,o.to,u);m.position.y+=o.height*4*u*(1-u);
   if(o.kind==='pigeon'){m.lookAt(o.to);m.userData.animate(t,1)}
   else if(o.kind==='coin'){m.rotation.y=u*13;m.scale.setScalar(1.46*(1-u*.95))}
   else m.rotation.x=u*9;
   if(u>=1){trails.splice(i,1);scene.remove(m);o.cb?.()}
  }
  street.update(dt);
  if(g.hit.q?.gone)g.hit=a.aim();
  for(let i=fx.length-1;i>=0;i--){
   let o=fx[i];o.vel.y-=9.5*dt;o.m.position.addScaledVector(o.vel,dt);o.m.rotation.x+=dt*8;
   if(t>=o.end||o.m.position.y<0){scene.remove(o.m);fx.splice(i,1)}
  }
 }
 Object.assign(g,{start,update,act,turn,follow,note});start();return g
}

