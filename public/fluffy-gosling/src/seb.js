/**
 * Seb (Sebastopol). All coordinates in metres of the story world, +Y up,
 * facing -Z. Plumage, curled tail locks, facial features, wings, feet and
 * bill are lofted surfaces batched by joint. No downloaded model or textures.
 */
(() => {
  'use strict';
  const T = THREE, { sin,cos,pow,sqrt,PI,abs,min,max,exp } = Math;
  const tau=2*PI, mix=(a,b,t)=>a+(b-a)*t, sat=x=>min(1,max(0,x));
  const V=(...a)=>new T.Vector3(...a);
  const cream=0xfffcf4, pearl=0xfbf8f0;
  const POLISH=1, EYE=2, FEATHER=3, MOUTH=4, CURL=5;
  const geometries=new Map();
  function attach(parent,name,mat){
    const obj=new T.Mesh(geometries.get(name),mat);
    obj.name=name;
    parent.add(obj);
    return obj;
  }
  const vert=`
    attribute vec3 pigment, surface;
    uniform float spread, bend, jawAngle, flight, clock;
    #ifdef SEB_BODY
      uniform mat4 body,neck;
    #endif
    varying vec3 vNormal, vEye, vPigment, vSurface;
    #ifdef SEB_WING
      attribute vec3 wingClosed, normalClosed;
    #endif
    void main(){
      vec3 p=position,n=normal;
      #ifdef SEB_WING
        p=mix(wingClosed,p,spread);
        n=mix(normalClosed,n,spread);
        // Flexible wrist follows the elbow with a slight delay.
        float h=max(p.x-0.63,0.);
        p.y+=bend*h*h;
        n.x-=2.*bend*h*n.y;
      #endif
      #ifdef SEB_BODY
        // The throat sweeps forward over the sternum during the dive.
        float w=smoothstep(1.045,1.494,p.y)*smoothstep(-.32,.124,-p.z);
        vec3 b=(body*vec4(p,1.)).xyz;
        vec3 a=(neck*vec4(p-vec3(0.,1.024,-.415),1.)).xyz;
        p=mix(b,a,w);
        n=mix(mat3(body)*n,mat3(neck)*n,w);
      #endif
      if(surface.z>5.5){
        float wind=flight*surface.x*surface.x;
        p.z+=wind*(.007+.004*sin(9.*clock+19.*position.x+12.*position.y));
      } else if(surface.z>4.5){
        // Feather roots remain on the shell, with loose tips trailing in the wind.
        float tip=flight*surface.x*surface.x;
        float phase=clock*8.7+10.*position.x-6.*position.z;
        p+=tip*vec3(.021*sin(phase),.022*cos(phase),.031+.016*sin(phase+.6));
      } else if(surface.z>3.5) {
        // Flexible lining joins the two halves of the bill as Seb talks.
        vec2 hinge=vec2(-.047,-.146);
        float a=surface.x*jawAngle;
        p.yz=hinge+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.yz-hinge);
      }
      vec4 world=modelViewMatrix*vec4(p,1.);
      vNormal=normalMatrix*n;
      vEye=-world.xyz;
      vPigment=pigment;
      vSurface=surface;
      gl_Position=projectionMatrix*world;
    }`;
  const frag=`
    uniform float glow,sunset,flight;
    varying vec3 vNormal,vEye,vPigment,vSurface;
    void main(){
      vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
      vec3 e=normalize(vEye);
      vec3 key=normalize(mix(vec3(.72,.81,.23),vec3(.84,.65,-.29),flight));
      float keyLight=dot(n,key), view=max(0.,dot(n,e));
      float edge=1.-min(view,1.);
      float light=.61*smoothstep(-.7,.88,keyLight)+.39*(n.y*.5+.5);
      light*=1.-.079*flight;
      vec3 evening=vec3(1.,.87,.71);
      vec3 warm=mix(vec3(1.,.966,.905),evening,sunset*.75);
      vec3 shadow=mix(vec3(.565,.597,.673),vec3(.613,.45,.54),sunset*.46);
      vec3 color=vPigment*mix(shadow,vec3(1.022,.996,.951),light);
      color*=mix(vec3(1.),warm,light*sunset*.57);
      float fres=pow(edge,2.2);
      float scatter=max(0.,dot(n,vec3(.53,.78,-.23)));
      float rim=fres*scatter;
      float gloss=max(0.,dot(n,normalize(e+key)));
      if((vSurface.z>3.5&&vSurface.z<4.5)||(vSurface.z>1.5&&vSurface.z<2.5)){
        color=vPigment*(.92+.14*light);
      } else if(vSurface.z>.5&&vSurface.z<1.5){
        color+=warm*(.12*pow(gloss,28.)+.08*rim);
        color+=vec3(.17,.053,.02)*edge;
      } else {
        // Velvet rim, warm bounce through thin edges, and a fine herringbone
        // on individual vanes. Fade fine structure before it can alias.
        float detail=0.;
        if(vSurface.z>2.5){
          vec2 uv=vSurface.xy;
          float wave=uv.x*86.-abs(uv.y)*5.;
          detail=.013*sin(wave)*(1.-smoothstep(.45,3.14,fwidth(wave)))
                +.044*exp(-abs(uv.y)*22.)*(1.-uv.x);
        }
        // Silk-white down needs diffuse variation and soft grazing light.
        // Sample hairs in feather coordinates so detail stays on the moving rig.
        if(vSurface.z>5.5){
          vec2 q=vSurface.xy;
          float band=q.x-abs(q.y)*.37+.053*sin(7.*q.y+3.*q.x);
          vec3 phase=band*vec3(37.,91.,183.)+q.y*vec3(5.,8.,18.);
          vec3 filt=1.-smoothstep(vec3(1.),vec3(3.14),fwidth(phase));
          detail=.013*dot(filt,sin(phase))+.023*(1.-abs(q.y));
          if(vSurface.z>6.5){
            // At sub-pixel sizes avoid bright, single-pixel specular flashes.
            detail=.008;
            color=mix(color,vPigment*mix(shadow,warm,.66),.53);
          }
        }
        color+=detail + warm*(.186*rim+.009*pow(gloss,13.));
        color+=mix(vec3(.063,.067,.083),vec3(.088,.068,.044),flight)*fres;
        color+=vec3(.145,.042,.009)*max(0.,-n.y)*.35;
        color+=vec3(1.,.61,.12)*glow*(.018 + .276*fres + .04*light);
      }
      gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`;
  function surfaceMaterial(uniforms,wing,body=false){
    return new T.ShaderMaterial({uniforms,defines:wing?{SEB_WING:1}:body?{SEB_BODY:1}:{},vertexShader:vert,
      fragmentShader:frag,side:T.DoubleSide,toneMapped:false});
  }
  function joint(parent,name,x=0,y=0,z=0){
    const obj=new T.Group(); obj.name=name; parent.add(obj);
    obj.position.set(x,y,z); return obj;
  }
  // A batch has one opaque material. Store albedo in perceptual space and
  // attach two extra vertex streams only to the folding flight feathers.
  class Batch {
    constructor(vane=FEATHER){this.vane=vane; this.p=[]; this.c=[]; this.uv=[]; this.idx=[]; this.closed=[];}
    tube(steps,sides,fn,kind=0){
      const first=this.p.length/3;
      for(let i=0;i<=steps;i++)for(let j=0;j<sides;j++){
        const u=i/steps,a=tau*j/sides,ca=cos(a),sa=sin(a);
        const [pt,color=cream,ao=1,closed]=fn(u,ca,sa,i,j);
        this.p.push(...pt);
        if(closed) this.closed.push(...closed);
        this.c.push((color>>16)/255*ao,((color>>8)&255)/255*ao,(color&255)/255*ao);
        this.uv.push(u,ca,kind);
        if(i){
          const a=first+i*sides+j, b=first+i*sides+(j+1)%sides;
          this.idx.push(a-sides,b-sides,a,a,b-sides,b);
        }
      }
    }
    ellipsoid(p,r,color=cream,ao=1,kind=0,n=12,m=20){
      this.tube(n,m,(u,c,s)=>{
        const y=-cos(u*PI),a=sin(u*PI);
        return [[p[0]+r[0]*a*c,p[1]+r[1]*y,p[2]+r[2]*a*s],color,ao*(.966+y*.034)];
      },kind);
    }
    // A swept feather with a flattened oval cross-section. Parallel
    // transport keeps the cross-section from twisting around the curls.
    lock(points,guide,width,depth,color=cream,shade=1,steps=13,sides=8,tip=.9){
      const path = new T.CatmullRomCurve3(points.map(p=>V(...p)));
      let center,direction=V(...guide),normal,scale;
      this.tube(steps,sides,(u,c,s,i,j)=>{
        if(j===0){
          center=path.getPoint(u);
          const tangent=path.getTangent(u);
          direction.addScaledVector(tangent,-tangent.dot(direction)).normalize();
          normal=V().crossVectors(direction,tangent).normalize();
          scale=pow(max(0,sin(PI*pow(u,.81))),.55)*mix(1.22,.065+tip*.82,u);
        }
        const p=center.clone().addScaledVector(direction,c*width*scale).addScaledVector(normal,s*depth*scale);
        return [p.toArray(),color,shade*(.79+.21*min(1,2.4*u))*(.934+.066*abs(s))];
      },this.vane);
    }
    finish(parent,name,mat){
      let geom=geometries.get(name);
      if(!geom){
        geom=new T.BufferGeometry();
        geom.setIndex(this.idx);
        if(this.closed.length){
          geom.setAttribute('position',new T.Float32BufferAttribute(this.closed,3));
          geom.computeVertexNormals();
          geom.setAttribute('wingClosed',geom.attributes.position);
          geom.setAttribute('normalClosed',geom.attributes.normal);
          geom.deleteAttribute('normal');
        }
        geom.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
        geom.computeVertexNormals();
        geom.setAttribute('pigment',new T.Float32BufferAttribute(this.c,3));
        geom.setAttribute('surface',new T.Float32BufferAttribute(this.uv,3));
        geom.computeBoundingSphere();
        if(this.closed.length)geom.boundingSphere.radius+=.6;
        geometries.set(name,geom);
      }
      return attach(parent,name,mat);
    }
  }
  // Smooth freeform cross-sections: the torso, the neck and both bills use
  // this same cubic profile with hand-set silhouette knots.
  function section(knots,u){
    const t=u*(knots.length-1),i=min(knots.length-2,Math.floor(t)),f=t-i;
    const a=knots[max(i-1,0)],b=knots[i],c=knots[i+1],d=knots[min(i+2,knots.length-1)];
    return b.map((v,j)=>v+.5*f*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))));
  }
  // Each vane follows the bird's cross sections. The same skinning weights
  // carry individual feathers, fine down and the base through the tuck.
  // A fixed seed means all poses and replays share the same coat.
  function dress(b,profile,head){
    let seed=head?411:977;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    const range=(a,c)=>mix(a,c,rnd());
    const count=profile.length-1;
    // Precompute a meridian including derivatives for a smooth surface normal.
    function contour(j){
      const r=section(profile,sat(j/count));
      return head?r:[r[0],(r[2]+r[3])*.5,r[1],(r[3]-r[2])*.5];
    }
    const curve=[];
    for(let i=0;i<=count*32;i++){
      const j=i/32,r=contour(j),a=contour(j-.025),c=contour(j+.025);
      curve.push(r.concat(c.map((v,k)=>v-a[k])));
    }
    function point(j,ang,lift){
      const z=sat(j/count)*count*32,k=Math.min(curve.length-2,Math.floor(z)),f=z-k;
      const a=curve[k],c=curve[k+1];
      const x=sin(ang),y=-cos(ang);
      const h=mix(a[0],c[0],f),center=mix(a[1],c[1],f),w=mix(a[2],c[2],f),d=mix(a[3],c[3],f);
      // The surface normal tilts down along the belly and up across the crown.
      const nx=x*d*a[4],nz=y*w*a[4],ny=-x*x*d*a[6]-y*w*(a[5]+y*a[7]);
      const l=lift/(Math.hypot(nx,ny,nz)||1);
      const cheek=head?.011*x*x*exp(-222*(h+.084)**2):0;
      const socket=head&&y<0?.024*exp(-155*(h-.046)**2-94*(abs(x*w)-.125)**2):0;
      return [(w+cheek)*x+nx*l,h+ny*l,center+d*y+nz*l+socket];
    }
    const rows=head?[7.98,7.48,7,6.55,6.05,5.5,4.94,4.38,3.85,3.23,2.6,2.05,1.55,1]:
      [21,20.31,19.67,19.02,18.4,17.75,17.08,16.37,15.48,14.4,13.49,12.63,11.63,10.67,9.8,9,8.22,7.5,6.84,6.17,5.46,4.78,4.08,3.34,2.53,1.71,1];
    for(let row=0;row<rows.length;row++){
      const r=rows[row],shape=contour(r-.5);
      const neck=!head&&r>14.5;
      const n=Math.ceil((shape[2]+shape[3])*(head?48:neck?40:21))+3;
      for(let i=0;i<n;i++){
        const ang=tau*(i+.5*(row%2)+range(-.25,.25))/n;
        const forward=cos(ang),side=sin(ang),rear=forward<-.1;
        const mask=head?sat((forward-.22)*1.47):0;
        const cheek=head?mask*sat((4.28-r)/1.24):0;
        // Shorter layers on the back of the neck. The curls already cover the rump.
        const root=r+range(-.22,.22);
        const len=(head?1.27:neck?1.64:r>10?2.34:1.91)*range(.78,1.24);
        const span=tau/n*range(.62,.96);
        const drift=side*(head?.28+.48*cheek:neck?.085:.18)+range(-.11,.11);
        const lift=(head?.02-.011*mask+.008*cheek:neck?.023:.053)*range(.64,1.22)*(rear&&r<13&&!head?.75:1);
        const shade=range(.939+.029*mask,1.015)*(neck?.991:1)*(rear&&!head?.982:1);
        const sweep=range(-.09,.09),tip=range(.02,.20);
        const tint=rnd()<.63?cream:0xf7f4ec;
        // Keep the clear area around each eye, bill and cheek.
        const pos=(u,x,dist)=>{
          const a=ang+drift*u+sweep*sin(u*PI)+span*x;
          const j=root-len*u*(1-.51*cheek);
          // Fade into the short facial down around the bill and eye sockets.
          const eye=head?exp(-6.7*(abs(Math.atan2(sin(a),cos(a)))-.57)**2-.61*(j-4.42)**2):0;
          return point(j,a,dist-eye*.027);
        };
        const start=b.p.length/3;
        const nx=4,ny=5;
        for(let j=0;j<=ny;j++)for(let k=0;k<=nx;k++){
          const u=j/ny,x=(2*k/nx)-1,edge=x*x;
          const width=tip+(1-tip)*pow(max(0,sin(PI*pow(u,1.12))),.44);
          const arc=sin(u*PI);
          const h=lift*(-.37+1.13*u+.56*arc-.49*edge*arc+.12*x*u);
          const p=pos(u,x*width,h);
          const ao=shade*mix(.78+.238*sat(u*1.34),.992,.62*mask)*(1-.061*edge*arc);
          b.p.push(...p);
          b.c.push(ao*((tint>>16)/255),ao*(((tint>>8)&255)/255),ao*((tint&255)/255));
          b.uv.push(u,x,6);
          if(k&&j){
            const v=start+j*(nx+1)+k,l=v-nx-1;
            b.idx.push(l-1,l,v,v,v-1,l-1);
          }
        }
        // Short, tapered individual filaments break the contour and follow
        // the direction of the vane. Keep them in this same indexed mesh.
        for(let q=0;q<(head?3:5);q++){
          const rootX=range(-.84,.84),endX=rootX*.48+range(-.27,.27);
          const top=range(.33,.68),end=range(.88,1.18),l=range(.85,1.28);
          const half=range(.022,.067),tone=shade*range(.95,1.055);
          const off=b.p.length/3;
          for(let h=0;h<=2;h++)for(let k=0;k<2;k++){
            const v=h*.5,u=mix(top,end,v);
            const x=mix(rootX,endX,v)+(2*k-1)*half*(1-.97*v);
            const p=pos(u,x,lift*l*(.44+.75*v-.19*v*v));
            b.p.push(...p);
            b.c.push(tone,tone*.99,tone*.96);
            b.uv.push(u,x,7);
          }
          for(let k=off;k<off+4;k+=2)b.idx.push(k,k+1,k+3,k,k+3,k+2);
        }
      }
    }
  }
  function body(parent,mat){
    const name='Seb • down';
    if(geometries.has(name))return attach(parent,name,mat);
    const b=new Batch();
    // A single weighted shell bridges the long neck, tapered back and
    // breast. Fine staggered scallops produce a duvet-like down texture.
    const profile=[
      [.331,0,-.061,-.061],[.342,.119,-.22,.109],[.388,.246,-.369,.267],
      [.467,.369,-.522,.427],[.574,.451,-.607,.558],[.704,.513,-.691,.659],
      [.849,.539,-.742,.759],[.976,.531,-.748,.813],[1.085,.486,-.724,.882],
      [1.17,.436,-.692,.892],[1.237,.364,-.648,.775],[1.28,.321,-.614,.627],
      [1.309,.29,-.594,.439],[1.327,.251,-.579,.213],[1.344,.232,-.571,-.043],
      [1.372,.209,-.565,-.151],[1.439,.188,-.566,-.187],[1.546,.172,-.554,-.212],
      [1.672,.161,-.565,-.245],[1.784,.175,-.593,-.259],[1.877,.195,-.624,-.238],
      [1.959,.152,-.596,-.298]];
    b.tube(80,64,(u,c,s,i,j)=>{
      const [h,x,a,b]=section(profile,u);
      const cols=h>1.372?10:h>1.12?14:16;
      const phi=tau*j/64;
      const y=h*8.122+.137*sin(phi*4+h*8)+.136*cos(6*phi+h);
      const row=sin(PI*y), curl=cos(phi*cols+.27*sin(6*h+phi*5));
      const down=(.087+.47*curl*row)*cos(tau*y-.92*curl*row)+.504*curl*row;
      const show=min(1,sat((h-.381)*6),sat((1.961-h)*5),sat((1.055-s)*3));
      const d=show*down,r=.008*d;
      const xx=x+r,zz=(a+b)*.5+s*((b-a)*.5+r);
      const shoulder=exp(-14*(h-.97)**2)*(1-s*s);
      const shade=.965+.031*sat(h-1)+.033*d-.081*max(0,s)*sat(2*h-1.35)-.096*shoulder;
      return [[c*xx,h,zz],pearl,shade];
    });
    dress(b,profile,false);
    const mesh=b.finish(parent,name,mat);
    // Blur only across the shoulder transition, where the back narrows very
    // quickly into the neck, to prevent a sharp horizontal seam in the down.
    const normals=mesh.geometry.attributes.normal;
    const source=normals.array.slice();
    for(let row=44;row<65;row++)for(let j=0;j<64;j++){
      const i=row*64+j;
      const blend=sat((row-44)/6)*sat((65-row)/6);
      const smooth=V();
      for(let k=-5;k<=5;k++){
        const v=V().fromArray(source,3*(i+k*64));
        smooth.addScaledVector(v,6-abs(k));
      }
      const n=V().fromArray(source,3*i).lerp(smooth.normalize(),blend*.9).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
    }
    return mesh;
  }
  function tail(parent,mat){
    const name='Seb • ringlets';
    if(geometries.has(name))return attach(parent,name,mat);
    const b=new Batch(CURL);
    // The base of the tail fans over the rump. The flanking locks tumble
    // in two different planes so the ringlets read in profile and from behind.
    for(let j=-4;j<=4;j++){
      const x=j*.081,f=j/4,y=1.302-.088*f*f;
      b.lock([[x*.91,y-.07,.154],[x*.97,y+.035,.431],[x,y-.006,.632],
        [x*.81,y-.058,.831],[x*.67,y-.054,.989-.084*f*f]],
        [1,0,0],.075,.059,cream,.98,15,9,.72);
    }
    for(let side of [-1,1]){
      for(let j=0;j<4;j++){
        const x=.133+.106*j,z=.851-.066*j-.012*j*j,y=1.183-.038*j+.022*sin(3*j+side);
        const h=.269+.094*sin(j*4.42+side*.41),curl=.117-.008*j;
        const pts=[[x*.71,y+.045,z-.418],[x*.91,y+.058,z-.174],
          [x+.035,y+.007,z-.036],[x+.063,y-.12,z+.029],
          [x+.006,y-h*.764,z+.065],[x+.026,y-h,z+.117],
          [x+curl,y-h-.014,z+.136],[x+curl+.026,y-h+.051,z+.108],
          [x+curl-.012,y-h+.089,z+.092]];
        b.lock(pts.map(([a,b,c])=>[a*side,b,c]),[1,.18,0],.078,.043,
          j%2?pearl:cream,.994,22,9,.18);
      }
      for(let j=0;j<4;j++){
        const x=.371-.06*j,z=.286+j*.097,y=1.199+.024*sin(j*4+side);
        const pts=[[x*.81,y-.028,z-.26],[x,y+.026,z+.031],
          [x+.023,y-.054,z+.179],[x+.059,y-.123,z+.321],
          [x+.111,y-.089,z+.404],[x+.126,y+.021,z+.435],
          [x+.071,y+.054,z+.394],[x+.047,y+.038,z+.354]];
        b.lock(pts.map(([a,b,c])=>[a*side,b,c]),[0,1,0],.082,.038,cream,.991,18,8,.2);
      }
    }
    for(let j=-2;j<=2;j++){
      const x=.135*j, y=1.319-.076*j*j*.25, z=.866-.063*j*j*.25;
      const f=.094+.029*cos(j*5);
      b.lock([[x*.83,y-.096,z-.663],[x*.96,y+.039,z-.425],
        [x+.016,y+.046,z-.208],[x-.026,y-.009,z-.127],
        [x-.048,y-f,z+.028],[x-.008,y-f+.006,z+.113],
        [x+.064,y-f+.093,z+.108],[x+.047,y-f+.133,z+.055]],
        [1,0,0],.085,.041,pearl,.991,18,8,.16);
    }
    // Long flank curls skim the lower edge of each folded wing.
    for(let side of [-1,1]){
      for(let j=0;j<6;j++){
        const f=j/5,x=.487-.204*f*f,z=-.183+.707*f, y=.814+.123*f+.045*sin(j*4+side);
        const pts=[[x*.86,y+.091,z-.044],[x*1.056,y-.071,z+.068],
          [x*1.07,y-.154,z+.182],[x*1.109,y-.234,z+.127],
          [x*1.125,y-.267,z+.153],[x*1.097,y-.239,z+.218],[x*1.08,y-.216,z+.215]];
        b.lock(pts.map(([a,b,c])=>[a*side,b,c]),[0,0,1],.083,.038,
          j%2?pearl:cream,.982,15,8,.19);
      }
    }
    return b.finish(parent,name,mat);
  }
  function face(parent,mat){
    const b=new Batch(),eyes=[], jaw=joint(parent,'jaw',0,-.047,-.146);
    const profile=[
      [-.262,.004,0,0],[-.237,.006,.127,.135],[-.182,-.014,.226,.222],
      [-.082,-.024,.279,.278],[-.005,-.011,.277,.293],[.124,.017,.246,.269],
      [.22,.018,.191,.203],[.273,.02,.126,.139],[.3,.016,0,0]];
    b.tube(25,34,(u,c,s)=>{
      const [y,z,w,d]=section(profile,u);
      const socket=s<0?exp(-155*(y-.046)**2-94*(abs(c*w)-.125)**2):0;
      const cheeks=max(0,c**2)*exp(-222*(y+.084)**2);
      return [[w*c*(1+.035*cheeks),y,z+s*d+.024*socket],cream,.982+.03*u-.19*socket];
    });
    dress(b,profile,true);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        const y=-.094+i*.049;
        b.lock([[side*.193,y+.046,-.086],[side*.247,y-.023,-.013],
          [side*.265,y-.046,.064],[side*(.238+.012*cos(i*2)),y-.05,.147]],
          [0,1,0],.063,.023,cream,.985,7,6,.25);
      }
      // Slightly raised eyebrows help read the expression in three-quarter view.
      b.lock([[side*.044,.156,-.199],[side*.095,.195,-.174],
        [side*.167,.184,-.136],[side*.213,.135,-.104]],
        [0,1,0],.022,.019,pearl,.934,12,8,.27);
      const eye=joint(parent,'eye',side*.143,.05,-.182);
      eye.rotation.y=-side*.73;
      const e=new Batch();
      e.ellipsoid([0,0,0],[.097,.115,.071],0xf8fcff,1.024,0,16,24);
      // Dark limbal ring, blue iris and catchlights are curved with the eye.
      const irisX=-side*.011,irisY=.006;
      const front=(x,y)=>-.071*sqrt(max(0,1-(x/.097)**2-(y/.115)**2));
      const iris=[
        [0,0x020a16],[.56,0x071428],[.637,0x0c1e35],[.66,0x215481],
        [.764,0x3c96b9],[.9,0x155a83],[.94,0x12446b],[.97,0x051a2d],[1,0x041225]];
      e.tube(iris.length-1,32,(u,c,s,i,j)=>{
        const [f,color]=iris[i], x=irisX+.054*f*c, y=irisY+.066*f*s;
        return [[x,y,front(x,y)-.0035-.007*(1-f*f)],color,1.06-.322*s+.077*sin(13*j)];
      },EYE);
      for(const [x,y,r] of [[.019,.022,.014],[-.023,-.022,.006]]){
        e.ellipsoid([x+irisX,y+irisY,front(x+irisX,y+irisY)-.011],[r,r,r*.42],
          0xffffff,1.24,EYE,7,10);
      }
      e.lock([[-side*.087,.03,-.024],[-side*.059,.085,-.028],
        [side*.016,.108,-.026],[side*.084,.057,-.024],[side*.096,.006,-.012]],
        [0,1,0],.007,.008,0x4b3c30,.92,13,6);
      e.finish(eye,'Seb • eye '+side,mat); eyes.push(eye);
    }
    // Split the crown into distinct wisps, swept back by the wind.
    for(let j=-2;j<=2;j++){
      const f=j/2, x=.11*f,y=.374-.059*f*f,z=.043+.031*sin(j*2);
      b.lock([[x,.236,-.06],[x+.015,y-.056,-.039],
        [x*.95+.031,y-.02,z*.52],[x*1.27-.018,y,z+.117]],
        [1,0,0],.064,.026,cream,1,11,8,.058);
    }
    const upper=[
      [-.148,.047,.098,.053],[-.198,-.013,.165,.053],[-.249,-.052,.142,.098],
      [-.305,-.081,.112,.135],[-.365,-.105,.106,.099],[-.434,-.123,.126,.061],
      [-.487,-.133,.107,.048],[-.515,-.129,.069,.038],[-.525,-.123,0,0]];
    b.tube(25,28,(u,c,s)=>{
      const [z,y,x,h]=section(upper,u);
      const arch=(s>0?s*h:-.014*abs(s));
      const edge=.026*c*c*(1-u);
      return [[c*x,y+arch+edge,z],s>.05?0xfb922d:0xba471a,.858+.248*max(s,0)+.062*u];
    },POLISH);
    for(const side of [-1,1]){
      b.ellipsoid([side*.081,-.027,-.36],[.008,.012,.018],0x763415,.915,POLISH,7,10);
    }
    b.tube(3,24,(u,c,s)=>{
      const f=(1+s)*.5;
      return [[.087*c,-.021-.058*f-.022*u,-.139-.187*f],0x491822,.898];
    },MOUTH);
    b.finish(parent,'Seb • face',mat);
    // Lower mandible, mouth cavity and tongue rotate about the same hinge.
    const m=new Batch();
    const lower=[
      [0,.024,.13,.024],[-.069,.014,.152,.053],[-.121,-.017,.127,.067],
      [-.174,-.051,.107,.051],[-.241,-.078,.104,.043],[-.317,-.085,.112,.04],
      [-.357,-.08,.085,.033],[-.373,-.08,0,0]];
    m.tube(21,24,(u,c,s)=>{
      const [z,y,x,h]=section(lower,u);
      return [[c*x,y+(s<0?h*s:.012*s)+.024*c*c*(1-u),z],
        s>-.15?0x4a1b22:0xf58731,.94+.06*c*c];
    },POLISH);
    m.ellipsoid([0,-.052,-.214],[.069,.024,.079],0xef786e,.98,POLISH);
    m.finish(jaw,'Seb • smile',mat);
    return {eyes,jaw};
  }
  function foot(parent,mat){
    const name='Seb • web';
    if(geometries.has(name))return attach(parent,name,mat);
    const b=new Batch();
    b.tube(16,14,(u,c,s)=>{
      const [y,z,w]=section([[.014,.015,.062],[.059,.005,.073],[.126,-.017,.041],
        [.231,-.016,.036],[.304,.003,.056],[.434,.012,.069],[.565,.031,.097]],u);
      return [[c*w,y,z+s*w],0xf58432,1-.28*u+.041*sin(u*121)];
    },POLISH);
    // Webbing spans three raised toes. A gently scalloped outline keeps
    // the forward foot readable when it is kicked towards the camera.
    b.tube(12,32,(u,c,s)=>{
      const y=.035+.032*(-cos(PI*u)),r=pow(sin(PI*u),.56),f=max(0,-s);
      const toe=.051*pow(abs(cos(c*4.03)),4);
      return [[.188*c*r*(.69-.353*s),y+toe*f*.14,-.103+r*(.194*s-toe*f)],0xff9229,.882+.165*u];
    },POLISH);
    for(let i=-1;i<=1;i++){
      b.tube(12,10,(u,c,s)=>{
        const r=.025*pow(sin(u*PI),.326)*mix(1.34,.6,u);
        return [[i*.153*u+c*r,.034+.026*exp(-19*u)+s*r+.012*u*u,
          mix(.036,-.342+.067*abs(i),u)],0xff932d,1.038-.131*abs(c)];
      },POLISH);
    }
    return b.finish(parent,name,mat);
  }
  function wing(parent,mat){
    const name='Seb • flight feathers';
    if(geometries.has(name))return attach(parent,name,mat);
    const b=new Batch();
    // The same parameterised fan is lofted twice, once along the flank and
    // once in a full span. It can fold without vanishing through the body.
    function surface(u,v,d,closed){
      if(closed){
        const z=-.432+1.184*u+.229*v;
        const y=1.102+.102*sin(PI*u)-.042*u-.423*v;
        const x=.537*sqrt(max(.1,1-.81*(z-.015)**2-1.925*(y-.865)**2))+.014+.946*d;
        return [x-.358,y-1.049,z+.16];
      }
      return [1.975*u-.055,
        .057+.188*sin(u*PI*1.32)-.226*(v-.22)**2+.018*v+d,
        -.245+.33*pow(u,4)+.914*v-.092*sin(PI*u)];
    }
    function vane(a,b0,x,y,w,t,layer,shade,n=12){
      const len=Math.hypot((x-a)*1.6,y-b0),dx=(y-b0)/len,dz=(a-x)*1.6/len;
      b.tube(n,10,(f,c,s)=>{
        const p=pow(max(0,sin(f*PI)),.36);
        const w0=w*c*p*(1.094-.25*f);
        const u=mix(a,x,f)+w0*dx*.5-.038*p*p;
        const v=mix(b0,y,f)+w0*dz-.04*p;
        const depth=layer + (s*t+.012*(1-c*c))*p;
        const ao=shade*(.762+.238*sat(f*1.82))*(1-.153*c*c);
        return [surface(u,v,depth,false),cream,ao,surface(u,v,depth,true)];
      },FEATHER);
    }
    // Long fingers at the wingtip, broad secondaries nearer the body.
    for(let j=0;j<8;j++){
      const f=j/7;
      vane(.515-.156*f,.02+.103*f,1-.35*pow(f,1.65),.164+.863*f,
        .10+.014*f,.036,.035-j*.005,.996-.02*f,15);
    }
    for(let j=0;j<10;j++){
      const f=j/9;
      vane(.38-.42*f,.126,.603-.642*f,1.012-.245*f*f+.017*sin(3*j),
        .124,.041,-.003-j*.002,.977,13);
    }
    // Greater and median coverts with a separate downy leading edge.
    for(let row=0;row<2;row++){
      const count=12-row*2;
      for(let j=0;j<count;j++){
        const f=j/(count-1), u=.763-.127*row;
        vane((.513-.054*row)*(1-f)-.021,-.028,u*(1-f)-.021,
          (.257+.464*sin(pow(f,.674)*2.76))*(1-.336*row)+.025*cos(j*3),
          .134+row*.016,.056-row*.003,.056+.039*row-.0025*j,.989+.018*cos(j*2),11);
      }
    }
    b.tube(18,14,(f,c,s)=>{
      const p=pow(sin(f*PI),.43),u=-.089+f*.699,v=.072+c*.184*p;
      const d=.055+s*.156*p;
      return [surface(u,v,d,false),cream,.99,surface(u,v,d,true)];
    },FEATHER);
    // Small overlapping coverts along the shoulder break the smooth leading
    // edge in both of its poses. Each follows the same wrist as the primary fan.
    for(let j=0;j<13;j++){
      const u=(j+.5)/13, p=pow(sin(u*PI),.43);
      const v=-.089+u*.699;
      vane(v-.043,-.048,v+.087+.023*sin(j*1.6),.276+.036*cos(j*2.3),
        .091,.026,.06+.143*p,.965+.029*cos(j*2.13),8);
    }
    return b.finish(parent,name,mat);
  }
  /**
   * Builds one fully independent rig. Geometry is shared between instances.
   * pose uses seconds and 0..1 action weights, except bank and look (-1..1).
   * Positive look turns towards world +X when the root has no rotation.
   */
  window.createSeb=function createSeb(){
    const root=new T.Group(); root.name='Seb';
    const uniforms={glow:{value:0},sunset:{value:0},jawAngle:{value:0},flight:{value:0},clock:{value:0}};
    const feather=surfaceMaterial(uniforms,false);
    const chest=joint(root,'chest');
    const belly=joint(chest,'belly');
    const throat=joint(chest,'neck',0,1.024,-.415);
    const head=joint(throat,'head',0,.934,-.041);
    const legs=[],wings=[];
    const skin=surfaceMaterial({...uniforms,body:{value:belly.matrix},neck:{value:throat.matrix}},false,true);
    body(chest,skin);
    const curls=tail(belly,feather);

    const {eyes,jaw}=face(head,feather);
    for(const side of [-1,1]){
      const ankle=joint(root,'hip',side*.206,.417,.071);
      const web=foot(ankle,feather);
      web.scale.set(1.13,1,1.104); web.position.y=-.417; web.rotation.y=-side*.184;
      legs.push({hip:ankle,web});
      const jointW=joint(chest,'shoulder',side*.358,1.049,-.16);
      jointW.scale.x=side;
      const sleeve={...uniforms,spread:{value:0},bend:{value:0}};
      wing(jointW,surfaceMaterial(sleeve,true));
      wings.push({jointW,sleeve,side});
    }
    // All motion is sampled from game time. Pause, replay and slow motion
    // therefore keep the feathers, gait and blink synchronised with physics.
    function pose({time:t=0,hideFeet=false,tuck=0,puff=0,glow=0,bank=0,walk=0,fall=0,
      parachute=0,glide=0,look,sunset=0,talk=0}={}){
      const rhythm=t*10.5,run=sin(rhythm),step=walk*run;
      const stretch=max(glide,puff,fall,parachute);
      const relax=1-stretch;
      const open=sat(stretch*(1-tuck)+.066*walk);
      const breath=sin(2.75*t+.63);
      const tip=sin(3.7*t-.2),amp=sin(3.7*t+.43);
      const turn=look??(.24*relax*sin(t*1.57)+.32*bank);
      uniforms.glow.value=sat(.52*glow+.68*puff+parachute);
      uniforms.sunset.value=sat(sunset);
      uniforms.flight.value=sat(stretch);
      uniforms.clock.value=t;
      chest.position.set(.061*step,.011*breath+.059*run*step-.277*tuck+.053*stretch-.033*puff,0);
      chest.rotation.set(-.063*glide+.16*puff-.071*tuck,.115*step-.05*bank,-.073*step-.083*bank);
      belly.scale.set(1+.162*parachute+.063*tuck+.056*puff,1-.147*tuck+.009*breath+.093*parachute,1+.074*tuck);
      curls.rotation.x=.028*tip*stretch-.05*puff;
      curls.position.y=.025*tip*stretch;
      throat.rotation.x=-.037+.022*breath-.915*tuck-.172*glide+.174*puff;
      throat.scale.y=1-.254*tuck;
      throat.position.y=1.024-.124*tuck;
      throat.position.x=.061*tuck;
      belly.updateMatrix(); throat.updateMatrix();
      head.rotation.set(.065*breath-.056+1.06*tuck+.235*glide-.05*puff+.071*fall,
        -turn*1.055,.096*sin(2.1*t)+.116*bank-.068*step);
      jaw.rotation.x=-.018-.163*glide*(1-tuck)-.185*puff-.456*fall-(.222+.198*sin(21*t))*talk-.011*breath;
      const blink=sat(1-abs((t+.62)%3.567-2.48)*12);
      uniforms.jawAngle.value=jaw.rotation.x;
      eyes.forEach(e=>e.scale.y=(1-.962*blink)*(1-.21*tuck+.073*fall));
      wings.forEach(({jointW,sleeve,side},i)=>{
        sleeve.spread.value=open;
        sleeve.bend.value=open*(-.076+.078*tip+.162*puff+.189*parachute+.239*fall*cos(16*t));
        jointW.rotation.z=side*open*(.046+.083*amp+.568*puff+.741*parachute+.52*fall*sin(16*t)+.086*side*bank);
        jointW.rotation.y=-side*open*(.055+side*bank*.106+.092*puff);
        jointW.rotation.x=glide*.052-.094*puff;
        jointW.position.set(side*(.358-.025*(1-open)),1.049-.162*tuck,-.16);
        const {hip,web}=legs[i], kick=sin(t*5.43+side*.72);
        hip.visible=!hideFeet;
        hip.rotation.x=step*side*.539-.151*tuck + stretch*(1-tuck)*(-.561+.622*side+.199*kick)
          + .681*side*puff+.553*fall*sin(14*t)*side;
        hip.rotation.z=side*(.026+stretch*.532*(1-.75*tuck)+.147*puff+.052*kick*stretch);
        hip.position.y=.417-.017*tuck+.073*walk*max(0,side*cos(rhythm))-.054*glide;
        web.rotation.x=-.42*walk*side*run;
      });
    }
    pose();
    return {root,pose};
  };
})();
