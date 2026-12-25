/* The standard Gamepad layout labels the four bottom / right / left / top
   positions A B X Y on an Xbox-style pad. Other layouts still use keyboard. */
(function(){
'use strict';
window.makeController=function(controls,trigger,mark,disconnect){
 let index=-1,held=0,allowed=true;
 return function poll(){
  if(!allowed||!navigator.getGamepads||document.hidden)return;
  let gp;
  try{gp=Array.from(navigator.getGamepads()).find(g=>g&&g.connected&&g.mapping==='standard')}
  catch{allowed=false;return}
  if(!gp){
   if(index!==-1){held=0;index=-1;disconnect()}
   return;
  }
  if(!document.hasFocus())return;
  let pressed=0;
  for(let i=0;i<16;i++)if(gp.buttons[i]?.pressed)pressed|=1<<i;
  if(gp.axes[0]<-.58)pressed|=1<<14;
  if(gp.axes[0]>.58)pressed|=1<<15;
  if(gp.axes[1]<-.58)pressed|=1<<12;
  if(gp.axes[1]>.58)pressed|=1<<13;
  let down=pressed&~held;held=pressed;index=gp.index;
  if(!down)return;
  const tap=i=>!!(down&(1<<i));
  const {items,playing,panel,current}=controls();
  if(!items.length)return;
  mark(true);
  if(tap(9)&&panel){trigger('close',true);return}
  if(playing&&!panel){
   if(tap(9))trigger('pause',true);
   else for(let i=0;i<4;i++)if(tap(i)){trigger('stance'+(i+1));break}
   return;
  }
  if(tap(1)&&panel){trigger('close',true);return}
  let pos=items.findIndex(i=>i.dataset.action===current);
  if(pos===-1)pos=Math.max(0,items.findIndex(i=>['start','replay','resume'].includes(i.dataset.action)));
  if(tap(0)||tap(9)){trigger(items[pos].dataset.action,true);return}
  if(down&0xf000){
   const step=(tap(12)||tap(14))?-1:1;
   const target=items[(pos+step+items.length)%items.length];
   target.focus({preventScroll:true});mark(true,target.dataset.action);
  }
 };
};
})();
