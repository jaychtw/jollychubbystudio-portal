'use strict';
// Neutral, forward, down, MAX, and (Engineer only) back.
const names=['8+9','BREAKFAST AUNTIE','SITE UNCLE','TEMPLE MEDIUM','STORE CLERK','GRANDMA','BETEL BEAUTY','HSINCHU ENGINEER'];
const short=['8+9','AUNTIE','UNCLE','JITONG','CLERK','GRANDMA','BETEL BEAUTY','ENGINEER'];
const cn=['8+9','早餐店阿姨','工地大哥','乩童','超商萬能店員','台灣阿嬤','檳榔西施','竹科工程師'];
const techniques=[
 [
  ['Scooter Rampage','機車陣頭','Call in three scooters, one after another.','烙人！三輛機車輪番衝撞。'],
  ['Alley Rush','巷口連拳','Close the gap with three fast punches.','突進連打三拳，迅速貼身。'],
  ['Flip-Flop Slide','拖鞋滑踢','Slide under a high guard and sweep the legs.','滑踢下盤，破解站防。'],
  ['Midnight Motorcade','深夜車隊','Bring the whole crew down the street.','一聲令下，整隊機車呼嘯而過。']
 ],[
  ['Iced Milk Tea','大冰奶','Stomach cramps leave the rival open.','喝了就肚子痛，趁機追打。'],
  ['Iron Spatula Flurry','鐵鏟連打','Chain hits 2–4 into Egg Crepe Toss.','第 2 到 4 擊可接飛擲蛋餅。'],
  ['Egg Crepe Toss','飛擲蛋餅','Arc a sizzling crepe over a crouching guard.','拋出燙口蛋餅，破解蹲防。'],
  ['Morning Rush Hour','尖峰時段','Fire up the griddle and serve a full order.','煎台全開，吐司、蘿蔔糕、大冰奶！']
 ],[
  ['Slipper Boomerang','迴旋藍白拖','A missed slipper can hit on its return.','沒打中的藍白拖會回頭追擊。'],
  ['Rebar Piledriver','鋼筋落摔','Grab a nearby rival, even through a guard.','近身抓摔，防禦也擋不住。'],
  ['Paolyta B Chug','保力達 B','Drink up for a short bout of armor.','一口乾，短時間內獲得霸體。'],
  ['Urban Renewal','都更拆遷','Grab at close range. Call the excavator.','近身抓住對手，叫怪手進場。']
 ],[
  ['Talisman Seal','符咒定身','Bind the rival in place for a follow-up.','貼符定身，接著追擊。'],
  ['Shark-Tooth Cleave','鯊魚劍劈斬','A far-reaching slash beats low guards.','大範圍下劈，破解蹲防。'],
  ['Trance Charge','起乩','Trade 42 HP for meter and five seconds of reach.','消耗 42 點生命換取氣量，五秒內加長攻距。'],
  ['Fire Walk Descent','過火降駕','Dash through burning coals for a spirit slash.','踏過炭火，降駕連斬。']
 ],[
  ['Receipt Roll Whip','發票長鞭','Snap a roll of receipts across the aisle.','甩出整捲發票，遠距離牽制。'],
  ['Tea Egg Toss','茶葉蛋投擲','Lob a piping hot tea egg at your rival.','拋出一顆滾燙的茶葉蛋。'],
  ['Door Chime Parry','叮咚招架','Catch an incoming strike to ring the chime.','看準時機招架，叮咚一聲反擊。'],
  ['18 Skills of the Register','十八般武藝','Scan, microwave, serve oden and stamp.','掃碼、微波、淋關東煮，再蓋章。']
 ],[
  ['Force-Feed','阿嬤加菜','A full stomach slows walking and lowers jumps.','餵得太飽，走不快也跳不高。'],
  ['Feather Duster Lash','雞毛撢子','Swat jumpers out of the air.','一撢子把半空中的對手打下來。'],
  ['Nylon Bag Swing','茄芷袋重擊','Swing the loaded bag at their shins.','裝滿菜的茄芷袋專打下盤。'],
  ["Grandma Thinks You’re Starving",'有一種餓叫阿嬤覺得你餓','Bury the rival under home cooking.','家常菜、水果和保鮮盒一路堆上來。']
 ],[
  ['Betel Nut Volley','檳榔連發','Throw three fast betel nuts from a distance.','遠距離連擲三顆檳榔。'],
  ['Sliding Glass-Door Kick','玻璃門滑踢','A long, low kick closes the gap.','快速貼地滑踢，縮短距離。'],
  ['Neon Strobe Counter','霓虹閃光反擊','Time a counter to dazzle the attacker.','抓準對方出招時機，反擊致盲。'],
  ['Provincial Highway Blitz','省道霓虹幻影','Ricochet through a neon glass booth.','穿梭霓虹玻璃櫥窗，連環飛踢。']
 ],[
  ['Wafer Disc Toss','晶圓飛盤','Send a spinning wafer down the lane.','朝前方擲出高速旋轉的晶圓。'],
  ['Drone Turret','無人機砲台','Deploy an autonomous hovering gun.','部署無人機，自動瞄準射擊。'],
  ['Kuai Kuai Blessing','綠乖乖加持','Boost wafers and drones for six seconds.','放好綠乖乖，晶圓與無人機強化六秒。'],
  ['Production Line Down','產線當機','Crash the line and unleash the robotic arm.','藍白畫面鎖定對手，機械手臂出擊。'],
  ['Wrong Kuai Kuai','乖乖放錯包','Their next special blows up in their face.','丟出紅黃乖乖，對手下次必殺技會自爆。']
 ]
];
function moveTitle(id,slot=0){
 const pair=techniques[id][slot];return G.zh?pair[1]:pair[0].toUpperCase()
}
const nameOf=(i,full=false)=>G.zh?cn[i]:(full?names:short)[i],special=i=>moveTitle(i),ultimate=i=>moveTitle(i,3);
function venue(){return G.mode===3&&G.tour?G.stage^(G.tour.index%2):G.stage}
function venueTitle(id=venue()){return id?tr('TEMPLE COURT','廟埕夜祭'):tr('TAIPEI NIGHT MARKET','台北夜市')}
