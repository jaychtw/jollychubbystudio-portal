/* All quantities use metres and seconds. No rendering or input dependency. */
(function(api){
'use strict';
const {max,min,hypot,PI,sin,atan2,cos,exp}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v));
const seasons=['Spring','Summer','Autumn','Winter'],breeds=['Blonde','Red','Swallow-Bellied','Black'];
const tags=['Mud-Cooled','Acorn Tank','Tokaj Sprinter','Sheep Whisperer','Snow Slider'];
const key='jc.magnificent-mangalica.1';
function makeGame({store,field=()=>null,signal=()=>{},reduce=false,zh=false}={}){
 let saved={};
 try{saved=JSON.parse(store.getItem(key))||{}}catch{}
 let records=Array.isArray(saved.records)?saved.records.filter(r=>r&&typeof r.initials==='string'&&Number.isFinite(r.distanceMeters)&&r.distanceMeters>=0&&seasons.includes(r.season)&&breeds.includes(r.breed)&&tags.includes(r.prepTag)):[];
 const prefs={zh:saved.zh??zh,reduce:saved.reduce??reduce,mute:!!saved.mute,assist:!!saved.assist};
 const best=seasons.map((s,i)=>max(0,...records.filter(r=>r.season===s).map(r=>r.distanceMeters),Number(saved.best?.[i])||0));
 const g={state:'menu',panel:'',back:'',prefs,season:0,breed:0,unlocked:!!saved.unlocked||max(...best)>=450,best,tab:-1,initials:String(saved.initials||'MAG').slice(0,3),persistent:!!store,time:0,age:0,touch:false};
 function persist(){
  try{store.setItem(key,JSON.stringify({...prefs,best,records,initials:g.initials,unlocked:g.unlocked}))}
  catch{g.persistent=false}
 }
 function board(index=-1){return records.filter(r=>index<0||r.season===seasons[index]).sort((a,b)=>b.distanceMeters-a.distanceMeters||a.timestamp-b.timestamp).slice(0,10)}
 function reset(){
  Object.assign(g,{x:0,z:0,yaw:-.19,phase:0,move:0,speed:0,distance:0,heat:0,stamina:.4,boost:0,shield:g.season===3,mud:false,zen:false,bark:false,task:null,near:null,target:null,elapsed:0,left:60,age:0,flash:0,notice:'',noteTime:0,slide:0,flop:0,slideMeters:0,slideStart:0,assistWait:0,record:false,newLegend:false,signed:false,lastKey:'',since:2,prev:g.best[g.season],tag:1,acorns:0,rec:null});
 }
 reset();
 function change(state){g.state=state;g.age=0;g.panel='';g.back='';signal('state',state)}
 function modal(p){
  if(p==='guide'||p==='board')g.back=g.panel;
  else g.back='';
  g.panel=p;signal('panel',p)
 }
 function note(id,duration=1.35){g.notice=id;g.noteTime=duration;signal('note',id)}
 function start(){if(g.breed===3&&!g.unlocked)return;reset();change('prep');locate()}
 function launch(){
  if(g.state!=='prep'||g.panel)return;
  g.target=g.near=g.task=null;g.x=g.z=g.move=g.phase=g.noteTime=0;
  g.cap=13.55*[1,1.08,1,.94][g.season]*(g.bark?1.08:1)*(g.breed===3?1.12:1);
  g.speed=g.cap*(.24+.76*g.boost)*(g.breed===1?.92:1);
  g.since=0;g.lastKey='';g.prev=best[g.season];g.tag=g.season===3?4:g.zen?3:g.shield?0:g.boost>=.75?2:1;
  change('run');signal('sfx','launch');
  if(g.boost>0)note('launch',1)
 }
 function mash(code='Space'){
  if(g.panel||g.state!=='run'||g.since<.054)return;
  if(code==='KeyA'||code==='KeyD'){if(code===g.lastKey)return;g.lastKey=code}
  else g.lastKey='';
  g.since=0;g.flash=1;
  const ratio=g.speed/g.cap;
  g.speed=min(g.cap,g.speed+(1.54-.50*ratio)*(g.breed===1?.923:1));
 }
 function eligible(i){
  if(!i||i.used)return false;
  if(i.type==='mud')return !g.mud;
  if(i.type==='cellar')return !g.shield;
  if(i.type==='oak')return !i.scratched;
  if(i.type==='sheep')return !g.zen;
  if(i.type==='grape')return g.boost<1;
  return g.stamina<.999
 }
 function locate(){
  let near=null,score=Infinity;
  for(let i of field()?.items||[]){
   if(!eligible(i))continue;
   const dx=i.x-g.x,dz=i.z-g.z,d=hypot(dx,dz),cost=d-.27*(cos(g.yaw)*dx-sin(g.yaw)*dz);
   if(d<(i.type==='mud'?1.48:1.27)&&cost<score){score=cost;near=i}
  }
  g.near=near;
 }
 function interact(i=g.near){
  if(g.state!=='prep'||g.panel||g.task||!eligible(i))return;
  g.target=null;
  const id=i.type,dx=i.x-g.x,dz=i.z-g.z,from=g.yaw;
  if(hypot(dx,dz)>.05)g.yaw=atan2(-dz,dx);
  g.task={id,t:0,duration:({sheep:1.62,mud:1.66,oak:1.33,cellar:1.02})[id]||.79};
  g.move=0;
  switch(id){
   case 'mud':g.shield=g.mud=true;g.task.bath=[g.x,g.z,dx,dz];break;
   case 'cellar':g.shield=true;break;
   case 'sheep':g.zen=true;break;
   case 'oak':g.bark=i.scratched=true;field().drop(i.x,i.z);break;
   case 'grape':g.boost=min(1,g.boost+.25);i.used=true;break;
   default:g.stamina=min(1,g.stamina+(id==='truffle'?.38:.16));g.acorns++;i.used=true;
  }
  if(i.used){
   // Reserve the reward immediately. Keep the food on screen until contact.
   const angle=g.yaw-from;
   Object.assign(g.task,{food:i,from,turn:atan2(sin(angle),cos(angle))});
   g.yaw=from;i.pendingBite=true;
  }else{signal('sfx',id);signal('burst',i);note(id)}
  locate()
 }
 function aim(x,z,item){if(g.state==='prep'&&!g.panel)g.target={x,z,item}}
 function prep(dt,input){
  g.left=max(0,g.left-dt);
  if(g.left<1e-8){g.left=0;launch();return}
  if(g.task){
   const a=g.task;a.t+=dt;
   if(a.food){
    const phase=a.t/a.duration,k=clamp(phase/.3);
    g.yaw=a.from+a.turn*k*k*(3-2*k);
    if(phase>=.34&&a.food.pendingBite){
     a.food.pendingBite=false;
     signal('sfx',a.id);signal('burst',a.food);note(a.id)
    }
   }
   if(a.bath){
    const [x,z,dx,dz]=a.bath,u=clamp(a.t*2.4),k=u*u*(3-2*u);
    g.x=x+dx*k;g.z=z+dz*k
   }
   if(a.t>=a.duration)g.task=null;else return
  }
  let x=input.x||0,z=input.z||0;
  if(x||z)g.target=null;
  if(g.target){
   const {x:tx,z:tz,item}=g.target;x=tx-g.x;z=tz-g.z;
   const length=hypot(x,z);
   if(length<(item?(item.type==='mud'?.21:.83):.052)){
    g.target=null;if(item)interact(item);x=z=0;
   }else{x/=length;z/=length}
  }
  // Use the tangent to skirt the trunk and the grazing sheep on point-and-walk routes.
  const obstacles=field().obstacles||[];
  if(g.target)for(const [ox,oz,r] of obstacles){
   const dx=ox-g.x,dz=oz-g.z,d=hypot(dx,dz),along=dx*x+dz*z,side=x*dz-z*dx;
   if(along>0&&d<r+.46&&Math.abs(side)<r&&hypot(g.target.x-g.x,g.target.z-g.z)>along){
    const dir=side>=0?1:-1;x=dir*dz/d;z=-dir*dx/d
   }
  }
  const l=hypot(x,z),rush=input.rush&&g.stamina>0;
  const step=(rush?3.45:1.51)*dt/max(1,l);
  const bounds=field().bounds,px=g.x,pz=g.z;
  g.x=clamp(px+step*x,bounds[0],bounds[1]);g.z=clamp(pz+step*z,bounds[2],bounds[3]);
  for(const [ox,oz,r] of obstacles){
   const dx=g.x-ox,dz=g.z-oz,d=hypot(dx,dz);
   if(d<r){g.x=clamp(ox+r*dx/d,bounds[0],bounds[1]);g.z=clamp(oz+r*dz/d,bounds[2],bounds[3])}
  }
  const moved=hypot(g.x-px,g.z-pz);
  if(l>.02){const a=atan2(-z,x)-g.yaw;g.yaw+=atan2(sin(a),cos(a))*(1-exp(-dt*13))}
  if(rush)g.stamina=max(0,g.stamina-moved*.021);
  g.move+=((moved/dt)/3.45-g.move)*(1-exp(-dt*18));
  stride(moved/(rush?1.28:.89),2);locate()
 }
 function stride(d,n){
  const old=Math.floor(g.phase*n);g.phase+=d;
  if(Math.floor(g.phase*n)!==old)signal('sfx','step');
  g.phase%=1
 }
 function run(dt,input){
  g.since+=dt;g.assistWait-=dt;
  if(input.held&&prefs.assist&&g.assistWait<=0){mash();g.assistWait=.205}
  const ratio=g.speed/g.cap;
  g.speed=max(0,g.speed-dt*(1.78+2.97*ratio+(g.since>.58?1.49:0)));
  g.distance+=dt*g.speed;stride(dt*g.speed/(2.68+.74*ratio),2);
  if(g.season!==3){
   const rise=(g.season===1?.36:g.season===2?.134:.18)*(g.zen?.57:1)*(g.breed===2?.71:1);
   g.heat=clamp(g.heat+dt*(ratio>.868?rise:-.34));
  }
  const stress=clamp((g.heat-.72)/.28)*(g.season===1?1.05:.465)*(g.shield?.11:1)*(g.breed===2?.56:1);
  const cost=(.017+.0078*ratio*ratio)*(1+stress)*(g.breed===2?.85:g.breed===1?1/1.15:1);
  g.stamina=max(0,g.stamina-dt*cost);
  if(g.stamina<=0){
   g.slideStart=g.distance;g.initialSpeed=g.speed;
   const coast=clamp((10+21*ratio*ratio)*(g.breed===1?1.28:1),10,40)*(g.season===3?1.6:1)*min(1,g.speed/5);
   g.coast=coast;g.duration=g.speed>.001?2*coast/g.speed:.45;
   g.notice='';g.noteTime=0;change('slide');signal('sfx','slide');
  }
 }
 function slide(dt){
  const f=clamp(g.age/g.duration);
  g.speed=g.initialSpeed*(1-f);g.slideMeters=g.coast*f*(2-f);
  g.distance=g.slideStart+g.slideMeters;
  g.slide=clamp(g.age*2.8);g.flop=sin(PI*clamp(g.age*1.82))*.74;
  if(f>=1){
   g.speed=0;g.slide=1;g.record=Math.floor(g.distance)>g.prev;
   best[g.season]=max(g.prev,Math.floor(g.distance));persist();
   change('finish');signal('sfx','land');
  }
 }
 function sign(){
  if(g.state!=='result'||g.signed)return;
  g.initials=g.initials.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)||'MAG';
  const r=g.rec={initials:g.initials,distanceMeters:Math.floor(g.distance),breed:breeds[g.breed],season:seasons[g.season],prepTag:tags[g.tag],timestamp:Date.now()};
  g.signed=true;records.push(r);records=seasons.flatMap((_,i)=>board(i));persist();signal('sfx','record')
 }
 function act(id){
  if(['zh','reduce','mute','assist'].includes(id)){prefs[id]=!prefs[id];persist();signal('prefs',id);return}
  if(id.startsWith('go:')&&g.panel==='map'){
   const i=field().items[+id.slice(3)];modal('');if(eligible(i))aim(i.x,i.z,i);return
  }
  if(id.startsWith('tab')){g.tab=+id.slice(3);return}
  switch(id){
   case 'back':modal(g.back);break;
   case 'board':g.tab=-1;modal('board');break;
   case 'guide':modal('guide');break;
   case 'map':if(g.state==='prep'&&!g.panel)modal('map');break;
   case 'pause':if(['prep','run','slide'].includes(g.state)&&!g.panel)modal('pause');break;
   case 'home':reset();change('menu');break;
   case 'breed-':case 'breed+':g.breed=(g.breed+(id.endsWith('+')?1:3))%4;break;
   case 'season-':case 'season+':g.season=(g.season+(id.endsWith('+')?1:3))%4;signal('season');break;
   case 'start':start();break;
   case 'launch':launch();break;
   case 'use':interact();break;
   case 'mash':mash();break;
   case 'save':sign();break;
  }
 }
 function tick(delta,input={}){
  if(g.panel)return;
  let remaining=delta;
  while(remaining>1e-8){
   const dt=min(1/90,remaining);remaining-=dt;
   g.time+=dt;g.age+=dt;g.flash=max(0,g.flash-dt*5.9);g.noteTime=max(0,g.noteTime-dt);
   if(g.state==='prep')prep(dt,input);
   else if(g.state==='run')run(dt,input);
   else if(g.state==='slide')slide(dt);
   else if(g.state==='finish'){
    g.flop=.45*clamp(g.age*3)+.39*sin(PI*clamp(g.age*2.9));
    if(g.age>=1.66){change('result');if(g.record)signal('sfx','record')}
   }
   if(g.distance>=450&&!g.unlocked){
    g.newLegend=g.unlocked=true;persist();note('legend',3.6);signal('sfx','unlock')
   }
  }
 }
 return {g,act,tick,mash,aim,eligible,board,seasons,breeds,tags}
}
api.makeGame=makeGame;
})(typeof window==='undefined'?module.exports:window);
