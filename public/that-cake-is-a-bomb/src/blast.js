// Draw in local art units. The stage projects the bite point every frame so
// the same burst fits all three tiers, even if the viewport changes mid-bite.
function cakeBlast(canvas) {
  const c=canvas.getContext('2d'), tau=Math.PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const out=x=>1-(1-clamp(x))**3;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  // Stable variations keep each spark and puff on a continuous path.
  const vary=i=>.5+.5*Math.sin(i*2.43+Math.sin(3.89*i)*2.1);
  const puffs=Array.from({length:10},(_,i)=>({
    angle:(i+.21*vary(i))*tau/10,
    radius:26+12*vary(i+8),
    reach:53+8*vary(i+17),
    life:.76+.23*vary(i+30),
    delay:.065*vary(i+49)
  }));

  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function star(n,r,angle,color,inner){
    // Slightly bowed edges give the long points some weight at phone scale.
    c.fillStyle=color;c.beginPath();
    const step=tau/n;
    for(let i=0;i<n;i++){
      const a=angle+step*i,tip=r*(.74+.37*vary(i+4));
      const x=tip*Math.cos(a),y=tip*Math.sin(a);
      const root=r*inner;
      const lx=root*Math.cos(a-step*.5),ly=root*Math.sin(a-step*.5);
      const rx=root*Math.cos(a+step*.5),ry=root*Math.sin(a+step*.5);
      if(!i)c.moveTo(lx,ly);
      c.quadraticCurveTo(.39*x+.54*lx,.39*y+.54*ly,x,y);
      c.quadraticCurveTo(.39*x+.54*rx,.39*y+.54*ry,rx,ry);
    }
    c.closePath();c.fill();
  }

  function cloud(t){
    // Build the silhouette in passes so the inner highlights join cleanly.
    for(let band=0;band<3;band++){
      for(const p of puffs){
        const age=clamp((t-p.delay)/(p.life-p.delay));
        const open=out(age/.39),clear=smooth((age-.33)/.67);
        const a=p.angle+.18*clear;
        const d=p.reach*open+(31+17*Math.sin(3*a))*clear;
        const r=p.radius*out(age/.34)*(1-clear);
        if(r<.2)continue;
        const dx=Math.cos(a),dy=Math.sin(a);
        const x=dx*d,y=dy*d*.89-34*age*age;
        if(band===0){
          dot(x,y,r+1.7*(1-clear),'#bd3a0b');
          dot(x+r*.63,y-r*.32,r*.56,'#c43d0c');
        }else if(band===1){
          dot(x,y,r,'#e65612');
          dot(x+r*.61,y-r*.33,r*.52,'#ef6716');
        }else{
          dot(x-dx*r*.27,y-dy*r*.27,r*.71,'#ff831c');
          dot(x-dx*r*.63,y-dy*r*.63,r*.57,'#ffae23');
          if(dx<.2||dy<-.1){
            c.fillStyle='#ffce66';c.beginPath();
            c.ellipse(x-r*.41,y-r*.54,.24*r,.12*r,-.64,0,tau);c.fill();
            dot(x-r*.05,y-r*.72,r*.062,'#fff6c6');
          }
        }
      }
    }
  }

  function rays(t){
    for(let i=0;i<18;i++){
      const a=tau*(i+.4*vary(i+3))/18;
      const u=clamp((t-.054*vary(i+8))/.56);
      const end=(100+64*vary(i+12))*out(u/.48);
      const start=end*smooth((u-.06)/.94),w=(i%3?5:12)*(1-u);
      if(end-start<1)continue;
      c.save();c.scale(1,.87);c.rotate(a);
      c.fillStyle=i%3?'#db480a':'#ffc02c';
      c.beginPath();c.moveTo(start,-w);c.lineTo(end,0);c.lineTo(start,w);c.fill();
      if(i%4===1)dot(end+3,0,w*1.09,'#e45508');
      c.restore();
    }
  }

  function sparks(t){
    for(let i=0;i<23;i++){
      const u=clamp((t-.14*vary(i))/(.7+.29*vary(i+14)));
      if(!u||u===1)continue;
      const a=i*2.4,d=58+(55+54*vary(i+5))*(1-(1-u)**3);
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.79+u*(64*u-43);
      const r=(3+4.5*vary(i+13))*Math.sin(Math.PI*Math.sqrt(u));
      if(i%3){
        dot(x,y,r*.77,'#cb440a');dot(x,y-r*.12,r*.64,'#ff9316');
        dot(x-r*.19,y-r*.34,r*.25,'#ffe996');
      }else{
        c.save();c.translate(x,y);c.rotate(i+.9*u);c.scale(.76,1);
        star(4,r*2.15,0,'#e86408',.32);
        star(4,r*1.6,0,'#fff7ad',.25);
        c.restore();
      }
    }
  }

  function draw(x,y,r,t){
    const side=Math.round(r*3.8);
    const size=Math.min(1024,Math.ceil(side*(devicePixelRatio||1)));
    if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
    canvas.style.width=canvas.style.height=side+'px';
    canvas.style.left=(x-side/2)+'px';canvas.style.top=(y-side/2)+'px';
    canvas.hidden=false;
    c.setTransform(size/380,0,0,size/380,size/2,size/2);
    c.clearRect(-190,-190,380,380);
    const flash=1-smooth((t-.26)/.34);
    if(flash>0){
      const glow=c.createRadialGradient(0,0,0,0,0,158);
      glow.addColorStop(0,'#ffef91');glow.addColorStop(.56,'#ffac1848');glow.addColorStop(1,'#ffb30b00');
      c.globalAlpha=flash;dot(0,0,158,glow);
    }
    c.globalAlpha=1;
    rays(t);
    cloud(t);
    sparks(t);
    if(flash>0){
      // A sharp first frame opens up into a softer, scalloped fireball.
      const core=(.35+.65*out(t/.16))*flash;
      c.save();c.scale(1,.86);
      star(12,111*core,.11,'#e7540b',.44);
      star(12,102*core,.11,'#ffce2c',.42);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        dot(Math.cos(a)*29*core,Math.sin(a)*29*core,(19+12*vary(i))*core,'#ffce2c');
      }
      star(10,92*core,-.22,'#ffed72',.42);
      star(10,79*core,-.22,'#fffcd4',.39);
      dot(0,0,21*core,'#fffcd4');
      c.restore();
    }
  }
  return {draw,hide(){canvas.hidden=true}};
}
