// The seam. Each beat has a speaker and both readings. Text never advances on a timer.
(() => {
'use strict';
const names={
 a:['Amei','阿妹'],p:['Pa','阿爸'],m:['Ama','阿嬤'],s:['Her son','小兒子'],
 f:['From the city','從臺北寄來的信'], b:['From overseas','從海外寄來的信'], n:['','']
};
const rooms=[
 ['loft','The rafters','閣樓','Morning','清晨'],
 ['kitchen','The kitchen','灶腳','Noon','正午'],
 ['sewing','The sewing table','裁縫桌','Afternoon','午後'],
 ['desk','The family portrait','全家福','Late afternoon','日頭偏西'],
 ['sill','The rice fields','窗外的稻田','Sunset','黃昏'],
 ['evening','The rafters','閣樓','Dusk','入夜']
];
const conversations={
 pa:[
 ['p','Amei, will you fetch the rice? This foot won’t hold me yet.','阿妹，今天換妳下去拿米，好無？阿爸這隻腳一踩地就痛。'],
 ['a','Three grains?','三粒嗎？'],
 ['p','Four. Your brother eats as much as I do now.','四粒。妳弟弟現在吃得跟我一樣多了。'],
 ['p','And a length of red thread, if you can find one. The peony above my bed came loose again.','順便找一截紅線回來。床頂那朵牡丹又鬆了。'],
 ['a','I’ll mend it when I get back. You stay put.','我回來縫。你可別又爬上去喔。']
 ],
 clothes:[
 ['a','Ma cut this blouse from the lining of an old blue gown.','我這件藍衫，是阿母拿一件舊衫的裡布改的。'],
 ['a','Nobody downstairs has dressed like us since Ama was a girl.','阿嬤還是細妹仔的時候，樓下的人才這樣穿。']
 ],
 cord:[
 ['n','Three soft knocks travel up the post.','木柱底下傳來三聲輕響。'],
 ['a','There. Every morning, just before the cooker clicks.','又來了。每天早上，電鍋跳起來以前，都會響三聲。']
 ],
 cooker:[
 ['a','When I was little, I thought the click was thunder.','小時候我一直以為，電鍋跳起來的聲音是打雷。']
 ],
 rice:[
 ['a','One, two, three … four. On a saucer.','一、二、三……四。還用小碟子盛著。'],
 ['a','Last summer there were three. That was before my brother was born.','去年夏天，弟弟還沒出生的時候，都只有三粒。']
 ],
 needle:[
 ['a','Ma says the day I was born, Ama stopped using the machine at noon.','阿母說，我出生那天起，阿嬤中午就不踩裁縫車了。'],
 ['a','I still get sleepy when it goes quiet.','到現在，一安靜下來，我就想睡。']
 ],
 thread:[
 ['a','Already cut. And there’s a knot at one end.','剪好了。這一頭還打了結。'],
 ['a','Just like the knot holding up our ceiling.','跟咱家天花板上那個結一模一樣。']
 ],
 photo:[
 ['a','That’s Ama, when her boys were little. And that must be Grandpa.','這是阿嬤，兩個兒子還這麼小。旁邊那個，應該就是阿公了。'],
 ['a','Wait. The little flower tucked under that big one …','咦？那朵大牡丹底下，還躲著一朵小花……'],
 ['a','Her dress! The one she used to look for. I fall asleep under it every night.','原來阿嬤以前到處找的那件洋裝……我每天晚上，就睡在它底下。']
 ],
 post:[
 ['f','Ma, the dorm is full and I still hear you calling me in for supper. I’ll be home after exams.','媽，宿舍裡吵得要命，我有時候還是會聽見妳叫我吃飯。考完試我就回去。'],
 ['b','My company here has found us a bigger place. Since Dad died you’ve had that whole house to yourself.','媽，公司幫我在這邊找了大一點的房子。爸走了以後，那麼大的厝就妳一個人住。'],
 ['b','Come live with me. Your room is ready.','搬來跟我住吧。妳的房間我都準備好了。']
 ],
 call:[
 ['s','Ma? Have you packed yet? My brother says he’ll buy the ticket.','媽，東西收好了沒？哥說他要買機票了。'],
 ['m','I told him to save his money.','我叫他把錢省下來。'],
 ['s','But who’s there with you?','可是，家裡還有誰陪妳？'],
 ['n','A little laugh comes through the wood.','隔著木頭，傳來一聲輕輕的笑。'],
 ['m','You remember how I made you boys hunt for my good dress?','你記不記得，我以前叫你們兩個到處找我那件花洋裝？'],
 ['m','Your father found it up in the rafters. There was a cradle hanging from the hem.','你爸後來在閣樓找到了。裙襬上啊，還吊著一張小搖籃。'],
 ['m','He wanted to take it down. I made him hold the ladder while I put in a few more stitches.','他要拿下來，我就叫他扶好梯子，讓我多縫兩針。'],
 ['s','Ma … that was years ago.','媽……那都幾年前的事了。'],
 ['m','Well, there’s another baby now. If I go, who’ll remember the fourth grain?','現在又添了一個小的。我搬走了，誰會記得多放那一粒米？']
 ],
 view:[
 ['a','From here, the house across the fields would fit in my palm.','從這裡看，田那頭的厝，我一隻手就托得住。'],
 ['a','I wonder how big our house looks to her.','不曉得咱家在阿嬤眼裡，有多大？']
 ],
 back:[
 ['a','Pa. Who slept in the cradle that hung from the hem?','阿爸，以前吊在裙襬上的搖籃，是給誰睡的？'],
 ['p','You did. Right there, under the little flower.','妳呀。就在那朵小花下面。'],
 ['a','I think I know who mended it.','我好像知道，是誰幫咱們縫的了。']
 ],
 mended:[
 ['p','There. Just as neat as the old stitches.','嗯，跟原來那幾針一樣齊。'],
 ['a','Pa, those three knocks every morning. Have we ever knocked back?','阿爸，每天早上那三聲……咱們有沒有敲回去過？']
 ],
 reply:[
 ['m','Oh. You’re home.','喔，回來啦。'],
 ['m','I’ll leave the light on till you’ve finished supper.','等你們吃飽，我再關燈。']
 ]
};
globalThis.HouseStory={names,rooms,conversations};
})();
