(() => {
'use strict';
const key='jc.amei.1.';
function store(keypart,v){
 try{if(v===null)localStorage.removeItem(key+keypart);else if(v===undefined)return JSON.parse(localStorage.getItem(key+keypart));else localStorage.setItem(key+keypart,JSON.stringify(v))}catch{}
}
class App {
 constructor(audio,lang=0,reduce=false){
  this.audio=audio;this.lang=store('lang')??lang;this.reduce=store('motion')??reduce;
  this.saved=store('place');this.sound=store('sound')??true;this.mode='cover';this.overlay=null;this.game=null;
  this.dialog=null;this.clock=0;this.pulses=[];this.fade=0;this.stitches=0;this.wait=0
 }
 get text(){
  if(this.dialog){
   const d=this.dialog,[id,...words]=HouseStory.conversations[d.id][d.i];return (HouseStory.names[id][this.lang]+' '+words[this.lang]).trim()
  }
  if(this.overlay)return this.lang?'阿妹・選單':'Amei · Menu';
  if(this.mode==='play'){
   const g=this.game;
   return g.hintTime>0?g.hint()[this.lang]:g.goal()[this.lang]+(g.target?' · '+g.target.label[this.lang]:'')
  }
  return {cover:['Amei','阿妹'],sew:['Mend the hem','縫裙襬'],credits:['The end','完'],final:['Three knocks','三聲輕響']}[this.mode]?.[this.lang]||''
 }
 writeSave(){this.saved=this.game.save();store('place',this.saved)}
 start(r=0,cp=null){
  this.game=new House(r,cp);this.mode='play';this.overlay=null;this.dialog=null;this.pulses=[];
  this.fade=this.reduce?0:1;this.audio.suspend(false);this.audio.room(Math.min(r,4));this.writeSave()
 }
 openTalk(id,after){
  this.dialog={id,i:0,after};this.wait=.14
 }
 next(){
  if(!this.dialog||this.wait>0)return;
  let d=this.dialog;
  if(++d.i>=HouseStory.conversations[d.id].length){
   this.dialog=null;d.after?.();if(this.game)this.events()
  }else{this.wait=.105;this.audio.fx('paper')}
 }
 events(){
  const h=this.game;
  while(h.events.length){
   let [name,b]=h.events.shift();
   if(name==='fx')this.audio.fx(b);
   if(name==='pulse')this.pulses.push(this.clock);
   if(name==='save')this.writeSave();
   if(name==='talk')this.openTalk(b.id,b.after);
   if(name==='room'){this.start(b);return}
   if(name==='sew'){this.mode='sew';this.stitches=0;this.wait=.18}
   if(name==='end'){this.mode='final';this.fade=this.reduce?0:1;this.finalTime=0;this.pulses=[];this.beat=0;this.audio.room(5)}
  }
 }
 tick(dt,dir=0){
  if(this.overlay)return;
  this.wait=Math.max(0,this.wait-dt);this.clock+=dt;
  this.pulses=this.pulses.filter(t=>this.clock-t<.81);
  this.fade=Math.max(0,this.fade-dt*1.8);
  if(this.dialog){this.game.time+=dt;return}
  if(this.mode==='play'){
   this.game.step(dt,dir);this.events()
  }else if(this.mode==='final'){
   this.finalTime+=dt;
   if(this.beat<3&&this.finalTime>.84+this.beat*.46){
    this.beat++;this.audio.fx('answer');this.pulses.push(this.clock)
   }
   if(this.finalTime>2.85)this.openTalk('reply',()=>{
    this.mode='credits';this.saved=null;store('place',null)
   })
  }
 }
 action(id){
  if(id==='lang'){this.lang=1-this.lang;store('lang',this.lang);return}
  if(id==='sound'){this.sound=!this.sound;store('sound',this.sound);this.audio.enable(this.sound);return}
  if(id==='reduce'){this.reduce=!this.reduce;store('motion',this.reduce);return}
  if(id==='title'){this.game=null;this.dialog=null;this.overlay=null;this.mode='cover';this.audio.suspend(true);return}
  if(id==='again'){this.start(this.game.r);return}
  if(id==='help'){this.overlay='help';return}
  if(id==='new'){this.overlay='confirm';return}
  if(id==='pause'||id==='close'){
   if(this.overlay){this.overlay=this.overlay==='help'&&this.game?'pause':null}
   else if(this.game&&this.mode!=='credits'&&this.mode!=='final')this.overlay='pause';
   this.audio.suspend(!!this.overlay);return
  }
  if(id==='begin'||id==='restart'){
   const cp=id==='begin'&&this.saved;
   this.audio.enable(this.sound);
   if(cp)this.start(cp.r,cp);else this.start();return
  }
  if(this.overlay)return;
  if(this.dialog){if(['act','jump','hand'].includes(id))this.next();return}
  if(this.mode==='sew'){
   if(['act','stitch','jump','hand'].includes(id)&&this.wait<=0){
    this.wait=.16;this.audio.fx('cloth');
    if(++this.stitches===6){
     this.mode='play';this.openTalk('mended',()=>this.game.change(2))
    }
   }return
  }
  if(this.mode!=='play')return;
  if(id==='jump')this.game.jump();
  if(id==='hint')this.game.hintTime=this.game.hintTime>0?0:6;
  if(id==='act'||id==='hand')this.game.act();
  this.events()
 }
}
globalThis.AmeiApp=App;
})();
