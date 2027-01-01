// Hand-lettered title. Each path is the centerline of one rounded letter.
const glyphs={
J:[40,'M4 5H36V42C36 66 5 64 4 44'],U:[43,'M4 4V39C4 66 40 66 40 39V4'],
S:[40,'M36 9C13 -6 -9 17 13 27L28 33C51 43 32 69 3 54'],T:[42,'M2 5H41M22 6V58'],
O:[46,'M23 3C-4 3 -4 59 23 59S50 3 23 3Z'],N:[44,'M4 58V4L40 58V4'],
E:[37,'M34 4H4V58H35M5 30H29'],M:[53,'M2 58L6 4L27 36L47 4L51 58'],
R:[41,'M4 58V5Q39 -1 37 19Q37 35 6 33M20 34L40 58'],
P:[40,'M4 58V5Q38 -2 37 20Q37 38 6 36'],H:[44,'M4 4V58M40 4V58M5 30H39'],
'!':[12,'M6 2V35M6 57v1']};
function word(s,y,zoom,fill) {
 let x=0,paths='';
 for(const [i,c] of [...s].entries()){
  if(c===' '){x+=29;continue}
  const [w,d]=glyphs[c];
  paths+='<path transform="translate('+x+' '+[1,-2,0,2,-2,2,0,2,-1,1][i]+') rotate('+[-4,2,-2,3,1,-3,2,-1,1,-4][i]+' '+w/2+' 30)" d="'+d+'"/>';x+=w+16;
 }
 return '<g transform="translate('+(310-(x-16)*zoom/2)+' '+y+') scale('+zoom+') skewX(-5)" stroke-linecap="round" stroke-linejoin="round" fill="none">'+[[39,'#fffbed',4],[33,'#153851',5],[31,'#153851',0],[18,fill==='white'?'#9cdde9':'#ff8835',3],[17,fill,0]].map(([w,col,v])=>'<g stroke="'+col+'" stroke-width="'+w+'" transform="translate(0 '+v+')">'+paths+'</g>').join('')+'</g>';
}
function logo(zh){
 const title=zh?'<g text-anchor="middle" fill="white" font-family="sans-serif" font-size="100" font-weight="1000" stroke-linejoin="round" paint-order="stroke">'+[ [33,'#fffbed',6],[28,'#153851',7],[26,'#153851',0],[4,'white',0]].map(([w,c,y])=>'<g stroke="'+c+'" stroke-width="'+w+'" transform="translate(0 '+y+')"><text x="304" y="110">再推一下</text><text x="312" y="226" font-size="118" fill="#ffdf48">就好！</text></g>').join('')+'</g>':word('JUST ONE',32,1.165,'white')+word('MORE PUSH!',134,1.041,'#ffdb39');
 return '<svg viewBox="0 0 620 256" aria-hidden="true"><defs><linearGradient id="honey" x2="0" y2="100%"><stop stop-color="#fff282"/><stop offset="1" stop-color="#ffcd32"/></linearGradient></defs><g transform="rotate(-5 310 127)">'+title+'<g stroke="#fff" stroke-width="5" stroke-linejoin="round" fill="#ffcc2c"><path transform="translate(-7 -6)" d="M53 39L63 61 87 66 69 82 71 106 51 93 28 102 33 79 18 61 43 60Z"/><path transform="translate(15 -5)" d="M560 22Q566 52 593 57Q567 61 560 90Q556 63 529 57Q556 52 560 22Z"/><path d="M599 86L604 98 615 103 604 107 599 120 595 107 584 103 595 98Z"/></g><path d="M165 229Q307 250 444 227Q360 250 270 246Q205 243 165 229" fill="#fff8e0"/></g></svg>';
}
const icons={
 'album':'<path d="M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21"/><path d="M16 6V12L18 10L20 12V5" fill="#ffb744"/>',
 'home':'<path d="M2 11L12 2L22 11M5 9V21H10V15H14V21H19V9"/>',
 'again':'<path d="M3 4V10H9M3 10A9 9 0 1 1 5 18"/>',
 'help':'<path d="M7 8C7 1 18 1 17 8C17 12 12 12 12 15M12 20v.2" stroke-width="3.7"/>',
 'sound':'<path d="M3 9V15H7L12 20V4L7 9Z" fill="currentColor"/><path d="M16 8Q19 12 16 16M19 5Q25 12 19 19"/>',
 'mute':'<path d="M3 9V15H7L12 20V4L7 9Z" fill="currentColor"/><path d="M16 9L22 15M22 9L16 15"/>',
 'gear':'<path d="M10 2H14L15 5L17 6L20 6L22 10L20 12V13L22 16L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 16L4 13V11L2 9L4 5L7 6L9 5Z"/><circle cx="12" cy="12" r="3.4"/>',
 'play':'<path d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z" fill="currentColor"/>',
 'pause':'<path d="M8 5V19M16 5V19" stroke-width="5"/>',
 'close':'<path d="M5 5L19 19M19 5L5 19" stroke-width="3.3"/>',
 'friends':'<circle cx="6" cy="6" r="2.8"/><circle cx="18" cy="6" r="2.8"/><path d="M4 14C4 3 20 3 20 14C20 23 4 23 4 14ZM9 13V14M15 13V14M11 17H13"/>',
 'bolt':'<path d="M13 2L4 14H11L10 22L20 9H13Z" fill="#ffd942"/>',
 'push':'<path fill="#ffd58d" d="M5 11V6Q6 3 8 6V11V4Q10 1 11 4V10V3Q13 1 14 4V11V5Q17 3 17 6V14L19 11Q23 9 21 14L17 20Q12 24 6 19L4 12Z"/>',
 'glove':'<g fill="#fe6655"><path d="M3 13C1 -1 19 -1 19 9L17 16H6Z"/><path d="M14 10Q24 5 21 13L16 17H11"/><path d="M5 16H17V21H5Z" fill="white"/></g>',
 'fan':'<circle cx="12" cy="12" r="10"/><g fill="#60d9f1" stroke-width="1.4">'+[0,120,240].map(i=>'<path transform="rotate('+i+' 12 12)" d="M12 11Q5 3 13 4Q19 4 12 11Z"/>').join('')+'</g><circle cx="12" cy="12" r="1.5"/>',
 'bellows':'<path fill="#ffba50" d="M2 10L16 3Q21 9 16 15L2 12Z"/><path d="M16 3L21 2M16 15L21 18M4 17L9 18M3 21L13 22M11 6Q15 9 11 14"/>',
 'rocket':'<path fill="#ff785f" d="M6 11L3 11Q4 6 12 7L17 12Q18 20 13 21L13 18Z"/><path fill="white" d="M6 12Q11 2 22 2Q22 13 12 18Z"/><circle fill="#5addee" cx="15" cy="9" r="2"/><path d="M6 16L2 22L8 19Z" fill="#ffae1a"/>',
 'glide':'<path fill="#88dbec" d="M2 5L22 9L9 20L8 13ZM8 13L22 9"/>',
 'tuck':'<path d="M6 4A10 10 0 1 1 3 14Q3 6 11 6Q19 6 17 14Q15 19 11 15Q9 13 12 11"/>',
 'pose':'<path d="M12 2L15 9L23 10L17 15L19 22L12 18L5 22L7 15L1 10L9 9Z" fill="#ffda3d"/>',
 'book':'<path d="M4 5Q4 2 7 2H20V22H6Q2 21 4 17ZM4 18H20M9 6H15"/>',
 'globe':'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12H22"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>';
