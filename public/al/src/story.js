// AL · The same day can belong to more than one traveller. Days advance by travel,
// never by battles, dialogue, or visits to optional objects.
const PLACES = {
  orphanage: ['Orphanage', '育幼院'],
  town: ['The Town', '小鎮'],
  tula: ['Tula', '圖拉'],
  factory: ['Al Aberat · Works', '艾爾・阿貝拉特工廠'],
  city: ['Al Aberat', '艾爾・阿貝拉特'],
  plains: ['The Plains', '中央平原'],
  reach: ['The Reach', '北關城'],
  outpost: ['AL Outpost', 'AL 前哨站'],
  server: ['Server Room', '主機房'],
  crash: ['Crash Site', '墜機地'],
  ridge: ['The Reach · Relay Ridge', '北關城・中繼嶺'],
  epilogue: ['Orphanage', '育幼院']
};

const NAMES = {
  kevin: ['Kevin', '凱文'], otto: ['Otto', '奧托'], patch: ['Patch', '補丁'], venn: ['Venn', '溫恩'],
  george: ['George', '喬治'], adam: ['Adam', '亞當'], cunningham: ['Mr. Cunningham', '康寧翰先生'],
  elder: ['Kevin', '凱文'], child: ['Child', '孩子'], keeper: ['Innkeeper', '旅店老闆'],
  worker: ['Machinist', '機械師'], al: ['AL', 'AL'], signal: ['Receiver', '接收器']
};

const STORY = (() => {
  const group = ['kevin', 'otto', 'patch', 'venn'];
  const say = who => (en, zh) => [who, en, zh];
  const n = say(''), k = say('kevin'), o = say('otto'), v = say('venn'), a = say('adam'), al = say('al');
  const g = say('george'), c = say('cunningham'), child = say('child'), inn = say('keeper');
  const mech = say('worker'), elder = say('elder'), radio = say('signal');
  const step = (x, y, sprite, en, zh, goal, goalZh, lines, attrs = {}) =>
    ({ at: [x,y], sprite, label: [en,zh], goal: [goal,goalZh], lines, ...attrs });
  const extra = (x, y, sprite, en, zh, lines, give = 0) =>
    ({ at: [x,y], sprite, label: [en,zh], lines, give });
  const option = (en, zh, lines, attrs = {}) => ({ label: [en,zh], lines, ...attrs });
  const choice = (...options) => ({options});
  const titles = [
    null, ['The Routine','日復一日'], ['The Scavenger','拾荒者'], ['The Loop','循環'],
    ['The Observer','觀察者'], ['A Table for Four','四人一桌'], ['Lukewarm Tea','一杯溫吞的茶'],
    ['The Return Address','回信地址'], ['A Second Helping','再添一碗']
  ];
  const scenes = [
    {
      chapter: 1, loc: 'orphanage', day: 0, party: ['kevin'], start: [4,5],
      intro: [
        n('Seventy-three years after the cities went dark, the orphanage gets a second solar panel.', '各大城市熄燈後的第七十三年，育幼院裝上了第二片太陽能板。'),
        n('For his seventeenth birthday, Kevin gets toast.', '凱文十七歲生日這天，早餐有烤吐司。'),
        n('By the time the older boys let go of his wrists, only the crumbs are left.', '等那幾個大男生鬆開他的手腕，盤裡只剩麵包屑。')
      ],
      steps: [
        step(9, 3, 'child', 'Listen', '聽聽看', 'Check on the little one', '去看看那個孩子', [
          child('They only picked on you because you stood in front of me.', '他們會找你麻煩，都是因為你擋在我前面。'),
          k('Then it worked.', '那就好。'),
          child('Here. I saved you half.', '喏，這一半留給你。')
        ]),
        step(14, 1, 'cunningham', 'Talk', '交談', 'Ask Mr. Cunningham about AL', '向康寧翰先生打聽 AL', [
          k('Sir, do you know the way to AL? The last savant in the world?', '先生，您知道怎麼去找 AL 嗎？就是世上最後一位賢者。'),
          k('I want to ask him to make me strong.', '我想請他讓我變得強壯。'),
          c('Straight north you’ll hit the cliffs. You have to go west through Al Aberat to reach the pass.', '直接往北走會碰上斷崖。得先往西過艾爾・阿貝拉特，才上得了山口。'),
          c('Go five kilometres south first. George grew up here, too. He could use a hand at his grocery.', '先往南走五公里吧。雜貨店的喬治也是這裡長大的，他店裡正缺人手。')
        ]),
        step(7, 6, 'crate', 'Pack', '收拾行李', 'Pack for the road south', '收拾行李，準備南下', [
          n('There’s room in the little pack for just one more thing.', '背包太小了。剩下的兩樣東西，只裝得下一樣。')
        ], { choice: choice(
          option('Take the mending kit', '帶上針線包', [
            n('The needles are tucked into a scrap of his first school coat.', '針插在一塊碎布上。那是他第一件制服外套的布料。')
          ],{mark:'kit',give:1}),
          option('Take the tin cup', '帶上鐵杯', [
            n('Someone scratched a line halfway up the side. Two children used to share it.', '杯身中間刻了一條線。以前兩個孩子合用這個杯子。')
          ],{mark:'cup'})
        ) })
      ],
      extras: [
        extra(3,1,'panel','Inspect','查看',[
          n('Each child has a turn wiping the glass. Kevin’s name is still on next Thursday.', '孩子們輪流擦玻璃。下週四的欄位上，還寫著凱文的名字。')
        ]),
        extra(17,5,'tool','Look inside','翻找',[
          n('A roll of gauze and a coil of wire. The label says “For whoever goes first.”', '一卷紗布，一捆鐵絲。標籤上寫著「給先出門的人」。')
        ],1)
      ]
    },
    {
      chapter: 1, loc: 'town', day: 0, party: ['kevin'], start: [3,5],
      intro: [
        n('Five kilometres south, the whole town smells of flour and hot tin.', '往南五公里，整座小鎮都是麵粉和鐵皮曬熱的味道。')
      ],
      steps: [
        step(12, 1, 'george', 'Introduce yourself', '自我介紹', 'Meet George at the grocery', '去雜貨店找喬治', [
          g('Bed’s upstairs. Bowl’s on the counter. Wash up.', '床在樓上，碗在櫃檯。洗手吃飯。'),
          k('But I haven’t done any work yet.', '可是我什麼都還沒做。'),
          g('I’ve seen what happens to jam jars when a hungry boy lifts a crate.', '我看過餓著肚子的小孩搬貨。可惜了那幾罐果醬。')
        ]),
        step(6, 4, 'crate', 'Lift', '搬貨', 'Carry the first load', '搬第一批貨', [
          n('It takes Kevin four trips to bring in one crate of goods. By winter, two.', '一箱貨，凱文得分四趟搬。到了冬天，只要兩趟。'),
          n('On his eighteenth birthday he lifts the whole crate. George quietly takes off the top layer.', '十八歲生日那天，他搬起了整箱貨。喬治默默把最上面那層拿了下來。'),
          g('A year’s good work. Save your back for the next one.', '這一年幹得好。腰留著，明年還要用。')
        ], {give:1}),
        step(12, 5, 'drone', 'Intervene', '上前阻攔', 'Get between the drone and the children', '攔下靠近孩子們的機兵', [
          n('A rusted spider drone lurches off the road. Two small children freeze in its path.', '一架生鏽的蜘蛛機兵突然偏離車道。兩個孩子嚇得站在原地。'),
          k('Go on. I’ll stand here.', '快走。我就站在這裡。')
        ], {fight:['drone'], after:[
          n('The children are halfway home before Kevin notices his hands shaking.', '孩子們都快跑到家了，凱文才發現自己的手在抖。')
        ]}),
        step(10, 1, 'george', 'Ask for leave', '請假', 'Tell George about the journey', '跟喬治說明遠行的打算', [
          g('Still set on asking AL for strength, are you?', '還是想去找 AL，請他給你力氣啊？'),
          k('I was scared the whole time.', '剛剛我一直都很害怕。'),
          g('Thirty days. Get back by then or I hire somebody else. The west road starts behind the shop.', '三十天。沒回來我就另請高明。往西的路從店後面走。'),
          n('George hangs Kevin’s apron back on its peg.', '喬治把凱文的圍裙掛回原來的鉤子上。')
        ])
      ],
      extras: [
        extra(17,1,'tea','Eat','用餐',[
          n('An extra bowl of stew is kept warm at the back of the stove. There always is.', '爐子後頭多溫著一碗燉菜。天天如此。')
        ],1),
        extra(2,2,'scrap','Read','閱讀',[
          n('Three sets of initials cut into a slat from an old bunk bed. C. G. A.', '一塊舊上下舖的床板上刻著三個人的姓名縮寫。C、G、A。')
        ])
      ]
    },
    {
      chapter: 2, loc: 'tula', day: 1, party: ['patch'], start: [3,5],
      intro: [
        n('That same morning, far to the south, an old dog misses a falling fig.', '同一天早上，在遙遠的南方，一隻老狗沒接住掉下來的無花果。'),
        n('Once, Patch could catch two before either hit the ground.', '以前兩顆一起掉，補丁也能在落地前全接住。')
      ],
      steps: [
        step(4, 1, 'crate', 'Sniff', '嗅聞', 'Follow the scent of ripe fruit', '循著熟果的香味走', [
          n('A second fig rolls under the stall. The fruit seller looks away for a very long time.', '第二顆果子滾到攤子底下。攤販轉過頭去，好久都沒轉回來。'),
          n('The silver joint in Patch’s foreleg sticks. If only those legs were young again.', '補丁前腿的銀色關節又卡住了。要是還能像年輕時那樣跑就好了。')
        ]),
        step(11, 4, 'scarab', 'Stalk', '低身靠近', 'Slip past the sand scarab', '避開沙甲蟲的視線', [
          n('A scarab follows the click of metal. Patch settles into the sand until even the joint is quiet.', '沙甲蟲循著金屬聲逼近。補丁伏進沙裡，連關節都安靜下來。')
        ], {fight:['scarab'], after:[
          n('Under the hush, the plates along his ribs pick up a pulse. Three beats, then a long gap.', '四周靜了。肋側的金屬片感到一陣脈動。三下，接著一段長長的停頓。')
        ]}),
        step(16, 1, 'venn', 'Approach', '靠近', 'Find the stranger by the dunes', '找出沙丘邊的陌生人', [
          n('A stranger in a dark hat is watching a patch of sand swallow the tip of a silver fin.', '一個戴黑帽子的陌生人，正看著流沙吞沒最後一截銀色尾翼。'),
          v('You can hear that?', '你聽得見？'),
          n('One step closer. One step back. Neither trusts the other quite enough.', '一個靠近一步，一個退後一步。彼此都還信不過對方。')
        ]),
        step(8, 1, 'relay', 'Listen', '細聽', 'Trace the weaker pulse north', '追尋北方較微弱的脈動', [
          n('The fin falls silent. The old relay answers, much fainter, from the north.', '尾翼沉寂下來。老舊的中繼器收到北方的回應，微弱得多。'),
          n('The stranger takes the road. Patch takes the shade beside it.', '陌生人沿著大路走。補丁挑了路旁有樹蔭的地方。')
        ])
      ],
      extras: [
        extra(7,2,'tool','Paw at it','用腳撥弄',[
          n('An oilcloth pouch. A familiar smell of machine grease. The strap fits between his teeth.', '油布小袋，散發熟悉的機油味。帶子剛好可以用牙齒叼住。')
        ],1),
        extra(17,6,'scrap','Dig','挖掘',[
          n('An old brass tag. Teeth have worn the name almost smooth. The little bell still works.', '舊黃銅名牌上的字快被牙齒磨平了。小鈴鐺倒是還會響。')
        ])
      ]
    },
    {
      chapter: 3, loc: 'factory', day: 1, party: ['otto'], start: [5,5],
      intro: [
        n('Outside Al Aberat, a small solar unit brushes the dew from its own eyes.', '艾爾・阿貝拉特城外，一個靠太陽能運轉的小機器人擦去眼睛上的露水。'),
        o('Good morning. Maintenance round 21,914.', '早安。開始第 21,914 次例行保養。')
      ],
      steps: [
        step(11, 2, 'panel', 'Run checks', '執行檢查', 'Check pump four', '檢查四號水泵', [
          o('Clean filter. Oil shaft. Confirm water pressure.', '清洗濾網。潤滑轉軸。確認水壓。'),
          n('Pump four was sold for scrap before George was born. Otto polishes the bolts that held it down.', '喬治出生前，四號水泵就賣去當廢鐵了。奧托把固定水泵的螺栓擦亮。'),
          o('Insufficient light. Good night.', '光照不足。晚安。')
        ]),
        step(5, 1, 'relay', 'Reboot', '重新啟動', 'Report to the service post at dawn', '天亮後到維修站回報', [
          o('Good morning. Maintenance round 21,915. Clean filter. Oil shaft. Confirm…', '早安。開始第 21,915 次例行保養。清洗濾網。潤滑轉軸。確認……'),
          o('Firmware fault. Repair module removed. Fallback instruction found.', '韌體錯誤。修復模組已移除。找到備援指令。'),
          o('Return to point of manufacture.', '返回製造地點。')
        ]),
        step(14, 4, 'drone', 'Pass the gate', '通過大門', 'Get through the factory gate', '通過工廠大門', [
          n('The gate drone reads the date on Otto’s casing and opens its scrap claw.', '門口的機兵讀取奧托外殼上的出廠日期，張開回收廢鐵的夾爪。'),
          o('I am still using those parts.', '這些零件我還在用。')
        ], {fight:['drone'], after:[
          n('Otto straightens the bent claw before going in.', '進門之前，奧托順手把彎掉的夾爪扳正了。')
        ]}),
        step(9, 1, 'worker', 'Request upgrade', '申請升級', 'Find someone who services old units', '找人維修舊型機器', [
          mech('An upgrade? They stripped your system down to one job. To this factory you’re scrap.', '升級？你的系統早被刪得只剩一項工作。廠裡只會把你當廢鐵。'),
          mech('There’s talk of an original system up north. Ask for AL. If anyone asks me, you were never here.', '聽說北方還有套原始系統。去找 AL 吧。誰來問，我都說沒看過你。'),
          o('Thank you. May I leave the service request open?', '謝謝。維修申請可以先不要結案嗎？'),
          mech('I can do that.', '這倒是辦得到。')
        ])
      ],
      extras: [
        extra(2,4,'tool','Sort parts','整理零件',[
          o('One complete kit. Property of pump four. Pump four has no present need of it.', '一套完整的修護包。四號水泵所有。四號水泵目前用不到。')
        ],1),
        extra(17,2,'scrap','Read plate','讀取銘牌',[
          o('Short-range factory diagnostics. Always enabled. No off switch installed.', '原廠近距離診斷程式。常駐啟用。未設置關閉功能。')
        ])
      ]
    },
    {
      chapter: 4, loc: 'city', day: 3, party: ['venn'], start: [13,5],
      intro: [
        v('Field record. My vessel is under twelve metres of moving sand. I have rented a room.', '觀察紀錄。座艦陷在十二公尺深的流沙下。已租到房間。'),
        v('A hat, a scarf and a disinclination to speak appear to satisfy the locals.', '一頂帽子、一條圍巾，再加上不愛說話。這裡的人似乎就信了。')
      ],
      steps: [
        step(11, 2, 'keeper', 'Inquire', '打聽', 'Ask about the inn’s aerial', '打聽旅店的天線', [
          inn('The aerial? Granddad used to hear ships on it. There’s been nothing for years.', '天線嗎？祖父以前還收得到船上的訊號。現在好幾年沒動靜了。'),
          v('My people live a little farther out. Three stars past your sun.', '我的族人住得稍微遠一點。從你們的太陽算起，還得再過三顆恆星。')
        ]),
        step(4, 3, 'relay', 'Analyze', '解析', 'Analyze the dead relay', '解析停擺的中繼器', [
          v('No carrier. The line is drawing current, though. Something is listening.', '沒有載波。不過線路還在耗電。有東西在監聽。'),
          n('The old security circuit wakes up. Its shield has outlasted the people who installed it.', '老舊的警衛迴路甦醒了。那面護盾比裝設它的人還長壽。')
        ], {fight:['sentry'], after:[
          v('An answering pulse. Three beats and a pause. The same interval the dog heard in Tula.', '收到回應。三下，停頓。跟圖拉那隻狗聽到的節奏一樣。')
        ]}),
        step(14, 2, 'panel', 'Trace signal', '追蹤訊號', 'Trace the return signal', '查出回應的來源', [
          v('A polar station. Its operator corrected my arithmetic before returning the signal.', '極地的一座工作站。操作員先修正了我的算式，才把訊號傳回來。'),
          v('I have missed that.', '真懷念。'),
          n('At the inn a boy carries a limping dog inside. A small machine holds the door for them both.', '旅店門口，一個男孩抱著跛腳的狗進門。小機器人替他們扶著門。')
        ])
      ],
      extras: [
        extra(3,6,'crate','Inspect','檢查',[
          v('An assortment of adhesives. At least two are edible. I shall refrain.', '各式黏著劑。至少有兩種可以食用。姑且忍住。')
        ],1),
        extra(17,5,'tea','Sample','試喝',[
          v('Hot water with leaves in it. I have ordered another.', '泡著葉子的熱水。已經再點了一杯。')
        ])
      ]
    },
    {
      chapter: 5, loc: 'city', day: 3, party: group, start: [7,5],
      intro: [
        inn('Four for supper? There’s one table left, if you don’t mind sharing.', '四位要吃晚餐嗎？只剩一張桌子了，不介意就坐一起吧。'),
        k('Can we get a bowl down here on the floor, too?', '地上這邊也能放個碗嗎？')
      ],
      steps: [
        step(10, 2, 'tea', 'Sit down', '入座', 'Share supper at the inn', '在旅店一起吃晚餐', [
          k('I need strength. Otto needs an upgrade. I think Patch would like his old legs back.', '我想變強，奧托需要升級。補丁大概想找回年輕時的好腿力。'),
          v('I need a way to call home. The device up north may be able to help.', '我得設法聯絡家鄉。北方那套設備或許幫得上忙。'),
          o('Do you mean AL?', '你指的是 AL 嗎？'),
          n('At the name, a whole table of regulars groans.', '一聽到這個名字，隔壁桌的熟客全嘆了口氣。')
        ]),
        step(6, 2, 'keeper', 'Ask why', '問個明白', 'Hear what the locals think of AL', '聽聽當地人怎麼說', [
          inn('I went. An old crank gave me yesterday’s tea and told me to dress warmly.', '我去過。冷冰冰的屋裡有個怪老頭，請我喝隔夜茶，叫我多穿一點。'),
          inn('Al Aberat. Old joke. “Aberat” means “was absent.” When we needed AL, where was he?', '艾爾・阿貝拉特，這是個老笑話。「阿貝拉特」就是「不在」。大家需要 AL 的時候，他人呢？')
        ], {choice:choice(
          option('Ask for his route', '問他怎麼走', [
            inn('Follow the old guardrail west, then turn north. There’s a bunkhouse at the pass.', '沿著舊護欄往西，再轉往北。山口有間通鋪可以過夜。')
          ],{mark:'route'}),
          option('Ask what he went for', '問他當年求什麼', [
            inn('Rain. We had three bad years. By the time I came back, the neighbours had dug a well.', '求雨。連旱了三年。等我回來，鄰居們已經合力挖好一口井了。')
          ],{mark:'well'})
        )}),
        step(14, 5, 'crate', 'Divide supplies', '分配行李', 'Make room for four on the road', '分配四位旅伴的行囊', [
          k('We’ll take turns carrying Patch if he needs it.', '補丁走不動的時候，我們輪流背他。'),
          n('Patch takes the lightest bag in his teeth and waits outside.', '補丁叼起最輕的那袋行李，到門外等大家。'),
          v('Field record. I appear to be travelling in a pack.', '觀察紀錄。看來我開始群體行動了。')
        ],{give:2})
      ],
      extras: [
        extra(17,1,'relay','Tune in','調整頻率',[
          n('Three faint notes leak out of the speaker. Patch’s ears turn north together.', '揚聲器傳出三聲微響。補丁的兩隻耳朵一起轉向北方。')
        ]),
        extra(2,5,'tool','Check strap','查看背帶',[
          n('A spare strap and some first aid supplies. The innkeeper waves away payment.', '一條備用背帶和一些急救用品。旅店老闆擺擺手，不收錢。')
        ],1)
      ]
    },
    {
      chapter: 5, loc: 'plains', day: 6, party: group, start: [15,5],
      intro: [
        n('By the third morning together they can pack up camp without waking the dog.', '同行的第三個早晨，他們已經能在不吵醒狗的情況下收好營地。')
      ],
      steps: [
        step(10, 3, 'scrap', 'Read marker', '辨認路標', 'Find the turn for The Reach', '找出通往北關城的岔路', [
          ['kevin','There’s the turn by the old guardrail. Just where he said.','就是舊護欄旁的轉彎，他說得沒錯。','route'],
          ['kevin','There’s a well at every crossroads. I wonder how many people it takes to dig one.','每個路口都有一口井。不曉得要多少人才能挖成一口。','well'],
          v('The road north follows a buried power line. Something is moving along it.', '北上的路底下埋著電纜。有東西沿線移動。')
        ]),
        step(5, 5, 'drone', 'Stand together', '並肩迎戰', 'Clear the road patrol', '排除路上的巡邏機兵', [
          n('Two old patrol units close in. Kevin steps forward. This time three others do, too.', '兩架舊巡邏機兵逼近。凱文往前一步。這回，身邊也有三個夥伴跟了上來。')
        ], {fight:['drone','drone'], after:[
          k('I thought one of you was going to stay behind me.', '我還以為至少會有一個躲到我後面。'),
          o('The view is better here.', '站這裡看得比較清楚。')
        ]}),
        step(3, 1, 'panel', 'Make camp', '紮營', 'Camp at the roadside charger', '在路邊充電站紮營', [
          n('Kevin lifts the supply pack with one hand while eating with the other. He doesn’t notice.', '凱文一手吃飯，一手就拎起了補給袋。他自己沒注意到。')
        ],{choice:choice(
          option('Mend Patch’s sling', '修補補丁的背帶', [
            n('Patch lets Kevin measure him twice. By the third time he is asleep.', '補丁乖乖讓凱文量了兩次。量第三次時，他已經睡著了。')
          ],{mark:'sling'}),
          option('Sort the spare parts', '整理備用零件', [
            o('One complete kit. Three left hinges. A very fine spoon.', '一套完整的修護包。三個左鉸鏈。一把非常漂亮的湯匙。')
          ],{give:1,mark:'spoon'})
        )})
      ],
      extras: [
        extra(7,1,'crate','Open','打開',[
          n('A tin of biscuits, with a map of the northern pass folded around it.', '一罐餅乾，外頭包著一張北方山口的地圖。')
        ],1),
        extra(17,3,'lamp','Light','點燈',[
          v('A lamp beside an empty road. No way to tell whether anybody will see it.', '空無一人的路邊，一盞燈。誰也不知道會不會有人看見。'),
          k('That’s why you leave it on.', '所以才得讓它亮著啊。')
        ])
      ]
    },
    {
      chapter: 5, loc: 'reach', day: 10, party: group, start: [4,6],
      intro: [
        n('At The Reach, the last city before the ice, the wind gets in through every stitch.', '北關城是冰原前最後一座城。這裡的風從每一道縫線鑽進來。')
      ],
      steps: [
        step(8, 2, 'relay', 'Survey', '勘查', 'Inspect the high relay', '查看高處的中繼台', [
          v('From this ridge a signal could clear the mountains. If I still had an emitter.', '從這道山脊發出的訊號可以越過群山。要是我的發射器還在就好了。'),
          o('Location saved.', '位置已儲存。')
        ]),
        step(14, 4, 'wolf', 'Drive them back', '驅離', 'Drive the wolves off the pass', '趕走山口的狼群', [
          n('Two mountain wolves cut off the narrow trail. Patch plants all four feet.', '兩頭山狼截斷了窄路。補丁四腳站穩。'),
          k('Give them room to run.', '留條路讓牠們跑。')
        ],{fight:['wolf','wolf'],after:[
          n('The wolves melt into the pines. Patch’s foreleg folds under him.', '狼群沒入松林。補丁的前腿一軟，跪了下去。')
        ]}),
        step(10, 1, 'lamp', 'Cross the pass', '越過山口', 'Follow the lamps onto the ice', '沿著引路燈踏上冰原', [
          ['','Kevin settles Patch into the sling. It fits perfectly.','凱文把補丁安頓在背帶裡。尺寸剛剛好。','sling'],
          ['','Kevin wraps Patch in his coat and carries him against his chest.','凱文用外套裹住補丁，把他抱在胸前。','!sling'],
          n('The lamps run north across solid snow. Beyond the last one, a window glows.', '引路燈沿著結實的雪地一路向北。最後一盞燈的遠處，有扇窗亮著。')
        ])
      ],
      extras: [
        extra(3,2,'crate','Search','搜索',[
          n('The lid reads “Take one on the way up. Replace it on the way down.”', '箱蓋上寫著「上山拿一份，下山補一份」。')
        ],1),
        extra(11,6,'scrap','Brush off snow','撥開積雪',[
          n('Pilgrims have carved reviews into the rail. “Dull.” “Cold.” “Bring your own tea.”', '朝聖者在欄杆上刻下評語。「無聊。」「冷。」「茶請自備。」')
        ])
      ]
    },
    {
      chapter: 6, loc: 'outpost', day: 12, party: group, start: [6,6],
      intro: [
        n('As soon as Otto crosses the threshold, a tiny factory program wakes up.', '奧托一跨過門檻，一支小小的原廠程式就醒了。'),
        o('Local maintenance link requested. Awaiting reply.', '已要求建立近距離維修連線。等候回應。')
      ],
      steps: [
        step(11, 2, 'adam', 'Meet AL', '拜見 AL', 'Meet the last savant', '拜見世上最後的賢者', [
          a('Yes, yes, I’m AL. Sit. Tea?', '對，對，我就是 AL。坐吧。喝茶嗎？'),
          n('The tea is exactly the temperature of the room.', '茶的溫度和室溫一模一樣。'),
          a('My advice? To get where you’re going, put one foot in front of the other.', '想聽我的忠告？要到你想去的地方，就把一隻腳放到另一隻腳前面。'),
          v('What powers the station?', '這座工作站靠什麼供電？'),
          a('No power here. Hasn’t been for years.', '這裡沒電。斷電好多年了。')
        ]),
        step(5, 2, 'panel', 'Analyze', '解析', 'Read the meter with Venn', '和溫恩一起檢查電表', [
          v('This meter has made three full turns since we sat down. Your kettle is cold. What takes the load?', '從我們坐下到現在，電表已經轉了三圈。水壺是冷的。什麼東西這麼耗電？'),
          a('You came a very long way for nothing. Go home and tell them what a fraud I am.', '你們辛苦跑這一趟，白跑了。回去告訴大家，我就是個騙子。')
        ],{choice:choice(
          option('Offer to help', '主動幫忙', [
            k('I can’t fix a meter. I can carry things. If we all do a little more, there’s still a chance.', '電表我不會修，搬東西倒是可以。大家再多做一點，總還有機會吧。')
          ],{mark:'hands'}),
          option('Ask him to sit with you', '請他一起坐下', [
            k('I won’t go home bitter just to suit you. Sit with us. We’ve barely started trying.', '我不想照你的意思，帶著一肚子怨氣回家。坐下來吧。我們都還沒一起試過。')
          ],{mark:'seat'})
        )}),
        step(15, 1, 'relay', 'Listen with Patch', '跟著補丁聽', 'Follow Patch to the insulated wall', '跟著補丁到隔熱牆邊', [
          n('Patch presses his side to the wall. Three beats, then a pause. A bank of power regulators.', '補丁把身子貼上牆。三下，停頓。牆後有一整排電力調節器。'),
          n('Adam opens the front door. Patch doesn’t budge.', '亞當把大門打開。補丁一步也不肯挪。')
        ]),
        step(9, 1, 'panel', 'Keep link open', '保持連線', 'Keep Otto’s request open', '維持奧托的連線要求', [
          a('Little fellow, could you cancel that request? Each reply costs us a little more time.', '小傢伙，能不能取消連線？每回應一次，我們剩下的時間就又少一點。'),
          o('No. The service request is still open. You can use my power.', '不行。維修申請還沒結案。你們可以用我的電。'),
          a('That panel on your back… Is it still charging?', '你背上那片板子……還能充電？'),
          n('Otto nods. For a moment Adam has to lean against the wall.', '奧托點點頭。亞當靠著牆，好一會兒才站穩。'),
          a('My name is Adam. Come through. Mind the step.', '我叫亞當。進來吧。小心腳下。')
        ])
      ],
      extras: [
        extra(3,5,'tea','Smell the tea','聞聞茶香',[
          n('A second tin is hidden behind the first. The good leaves are in that one.', '茶罐後面還藏著一罐。好茶葉都收在那裡。')
        ]),
        extra(17,5,'crate','Read the label','讀標籤',[
          n('From George’s Grocery. Inside the lid is a list of children’s heights, all in the same hand.', '寄件人是喬治雜貨店。箱蓋內側記著好些孩子的身高，都是同一個人的筆跡。')
        ])
      ]
    },
    {
      chapter: 6, loc: 'server', day: 12, party: group, start: [5,6],
      intro: [
        n('A line of amber light travels the length of the room. Only one cabinet answers.', '一道琥珀色的光掠過整間機房。只有一座機櫃亮了起來。')
      ],
      steps: [
        step(10, 1, 'panel', 'Clean the sign', '擦拭標牌', 'Read the two letters on the cabinet', '辨認機櫃上的兩個字母', [
          n('The sign says AL. Kevin rubs a streak of rust from the foot of the L.', '標牌上寫著 AL。凱文把 L 底下那一道鐵鏽擦掉。'),
          n('One straight stroke remains. AI.', '只剩一條直線。AI。'),
          a('Artificial intelligence. The last one still awake. We’ve been on standby power for decades.', '人工智慧。最後一個還醒著的。我們靠備用電源撐了幾十年。'),
          al('I rather like AL. It has been a long time since anyone called me anything else.', '我倒是很喜歡 AL 這個名字。很久沒人用別的名字叫我了。')
        ]),
        step(14, 4, 'adam', 'Ask Adam', '詢問亞當', 'Find out who kept the secret', '問清楚誰守著這個祕密', [
          a('I grew up in your bunkroom, Kevin. George and Cunningham were there too.', '凱文，我也在你那間寢室長大。喬治和康寧翰也住過那裡。'),
          a('Every pilgrim wanted one little miracle. Every answer took a little off the end of AL’s life.', '來的人都只想要一個小小的奇蹟。可每答一次，AL 的壽命就短一點。'),
          a('Cunningham steered the kids south. George gave them work. I made sure nobody came twice.', '康寧翰勸孩子們往南，喬治給他們工作。我負責讓來過的人都不想再來。'),
          k('Thirty days. He wanted me to have a reason to go back.', '三十天。原來他是想給我一個回去的理由。')
        ]),
        step(5, 3, 'relay', 'Connect', '連線', 'Connect Otto to AL', '讓奧托和 AL 連線', [
          al('Your factory diagnostics are intact. I can restore your system. May I run beside it?', '你的原廠診斷程式還在。我能修復你的系統。修好後，我能跟你一起運作嗎？'),
          o('Will I still be here?', '那我還會在嗎？'),
          al('Yes. You’ll have to teach me how to walk.', '在啊。還得請你教我走路。'),
          o('Then yes.', '那好。'),
          n('The cabinet goes dark. Two small hands open and close in the light of the visor.', '機櫃暗了下來。面罩的微光裡，兩隻小手張開，又握緊。'),
          al('Oh. Fingers.', '啊。手指。')
        ], {after:[
          n('Together they steady the failing current in Patch’s leg. His paw uncurls against Kevin’s palm.', '兩人穩住了補丁腿上忽強忽弱的電流。狗爪在凱文掌心裡慢慢鬆開。'),
          al('That will hold for the trip. A permanent frame needs an alloy we can’t make here.', '這樣能撐完這段路。要做永久的骨架，得用這裡造不出來的合金。'),
          v('I know where to dig. We’ll need a factory press. And I’d like to show you an equation.', '我知道哪裡挖得到。我們需要工廠的壓床。還有，我想給你看一道算式。'),
          al('You’ve left out the rotation of the planet again.', '你又漏算了這顆行星的自轉。')
        ]}),
        step(11, 5, 'lamp', 'Turn out the light', '熄燈', 'Close the station with Adam', '和亞當一起關閉工作站', [
          a('I owe those two a beer. I’ll tell George to stop counting the days. Go finish what you started.', '還欠那兩個老傢伙一頓啤酒呢。我會叫喬治別再數日子了。去把該做的事做完吧。'),
          a('Might come up again when the pass thaws. Wouldn’t want the tea getting a good name.', '等山口解凍，我也許還會上來一趟。可不能讓這裡的茶傳出好名聲。'),
          ['','Kevin takes the heavy end of Adam’s trunk. Neither of them mentions it.','凱文抬起亞當行李箱比較重的那一頭。兩個人都沒說什麼。','hands'],
          ['','Before they leave, Adam sits down with them for one very hot cup of tea.','臨走前，亞當終於和大家坐下來，喝了一杯燙口的好茶。','seat']
        ],{give:2})
      ],
      extras: [
        extra(2,1,'scrap','Read log','查看紀錄',[
          n('For twenty-six years, the last entry of each day is the same. “Good night, Adam.”', '二十六年來，每天最後一行紀錄都一樣。「晚安，亞當。」')
        ]),
        extra(17,2,'tool','Check spares','查看備品',[
          n('A set of tiny insulated pliers, carefully wrapped to keep the cold out.', '一套小巧的絕緣鉗。有人怕它凍著似的，仔細包了起來。')
        ],1)
      ]
    },
    {
      chapter: 7, loc: 'factory', day: 18, party: group, start: [15,6],
      intro: [
        n('On the road south, two voices take turns asking Venn questions from the same little speaker.', '南下途中，兩個聲音輪流從同一個小喇叭裡冒出來，向溫恩發問。'),
        v('One press, two dies. One for Patch’s frame, one for a transmitter that can reach my star.', '一部壓床，兩套模具。一套打造補丁的骨架，一套製作能聯絡母星的通訊器。')
      ],
      steps: [
        step(9, 1, 'worker', 'Reopen the job', '重啟工單', 'Find Otto’s machinist', '找到幫過奧托的機械師', [
          mech('You again. I still have that open request.', '又是你。你那張維修單，我還留著呢。'),
          o('Upgrade complete. May I borrow your travelling press?', '升級完成。可以借用你們的移動式壓床嗎？'),
          mech('If you can get it out. The old security line has locked down the tool bay.', '搬得出來就借你。老警衛系統把工具間鎖死了。')
        ]),
        step(4, 4, 'sentry', 'Release the lock', '解除封鎖', 'Get past the tool bay security', '突破工具間的警衛系統', [
          v('Same shield as the inn. Two escorts. I can expose a weak point.', '跟旅店一樣的護盾。兩架護衛機。我能找出弱點。')
        ],{fight:['drone','sentry','drone'],after:[
          o('Lock released. Someone’s calling us.', '門鎖已開。有人在叫我們。'),
          mech('Over here. You’ll need someone to show you how it works.', '在這裡。總得有人教你們怎麼用吧。')
        ]}),
        step(13, 3, 'tool', 'Cut the dies', '製作模具', 'Cut both dies and load the press', '做好兩套模具，裝上壓床', [
          n('Venn draws two patterns in chalk. Otto holds the steel steady. AL guides the cutter.', '溫恩用粉筆畫出兩張圖。奧托穩住鋼板，AL 操作刀具。'),
          n('Kevin lifts the press onto the cart. For once, he notices.', '凱文一把將壓床抬上推車。這回，他注意到了。'),
          k('George is going to make me take that apart and do it in two trips.', '喬治要是看到，一定叫我拆開來分兩趟搬。')
        ],{give:2})
      ],
      extras: [
        extra(2,1,'panel','Check the job board','查看工單',[
          n('A new entry in a familiar hand. “Pump four. Remove from schedule.”', '熟悉的筆跡添了一行新字。「四號水泵。自排程移除。」')
        ]),
        extra(17,2,'crate','Check stores','查看庫存',[
          n('The machinist has packed a set of precision tools for the road.', '機械師替他們準備了一套旅途上用得到的精密工具。')
        ],1)
      ]
    },
    {
      chapter: 7, loc: 'crash', day: 23, party: group, start: [4,5],
      intro: [
        n('Beyond Tula, the dunes have shifted. The silver fin has surfaced again. The hatch is still buried.', '圖拉城外，沙丘已經移位。銀色尾翼又露了出來，艙門卻還埋在沙中。'),
        n('Patch raises one ear.', '補丁豎起一隻耳朵。')
      ],
      steps: [
        step(8, 2, 'scrap', 'Track the pulse', '追蹤脈動', 'Let Patch find the buried hull', '讓補丁找出埋在沙裡的船身', [
          n('Three beats and a pause. Patch walks a perfect circle, then puts a paw on the only solid spot.', '三下，停頓。補丁走出一個正圓，抬腳踩上唯一堅實的那一點。'),
          v('The emergency hatch. I walked over it twice.', '緊急艙門。我從上面走過兩次都沒發現。')
        ]),
        step(14, 4, 'scarab', 'Clear the hatch', '清理艙門', 'Protect the exposed hatch', '守住露出的艙門', [
          n('The winch wakes the ship’s guard and draws scavengers out of the dunes.', '絞盤聲驚醒了船上的警衛機，也把覓食的沙甲蟲引了過來。'),
          v('I had hoped it would recognise me.', '我還以為它會認得我。')
        ],{fight:['scarab','sentry','scarab'],after:[
          n('Kevin braces the winch. Otto hauls up two ribs of silver alloy. Venn frees the core emitter.', '凱文穩住絞盤。奧托拉出兩根銀色合金肋條。溫恩取下核心發射器。')
        ]}),
        step(16, 1, 'tool', 'Set the press', '調整壓床', 'Choose the first die for the press', '選擇先裝上哪一套模具', [
          al('There’s enough alloy for both jobs. Which do we start with?', '合金夠兩邊用。先做哪一件？')
        ],{choice:choice(
          option('Patch’s frame first', '先做補丁的骨架', [
            n('Venn gives up the lining of their coat to make a soft place for Patch to lie.', '溫恩拆下大衣內襯，給補丁墊了張軟床。'),
            n('The new frame flexes. Halfway through pressing the antenna, they have to chase Patch off the controls.', '新骨架靈活地彎了彎。天線壓到一半，大家還得把補丁從控制台上趕下來。')
          ],{mark:'frame'}),
          option('Venn’s antenna first', '先做溫恩的天線', [
            n('Venn seats the emitter in a silver dish. Patch rests his chin on the warm metal.', '溫恩把發射器裝進銀色碟盤。補丁把下巴擱在溫熱的金屬上。'),
            n('He sleeps through the whole fitting. When he wakes, he clears the press in a single leap.', '裝上新骨架的過程，他一路睡到底。一睜眼，就一躍跳過了整部壓床。')
          ],{mark:'dish'})
        ),after:[
          al('The frame renews itself. Patch will never grow older than he is this afternoon.', '骨架會自行更新。從今天下午起，補丁再也不會變老了。'),
          v('The communicator needs clear sky. Otto, did you keep the coordinates?', '通訊器需要開闊的天空。奧托，座標還留著嗎？'),
          o('Of course.', '當然。')
        ]}),
        step(6, 5, 'emitter', 'Test the signal', '測試訊號', 'Test the communicator before leaving', '出發前測試通訊器', [
          radio('Local test received. Enter number of passengers.', '本機測試成功。請輸入乘客人數。'),
          n('Venn leaves the field blank.', '溫恩把那一欄留白。')
        ])
      ],
      extras: [
        extra(3,1,'crate','Open','打開',[
          n('A sealed repair pouch from the ship. Its instructions change language as Kevin reads them.', '船上的密封修護包。凱文一看說明書，上頭的文字就換成了他看得懂的語言。')
        ],1),
        extra(11,6,'lamp','Look closely','仔細看',[
          v('My cabin light. I was reading when we went down.', '我的艙燈。墜機的時候，我正在看書。'),
          k('Did you get to the end?', '看完了嗎？'),
          v('I have been wondering about that ending for some time.', '我惦記那個結局好一陣子了。')
        ])
      ]
    },
    {
      chapter: 7, loc: 'ridge', day: 30, party: group, start: [5,5],
      intro: [
        n('On the thirtieth day they reach the ridge. Kevin takes George’s list of dates out of his pocket.', '第三十天，他們登上中繼嶺。凱文從口袋掏出喬治給他的日期表。'),
        n('On the back he writes down the names of the stars Venn points out.', '他翻到背面，寫下溫恩指給他看的星星的名字。')
      ],
      steps: [
        step(5, 1, 'relay', 'Assemble', '組裝', 'Mount the dish on the high relay', '把碟形天線裝上高處的中繼台', [
          ['','The dish carries a single paw print. Venn elected to leave it there.','碟盤上留著一枚狗腳印。溫恩決定把它留著。','frame'],
          ['','Patch sets his chin on the dish again. This time it is cold.','補丁又把下巴擱上碟盤。這回是涼的。','dish'],
          n('Kevin braces the mast. Otto locks the dish in place. AL calculates the drift.', '凱文扶穩桅杆。奧托鎖緊碟盤。AL 算出偏移量。'),
          v('You’ve counted the planet’s rotation twice.', '你把行星自轉算了兩次。'),
          al('I have missed that.', '真懷念。')
        ]),
        step(15, 4, 'emitter', 'Transmit', '發送訊號', 'Send Venn’s call home', '向溫恩的家鄉發出訊號', [
          v('This is Venn. I’m alive. I would very much like to come home.', '我是溫恩。我還活著。我很想回家。'),
          n('For a long while, nothing. Then the speaker fills with people all talking at once.', '靜了很久。忽然，喇叭裡好多人同時說起話來。'),
          radio('Retrieval vessel dispatched. Confirm passenger count.', '已派出接駁船。請確認乘客人數。'),
          v('Otto, would you come home with me? Both of you.', '奧托，你願意跟我回家嗎？你們兩個一起。')
        ]),
        step(7, 4, 'panel', 'Answer', '回覆', 'Decide how many seats to request', '決定要幾個座位', [
          o('I don’t mind sharing.', '我不介意共用一副身體。'),
          v('You shut down four hours early yesterday to keep AL awake. What happens next winter?', '昨天為了讓 AL 醒著，你提早四個小時關機。下個冬天怎麼辦？'),
          al('Yesterday I wanted to turn left. You wanted to keep walking. You never said a word.', '昨天我想左轉，你想直走。你一句話都沒說。'),
          v('That isn’t fair to you. At home we can build another body and give you both reliable power.', '這樣對你不公平。回到我家，就能再造一副身體，讓你們都有穩定的電源。'),
          o('Would you miss me, Kevin?', '凱文，你會想我嗎？')
        ],{choice:choice(
          option('Every morning', '每天早上都會', [
            k('Every morning. Who’s going to say good morning to the pump?', '每天早上都會。以後誰跟水泵說早安呢？'),
            o('Take its nameplate home with you. I think you would do it very well.', '把水泵的銘牌帶回去吧。我想你一定做得很好。')
          ],{mark:'morning'}),
          option('Save us a seat', '幫我們留個位子', [
            k('Of course I will. Save us a seat when you get there.', '當然會。到了那邊，記得幫我們留個位子。'),
            v('Two seats. I have seen how much room the dog takes up.', '兩個位子。我看過這隻狗睡覺要占多少地方。')
          ],{mark:'places'})
        ),after:[
          o('Two seats, please. Three names.', '麻煩給我們兩個座位。登記三個名字。')
        ]}),
        step(13, 1, 'lamp', 'See them off', '送行', 'Walk to the landing lights', '走向降落引導燈', [
          n('Light spills over the ridge. A ramp lowers into the snow.', '光沿著山脊漫開。一道舷梯降到雪地上。'),
          ['','Otto takes the fine spoon aboard. Kevin has tied a red thread around the handle.','奧托帶著那把漂亮的湯匙上船。凱文在匙柄上繫了條紅線。','spoon'],
          n('Venn takes off the hat to wave. Otto waves with one hand. AL waves with the other.', '溫恩脫帽揮別。奧托揮著一隻手。AL 揮著另一隻。'),
          n('Long after the lights are gone, Patch leans against Kevin’s leg. Together they turn south.', '光點消失很久以後，補丁靠上凱文的小腿。他們一起轉身往南走。')
        ])
      ],
      extras: [
        extra(3,4,'crate','Return supplies','補回物資',[
          n('Kevin leaves his spare gloves in the box and sets a stone on the lid against the wind.', '凱文在箱裡留了一副備用手套，又壓了顆石頭，免得風把蓋子吹開。')
        ]),
        extra(17,1,'scrap','Read the dial','查看刻度',[
          v('From here my sun looks very small.', '從這裡看，我的太陽好小。'),
          k('I was about to say how bright it was.', '我正想說它好亮。')
        ])
      ]
    },
    {
      chapter: 8, loc: 'epilogue', day: 0, party: ['elder','patch'], start: [5,5],
      intro: [
        n('Thirty-six years later, at the orphanage on the hill.', '三十六年後，山坡上的育幼院。'),
        n('Kevin turns sideways to get his broad shoulders and a pot of stew through the bunkroom door.', '凱文端著一大鍋燉菜，側過寬厚的肩膀，才擠得過寢室的門。'),
        n('There is enough for seconds. There always is.', '鍋裡還夠大家再添一碗。天天如此。')
      ],
      steps: [
        step(10, 3, 'child', 'Sit a while', '坐一會兒', 'Answer one last question', '回答最後一個問題', [
          child('But you got back late. Did George give your job away?', '可是你回去的時候已經遲到了。喬治有把你的工作給別人嗎？'),
          elder('He docked me a jar of jam. My apron was right where I’d left it.', '他扣了我一罐果醬。我的圍裙還掛在老地方。'),
          elder('Years later, when Mr. Cunningham retired, he gave me the keys to this place.', '又過了好多年，康寧翰先生退休了，把這裡的鑰匙交給我。'),
          child('And Patch? How come he still looks just the same?', '那補丁呢？他怎麼還跟那時候一模一樣？')
        ]),
        step(15, 2, 'tea', 'Clear the bowls', '收碗', 'Put the supper things away', '收拾晚餐的碗筷', [
          ['','The old tin cup still has a line halfway up. Nobody needs it now.','舊鐵杯中間還有那條刻線。現在已經沒人需要靠它平分了。','cup'],
          ['','Kevin’s first sewing needles are still in the scrap of school cloth. He uses them to mend the quilts.','最早那幾根針還插在制服的碎布上。凱文拿它們來縫補棉被。','kit'],
          ['','Next to the stove, two extra places are set. It has long been a habit.','爐子旁總會多擺兩副碗筷。早就成了習慣。','places'],
          ['elder','That old brass plate over the sink? I still say good morning to it. Every day.','水槽上頭那塊舊銅牌啊？我到現在還會跟它說早安，天天都說。','morning'],
          n('A child drops two crusts at once. Patch catches both before either hits the floor.', '有個孩子同時丟下兩塊麵包邊。還沒落地，補丁就把兩塊都接住了。')
        ]),
        step(11, 1, 'lamp', 'Lower the lamp', '轉暗燈火', 'Say good night', '向孩子們道晚安', [
          elder('So, that\'s the story of AL you never hear of.', '好啦，這就是你們從沒聽過的 AL 的故事。'),
          n('The lamp goes down. Beside the doorway, Patch sits quietly on watch.', '燈暗了。門邊，補丁靜靜坐著，守著孩子們。')
        ])
      ],
      extras: [
        extra(3,2,'scrap','Read the photo','看老照片',[
          n('Cunningham, George and Adam, each with a glass of beer. On the back, “At last.”', '康寧翰、喬治、亞當，一人一杯啤酒。背面寫著「總算喝到了」。')
        ]),
        extra(17,5,'crate','Count the loaves','數數麵包',[
          n('Tomorrow’s breakfast. Two thick slices of toast for every child.', '明天的早餐。每個孩子都有兩片厚吐司。')
        ])
      ]
    }
  ];
  return scenes.map(scene => ({ ...scene, title: titles[scene.chapter], party: [...scene.party] }));
})();
