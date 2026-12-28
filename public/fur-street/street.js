/* Fur Street · Presentation and clock. The market runs only on fixed ticks. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage'), sheet = $('sheet'), defs = Market.defs;
const modes = ['quick','full','sandbox'];
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('furstreet.1.'+key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, data) {
  try { localStorage.setItem('furstreet.1.'+key, JSON.stringify(data)); } catch {}
}
let zh = read('zh', /^zh/i.test(navigator.language));
let sound = read('sound',true), mode = read('chart','line');
const languageColors = () => zh ? 'tw' : 'us';
// Earlier builds wrote 'colors' only when a player picked one explicitly.
const savedColors = read('colors',null);
const hasSavedColors = savedColors === 'us' || savedColors === 'tw';
let userOverrodeColorMode = hasSavedColors && read('userOverrodeColorMode',true) === true;
let colors = userOverrodeColorMode ? savedColors : languageColors();
function saveLocale() {
  write('zh',zh);
  write('userOverrodeColorMode',userOverrodeColorMode);
  write('colors',colors);
}
let reduce = read('reduce',matchMedia('(prefers-reduced-motion: reduce)').matches);
let chosen = 0, session = 'quick', phase = 'start', active = 0;
let market, chart, overlay = '', speed = 1, range = 120, orderInfo, lastEvent, lastLog;
let accumulator = 0, lastFrame = 0, countdown = 0, upgraded = false, record = false;
const txt = (en,tw) => zh ? tw : en;
const name = i => txt(defs[i].vendor,['葛大','土仔','邦尼','猴哥','象爺'][i]);
const good = i => txt(defs[i].item,['鮭魚','馬鈴薯','紅蘿蔔','香蕉','西瓜'][i]);
const shift = m => txt({quick:'Quick shift',full:'Full day',sandbox:'Sandbox'}[m],{quick:'快速交易',full:'整日交易',sandbox:'沙盒模式'}[m]);
const day = () => txt('Day '+market.day,'第 '+market.day+' 天');
const money = x => '$'+Math.abs(x).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const sign = (x,e=.005) => x <= -e ? '−' : x >= e ? '+' : '';
const gain = x => sign(x)+money(x);
const pct = x => sign(x,.05)+Math.abs(x).toFixed(1)+'%';
const change = (x,eps=.005) => x >= eps ? 'up' : x <= -eps ? 'down' : 'even';
const time = secs => PriceChart.clock(Math.max(0, Math.ceil(secs)));
const line = (id,s) => {const el=$(id); if(el && el.textContent!==String(s)) el.textContent=s;};
const delta = (id,x,s,eps) => {line(id,s);$(id).dataset.move=change(x,eps)};
function portrait(i,cls='') {
  return `<span aria-hidden="true" class="face ${cls}" style="--pos:${i*25}%"></span>`;
}
const paths = {
 help:'<circle cx="12" cy="12" r="9.25"/><path d="M9 9a3 3 0 1 1 4.3 2.7c-1 .55-1.3 1-1.3 2.2m0 3v.1"/>',
 book:'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
 sound:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
 quiet:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13 0 6 6m0-6-6 6"/>',
 close:'<path d="m6 6 12 12m0-12L6 18"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 bell:'<path d="M4 16c5-5-1-12 8-12s3 7 8 12v1H4zM10 20q2 3 4 0M12 4V2M2 9q0-4 3-6m14 0q3 2 3 6"/>',
 cup:'<path d="M6 3h12v6a6 6 0 0 1-12 0V3ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7Z" fill="currentColor"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 infinity:'<path d="M12 12C-1 -6 -1 30 12 12S25 30 12 12Z"/>',
 check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
 play:'<path d="m7 4 12 8-12 8Z" fill="currentColor"/>',
 pause:'<path d="M8 5v14m8 0V5" stroke-width="4"/>',
 line:'<path d="M2 19 9 10l5 4 8-10"/>',
 kline:'<path d="M6 3v5m-2 0h4v9H4zM6 17v4m11-19v3m-2 0h4v8h-4zm2 8v6"/>',
 news:'<path d="M3 10v5h5l12 5V4L8 10Zm5 0v5m-4 0 2 5h3l-1-5"/>',
 bag:'<path d="M5 7h14l2 14H3L5 7Zm3 2V7a4 4 0 0 1 8 0v2"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2"/>',
 gear:'<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" class="icon" aria-hidden="true">${paths[k]}</svg>`;
const btn = (a,label,k,cls='tool') => `<button class="${cls}" data-do="${a}" title="${label}" aria-label="${label}">${icon(k)}</button>`;
const badge = i => `<span class="goods" aria-hidden="true">${produceIcon(i)}</span>`;
const tabs = (act,values,on,labels) => `<div class="seg">${values.map((v,j)=>`<button data-do="${act}" data-v="${v}" aria-pressed="${v===on}">${labels[j]}</button>`).join('')}</div>`;
const soundButton = () => btn('sound',sound?txt('Mute sounds','關閉音效'):txt('Enable sounds','開啟音效'), sound?'sound':'quiet');
const langButton = () => `<button class="tool lang" data-do="language" lang="${zh?'en':'zh-TW'}" title="${txt('繁體中文','English')}">${txt('繁','EN')}</button>`;
const gameTitle = () => txt('Fur Street','毛爾街');
const disclaimer = () => txt(
  'Fur Street is a fictional trading game created for entertainment purposes only. All prices, K-line charts, and market patterns are dramatically simplified for gameplay and do not represent real-world markets. Nothing in this game constitutes financial or investment advice.',
  '《毛爾街》為純娛樂性質的虛構交易遊戲。遊戲內的價格、K線走勢與市場變化皆經過大幅簡化以配合遊戲體驗，不代表真實金融市場，亦不構成任何投資或理財建議。'
);
function applyPrefs() {
  document.title=gameTitle()+' · Jolly Chubby Studio';
  document.documentElement.lang=zh?'zh-TW':'en';
  document.body.classList.toggle('reduce', reduce);
  document.body.dataset.colors=colors;
}
let audio;
function fx(which) {
  if (!sound || !window.AudioContext) return;
  try {
    if (!audio) audio = new AudioContext();
    if (audio.state==='suspended') audio.resume().catch(()=>{});
    const tone=(hz,offset,decay,gain,fall=1)=>{
      const oscillator=audio.createOscillator(), envelope=audio.createGain();
      const t=audio.currentTime+offset;
      oscillator.frequency.setValueAtTime(hz,t);
      oscillator.frequency.exponentialRampToValueAtTime(hz*fall,t+decay);
      envelope.gain.setValueAtTime(.0001,t);
      envelope.gain.exponentialRampToValueAtTime(gain,t+.004);
      envelope.gain.exponentialRampToValueAtTime(.0001,t+decay);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(t); oscillator.stop(t+decay+.01);
    };
    const ding=(f,t,d)=>{tone(f,t,d,.09);tone(f*2.58,t,d*.55,.026);tone(f*3.77,t,d*.32,.014);};
    if(which==='open'||which==='close') {
      ding(794,0,1.65);ding(791,.17,1.38); if(which==='close')ding(798,.36,1.75);
    } else if(which==='register') {
      tone(170,0,.1,.11,.5);tone(235,.055,.07,.075,.7);ding(1540,.105,.64);ding(2130,.14,.44);
    } else if(which==='news') {ding(1140,0,.5);ding(1140,.13,.55);}
    else if(which==='buy') {tone(420,0,.085,.10,.63);tone(270,.07,.16,.065,.65);}
    else tone(460,0,.083,.054,.51);
  } catch { /* Silent play remains available. */ }
}
function logo() {
  return `<span class="logo" aria-label="${gameTitle()}">${txt('Fur ','毛爾')}<span>${txt('Street','街')}</span></span>`;
}
function showStart() {
  phase='start'; market=null; overlay=''; clearChart();
  document.body.dataset.page='start';
  $('edge').style.opacity=0;
  stage.innerHTML=`<section id="lobby">
   <nav class="tools">
    <button class="tool manual" data-do="guide">${icon('book')}<span>${txt('How to play','玩法說明')}</span></button>
    <div>${btn('scores',txt('Records','最高紀錄'),'cup')}${soundButton()}${langButton()}${btn('options',txt('Settings','設定'),'gear')}</div>
   </nav>
   <header class="mast"><h1>${logo()}</h1><div class="motto">${txt('Trade like an animal.','野獸級操盤')}</div></header>
   <h2 class="choose">${txt('Choose your vendor','選擇攤商')}</h2>
   <div id="vendors">${defs.map((d,i)=>`
    <button class="vendor" data-do="choose" data-v="${i}" style="--vendor:${d.color}" aria-pressed="${i===chosen}">
     <span class="art">${portrait(i)}<span class="seal">${icon('check')}</span><span class="vname">${name(i)}</span></span>
     <span class="stockline">${badge(i)}<strong>${good(i)}</strong><b>$${d.basePrice}</b></span>
     <span class="strats"><span>${icon('clock')}${d.produceEvery}${txt('s','秒')}</span>
     <span class="risk"><span class="riskbars" aria-hidden="true">${[1,2,3,4,5].map(x=>`<i style="height:${3+x*2}px" class="${x<=[4,1,2,3,5][i]?'fill':''}"></i>`).join('')}</span>${txt(['High','Low','Mild','Lively','Wild'][i],['熱門股','定存股','短線股','題材股','妖股'][i])}</span></span>
    </button>`).join('')}</div>
   <div class="minipick">${defs.map((d,i)=>`<button data-do="choose" data-v="${i}" aria-label="${name(i)}" aria-pressed="${i===chosen}">${portrait(i)}</button>`).join('')}</div>
   <div id="opening" class="frame">
    <div id="startTip" role="status"></div>
    <div class="startActions">
     <div class="shifts">${modes.map((m,i)=>`<button data-do="shift" data-v="${m}" aria-pressed="${session===m}">${icon(['bolt','sun','infinity'][i])}<span>${shift(m)}<small>${txt(['3 minutes','5 minutes','Endless'][i],['3 分鐘','5 分鐘','無限時間'][i])}</small></span></button>`).join('')}</div>
     <button class="primary" data-do="start" aria-describedby="marketNotice">${icon('bell')}${txt('Open market','開市')}</button>
    </div>
    <p class="disclaimer" id="marketNotice">${disclaimer()}</p>
   </div>
  </section>`;
  selection();
}
function selection() {
  for(const el of stage.querySelectorAll('[data-do="choose"]')) el.setAttribute('aria-pressed',+el.dataset.v===chosen);
  for(const el of stage.querySelectorAll('[data-do="shift"]')) el.setAttribute('aria-pressed',el.dataset.v===session);
  const d=defs[chosen];
  $('startTip').innerHTML=txt(`Start with <b>$300</b> and <b>2 × ${good(chosen)}</b>. Your stall adds one free unit every <b>${d.produceEvery}s</b>.`,`開局 <b>$300</b> ＋ <b>2 份${good(chosen)}</b>，<span>每 <b>${d.produceEvery} 秒</b>補貨 1 份。</span>`);
}

function clearChart() {
  if(chart?.observer)chart.observer.disconnect();
  chart=null;
}
function sideControls(buy) {
  const side=buy?'buy':'sell';
  const labels=buy ? {1:'進場 1',5:'加碼 5',max:'歐印'} : {1:'減碼 1',5:'倒貨 5',all:'清倉'};
  return `<div class="${side} desk">${[1,5,buy?'max':'all'].map(n=>`<button data-do="${side}" data-v="${n}" id="${side}${n}"><strong>${zh ? labels[n] : (buy?'Buy ':'Sell ')+n}</strong><span id="${side}${n}cost"></span></button>`).join('')}</div>`;
}
const colorLabel = c => c==='tw'?'台股 (紅漲)':'美股 (綠漲)';
function colorButton() {
  const us=colors==='us', next=us?'tw':'us';
  const hint=txt('Switch to '+(us?'Taiwan':'global')+' colors',colorLabel(colors)+'，切換為'+colorLabel(next));
  const text=zh
    ? colorLabel(colors).replace(/紅漲|綠漲/, '<span data-move="up">$&</span>')
    : `<span data-move="up">${us?'G':'R'}↑</span> <span data-move="down">${us?'R':'G'}↓</span>`;
  return `<button id="convention" data-do="colors" title="${hint}" aria-label="${hint}">${text}</button>`;
}
function buildFloor() {
  clearChart();
  lastLog = null;
  const s=market, sandbox=s.mode==='sandbox';
  document.body.dataset.page='floor';
  stage.innerHTML=`<div id="floor">
  <header class="topbar frame">
    <div class="brand">${logo()}</div>
    <div class="clock"><span>${day()}<small>${shift(s.mode)}</small></span><b id="time">00:00</b></div>
    <div class="playback">${btn('pause',txt('Pause','暫停'),'pause')}${sandbox?tabs('speed',[1,2,4],speed,['1×','2×','4×']):''}</div>
    <div class="toptools">${btn('guide',txt('How to play','玩法說明'),'book')}${soundButton()}${langButton()}${btn('options',txt('Settings & exit','設定與離開'),'gear')}</div>
  </header>
  <div class="compact"><span>${txt('Cash','交割戶')} <b id="cash2"></b></span><span>${txt('Worth','總資產')} <b id="worth2"></b></span><span id="pnl2"></span></div>
  <nav class="quotes" aria-label="${txt('Commodities','商品行情')}">${defs.map((d,i)=>`<button class="symbol" data-do="select" data-v="${i}" id="symbol${i}" aria-label="${good(i)}">
    ${badge(i)}<span><strong>${good(i)}</strong><b id="mark${i}"></b></span><span class="tickmove" id="move${i}"></span>
    <i class="mine" ${i===s.player?'':'hidden'}></i>
  </button>`).join('')}</nav>
  <button id="wire" data-do="news"><span class="newsbadge">${icon('news')}<b id="newsType"></b></span><span id="headline"></span><b id="newsTime"></b></button>
  <div class="columns">
    <section class="marketpanel frame">
     <div class="instrument">
      <div class="instrumentText"><span id="assetName"></span><span id="price"></span><b id="vsBase"></b></div>
      <div class="controls">
      ${tabs('chart',['line','kline'],mode,[icon('line')+txt('Line','走勢圖'),icon('kline')+txt('K-Line','K線')])}
      ${tabs('range',[30,120,0],range,[txt('30s','30 秒'),txt('2m','2 分'),txt('All','全部')])}
      ${colorButton()}
      </div>
     </div>
     <div class="basis"><span id="base"></span><span id="owned"></span><span id="average"></span><span id="underwater" data-move="down" hidden>套牢</span></div>
     <canvas id="plot"></canvas>
     <div class="pool">
      <div><span>${txt('Pool / target','市場籌碼')}</span><b id="stock"></b><div class="meter"><i id="poolbar"></i></div></div>
      <div><span id="productionLabel"></span><b id="supply"></b></div>
      <div><span>${txt('Demand','需求')}</span><b id="sink"></b></div>
      <div><span>${txt('Net flow','淨流量')}</span><b id="flow"></b></div>
     </div>
     <div class="ticket">${sideControls(true)}${sideControls(false)}</div>
     <div id="receipt" role="status"></div>
    </section>
    <aside class="portfolio frame">
     <div class="trader">
      ${portrait(s.player,'avatar')}<div><strong>${name(s.player)} ${s.level?`<small>Lv. ${s.level+1}</small>`:''}</strong>
      <span class="next"><span>+1 ${good(s.player)}</span><b id="count"></b></span>
      <div class="meter"><i id="grow"></i></div></div>
     </div>
     <div class="balance">
      <div><span>${txt('Net worth','總資產')}</span><b id="worth"></b></div>
      <div><span>${txt('Day P&L','當日損益')}</span><b id="pnl"></b></div>
     </div>
     <div class="split"><span>${txt('Cash','交割戶')} <b id="cash"></b></span><span>${txt('Holdings','持有市值')} <b id="holdings"></b></span></div>
     <h2 class="subhead">${icon('bag')}${txt('Portfolio','投資組合')}</h2>
     <div class="holdings headrow"><span>${txt('Item','商品')}</span><span>${txt('Qty','持有')}</span><span>${txt('Avg cost','均價')}</span><span>${txt('Value','市值')}</span><span>${txt('P&L','帳面損益')}</span></div>
     ${defs.map((d,i)=>`<button class="holdings" id="holding${i}" data-do="select" data-v="${i}"><span>${badge(i)}${good(i)}</span><b id="qty${i}"></b><span id="avg${i}"></span><span id="value${i}"></span><span id="unreal${i}"></span></button>`).join('')}
    </aside>
    ${sandbox?`<section class="lab frame">
      <h2 class="subhead">${icon('gear')}${txt('Sandbox','沙盒模式')}</h2>
      <label>${txt('Volatility','波動率')} <input id="vol" type="range" min=".25" max="2.5" step=".05" value="${s.volMultiplier}"><b id="volval"></b></label>
      <label>${txt('Auto-sink','市場需求')} <input id="sinkControl" type="range" min="0" max="3" step=".05" value="${s.sinkMultiplier}"><b id="sinkval"></b></label>
      <div class="labacts"><button data-do="event" data-v="craving">${txt('Rush','爆量搶貨')}</button><button data-do="event" data-v="surplus">${txt('Harvest','大倒貨')}</button><button data-do="random">${txt('Random event','隨機事件')}</button> <button data-do="reset">${txt('Reset','重設')}</button></div>
    </section>`:''}
    <section class="journal frame">
     <h2 class="subhead">${icon('list')}${txt('Market tape','市場動態')}<small>${txt('Latest 10','最近 10 筆')}</small></h2>
     <div id="tape" tabindex="0"></div>
    </section>
  </div></div>`;
  chart=new PriceChart($('plot'));
  setAsset(active); paint();
}
function setAsset(i) {
  active=i;
  const s=market, d=s.items[i];
  $('assetName').innerHTML=badge(i)+good(i);
  line('base',txt('Base ','平盤價 ')+money(d.basePrice)+' · '+name(i));
  line('productionLabel',i===s.player?txt('To you','自家進貨'):txt('Supply','供貨'));
  for(const node of stage.querySelectorAll('[data-do="select"]'))node.setAttribute('aria-pressed',+node.dataset.v===i);
}
function logText(e) {
  const i=e.i,g=good(i),v=name(i);
  switch(e.type) {
    case 'open': return txt('Opening bell. All five stalls are trading.','開市鐘響，五攤同步交易。');
    case 'ai': return txt(`${v} supplied ${e.qty} × ${g}`,`${v} 供應 ${e.qty} 份${g}`);
    case 'produce': return txt(`Your stall produced 1 × ${g}`,`攤位生產 1 份${g}`);
    case 'buy': case 'sell': {
      const buy=e.type==='buy';
      return txt(`${buy?'Bought':'Sold'} ${e.qty} × ${g} for ${money(e.total)}`,`${buy?'買進':'賣出'} ${e.qty} 份${g}，共 ${money(e.total)}`);
    }
    case 'craving':return txt(g+' rush! Demand ×2.2',g+' 爆量搶貨！需求 ×2.2');
    case 'surplus':return txt(g+' harvest! Supply ×2, demand ×0.6',g+(i===market.player?' 甜甜價！':' 大倒貨！')+'產量 ×2，需求 ×0.6');
    case 'end':return txt(g+' returns to normal',g+' 恢復正常');
    case 'close':return txt('Trading closed','交易結束');
  }
}
const hotLines=[
 ['A sushi critic orders the entire river.','壽司名店掃貨，整條河都被包了！'],
 ['Fries declared a breakfast cereal.','早餐店改賣薯條，土仔接單接到手軟！'],
 ['The night-vision craze is back.','夜衝族瘋搶顧目睭概念股！'],
 ['Monkeys vote to pay rent in bananas.','猴哥收租只收香蕉，房客急著補貨！'],
 ['Heat wave! One melon per bathtub.','熱浪來襲！每個浴缸都要冰一顆西瓜。']
];
const glutLines=[
 ['Grillzy finds a shortcut upstream.','葛大抄捷徑，鮭魚提早到港！'],
 ['A second potato basement turns up.','土仔挖到第二座地窖，滿坑馬鈴薯！'],
 ['Rabbit counted the carrots twice. Both counts were real.','邦尼以為重複下單，結果真的來了兩車！'],
 ['Every banana ripens at once.','猴哥的香蕉全熟了，今天非賣不可！'],
 ['The prize melon had 500 siblings.','象爺的冠軍瓜，還有五百顆同款！']
];
const quips=[
 ['The bears deny being bearish.','葛大澄清：「我只是熊，沒說要走空。」'],
 ['Analysts upgrade potatoes from mashed to baked.','土仔配息發薯條，股東加碼要番茄醬。'],
 ['All five vendors beat estimates they wrote themselves.','五攤業績全超標，目標都是自己訂的。'],
 ['Banana futures slip on weak peels.','香蕉期貨踩到果皮，應聲滑落。'],
 ['Elephant investors remember every dip.','象爺從沒忘過一個低點，就是沒買過。'],
 ['The exchange denies that the salad is rigged.','毛爾街查炒作，結果只查到炒青菜。']
];
function forecast(e) {
  if(!e)return txt('Clear skies. No more surprises expected.','盤勢平穩，暫無新消息。');
  const g=good(e.i);
  return e.type==='craving'?txt(`Crowds gathering at the ${g} stall.`,`${g}攤前排起長龍，有人要掃貨？`):txt(`Extra carts spotted at the ${g} stall.`,`${g}攤邊又來了幾車貨，甜甜價要來了？`);
}
function news() {
  const e=market.activeEvent, soon=market.forecast&&market.nextEventIn<=8;
  const wire=$('wire');
  wire.disabled=!e&&!soon;
  wire.className=e?e.type:soon?'tip':'';
  if(e) {
    const hot=e.type==='craving',g=good(e.i),own=e.i===market.player;
    const factor=hot?txt('Demand ×2.2','需求 ×2.2'):txt('Output ×2 · Demand ×0.6','產量 ×2・需求 ×0.6');
    line('newsType',g+' '+(hot?txt('rush','爆量搶貨'):txt('harvest',own?'甜甜價':'大倒貨')));
    line('headline',txt(...(hot?hotLines:glutLines)[e.i])+' '+factor+(own&&!hot?txt(' · Yours to sell','・自家貨，自己賣'):''));
    line('newsTime',Math.ceil(e.remaining)+'s →');
  } else if(soon) {
    line('newsType',txt('Rumor','小道消息'));line('headline',forecast(market.forecast));line('newsTime',Math.ceil(market.nextEventIn)+'s →');
  } else {
    line('newsType',txt('Street wire','毛爾街快訊'));
    line('headline',txt(...quips[(market.player+market.day-1+Math.floor(market.time/9))%quips.length]));
    line('newsTime','');
  }
  if(e!==lastEvent){
    lastEvent=e;
    if(e){
      $('edge').style.setProperty('--wave',defs[e.i].color);
      $('edge').style.opacity='.9';
      line('announce',logText(e));
      if(phase==='trade')fx('news');
    } else $('edge').style.opacity=0;
  }
}
function paint() {
  const s=market,i=active,item=s.items[i],price=s.price(i),now=s.netWorth(),diff=now-s.initialNetWorth;
  const remaining=s.duration===Infinity?s.time:s.duration-s.time;
  line('time',s.duration===Infinity?PriceChart.clock(remaining):time(remaining));
  $('time').classList.toggle('last',s.duration!==Infinity&&remaining<=15);
  news();
  line('worth',money(now));line('worth2',money(now));
  line('cash',money(s.cash));line('cash2',money(s.cash));line('holdings',money(now-s.cash));
  delta('pnl',diff,gain(diff)+' ('+pct(diff*100/s.initialNetWorth)+')');delta('pnl2',diff,gain(diff));
  const my=s.items[s.player],next=(1-my.produceProgress)/s.rates(s.player).production;
  $('grow').style.width=my.produceProgress*100+'%';
  line('count',next.toFixed(1)+'s');
  s.items.forEach((d,j)=>{
    const p=s.price(j),move=(p/d.basePrice-1)*100;
    line('mark'+j,money(p));delta('move'+j,move,pct(move),.05);
    if(i===j) delta('vsBase',move,pct(move),.05);
    $('symbol'+j).classList.toggle('wave',s.activeEvent?.i===j);
    line('qty'+j,d.qty);line('avg'+j,d.qty?money(d.avgCost):'—');
    line('value'+j,d.qty?money(d.qty*p):'—');
    const unreal=d.qty*(p-d.avgCost);
    delta('unreal'+j,unreal,d.qty?gain(unreal):'—');
  });
  line('price',money(price));line('owned',txt('Owned ','持有 ')+item.qty);
  line('average',txt('Avg ','均價 ')+(item.qty?money(item.avgCost):'—'));
  $('underwater').hidden=!zh || item.qty*(price-item.avgCost)>-.005;
  chart.draw(item.history,item.basePrice,{mode,range,colors,zh,reduce});
  const rates=s.rates(i);
  line('stock',item.poolStock.toFixed(1)+' / 50');
  $('poolbar').style.width=Math.min(100,item.poolStock)+'%';
  line('supply','+'+rates.production.toFixed(2)+'/s');line('sink','−'+rates.sink.toFixed(2)+'/s');
  line('flow',sign(rates.net)+Math.abs(rates.net).toFixed(2)+'/s');
  for(const side of ['buy','sell'])for(const qty of [1,5,side==='buy'?'max':'all']) {
    const q=s.quote(i,side,qty), el=$(side+qty);
    el.disabled=!q.ok||phase!=='trade';
    const amount=typeof qty==='string'?q.qty+' · ':'';
    line(side+qty+'cost',q.qty ? amount+money(q.total):'—');
    el.title=q.ok?txt('Average per unit ','成交均價 ')+money(q.avg):
      q.reason==='cash'?txt('Insufficient cash','交割戶餘額不足'):q.reason==='pool'?txt('Pool reserve limit','市場籌碼不足'):txt('Insufficient stock','持有數量不足');
  }
  if(orderInfo&&s.time-orderInfo.t<3) {
    const e=orderInfo;
    const saleNote=zh&&e.type==='sell'&&e.cleared
      ? (e.profit>=.005?'獲利了結！':e.profit<=-.005?'停損砍光！':'') : '';
    line('receipt',saleNote+logText(e)+txt(' · Avg ','・均價 ')+money(e.avg)+(e.type==='sell'?txt(' · P&L ','・損益 ')+gain(e.profit):''));
  } else line('receipt',txt('Order totals include price impact. Each unit moves the pool.','委託總額已計入滑價，每一份成交都會改變行情。'));
  if(s.mode==='sandbox') {
    line('volval',s.volMultiplier.toFixed(2)+'×');line('sinkval',s.sinkMultiplier.toFixed(2)+'×');
  }
  if(lastLog!==s.log[0]) {
    lastLog=s.log[0];
    $('tape').innerHTML=s.log.map(e=>`<div class="logentry"><time>${PriceChart.clock(e.t)}</time><i style="background:${defs[e.i].color}"></i><span>${logText(e)}</span></div>`).join('');
  }
}

function storedScore(i,m) {
  const v=read('best.'+m+'.'+i,null);
  return v && Number.isFinite(v.pnl)&&Number.isInteger(v.day)&&/^[SABC]$/.test(v.rank)?v:null;
}
function highScores() {
  return `<p>${txt('Best daily profit on this device, by vendor and shift.','本機紀錄各攤商在不同班別的最高單日獲利。')}</p><div class="scorelist"><div><span></span><b>${shift('quick')}</b><b>${shift('full')}</b></div>
    ${defs.map((d,i)=>`<div><strong>${portrait(i,'tiny')}${name(i)}</strong>${modes.slice(0,2).map(m=>{
       const best=storedScore(i,m);
       return `<span>${best?gain(best.pnl)+' · '+best.rank:'—'}</span>`;
    }).join('')}</div>`).join('')}</div>`;
}
function guide() {
  return `<div class="guide">
  <p class="disclaimer">${disclaimer()}</p>
  <h3>${txt('Grow your net worth before the bell.','收盤前，把總資產拚高！')}</h3>
  <p>${txt('Pick a stall. You get $300 plus two free units of your own goods. Every few seconds you get another. You can trade all five goods.','開局時交割戶裡有 $300 現金，另送兩份自家商品。攤位每隔幾秒就會免費補貨。五種商品都能買賣。')}</p>
  <h3>${txt('Watch the pool','先看市場籌碼')}</h3>
  <p>${txt('Each pool aims for 50 units. Buyers drain it and push prices up. Sellers refill it and push prices down. Each rival delivers two units at a time. Your goods stay with you until you sell.','每種商品的市場籌碼有 50 份時，價格正好是平盤價。買進會讓籌碼變少、價格上漲，賣出則相反。其他攤商每湊滿兩份就會賣出，自家貨由你決定何時出手。')}</p>
  <p>${txt('Try buying just after a delivery. The buttons show the entire order cost or proceeds. A large order moves the price one unit at a time. The last four units in a pool are reserved.','剛補貨時可以找機會進場。「歐印」會買到交割戶餘額或市場籌碼允許的上限，「清倉」會賣光這項商品。每成交一份，下一份的價格就會變。按鈕顯示整筆金額，已計入滑價。市場會保留最後四份。')}</p>
  <h3>${txt('Trade the news','掌握消息')}</h3>
  <p>${txt('Tap a rumor or headline to jump to that chart. A rush multiplies demand by 2.2. A harvest doubles output and cuts demand to 60%. Both last 12 seconds.','點選小道消息或快訊，就能切到那項商品。「爆量搶貨」讓需求衝到 2.2 倍。「大倒貨」讓產量翻倍、需求降到六成。輪到自家攤位時會顯示「甜甜價」，多出來的貨先進你的庫存。每次行情持續 12 秒。')}</p>
  <p>${txt('Prices and percentages compare with the base price. Hover, touch or use arrow keys on the chart for details. Each candle shows the open, high, low and close for its interval.','漲跌幅以平盤價計算。用滑鼠、觸控或方向鍵查看走勢圖和 K線。每根 K線都記錄這段時間的開盤、最高、最低和收盤價。台股紅漲綠跌，美股綠漲紅跌。手動選過漲跌顏色後，切換語言也會保留你的選擇。')}</p>
  <h3>${txt('Bank enough to rank up','把獲利放進口袋')}</h3>
  <p>${txt('At close, net worth is cash plus all goods at closing prices. A large sale may fetch less. Day P&L is the change from opening worth. Realized profit is sale proceeds minus average cost, including free stock at zero cost.','總資產是交割戶餘額加上持有市值。持有市值按各商品的收盤價計算，整批清倉實際拿到的錢可能比較少。當日損益看總資產比開盤時多了多少。還沒賣的是帳面損益，賣出所得扣掉該批成本才是已實現損益。自家產出以零成本計入均價。')}</p>
  <p>${txt('Your benchmark is free production this shift × base price. Earn B for positive P&L. A needs 90% of the benchmark in P&L and 50% in realized profit. S needs 135% and 75%. Otherwise you get C.','基準收益是本日自產數量乘以平盤價。獲利為正即可得 B。單日損益和已實現損益分別達基準收益的 90% 和 50% 可得 A，達 135% 和 75% 可得 S。持平或虧損為 C。')}</p>
  <p>${txt('Next day carries your cash, goods and pools forward. Sandbox runs indefinitely, with speed controls, adjustable demand and volatility, and events for the selected item.','隔天保留交割戶餘額、持有商品和市場籌碼。沙盒沒有時間限制，可以調整速度、需求和波動率，也可以指定商品觸發行情。')}</p>
  <p>${txt('Keys 1–5 select goods. P pauses. Esc closes a panel or pauses the market.','數字鍵 1–5 切換商品，P 暫停，Esc 關閉視窗或暫停交易。')}</p></div>`;
}
function settings() {
  return `<div class="prefs">
    <div class="prefgroup" role="group" aria-label="${txt('Price colors','漲跌顏色')}">${txt('Price colors','漲跌顏色')}${tabs('setColors',['us','tw'],colors,[txt('Green ↑',colorLabel('us')),txt('Red ↑',colorLabel('tw'))])}</div>
    <label>${txt('Chart style','圖表模式')}${tabs('chart',['line','kline'],mode,[txt('Line','走勢圖'),txt('K-Line','K線')])}</label>
    <label>${txt('Reduce motion','減少動態效果')}<input type="checkbox" id="reduce" ${reduce?'checked':''}></label>
    <label>${txt('Sound effects','音效')}<input type="checkbox" id="sfx" ${sound?'checked':''}></label>
    <label>${txt('Language','語言')}${langButton()}</label>
    </div>
    ${market?`<button class="outline" data-do="quit">${txt('Leave trading floor','離開交易市場')}</button>`:''}
    <p class="disclaimer">${disclaimer()}</p>
    <p class="smallprint">${gameTitle()} · Jolly Chubby Studio</p>`;
}
function premarket() {
  return `<div class="bellring">${icon('bell')}<strong id="timer">${Math.ceil(countdown)}</strong></div>
    <p>${txt('Opening prices','開盤價格')}</p><div class="opentable">${defs.map((d,i)=>`<div>${badge(i)}${good(i)}<b>${money(market.price(i))}</b></div>`).join('')}</div>
    <p class="hint">${icon('sun')}${forecast(market.forecast)}</p>`;
}
function result() {
  const s=market, r=s.settlement, best=r.bestTrade;
  return `<div class="stamp"><span>${portrait(s.player,'avatar')}${name(s.player)} · ${day()}</span><strong>${r.rank}</strong></div>
   <div class="total"><small>${txt('Closing net worth','收盤總資產')}</small><strong>${money(r.netWorth)}</strong>
   <b data-move="${change(r.pnl)}">${gain(r.pnl)} (${pct(r.pct)})</b></div>
   ${record?`<div class="newbest">${icon('cup')} ${txt('New daily profit record','單日獲利新紀錄')}</div>`:''}
   <div class="ledger">
    <div><span>${txt('Cash + holdings','交割戶 + 持有市值')}</span><b>${money(r.cash)} + ${money(r.holdings)}</b></div>
    <div><span>${txt('Best sale','最佳交易')}</span>${best?`<b>${best.qty} × ${good(best.i)} <span data-move="${change(best.profit)}">${gain(best.profit)}</span></b>`:'—'}</div>
    <div><span>${txt('Realized profit','已實現損益')}</span><b data-move="${change(r.realized)}">${gain(r.realized)}</b></div>
    <div><span>${txt('Output benchmark','基準收益')}</span><b>${r.produced} × $${defs[s.player].basePrice} = ${money(r.benchmark)}</b></div>
   </div>
   <details><summary>${txt('How was I ranked?','如何評級？')}</summary>${txt('B for positive day P&L. A requires 90% of the benchmark in day P&L and 50% in realized profit. S requires 135% and 75%.','正報酬為 B。單日和已實現損益各達基準收益的 90%、50% 可獲 A，達 135%、75% 可獲 S。')}</details>
   ${s.level<Market.MAX_LEVEL?`<label class="upgrade"><input type="checkbox" id="upgrade" ${s.canUpgrade?'':'disabled'}>${txt('Upgrade stall · +10% production speed for $150','升級攤位・花費 $150 增加 10% 生產速度')}</label>`:`<p>${txt('Stall fully upgraded.','攤位已升到最高等級。')}</p>`}
   <div class="ends"><button class="outline" data-do="home">${txt('New run','重新開局')}</button><button class="primary" data-do="next">${txt('Next day','下一天')}${icon('arrow')}</button></div>`;
}
function modal(kind) {
  overlay=kind;
  const fixed=kind==='pre'||kind==='result', title={
    guide:txt('How to play','玩法說明'),scores:txt('Stall records','攤商紀錄'),options:txt('Settings','設定'),pause:txt('Market paused','交易已暫停'),
    pre:market?day()+' · '+txt('Opening bell','即將開市'):'',result:txt('Closing bell','收盤結算'),quit:txt('End this run?','結束這一局？'),reset:txt('Reset sandbox?','重設沙盒？')
  }[kind];
  let content='';
  if(kind==='pre')content=premarket();
  if(kind==='guide')content=guide();
  if(kind==='scores')content=highScores();
  if(kind==='options')content=settings();
  if(kind==='result')content=result();
  if(kind==='pause')content=`<div class="paused">${portrait(market.player,'avatar')}<p>${day()} · ${good(active)} · ${money(market.price(active))}</p></div>
     <button class="primary" data-do="close">${icon('play')}${txt('Resume','繼續交易')}</button>
     <button class="outline" data-do="quit">${txt('Switch vendor / New run','更換攤商 / 重新開局')}</button>`;
  if(kind==='quit'||kind==='reset')content=`<p>${txt('This clears your cash, holdings and stall upgrades. Your records stay on this device.','現金、持有商品和攤位升級都將清除，本機保留最高紀錄。')}</p>
    <div class="ends"><button class="outline" data-do="close">${txt('Cancel','取消')}</button><button class="primary" data-do="${kind==='reset'?'start':'home'}">${kind==='reset'?txt('Reset','重設'):txt('Leave','離開')}</button></div>`;
  sheet.dataset.kind=kind;
  sheet.innerHTML=`<div class="sheetin"><div class="sheethead"><h2 id="sheetTitle" tabindex="-1">${title}</h2>${fixed?'':btn('close',txt('Close','關閉'),'close')}</div>${content}</div>`;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
  $('sheetTitle').focus({preventScroll:true});
}
function dismiss(now=performance.now()) {
  overlay='';
  if(sheet.open)sheet.close();
  lastFrame=now;
}
function begin(next=false) {
  if(next) {
    if(!market.nextDay(upgraded))return;
  } else {
    market=new Market(chosen,session);
    speed=1; active=chosen;
  }
  upgraded=false;phase='pre';countdown=3;orderInfo=null;
  // Force news() to refresh the edge glow, even when a reset clears an active wave.
  lastEvent=undefined;
  accumulator=0;lastFrame=performance.now();
  buildFloor();modal('pre');window.scrollTo(0,0);
}
function finish() {
  phase='result';fx('close');
  const s=market,r=s.settlement,old=storedScore(s.player,s.mode);
  record=!old||r.pnl>old.pnl;
  if(record)write('best.'+s.mode+'.'+s.player,{pnl:r.pnl,rank:r.rank,day:s.day});
  modal('result');
}
function order(side,key) {
  if(phase!=='trade'||overlay)return;
  const q=market.trade(active,side,Number(key)||key);
  if(q.ok) {
    orderInfo={...market.log[0],cleared:key==='all'};
    fx(q.profit>0?'register':'buy');
    paint();
  }
}
function frame(now) {
  const dt=Math.max(0,(now-lastFrame)/1000);
  lastFrame=now;
  if(!document.hidden) {
    if(phase==='pre'){
      countdown-=dt;
      if(countdown<=0) {
        dismiss(now);phase='trade';fx('open');paint();
        line('announce',txt('Market open','開始交易'));
      } else line('timer',Math.ceil(countdown));
    } else if(phase==='trade'&&!overlay) {
      accumulator+=Math.min(dt,5)*speed;
      if(accumulator>=Market.TICK_DT) {
        while(accumulator>=Market.TICK_DT&&!market.ended) {
          market.tick();accumulator-=Market.TICK_DT;
        }
        paint();
        if(market.ended)finish();
      }
    }
  }
  requestAnimationFrame(frame);
}
function updateSegments(a,v) {
  for(const el of document.querySelectorAll(`[data-do="${a}"]`))el.setAttribute('aria-pressed',el.dataset.v===String(v));
}
function updateSound() {
  write('sound',sound);
  for(const el of document.querySelectorAll('[data-do="sound"]')) {
    el.innerHTML=icon(sound?'sound':'quiet');
    el.title=sound?txt('Mute sounds','關閉音效'):txt('Enable sounds','開啟音效');
    el.setAttribute('aria-label',el.title);
  }
  if(sound)fx('click');
}
function action(a,v,el) {
  if(!['sound','buy','sell'].includes(a))fx('click');
  switch(a) {
    case 'language':
      zh=!zh;
      if(!userOverrodeColorMode)colors=languageColors();
      saveLocale();applyPrefs();
      if(market)buildFloor();else {const panel=overlay;showStart();overlay=panel;}
      if(overlay)modal(overlay);
      break;
    case 'sound':sound=!sound;updateSound();break;
    case 'choose': chosen=+v;selection();break;
    case 'shift':session=v;selection();break;
    case 'start':begin();break;
    case 'guide':case 'options':case 'scores':case 'pause':case 'quit':case 'reset':modal(a);break;
    case 'close':dismiss();break;
    case 'home':dismiss();showStart();window.scrollTo(0,0);break;
    case 'next':begin(true);break;
    case 'select':setAsset(+v);paint();if(el?.classList.contains('holdings')&&window.innerWidth<=850)$('floor').scrollIntoView();break;
    case 'news':if(market.activeEvent||market.forecast)setAsset((market.activeEvent||market.forecast).i);paint();break;
    case 'buy':case 'sell':order(a,v);break;
    case 'colors':case 'setColors':
      colors=v||(colors==='us'?'tw':'us');
      userOverrodeColorMode=true;
      saveLocale();applyPrefs();updateSegments('setColors',colors);
      if(market){$('convention').outerHTML=colorButton();paint();if(a==='colors')$('convention').focus({preventScroll:true});}break;
    case 'range':range=+v;updateSegments(a,v);paint();break;
    case 'chart':mode=v;write('chart',mode);updateSegments(a,v);if(market)paint();break;
    case 'speed':speed=+v;updateSegments(a,v);break;
    case 'event':market.trigger(active,v);paint();break;
    case 'random':market.trigger();paint();break;
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(el&&!el.disabled)action(el.dataset.do,el.dataset.v,el);
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='upgrade')upgraded=el.checked;
  if(el.id==='reduce'){reduce=el.checked;write('reduce',reduce);applyPrefs();if(market)paint();}
  if(el.id==='sfx'){sound=el.checked;updateSound();}
  if(el.id==='vol'){market.volMultiplier=+el.value;paint();}
  if(el.id==='sinkControl'){market.sinkMultiplier=+el.value;paint();}
});
sheet.addEventListener('cancel',e=>{
  e.preventDefault();
  if(!['pre','result'].includes(overlay))dismiss();
});
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(overlay) {
    if(overlay==='pause'&&e.key.toLowerCase()==='p')dismiss();
    return;
  }
  if(/^[1-5]$/.test(e.key)) action(market?'select':'choose',String(+e.key-1));
  if(phase==='trade'&&(e.key.toLowerCase()==='p'||e.key==='Escape')){
    e.preventDefault();modal('pause');
  }
});
document.addEventListener('visibilitychange',()=>{
  lastFrame=performance.now();
  if(document.hidden&&phase==='trade'&&!overlay)modal('pause');
});
applyPrefs();showStart();requestAnimationFrame(frame);
})();
