'use strict';
function guide(){
 modalBox(1328,828,tr('MOVE LIST','出招表'));
 const key=G.touch?'S':G.gamepad?'Y':G.mode===1?'H':'L';
 const heavy=G.touch?'H':G.gamepad?'B':G.mode===1?'G':'K';
 for(let s=0;s<2;s++){
   const i=G.ids[s],x=182+633*s,m=G.mode===1&&s&&!G.touch&&!G.gamepad?'L':key,h=G.mode===1&&s&&!G.touch&&!G.gamepad?'K':heavy;
   const guide=techniques[i], commands=[m,'→ + '+m,'↓ + '+m,h+' + '+m,'← + '+m];
   rect(x,150,600,87,deep[s]+'52',col[s],2,6);
   portrait(i,x+6,156,75,75,!!s);
   text(player(s)+'    '+nameOf(i,true),x+105,195,33,col[s],'left',475,.075,4,ink);
   const order=guide.length===5?[0,1,2,4,3]:[0,1,2,3];
   order.forEach((k,j)=>{
     const y=252+j*81,superMove=k===3;
     fill(x,y,600,76,superMove?'#593319b8':j%2?'#142b47':'#1a3655');
     rect(x+9,y+10,107,56,superMove?'#7b2022':ink,superMove?gold:col[s],1.5,6);
     text(commands[k],x+63,y+38,27,superMove?gold:'white','center',95);
     text((superMove?'MAX   ':'')+moveTitle(i,k),x+135,y+21,25,superMove?gold:'#fff','left',449,.035);
     text(guide[k][G.zh?3:2],x+135,y+54,22,'#dbe9fa','left',448);
   });
 }
 text(tr('→ Toward your rival     ← Away     ↓ Crouch     •     Hold a direction as you press Special.','→ 靠近對手　 ← 遠離對手　 ↓ 蹲下　 •　按住方向，再按必殺技。'),800,682,26,'white','center',1210);
 text(G.touch?tr('Tap MAX for a super when your three meter segments light up.','三格能量全滿時，點選 MAX 使出超必殺技。'):G.mode===2?tr('Practice always has full meter. Press Heavy + Special together for a super.','練習模式氣量全滿，同時按重擊與必殺技使出超必殺技。'):tr('At MAX, press Special without a direction or press Heavy + Special together to use a super.','集滿三格氣後，放開方向按必殺技，或同時按重擊與必殺技，就能使出超必殺技。'),800,720,25,gold,'center',1200);
 button('switchhelp',tr('CONTROLS','操作說明'),361,762,420,64,()=>openMenu('help'));
 button('back',tr('BACK','返回'),825,762,410,64,back,true);
}
