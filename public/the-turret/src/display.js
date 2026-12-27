function makeDisplay(canvas,world,plates,fx){
 'use strict';
 const {W,H,TAU,configs,clamp}=Turret,{abs,sin,cos,max,min}=Math;
 const c=canvas.getContext('2d',{alpha:false}),paths=Turret.windows.map(x=>new Path2D(x));
 const probe=document.createElement('canvas').getContext('2d');
 const visible=(id,x,y)=>probe.isPointInPath(paths[id],x,y);
 const {stamp}=fx;
 function line(x,y,X,Y,width,col,a=1){
   c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function beam(ax,ay,bx,by,w,plasma,a){
   if(a<=0)return;
   const color=plasma?'#1699ff':'#ff6c13',inner=plasma?'#6fefff':'#ffcb62';
   line(ax,ay,bx,by,w*6,color,a*.085);
   line(ax,ay,bx,by,w*3.6,color,a*.18);
   line(ax,ay,bx,by,w*1.84,inner,a*.37);
   line(ax,ay,bx,by,w*.82,'#ffffee',a);
 }
 function fire(g,level,dx,dy){
   const id=g.id,t=g.clock,cols=g.cfg.emitters;
   c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
   if(id===2)c.clip(paths[id]);
   for(const s of g.shots){
     if(!s.active)continue;
     const u=clamp(s.age/s.travel),decay=clamp(1-(s.age-s.travel)/[.082,.049,.037,.073][id]);
     const x=s.tx,y=s.ty;
     for(let j=0;j<cols.length;j++){
       const m=cols[j],ax=m.x*W+dx,ay=m.y*H+dy;
       if(id===3){
         const h=decay*(.9+.1*sin(s.angle+31*t));
         beam(ax,ay,x,y,7,true,h);
         for(let q=0;q<3;q++){
           const a=.13+((s.age*12.1+.23*q)% .78);
           stamp(c,'ice',ax+(x-ax)*a,ay+(y-ay)*a,51,h*.35);
         }
         stamp(c,'blue',x,y,41,h*.67);
       }else if(id===0){
         // Follow the bolt down the rail for the first two projected poses.
         // The free-flight arc then reaches the aim point on the impact tick.
         const stage=Turret.windlassFrame(g),lift=stage===0?0:stage===1?16:41;
         const flight=clamp((s.age-.034)/(s.travel-.034));
         const v=clamp(flight-.55),arc=clamp((ay-y+140)/360)*62+14;
         const xx=a=>ax+(x-ax)*a,yy=a=>ay-lift+(y-ay+lift)*a-4*arc*a*(1-a);
         for(let i=0;flight>0&&i<14;i++){
           const a=v+(flight-v)*i/14,b=v+(flight-v)*(i+1)/14;
           beam(xx(a),yy(a),xx(b),yy(b),1+i*.27,false,decay*i/16);
           stamp(c,'heat',xx(b),yy(b),25-i*.54,decay*i/31);
         }
         stamp(c,'amber',xx(flight),yy(flight),36,decay);
         stamp(c,'hot',xx(flight),yy(flight),15,decay);
       }else{
         const rotary=id===2;
         for(let i=0;i<(rotary?6:1);i++){
           const v=rotary?(u+i*.143)%1:u,b=clamp(v-(rotary?.16+.064*i:.41));
           const sx=ax+(rotary?sin(31*i+s.angle)*69:0);
           const tx=x+sin(3*i+s.angle)*(rotary?10:3),ty=y+cos(i+s.angle)*(rotary?8:2);
           const w=rotary?(2.8-1.24*v):4.24;
           beam(sx+(tx-sx)*b,ay+(ty-ay)*b,sx+(tx-sx)*v,ay+(ty-ay)*v,w,false,decay*(rotary?.77:.99));
         }
       }
     }
   }
   const a=clamp(1-g.kick/[.113,.066,.035,.104][id]);
   if(a>0){
     for(let j=0;j<cols.length;j++){
       const m=cols[j],x=m.x*W+dx,y=m.y*H+dy;
       if(id!==2){
         const b=id===3;
         stamp(c,b?'ice':'heat',x,y,122,a*.87);
         stamp(c,b?'blue':'amber',x,y,60,a*.97);
         stamp(c,'hot',x,y,30,a*.98);
         const angle=Math.atan2(g.aim.y-y,g.aim.x-x);
         for(let i=0;i<14;i++){
           let ph=angle+1.64*sin(5.8*i+g.serial*.91),r=(1.32+sin(i*8))*(21+32*a);
           beam(x+cos(ph)*r*.2,y+sin(ph)*r*.2,x+cos(ph)*r,y+sin(ph)*r,1.15+2*a,b,a*.65);
         }
         if(id===1)stamp(c,'flame',x+cos(angle)*25,y+sin(angle)*25,51,a*.64);
       }
       const flash=clamp(1-g.kick/.072)*level;
       stamp(c,id===3?'ice':'heat',x,y,id===2?363:290,flash*.59);
       if(id===2){
         stamp(c,'amber',x,y,78,.4*a);
         stamp(c,'hot',g.aim.x,g.aim.y,37,.63*a);
       }
     }
   }
   c.restore();
 }
 function reticle(g,small){
   const id=g.id,col=g.cfg.themePalette;
   c.save();c.translate(g.aim.x,g.aim.y);
   const s=(small?1.15:1)*(1+g.hitPulse*1.25);
   c.scale(s,s);
   function circle(r){c.moveTo(r,0);c.arc(0,0,r,0,TAU)}
   c.beginPath();c.lineCap='round';
   if(id!==2)circle([34,64,0,25][id]);
   if(id===1)circle(31);
   for(let i=0;i<4;i++){
     const sx=[1,-1,-1,1][i],sy=[1,1,-1,-1][i];
     const point=(u,v)=>i%2?[sx*v,sy*u]:[sx*u,sy*v];
     if(id===2){
       const R=g.lock?48:53;c.moveTo(sx*(R-19),sy*R*.73);c.lineTo(sx*R,sy*R*.73);c.lineTo(sx*R,sy*(R*.73-17));
       c.moveTo(...point(13,0));c.lineTo(...point(36,0));
     }else{
       c.moveTo(...point([24,19,0,11][id],0));c.lineTo(...point([45,81,0,35][id],0));
       if(id===3){const a=i*Math.PI/2;c.moveTo(30*cos(a+.398),30*sin(a+.398));c.arc(0,0,30,a+.398,a+1.17)}
       if(id===1){c.moveTo(...point(42,0));c.lineTo(...point(42,4))}
     }
   }
   c.lineWidth=id===1?4.2:6.1;c.strokeStyle='rgba(8,12,19,.53)';c.stroke();
   c.strokeStyle=g.hitPulse>0?'#fff':col;c.lineWidth=id===1?1.85:3.25;
   c.shadowBlur=6;c.shadowColor=id===2?'#103b29':g.cfg.reflectionColor;c.stroke();c.fillStyle=col;
   c.beginPath();c.arc(0,0,3.1,0,TAU);c.fill();
   if(g.hitPulse>0){
     for(let j=0;j<4;j++){c.rotate(Math.PI/2);line(8,8,16,16,3.4,'#fff',clamp(g.hitPulse*10))}
   }
   c.restore();
 }
 const icon=[
 new Path2D('M-21 21L12 -12L9 -14L23 -23L17 -7L14 -10L-19 23ZM-14 9L-25 16L-22 8L-8 1ZM-7 15L-16 26L-8 23L1 9Z'),
 new Path2D('M0 -26Q4 -26 5 -10L25 -1L25 5L4 3L3 16L10 21L10 24L0 22L-10 24L-10 21L-3 16L-4 3L-25 5L-25 -1L-5 -10Q-4 -26 0 -26'),
 null,new Path2D('M22 0A22 22 0 1 1-22 0A22 22 0 1 1 22 0 M-30 0H-12M-1 -30V-12M12 0H30M0 12V30M5 0A5 5 0 1 1-5 0A5 5 0 1 1 5 0')
 ];
 function hud(g,lang,small){
   c.save();const id=g.id,col=g.cfg.themePalette;
   c.lineWidth=3;c.fillStyle=c.strokeStyle=col;c.shadowColor=id===3?'#00cfff':'#160c05';c.shadowBlur=9;
   if(id===2){
     c.shadowColor='#001d18';c.shadowBlur=6;
     c.font='bold '+(small?34:24)+'px monospace';c.lineWidth=4;c.strokeStyle='#0d3935';
     c.textBaseline='middle';
     const label=(text,x,width)=>{c.strokeText(text,x,154,width);c.fillText(text,x,154,width)};
     const right=canvas.scoreRight??1451;
     label('CIWS',215,360);c.textAlign='right';label((lang?'擊毀 ':'DOWNED ')+g.score,right,max(1,right-1052));
     c.translate(836,157);c.textAlign='center';c.font='bold 17px monospace';
     for(let i=-12;i<=12;i++){
       line(i*16,0,i*16,i%5?-5:-12,2,'#ddffe4',.96);
       if(i%5===0)c.fillText(String(45+i).padStart(3,'0'),i*16,-24);
     }
     line(-6,10,0,4,2,col);line(0,4,6,10,2,col);
   }else{
     c.translate(79,72);if(small)c.scale(1.33,1.33);
     if(id===3)c.stroke(icon[id]);else c.fill(icon[id]);
     c.textAlign='left';c.textBaseline='middle';c.font='800 '+(id===3?48:54)+'px Barlow, "DIN Condensed", sans-serif';
     c.lineWidth=3;c.strokeStyle='rgba(7,10,14,.72)';c.strokeText(String(g.score),42,2);c.fillText(String(g.score),42,2);
   }
   c.restore();
 }
 function draw(g,level=1,lang=0,small=false,clean=false){
   const id=g.id,tex=plates[g.cfg.name],v=world.draw(g,level),t=g.clock;
   c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   const z=level*g.trauma*g.trauma,f=g.kick,h=g.shock;
   const bump=g.impulse*level*max(0,1-h/.21)**2;
   let dx=sin(h*79)*bump*7,dy=sin(h*62)*bump*9;
   if(id===0)dy+=z*21*sin(f*31);
   else if(id===1){dx+=z*sin(t*161)*6;dy+=z*(sin(t*126)+.4)*5.9}
   else if(id===2){dx+=z*cos(t*227)*2.4;dy+=z*sin(t*270)*2.1}
   else dy+=z*sin(f*59)*7;
   // Small overscan covers even the strongest displacement. The foreground
   // sight is always drawn after this transform, in input coordinates.
   // Let the ballista recoil about the upper masonry. Its long stroke
   // previously revealed a second copy of the stone arch at the top.
   const zoom=1+max(.003*z+(id===3?z*.014:0)+.009*bump,id===0?2*abs(dy)/H:0,id===0?2*abs(dx)/W:0);
   c.save();c.translate(W*.5+dx,H*.5+dy);c.scale(zoom,zoom);c.translate(-W*.5,-H*.5);
   if(id!==0&&(dx||dy))c.drawImage(tex,-12,-18,W+24,H+36);
   c.drawImage(tex,0,0,W,H);
   c.save();c.clip(paths[id]);c.translate(-dx*.72,-dy*.75);
   if(id!==2&&(dx||dy))c.drawImage(tex,0,0,W,H);
   fx.behind(c,g);c.drawImage(v,0,0,W,H);
   fx.bursts(c,g,level);c.restore();
   if(id===0){
     // The Blender rig shares the plate's camera transform. One draw per
     // frame covers the moving string, twin windlasses, feed fork and bolt.
     const pose=Turret.windlassFrame(g);
     c.drawImage(plates.windlass,(pose%4)*960,Math.floor(pose/4)*512,960,512,355,429,960,512);
   }
   fx.ambient(c,g);
   c.restore();
   // Light travels through the window, behind the metal struts.
   c.save();
   if(id===3||id===1){c.translate(dx,dy);c.clip(paths[id]);c.translate(-dx,-dy)}
   if(id===0)dy+=(g.cfg.emitters[0].y-.5)*H*(zoom-1);
   fire(g,level,dx,dy);c.restore();
   if(level){
     c.save();c.globalCompositeOperation='lighter';
     const flash=level*clamp(1-f/.07);
     if(flash>0){
       if(id===0){for(const x of [323,1270,830])stamp(c,'heat',x,678,387,.39*flash)}
       if(id===1)for(const x of [345,1327])stamp(c,'amber',x,676,350,.36*flash);
       if(id===2)stamp(c,'foam',836,849,521,.28*flash,104);
       if(id===3)for(const x of [444,1228])for(const y of [260,738])stamp(c,'ice',x,y,405,.53*flash);
     }
     if(bump>.01)stamp(c,id===3?'blue':'heat',g.aim.x,g.aim.y,876,bump*.21);
     c.restore();
     const blur=level*max(clamp(1-g.blur*1000/g.cfg.blurPulseMs)*.67,g.impulse>.72?clamp(1-h/.108):0);
     if(blur>.1){
       // Brief radial double sample. The center sight is redrawn sharply below.
       c.save();c.globalAlpha=.235*blur;
       c.drawImage(canvas,-2*blur,-1.2*blur,W+4*blur,H+2.4*blur);c.restore();
     }
   }
   if(!clean){hud(g,lang,small);reticle(g,small)}
 }
 return {draw,visible};
}
