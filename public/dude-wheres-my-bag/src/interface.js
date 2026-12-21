(function(){
  'use strict';
  const PI=Math.PI, {min,max,abs,sin,cos}=Math;
  const yellow='#ffcb18',ice='#4fe9ff',white='#f8fbff',ink='#081421',dim='#a4bdcc',mint='#56ffc2';
  const palette=['#ffbc14','#fa5534','#efa05f','#1ae2c6','#b2d4ff'];
  const names=[['SUNCHASER','追日號'],['REDLINE','紅線快手'],['OLD MONEY','老派紳士'],['TRAILBLAZER','山野先鋒'],['JETSTREAM','銀翼噴射']];
  const classes=[['HARD SHELL','硬殼行李箱'],['SPORT DUFFEL','運動旅行袋'],['LEATHER TRUNK','復古皮箱'],['TRAVEL PACK','登山背包'],['ALUMINUM CASE','鋁合金行李箱']];
  const zones=[['CHECK-IN','報到櫃檯'],['X-RAY TUNNEL','安檢隧道'],['BARCODE ARCH','條碼閘門'],['SORTING HALL','行李分揀區'],['HANDLER PIT','裝卸區'],['APRON','停機坪']];
  const pad=n=>('0'+n).slice(-2);
  function clock(t){return pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));}
  function elapsed(t){return clock(t)+'.'+pad(Math.floor(t*100)%100);}
  const primary='Barlow',body='Space';
  function makeUI(canvas,art){
    const c=canvas.getContext('2d');
    let S,W,H,X,P,buttons,models,lang,hover,scale,clockT;
    const word=(en,zh)=>lang?zh:en;
    function gradient(x0,y0,x1,y1,colors){
      const g=c.createLinearGradient(x0,y0,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    }
    function rect(x,y,w,h,color,r=0,line=0){
      c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
      if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke();}else{c.fillStyle=color;c.fill();}
    }
    function poly(points,color,line=0){
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke();}else{c.closePath();c.fillStyle=color;c.fill();}
    }
    function ring(x,y,r,col,w=0,u=0,v=PI*2){
      c.beginPath();c.arc(x,y,r,u,v);if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}else{c.fillStyle=col;c.fill();}
    }
    function text(s,x,y,size,col=white,align='left',font=primary,width=2000,skew=0){
      c.save();c.translate(x,y);c.transform(1,0,-skew,1,0,0);
      c.font='800 '+size+'px '+font+', "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';c.textAlign=align;
      c.textBaseline='middle';c.fillStyle=col;c.fillText(String(s),0,0,width);c.restore();
    }
    function zip(x,y,w,h,color){
      for(let a=0;a<w;){
        const l=1+Math.floor(3.7*abs(sin(a*7.781)));
        rect(x+a,y,l,h,color);a+=l+1.7+2.4*abs(sin(a*.973));
      }
    }
    function plane(x,y,s,color,turn=0){
      c.save();c.translate(x,y);c.rotate(turn);c.scale(s/48,s/48);
      poly([[-22,-12],[-17,-12],[-10,-4],[-2,-4],[-11,-24],[-4,-24],[11,-4],[22,-3],[26,0],[22,3],[11,4],[-4,24],[-11,24],[-2,4],[-10,4],[-17,12],[-22,12],[-19,1]],color);c.restore();
    }
    function arrow(x,y,size,col,dir=1){
      c.save();c.translate(x,y);c.scale(dir*size/21,size/21);
      poly([[-6,-11],[-.2,-11],[8,0],[-.2,11],[-6,11],[2,0]],col);
      c.restore();
    }
    function btn(id,x,y,w,h,label){
      buttons.push({id,label,x:x*scale,y:y*scale,w:w*scale,h:h*scale});
    }
    function brand(){
      c.save();c.translate(P?33:49,51);c.transform(1,0,-.17,1,0,0);
      for(let i=0;i<3;i++)rect(i*6,-9+i*8,27-i*6,4.6,yellow);
      rect(29,-13,31,24,yellow,4);rect(38,-19,12,6,yellow,1,3);
      for(let x of [34,53]){rect(x,-12,2.7,23,ink);rect(x,11,5,3,yellow,1);}
      text('JOLLY AIR',73,-1,30,white,'left',body,173);c.restore();
    }
    function tool(id,x,y,label,s=56){
      const lit=hover===id;
      btn(id,x-s*.55,y-s*.57,s*1.1,s*1.14,label);
      c.save();c.translate(x,y);
      c.scale(s/56,s/56);
      rect(-27,-27,54,54,lit?'#1e394c':'rgba(6,17,31,.86)',12);
      rect(-27,-27,54,54,lit?yellow:'#ffffff48',12,1.5);
      c.strokeStyle=white;c.lineJoin='round';c.lineCap='round';
      switch(id){
        case 'mute':
          poly([[-14,-5],[-9,-5],[-1,-12],[-1,12],[-9,5],[-14,5]],white);
          if(S.muted){
            poly([[5,-5],[15,5]],white,3);poly([[5,5],[15,-5]],white,3);
          }else{ring(-2,0,10,white,3,-.86,.86);ring(-2,0,16,white,3,-.82,.82);}
          break;
        case 'lang':text(word('繁','EN'),0,0,word(24,23),white,'center',body);break;
        case 'full':
          for(let i=0;i<4;i++){poly([[-12,-5],[-12,-12],[-5,-12]],white,3);c.rotate(PI/2);}break;
        case 'back':poly([[2,-10],[-10,0],[2,10]],white,3.5);poly([[-10,0],[13,0]],white,3.5);break;
        case 'pause':rect(-9,-11,6.5,22,white,1.4);rect(2.5,-11,6.5,22,white,1.4);break;
        default:arrow(0,0,25,white,id==='prev'?-1:1);
      }
      c.restore();
    }
    function top(back=false){
      if(back)tool('back',P?61:73,55,word('Back','返回'),P?65:56);else brand();
      const gap=P?79:68,x=W-(P?62:72),s=P?65:56;
      let i=0;
      if(S.canFull)tool('full',x-gap*i++,55,word('Full screen','全螢幕'),s);
      tool('mute',x-gap*i++,55,S.muted?word('Enable sound','開啟音效'):word('Mute','靜音'),s);
      tool('lang',x-gap*i,55,word('繁體中文','English'),s);
    }
    function action(id,x,y,w,h,label,main=true,icon='arrows'){
      btn(id,x,y,w,h,label);
      const on=hover===id;
      c.save();c.translate(x+h*.112,y+(on?-2:0));c.transform(1,0,-.184,1,0,0);w-=h*.184;
      if(main)rect(0,5,w,h,'#ab5d04',9);
      const col=main?ink:white;
      rect(0,0,w,h,main?gradient(0,0,0,h,on?['#fff69d','#ffca15']:['#ffe541','#ffb707']):on?'#214157':'#0a192be8',8);
      rect(.5,.5,w-1,h-1,main?'#fff8a5b0':on?ice:'#9cb9daa3',8,1.65);
      const arrowed=icon==='arrows';
      if(arrowed){
        for(let i=0;i<3;i++)arrow(w-h*(.92-i*.225),h*.5,h*.4,[main?'#c4820c':dim,main?'#594317':ice,col][i]);
      }else if(icon==='help'){
        ring(h*.6,h/2,h*.22,col,2.5);
        text('?',h*.6,h*.52,h*.37,col,'center',body);
      }
      const shift=arrowed?-h*.34:icon==='help'?h*.24:0;
      text(label,w/2+shift,h*.491,h*(main?.51:.48),col,'center',primary,w-(icon==='none'?.55:1.6)*h);
      c.restore();
    }
    function logo(x,y,sz){
      c.save();c.translate(x,y);c.scale(sz,sz);c.rotate(-.073);c.transform(1,0,-.142,1,0,0);
      c.lineJoin='round';
      c.save();c.setLineDash([9,8]);c.beginPath();c.moveTo(350,92);
      c.bezierCurveTo(418,93,438,15,399,33);c.bezierCurveTo(366,53,417,116,501,33);
      c.strokeStyle='#9bedff';c.lineWidth=4;c.stroke();c.restore();
      plane(527,12,72,yellow,-.51);
      const line=(s,x,y,w,h,yellowLine)=>{
        c.save();c.translate(x,y);c.font='800 180px '+primary+', sans-serif';
        const metrics=c.measureText(s),up=metrics.actualBoundingBoxAscent||126,down=metrics.actualBoundingBoxDescent||1;
        c.scale(w/metrics.width,h/(up+down));c.translate(0,up);
        c.textBaseline='alphabetic';c.textAlign='left';
        c.strokeStyle='#061321';c.lineWidth=15;c.strokeText(s,1,10);
        c.strokeText(s,0,0);c.fillStyle=yellowLine?'#a03d00':'#536986';c.fillText(s,0,8);
        c.strokeStyle=yellowLine?'#ffda24':'#c5ddf4';c.lineWidth=2;c.strokeText(s,0,0);
        c.fillStyle=gradient(0,-up,0,down,yellowLine?['#fff343','#ffd414','#ff9b00']:['#ffffff','#faffff','#c4deef']);
        c.fillText(s,0,0);c.restore();
      };
      line('DUDE,',2,0,350,124,false);line("WHERE'S",2,113,527,110,false);
      line('MY BAG?',0,238,565,141,true);
      c.restore();
    }
    function poster(){
      const ratio=art.width/art.height;
      rect(0,0,W,H,'#03101e');
      if(P){
        const ah=min(H*.668,W*1.42),ay=H*.239;
        const aw=ah*ratio;
        c.drawImage(art,W*.54-aw*.70,ay,aw,ah);
        rect(0,ay-1,W,ah*.32,gradient(0,ay,0,ay+ah*.32,['#03101e','#03101e00']));
        rect(0,ay+ah*.67,W,ah*.33+2,gradient(0,ay+ah*.67,0,ay+ah,['#03101e00','#03101e']));
      }else{
        const aw=max(W,H*ratio),ah=aw/ratio,ax=(W-aw)*.68;
        c.drawImage(art,ax,(H-ah)*.3,aw,ah);
        rect(0,0,W*.57,H,gradient(0,0,W*.57,0,['#03101e79','#03101e53','#03101e00']));
      }
    }
    function start(){
      poster();top();
      if(!P){
        const k=min(W*.39/565,1.08);
        const x=W*.065,y=min(H*.44-k*189+12,H-196-k*409);
        logo(x+18*k,y,k);
        const w=min(371,W*.35),b=y+409*k;
        action('choose',x,b,w,76,word('START RACE','開始比賽'));
        action('help',x,b+98,w*.758,56,word('HOW TO PLAY','遊戲說明'),false,'help');
      }else{
        const k=min(.94,H*.221/377);
        logo(X-265*k,136,k);
        action('choose',X-230,H-252,460,95,word('START RACE','開始比賽'));
        action('help',X-175,H-129,350,72,word('HOW TO PLAY','遊戲說明'),false,'help');
      }
    }
    function model(id,x,y,size,angle,thumb=false){
      models.push([id,x*scale,y*scale,size*scale,clockT,angle,thumb]);
    }
    function selection(){
      top(true);
      const id=S.id,col=palette[id],hero=names[id][lang];
      const center=P?X:W*.343;
      
      const stageY=P?H*.34:H*.5-46;
      const size=P?min(557,H*.368):min(W*.47,554);
      const labelX=P?X:126;
      text(word('CHOOSE YOUR BAG','選擇你的行李'),labelX,P?139:53,P?49:34,white,P?'center':'left',primary,P?W*.86:W*.39,.12);
      if(!P){
        text('JA 812    /    TPE',54,119,18,dim,'left',body);
        rect(53,142,min(W*.21,320),2,'#ffffff29');
      }
      model(id,center,stageY,size,-.45+(S.calm?0:.175*sin(clockT*1.48))+S.turn);
      const actionX=P?X:W*.757;
      const aw=P?min(540,W*.84):min(395,W*.36);
      const ax=actionX-aw/2;
      const ay=P?H*.51:H*.5-232;
      const heading=P?min(69,H*.052):82;
      const tx=P?X:ax;
      text(classes[id][lang]+'    /    0'+(id+1),tx,ay,P?24:21,col,P?'center':'left',body,aw);
      text(hero,tx,ay+heading*.84,heading,white,P?'center':'left',primary,aw,.115);
      const statY=P?ay+heading*1.85:ay+154;
      const gap=P?min(43,H*.036):49;
      const scores=[[8,7,8],[10,9,5],[6,6,10],[7,10,7],[9,7,9]][id];
      for(let i=0;i<3;i++){
        const y=statY+i*gap,labels=[['SPEED','速度'],['HANDLING','操控'],['DURABILITY','耐撞']];
        text(labels[i][lang],ax,y,23,white,'left',body,aw*.34);
        const dw=aw*.6/10;
        for(let k=0;k<10;k++){
          c.save();c.translate(ax+aw*.407+dw*k,y-7);c.transform(1,0,-.2,1,0,0);
          rect(0,0,dw-3,14,k<scores[i]?col:'#334458',2);c.restore();
        }
      }
      const bw=P?min(W*.17,H*.127):min(W*.12,151),gapX=P?10:18;
      const base=P?H-129-bw*.44:H*.5+279;
      const ax2=P?X:W*.5;
      if(P&&base-bw*.5-(statY+gap*2)>95){
        const desc=[
          ['Balanced for a first run.','均衡好上手，適合初次挑戰。'],
          ['Fastest on the belt. Pack light.','極速最快，小心別撞上紙箱。'],
          ['Built to take a beating.','結實耐撞，適合一路硬闖。'],
          ['Quickest through the gaps.','靈活穿梭，見縫就鑽。'],
          ['High speed. Reinforced corners.','速度出眾，護角加強防撞。']
        ][id][lang];
        text(desc,X,(statY+gap*2+base-bw*.42)/2,25,dim,'center',body,540);
      }
      const btnY=P?H-112:H*.5+77;
      action('race',ax,btnY,aw,P?82:76,word('RACE NOW','出發'));
      for(let i=0;i<5;i++){
        const cx=ax2+(i-2)*(bw+gapX),on=i===id;
        btn('bag'+i,cx-bw/2,base-bw*.42,bw,bw*.84,names[i][lang]);
        rect(cx-bw/2,base-bw*.42,bw,bw*.84,on?yellow:hover==='bag'+i?ice:'#91b2c75c',10,on?4:2);
        model(i,cx,base,bw*.833,-.435,true);
        if(on){
          rect(cx+bw*.31,base-bw*.426,bw*.20,bw*.18,yellow,4);
          poly([[cx+bw*.36,base-bw*.34],[cx+bw*.4,base-bw*.30],[cx+bw*.46,base-bw*.37]],ink,3);
        }
      }
      const step=min((W-76)/2,(bw+gapX)*2.5+42);
      if(!P){
        tool('prev',ax2-step,base,word('Previous bag','上一件行李'));
        tool('next',ax2+step,base,word('Next bag','下一件行李'));
        text(S.touch?word('DRAG TO ROTATE     /     TAP A BAG TO SELECT','拖曳旋轉    /    點選行李'):word('←  →   SELECT     /     ENTER   TO RACE','左右鍵選擇行李     /     按 ENTER 出發'),X,H*.5+378,17,dim,'center',body);
      }else{
        tool('prev',73,stageY,word('Previous bag','上一件行李'),65);
        tool('next',W-73,stageY,word('Next bag','下一件行李'),65);
      }
    }
    function backdrop(bg){
      const id=S.id,ctx=bg.getContext('2d'),r=bg.width/W;
      ctx.setTransform(r,0,0,r,0,0);
      const g=ctx.createRadialGradient(P?X:W*.319,H*.405,5,P?X:W*.319,H*.387,H*.81);
      g.addColorStop(0,'#436078');g.addColorStop(.4,'#162c41');g.addColorStop(1,'#04101d');
      ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.save();ctx.transform(1,0,-.33,1,0,0);
      for(let i=0;i<W+H*.4;i+=22){ctx.fillStyle=i%132?'#ffffff04':'#acdcff0b';ctx.fillRect(i,0,2,H);}
      ctx.restore();
      const x=P?X:W*.343,y=P?H*.34:H*.5-46,size=P?min(557,H*.368):min(W*.47,554);
      ctx.fillStyle='#030e1c55';ctx.beginPath();ctx.ellipse(x,y+size*.335,size*.418,size*.074,0,0,PI*2);ctx.fill();
      ctx.strokeStyle=palette[id]+'87';ctx.lineWidth=2;ctx.stroke();
      ctx.strokeStyle=palette[id]+'4a';ctx.beginPath();ctx.ellipse(x,y+size*.335,size*.371,size*.06,0,0,PI*2);ctx.stroke();
      const bw=P?min(W*.17,H*.127):min(W*.12,151),gapX=P?10:18;
      const base=P?H-129-bw*.44:H*.5+279;
      for(let i=0;i<5;i++){
        const cx=X+(i-2)*(bw+gapX);
        ctx.fillStyle=i===id?'#acbbc047':'#bde5ff14';
        ctx.beginPath();ctx.roundRect(cx-bw/2,base-bw*.42,bw,bw*.84,10);ctx.fill();
      }
    }
    function help(){
      rect(0,0,W,H,'#071727');top(true);
      const wide=min(W-100,940),x=X-wide/2,v=H*.50-300;
      text(word('HOW TO PLAY','遊戲說明'),x,v+4,57,yellow,'left',primary,wide,.1);
      text(word('Beat seven bags to Gate B12. More intact means more points.','在 B12 登機門關閉前搶先上機。行李越完好，得分越高。'),x,v+66,25,white,'left',body,wide);
      const lines=[
        ['← →   /   A D','← →   /   A D','Steer. The belt moves you forward.','左右操控。輸送帶會自動帶你前進。'],
        ['↑   /   W','↑   /   W','Pop over boxes and pushers.','跳過紙箱和機械推桿。'],
        ['SPACE','空白鍵','Hold to boost. Release to recharge.','按住加速，放開後充能。'],
        ['↓   /   S','↓   /   S','Brake to avoid a hit.','減速，避開碰撞。'],
        ['ESC   /   P','ESC   /   P','Pause or resume the race.','暫停或繼續比賽。']
      ];
      lines.forEach(([a,b,m,n],i)=>{
        const y=v+124+i*53;
        rect(x,y+24,wide,1,'#23425d');
        const keys=S.touch?[['←   →','左右鍵'],['JUMP','跳躍'],['BOOST','加速'],['BRAKE','煞車'],['II','暫停']][i][lang]:word(a,b);
        text(keys,x,y,26,ice,'left',body,wide*.27);
        text(word(m,n),x+wide*.33,y,25,white,'left',body,wide*.67);
      });
      for(let i=0;i<3;i++){
        const y=v+410,dx=x+wide*(i/3)+14,color=[ice,'#ff912e',mint][i];
        if(i===2){rect(dx-14,y-4,28,8,color);rect(dx-4,y-14,8,28,color);}
        else{arrow(dx-7,y,23,color);arrow(dx+6,y,23,color);}
        text([['Boost pad','加速帶'],['Jump ramp','跳台'],['Repair +15','修復 +15']][i][lang],dx+29,y,24,white,'left',body,wide*.245);
      }
      text(word('Follow a rival closely to recharge boost faster.','緊跟對手可以更快補充加速能量。'),X,v+470,22,dim,'center',body,wide);
      action('choose',X-174,v+523,348,69,word('CHOOSE BAG','選擇行李'));
    }
    function gauge(x,y,k,p){
      c.save();c.translate(x,y);c.scale(k,k);
      const start=PI*.78,end=PI*2.22;
      const speed=Math.round(p.speed*3.6);
      const f=p.fuel,active=p.onBoost||p.surge>0;
      ring(0,0,104,'#04101de6',0);
      ring(0,0,106,'#c9e3ff46',2);
      ring(0,0,99,'#253b55',9,start,end);
      if(f>.01)ring(0,0,99,p.tired?'#ff7252':ice,9,start,start+(end-start)*f);
      for(let i=0;i<=40;i++){
        const a=start+(end-start)*i/40;
        const l=i%5?83:76;
        poly([[cos(a)*l,sin(a)*l],[cos(a)*89,sin(a)*89]],i>32?'#ff6f4e':i<=speed*.43?white:'#587089',i%5?1.6:3.5);
      }
      text(String(speed),-2,-6,84,active?ice:white,'center',primary,134,.12);
      text('KM/H',0,39,19,white,'center',body,109,.12);
      text(p.draft?word('DRAFT','跟車'):word('BOOST','加速'),0,78,22,p.draft?mint:ice,'center',body,113,.12);
      c.restore();
    }
    function touchControls(){
      const z=P?1.11:1.02;
      function touch(id,x,y,icon,r=52){
        const on=S.held[id],accent=id==='boost'?ice:yellow;
        btn(id,x-r,y-r,r*2,r*2,icon);
        ring(x,y,r,on?accent:'#031427b8');
        ring(x,y,r-2,on?white:'#d0edff9e',3);
        const col=on?ink:accent;
        if(id==='left'||id==='right')arrow(x,y,r*.83,on?ink:white,id==='left'?-1:1);
        else text(icon,x,y,r*.57,id==='brake'&&!on?white:col,'center',primary,r*1.6,.065);
      }
      const y=H-88*z;
      touch('left',83*z,y,word('Left','向左'),55*z);
      touch('right',211*z,y,word('Right','向右'),55*z);
      touch('boost',W-90*z,y,word('BOOST','加速'),61*z);
      touch('jump',W-219*z,y,word('JUMP','跳躍'),53*z);
      touch('brake',W-95*z,y-120*z,word('BRAKE','煞車'),44*z);
    }
    function racing(){
      const {race:r,count,mode,touch}=S,p=r.me;
      const gradientHeight=P?267:171;
      rect(0,0,W,gradientHeight,gradient(0,0,0,gradientHeight,['#031021bf','#06142700']));
      rect(0,H-184,W,184,gradient(0,H,0,H-184,['#03102173','#03102100']));
      if((p.onBoost||p.surge>0)&&!S.calm){
        for(let i=0;i<44;i++){
          const a=i*332.646+.736,q=sin(i*3.66-clockT*8)*.07;const dx=W*cos(a),dy=H*sin(a);
          poly([[X+dx*(.475+q),H*.4+dy*(.47+q)],[X+dx*.76,H*.4+dy*.77]],i%3?'#bcfcff69':'#4fd9ff6d',i%4+1);
        }
      }
      if(p.bump>0&&!S.calm){
        c.globalAlpha=p.bump;
        for(let i=0;i<2;i++){
          const a=i*W,b=a+(i?-W:W)*.22;
          rect(a,0,b-a,H,gradient(a,0,b,0,['#ff2800','#ff450000']));
        }
        c.globalAlpha=1;
      }
      const x=P?20:34,y=P?27:32,place=r.place;
      c.save();c.translate(x,y);c.rotate(-.051);
      rect(0,0,193,93,'#02090d6b',9);rect(0,0,193,88,'#fff9e9',9);
      rect(0,0,193,10,'#f25134',5);
      text(place,15,46,84,ink,'left',primary,50,.06);text((['','ST','ND','RD'][place]||'TH'),64,33,26,ink);
      text('/ 8',78,58,32,ink,'left',body);
      rect(134,17,1,62,'#aca791');
      zip(147,21,35,54,ink);c.restore();
      const end=W-(P?121:114);
      const left=end-(P?186:191),time=max(0,course.limit-r.time),hurry=time<11;
      rect(left,y-6,end-left,93,'#06111deb',9);
      rect(left,y-6,end-left,93,'#ffffff53',9,1.8);
      text(word('FINAL CALL','最後登機'),(left+end)/2,y+17,18,hurry?'#ff6a42':yellow,'center',body);
      text(clock(Math.ceil(time)),(left+end)/2,y+52,52,hurry?'#ff6a42':white,'center',body);
      tool('pause',W-(P?65:67),y+39,word('Pause','暫停'),P?79:66);
      const barL=P?47:x+247,barR=P?W-64:min(left-34,barL+372),barY=P?165:69;
      const width=barR-barL;
      rect(barL-39,barY-32,width+73,65,'#051323d9',12);rect(barL-11,barY-2,width,4,'#77869a');
      const progress=clamp(p.s/course.finish,0,1);
      rect(barL-11,barY-2,width*progress,4,yellow);
      for(const s of course.zones.slice(0,6)){
        const x=barL-10+width*s/course.finish;
        ring(x,barY,7,s<=p.s?yellow:'#14263b');ring(x,barY,7,white,2.5);
      }
      plane(barR+6,barY,34,white);
      const healthY=touch?(P?H-253:H-250):H-84;
      const healthX=36,healthWidth=P?279:min(W*.26,311);
      const color=p.integrity>60?mint:p.integrity>28?yellow:'#ff5633';
      rect(healthX-14,healthY-32,healthWidth+29,83,'#041120d9',9);
      text(word('INTACTNESS','完好度'),healthX,healthY-4,24,white,'left',body,healthWidth*.64);
      text(p.integrity+'%',healthX+healthWidth,healthY-5,34,color,'right',primary,healthWidth*.34,.1);
      rect(healthX,healthY+19,healthWidth,16,'#33445b',3);
      rect(healthX,healthY+19,healthWidth*p.integrity/100,16,color,3);
      for(let i=1;i<20;i++)rect(healthX+i*healthWidth/20-1.4,healthY+19,2.8,16,ink);
      if(touch){
        const gx=P?W-130:W-99,gy=P?H-407:H-349;
        gauge(gx,gy,.73,p);touchControls();
      }else gauge(W-154,H-140,1.13,p);
      if(!touch&&r.time<8&&mode!=='rollout'){
        rect(X-226,H-57,452,40,'#02101aca',9);
        text(word('← →   STEER       ↑   JUMP       SPACE   BOOST','← →   操控        ↑   跳躍       空白鍵   加速'),X,H-37,18,white,'center',body,432);
      }
      if(S.mode==='countdown'||r.time<.72){
        const n=count>0?Math.ceil(count):word('GO!','出發!');
        const cy=H*.32;
        c.save();c.translate(X,cy);
        const k=S.calm?1:1+Math.pow(abs(count%1),3)*.11;
        c.scale(k,k);c.shadowColor='#000912bd';c.shadowBlur=14*scale;
        text(n,4,8,155,ink,'center',primary,340,.14);
        text(n,0,0,155,yellow,'center',primary,340,.14);
        c.restore();
      }else if(S.note&&S.note.until>r.time){
        const t=S.note,msg=t.value;
        const y=P?H*.234:143;
        c.save();c.globalAlpha=min(1,(t.until-r.time)*4);
        const color=t.color||yellow;
        rect(X-159,y-22,318,45,'#031326de',6);
        text(msg,X,y,30,color,'center',primary,300,.08);c.restore();
      }
    }
    function paused(){
      rect(0,0,W,H,'#020b19b8');
      const w=526,x=X-w/2,y=H/2-284;
      rect(x,y,w,568,'#071625fa',17);rect(x,y,w,568,'#bbd9e648',17,2);
      text(word('RACE PAUSED','比賽暫停'),X,y+65,60,white,'center',primary,w-60,.1);
      text('JA 812   /   '+zones[S.race.zone][lang],X,y+126,22,ice,'center',body,w-60);
      action('resume',X-183,y+175,366,75,word('RESUME','繼續'));
      action('restart',X-183,y+272,366,60,word('RESTART','重新開始'),false,'none');
      action('choose',X-183,y+350,366,60,word('CHANGE BAG','更換行李'),false,'none');
      action('home',X-183,y+428,366,60,word('MAIN MENU','主選單'),false,'none');
      top(true);
    }
    function results(){
      const r=S.race.result,won=r.outcome==='boarded',first=r.place===1&&won;
      rect(0,0,W,H,'#020b19b8');top(true);
      const x=X-307,y=H*.5-295;
      rect(x+4,y+10,614,467,'#020c1799',13);
      rect(x,y,614,467,'#fbf6e9',13);
      rect(x,y,614,70,won?yellow:'#fa6239',13);
      rect(x,y+51,614,19,won?yellow:'#fa6239');
      plane(x+48,y+37,33,ink);
      text('JA 812   /   TPE',x+88,y+36,24,ink,'left',body);
      text('GATE   B12',x+579,y+36,28,ink,'right',body);
      const status=first?word('FIRST ON BOARD!','第一名登機！'):won?word('ON BOARD!','順利登機！'):r.outcome==='broken'?word('BAG WRECKED','行李損壞'):word('GATE CLOSED','登機門已關閉');
      text(status,X,y+134,72,ink,'center',primary,555,.11);
      const stats=[[word('PLACE','名次'),r.place+' / 8'],[word('TIME','用時'),elapsed(r.time)],[word('INTACT','完好度'),r.integrity+'%']];
      stats.forEach(([name,value],i)=>{
        const cx=X+(i-1)*188;
        text(name,cx,y+215,21,'#546576','center',body);
        text(value,cx,y+260,43,ink,'center',primary,172);
      });
      for(let i=0;i<36;i++)rect(x+12+16.5*i,y+314,9,2,'#a8a294');
      text(word('SCORE','得分'),x+36,y+351,20,'#61717c','left',body);
      text(r.score.toLocaleString('en-US'),x+36,y+400,61,ink,'left',primary,212,.07);
      text((S.newBest?word('NEW BEST','新紀錄'):word('BEST','最佳'))+'   '+S.best.toLocaleString('en-US'),x+578,y+355,23,ink,'right',body,279);
      zip(x+343,y+385,234,42,ink);
      action('choose',x,y+505,270,70,word('CHANGE BAG','更換行李'),false,'none');
      action('restart',X-14,y+504,325,72,word('RACE AGAIN','再比一場'));
    }
    const clamp=(n,a,b)=>min(max(n,a),b);
    function render(state,w,h){
      S=state;buttons=[];models=[];lang=+S.zh;hover=S.hover;clockT=S.t;P=w/h<.807;
      scale=P?w/720:min(w/1040,h/810);
      W=w/scale;H=h/scale;X=W/2;
      const dpi=canvas.width/W;c.setTransform(dpi,0,0,dpi,0,0);c.clearRect(0,0,W,H);
      c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';
      switch(S.mode){
        case 'start':start();break;
        case 'help':help();break;
        case 'choose':selection();break;
        case 'pause':paused();break;
        case 'results':results();break;
        case 'loading':
          rect(0,0,W,H,'#061528');plane(X,H*.5-52,69,yellow,-.22);
          text(word('LOADING FLIGHT JA 812','準備航班 JA 812'),X,H*.5+44,42,white,'center',primary,555,.075);break;
        default:racing();
      }
      return {buttons,models};
    }
    return {render,backdrop};
  }
  Object.assign(window,{makeUI,bagNames:names,zoneNames:zones});
})();
