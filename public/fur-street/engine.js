/* Fur Street — fixed-step, display-independent exchange.
 * The clock owner calls tick() once per quarter market second, at any speed.
 * Cash changes in cents. Pool shares and display marks retain full precision.
 */
class Market {
  static TICK_DT = 0.25;
  static MIN_STOCK = 4;
  static UPGRADE_COST = 150;
  static MAX_LEVEL = 3;
  static defs = [
    { id:'grillzy', vendor:'Grillzy', item:'Salmon', color:'#ef4444', basePrice:45,
      targetStock:50, volatility:1.35, produceEvery:6, baseSinkPerSec:0.17, desc:'Slow produce • sharp swings' },
    { id:'groundhog', vendor:'Groundhog', item:'Potatoes', color:'#d97706', basePrice:12,
      targetStock:50, volatility:0.85, produceEvery:2.5, baseSinkPerSec:0.40, desc:'Fast produce • steady staple' },
    { id:'rabbit', vendor:'Rabbit', item:'Carrot', color:'#f97316', basePrice:16,
      targetStock:50, volatility:1, produceEvery:3, baseSinkPerSec:0.34, desc:'Fast produce • small dips' },
    { id:'monkey', vendor:'Monkey', item:'Bananas', color:'#eab308', basePrice:22,
      targetStock:50, volatility:1.2, produceEvery:4, baseSinkPerSec:0.26, desc:'Medium pace • fast sink' },
    { id:'elephant', vendor:'Elephant', item:'Melons', color:'#10b981', basePrice:60,
      targetStock:50, volatility:1.45, produceEvery:8.5, baseSinkPerSec:0.125, desc:'Very slow • huge swings' }
  ];

  constructor(player, mode = 'quick', rng = Math.random) {
    if (!Number.isInteger(player) || !Market.defs[player]) throw new RangeError('Unknown vendor');
    if (!['quick', 'full', 'sandbox'].includes(mode)) throw new RangeError('Unknown session mode');
    this.player = player;
    this.mode = mode;
    this.duration = { quick:180, full:300, sandbox:Infinity }[mode];
    this.rng = rng;
    this.day = 1;
    this.level = 0;
    this.cash = 300;
    this._vol = 1;
    this._sink = 1;
    this.items = Market.defs.map((d, i) => ({
      ...d, poolStock: d.targetStock + (rng() - 0.5) * 8, aiStock: 0,
      produceProgress: 0, qty: i === player ? 2 : 0, avgCost: 0, history: []
    }));
    this._open();
  }

  _open() {
    this.time = 0;
    this.settlement = null;
    this.ended = false;
    this.trades = 0;
    this.produced = 0;
    this.realized = 0;
    this.bestTrade = null;
    this.initialNetWorth = this.netWorth();
    this.log = [];
    this.activeEvent = null;
    this._eventsLeft = this.mode === 'sandbox' ? Infinity :
      (this.mode === 'quick' ? 3 : 6) + Math.floor(this.rng() * 2);
    this._schedule(14);
    this.items.forEach((item, i) => {
      item.history = [];
      this._record(i);
    });
    this._log('open', this.player);
  }

  get canUpgrade() {
    return this.ended && this.cash >= Market.UPGRADE_COST && this.level < Market.MAX_LEVEL;
  }

  nextDay(upgrade = false) {
    if (!this.ended || (upgrade && !this.canUpgrade)) return false;
    if (upgrade) {
      this.cash -= Market.UPGRADE_COST;
      this.level++;
      this.items[this.player].produceEvery = Market.defs[this.player].produceEvery / (1 + 0.1 * this.level);
    }
    this.day++;
    this._open();
    return true;
  }

  get volMultiplier() { return this._vol; }
  set volMultiplier(k) {
    if (this.mode === 'sandbox' && Number.isFinite(k) && k >= 0 && k !== this._vol) {
      this._vol = k;
      this.items.forEach((_, i) => this._record(i));
    }
  }
  get sinkMultiplier() { return this._sink; }
  set sinkMultiplier(k) {
    if (this.mode === 'sandbox' && Number.isFinite(k) && k >= 0) this._sink = k;
  }

  price(i, stock = this.items[i].poolStock) {
    const item = this.items[i];
    const ratio = item.targetStock / Math.max(1, stock);
    const mark = Math.pow(ratio, item.volatility * this._vol);
    return item.basePrice * Math.min(4, Math.max(0.25, mark));
  }

  netWorth() {
    return this.items.reduce((value, item, i) => value + item.qty * this.price(i), this.cash);
  }

  rates(i) {
    const event = this.activeEvent?.i === i ? this.activeEvent : null;
    const item = this.items[i];
    const production = (event?.prodMult ?? 1) / item.produceEvery;
    const sink = item.baseSinkPerSec * this._sink * (event?.sinkMult ?? 1);
    // Your own production goes to inventory until you sell into this pool.
    return { production, sink, net: (i === this.player ? 0 : production) - sink };
  }

  _log(type, i, data = {}) {
    const entry = { t: this.time, i, type, ...data };
    this.log.unshift(entry);
    if (this.log.length > 10) this.log.pop();
    return entry;
  }

  _record(i) {
    const item = this.items[i];
    const history = item.history;
    history.push({ t:this.time, stock:item.poolStock, price:this.price(i) });
    // Keep every point on timed days. In endless mode retain detail for recent
    // views and preserve open/high/low/close in older stretches of the chart.
    if (this.mode === 'sandbox' && history.length > 4800) {
      const compact = [];
      for (let j = 0; j < 3200; j += 16) {
        let hi = j, lo = j;
        for (let k = j + 1; k < j + 16; k++) {
          if (history[k].price > history[hi].price) hi = k;
          if (history[k].price < history[lo].price) lo = k;
        }
        const indices = new Set([j, Math.min(lo, hi), Math.max(lo, hi), j + 15]);
        for (const k of indices) compact.push(history[k]);
      }
      history.splice(0, 3200, ...compact);
    }
  }

  _schedule(t) {
    if (!this._eventsLeft) {
      this.forecast = null;
      return;
    }
    this.forecast = {
      i: Math.floor(this.rng() * this.items.length),
      type: this.rng() < 0.55 ? 'craving' : 'surplus',
      t
    };
  }

  get nextEventIn() {
    return this.forecast ? this.forecast.t - this.time : null;
  }

  trigger(i = Math.floor(this.rng() * this.items.length), type = this.rng() < 0.55 ? 'craving' : 'surplus') {
    if (this.mode !== 'sandbox' || !Number.isInteger(i) || !this.items[i] ||
        !['craving', 'surplus'].includes(type)) return false;
    if (this.activeEvent) this._log('end', this.activeEvent.i);
    this._startEvent(i, type);
    return true;
  }

  _startEvent(i, type) {
    const hot = type === 'craving';
    this.activeEvent = { i, type, remaining:12, prodMult:hot ? 1 : 2, sinkMult:hot ? 2.2 : 0.6 };
    this._log(type, i);
    this._eventsLeft--;
    // One 12 s wave followed by 22–36 s calm. Reserve room for later
    // events on full days so even the final wave runs for all 48 ticks.
    const latest = this.duration === Infinity ? Infinity :
      this.duration - 12 - (this._eventsLeft - 1) * 34;
    this._schedule(Math.min(latest, this.time + 34 + Math.floor(this.rng() * 57) / 4));
  }

  _produce(i) {
    const item = this.items[i];
    if (i === this.player) {
      // The free unit dilutes average cost without changing total cost basis.
      item.avgCost *= item.qty / (item.qty + 1);
      item.qty++;
      this.produced++;
      this._log('produce', i, { qty:1 });
    } else if (++item.aiStock >= 2) {
      item.poolStock += item.aiStock;
      this._log('ai', i, { qty:item.aiStock });
      item.aiStock = 0;
    }
  }

  tick() {
    if (this.ended) return;
    const dt = Market.TICK_DT;
    this.time += dt;
    this.items.forEach((item, i) => {
      const { production, sink } = this.rates(i);
      item.produceProgress += dt * production;
      // 1/6 and 1/8.5 have inexact binary representations. Do not miss a
      // harvest on its precise deadline, in particular the closing tick.
      while (item.produceProgress >= 1 - 1e-10) {
        item.produceProgress = Math.max(0, item.produceProgress - 1);
        this._produce(i);
      }
      const demand = dt * sink * (0.7 + 0.6 * this.rng());
      item.poolStock = Math.max(Market.MIN_STOCK, item.poolStock - demand);
      if (item.poolStock > 180) item.poolStock -= (item.poolStock - 180) * 0.1 * dt;
      this._record(i);
    });
    if (this.activeEvent) {
      this.activeEvent.remaining -= dt;
      if (this.activeEvent.remaining <= 0) {
        this._log('end', this.activeEvent.i);
        this.activeEvent = null;
      }
    }
    if (this.forecast && this.time >= this.forecast.t) {
      this._startEvent(this.forecast.i, this.forecast.type);
    }
    if (this.time >= this.duration) this._close();
  }

  quote(i, side, quantity) {
    const buy = side === 'buy';
    const max = buy && quantity === 'max';
    const item = this.items[i];
    const fail = reason => ({ ok:false, qty:0, total:0, avg:0, profit:0, reason });
    if (this.ended) return fail('closed');
    if (!Number.isInteger(i) || !item || (!buy && side !== 'sell')) return fail('invalid');

    const available = Math.max(0, Math.floor(item.poolStock - Market.MIN_STOCK));
    const requested = max ? available : (!buy && quantity === 'all' ? item.qty : quantity);
    if (!Number.isSafeInteger(requested) || requested < 0) return fail('invalid');
    if (!requested || (requested > 5 && requested > (buy ? available : item.qty))) {
      return fail(buy ? 'pool' : 'inventory');
    }
    // Fill both directions at the midpoint of *each unit*. Reversing a
    // trade on the same tick visits exactly the same prices in reverse.
    // Rounding by unit keeps split orders identical to a block order.
    const cashCents = Math.round(this.cash * 100);
    let cents = 0, qty = 0;
    for (; qty < requested; qty++) {
      const stock = item.poolStock + (buy ? -1 : 1) * (qty + 0.5);
      const next = Math.round(this.price(i, stock) * 100);
      if (max && cents + next > cashCents) break;
      cents += next;
    }
    if (!qty) return fail('cash');
    const total = cents / 100;
    let reason = null;
    if (buy && qty > available) reason = 'pool';
    else if (buy && cents > cashCents) reason = 'cash';
    else if (!buy && qty > item.qty) reason = 'inventory';
    const gain = buy || reason ? 0 : total - item.avgCost * qty;
    const profit = Math.abs(gain) < 1e-9 ? 0 : gain;
    return { ok: !reason, qty, total, avg:total / qty, reason, profit };
  }

  trade(i, side, quantity) {
    const quote = this.quote(i, side, quantity);
    if (!quote.ok) return quote;
    const item = this.items[i];
    const { qty, total, avg, profit } = quote;
    const buy = side === 'buy';
    const direction = buy ? 1 : -1;
    this.cash = Math.round(100 * (this.cash - direction * total)) / 100;
    item.poolStock -= direction * qty;
    if (buy) item.avgCost = (item.qty * item.avgCost + total) / (item.qty + qty);
    item.qty += direction * qty;
    if (!item.qty) item.avgCost = 0;
    this.trades++;
    const entry = this._log(side, i, { qty, total, avg, profit });
    if (!buy) {
      this.realized += profit;
      if (!this.bestTrade || profit > this.bestTrade.profit) this.bestTrade = entry;
    }
    this._record(i);
    return quote;
  }

  _close() {
    const netWorth = this.netWorth();
    const pnl = netWorth - this.initialNetWorth;
    const pct = pnl / this.initialNetWorth * 100;
    // Nominal harvest value scales with vendor and shift duration. An
    // untouched inventory can earn a paper return but cannot secure A or S.
    const benchmark = this.produced * this.items[this.player].basePrice;
    const rank = pnl >= 1.35 * benchmark && this.realized >= 0.75 * benchmark ? 'S'
      : pnl >= 0.9 * benchmark && this.realized >= 0.5 * benchmark ? 'A'
      : pnl > 0 ? 'B' : 'C';
    this.ended = true;
    this.settlement = {
      day:this.day, netWorth, cash:this.cash, holdings:netWorth - this.cash,
      opening:this.initialNetWorth, pnl, pct, rank, benchmark, bestTrade:this.bestTrade,
      trades:this.trades, produced:this.produced, realized:this.realized
    };
    this._log('close', this.player);
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = Market;
