/**
 * Old hillside houses. Paint once into the scenery layer at each crossing.
 * The ridge runs from left to right at y. Everything on it is behind the cat.
 */
function drawRoof(c, left, right, y, kind, seed = 1) {
  c.save()
  c.translate(left, y)
  c.lineCap = c.lineJoin = 'round'

  const { PI, sin, cos, floor, max, min } = Math
  let state = (Math.imul(left + 1967, 701) ^ Math.imul(seed + 43, 65537) ^ right) | 0
  const rnd = () => ((state = (Math.imul(1664525, state) + 1013904223) | 0) >>> 0) / 4294967296
  const num = (a,b) => a + (b-a)*rnd()
  const pick = list => list[floor(rnd() * list.length)]
  const w = right-left, h = Math.max(856,c.canvas.height/c.getTransform().d+46)-y, rest = kind === 'rest', home = kind === 'goal'
  const ink = '#071126', shade = '#0e1a31', sky = '#84bfd2'
  const wall = pick(['#203b55','#243754','#1d4056','#213349','#223952'])
  const grad = (x1,y1,x2,y2, ...colors) => {
    const g = c.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((col,i) => g.addColorStop(i/(colors.length-1), col))
    return g
  }
  function box(x,y,w,h,col) {
    c.fillStyle = col
    c.fillRect(x,y,w,h)
  }
  function oval(x,y,w,h,col,rot = 0) {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x,y,w,h,rot,0,2*PI)
    c.fill()
  }
  function glow(x,y,r,col) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col)
    g.addColorStop(1,col.slice(0,7)+'00')
    box(x-r,y-r,r*2,r*2,g)
  }
  function path(col,weight,pts) {
    c.beginPath()
    c.moveTo(pts[0],pts[1])
    for (let i=2; i<pts.length; i+=2) c.lineTo(pts[i],pts[i+1])
    if (weight) {
      c.strokeStyle = col
      c.lineWidth = weight
      c.stroke()
    } else {
      c.fillStyle = col
      c.closePath()
      c.fill()
    }
  }
  const line = (col,width,...p) => path(col,width,p)
  const poly = (col,...p) => path(col,0,p)
  function arc(col,weight,x,y,mx,my,ex,ey) {
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(mx,my,ex,ey)
    c.strokeStyle = col
    c.lineWidth = weight
    c.stroke()
  }
  function wash(x,y,w,h,count,light='#95cdeb12',dark='#03102730') {
    for (let i=0; i<count; ++i) {
      const a=x+rnd()*w, b=y+rnd()*h
      const len=min(x+w-a, num(1,15))
      line(rnd()<.5?light:dark,num(.65,2.4),a,b,a+len,b+num(-1,1))
    }
  }

  // Wire ribs, two silk end bands, gold fringe, and long hand-tied threads.
  function lantern(x,y,s) {
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    glow(0,0,85,'#ff691c5b')
    glow(0,0,43,'#ff56158c')
    line(ink,2,0,-39,0,-23)
    line('#bf5422',1.5,0,20,0,44)
    for (let i=-3; i<=3; i++) {
      line(i%2?'#8b251c':'#e0371a',1.2,i*.3,33,i+1,49+rnd()*6)
    }
    oval(0,31,3.5,3,'#721520')
    line('#ffb836',2,-2.4,31,2,31)
    oval(0,0,22,25,'#5a1626')
    const g = c.createRadialGradient(-2,-3,1,0,0,25)
    ;['#ffd15a','#ff8723','#f03b15','#aa1820'].forEach((v,i) => g.addColorStop(i/3,v))
    oval(0,0,21,24,g)
    for (let i=-2; i<=2; i++) {
      arc('#b5171577',1.05,i*3,-22,i*15,0,i*3,22)
    }
    for (let i=-18; i<=18; i+=3) {
      const a=20*Math.sqrt(1-i*i/560)
      arc('#9b1b154d',.85,-a,i,a*.15,i+3,a,i)
    }
    for (const dy of [-24,20]) {
      box(-9,dy,18,5,'#501619')
      box(-8.3,dy+1,16,1.4,'#ee932c')
    }
    arc('#ffe995aa',1.4,-19,-7,-17,-14,-11,-17)
    c.restore()
  }

  // Warm light falls on nearby plaster and the edges of the grille.
  function windowBay(x,top,width,height,attic = false) {
    const base=top+height, panes = max(2,Math.round(width/35)), span=width/panes
    const shadeType = Math.floor(rnd()*3)
    glow(x+width*.5,top+height*.5,width*.92,attic?'#ff872289':'#ee772447')
    box(x-9,top-8,width+18,height+18,'#070e1fc9')
    box(x-5,top-5,width+10,height+10,attic?'#411e20':'#15243a')
    box(x-1,top-1,width+2,height+2,'#fc9d3c')
    const paper=attic
      ? grad(x,top,x,base,'#d76221','#ffb33f','#ffe8a5','#ffbb4b')
      : grad(x,top,x,base,'#853521','#dd7531','#ffcd7b','#c6642b')
    box(x,top,width,height,paper)
    for (let j=0; j<panes; ++j) {
      const a=x+j*span
      box(a,top,span,height,pick(['#fff2a722','#bd45192d','#a1361638','#f9f0a715']))
      if (!attic && (shadeType === 0 || (shadeType === 1 && j%2))) {
        const length = num(27,56)
        box(a,top,span,length,'#58212a69')
        for (let v=0; v<length; v+=4) {
          line('#923d1e99',2,a+1,top+v,a+span-1,top+v)
          line('#ffbc655b',1,a+1,top+v+1,a+span-1,top+v+1)
        }
        line('#4e2726',2.4,a,top+length,a+span,top+length)
      } else if (!attic && shadeType === 2 && (j === 0 || j === panes-1)) {
        const dir = j===0?1:-1
        const edge = j===0?a:a+span
        for (let k=0; k<3; k++) {
          const d=span*(.96-k*.24)*dir
          poly('#57212c57',edge,top,edge+d,top,edge+d*.85,top+25,
            edge+d*.59,top+47,edge+d*.28,base-34,edge+d*.66,base,edge,base)
        }
      }
      line('#7d361b55',1,a+1,top,a+1,base)
      if (j) {
        box(a-2,top,4,height,attic?'#662619':'#2c1c25')
        box(a+2,top,1.2,height,'#ffd072')
      }
      if (!attic || j===0 || j===panes-1) {
        box(a+span/2,top,1.6,height,'#612a1fb9')
        line('#752f20',1.8,a+2,top+14,a+span-2,top+14)
        line('#752f20',1.8,a+2,base-16,a+span-2,base-16)
      }
    }
    wash(x,top,width,height,80,'#ffffca25','#951c0f0f')
    box(x-1,top+height*.52,width+2,3,attic?'#803120':'#452127')
    box(x-5,base+1,width+10,6,ink)
    box(x-7,base+1,width+14,2.3,'#ad6340')
    box(x-3,top-5,width+6,3,'#39232a')
    box(x-4,top-1,width+8,10,grad(0,top,0,top+10,'#7c2308aa','#bc2b0000'))
    if (attic) glow(x+width*.5,base-40,width*.54,'#ffdc6838')
    else box(x-2,top-1,width+4,height+2,grad(0,top,0,base,'#10122555','#41142011','#301a2b88'))
  }

  function pot(x,bottom,s,warm=false) {
    c.save()
    c.translate(x,bottom)
    c.scale(s,s)
    const rim=warm?'#ffc268':'#77acae', leaf=warm?'#465639':'#16535b'
    oval(0,-.8,17,2.9,'#0b0d2288')
    poly('#140f21',-14,-20,14,-20,10,0,-10,0)
    poly(grad(-12,-18,10,-15,'#773829','#5c2a28','#1a1523'),-12,-18,12,-18,9,-2,-8,-2)
    line('#a55536',1.3,-10,-17,-8,-4)
    box(-14,-20,28,4,'#703429')
    line(rim,1.5,-14,-20,8,-20)
    for (let i=0; i<14; i++) {
      const dx=num(-25,25),dy=num(-50,-27)+Math.abs(dx)*.35
      arc(ink,1.8,0,-20,dx*.35,dy,dx,dy)
      const a=dx*.05
      oval(dx,dy,3+rnd()*3,9+rnd()*6,ink,a)
      oval(dx-.3,dy-1.2,3.8,9,pick([leaf,shade,'#0d303b']),a)
      if (i%2) line(i%3?leaf:rim,1,dx,dy,dx+sin(a)*8,dy-cos(a)*8)
    }
    c.restore()
  }

  // Taper the perspective on every pan. Glazed ridges carry the highlights.
  function tiles(l,r,top,depth,small=false) {
    const e=top+depth, n=Math.round((r-l)/(small?17:25)), step=(r-l)/n
    const size = small ? .68 : 1, rake = home?-1:1
    const start = l, end = r
    const shift = small?0:rake*11
    const at = i => (l+r)*.5+(i/n-.5)*(r-l-(small?12:31))+shift
    box(l+4,e-3,r-l-8,12*size,ink)
    box(l+5,e+4*size,r-l-10,2.5*size,'#173149')
    poly(ink,l,top,r,top,r,e,l,e)
    poly('#13243c',l+2,top+4,at(0)+1,top+4,l+2,e-4)
    poly('#13243c',r-2,top+4,at(n)-1,top+4,r-2,e-4)
    for (let j=1; j<=3; ++j) {
      const t=(j-.5)/3,v=top+depth*t
      line('#28516b',1.5,l+2,v,l+(at(0)-l)*(1-t),v)
      line('#28516b',1.5,r-2,v,r+(at(n)-r)*(1-t),v)
    }
    const bands = small?2:3
    for (let i=0; i<n; ++i) {
      const a=at(i), b=at(i+1), x=l+i*step
      const glaze=grad(a,top,x,e,'#307b91',pick(['#1d4b69','#285c76','#245972']),'#1e4a62','#103049')
      poly(glaze,a,top,b,top,x+step,e,x,e)
      for (let j=1; j<=bands; ++j) {
        const t=j/bands,v=top+depth*t, lx=a+(x-a)*t,rx=b+(x+step-b)*t
        arc('#071b34',1.5*size,lx,v-2,(lx+rx)*.5,v+4*size,rx,v-2)
        arc('#5097b18c',1.5*size,lx+3,v-3,(lx+rx)*.5,v+.7,rx-4,v-3)
        line('#8ebad327',num(.7,2),lx+5,v-6,lx+10,v-8,lx+14,v-7)
      }
    }
    for (let i=0; i<=n; i++) {
      const x=l+i*step,a=at(i)
      // Raised barrel tiles and the rounded, patterned cap at each end.
      line(ink,10*size,a,top+4,x,e)
      line('#0c354e',7.5*size,a,top+3,x,e)
      line(pick(['#488fa3','#39748d','#367e97']),3.7*size,a-1,top+2,x-1,e-3)
      for (let j=0; j<bands; j++) {
        const t=j/bands,v=top+depth*t, lx=a+(x-a)*t
        const delta = (x-a)/bands
        line(j?'#6fa6b8':'#89ccda',num(1,2)*size,lx-.7,v+3,lx+delta*.55-1,v+depth/bands*.65)
        if (j) {
          arc(ink,1.2,lx-4*size,v,lx,v-3,lx+4*size,v)
          arc('#5696ab',1.3,lx-3*size,v-1,lx,v-4,lx+2*size,v-2)
        }
      }
      oval(x,e,5.8*size,5.7*size,ink)
      oval(x,e-.6,4.2*size,4.3*size,'#346b83')
      oval(x+.6,e+.2,3.4*size,3.4*size,'#112742')
      oval(x,e,1.2*size,1.4*size,'#648b99')
    }
    wash(l+12,top+4,r-l-24,depth-8,(r-l)*.35)
    // The game's walkable line, anchored to the actual jump and landing plane.
    box(start,top,end-start,7.6*size,ink)
    box(start,top,end-start,5.6*size,'#336581')
    line(small?'#eab377':sky,2.6*size,start,top+.8,end,top+.8)
    for (let x=l+3; x<r-1; x+=num(21,35)) {
      line('#cbf7f7d4',1.45,x,top+.4,min(r,x+num(6,17)),top+.4)
      line('#071c3194',1.3,x-1,top+1,x-1.8,top+5)
    }
    for (const x of [l,r]) {
      oval(x,top+3,4.5*size,5.6*size,ink)
      oval(x-1,top+2,3.3*size,4*size,'#578ea3')
      oval(x-1.4,top+1.5,1.4*size,1.7*size,'#cef8f1')
    }
  }

  const eave = rest?43:53, edge=rest?10:15
  box(edge, eave,w-2*edge,h-eave,ink)
  const plaster = grad(0,eave,0,h,ink,wall,shade,'#071225')
  box(edge+2,eave,w-2*edge-4,h-eave,plaster)
  box(edge+1,eave,7,h-eave,'#2c5369')
  box(w-edge-11,eave,9,h-eave,'#0c1b31')
  for (let j=0; j<34; ++j) {
    const a=num(edge+5,w-edge-16),b=num(eave,h)
    box(a,b,num(2,11),num(8,45),'#08132924')
  }
  wash(edge+4,eave,w-2*edge-8,h-eave,(h-eave)*w*.005)
  for (let v=eave+100; v<h; v+=126) {
    line('#132338',1.5,edge,v,w-edge,v+1)
    line('#31546c93',1,edge,v+1,w-edge,v+2)
  }
  box(edge,eave,w-edge*2,44,grad(0,eave,0,eave+44,'#02071a','#04122400'))
  for (let x=edge+13; x<w-edge; x+=42) {
    poly(ink,x-9,eave,x-7,eave+19,x,eave+26,x+6,eave+21,x+6,eave)
    line('#2d4860',1.3,x-7,eave+15,x-5,eave+20,x,eave+23)
  }
  const front = home?edge+24:w-edge-24
  const away = home?1:-1
  // Iron gutter and a thin electrical conduit in the shadow beneath the tiles.
  line('#07152a',10,front-5*away,eave,front,eave+24,front,h)
  line('#294865',4,front-6*away,eave,front-2,eave+25,front-2,h)
  line('#517a8c',1,front-4,eave+23,front-4,h)
  for (let i=eave+36; i<h; i+=74) {
    box(front-6,i,13,6,ink)
    box(front-6,i,12,1.5,'#46677a')
  }
  if (rest) {
    const width=w-74
    windowBay(21,eave+51,width,88)
    box(15,eave+143,width+15,10,ink)
    box(15,eave+142,width+13,2,'#5b6b75')
    if (rnd()<.6) pot(40,eave+142,.65,true)
  } else {
    const width=pick([126,146,164]), win=home?92:w-width-109
    windowBay(win,eave+51,width,111)
    const sill=eave+166
    box(win-18,sill,width+36,15,ink)
    box(win-17,sill,width+34,3,'#506077')
    pot(win+width-6,sill,.77,true)
    pot(win+width-38,sill,.55,true)
    if (!home) pot(win-8,sill,.8)
    for (let x=win-15; x<=win+width+15; x+=17) {
      line('#081329',3,x,sill-34,x,sill)
      line('#977b57',.85,x+1,sill-33,x+1,sill-4)
    }
    box(win-19,sill-36,width+38,5,ink)
    box(win-19,sill-36,width+38,1.2,'#ffd691')
    // A slack loop of insulated wire, clipped beneath the eave.
    arc(ink,3,front,eave+17,front+60*away,eave+72,front+137*away,eave+10)
    arc(ink,1.6,front+1,eave+19,front+70*away,eave+47,front+135*away,eave+14)
    if (!home) {
      line('#100f20',4,w-103,eave+25,w-57,eave+25)
      lantern(w-75,eave+54,.8)
    } else if (rnd()<.52) {
      line(ink,4,front+6,eave+33,front+56,eave+33)
      lantern(front+30,eave+59,.72)
    }
  }

  if (home) {
    // A bright attic with open wood shutters, facing the last stretch of roof.
    const cx=1370-left
    glow(cx,-52,175,'#ffa73e4b')
    box(cx-88,-107,191,110,ink)
    box(cx-82,-105,171,109,grad(cx-82,-40,cx+89,-40,'#452027','#994224','#341624'))
    for (let x=cx-80; x<cx+90; x+=12) {
      line('#231423',2,x,-102,x,0)
      line('#da6634',.75,x+2,-98,x+2,0)
    }
    windowBay(cx-66,-96,134,84,true)
    box(cx-76,-12,151,8,'#591e16')
    box(cx-76,-12,151,2,'#ffcb6b')
    for (const side of [-1,1]) {
      const u=cx+side*71
      box(u-4,-107,8,107,ink)
      line('#f68735',1.6,u-side*4,-99,u-side*4,-7)
      poly('#2d1924',u+side*5,-100,u+side*22,-94,u+side*22,-7,u+side*5,-12)
      for (let v=-92; v<-14; v+=8) {
        line('#934327',1.6,u+side*6,v,u+side*20,v+4)
      }
      line('#e87431',1.6,u+side*5,-93,u+side*5,-14)
    }
    tiles(cx-126,cx+119,-142,29,true)
    box(cx-113,-107,212,4,'#401920')
    line('#d47b38',1.4,cx-110,-103,cx+95,-103)
    line(ink,5,cx-136,-105,cx-91,-105,cx-91,-78)
    line('#eb8748',1.4,cx-134,-103,cx-98,-103)
    line(ink,4,cx-123,-105,cx-94,-81)
    lantern(cx-123,-70,.93)
    pot(cx+62,-6,.77,true)
  } else if (!rest) {
    const mast=left<0?38-left:38
    const aerial = seed%3 !== 2
    const height = aerial ? 127 : 86
    line(ink,4,mast,-height,mast,1)
    line('#6597aa',1,mast-1.5,-height,mast-1.5,1)
    arc(ink,1.8,mast,-72,mast-46,-36,mast-107,-68)
    if (aerial) {
      line(ink,3.2,mast-45,-107,mast+34,-114)
      for (let i=0; i<5; ++i) {
        const x=mast-34+i*14, b=-106-i*1.4
        line(ink,2.3,x-4,b-11,x+4,b+8)
        line('#6b9daf',.8,x-4.9,b-11,x+3,b+7)
      }
      arc(ink,2.5,mast+3,-97,mast+14,-61,mast,-39)
    } else {
      line(ink,5,mast-47,-82,mast+5,-82)
      line(ink,4,mast-24,-82,mast,-60)
      line('#91bdca',1,mast-47,-84,mast+5,-84)
      lantern(mast-22,-57,.62)
    }
    pot(mast-24,-1,aerial ? .86 : .5)
    pot(mast+5,-1,aerial?1.1:.76)
  }
  tiles(0,w,0,eave)
  c.restore()
}
