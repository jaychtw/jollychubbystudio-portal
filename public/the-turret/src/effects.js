/* Velocity in projected pixels per second. Smoke, water, sparks, shield
   wavefronts, splintered timber and brass use fixed storage across posts. */
function makeEffects(){
 const {W,H,TAU,clamp,pool}=Turret,{sin,cos,min,max,abs,random:r,sqrt}=Math;
 const buf=pool(1550),blasts=pool(18),dusts=pool(84),flares=pool(16);let next=0,nb=0,time=0,waterStep=0;
 const textures={},n=160;
 function brush(name,stops){
   const b=document.createElement('canvas');b.width=b.height=n;
   const ctx=b.getContext('2d'),g=ctx.createRadialGradient(80,80,0,80,80,80);
   stops.forEach(([a,c])=>g.addColorStop(a,c));ctx.fillStyle=g;ctx.fillRect(0,0,n,n);textures[name]=b;
 }
 for(const [name,rgb] of Object.entries({heat:'255,97,12',amber:'255,184,59',ice:'24,149,255',blue:'97,213,255',hot:'255,252,212',shade:'19,9,7',foam:'228,250,255',smoke:'47,42,41'})){
   brush(name,[[0,1],[.13,.84],[.36,.36],[.64,.1],[1,0]].map(([v,a])=>[v,'rgba('+rgb+','+a+')']));
 }
 // Precompute irregular, self-shaded clouds. Each particle turns through a
 // different angle to avoid conspicuous repeated circles in a smoke column.
 for(const type of ['ash','steam','flame','cloud','mist']){
   const b=document.createElement('canvas');b.width=b.height=n;
   const ctx=b.getContext('2d');
   for(let i=0;i<145;i++){
     const a=r()*TAU,d=pow2(r())*54,x=80+d*cos(a),y=80+d*sin(a),rad=7+24*r();
     let lum=25+r()*26+(.5-y/n)*24;
     const c=type==='mist'?'201,180,147':type==='cloud'?'251,249,244':type==='ash'?[lum,lum*.93,lum*.95].join(','):type==='steam'?'223,243,251':r()<.34?'255,204,72':'255,73,4';
     const g=ctx.createRadialGradient(x,y,0,x,y,rad);
     g.addColorStop(0,'rgba('+c+',.66)');g.addColorStop(.56,'rgba('+c+',.34)');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);
   }textures[type]=b;
 }
 function pow2(v){return v*v}
 function stamp(c,k,x,y,rad,alpha=1,ry=rad){
   if(alpha<=0||rad<=0)return;
   c.globalAlpha=min(1,alpha);c.drawImage(textures[k],x-rad,y-ry,rad*2,ry*2);
 }
 function glow(c,x,y,size,col,a){
   c.globalCompositeOperation='lighter';stamp(c,col,x,y,size,a);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 }
 function part(k,x,y,vx,vy,z,ttl,grav=0,drag=.1,back=false){
   const p=buf[next++%buf.length];
   p.active=true;p.k=k;p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.z=z;p.ttl=ttl;p.g=grav;p.drag=drag;p.age=0;p.a=r()*TAU;p.av=(r()-.5)*14;p.back=back;p.seed=r();
   return p;
 }
 function clear(){
   for(const a of [buf,blasts])for(const p of a)p.active=false;time=waterStep=0;
   for(const p of dusts){p.x=r()*W;p.y=r()*H;p.a=r()*TAU;p.z=.35+r()}
   for(const p of flares){p.x=180+r()*1300;p.y=60+r()*470;p.z=18+r()*53;p.age=1+r()*4}
 }
 function spout(x,y,k,big){
   for(let i=0;i<(big?119:12);i++){
     const l=r(),f=1.1-l;
     const p=part(i%4?'spray':'steam',x+(r()-.5)*k*51,y,(r()-.5)*k*(i%4?420:246)*f,-(125+495*l)*k,(i%4?1+r()*4:12+r()*28)*k,(.34+r()*.58)*min(1,k+.2),690*k,1.7);
     p.origin=y;
   }
   for(let i=0;i<(big?16:3);i++)part('wash',x+(r()-.5)*k*118,y+(r()-.5)*k*34,(r()-.5)*131,9*r(),k*(12+r()*40),.55+r()*.42,0,2);
 }
 function event(type,o,g){
   const id=g.id;
   if(type==='fire'&&id===0){
     for(let i=0;i<16;i++)part('coal',834,535,(r()-.5)*210,-40-r()*238,r()*2,.17+r()*.27,320);
   }
   if(type==='miss'){
     const x=o.tx,y=o.ty;
     if(id===2&&y>280&&y<847&&x>178&&x<1492)spout(x,y,.27+(y-275)/1900,false);
     if(id===0&&y>343&&y<690)for(let i=0;i<9;i++)part(i%2?'mist':'coal',x,y,(r()-.5)*98,-r()*167, i%2?16:2,.31+r()*.33,200);
     return;
   }
   if(type!=='hit')return;
   const x=o.x,y=o.y,k=clamp(o.z/(id===0?155:290),.45,1.58),scale=70*k;
   const b=blasts[nb++%blasts.length];Object.assign(b,{active:true,x,y,k,age:0,id});
   if(id===2)spout(x,o.base,k,true);
   for(let i=0;i<(id===3?65:48);i++){
     const a=r()*TAU,v=k*(120+r()*602);
     part(id===3&&r()>.5?'ion':'spark',x,y,v*cos(a),v*sin(a),1.1+2.5*r(),.18+r()*.68,id===3?0:297,1.34);
   }
   for(let i=0;i<21;i++){
     const a=r()*TAU,v=k*(90+r()*376);
     part(id===0?'wood':'metal',x,y,v*cos(a),v*sin(a)-90,k*(4+r()*18),.48+r()*.87,id===3?0:514,.68);
   }
   for(let i=0;i<(id===3?5:18);i++){
     const a=r()*TAU,d=r()*scale;
     part('ash',x+cos(a)*d,y+sin(a)*d,cos(a)*101+20,sin(a)*95-65,(21+37*r())*k,id===3?.38:.77+r()*1.08,-64,1.4);
   }
   for(let i=0;i<23;i++){
     const a=r()*TAU,d=r()*scale*.69;
     part('flame',x+cos(a)*d,y+sin(a)*d,cos(a)*155*k,sin(a)*155*k-85,(17+r()*30)*k,.16+r()*.44,-78,1.82);
   }
 }
 function advance(g,dt){
   const id=g.id;time+=dt;waterStep+=dt;
   for(const p of blasts)if(p.active&&(p.age+=dt)>.8)p.active=false;
   for(const p of buf)if(p.active){
     p.age+=dt;if(p.age>=p.ttl){p.active=false;continue}
     const f=max(0,1-p.drag*dt);
     p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=f;p.vy=p.vy*f+p.g*dt;p.a+=p.av*dt;
     if((p.k==='spray'||p.k==='steam')&&p.y>p.origin+9)p.active=false;
   }
   if(id===0){
     for(const x of [107,1561])if(r()<27*dt)part('coal',x+(r()-.5)*32,302+r()*66,(r()-.5)*34,-32-r()*116,r()*2,.41+r()*.88,-41,.36,true);
     for(const e of g.enemies)if(e.active&&!e.dead&&r()<dt*8)part('mist',e.x+e.w*(r()-.5),e.base,(r()-.5)*19,-4-r()*6,e.z*.09,.62,0,.1,true);
   }else if(id===1){
     for(const p of flares){
       p.age+=dt;p.x-=dt*5;p.y+=dt*2;
       if(p.age>6){p.age=0;p.x=100+r()*1460;p.y=42+r()*480;p.z=18+r()*54}
     }
     for(const e of g.enemies)if(e.active&&e.dead&&e.dead<.78){
       const x=e.deathX+e.dead*e.side*e.z*.50,y=e.deathY+e.dead*e.dead*770;
       part('ash',x,y,20,-30,18+e.z*.093,.99,-45);
       part('flame',x,y,60*r(),-60*r(),7+e.z*.059,.24);
     }
   }else if(id===2&&waterStep>.014){
     waterStep=0;
     for(const e of g.enemies){
       if(!e.active||e.dead||e.x<100||e.x>1572)continue;
       const k=e.z,y=e.base+e.pitch*.15*k,x=e.x+e.side*k*(.15+.19*r());
       for(let j=0;j<3;j++)part('foam',x,y,-e.side*r()*k*.66,-k*r()*.37,k*(.012+r()*.023),.17+r()*.22,1.9*k,.5);
       part('wash',e.x-e.side*k*(.35+.12*r()),e.base-k*.04,-e.side*60,-r()*50,k*.092,.28,184);
     }
   }
 }
 function drawParts(c,back){
   c.save();let blend='source-over';
   for(const p of buf){
     if(!p.active||p.back!==back)continue;
     const a=p.age/p.ttl,q=1-a,k=p.k,z=p.z,x=p.x,y=p.y;
     const mode=(k==='spark'||k==='ion'||k==='coal'||k==='flame')?'lighter':'source-over';
     if(mode!==blend){blend=mode;c.globalCompositeOperation=blend}
     if(k==='ash'||k==='flame'||k==='mist'||k==='steam'){
       c.save();c.translate(x,y);c.rotate(p.a*.28);stamp(c,k,0,0,z*(.69+1.42*a),q*(k==='mist'?.38:k==='flame'?.72:.82));c.restore();
     }else if(k==='foam'||k==='wash')stamp(c,k==='wash'?'steam':'foam',x,y,z*(.68+a),.86*q,z*(k==='wash'?.43:.76));
     else if(k==='wood'||k==='metal'){
       c.save();c.translate(x,y);c.rotate(p.a);c.globalAlpha=min(1,3*q);c.fillStyle=k==='wood'?'#3b1d0f':'#171821';
       const h=z*(.14+.31*abs(cos(p.a*1.3)));c.fillRect(-z,-h*.5,z*1.86,h);
       c.fillStyle=k==='wood'?'#be7337':'#96b2c8';c.fillRect(-z,-h*.5,z*1.67,h*.23);c.restore();
     }else{
       const hot=k==='coal'||k==='spark',water=k==='spray',l=water?.012:k==='coal'?.018:.037;
       if(!water)stamp(c,hot?'heat':'blue',x,y,z*5,q*.73);
       c.globalAlpha=min(1,q*1.8);c.beginPath();c.moveTo(x,y);c.lineTo(x-p.vx*l,y-p.vy*l);c.lineWidth=max(.58,z*q);
       c.strokeStyle=hot?'#ffcf72':water?'#eeffff':'#99ebff';c.stroke();
     }
   }
   c.restore();
 }
 function behind(c,g){
   const t=g.clock;
   if(g.id===0){
     for(const e of g.enemies)if(e.active&&e.p<.995){
       const a=(1-clamp(e.dead*2))*(1-clamp((e.p-.88)*9));
       stamp(c,'shade',e.x+e.w*.38,e.base+e.z*.032,e.w*2.3,a*.75,e.z*.21);
       stamp(c,'shade',e.x,e.base,e.w*1.8,a*.95,e.z*.128);
     }
     c.globalAlpha=1;
   }else if(g.id===1){
     for(const p of flares){
       const s=.2+sqrt(p.age)*.51;
       if(p.age<.18)glow(c,p.x,p.y,p.z,'heat',1-p.age/.18);
       stamp(c,'ash',p.x,p.y,p.z*s,.65*(1-p.age/6));stamp(c,'ash',p.x+6,p.y-8,p.z*s*.56,.66*(1-p.age/6));
     }
     for(let j=0;j<7;j++)stamp(c,'cloud',((j*307+1700-t*7)%2100)-200,670+90*sin(j*34+t*.11),225,.22,83);
   }else if(g.id===3){
     for(const p of dusts)stamp(c,'blue',p.x,p.y,p.z*6,.57+.37*sin(p.a+t*2));
     for(const e of g.enemies)if(e.active&&!e.dead){
       const size=e.z;
       c.save();c.translate(e.x,e.y);c.rotate(-e.roll);
       c.globalCompositeOperation='lighter';
       for(let i=-1;i<=1;i+=2){
         const x=i*size*.18-e.yaw*size*.25;
         stamp(c,'heat',x,-size*.061,size*.12,.52);stamp(c,'amber',x,-size*.071,size*.049,.78);
       }
       c.restore();
     }
   }
   c.globalAlpha=1;
 }
 function bursts(c,g,level){
   if(g.id===2){
     c.save();
     for(const e of g.enemies){
       if(!e.active||e.dead)continue;
       const size=e.z;
       for(let j=0;j<24;j++){
         const u=.37-j*.031,phase=sin(j*31+g.clock*8+e.i),f=cos(j*47+g.clock*13);
         const y=e.base+size*(.025+u*e.pitch*.46+e.pitch*.07+phase*.006);
         stamp(c,'steam',e.x+u*e.side*size,y,size*(.048+.021*f),.49+.25*phase,size*(.014+.028*abs(u)+f*.007));
       }
     }
     c.restore();
   }
   drawParts(c,false);c.save();
   for(const b of blasts){
     if(!b.active)continue;
     const t=b.age,k=b.k,x=b.x,y=b.y;
     c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
     const z=k*(48+130*(1-Math.exp(-13*t)));
     stamp(c,'heat',0,0,z,(1-t*1.64)*.93);
     stamp(c,'amber',0,0,z*.62,(1-t*2.45)*1.28);
     stamp(c,'hot',0,0,z*.43,(1-t*3.84)*1.63);
     if(t<.31){
       const a=1-t/.31,sw=k*(37+137*sqrt(t/.31));
       c.globalAlpha=a*(b.id===3?.85:.39);c.strokeStyle=b.id===3?'#86eeff':'#fff3ce';c.lineWidth=1+4*a;
       c.beginPath();c.arc(0,0,sw,0,TAU);c.stroke();
       if(b.id===3){
         c.scale(1,.38);c.beginPath();c.arc(0,0,sw*1.32,0,TAU);c.stroke();
         stamp(c,'blue',0,0,sw*1.61,.54*a);c.scale(1,1/.38);
       }
       stamp(c,'hot',0,0,z*2.31,level*.56*a,6*a+1);
     }
     c.restore();
   }
   c.restore();
 }
 function ambient(c,g){
   if(g.id!==0)return;
   const t=g.clock;c.save();c.globalCompositeOperation='lighter';
   for(const x of [107,1561]){
     const j=t*17+x;stamp(c,'heat',x,335,180,.22+.079*sin(j)+.08*cos(j*1.89));stamp(c,'amber',x+sin(j)*6,311,22,.38,56+20*cos(j*.77));
   }
   // Only a seated bolt glows. The empty groove stays dark while the
   // stack indexes, then the point catches as it seats on the rail.
   const charge=clamp((g.kick*1000/g.cfg.fireRateMs-.875)*19);
   if(charge>0){
     const {x,y}=g.cfg.emitters[0];
     stamp(c,'heat',x*W,y*H,47,charge*(.65+.09*sin(t*42)));
     stamp(c,'amber',x*W,y*H,17,charge*.94,23);
   }
   c.restore();
   drawParts(c,true);
 }
 return {clear,advance,event,behind,bursts,ambient,stamp,glow};
}
