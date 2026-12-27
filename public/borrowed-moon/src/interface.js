const ivory='#fff5d9',gold='#ffdc8f',ink='#0a2037',ice='#c3ddec'
const serif='Baskerville, "Iowan Old Style", Georgia, "Songti TC", "Noto Serif TC", serif'
const sans='"Avenir Next", "Trebuchet MS", "PingFang TC", "Heiti TC", "Microsoft JhengHei", "Noto Sans TC", "Arial Unicode MS", Arial, sans-serif'
function text(s,x,y,size,fill=ivory,face=sans,style='500',align='center',width=1410){
  c.save();c.fillStyle=fill;c.textAlign=align;c.textBaseline='middle'
  if(face===sans&&/[\u3400-\u9fff]/.test(s))face='"PingFang TC", "Heiti TC", "Microsoft JhengHei", "Noto Sans TC", "Arial Unicode MS", sans-serif'
  c.font=style+' '+size+'px '+face
  c.fillText(s,x,y,width);c.restore()
}
function box(x,y,w,h,r,fill,line,weight=1.4){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r)
  if(fill){c.fillStyle=fill;c.fill()}
  if(line)stroke(line,weight)
}
function control(id,x,y,w,h,label,fn){
  clickables.push({id,x,y,w,h,label,fn})
}
const glyphs={
  play:'M-6 -10 L10 0 -6 10 Z',
  menu:'M-10 -5 H10 M-10 5 H10',
  pause:'M-5 -9 V9 M5 -9 V9',
  close:'M-8 -8L8 8 M-8 8L8 -8',
  undo:'M-4 -11L-12 -4 -4 3 M-11 -4H3C14 -4 14 10 2 10H-2',
  reset:'M-10 -3 A10 10 0 1 1 -9 5 M-11 -11 V-3 H-3',
  hint:'M-4 6 C-4 1 -9 1 -9 -5 A9 9 0 1 1 9 -5 C9 1 4 1 4 6 Z M-3 11 H3',
  sound:'M-11 -4 H-6L1 -10V10L-6 4H-11Z M6 -5Q11 0 6 5 M10 -9Q18 0 10 9',
  mute:'M-11 -4 H-6L1 -10V10L-6 4H-11Z M6 -4L13 4 M6 4L13 -4',
  home:'M-13 0L0 -11 13 0 M-9 -3V10 H-2 V3 H2 V10 H9 V-3',
  levels:'M-11 8 Q-5 -2 1 4 T11 -9 M-9 -11V-3 M-13 -7H-5 M8 3V11 M4 7H12',
  arrow:'M-12 0 H12 M4 -8L12 0 4 8',
  lock:'M-7 -1V-5A7 7 0 0 1 7 -5V-1M-10 -1H10V12H-10Z M0 4v3',
  check:'M-10 0L-4 7 10 -8',
  back:'M-3 -9 L-12 0 -3 9 M-12 0H11'
}
function icon(kind,x,y,s,col){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin=c.lineCap='round'
  if(kind==='help')text('?',0,1,26,col,serif,'bold')
  else path(glyphs[kind],kind==='play'?col:null,col,kind==='pause'?4:2.35)
  c.restore()
}
function button(id,label,x,y,w,h,fn,accent=false,symbol='',size=24){
  const hover=hoverID===id||id===focusID
  if(accent)halo(x,y,w*.65,'#ffa337',hover?.27:.12)
  box(x,y,w,h,h/2,accent?grad(y-h/2,y+h/2,hover?'#fffadf':'#ffedba',hover?'#ffd278':'#ffcb73'):hover?'#214465f8':'#081e38e8',accent?'#fff4cf':hover?gold:'#a4cae187',1.7*ui)
  const col=accent?ink:ivory
  if(symbol)icon(symbol,x-w/2+h*.55,y,h/62,col)
  text(label,x+(symbol?h*.2:0),y+.02*h,size,col,sans,'600','center',w-(symbol?h*1.1:h*.45))
  control(id,x,y,w,h,label,fn)
}
function round(id,label,x,y,r,fn,symbol,on=false,disabled=false){
  let hover=hoverID===id||focusID===id
  c.save()
  if(disabled)c.globalAlpha=.43
  circle(x,y,r,hover?'#204367f8':'#061832c9',on?gold:hover?'#ffecbc':'#c8eaff70',1.5*ui)
  if(symbol==='lang')text(lang==='zh'?'EN':'繁',x,y+r*.04,r*.82,ivory,sans,'600')
  else icon(symbol,x,y,r/26,on?gold:ivory)
  c.restore()
  if(!disabled)control(id,x,y,r*2.18,r*2.18,label,fn)
}
function setLanguage(){
  lang=lang==='en'?'zh':'en';document.documentElement.lang=lang==='zh'?'zh-Hant':'en'
  main.setAttribute('aria-label',T('Borrowed Moon','借月'));save()
  if(scene==='play')announce(trip.l[lang]+' · '+task())
}
let previousVolume=volume||.7
function setVolume(v){
  volume=v;if(v)previousVolume=v
  foley.setVolume(v);save()
}
function toolsRow(game=false){
  const s=ui,r=27*s,x=1440-55*s,y=51*s,d=70*s
  round('language',T('繁體中文','English'),x,y,r,setLanguage,'lang')
  round('sound',volume?T('Mute','靜音'):T('Unmute','開啟音效'),x-d,y,r,()=>setVolume(volume?0:previousVolume),volume?'sound':'mute')
  if(game)round('menu',T('Pause','暫停'),x-2*d,y,r,()=>openSheet('menu'),'pause')
  else round('help',T('How to play','玩法'),x-2*d,y,r,()=>{returnTo='';openSheet('help')},'help')
}
function titleScene(t,ending){
  const pic=ending?pictures.home:pictures.cover
  c.fillStyle='#061631';c.fillRect(0,0,1440,H)
  const stacked=H>1320
  if(stacked){
    const ht=min(H*.65,1510),w=ht*16/9
    const yy=H-ht
    c.drawImage(pic,min(0,720-w*.70),yy,w,ht)
    c.fillStyle=grad(yy-2,yy+ht*.24,'#061631','#06163100');c.fillRect(0,yy-2,1440,ht*.25)
  }else{
    const ht=min(H,950)
    c.drawImage(pic,0,H-ht,1440,ht)
    if(H>950){
      c.fillStyle=grad(H-952,H-840,'#061631','#06163100');c.fillRect(0,H-952,1440,114)
    }
  }
  if(!ending)sparkles(t,20,H*.76,69,true)
  else sparkles(t,H*.09,H*.83,35,true)
  const x=stacked?720:371,y=stacked?H*.247:H*.448,k=stacked?min(1.96,H/1230):min(1.06,H/794)
  c.save();c.translate(x,y);c.scale(k,k)
  if(!ending){
    const cap='J O L L Y   C H U B B Y   S T U D I O'
    text(cap,0,-207,16,gold,sans,'600','center',366)
    for(const sign of [-1,1]){
      star(178*sign,-209,6,gold)
      c.beginPath();c.moveTo(189*sign,-209);c.lineTo(229*sign,-209);stroke('#efd79f9c',1.3)
    }
    c.shadowColor='#04203b';c.shadowBlur=8
    if(lang==='en'){
      text('Borrowed',-4,-106,137,ivory,serif,'400','center',586)
      text('Moon',-19,10,146,ivory,serif,'italic','center',445)
      box(197,1,34,63,5,'#c5462d','#f67550',1.8)
      text('借',197,-11,22,'#fff4ce',serif,'600')
      text('月',197,14,22,'#fff4ce',serif,'600')
      star(-215,-4,15,gold)
    }else{
      text('借 月',0,-71,176,ivory,serif,'600')
      text('Borrowed Moon',0,49,46,gold,serif,'italic')
    }
    c.shadowBlur=0
    text(T('Move the moon. Bring a cat home.','挪一挪月亮，送貓咪回家。'),0,123,28,ivory,serif,'400','center',550)
  }else{
    text(stars()===9?T('A SKY FULL OF STARS','滿天星光'):T('DAYBREAK','天亮了'),0,-195,20,gold,sans,'600')
    text(T('Home.','到家了。'),0,-106,110,ivory,serif,'italic','center',520)
    text(T('By dawn the moon was gone.','天亮了，月亮回家了。'),0,-13,29,ivory,serif)
    text(T('The story stayed.','故事卻留了下來。'),0,29,29,ivory,serif)
    for(let i=0;i<9;i++)star((i-4)*45,104+Math.cos((i-4)*.44)*18,17,medals[i]===2?gold:'#44617d')
  }
  c.restore()
  const btnY=y+k*213,w=stacked?min(549,H*.245):296*k,h=stacked?min(140,H*.062):72*k
  const title=ending?T('Crossings','選擇關卡'):finished()?T('Play again','再玩一次'):available()?T('Continue','繼續旅程'):T('Begin','出發')
  button('begin',title,x,btnY,w,h,()=>ending?openSheet('map'):start(finished()?0:available()),true,ending?'levels':'play',h*.39)
  const mid=btnY+1.09*h
  const link=ending?T('Title screen','回到首頁'):T('Crossings','選擇關卡')
  box(x,mid,w*.84,h*.8,h*.42,hoverID==='map'?'#284764ec':'#051a33d9','#e1ebf550',1.5)
  icon(ending?'home':'levels',x-w*.27,mid,h/78,ivory)
  text(link,x+h*.24,mid,h*.32,ivory,sans,'600','center',w*.58)
  control('map',x,mid,w*.88,h*.86,link,()=>ending?switchScene('title'):openSheet('map'))
  if(!sheet)toolsRow()
}
function hud(){
  const g=trip,l=g.l,s=ui,y=51*s
  const st=g.got||medals[l.index]===2
  c.save();c.shadowColor='#030c25';c.shadowBlur=9
  text(roman[l.index],47*s,y+1,30*s,gold,serif,'500','left')
  const xx=47*s+(l.index===7?74:l.index>=5?61:47)*s
  text(l[lang],xx,y,30*s,ivory,serif,'500','left',min(550,1440-242*s-xx))
  c.restore()
  const sy=y+43*s
  star(54*s,sy,(g.ticket*8+14)*s,st?gold:'#9cbbcb')
  text(T('','已喚醒 ')+(g.path.length-1-(g.atHome?1:0))+' / '+(l.last-1)+T(' awake',''),75*s,sy,18*s,st?gold:ice,sans,'600','left')
  if(sheet)return
  toolsRow(true)
  const bottom=H-54*s
  round('undo',T('Undo jump','退回上一步'),55*s,bottom,28*s,undo,'undo',!g.moves.length,!g.log.length||!!g.atHome)
  round('reset',T('Restart crossing','重來'),128*s,bottom,28*s,()=>start(l.index),'reset',false,!!g.atHome)
  round('hint',T('Hint','提示'),1440-55*s,bottom,28*s,hint,'hint',!!g.hint,!!g.atHome||!!g.leap)
  const msg=ttl?toasts:task(),room=1440-360*s
  if(msg){
    let yy=bottom
    if(room<620){yy=bottom-88*s}
    const availableWidth=room<620?1380:room
    c.save();c.font='600 '+24*s+'px '+sans
    box(720,yy,min(c.measureText(msg).width+64*s,availableWidth),55*s,28*s,'#04152cdf','#bedbea40',1.4*s)
    text(msg,720,yy,24*s,ttl?gold:ivory,sans,'600','center',availableWidth-40*s)
    c.restore()
  }
}
function dialog(){
  const view=sheet
  clickables=[]
  c.fillStyle='#020d22a8';c.fillRect(0,0,1440,H)
  let w=0,h=0,ox=720,oy=H*.5
  if(view==='map'){w=715;h=666}
  if(view==='menu'){w=570;h=632}
  if(view==='help'){w=708;h=630}
  if(view==='won'){w=686;h=412;oy=H*.39}
  const k=min(1330/w,(H-54)/h,ui*(portrait?1.12:1))
  c.save();c.translate(ox,oy);c.scale(k,k)
  const oldui=ui;ui=1
  box(0,0,w,h,36,grad(-h/2,h/2,'#123b5afc','#08203bfc','#07182ffb'),'#8baabf',2)
  box(0,0,w-19,h-19,29,null,'#bdddea35')
  const top=-h/2,base=h/2
  if(view!=='won')round('close',T('Close','關閉'),w/2-51,top+52,24,back,'close')
  if(view==='map'){
    text(T('Crossings','選擇關卡'),0,top+69,46,ivory,serif)
    star(-84,top+120,16,gold);text(stars()+' / 9 '+T('stars','顆星星'),17,top+121,23,gold)
    crossings.forEach((l,i)=>{
      const x=(i%3-1)*213,y=Math.floor(i/3)*140-117
      const locked=i>available(), id='level'+i,hover=hoverID===id||focusID===id
      box(x,y,197,128,17,hover?'#275570':locked?'#081a3244':'#04203dce',locked?'#6279897a':i===available()?gold:'#a0d4e98a',1.6)
      if(locked)icon('lock',x,y-17,1.2,'#8faac1')
      else{
        text(roman[i],x,y-17,33,ivory,serif)
        if(medals[i]===2)star(x+67,y-32,17,gold)
        if(medals[i]===1)icon('check',x+67,y-32,.78,ice)
        control(id,x,y,197,128,roman[i]+' · '+l[lang],()=>start(i))
      }
      text(locked?T('Locked','尚未解鎖'):l[lang],x,y+25,21,locked?'#8ea6bb':ice,sans,'500','center',176)
    })
    if(finished())button('ending',T('See ending','回味結局'),0,base-55,246,58,()=>switchScene('end'),false,'play',21)
    else text(T('Finish a crossing to unlock the next.','完成當前關卡，即可開啟下一關。'),0,base-51,21,ice)
  }
  if(view==='help'){
    text(T('How to play','玩法'),0,top+70,46,ivory,serif)
    const lines=[
      [T('Drag the moon left or right.','左右拖曳月亮。'),T('Bright arcs show where a jump is possible.','月亮軌道上較亮的區段，代表可以起跳。')],
      [T('Tap a glowing fish to jump.','點選發光的魚，跳上魚背。'),T('Move the moon again to ride it.','再次移動月亮，就能搭著魚前進。')],
      [T('Wake every fish, then jump to the roof.','喚醒所有的魚，再跳到對面的屋頂。'),T('Each one leaves when you jump off.','每條魚只能載你一次，跳開後牠就會離去。')],
      [T('Ride through a star for a keepsake.','騎著魚穿過星星，摘一顆當紀念。'),T('Stars are optional. Undo any jump to try again.','不摘星也能過關。隨時都可以退回上一步。')]
    ]
    lines.forEach(([a,b],i)=>{
      const y=top+151+i*93
      if(!i)moonArt(-282,y+10,24,0)
      if(i===1)fish(-278,y-1,.42,1,1,'lit')
      if(i===2)icon('home',-282,y+11,1.75,gold)
      if(i===3)star(-282,y+11,26,gold)
      text(a,-225,y-5,25,ivory,sans,'600','left',527)
      text(b,-225,y+28,22,ice,sans,'400','left',527)
    })
    text(T('← →  Moon     ↑ ↓  Choose     Space  Jump','← →  月亮　 ↑ ↓  選擇　 空白鍵  跳躍'),0,base-102,22,gold,sans,'600')
    text(T('Z  Undo     R  Restart     H  Hint     Esc  Menu','Z  上一步　R  重來　H  提示　Esc  選單'),0,base-58,22,ice)
  }
  if(view==='menu'){
    text(T('Paused','暫停'),0,top+74,46,ivory,serif)
    button('resume',T('Resume','繼續'),0,-122,388,68,back,true,'play',25)
    button('help',T('How to play','玩法'),0,-41,388,64,()=>{returnTo='menu';openSheet('help')},false,'help')
    button('map',T('Crossings','選擇關卡'),0,38,388,64,()=>{returnTo='menu';openSheet('map')},false,'levels')
    button('title',T('Title screen','回到首頁'),0,117,388,64,()=>switchScene('title'),false,'home')
    round('language','English / 繁體中文',-172,223,28,setLanguage,'lang')
    icon(volume?'sound':'mute',-78,223,1.1,ice)
    ;[0,.35,.7,1].forEach((v,i)=>{
      const x=-22+66*i,txt=Math.round(v*100)+'%'
      box(x,223,61,46,12,v===volume?gold:'#173954')
      text(txt,x,223,19,v===volume?ink:ivory,sans,'600')
      control('sound'+i,x,223,63,59,T('Volume ','音量 ')+txt,()=>setVolume(v))
    })
  }
  if(view==='won'){
    const g=trip
    text(roman[g.l.index]+'   ·   '+g.l[lang],0,-150,24,gold,serif,'500','center',502)
    const story=bedtime[g.l.index][lang]
    text(story[0],0,story[1]?-87:-65,35,ivory,serif,'500','center',584)
    if(story[1])text(story[1],0,-41,35,ivory,serif,'500','center',584)
    const got=g.got||medals[g.l.index]===2
    star(-118,18,16,got?gold:'#8199ad')
    text(g.got?T('Star collected','摘到星星了'):got?T('Star kept','已收藏星星'):T('Star left behind','錯過了星星'),19,19,22,got?gold:ice)
    button('next',T('Next crossing','下一關'),0,89,334,66,()=>start(g.l.index+1),true,'arrow',24)
    const label=T('Play again','再玩一次')
    text(label,0,157,22,hoverID==='retry'?gold:ivory)
    control('retry',0,157,212,52,label,()=>start(g.l.index))
  }
  c.restore();ui=oldui
  for(const b of clickables){b.x=b.x*k+ox;b.y=b.y*k+oy;b.w*=k;b.h*=k}
}
function back(){
  if(sheet==='won'){start(trip.l.index+1);return}
  if(sheet==='help'||sheet==='map'){
    openSheet(scene==='play'&&returnTo==='menu'?'menu':'');returnTo=''
  }else if(sheet)openSheet('')
  else if(scene==='play')openSheet('menu')
  else if(scene==='end')switchScene('title')
}
function draw(){
  c=pen;c.setTransform(ratio,0,0,ratio,0,0)
  c.lineJoin=c.lineCap='round';clickables=[]
  const t=still?.45:time
  if(scene==='play'){sky(t);catAndFerries(t);hud()}else titleScene(t,scene==='end')
  if(sheet)dialog()
  const f=clickables.find(b=>b.id===focusID)
  if(f)box(f.x,f.y,f.w+7,f.h+7,min(f.h*.5,29),null,'#fffabc',4*ui)
}
