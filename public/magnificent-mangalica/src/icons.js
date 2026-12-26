/* Original vector emblems for the Tokaj field journal and Stampede HUD.
   Paths use a 100-unit artboard. All strokes scale with their artwork. */
(function (root) {
  'use strict';
  const ink = '#332438', ochre = '#623317', navy = '#112d52', green = '#193f35';
  const cream = '#fff6d7', sun = '#ffc23b', honey = '#e17a1a', sky = '#5fcaff';
  const twoPi = 2 * Math.PI;

  root.icon = function icon(c, name, x, y, size, color = '#fff') {
    if (!(size > 0)) return;
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 100, size / 100);
    c.lineJoin = c.lineCap = 'round';
    c.shadowColor = 'transparent';
    c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    if (c.setLineDash) c.setLineDash([]);
    function draw(fill, stroke, width = 5) {
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
    }
    function path(fill, stroke, width, ...points) {
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length;) {
        if (points[i] === 'C') {
          c.bezierCurveTo(points[i+1], points[i+2], points[i+3], points[i+4], points[i+5], points[i+6]);
          i += 7;
        } else if (points[i] === 'Q') {
          c.quadraticCurveTo(points[i+1], points[i+2], points[i+3], points[i+4]);
          i += 5;
        } else {
          c.lineTo(points[i++], points[i++]);
        }
      }
      if (fill) c.closePath();
      draw(fill, stroke, width);
    }
    function oval(cx, cy, rx, ry, fill, stroke, w, a = 0) {
      c.beginPath(); c.ellipse(cx, cy, rx, ry, a, 0, twoPi); draw(fill, stroke, w);
    }
    function dot(cx,cy,r,fill,stroke,w) { oval(cx,cy,r,r,fill,stroke,w); }
    function line(stroke, w, ...points) { path(null, stroke, w, ...points); }
    function block(x,y,w,h,r,fill,stroke,lw) {
      path(fill,stroke,lw,x+r,y,x+w-r,y,'Q',x+w,y,x+w,y+r,x+w,y+h-r,'Q',x+w,y+h,x+w-r,y+h,
        x+r,y+h,'Q',x,y+h,x,y+h-r,x,y+r,'Q',x,y,x+r,y);
    }
    function swivel(rad) { c.translate(50,50); c.rotate(rad); c.translate(-50,-50); }
    function glint(x,y,s,fill = '#fff') {
      path(fill,null,0,x,y-s,x+0.26*s,y-0.25*s,x+s,y,x+0.26*s,y+0.25*s,x,y+s,x-0.26*s,y+0.25*s,x-s,y,x-0.26*s,y-0.25*s);
    }
    switch (name) {
      case 'acorn':
        swivel(0.49);
        path('#c96421',ochre,5.6,20,42,80,42,'C',83,74,65,83,56,86,50,93,44,86,'C',32,81,17,71,20,42);
        path('#f8a43b',null,0,24,45,63,46,'Q',66,77,45,81,'Q',20,73,24,45);
        line('#ffe6a1',6,33,55,'Q',33,65,41,69);
        line(ochre,11,49,24,'Q',48,12,59,8);
        line('#c3873e',4,48,19,'Q',49,12,57,8);
        path('#92502a',ochre,5.5,16,43,'C',9,12,88,7,85,42,'Q',54,54,16,43);
        path('#ce8645',null,0,20,39,'Q',24,18,63,24,'Q',34,26,20,39);
        line('#663619',4,32,37,38,32,45,38,52,32,59,38,66,32);
        break;
      case 'grape': {
        line('#603728',6,44,28,'Q',43,12,54,7);
        path('#72bd48',green,4.5,51,20,'Q',64,-2,91,12,85,18,91,23,'Q',74,36,51,20);
        line('#397b35',3.4,53,20,74,17);
        const berries = [[46,79],[31,60],[60,60],[73,40],[48,38],[21,36],[42,56]];
        berries.forEach(([bx,by],i)=>{
          dot(bx,by,14.8,'#5d288e','#331848',4.6);
          dot(bx-2,by-3,10.5,i%2?'#9151d0':'#b156c9');
          oval(bx-5,by-6,4.7,3,'#ffe3ff',null,0,-0.58);
        });
        break;
      }
      case 'truffle':
        path('#634036','#392032',5.5,9,63,'Q',3,43,19,39,'Q',20,22,34,25,'Q',44,13,57,24,
          'Q',78,18,79,36,'Q',96,48,88,61,'Q',89,79,71,79,'Q',60,94,41,83,'Q',26,89,20,76,'Q',10,77,9,63);
        path('#97604a',null,0,13,58,'Q',11,46,24,42,'Q',25,28,36,31,'Q',45,20,57,30,68,28,65,44,43,53,33,69,22,65);
        line('#3d2631',5,25,54,36,44,48,49,61,41);
        line('#3d2631',5,52,75,55,64,66,57,78,62);
        line('#e2ac76',4,29,39,36,34); dot(34,63,4,'#e2ac76');
        glint(78,21,17,'#f49a19'); glint(78,21,10,cream); glint(56,10,7,sun);
        break;
      case 'mud':
        oval(50,82,42,10,'#2385df',navy,5);
        path('#45b5ff',navy,5.5,18,78,'C',26,67,20,61,10,52,'C',1,43,11,33,20,39,
          'C',29,43,30,54,38,49,'C',47,42,29,14,45,11,'C',65,7,50,48,62,48,
          'C',73,48,73,23,86,31,'C',98,41,72,58,76,67,84,78,'Q',56,91,18,78);
        path('#8aebff',null,0,25,70,'Q',40,73,35,59,'Q',55,68,51,31,'Q',53,67,70,54,64,73,72,79,32,79);
        line('#eaffff',6,18,79,'Q',35,86,58,80);
        line('#fff',4.4,44,21,45,30);
        dot(20,21,6.4,sky,navy,4.5); dot(88,60,5.5,sky,navy,4);
        glint(48,60,11);
        break;
      case 'shield':
        path('#afe8ff',navy,5.6,50,6,'Q',71,18,89,18,'C',91,59,79,82,50,95,'C',21,82,9,59,11,18,'Q',29,18,50,6);
        path('#2074dc',navy,3.8,50,17,79,27,'Q',79,66,50,83,'Q',21,66,21,27);
        path('#4dccff',null,0,50,20,50,79,'Q',25,64,24,29);
        path('#1761ab',null,0,50,53,76,34,'Q',72,64,50,79);
        line('#fff',4,17,24,'Q',36,20,48,13);
        glint(50,46,16);
        break;
      case 'winter':
      case 'snow':
        for (const [stroke,w] of [[navy,13],['#76ceff',7.5],['#edfaff',3.4]]) {
          for (let i=0;i<6;++i) {
            line(stroke,w,50,50,50,9); line(stroke,w,38,18,50,29,62,18);
            swivel(Math.PI/3);
          }
        }
        dot(50,50,8,'#f4fdff','#318fd1',4);
        break;
      case 'sheep':
        path('#d7d4cb',ink,5,9,46,'Q',-1,26,20,23,'Q',26,5,40,14,'Q',54,1,66,16,'Q',85,10,84,28,
          'Q',101,35,89,51,'Q',96,68,80,71,'Q',75,86,58,81,34,82,'Q',19,84,18,69,'Q',2,64,9,46);
        oval(49,38,34,25,'#fff8e6');
        oval(20,56,14,8,'#5b4846',ink,4,-0.55); oval(80,56,14,8,'#5b4846',ink,4,0.55);
        path('#534244',ink,5,26,52,'C',24,31,76,31,74,52,70,76,'Q',66,93,50,92,'Q',34,93,30,76);
        oval(50,77,15,11,'#b5816a');
        path(ink,null,0,43,70,'Q',50,67,57,70,'Q',50,82,43,70);
        line(ink,2.8,50,74,50,79); line(ink,2.8,43,82,'Q',47,83,50,79,'Q',53,83,57,82);
        dot(39,59,4.7,'#fff'); dot(61,59,4.7,'#fff'); dot(40,60,3,ink); dot(60,60,3,ink);
        path('#fff9e8',ink,4.4,21,40,'Q',26,24,39,29,'Q',50,14,61,28,'Q',79,22,80,41,
          'Q',74,55,59,45,'Q',48,57,38,45,'Q',25,53,21,40);
        break;
      case 'oak':
        path('#a86333',ochre,5,39,50,28,40,48,48,68,39,60,62,59,81,72,91,28,91,39,81);
        path('#f1ae55',null,0,43,48,50,59,47,84,38,88,44,76);
        path('#519044',green,5.4,16,37,'Q',5,20,30,19,'Q',36,0,53,11,'Q',73,4,78,27,
          'Q',96,24,91,44,'Q',100,61,80,65,'Q',62,73,53,57,'Q',38,70,28,61,'Q',7,69,6,51,'Q',5,39,16,37);
        path('#a2cf4c',null,0,11,48,'Q',13,34,25,38,'Q',13,22,33,24,'Q',51,2,65,18,
          'Q',78,25,66,38,'Q',56,49,45,36,'Q',35,58,24,46,'Q',15,54,11,48);
        line('#e7f5a7',5,35,29,'Q',40,21,49,20);
        break;
      case 'cellar':
        path('#d2b488',ochre,5.5,13,87,13,45,50,9,87,45,87,87);
        line('#96795f',4,15,70,86,70); line('#96795f',4,16,52,85,52);
        line('#96795f',4,50,23,50,39);
        path('#75ab3b',green,5,6,46,44,9,'Q',50,4,56,9,94,46,86,54,50,22,14,54);
        path('#754126',ochre,5,31,86,31,62,'C',31,36,69,36,69,62,69,86);
        line('#b78754',4,42,52,42,82); line('#b78754',4,53,51,53,82);
        line(ink,4,32,65,45,65); dot(60,69,3.5,sun);
        block(8,84,84,8,2,'#ac9371',ochre,4.2);
        break;
      case 'boost':
        swivel(Math.PI/4);
        path('#e95817',ochre,4.5,37,66,50,109,63,66);
        path('#ffdb52',null,0,41,71,50,96,59,71);
        path('#ee6221',ochre,5,35,40,20,55,15,82,40,67,60,67,85,82,80,55,65,40);
        path('#f8a327',ochre,5.4,50,-5,'Q',79,17,66,65,34,65,'Q',21,17,50,-5);
        path('#ffe28b',null,0,50,0,'Q',38,18,42,61,35,61,'Q',27,21,50,0);
        path('#eb6422',ochre,4,50,-5,'Q',62,5,66,21,34,21,'Q',38,5,50,-5);
        dot(50,39,11,'#50baff',ochre,4.9); dot(46,35,4,'#fff');
        block(31,60,38,10,3,'#ffdf71',ochre,4.7);
        break;
      case 'heart':
        path('#dd234f','#732138',5.5,50,91,'C',37,78,6,61,6,35,'C',6,7,36,4,50,26,
          'C',64,4,94,7,94,35,'C',94,61,63,78,50,91);
        path('#ff5e70',null,0,45,78,'Q',10,53,10,34,'C',8,10,38,9,50,32,'C',74,1,105,33,45,78);
        line('#ffe4cf',6,21,35,'Q',22,25,30,24);
        break;
      case 'cup':
        path('#ffbb24',ochre,5,22,23,6,23,'Q',3,50,34,55,66,55,'Q',97,50,94,23,78,23,78,35,85,34,
          'Q',84,44,63,44,37,44,'Q',16,44,15,34,22,35);
        path('#e57f16',ochre,5,23,15,77,15,'Q',78,54,57,63,57,74,73,83,27,83,43,74,43,63,'Q',22,54,23,15);
        path(sun,null,0,26,19,68,19,'Q',68,54,50,60,'Q',26,55,26,19);
        line('#fff1a7',5,33,24,'Q',33,43,41,48);
        block(18,10,64,10,4,'#ffe58b',ochre,4);
        block(23,79,54,12,3,sun,ochre,5);
        glint(53,38,14);
        break;
      case 'leaf':
        path('#60a938',green,5.4,20,77,'C',-2,20,59,31,87,9,'C',95,68,67,93,20,77);
        path('#acce49',null,0,20,71,'Q',11,40,50,31,81,19,57,48);
        line(green,5.5,9,90,'Q',32,65,70,36);
        line(green,4,38,62,40,45); line(green,4,48,55,65,57);
        break;
      case 'time':
        block(37,5,26,11,4,sun,ochre,4);
        line(ochre,8,50,15,50,24); line(ochre,9,75,31,83,22);
        dot(50,56,37,'#edaa3e',ochre,5.2); dot(50,56,29,'#fff2d4',ochre,3.8);
        path('#f7d486',null,0,50,56,50,29,'Q',71,32,76,56);
        line(ochre,6,50,36,50,56,64,64); dot(50,56,5.5,ochre);
        dot(29,56,2.3,ochre);dot(50,77,2.3,ochre);
        break;
      case 'heat':
        path('#ed4218','#7d1f17',5.4,48,92,'C',22,91,6,67,23,38,28,51,
          'C',33,38,53,24,44,5,'C',71,17,62,36,74,39,79,29,'C',101,70,74,92,48,92);
        path('#ff9e1b',null,0,48,90,'Q',22,81,33,58,40,67,'Q',54,52,53,34,'Q',78,55,68,77,'Q',60,89,48,90);
        path('#fff0a4',null,0,49,89,'Q',33,80,51,60,'Q',67,78,49,89);
        break;
      case 'lock':
        line(navy,18,28,50,28,32,'C',28,5,72,5,72,32,72,50);
        line('#d6e6ec',8,28,50,28,32,'C',28,5,72,5,72,32,72,50);
        block(15,41,70,49,8,'#bb7135',ink,6);
        block(18,44,64,36,6,'#efb748');
        line('#fff2c4',5,25,51,40,51);
        dot(50,62,8,ink);line(ink,7.2,50,63,50,74);
        break;
      case 'spring':
        path('#de1f37','#6f2532',5,49,26,'C',68,-10,108,20,85,50,'C',105,76,71,104,49,80,
          'C',19,105,-4,75,16,50,'C',-7,22,28,-4,49,26);
        path('#ff5c43',null,0,45,43,'Q',4,44,16,23,'Q',33,4,45,43);
        path('#ff7052',null,0,57,40,'Q',57,12,80,17,'Q',97,35,57,40);
        line('#ff9277',5,20,65,'Q',22,78,35,75);
        dot(50,50,17,ink);dot(50,50,8,sun);
        break;
      case 'summer':
        for(let i=0;i<12;i++) {
          path(i%2?sun:'#ffdf58','#95400c',3.6,41,33,'Q',38,18,50,5,'Q',63,17,59,33,50,38);
          swivel(Math.PI/6);
        }
        dot(50,50,23,'#934327','#592721',5);
        dot(50,50,15,'#5f3027');
        dot(43,44,3,sun);dot(53,41,3,sun);dot(48,54,3,'#e88c24');dot(59,51,3,'#e88c24');
        break;
      case 'autumn':
        path('#e9621c','#7c2f1e',5,51,5,64,32,77,24,73,47,94,40,86,58,92,62,61,74,65,83,49,78,
          33,83,38,74,8,61,14,55,6,38,28,47,23,24,38,32);
        path('#ffb52d',null,0,49,15,41,39,30,31,36,54,15,45,24,62,49,74);
        line('#8f3722',5,50,35,49,93);line('#8f3722',4,32,51,49,66,69,49);
        break;
      case 'pause':
        block(19,12,23,76,5,color); block(58,12,23,76,5,color); break;
      case 'close':
        line(color,13,20,20,80,80); line(color,13,80,20,20,80); break;
      case 'mute':
      case 'sound':
        path(color,null,0,6,35,24,35,46,15,'Q',52,11,52,18,52,82,'Q',52,89,46,85,24,65,6,65);
        if (name==='mute') { line(color,9,65,36,91,63); line(color,9,65,63,91,36); }
        else { line(color,8,64,33,'Q',79,50,64,67); line(color,8,76,19,'Q',104,50,76,81); }
        break;
      case 'left':
      case 'right':
        if(name==='left') swivel(Math.PI);
        line(color,14,34,14,70,50,34,86);
        break;
      case 'go':
        path(color,null,0,23,14,'Q',23,7,30,11,87,45,'Q',94,50,87,55,30,89,'Q',23,93,23,86);
        break;
      case 'help':
        dot(50,50,42,null,color,8);
        line(color,10,35,39,'C',35,20,66,20,66,39,'C',66,50,50,49,50,58);
        dot(50,73,5.6,color);
        break;
    }
    c.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
