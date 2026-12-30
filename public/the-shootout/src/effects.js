(() => {
'use strict';
// Tiny, event-driven Foley. A filtered rush of air, pressure release, and
// irregular liquid bubbles keep held fire from sounding like a metronome.
class Soundscape {
  volume=.65;
  muted=false;
  start(){
    try {
      if(!this.ctx){
        const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        this.out=ctx.createGain();
        this.out.connect(ctx.destination);
        const wave=this.wave=ctx.createBuffer(1,ctx.sampleRate*.35,ctx.sampleRate);
        const samples=wave.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
      this.level();
    }catch{}
  }
  level(){
    if(this.out)this.out.gain.setTargetAtTime(this.muted?0:this.volume*.62,this.ctx.currentTime,.017);
  }
  pop(a,b,d,g,wait=0,air=false){
    const c=this.ctx;
    if(!c||!this.volume||this.muted||g<.001)return;
    const t=c.currentTime+wait,e=c.createGain(),s=air?c.createBufferSource():c.createOscillator();
    let f=s;
    if(air){
      s.buffer=this.wave;f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.78;s.connect(f);
    }
    f.frequency.setValueAtTime(a,t);
    f.frequency.exponentialRampToValueAtTime(b,t+d);
    e.gain.setValueAtTime(.00001,t);e.gain.linearRampToValueAtTime(g,t+.009);
    e.gain.exponentialRampToValueAtTime(.00001,t+d);
    f.connect(e);e.connect(this.out);s.start(t);s.stop(t+d+.005);
  }
  trigger(kind,f=0,v=1){
    const a=(1+f*.14)*(.93+Math.random()*.14);
    if(kind==='launch'){
      this.pop(370*a,74*a,.17,.32*v);this.pop(1000,320,.165,.19*v,0,true);
      this.pop(410*a,650*a,.09,.1*v,.02);
    }else if(kind==='splash'){
      this.pop(1100,5000,.24,.41*v,0,true);
      for(let i=0;i<4;i++){
        const pitch=(260+Math.random()*400)*a;
        this.pop(pitch,pitch*2.2,.10,.134*v,i*.027);
      }
    }else if(kind==='bird'){
      this.pop(2300,3300,.13,.032);this.pop(3200,2240,.15,.022,.12);
      if(Math.random()>.5)this.pop(2400,3530,.14,.024,.26);
    }else if(kind==='jump')this.pop(215,610,.28,.18);
    else if(kind==='tap')this.pop(450*a,900*a,.14,.23);
    else if(kind==='close')this.pop(770,300,.14,.2);
    else if(kind==='shutter'){
      this.pop(1600,290,.115,.29,0,true);this.pop(2550,520,.11,.26,.083,true);
    }
  }
}
function makeEffects(scene){
  const T=THREE,mat=new T.MeshBasicMaterial(), count=410;
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,7,5),mat,count);
  drops.frustumCulled=false;drops.count=0;scene.add(drops);
  const parts=[],obj=new T.Object3D(),up=new T.Vector3(0,1,0),vec=new T.Vector3();
  const colors=fruits.map(f=>new T.Color(f.color)),shine=new T.Color(0xfffcc7);
  function burst(p,n,f,scale,trail=false){
    const N=trail?1:Math.ceil(24*scale);
    for(let i=0;i<N;i++){
      if(parts.length>=count)parts.shift();
      const v=new T.Vector3(Math.random()-.5,Math.random()-.28,Math.random()-.5)
        .multiplyScalar((4+Math.random()*6)*scale).addScaledVector(n,scale*2);
      if(trail)v.multiplyScalar(.25);
      const life=trail?.13:.17+.34*Math.random();
      parts.push({p:p.clone(),v,r:trail?scale:(.035+.086*Math.random())*scale,time:life,life,
        c:i%6===2?shine:colors[f],trail});
    }
  }
  // A small reaction above the ears keeps the mood playful at a distance.
  const hearts=new Map(), paper=document.createElement('canvas');
  paper.width=paper.height=96;
  const brush=paper.getContext('2d');
  brush.beginPath();brush.moveTo(48,85);
  brush.bezierCurveTo(-35,33,28,-12,48,26);
  brush.bezierCurveTo(68,-12,131,33,48,85);
  brush.lineJoin='round';brush.strokeStyle='#703243';brush.lineWidth=11;brush.stroke();
  brush.strokeStyle='#fffae5';brush.lineWidth=7;brush.stroke();
  brush.fillStyle='#ff4169';brush.fill();
  brush.fillStyle='white';brush.beginPath();brush.ellipse(28,27,7,4,-.68,0,Math.PI*2);brush.fill();
  const icon=new T.CanvasTexture(paper);icon.colorSpace=T.SRGBColorSpace;
  function heart(a){
    if(!hearts.has(a)){
      const sprite=new T.Sprite(new T.SpriteMaterial({map:icon,depthWrite:false}));
      scene.add(sprite);hearts.set(a,{sprite,age:1});
    }
    const h=hearts.get(a);
    if(h.age>.44)h.age=0;
  }
  function tick(dt){
    for(const [a,h] of hearts){
      const age=h.age+=dt;
      h.sprite.visible=age<.81;
      if(!h.sprite.visible)continue;
      const scale=.46*Math.min(1,.32+age*7)*(1+.14*Math.sin(age*13));
      h.sprite.scale.setScalar(scale);h.sprite.material.opacity=Math.min(1,(.81-age)*3.5);
      h.sprite.position.copy(a.p);h.sprite.position.y+=(a.i===1?2.55:2.22)+age*.9;
    }
    let num=0;
    for(let i=parts.length-1;i>=0;i--){
      const b=parts[i];b.time-=dt;
      if(b.time<=0||b.p.y<-.15){parts[i]=parts.at(-1);parts.pop();continue}
      b.p.addScaledVector(b.v,dt);
      b.v.y-=dt*(b.trail?1:17);
      obj.position.copy(b.p);
      obj.quaternion.setFromUnitVectors(up,vec.copy(b.v).normalize());
      const r=b.r*Math.sqrt(b.time/b.life);
      obj.scale.set(r,r*(b.trail?1:1.75),r);obj.updateMatrix();
      drops.setMatrixAt(num,obj.matrix);drops.setColorAt(num++,b.c);
    }
    drops.count=num;
    if(num){drops.instanceMatrix.needsUpdate=true;drops.instanceColor.needsUpdate=true}
  }
  return {burst,tick,heart,reset(){
    parts.length=0;drops.count=0;
    for(const h of hearts.values()){h.sprite.visible=false;h.age=1}
  }};
}
window.Soundscape=Soundscape;window.makeEffects=makeEffects;
})();
