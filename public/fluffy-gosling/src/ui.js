(function(){
'use strict';
const {clamp,ease,mix,cast,WAVE,pathNames,ZONE}=Surf,{sin,cos,max,min,PI,abs}=Math;
const ink='#142f51',navy='#0b2646',cream='#fffcf0',gold='#ffdc70';
const names=['chough','vulture','eagle'];
const lines=['I don’t know how your egg ended up in our nest, but you won’t find answers here on the farm.',
  'I heard Mama Cow say there are some geese across the canyon.','Thanks… Dad…?'];
const phrases=[['Those curls!','Did you pack a sail?'],['Let the sky','hold you, kid!'],['That’s quite a climb.','Race you to the top?']];
const gifts=['Ridge Tailwind','Golden Updraft','Final Thermal'];
// Both pages are 1672×941. Their printed gutters are at different heights.
// These 16:9 crops stop just inside the ink, even with bilinear filtering.
const panels={
  intro:[
    [20,8,800,450,'Duckie points at Seb. “You are no duck, you’re a GOOSE!”'],
    [854,8,800,450,'Seb gasps. “WHAT?”'],
    [10,469,816,459,'Duckie leans on the fence. “And a fluffy one!”'],
    [844,469,820,461.25,'Seb stands in the meadow, covered in silky white curls.']
  ],
  ending:[
    [10,5,816,459,'The Greylag points downhill. “You’re not one of us, kid. You’re with them.”'],
    [847,5,816,459,'Seb spots a flock of curly white geese on the farm below.'],
    [10,476,816,459,'He spreads his wings and slides down the slope to meet them.'],
    [847,476,816,459,'The whole flock gathers around Seb for a hug.']
  ]
};
const panelSeconds=line=>line===0?4:3;
const number=n=>n.toLocaleString('en-US');
const font='"Arial Rounded MT Bold", "Trebuchet MS", "Arial", sans-serif';
window.createHUD=function(c,imgs){
  let buttons=[],s;
  const txt=(str,x,y,size=25,col=ink,align='center',weight=700,face=font)=>{
    c.font=weight+' '+size+'px '+face;c.fillStyle=col;c.textBaseline='middle';c.textAlign=align;c.fillText(str,x,y);
  };
  function shadow(blur=8,dy=4,col='#0618345c'){
    c.shadowColor=col;c.shadowBlur=blur;c.shadowOffsetY=dy;
  }
  function flat(){c.shadowBlur=0;c.shadowOffsetY=0;c.shadowColor='transparent'}
  function stampPath(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
  function box(x,y,w,h,r,fill,line,sw=1.8){
    stampPath(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=sw;c.stroke()}
  }
  function path(d,col,stroke,w=2){
    const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function grad(y,h,top,low){
    const a=c.createLinearGradient(0,y,0,y+h);a.addColorStop(0,top);a.addColorStop(1,low);return a;
  }
  function feather(x,y,k=1,color=gold){
    c.save();c.translate(x,y);c.scale(k,k);
    path('M-12 12 Q-18 -10 13 -19 Q19 -8 10 -3 L13 -4 Q9 4 0 5 L4 6 Q-3 11 -9 11 Q-2 2 9 -12 Q-4 -1 -12 12Z',color);
    path('M-16 18 Q-4 2 8 -11',null,color,2.4);c.restore();
  }
  function icon(k,x,y,color=ink,scale=1){
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(k==='sound'||k==='mute'){
      path('M-16 -6 H-10 L-2 -13 Q1 -15 1 -12 V12 Q1 15 -2 13 L-10 6 H-16 Z',color);
      path(k==='sound'?'M6 -6 Q12 0 6 6 M11 -11 Q22 0 11 11':'M7 -5 L17 5 M7 5 L17 -5',null,color,3.1);
    }else if(k==='pause'){box(-11,-13,8,26,2,color);box(3,-13,8,26,2,color)}
    else if(k==='play')path('M-9 -13 Q-9 -16 -5 -14 L13 -2 Q16 0 13 2 L-5 14 Q-9 16 -9 13Z',color);
    else if(k==='forward')path('M-6 -10 L5 0 -6 10',null,color,4.6);
    else if(k==='restart')path('M-12 -5 A13 13 0 1 1 -12 5 M-13 -14 L-13 -4 -3 -4',null,color,3.9);
    else if(k==='close')path('M-10 -10 L10 10 M10 -10 L-10 10',null,color,4);
    else if(k==='expand')path('M-14 -5 V-13 H-6 M6 -13 H14 V-5 M-14 5 V13 H-6 M6 13 H14 V5',null,color,3);
    else if(k==='settings')path('M-14 -9 H-7 M-1 -9 H14 M-14 0 H3 M9 0 H14 M-14 9 H-7 M-1 9 H14 M-5 -13 V-5 M6 -4 V4 M-5 5 V13',null,color,3.4);
    else if(k==='book')path('M0 -9 Q-8 -14 -16 -11 V11 Q-8 8 0 13 Q8 8 16 11 V-11 Q8 -14 0 -9 V13',null,color,2.7);
    else if(k==='home')path('M-15 0 L0 -14 L15 0 H12 V12 H4 V3 H-4 V12 H-12 V0Z',color);
    c.restore();
  }
  function hit(id,label,x,y,w,h){
    buttons.push({id,label,x,y,w,h});return s.hover===id||s.focus===id;
  }
  function glass(x,y,w,h,bright=false){
    shadow(12,4);box(x,y,w,h,h/2,grad(y,h,bright?'#44668bea':'#516786c9',bright?'#17375af5':'#142a49cc'));
    flat();box(x,y,w,h,h/2,null,'#ffffffa8',1.8);
  }
  function round(id,label,k,x,y){
    const on=hit(id,label,x-32,y-32,64,64);
    glass(x-27,y-27,54,54,on);icon(k,x,y,on?gold:cream,.93);
  }
  function button(id,label,x,y,w,h=63,k='',style='sun',size=26){
    const on=hit(id,label,x-w/2,y-h/2,w,h),dark=style==='ink';
    c.save();c.translate(x,y+(s.pressed===id?2:on?-2:0));
    if(on)c.scale(1.03,1.03);
    shadow(14,5);box(-w/2,-h/2+4,w,h,h/2,dark?'#0b1e38':'#ae591b');flat();
    const bg=dark?grad(-h/2,h,on?'#537bac':'#3c6085','#173251'):grad(-h/2,h,on?'#ffffc5':'#fff392',on?'#ffc237':'#ffae21');
    box(-w/2,-h/2,w,h,h/2,bg,dark?'#e7faffcc':'#fffbd7',2.4);
    box(-w/2+4,-h/2+4,w-8,h-8,h/2-4,null,dark?'#ffffff1c':'#fffcb762',1.6);
    const col=dark?cream:'#402715';
    c.font='800 '+size+'px '+font;
    const shift=k?19:0;
    if(k)icon(k,-c.measureText(label).width/2-5,0,col,size/30);
    txt(label,shift,1,size,col,'center',800);
    c.restore();
  }
  function caption(str,x,y,size,w,bright=false){
    if(!w){c.font='700 '+size+'px '+font;w=c.measureText(str).width+44}
    glass(x-w/2,y-size*.5-12,w,size+24,bright);
    txt(str,x,y+1,size,bright?gold:cream);
  }
  function twinkle(x,y,r){
    c.save();c.translate(x,y);c.scale(r/12,r/12);
    path('M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12','#fff7b4');c.restore();
  }
  function scenic(img){c.drawImage(img,0,0,1280,720)}
  function title(){
    scenic(imgs.cover);
    const t=s.reduced?0:s.clock;
    c.save();shadow(19,10,'#10234466');
    c.drawImage(imgs.title,59,73+sin(t*1.85)*3.2,554,369);c.restore();
    if(!s.reduced)for(let i=0;i<20;i++){
      const f=(i*.592+t*.136)%1;
      twinkle(624+606*((i*.781+f*.06)%1),637-185*((i*.767+f*.47)%1),.2+sin(f*PI)**4*(4+i%5));
    }
    button('play','Play',328,509,276,76,'play','sun',34);
    button('help','How to play',328,601,246,58,'book','ink',24);
    if(s.best)caption('Best   '+number(s.best),328,670,19);
    round('mute',s.muted?'Enable sound':'Mute sound',s.muted?'mute':'sound',s.full?1076:1149,57);
    round('settings','Settings','settings',s.full?1149:1222,57);
    if(s.full)round('full','Toggle full screen','expand',1222,57);
  }
  function comic(){
    const ending=s.state==='ending',page=panels[s.state],last=s.line===page.length-1;
    const [x,y,w,h]=page[s.line];
    c.drawImage(ending?imgs.ending:imgs.opening,x,y,w,h,0,0,1280,720);
    c.fillStyle=grad(580,140,'#0b1a3000','#09193270');c.fillRect(0,580,1280,140);

    // Keep the art's centre and its speech balloons unobstructed.
    const label=last?(ending?'Postcard':'Continue'):'Next',width=last?176:134;
    const nx=1248-width;
    const nextOn=hit('next',label,nx-5,611,width+10,76);
    glass(nx,620,width,58,nextOn);
    txt(label,nx+width/2-14,650,24,nextOn?gold:cream);
    icon('forward',1220,649,gold,.85);
    if(!ending||!last){
      const skipOn=hit('skip','Skip story',105,611,166,76);
      glass(110,620,156,58,skipOn);txt('Skip story',188,650,22,skipOn?gold:cream);
    }
    if(s.line){
      const px=nx-50,prevOn=hit('prev','Previous panel',px-38,611,76,76);
      glass(px-29,620,58,58,prevOn);icon('forward',px,649,prevOn?gold:cream,-.85);
    }
    const playing=s.autoPanels;
    const active=hit('auto',playing?'Pause story':'Play story',23,611,76,76);
    glass(32,620,58,58,active);icon(playing?'pause':'play',61,649,active?gold:cream,.83);
    for(let i=0;i<page.length;i++){
      const left=32+306*i;
      box(left,707,298,5,3,i===s.line?'#ffdc7088':'#ffffff6e');
      if(i<=s.line){
        const portion=i<s.line||!playing&&!s.age?1:clamp(s.age/panelSeconds(i));
        box(left,707,max(5,298*portion),5,3,i===s.line?gold:cream);
      }
    }
  }
  function dialogue(){
    const end=s.state==='landing',id=s.line,who=end?'Greylag':id===2?'Seb':'Duckie';
    const lines2=end?['You’re not one of us, kid. You’re with them.']:
      id===0?['I don’t know how your egg ended up in our nest,','but you won’t find answers here on the farm.']:[lines[id]];
    if(end&&s.age<1.25)return;
    shadow(21,6);box(115,536,1050,146,33,'#fffcf1f7','#fffde4',3);flat();
    box(143,514,161,46,23,who==='Duckie'?'#075d53':'#234266','#fff6db',2.3);
    txt(who,224,537,23,cream);
    lines2.forEach((v,i)=>txt(v,163,612+(i-(lines2.length-1)/2)*35,24,ink,'left'));
    round('next','Continue','forward',1109,611);
    if(!end)button('skip','Skip story',1144,60,202,54,'','ink',21);
  }
  function flightHud(info){
    const {f,age,state}=s;
    const textScore=number(f.score),sw=max(145,86+textScore.length*21);
    glass(31,30,sw,58);
    shadow(8,0,'#ffc0229e');feather(65,58,1.07);flat();
    txt(textScore,94,60,34,cream,'left',800);
    if(f.multiplier>1) {
      box(sw+39,39,64,40,21,'#ffda70','#fff1c5',2);
      txt('×'+f.multiplier,sw+71,60,24,navy);
    }
    round('pause','Pause','pause',1218,59);
    const bar=235;
    glass(49,639,bar+40,45);
    box(89,653,bar-12,18,10,'#081d344f','#ffffef88',1.5);
    if(f.glow>.005){
      const amount=max(10,(bar-12)*f.glow);
      shadow(10,0,'#ffba0c');box(90,654,amount,16,8,grad(654,16,'#fff4a2','#ffa921'));flat();
    }
    shadow(7,2,'#142440cc');txt('FLUFF GLOW',104,621,19,'#fffdf2','left',800);flat();
    shadow(10,2,'#f8992c8f');box(28,626,69,69,35,grad(627,68,'#576381','#243854'),'#ffedac',3);flat();
    feather(62,660,1.1);
    const ready=f.ready&&f.active&&f.held>=.22;
    const remain=(1-((f.d/WAVE)%1))*WAVE;
    const gamepad=s.input==='pad', touch=s.input==='touch';
    const key=touch?'Hold':gamepad?'A':'Space';
    if(state==='run'&&!f.save){
      if(ready)caption('Release!',740,621,28,201,true);
      else if(f.perfectFlash>0){
        c.save();c.globalAlpha=ease(f.perfectFlash*3);
        caption('Perfect puff!',695,596+18*f.perfectFlash,24,209,true);c.restore();
      }else if(f.t<2.9)caption(touch?'Drag to steer':gamepad?'Steer with the left stick':'Steer with  ←  →  or  A  D',660,579,23);
      else if(!f.jump && !f.active && f.perfect<1 && remain<39 && remain>9)caption('Hold '+(touch?'to tuck':key+' to tuck'),679,620,23);
      if(!ready&&(f.perfect<3 || f.t-f.lastAction>8)){
        const hint=f.active?'Release at the crest':touch?'Hold to tuck':key+'   Tuck & Puff';
        caption(hint,1110,660,21,276,ready);
      }
    }
    if(f.save>0)caption('Soft landing!',680,628,23,211);
    if(state==='thermal')caption('Final Golden Thermal',640,104,25,326,true);
    else{
      const dist=f.d-f.zone*ZONE;
      if(dist<57){c.save();c.globalAlpha=ease((57-dist)/13);caption(pathNames[f.zone],640,132,25,null,true);c.restore()}
      if(info.guide){
        const {x,y,id,u}=info.guide;
        const bx=clamp(x-119,240,998),by=clamp(y-111,70,300);
        const gift=u>105, words=gift?[gifts[id]]:phrases[id];
        c.save();c.globalAlpha=ease((u-33)/7)*ease((150-u)/9);
        shadow(14,6);box(bx-130,by-46,260,92,25,cream);flat();
        c.fillStyle=cream;c.beginPath();c.moveTo(bx+50,by+40);c.quadraticCurveTo(bx+57,by+62,bx+86,by+69);c.lineTo(bx+77,by+40);c.fill();
        if(gift) {txt(cast[id],bx,by-15,17,'#855331');txt(words[0],bx,by+13,23,navy)}
        else words.forEach((w,i)=>txt(w,bx,by+(i-.5)*27+2,22,navy));
        c.restore();
      }
    }
  }
  function postcard(){
    scenic(imgs.home);
    shadow(24,8);box(46,41,533,636,13,'#fff9e9');flat();
    box(58,53,509,612,8,null,'#b2834f',1.5);
    txt('S W I S S   A L P S',313,90,17,'#836440');
    txt('Welcome home, Seb!',313,136,40,ink,'center',700,'Georgia, serif');
    box(92,179,441,2,1,'#d5bf99');
    feather(186,229,1.32,'#bd7016');txt(number(s.f.score),337,230,51,navy,'center',800);
    txt(s.record?'New personal best':'Best   '+number(s.best),313,276,20,'#704414');
    const rows=[['Blossoms',s.f.counts[0]],['Pearls',s.f.counts[1]],['Feathers',s.f.counts[2]]];
    rows.forEach(([k,n],i)=>{
      txt(String(n),164+i*148,328,31);txt(k,164+i*148,358,19,'#654b34');
    });
    txt(s.f.perfect+' perfect puffs    ·    '+s.f.bestChain+' best chain',313,400,21);
    names.forEach((name,i)=>{
      c.save();c.translate(163+i*149,493);c.rotate([-.076,.04,-.03][i]);
      shadow(4,3,'#72502955');box(-63,-65,126,128,3,'#fffdf6','#c49e70');flat();
      c.setLineDash([3,4]);box(-59,-61,118,120,2,null,'#bc9d79',2);c.setLineDash([]);
      c.drawImage(imgs[name],-53,-55,106,87);txt(['Chough','Vulture','Eagle'][i],0,45,16);c.restore();
    });
    button('again','Fly again',212,608,237,59,'restart','sun',23);
    button('home','Title',438,608,154,57,'home','ink',22);
  }
  function menu(){
    const page=s.menu;
    buttons=[];c.fillStyle='#05183393';c.fillRect(0,0,1280,720);
    const help=page==='help',pause=page==='pause';
    const h=help?546:focusHeight(page),y=(720-h)/2;
    function focusHeight(m){return m==='quit'?342:476}
    shadow(35,10);box(305,y,670,h,38,'#fffbec','#fffdf5',3);flat();
    txt(help?'How to play':pause?'Flight paused':page==='quit'?'Leave this flight?':'Settings',640,y+63,42,ink,'center',700,'Georgia, serif');
    round('back',pause?'Resume':'Back','close',915,y+55);
    if(help){
      const rows=[
        ['Steer','A / D   or   ← / →','Follow the flowers, pearls and feathers.'],
        ['Tuck','Hold Space, S or ↓','Build speed as the cloud dips.'],
        ['Puff','Release on gold','Watch for “Release!” to catch a high arc.']
      ];
      if(s.input==='touch'){rows[0][1]='Drag left or right';rows[1][1]='Hold the screen'}
      if(s.input==='pad'){rows[0][1]='Stick or D-pad';rows[1][1]='Hold A / ×'}
      rows.forEach(([action,key,desc],i)=>{
        const r=y+134+i*89;
        box(349,r-19,133,50,25,ink);txt(action,416,r+7,22,cream);
        txt(key,503,r-9,24,ink,'left');txt(desc,503,r+22,19,'#425875','left',500);
      });
      txt('A quick tap gives a little hop. Drifting off is safe!',640,y+402,21);
      button('backHelp','Got it',640,y+474,201,61,'','sun',24);
    }else if(pause){
      txt(pathNames[s.f.zone]+'   ·   '+Math.floor(100*s.f.progress)+'% across',640,y+120,23,'#785430');
      button('resume','Resume',640,y+191,300,64,'play');
      button('help','How to play',640,y+273,300,58,'book','ink',23);
      button('settings','Settings',640,y+348,300,58,'settings','ink',23);
      button('quit','Leave flight',640,y+420,236,49,'','ink',20);
    }else if(page==='quit'){
      txt('Your current score won’t be saved.',640,y+147,25);
      button('stay','Stay',500,y+246,209,59,'','ink');
      button('home','Leave',767,y+246,209,59);
    }else{
      round('mute',s.muted?'Enable sound':'Mute sound',s.muted?'mute':'sound',391,y+156);
      txt('Sound',437,y+155,24,ink,'left');
      button('lower','−',645,y+155,62,54,'','ink',30);
      txt(s.muted?'Off':Math.round(s.volume*100)+'%',745,y+155,23);
      button('raise','+',846,y+155,62,54,'','ink',30);
      txt('Reduce motion',374,y+242,24,ink,'left');
      button('motion',s.reduced?'On':'Off',777,y+241,175,53,'','ink',22);
      txt('Pause with Esc, P or Start. Press M to mute.',640,y+322,21,'#38506b');
      button('done','Done',640,y+398,220,60);
    }
  }
  function draw(state,info={}){
    s=state;buttons=[];c.save();c.lineJoin='round';c.lineCap='round';
    c.clearRect(0,0,1280,720);
    if(s.state==='title')title();
    if(['intro','ending'].includes(s.state))comic();
    if(s.state==='results')postcard();
    if(['ridge','landing'].includes(s.state))dialogue();
    if(s.state==='launch'&&s.age>.52&&s.age<2.69)caption('Wait! Wait for me!',686,146,25,null,true);
    if(['run','thermal'].includes(s.state))flightHud(info);
    if(!s.reduced){
      let fade=0;
      if(s.state==='launch')fade=1-ease(abs(s.age-2.76)/.39);
      if(s.state==='thermal')fade=ease((s.age-6.32)/.68);
      if(s.state==='landing')fade=1-ease(s.age/.65);
      if(fade>0){c.fillStyle='rgba(255,248,225,'+fade+')';c.fillRect(0,0,1280,720)}
    }
    if(s.menu)menu();
    c.restore();return buttons;
  }
  return {draw};
};
window.GoslingText={lines,phrases,gifts,panels,panelSeconds};
})();
