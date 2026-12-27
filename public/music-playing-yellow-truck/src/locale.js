// Taiwan is the home audience. A saved English preference takes precedence.
(() => {
 'use strict';
 const words={
  title:['暴走垃圾車','Music Playing Yellow Trucks'],
  description:['開著垃圾車穿梭在傍晚的臺灣街頭，靠邊接住垃圾袋、補充氮氣，搶先跑完三圈！','Race a musical garbage truck through Taiwanese streets at dusk. Pull over for flying trash bags, stack nitro and win the three-lap Dusk Circuit.'],
  loading:['車隊準備中…','Warming up the convoy…'],
  interrupted:['遊戲中斷','Game interrupted'],
  webgl:['遊戲需要 WebGL。請使用新版瀏覽器，開啟圖形加速後重新載入。','This game needs WebGL. Try reloading in a current browser with graphics acceleration enabled.'],
  reload:['重新載入','Reload'],
  restoring:['正在恢復遊戲畫面…','Restoring graphics…'],
  view:['賽道畫面與儀表板','Race view and instruments'],
  controls:['遊戲操作','Game controls'],
  instructions:['選好車輛和音樂後，按 Enter 開始比賽。W 加速，A 和 D 轉向，S 煞車。在黃色補給區排隊收垃圾，站內不會互撞。賽道上同級車也不能互相撞開。Shift 甩尾，E 噴射，補給時按空白鍵調大音量，Esc 暫停。按 M 切換音效，按 L 切換語言。','Choose a truck and melody. Press Enter to race. Use W to accelerate, A and D to steer, S to brake. Queue in single file at yellow pit stops, where all trucks are safe. On the road, trucks in your class cannot shove you aside. Shift to drift, E to boost, Space to crank the speakers during refills, and Escape to pause. M toggles sound. L switches languages.'],
  switchLang:['English','繁中'],
  switchAria:['Switch to English (L)','切換至繁體中文（L）'],
  selected:['已切換為繁體中文','Switched to English'],
  choose:['請選擇車輛和音樂','Choose your truck and melody.'],
  startCue:['共三圈。按 W 加速，在黃色補給區煞車，接住垃圾袋就能補充氮氣。','Three laps. Accelerate with W. Brake at yellow pit stops to collect nitro.'],
  placed:['比賽結束，你在六位車手中排名第 {0}。','Finished in position {0} of six.'],
  resumed:['繼續比賽','Resumed'],pausedCue:['比賽已暫停','Race paused'],
  unlockCue:['已解鎖白色資源回收車！','Unlocked the White Recycler!'],
  guide:['玩法說明','How to play'],muted:['已靜音','Muted'],on:['音效開啟','Sound on'],off:['音效關閉','Sound off'],
  start:['開始比賽','Start race'],rotate:['拖曳旋轉車輛','DRAG TO ROTATE'],
  selectTruck:['選擇車輛','CHOOSE YOUR TRUCK'],nitro:['氮氣 {0} 格','{0} NITRO'],
  melody:['選擇音樂','MELODY'],burst:['瞬間衝刺','Instant burst'],surge:['短暫蓄力，持續加速','Wind-up  /  Long surge'],
  locked:['尚未解鎖，完成一場比賽即可解鎖','Locked • Finish a race to unlock'],unlock:['完賽解鎖','FINISH 1 RACE'],
  unlockHint:['總是跟在後面的那台車…完賽就能解鎖！','Always trailing right behind… Finish a race to unlock.'],
  intro:['六輛車，跑三圈。同級車不能互相撞開！','Six trucks. Three laps. Rivals in your class can’t shove you aside.'],
  curb:['倒垃圾小撇步','CURBSIDE RULES'],
  bags:['一般垃圾三袋補一格，粉紅大袋抵三袋，綠袋讓下次噴射放出臭氣。','Three bags fill one bar. Pink bags fill a whole bar. Green bags arm a stink cloud.'],
  items:['電風扇會卡住排氣管，噴霧罐會讓車暴衝。鬆開油門等阿嬤半秒，免費衝刺！','Fans jam the exhaust. Aerosols launch you. Lift off for Granny to earn a free burst.'],
  touch:['用畫面按鈕轉向、煞車、甩尾或噴射。輪到你補給時可按擴音。','Use the on-screen controls. Tap Crank during your refill.'],
  back:['知道了','Got it'],win:['奪冠！','VICTORY!'],complete:['比賽結束','RACE COMPLETE'],
  paused:['暫停','PAUSED'],pause:['暫停比賽','Pause race'],
  resume:['繼續比賽','Resume'],garage:['回車庫','Garage'],restart:['重新開始','Restart'],again:['再跑一場','Race again'],
  resetWarning:['重新開始或回車庫都會結束這場比賽。','Restarting or leaving will end this run.'],
  mirrorOn:['後照鏡開啟','Mirror on'],mirrorOff:['後照鏡關閉','Mirror off'],
  low:['畫質・省電','Quality • Lite'],high:['畫質・高','Quality • High'],
  circuit:['黃昏街道賽　／　共 3 圈','DUSK CIRCUIT    /    3 LAPS'],
  behind:['落後 {0} 公尺','{0} M BACK'],stats:['最快單圈 {0}　•　收了 {1} 袋　•　噴射 {2} 次','BEST LAP    {0}      •      {1} BAGS      •      {2} BOOSTS'],
  newRecord:['刷新個人紀錄！','NEW PERSONAL BEST'],best:['最佳成績　{0}','BEST RUN    {0}'],
  obtained:['已解鎖白色資源回收車','UNLOCKED    /    THE WHITE RECYCLER'],
  unlocked:['新車解鎖！','NEW TRUCK UNLOCKED'],finish:['衝線！','FINISH!'],go:['出發！','GO!'],
  pos:['名次','POS'],lap:['圈數','LAP'],queue:['排隊中・第 {0} 輛','QUEUE POSITION {0}'],
  exitQueue:['左轉＋油門即可離隊','STEER LEFT + GAS TO LEAVE'],
  pit:['補給站','PIT STOP!'],full:['補滿了，出發！','FULL • GO!'],jam:['排氣管卡住了！','EXHAUST JAM'],
  filling:['正在補充氮氣','REFILLING NITRO'],loud:['收垃圾速度 +35%','REFILL SPEED +35%'],
  brakeHere:['在黃色框內煞車','BRAKE IN THE YELLOW BOX'],ahead:['補給站　{0} 公尺　»','PIT STOP    {0} M    »'],
  alley:['捷徑　»','SHORTCUT    »'],draft:['跟車加速中','CONVOY SLIPSTREAM'],armed:['臭氣彈就緒','STINK CLOUD READY'],
  tempo:['節奏','TEMPO'],speaker:['[空白鍵] 調大音量','[SPACE]  CRANK VOLUME'],
  hints:['W 油門　A D 轉向　S 煞車　SHIFT 甩尾　E 噴射','W   GAS      A   D   STEER      S   BRAKE      SHIFT   DRIFT      E   BOOST'],
  left:['左轉','LEFT'],right:['右轉','RIGHT'],horn:['擴音','CRANK'],drift:['甩尾','DRIFT'],brake:['煞車','BRAKE'],gas:['油門','GAS'],boost:['噴射','BOOST'],
  finishGate:['終點','FINISH'],pitGate:['補給站','PIT STOP'],shortcutGate:['捷徑  »','SHORTCUT  »'],
  leftGate:['»  補給站  «','»  PIT STOP  «']
 };
 const instructions=[
  [['W  /  ↑','加速','按 A、D 或左右方向鍵轉向。'],['W  /  ↑','Accelerate','Steer with A / D or the left and right arrows.']],
  [['S  /  ↓','煞車收垃圾','在黃框內排成一列，不會互撞。框外按住可倒車。'],['S  /  ↓','Brake to collect','Queue safely in single file. Hold outside the pit to reverse.']],
  [['空白鍵','調大音量','輪到你補給時按下，居民的速度加快 35%！'],['SPACE','Crank the speakers','Make residents run 35% faster during your refill.']],
  [['E / 滑鼠右鍵','氮氣噴射','每次消耗一格。連續噴射，音樂最快可達兩倍速。'],['E  /  RMB','Fire nitro','Each full unit buys a boost. Chain for up to 2× tempo.']],
  [['SHIFT','甩尾','甩尾過彎，或用拖車的車尾掃開對手。'],['SHIFT','Drift','Take tight turns or whip the Hauler’s trailer.']],
  [['P  /  ESC','暫停','M 切換音效，R 切換後照鏡，L 切換語言。'],['P  /  ESC','Pause','M toggles sound, R the mirror and L the language.']]
 ];
 const trucks=[
  ['巷弄小霸王','邊開邊收','時速 26 公里內也能收垃圾，最適合鑽小巷。'],
  ['廚餘快車','廚餘四濺','噴射或挨撞時會灑出廚餘，讓後車打滑。'],
  ['經典黃色垃圾車','街坊最愛','音樂一響，居民跑來倒垃圾的速度加快 20%！'],
  ['夜市掃街車','強力清掃','刷掉路上的廚餘和臭氣，還能吸走掉落的垃圾袋。'],
  ['壓縮巨無霸','收過路費','撞開較輕的車，撞出的垃圾袋可補半格氮氣。'],
  ['雙節回收車','甩尾橫掃','甩動拖車掃開對手，回收大型家電還能補充氮氣。'],
  ['白色資源回收車','跟車加速','跟在黃車後方加速，還能回收家電和噴霧罐。']
 ];
 // Race emits stable English messages. Translate at presentation time so
 // a language change can repaint an active notification without resetting it.
 const events={
  'Exhaust jam':'排氣管卡住了！','Refill at a pit stop':'進補給站補充氮氣',
  'Chain ×2':'連續噴射 ×2','Chain ×3':'連續噴射 ×3',
  'Lift off for 0.5s • Granny!':'等一下阿嬤！鬆開油門半秒',
  'Good citizen! • Free boost':'好鄰居！送你一次噴射',
  'Louder! +35%':'音量加大！居民加速 35%！',
  'Aerosol • Emergency launch!':'噴霧罐爆了！小心暴衝！','Clang! • Jammed 0.8s':'鏘！排氣管卡住 0.8 秒',
  'Stink cloud armed':'臭氣彈就緒','Spring cleaning +1':'大掃除！氮氣 +1','Recycled +1':'資源回收！氮氣 +1',
  'Tight squeeze!':'小巷太窄了！','Shortcut!':'抄捷徑！','Final lap!':'最後一圈！','Lap 2 / 3':'第 2 圈，共 3 圈',
  'Whip-tail!':'甩尾橫掃！','Shove!':'撞開對手！','Lunch money!':'收過路費！',
  'Loose bag':'撿到垃圾袋！','Swept clean!':'掃乾淨了！'
 };
 let index=0;
 const api=window.L10n={
  get lang(){return index?'en':'zh-TW'},
  get tw(){return index===0},
  set(lang){index=lang==='en'?1:0},
  get font(){return 'ConvoyTC, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", "Heiti TC", sans-serif'},
  tr(key,...args){
   const value=words[key][index];
   return args.length?value.replace(/\{(\d+)\}/g,(_,n)=>args[n]):value
  },
  get guide(){return instructions.map(row=>row[index])},
  driver(i){
   if(index)return fleet[i];
   const [name,perk,desc]=trucks[i];return {name,perk,desc}
  },
  type(i){return (index?['SMALL CLASS','MEDIUM CLASS','HEAVY CLASS']:['小型車','中型車','重型車'])[i]},
  tune(i){return (index?['THE POWER OF ELISE','MAIDEN’S PRAYER BOOSTER']:['給愛麗絲','少女的祈禱'])[i]},
  notice(msg){return msg==='unlockHint'?api.tr(msg):index?msg:(events[msg]||msg)}
 };
})();
