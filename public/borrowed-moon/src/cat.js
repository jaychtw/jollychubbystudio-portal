/**
 * The cat. All coordinates are measured from the ground between the paws.
 * One walking cycle covers 1.55 ear heights. Leap and landing use a 0…1 phase.
 */
function drawCat(ctx, x, y, size, facing = 1, pose = 'idle', t = 0, phase = 0) {
  const c = ctx, { sin, cos, PI, hypot, min, max } = Math, tau = PI * 2
  const walking = pose === 'walk', sitting = pose === 'sit', asleep = pose === 'sleep'
  const flying = pose === 'leap', landed = pose === 'land'
  const p = phase % 1, stride = p * tau, a = min(1, max(0, phase))
  const breathe = sin(t * 3.15)
  const spring = landed ? sin(a * PI) * (1 - a) * 1.8 : 0
  const reach = flying ? sin(PI * a) : 0
  const rise = walking ? -2.15 * cos(2 * stride - .8) : asleep ? breathe * .85 : 1.2 * breathe
  const far = '#253249', ink = '#080c19', coat = '#101729', shade = '#161f35'
  const rim = '#7eb6c9', edge = '#507595', gleam = '#ffe1aa'
  const red = '#ee3622', silk = '#ff7638', wine = '#99172b', thread = '#ffae51'
  c.save()
  c.translate(x, y)
  c.scale((facing < 0 ? -1 : 1) * size / 100, size / 100)
  c.lineJoin = c.lineCap = 'round'
  const begin = (x,y) => { c.beginPath(); c.moveTo(x,y) }
  const line = (x,y) => c.lineTo(x,y)
  const quad = (...args) => c.quadraticCurveTo(...args)
  const curve = (...args) => c.bezierCurveTo(...args)
  const stroke = (color,w) => { c.strokeStyle = color; c.lineWidth = w; c.stroke() }
  const fill = color => { c.fillStyle = color; c.fill() }
  function oval(x,y,w,h,col,r=0) {
    c.beginPath(); c.ellipse(x,y,w,h,r,0,tau); fill(col)
  }
  // Smooth variable-width ink stroke. Each station carries a half-width.
  function brush(stations, color, outline, width = 1.7) {
    const n = stations.length
    for (let side = 1; side >= -1; side -= 2) {
      let lastX, lastY
      for (let k=0; k<n; k++) {
        const j = side > 0 ? k : n-1-k
        const [x,y,w] = stations[j], u = stations[max(0,j-1)], v = stations[min(n-1,j+1)]
        const dx = v[0]-u[0], dy = v[1]-u[1], s = side*w/(hypot(dx,dy)||1)
        const xx = x - dy*s, yy = y + dx*s
        if (k === 0) { if (side>0) begin(xx,yy); else line(xx,yy) }
        else quad(lastX,lastY,(lastX+xx)/2,(lastY+yy)/2)
        lastX=xx; lastY=yy
      }
      line(lastX,lastY)
    }
    c.closePath()
    if (outline) stroke(outline,width)
    fill(color)
  }

  // Skeleton. The torso dips between weight transfers and lengthens in flight.
  const sx = asleep ? 12 : sitting ? 3 : 28 + reach*9 + spring*6
  const sy = asleep ? -29 + rise : sitting ? -52 - rise : -51 - rise + spring*16 + reach*2
  const hx = asleep ? -19 : sitting ? -21 : -34 - reach*10
  const hy = asleep ? -23 + rise : sitting ? -24 : -51 - rise*.7 + spring*10
  const nx = asleep ? 20 : sitting ? 11 : sx + 17 + reach*3
  const ny = asleep ? -24 : sitting ? -68-rise : sy - 16 + reach*6 + spring*3 - (walking ? cos(stride*2+1) : 0)

  // Tail, curling counter to the wave of the scarf.
  const swish = sin(2.15*t), curl = sin(2.15*t-1.35)
  function tail() {
    let path
    if (sitting || asleep) {
      const d = asleep ? 0 : 1
      path = [[hx-9,-25,0],[hx-18,-28,5.3],[hx-26,-25,6.5],[hx-30,-13,7],
        [hx-23,-8,6.6],[hx-12,-6.8,6.5],[3,-6,6],[19,-6.5,5.5],
        [28,-8+swish*d*2,5],[33,-12+swish*d*2,4],[35,-16+swish*d*2,0]]
    } else {
      const roll = walking ? sin(stride-2)*6 : 0
      const d = swish*7+roll, top = -99+curl*6+spring*24+(walking?9:0)
      path = [[hx-8,hy,6],[hx-23,hy-4,6.5],[hx-39,hy+3,7],[hx-56,hy+6,7],
        [-104+d*.35,-51+spring*7,6.6],[-112+d,-70+spring*13,6],[-110+d,top+4,6],
        [-122+d,top-3,5.5],[-132+d,top+3,5],[-133+d,top+10+curl*4,3.5],
        [-132+d,top+13+curl*4,0]]
      if (flying) {
        const q = cos(PI*a), s = Math.sqrt(reach)
        path = path.map(([x,y,w],i) => {
          const u = i/10
          const tx = hx - 9 - 98*u
          const ty = hy + (23*q-5)*sin(PI*u*.83) - 8*sin(u*5+a*7)
          return [x+s*(tx-x),y+s*(ty-y),w]
        })
      }
    }
    brush(path,coat,sitting || asleep ? edge : rim,3)
    brush(path.map(([x,y,w])=>[x,y+1,w*.73]),ink)
  }
  if (!sitting && !asleep) tail()

  // Opposite pairs follow lateral-sequence footfalls. During stance the paw
  // moves in world lock. During swing the wrist folds under the chest.
  function leg(front,near) {
    const X = front ? sx : hx, Y = front ? sy : hy
    const q = (p+(near ? 0 : .5)+(front ? .65 : 0))%1
    const swing = max(0,(q-.59)/.41)
    const lift = walking ? sin(swing*PI) : 0
    let dx = walking ? (q < .59 ? (.295-q)*155 : -45.725*cos(swing*PI)) : 0
    let footX = X + dx + (front ? 6 : -6) + (near ? -3 : 4)
    let footY = (near ? -4 : -5.5) - lift*12
    let tilt = lift * (.9 - swing) * 1.6
    if (flying) {
      if (front) {
        footX = X + 6 + 9*a + 46*reach + (near ? -3+5*reach : 4-11*reach)
        footY = (near ? -4 : -5.5) - reach*(near ? 17 : 26)
        tilt = -.2*reach
      } else {
        footX = X - 6 - 5*a - 46*reach - 18*sin(tau*a) + (near ? -3 : 4)
        footY = (near ? -4 : -5.5) - reach*(near ? 21 : 29)
        tilt = .6*reach
      }
    } else if (landed) {
      footX += (front ? 9 : -5)*(1-a)
    } else if (sitting) {
      footX = 10 + (near ? -5 : 5)
    }
    const color = near ? ink : far
    if (front) {
      const elbowX = X - (sitting ? 4 : 6) + (footX-X)*.45 - lift*4
      const wristX = footX - 2 + lift*4 - reach*6
      brush([[X+dx*.15,Y,10],[elbowX,Y*.62+footY*.38,7.5],
        [wristX,footY-7-lift*5+reach*5,4.7],[footX,footY,4]],color,near ? '#394e6b' : '#415674')
    } else {
      const kneeX = X + 12 + (footX-X)*.52
      const heelX = footX*.72 + X*.28 - 11 - lift*8
      brush([[X+dx*.10,Y,14],[kneeX,Y*.58+footY*.42,12],
        [heelX,Y*.32+footY*.68-4,6],[footX-3,footY-4,4.6],
        [footX,footY,4.2]],color,near ? '#394e6b' : '#415674')
    }
    oval(footX+2.5,footY,7,4.1,color,tilt)
    begin(footX+5,footY-3); quad(footX+9,footY-2,footX+9,footY+1); stroke(edge,1.4)
  }
  if (!asleep) {
    if (!sitting) leg(false,false)
    leg(true,false)
  }
  // Torso and ruff. Upper contour catches the sky.
  begin(hx-20,hy+2)
  curve(hx-20,hy-31,sx-21,sy-6,sx+5,sy-22)
  line(sx+16,sy-14)
  curve(sx+28,sy+3,sx+12,sy+28,sx+3,sy+27)
  quad((sx+hx)/2,sy+22,hx-2,hy+22)
  quad(hx-22,hy+20,hx-20,hy+2)
  c.closePath(); stroke(edge,2); fill(ink)
  begin(hx-19,hy-3); curve(hx-15,hy-29,sx-23,sy-8,sx+4,sy-22)
  quad(sx-17,sy+1,hx-19,hy-3); fill(shade)
  begin(hx-18,hy-8)
  curve(hx-9,hy-28,sx-17,sy-8,sx+4,sy-22); stroke(rim,1.9)
  if (sitting || asleep) {
    if (!asleep) leg(true,true)
    oval(hx-1,hy+3,23,20,coat)
    begin(hx-22,hy+3); curve(hx-22,hy-17,hx+2,hy-21,hx+15,hy-10); stroke(edge,1.7)
    oval(hx+10,-7,16,6.7,ink)
    tail()
  } else {
    leg(false,true); leg(true,true)
    oval(hx,hy+1,15,14,ink)
    oval(sx,sy+3,12,13,ink)
  }

  // Silk streams in delayed waves. Each tail has a gold woven bar at its end.
  const kx = nx - 24, ky = ny + 9
  function ribbon(length, angle, offset, color) {
    const wave = (walking ? t*7 : t*4) + offset
    const strip = []
    for (let i=0; i<=16; i++) {
      const u=i/16
      strip.push([kx-length*u, ky + angle*u + sin(u*7-wave)*8*u - sin(PI*u)*6,
        (4.3 + 2*u) * (i===16 ? .2 : 1)])
    }
    brush(strip,color,wine,2)
    brush(strip.map(([x,y,w])=>[x,y+w*.5,w*.4]),color===red ? '#cb241a' : wine)
    const [X,Y] = strip[13]
    begin(X+1,Y-4.5); line(X-1,Y+4.5); stroke(thread,2)
    brush(strip.map(([x,y,w],i)=>[x,y-w*.72,1.25*sin(PI*i/16)]),silk)
  }
  if (!asleep) {
    ribbon(sitting ? 44 : 63, sitting ? 12 : -4, 1.1, '#bf1d28')
    ribbon(sitting ? 59 : 78, sitting ? -9 : -21-reach*6, 0, red)
  } else {
    brush([[3,-16,6],[-13,-21,6],[-25,-30,6],[-39,-29,5],[-47,-22,1]],red,wine,1.5)
    begin(-37,-33); line(-34,-26); stroke(thread,2)
  }
  c.save(); c.translate(nx,ny)
  c.rotate(asleep ? .24 : (sitting ? -.19 : -.05) + reach*.14 + spring*.2 +
    (walking ? sin(stride*2)*.035 : sin(t*1.9)*.046))
  if (!asleep) {
    begin(-23,4); quad(-6,15,13,12); line(10,23)
    quad(-8,27,-27,13); c.closePath(); stroke(wine,3); fill(red)
    begin(-24,12); quad(-8,22,10,20); stroke(silk,2.6)
    oval(-23,10,8.5,7,wine); oval(-25,8,7,6,red)
    begin(-30,8); quad(-28,2,-23,4); stroke(silk,2)
    const bx = 6 + (walking ? sin(stride*2)*2 : 0)
    oval(bx,25,4.4,4.8,'#e59639')
    oval(bx-1,23.5,2.5,2.5,'#ffe9a1')
    oval(bx,27,1.2,1.5,'#803e21')
  }
  // Face is turned slightly towards the viewer, even when running.
  const flick = 7*Math.pow(max(0,cos(t*2.3)),36)*sin(t*14)
  const ear = asleep ? -7 : flick - reach*6
  begin(5,-18); quad(11,-26,20,-31+ear*.25)
  quad(23,-20,20,-8); c.closePath(); stroke(rim,2.5); fill(coat)
  begin(10,-18); line(18,-26+ear*.25); line(18,-13); fill('#a14d52')
  begin(-22,-8)
  quad(-27,-23,-23+ear,-34-ear*.62)
  quad(-13,-31,-6,-21)
  quad(17,-25,23,-9)
  quad(24,-3,27,1)
  quad(26,17,7,18)
  quad(-12,20,-21,10)
  line(-26,10); line(-23,6); line(-29,5)
  quad(-22,2,-22,-8); c.closePath(); stroke(edge,2); fill(ink)
  begin(-22,-8); quad(-26,-22,-23+ear,-34-ear*.62)
  quad(-11,-29,-6,-21); quad(11,-24,17,-16); stroke(rim,2)
  begin(-19,-13); quad(-23,-21,-21+ear*.65,-29-ear*.46)
  quad(-15,-25,-11,-19); fill('#9c4350')
  begin(-18,-11); line(-19,-18); line(-14,-15); line(-13,-18); line(-10,-16); fill(shade)
  begin(-20,-5); quad(-18,-17,-4,-18); line(-14,-12); line(-12,-11); fill(coat)
  begin(-24,-14); quad(-25,-24,-23+ear,-34-ear*.62); stroke(gleam,1.3)
  begin(21,-23+ear*.25); quad(22,-15,21,-13); stroke(gleam,1.5)
  begin(23,-8); quad(24,-3,27,1); quad(26,9,22,12); stroke('#e9ae6f',1.6)
  const blink = asleep ? 0 : min(1,(1-cos(1.68*t+1))*80)
  function eye(X,Y,W) {
    if (blink<.18) {
      begin(X-W,Y); quad(X,Y+4,X+W,Y-.6); stroke('#d9ba8d',1.7)
      return
    }
    oval(X,Y,W,7.3*blink,'#e9932f')
    oval(X,Y-.7,W-.35,6.8*blink,'#ffe28b')
    const dx = asleep ? 0 : (sitting ? -.2 : W*.30)
    oval(X+dx,Y-1,2.5,5.5*blink,ink)
    oval(X+dx-1,Y-3,1.55,1.55*blink,'#fffbe0')
  }
  eye(-1,-2,6.8); eye(18.6,-3,4.8)
  begin(9,5); line(15,4.5); quad(12.5,10,9,5); fill('#ff9a7b')
  begin(7,10); quad(10,12,12,8); quad(14,11,16,9); stroke('#656983',1)
  begin(1,8); quad(-9,5,-21,6); stroke('#7792a7',1.2)
  begin(1,10); quad(-12,10,-23,15); stroke('#7792a7',1)
  begin(20,6); line(35,2); stroke('#9cb6c3',1.1)
  begin(21,8); line(34,10); stroke('#9cb6c3',1)
  c.restore()
  c.restore()
}
