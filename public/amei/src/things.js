// Side elevations of the things Amei can stand on. Coordinates start at the
// walkable lip. The renderer caches these paintings and casts the floor shadows.
(() => {
  'use strict';
  const sizes = {
    match:[175,71], tea:[195,169], letters:[265,85], books:[215,100],
    peony:[280,168], spool:[132,187], chopstick:[355,20], thimble:[124,140], rice:[116,34]
  };
  const tau = Math.PI*2, brown = '#603520', rim = '#ffe5a7';

  globalThis.drawThing = function drawThing(c,type,w,h) {
    if (!Object.hasOwn(sizes,type)) return;
    const [W,H] = sizes[type];
    let seed = W*431+H;
    function rand() {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    function gradient(g,colors) {
      colors.forEach((a,i)=>Array.isArray(a)?g.addColorStop(...a):g.addColorStop(i/(colors.length-1),a));
      return g;
    }
    function across(x,width,...colors){return gradient(c.createLinearGradient(x,0,x+width,0),colors)}
    function down(y,height,...colors){return gradient(c.createLinearGradient(0,y,0,y+height),colors)}
    function paint(p,fill,stroke,weight=.9) {
      if(fill){ c.fillStyle=fill;c.fill(p) }
      if(stroke){ c.strokeStyle=stroke;c.lineWidth=weight;c.stroke(p) }
      return p;
    }
    function shape(d,...a) {return paint(new Path2D(d),...a)}
    function line(d,k,l) {return shape(d,null,k,l)}
    function box(x,y,b,t,r,...a) {
      const p=new Path2D();p.roundRect(x,y,b,t,r);return paint(p,...a);
    }
    function oval(x,y,b,t,...a) {
      const p=new Path2D();p.ellipse(x,y,b,t,0,0,tau);return paint(p,...a);
    }
    function at(x,y,r,s,f) {
      c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore();
    }
    function clip(p,f){ c.save();c.clip(p);f();c.restore() }
    // Opaque pigment flecks, thin wash and the occasional abrasion on a corner.
    function grain(p,x,y,b,t,wear=1) {
      clip(p,()=>{
        for(let i=0;i<b*t*.15*wear;i++){
          const fine=rand()>.055;
          c.fillStyle=rand()<.56?'#42170824':'#fff2be31';
          c.fillRect(x+b*rand(),y+t*rand(),fine?.3+rand():.8+rand()*3,fine?.4+rand()*.9:.2+rand()*.65);
        }
        for(let i=0;i<(b+t)*.25*wear;i++){
          c.fillStyle=rand()<.45?'#3812000c':'#fff4c00d';
          c.fillRect(x+b*rand(),y+t*rand(),1+rand()*3,1+rand()*5);
        }
      });
    }
    function gilded(x,y,w,h) {
      const k=across(x,w,'#995325','#e6a24a','#fff3b6','#de9f47','#c07e36','#ab642b','#edbb64','#8b4b21');
      const p=box(x,y,w,h,Math.min(h*.35,4),k,brown);
      clip(p,()=>{
        box(x,y,w,h,0,down(y,h,'#fff6d5ad','#ffdaa02e','#934a3222','#52290f84'));
        box(x,y+h*.2,w,1,0,'#fff3c791');box(x,y+h*.76,w,.8,0,'#6729117a');
        for(let i=0;i<w/22;i++) {
          const rx=x+rand()*w;
          line('M'+rx+' '+(y+1)+'l-1.5 3','#fff1c8a8',.6);
        }
      });
      grain(p,x,y,w,h,1.4);
    }
    function leaf(x,y,a,s,color='#28514a',vein='#dca866') {
      at(x,y,a,s,()=>{
        shape('M0 0Q4 -8 10 -7L9 -9Q16 -9 22 -6L21 -8Q26 -6 33 -1Q27 0 24 4L24 2Q18 8 10 7L12 5Q5 6 0 0Z',color,'#65391d99',.55);
        shape('M0 0Q9 -9 19 -5Q24 -5 31 -1Q14 -3 0 0','#ffcf7a21');
        line('M0 0Q13 -2 30 -1M8 -.8L14 -5M11 -1L17 4M18 -1L23 -5M20 -1L23 1',vein,.55);
      });
    }
    function blossom(x,y,s,petals='#f5cc74') {
      at(x,y,x,s,()=>{
        for(let i=0;i<5;i++){
          c.rotate(tau/5);
          shape('M0 0C-7 -5 -4 -11 -.5 -9Q5 -11 3 -4L0 0Z',petals,'#89462492',.45);
          line('M0 0L-.5 -5','#c7713695',.75);
        }
        oval(0,0,2.4,2.4,'#bf661e');oval(0,-.6,1.3,1.3,'#ffefa8');
      });
    }
    function match() {
      const p=box(.6,.6,173.8,69.8,3,down(0,70,'#efc486','#be8452','#845330'),brown,1.2);
      box(3,4,169,63,2,'#e4b478','#774127');
      // A swallow crossing a vermilion sun over the foothills.
      box(7,8,104,55,2,'#305855','#8a4e30');
      box(9.5,10.5,99,50,1,null,'#efce87',.7);
      const label=shape('M13 17Q17 17 17 13H101Q101 17 105 17V54Q101 54 101 58H17Q17 54 13 54Z',
        down(13,44,'#f6d791','#ffdfa2','#db9b53'));
      clip(label,()=>{
        oval(63,35,19,19,'#c94d25','#99401d',.7);
        for(let n=0;n<6;n++) {
          line('M'+(n*4+7)+' '+(20+n*4)+'l14 0M'+(78+n*3)+' '+(19+n*4)+'l18 0','#feecb686',1);
        }
        shape('M12 45Q22 42 26 45Q39 49 46 48Q57 45 69 49Q82 44 92 45Q99 41 107 40V61H12Z','#69877a');
        shape('M9 45Q22 43 36 49L48 54Q77 51 89 48L108 45V61H9Z','#365953');
        line('M14 51L32 52L47 55M64 55Q82 54 93 50L107 49','#d8bb75',.8);
        shape('M24 50Q40 47 52 38Q34 40 20 20Q39 31 54 27L66 29Q76 20 82 28L90 30L81 32Q76 37 69 38Q75 42 98 40Q78 53 60 39Q49 49 38 55L46 45Z',
          '#1f3943','#182832',.8);
        shape('M39 34Q47 35 55 33L66 35Q68 39 60 37Q50 39 39 34','#f9dea1');
        shape('M70 33L80 30Q77 35 70 36Z','#c96132');
        line('M25 24Q45 34 57 30M67 39Q78 46 90 43M42 47L55 39','#94aeb0',.75);
        oval(77,28,1,1,rim);
      });
      box(115,9,53,53,1,'#5b2c1e','#ffe2a2');
      for(let i=0;i<11;i++)for(let j=0;j<10;j++){
        const x=118.5+j*4.85+i%2*2.1,y=12.5+i*4.6;
        oval(x,y+.5,1.7,1.8,'#d69e64');oval(x,y,1.6,1.5,rand()<.72?'#7c3d26':'#994e2a');
      }
      box(1,1,172,4,2,down(1,4,rim,'#da9455'));
      line('M4 1H170',rim,1.5);line('M4 68H171','#572a1dd9',1);
      grain(p,0,0,W,H,1.6);
    }
    function tea() {
      const p=box(5,14,185,151,8,across(5,185,'#54705d','#95ae7e','#bed397','#94b282','#81a27a','#678a6d','#485e51','#678067'),'#533d26',1.25);
      clip(p,()=>{
        box(4,17,187,146,0,down(17,146,'#36260ee0','#76512600','#ffeca508','#5c30103d'));
        for(let i=0;i<26;i++)box(8+rand()*168,25,1+rand()*4,133,0,rand()<.5?'#ffedac10':'#5630090c');
        line('M6 32H190M6 146H190','#e4ca83',1.7);
        line('M6 35H190M6 143H190','#395745',.8);
        line('M31 38L31 141M35 38L35 141','#ffeca349',1.8);
        line('M56 138Q74 79 143 47M82 91Q67 81 70 45M103 74Q131 83 154 129','#484026',2.8);
        line('M56 137Q74 79 143 46M81 91Q67 81 70 45M103 74Q131 83 154 129','#dfae62',.7);
        [[71,61,-2.6,.8],[76,78,-2.93,1],[74,72,-1.15,1],[103,74,-1.47,1.1],[125,56,-.22,1.16],
          [139,100,-.92,.81],[145,111,.02,.8],[147,116,1,.69],[61,120,2.99,1],[68,109,-2.69,1.04],
          [86,113,.97,.9],[94,121,-.24,1.04]].forEach(a=>leaf(...a));
        for(const [x,y,r] of [[129,93,17],[91,98,24]]){
          const o=oval(x,y,r*1.04,r,gradient(c.createRadialGradient(x-r*.37,y-r*.49,0,x,y,r),['#ffdc67','#ec9727','#d45c19','#a9471b']),'#714015');
          grain(o,x-r,y-r,2*r,2*r,2);
          shape('M'+x+' '+(y-r)+'l-6 -5 2 5 -4 1 6 1 4 3 -1 -4 5 -3 -5 1 -1 -4Z','#485129');
          oval(x-.42*r,y-.49*r,r*.14,r*.1,'#fff1be8c');
        }
        [[55,86,.73],[142,67,.85],[129,121,.7],[86,51,.6],[40,116,.71]].forEach(a=>blossom(...a,'#ffeabe'));
      });
      grain(p,3,15,188,149,1.6);
      gilded(4,158,187,10);gilded(1,1,193,20);gilded(.6,15,193.8,6);
      line('M5 1H190',rim,1.8);
    }
    function letters() {
      const p=box(4,11,255,73,2,down(12,71,'#d9b076','#c48e54'),brown);
      for(let i=0;i<9;i++){
        const y=76-8*i, x=1+rand()*7,b=252+rand()*5;
        box(x,y,b,7,1.5,down(y,7,'#e6c383','#fff3c1','#d2a56b','#ac7040'),brown,.75);
        for(let j=0;j<14;j++){
          const k=(j+i)%2?'#ad412b':'#374e66';
          const l=x+5+j*17.8+rand()*4;
          shape('M'+l+' '+(y+.5)+'h7l-3 5h-7Z',k);
        }
        line('M'+x+' '+(y+3)+'h'+b,'#ffefb855',.55);
      }
      grain(p,0,6,265,79);
      const top=shape('M10 1H251L263 15Q264 17 260 18H3Q1 16 2 14Z',down(1,16,'#fbe8b4','#dfb37a'),brown);
      line('M15 2L126 12L247 2M7 15H259','#b88a54',.72);
      for(let j=0;j<14;j++){
        const k=j%2?'#b84e37':'#3d5366', l=10+j*17.7;
        shape('M'+l+' 13h8l-3 3h-8Z',k);
      }
      box(203,2.4,30,9.7,1,'#f8dc9e','#9f8348',.6);box(204.5,3.4,27,7.7,1,'#52776b');
      line('M206 10Q212 3 219 8L224 5L230 10','#ffe1a2',1.1);
      oval(199,6,17,4,null,'#433327b8',.75);
      grain(top,4,1,260,16,2);
      for(const x of [79,86,196]){
        box(x+2,3,7,82,2,'#6d3b1d8c');
        box(x,.4,6,84,2,across(x,6,'#b2824d','#f6d38f','#a4693c'),brown,.7);
        for(let i=4;i<84;i+=4){
          line('M'+x+' '+i+'l5 -3','#a05f2b',.7);
          line('M'+(x+.3)+' '+(i+.7)+'l4 -2.6','#ffe4a1',.6);
        }
      }
      for(const d of ['M85 9Q61 4 60 11Q58 18 85 9L96 31','M85 10Q110 16 107 7Q103 2 85 10L64 21']){
        line(d,brown,3.8);line(d,'#d59954',2.5);line(d,'#ffde9f',.85);
      }
      oval(85,9,5,5,'#dca055',brown);
      line('M81 9L86 5M82 12L89 7','#f7cb85',1.2);
    }
    function books() {
      function book(x,y,b,t,lit,mid,dark,spine) {
        const p=box(x,y,b,t,3,down(y,t,lit,mid,dark),brown,1.3);
        if(spine){
          for(let i=1;i<t;i+=2)line('M'+(x+2)+' '+(y+i)+'h'+(b-4),'#53341d3b',.4);
          for(const offset of [9,24,b-28,b-13]){
            box(x+offset,y+1,3,t-2,1,down(y,t,'#fae095','#c79854','#8a542e'));
            line('M'+(x+offset+5)+' '+(y+3)+'v'+(t-6),'#c89c55',.85);
          }
          box(x+35,y+4,b-70,t-8,1,null,'#e7b464',.8);
          box(x+39,y+6,b-78,t-12,3,null,'#dbb275',.45);
          blossom(x+b/2,y+t/2,.85);
          for(let i of [-1,1]){
            leaf(x+b/2+i*10,y+t/2,i<0?Math.PI:0,.68,'#d8ad64',dark);
          }
        } else {
          const left=x+8;
          box(left,y+4,b-13,t-8,1,down(y+4,t-8,'#905b32','#efd39b','#f6deaa','#c29463'),brown);
          for(let i=6;i<t-5;i+=1.7) {
            const start=left+rand()*24;
            line('M'+start+' '+(y+i)+'l'+(b-18-(start-left)-rand()*14)+' '+(rand()-.5),'#8254317b',.48);
          }
          box(left-3,y+3,10,t-6,2,across(x+5,12,mid,dark,mid),dark);
          shape('M'+(x+b-49)+' '+(y+t*.5)+'h15l1 17 -9 -4 -7 5Z','#b8472b',brown,.55);
        }
        line('M'+(x+3)+' '+(y+1)+'h'+(b-6),lit,1.85);
        grain(p,x,y,b,t,1.8);
      }
      book(1,64,213,35,'#689082','#365e59','#173734',true);
      book(10,32,202,32,'#dfa35c','#b06b2e','#814424',false);
      book(3,1,205,31,'#b4b484','#6e7651','#3f4839',true);
      line('M7 1H204',rim,1.7);
    }
    function peonyBloom(x,y,s) {
      at(x,y,-.26,s,()=>{
        c.scale(1,.8);
        for(let ring=0;ring<4;ring++) {
          const count=[12,10,9,7][ring];
          for(let i=0;i<count;i++){
            at(0,0,tau*i/count+ring*.86+rand()*.16,(1-.208*ring)*(.9+.18*rand()),()=>{
              const color=down(-52,41,'#ffeabc',i%2?'#f3cb91':'#f9daa3','#d68952');
              shape('M0 -7Q-11 -12 -15 -24Q-23 -34 -17 -42Q-15 -48 -9 -48Q-7 -54 -2 -51Q5 -56 12 -49Q22 -47 20 -39Q22 -32 12 -24Q11 -17 0 -7Z',color,'#99442a',.72);
              line('M-14 -41Q-10 -46 -5 -44Q-1 -49 5 -46Q12 -49 17 -39M-15 -33Q-13 -27 1 -13Q9 -21 11 -26','#fff1c78c',1.2);
              for(let j=-3;j<4;j++) {
                line('M'+(j*1.1)+' -16Q'+j+' -23 '+(j*4.3)+' '+(-32-rand()*10),'#aa472349',.66);
              }
            });
          }
        }
        oval(0,0,8,8,'#ba6226');
        for(let i=0;i<24;i++){
          const a=i*2.4,r=2+rand()*10;
          const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
          line('M0 0L'+dx+' '+dy,'#f4b33f',.8);
          oval(dx,dy,1.45,1.55,i%3?'#f8c34f':'#ffea8d','#bc6a1e',.38);
        }
      });
    }
    function peony() {
      const body=box(3,10,274,155,6,down(10,154,'#80281b','#c74324','#c54321','#a6351c','#8c301b'),brown,1.3);
      clip(body,()=>{
        box(3,21,274,141,0,across(3,274,'#54201986','#ffde8c32','#f7b07800','#680d0e33','#530d1257'));
        box(12,28,256,120,6,null,'#f7b35d',1.1);
        box(16,32,248,112,4,null,'#f2c378',.6);
        for(const [x,y,a] of [[24,40,0],[256,40,Math.PI/2],[256,136,Math.PI],[24,136,-Math.PI/2]]){
          at(x,y,a,1,()=>{
            line('M-7 16H6V4H16V-6M-7 9H0V-1H9V-7','#efb65f',1.8);
          });
        }
        const inset=box(18,34,244,108,2);
        clip(inset,()=>{
          line('M24 135Q51 124 45 80Q41 58 60 42M50 113Q104 70 153 86Q204 96 230 45M166 83Q199 119 250 111M140 103Q105 108 79 140','#d58e3f',2);
          for(const [x,y,a,s] of [
            [46,93,-2.5,1.1],[44,72,-2,.72],[53,103,-.94,.85],[52,113,2.72,.84],[72,92,-2.19,1.35],
            [105,85,-2.61,1.68],[102,96,2.76,1.4],[110,83,-1.86,1.64],[111,90,2.15,1.5],[126,97,1.84,1.4],
            [160,65,-.86,1.15],[167,79,-.48,1.41],[168,86,.11,1.58],[157,105,.8,1.52],[189,101,.54,1.26],
            [211,106,-.52,1.13],[208,70,-1.52,.86],[214,112,1.01,.77],[227,110,-1.09,.71]
          ]) leaf(x,y,a,s,x%2?'#38544c':'#345a54','#eab17b');
          for(const l of [[59,62,.97],[63,112,1.25],[79,130,.87],[195,122,.8],[208,60,.75],[227,64,1.17],[242,91,.82],[230,115,1]])blossom(...l);
          peonyBloom(136,86,1.22);
        });
        box(4,22,268,137,0,across(4,268,'#5b1a1721','#ffeeca1f','#61381b00','#8b421222'));
        line('M6 24V154M273 23V154','#ffd29773',1.5);
      });
      grain(body,3,14,274,149,2);
      gilded(2,159,276,8);gilded(1,.9,278,19);
      box(1,6,278,13,1,down(6,13,'#eb8a3e','#b8431d','#aa321b','#922115'),brown);
      line('M2 9H278M2 15H278','#ecb561',.85);
      for(let i=9;i<278;i+=12)shape('M'+i+' 9l4 3 -4 3 -4 -3Z','#e8a352');
      gilded(1,17,278,5);
      line('M5 1H274',rim,1.65);
    }
    function spool() {
      const p=box(9,10,114,169,10,across(9,114,'#9d301d','#cf4930','#f46e42','#e25332','#c94126','#bb3825','#86251a'),brown,1.3);
      clip(p,()=>{
        for(let i=0;i<114;i++){
          const y=i*1.42+11+rand(),slope=rand()*14-7;
          const d='M8 '+y+'q51 '+(rand()*6+slope*.5)+' 117 '+slope;
          line(d,'#6f1d1275',1.28);
          line('M8 '+(y-.96)+'q55 '+(4+slope*.5)+' 117 '+slope,'#ffbc8086',.65);
        }
        for(let i=0;i<13;i++){
          const y=23+rand()*144;
          const d='M10 '+y+'Q65 '+(y+rand()*14-7)+' 124 '+(y+rand()*33-18);
          line(d,'#861c1680',2.6);line(d,'#ff977487',.89);
        }
        box(9,12,114,162,0,down(12,162,'#661d14a6',[.15,'#ff592200'],[.87,'#fc882100'],'#5e100c97'));
      });
      grain(p,9,12,114,160);
      for(const y of [1,166]){
        const cap=box(1,y,130,20,5,across(1,130,'#986139','#d4944c','#f3c076','#dba662','#ab6738','#754122'),brown,1.4);
        clip(cap,()=>{
          for(let i=0;i<54;i++){
            const x=1+rand()*128;
            line('M'+x+' '+y+'l'+(rand()*3-1)+' 19',i%2?'#6e2b1038':'#fff0b144',.8);
          }
          box(0,y,132,20,0,down(y,20,'#fff2aa91','#ffd6a200','#902d1220','#4a170a78'));
          line('M0 '+(y+4)+'h132','#fdda8c94',.8);
          line('M0 '+(y+17)+'h132','#68331798',1.1);
        });
        grain(cap,1,y,130,20,2);
      }
      line('M5 1H127',rim,1.7);
    }
    function chopstick() {
      const p=shape('M6 1H351Q354 1 354 4V16Q354 19 351 19L6 14Q1 14 1 8Q1 1 6 1Z',
        down(1,18,'#fee3a8','#e7ad58','#b5722c','#844022','#5c2a15'),brown,1.1);
      clip(p,()=>{
        for(let i=0;i<42;i++){
          const x=rand()*302, y=rand()*18;
          line('M'+x+' '+y+'l'+(rand()*90)+' '+rand(),i%3?'#6b2a1646':'#ffcf7882',.46);
        }
        const lac=down(1,18,'#df7854','#b94828','#782218','#46150d');
        box(273,0,81,20,0,lac);
        for(const x of [259,264,275,280,341,346])gilded(x,0,2,21);
        for(const x of [249,253,269])box(x,0,2,20,0,lac);
        for(const x of [291,304,317,330])blossom(x,9,.56);
      });
      grain(p,1,0,353,19);
      line('M5 1H352',rim,1.65);
    }
    function thimble() {
      const p=shape('M31 1H93Q104 1 106 11L119 128H5L18 11Q20 1 31 1Z',
        across(5,114,'#7d3b1c','#b77532','#f3b059','#fcd987','#d28a32','#be752d','#905321','#502c15','#ba8344'),brown,1.25);
      clip(p,()=>{
        box(4,1,116,128,0,down(1,128,'#fff2a49e','#fff2a400','#4b200f2b','#46260988'));
        for(let j=0;j<11;j++){
          const b=45+j*.85;
          for(let i=-8;i<9;i++){
            const a=(i+(j%2?.5:0))*.19;
            const x=62+Math.sin(a)*b,y=15+8.4*j+3*Math.cos(a);
            const r=3.7*Math.max(.13,Math.cos(a));
            oval(x,y+.3,r,3.99,'#ffe5a278');
            oval(x,y-.66,r*.93,3.62,down(y-5,7,'#3a1b0cca','#793712ed','#a75f2184'));
          }
        }
        box(8,4,107,112,0,across(7,114,'#9d520b00','#fff7b654','#ffcb4a00','#36170dab','#a4581400'));
        line('M8 106Q60 112 116 106M8 109Q60 115 116 109','#5733189e',1.2);
        line('M8 107Q60 113 116 107M8 124Q60 130 116 124','#ffe9988c',1.35);
      });
      grain(p,1,0,W,H,1.9);
      gilded(1,126,122,13);
      line('M28 1H96Q101 1 103 5',rim,1.7);
    }
    function rice(){
      oval(58,15,55,6,'#f6ddb2','#725033',1.1);
      oval(58,16,52,4,'#ae9468','#405778',1.2);
      for(const [x,y,a] of [[19,10,-.18],[44,8,.12],[70,8,-.15],[96,10,.22]]){
        at(x,y,a,.95,()=>{
          c.scale(.77,1);
          const p=shape('M-15 0C-15 -7 -6 -7 0 -7C7 -6 16 -5 16 0Q15 7 3 7C-3 7 -16 7 -15 0Z',
            down(-7,14,'#fffce1','#fff7d7','#ecd1a2','#c19967'),'#8a693c',.7);
          line('M-11 -3Q-7 -5 5 -5','#fffef7',2.2);
          line('M-12 3Q0 4 8 3','#c695633f',.94);
          grain(p,-15,-6,31,13,.7);
        });
      }
      box(34,29,48,4.4,2,'#f3dbac','#713c20',1.05);
      const p=shape('M1 14Q57 20 115 14Q108 31 58 31Q9 31 1 14Z',
        across(1,114,'#d1be93','#fffce0','#fff0c7','#dcbd8c','#997951'),'#663b23',1.08);
      line('M5 18Q51 25 111 18M15 23Q53 30 101 23','#2e5779',1.2);
      line('M3 14Q60 20 113 14','#fffbd3',1.7);
      for(let i=-6;i<7;i++)oval(58+7*i,23.3-i*i*.08,1.6,1.4,'#426a85');
      grain(p,1,14,114,19);
    }
    c.save();
    c.scale(w/W,h/H);
    c.lineJoin='round';c.lineCap='round';
    ({match,tea,letters,books,peony,spool,chopstick,thimble,rice})[type]();
    c.restore();
  };
})();
