(async function(T){
'use strict';
const $=id=>document.getElementById(id), group=$('app'), stage=$('stage'),view=$('view'),gate=$('gate');
const V=T.Vector3,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),two=n=>String(n).padStart(2,'0');
const compact=matchMedia('(max-width:1010px)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const assets=window.ATLAS_ASSETS||{},asset=path=>assets[path]||path;
let zh=false;
try{zh=localStorage.getItem('ot.lang')==='zh'}catch{}
let data,renderer,camera,studio,volume,sound,active,rangeScene,range,delivery,fx,labels,ringGroup;
let id=4,mode=0,imperial=false,ready=false,started=false,pending=0,openInfo=!compact.matches,full=false;
let amount=.65,cut=false,callouts=true,annotation=0,human=false,calipers=false,finish=0,rings=false,acoustic=true,audible=true;
let t=-4,running=false,armed=false,played=false,speed=1,delay=0,width=1,height=1,dirty=true,orbit,angle='',time=0;
const models=new Map(),pointers=new Map(),s=(en,tw)=>zh?tw:en,loc=arr=>arr[+zh];
const paths={
 info:'M12 11v6m0-10v.05M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10',
 doc:'M5 2h10l4 4v16H5zM14 2v5h5M8 11h8m-8 4h8m-8 4h5',
 scale:'M9 5a3 3 0 1 0 6 0 3 3 0 0 0-6 0ZM6 15v-4l3-1h6l3 1v4m-9-2v9m6-9v9m-3-5v5',
 rule:'M3 15 15 3l6 6L9 21zM7 12l2 2m1-5 3 3m0-6 2 2',
 close:'M5 5l14 14M19 5 5 19',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',exit:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',play:'M6 3v18l14-9Z',pause:'M8 5v14m8-14v14',
 layers:'M3 7l9 5 9-5-9-5ZM3 12l9 5 9-5M3 17l9 5 9-5',target:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0zM12 2v6m0 8v6M2 12h6m8 0h6',
 arrow:'M4 12h16m-7-7 7 7-7 7',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 pulse:'M2 12h5l3-8 4 16 3-8h5',shield:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5ZM8 11l3 3 5-5',
 sound:'M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6',
 rings:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 12v.1',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 3',
 pin:'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
};
const icon=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
const btn=(key,txt,on,cls='',title='')=>'<button data-action="'+key+'" class="'+cls+(on?' on':'')+'"'+(on==null?'':' aria-pressed="'+on+'"')+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+txt+'</button>';
const tool=(key,img,txt,on)=>btn(key,icon(img)+txt,on,'toolToggle');
function iconButton(id,key,description){let el=$(id);el.innerHTML=icon(key);el.setAttribute('aria-label',description);el.title=description}
function gateText(){
 const bits=[
 ['shield',s('Conventional scope only','僅限傳統武器'),s('The ten exhibits cover conventional ordnance. Nuclear weapons are excluded.','本圖鑑收錄十件傳統彈藥展品，不包含核武器。')],
 ['layers',s('Museum models','博物館展示模型'),s('The models show exterior forms, casing sections, fins and abstract payload volumes. They omit working mechanisms, wiring and fabrication details.','模型僅展示外觀、外殼剖面、尾翼與抽象填充區，不呈現實際引信機構、內部線路或製造細節。')],
 ['pulse',s('Illustrative physics','物理效果示意'),s('Flight paths, shock waves, pressure readings and craters are staged or simplified for comparison. Do not use them for operations, military planning or safety engineering.','飛行路徑、震波、壓力讀值與坑洞皆經編排或簡化，僅供比較。請勿用於實際操作、軍事規劃或安全工程。')]
 ];
 gate.innerHTML='<div class="gateHead"><span class="micro">'+icon('cube')+' ORDNANCE TEST &nbsp;/&nbsp; '+s('Scope','範圍說明')+'</span>'+btn('language',s('繁體中文','English'))+'</div><div class="gateBody"><h2 id="gateTitle">'+s('Educational & Scientific Simulation Notice','教育與科學模擬聲明')+'</h2><p id="gateIntro">'+s('Ordnance Test is an interactive 3D engineering atlas for educational and historical study.','《彈藥試驗》是以教育與歷史研究為目的的互動式 3D 工程圖鑑。')+'</p><ul>'+bits.map(([img,h,p])=>'<li><span>'+icon(img)+'</span><b>'+h+'</b><p>'+p+'</p></li>').join('')+'</ul>'+btn('enter',s('Acknowledge &amp; Enter Atlas','我已瞭解，進入圖鑑')+icon('arrow'),null,'primary')+'</div>';
}
gateText();gate.addEventListener('cancel',e=>e.preventDefault());gate.showModal();
gate.addEventListener('click',e=>{
 const key=e.target.closest('button')?.dataset.action;
 if(key==='language'){language();gateText();gate.querySelector('button').focus()}
 if(key==='enter'){gate.close();started=true;view.focus({preventScroll:true});dirty=true}
});
function language(){
 zh=!zh;try{localStorage.setItem('ot.lang',zh?'zh':'en')}catch{}
 if(active)paint();document.documentElement.lang=zh?'zh-Hant':'en';
}
function mass(v){return (v*(imperial?2.20462262:1)).toLocaleString('en-US',{minimumFractionDigits:v<1?2:0,maximumFractionDigits:v<10?2:1})+(imperial?' lb':' kg')}
function distance(v,precise=false){
 return imperial?(v<.6?(v*39.37008).toFixed(2)+' in':(v/.3048).toFixed(precise?2:1)+' ft'):
 (v<.6?Math.round(1000*v)+' mm':v.toFixed(precise?2:1)+' m');
}
const pressure=n=>imperial?(n*.145038).toFixed(1)+' psi':n.toFixed(1)+' kPa';
const pair=(label,value)=>'<div class="pair"><span>'+label+'</span><strong>'+value+'</strong></div>';
const block=(h,body)=>'<section><h3>'+h+'</h3>'+body+'</section>';
const claim=()=>active.unverified?'<span class="flag">'+s('CLAIMED / UNVERIFIED','宣稱數據／未經證實')+'</span>':'';
function rangeRail(){
 return mode===2?btn('overhead',icon('target'),null,'',s('Overhead view','俯瞰視角')):'';
}
function header(){
 document.documentElement.lang=zh?'zh-Hant':'en';
 document.querySelector('[data-label="subtitle"]').textContent=s('Conventional Physics Atlas','傳統彈藥物理圖鑑');
 $('modes').innerHTML=[s('Inspect','外觀檢視'),s('Exploded view','分解檢視'),s('Blast physics','爆炸物理')].map((v,i)=>btn('mode'+i,'<span>0'+(i+1)+'</span>'+v,mode===i)).join('');
 $('lang').textContent=s('繁中','EN');
 $('units').innerHTML=imperial?'SI / <em>IMP</em>':'<em>SI</em> / IMP';
 $('units').title=s('Change measurement units','切換單位');
 $('scope').innerHTML=icon('info')+'<span class="wide">'+s('Scope &amp; Disclaimer','範圍與聲明')+'</span>';
 $('scope').title=s('Scope & Disclaimer','範圍與聲明');
 $('dTitle').innerHTML=icon(mode===2?'pulse':'doc')+s('Technical dossier','技術檔案');
 iconButton('closeInfo','close',s('Collapse dossier','收合檔案'));
 iconButton('focus',full?'exit':'full',full?s('Exit focus view','退出專注檢視'):s('Focus view','專注檢視'));
 iconButton('info','doc',s('Technical dossier','技術檔案'));
 iconButton('sound',audible?'sound':'mute',audible?s('Mute sound effects','關閉音效'):s('Enable sound effects','開啟音效'));
 view.setAttribute('aria-label',s('3D viewport. Drag or use arrow keys to orbit. Plus or minus to zoom.','3D 視窗。拖曳或使用方向鍵旋轉，加減鍵縮放。'));
 group.classList.toggle('range',mode===2);group.classList.toggle('closed',!openInfo);group.classList.toggle('full',full);
 $('identity').innerHTML='<div class="micro">'+(mode===2?'<span id="state"></span>':s('Specimen ','展品 ')+two(id)+' &nbsp; / &nbsp; '+active.era+' &nbsp; / &nbsp; '+s('Tier ','級別 ')+active.tier)+claim()+'</div><h1>'+active.name+(id===6?' · MOP':id===9?' · MOAB':id===10?' · FOAB':'')+'</h1><p>'+(mode===2?'<span id="clock"></span>':loc(active.category))+'</p>';
 $('rail').hidden=false;
 $('rail').innerHTML=rangeRail()+btn('zoomOut',icon('minus'),null,'',s('Zoom out','縮小'))+btn('zoomIn',icon('plus'),null,'',s('Zoom in','放大'))+btn('home',icon('reset'),null,'',s('Reset camera','重設視角'));
 $('hint').textContent=mode===2?s('Illustrative range  /  time and distance compressed','試驗場示意  /  時間與距離已壓縮'):s('Drag to orbit  ·  Scroll to zoom  ·  Right-drag to pan','拖曳旋轉  ·  滾輪縮放  ·  右鍵拖曳平移');
}
function catalog(){
 const spectrum=data.map(o=>'<i class="'+(id===o.index?'current':'')+'" title="'+o.name+' · '+mass(o.fillerKg)+'" style="left:'+(100*Math.log(o.fillerKg/.18)/Math.log(8500/.18))+'%"></i>').join('');
 $('cap').innerHTML='<span>'+s('Specimen index','展品索引')+' &nbsp;<em>'+two(id)+'</em> / 10</span><span class="wide">'+s('Payload mass · log scale','填充質量・對數刻度')+'</span><span class="spectrum">'+spectrum+'</span><span class="row">'+btn('previous',icon('prev'),null,'',s('Previous specimen','上一件'))+btn('next',icon('next'),null,'',s('Next specimen','下一件'))+'</span>';
 $('catalog').innerHTML=data.map(o=>btn('spec'+o.index,'<small>'+two(o.index)+'</small><img draggable="false" alt="" src="'+asset('assets/thumbs/'+o.index+'.png')+'"><b>'+o.short+(o.unverified?' *':'')+'</b>',id===o.index,'',o.name+' · '+loc(o.category)+(o.unverified?' · '+s('CLAIMED / UNVERIFIED','未經證實'):''))).join('');
 const b=$('catalog').children[id-1],c=$('catalog');c.scrollLeft=b.offsetLeft-c.offsetLeft-c.clientWidth*.5+b.offsetWidth*.5;
}
function dossier(){
 const o=active,est=o.unverified?'≈ ':'';
 const specs=block(s('Physical specifications','物理規格'),
  pair(s('Introduced','年代'),o.era)+pair(s('Total mass','總質量'),est+mass(o.massKg))+pair(s('Payload mass','填充質量'),est+mass(o.fillerKg))+
  pair(id===2?s('Width','寬度'):id===1?s('Height','高度'):s('Length','長度'),est+distance(o.lengthM,true))+
  (id===2?pair(s('Body height','本體高度'),distance(.124,true)):'')+
  pair(id===2?s('Depth','厚度'):s('Diameter','直徑'),est+distance(o.diameterM,true))+pair(s('Filler type','填充類型'),o.fillerType));
 const ratio='<section>'+pair(s('Charge-to-mass ratio','填充質量占比'),'<span class="value">'+est+o.ratioPct.toFixed(1)+'%</span>')+'<div class="meter"><i style="width:'+o.ratioPct+'%"></i></div><div class="legend"><span>'+s('Payload','填充物')+'</span><span>'+s('Casing & structure','外殼與結構')+'</span></div></section>';
 const profile=block(s('Blast profile','爆炸特徵'),claim()+pair(s('Event','事件類型'),loc(o.detonationMode))+
  (o.tntTon?pair(s('TNT equivalent','TNT 當量'),'≈ '+o.tntTon+' t'):pair(s('Reference mass','參考質量'),mass(o.fillerKg)))+
  '<p style="margin-top:13px">'+loc(o.note)+'</p>');
 const parts=block(s('Structural zones','主要結構'),'<div class="parts">'+o.callouts.map(a=>btn('part'+a.num,'<i>'+two(a.num)+'</i>'+loc(a.title),a.num===annotation)).join('')+'</div>');
 const metrics=block(s('Range telemetry','試驗場讀數'),pair(s('Wave radius','震波半徑'),'<span id="radius"></span>')+pair(s('Sensor peak','感測器峰值'),'<span id="peak"></span>')+pair(s('Acoustic delay','聲音延遲'),'<span id="arrival"></span>')+'<svg class="trace" preserveAspectRatio="none" viewBox="0 0 270 66" aria-hidden="true"><path id="trace" fill="none" stroke="#efb343" stroke-width="1.8"/></svg><p style="font-size:12px">'+s('Illustrative readings only. The camera sets the sound delay.','讀數僅供示意。聲音延遲隨攝影機位置改變。')+'</p>');
 const witnesses=block(s('Witness structures','測試結構'),pair(s('Timber frame','木構架'),'<span id="wood"></span>')+pair(s('Gauge mast','測量桿'),'<span id="pole"></span>')+pair(s('Concrete wall','混凝土牆'),'<span id="wall"></span>'));
 $('details').innerHTML=mode===0?specs+ratio+profile+btn('mode1',s('Open exploded view','開啟分解檢視')+icon('arrow'),null,'next')+parts:
 mode===1?parts+ratio+block(s('Section key','剖面圖例'),'<p>'+s('Amber shows the abstract payload volume. The upper and lower shell sections reveal the casing profile. Dimensions of internal zones are illustrative.','琥珀色代表抽象填充區。分離的外殼可顯示壁厚差異，內部區域尺寸僅供示意。')+'</p>')+specs:metrics+witnesses+profile+specs;
}
function dock(){
 let html;
 if(mode===0)html='<div class="set">'+[s('Profile','側面'),id===1?s('Top','頂部'):id===2?s('Front','正面'):s('Nose','頭部'),id===1?s('Base','底部'):id===2?s('Rear','背面'):s('Tail','尾部')].map((v,i)=>btn('cam'+i,v,angle===i)).join('')+'</div><div class="row">'+tool('scale','scale',(imperial?s('5.91 ft scale','5.91 ft 人形'):s('1.8 m scale','1.8 m 人形')),human)+tool('calipers','rule',s('Calipers','尺寸標示'),calipers)+'</div><div class="set">'+['PBR',s('Clay','素模'),s('Wire','線框')].map((v,i)=>btn('mat'+i,v,finish===i)).join('')+'</div>';
 if(mode===1)html='<label class="slide">'+s('Assemble','組合')+'<input type="range" min="0" max="100" value="'+Math.round(amount*100)+'" id="explode">'+s('Explode','分解')+'<output id="amount">'+Math.round(amount*100)+'%</output></label><div class="row">'+tool('cut','layers',s('Cutaway shell','半剖外殼'),cut)+tool('pins','pin',s('Callouts','結構標示'),callouts)+'</div>';
 if(mode===2){
  const action=played?(running?icon('pause')+s('Pause','暫停'):t>=10?icon('reset')+s('Replay','重播'):icon('play')+s('Resume','繼續')):armed?icon('play')+s('INITIATE TEST','開始試驗'):icon('target')+s('ARM RANGE','準備試驗');
  html=(played?'<div class="scrub"><span>−4 s</span><label><input aria-label="'+s('Playback time','播放時間')+'" type="range" id="seek" min="-4" max="10" step=".01" value="'+t+'"></label><span>+10 s</span></div>':'')+
   '<div class="set">'+btn('normal','1×',speed===1)+btn('slow','0.25×',speed===.25)+'</div><div class="row">'+tool('rings','rings',s('Overpressure rings','壓力環'),rings)+tool('delay','time',s('Acoustic delay','聲音延遲'),acoustic)+'</div><div class="row">'+btn('action',action,null,'primary'+(armed&&!played?' armed':''))+btn('reset',icon('reset')+s('Reset','重設'))+'</div>';
 }
 $('dock').innerHTML=html;
}
function pinUI(){
 $('pins').innerHTML=mode===1&&callouts?active.callouts.map(a=>btn('part'+a.num,a.num,null,'pin'+(annotation===a.num?' selected':''),loc(a.title))).join(''):'';
 const a=active.callouts[annotation-1];
 $('annotation').hidden=!a||mode!==1;
 if(a)$('annotation').innerHTML='<b><em>'+two(a.num)+'</em> &nbsp;'+loc(a.title)+'</b><p>'+loc(a.body)+'</p>'+btn('unpin',icon('close'),null,'',s('Close','關閉'));
}
function paint(){
 header();catalog();dossier();dock();pinUI();dirty=true;
}
function mapScale(){return [.5,.5,2,5,8,12,14,18,22,25][id-1]}
function resetOrbit(){
 orbit={yaw:mode===0?-.52:mode===1?-.22:0,pitch:mode===0?.34:mode===1?.165:Math.atan2(2.4,20),zoom:1,x:0,y:0};
 angle='';dirty=true;
}
function arrange(){
 if(!ready||mode===2)return;
 studio.layout(mode===1?amount:0,mode===1&&cut,mode===0&&human,mode===0?finish:0,mode===1);
 dirty=true;
}
function resetTest(){
 t=-4;running=played=armed=false;delay=0;sound?.stop();resetOrbit();
}
function clearRange(){
 if(range){delivery.dispose();fx.dispose();range.dispose();ringGroup.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 range=delivery=fx=rangeScene=ringGroup=null;
}
function makeRange(obj){
 rangeScene=new T.Scene();range=createRange(rangeScene,id);
 const small=obj.clone(true);small.scale.setScalar(1/active.lengthM);
 delivery=createDelivery(rangeScene,id,small);fx=createBurst(rangeScene,id,volume,range.craterRadius);
 ringGroup=new T.Group();rangeScene.add(ringGroup);
 const m=mapScale();labels=[];
 const choices=[5,10,20,25,50,100,200,250,500].filter(x=>x/m>=2.1&&x/m<=22);
 choices.forEach((distance,j)=>{
  let r=distance/m;
  const g=new T.RingGeometry(r-.023,r+.023,160),mat=new T.MeshBasicMaterial({color:0x825a2e,opacity:.75,transparent:true,side:T.DoubleSide,depthWrite:false});
  const obj=new T.Mesh(g,mat);obj.rotation.x=-Math.PI/2;obj.position.y=.045;ringGroup.add(obj);
  const theta=[.86,2.48,3.91,5.38,4.83,3.74][j];
  labels.push({distance,r,point:new V(r*Math.cos(theta),.22,r*Math.sin(theta))});
 });
}
async function loadModel(o){
 if(!models.has(o.index))models.set(o.index,(async()=>{
   const src=asset(o.modelAssetPath);
   let bytes;
   if(src.startsWith('data:')){
    let raw=atob(src.slice(src.indexOf(',')+1)),arr=new Uint8Array(raw.length);
    for(let n=0;n<raw.length;n++)arr[n]=raw.charCodeAt(n);bytes=arr.buffer;
   }else{
    const response=await fetch(src);if(!response.ok)throw Error(src);bytes=await response.arrayBuffer();
   }
   return new Promise((resolve,reject)=>new T.GLTFLoader().parse(bytes,'',g=>resolve(g.scene),reject));
 })());
 return models.get(o.index);
}
async function select(n,m){
 if(!data)return;
 const ticket=++pending;
 resetTest();clearRange();pointers.clear();annotation=0;
 if(id!==n){human=false;calipers=false;finish=0}
 id=n;mode=m;active=data[id-1];ready=false;
 if(compact.matches)openInfo=false;
 resetOrbit();paint();$('details').scrollTop=0;
 $('measures').innerHTML='';$('flash').style.opacity=0;
 $('notice').textContent=s('Preparing exhibit…','正在載入展品…');$('notice').hidden=false;
 try{
  const model=await loadModel(active);if(ticket!==pending)return;
  studio.load(model,active);if(mode===2)makeRange(model);
  ready=true;resize();arrange();$('notice').hidden=true;dirty=true;
 }catch(e){fail(e)}
}
function fail(e){console.error(e);$('notice').hidden=false;$('notice').textContent=s('Unable to load the 3D exhibit. Use a WebGL browser and the standalone edition or serve the project over HTTP.','無法載入 3D 展品。請以支援 WebGL 的瀏覽器開啟單檔版，或使用 HTTP 伺服器載入專案。')}

function project(v){
 const p=v.clone().project(camera);
 return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,visible:p.z<1&&p.z>-1};
}
function tag(x,y,txt,amber=true){
 let w=txt.length*7.4+17;
 x=clamp(x,w*.5+5,width-w*.5-5);
 return '<g transform="translate('+x+','+y+')"><rect x="'+(-w*.5)+'" y="-12" width="'+w+'" height="24" rx="3" fill="#10161e" opacity=".9"/><text y="4" text-anchor="middle" fill="'+(amber?'#ffca6a':'#ffffff')+'" font-family="Gauge,monospace" font-size="12">'+txt+'</text></g>';
}
function line(a,b,c='#e8b252',dash=false){
 return '<path stroke="'+c+'" stroke-width="1.15" fill="none" '+(dash?'stroke-dasharray="3 3"':'')+' d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'"/>';
}
function measure(a,b,txt,off){
 let A=project(a),B=project(b),dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy);
 if(d<9||!A.visible||!B.visible)return '';
 let nx=-dy/d,ny=dx/d;
 let u={x:A.x+off*nx,y:A.y+off*ny},v={x:B.x+off*nx,y:B.y+off*ny};
 const tick=p=>line({x:p.x+nx*6,y:p.y+ny*6},{x:p.x-nx*6,y:p.y-ny*6});
 let textY=(u.y+v.y)*.5;
 return line(A,u,'#d7a33a',true)+line(B,v,'#d7a33a',true)+line(u,v)+tick(u)+tick(v)+tag((u.x+v.x)*.5,clamp(textY,18,height-20),txt);
}
function studioUI(frame){
 let marks='';
 const box=frame.bounds,c=frame.center,mn=box.min,mx=box.max;
 if(mode===1&&callouts){
  const placed=[];
  frame.pins.forEach((v,i)=>{
   let p=project(v),b=$('pins').children[i];
   if(!b)return;
   b.hidden=!p.visible||p.x<0||p.x>width||p.y<0||p.y>height;
   if(b.hidden)return;
   let q={x:clamp(p.x+(p.x<width/2?-19:19),20,width-20),y:clamp(p.y+(p.y<height*.52?-41:41),24,height-23)};
   for(const prev of placed)if(Math.hypot(q.x-prev.x,q.y-prev.y)<37)q.y=clamp(prev.y+(q.y>=prev.y?39:-39),20,height-22);
   placed.push(q);b.style.left=q.x+'px';b.style.top=q.y+'px';
   marks+=line(p,q)+'<circle cx="'+p.x+'" cy="'+p.y+'" r="3" fill="#ffca5a"/>';
  });
 }
 if(mode===0&&calipers){
  const d=active.diameterM/active.lengthM/2,off=width<560?28:43;
  const both=(a,b,txt,k)=>measure(new V(...a),new V(...b),(active.unverified?'≈ ':'')+txt,k);
  if(id===1){
   marks+=both([mn.x,mn.y,0],[mn.x,mx.y,0],distance(active.lengthM,true),-off);
   marks+=both([-d,mn.y,0],[d,mn.y,0],'Ø '+distance(active.diameterM,true),off);
  }else{
   marks+=both([mn.x,mn.y,0],[mx.x,mn.y,0],distance(active.lengthM,true),off);
   if(id===2){
    marks+=both([mx.x,mn.y,d],[mx.x,mx.y,d],distance(.124,true),off);
    marks+=both([mn.x,mx.y,-d],[mn.x,mx.y,d],distance(.038,true),-off);
   }else marks+=both([-.12,-d,0],[-.12,d,0],'Ø '+distance(active.diameterM,true),off);
  }
 }
 if(mode===0&&human){
  const p=project(studio.human.position);marks+=tag(p.x,p.y+18,distance(1.8,true),false);
 }
 $('measures').innerHTML=marks;
}
function rangeCamera(){
 const dist=Math.hypot(20,2.4)*Math.max(1,1.25/camera.aspect)/orbit.zoom;
 const a=orbit.yaw,b=orbit.pitch;
 let target=new V(orbit.x*7,2.4+orbit.y*5,0);
 target.y=Math.max(.05,target.y);
 camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(dist).add(target);
 camera.position.y=Math.max(.38,camera.position.y);
 camera.lookAt(target);camera.near=.05;camera.far=640;camera.updateProjectionMatrix();
}
const maxRead=()=>[0,8,12,20,32,49,57,66,75,91,97][id];
function rangeUI(r,sec){
 const peak=maxRead(),hit=r>=range.sensorRadius;
 const stamp=t<-.65? (id===1?s('Throw','拋擲'):id===2?s('Stationary','固定展示'):id===3?s('Incoming','飛行中'):s('Air drop','空投')):t<0? (id===6||id===7?s('Ground impact','觸地'):s('Approach','接近中')):t<1?s('Expansion','膨脹'):t<4?s('Displacement','結構位移'):s('Aftermath','試驗結果');
 $('state').textContent=!played?(armed?s('Range armed','試驗就緒'):s('Standby','待命')):(t>=10?s('Complete','完成'):running?stamp:s('Paused','暫停')+' · '+stamp);
 $('clock').textContent=played?'T'+(t>=0?'+':'−')+Math.abs(t).toFixed(2)+' s  ·  '+speed+'×':loc(active.detonationMode);
 $('radius').textContent=distance(r*mapScale());$('peak').textContent=pressure(hit?peak:0);
 $('arrival').textContent=acoustic?sec.toFixed(3)+' s':s('Off','關閉');
 const intact=s('Intact','完整');
 $('wood').textContent=r<6||id===2?intact:id===1?s('Splintered','局部破裂'):s('Collapsed','倒塌');
 $('pole').textContent=hit?s('Bent','彎折'):intact;
 $('wall').textContent=r<6.4?intact:id<3?s('Marked','表面痕跡'):id<6?s('Fractured','局部碎裂'):s('Collapsed','倒塌');
 const dt=Math.pow(range.sensorRadius/12,1/.78);
 let graph='M0 48';
 for(let i=0;i<=Math.min(270,Math.floor((t+4)*270/14));i++){
  const u=i*14/270-4-dt;
  const amplitude=u<0?0:Math.exp(-u*1.8)*(Math.cos(5*u)*.73+.27);
  graph+='L'+i+' '+(48-amplitude*(25+peak*.17)).toFixed(2);
 }
 $('trace').setAttribute('d',graph);
 const slider=$('seek');if(slider&&running)slider.value=t;
 let marks='';
 ringGroup.visible=rings&&(!played||t>-.5);
 if(ringGroup.visible)for(let label of labels){
  const p=project(label.point);
  if(p.visible&&p.x>20&&p.x<width-20&&p.y>0&&p.y<height-55)
   marks+=tag(p.x,p.y,distance(label.distance)+' · '+pressure(peak*[1,.52,.21,.12,.07,.04][labels.indexOf(label)]),false);
 }
 $('measures').innerHTML=marks;
}
function render(){
 if(!ready)return;
 camera.aspect=width/height;
 if(mode===2){
  camera.fov=40;rangeCamera();
  const r=12*Math.pow(Math.max(0,t),.78);
  if(t<=0||!played)delay=acoustic?camera.position.length()*mapScale()/343:0;
  $('rail').hidden=played&&t<-.45;
  range.update(t,r);
  if(played)delivery.update(t,camera);else if(id===2)delivery.update(-.3,camera);else delivery.group.visible=false;
  if(!reduced.matches&&played&&t>=0&&t<1.6){
   const shake=(id<3?.03:.155)*Math.exp(-3.1*t);
   camera.position.x+=Math.sin(t*79)*shake;camera.position.y+=Math.sin(t*53)*shake;
  }
  camera.updateMatrixWorld();
  let flash=fx.update(t,r,camera,reduced.matches);$('flash').style.opacity=flash;
  rangeUI(r,acoustic?delay:0);
  renderer.shadowMap.enabled=true;
  sound.update(id,t,acoustic?delay:0,speed,audible&&running&&!gate.open);
  renderer.render(rangeScene,camera);
 }else{
  camera.fov=30;
  const frame=studio.frame(camera,orbit,width,height);
  studioUI(frame);renderer.shadowMap.enabled=false;renderer.render(studio.scene,camera);
 }
}
function loop(now){
 const dt=clamp((now-time)/1000,0,.075);time=now;
 if(ready&&running&&!gate.open&&mode===2){
  const before=t;
  t=Math.min(10,t+dt*speed);
  if(before<0&&t>0)t=0;
  if(t>=10){running=false;dock()}
  dirty=true;
 }
 if(dirty){render();dirty=false}
 requestAnimationFrame(loop);
}
function resize(){
 width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,mode===2?1.55:2.25,Math.sqrt(4000000/(width*height))));
 renderer.setSize(width,height,false);
 dirty=true;
}
function changeZoom(f){if(mode===2&&played&&t<-.45)return;orbit.zoom=clamp(orbit.zoom*f,.4,mode===2?3.4:6);dirty=true}
function move(x,y,pan){
 if(mode===2&&played&&t<-.45)return;
 if(pan){
  orbit.x=clamp(orbit.x-2*x/width/orbit.zoom,-1.8,1.8);
  orbit.y=clamp(orbit.y+2*y/height/orbit.zoom,-1.8,1.8);
 }else{
  orbit.yaw-=x*.009;
  orbit.pitch=clamp(orbit.pitch+y*.009,mode===2?.018:-1.56,1.56);
 }
 dirty=true;
}
function chooseCam(i){
 resetOrbit();angle=i;
 orbit.yaw=i===0?0:id===1?0:id===2?(i===1?0:Math.PI):i===1?-Math.PI/2:Math.PI/2;
 orbit.pitch=id===1&&i!==0?(i===1?1.57:-1.57):0;
 if(id===2&&i===0)orbit.yaw=-Math.PI/2;
}
function action(key){
 if(!key||!started||!active)return;
 if(key==='scope'){
  if(running){running=false;sound.stop();dock();dirty=true}
  gateText();gate.showModal();return;
 }
 if(key==='lang'){language();return}
 if(key==='units'){imperial=!imperial;paint();return}
 if(key==='info'||key==='closeInfo'){
  if(full){full=false;openInfo=true}else openInfo=key==='info';
  header();return;
 }
 if(key==='focus'){full=!full;header();return}
 if(key==='sound'){audible=!audible;if(audible)sound.unlock();else sound.stop();header();dirty=true;return}
 if(key.startsWith('spec'))return select(+key.slice(4),mode);
 if(key.startsWith('mode'))return select(id,+key.slice(4));
 if(key==='next'||key==='previous')return select(1+((id-1+(key==='next'?1:9))%10),mode);
 if(!ready)return;
 if(key==='action'){
  if(mode!==2)return;
  if(audible)sound.unlock();
  if(!armed)armed=true;
  else{
   if(!played||t>=10){t=-4;played=running=true;resetOrbit()}
   else running=!running;
   if(!running)sound.stop();
  }
 }else if(key==='reset')resetTest();
 else if(key==='home')resetOrbit();
 else if(key==='overhead'){
  resetOrbit();orbit.pitch=1.49;orbit.zoom=1.07;orbit.y=-.46;
 }
 else if(key==='zoomIn')return changeZoom(1.22);
 else if(key==='zoomOut')return changeZoom(1/1.22);
 else if(key==='normal')speed=1;
 else if(key==='slow')speed=.25;
 else if(key==='delay'){acoustic=!acoustic;delay=acoustic?camera.position.length()*mapScale()/343:0}
 else if(key==='rings')rings=!rings;
 else if(key==='calipers')calipers=!calipers;
 else if(key==='scale')human=!human;
 else if(key.startsWith('mat'))finish=+key.slice(3);
 else if(key.startsWith('cam'))chooseCam(+key.slice(3));
 else if(key==='pins'){callouts=!callouts;annotation=0}
 else if(key==='cut')cut=!cut;
 else if(key==='unpin')annotation=0;
 else if(key.startsWith('part')){
  const next=+key.slice(4);
  if(mode===0){const n=id;select(n,1).then(()=>{if(n===id&&mode===1&&ready)action(key)});return}
  callouts=true;annotation=annotation===next?0:next;
  if(compact.matches){openInfo=false;header()}
 }
 const scroll=$('details').scrollTop;
 dock();pinUI();arrange();
 if(key.startsWith('part')||key==='unpin'||key==='pins'){dossier();$('details').scrollTop=scroll}
 dirty=true;
}
group.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;const k=b.dataset.action||b.id;
 action(k);if(e.detail===0&&!b.isConnected){
  const found=group.querySelector('button[data-action="'+k+'"]');found?.focus({preventScroll:true})
 }
});
$('dock').addEventListener('input',e=>{
 if(e.target.id==='explode'){amount=Number(e.target.value)/100;$('amount').value=e.target.value+'%';arrange()}
 if(e.target.id==='seek'){
  t=Number(e.target.value);running=false;sound.stop();dirty=true;
  const b=group.querySelector('[data-action="action"]');
  b.innerHTML=t>=10?icon('reset')+s('Replay','重播'):icon('play')+s('Resume','繼續');
 }
});
view.addEventListener('wheel',e=>{e.preventDefault();if(ready)changeZoom(Math.exp(-clamp(e.deltaY,-130,130)*.00185))},{passive:false});
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('dblclick',()=>action('home'));
view.addEventListener('pointerdown',e=>{
 if(!ready)return;
 if(compact.matches&&openInfo){action('closeInfo');return}
 view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
});
view.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 const p=pointers.get(e.pointerId),x=e.clientX,y=e.clientY;
 if(pointers.size===1)move(x-p[0],y-p[1],e.shiftKey||e.buttons===2||e.buttons===4);
 else{
  const q=[...pointers.values()].find(a=>a!==p);
  if(q){changeZoom(Math.hypot(x-q[0],y-q[1])/Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1])));move((x-p[0])/2,(y-p[1])/2,true)}
 }
 pointers.set(e.pointerId,[x,y]);
});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(evt,e=>pointers.delete(e.pointerId));
window.addEventListener('keydown',e=>{
 if(!ready||gate.open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'){if(full)action('focus');else if(annotation)action('unpin');else if(openInfo&&compact.matches)action('closeInfo');else if(armed&&!played)action('reset');return}
 if(e.target.tagName==='INPUT')return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&mode===2&&played){e.preventDefault();if(!e.repeat)action('action');return}
 const table={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
 if(table[e.key]){e.preventDefault();move(...table[e.key],e.shiftKey);return}
 const k={'+':'zoomIn','=':'zoomIn','-':'zoomOut',Home:'home','[':'previous',']':'next','1':'mode0','2':'mode1','3':'mode2'}[e.key];
 if(k)action(k);
});
compact.addEventListener('change',()=>{openInfo=!compact.matches;if(active)header()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&running){running=false;sound.stop();dock();dirty=true}
});
try{
 renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.type=T.PCFShadowMap;renderer.setClearColor(0x000000,0);
 studio=createStudio();sound=createAtlasSound();camera=new T.PerspectiveCamera(30,1,.001,1000);
 new ResizeObserver(resize).observe(stage);window.addEventListener('resize',resize);resize();
 const catalog=window.ATLAS_CATALOG||fetch('ordnance_catalog.json').then(x=>x.json());
 const stamp=new Promise((ok,no)=>new T.TextureLoader().load(asset('assets/volume.png'),ok,undefined,no));
 [data,volume]=await Promise.all([catalog,stamp]);volume.minFilter=T.LinearMipmapLinearFilter;
 await select(4,0);
 requestAnimationFrame(loop);
}catch(e){fail(e)}
})(THREE);
