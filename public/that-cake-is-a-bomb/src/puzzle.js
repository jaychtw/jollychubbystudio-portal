// All layers use the same angular index. Increasing by one moves right across
// the visible front of the cake and wraps around the back.
const CakePuzzle = (() => {
  const recipes = [
    {n:6, names:['Sky-Blue Birthday','晴空生日蛋糕'], clues:[
      ['Every bomb hides under a cherry.', '三顆炸彈都藏在櫻桃下。'],
      ['The top and middle bombs line up.', '上層和中層的炸彈在同一列。'],
      ['The bottom bomb is opposite the top bomb.', '下層炸彈在上層炸彈的正對面。']
    ]},
    {n:8, names:['Strawberry Waltz','草莓圓舞曲'], clues:[
      ['Mint is safe on every tier.', '每一層的薄荷都安全。'],
      ['A strawberry hides the top bomb.', '上層炸彈藏在草莓下。'],
      ['The middle bomb is one step right of the top bomb.', '從上層炸彈往右一格，就是中層炸彈的位置。'],
      ['The bottom bomb is under a cherry, opposite the middle bomb.', '下層炸彈藏在櫻桃下，與中層炸彈正對。']
    ]},
    {n:10, names:['Midnight Truffle','午夜松露巧克力'], clues:[
      ['Both neighbors of the top bomb have mint.', '上層炸彈左右兩塊都是薄荷。'],
      ['The middle bomb is opposite the top bomb.', '中層和上層的炸彈正好相對。'],
      ['The bottom bomb is two steps right of the middle bomb.', '從中層炸彈往右兩格，就是下層炸彈的位置。'],
      ['The top and bottom bombs have matching toppings.', '上層和下層炸彈的配料一樣。']
    ]}
  ];
  function solve(level, [a,b,c]){
    const n=a.length, solutions=[];
    for(let i=0;i<n;i++){
      const j=[i,(i+1)%n,(i+n/2)%n][level];
      const k=(j+(level===2?2:n/2))%n;
      const ok=[
        a[i]==='cherry' && b[j]==='cherry' && c[k]==='cherry',
        a[i]==='berry' && b[j]!=='mint' && c[k]==='cherry',
        a[(i+n-1)%n]==='mint' && a[(i+1)%n]==='mint' && c[k]===a[i]
      ];
      if(ok[level]) solutions.push([i,j,k]);
    }
    return solutions;
  }
  function make(level,seed) {
    let state=seed>>>0;
    const rand=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
    const {n}=recipes[level];
    const shuffled=s=>{
      const t=Array.from(s,x=>({c:'cherry',b:'berry',m:'mint'})[x]);
      for(let i=n-1;i>0;i--){const j=rand(i+1);[t[i],t[j]]=[t[j],t[i]]}
      return t;
    };
    for(let tries=0;tries<2000;tries++){
      const toppings=[
        ['ccbbmm','cccbbm','cccbbm'],
        ['ccbbbmmm','cccbbbmm','cccbmbbm'],
        ['mmmmbmbbcc','ccccbbbmmm','cccbbbbmmm']
      ][level].map(shuffled);
      if(toppings[0][0]!=='berry' && level===0)continue;
      const valid=solve(level,toppings);
      if(valid.length!==1)continue;
      const [a,b,c]=toppings;
      if(level===0 && a.filter((t,i)=>t==='cherry'&&b[i]==='cherry').length!==2)continue;
      if(level===1 && a.filter((t,i)=>t==='berry'&&b[(i+1)%n]!=='mint').length!==2)continue;
      if(level===2 && a.filter((t,i)=>a[(i+n-1)%n]==='mint'&&a[(i+1)%n]==='mint').length<3)continue;
      return {level,n,seed:seed>>>0,toppings,bombs:valid[0]};
    }
    return make(level,level+172);
  }
  function start(board){
    return {board, eaten:board.toppings.map(row=>row.map(()=>false)),flags:[-1,-1,-1],scans:[false,false,false],bites:0,spent:0,status:'play'};
  }
  function stars(g){return Math.floor(g.bites/3)-g.spent}
  function act(g,type,t,i){
    if(g.status!=='play'||!Number.isInteger(t)||!Number.isInteger(i)||t<0||t>2||i<0||i>=g.board.n)return false;
    const bomb=g.board.bombs[t];
    if(type==='scan'){
      if(g.scans[t]||!stars(g)||g.eaten[t].filter(Boolean).length===g.board.n-1)return false;
      g.scans[t]=true;g.flags[t]=bomb;g.spent++;return true;
    }
    if(g.eaten[t][i])return false;
    if(type==='flag'){
      if(g.scans[t])return false;
      g.flags[t]=g.flags[t]===i?-1:i;return true;
    }
    if(type!=='eat'||g.flags[t]===i)return false;
    if(i===bomb){g.status='lost';return true}
    g.eaten[t][i]=true; g.bites++;
    if(g.bites===3*(g.board.n-1))g.status='won';
    return true;
  }
  return {recipes,make,solve,start,act,stars};
})();
