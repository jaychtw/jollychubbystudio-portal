// Decorative sky layer. Render in CSS pixels behind the title, catch and HUD.
globalThis.Breeze = (() => {
  'use strict';
  const {sin, cos, PI} = Math;
  const star = new Path2D('M0 -1 Q.09 -.1 .76 0 Q.09 .1 0 1 Q-.09 .1 -.76 0 Q-.09 -.1 0 -1');
  const petal = new Path2D('M-1 0 Q-.5 -1.12 .66 -.56 Q1.1 -.35 .73 -.06 Q1.22 .16 .73 .46 Q-.13 .9 -1 0');
  const wing = new Path2D('M-49 -26 L55 -7 L-22 33 L-28 13 L-44 4 L-25 -3 Z');
  const fold = new Path2D('M-49 -26 L55 -7 L-25 -3 Z M-28 13 L55 -7 L-22 33Z');
  function plane(c,w,h,t) {
    const x=.17*w+.011*h*sin(.87*t), y=h*(.32+.014*cos(1.21*t));
    c.save();
    c.translate(x,y);
    c.scale(h/850,h/850);
    c.setLineDash([6,10]);
    c.lineDashOffset=-t*10;
    c.beginPath();
    c.moveTo(-x*850/h-15,145);
    c.bezierCurveTo(-164,126,-80,59,-117,39);
    c.bezierCurveTo(-172,10,-178,148,-50,28);
    c.lineWidth=4.6;
    c.strokeStyle='#5685ae59';
    c.stroke();
    c.lineWidth=3;
    c.strokeStyle='#fffdf1ef';
    c.stroke();
    c.setLineDash([]);
    c.rotate(-.32+.07*sin(1.2*t));
    c.lineWidth=6;
    c.strokeStyle='#fffef5';
    c.stroke(wing);
    c.fillStyle='#edb879';
    c.fill(wing);
    c.lineWidth=2.5;
    c.strokeStyle='#a96639';
    c.stroke(wing);
    c.fillStyle='#fff9e3';
    c.fill(fold);
    c.lineWidth=2;
    c.stroke(fold);
    c.fillStyle='#ffe1ac';
    c.beginPath();
    c.moveTo(-21,29);c.lineTo(44,-3);c.lineTo(-23,22);c.fill();
    Plush.heart(c,-12,15.5,5.3,-.35);
    c.restore();
  }
  function rocket(c,w,h,t) {
    const x=.84*w+.009*h*cos(.7*t), y=h*(.46+.016*sin(1.25*t));
    const angle=-.41+.082*sin(t*.94), size=h*.143;
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(size,size);
    c.lineWidth=.011;
    c.strokeStyle='#f1b585b6';
    for(let i=0;i<8;i++) {
      const p=(t*.44+i/8)%1;
      c.globalAlpha=.88*(1-p);
      c.fillStyle=p<.19?'#ffc16f':'#fff8e4';
      c.beginPath();
      c.arc(.055*sin(i*21)+.045*p*sin(i), .45+p*.86, .038+p*.079, 0, PI*2);
      c.fill();
      c.stroke();
    }
    c.restore();
    Plush.draw(c,'starship',x,y,size,angle,t,'happy');
  }

  // The center stays clear even on portrait screens. Offsets are deterministic
  // so particles have the same position across pauses and frame rates.
  function flecks(c,w,h,t,menu) {
    const unit=Math.min(h,w)/800;
    const margin=menu?Math.max(.5*w-.37*h,.12*w):.185*w;
    for(let i=0; i<(menu?38:22); i++) {
      const phase=i*2.39996, s=sin(phase+t*.9);
      const dx=margin*(.13+.76*((.12+i*.38197)%1)+.09*s);
      const x=i%2?w-dx:dx;
      const blossom=i<(menu?7:4);
      const y=h*((.13+i*.6472+t*(blossom?.042:.009)*(1+i%4*.23))%1.1-.05);
      const r=unit*(.85+.15*sin(i*13))*(menu?1:.76);
      c.save();
      c.translate(x,y);
      c.globalAlpha=menu?.96:.65;
      if(blossom) {
        c.rotate(phase+t*.91+.43*s);
        c.scale(11*r,r*(7+3*cos(phase+2*t)));
        c.fillStyle=i%3?'#ff958b':'#ffb18f';
        c.fill(petal);
        c.strokeStyle='#fff2cf';
        c.lineWidth=.09;
        c.stroke(petal);
        c.fillStyle='#ffc3a5';
        c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(.2,-.95,.7,-.1);c.fill();
      } else if(i<(menu?17:10)) {
        const radius=r*(10+4*cos(phase+t*1.75));
        c.rotate(s*.27);
        c.scale(radius,radius);
        c.fillStyle=i%3?'#fffdee':'#ffdc66';
        c.strokeStyle='#fffaf6';
        c.lineWidth=.09;
        c.fill(star);
        c.stroke(star);
      } else {
        c.globalAlpha*=.64+.29*s;
        c.fillStyle='#fffeec';
        for(const k of [4,1.5]) {
          c.beginPath();
          c.arc(0,0,k*r,0,2*PI);
          const a=c.globalAlpha;
          c.globalAlpha*=k>2?.21:1;
          c.fill();
          c.globalAlpha=a;
        }
      }
      c.restore();
    }
  }
  function draw(c,w,h,t,menu,reduce) {
    if(w<=0||h<=0)return;
    if(reduce)t=0;
    c.save();
    c.lineJoin=c.lineCap='round';
    flecks(c,w,h,t,menu);
    if(menu&&w/h>=1.32) {
      plane(c,w,h,t);
      rocket(c,w,h,t);
    }
    c.restore();
  }
  return {draw};
})();
