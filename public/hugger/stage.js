// The assist view projects the same altitude sampled for the front-facing camera.
const Stage=(()=>{
  'use strict';
  const {sin,cos,PI,min,max}=Math, tau=PI*2;
  const clamp=n=>min(1,max(0,n)),mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,t){ const p=clamp((t-a)/(b-a));return p*p*(3-2*p); }
  function disk(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function star(c,x,y,r,color='#fff9aa'){
    c.fillStyle=color;c.beginPath();
    for(let j=0;j<8;j++){
      const a=PI*j/4,k=(j%2?.3:1)*r;
      c.lineTo(x+cos(a)*k,y+sin(a)*k*1.25);
    }
    c.closePath();c.fill();
  }
  function burst(c,x,y,r,t,laugh,low){
    if(t<0||t>2.75)return;
    c.save();c.globalAlpha=sin(PI*clamp(t/2.75))**.44;
    for(let i=0;i<(low?6:24);i++){
      let u=clamp(t/(1.7+i%7*.15)),a=i*2.4;
      let rad=r*(low?.4:(.19+.36*(1-(1-u)**4)))*(1+(i%4)*.18);
      const X=x+rad*cos(a),Y=y+rad*sin(a)+r*(low?0:(laugh?u*u*.32:-.3*u));
      const size=r*(.014+i%3*.009);
      if(i%4===0)Plush.heart(c,X,Y,size*1.4,a/12);
      else if(i%4===1)disk(c,X,Y,size*.6,'#fffdea');
      else star(c,X,Y,size,i%4===2?'#fff6c9':'#ffcf4a');
    }
    c.restore();
  }
  function glint(c,x,y,r){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fffdec');g.addColorStop(.68,'#fffadb99');g.addColorStop(1,'#fff5bd00');
    disk(c,x,y,r,g);
  }
  function trail(c,id,x,y,s,f,t){
    const v=f.cue;
    if(v<=.01)return;
    c.save();c.translate(x,y);
    if(id==='dumpling'||id==='starship'){
      const ship=id==='starship';
      for(let dir of [-1,1]){
        const px=dir*s*(ship?.17:.32),py=s*(ship?.54:.39)+s*.022*sin(t*11+dir);
        c.globalAlpha=v*.8;
        c.lineWidth=s*.021;c.lineCap='round';c.strokeStyle=ship?'#ffdf87':'#fffdef';
        c.beginPath();c.moveTo(px*.63,py-.112*s);c.lineTo(px,py);c.stroke();
        for(let i=0;i<6;i++){
          const theta=i*tau/6;
          const X=px+dir*s*(.052*cos(theta)+.038);
          const Y=py+s*.044*sin(theta);
          disk(c,X,Y,s*(.045+.012*(i%2)),i<3?'#edeff5':'#fffdf4');
        }
        disk(c,px+.04*s*dir,py,s*.059,'#fffdf4');
      }
    }else if(id==='puppy'){
      for(let i of [-1,1])Plush.heart(c,i*s*.39,-s*.28,s*v*.09,i*.29);
    }else{
      c.lineWidth=max(2,s*.017);c.lineCap='round';c.strokeStyle='#ffffeb';c.globalAlpha=v*.86;
      for(let i=0;i<3;i++){
        c.beginPath();const a=t*3+i*tau/3;c.arc(0,0,s*(.49+.05*i),a,a+1.12);c.stroke();
      }
    }
    c.restore();
  }
  function pair(c,hug,friend,x,y,s,t,kind,anim=1,low=false){
    const laugh=kind==='late'||kind==='early';
    const wobble=kind==='wobble';
    const u=clamp(anim),v=low?0:1-u;
    const dir=kind==='early'?-1:1;
    const bounce=low?0:(laugh?Math.abs(sin(8*t))*.025:sin(3*t)*.014);
    let a=low?0:sin(2.6*t)*(laugh?.083:.055);
    if(laugh)a+=dir*tau*smooth(0,1,u)*(low?0:1);
    if(wobble)a+=v*.56*sin(u*PI*3.6);
    c.save();c.translate(x+s*dir*v*.09,y+s*bounce-v*s*(laugh?.095:0));
    c.rotate(a);
    const mood=laugh?'laugh':wobble?'happy':'snug';
    if(!laugh){
      // A little face peeks over the hugger's crossed paws.
      Plush.draw(c,hug,-.118*s,-.043*s,.84*s,.14,t,mood,1,1);
      Plush.draw(c,friend,.158*s,.103*s,.575*s,-.19,t,mood);
      Plush.embrace(c,hug,0,0,s,t,friend==='starship');
      Plush.heart(c,.26*s,-.267*s,.071*s,.2);
      Plush.heart(c,.38*s,-.178*s,.041*s,.36,'#ff9896');
    }else{
      Plush.draw(c,hug,-dir*.138*s,.045*s,.792*s,-dir*.61,t,'laugh');
      Plush.draw(c,friend,dir*.19*s,-.012*s,.618*s,dir*(kind==='early'?.72:2.24),t,'laugh');
      Plush.heart(c,-.01*s,-.277*s,.066*s,-.23);
      star(c,-.4*s,-.24*s,.037*s);
      star(c,.417*s,.245*s,.036*s);
    }
    c.restore();
  }
  function sky(c,w,h,T,sky){
    c.save();
    const wash=c.createLinearGradient(0,0,0,h),day=!sky||sky==='morning';
    wash.addColorStop(0,day?'#fff2cd3c':'#ffdd9312');
    wash.addColorStop(.58,day?'#fff0b74f':'#ffebc51a');
    wash.addColorStop(1,day?'#ffd69361':'#ffe8bf22');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    if(day){
      for(const i of [0,1,2]){
        const x=w*(.075+i*.049);
        const g=c.createLinearGradient(x,0,x+.46*w,h*.85);
        g.addColorStop(0,'#fff8d917');g.addColorStop(1,'#fffff100');
        c.fillStyle=g;c.beginPath();c.moveTo(x,0);c.lineTo(x+w*(i===1?.012:.032),0);
        c.lineTo(x+w*.52,h*.86);c.lineTo(x+w*.29,h*.86);c.fill();
      }
    }
    const k=min(w,h);
    for(let i=0;i<11;i++){
      const phase=i*2.4+T*.51;
      const x=w*(.5+(i%2?1:-1)*(.156+.29*(i*.315%1)))+k*.045*cos(phase);
      const y=h*((i*.397+T*.026)%1.2-.12);
      c.save();c.translate(x,y);c.rotate(.53+sin(phase)*1.4);
      const r=k*(.009+.006*(i%3)*.5);
      if(i%3===1){
        c.strokeStyle='#fffce7ce';c.lineWidth=r*.09;c.beginPath();
        for(let j=0;j<13;j++){
          const a=j*.19-1.16;
          c.moveTo(0,0);c.lineTo(r*sin(a),-r*cos(a));
        }
        c.moveTo(0,0);c.quadraticCurveTo(-r*.3,r,r*.2,2*r);c.stroke();
        disk(c,r*.2,2*r,r*.14,'#cba45caa');
      }else{
        c.fillStyle=i%3?'#b4923c96':'#749349a0';c.beginPath();
        c.moveTo(-r,0);c.quadraticCurveTo(-r*.3,.74*r,1.28*r,-r*.55);
        c.quadraticCurveTo(.36*r,.91*r,-r,0);c.fill();
        c.strokeStyle='#e7c95dbb';c.lineWidth=.07*r;c.stroke();
      }
      c.restore();
    }
    c.restore();
  }

  function render(c,w,h,s,t){
    if(w<=0||h<=0)return;
    const {hug,friend,low,screen,result:kind}=s;
    const T=low?0:t,k=min(w,h),cx=w/2;
    c.clearRect(0,0,w,h);
    if(screen==='game')sky(c,w,h,T,s.sky);
    Breeze.draw(c,w,h,T,screen==='home',low);
    if(screen!=='game')return;

    const f=Flight.sample(friend,s.elapsed),z=f.z;
    const zone=!kind&&Flight.judge(friend,s.elapsed)==='grace';
    const ship=friend==='starship',early=kind==='early',late=kind==='late';
    const laugh=early||late,save=kind==='wobble';
    const u=kind?s.after:0,drop=max(0,-z),dir=early?-1:1;
    const impact=Flight.impactAt(kind);
    const dt=max(0,u-impact),spring=low?0:sin(dt*16)*Math.exp(-6*dt);
    // The toy starts moving into the embrace before the palms meet.
    const start=early?impact:.085;
    const gather=smooth(start,laugh?.92:.65,u);
    const closure=laugh?(early?.16:.25):impact;
    const squeeze=smooth(0,closure,u);
    const wobble=save&&!low?sin(dt*11)*Math.exp(-3.2*dt):0;
    const tip=laugh&&!low?sin(PI*gather):0;
    const sway=low?0:sin(T*(laugh?6.9:2.6))*gather;
    const narrow=1-smooth(.75,1.33,w/h);
    // Project a fixed shoulder span into a narrower horizontal field on phones.
    // The nearer belly grows down through the crop. No seated sprite or feet.
    const tall=1-smooth(.49,.94,w/h);
    const zoom=low?0:smooth(.34,1.28,u);
    const lens=min(h/380,w/(506-77*narrow));
    const unit=lens*(1+zoom*(.18*narrow+.43*tall)),body=200*unit;
    const anchor=h*(.705+.025*narrow+.016*tall);
    const rise=min(h*.127,lens*105)*zoom;
    const hy=anchor-rise;
    const rest=low?0:sin(T*2.67)*1.25;
    const pose={
      depth:(h-hy)/unit,
      dx:mix(f.x*16,-dir*(laugh?36:26),gather)+sway*4-wobble*25-dir*tip*14,
      dy:rest-2*s.open+spring*16+tip*26+(laugh?7*Math.abs(sway):2*sway),
      lean:mix(f.x*.18,dir*(laugh?-.28:.16),gather)+wobble*.29-dir*tip*.43+sway*.045,
      squash:spring*.13
    };

    // The toy grows as it approaches. Keep a clear sliver of sky above
    // the tallest ears and antenna at the exact braking point.
    const approach=clamp(1-z),maxSize=lens*(ship?107:117);
    const top=anchor-(hug==='robot'?112:hug==='frog'?108:hug==='panda'?106:96)*lens;
    const first=max(h*.084,(s.safe||0)+maxSize*.19);
    const brake=top-(ship?.522:.427)*maxSize-3*lens;
    const miss=smooth(.1,.395,drop);
    const aimY=mix(first,brake,approach)+f.y*k+miss*(anchor-brake+unit*28);
    const inSize=maxSize*(.36+.64*approach**1.14);
    // Keep the gliding kitten and cloud clear of the inset without
    // changing their altitude or jumping when the assist is toggled.
    let aimX=cx+f.x*k*(1-.35*narrow)+unit*84*smooth(.1,.305,drop);
    if(w<=h && aimX>cx && !miss){
      const box=Profile.bounds(w,h,s);
      const clearance=box.x-cx-inSize*.50-4;
      const blend=1-smooth(box.y+box.height+.4*inSize,box.y+box.height+.75*inSize,aimY);
      aimX=mix(aimX,cx+min(aimX-cx,max(0,clearance)),blend);
    }
    const arrive=smooth(0,start,u);
    const endSize=(laugh?108:114)*unit;
    const size=mix(mix(inSize,maxSize,arrive),endSize,gather);
    // The near paw scoops under the toy to the right of the head.
    // Follow that arc before settling back against the chest.
    const scoop=laugh||low?0:smooth(.07,.27,u)*(1-smooth(.27,.54,u));
    const X=dir*(laugh?57:46)+sway*4+wobble*28;
    const Y=(laugh?-13:-12)+pose.dy;
    const atX=late?cx+84*unit:early?cx:aimX;
    const atY=late?anchor+32*unit:early?top-maxSize*(ship?.397:.282):aimY;
    const arc=low?0:sin(PI*gather);
    const x=mix(mix(aimX,atX,arrive),cx+X*unit,gather)+dir*unit*(tip*27+arc*(late?5:29)+scoop*(1-miss)*24);
    const y=mix(mix(aimY,atY,arrive),hy+Y*unit,gather)-
      (early?tip*unit*36:0)+unit*10*spring;
    const spin=low?0:Math.atan2(sin(f.angle),cos(f.angle));
    const a=low?0:mix(spin,laugh?dir*(early?.71:2.22):-.26,gather)+dir*tip*.58+wobble*.27;
    const mood=kind?(laugh?(u>impact+.12?'laugh':'oh'):save&&dt<.5?'oh':'snug'):
      friend==='dumpling'&&z>.41?'sleep':zone||z<.4?'laugh':f.cue>.6?'oh':'happy';
    const reaction=kind?mood:z<-.12?'oh':z<.54?'laugh':'watch';
    const gaze=low||kind?0:max(-3,min(3,(x-cx)/k*15));

    glint(c,cx,hy-30*unit,body*.8);
    if(kind)burst(c,cx,hy-32*unit,unit*205,dt,laugh,low);
    if(!kind){
      glint(c,x,y,size*.68);
      if(!low){
        c.save();c.strokeStyle='#fffce66b';c.lineCap='round';
        for(let i=0;i<7;i++){
          const px=x+(i-3)*size*.086,py=y-size*(.36+.05*sin(i*7+T*4));
          c.lineWidth=size*.008;c.beginPath();c.moveTo(px,py);
          c.lineTo(px,py-size*(.055+i%3*.075));c.stroke();
        }
        c.restore();
      }
      trail(c,friend,x,y,size,f,T);
      for(let i=0;i<8;i++){
        const p=i*tau/8+(low?0:.09*sin(T*3));
        const r=size*(zone?.036:.018)*(1+.34*sin(T*6+i*9));
        const sx=x+cos(p)*size*.529,sy=y+sin(p)*size*.452;
        glint(c,sx,sy,r*2.4);star(c,sx,sy,r,i%3?'#fffbea':'#ffcf53');
      }
    }
    const fold=early?0:smooth(closure,.64,u);
    function arm(side,part){
      const twitch=low?0:sin(T*3+side)*(hug==='frog'?3:1.7);
      const sx=53+side*pose.dx*.77,sy=10+pose.dy;
      const spread=180-30*narrow+10*s.open+(hug==='frog'?3:hug==='robot'?-5:0);
      const farX=spread+twitch,farY=-70+twitch-9*s.open+rest+(hug==='frog'?-7:0);
      const closed=smooth(.02,.45,gather);
      const roll=squeeze;
      // Wrists meet on an early clap. For a catch one forearm slips
      // behind the falling friend, then the near paw tucks under its chin.
      const catchingX=early?26:late?68:82;
      const catchingY=early?21:late?38:(side<0?-57:-82);
      const palmX=laugh?66:side<0?-24:(ship?65:73);
      const palmY=laugh?51:side<0?46:42;
      const tuck=early?closed:fold;
      const track=low||laugh?0:sin(PI*tuck);
      const nearX=mix(catchingX,palmX,tuck)+side*(wobble*27+sway*4+track*18);
      const nearY=mix(catchingY,palmY,tuck)+pose.dy+wobble*side*23+track*(side<0?46:12);
      const wx=mix(farX,nearX,roll),wy=mix(farY,nearY,roll);
      const ex=mix((sx+farX)/2+11,(side<0?80:117)+side*pose.dx*.56,roll);
      const ey=mix((sy+farY)/2+16,(early?38:late?31:-6)+(laugh?36:69)*tuck+pose.dy,roll);
      const turn=mix(.85+.03*twitch,early?-.33:-.55,roll)-.89*tuck;
      Plush.reach(c,hug,cx,hy,body,0,side,{sx,sy,ex,ey,wx,wy,turn,roll},part);
    }
    for(const i of [-1,1])arm(i,'sleeve');
    Plush.draw(c,hug,cx,hy,body,0,T,reaction,1,true,gaze,pose);
    // Bring the bent arms into the foreground once they cross the chest.
    if(squeeze>.29){
      c.save();c.globalAlpha=smooth(.29,.83,squeeze);
      arm(1,'sleeve');
      if(!laugh)c.globalAlpha*=smooth(0,.14,fold);
      arm(-1,'sleeve');
      c.restore();
    }
    if(laugh||!kind)for(const i of [-1,1])arm(i,'mitt');
    else arm(1,'mitt');
    Plush.draw(c,friend,x,y,size,a,T,mood,low?1:mix(f.stretch,1,gather)*(1-spring*.18));
    if(kind&&!laugh)arm(-1,'mitt');
    if(kind){
      const r=unit*smooth(.18,1,gather);
      Plush.heart(c,cx+dir*63*unit,hy-90*unit,13*r,.2*dir);
      Plush.heart(c,cx+dir*85*unit,hy-78*unit,8*r,.32*dir,'#ff9896');
    }else if(s.assist)Profile.draw(c,w,h,s,f,zone);
  }
  return {render,pair};
})();
