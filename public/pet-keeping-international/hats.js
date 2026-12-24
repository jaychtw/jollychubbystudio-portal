// Hand-drawn headwear. Coordinates use a shared baseline just above y = 75.
(() => {
  'use strict';
  const ink = '#753e2d', brown = '#995326', white = '#fffde8';
  const p = (d, c, w = 0, s = ink) => `<path d="${d}" fill="${c}" stroke="${w ? s : 'none'}" stroke-width="${w}"/>`;
  const line = (d, c, w = 1.8) => p(d,'none',w,c);
  const e = (x,y,rx,ry,c,w=0,s=ink) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${w ? s : 'none'}" stroke-width="${w}"/>`;
  const dot = (x,y,r,c,w,s) => e(x,y,r,r,c,w,s);
  const glint = (x,y,r = 1.6) => dot(x,y,r,'#fff');
  const g = (transform,contents) => `<g transform="${transform}">${contents}</g>`;
  const repeat = (n,fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const mirror = drawing => drawing + g('translate(100 0) scale(-1 1)',drawing);
  const star = (x,y,s,a) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`,
    p('M-1 -9Q0 -11 1 -9L3 -3L10 -3Q12 -3 10 -1L5 3L6 9Q6 11 5 10L0 7L-5 10Q-6 11 -6 9L-5 3L-10 -1Q-12 -3 -10 -3L-3 -3Z','@gold',1.8,'#653354')
    + line('M-2 -1L0 -6',white,1.6));
  const jewel = (x,y,r,c) => dot(x,y,r+1.8,'@gold',1.5,brown)
    + dot(x,y,r,c,1.3,'#853036') + glint(x-r*.33,y-r*.39,.27*r);
  const rose = (x,y,scale,a) => g(`translate(${x} ${y}) rotate(${a}) scale(${scale})`,
    repeat(5,i=>g(`rotate(${i*72})`,p('M0 0C-16 -7 -9 -19 0 -14C9 -19 16 -7 0 0','@pink',1.8,'#ac483c')
      + line('M-5 -11L-4 -12','#ffebd7',2)))
    + dot(0,0,5.3,'@gold',1.7,brown) + glint(-1.5,-1.8,1.4));
  const daisy = (x,y,s,a) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`,
    repeat(9,i=>g(`rotate(${40*i})`,p('M-3 -4C-18 -26 -5 -32 0 -30C9 -31 11 -19 3 -4Z','@cream',1.85,'#9e5e36')
      + line('M-1 -10L-2 -18','#f1cc95',1.45)))
    + dot(0,0,10,'@sun',2.1,brown)
    + repeat(8,i=>g(`rotate(${45*i})`, dot(0,-6,1.1,'#c46b1a')))
    + e(-2.3,-3.2,4.8,2.9,'#fff3ac'));
  const leaf = p('M42 65C16 66 7 50 3 30Q30 29 42 65Z','@leaf',2.4,'#5b5429')
    + line('M40 63L14 40M29 53L18 51M24 50L21 41','#689335',1.55);

  const art = {
    bow: mirror(
      p('M40 36Q34 54 11 62L26 65L31 76Q45 66 49 46Z','@red',2.5)
      + p('M29 54L43 63Q49 54 49 45Z','#ab2338')
      + dot(32,63,3.3,white)
    ) + mirror(
      p('M46 33C28 13 6 3 6 26Q6 32 4 42C1 61 18 66 46 49Z','@red',2.7)
      + p('M7 47C8 58 26 56 40 40L43 50C25 59 9 64 7 47','#c62539')
      + p('M18 26Q37 32 43 42Q30 39 22 47Q26 40 32 38Z','#ba243b')
      + line('M10 30Q10 15 22 19','#ffa694',3)
      + [[15,25],[13,44],[25,50],[30,29]].map(([x,y])=>dot(x,y,3.5,white)).join('')
      + line('M11 55Q19 60 36 51','#ff9784',1.7)
    ) + p('M39 32C40 24 59 24 61 32Q65 42 61 50C59 56 41 56 39 50Q35 42 39 32Z','@red',2.6)
      + p('M59 33Q63 41 59 49Q50 55 41 49Q56 50 59 33','#ba2631')
      + line('M42 37Q42 30 50 31','#ffd2b9',3.5) + glint(55,32),

    crown:
      p('M17 64L8 19L33 38L50 10L67 38L92 19L83 64Q50 79 17 64Z','@gold',2.7)
      + mirror(p('M11 23L34 42L47 20L43 49L29 59L20 55L15 32L29 44Z','#d8741b')
        + p('M19 42L24 52L34 48L29 55L21 54Z','#fba227')
        + line('M14 29L19 47M38 39L46 24',white,2.6)
        + jewel(9,18,4.7,'@sun') + jewel(27,46,5.2,'@blue'))
      + jewel(50,10,5.8,'@sun')
      + p('M38 43L50 27L62 43L50 58Z','@sun',2.3,brown)
      + p('M41.5 43L50 32L58.5 43L50 54Z','@ruby',1.7,'#9c421e')
      + p('M43 43L50 33V43L50 52L57 43Z','#ff7f80')
      + line('M46 41L49 37','#fff5d7',2.2)
      + p('M15 54Q50 66 85 54L83 69Q51 82 17 69Z','@gold',2.5)
      + line('M18 57Q50 68 82 57','#fff5ab',2.35)
      + repeat(7,i=>dot(23+i*9,67-0.57*(i-3)**2,2.8,'@pearl',1.2,brown)),

    daisy: mirror(leaf)
      + p('M6 71Q9 47 50 62Q87 48 95 71Q69 78 50 73Q26 79 6 71Z','@leaf',2.4,'#5b5429')
      + mirror(line('M10 70L38 66','#a6cf51',2.4))
      + daisy(23,50,.65,-17) + daisy(78,50,.65,15) + daisy(50,36,.97,11),

    beret:
      p('M48 23C45 11 55 3 63 7Q68 11 63 14Q56 14 57 23Z','@red',2.6)
      + line('M52 15Q55 10 60 10','#ff9777',2.1)
      + p('M15 52L17 66Q48 79 83 68L86 47Z','@red',2.6)
      + p('M17 58Q38 74 83 63L84 53Z','#951731')
      + line('M21 65Q41 72 67 69','#ff7057',2.1)
      + p('M9 39C21 17 49 13 75 21C97 28 102 50 85 59C65 66 43 58 26 60Q-6 62 9 39Z','@red',2.7)
      + p('M7 50Q10 55 34 51C56 46 89 64 92 37Q104 70 48 58C26 56 10 64 7 50','#c0223b')
      + p('M10 46Q13 26 45 20Q19 31 17 50Z','#ff776f')
      + line('M18 35Q28 25 40 24','#ffb69d',2.9) + glint(46,23,2)
      + line('M58 21Q73 27 72 43M13 53Q22 50 32 51','#ae2235',1.8)
      + line('M62 23Q76 29 75 38','#ff8882',1.8)
      + g('translate(78 51) rotate(11)',p('M-9 -5H9V6H-9Z','#fffcdf',1.7,ink)
        + p('M-8 -4H-3V5H-8Z','#4165ae') + p('M3 -4H8V5H3Z','#ff5752')),

    wizard:
      p('M5 59Q13 48 27 48L77 49Q107 58 92 68C73 80 27 80 9 68Q1 65 5 59Z','@purple',2.7)
      + p('M5 62Q32 77 94 64C82 78 18 79 5 62','#603388')
      + p('M20 58C33 32 38 10 57 5Q79 -1 84 25Q85 30 80 27L65 21Q61 35 79 58C66 67 32 67 20 58Z','@purple',2.7)
      + p('M36 48C71 37 43 12 69 17Q58 23 76 56Q51 53 36 48','#542679')
      + line('M30 44Q45 7 59 9M10 59L17 55','#e3bdff',2.7)
      + p('M25 45Q49 54 71 45L79 58Q53 69 20 58Z','@gold',2.1)
      + line('M28 48Q49 56 70 48','#fff2a7',2)
      + star(51,56,1.03,0) + star(49,29,.75,14) + star(65,11,.38,7)
      + star(84,28,.57,13)
      + dot(38,40,2.3,'#ffdf65') + dot(59,39,1.9,'#fff7be')
      + dot(55,17,1.7,white) + glint(27,67) + glint(19,65,2.5),

    party:
      p('M11 65L50 11L89 65Q54 80 11 65Z','@mint',2.7)
      + p('M50 16L87 64Q76 68 59 68Q65 46 50 16','#15998b')
      + line('M23 56L46 23','#a5ffe5',3.6)
      + [[32,52,'@sun'],[47,39,'@pink'],[63,48,'@sun'],[48,58,'@purple'],[73,59,'@pink'],[52,26,'@cream']].map(([x,y,c])=>dot(x,y,4.9,c,1.25,'#4f5840')+glint(x-1.2,y-1.5,1.1)).join('')
      + p('M10 60Q50 71 90 60Q99 65 91 70Q49 82 9 70Q1 65 10 60Z','@gold',2.5)
      + repeat(11,i=>line(`M${14+i*7.5} ${69-(i-5)**2*.17}l-3 -3`,'#cc6f22',2))
      + repeat(8,i=>g(`rotate(${45*i} 50 14)`,e(50,9,4,6,'@pink',1.8)))
      + dot(50,14,8,'@pink') + line('M46 13L49 10','#fff9e6',2.8),

    straw:
      p('M22 53C24 28 26 14 50 14S76 28 78 53Z','@straw',2.7)
      + repeat(4,i=>line(`M${30-i} ${24+i*4} q${20+i} ${-8+i*2} ${40+i*2} 0`,'#d99539',1.5))
      + line('M32 21Q37 17 49 17','#fff4c0',2.4)
      + p('M5 57Q13 47 33 46H68Q85 46 95 57C111 79-11 79 5 57Z','@straw',2.7)
      + p('M5 62Q41 74 94 61C92 73 13 77 5 62','#e3983c')
      + line('M8 58Q34 73 91 58M12 55Q45 66 83 56','#ce8136',1.5)
      + repeat(14,i=>line(`M${13+i*5.7} ${63-0.11*(i-6.5)**2}l${(6.5-i)*.42} -3`,'#f3bc61',1.5))
      + p('M24 40Q49 46 76 40L78 52Q51 62 22 52Z','@blue',2.4)
      + line('M26 44Q47 49 70 45','#a7f7ff',2)
      + p('M78 49Q75 24 91 25Q92 41 78 49Z','@leaf',2.4,'#5b5429')
      + line('M81 41L87 31','#72ae3b',1.4)
      + rose(72,49,.94,10),

    tiara:
      mirror(
        p('M48 62Q35 30 12 27Q29 42 24 49Q20 53 9 42L17 67L48 73Z','@silver',2.4)
        + p('M24 57Q36 54 30 43Q41 49 44 63Z','@pink',1.7)
        + p('M10 39Q5 30 10 22C19 12 37 24 44 47L40 54Q29 22 17 25Q11 26 15 39Z','@silver',2.1)
        + jewel(11,40,5.3,'@pearl')
        + repeat(4,i=>dot(12+i*6.8,22+[1,-1,1,5][i],4.4,'@pearl',1.25))
      )
      + p('M39 34Q32 20 50 10Q69 21 61 34Z','@silver',2.4)
      + jewel(50,11,6.4,'@pearl')
      + p('M15 57Q50 65 85 57L83 70Q50 79 17 70Z','@silver',2.4)
      + repeat(9,i=>dot(22+i*7,68-(i-4)**2*.22,3.6,'@pearl',1.1))
      + p('M50 65C42 59 27 48 27 37C27 23 42 20 50 29C58 20 73 23 73 37C73 48 58 59 50 65Z','@gold',2.5)
      + p('M50 59C43 55 32 45 32 37C32 27 45 27 50 36C55 27 68 27 68 37C68 45 57 55 50 59Z','@ruby',1.9,'#ae2f52')
      + p('M34 39L50 43L66 37L50 57Z','#ff7493')
      + p('M36 42L50 56V44Z','#f03873')
      + line('M37 37Q38 32 42 34','#fff9d4',3)
  };

  // Each instance has its own paint servers so several copies can share the page.
  const palettes = {
    red: ['#ff9381','#fa4850','#c61e39'], pink: ['#fff0d9','#ff8e9c','#e72f60'],
    ruby: ['#ffa0b6','#ff2b61','#a30f3d'], gold: ['#fff6b0','#ffcb3b','#ef8820'],
    sun: ['#fff69b','#ffc12a','#dd6e1b'], pearl: ['#ffffff','#fffbf1','#bfa5c7'],
    blue: ['#85f5f4','#40b2ed','#395fa1'], leaf: ['#d8ed75','#89c03d','#46702b'],
    cream: ['#ffffff','#fffbea','#ffde9c'], purple: ['#bd8aff','#8650d2','#502777'],
    mint: ['#b2ffe3','#4ee6bf','#2897a2'], silver: ['#fdfaff','#d8d9ed','#8472ae'],
    straw: ['#ffffd1','#ffe496','#e8ac43']
  };
  let instance = 0;
  window.petHat = id => {
    if (!Object.hasOwn(art,id)) return '';
    const prefix = 'petwear' + ++instance + '-';
    let defs = '';
    const used = new Set();
    const shape = art[id].replace(/@(\w+)/g, (_,key) => {
      if (!used.has(key)) {
        used.add(key);
        const [light,mid,shade] = palettes[key];
        defs += `<radialGradient id="${prefix}${key}" cx="32%" cy="25%" r="80%"><stop stop-color="${light}"/><stop offset=".54" stop-color="${mid}"/><stop offset="1" stop-color="${shade}"/></radialGradient>`;
      }
      return `url(#${prefix}${key})`;
    });
    return `<svg class="pet-hat hat-${id}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${shape}</svg>`;
  };
})();
