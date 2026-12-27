(function(){
 const PI=Math.PI,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),ink='#101829',gold='#ffca45';
 const timeLabel=window.clockText=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
 const {tr}=L10n;
 window.interfaceKit=function(c){
  let zones=[],g;
  function set(game){zones=[];g=game}
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function grad(x,y,a,b,...cols){let z=c.createLinearGradient(x,y,a,b);cols.forEach((v,i)=>z.addColorStop(i/(cols.length-1),v));return z}
  function path(pts,color,line,width=2){
   c.beginPath();c.moveTo(...pts[0]);for(let k=1;k<pts.length;k++)c.lineTo(...pts[k]);c.closePath();
   c.lineJoin='round';if(color){c.fillStyle=color;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  function shade(color,blur=0,y=0){c.shadowColor=color;c.shadowBlur=blur;c.shadowOffsetY=y}
  function box(x,y,w,h,color,line,tilt=9,r=6,width=2){
   c.save();c.translate(x+tilt,y);c.transform(1,0,-tilt/h,1,0,0);
   c.beginPath();c.roundRect(0,0,w-tilt,h,r);
   if(color){c.fillStyle=color;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}c.restore()
  }
  function text(str,x,y,size,color='white',align='left',max=2000,italic=0,stroke=0,border=ink){
   let chinese=/[\u3400-\u9fff]/.test(str);
   c.save();c.translate(x,y);c.transform(1,0,-italic*(chinese?.64:1),1,0,0);
   c.textBaseline='middle';c.textAlign=align;c.font='800 '+size+'px Barlow, '+L10n.font;c.lineJoin='round';
   if(stroke){c.lineWidth=stroke;c.strokeStyle=border;c.strokeText(str,0,0,max)}
   c.fillStyle=color;c.fillText(str,0,0,max);c.restore()
  }
  function body(str,x,y,sz,color='white',align='left',limit=2000){
   c.font='600 '+sz+'px Helvetica, Arial, '+L10n.font;c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y,limit)
  }
  function check(x,y,w,h,n=11,opacity=.44){
   c.save();c.globalAlpha*=opacity;c.translate(x,y);c.transform(1,0,-.17,1,0,0);
   for(let j=0;j<h/n;j++)for(let k=0;k<w/n;k++)if((j+k)%2===0)rect(k*n,j*n,n,n,'white');c.restore()
  }
  function arrow(x,y,s,color,dir=1){
   let p=s*dir;path([[x-p*.51,y-s],[x+p*.18,y-s],[x+p*.93,y],[x+p*.18,y+s],[x-p*.51,y+s],[x+p*.18,y]],color)
  }
  function action(id,x,y,w,h,label){
   zones.push({id,x,y,w,h,label});
   return g.focus===id||g.hover===id||g.down?.includes(id)
  }
  function note(x,y,s,col,rot=0,pair=true){
   c.save();c.translate(x,y);c.scale(s,s);c.rotate(rot);c.fillStyle=col;c.beginPath();c.ellipse(-.31,.38,.27,.17,-.4,0,2*PI);c.fill();
   c.fillRect(-.18,-.61,.105,.96);
   if(pair){path([[-.18,-.61],[.52,-.76],[.52,-.5],[-.18,-.35]],col);c.fillRect(.425,-.7,.095,.93);c.beginPath();c.ellipse(.278,.25,.25,.166,-.4,0,2*PI);c.fill()}
   else path([[-.14,-.61],[.26,-.28],[.25,.02],[-.17,-.34]],col);
   c.restore()
  }
  function canister(x,y,h,full=true){
   c.save();c.translate(x,y);c.scale(h/50,h/50);c.rotate(.47);
   let bg=full?grad(-11,0,11,0,'#274e87','#87f2ff','#3c9ee6','#1f3777'):'#46536b';
   box(-5,-26,10,8,'#94aecc','#0f1b36',0,2,2);
   box(-8,-27,16,4,'#fff2bf','#10233d',0,2,1.7);box(-11,-20,22,43,bg,'#05122a',0,7,3);
   box(-10,-19,20,41,null,'#fff4dc',0,6,1.1);box(-10,-11,20,27,full?grad(-9,0,10,0,'#b8311b','#ff9643','#e33b19'):'#323446',null,0,3);
   path([[1,-9],[-6,3],[0,3],[-2,13],[6,-1],[1,-1],[5,-9]],full?'#fff49d':'#8e8797');c.restore()
  }
  return {set,get zones(){return zones},c,rect,grad,path,shade,box,text,body,check,arrow,action,note,canister}
 };
 function effects(g,d,w,h,kit){
  const {c,grad,rect,note,text,path,box,shade}=kit;
  const r=g.race,t=r.now,a=r.me,k=Math.min(h/720,w/890),pt=(o,x,y,z)=>d.project(new THREE.Vector3(x,y,z).applyMatrix4(o.matrixWorld),w,h);
  const puff=(x,y,s,color,alpha=1)=>{
   const z=c.createRadialGradient(x,y,0,x,y,s);z.addColorStop(0,color);z.addColorStop(1,'#88888800');c.save();c.globalAlpha*=alpha;rect(x-s,y-s,2*s,2*s,z);c.restore()
  };
  if(a.blind>0){c.save();c.globalAlpha=Math.min(.75,a.blind);let fog=c.createRadialGradient(w*.5,h*.51,20,w*.5,h*.5,w*.64);fog.addColorStop(0,'#d7ee5322');fog.addColorStop(.65,'#80a92df7');fog.addColorStop(1,'#4f691d');rect(0,0,w,h,fog);c.restore()}
  if(a.boost&&!a.wind&&!g.reduced){
   c.save();c.globalCompositeOperation='lighter';
   for(let i=0;i<22+a.chain*9;i++){
    let z=i*2.399,ct=(t*1.9+i*.622)%1,v=.64+ct*.58,x=w*(.5+Math.cos(z)*v*.51),y=h*(.43+Math.sin(z)*v*.61);
    let j=1.14+Math.sin(i)*.1;
    path([[x,y],[x+3*k,y+2*k],[(x-w*.5)*j+w*.5,(y-h*.43)*j+h*.43]],i%3?'#ffe4a744':'#63baff66')
   }c.restore()
  }
  for(let car of r.cars.slice().reverse()){
   let o=car.obj;if(!o?.visible)continue;
   let info=o.userData,H=info.height,L=info.length;
   const p=pt(o,0,H,-L*.24);if(!p)continue;
   let q=pt(o,1,H,-L*.24);if(!q)continue;
   const size=clamp(Math.abs(q[0]-p[0]),.1,225);
   if(car.pit>=0&&!car.waiting){
    for(let i=0;i<3;i++){
     let f=(i/3+t*(car.crank?1.36:.79))%1;
     c.save();c.globalAlpha=(1-f)*.91;c.strokeStyle='#ffe889';shade('#ffae00',10);c.lineWidth=4*k;
     for(let side of [0,PI]){c.beginPath();c.arc(p[0],p[1]+size*.16,(f*1.14+.56)*size,side-.59,side+.59);c.stroke()}c.restore();
     if(i!==1){c.save();shade('#ffac16',14);note(p[0]+(i-1)*size*.95,p[1]+size*(-.31+Math.sin(t*6+i*7)*.16),size*.34,'#fff491',i-.99,i===0);c.restore()}
    }
   }
   for(let [x,y,z] of info.jets){
    let head=pt(o,x,y,z+.03);if(!head||head[1]>h)continue;
    let [u,v]=head;
    if(car.boost&&car.wind<=0){
     let end=pt(o,x,y+.02,z+1.37+.15*car.chain+.26*Math.sin(t*39+x*13));
     if(!end)end=[u,h+60];
     let len=Math.hypot(end[0]-u,end[1]-v);
     c.save();c.globalCompositeOperation='lighter';c.translate(u,v);c.rotate(Math.atan2(end[1]-v,end[0]-u)-PI*.5);
     let s=size*.162;
     c.globalCompositeOperation='source-over';shade('#ff7d24',13);
     path([[-s*.87,len*.23],[-s*1.08,len*.69],[.18*s,len*1.41],[s*1.19,len*.48],[s,len*.24]],grad(0,0,0,len*1.45,'#ffe66600','#fff79a','#ff7424','#fa481100'));
     c.globalCompositeOperation='lighter';
     let gl=grad(0,0,0,len,'#f9fcff','#3999ff','#6359a899','#fd820000');
     shade('#359dff',12);path([[-s,0],[-s*1.34,len*.35],[-s*.48,len*.61],[s*.28,len*1.21],[s,len*.42],[s,0]],gl);
     puff(0,0,s*2.26,'#56b7ff');puff(0,len*.63,s*2,'#ff752b71');
     path([[-s*.73,-2],[0,len*.77],[s*.77,0]],grad(0,0,0,len,'white','#fffdbc','#f78e1200'));c.restore()
    }else if(!car.idx&&!g.reduced&&car.v>0){
     let f=(t*1.94+x*2+4)%1;puff(u+Math.sin(t*4+x)*f*10,v+f*12*k,(6+24*f)*k,'#e5e9f5',.28*(1-f))
    }
   }
   if(car.boost&&car.wind<=0){
    for(let i=0;i<(car.idx?3:8);i++){
     let v=(t*1.48+i/8)%1,side=(i%2?1:-1);
     let q=pt(o,side*(.65+v*1.72),.6+v*(.55+.85*(i%3)),L*.51+v*1.55);
     if(q){c.save();let color=['#fff081','#92fbff','#ff9bb7','#c6adff'][i%4];shade(color,11);
      c.globalAlpha=Math.min(1,4*v,4*(1-v));note(q[0],q[1],size*(.235+v*.12),color,Math.sin(i+t*5)*.38,i%3!==0);c.restore()}
    }
   }
   if(car.spring>0||car.spin||car.drift||car.scrape){
    for(let i=0;i<26;i++){
     let f=(i*.615+t*2.83)%1,dir=i%2?1:-1;
     let loc=pt(o,dir*(info.width*.48+f*.84),.14+Math.sin(f*PI)*(.26+i%4*.13),L*.39+f*1.55);
     if(loc){let [x,y]=loc;
      if(i%3===1)puff(x,y,(.2+f*.45)*size,'#dfdddb',.44*(1-f));
      else if(car.spring||car.scrape||car.drift)path([[x,y],[x+size*f*.19*dir,y+size*.095],[x+2*k,y+3*k]],i%3?'#fff8b9':'#ffae3b')
     }
    }
   }
  }
 }
 function map(g,x,y,size,kit){
  let {c,text,shade}=kit,r=g.race.road;
  c.save();c.translate(x,y);let k=size/468;
  function trace(br){
   const f=r.forks[0];c.beginPath();
   for(let s=br?f.start:0;s<(br?f.end:r.length);s+=3.6){
    let v=r.at(s,0,br);c.lineTo((v.x+73)*k,(v.z+355)*k)
   }
   if(!br)c.closePath();
   c.lineCap='round';c.lineJoin='round';
   for(let [w,col] of [[34,'#0c162bcf'],[26,'#eefaffd2'],[16,'#777989']]){
    c.strokeStyle=col;c.lineWidth=w*k*(br?.63:1);c.stroke()
   }
  }
  shade('#111a26',5,2);trace(false);trace(true);shade('transparent');
  function dot(p,r,col,stroke){c.fillStyle=col;c.beginPath();c.arc((p.x+73)*k,(p.z+355)*k,r*k,0,2*PI);c.fill();c.lineWidth=3*k;c.strokeStyle=stroke;c.stroke()}
  for(let s of r.pits){let p=r.at(s);shade('#ffbf00',10);dot(p,17,'#ffcf41','#583b1d');shade('transparent');text('P',(p.x+73)*k,(p.z+355)*k,24*k,ink,'center')}
  let p=r.at(32);kit.check((p.x+55)*k,(p.z+347)*k,34*k,18*k,8.6*k,1);
  for(let o of g.race.cars.slice(1))if(!o.done)dot(g.race.pos(o),11.5,o.paint,'white');
  p=g.race.pos(g.race.me);c.translate((p.x+73)*k,(p.z+355)*k);c.rotate(-p.yaw);c.scale(k,k);
  kit.path([[0,-31],[22,21],[0,14],[-22,21]],'#ffb92c',ink,7);kit.path([[0,-31],[22,21],[0,14],[-22,21]],'#ffb92c','white',3);c.restore()
 }
 window.raceUI=function(g,d,w,h,kit,port){
  const {c,grad,shade,rect,box,text,body,note,arrow,check,canister,action}=kit;
  let r=g.race,a=r.me,t=r.now,ready=a.pit>=0,place=r.order.indexOf(a)+1,road=r.road;
  const waiting=ready&&a.waiting>0,canCrank=ready&&!waiting&&a.nitro+.0001<a.max;
  let v=c.createRadialGradient(w/2,h*.48,h*.19,w/2,h*.48,Math.hypot(w,h)*.57);v.addColorStop(0,'#100c2300');v.addColorStop(1,'#0b11285b');rect(0,0,w,h,v);
  if(g.finishTime>0){
   if(g.finishTime>=2&&g.arrival){
    c.save();shade('#080b1d',24);box(w/2-254,h*.746,508,102,'#10192bf5',gold,24);shade('transparent');text(tr('unlocked'),w/2,h*.746+24,24,gold,'center',429,.18);text(L10n.driver(6).name.toUpperCase(),w/2,h*.746+63,49,'white','center',423,.16);c.restore()
   }else text(tr('finish'),w/2,h*.19,96,gold,'center',w*.8,.19,11);
   return;
  }
  effects(g,d,w,h,kit);
  const chip=grad(0,0,0,108,'#293956ef','#11182bf0');
  c.save();shade('#0708188c',7,4);
  box(-22,29,port?208:342,69,chip,'#b2c0d3',16,8,3);
  shade('transparent');check(0,72,57,20,9,.58);
  text(tr('pos'),21,54,L10n.tw?22:25,gold,'left',75,.17,3);text(place,81,62,61,gold,'left',58,.16,4);text('/6',115,69,39,'white','left',56,.15,4);
  if(port){box(-18,104,181,52,chip,'#96a5b5',9);text(tr('lap')+'  '+a.lap+' / 3',22,128,30,'white','left',131,.14)}
  else{check(165,72,47,18,9,.58);text(tr('lap'),166,54,L10n.tw?22:25,gold,'left',70,.17,3);text(a.lap,225,62,61,gold,'left',55,.16,4);text('/3',259,69,39,'white','left',56,.15,4)}
  text(timeLabel(t),18,port?180:122,23,'white','left',143,.13,4);
  c.restore();
  map(g,w-(port?165:205),port?25:17,port?158:188,kit);
  if(g.mirror&&!ready&&g.count<=0){
   let width=w*(w/h<1?.37:.218);
   box((w-width)/2-2,h*.026-1,width+4,width/4.2+2,null,'#1c2436',0,5,5);box((w-width)/2-2,h*.026-1,width+4,width/4.2+2,null,'#a9afbb',0,5,1.2)
  }
  if(g.mode!=='pause'){
   let zx=port?w/2-32:w-268,zy=port?h*.026+w*.37/4.2+12:21;
   let on=action('pause',zx,zy,54,49,tr('pause'));box(zx,zy,54,49,on?'#97551d':'#101b31d9',on?gold:'#b7c4df',7);for(let i=0;i<2;i++)rect(zx+17+i*13,zy+14,7,21,'white')
  }
  let high=port?198:116,cx=w/2;
  if(ready){
   const Y=port?166:29;
   c.save();shade('#ffad22',21);box(cx-191,Y,382,99,grad(0,0,0,92,'#422d29fa','#171422f9'),'#ffdc72',15,9,3);shade('transparent');
   for(let s of [-1,1])for(let j=0;j<3;j++){c.globalAlpha=.99-j*.24;arrow(cx+s*(161+j*17),Y+45,22,'#ffce44',-s)}
   c.globalAlpha=1;text(tr('pit'),cx,Y+29,48,gold,'center',255,.18,4);
   if(waiting){
    text(tr('queue',a.waiting+1),cx,Y+72,28,'#fff','center',254,.12);
   }else{
    text(tr(a.nitro+.0001>=a.max?'full':a.jam?'jam':'filling'),cx,Y+66,23,'white','center',260,.15);
    box(cx-125,Y+82,250,10,'#775934',null,3);box(cx-125,Y+82,Math.max(4,250*a.nitro/a.max),10,'#ffdf5f',null,3);
   }
   c.restore();
   if(waiting||canCrank&&a.crank)text(tr(waiting?'exitQueue':'loud'),cx,Y+122,22,'#ffe490','center',372,.16,5);
   high=Y+157;
  }else if(!g.count){
   let near=road.pits.map(p=>road.delta(p,a.s)-road.pitHalf).find(v=>v>=-2*road.pitHalf&&v<=94),fork=road.delta(r.fork.start,a.s);
   let info=near!=null?(near<5?tr('brakeHere'):tr('ahead',Math.round(near))):fork>0&&fork<60?tr('alley'):a.slip?tr('draft'):a.stinky?tr('armed'):'';
   if(info&&!g.toast){box(cx-145,high-14,290,39,'#12182be3',gold,11);text(info,cx,high+5,23,gold,'center',254,.16,2)}
  }
  if(g.toast&&g.count<=0){let str=L10n.notice(g.toast).toUpperCase();text(str,cx,high+7,29,'#fff4c5','center',Math.min(w*.78,480),.15,6)}
  const touch=g.touch&&g.mode!=='pause',edge=touch?119:0;
  c.save();c.translate(w-22,h-25-edge);
  if(port)c.scale(.9,.9);
  let speed=Math.round(Math.abs(a.v)*3.6);
  text((a.v<-.5?'R ':'')+speed,-69,-109,88,'#fffcf6','right',188,.15,9);text('KM/H',0,-88,29,'#f8fbff','right',65,.14,5);
  box(-298,-65,298,66,'#121d33ef','#a7bdcd',17,6,2.8);
  let n=a.max,wid=205/n;
  for(let i=0;i<n;i++){
   let x=-229+i*wid,v=clamp(a.nitro-i,0,1);
   box(x,-56,wid+1,22,'#27334c','#8b9ba9',6,3,1.5);
   if(v>0){c.save();shade('#ffb90c',7);box(x+1,-55,(wid-7)*v+5,20,grad(0,0,0,20,'#fff8c6','#ffbf34','#ff7a16'),null,5,2);c.restore()}
  }
  canister(-255,-54,66,a.nitro>.999);
  text(L10n.tune(a.m),-149,-17,22,'#fff','center',245,.15);
  if(a.boost||ready){
   c.save();if(a.boost)shade('#ff8122',15);
   box(-399,-65,100,66,'#311f26e8','#ffce59',15);shade('transparent');
   text(a.boost?a.tempo+'x':'1x',-347,-43,32,'#ffdb61','center',74,.14);text(tr('tempo'),-352,-18,18,'#ffeda7','center',74,.14);c.restore()
  }
  c.restore();
  if(canCrank&&!touch){text(tr('speaker'),w-26,h-189,23,'#fff6bb','right',347,.16,5)}
  else if(!ready&&t<10&&!port&&!touch&&g.count<=0)text(tr('hints'),26,h-35,20,'#fff','left',w*.538,.08,4);
  if(g.count>0||t<.69){
   let num=g.count>0?Math.ceil(g.count):tr('go'),big=g.count<=0&&L10n.tw?91:131;
   text(num,cx,h*.36+6,big,'#a84c21','center',500,.19,12);text(num,cx,h*.36,big,grad(0,-62,0,57,'#fff8bc','#ffac24'),'center',500,.19,6)
  }
  if(touch) {
   const sz=Math.min(w/6.6,91),Y=h-sz-15;
   let buttons=[['left',14],['right',sz+21],[ready?'horn':'drift',sz*2+28],['brake',w-3*sz-27],['gas',w-2*sz-20],['boost',w-sz-13]];
   for(let [id,x] of buttons){
    if(id==='horn'&&!canCrank||id==='boost'&&waiting)continue;
    let cap=tr(id);
    let on=action(id,x,Y,sz,sz,cap);
    box(x,Y,sz,sz,on?'#e99616':id==='boost'||id==='horn'?'#9a4a10de':'#0e192ae0',on?'#fff':'#ebc775',4,16,2);
    if(id==='left'||id==='right')arrow(x+sz*.5,Y+sz*.5,sz*.22,'#fff',id==='left'?-1:1);
    else text(cap,x+sz*.5,Y+sz*.5,sz*.3,'white','center',sz*.85,.13)
   }
  }
 };
})();
