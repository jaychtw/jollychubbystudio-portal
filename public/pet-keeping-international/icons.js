// Small enamel-style illustrations. Paths use the same 64-unit artboard at every size.
(() => {
  'use strict';

  const ink = '#663b30', milk = '#fffbeb', edge = 2.7;
  const paint = (colour, weight, stroke) => `fill="${colour}" stroke="${weight ? stroke : 'none'}" stroke-width="${weight}"`;
  const path = (d, colour = 'none', weight = edge, stroke = ink) =>
    `<path d="${d}" ${paint(colour, weight, stroke)}/>`;
  const fill = (d, colour) => path(d, colour, 0);
  const line = (d, colour = ink, weight = edge) => path(d, 'none', weight, colour);
  const oval = (cx, cy, rx, ry, colour, weight = 0, stroke = ink) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${paint(colour, weight, stroke)}/>`;
  const circle = (x, y, r, colour, weight, stroke) => oval(x, y, r, r, colour, weight, stroke);
  const group = (transform, drawing) => `<g transform="${transform}">${drawing}</g>`;
  const box = (x, y, w, h, radius, colour, weight = edge, stroke = ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" ${paint(colour, weight, stroke)}/>`;
  const paw = (x, y, scale, colour, tilt = 0) => group(
    `translate(${x} ${y}) rotate(${tilt}) scale(${scale})`,
    fill('M-20 12Q-19 7-12 3C-8 0-8-7 0-7S8 0 12 3Q19 7 20 12C22 20 15 24 8 22Q0 19-8 22C-15 24-22 20-20 12', colour)
    + group('rotate(-18 -20 -6)', oval(-20,-6,5.6,8,colour))
    + group('rotate(18 20 -6)', oval(20,-6,5.6,8,colour))
    + group('rotate(-10 -7.5 -16)', oval(-7.5,-16,6,8.6,colour))
    + group('rotate(10 7.5 -16)', oval(7.5,-16,6,8.6,colour))
  );
  const star = 'M28 8Q32 1 36 8L42 20L55 22Q63 23 58 29L48 39L50 53Q51 60 44 57L32 51L20 57Q13 60 14 53L16 39L6 29Q1 23 9 22L22 20Z';
  const moon = 'M38 6C20 3 6 16 6 33C6 50 23 63 40 58Q55 54 59 39Q60 35 56 37C36 48 19 22 39 10Q43 7 38 6Z';
  const shine = (x, y, r = 1.8) => circle(x, y, r, 'white');
  const eye = (x,y,r = 2.4) => oval(x,y,r,r*1.23,'#4b2d26') + shine(x-.5,y-1,r*.33);
  const bubble = (x, y, r, w = 2) => group(`translate(${x} ${y})`,
    circle(0,0,r,'#7ad4fb',w,'#417292') + circle(-r*.11,-r*.14,r*.8,'#b5f3ff')
    + circle(-r*.34,-r*.36,r*.27,'white') + shine(r*.34,r*.45,r*.14));
  const heart = 'M32 56C28 56 6 39 6 23C6 7 23 4 32 16C41 4 58 7 58 23C58 39 36 56 32 56Z';

  const pieces = {
    bowl:
      path('M11 27L53 27L60 47C64 61 0 61 4 47Z', '#ff6c5a')
      + fill('M9 33Q26 40 46 36L48 41Q50 52 22 52Q13 52 5 49C9 58 58 58 59 48L54 31Z','#dc3e40')
      + line('M12 39L10 45', '#ffb897', 3.4)
      + oval(32,27,24,9,'#a34a32',edge)
      + [[17,22],[21,17],[28,13],[35,15],[43,18],[48,24],[22,25],[28,21],[37,23],[43,26],[31,27]].map(([x,y],i) =>
        circle(x,y,5.1,i%3 ? '#bb6c34' : '#955330',2.1) + oval(x-1.2,y-1.7,2,1.2,i%3 ? '#f6af64' : '#dc9055')
      ).join('')
      + path('M8 26C14 33 50 33 56 26Q58 25 57 30C54 40 10 40 7 30Q6 25 8 26Z','#ff8272',2.3)
      + line('M13 31Q17 33 24 33.5','#ffdbb2',1.9)
      + path('M26 43C24 38 17 42 21 46C17 50 24 54 26 49H38C40 54 47 50 43 46C47 42 40 38 38 43Z',milk,1.7,'#983f31'),

    ball:
      circle(32,32,27.7,'#49bcff')
      + fill('M7 20Q12 10 26 5Q21 12 25 21Q12 22 7 34L5 35Q4 25 7 20M23 19Q41 11 57 21Q60 28 59 37Q45 21 23 19M24 20Q36 41 25 59Q14 55 9 47Q21 38 24 20','#ff514f')
      + fill('M25 20Q31 4 41 6Q51 10 57 21Q41 11 25 20M24 20Q42 24 53 50Q47 57 37 59Q39 36 24 20M24 20Q21 38 9 47Q5 41 5 35Q12 22 24 20','#ffd74c')
      + fill('M9 47Q33 60 49 39Q57 29 53 14C68 33 54 60 32 60Q18 59 9 47','#9f365037')
      + line('M23 18Q21 12 26 5M25 19Q31 4 41 6M25 20Q41 11 57 21M25 20Q45 21 59 37M24 20Q42 24 53 50M24 20Q39 36 37 59M24 20Q36 41 25 59M24 20Q21 38 9 47M24 20Q12 22 5 35','#944333',1.7)
      + oval(24,20,6.4,5.6,milk,2)
      + line('M10 26Q11 20 16 16','white',3.5) + shine(19,13,1.7)
      + circle(32,32,27.7,'none',edge),

    wash:
      bubble(46,13,6) + bubble(56,23,3.7,1.7)
      + path('M16 33C6 15 24 7 31 12Q34 8 29 6Q40 5 37 15Q44 21 38 31Q45 36 54 30C62 26 60 46 49 52Q38 59 22 54C8 50 8 39 16 33Z','#ffdc48')
      + fill('M13 40Q20 55 43 48Q54 45 58 34C59 45 50 55 35 55Q13 55 13 40','#ffad21')
      + path('M26 39C31 34 41 40 47 36C50 43 38 51 29 46','#ffbd30',2,'#db791e')
      + path('M16 25Q10 28 7 26Q3 25 5 30Q10 37 18 33Q23 30 16 25Z','#ff8745',2.3)
      + eye(23,22.5) + oval(28,29,4,2.4,'#ff9964')
      + line('M16.5 21Q18 16 23 15','#fff8c3',3)
      + bubble(11,48,5.4) + bubble(19,52,7.5) + bubble(29,55,4.5) + bubble(51,51,6),

    sleep:
      group('rotate(-12 31 35)',
        path('M7 25C1 15 7 8 16 14Q32 11 47 15C55 10 63 15 57 25Q61 35 56 46C63 58 54 62 46 56Q32 59 16 55C7 61 1 54 7 45Q3 36 7 25Z','#c6adff')
        + fill('M7 42Q14 52 30 50Q56 51 56 24Q60 35 54 46Q61 58 47 54Q32 58 16 54Q4 59 9 45Z','#9974d5')
        + line('M10 27Q8 34 10 40M19 18Q31 16 40 18','#efe7ff',3.3)
        + line('M11 18L16 23M10 51L15 45M52 52L48 46M54 18L48 23','#9760bc',2.5)
        + group('translate(14 14) scale(.60)',path(moon,'#ffdd55',3.5,'#744057')
          + line('M13 29Q14 21 23 16',milk,4)))
      + group('translate(37 2) rotate(10 11 11) scale(.41)',path(star,'#ffe159',4.5))
      + group('translate(3 8) scale(.235)',path(star,'#fff19c',7)),

    heart:
      group('translate(3 12) rotate(-8 26 24) scale(.84)',path(heart,'#ff6487',3.3)
        + fill('M10 33Q20 46 30 43Q51 36 54 14C65 32 36 54 32 54Q24 53 10 33','#ec3c60')
        + line('M13 25Q12 15 21 16','#ffe7e5',4.6) + shine(26,19,2.2))
      + group('translate(43 2) rotate(14 9 9) scale(.34)',path(heart,'#ffafbd',5.6))
      + group('translate(1 7) rotate(-18 7 7) scale(.23)',path(heart,'#ff8c9d',7.9)),

    pets:
      group('rotate(-8 24 25)',
        path('M7 31Q6 9 24 9T43 31C43 52 5 52 7 31Z','#ffc15b')
        + path('M17 11C10 8 0 18 4 30Q7 36 12 29Z','#d88132',2.3)
        + path('M32 11C41 9 48 16 44 29Q41 34 37 28Z','#d88132',2.3)
        + eye(16,24,2.3) + eye(30,24,2.3)
        + oval(24,35,9.8,8,'#fff2c5')
        + path('M21 38Q25 47 27 38','#fc8890',1.9)
        + fill('M20 31C19 28 29 28 28 31Q24 38 20 31','#582f27')
        + line('M18 36Q21 40 24 35Q27 40 30 36',ink,1.7)
        + line('M18 16L21 15','#ffe594',2.8))
      + group('rotate(9 43 43)',
        path('M28 38L29 30Q30 27 33 29L40 32Q44 31 48 32L55 26Q58 24 59 27L60 39C70 64 16 64 28 38Z','#fff4df',2.5)
        + fill('M30 40L31 29L40 33Q42 35 38 38Q33 43 30 40M48 33L57 27L59 40Q47 45 48 33','#a68c84')
        + fill('M32 36L32 31L36 34M56 36L56 30L52 34','#ffbfad')
        + eye(37,44,2) + eye(51,44,2)
        + oval(33,48,3,1.5,'#ffb4a5') + oval(55,48,3,1.5,'#ffb4a5')
        + line('M40 49Q42 52 44 48Q46 52 48 49',ink,1.7)
        + fill('M41.7 46Q44 45 46.3 46Q44 50 41.7 46','#8c5047')),

    book:
      group('rotate(-11 32 33)',
        box(10,8,45,50,6,'#41bba9')
        + box(11,40,42,15,4,milk,2)
        + line('M15 51H50','#dfb36f',1.5)
        + path('M37 47H47V61L42 57L37 61Z','#ff7060',2)
        + path('M10 50Q10 46 16 46H51Q55 46 55 42V11Q55 6 50 6H16Q10 6 10 12Z','#52dac1')
        + fill('M53 19V42Q53 45 49 45H18Q47 39 53 19','#32bea7')
        + line('M19 8V44','#308b83',2.4)
        + line('M14 13V32M25 10H43','#b4fce0',2.6)
        + paw(36.5,26,.48,milk,12)),

    shop:
      box(9,20,46,36,3,'#eba055')
      + box(14,25,36,21,2,'#7d5041',2)
      + paw(32,36,.25,'#ffdfa3')
      + box(6,44,52,7,2,'#ffcb74',2.4)
      + line('M11 47H36','#ffeda6',2)
      + box(7,55,50,4,2,'#cc7f4d',2.3)
      + path('M4 22L12 8Q13 6 17 6H47Q51 6 52 8L60 22V24Q54.4 34 48.8 25Q43.2 34 37.6 25Q32 34 26.4 25Q20.8 34 15.2 25Q9.6 34 4 24Z',milk)
      + fill('M5 22L13 8L22 7L15 23Q10 33 5 24ZM27 23L28 7H36L37 23Q32 33 27 23M49 23L42 7L51 8L59 22V24Q54 33 49 23','#ff6458')
      + line('M6 22H58M15 24L22 7M27 24L28 7M37 24L36 7M49 24L42 7','#9e4135',1.9)
      + line('M16 10H48','#fff1ce',2.5),

    camera:
      box(11,11,10,9,3,'#ff6351')
      + path('M24 17L27 10Q28 8 32 8H41Q45 8 46 10L49 17Z','#5bd1bf')
      + box(5,16,54,39,7,'#70e1d2')
      + fill('M6.5 31H57.5V47Q57.5 53.5 51 53.5H13Q6.5 53.5 6.5 47Z','#26999b')
      + box(5,22,54,24,4,milk,2)
      + circle(13.5,30,3.7,'#ff7058',2)
      + box(45,25,10,6,1.5,'#ffe38b',1.9)
      + circle(33,35,15,milk,2.1) + circle(33,35,11.5,'#5187a1',2)
      + circle(33,35,8,'#37466e') + circle(36,37,4,'#38638b')
      + shine(29,31,3.5) + shine(37,40) + line('M11 19H20','#d2fff3',2),

    coin:
      circle(32,32,28,'#ffac17',3,'#99521c')
      + circle(32,30,26,'#ffdc44')
      + circle(32,31.5,20,'#ffb324',2.7,'#e18310')
      + circle(32,34,18,'#ffca34')
      + paw(32,33,.58,'#d67613',-10) + paw(32,31,.58,'#ffed80',-10)
      + line('M11 24Q14 14 24 11','#fff7ad',4) + shine(30,10,2),

    sun:
      Array.from({length:8},(_,i)=>group(`rotate(${45*i} 32 32)`,line('M32 5V10','#e47d14',6))).join('')
      + circle(32,32,17.6,'#ffbd24',3.6,'#dc7417') + circle(31,30,14.6,'#ffe253')
      + line('M21 29Q22 24 27 22',milk,3.6),
    moon:
      path(moon,'#ffdb43',3.3,'#a25728')
      + fill('M8 33C17 52 41 54 56 40C46 65 10 61 8 33','#ffb626')
      + line('M14 28Q16 20 24 16','#fff9c2',4)
      + group('translate(35 6) scale(.4)',path(star,'#ffe857',6,'#bb6828')),

    food:
      group('rotate(-3 32 32)',
        path('M25 32L33 39L21 51C25 60 11 63 10 55Q8 53 6 53C-1 48 6 39 13 43Z',milk,3)
        + path('M18 30C15 14 34-1 50 8C71 20 56 47 36 45Q18 43 18 30Z','#ef8135',3)
        + fill('M21 33Q51 43 54 14C66 31 37 56 21 33','#b44923')
        + line('M25 25Q28 16 37 14','#ffd783',5) + shine(44,14,2.5)
        + circle(44,25,2,'#bc4720') + circle(39,30,1.6,'#bc4720')),
    fun:
      circle(32,32,27,'#ffb92f',3.6,'#9a4a24') + circle(32,29,24,'#ffdf45')
      + eye(22,27,3.1) + eye(42,27,3.1) + oval(15.5,35,4.5,3,'#ff9651') + oval(48.5,35,4.5,3,'#ff9651')
      + path('M20 36Q32 40 44 36C40 51 24 51 20 36Z','#7a3931',2.5)
      + fill('M25 43Q32 39 39 43Q32 50 25 43','#ff8c76')
      + line('M15 19L20 15',milk,3.5),
    clean:
      bubble(20,22,12,3) + bubble(45,13,7.5,3) + bubble(39,40,19,3.3) + bubble(11.5,47,6,2.6),
    energy:
      path('M29 7Q30 5 34 5H47Q52 5 49 10L38 26H51Q57 26 53 31L25 58Q20 62 21 55L26 37H13Q8 37 11 32Z','#ffdb34',3.3,'#a1521f')
      + fill('M24 56L32 32H13L12 35H28ZM31 28H36L48 7Z','#ffa421')
      + line('M22 25L33 10H39','#fff4b1',3.9),

    paw: paw(32,33,1.06,'#9d5840',-8),
    star:
      path(star,'#ffdc3c',3.2,'#ac5818') + fill('M16 54L32 44L48 54L46 38L57 24Q34 42 18 39Z','#ffac1b')
      + line('M25 24L31 12M14 26L18 25','#fff7ac',4),
    music:
      path('M18 40V16Q18 12 23 11L49 5Q55 4 55 10V43C55 56 33 58 33 47Q33 36 46 37V20L27 24V50C27 61 5 64 5 53Q5 42 18 40Z','#be94fc',3.2)
      + line('M24 16L46 11M11 51L15 48','#f6deff',3.8),
    gift:
      path('M33 21C7 25 9-4 25 8Q31 12 33 21C34-2 57 3 49 15Q44 23 33 21Z','#ff7388',3.1)
      + box(10,25,44,33,4,'#ffc34c',3) + box(6,19,52,13,3,'#ffde74',3)
      + box(26,19,12,39,1,'#ff6275',2.5) + line('M15 37V48M13 24H20',milk,3.2),
    gear:
      path('M27 4H37L39 11L43 13L50 9L56 16L52 23L54 26L61 28V37L54 39L52 43L56 50L49 56L42 52L39 54L37 61H27L25 54L21 52L14 56L8 49L12 42L10 39L3 37V27L10 25L12 21L8 14L15 8L22 12L25 11Z','#95c4e1',3.4,'#425471')
      + line('M16 29Q19 17 31 16','#e6f9ff',4) + line('M47 37Q44 47 33 48','#598cb8',4)
      + circle(32,32,9.8,milk,3.5,'#425471')
  };

  const controls = {
    pencil: 'M10 54L13 40L45 8Q48 5 51 8L56 13Q59 16 56 19L24 51ZM39 14L50 25M14 40L24 50',
    close: 'M15 15L49 49M15 49L49 15',
    check: 'M9 33L25 49L55 15',
    left: 'M39 12L19 32L39 52',
    right: 'M25 12L45 32L25 52',
    plus: 'M11 32H53M32 11V53',
    sound: 'M6 23H17L31 11V53L17 41H6ZM41 23Q49 32 41 41M49 14Q65 32 49 50',
    mute: 'M6 23H17L31 11V53L17 41H6ZM43 24L58 40M43 40L58 24',
    help: 'M56 32A24 24 0 1 1 8 32A24 24 0 1 1 56 32M24 25C24 15 40 15 40 25C40 32 32 31 32 37M32 46V46.1',
    back: 'M28 12L8 32L28 52M8 32H55'
  };
  for (const [key, drawing] of Object.entries(controls)) {
    pieces[key] = line(drawing, 'currentColor', ['pencil','sound','mute','help'].includes(key) ? 5.5 : 7);
  }
  window.petIcon = name => Object.hasOwn(pieces, name)
    ? `<svg class="icon icon-${name}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" width="1em" height="1em" stroke-linejoin="round" stroke-linecap="round">${pieces[name]}</svg>`
    : '';
})();
