/* Pointer and keyboard controls share the same actions as the accessible
 * controls. State changes are immediate, independent of rendering cadence. */
const controls=document.querySelector('#controls'), buttons=new Map()
function sync(){
  for(const [id,el] of buttons){
    if(!clickables.some(b=>b.id===id)){el.remove();buttons.delete(id)}
  }
  for(const b of clickables){
    let el=buttons.get(b.id)
    if(!el){
      el=document.createElement(b.id==='moon'?'input':'button')
      if(b.id==='moon'){
        el.type='range';el.min=-100;el.max=100;el.step=1
        el.addEventListener('input',()=>moveMoon(el.value/100,true))
      }else el.addEventListener('click',()=>activate(b.id))
      el.addEventListener('focus',()=>{focusID=b.id})
      el.addEventListener('blur',()=>{if(focusID===b.id)focusID=''})
      controls.appendChild(el);buttons.set(b.id,el)
    }
    if(el.getAttribute('aria-label')!==b.label)el.setAttribute('aria-label',b.label)
    if(b.id==='moon')el.value=Math.round(trip.q*100)
    let pos='left:'+((b.x-b.w/2)/14.4)+'%;top:'+((b.y-b.h/2)*100/H)+'%;width:'+(b.w/14.4)+'%;height:'+(b.h*100/H)+'%'
    if(el.dataset.bounds!==pos){el.style.cssText=pos;el.dataset.bounds=pos}
  }
}
function render(){draw();sync()}
function resize(){
  const css=getComputedStyle(document.body)
  const width=innerWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
  const height=innerHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)
  const w=min(width,height*1.95),h=min(height,w*2.37)
  H=1440*h/w;portrait=H>1470
  ui=clamp(1110/w,1,2.45)
  ui=min(ui,max(1.39,H/600))
  main.style.width=w+'px';main.style.height=h+'px'
  ratio=min(devicePixelRatio*w/1440,2,sqrt(5300000/(1440*H)))
  canvas.width=Math.round(1440*ratio);canvas.height=Math.round(H*ratio)
  ratio=canvas.width/1440
  if(scene==='play')buildScenery()
  clearInput();render()
}
function activate(id){
  const b=clickables.find(b=>b.id===id)
  if(!b||!b.fn)return
  foley.unlock()
  if(!id.startsWith('go')&&id!=='undo')foley.play('click')
  b.fn();render()
}
function mousePos(e){
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1440/r.width,y:(e.clientY-r.top)*H/r.height}
}
function hit({x,y}){
  return clickables.filter(b=>abs(b.x-x)<b.w/2&&abs(b.y-y)<b.h/2)
    .sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0]
}
function canSlide(){return scene==='play'&&!sheet&&!trip.leap&&!trip.atHome}
function down(e){
  if(e.button!==0||drag||!e.isPrimary)return
  e.preventDefault()
  foley.unlock();main.focus({preventScroll:true});focusID='';hoverID=''
  main.setPointerCapture(e.pointerId)
  const pos=mousePos(e),b=hit(pos),id=b?.id
  drag={pid:e.pointerId,origin:pos,id}
  if(canSlide()&&(!id||id==='moon')){
    drag.slide=true
    drag.delta=id==='moon'?moonX(trip.q)-pos.x:0
    moveMoon((pos.x+drag.delta-720)/571,id==='moon')
  }
}
function move(e){
  let pos=mousePos(e)
  if(!drag){
    hoverID=hit(pos)?.id||''
    main.style.cursor=hoverID&&hoverID!=='moon'?'pointer':canSlide()?'grab':'default'
    return
  }
  if(drag.pid!==e.pointerId)return
  if(!drag.slide&&canSlide()&&drag.id?.startsWith('go')&&abs(pos.x-drag.origin.x)>25){
    drag.slide=true;drag.delta=moonX(trip.q)-drag.origin.x
  }
  if(drag.slide&&canSlide()){
    main.style.cursor='grabbing'
    moveMoon((pos.x+drag.delta-720)/571,true)
  }
}
function up(e){
  if(!drag||drag.pid!==e.pointerId)return
  const {id,slide}=drag,pos=mousePos(e)
  drag=null;main.style.cursor='default'
  if(!slide&&id&&hit(pos)?.id===id)activate(id)
}
function keyboard(e){
  if(e.altKey||e.metaKey||e.ctrlKey)return
  const k=e.key
  if(k==='Tab')return
  const focused=[...buttons].find(([,b])=>b===document.activeElement)?.[0]
  if(focused)focusID=focused
  if((k==='Enter'||k===' ')&&focused&&focused!=='moon')return
  if(!['Enter',' ','Escape','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','a','d','z','r','h','p','m','Home','End'].includes(k))return
  e.preventDefault();foley.unlock()
  if(e.repeat)return
  if(k==='Escape'||(k==='p'&&scene==='play')){back();render();return}
  if(k==='m'){setVolume(volume?0:previousVolume);render();return}
  if(k===' '||k==='Enter'){
    if(sheet==='won')activate('next')
    else if(sheet)back()
    else if(scene==='title'||scene==='end')activate('begin')
    else if(canSlide()){
      if(selected)jump(selected)
      else notice(task())
    }
  }else if(scene==='play'&&!sheet){
    if(k==='z')undo()
    else if(k==='r'&&!trip.atHome)start(trip.l.index)
    else if(k==='h')hint()
    else if(canSlide()){
      if(k==='Home'||k==='End')moveMoon(k==='Home'?-1:1,false)
      else if(k==='ArrowLeft'||k==='ArrowRight'||k==='a'||k==='d'){
        held=(k==='ArrowRight'||k==='d')?1:-1
        moveMoon(trip.q+held*.036,true)
      }else if(trip.ready.length){
        const r=trip.ready
        trip.hint=null
        selected=r[(r.indexOf(selected)+(k==='ArrowUp'?1:-1)+r.length)%r.length]
        announce(T('Jump to ','跳到 ')+selected)
      }
    }
  }
  render()
}
let last=0,frozenUI=''
function frame(now){
  if(!hidden){
    const dt=last?min(.055,(now-last)/1000):0
    if(!sheet)step(dt)
    const stamp=sheet&&[sheet,focusID,hoverID,lang,volume].join(',')
    if(!stamp||stamp!==frozenUI)render()
    frozenUI=stamp
  }
  last=now;requestAnimationFrame(frame)
}
function visibility(){
  clearInput();hidden=document.hidden
  if(hidden){
    if(scene==='play'&&!sheet&&!trip.atHome)openSheet('menu')
    foley.suspend()
  }else{
    last=0
    if(scene!=='play'||!sheet||sheet==='won')foley.resume()
    render()
  }
}
function ready(){
  document.getElementById('wait').remove()
  document.documentElement.lang=lang==='zh'?'zh-Hant':'en'
  foley.setVolume(volume)
  resize()
  window.addEventListener('resize',resize)
  window.addEventListener('blur',clearInput)
  document.addEventListener('visibilitychange',visibility)
  main.addEventListener('pointerdown',down)
  main.addEventListener('pointermove',move)
  main.addEventListener('pointerup',up)
  main.addEventListener('pointercancel',clearInput)
  main.addEventListener('lostpointercapture',()=>{drag=null})
  main.addEventListener('pointerleave',()=>{hoverID=''})
  main.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('keydown',keyboard)
  window.addEventListener('keyup',e=>{
    if(((e.key==='ArrowLeft'||e.key==='a')&&held===-1)||((e.key==='ArrowRight'||e.key==='d')&&held===1))held=0
  })
  requestAnimationFrame(frame)
}
const backgrounds={cover:'cover.webp',harbor:'harbor.webp',temple:'temple.webp',dawn:'dawn.webp',home:'home.webp'}
Promise.all(Object.entries(backgrounds).map(([key,url])=>new Promise((ok,no)=>{
  const img=pictures[key]=new Image()
  img.onload=ok;img.onerror=no;img.src=url
}))).then(ready).catch(e=>{
  const wait=document.getElementById('wait')
  if(wait)wait.textContent=T('Unable to load the paintings. Please reload.','無法載入插畫，請重新整理。')
  console.error(e)
})
