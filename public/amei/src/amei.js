// Amei • local coordinate system: feet at (0,0), 120 units crown to sole.
// Absolute stance and ankle targets keep her slippers planted across frame rates.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const {sin, cos, hypot, atan2, sqrt, min, max} = Math;
  const sat = n => min(1, max(0, n));
  const lerp = (a,b,t) => a+(b-a)*t;
  const at = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const add = (a,x,y) => [a[0]+x,a[1]+y];
  const down = (a,r,d) => add(a,d*sin(r),d*cos(r));
  const between = (a,b) => atan2(b[0]-a[0],b[1]-a[1]);
  const rot = (a,r,x,y) => add(a,x*cos(r)-y*sin(r),x*sin(r)+y*cos(r));
  const smooth = n => (n=sat(n),n*n*(3-2*n));
  const ease = (x,a,b) => smooth((x-a)/(b-a));
  const frac = f => f-Math.floor(f);
  // Interpolate cyclic ankle samples with C1 continuity on the recovery stroke.
  function spline(nodes,t) {
    const f = frac(t)*nodes.length, i = Math.floor(f), x = f-i;
    const node = k => nodes[(k+i+nodes.length)%nodes.length];
    const [a,b,c,d] = [node(-1),node(0),node(1),node(2)];
    return b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)));
  }
  function hinge(base,tip,upper,lower,side) {
    const d = max(.01,hypot(tip[0]-base[0],tip[1]-base[1]));
    const along = (d*d+upper*upper-lower*lower)/(2*d);
    const h = sqrt(max(2,upper*upper-along*along))*side;
    return add(at(base,tip,along/d),h*(tip[1]-base[1])/d,-h*(tip[0]-base[0])/d);
  }
  const ink='#231e23', hair='#211d22', skin='#f6c29b', rim='#5f3931';
  const jade='#eee5bc', cream='#f6e8c8', red='#c33826';
  const paths=new Map();
  window.drawAmei = function drawAmei(c,pose={}) {
    const {time:t=0,phase:p=0,vy=0}=pose;
    const duck=sat(pose.duck||0),look=sat(pose.look||0),push=+!!pose.push;
    const speed=sat(pose.speed||0),land=sat(pose.land||0),reach=sat(pose.reach||0);
    const climb=+!!pose.climb,air=sat(+pose.air||0)*(1-climb),fall=ease(vy,-370,490);
    const slow=max(push,duck), run=speed*(1-slow)*(1-climb)*(1-air);
    const walk=speed*slow*(1-climb)*(1-air);
    const breath=sin(t*2.94)*(1-run);
    c.save();
    c.lineCap='round'; c.lineJoin='round';
    const local = (pt,r,fn) => {
      c.save(); c.translate(...pt); if(r)c.rotate(r); fn(); c.restore();
    };
    function shape(d,fill,edge,w=.5) {
      let path;
      if (typeof d==='string') {
        path=paths.get(d);
        if(!path) paths.set(d,path=new Path2D(d));
      } else {
        path=new Path2D();
        path.moveTo(...d[0]);
        for(let k=1;k<d.length;k++) {
          const a=d[k];
          if(!a) path.closePath();
          else if(a.length===2)path.lineTo(...a);
          else if(a.length===4)path.quadraticCurveTo(...a);
          else path.bezierCurveTo(...a);
        }
      }
      if(fill) { c.fillStyle=fill; c.fill(path); }
      if(edge) { c.lineWidth=w; c.strokeStyle=edge; c.stroke(path); }
    }
    const line = (d,color,w) => shape(d,null,color,w);
    function oval(x,y,rx,ry,color,r=0) {
      c.beginPath(); c.ellipse(x,y,rx,ry,r,0,tau); c.fillStyle=color;c.fill();
    }
    function wash(x,y,x2,y2,...colors) {
      const g=c.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }

    const sway=run*sin(p*2-.2);
    const hip=[
      -1.7*run-14*duck+1.5*climb-3*land-2*push,
      -61.6+.28*breath+3.5*run+3.3*sway+walk*(1.6+1.35*sin(p*2))+
        30*duck+8.8*land+3.2*push+climb*(2.5+1.25*cos(2*p))+air*2.4
    ];
    const lean=.065+.145*run+.04*sway+1.12*duck+.26*push+.18*land+
      air*(.21-.17*fall)-.115*climb+.12*reach+.012*breath;
    const neck=rot(hip,lean,1,-36.9+.31*breath);
    const tilt=-.43*look+.23*duck+.095*land+.045*sway-.25*climb+
      air*(-.17+.35*fall)+.024*sin(t*2.6);
    const head=rot(neck,tilt,1.3,-1.2);
    const braidRoot=rot(head,tilt,-7.5,-5.8);
    function leg(front) {
      const s=frac(p/tau+(front?0:.5));
      const root=add(hip,front?-1.7:1.5,0);
      const angle=spline([-.19,0,0,.24,.95,1.11,.76,.25,-.38,-.44],s);
      const flex=angle*run+.21*walk*sin((s-.12)*tau);
      const pivot=flex<0?-3.7:10.2;
      // Counter-rotate about the planted heel or toe, not about the ankle.
      const dx=pivot*(1-cos(flex))+5*sin(flex);
      const dy=5*(1-cos(flex))-pivot*sin(flex);
      const swingX=spline([25,10.6,-3.8,-18.2,-32.6,-39,-29,-10,12,27.5],s);
      const stepX=lerp(25-144*(s>.9?s-1:s),swingX,ease(s,.36,.47)*(1-ease(s,.93,1)));
      const stepLift=max(0,spline([0,0,0,0,2,13,20,20,13,6],s));
      const recover=spline([18,10.8,3.6,-3.6,-10.8,-18,-19,-11,3,16],s);
      const slowX=lerp(18-72*(s>.9?s-1:s),recover,ease(s,.46,.56)*(1-ease(s,.93,1)));
      const slowY=7*ease(s,.5,.73)*(1-ease(s,.77,1));
      const spread=front?-1:1;
      let foot=[
        (3.9+6*push+2.5*duck)*spread*(1-run-walk)+run*stepX+walk*slowX+dx,
        -5.05+dy-run*stepLift-walk*slowY
      ];
      let roll=flex;
      if(air) {
        foot=at(foot,front?[-31+6*fall,-30+16*fall]:[14+11*fall,-33+26*fall],air);
        roll=lerp(roll,front?1.08-.52*fall:.87-.98*fall,air);
      }
      if(climb) {
        const up=frac(s+.08);
        foot=[10+spread*1.7-7*Math.pow(max(0,-sin(up*tau)),2),-44+38*(1-cos(up*tau))*.5];
        roll=-.36+.24*cos(up*tau);
      }
      const active=max(walk,run,land,duck,push,climb,air);
      const knee=at(add(at(root,foot,.51),2.25,0),hinge(root,foot,30,28.8,1),active);
      return {front,root,knee,foot,roll};
    }
    const nearLeg=leg(true),farLeg=leg(false);
    function trousers({front,root,knee,foot,roll}) {
      const a=between(root,knee),b=between(knee,foot);
      const upper=hypot(knee[0]-root[0],knee[1]-root[1]);
      const lower=hypot(foot[0]-knee[0],foot[1]-knee[1]);
      const trim=front?'#77716b':'#625f5c';
      local(foot,roll,()=>{
        oval(-.4,-.79,3.99,2.64,front?cream:'#ceba9c');
        shape('M-4.5 -1.8Q-1.1 .4 2.8 -1Q5.6 .7 9.1 1Q11 .8 11.1 2.5Q10.6 4.9 6.3 5L-3.8 5Q-5.6 4.1 -4.5 -1.8Z',front?'#292632':'#1c1d2c',ink,.65);
        shape('M-4.6 3.15Q-1.2 4 5.3 3.85Q10.4 3.6 11 2.35Q10.55 5 5.6 5.1L-4.1 5.1Z',front?'#f1d8aa':'#c1a781',ink,.32);
        line('M4.5 1.4Q7.4 .9 8.7 1.7',front?'#817969':'#675e5a',.55);
        line('M-.4 2Q1.4 .3 4.3 2.1Q5.94 2.91 7.2 2.2',front?'#c4bd7b':'#a5966c',.42);
        oval(2.7,1.35,1.3,1.16,front?'#da7149':'#a55440');
        oval(2.92,1.09,.61,.62,'#ffe68c');
        oval(.52,1.88,.48,.99,'#dde0ae',-.66);
        oval(5.33,1.85,.49,.97,'#b1c987',.76);
      });
      local(foot,-b,()=>{
        shape('M-3.2 -9L3.9 -9L3.5 -.9Q1 1.1 -3.9 .05Z',front?cream:'#d1bca4',rim,.4);
        shape('M-3.6 -7L3.5 -7L3.5 -4Q.6 -3.4 -3.8 -3Z',front?'#d4bd9f':'#b09983');
      });
      local(knee,-b,()=>{
        c.scale(1.15,1);
        const L=lower-6;
        const cloth=wash(-7,0,7,0,...(front?['#201e26','#383337','#524b4c']:['#181721','#29262a','#3e383d']));
        shape([[-5,-4],[-8,L*.17,-6.6,L*.45,-5.5,L*.78],[-7,L*.88],[-5.4,L],[-1,L+1.5,4.7,L],[5.4,L-3],[4.6,L-3.8],[7,L*.36,7.4,-1,5,-3],[1,-8,-5,-4],null],cloth,ink,.7);
        shape([[-4.8,0],[-2.4,4,3.2,4.5,4.7,1],[.6,5,-4.3,7,-3.8,10],[-3,L-2],[-5.6,L-3],[-5,L-5],[-6.6,10,-4.8,0]],'#171a2a88');
        line([[3.6,4],[4.8,9,3.6,L-7],[4.7,L-5]],'#b3ad9d4d',.55);
        line([[-5,L-2],[-2,L-1,4.4,L-2]],trim,.58);
        line([[-4.8,L-6],[0,L-4,2,L-5]],'#11142283',.68);
      });
      local(root,-a,()=>{
        c.scale(1.11,1);
        const L=upper;
        const cloth=wash(-9,0,7,0,...(front?['#1d1b22','#383337','#524b4c']:['#17151e','#262229','#363338']));
        shape([[-8,-2],[-8.7,L*.25,-6.6,L*.5,-6,L-7],[-7,L-4],[-5.1,L+.8],[-.7,L+4,2.8,L+4,5.2,L+3],[8,L,6.6,L-2,6.5,L-7],[6,L*.55,8,L*.27,7.4,-2],null],cloth);
        line([[-8,-2],[-8.7,L*.25,-6.6,L*.5,-6,L-7],[-7,L-4],[-5.1,L+.8]],ink,.7);
        line([[5.2,L+3],[8,L,6.6,L-2,6.5,L-7],[6,L*.55,8,L*.27,7.4,-2]],ink,.7);
        shape([[-6,L-5],[1.3,L-3,4.5,L-5],[-2,L-3,-5,L+1]],'#171b2b99');
        line([[-5.4,L-7],[-2,L-4,.8,L-5]],'#8d8b8b75',.65);
        line([[4.8,9],[4.8,L-9,5.6,L-5]],'#aaa49c6e',.51);
      });
    }
    function tunic() {
      local(hip,lean,()=>{
        const h=10.9+4.6*run+2.5*air+1.5*duck, f=11.6+3.5*run+4*air+3*duck;
        const l=6.2-3*run-2.5*air+sway*1.8-3*duck;
        const r=8.1+1.4*sway-2.5*run-3.9*air-4.5*duck;
        shape('M-2.4 -42.7L4.2 -42.5L4.5 -33.5L-4.5 -34Z',skin,rim,.56);
        shape('M-2.4 -40L4.3 -38L4.2 -35L-2.9 -34Z','#ce8161');
        const blue=wash(-13,-16,10,-24,'#1c263c','#2e4268','#375783','#466691');
        shape([[-2.4,-35.4],[-8.9,-34,-10,-31,-9.8,-24.6],[-9.5,-15,-7.7,-14,-8.9,-9],
          [-10,-5.5,-h+.7,l-3,-h,l],[-7.8,l+2,1,r+1.6,f,r],[f-3,1,8.5,-6.1,8.1,-13],
          [8.4,-20,11.8,-22,9.1,-27.4],[8,-31.2,6.3,-34.7,4,-35.1],null],blue,ink,.83);
        shape([[-7,-30],[-4,-27,2,-25,.4,-21],[-2.3,-14,6,-15,6,-12],
          [-2,-15,-3,-8,-5,-2],[-5,1,-h+3,l-1],[-h+.3,l],[-9.5,-7,-8.4,-13],null],'#171e407d');
        shape([[5.3,-10],[7,-5,7.8,1,f-1.3,r],[f-4,r+.5],[7,5,4.8,-4,5.3,-10]],'#75aaca65');
        shape([[-5,-7],[-3,2,1.6,r-3,3.8,r-1.17],[-2.2,r-2],[-6.8,3,-5,-7]],'#17264680');
        line([[-h+.72,l-1.65],[-7.6,l+.3,1.4,r-.1,f-.73,r-1.7]],cream,1.05);
        line([[-h+1,l-3.2],[-7,l-1.14,2.7,r-1.3,f-1.1,r-3.15]],'#172846',.47);
        // Side-closing placket, hand-knotted fastenings, piped standing collar.
        line('M4.7 -33.4C4.4 -29.1 .1 -28.8 -1.4 -25C-2.4 -22 1.4 -13 .6 -8Q.6 -1 2 3','#15294d',1.9);
        line('M4.8 -33.2C4.4 -29 .3 -28.8 -1.2 -25C-2.3 -22 1.6 -13 .9 -8Q.7 -1 2 3','#dfdfc7',.72);
        shape('M-3.4 -37.4Q1 -36.6 5.5 -37L6.1 -33.4L4.7 -32Q.2 -32 -4.4 -34.4Z','#1d365d',ink,.5);
        line('M-3.3 -37Q1.5 -36.1 5.3 -36.8L5.65 -33.7L4.5 -32.25Q.6 -32 -3.8 -34.5',jade,.72);
        for(const [x,y] of [[4.5,-31.9],[.6,-24.4],[1.1,-15.2],[1.4,-6.1]]) {
          local([x,y],-.09,()=>{
            shape('M0 0Q-2.4 -1.2 -2.7 -.06Q-2.7 .52 0 0Q2.8 -1.2 2.6 .16Q2.35 .76 0 0',null,jade,.55);
            oval(0,0,.68,.69,cream);
          });
        }
        line('M4 -34Q-2 -25 -11 -2.3','#392433',2.6);
        line('M4 -34Q-2 -25 -11 -2.3','#c68b51',1.72);
        line('M4.5 -34Q-1.5 -25 -10.5 -2.3','#f6d593',.48);
        const bagAngle=.13+.29*run+.18*air+.14*speed*sin(p*2-1)+.04*breath-.69*duck;
        local([-9.8,-3.4],bagAngle,()=>{
          shape('M-4 .6Q1 .1 6 1L6.8 10.7Q6.4 14.4 .4 14.5Q-6.5 14.4 -6.6 11Z',wash(-7,9,6,8,'#90542e','#ce8740','#e5ad55'),rim,.7);
          shape('M-5.4 1Q-.4 -1.6 6.2 1L6.7 5.2Q.7 10.1 -5.7 5.3Z','#e6af56',rim,.56);
          line('M-4.7 4.8Q.2 8.8 6 4.7','#ffe6a7',.56);
          line('M-5.55 8.1L-5.3 11Q-4.1 14.9 4.5 12.6','#edbb75',.55);
          oval(.6,6.4,1.2,1.34,'#774128'); oval(.4,6.2,.82,.84,cream);
          line('M.6 7.6Q.7 10.3 -.6 12.3',red,.74);
          shape('M-.75 10.6L-3 14.6L.3 15.3Z',red,rim,.29);
        });
      });
    }
    function braid() {
      let q=braidRoot;
      let r=0;
      for(let i=0;i<7;i++) {
        const k=i/6;
        r=.45+1.05*duck+.36*climb+(.58+.22*k)*run+.095*sin(t*2.8-k)+
          .22*run*sin(2*p-2.4*k)+(.46+.69*fall)*air- .3*land;
        local(q,r,()=>{
          c.scale(.93-.42*k,1-.09*k);
          shape('M-1.3 -2.9Q-5 -1.9 -3.1 2Q-2.9 4 .3 5Q3.8 4.5 3.8 .6Q3.9 -2.9 .77 -2.9Z',hair,'#100f19',.59);
          shape('M-2.1 -1Q-4 1 1 4.2Q-.6 1.5 .8 .1Q-1.5 .35 -2.1 -1','#383745');
          line('M3.2 -.75Q1.1 -.4 -.2 1.55M-3.3 .6Q-2.3 1.8 .3 2.2','#55505a',.5);
        });
        q=down(q,-r,4.1-.26*k);
      }
      local(q,r,()=>{
        shape('M-1.5 -1.1Q-1.8 4.6 -3.7 7.1Q1.6 6 1.3 -.2Z',hair,ink,.65);
        local([.1,-.9],.55*run+.33*sin(2*p)*run+.13*sin(t*4),()=>{
          shape('M0 -.8Q-6 3 -5.3 14L-3.2 12.3L-1.7 14Q-2.8 4.1 1 0Z',red,'#702e24',.47);
          shape('M0 0Q4.7 3 2.7 11.4L1.6 9.6L.2 10.7Q1.8 4.9 0 0Z','#e65533','#702e24',.4);
        });
        shape('M0 0Q-6.8 -6 -6.2 -.7Q-5.5 2.8 -.2 .7Q5.6 3.3 5.3 -.5Q4.8 -4.8 0 0Z','#df3922','#6c2621',.47);
        line('M-4.4 -.9L-.9 -.1M1 -.4L4 -.8','#ff9873',.63);
        oval(0,-.3,1.6,1.83,'#f45c32');
      });
    }
    function face() {
      local(head,tilt,()=>{
        shape('M-6 -2Q-12 -6.1 -10.2 -14.4C-8.2 -22.2 4.1 -23.9 8.2 -16.9Q10.1 -13.8 8.5 -9L3.2 -3Z',hair,ink,.76);
        const flesh=wash(-5,-7,10,-10,'#ce7e61','#f0b18a','#ffce9f','#ffdfba');
        shape('M-3.4 -15.5Q2.5 -20.5 6.5 -15.4C8.8 -13.5 8 -11.6 8.1 -10.6Q8.6 -8.9 9.6 -7.5Q9.9 -6.95 8.5 -6.6L8.4 -5.4L8 -4.85Q8.4 -4.5 8 -4Q7.4 -3.2 7.6 -2.6Q7.4 -.8 5.7 -.88Q1.4 -1 -1.1 -3.7L-4 -6.5Z',flesh,rim,.56);
        shape('M-3 -12C-.5 -12 1.1 -7 2 -5.2C1.1 -2 4.6 -1.7 5.8 -1Q2.8 -.75 -1.4 -3.8L-3.5 -9Z','#e6967455');
        oval(3.1,-6.4,2.3,1.1,'#dd71514c',-.19);
        // A deliberate double blink, followed by a long open hold.
        const clock=frac(t/5.7)*5.7;
        const open=min(1,Math.abs(clock-3.9)*13,Math.abs(clock-4.21)*15);
        const eyeLift=look*.27+.11*climb;
        local([4.95,-9.33],-.1,()=>{
          c.scale(1,max(.03,open));
          shape('M-1.85 -.15Q.45 -1.83 1.7 -.4Q.66 1.23 -1.85 -.15','#fff2d9');
          oval(.61,-.14-eyeLift,.90,1.02,'#3b2624');
          oval(.82,-.23-eyeLift,.59,.79,'#211922');
          oval(1.13,-.61-eyeLift,.28,.34,'#ffffee');
          line('M-.56 .55Q.62 .85 1.1 .42','#8f5340',.23);
        });
        shape([[2.3,-10],[3.1,-9.4,3.7,-9.6],[5.4,-9.8-1.4*open,6.8,-9.9],[5.4,-9.12-1.4*open,3.3,-9.13],null],ink);
        shape('M2.1 -11.7Q4.8 -13.66 6.9 -11.91Q4.7 -12.45 2.5 -11.15Z','#47302d');
        line('M7.4 -6.92Q7.8 -6.75 8 -6.93','#b4624c',.23);
        shape('M5.65 -5.02Q6.74 -4.7 8.39 -5.34L8 -4.86Q7 -4.15 5.65 -5.02','#af4737');
        line('M6.2 -4.5Q7.2 -4.01 7.72 -4.41','#dc8067',.27);
        oval(-2.1,-7.4,1.9,2.42,skin);
        line('M-2.85 -5.4C-5.2 -7.8 -3.11 -10.87 -1 -8.43M-2.8 -7Q-2.4 -8.3 -1.62 -7.48L-1.8 -6.5',rim,.42);
        oval(-2.15,-5.11,.65,.74,jade);
        shape('M-4 -4Q-8.5 -3.7 -10.1 -9.4C-11.8 -15.3 -7.5 -21.4 -.96 -21.5Q7 -22 9.1 -14.9Q9.4 -13.4 9.17 -11.7Q8.1 -13.6 5.7 -14.7L7.23 -13.3Q3.1 -14 1 -16Q.99 -13.7 -.84 -10.1Q-.9 -6.6 .75 -5.75Q-1.8 -6 -1.9 -9.55Q-5 -10.2 -4 -4Z',hair,ink,.49);
        shape('M-8.7 -14.6Q-5.9 -21.3 2.3 -19.6Q-4.1 -19.4 -5.2 -13.9L-5.8 -14.9L-7.4 -12.7L-7.4 -14.4L-9 -11.5Z','#3f3e4d');
        shape('M-.6 -19.5Q4.7 -20.4 7.1 -15.7L4.8 -17.7L4.55 -16.9Q3.7 -18.34 -.6 -19.5','#4a4651');
        line('M-9.6 -11.4Q-7.74 -19.9 -1.33 -20.2M-4.38 -9.6Q-3.42 -15.7 .37 -17.8M1 -18.2Q4.9 -15.3 6.15 -15.3','#696172',.36);
        line('M-3 -17.4Q-.21 -16 .11 -11.4Q.7 -8.6 1.57 -8.2M2.1 -16.8Q4 -13 6 -12.75',hair,.45);
        shape('M1.8 -18.2Q8.1 -19.1 10.3 -14.7Q10.6 -13 9.8 -12.4Q10.9 -16.6 3 -16.4Z',hair);
        line('M1.4 -18.7Q8.3 -20.4 10.9 -15.35M-7.9 -7.1Q-9 -3.2 -7.5 -.45',ink,.41);
      });
    }
    function arm(front) {
      const sign=front?-1:1;
      const swing=cos(p+.22)*sign;
      const shoulder=rot(hip,lean,.1+sign*3.6,-30.5+.27*breath);
      let a=lerp(-.29+.12*sign+.03*breath,-.27+1.05*swing,run);
      let b=lerp(-.02+.09*sign+.036*breath,a+1.19+.22*max(0,swing),run);
      a=lerp(a,front?-1.42-.33*fall:1.11+.46*fall,air);
      b=lerp(b,front?-.69-.54*fall:2.42-1.33*fall,air);
      a=lerp(a,front?-.92+.19*swing:.1+.31*swing,duck);
      b=lerp(b,front?.54+.26*swing:1.11+.32*swing,duck);
      a-=land*.32;
      b-=land*.34;
      let elbow=down(shoulder,a,17.6),wrist=down(elbow,b,15.2);
      let palm=b-.12;
      if(climb) {
        const u=frac(p/tau+(front?.5:0));
        wrist=[17-4*max(0,-sin(tau*u)),-113+17*(1-cos(tau*u))];
        elbow=hinge(shoulder,wrist,17.5,15.2,-1);
        palm=2.35;
      } else if(push) {
        wrist=[38,front?-79:-91];
        elbow=hinge(shoulder,wrist,17.5,15.2,-1);
        palm=3.06;
      } else if(reach&&front) {
        const end=[37.1,-79-11*look];
        const joint=hinge(shoulder,end,17.5,15.2,-1);
        const targetA=between(shoulder,joint),targetB=between(joint,end);
        // Bending the elbow keeps the proportions stable through the reach.
        const curl=sin(Math.PI*reach);
        const upper=lerp(a,targetA,reach)-.26*curl;
        const lower=lerp(b,targetB,reach)+.34*curl;
        const upperLen=lerp(17.6,hypot(joint[0]-shoulder[0],joint[1]-shoulder[1]),reach);
        const lowerLen=lerp(15.2,hypot(end[0]-joint[0],end[1]-joint[1]),reach);
        elbow=down(shoulder,upper,upperLen);
        wrist=down(elbow,lower,lowerLen);
        palm=lerp(palm,1.52+.35*look,reach);
      }
      a=between(shoulder,elbow);
      b=between(elbow,wrist);
      const U=hypot(elbow[0]-shoulder[0],elbow[1]-shoulder[1]);
      const L=hypot(wrist[0]-elbow[0],wrist[1]-elbow[1]);
      const light=front?skin:'#de9b76';
      const cloth=front?['#202f4d','#314e78','#466691']:['#16253c','#283a5a','#2b466e'];
      local(wrist,-palm,()=>{
        if(push) {
          shape('M-2 -1.9L1.75 -1.8Q3.1 2.9 2 7.6Q1.3 9.4 .12 7.3L-.84 4.85Q-2.9 5.6 -2.55 3.8Z',light,rim,.47);
          line('M1.21 7.68L1.1 4.4',rim,.26);
        } else if(climb || (run>.5&&reach<.1)) {
          shape('M-2.15 -2.1L1.79 -2.1L2.31 .2Q4 2.4 2.09 4.8Q.16 6.2 -2.42 4.7Q-4.09 3.8 -2.24 1Z',light,rim,.54);
          line('M-2.4 1Q.18 .7 .37 2.36Q.5 3.2 -1.28 2.94M-.54 4.96L-.18 3.51M.92 4.77L1.05 3.4',rim,.32);
        } else {
          shape('M-1.91 -1.76L1.99 -1.7Q1.4 1.06 2.91 3.14Q3.28 4.65 1.25 3.09L1.52 5.9Q1.36 8.42 -.78 7.18Q-3.25 5.14 -2.11 .75Z',light,rim,.48);
          line('M-.03 4.37Q.08 6 .72 7M-1.2 4.1Q-1.19 5.83 -.57 6.83',rim,.28);
        }
      });
      local(elbow,-b,()=>{
        oval(0,.15,3.15,3.05,light);
        const flesh=wash(-3,2,3,2,...(front?['#cf835b','#f5bf93','#ffdaaa']:['#b87052','#db906c','#eda886']));
        shape([[-3.37,-1],[-3.88,L*.2,-1.82,L*.78,-1.98,L],[1.95,L],[2.25,L*.61,3.56,L*.25,3.05,-1],[2.93,-5.1,-2.88,-5.7,-3.37,-1]],flesh);
        line([[-3.37,-1],[-3.88,L*.2,-1.82,L*.78,-1.98,L]],rim,.59);
        line([[1.9,L],[2.25,L*.61,3.56,L*.25,3.05,-1]],rim,.58);
        shape([[-3.17,-1],[-3.48,1.24,-2.9,3.8,-2.4,6.7],[-1.79,1.65,1.65,1.24,2.86,2.78],[3.08,-2.78],null],'#be715253');
      });
      local(shoulder,-a,()=>{
        const d=[[-5.25,1],[-4.2,-6.8,3.4,-6.7,5.33,-.1],[6.46,5.1,4.7,U-4.61,5.68,U-.42],[1.63,U-.94,-1.21,U+.14,-6.24,U+1.38],[-6.9,U-3.7,-6.38,5.3,-5.25,1]];
        shape(d,wash(-6,2,6,0,...cloth),ink,.69);
        shape([[-4.84,3],[-4,9,-2,U-5.45,3.94,U-2.82],[.5,U-3.2,-4,U-3.2],[-5.38,U-.8],null],'#1523417a');
        line([[-5.92,U-1.7],[-1.76,U-3.45,2.86,U-3.27,5.16,U-3.36]],'#1a2842',.52);
        line([[-5.53,U-.04],[-1.76,U-1.623,2.31,U-2.02,5.15,U-1.88]],front?cream:'#c6bda9',1.02);
        line([[-2.92,-2.18],[1.92,-5.6,4,1.34]],'#98bed28a',.51);
      });
    }
    braid();
    arm(false);
    trousers(farLeg);
    trousers(nearLeg);
    tunic();
    face();
    arm(true);
    c.restore();
  };
})();
