// Grid space has a 2:1 ground projection. The followers remember the turns of
// the leader rather than interpolating directly towards the party's centroid.
function makeField({art,pictures,onUse,onMenu,onAtlas,word,localize,isQuiet,isPlaying}) {
  const $=id=>document.getElementById(id), actors=$('actors'), field=$('field');
  const xPos=x=>5+x*90/19,yPos=y=>52.4+y*3.73;
  const vec={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const inside=(x,y)=>x>=0&&x<20&&y>=0&&y<8;
  const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const sizes={kevin:12.1,otto:13.25,patch:8.7,venn:12.7,elder:13,child:9.6,worker:12.2,adam:13.5,george:12.6,keeper:12,cunningham:12.9,drone:11.1,scarab:9.4,sentry:14.2,wolf:11.3,crate:7.6,relay:11.5,panel:8.2,tea:4.9,tool:5.9,scrap:5.6,lamp:6.3,emitter:8.7};
  let s,data,queue=[],goal,progress=0,sliding=false,people=[],targets=[],party=[],prev=[],trail=[],held,canvas,radar,marker,carried;
  let stride=0, lastDraw=0, lastRadar=0, attached=null;
  const scaleY=y=>.94+y*.017;
  function spawn(id,at,member=false){
    const node=document.createElement('div');
    node.className='person'+(['otto','lamp','emitter'].includes(id)?' shine':'');
    node.setAttribute('aria-hidden','true');
    const cast=document.createElement('div'),shadow=document.createElement('div'),img=document.createElement('img');
    shadow.className='shadow';cast.className='shade';img.alt='';img.draggable=false;
    node.append(cast,shadow,img);actors.append(node);
    const actor={id,node,img,cast,at,member,seed:Math.random()*6};
    people.push(actor);paint(actor,at[0],at[1],'left',0,0);
    return actor;
  }
  function paint(actor,x,y,dir,t,phase){
    const {id,node,img,cast,seed,member}=actor;
    const walking=phase>.03&&phase<.97&&!isQuiet(),back=dir==='up'&&pictures[id+'-up'];
    const key=back?id+'-up':walking&&phase>.15&&phase<.78&&pictures[id+'-step']?id+'-step':id;
    if(key!==actor.key){
      const image=pictures[key];
      if(image?.naturalHeight)actor.ratio=image.naturalWidth/image.naturalHeight;
      img.src=art(key);cast.style.backgroundImage='url("'+art(key)+'")';actor.key=key;
    }
    const flip=dir==='right'||(back&&stride%2===1);
    const h=sizes[id]*scaleY(y);
    if(actor.ratio)node.style.width=(h*.5625*actor.ratio)+'%';
    node.style.left=xPos(x)+'%';node.style.top=yPos(y)+'%';node.style.height=h+'%';
    node.style.zIndex=10+Math.round(y*15)+(member?1:0);
    const animate=member||Boolean(NAMES[id])||['drone','scarab','sentry','wolf'].includes(id);
    const bob=walking?-5.1*Math.sin(phase*Math.PI):0;
    const breathe=animate&&!isQuiet()?Math.sin(t*2.7+seed)*.008:0;
    img.style.transform='translateY('+bob+'%) scale('+(flip?-1:1)+','+(1+breathe)+')';
    cast.style.transform='skewX(' + (s.loc==='ridge'?39:-46+Math.sin(t*.23)*2) + 'deg) scale('+(flip?-1:1)+',.205)';
    actor.x=x;actor.y=y;actor.dir=dir;
  }
  function setup(scene,state,carrying=false){
    s=scene;data=state;carried=carrying;
    actors.replaceChildren();
    reset();people=[];targets=[];party=[];attached=null;
    const step=current(), [x,y]=data.pos;
    const sign=x>9?-1:1;
    const dir=sign>0?'left':'right';
    let row=Array.from({length:7},(_,i)=>[x+sign*i,y,dir]);
    trail=data.trail?.length===7&&same(row[0],data.trail[0])?data.trail.map(p=>p.slice()):row;
    s.party.forEach((id,i)=>{let p=trail[i*2];party.push(spawn(id,p,true))});
    if(carried)attached=spawn('crate',[x,y]);
    const objects=[step,...s.extras];
    for(const item of objects){
      if(item.sprite)spawn(item.sprite,item.at);
      targets.push(item);
    }
    // Keep principal residents in sight as long as we remain in their home.
    for(const npc of s.steps){
      if(!['cunningham','george','keeper','adam','worker','child'].includes(npc.sprite))continue;
      if(people.some(a=>a.id===npc.sprite||distance(a.at,npc.at)<2))continue;
      spawn(npc.sprite,npc.at);
    }
    if(s.loc==='town'&&data.step===2){spawn('child',[3,5]);spawn('child',[2,6])}
    if(s.loc==='server'&&!people.some(a=>a.id==='adam'))spawn('adam',[14,4]);
    if(s.loc==='epilogue'&&data.step===0)spawn('child',[12,2]);
    redrawHUD();update(performance.now()/1000,0,true);
  }
  function current(){
    if(carried)return {at:[8,2],sprite:null,label:['Set it down','放下木箱'],goal:['Carry the crate to George','把木箱搬到喬治身邊']};
    return s.steps[data.step];
  }
  function redrawHUD(){
    const day=s.day?(s.day<=12?word('Day '+s.day+' / 30','第 '+s.day+' 天／30 天'):word('Day '+s.day,'第 '+s.day+' 天')):s.chapter===8?word('Epilogue','尾聲'):word('Chapter I','第一章');
    field.innerHTML='<div class="journal"><button class="disc" id="journal" aria-label="'+word('Journal and settings','旅程與設定')+'"><svg viewBox="0 0 24 24"><path d="M5 18V5c0-1 1-2 2-2h12v15H7a2 2 0 1 0 0 4h12m-1-4v4M9 3v15m3-10h4"/></svg></button><div class="location">'+localize(PLACES[s.loc])+'<small>'+day+'</small></div></div><button id="mini" aria-label="'+word('World map','世界地圖')+'"><canvas width="224" height="224"></canvas></button><div class="cursor" hidden></div>';
    $('journal').onclick=onMenu;$('mini').onclick=onAtlas;
    canvas=$('mini').firstElementChild;radar=canvas.getContext('2d');
    marker=field.querySelector('.cursor');
    targets.forEach((item,i)=>{
      const [x,y]=item.at,b=document.createElement('button'),name=localize(item.label);
      b.className='target '+(i===0?'current':data.visited.includes(data.i+'-'+(i-1))?'seen':'');
      b.style.cssText='left:'+xPos(x)+'%;top:'+yPos(y)+'%;height:'+((sizes[item.sprite]||6)*scaleY(y))+'%';
      b.setAttribute('aria-label',name);b.innerHTML='<span>'+name+'</span>';
      b.onclick=()=>seek(i);field.append(b);
    });
    const hint=document.createElement('button');
    hint.className='task panel';hint.id='objective';hint.onclick=()=>seek(0);
    hint.innerHTML='<svg viewBox="0 0 24 24"><path fill="#eca73c" d="M12 2 21 12 12 22 3 12Z"/><path d="M12 8v8M9 12h6" stroke="#fffce0"/></svg><span>'+localize(current().goal)+'</span><kbd>'+word('Enter','確認')+'</kbd>';
    field.append(hint);drawRadar();
  }
  function drawRadar(){
    if(!radar)return;
    const c=radar;
    c.save();c.fillStyle='#827351';c.fillRect(0,0,224,224);
    c.globalAlpha=.54;c.drawImage(pictures[s.loc],-5,-10,235,245);c.globalAlpha=1;
    const px=x=>24+176*x/19,py=y=>79+72*y/7;
    c.strokeStyle='#503d29';c.lineWidth=32;c.lineJoin='round';
    c.beginPath();c.moveTo(-5,116);c.lineTo(228,116);c.moveTo(116,-6);c.lineTo(116,232);
    c.stroke();c.strokeStyle='#d4b87b';c.lineWidth=26;c.stroke();
    c.fillStyle='#f2d18a88';c.fillRect(14,72,195,86);
    for(const [a,b] of [[47,48],[150,41],[53,173],[147,171]]){
      c.fillStyle='#978356';c.strokeStyle='#44311a';c.lineWidth=2;
      c.fillRect(a,b,27,20);c.strokeRect(a,b,27,20);
      c.fillStyle='#c1a476';c.fillRect(a+3,b+3,21,6);
    }
    targets.forEach(({at:[x,y]},i)=>{
      c.save();c.translate(px(x),py(y));c.rotate(.785);
      c.lineWidth=4;c.strokeStyle='#3f2e14';c.fillStyle=i===0?'#ffbe31':'#f0efe4';
      let d=i===0?9:5;c.fillRect(-d,-d,d*2,d*2);c.strokeRect(-d,-d,d*2,d*2);c.restore();
    });
    const p=party[0];c.translate(px(p.x),py(p.y));c.rotate(({right:0,down:1,left:2,up:3})[p.dir]*Math.PI/2);
    c.beginPath();c.moveTo(14,0);c.lineTo(-11,11);c.lineTo(-6,0);c.lineTo(-11,-11);c.closePath();
    c.lineWidth=4;c.strokeStyle='#271b10';c.stroke();c.fillStyle='#fffff6';c.fill();c.restore();
    c.strokeStyle='#efda9c';c.lineWidth=2;c.beginPath();c.arc(112,112,106,0,7);c.stroke();
    c.fillStyle='#fff0cd';c.font='bold 21px Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#44311a';c.strokeText('N',112,31);c.fillText('N',112,31);
  }
  function reset(){
    held=null;queue=[];goal=null;sliding=false;progress=0;
    if(marker)marker.hidden=true;
  }
  function walkable(x,y){
    return inside(x,y)&&!people.some(a=>!a.member&&a!==attached&&same(a.at,[x,y]));
  }
  function path(target,near){
    const list=[[trail[0],[]]],seen=new Set();
    for(let i=0;i<list.length;i++){
      const [p,pl]=list[i],[x,y]=p;
      if(distance(target,p)<=(near?1:0))return pl;
      if(seen.has(x+20*y))continue;
      seen.add(x+20*y);
      for(const [name,[u,v]] of Object.entries(vec)){
        if(walkable(x+u,y+v))list.push([[x+u,y+v],[...pl,name]]);
      }
    }
    return [];
  }
  function navigate(at,index=null){
    if(!isPlaying())return;
    held=null;goal=index;queue=path(at,index!==null);
    marker.style.left=xPos(at[0])+'%';marker.style.top=yPos(at[1])+'%';marker.hidden=!queue.length||index!==null;
    if(!sliding&&!queue.length)arrived();
  }
  function seek(i){navigate(targets[i].at,i)}
  function confirm(){
    const nearest=targets.findIndex((a,index)=>distance(trail[0],a.at)<=1&&
      (!index||!data.visited.includes(data.i+'-'+(index-1))));
    seek(nearest<0?0:nearest);
  }
  function arrived(){
    marker.hidden=true;
    if(goal===null||!isPlaying())return;
    const n=goal;goal=null;let p=targets[n].at,[x,y]=trail[0];
    if(distance(trail[0],p)>1)return;
    trail[0][2]=p[0]<x?'left':p[0]>x?'right':p[1]<y?'up':'down';
    paint(party[0],x,y,trail[0][2],0,0);
    onUse(n,targets[n]);
  }
  field.addEventListener('click',ev=>{
    if(!isPlaying()||ev.target.closest('button'))return;
    const b=field.getBoundingClientRect(),rotated=matchMedia('(orientation:portrait)').matches;
    const a=100*(ev.clientX-b.left)/b.width,v=100*(ev.clientY-b.top)/b.height;
    const x=Math.max(0,Math.min(19,Math.round(((rotated?v:a)-5)*19/90)));
    const y=Math.max(0,Math.min(7,Math.round(((rotated?100-a:v)-52.4)/3.73)));
    navigate([x,y]);
  });
  function steer(dir){
    held=dir;queue=[];goal=null;marker.hidden=true;
    if(dir&&!sliding)begin(dir);
  }
  function release(dir){if(!dir||dir===held)held=null;}
  function begin(dir){
    let [x,y]=trail[0];const [dx,dy]=vec[dir];x+=dx;y+=dy;
    if(!walkable(x,y)){trail[0][2]=dir;return;}
    prev=trail;trail=[[x,y,dir],...prev.slice(0,6)];
    progress=0;sliding=true;stride++;data.pos=[x,y];data.trail=trail;
    Sound.play(s.party[0]==='patch'?'paw':s.party[0]==='otto'?'servo':'foot');
  }
  function update(t,dt,force=false){
    if(!s||(!force&&!sliding&&!held&&!queue.length&&t-lastDraw<.05))return;
    lastDraw=t;
    if(isPlaying()&&!sliding&&(queue.length||held))begin(queue.shift()||held);
    if(sliding)progress=Math.min(1,progress+dt*(carried?5.3:7.3));
    people.forEach(a=>{if(!a.member&&a!==attached)paint(a,...a.at,'left',t,0)});
    party.forEach((a,i)=>{
      const p=trail[i*2],q=sliding?prev[i*2]:p;
      const x=q[0]+(p[0]-q[0])*progress,y=q[1]+(p[1]-q[1])*progress;
      // Let followers move briefly to the side when the line doubles back.
      let offset=0;
      for(let j=0;j<i;j++){
        const gap=Math.hypot(party[j].x-x,(party[j].y-y)*.7);
        if(gap<1.22)offset=Math.max(offset,1-gap/1.22);
      }
      paint(a,x+(x<10?1:-1)*offset*.89,y+(y<4?1:-1)*offset*1.17,p[2],t,sliding?progress:0);
    });
    if(attached)paint(attached,party[0].x,party[0].y-2.93,'left',t,0);
    if(sliding&&progress>=1){
      sliding=false;
      if(!held&&!queue.length)arrived();
    }
    if(force||t-lastRadar>.06){drawRadar();lastRadar=t}
  }
  function highlight(id){for(const p of people)p.node.classList.toggle('speaker',p.id===id)}
  function finish(kind){
    for(const p of party){
      if(kind==='ship'&&['venn','otto'].includes(p.id))p.node.style.opacity=0;
      if(kind==='night'&&p.id==='patch'){
        trail[2]=[10,1,'left'];if(sliding)prev[2]=trail[2];
      }
    }
  }
  return {setup,reset,update,confirm,seek,steer,release,highlight,finish};
}
