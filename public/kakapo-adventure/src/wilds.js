/* Verge, bush and creek. Distances are in metres. Each section is batched by
   surface and stored in local space so travel never accumulates precision error. */
(function () {
'use strict';
window.makeWilds=function(scene,tex) {
 const T=THREE,V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),{sin,cos,PI}=Math,TAU=PI*2;
 const root=new T.Group();root.name="The long way home";scene.add(root);
 let seed=549, rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
 r=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
 const clock={value:0};
 function cutout(type){
   const cv=document.createElement('canvas');cv.width=512;cv.height=512;
   const ctx=cv.getContext('2d');
   function stroke(x,y,X,Y,width,c){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
   function blade(x,y,X,Y,w,c){
     const mx=(x+X)/2,my=(y+Y)/2,dx=Y-y,dz=x-X,l=Math.sqrt(dx*dx+dz*dz)||1;
     const a=w*dx/l,b=w*dz/l;ctx.fillStyle=c;
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx+a,my+b,X,Y);ctx.quadraticCurveTo(mx-a*.6,my-b*.6,x,y);ctx.fill();
     stroke(x,y,X,Y,.62,'#d5d89b');
   }
   if(type=='fern'){
     stroke(256,512,256,8,3,'#adbc76');
     for(let k=0;k<44;k++)for(const s of [-1,1]){
       let y=31+k*10, len=sin(k/47*PI)**.8*212+r(4,24), drop=r(36,71);
       stroke(256,y,256+s*len,y-drop,2.2,'#a0b276');
       for(let u=.02;u<1;u+=6/len)for(const m of [-1,1]){
         let x=256+s*len*u,b=y-drop*u;blade(x,b,x+s*r(9,14),b+m*r(4,10)-4,r(3,6),pick(['#769547','#849749','#526535','#63763e']));
       }
     }
   }else if(type=='spray'){
     function twig(x,y,a,l,d){
       let X=x+l*sin(a),Y=y-l*cos(a);
       stroke(x,y,X,Y,d*1.7+.8,'#635439');
       if(d<1){for(let i=0;i<22;i++){
         const q=r(-1.55,1.55)+a,w=r(16,42),u=rand();
         let ax=x+u*(X-x),ay=y+u*(Y-y);
         blade(ax,ay,ax+sin(q)*w,ay-cos(q)*w,r(5,14),pick(['#98a162','#49582b','#45532e','#7d883d','#606f32','#788642']));
       }}else for(let m=-2;m<=2;m++){
         let u=m===0?1:r(.35,.92);
         twig(x+(X-x)*u,y+(Y-y)*u,a+m*.56+r(-.3,.3),l*r(.55,.86),d-1);
       }
     }twig(256,512,0,177,3);
   }else{
     for(let k=0;k<290;k++){
       let x=r(85,427),y=r(70,520),dx=r(-90,90)+(x-256)*.14;
       ctx.fillStyle=pick(['#5b7038','#b9ab6b','#7d8c4e','#505424','#698138']);
       ctx.beginPath();ctx.moveTo(x,512);ctx.quadraticCurveTo(x+dx*.25,y-30,x+dx,y);
       ctx.quadraticCurveTo(x+dx*.22,y-11,x+r(3,8),512);ctx.fill();
     }
   }
   let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;
 }
 function getTexture(k){try{return tex(k)||null}catch{return null}}
 let bark=getTexture('bark'),moss=getTexture('moss'),fern=getTexture('fern')||cutout('fern');
 for(const map of [fern,bark,moss])if(map)map.anisotropy=4;
 const spray=cutout('spray'),grass=cutout('grass');
 function surface(map,roughness=1,bump=0){
    return new T.MeshStandardMaterial({map,vertexColors:true,roughness,side:T.DoubleSide,
      bumpMap:bump&&map?map:null,bumpScale:bump,envMapIntensity:.38});
 }
 function leaf(map,wind){
    const m=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.38,side:T.DoubleSide});
    m.onBeforeCompile=shader=>{
      shader.uniforms.branchTime=clock;
      shader.vertexShader='uniform float branchTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
         '#include <begin_vertex>\ntransformed.x+='+wind.toFixed(3)+'*uv.y*uv.y*sin(position.x+position.z*.42+branchTime*1.98);');
      // Diffuse transmission through thin foliage. Avoid harsh changes on the
      // underside of a tree fern as fronds twist past the sun.
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight += reflectedLight.indirectDiffuse*.455;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey=()=>'bush'+wind;
    return m;
 }
 const materials={
   bark:surface(bark,.8,.04),moss:surface(moss,.77,.045),stone:surface(bark,.67,.025),
   wood:surface(bark,.63,.024),fern:leaf(fern,.036),spray:leaf(spray,.066),grass:leaf(grass,.044),reed:surface(null,.64),
   steel:surface(null,.55)
 };

 function batch(){
   const p=[],c=[],uv=[],idx=[];
   return {
     get n(){return p.length/3},
     v(q,col,l=1,u=0,w=0){
       // Keep the camera and the outside launch line clear of low leaves.
       let x=q.x;
       if(q.y<4.3&&Math.abs(x)<3.46){
         const gap=3.46-Math.abs(x), weight=1-T.MathUtils.smoothstep(q.y,3.1,4.3);
         x+=Math.sign(x)*gap*gap/(gap+.164)*weight;
       }
       p.push(x,q.y,q.z);c.push(col.r*l,col.g*l,col.b*l);uv.push(u,w)
     },
     quad(a,b,d,e){idx.push(a,b,d,b,e,d)},
     make(m){if(!p.length)return null;
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
       g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
       g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,m);o.receiveShadow=true;return o;
     }
   }
 }
 // Ridged swept profiles for roots, flared boles and low arching branches.
 function limb(buf,path,rad,col,n=8,rough=.11,k=1){
   let prev,up=V(1,0,0),dist=r(0,1),phase=r(0,6);
   const ring=Array.from({length:n},()=>r(1-rough,1+rough));
   for(let j=0;j<path.length;j++){
     const a=path[j],axis=path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(0,j-1)]).normalize();
     if(Math.abs(up.dot(axis))>.999)up=V(0,0,1);
     let side=axis.clone().cross(up).normalize();up=side.clone().cross(axis).normalize();
     if(j)dist+=path[j-1].distanceTo(a)*.36;
     const base=buf.n;
     for(let i=0;i<=n;i++){
       const h=phase+i/n*TAU,normal=up.clone().multiplyScalar(cos(h)).addScaledVector(side,sin(h));
       let q=a.clone().addScaledVector(normal,rad[j]*ring[i%n]);
       let shade=(.69+normal.y*.33+r(-rough,rough))*(.58+.42*Math.min(1,Math.max(0,q.y*2)));
       buf.v(q,col,shade*k,i/n,dist);
       if(i&&j)buf.quad(prev+i-1,prev+i,base+i-1,base+i);
     }
     prev=base;
   }
 }
 function stone(buf,x,y,z,w,h,d,col){
   const a=r(0,TAU),l=r(.05,.28),m=6;
   const rim=Array.from({length:m},()=>r(.72,1.28));
   for(let j=0;j<4;j++){
     let b=buf.n;
     for(let i=0;i<=m;i++){
       const v=a+i*TAU/m,rad=[.86,1,.68,0][j]*rim[i%m],dy=[-.4,.34,.83,1][j];
       let q=V(x+w*(rad*cos(v)+l*dy),y+h*(dy+(j===3?0:r(-.15,.15))),z+d*rad*sin(v));
       buf.v(q,col,[.18,.42,.9,1][j],q.x*.63,q.z*.63+q.y*.18);
       if(j&&i)buf.quad(b-m-2+i,b+i-1,b-m-1+i,b+i);
     }
   }
 }
 function frond(buf,p,a,len,rise,bend,width,col,segments,lit=1){
   const dx=cos(a),dz=sin(a),twist=r(-.33,.33);
   for(let j=0;j<=segments;j++){
     let u=j/segments,y=rise*u-bend*u*u;
     const q=V(p.x+dx*u*len,p.y+y,p.z+dz*u*len),b=buf.n;
     for(let i=0;i<2;i++){
       let h=(i-.5)*width;
       buf.v(V(q.x+dz*h,q.y+twist*h*u,q.z-dx*h),col,lit*(.48+.7*u),i,u);
     }
     if(j)buf.quad(b-2,b-1,b,b+1);
   }
 }
 function fernCrown(B,p,h,isTree){
   let n=isTree?14:10;
   for(let i=0;i<n;i++){
     let u=i/n;
     frond(B.fern,p,i*2.4,h*r(.72,1.18)*(1-.36*u),h*(.54+u*1.9),h*(r(.62,.95)+(isTree?.47:0)),
       h*r(.34,.54),C(pick([0xdadbab,0xffffff,0xacc691,0xfefce2])),isTree?5:3,r(.72,1.16));
   }
 }
 function bush(B,p,s,n,tint=0xdadfc2){
   let col=C(tint);
   for(let i=0;i<n;i++){
     let a=i*TAU/n+rand()*.8;
     frond(B.spray,p,a,s*r(.29,1.08),s*r(.4,1.7),s*r(.1,.38),s*r(.9,1.6),col,1,r(.5,1.22));
   }
 }
 function tree(B,x,z,s,far){
   let lean=r(-.24,.08)*Math.sign(x),base=V(x,-.28,z),col=C(bark?pick([0xc9c6c4,0x9a9688,0xd4ccad]):0x4a4236);
   let p=V(x+lean*6,6+r(-1,1),z+r(-1,1)),q=V(x+lean*10,11,z+r(-1,1));
   let low=V(x+lean,1.32,z+r(-.16,.16));
   limb(B.bark,[base,low,p,q],[s*1.62,s,s*.78,s*.43],col,far?5:10,.19);
   if(!far){
     // Mat of climbing pōhuehue and suspended epiphytes extending the
     // silhouette, rather than a flat green stripe running up the trunk.
     for(let j=0;j<4;j++){
       let start=low.clone().lerp(p,r(-.04,.68)),a=x>0?PI:0;
       let spot=start.clone().add(V(cos(a)*s*.83,.05,r(-.64,.64)*s));
       for(let f=0;f<7;f++){
         let h=r(.22,.82);
         frond(B.fern,spot,a+r(-1.33,1.33),h,r(-.04,.85),h*r(.47,1.42),h*.61,C(0xb8c984),3,.79);
       }
       for(let k=0;k<4;k++){
         let x=spot.clone().add(V(r(-.22,.22),0,r(-.19,.19)));
         frond(B.spray,x,a+r(-1.3,1.3),r(.18,.41),r(-1.34,.25),.05,r(.15,.42),C(0x81975e),1,.7);
       }
     }
     let high=p.clone().lerp(q,.08),outer=high.clone().add(V(-Math.sign(x)*r(2.8,5.6),r(.2,2.2),r(-2,2)));
     let elbow=p.clone().lerp(outer,.44).add(V(0,-.64,-.43));
     limb(B.bark,[high,elbow,outer],[s*.47,s*.34,.071],col,6,.12);
     for(let k=0;k<3;k++){
       let t=elbow.clone().lerp(outer,k*.41),v=t.clone().add(V(r(-.8,.8),r(.5,1.45),r(-1.61,1.61)));
       limb(B.bark,[t,t.clone().lerp(v,.48).add(V(0,-.19,.16)),v],[s*.14,s*.08,.02],col,4,.12);
       bush(B,v,r(1.4,2.7),6,0x879973);
       if(k===0){
         const h=r(.46,1.63);
         for(let j=0;j<6;j++){
           let v=elbow.clone().add(V(r(-.23,.23),r(-.19,.14),r(-.08,.08)));
           frond(B.spray,v,r(-.91,.91),r(-.36,.35),-h*r(.35,1.13),0,r(.17,.45),C(0x909755),1,.6);
         }
       }
     }
   }
   if(!far)for(let i=0;i<7;i++){
     let a=i*2.4,dx=cos(a),dz=sin(a),w=s*r(2.8,5.3);
     let at=(d,y)=>V(Math.sign(x)*Math.max(3.31,Math.abs(x+dx*d)),y,z+dz*d);
     limb(i%3?B.bark:B.moss,[low.clone().addScaledVector(V(dx,r(-.1,.94),dz),s*.56),at(s*1.3,.46),at(w*.66,.20),at(w,-.12)],
       [s*.34,s*.54,s*.3,.06],i%3?col:C(moss?0xcdcb9c:0x484f20),6,.24);
   }
   for(let k=0;k<(far?2:4);k++){
     let a=k*1.7+rand(),v=p.clone().lerp(q,k*.16),end=v.clone().add(V(cos(a)*3,r(1,3.6),sin(a)*3));
     limb(B.bark,[v,v.clone().lerp(end,.48).add(V(0,-.53,0)),end],[s*.62,s*.36,.08],col,5);
     bush(B,end,r(2.6,4.6),far?4:7,0xcad7ad);
     if(!far&&k<2){
       for(let l=0;l<4;l++){
         let t=v.clone().lerp(end,.74+r(-.2,.2));t.y-=.39;
         frond(B.spray,t,r(0,TAU),r(.12,.48),-r(.64,2.3),.23,r(.29,.48),C(0x858761),1);
       }
     }
   }
 }
 const L=18;
 function ground(B,s,farm){
    const rows=farm?[[3.38,-.018],[3.56,.032],[3.68,.04],[3.84,.014],[4.34,-.31],[6.76,-.32],[7.2,.01],[7.42,.12],[7.65,.16],[12,.32],[18,.7],[29,2.2],[38,4]]
      :[[3.38,-.04],[3.54,.012],[3.92,.087],[4.48,.15],[5.23,.15],[6.8,.2],[9,.29],[11,.45],[15,.92],[22,3],[30,6]];
    let n=rows.length;
    for(let i=0;i<=L*2;i++){
      let z=-i*.5;
      for(let j=0;j<n;j++){
        let [w,h]=rows[j],k=j>1?.11:0;
        const q=V(s*w,h+(z===0||z===-L?0:r(-k,k)*(j>=n-3?4:1)),z);
        const b=B.moss.n;
        let tone=moss?(farm?0xe9dc9f:0xd2dbc2):(farm?0x989250:0x45491e);
        B.moss.v(q,C(tone),(farm?1:.77)*(j===0?.52:r(.56,1.08)),q.x*.34,q.z*.34);
        if(i&&j)B.moss.quad(b-1-n,b-n,b-1,b);
      }
    }

 }
 function flax(B,p,size,straw,n){
   for(let k=0;k<n;k++){
      let a=k*2.4,h=r(.4,1.25)*size,w=r(.025,.072)*size;
      let col=C(straw?pick([0x657030,0xb4a663,0xdfcc86,0x8a6c37]):pick([0x65742d,0x3f5028,0x7f8942,0x596338]));
      let d=p.clone().add(V(cos(a)*h*.1,0,sin(a)*h*.1)),side=V(-sin(a)*w,0,cos(a)*w),b=B.reed.n;
      let mid=d.clone().add(V(cos(a)*h*.26,h*.61,sin(a)*h*.26));
      let e=d.clone().add(V(cos(a)*h*.69,h*r(.36,1.05),sin(a)*h*.69));
      let M=B.reed;
      M.v(d,col,.35);M.v(d.clone().add(side),col,.4);
      M.v(mid,col,.98);M.v(mid.clone().add(side),col,1.26);
      M.v(e,col,.8);M.v(e.clone().addScaledVector(side,.04),col,.82);
      M.quad(b,b+1,b+2,b+3);M.quad(b+2,b+3,b+4,b+5);
   }
 }
 function plank(B,A,D,w,h,col){
   const dir=D.clone().sub(A).normalize(),tangent=dir.clone().cross(Math.abs(dir.y)>.93?V(1,0,0):V(0,1,0)).normalize(),
     up=tangent.clone().cross(dir).normalize();
   const b=B.n;
   for(const v of [A,D])for(const [i,j] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     const q=v.clone().addScaledVector(tangent,i*w*.5).addScaledVector(up,j*h*.5);
     B.v(q,col,.81+j*.19,i*w*1.4,v.distanceTo(A)*.66);
   }
   for(let i=0;i<4;i++)B.quad(b+i,b+(i+1)%4,b+4+i,b+4+(i+1)%4);
   B.quad(b+4,b+5,b+7,b+6);B.quad(b,b+3,b+1,b+2);
 }
 function station(B,s,k){
   const wood=C(bark?0xe4ded0:0x735d4d),pole=C(bark?0xa8afa7:0x574538);
   for(let i=0;i<6;i++){
     let z=-3*i,w=s*7.73,d=r(-.07,.07);
     plank(B.wood,V(w,-.13,z),V(w+d,r(1.18,1.4),z),.17,.17,wood);
     for(let j=0;j<2;j++){
       let y=.52+j*.49;
       plank(B.wood,V(w-s*.113,y,z),V(w-s*.113,y,z-3),.066,.123,pole);
     }
   }
   if(s>0&&k%2===0){
     // Creosote pole, cross-arm, insulators and sagging power lines.
     const x=8,z=-9;
     plank(B.wood,V(x,-.18,z),V(x,7.5,z),.22,.22,pole);
     plank(B.wood,V(x-1.36,7.18,z),V(x+1.36,7.18,z),.14,.14,pole);
     for(let j=-1;j<=1;j++){
       const m=x+j*1.22;
       plank(B.steel,V(m,7.25,z),V(m,7.59,z),.13,.13,C(0x9caaa6));
       const a=Array.from({length:9},(_,i)=>V(m,7.59-1.46*sin(i*PI/8),z-36*i/8));
       limb(B.steel,a,a.map(()=>.026),C(0x172727),3,0);
     }
   }
   if((k===1&&s<0)||(k===4&&s>0)){
     // Weatherboard shed and a corrugated iron gable.
     const x=13*s,z=-9;
     for(let j=-11;j<=11;j++){
       let h=3.8-.111*Math.abs(j),tone=pick([0xb35842,0xb35a41,0x954e3e]);
       plank(B.wood,V(x+j*.27,.22,z-3.77),V(x+j*.27,h,z-3.77),7.54,.27,C(bark?tone:0x562925));
     }
     for(let a of [-1,1])for(let j=0;j<22;j++){
       let q=z+.2-j*.375;
       plank(B.steel,V(x,3.82,q),V(x+a*3.6,2.4,q),.365,.12,C(pick([0x525f61,0x596365,0x697370])));
     }
     plank(B.wood,V(x,.3,z+.05),V(x,2.86,z+.05),.18,2.4,C(0x16181a));
     const trim=C(0xa28e70);
     for(let a of [-1,1]){
       plank(B.steel,V(x+a*1.25,.14,z+.14),V(x+a*1.25,2.86,z+.14),.13,.15,trim);
       plank(B.steel,V(x,3.81,z+.29),V(x+a*3.6,2.39,z+.29),.18,.15,trim);
     }
     plank(B.steel,V(x-1.31,2.86,z+.14),V(x+1.31,2.86,z+.14),.15,.15,trim);
   }
   for(let i=0;i<10;i++){
     const x=s*r(10,29),z=-r(0,L),h=r(1,2.3);
     bush(B,V(x,.24,z),h,5,0xe6d698);
     if(i<3&&k%3!==0)tree(B,x,z,r(.16,.38),true);
   }
 }
 function segment(k,farm){
   seed=5721+k*2753+(farm?533:0);
   const group=new T.Group(),B={};
   for(const id in materials)B[id]=batch();
   for(const side of [-1,1]){
     ground(B,side,farm);
     for(let i=0;i<48;i++){
       let x=side*r(3.41,farm?6.82:5.62),z=-r(0,L),y=x*side<3.6?.006:.05;
       let w=i<17?r(.21,farm?.29:.76):r(.06,.21);
       let buf=i%3||farm?B.stone:B.moss;
       let tone=buf===B.moss?(moss?0xd9e5a3:0x425024):(bark?pick([0xaea89f,0x626a73,0x8e9898]):0x504e46);
       if(Math.abs(x)-w<3.26)x=(3.26+w)*side;
       stone(buf,x,farm&&Math.abs(x)>3.84?-.15:y-w*.24,z,w,r(.6,1.36)*w,w*r(.67,1.74),C(tone));
     }
     for(let i=0;i<108;i++){
       let x=side*r(3.38,farm?3.81:5.42),z=-r(0,L),h=r(.12,farm?.31:.64),a=r(-1.4,1.4);
       let col=C(farm?pick([0xffdb9b,0xfacc9e,0xf3deba]):pick([0x9eb478,0xffffff,0xcfef91]));
       frond(B.grass,V(x,.007,z),a,h*.47,h,0,h*1.5,col,1,r(.76,1.3));
       if(i<26)flax(B,V(x,.02,z),r(.2,farm?.35:.77),farm,11);
     }
     if(farm){
       station(B,side,k);
       for(let i=0;i<105;i++){
         let x=side*r(7.25,16),z=-r(0,L),p=V(x,.11,z),h=r(.27,1.16);
         frond(B.grass,p,r(-.7,.7),h*.3,h,0,h*1.43,C(0xf7d49a),1,1.3);
         if(i<19)flax(B,p,h,true,17);
       }
       for(let i=0;i<12;i++){
         let x=side*r(7.03,7.54),z=-r(0,L);
         flax(B,V(x,0,z),r(.45,1.2),true,21);
       }
       continue;
     }
     for(let i=0;i<17;i++){
       let x=side*r(4.86,13.5),z=-r(0,L);
       bush(B,V(x,r(.02,.54),z),r(.8,2.46),6);
     }
     for(let i=0;i<22;i++){
       let p=V(side*r(3.61,5.95),r(.1,.28),-r(0,L));
       fernCrown(B,p,r(.44,1.42),false);
     }
     for(let i=0;i<4;i++){
       const x=side*r(4.46,6.94),z=-r(.05,L),h=r(1.55,4.96),w=r(.12,.23);
       const end=V(x+r(-.5,.5),h,z+r(-.3,.3));
       limb(B.bark,[V(x,-.16,z),V(x,h*.52,z),end],[w*1.4,w,w*1.36],C(bark?0x97866f:0x463021),7,.12);
       for(let j=0;j<9;j++)frond(B.fern,end,j*.7,r(.13,.63),.3,r(.88,1.86),.43,C(0xb2835a),3,.5);
       fernCrown(B,end,r(2.12,3.42),true);
     }
     for(let i=0;i<12;i++)tree(B,side*(i<4?r(4.76,7.41):r(8.1,19.5)), -(i%4+rand())*L*.25, r(.32,.89),i>=4);
   }
   for(const id in B){
     const mesh=B[id].make(materials[id]);
     if(mesh){
       if(farm){
         // Shape the banks and their plants together. Matching end points
         // prevent cracks where the route wraps across a segment boundary.
         let p=mesh.geometry.attributes.position;
         for(let i=0;i<p.count;i++){
           let x=p.getX(i),side=Math.sign(x),z=p.getZ(i),u=(k*L-z)/108*TAU;
           let inset=(1.14+side*sin(u*2)*.87+.27*sin(u*6))*(.8+.13*sin(u*7));
           const shift=T.MathUtils.smoothstep(Math.abs(x),4.16,7.16)*(1-T.MathUtils.smoothstep(Math.abs(x),7.16,7.76));
           if(id==='moss'||id==='reed'||id==='stone'||id==='grass'){
             p.setX(i,x-side*inset*shift);
           }
         }
         mesh.geometry.computeVertexNormals();
       }
       mesh.name=id;group.add(mesh)
     }
   }
   root.add(group);return group;
 }
 const woods=[],fields=[];
 for(let j=0;j<6;j++){woods.push(segment(j,false));fields.push(segment(j,true))}
 // Ribbons of lit mist between the trunks, tapered toward the sunrise. The
 // beams share the world-space depth test with the canopy and the runner.
 const light={value:0},travel={value:0};
 function gleams(){
   const a=[],uv=[],ids=[],index=[];
   for(let i=0;i<13;i++){
     let x=r(-8,7),z=r(-38,0),w=r(.36,1.56),d=r(0,TAU);
     for(let y=0;y<2;y++)for(let j=0;j<2;j++){
       a.push(x+y*2.31+(j-.5)*w*(1+.25*y),-.13+y*6.1,z-y*32);
       ids.push(d);uv.push(j,y);
     }
     let n=i*4;index.push(n,n+1,n+2,n+1,n+2,n+3);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(a,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('branchPhase',new T.Float32BufferAttribute(ids,1));g.setIndex(index);
   const m=new T.ShaderMaterial({
     uniforms:{light,travel,t:clock},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
     vertexShader:`uniform float travel,t;
       attribute float branchPhase;
       varying vec2 coord; varying float gain;
       void main(){
         vec3 q=position;
         float z=mod(q.z+uv.y*32.+travel,38.)-32.;
         q.z=z-uv.y*32.;
         coord=uv;
         gain=smoothstep(-32.,-16.,z)*(1.-smoothstep(-3.,6.,z))*(.78+.22*sin(branchPhase+t*.61));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
       }`,
     fragmentShader:`uniform float light;
       varying vec2 coord;varying float gain;
       void main(){
         float u=coord.x;
         float lit=sin(u*3.14159);
         lit=lit*lit*(.64+.22*sin(u*21.)+.14*sin(u*33.));
         lit*=smoothstep(0.,.08,coord.y)*(1.-smoothstep(.26,1.,coord.y));
         gl_FragColor=vec4(1.,.807,.502,lit*gain*light*.154);
       }`
   });
   m.forceSinglePass=true;
   let o=new T.Mesh(g,m);o.name='Filtered sunlight';o.frustumCulled=false;root.add(o);
   const motes=[];
   for(let i=0;i<330;i++)motes.push(r(-6.5,6.5),r(.11,5.5),r(-30,0));
   let points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(motes,3));
   const pollen=new T.Points(points,new T.ShaderMaterial({
     uniforms:{light,travel,t:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     vertexShader:`uniform float travel,t,light;
       varying float spark;
       void main(){
         vec3 q=position;
         q.z=mod(q.z+travel,30.)-29.;
         q.y+=sin(t*1.03+q.x)*.1;q.x+=cos(t*.63+q.y)*.2;
         vec4 mv=modelViewMatrix*vec4(q,1.);
         spark=smoothstep(-28.,-12.,q.z)*(1.-smoothstep(-5.,0.,q.z))*(.68+.32*sin(t*2.9+q.x));
         gl_Position=projectionMatrix*mv;
         gl_PointSize=clamp(16./max(.1,-mv.z),1.5,5.);
       }`,
     fragmentShader:`uniform float light;varying float spark;
       void main(){
         float lum=1.-smoothstep(.06,.52,length(gl_PointCoord-.5));
         gl_FragColor=vec4(1.,.9,.64,spark*lum*light*.85);
       }`
   }));
   pollen.frustumCulled=false;pollen.name='Motes';root.add(pollen);
   return [o,pollen];
 }
 const sunlit=gleams();
 function update(p){
   clock.value=p.t;

   let d=p.distance,index=Math.floor(d/L);
   travel.value=d%570;
   light.value=T.MathUtils.smoothstep(p.day||0,.58,.96)*(1-(p.farm||0));
   sunlit[0].visible=light.value>.01;
   sunlit[1].visible=sunlit[0].visible&&p.quality!==0;
   for(const g of woods)g.visible=false;
   for(const g of fields)g.visible=false;
   for(let j=index-1;j<=index+3;j++){
     const z=d-j*L;if(z-L>12||z< -53)continue;
     let farm=j>=28 && j<62;
     const g=(farm?fields:woods)[(j%6+6)%6];g.visible=true;g.position.z=z;
     if(farm)KapoCreek.cutBank(g,j*L,L);
   }
 }
 update({distance:0,t:0,farm:0});return {root,update};
};
})();
