/* The valley sheepdog and the stoat. +X faces along the crossing, Y is up.
   Lofted fur profiles share an articulated shoulder/hip rig. Each paw
   follows its own contact arc, then the upper leg folds to meet it. */
(()=>{
'use strict';
const T=THREE,{sin,cos,abs,PI,sqrt,atan2,acos}=Math;
const V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c), mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
function part(p,g,m=fur){const o=new T.Mesh(g,m);o.castShadow=true;p.add(o);return o}
function oval(p,pos,d,m,n=12){
  const o=part(p,new T.SphereGeometry(1,n,Math.max(6,n*.66|0)),typeof m==='number'?new T.MeshStandardMaterial({color:m,roughness:.76}):m);
  o.position.set(...pos);o.scale.set(...d);return o
}
const coal=0x211f21,milk=0xe8e2d1,seal=0x161514,cocoa=0x854625,cream=0xf2d4a4;
window.makeAnimal=function(type){
  const dog=type==='dog',root=new T.Group(),body=group(root),spine=group(body),legs=[];
  let seed=2962;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  // Each cross section specifies distance, center, dorsal radius and lateral radius.
  function loft(p,profile,color,tufts=0,length=.01,N=16,steps=3){
    const xyz=[],rgb=[],tri=[],last=profile.length-1;
    const point=(a,c)=>{xyz.push(a.x,a.y,a.z);rgb.push(c.r,c.g,c.b)};
    function sample(s,a){
      const k=Math.min(last-1,s*last|0),t=s*last-k;
      const [x,y,h,w]=profile[k].map((b,i)=>{
        const a=profile[Math.max(0,k-1)][i],c=profile[k+1][i],d=profile[Math.min(k+2,last)][i];
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
      });
      const q=V(x,y+h*cos(a),w*sin(a));
      const col=C(typeof color==='function'?color(q,cos(a),sin(a),s):color);
      return {q,col};
    }
    for(let j=0;j<=last*steps;j++)for(let i=0;i<=N;i++){
      const {q,col}=sample(j/(last*steps),2*PI*i/N);
      const k=xyz.length/3;point(q,col.multiplyScalar(.93+rand()*.11));
      if(i&&j)tri.push(k-N-2,k-N-1,k-1,k-1,k-N-1,k);
    }
    for(let i=0;i<tufts;i++){
      const t=rand()*.91+.05,a=rand()*2*PI,span=length*(.05+rand()*.12);
      const {q,col}=sample(t,a),normal=V(0,cos(a),sin(a)),k=xyz.length/3;
      const tip=q.clone().addScaledVector(normal,length*(.18+.42*rand()));
      tip.x-=length*(.51+rand()*.64);tip.y-=length*.34;
      const left=q.clone().addScaledVector(normal,-.001).add(V(0,-sin(a)*span,cos(a)*span));
      const right=q.clone().addScaledVector(normal,-.001).add(V(0,sin(a)*span,-cos(a)*span));
      col.multiplyScalar(.69+.36*rand());
      point(left,col);point(right,col);point(tip,col.multiplyScalar(1.15));
      tri.push(k,k+1,k+2);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(tri);g.computeVertexNormals();
    return part(p,g);
  }
  const torso=dog?
    [[-.393,-.006,.004,.004],[-.353,.003,.112,.098],[-.257,.016,.157,.134],[-.14,.008,.145,.132],[-.04,-.008,.144,.133],[.122,-.023,.186,.152],[.233,-.019,.204,.158],[.311,.019,.158,.132],[.368,.05,.085,.091],[.385,.066,.001,.001]]:
    [[-.224,-.005,.001,.001],[-.199,-.002,.041,.036],[-.151,.004,.076,.072],[-.062,.009,.08,.068],[.044,.002,.077,.067],[.131,.005,.068,.061],[.194,.022,.062,.054],[.222,.025,.032,.031],[.24,.019,.001,.001]];
  loft(spine,torso,(p,c)=>dog?(p.x>.223+.043*c+.018*sin(p.z*71)||c<-.68&&p.x>.035?milk:coal):
    (c<-.45+.08*sin(p.x*19)?cream:cocoa),dog?2700:1200,dog?.035:.013,26,5);
  const collar=group(spine,dog?.199:.139,dog?.013:.015);collar.rotation.z=dog?.85:.55;
  loft(collar,dog?
    [[-.083,0,.074,.072],[-.01,0,.158,.13],[.089,0,.156,.132],[.192,.003,.126,.112],[.285,.016,.088,.087],[.31,.02,.012,.018]]:
    [[-.035,0,.029,.03],[0,0,.064,.061],[.067,0,.054,.051],[.123,0,.052,.045],[.16,0,.012,.014]],
    (p,c)=>dog?(p.x>.16+.035*sin(p.z*42)&&c>.18?coal:milk):(c<-.41?cream:cocoa),dog?1710:370,dog?.041:.011,22);
  const head=group(spine,dog?.397:.261,dog?.232:.095);
  if(!dog)head.scale.set(.56,.56,.58);
  const skull=[[ -.126,.007,.002,.003],[-.089,.016,.084,.083],[-.027,.017,.112,.106],[.041,.004,.106,.103],[.083,-.008,.084,.088],[.111,-.014,.045,.06],[.126,-.025,.009,.011]];
  loft(head,skull,(p,c,s)=>dog?(c<-.57||p.x>.028&&abs(s)<.24+.7*p.x?milk:coal):(c<-.38?cream:cocoa),380,dog?.023:.013,30,5);
  const muzzle=group(head,.038,-.025);muzzle.scale.x=dog?.95:.64;
  loft(muzzle,[[-.011,0,.043,.065],[.04,.003,.062,.075],[.102,.002,.042,.059],[.163,-.003,.039,.051],[.182,0,.031,.045],[.196,0,.012,.02]],(p,c)=>c<-.62?0x4b302c:dog?milk:c>.38?cocoa:cream,110,.009);
  oval(muzzle,[.187,.008,0],[.031,.029,.048],seal);
  const jaw=group(muzzle,.027,-.04);
  loft(jaw,[[-.022,0,.034,.049],[.022,0,.032,.058],[.099,0,.02,.041],[.149,0,.017,.031],[.156,0,.004,.014]],(p,c)=>c>.11?0x52292a:dog?milk:cream);
  if(dog)oval(jaw,[.109,.019,0],[.061,.012,.034],0x984951);
  const iris=new T.MeshStandardMaterial({color:0x4f3015,roughness:.19}),bead=new T.MeshStandardMaterial({color:0x0a0705,roughness:.13});
  const ears=[];
  for(let side of [-1,1]){
    const ear=group(head,-.041,.079,side*.069);
    if(dog){
      ear.rotation.z=1.33;ear.rotation.x=.38*side;
      loft(ear,[[-.033,0,.024,.046],[.018,0,.047,.059],[.079,.007,.031,.04],[.122,.026,.014,.025],[.136,.01,.003,.007]],(p,c)=>c<-.63?0x563732:coal,92,.016);
    }else{
      oval(ear,[0,0,0],[.032,.05,.051],cocoa);oval(ear,[.022,0,.006*side],[.015,.036,.034],0x603827)
    }
    ears.push(ear);
    const eye=group(head,.071,.025,.072*side);
    eye.rotation.y=-.68*side;
    oval(eye,[0,0,0],[.021,.022,.026],iris);oval(eye,[.011,0,0],[.015,.017,.019],bead);
    oval(eye,[.024,.008,.006],[.0038,.0045,.004],new T.MeshBasicMaterial({color:0xf5f8fb}),7);
    const fang=part(muzzle,new T.ConeGeometry(.008,.033,7),new T.MeshStandardMaterial({color:0xeadeca}));
    fang.rotation.z=PI;fang.position.set(.125,-.044,.033*side);
  }
  // The tail pivot points back. The terminal tuft remains black on the stoat.
  const tail=group(spine,dog?-.322:-.184,dog?.071:.026);
  tail.rotation.y=PI;
  loft(tail,dog?
    [[-.036,-.008,.018,.026],[.036,0,.054,.045],[.13,-.044,.071,.061],[.24,-.104,.078,.059],[.34,-.124,.061,.048],[.438,-.115,.039,.029],[.514,-.075,.004,.003]]:
    [[-.016,0,.011,.014],[.045,-.019,.023,.024],[.124,-.031,.021,.019],[.206,-.026,.023,.021],[.268,-.013,.018,.016],[.316,-.002,.001,.001]],
    p=>dog?(p.x>.38?milk:coal):(p.x>.191?seal:cocoa),dog?730:235,dog?.042:.016,16);
  for(let fore of [-1,1])for(let side of [-1,1]){
    const base=group(body,fore*(dog?.244:.150),0,side*(dog?.093:.041));
    const upper=group(base),lower=group(base),paw=group(base);
    const l1=dog?.236:.077,l2=dog?.252:.079;
    const radius=dog?(fore<0?.104:.078):.039;
    loft(upper,[[-.34,0,radius*.27,radius*.29],[0,0,radius,radius*.91],[.37,.001,radius*.92,radius*.73],[.86,.001,radius*.61,radius*.47],[1.09,0,radius*.33,radius*.31],[1.14,0,.002,.002]],
      (p,c)=>dog?(fore>0?milk:coal):cocoa,130,dog?.023:.01,12);
    const r=dog?.038:.017;
    loft(lower,[[-.10,0,.003,.003],[0,0,r,r],[.42,fore<0?-r*.83:r*.22,r*.81,r*.83],[.74,0,r*.72,r*.75],[1,0,r*.8,r*.81],[1.06,.006,.003,.003]],
      p=>dog?(p.x>.53||fore>0?milk:coal):p.x>.79?0x7b4c29:cocoa,0,0,12);
    const furColor=dog?milk:0x906542;
    loft(paw,[[-1*r,0,.004,.004],[-.69*r,.12*r,.79*r,.77*r],[.24*r,.18*r,.98*r,1.05*r],[1.03*r,0,.82*r,r],[1.70*r,-.16*r,.63*r,.71*r],[1.94*r,-.22*r,.001,.001]],furColor,0,0,10,2);
    legs.push({base,upper,lower,paw,l1,l2,r,fore,side});
  }
  let phase=0,last;
  function update({t=0,speed=0}={}){
    const dt=last===undefined?0:Math.max(0,Math.min(.12,t-last));last=t;
    const moving=clamp(abs(speed)/(dog?1.6:2.3));
    phase+=dt*Math.min(dog?25:40,Math.max(5,abs(speed)*(dog?6.8:12.7)));
    const rear=cos(phase),lift=Math.pow(Math.max(0,rear),2)*moving;
    const y=dog?.487+.01*sin(4*t)+.024*lift:.146+.013*lift+.003*sin(t*5);
    body.position.y=y;
    spine.rotation.z=.021*sin(t*3.5)+moving*(dog?.065:.123)*sin(phase+.18);
    head.rotation.z=-.082+.056*sin(t*9.7)+.056*sin(phase)*moving;
    head.rotation.y=.245*sin(t*2.91+.36)*(1-.6*moving);
    tail.rotation.x=.45*sin(t*9.3);tail.rotation.z=(dog?-.138:.17)+.165*sin(phase-.2)*moving;
    for(let i=0;i<2;i++)ears[i].rotation.z=(dog?1.34:0)+moving*.093*sin(phase+.3*i);
    jaw.rotation.z=-(dog?.21:.042)*(1.1+sin(t*12.8))-(dog?.12:.022)*moving;
    for(const {base,upper,lower,paw,l1,l2,r,fore,side} of legs){
      const a=phase+(fore<0?PI:0)+(side<0?.86:0);
      const dx=(dog?.238:.087)*cos(a)*moving+fore*(dog?.023:.007);
      const dy=-y+r*.82+(dog?.132:.069)*Math.max(0,sin(a))*moving;
      const dist=Math.hypot(dx,dy),reach=Math.min(l1+l2-.002,dist);
      const theta=atan2(dy,dx)-fore*acos(Math.max(-1,Math.min(1,(reach*reach+l1*l1-l2*l2)/(2*reach*l1))));
      const x=l1*cos(theta),z=l1*sin(theta);
      upper.scale.x=l1;upper.rotation.z=theta;
      lower.position.set(x,z,0);lower.rotation.z=atan2(dy-z,dx-x);
      lower.scale.x=Math.hypot(dy-z,dx-x);
      paw.position.set(dx,dy,0);paw.rotation.z=-.51*moving*Math.max(0,sin(a));
    }
  }
  update();return {root,update};
};
})();
