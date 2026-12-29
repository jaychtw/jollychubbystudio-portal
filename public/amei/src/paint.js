// Scene painter. The silk paintings stay still. Only the camera, player and
// things she touches move. The moving plane leads the backdrop as she runs.
(() => {
'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function shadow(c,x,y,r,h,a){
 let g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(40,18,9,'+a+')');g.addColorStop(.72,'rgba(43,16,3,'+a*.57+')');g.addColorStop(1,'rgba(43,16,3,0)');
 c.save();c.translate(x,y);c.scale(r,h);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function line(c,color,w,x,y,u,v){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function cord(c,x,y,u,v,w=6,rope=false){
 c.save();c.lineCap='round';c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
 const l=Math.hypot(v-y,u-x);
 line(c,'#522415',w+2,0,0,l,0);line(c,rope?'#ba8046':'#c03722',w,0,0,l,0);
 line(c,rope?'#ffe2a0':'#ffae69',w*.23,0,-w*.23,l,-w*.23);
 for(let j=6;j<l;j+=w*1.2)line(c,'#4b211879',1,j,-w*.45,j+w*.43,w*.45);c.restore()
}
function knot(c,x,y){
 c.save();c.translate(x,y);
 c.beginPath();c.ellipse(0,0,10,18,-.2,0,PI*2);c.strokeStyle='#602610';c.lineWidth=8;c.stroke();c.strokeStyle='#d13d22';c.lineWidth=5;c.stroke();
 for(let k=0;k<3;k++)cord(c,-10,-13+k*4,10,-16+k*4,3);c.restore()
}
function drawScene(c,art,game,o){
 let {W,H,reduce,cache,make,clock}=o,p=game.p,r=game.r,fy=game.groundY;
 let portrait=W/H<1;
 const viewH=game.loft?724:645;
 let scale=portrait?Math.min(W/(game.loft?676:512),H/724):Math.min(H/viewH,W/810);
 if(!portrait&&r===4)scale=H/718;
 const vw=W/scale,vh=H/scale;
 let viewLeft=clamp(game.cam-vw*.46,0,Math.max(0,game.world-vw));
 const yshift=portrait?(H-724*scale)*.50:-clamp(724-vh-(game.p.z>126?(game.p.z-126)*.32:0),0,724);
 let img=art[game.bg],bgW=Math.max(vw,2172),bgH=724;
 const bx=-(bgW-vw)*viewLeft/(game.world-vw);
 c.save();
 c.fillStyle='#251b16';c.fillRect(0,0,W,H);
 c.translate(0,yshift);c.scale(scale,scale);
 c.drawImage(img,bx,0,bgW,bgH);
 if(portrait){
  let top=yshift/scale;
  if(top>0){



   for(let [a,b] of [[-1,76],[725,649]]){
    let g=c.createLinearGradient(0,a,0,b);
    g.addColorStop(0,'#251b16');g.addColorStop(.16,'#251b16df');g.addColorStop(1,'#2c181000');
    c.fillStyle=g;c.fillRect(0,Math.min(a,b),vw,Math.abs(b-a))
   }
  }
 }
 function prop(type,w,h){
  let key=type;
  if(!cache.has(key)){
   const canv=make(Math.ceil(w*2),Math.ceil(h*2)),d=canv.getContext('2d');
   drawThing(d,type,canv.width,canv.height);cache.set(key,canv)
  }
  c.drawImage(cache.get(key),0,0,w,h);
 }
 if(portrait){c.beginPath();c.rect(0,0,vw,724);c.clip()}
 c.translate(-viewLeft,fy);
 const x0=viewLeft,x1=x0+vw;
 if(r===0||r===5){
  cord(c,2202,-680,2202,114,9,true);
  for(let i=0;i<6;i++)knot(c,2202,-385+79*i);
  if(r===5){
   c.save();c.strokeStyle=game.stage===2?'#edbd70':'#ffd6a4';c.lineCap='round';c.lineWidth=3;c.setLineDash([7,7]);
   c.beginPath();c.moveTo(96,-239);c.quadraticCurveTo(148,-287,161,-327);c.stroke();c.restore();
   if(game.stage===1){cord(c,96,-239,124,-183,3);knot(c,124,-176)}
  }
 }
 if(r===1){
  if(game.stage<2){
   shadow(c,2342,-261,92,8,.64);c.save();c.translate(2262,-303);prop('rice',155,43);c.restore()
  }
 }
 if(r===2){
  for(const [x1,y1,x2,y2] of [[1310,-204,1494,-168],[1662,-169,1895,-224]]){
   c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,-142,x2,y2);c.strokeStyle="#7f3020";c.lineWidth=5;c.stroke();c.strokeStyle="#fa7956";c.lineWidth=2;c.stroke();
  }
  cord(c,1140,-645,1140,-28,7);cord(c,1140,-236,1206,-206,5);
  for(let y=0;y<5;y++)knot(c,1140,-44-88*y);
  if(game.stage<2){
   cord(c,1959,-348,1994,-331,4);knot(c,1962,-348)
  }
 }
 if(r===4){
  const b=game.seat;
  for(let x of [b.x+22,b.x+b.w-22]){
   cord(c,x,-b.top+9,x,-665,4,true);
   knot(c,x,-b.top+10)
  }
  cord(c,2400,-660,2400,-180,7);knot(c,2400,-193);
 }
 for(let b of game.blocks){
  if(b.x+b.w<x0-80||b.x>x1+80)continue;
  if(!b.z)shadow(c,b.x+b.w*.52,0,b.w*.69,16,.61);
  if(b.hidden){
   const angle=-1.47*(1-game.bridge)*(1-game.bridge);
   c.save();c.translate(b.x,-b.top);c.rotate(angle);prop(b.type,b.w,b.h);c.restore();
   if(!game.bridge){cord(c,1735,-229,1782,-196,6);knot(c,1765,-214)}
  }else{
   c.save();c.translate(b.x,-b.top);prop(b.type,b.w,b.h);c.restore()
  }
 }
 if(r===5){
  const night=c.createLinearGradient(1150,0,1970,0);night.addColorStop(0,'#70280840');night.addColorStop(1,'#0d192ca8');
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=night;
  for(let b of game.blocks){c.fillRect(b.x+3,-b.h+3,b.w-6,b.h-4)}c.restore();
 }
 const ph=game.height;
 let z=0;for(let b of game.blocks)if(!b.hidden&&p.x>=b.x-5&&p.x<b.x+b.w+5&&b.top<=p.z+1)z=Math.max(z,b.top);
 let a=clamp(1-(p.z-z)/ph*.75,0,1);
 if(a>0)shadow(c,p.x,-z,ph*.42,ph*.061,.69*a);
 c.save();c.translate(p.x,-p.z);c.scale(ph/120*p.face,ph/120);
 drawAmei(c,game.pose());c.restore();
 c.restore();
 let sx=x=>(x-viewLeft)*scale,sy=z=>yshift+(fy-z)*scale;
 if(!reduce){
  for(let j=1;j<29;j++){
   let x=(j*923.47+clock*3.1+Math.sin(clock*.27+j)*12-viewLeft*.4+vw*8)%vw,
    y=(j*143.37+clock*3.9)%549+12;
   let al=.28+.22*Math.sin(j*8.41+clock*.75);
   c.fillStyle='rgba(255,235,173,'+al+')';c.beginPath();c.arc(x*scale,y*scale+yshift,scale*(j%4*.34+.48),0,PI*2);c.fill();
  }
 }
 return {sx,sy,scale};
}
globalThis.drawScene=drawScene;
})();
