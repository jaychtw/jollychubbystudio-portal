(function(){
 const navy='#0a1326',white='#fffaf0',gold='#ffce47',silver='#c9d6e5',{tr}=L10n;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 window.drawInterface=function(c,icons){
  const kit=interfaceKit(c),{text,body,box,action,rect,path,grad,arrow,shade,check,note,canister}=kit;
  function badge(x,y,scale){
   c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-.043);
   shade('#040b1e',12,7);
   path([[14,0],[382,0],[367,57],[0,57]],'#121e36','#b7c4d3',3);shade('transparent');
   c.save();c.translate(0,4);check(21,0,36,45,9,.64);check(327,0,43,45,9,.64);c.restore();
   text(L10n.tw?'MUSIC PLAYING YELLOW TRUCKS':'MUSIC PLAYING',190,25,L10n.tw?25:48,grad(0,-26,0,19,'#fff','#fff','#b3cae0'),'center',265,.21,4);
   for(let j=0;j<3;j++)path([[398+j*19,5],[411+j*19,5],[401+j*19,37],[388+j*19,37]],['#ff5a28','#ffae25','#ffdd60'][j]);
   let main=L10n.tw?tr('title'):'YELLOW TRUCKS',logoSize=L10n.tw?75:91,logoX=L10n.tw?198:219;
   text(main,logoX,97,logoSize,'#11182a','center',443,.2,18);
   text(main,logoX,95,logoSize,'#fa641b','center',443,.2,6);
   text(main,logoX,89,logoSize,grad(0,-38,0,31,'#fffbb7','#ffdf55','#ffad19'),'center',443,.2,6);
   path([[0,135],[394,135],[385,141],[-18,141]],'#ffab23');
   path([[191,145],[390,145],[372,148],[174,148]],'#ff4a2b');
   c.save();shade('#ff9c16',5);note(427,141,34,'#fff7d8',.1);c.restore();
   c.restore()
  }
  function button(id,x,y,w,h,label,primary=false,sz=24){
   let hot=action(id,x,y,w,h,id==='lang'?tr('switchAria'):label);
   c.save();
   if(primary){shade('#150e16a8',11,5);box(x,y+5,w,h,'#9d331d','#232035',h*.15,8,3);shade('transparent')}
   let color=primary?grad(0,0,0,h,hot?'#ffffb5':'#ffea76',hot?'#ffce2c':'#ffbd26',hot?'#ffad2b':'#ff9021'):hot?'#374e70':'#111e33ee';
   box(x,y,w,h,color,primary?'#fff6b8':hot?gold:'#8e9fb9',h*.15,7,2);
   if(primary){
    for(let i=0;i<3;i++){arrow(x+w-31-i*h*.165,y+h*.51,h*.17,navy)}
    text(label.toUpperCase(),x+w*.398,y+h*.474,sz,navy,'center',w*.62,.17)
   }else text(label.toUpperCase(),x+w*.5,y+h*.48,sz,hot?gold:white,'center',w-23,.12);
   c.restore();
  }
  function speaker(x,y,s,m,hot){
   c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.23);
   if(!m){
    for(let t of [-1,1]){c.save();c.translate(t*9,0);path([[-7,7],[-11,-7],[4,-10],[8,10]],'#9faeb9',navy,2);c.fillStyle='#283954';c.beginPath();c.ellipse(3,0,9,12,.12,0,Math.PI*2);c.fill();c.strokeStyle=white;c.lineWidth=2;c.stroke();
    c.beginPath();c.arc(1,0,3.4,0,Math.PI*2);c.fillStyle='#cddeea';c.fill();c.restore()}
   }else{path([[-16,-5],[-2,-5],[15,-17],[15,17],[-2,5],[-16,5]],'#ffc729',navy,2);path([[-18,-4],[10,-11],[10,-5],[-18,-1]],'#fff6c1');c.beginPath();c.ellipse(14,0,7,17,0,0,Math.PI*2);c.fillStyle='#97531b';c.fill();c.strokeStyle='#ffe17b';c.stroke()}
   c.restore()
  }
  function garage(g,w,h,p){
   let a=fleet[g.id],model=L10n.driver(g.id),unit=p?1:Math.min(1.23,h/732,w/1260),
       top=h-149,lp=p?27:43*unit,py=p?Math.max(340,h*.462):h*.316;
   rect(0,0,w,h,p?grad(0,0,0,h,'#0b1025b2','#07102400','#071126e0','#071126','#071126'):grad(0,0,w*.565,0,'#091328fe','#0a152bed','#0a1328de','#0913297c','#09122500'));
   rect(0,h*.674,w,h*.326,grad(0,h*.674,0,h,'#0a122300','#0a112568','#090f22ed'));
   if(!p){
    c.save();c.globalAlpha=.13;check(17,0,w*.33,78,26,.38);c.restore();
    badge(lp+9,44*unit,unit);
    button('lang',w-395,24,99,46,tr('switchLang'),false,21);
    button('guide',w-286,24,150,46,tr('guide'),false,21);
    button('sound',w-125,24,103,46,tr(g.muted?'muted':'on'),false,19);
   }else{
    badge(28,26,.68);button('guide',w-218,17,203,49,tr('guide'),false,23);
    button('lang',w-219,75,93,46,tr('switchLang'),false,20);button('sound',w-119,75,105,46,tr(g.muted?'muted':'on'),false,18);
   }
   let width=p?w-2*lp:422*unit;
   if(!p)top=h-138*unit;
   let compact=p?Math.min(1.19,(h-py-155)/300):unit;
   let ys=p?py:Math.min(py,top-321*unit);
   if(!p){
    // Numbered selectors use the same 3D paint and speaker rig as the garage.
    let ix=w*.664;
    text(tr('rotate'),ix,top-20,17,'#e9f1fb','center',190,.13,4);
    for(let side of [-1,1])arrow(ix+side*75,top-18,6,gold,side)
   }
   const ds=p?compact:unit;
   const cap=L10n.type(a.cls);
   box(lp-3,ys,136*ds,29*ds,gold,null,8,3);
   text(cap,lp+63*ds,ys+13*ds,20*ds,navy,'center',121*ds,.15);
   for(let i=0;i<a.max;i++)canister(lp+159*ds+i*21*ds,ys+13*ds,31*ds);
   text(tr('nitro',a.max),lp+(168+21*a.max)*ds,ys+14*ds,20*ds,silver,'left',122*ds,.1);
   text(model.name.toUpperCase(),lp,ys+60*ds,54*ds,white,'left',width,.15,3);
   text(model.perk.toUpperCase(),lp,ys+102*ds,24*ds,gold,'left',width,.11);
   body(model.desc,lp,ys+130*ds,16*ds,'#d5dfef','left',width);
   let my=ys+166*ds;
   if(p&&top-my>259){text(tr('selectTruck'),lp,h-232,22,silver,'left',w-60,.13);}
   if(!p)text(tr('melody'),lp,my,19*ds,'#c0d1e6','left',145,.1);
   for(let i=0;i<2;i++){
    let on=g.m===i,x=lp+(p?i*(width*.5+5):0),y=p?my:my+(19+i*65)*ds,
    sw=p?width*.5-5:width,sh=p?75*ds:56*ds,hot=action('song'+i,x,y,sw,sh,L10n.tune(i)+' • '+tr(i?'surge':'burst'));
    c.save();box(x,y,sw,sh,on?'#453024ec':hot?'#243e5a':'#15213ae6',on||hot?gold:'#60728c',11,6,on?2.5:1.5);
    if(on){path([[x+13,y],[x+22,y],[x+11,y+sh],[x+2,y+sh]],gold);shade('#ff9424',12)}
    if(!p)speaker(x+48*unit,y+sh*.49,1.02*unit,i,on);
    shade('transparent');let inset=p?sw*.5:82*ds;
    text(L10n.tune(i),x+inset,y+sh*.327,(p?23:22)*ds,on?gold:white,p?'center':'left',sw-(p?29:139*ds),.106);
    body(tr(i?'surge':'burst'),x+inset,y+sh*.725,(p?15:14)*ds,on?'#ffe5b6':'#c1cde2',p?'center':'left',sw-41);
    if(!p)for(let j=0;j<5;j++){let val=(on?14+Math.sin(j*3+g.t*9)*(g.reduced?0:7):j===2?18:j%2===1?12:6)*ds;rect(x+sw-48*ds+6*j*ds,y+sh*.5-val*.5,3.7*ds,val,on?gold:'#8396ae')}
    c.restore()
   }
   if(p)top=h-195;
   let bx=p?15:34*unit,
       tw=p?w-2*bx:w-Math.max(285,w*.235)-2*bx-20*unit,
       pitch=tw/7,cw=pitch-(p?2:6),ch=p?76:Math.min(104*unit,pitch*.87);
   if(p)top=h-201;
   for(let i=0;i<7;i++){
    let x=bx+i*pitch,y=top+(p?0:6),on=g.id===i,lock=i===6&&!g.unlocked;
    let hot=action('truck'+i,x,y,cw,ch,lock?tr('locked'):L10n.driver(i).name);
    if(on&&!p)y-=6;
    c.save();
    let bg=on?grad(0,y,0,y+ch,'#ffe897','#f3aa33'):grad(0,y,0,y+ch,'#40516c','#19263d');
    box(x,y,cw,ch,lock?'#10192cdc':bg,hot||on?gold:'#77879f',p?6:14,6,hot||on?3:1.5);
    if(on)box(x+4,y+3,cw-8,ch-7,null,'#fff0c1',p?4:13,4,1.5);
    if(icons[i]){
     let iw=Math.min(cw*.93,ch*1.54);
     if(lock)c.globalAlpha=.14;
     c.drawImage(icons[i],x+(cw-iw)/2,y+(ch-iw*.64)*.5,iw,iw*.64);c.globalAlpha=1
    }
    if(!p&&!lock)text('0'+(i+1),x+20,y+13*unit,16*unit,on?navy:white,'left',29,.16);
    if(lock){
     let lx=x+cw*.5,ly=y+ch*.45;
     c.strokeStyle='#bac6d7';c.lineWidth=4;c.beginPath();c.arc(lx,ly-5,9,PI,2*PI);c.stroke();box(lx-13,ly-6,26,20,'#ced8e5',null,0,4);rect(lx-2,ly-1,4,9,navy);
     text(tr('unlock'),lx,y+ch*.817,p?14:17,'#ced8e5','center',cw-16,.09)
    }c.restore()
   }
   if(p)button('start',23,h-110,w-46,81,tr('start'),true,45);
   else{
    let x=bx+tw+20*unit;
    button('start',x,top+6,w-x-bx,Math.min(ch,99*unit),tr('start'),true,49*unit)
   }
   if(g.toast||g.hover==='truck6'&&!g.unlocked){
    let y=p?h*.393:h-178*unit,x=p?w*.5:w*.69;
    box(x-222,y-24,444,50,'#0b152bef',gold,10);text(L10n.notice(g.toast||'unlockHint'),x,y,21,gold,'center',411,.08)
   }
  }
  function modal(g,w,h,port){
   let guide=g.mode==='guide',results=g.mode==='results',ww=port?w-40:guide?810:586,hh=guide?(port?841:642):results?559:493;
   let x=(w-ww)/2,y=(h-hh)/2;
   rect(0,0,w,h,'#060d20ae');c.save();c.translate(x,y);
   box(0,0,ww,hh,grad(0,0,0,hh,'#1e2e48','#0d1629','#0b1428'),'#a2b6d1',0,19,2);
   c.save();check(28,0,ww-67,48,16,.07);c.restore();
   let title=tr(guide?'guide':results?(g.race.order.indexOf(g.race.me)===0?'win':'complete'):'paused').toUpperCase();
   text(title,ww*.5,52,54,gold,'center',!guide&&!results?ww-306:ww-94,.15,4);
   function b(id,xx,yy,sw,sh,label,main=false,size=24){c.save();c.translate(-x,-y);button(id,x+xx,y+yy,sw,sh,label,main,size);c.restore()}
   if(guide){
    body(tr('intro'),ww*.5,104,19,white,'center',ww-40);
    const rows=L10n.guide;
    let rowH=port?76:52;
    rows.forEach(([k,n,z],i)=>{
     let yy=141+i*rowH;box(27,yy,118,39,'#334966','#728cac',8,5);text(k,86,yy+18,21,white,'center',100,.13);
     text(n.toUpperCase(),160,yy+18,21,gold,'left',180,.08);
     body(z,port?31:343,yy+(port?54:20),port?17:15,'#eef4ff','left',ww-(port?62:368))
    });
    let yy=port?622:482;
    text(tr('curb'),32,yy,23,gold,'left',ww-50,.13);
    body(tr('bags'),32,yy+30,16,'#dce4f5','left',ww-64);
    body(tr('items'),32,yy+57,16,'#dce4f5','left',ww-64);
    if(port)body(tr('touch'),32,yy+86,17,'#dce4f5','left',ww-64);
    b('back',ww/2-122,hh-75,244,52,tr('back'),true,25)
   }else if(results){
    let r=g.race,a=r.me;
    text(tr('circuit'),ww/2,103,23,silver,'center',ww-70,.12);
    for(let [i,o] of r.order.entries()){
     let y=132+i*41,active=o===a;
     box(32,y,ww-64,37,active?gold:i%2?'#22314a':'#19263e',null,9,3);
     text(i+1,61,y+17,23,active?navy:silver,'center',40,.15);
     text(L10n.driver(o.id).name.toUpperCase(),90,y+17,21,active?navy:white,'left',ww-261,.1);
     text(o.done?clockText(o.time):tr('behind',Math.max(1,Math.round(a.s-o.s))),ww-55,y+17,21,active?navy:silver,'right',157,.1)
    }
    text(tr('stats',clockText(a.best),r.events.caught,r.events.used),ww/2,405,21,white,'center',ww-53,.12);
    text(tr(g.arrival?'obtained':g.record?'newRecord':'best',clockText(g.best)),ww/2,443,21,gold,'center',ww-50,.12);
    b('garage',32,477,(ww-80)*.44,56,tr('garage'));b('retry',ww*.49,477,ww*.51-32,56,tr('again'),true,27)
   }else{
    b('resume',45,101,ww-90,66,tr('resume'),true,37);
    for(let i=0;i<4;i++){
     let [id,label]=[['guide',tr('guide')],['sound',tr(g.muted?'off':'on')],['mirror',tr(g.mirror?'mirrorOn':'mirrorOff')],['quality',tr(g.low?'low':'high')]][i];
     b(id,45+i%2*(ww-76)*.5,195+Math.floor(i/2)*66,(ww-104)*.5,54,label)
    }
    b('lang',ww-143,24,120,49,tr('switchLang'),false,21);
    body(tr('resetWarning'),ww/2,360,17,silver,'center',ww-66);
    b('retry',45,395,(ww-105)*.5,56,tr('restart'));b('garage',45+(ww-76)*.5,395,(ww-105)*.5,56,tr('garage'))
   }
   c.restore()
  }
  return function(g,d,W,H){
   let p=W/H<1.14,scale=p?Math.min(W/576,H/950):Math.min(W/1216,H/720);
   let w=W/scale,h=H/scale;kit.set(g);c.save();c.scale(scale,scale);
   if(g.mode==='garage')garage(g,w,h,p);
   else if(g.mode==='race'||g.mode==='count'||g.mode==='finish')raceUI(g,d,w,h,kit,p);
   else modal(g,w,h,p);
   c.restore();return kit.zones.map(o=>({...o,x:o.x*scale,y:o.y*scale,w:o.w*scale,h:o.h*scale}));
  }
 };
 const PI=Math.PI;
})();
