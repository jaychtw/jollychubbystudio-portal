/* Little sounds of the harbour. Render short PCM buffers only when needed.
   The two shores loop at different times, so the surf never quite repeats. */
const foley = (() => {
  const hz = 24000, tau = Math.PI * 2, {sin, exp, min, max} = Math
  const noise = () => Math.random()*2 - 1
  const clamp = v => max(0,min(1,v))
  const pulse = t => sin(Math.PI * clamp(t))**2
  let ctx, master, volume = 1, paused = false, shores = false, lastReady = -1
  const bank = new Map()

  function render(length, sample, onReady) {
    const b = ctx.createBuffer(1,Math.ceil(length*hz),hz)
    const data = b.getChannelData(0)
    // Build long ambience in small slices between input events.
    let i = 0
    function fill() {
      const end = onReady ? min(i+12000,data.length) : data.length
      for (;i<end;i++) data[i] = sample(i/hz)*min(1,i/44,(data.length-1-i)/260)
      if (i<data.length) setTimeout(fill,8)
      else if (onReady) onReady(b)
    }
    fill()
    return b
  }

  function send(buffer, pan, loop=false, rate=1) {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = rate
    src.loop = loop
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner()
      p.pan.value = max(-1,min(1,pan)) * .74
      src.connect(p)
      p.connect(master)
    } else src.connect(master)
    src.start()
  }

  function shore(side) {
    const length = side<0 ? 14.3 : 18.7
    const bugs = side<0 ? [1.5,2.1,2.94,9.4,10.2] : [6,6.9,13.9,14.63,15.2]
    const hzBug = side<0 ? 3610 : 4090
    let low=0, mid=0, high=0, dc=0, bug=0
    return render(length,t=>{
      const n=noise()
      low += .058*(n-low)
      dc += .023*(low-dc)
      mid += .175*(n-mid)
      high += .34*(n-high)
      const breeze = .067 + .023*sin(t*1.41+side) + .01*sin(t*3.18)
      const tide = .5 + .5*sin(t*(1.02+.08*side) + side + .46*sin(1.76*t))
      const surf = (.009+.074*tide*tide)*(mid-low) + .016*tide*(high-mid)
      if (bug<bugs.length && t > bugs[bug]+.29) bug++
      const u = t-bugs[bug]
      const cricket = u>0 && u<.29
        ? .009*pulse(u/.29)*pulse((u*21)%1)*sin(tau*hzBug*u+.7*sin(tau*42*u)) : 0
      return ((low-dc)*breeze + surf + cricket)*min(1,t/1.3,(length-t)/1.3)
    },buffer=>{ try { send(buffer,side,true) } catch {} })
  }

  function make(event) {
    let air=0, body=0, hum=0
    // Two moving averages isolate a soft band of rustle from raw noise.
    function rustle(a=.34,b=.09) {
      air += a*(noise()-air)
      body += b*(air-body)
      return air-body
    }
    function paw(t) {
      if (t<0) return 0
      const tap = sin(tau*(115*t-105*t*t)) + .34*sin(tau*237*t)
      return (.17*tap + .17*rustle(.22,.046))*exp(-34*t)*min(1,300*t)
    }
    // One struck glass object, with inharmonic modes and a quiet contact tick.
    function glass(f, gain, decay) {
      return render(3.2*decay,t=>{
        const x=tau*f*t, s=t/decay
        return gain*(sin(x)*exp(-s) + .45*sin(1.007*x)*exp(-1.6*s)
            + .28*sin(2.64*x)*exp(-3.5*s) + .12*sin(4.15*x)*exp(-6*s)
            + .55*rustle()*exp(-160*t))*min(1,540*t)
      })
    }
    switch(event) {
      case 'click': return render(.105,t=>
        .12*exp(-55*t)*(sin(tau*514*t)+.5*sin(tau*1254*t)+rustle(.5)))
      case 'jump': return render(.3,t=>
        paw(t)*.71 + (.18*rustle(.18+.2*t,.036)+.018*sin(tau*(178+243*t)*t))*pulse(t/.295))
      case 'land': return render(.28,t=>paw(t)+.56*paw(t-.061))
      case 'ready': return glass(945,.052,.108)
      case 'star': return glass(1348,.108,.46)
      case 'home': return render(2.7,t=>{
        const x=tau*402*t
        return min(1,t*140)*(.095*sin(x)*exp(-1.5*t)+.063*sin(1.005*x)*exp(-1.7*t)
          + .055*sin(2.723*x)*exp(-2.9*t)+.022*sin(4.684*x)*exp(-5*t)
          + .086*rustle()*exp(-24*t))
      })
      case 'release': return render(.79,t=>{
        const a = pulse(t/.71)
        return (.19*a + .065*pulse((t-.38)/.41))*rustle(.12+.25*a,.084)
      })
      case 'undo': return render(.25,t=>
        .21*rustle(.42-t,.09)*pulse(t/.2) + .64*paw(t-.155))
      case 'purr': return render(2.9,t=>{
        const breath = .45+.55*pulse((t/.97)%1)
        hum += tau*(22.5+2.6*breath+.74*sin(24*t)+.45*sin(39*t))/hz
        const rasp = (.55+.45*sin(hum))*rustle(.09,.023)
        return min(1,t/.21,(2.9-t)/.42)*breath*
          (.34*rasp + .047*sin(4*hum)+.032*sin(5*hum)+.017*sin(7*hum))
      })
    }
  }

  function unlock() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        ctx = new Audio()
        master = ctx.createGain()
        master.gain.value = volume
        master.connect(ctx.destination)
      }
      if (paused) return
      if (ctx.state!=='running') ctx.resume().catch(()=>{})
      if (!shores && volume>0) {
        shores = true
        for (const side of [-1,1]) setTimeout(()=>{
          try { shore(side) } catch {}
        },side<0 ? 40 : 160)
      }
    } catch {} // Sound may be unavailable or blocked by autoplay settings.
  }

  return {
    unlock,
    setVolume(v) {
      volume = clamp(Number(v)||0)
      if (master) master.gain.setTargetAtTime(volume,ctx.currentTime,.018)
      if (ctx && volume && !shores) unlock()
    },
    suspend() { paused = true; ctx?.suspend().catch(()=>{}) },
    resume() { paused = false; if (ctx) unlock() },
    play(event, pan=0) {
      if (!master || paused || !volume) return
      try {
        if (event==='ready') {
          if (ctx.currentTime-lastReady<.22) return
          lastReady = ctx.currentTime
        }
        if (!bank.has(event)) bank.set(event,make(event))
        if (bank.get(event)) send(bank.get(event),pan,false,1+.024*noise())
      } catch {}
    }
  }
})();
