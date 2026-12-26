(function(){
'use strict';
const T=THREE,{sin,cos,PI,max,min,abs}=Math,{clamp,mix,ease,curve,wave,ground,meetings,ZONE}=Surf;
window.createWorld=function(renderer,tex) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,16/9,.07,230);
  const sky=createSky(scene,tex),fx=createFX(scene);
  const seb=createSeb(),duck=createBird('duck'),greylag=createBird('goose'),flock=createFlock();
  const visitors=['chough','vulture','eagle'].map(name=>createBird(name));
  for(const b of [seb,duck,greylag,flock,...visitors])scene.add(b.root);
  const fence=createFence();scene.add(fence);
  const sun=new T.DirectionalLight(0xffe3b0,2.3),fill=new T.DirectionalLight(0xe4f1ff,.7);
  sun.position.set(6,10,-3);fill.position.set(0,3,5);
  scene.add(sun,fill,new T.HemisphereLight(0xfff8ef,0xc3b4b2,2));
  const v=new T.Vector3();
  function place(camX,camY,camZ,targetX,targetY,targetZ,fov=46,roll=0){
    camera.position.set(camX,camY,camZ);camera.fov=fov;
    camera.lookAt(targetX,targetY,targetZ);camera.rotateZ(roll);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function screen(obj,y=0) {
    v.copy(obj.position);v.y+=y;v.project(camera);
    return {x:(v.x+1)*640,y:(1-v.y)*360};
  }
  // The HUD speech anchor follows the actual winged visitor through its bank.
  function render(s){
    const {state,age:a,clock:t,f,reduced}=s;
    const {x,d,air,glow,puff,tuck,save}=f;
    const launch=state==='launch',end=state==='landing',thermal=state==='thermal';
    const still=state==='ridge'||end;
    const hp=seb.root.position;
    const reducedScale=reduced?0:1;
    const p=clamp(a/7),burst=launch?ease((a-2.14)/1.03):0;
    const story=still||(launch&&a<2.76);
    let guide=null;
    fence.visible=story&&!end;
    duck.root.visible=story&&!end;
    greylag.root.visible=end;
    flock.root.visible=!still;
    for(const b of visitors)b.root.visible=false;
    seb.root.scale.setScalar(1);
    if(story) {
      const depart=launch?ease(a/2.4):0;
      const stroll=launch?clamp((a-.12)/2.48):0;
      const lift=launch?ease((a-2.23)/.5):0;
      const lookAround=.041*sin(t*1.27)*reducedScale;
      const arrival=end?ease(a/1.35):1;
      const side=end?-1:1;
      hp.set((1.22-.8*depart)*side,(1-arrival)*3+lift*.46,-3.58*stroll*stroll);
      seb.root.rotation.set(-lift*.66,side*(PI-.98+lookAround)*(1-ease(a/.8)*Number(launch)),.04*sin(t*2.6)*stroll);
      seb.pose({time:t,walk:launch?ease(a/.27):0,look:launch?.28:end?.35:.12,
        talk:state==='ridge'&&s.line===2&&a<1.16?1:0,glide:lift,sunset:end?1:0});
      const peer=end?greylag:duck;
      peer.root.position.set(-1.37*side,0,-.12);
      peer.root.rotation.y=PI+side*.92;
      peer.pose({time:t,talk:(end?a>1.3&&a<4.2:state==='ridge'&&s.line!==2&&a<3.65)?1:0,
        point:end?-ease((a-1.73)/.71):s.line===1?-.82:0});
      if(end){peer.root.position.x=-1.45;peer.root.rotation.y=PI+.91;
        hp.x=1.39;seb.root.rotation.y=PI-.96+lookAround}
      fence.position.set(.36,0,-3.1);
      const dolly=launch?depart:0;
      place(mix(0,1.26,dolly),mix(1.56,2.5,dolly),mix(5.98,2.6,dolly),mix(0,.51,dolly),mix(.92,1.31,dolly),hp.z,43+dolly*4);
      sky(f,t,{field:1-burst,fold:true,end,pan:dolly*.045+.005*lookAround,pitch:0,zoom:.95-dolly*.077});
      if(launch){
        flock.pose({time:t});flock.root.rotation.set(.25,-.11,0);
        flock.root.position.set(8-4*depart,10-4.5*depart,-14-25*stroll);
        flock.root.scale.setScalar(.68);
      }
      fx.update(f,t,seb.root,'ridge',reduced);
      fx.contact(0,hp.x,.01,hp.z,2.37,.9*arrival*(1-lift));
      fx.contact(1,peer.root.position.x,.02,-.12,2.54,.87);
    }else{
      const u=launch?ease((a-2.76)/2.06):1;
      const angle=thermal?p*2*PI:0, settle=thermal?ease(a/1.18):0;
      const orbit=thermal?sin(PI*p)*reducedScale:0;
      const rise=thermal?ease(p)*6.6:0;
      const height=launch?(1-u)*7.7:thermal?rise+air*(1-settle):air;
      const base=ground(d,x),xx=curve(d)+x,dd=curve(d+12)-curve(d);
      const lean=f.turn*(1-settle), following=f.follow*(1-settle);
      const sailing=save?sin(PI*save/1.9)*(1-settle):0;
      // Keep the neutral pose square to the route. Seb leads with his head,
      // then banks his wings as the chase camera eases to the outside view.
      const bend=dd/1.35*(1-settle)*ease(d/149);
      const id=f.guide, delta=id<0?0:d-meetings[id];
      const greet=id<0||thermal?0:ease(delta/47)*(1-ease((delta-134)/55));
      const steer=.53*lean+.245*bend*(1-.56*abs(lean));
      // On long coasts, look into the next bend and track the approaching ribbon.
      const trail=Surf.lane(d+18)-Surf.lane(d);
      const peek=(.53*bend+.37*trail+.084*sin(t*1.51))*(1-.71*abs(lean));
      const watch=clamp(.62*lean+peek*reducedScale,-.91,.91);
      const look=mix(watch,.98-.31*lean-.14*bend,greet)*(1-.38*tuck);
      const shoulder=clamp(following+.43*bend,-1,1);
      const swing=mix(shoulder,.96+.2*following,greet)*reducedScale;
      const takeoff=thermal?1:launch?ease((a-3.9)/.9):puff;
      hp.set(xx+sin(angle)*2*orbit,base+height+.1+.048*sin(t*5.3),0);
      seb.root.rotation.set(launch?(1-u)*-.78:thermal?.18:clamp((wave(d+2)-wave(d-2))*.21,-.17,.17)*(1-air*.13),
        -steer-.17*greet-orbit*cos(angle)*.47,-lean*.245+orbit*.52*sin(angle+.78)+(launch?sin(PI*u)*.96:0));
      const wing=launch?1:clamp(1-tuck*.18);
      seb.pose({time:t,glide:wing,hideFeet:true,tuck:thermal?0:tuck,puff:takeoff,glow:thermal?1:glow,bank:lean,
        parachute:sailing,fall:launch?1-u:0,sunset:ease((d-2*ZONE+145)/290),look:look+.34*orbit*sin(angle)});
      const bankRoom=following*following*reducedScale;
      const pull=(height*.29+.67*bankRoom)*reducedScale+(f.boost>0?.28*ease(f.boost):0);
      const skyY=height*(.76+.24*settle);
      const y=base*.82+skyY;
      const z=6.52+pull;
      const xOffset=1.56*swing-.103*x;
      const seaCam=xx+xOffset+orbit*4.2*sin(angle);
      place(seaCam,y+3.41,z,xx+.46*swing+.34*greet+.088*dd-.095*x,
        y+2.07-.18*bankRoom+.055*air*(1-settle),0,
        42.4+min(5,pull*2.1)+reducedScale*(f.speed-18)*.38,(-following*.029+orbit*.115*sin(angle))*reducedScale);
      sky(f,t,{field:launch?1-burst:0,thermal:rise*.14,pan:clamp(.012*dd+.003*x-.024*swing+.032*orbit*sin(angle),-.057,.057),
        pitch:-.024+.008*height+.005*base,zoom:.86-.006*height,fold:false});
      flock.pose({time:t});
      // Distant birds migrate independently of the near track.
      v.set(.03+.14*sin(t*.14),.735+.042*cos(t*.154),.5).unproject(camera);
      v.sub(camera.position).normalize().multiplyScalar(84).add(camera.position);
      flock.root.position.copy(v);flock.root.scale.setScalar(.87+.038*sin(t*.78));
      flock.root.rotation.set(.48,-.12*sin(t*.11),.041*sin(t*.83));
      if(id>=0&&!thermal){
        const bird=visitors[id],u=d-meetings[id],pass=ease(u/43),exit=ease((u-144)/53);
        const yoff=id===2?(1-pass)*7.7:1.25*(1-pass);

        bird.root.visible=true;
        const bx=.525+(1-pass)*(id===2?-.4:.88)+.9*exit;
        v.set(bx,.256+.038*cos(t*2)+exit*.41,.4).unproject(camera);
        v.sub(camera.position).normalize().multiplyScalar(10+(1-pass)*4+exit*3).add(camera.position);
        bird.root.position.copy(v);bird.root.position.y+=yoff;
        bird.root.rotation.set(.095*sin(u*.067),PI-.81+.47*exit,-.018+.21*cos(u*.057));
        bird.root.scale.setScalar((id===0?.73:1.08)*(id===2?1+.46*(1-pass):1));
        bird.pose({time:t,bank:sin(u*.07),talk:pass>.68&&exit===0?1:0,flap:.22+.67*(1-pass+exit)});
        if(u>33&&u<150)guide={...screen(bird.root,.56),id,u};
      }
      fx.update(f,t,seb.root,state,reduced,p);
    }
    renderer.render(scene,camera);
    return {guide,seb:screen(seb.root,1.1)};
  }
  return {render};
};
})();
