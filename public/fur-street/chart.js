// Price history is observed, never changed. All coordinates are CSS pixels.
globalThis.PriceChart = class PriceChart {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'slider');
    canvas.setAttribute('aria-valuemin', '1');
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'crosshair';
    const inspect = e => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.pointer = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
      this.pin = null;
      this.paint();
    };
    const clear = () => {
      this.pointer = this.pin = null;
      this.paint();
    };
    canvas.addEventListener('pointerdown', inspect);
    canvas.addEventListener('pointermove', inspect);
    canvas.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'touch' && this.pointer) clear();
    });
    canvas.addEventListener('pointercancel', clear);
    canvas.addEventListener('blur', clear);
    canvas.addEventListener('keydown', e => {
      if (e.key === 'Escape') return clear();
      if (!this.series?.length) return;
      const last = this.series.length - 1;
      const index = this.index ?? last;
      const keys = { ArrowLeft: index-1, ArrowDown: index-1, ArrowRight: index+1,
        ArrowUp: index+1, Home: 0, End: last, PageUp: index+10, PageDown: index-10 };
      if (!Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      this.pointer = null;
      const target = this.series[Math.min(last, Math.max(0, keys[e.key]))];
      this.pin = { t: target.t, point: target };
      this.paint();
    });
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.paint());
      this.observer.observe(canvas);
    } else {
      window.addEventListener('resize', () => this.paint());
    }
  }

  static candles(ticks, period) {
    const out = [];
    for (const {t, price} of ticks) {
      const bucket = Math.floor(t / period) * period;
      const prev = out[out.length-1];
      if (!prev || prev.t !== bucket) {
        out.push({ t:bucket, open:price, high:price, low:price, close:price });
      } else {
        prev.high = Math.max(prev.high, price);
        prev.low = Math.min(prev.low, price);
        prev.close = price;
      }
    }
    return out;
  }

  static clock(t) {
    const s = Math.max(0, Math.floor(t));
    return String(Math.floor(s/60)).padStart(2, '0') + ':' + String(s%60).padStart(2, '0');
  }

  draw(history, basePrice, options = {}) {
    const end = history.length - 1;
    if (end < 0) return;
    if (this.history !== history || this.options?.mode !== options.mode ||
        this.options?.range !== options.range) this.pin = null;
    this.history = history;
    this.base = basePrice;
    this.options = { ...options };
    const now = history[end].t;
    let first = 0;
    if (options.range) {
      first = end;
      while (first > 0 && history[first-1].t >= now - options.range) --first;
    }
    const ticks = first ? history.slice(first) : history;
    const span = now - ticks[0].t;
    this.period = options.mode === 'kline' ? Math.max(1, Math.round(span/28)) : 0;
    this.series = this.period ? PriceChart.candles(ticks, this.period) : ticks;
    const label = options.zh
      ? (this.period ? 'K線' : '走勢圖') + '。按左右方向鍵查看歷史價格。'
      : (this.period ? 'Candlesticks' : 'Price chart') + '. Use left and right arrows to inspect prices.';
    this.canvas.setAttribute('aria-label', label);
    this.paint();
  }

  paint() {
    const { canvas, ctx:c, series:data, period, base } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!data?.length || w < 110 || h < 74) return;
    const { zh, colors, reduce } = this.options;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(w*dpr), height = Math.round(h*dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    c.setTransform(width/w, 0, 0, height/h, 0, 0);
    const green = '#10b981', red = '#f43f5e';
    const [up, down] = colors === 'tw' ? [red, green] : [green, red];
    const bg = '#142b29', sand = '#d8b879', cream = '#fff4d7', muted = '#abc0b4';
    const money = p => '$' + p.toFixed(2);
    const clock = PriceChart.clock;
    const mono = 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace';
    const small = w < 430 || h < 190;
    const axis = (small ? '10' : '11') + 'px ' + mono;
    const line = (x1, y1, x2, y2, color, dash=[], size=1) => {
      c.strokeStyle = color;
      c.lineWidth = size;
      c.setLineDash(dash);
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.setLineDash([]);
    };
    const label = (str, x, y, color, align='left', font=axis) => {
      c.fillStyle = color;
      c.font = font;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillText(str, x, y);
    };
    const dot = (x,y,r,color) => {
      c.fillStyle = color;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); c.fill();
    };
    const box = (x,y,bw,bh,r,color) => {
      c.fillStyle = color;
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, bw, bh, r);
      else c.rect(x,y,bw,bh);
      c.fill();
    };
    const last = data[data.length-1];
    const value = period ? last.close : last.price;
    const ink = value >= base ? up : down;
    const left = small ? 8 : 12, right = w - (small ? 58 : 68);
    const top = 13, bottom = h - (small ? 24 : 28);
    const plotW = right - left;
    const t0 = data[0].t;
    // Expand during the first few ticks instead of magnifying one tick to the full width.
    const seconds = Math.max(4, last.t - t0 + period);
    const tickX = t => left + (t - t0) / seconds * (period ? plotW : plotW-9);
    const x = p => tickX(p.t + period/2);
    let lo = value, hi = value;
    for (const p of data) {
      lo = Math.min(lo, period ? p.low : p.price);
      hi = Math.max(hi, period ? p.high : p.price);
    }
    // Very distant equilibrium would flatten the entire trace. Indicate its direction at the edge.
    const spread = Math.max(hi-lo, base*0.003, 0.06);
    const off = base > hi + spread ? 1 : base < lo - spread ? -1 : 0;
    if (!off) { lo = Math.min(lo,base); hi = Math.max(hi,base); }
    const mid = (hi+lo)/2, radius = 0.59 * Math.max(spread, hi-lo);
    lo = mid - radius; hi = mid + radius;
    const yTop = top + (off === 1 ? 13 : 0);
    const yBot = bottom - (off === -1 ? 13 : 0);
    const y = p => yBot - (p-lo) / (hi-lo) * (yBot-yTop);
    const priceY = y(value);
    const baseY = off > 0 ? top : off < 0 ? bottom : y(base);
    c.fillStyle = bg;
    c.fillRect(0,0,w,h);

    // Use whole seconds for time ticks and a readable decimal increment on the price scale.
    const dt = seconds / Math.max(1, Math.floor(plotW / (small ? 60 : 78)));
    const interval = [1,2,3,5,10,15,20,30,45,60,90,120,180,240,300,600,900,1200,1800,3600]
      .find(n => n >= dt) || Math.ceil(dt/3600)*3600;
    for (let t = Math.ceil(t0/interval)*interval; t <= t0+seconds; t += interval) {
      const tx = tickX(t);
      line(tx,top,tx,bottom,'#ffffff0e');
      label(clock(t), Math.max(tx, 20), h-11, muted,'center');
    }
    const spacing = (hi - lo) / Math.max(2, Math.floor((yBot-yTop)/(small ? 31 : 39)));
    const unit = 10 ** Math.floor(Math.log10(spacing));
    const step = Math.max(0.01, unit * [1,2,2.5,5,10].find(n => n*unit >= spacing));
    for (let n=Math.ceil(lo/step); n*step <= hi; ++n) {
      const py = y(n*step);
      line(left, py, right, py, '#ffffff15');
      if (Math.abs(py-priceY) > 16) label(money(n*step), w-8, py, muted,'right');
    }
    line(right, top, right, bottom, '#a8bcad38');
    line(left, bottom+2, right, bottom+2, '#a8bcad38');
    line(left,baseY,right,baseY,sand+'a0',[4,4]);
    line(left,priceY,right,priceY,ink+'8c',[2,4]);

    if (period) {
      const bw = Math.min(17, Math.max(1, plotW * period / seconds * 0.66));
      for (const p of data) {
        const px = x(p), col = p.close >= p.open ? up : down;
        const high = y(p.high), low = y(p.low);
        const y1 = y(p.open), y2 = y(p.close);
        line(px,high,px,low,col,[],1.4);
        c.fillStyle = col;
        c.fillRect(px-bw/2, Math.min(y1,y2), bw, Math.max(1.65, Math.abs(y2-y1)));
      }
    } else {
      const px = x(last);
      const gradient = c.createLinearGradient(0, yTop, 0, bottom);
      gradient.addColorStop(0, ink+'69');
      gradient.addColorStop(1, ink+'05');
      c.beginPath();
      c.moveTo(left,y(data[0].price));
      for (let i=1; i<data.length; ++i) c.lineTo(x(data[i]),y(data[i].price));
      c.save();
      c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = small ? 2 : 2.4;
      c.stroke();
      c.restore();
      c.lineTo(px,bottom); c.lineTo(left,bottom); c.closePath();
      c.fillStyle = gradient; c.fill();
      dot(px, priceY, reduce ? 7 : 7+2*Math.sin(last.t*3.4), ink+'43');
      dot(px, priceY, 4.1, bg); dot(px, priceY, 3.1, ink);
    }

    const baseText = (off > 0 ? '↑ ' : off < 0 ? '↓ ' : '') +
      (zh ? '平盤價 ' : 'BASE ') + money(base);
    c.font = axis;
    const flag = c.measureText(baseText).width + 8;
    const flagX = x(last) < left+flag+12 ? right-flag-4 : left;
    if (flag < plotW-12) {
      box(flagX,baseY-8,flag,16,3,bg+'dd');
      label(baseText,flagX+4,baseY+0.5,sand);
    }
    box(right-1,priceY-10,w-right-2,20,3,ink);
    label(money(value), (right+w-3)/2, priceY+0.5, '#07140f', 'center',
      'bold ' + (small ? 11 : 12) + 'px ' + mono);

    // Pointer inspection follows the screen. Keyboard inspection stays on the selected tick.
    let idx = data.length-1;
    if (this.pointer) {
      const [u,v] = this.pointer;
      let best = Infinity, bestY = Infinity;
      data.forEach((p,i) => {
        const dx = Math.abs(x(p)-u*w), dy = Math.abs(y(period ? p.close : p.price)-v*h);
        if (dx < best || (dx === best && dy <= bestY)) {
          idx = i; best = dx; bestY = dy;
        }
      });
    } else if (this.pin) {
      idx = data.indexOf(this.pin.point);
      if (idx < 0) {
        idx = data.length-1;
        while (idx > 0 && data[idx].t > this.pin.t) --idx;
      }
    }
    this.index = idx;
    const p = data[idx];
    const at = clock(p.t) + (!period && p.t%1 ? (p.t%1).toFixed(2).slice(1) : '');
    const keys = zh ? ['開','高','低','收'] : ['O','H','L','C'];
    const cells = period ? [p.open,p.high,p.low,p.close].map((n,i) => keys[i]+' '+money(n))
      : [(zh ? '價格  ' : 'Price  ')+money(p.price), (zh ? '市場籌碼  ' : 'Pool   ')+p.stock.toFixed(2)];
    canvas.setAttribute('aria-valuemax', String(data.length));
    canvas.setAttribute('aria-valuenow', String(idx+1));
    canvas.setAttribute('aria-valuetext', [at,...cells].join(', '));
    if (!this.pointer && !this.pin) return;
    const sx = x(p), sy = y(period ? p.close : p.price);
    line(sx,top,sx,bottom,cream+'ab',[3,3]);
    line(left,sy,right,sy,cream+'88',[3,3]);
    dot(sx,sy,4.2,cream); dot(sx,sy,2.2,bg);
    const tw = period ? 156 : zh ? 141 : 119, th = 68;
    const tx = Math.max(3, Math.min(w-tw-3, sx+tw+16 < right ? sx+13 : sx-tw-13));
    const ty = Math.max(3, Math.min(h-th-3, sy < h/2 ? sy+13 : sy-th-13));
    box(tx-1,ty-1,tw+2,th+2,6,cream+'69');
    box(tx,ty,tw,th,5,'#0a1d1cf7');
    const font = '11px ' + mono;
    label(period ? at+' – '+clock(p.t+period) : at, tx+10, ty+14, sand, 'left', font);
    cells.forEach((str,i) => {
      const col = period ? i%2 : 0, row = period ? Math.floor(i/2) : i;
      label(str,tx+10+col*73,ty+34+row*18,cream,'left',font);
    });
  }
};
