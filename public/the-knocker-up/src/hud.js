const AWARDS=[
 ['Enemy of the Block','街坊公敵','Wake five wrong units in a row.','連續吵醒五戶非客戶。'],
 ['Annoying Rat','惱人的老鼠','Shoot peas at three wrong windows.','對三扇錯誤的窗戶發射豌豆。'],
 ['Too Early Bird','早起的雞','Rouse the rooster at 4:00.','在 4:00 吵醒公雞。'],
 ['Noon Menace','正午麻煩精','Stay until the noon whistle.','待到正午汽笛響起。'],
 ['Crouching Knocker, Hidden Bamboo','臥虎藏竹','Twirl for 10 seconds or return a flying boot.','連續轉竿十秒或把靴子打回去。'],
 ['Blackout Artist','熄燈大師','Smash every gas lamp before sunrise.','天亮前打破所有煤氣燈。'],
 ['Eviction Notice','搬遷通知','Dislodge both nests in one shift.','在一天內打落兩個鳥巢。'],
 ['Window Tax','窗戶稅','Break all six panes in one shift.','在一天內打破六戶的窗戶。'],
 ['Professional Hazard','職業傷害','Take a bucket, a boot and a clock in one day.','同一天被水桶、靴子和鬧鐘擊中。'],
 ['Invisible Man','隱形人','Clock out with every job done and zero rage.','準時叫醒所有客戶，並以零怒氣收工。'],
 ['Most Wanted (1899)','頭號通緝犯','Start a riot and a police chase together.','同時引發暴動和警察追捕。']
];
const UI_FONT='Barlow, "Arial Narrow", sans-serif';
function seal(c,img,i,x,y,r){
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();let n=img.width/4;
 c.drawImage(img,i%4*n,Math.floor(i/4)*n,n,n,x-r,y-r,r*2,r*2);c.restore()
}
function label(c,s,x,y,n,color='#ffeec0',max=2000,align='center',font=UI_FONT,edge=false){
 if(/[一-龥]/.test(String(s)))font='BellYardTC,Barlow,"PingFang TC",sans-serif';
 c.save();c.textAlign=align;c.textBaseline='middle';c.font='bold '+n+'px '+font;
 c.lineJoin='round';if(edge){c.lineWidth=Math.max(2,n*.156);c.strokeStyle='#211712';c.strokeText(s,x,y,max)}
 c.fillStyle=color;c.fillText(s,x,y,max);c.restore()
}
function metal(c,y,h,bright=false){
 let d=c.createLinearGradient(0,y,0,y+h);
 for(let [i,col] of (bright?['#fffbd8','#ffe6a6','#efb759','#ffdd86','#b9712c']:['#ffe9a4','#bb883d','#493314','#d4ab5e','#835527']).entries())d.addColorStop(i/4,col);
 return d
}
function plaque(c,x,y,w,h,col='#26352b'){
 c.save();c.translate(x,y);
 const path=(i)=>{let t=h*.22;c.beginPath();c.moveTo(t,i);c.lineTo(w-t,i);
 c.quadraticCurveTo(w-t*.7,t*.67,w-i,t);c.lineTo(w-i,h-t);c.quadraticCurveTo(w-t*.7,h-t*.67,w-t,h-i);
 c.lineTo(t,h-i);c.quadraticCurveTo(t*.67,h-t*.67,i,h-t);c.lineTo(i,t);c.quadraticCurveTo(t*.67,t*.67,t,i);c.closePath()};
 path(0);c.shadowColor='#140a05ce';c.shadowBlur=6;c.shadowOffsetY=3;
 c.lineWidth=3.3;c.strokeStyle='#21180e';c.stroke();c.fillStyle=metal(c,0,h);c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 let color=c.createLinearGradient(0,0,0,h);color.addColorStop(0,col);color.addColorStop(.55,'#201d18');color.addColorStop(1,col);path(2.4);c.fillStyle=color;c.fill();c.strokeStyle='#392813';c.lineWidth=1.1;c.stroke();
 path(4.3);c.lineWidth=.66;c.strokeStyle='#c79c54';c.stroke();
 for(let s of [-1,1]){
  c.save();c.translate(s>0?w:0,h/2);c.scale(-s,1);c.fillStyle=metal(c,-h/2,h);c.strokeStyle='#35210d';c.lineWidth=.87;
  for(let j of [-1,1]){c.save();c.scale(1,j);c.beginPath();c.moveTo(7,0);c.bezierCurveTo(-7,-.1*h,-6,-.39*h,-2,-.44*h);c.bezierCurveTo(-4,-.18*h,12,-.14*h,7,0);c.fill();c.stroke();c.restore()}
  c.beginPath();c.moveTo(-6,0);c.lineTo(2,-5);c.lineTo(10,0);c.lineTo(2,5);c.closePath();c.fill();c.stroke();c.restore()
 }
 c.restore()
}
function dial(c,x,y,r,m){
 c.save();c.translate(x,y);let disc=(radius,k)=>{c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle=k;c.fill()};
 let gold=metal(c,-r,2*r);c.lineWidth=r*.1;c.strokeStyle='#d6a551';c.beginPath();c.arc(0,-1.126*r,.184*r,0,Math.PI*2);c.stroke();
 disc(r+1.6,'#382110');disc(r,gold);disc(.874*r,'#492919');disc(.82*r,'#f7e3b4');
 for(let i=0;i<60;i++){
  c.rotate(Math.PI/30);c.fillStyle='#45311a';c.fillRect(-.018*r,-.76*r,.036*r,i%5?.051*r:.135*r)
 }
 for(let i=1;i<13;i++)if(r>=40)label(c,i,Math.sin(i*Math.PI/6)*r*.515,-Math.cos(i*Math.PI/6)*r*.515,.154*r,'#44351e',.26*r,'center','Georgia');
 for(let [n,k] of [[720,.44],[60,.69]]){c.save();c.rotate(m/n*Math.PI*2);c.beginPath();c.moveTo(r*.079,.127*r);c.lineTo(0,-r*k);c.lineTo(-r*.079,.127*r);c.fillStyle='#191d1a';c.fill();c.restore()}
 disc(.076*r,'#9f5323');c.restore()
}
function drawHUD(c,W,H,g,a,img,zh,touch,opts={}){
 c.save();
 let L=(en,tw)=>zh?tw:en,pi=Math.PI;
 let scale=Math.max(touch?.82:.72,Math.min(1.62,Math.min(W/1130,H/691))),w=W/scale,h=H/scale;
 const cam=a.camera,eye=cam.position,t=g.t,small=w<860||touch,thin=h<590;
 c.scale(scale,scale);
 let text=(...args)=>label(c,...args),ring=(x,y,r,k,n=2,b=0,e=2*pi)=>{c.beginPath();c.arc(x,y,r,b,e);c.strokeStyle=k;c.lineWidth=n;c.stroke()};
 const box=(s,x,y,b,d,n,k)=>{plaque(c,x,y,b,d,k);text(s,x+b*.5,y+d*.51,n,'#ffedbd',b-25,'center',UI_FONT,true)};
 const screen=v=>{let pt=v.clone().project(cam);return {x:w*(pt.x+1)/2,y:h*(1-pt.y)/2,z:pt.z}};
 function edgeCue(strength,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=.44+.56*Math.abs(strength);
  c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(-6,-9);c.lineTo(1,0);c.lineTo(-6,9);
  c.strokeStyle='#22170e';c.lineWidth=6;c.stroke();c.strokeStyle='#ffe7a3';c.lineWidth=3;c.stroke();c.restore()
 }
 if(opts.edgeX)edgeCue(opts.edgeX,opts.edgeX>0?w-9:9,h*.57,opts.edgeX>0?0:pi);
 if(opts.edgeY)edgeCue(opts.edgeY,w/2,opts.edgeY>0?h-9:9,Math.sign(opts.edgeY)*pi/2);
 let shade=c.createRadialGradient(w/2,h*.47,h*.24,w*.5,h*.48,Math.hypot(w,h)*.56);
 shade.addColorStop(0,'#060b1400');shade.addColorStop(.7,'#0a0b1819');shade.addColorStop(1,'#10080691');c.fillStyle=shade;c.fillRect(0,0,w,h);
 if(g.wet){c.save();c.globalAlpha=Math.min(1,g.wet);c.fillStyle='#63bfe747';c.fillRect(0,0,w,h);
  for(let i=0;i<48;i++){let x=w*(Math.sin(i*371)*.475+.5),y=(i*147.13+(2.36-g.wet)*119)%(h+40);c.beginPath();c.ellipse(x,y,5+i%9,10+i%17,.22,0,2*pi);c.fillStyle='#d1f6ff6b';c.fill();c.strokeStyle='#ffffffb0';c.stroke()}c.restore()}
 if(g.cloth>0){
  c.save();c.translate(w/2,h/2);c.rotate(-.22);c.scale(h/670,h/670);let grad=c.createLinearGradient(-230,0,230,0);
  for(let i=0;i<=16;i++)grad.addColorStop(i/16,i%2?'#ddd3c2ee':'#9c978aea');c.fillStyle=grad;
  c.beginPath();c.moveTo(-186,-182);c.lineTo(186,-182);c.quadraticCurveTo(250,18,192,122);c.lineTo(40,116);c.lineTo(0,12);c.lineTo(-42,116);c.lineTo(-192,122);c.quadraticCurveTo(-250,32,-186,-182);c.fill();c.strokeStyle='#63554b';c.lineWidth=5;c.stroke();c.fillStyle='#6e3b3c';c.fillRect(-185,-173,367,14);c.restore()
 }
 let job=g.task,active=due(job,g.min),end=g.ready||g.riot;
 const highlight=(pos,s,k,dist)=>{
  let {x,y,z}=screen(pos);if(z>1||z<0||x<0||x>w||y<0||y>h)return;
  let r=Math.min(h*.252,h*.87/dist)+(!g.reduce?Math.sin(t*5)*2:0);
  c.save();c.shadowColor=k;c.shadowBlur=11;ring(x,y,r*.879,k,2);
  for(let i=0;i<4;i++){
   let angle=i*pi*.5;ring(x,y,r,k,3,angle+.089,angle+1.48);c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(r-12,0);c.lineTo(r+9,7);c.lineTo(r+9,-7);c.closePath();c.fillStyle=k;c.fill();c.restore()
  }
  c.restore();text(s,x,Math.max(29,y-r-23),21,k,213,'center',UI_FONT,true)
 };
 for(let j of g.jobs)if(!g.riot&&due(j,g.min)){let q=a.windows[j.id-1],d=q.pos.distanceTo(eye);if(g.day!==3||d<10)highlight(q.pos,L('UNIT '+j.id+'  •  NOW','第 '+j.id+' 戶  •  現在'), '#84ffac',d)}
 let aim=g.hit,q=aim?.q,near=aim?.dist<=5.56;
 let goal=end?new THREE.Vector3(0,1.6,11.78):job?a.windows[job.id-1].pos:null;
 if(goal&&!g.cut){
  let p=screen(goal),d=goal.distanceTo(eye),k=end?'#ffd580':active?'#88ffb3':'#ffe8b9',title=end?L('STATION','報到站'):L('UNIT '+job.id,'第 '+job.id+' 戶');
  if(p.z>1||p.z<0||p.x<28||p.x>w-28||p.y<39||p.y>h-35){
   let right=goal.clone().sub(eye).applyQuaternion(cam.quaternion.clone().invert()).x>0;
   let px=right?w-72:72;
   text(title,px,h*.48,19,k,94,'center',UI_FONT,true);
   c.save();c.translate(px+(right?51:-51),h*.48);c.scale(right?1:-1,1);c.beginPath();c.moveTo(8,0);c.lineTo(-4,7);c.lineTo(-4,-7);c.closePath();c.lineWidth=3;c.strokeStyle='#221917';c.stroke();c.fillStyle=k;c.fill();c.restore()
  }else if(end||(!active&&(g.day!==3||d<9))){
   let px=Math.max(77,Math.min(w-77,p.x)),py=Math.max(small?113:126,p.y-Math.min(139,h*.88/Math.max(1,d)));
   text(title+(end?'  '+Math.ceil(d)+'m':'   '+stamp(job.at)),px,py,19,k,146,'center',UI_FONT,true);
   c.save();c.translate(px,py+18);c.rotate(pi/4);c.fillStyle=k;c.strokeStyle='#251608';c.lineWidth=2;
   c.fillRect(-4,-4,8,8);c.strokeRect(-4,-4,8,8);c.restore()
  }
 }
 let cross=q?(near?'#fffad0':'#ffdf99'):'#fffef3';
 c.save();if(q?.mode==='wake')c.globalAlpha=.24;c.shadowBlur=4;c.shadowColor='#000';c.translate(w/2,h/2);
 ring(0,0,17,cross,1.25);ring(0,0,1.56,cross,2.62);
 for(let i=0;i<4;i++){c.rotate(pi/2);c.fillStyle=cross;c.fillRect(-1,12,2,13)}
 if(g.charge>0)ring(0,0,29,g.charge>=1?'#ffae49':'white',4,-pi/2,g.charge*2*pi-pi/2);c.restore();
 if(q&&!g.cut&&q.mode!=='wake'){
  const names={standard:L('Lamp post','燈柱'),spill:L('Refill peas','補充豌豆'),sign:L('Signboard','招牌'),window:L('UNIT '+q.id,'第 '+q.id+' 戶'),rooster:L('Rooster','公雞'),barrel:L('Barrel','木桶'),crate:L('Refill peas','補充豌豆'),post:L('Pillar box','郵筒'),nest:L('Nest','鳥巢'),lamp:L('Gas lamp','煤氣燈'),tree:L('Tree','樹木'),laundry:L('Laundry','晾曬衣物'),milk:L('Milk','牛奶')};
  let wear=q.hits&&PEA_HITS[q.kind]?'   '+q.hits+' / '+PEA_HITS[q.kind]:'';
  text(names[q.kind]+wear+(near?'':L('  •  Pea range','  •  可射擊')),w/2,h/2+42,17,cross,303,'center',UI_FONT,true)
 }
 for(let o of g.pops){
  let u=(t-o.start)/o.life,p=o.pos?screen(o.pos):{x:w*.5,y:h*.415,z:1};if(p.z>1)continue;
  c.save();c.globalAlpha=Math.min(1,(1-u)*3);c.translate(Math.max(90,Math.min(w-90,p.x+(o.pos?73:0))),Math.max(96,p.y-(g.reduce?45:30+u*78)));c.rotate(-.139);
  text(L(o.en,o.zh),0,0,32+Math.sin(Math.min(1,u*5)*pi)*8,o.col,265,'center',UI_FONT,true);c.restore()
 }
 const warn=g.wanted||g.riot;
 let x=small?14:23,y=small?14:22;
 if(!small)box(L('LOST JOBS: THE KNOCKER-UP','消失的職業・敲窗人'),x,y,305,44,23);
 const top=small?y:y+51;
 let yy=small?(touch?Math.max(170,151/scale):104):top;
 if(!small){text(L('DAY '+g.day+'   /   5','第 '+g.day+' 天  /  5'),x+6,yy+11,18,'#ffdf98',125,'left',UI_FONT,true);yy+=31}
 for(let toast of g.toasts.slice(small?-1:-3)){
  let [en,tw,desc,zdesc]=AWARDS[toast.id];c.save();c.globalAlpha=Math.max(0,Math.min(1,(toast.expire-t)*3));
  let b=small?Math.min(262,w*.48):284;plaque(c,x+17,yy,b-17,59,'#49371e');seal(c,img,toast.id,x+26,yy+29,29);
  text(L(en,tw),x+62,yy+22,19,'#ffdd87',b-75,'left');text(L(desc,zdesc),x+62,yy+41,14,'#fff3d7',b-75,'left');c.restore();yy+=66
 }
 let ww=small?Math.min(250,w*.54):305;
 let goalText=end?L('BACK TO THE STATION','返回報到站'):L((active?'WAKE UNIT ':'UNIT ')+job.id+'   •   '+stamp(job.at), (active?'叫醒':'')+'第 '+job.id+' 戶   •   '+stamp(job.at));
 box(goalText,w-x-ww,y,ww,small?39:45,small?20:24,active?'#215838':'#49351d');
 let by=y+(small?44:51);box(L('CASH  ','現金  ')+Math.max(0,money(g))+'p    '+L('COMBO  ×','連擊  ×')+g.combo,w-x-ww+20,by,ww-20,34,18);
 let watchX=small?x+30:w-x-ww-42,watchY=y+36;
 dial(c,watchX,watchY,small?24:33,g.min);
 text(stamp(g.min),watchX,watchY+(small?39:46),20,'#fff6ce',85,'center',UI_FONT,true);
 if(small)text(L('DAY ','第 ')+g.day+(zh?' 天':''),x+70,y+36,17,'#ffe6aa',66,'left',UI_FONT,true);
 if(warn||g.projectiles.length){
  let danger=g.riot?L('RIOT!','暴動！'):g.wanted?L('POLICE!','警察！'):L('INCOMING!','小心！');
  if(g.wanted)danger+=L('  Bobby ','  警察 ')+Math.ceil(g.policeDist||0)+'m';
  if(g.projectiles.length)danger+=g.projectiles.some(o=>o.kind==='bucket')?L('  •  Sidestep!', '  •  側移閃水！'):L('   •   Dodge / Twirl','   •   閃避或轉竿');
  let width=Math.min(330,w*.62);
  let dangerY=small?(touch&&w<710?Math.max(165,143/scale):109):(w<1134?107:23);
  if(touch&&g.toasts.length&&w<710)dangerY+=64;
  box(danger,w/2-width/2,dangerY,width,35,18,'#852f1d')
 }
 const foot=h-(small?49:63),rw=small?148:188;
 box(L('PEAS  ','豌豆  ')+g.ammo+' / '+g.maxAmmo,x,foot,rw,38,21,'#394426');
 let ax=w-x-rw/2,ay=foot+9,r=small?65:86;
 c.save();c.translate(ax,ay);
 ring(0,0,r,'#201611',25,3.823,5.603);ring(0,0,r,metal(c,-r-10,38),22,3.823,5.603);
 let col=c.createLinearGradient(-r*.73,0,r*.73,0);col.addColorStop(0,'#69bf6e');col.addColorStop(.5,'#ffda59');col.addColorStop(1,'#ef4839');ring(0,0,r,col,15,3.85,5.58);
 for(let i=0;i<7;i++){c.save();c.rotate(-.86+i*1.72/6);c.fillStyle='#483324';c.fillRect(-1,-r-8,2,9);c.restore()}
 c.rotate(-.83+1.66*g.rage/100);c.beginPath();c.moveTo(0,-r-7);c.lineTo(6,-14);c.lineTo(-6,-14);c.closePath();c.strokeStyle='#302019';c.lineWidth=3;c.stroke();c.fillStyle='#fff7d1';c.fill();c.restore();
 text(L('RIOT!','暴動！'),ax+r*.84,ay-r*.82,16,'#ff9581',63,'center',UI_FONT,true);
 box(L('TENANT RAGE  ','住戶怒氣  ')+g.rage+'%',w-x-rw,foot,rw,38,18,'#622824');
 let hint=g.stamp?.end>t?L(g.stamp.en,g.stamp.zh):g.fast&&!active?L('Waiting…','等待中…'):null;
 if(hint){
  let width=touch&&thin?Math.min(410,w*.46):Math.min(w*.84,486);
  box(hint,w/2-width/2,h*(touch?.69:.78),width,37,18)
 }
 if(!touch&&!small&&!thin)text(opts.gamepad?L('LT  Knock     RT  Pea     X  Twirl     Y  Slip     B  Wait','LT  敲窗     RT  豌豆     X  轉竿     Y  工單     B  等待'):L('LMB  Knock    RMB  Pea    R  Twirl    Q  Slip    F  Wait    Esc  Pause','左鍵 敲窗    右鍵 豌豆    R 轉竿    Q 工單    F 等待    Esc 暫停'),w/2,h-25,15,'#ffefc4',w*.32,'center',UI_FONT,true);
 if(g.cut>2.71){c.fillStyle='rgba(23,14,9,'+Math.min(1,(g.cut-2.71)*1.13)+')';c.fillRect(0,0,w,h)}
 c.restore()
}

