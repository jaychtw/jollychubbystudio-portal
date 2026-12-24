// The cottage clock moves only when the player acts. No real-time decay.
(function (scope) {
  'use strict';
  const pets = {
    dog: {name:'Biscuit', breed:'Golden Retriever', ages:['Puppy','Young dog','Adult dog'],
      description:'Collects lost socks and thinks every ball is an invitation to play fetch.',
      game:'Go fetch!', meals:['Puppy food','Junior dog food','Dog food'], care:'Wash', gameWish:'Want to play fetch?',
      room:'room', size:[1,1.1,1.18], head:[[48,9,-19,51],[54,7,-10,46],[59,6,-8,41]],
      notes:['Came home with a blue bandana and two very muddy paws.','Finally caught a ball before it bounced!','Still tries to sit on my lap. All four paws stick out.']},
    cat: {name:'Misty', breed:'Silver tabby', ages:['Kitten','Young cat','Adult cat'],
      description:'Loves a sunny windowsill and the sound of a crinkly paper bag.',
      game:'Mouse hunt', meals:['Kitten food','Junior cat food','Cat food'], care:'Groom', gameWish:'Let’s chase mice!',
      room:'room', size:[.9,1,1.09], head:[[43,18,-20,41],[53,14,-11,40],[56,12,-7,39]],
      notes:['Spent the first afternoon stalking a speck of dust.','Made it all the way up to the windowsill in one jump.','Has claimed the armchair. I’m allowed to sit on the edge.']},
    bird: {name:'Pip', breed:'Budgie', ages:['Chick','Fledgling','Adult budgie'],
      description:'A tiny blue singer who whistles back to the kettle.',
      game:'Sing it back', meals:['Budgie pellets','Budgie pellets','Budgie pellets'], care:'Bathe', gameWish:'Can you copy my tune?',
      room:'room', size:[.72,.84,.98], head:[[46,10,-14,45],[38,9,-13,40],[29,8,11,29]],
      notes:['Arrived in a puff of sky-blue feathers.','Learned the first three notes of my favorite song.','Can sing the whole song now, with an extra chirp at the end.']},
    hen: {name:'Marigold', breed:'Buff Orpington', ages:['Chick','Pullet','Adult hen'],
      description:'Spots a shiny button from across the garden. Always first to the picnic.',
      game:'Picnic pairs', meals:['Chick feed','Grower feed','Hen feed'], care:'Groom', gameWish:'Let’s find some pairs!',
      room:'garden', size:[.71,.91,1.03], head:[[46,11,-13,46],[40,8,-11,38],[33,9,8,34]],
      notes:['Fell asleep in my hands, as light as a dandelion.','Grew a little red comb and discovered dust baths.','Led a proud parade along the garden fence this morning.']},
    pony: {name:'Toffee', breed:'Shetland pony', ages:['Foal','Yearling','Adult pony'],
      description:'Knows every path through the orchard, even the muddy ones.',
      game:'Orchard trail', meals:['Soft hay','Meadow hay','Meadow hay'], care:'Groom', gameWish:'Let’s visit the orchard!',
      room:'garden', size:[.96,1.06,1.17], head:[[34,9,9,36],[28,9,8,34],[20,9,5,27]],
      notes:['Took a wobbly trot past the apple tree.','Can find the way home from every corner of the orchard.','Greeted me at the gate with a magnificent toss of that golden mane.']},
    panda: {name:'Bao', breed:'Giant panda', ages:['Cub','Young panda','Adult panda'],
      description:'Can hear a bamboo leaf rustle even in the middle of a nap.',
      game:'Bamboo basket', meals:['Milk','Bamboo shoots','Fresh bamboo'], care:'Groom', gameWish:'Let’s gather bamboo!',
      room:'bamboo', size:[.87,1.04,1.17], head:[[40,16.5,-20,42],[39,11,-15,38],[48,10,-6,34]],
      notes:['Rolled into my lap and went right back to sleep.','Learned to hold a bamboo shoot with both paws. Crunch!','Climbed the tallest tree in the grove and found the perfect spot for a nap.']}
  };
  // Localized text overlays leave each pet’s artwork and growth data identical.
  const zh = {
    dog: {name:'餅乾', breed:'黃金獵犬', ages:['幼犬','小狗','成犬'],
      description:'最愛收集落單的襪子。只要看到球，就以為有人要陪牠玩接球。',
      game:'撿球高手', meals:['幼犬飼料','成長配方飼料','成犬飼料'], care:'洗澡', gameWish:'陪我玩撿球好嗎？',
      notes:['剛到家時，脖子上繫著藍色領巾，兩隻前腳全是泥巴。','今天終於在球落地前接住了！','還是喜歡窩在我腿上，四隻腳卻都懸在外面了。']},
    cat: {name:'小霧', breed:'銀虎斑貓', ages:['幼貓','小貓','成貓'],
      description:'喜歡在窗台上曬太陽，一聽到紙袋沙沙響就會跑過來。',
      game:'抓抓小老鼠', meals:['幼貓飼料','成長配方飼料','成貓飼料'], care:'梳毛', gameWish:'一起來抓老鼠！',
      notes:['來我家的第一個下午，光是追一粒灰塵就玩了好久。','今天只跳了一次，就躍上了窗台！','整張扶手椅都歸牠了，我只能坐在邊邊。']},
    bird: {name:'啾啾', breed:'虎皮鸚鵡', ages:['雛鳥','幼鳥','成鳥'],
      description:'小小的藍色歌手，水壺一鳴笛就跟著吹口哨。',
      game:'跟著唱', meals:['鸚鵡飼料','鸚鵡飼料','鸚鵡飼料'], care:'洗澡', gameWish:'你能跟著我唱嗎？',
      notes:['剛來的時候，像一團天藍色的小絨球。','學會了我最愛那首歌的前三個音。','現在整首歌都會唱了，還會在最後加一聲「啾」！']},
    hen: {name:'小菊', breed:'黃羽奧平頓雞', ages:['小雞','小母雞','母雞'],
      description:'隔著整座花園都能看見一顆亮晶晶的鈕扣。每次野餐，牠總是第一個到。',
      game:'野餐配對', meals:['小雞飼料','成長期飼料','母雞飼料'], care:'理毛', gameWish:'一起找出成對的點心吧！',
      notes:['在我的手心裡睡著了，輕得像朵蒲公英。','長出了小小的紅雞冠，還學會了洗沙浴。','今天一早，牠就神氣地領著大家沿著圍籬走了一圈。']},
    pony: {name:'太妃', breed:'雪特蘭小馬', ages:['小馬駒','一歲馬','成馬'],
      description:'果園裡的每條小路都認得，連泥濘的小徑也難不倒牠。',
      game:'果園探險', meals:['柔軟乾草','牧草','牧草'], care:'梳毛', gameWish:'一起去果園吧！',
      notes:['第一次跑過蘋果樹，腳步還有點搖搖晃晃。','從果園的任何角落都找得到回家的路了。','今天在門口迎接我時，還帥氣地甩了甩金色鬃毛。']},
    panda: {name:'寶寶', breed:'大貓熊', ages:['幼年期','成長期','成年期'],
      description:'就算睡得正香，也聽得見竹葉輕輕搖動的聲音。',
      game:'竹林小幫手', meals:['奶水','嫩竹筍','新鮮竹子'], care:'梳毛', gameWish:'一起來採竹子吧！',
      notes:['一滾進我懷裡，馬上又睡著了。','學會用兩隻前腳抱著竹筍吃了。喀滋！','爬上竹林裡最高的那棵樹，找到了最適合午睡的地方。']}
  };
  const hats = {
    bow:['Berry bow',35], daisy:['Daisy chain',45], party:['Party pop',55], beret:['Cherry beret',65],
    straw:['Sun hat',80], wizard:['Stargazer',105], tiara:['Rose tiara',125], crown:['Golden crown',150]
  };
  const zhHats = {bow:'莓果蝴蝶結',daisy:'雛菊花環',party:'派對帽',beret:'櫻桃貝雷帽',
    straw:'遮陽草帽',wizard:'星空巫師帽',tiara:'玫瑰小皇冠',crown:'黃金皇冠'};
  const info=(kind,lang)=>lang==='zh-TW'?{...pets[kind],...zh[kind]}:pets[kind];
  function hatTitle(id,lang) {
    if(!id)return lang==='zh-TW'?'不戴帽子':'No hat';
    return lang==='zh-TW'?zhHats[id]:hats[id][0];
  }
  function petName(s,kind,lang) {
    const p=s.friends[kind];
    return p?.named===true?p.name:info(kind,lang).name;
  }
  const actions = ['feed','play','clean','cuddle'];
  const starters = Object.keys(pets).filter(k=>k!=='panda');
  const stage=p=>p.day>=5?2:p.day>=3?1:0;
  const unlocked=s=>starters.some(k=>{
    const p=s.friends?.[k];
    return Number.isSafeInteger(p?.day) && stage(p)===2;
  });
  const roster=s=>unlocked(s)?[...starters,'panda']:[...starters];
  const clamp = n => Math.min(100,Math.max(5,n));
  function fresh(kind) {
    return {name:pets[kind].name,named:false,day:1,done:[],needs:[73,52,84,90],hat:'',games:0,best:0,strokes:0};
  }
  function create() {
    return {version:2,current:'dog',coins:120,owned:[],photos:[],sound:true,music:false,still:false,
      friends:Object.fromEntries(starters.map(k=>[k,fresh(k)]))};
  }
  function validRoster(s,kinds) {
    const named=p=>p && typeof p.name==='string' && p.name.trim() && p.name.length<=28 && Number.isSafeInteger(p.day) && p.day>0;
    const counter=n=>Number.isSafeInteger(n) && n>=0;
    return !!(s.friends && Object.keys(s.friends).length===kinds.length && kinds.includes(s.current) &&
      counter(s.coins) && [s.sound,s.music,s.still].every(v=>typeof v==='boolean') &&
      Array.isArray(s.owned) && s.owned.every(x=>typeof x==='string' && Object.hasOwn(hats,x)) && Array.isArray(s.photos) &&
      s.photos.every(f=>named(f) && kinds.includes(f.kind) && stage(f)===f.stage && (!f.hat||s.owned.includes(f.hat))) &&
      kinds.every(k=>{
        const p=s.friends[k];
        return named(p) && (s.version===1 || typeof p.named==='boolean') && [p.games,p.best,p.strokes].every(counter) && p.best<=10 &&
          (!p.hat||s.owned.includes(p.hat)) && Array.isArray(p.done) && p.done.every(a=>actions.includes(a)) &&
          new Set(p.done).size===p.done.length &&
          Array.isArray(p.needs) && p.needs.length===4 && p.needs.every(n=>Number.isFinite(n)&&n>=0&&n<=100);
      }));
  }
  function valid(s) {
    return s?.version===2 && validRoster(s,roster(s));
  }
  function restore(raw) {
    if(raw?.version!==1)return valid(raw)?raw:null;
    if(!validRoster(raw,starters))return null;
    // Version 1 stored names in English and did not track whether they were edited.
    const friends=Object.fromEntries(starters.map(k=>{
      const p=raw.friends[k];
      return [k,{...p,named:p.name!==pets[k].name}];
    }));
    const s={...raw,version:2,friends};
    if(unlocked(s))friends.panda=fresh('panda');
    return valid(s)?s:null;
  }
  const ready=p=>p.done.includes('feed') && p.done.length>=3;
  function wish(p) {
    if(ready(p))return 'sleep';
    if(p.done.length>=2&&!p.done.includes('feed'))return 'feed';
    const choices=actions.filter(x=>!p.done.includes(x));
    return choices.sort((a,b)=>p.needs[actions.indexOf(a)]-p.needs[actions.indexOf(b)])[0];
  }
  function care(s,action,bonus=0) {
    const p=s.friends[s.current];
    if(!p || !roster(s).includes(s.current))return {earned:0,grew:false,night:false,first:false,newlyUnlocked:false};
    const first=!p.done.includes(action), wanted=wish(p)===action;
    let earned=0,grew=false,night=false,newlyUnlocked=false;
    if(action==='sleep') {
      if(ready(p)){
        night=true;
        const before=stage(p);
        p.day++;
        p.needs=[clamp(p.needs[0]-37),clamp(p.needs[1]-34),clamp(p.needs[2]-29),100];
        earned=p.done.length===4?20:10;
        p.done=[];
        grew=before!==stage(p);
        if(grew)earned+=25;
        if(grew && stage(p)===2 && !s.friends.panda){
          s.friends.panda=fresh('panda');
          newlyUnlocked=true;
        }
      } else p.needs[3]=100;
    } else if(actions.includes(action)) {
      if(first) {
        p.done.push(action);
        earned=5+(wanted?5:0);
        p.needs[3]=clamp(p.needs[3]-(action==='play'?27:13));
      }
      if(action==='feed')p.needs[0]=100;
      if(action==='clean')p.needs[2]=100;
      if(action==='play'){
        p.needs[1]=100;
        if(first){p.needs[2]=clamp(p.needs[2]-12);p.needs[0]=clamp(p.needs[0]-10);}
        p.games++;
        p.best=Math.max(p.best,bonus);
        earned+=bonus;
      }
      if(action==='cuddle'){
        p.strokes++;
        p.needs[1]=clamp(p.needs[1]+18);
        p.needs[3]=clamp(p.needs[3]+10);
      }
    }
    s.coins+=earned;
    return {earned,grew,night,first,newlyUnlocked};
  }
  function wear(s,id) {
    if(!s.friends[s.current] || !roster(s).includes(s.current))return false;
    if(id && !Object.hasOwn(hats,id))return false;
    if(id && !s.owned.includes(id)){
      if(s.coins<hats[id][1])return false;
      s.coins-=hats[id][1];
      s.owned.push(id);
    }
    s.friends[s.current].hat=id;
    return true;
  }
  scope.Cottage={pets,hats,info,hatTitle,petName,actions,create,valid,restore,stage,ready,wish,care,wear,unlocked,roster};
})(globalThis);
