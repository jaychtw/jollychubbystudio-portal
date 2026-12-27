/* Each fish is [midpoint, altitude in scene coordinates, signed travel].
 * Moon position goes from -1 to 1. The two fixed endpoints are the roofs.
 * The last pair in each row is the optional star's fish and moon position.
 */
const crossings = [
  ['The first ferry','第一班渡船',550,555,[[720,504,-325]],1,-.15],
  ['Two currents','雙向潮汐',575,545,[[536,550,-150],[898,504,157]],1,.12],
  ['Paper wings','紙翅',612,543,[[510,525,120],[727,437,112],[930,545,103]],2,.78],
  ['The bell tower','鐘樓',585,500,[[665,570,-200],[955,390,50],[445,430,65]],1,-.21],
  ['A knot of light','光結',510,480,[[575,440,170],[800,440,195],[815,635,-210]],2,-.82],
  ['The long way round','繞遠路',625,485,[[840,550,155],[650,375,-65],[605,620,185],[410,485,-40]],3,.65],
  ['Against the tide','逆潮',535,625,[[440,365,60],[455,495,40],[750,405,130],[945,580,-110],[610,630,-195]],3,.8],
  ['The turning sky','天旋',545,480,[[805,530,120],[855,370,-195],[555,535,100],[810,660,-95],[520,375,-110]],1,.86],
  ['Leave a light on','留一盞燈',545,495,[[730,365,65],[900,495,-135],[445,365,45],[875,660,80],[555,630,145],[605,500,-80]],6,.91]
].map(([en,zh,left,right,fish,host,phase],index)=>{
  const points=[[222,left,0],...fish,[1218,right,0]]
  return {en,zh,left,right,points,index,last:fish.length+1,host,star:points[host][0]+points[host][2]*phase}
})
function at(p,q){return p[0]+p[2]*q}
function jumpWindow(a,b) {
  const r=278**2-((b[1]-a[1])*1.38)**2
  if(r<0)return null
  const dx=b[0]-a[0],v=b[2]-a[2]
  if(!v)return dx*dx<=r?[-1,1]:null
  const center=-dx/v,span=Math.sqrt(r)/Math.abs(v)
  return Math.abs(center)>1+span?null:[Math.max(-1,center-span),Math.min(1,center+span)]
}
function choices(level,path,q) {
  const current=level.points[path[path.length-1]], candidates=[]
  const end=path.length===level.last
  for(let i=end?level.last:1;i<=(end?level.last:level.last-1);i++){
    if(path.includes(i))continue
    const range=jumpWindow(current,level.points[i])
    if(range)candidates.push({i,range,ready:q>=range[0] && q<=range[1]})
  }
  return candidates
}
// Backtrack only on request. A hint guides a single leap, never plays it.
function nextStep(level,path){
  if(path.length>level.last)return true
  for(const move of choices(level,path,0)){
    if(nextStep(level,path.concat(move.i)))return move
  }
  return null
}

// One exchange at each window. The last line leads back to the first.
const bedtime=[
  {en:['A cat asked the moon for a lift.'],zh:['有一隻貓，想搭月亮的便車。']},
  {en:['“I have to be back by dawn,”','said the moon.'],zh:['「天一亮，我就得回去囉。」','月亮說。']},
  {en:['“So do I,” said the cat.'],zh:['「我也是呀。」貓說。']},
  {en:['A temple bell rang twice.'],zh:['廟裡的鐘，敲了兩下。']},
  {en:['“Who’s waiting up for you?”','asked the moon.'],zh:['「誰還醒著，在等你呢？」','月亮問。']},
  {en:['“Someone I promised','a bedtime story.”'],zh:['「有個小傢伙。','我答應過，要說個睡前故事。」']},
  {en:['“How does it begin?”'],zh:['「故事是怎麼開始的呢？」']},
  {en:['“A cat asked the moon for a lift.”'],zh:['「有一隻貓，想搭月亮的便車。」']}
]
