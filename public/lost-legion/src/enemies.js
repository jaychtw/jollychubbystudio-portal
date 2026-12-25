/* Lost Legion • the Frontier Coalition.
   The same profiled forms define all four rigs. Rigid submeshes are batched
   by joint, so every warrior can have his own pose and stride. */
(() => {
'use strict';
const T=THREE, pi=Math.PI, tau=pi*2, {sin,cos,abs,max,min,sqrt,pow}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z), M=()=>new T.Matrix4(), up=V(0,1,0);
const clamp=x=>max(0,min(1,x)), ease=x=>clamp(x)**2*(3-2*clamp(x)), step=(a,b,x)=>ease((x-a)/(b-a));
const noise=i=>{const n=sin(i*137+34.15)*23763.465;return n-Math.floor(n);};
const rot=new T.Euler(),q=new T.Quaternion(),tmp=V(),scale=V();
function pose(out,parent,x,y,z,rx=0,ry=0,rz=0,size=1){
  out.compose(tmp.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz,'YXZ')),scale.setScalar(size));
  if(parent)out.premultiply(parent);
  return out;
}
const dir=V();
function link(out,parent,a,b,len=1){
  dir.subVectors(b,a);
  out.compose(a,q.setFromUnitVectors(up,dir.normalize()),scale.set(1,a.distanceTo(b)/len,1));
  if(parent)out.premultiply(parent);
  return out;
}
const skin=0xb97d59,lip=0x462822,tan=0xb18b56, hide=0x543929,
 boot=0x3a2923, bronze=0xc69952, iron=0x8e908c, steel=0xd2d5cf, pitch=0x201914,
 coal=0x342b26,mail=0x464746, woven=0x574940, rust=0x743724, forest=0x3b482f,
 cloth=0x2d392d, woad=0x1a547c, fur=0x74604a, ivory=0xd4b97a,umber=0x69412e;
const albedo=new Map();
function pigment(c){if(!albedo.has(c))albedo.set(c,new T.Color(c));return albedo.get(c);}
class Carve{
  constructor(){
    this.pos=[];this.idx=[];this.color=[];this.uv=[];this.surface=[];
  }
  point(x,y,z,c,w=1){
    this.pos.push(x,y,z);
    const t=pigment(c),m=(c===steel||c===iron||c===bronze||c===mail);
    this.color.push(t.r*w,t.g*w,t.b*w);
    this.surface.push(m?(c===mail?.56:.77):.01,m?(c===mail?.59:.37):(c===skin?.67:.87));
    this.uv.push(1.72*x+.67*z,1.72*y-.74*z);
  }
  // Sweep elliptical sections along an axis. Each section is height,
  // half-width, half-depth and optional x/z offset and cavity tint.
  loft(c,rows,n=10,ruffle=0,mat=null){
    const p=V(),base=this.pos.length/3;
    for(let j=0;j<rows.length;j++){
      const [y,w,d=w,x=0,z=0,l=1]=rows[j];
      for(let i=0;i<n;i++){
        const a=i*tau/n, k=base+j*n+i, b=base+j*n+(i+1)%n;
        const fold=1+ruffle*(.6*sin(7*a+.3*j)+.55*sin(a*4-.45*j));
        p.set(x+w*fold*sin(a),y,z+d*fold*cos(a));if(mat)p.applyMatrix4(mat);
        this.point(p.x,p.y,p.z,c,l*(.91+.16*noise(k))*(1+ruffle*sin(a*7)*.6));
        if(j)this.idx.push(k-n,b-n,k,b-n,b,k);
      }
    }
    const last=base+(rows.length-1)*n;
    for(let i=2;i<n;i++)this.idx.push(base,base+i,base+i-1,last,last+i-1,last+i);
    return this;
  }
  oval(c,x,y,z,w,h,d,n=9,rx=0,rz=0){
    let a=[];for(let i=0;i<7;i++){let t=-1.48+i*2.96/6;a.push([sin(t)*h,w*cos(t),d*cos(t),0,0,.85+.17*sin(t)]);}
    return this.loft(c,a,n,0,pose(M(),null,x,y,z,rx,0,rz));
  }
  rod(c,a,b,r,d=r,n=6){
    let A=V(...a),B=V(...b);
    return this.loft(c,[[0,r],[1,d]],n,0,link(M(),null,A,B));
  }
  rope(c,r,...points){for(let i=1;i<points.length;i++)this.rod(c,points[i-1],points[i],r);return this;}
  plate(c,outline,z,d){
    // Convex cut plate with a chamfer.
    const p=this.pos.length/3,n=outline.length;
    let cx=0,cy=0;
    for(const [x,y] of outline){cx+=x/n;cy+=y/n;}
    for(const [l,s,v] of [[-1,.95,.57],[-.45,1,.79],[.46,1,1],[1,.95,1.19]]){
      for(let [x,y] of outline){this.point(cx+(x-cx)*s,cy+(y-cy)*s,z+l*d,c,v);}
    }
    for(let i=0;i<n;i++){
      for(let j=0;j<3;j++){const a=p+i+n*j,b=p+((i+1)%n)+n*j;this.idx.push(a,b,a+n,b,b+n,a+n);}
      if(i>1)this.idx.push(p,p+i,p+i-1,p+3*n,p+3*n+i-1,p+3*n+i);
    }
    return this;
  }
  finish(){
    let g=new T.BufferGeometry();
    for(let [k,a,d] of [['position',this.pos,3],['uv',this.uv,2],['color',this.color,3],['surface',this.surface,2]])
      g.setAttribute(k,new T.Float32BufferAttribute(a,d));
    g.setIndex(this.idx);g.computeVertexNormals();return g;
  }
}
function pelt(g,c,x,y,z,w,h,d,n){
  g.oval(c,x,y,z,w,h,d,10);
  for(let i=0;i<n;i++){
    let a=tau*i/n,r=noise(i+415),u=sin(a)*w,v=cos(a)*d;
    g.rod([c,fur,hide,0x958066][i%4],[x+u*.76,y+h*.34,z+v*.74],[x+u*1.12,y-h*(.53+r*.99),z+v*1.06],
      min(.069,w*.49),.007,5);
  }
}
function torso(k){
  let g=new Carve(),berserk=k===1, archer=k===2, knight=k===4;
  const coat=berserk?skin:archer?forest:mail;
  g.loft(coat,[[.80,.171,.122,0,0,.55],[.98,.177,.129],[1.13,.165,.131],[1.27,.214,.15],[1.435,.256,.157],[1.505,.19,.107],[1.548,.082,.079]],13,.035);
  g.loft(skin,[[1.465,.102],[1.64,.083]],9);
  if(berserk){
    for(const s of [-1,1]){
      g.oval(skin,.102*s,1.369,.117,.122,.087,.056,9,0,s*.11);
      for(let i=0;i<3;i++)g.oval(i===2?0x996449:skin,s*.051,1.257-.077*i,.128,.058,.051,.031,7);
      // Woad spirals across chest and shoulders
      g.rope(woad,.018,[s*.026,1.37,.164],[s*.105,1.43,.162],[s*.15,1.392,.174],[s*.121,1.351,.178]);
      g.rope(woad,.013,[s*.166,1.418,.157],[s*.212,1.441,.103],[s*.228,1.485,.052]);
    }
    pelt(g,0x64523e,-.232,1.459,-.022,.157,.103,.162,13);
    g.rope(hide,.038,[-.215,1.516,.064],[-.141,1.406,.176],[.061,1.204,.166],[.138,1.069,.110]);
    g.oval(bronze,-.155,1.428,.175,.04,.043,.013);
  }else{
    // Mantle folds and shoulder ties
    const c=archer?cloth:knight?0x543b2c:0x372e26;
    g.loft(c,[[knight?1.01:.565,.285,.091,0,-.253,.62],[1.043,.243,.09,0,-.171],[1.439,.263,.117,0,-.068],[1.492,.164,.127,0,-.03]],22,.215);
    for(let s of [-1,1]){
      pelt(g,archer?0x4e4d36:fur,s*.174,1.474,-.005,.18,.112,.19,16);
      g.oval(bronze,s*.156,1.409,.165,.041,.043,.017);
      g.oval(iron,s*.156,1.409,.18,.026,.026,.014);
    }
    g.rope(hide,.033,[-.152,1.423,.151],[0,1.255,.168],[.149,1.06,.105]);
    if(archer){
      g.rope(hide,.026,[.185,1.472,.145],[-.129,1.077,.129]);
      g.rod(hide,[-.12,.99,-.235],[-.29,1.528,-.173],.064,.094);
      g.rod(tan,[-.283,1.51,-.173],[-.29,1.538,-.173],.096);
      for(let i=0;i<5;i++){
        let x=-.29+(i-2)*.032,y=1.765+.09*noise(i),z=-.23+.026*i;
        g.rod(umber,[x,1.54,z],[x*1.28,y,z],.009);
        g.rod(tan,[x*1.2,y-.081,z],[x*1.28,y,z],.019,.012,4);
      }
    }
  }
  g.loft(berserk?boot:archer?forest:woven,[[knight?.839:.674,.247,.195,0,0,.54],[.862,.22,.171],[1.056,.177,.136]],21,.082);
  g.loft(boot,[[.959,.21,.166],[1.037,.188,.157]],15);
  g.loft(hide,[[.987,.213,.17],[1.009,.212,.172]],15);
  for(let i=-3;i<=3;i++)g.rod(bronze,[.045*i,.996,.166-.006*i*i],[.045*i,.996,.181-.006*i*i],.012,.009,5);
  g.plate(bronze,[[-.043,.963],[.042,.963],[.042,1.034],[-.043,1.034]],.182,.008);
  g.plate(boot,[[-.029,.976],[.029,.976],[.029,1.021],[-.029,1.021]],.192,.006);
  if(berserk)for(let i=-3;i<=3;i++)g.rod(i%2?fur:hide,[i*.057,.944,.151-.005*i*i],[i*.065,.66-.1*noise(i),.207-.008*i*i],.052,.016);
  return g;
}
function head(k){
  const g=new Carve(), beard=k===1?0x653622:0x402d21;
  g.loft(skin,[[-.117,.055,.075,0,.032,.66],[-.082,.078,.087,0,.015],[-.018,.092,.102],[.064,.093,.111],[.127,.062,.081]],12);
  g.oval(skin,0,-.005,.107,.021,.043,.027,8,.17);
  for(const s of [-1,1]){
    g.oval(skin,.092*s,-.006,0,.017,.037,.023,6);
    g.oval(lip,.043*s,.016,.095,.028,.009,.007,6);
    g.oval(pitch,.046*s,.035,.099,.043,.01,.011,6,0,.18*s);
    g.rod(0xb59874,[s*.034,.018,.104],[s*.052,.018,.102],.0038);
    g.rod(beard,[s*.031,-.085,.133],[s*.014,-.179,.141],.024,.006,5);
    g.rod(beard,[s*.078,-.015,.065],[s*.043,-.131,.104],.029,.044);
    g.rod(beard,[s*.008,-.036,.126],[s*.062,-.065,.118],.017,.024);
    if(k===1)g.rod(woad,[s*.074,.008,.071],[s*.042,-.054,.101],.014,.009);
  }
  g.oval(lip,0,-.064,.117,.033,.022,.012,6);
  g.rod(beard,[0,-.093,.084],[0,k===1?-.226:-.17,.133],.073,.026,9);
  if(k===1){
    g.loft(beard,[[.047,.098,.122,0,-.021],[.096,.107,.123,0,-.019],[.16,.061,.095,0,-.022]],10,.095);
    for(let i=0;i<10;i++){
      let a=(i-4.5)*.381;
      g.rod(i%3?beard:umber,[sin(a)*.089,.105,-cos(a)*.11],[sin(a)*.154,-.184-.1*noise(i),-cos(a)*.147],.043,.014);
    }
    g.rod(woad,[.018,.039,.112],[-.024,.073,.111],.016);
    for(let i=0;i<8;i++){
      const x=.023*(i-3.5);
      g.rod(i%3?beard:umber,[x,.132,.021],[x*.94,.067+.017*noise(i),.113-.039*abs(x)/.08],.02,.022,5);
    }
  }else if(k===2){
    g.loft(cloth,[[-.186,.181,.155,0,-.08],[-.059,.151,.119,0,-.059],[.081,.147,.151],[.162,.099,.127],[.192,.044,.059,0,-.047]],14,.1);
    for(let s of [-1,1]){
      g.rod(forest,[s*.109,.066,.092],[s*.122,-.167,.121],.047,.066);
      g.rod(forest,[0,.13,.137],[s*.121,.05,.118],.047,.034);
    }
  }else{
    g.loft(iron,[[.037,.117,.134],[.102,.099,.118],[.151,.055,.073],[.177,.014,.022]],12);
    g.loft(steel,[[.035,.12,.14],[.055,.118,.138]],14);
    g.rope(steel,.011,[0,.174,0],[0,.139,.094],[0,.053,.14]);
    g.rod(iron,[0,.047,.143],[0,-.041,.142],.019,.016);
    for(const s of [-1,1]){
      g.rod(iron,[.099*s,.042,.037],[.087*s,-.089,.065],.036,.029,5);
      g.oval(bronze,.1*s,.011,.071,.012,.013,.011);
    }
  }
  return g;
}
function arm(k,fore){
  const g=new Carve(),c=k===1?skin:k===2?forest:mail;
  if(!fore){
    g.loft(c,[[-.073,.052],[.022,.097],[.113,.082],[.18,.084],[.315,.059],[.342,.047]],9);
    if(k===1){
      g.loft(woad,[[.056,.093],[.087,.089]],9);
      g.loft(woad,[[.119,.085],[.133,.085]],9);
    }else g.loft(hide,[[.237,.082],[.263,.079]]);
  }else{
    g.loft(k<3?skin:mail,[[-.024,.044],[.067,.069],[.221,.046],[.302,.044]],9);
    g.loft(hide,[[.078,.072],[.242,.054]],9);
    for(let i=0;i<=2;i++)g.loft(i===1?boot:tan,[[.084+i*.064,.076-.008*i],[.101+i*.064,.074-.008*i]],8);
    g.oval(skin,0,.296,0,.054,.077,.055,8);
  }
  return g;
}
function leg(shin){
  let g=new Carve();
  if(!shin)g.loft(woven,[[-.052,.087,.092],[.093,.114,.113],[.289,.091,.112],[.366,.085,.083],[.447,.069,.068]],9,.067);
  else{
    g.loft(hide,[[-.055,.046],[.037,.08],[.143,.086],[.316,.058],[.398,.061]],9,.051);
    g.loft(boot,[[.011,.079],[.057,.09]],9);
    for(let i=0;i<4;i++)g.loft(i===0?fur:boot,[[.111+i*.059,.095-.009*i],[.135+i*.059,.093-.009*i]],9);
    g.loft(boot,[[.367,.061,.069],[.411,.077,.143,0,-.069],[.465,.074,.148,0,-.072,.6]],9);
  }
  return g;
}
function weapon(k){
  let g=new Carve();
  if(k===1){
    g.rod(umber,[0,-.46,0],[0,.85,0],.026,.033,8);
    g.rod(boot,[0,-.46,0],[0,-.39,0],.032);
    g.rod(iron,[0,.713,0],[0,.837,0],.059);
    g.plate(iron,[[-.292,.577],[-.142,.688],[.084,.712],[.086,.827],[-.156,.833],[-.274,.897],[-.319,.743]],0,.035);
    g.plate(steel,[[-.293,.557],[-.261,.593],[-.285,.756],[-.247,.893],[-.281,.906],[-.33,.753]],0,.014);
    g.rod(tan,[0,.609,0],[0,.709,0],.035);
  }else if(k===2){
    for(let s of [-1,1]){
      g.rope(umber,.021,[0,0,0],[0,.212*s,.012],[0,.401*s,-.038],[0,.578*s,-.142],[0,.753*s,-.267],[0,.772*s,-.233]);
      g.rod(ivory,[0,.738*s,-.261],[0,.783*s,-.231],.017,.008);
    }
    g.rod(hide,[0,-.084,0],[0,.088,0],.025);
  }else {
    const y=k===4?1.98:1.263;
    g.rod(hide,[0,-1.081,0],[0,y,0],.026,.019,7);
    g.rod(bronze,[0,y-.142,0],[0,y-.11,0],.031);
    g.rod(iron,[0,y-.11,0],[0,y,0],.028,.032);
    g.plate(steel,[[-.063,y+.057],[0,y-.018],[.063,y+.057],[0,y+.347]],0,.015);
    g.rod(iron,[0,y-.01,.016],[0,y+.331,.016],.013,.001);
  }
  return g;
}
function buckler(){
  const g=new Carve(), radius=.478;
  g.loft(hide,[[-.029,radius],[.039,radius]],32,0,pose(M(),null,0,0,0,pi/2));
  // Four painted quadrants around a domed boss. Small staggered gaps between planks.
  for(let i=0;i<12;i++){
    let a=(i-6)*.075+.002,b=a+.071;
    let u=sqrt(.46**2-a*a), v=sqrt(.46**2-b*b);
    g.plate(i<6?rust:tan,[[a,0],[b,0],[b,v],[a,u]],.044,.006);
    g.plate(i<6?tan:rust,[[a,-u],[b,-v],[b,0],[a,0]],.044,.006);
  }
  for(let i=0;i<28;i++){
    let a=tau*i/28,b=tau*(i+1)/28;
    g.rod(iron,[radius*sin(a),radius*cos(a),.028],[radius*sin(b),radius*cos(b),.028],.026,.026,6);
    if(i%2===0)g.rod(bronze,[.414*sin(a),.414*cos(a),.042],[.414*sin(a),.414*cos(a),.065],.014);
  }
  for(let s of [-1,1]){
    const c=ivory;
    g.rope(c,.016,[-s*.083,s*.136,.058],[-s*.216,s*.261,.058],[-s*.197,s*.164,.058],[-s*.29,s*.19,.058]);
    g.rope(boot,.016,[s*.083,s*.136,.058],[s*.216,s*.261,.058],[s*.197,s*.164,.058],[s*.29,s*.19,.058]);
  }
  g.loft(steel,[[.053,.165],[.066,.165],[.073,.131]],16,0,pose(M(),null,0,0,0,pi/2));
  g.oval(iron,0,0,.063,.122,.122,.119,14);
  for(let i=0;i<8;i++)g.rod(bronze,[.145*sin(i*pi/4),.145*cos(i*pi/4),.061],[.145*sin(i*pi/4),.145*cos(i*pi/4),.078],.012);
  return g;
}
function horseBody(){
  let g=new Carve();
  // Barrel, chest, haunches, saddle cloth and a weathered leather harness.
  g.loft(umber,[[-.932,.117,.185,0,.009],[-.828,.294,.332,0,0],[-.547,.345,.374,0,.017],[-.173,.352,.384,0,.063],[.151,.361,.413,0,.063],[.454,.367,.426],[.716,.295,.372],[.836,.142,.239]],14,0,pose(M(),null,0,1.131,0,pi/2));
  for(let s of [-1,1]){
    g.oval(umber,s*.151,1.057,.568,.186,.41,.245,12,.134);
    g.oval(umber,s*.142,1.085,-.607,.201,.427,.314,12,-.143);
    g.rope(boot,.052,[s*.263,1.396,.324],[s*.319,1.171,.573],[s*.235,1.13,.763],[0,1.056,.819]);
    g.rope(boot,.034,[s*.228,1.445,-.705],[s*.32,1.326,-.558],[s*.351,1.198,-.313],[s*.305,1.076,.297]);
    g.rope(boot,.041,[s*.282,1.314,.286],[s*.353,1.123,.282],[s*.291,.855,.272],[0,.696,.262]);
    g.oval(bronze,s*.228,1.135,.778,.049,.053,.032);
    g.oval(boot,s*.228,1.135,.794,.03,.036,.024);
  }
  g.oval(bronze,0,1.056,.844,.045,.049,.021);
  g.loft(forest,[[.981,.375,.355,0,-.064],[1.137,.392,.363,0,-.064],[1.421,.319,.346,0,-.064],[1.491,.181,.296,0,-.064]],18,.048);
  g.loft(hide,[[1.211,.386,.295],[1.365,.365,.32],[1.518,.245,.248]],14);
  g.oval(boot,0,1.508,-.043,.264,.075,.276);
  for(const s of [-1,1]){
    g.rope(hide,.017,[s*.261,1.457,-.06],[s*.384,1.23,-.028],[s*.421,.938,.091]);
    g.rope(iron,.014,[s*.421,.938,.091],[s*.446,.85,.109],[s*.475,.823,.201],[s*.435,.838,.301],[s*.421,.938,.091]);
  }
  return g;
}
function horseHead(){
  let g=new Carve();
  g.loft(umber,[[-.21,.274,.289,0,-.083],[.036,.253,.32,0,-.044],[.299,.192,.269,0,.056],[.553,.134,.206,0,.19],[.738,.111,.148,0,.262]],12);
  g.loft(umber,[[.168,.093,.093,0,.652,.45],[.227,.121,.15,0,.611,.65],[.34,.129,.178,0,.559],[.439,.139,.248,0,.462],[.556,.152,.254,0,.388],[.699,.131,.227,0,.313],[.786,.111,.153,0,.283]],12);
  g.oval(coal,0,.258,.68,.133,.11,.106,11,.422);
  g.rod(0x96735b,[0,.364,.736],[0,.721,.511],.029,.055,7);
  g.rod(0x81503a,[0,.387,.749],[0,.716,.535],.009,.021,6);
  for(let s of [-1,1]){
    g.oval(umber,.082*s,.832,.259,.044,.137,.062,8,.1,-s*.232);
    g.oval(coal,.092*s,.853,.31,.022,.093,.022,8,.21,-s*.24);
    g.oval(pitch,.119*s,.564,.53,.028,.029,.029);
    g.oval(ivory,.133*s,.575,.546,.006,.006,.006);
    g.oval(pitch,.079*s,.272,.759,.027,.015,.016,7,.036,s*.41);
    g.rope(boot,.024,[s*.119,.719,.227],[s*.17,.532,.382],[s*.133,.296,.603],[s*.11,.227,.67]);
    g.rope(boot,.031,[s*.139,.302,.539],[s*.145,.345,.667],[0,.367,.769]);
    g.rope(hide,.022,[s*.165,.523,.389],[s*.125,.61,.549],[0,.626,.613]);
    g.oval(bronze,.136*s,.253,.666,.029,.046,.035);
    g.oval(bronze,.169*s,.52,.389,.024,.032,.034);
    g.rope(hide,.013,[s*.136,.245,.672],[s*.227,.188,.166],[s*.187,.333,-.409]);
  }
  for(let i=0;i<13;i++){
    const a=i/12,f=.5+.5*noise(i+88),z=-.288+a*.483;
    g.rod(i%4===0?boot:pitch,[.029,.163+a*.595,z],[.18*f,.023+a*.727,z-.173+f*.056],.075,.012);
  }
  for(let i=0;i<5;i++)g.rod(i%2?pitch:boot,[.058-i*.029,.764,.396],[.079-i*.027,.587+noise(i)*.102,.643],.042,.007);
  return g;
}
function horseLeg(lower){
  let g=new Carve();
  if(!lower)g.loft(umber,[[-.088,.087,.126],[.036,.142,.171],[.147,.128,.151],[.299,.085,.093],[.473,.063,.07],[.552,.06,.064]],10);
  else {
    g.loft(0x493127,[[-.046,.046],[.013,.067],[.074,.055],[.239,.044],[.349,.065],[.387,.059],[.437,.051]],9);
    g.loft(pitch,[[.397,.068,.066],[.464,.084,.105,0,-.029],[.494,.086,.109,0,-.031]],9);
    g.loft(iron,[[.487,.087,.109,0,-.031],[.501,.088,.109,0,-.031]],8);
  }
  return g;
}
function arrow(){
  let g=new Carve();
  g.rod(pitch,[0,0,0],[0,-1.089,0],.016,.012,5);
  g.rod(iron,[0,-.083,0],[0,.014,0],.035,.002,5);
  g.rod(0x63503d,[0,-.917,0],[0,-1.073,0],.012,.049,4);
  return g;
}
function surface(){
  const mat=new T.MeshStandardMaterial({vertexColors:true});
  const reveal=mat.userData.reveal={value:1};
  // A packed metal/roughness pair travels with the vertices of each joint.
  let data=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++){
    let fleck=159+noise(i)*84+(i%8===0?9:0)-(i%3===0?21:0);
    data.set([fleck,fleck,fleck,255],4*i);
  }
  const tex=mat.map=new T.DataTexture(data,128,128);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;mat.color.setScalar(1.34);
  mat.onBeforeCompile=sh=>{
    sh.uniforms.reveal=reveal;
    sh.vertexShader='attribute vec2 surface; varying vec2 vSurface;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSurface=surface;');
    sh.fragmentShader='uniform float reveal; varying vec2 vSurface;\n'+sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (reveal < 1.0 && fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711,0.005837)))) > reveal) discard;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurface.x;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurface.y;');
  };
  return mat;
}
function batch(group,material,shape,n,shadow=true){
  const mesh=new T.InstancedMesh(shape.finish(),material,n);
  mesh.frustumCulled=false;
  mesh.castShadow=shadow;mesh.receiveShadow=shadow;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<n;i++){
    let brightness=.8+.49*noise(i*24+37);
    mesh.setColorAt(i,new T.Color(brightness,brightness*(.861+.195*noise(i+56)),brightness*(.856+.203*noise(i+22))));
  }
  group.add(mesh);return mesh;
}
function haze(group,count,glow){
  const data=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    let u=(i%32-15.5)/15.5,v=(Math.trunc(i/32)-15.5)/15.5;
    let intensity=clamp(1-sqrt(u*u+v*v));
    data.set([255,255,255,Math.trunc(255*pow(intensity,glow?2.3:1.35))],4*i);
  }
  const map=new T.DataTexture(data,32,32);map.needsUpdate=true;map.magFilter=map.minFilter=T.LinearFilter;
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    blending:glow?T.AdditiveBlending:T.NormalBlending,opacity:glow?.885:.57,
    color:glow?0xff7b1b:0x1e130b,toneMapped:false,fog:!glow});
  let mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,count);
  mesh.name='Contact';mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);return mesh;
}
function force(scene,mat,k){
  const group=new T.Group(),n=[0,25,14,21,9][k];
  group.name=['','Woad raiders','Longbows','Oathsworn','Mounted raiders'][k];
  group.visible=false;scene.add(group);
  const make=(g,count=n,shadow=true)=>batch(group,mat,g,count,shadow);
  const f={group,n,k,reveal:mat.userData.reveal,body:make(torso(k)),face:make(head(k)),upper:make(arm(k,false),2*n),lower:make(arm(k,true),2*n),
   thigh:make(leg(false),2*n),boot:make(leg(true),2*n),weapon:make(weapon(k))};
  if(k!==2)f.shadow=haze(group,n,false);
  if(k===2){
    f.halo=haze(group,4*n,true);
    f.strings=make(new Carve().rod(tan,[0,0,0],[0,1,0],.004),2*n,false);
    f.arrows=make(arrow(),4*n,false);
    const glow=new T.MeshBasicMaterial({color:0xffc361,toneMapped:false,fog:false});
    f.fire=batch(group,glow,new Carve().rod(tan,[0,.048,0],[0,-.168,0],.044,.002),4*n,false);
  }
  if(k===3)f.shield=make(buckler());
  if(k===4){
    f.horse=make(horseBody());f.neck=make(horseHead());
    f.tail=make(new Carve().loft(pitch,[[0,.057],[.178,.096],[.486,.11],[.889,.058],[.975,.016]],8,.199));
    f.upperHoof=make(horseLeg(false),4*n);f.hoof=make(horseLeg(true),4*n);
  }
  return f;
}

// Pose solvers in the root space of each warrior. Keeping the joints in
// this space allows the hands to follow the weapons even during a rout.
const root=M(),body=M(),saddle=M(),localSeat=M(),aMat=M(),bMat=M(),cMat=M(),weaponMat=M(),
  pivot=V(),goal=V(),joint=V(),pole=V(),norm=V(),temp=V();
function solve(a,b,p,ab,bc){
  const length=max(.0001,norm.subVectors(b,a).length());norm.divideScalar(length);
  const u=(length*length+ab*ab-bc*bc)/(2*length);
  p.addScaledVector(norm,-p.dot(norm)).normalize();
  joint.copy(a).addScaledVector(norm,u).addScaledVector(p,sqrt(max(.0001,ab*ab-u*u)));
}
// A forward-facing boot when the shin points down.
function low(out,parent,a,b,len){
  const tilt=Math.atan2(a.z-b.z,a.y-b.y),splay=Math.asin(max(-1,min(1,(b.x-a.x)/a.distanceTo(b))));
  pose(out,parent,a.x,a.y,a.z,pi+tilt,0,-splay);
  return out.scale(scale.set(1,a.distanceTo(b)/len,1));
}
// Step position uses distance along the charge, including the period when
// the foot is stationary against the ground. The return stroke bends sooner.
function stride(u,contact){
  return u<contact?1-2*u/contact:-cos(pi*(u-contact)/(1-contact));
}
function lift(u,contact){return u<contact?0:sin(pi*(u-contact)/(1-contact));}
function gallop(f,i,cycle,hit,flee,t){
  const phase=cycle*tau;
  const pitchBob=.041*sin(phase)-.742*hit;
  const y=.063*sin(phase-.5)+.291*hit;
  pose(saddle,root,0,1.029+y,0,pitchBob,0,-.043*sin(phase*.5));
  saddle.multiply(aMat.makeTranslation(0,-1.029,0));
  localSeat.copy(root).invert().multiply(saddle);
  f.horse.setMatrixAt(i,saddle);
  f.neck.setMatrixAt(i,pose(aMat,saddle,0,1.257,.529,.104+.111*sin(phase-.88)-hit*.367,.067*cos(phase*.5+t),.03*cos(phase)));
  f.tail.setMatrixAt(i,pose(aMat,saddle,0,1.337,-.77,-2.26+.135*cos(phase-1.75),0,.22*sin(phase-.61)));
  for(let j=0;j<4;j++){
    let side=j%2?1:-1,front=j<2?1:-1;
    let u=(cycle+[.21,.03,.66,.54][j]+5)%1;
    let stepZ=.516*stride(u,.248);
    let hoofLift=lift(u,.248);
    pivot.set(.19*side,front>0?.985:1.001,.53*front).applyMatrix4(localSeat);
    // Hind legs reach forward, forelegs fold beneath the neck.
    goal.set(.177*side,.052+hoofLift*(front===1?.288:.227)+flee*.02,
      .542*front+stepZ+.093*hoofLift*front);
    if(front===1){
      goal.y+=hit*(.872+.102*side);goal.z+=.407*hit;
    }else{goal.z+=hit*(.199-stepZ);goal.y-=hit*hoofLift*.214;}
    solve(pivot,goal,pole.set(.05*side,0,front),.534,.508);
    f.upperHoof.setMatrixAt(i*4+j,link(aMat,root,pivot,joint,.525));
    f.hoof.setMatrixAt(i*4+j,low(aMat,root,joint,goal,.45));
  }
}
function warrior(f,i,cycle,lean,attack,hit,stun,wind,aim,flinch,t,twist,weaponRise,retreat){
  let k=f.k,axe=k===1,bow=k===2,guard=k===3,mount=k===4;
  const strideCycle=cycle*tau;
  const run=axe?1:guard?.43:bow?.015:.08;
  const gait=run*(1-stun),breath=.015*sin(4.32*t+i*1.786);
  const offset=mount?.644-.029*sin(strideCycle-.9):-.024+breath+.045*gait*(-cos(2*strideCycle-1.9))-.112*flinch;
  const parent=mount?saddle:root;
  const xTurn=lean+breath*1.71+.056*gait*sin(strideCycle)-hit*.267;
  const yTurn=twist+.12*gait*sin(strideCycle+1.26);
  pose(body,null,0,.952+offset,0,xTurn,yTurn,.062*gait*sin(strideCycle));
  body.multiply(aMat.makeTranslation(0,-.952,0));
  f.body.setMatrixAt(i,bMat.multiplyMatrices(parent,body));
  pose(aMat,bMat,0,1.668,.023,-xTurn*.63+.027*sin(5*t+i),-yTurn*.55,.026*sin(t*3.917+i));
  f.face.setMatrixAt(i,aMat);
  // Hand-driven bow string and weapon poses
  for(let j=0;j<2;j++){
    const s=j?1:-1,h=2*i+j;
    pivot.set(s*.118,.913,0).applyMatrix4(body);
    let u=(cycle+.5*j+5)%1;
    if(mount){
      goal.set(s*.438,.945,.148);
      pivot.x=s*.209;
    }else{
      let stance=axe?.356:.478;
      let reach=stride(u,stance)*gait*(guard?1.92:1);
      goal.set(s*(.148+.042*(1-run)),.069+lift(u,stance)*(.241*gait)+.097*flinch,reach*.381+(bow?s*.263:guard?s*.087:.031));
    }
    solve(pivot,goal,pole.set(s*(mount?1.14:.146),.003,1),.446,.44);
    f.thigh.setMatrixAt(h,link(aMat,parent,pivot,joint,.44));
    f.boot.setMatrixAt(h,low(aMat,parent,joint,goal,.405));

    pivot.set(s*.233,1.419,.008);
    if(axe){
      if(!j){
        goal.set(-.363,1.473+.328*weaponRise+.053*sin(strideCycle)-attack*.359,.34+.221*attack-.321*wind);
        pose(weaponMat,body,goal.x,goal.y,goal.z,-.467+.303*weaponRise+.113*sin(strideCycle)-.653*wind+1.657*attack,
          .234+.44*attack,.356+.399*(1-weaponRise)+.081*sin(t*3.7+i)-.34*attack);
      }else goal.set(.343+.119*stun,1.039+.248*attack-.167*cos(strideCycle),.335*sin(strideCycle)+.123);
    }else if(bow){
      if(!j)goal.set(-.045,1.554,.453-.341*aim);
      else {
        goal.set(.069,1.546,.574);
        pose(weaponMat,body,goal.x,goal.y,goal.z,.071+.161*aim+.361*retreat,.024,-.109);
        for(let end=0;end<2;end++){
          temp.set(0,(end?1:-1)*.756,-.267).applyMatrix4(weaponMat);
          pole.set(-.045,1.554,.453-.341*aim).applyMatrix4(body);
          f.strings.setMatrixAt(i*2+end,link(aMat,parent,temp,pole));
        }
      }
    }else if(guard){
      if(!j){
        goal.set(-.462,1.18+.053*sin(strideCycle),.228+.247*attack);
        pose(weaponMat,body,goal.x,goal.y,goal.z,.074+.082*weaponRise+.051*sin(i+4*t)+.775*attack,-.095,.098+.075*sin(i+3*t));
      }else{
        goal.set(.061,1.165+.078*wind-.176*flinch,.367+.1*wind-.118*flinch);
        pose(aMat,body,goal.x,goal.y,goal.z+.059,-.107+.193*wind+.115*stun,-.102-.156*flinch,.089*sin(2*t+i));
        f.shield.setMatrixAt(i,bMat.multiplyMatrices(parent,aMat));
      }
    }else if(mount){
      if(!j){
        goal.set(-.354,1.276+.103*weaponRise,.274+.118*attack);
        pose(weaponMat,body,goal.x,goal.y,goal.z,.474+.28*weaponRise+.048*sin(strideCycle)+.742*attack-.52*hit,-.02+.043*sin(i),.079);
      }else goal.set(.125,1.141,.369);
    }
    solve(pivot,goal,pole.set(.531*s,-.626,-.392),.331,.302);
    cMat.multiplyMatrices(parent,body);
    f.upper.setMatrixAt(h,link(aMat,cMat,pivot,joint,.322));
    f.lower.setMatrixAt(h,link(aMat,cMat,joint,goal,.296));
  }
  f.weapon.setMatrixAt(i,bMat.multiplyMatrices(parent,weaponMat));
}
function volley(f,i,release,age,world,retreat){
  const phase=world.phase,won=phase==='impact',lost=phase==='rout',burning=world.level===3;
  const progress=won||lost?1:clamp(world.progress),cease=won||lost?age:0;
  const decoy=!!world.feint;
  const span=world.level===1?3.5:world.level===2?2.5:world.level===3?2:world.level===4?1.6:1.3;
  let origin=tmp.setFromMatrixPosition(worldBow),x=origin.x,y=origin.y,z=origin.z;
  f.fire.visible=f.halo.visible=burning;
  for(let j=0;j<4;j++){
    const idx=4*i+j,u=noise(idx+744),v=noise(idx-233),slowdown=j===0?0:.058+j*.047+.095*noise(idx);
    let seconds=(progress-release)*span+cease-slowdown;
    if(decoy)seconds=(progress-release)*1.185-slowdown*.476+retreat*.46;
    if(j===0&&seconds<0){
      // The nock follows the drawing hand. The arrow clears the string
      // on the same frame that its trajectory takes over.
      pivot.set(.01,.016,.314).applyMatrix4(worldBow);
      goal.set(0,-.137,.981).transformDirection(worldBow).add(pivot);
      link(aMat,null,pivot,goal);aMat.scale(scale.set(1,.813,1));
    }else if(seconds<0||retreat>.94||(lost&&cease>.66+.11*u)){
      aMat.makeScale(0,0,0);
    }else{
      let fraction=clamp(seconds/(decoy?.938:((1-release)*span)));
      // Analytic arc and its derivative keep each shaft tangent to its path.
      // A feigned volley flies across the road to the opposite verge.
      const endX=decoy?-Math.sign(x)*(6.755+u*1.822):-3.067+u*6.134,
            endZ=decoy?-6.816-v*4.49:-3.119-v*4.651;
      const endY=decoy?2.439+1.45*u:(lost?.6+.85*u:2.023)+.017*cos(7*u);
      const arc=(decoy?.115:.718)+noise(idx*9)*(decoy?.419:.818);
      const dx=endX-x,dz=endZ-z,dy=endY-y;
      let after=max(0,cease-slowdown);
      let nudge=after>0?.108*sin(after*44)*Math.exp(-12*after):0;
      pivot.set(x+dx*fraction,y+dy*fraction+4*arc*fraction*(1-fraction),z+dz*fraction);
      if(lost&&after>0){pivot.y-=3.5*after*after;pivot.x+=after*(u-.5);}
      if(won&&after>.992)pivot.y-=step(.992,1.43,after)*.61;
      goal.set(dx,dy+arc*4*(1-2*fraction),dz).normalize().add(pivot);
      link(aMat,null,pivot,goal);aMat.multiply(bMat.makeRotationX(nudge));
    }
    f.arrows.setMatrixAt(idx,aMat);
    if(burning){
      f.fire.setMatrixAt(idx,aMat);
      temp.setFromMatrixPosition(aMat);
      const value=seconds<0&&j!==0?0:(.686+.338*noise(idx+4)+.094*sin(33*world.t+idx))*(1-retreat);
      f.halo.setMatrixAt(idx,pose(bMat,null,temp.x,temp.y,temp.z+.018,0,0,0,value));
    }
  }
}
const worldBow=M();
function animate(f,s,retreat=0){
  const k=f.k,t=s.t,won=s.phase==='impact',lost=s.phase==='rout',arrived=won||lost;
  const age=arrived?s.elapsed:0;
  const progress=arrived?1:clamp(s.progress);
  const approach=s.feint?progress*.623:progress;
  const p=approach*(.726+.274*approach);
  const settle=step(.674,1,p);
  const expected=k===3?-10.58:-8.52;
  // Changing formation should not yank a distant wave along with the Romans.
  const front=expected+((s.frontZ??expected)-expected)*settle;
  const archery=k===2,horse=k===4,guard=k===3,axe=k===1;
  const releaseBase=[0,.635,.594,.555,.5,.461][s.level]||.65;
  const duration=arrived?1:progress;
  f.group.visible=true;
  const entry=step(0,.109,progress);
  const vanish=(won?step(1.198,1.583,age):lost?step(1.289,1.498,age):0);
  f.reveal.value=entry*(1-vanish)*(1-retreat);
  for(const m of f.group.children)m.castShadow=m!==f.arrows&&m!==f.strings&&m!==f.fire&&m!==f.halo&&m!==f.shadow&&f.reveal.value>.32;
  for(let i=0;i<f.n;i++){
    const r=noise(i+10),d=noise(i+83),h=noise(i+53), side=i%2?1:-1;
    const sz=(axe?1.165:archery?1.096:horse?1.105:1.132)+.107*(h-.5);
    const release=(s.feint?.48:releaseBase)+(r-.5)*.083;
    const center=guard?i%11-5:horse?i<5?i-2:i-6.5:axe?i%13-6:0;
    const row=guard?Math.floor(i/11):horse?Math.floor(i/5):Math.floor(i/13);
    const outward=center===0?side:Math.sign(center);
    const delay=horse?.078*abs(center)+.102*r:guard?.033*abs(center):.048*r+.057*d;
    const hitAge=max(0,age-(horse?.177:guard?.054:.087)*row-delay);
    const flinch=won?step(0,.124,hitAge)*(1-step(.117,.409,hitAge)):0;
    const recoil=won?step(0,.481,hitAge):0;
    const dispersion=won?step(.133,1.553,hitAge):0;
    const stun=won?step(0,.322,hitAge):0;
    let x,y=0,z,yaw=0,pitch=0,bank=0,drive=0,lean=.081,twist=0;
    const charging=lost?hitAge:0;
    const brace=s.stance===4;
    if(archery){
      x=side*(8.571+d*.514);y=3.25;z=-11.369-Math.floor(i/2)*1.48;
      yaw=Math.atan2(-x,-5.1-z)+side*.011;
      y-=.409*(1-step(0,.209,progress))+.37*dispersion+.31*retreat;
      lean=.037+.196*dispersion;
      twist=-.218;
    }else if(horse){
      const dist=(s.level<3?21:16.8)*(1-p);
      x=center*(1.896+.116*r)+.207*(d-.5)+(recoil*1.18+dispersion*4.114+retreat*4.193)*outward;
      z=front-(2.762+(brace?.041:-.897)*settle)-.489*abs(center)-row*3.474-dist-.184*r-.711*recoil-1.971*dispersion-3*retreat+charging*7;
      yaw=-center*.08+.042*sin(i+t*4)+(recoil*.675+dispersion*1.33+retreat*1.431)*outward;
      lean=.248+.083*sin(i)-recoil*.194;
      drive=(z-front)/4.871+2.075+h*.282;
    }else if(guard){
      x=center*1.014+row*.486+(1.227*recoil+4.513*dispersion+3.629*retreat)*outward;
      const wedge=(s.stance===3?2.13:2.13*(1-settle))*min(1,abs(center)/5)*p;
      z=front-1.067-row*1.255+wedge-7.472*(1-p)-.046*h-1.173*recoil-1.326*dispersion-2.3*retreat+charging*2.738;
      yaw=-center*.029+(.316*recoil+1.772*dispersion+1.43*retreat)*outward;
      pitch=-.243*recoil*(1-dispersion);bank=-outward*.22*recoil*(1-dispersion);
      lean=.148;
      drive=(z-front)/1.564+3.23+.087*h;
    }else{
      x=center*(.861+.084*(1-p))+.228*(r-.5)+.346*row+(1.067*recoil+2.91*dispersion+3.1*retreat)*outward;
      z=front-.89-row*1.427-(1-p)*(11.733+4.352*h)-d*.384-1.547*recoil-dispersion*1.278-2*retreat+charging*4.785;
      yaw=-center*.067+.116*sin(i+2.774*t)+outward*(.389*recoil+1.762*dispersion+1.719*retreat);
      lean=.197+.064*h;
      pitch=-recoil*(.34+.374*h)*(1-dispersion);bank=-outward*.216*recoil*(1-dispersion);
      drive=(z-front)/2.337+3.286+.496*h;
    }
    if(!horse&&!archery&&won){
      const fall=(axe?d<.61:d<.331)&&row===0;
      if(fall){
        const collapse=step(.041,.718+.21*r,hitAge);
        pitch=-1.52*collapse;
        bank=-outward*.291*collapse;
        y=.184*collapse+.218*sin(pi*collapse);
      }else y=.092*sin(pi*recoil);
    }
    y+=archery?0:.002;
    pose(root,null,x,y,z,pitch,yaw,bank,sz);
    const cycle=(drive%1+1)%1;
    const rear=won?step(0,.28,hitAge)*(1-step(.345,.889,hitAge))*(1-.118*abs(center)-.309*row):0;
    if(!archery){
      const width=horse?1.51:1.259,depth=horse?2.68:1.09;
      pose(aMat,null,x,.024,z,-pi*.5,yaw,0);
      aMat.scale(scale.set(width,depth,1));
      f.shadow.material.opacity=.619*f.reveal.value;f.shadow.setMatrixAt(i,aMat);
    }
    if(horse)gallop(f,i,cycle,rear,dispersion,t);
    const strike=step(axe?.871+.076*d:horse?.554:.872,1,approach)*(1-step(.041,.334,hitAge))*(guard&&row?.061:1);
    const wind=guard?.5+.5*sin(10.52*t+d*.57):step(.56-.149*h,.869,approach)*(1-strike);
    const aim=archery?step(.036,release-.011,duration)*(1-step(release,release+.053,duration)):0;
    if(axe){lean+=strike*.214-wind*.097;twist=.153*wind-.31*strike+.218*(h-.5);}
    if(guard)lean+=strike*.132;
    warrior(f,i,cycle,lean,strike,horse?rear:recoil*(1-dispersion),stun,wind,aim,flinch,t,twist,
      axe?.233+.744*d:horse?.616+.335*r:.494+r*.238,retreat);
    if(archery){
      worldBow.multiplyMatrices(root,weaponMat);
      volley(f,i,release,age,s,retreat);
    }
  }
  for(let m of f.group.children)m.instanceMatrix.needsUpdate=true;
}
window.makeEnemies=function makeEnemies(scene){
  const battalions=[null,...[1,2,3,4].map(k=>force(scene,surface(),k))];
  let previous=0,outgoing=null,snapshot=null,at=0;
  function update(s){
    for(let k=1;k<=4;k++)battalions[k].group.visible=false;
    if(!['threat','impact','rout'].includes(s.phase)||!(s.threat>=1&&s.threat<=4)){
      previous=0;outgoing=null;return;
    }
    if(previous&&s.threat!==previous&&snapshot){
      outgoing=snapshot;at=s.t;
    }
    if(outgoing){
      if(s.t-at<.464&&s.threat!==outgoing.threat){
        animate(battalions[outgoing.threat],outgoing,step(0,.464,s.t-at));
      }else outgoing=null;
    }
    animate(battalions[s.threat],s);
    previous=s.threat;snapshot={...s};
  }
  return {update};
};
})();
