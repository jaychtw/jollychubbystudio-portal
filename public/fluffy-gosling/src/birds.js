/* Supporting cast. Dimensions are in game units. Each moving part is batched
   at construction, with a single indexed mesh for all its feather layers. */
(() => {
  'use strict';
  const T = THREE, V = T.Vector3, { cos, sin, PI, max, min, abs } = Math;
  const color = c => new T.Color(c);
  const group = (parent, x=0, y=0, z=0) => {
    const node = new T.Group();
    node.position.set(x,y,z);
    if (parent) parent.add(node);
    return node;
  };
  function blend(a,b,t) { return color(a).lerp(color(b),t); }
  const up = [0,1,0], front = [0,0,-1];

  // Cross sections [x,y,z, radius across, radius deep]. A feather or bill
  // may curve over its length, change section, and shift colour toward the tip.
  class Plumage {
    constructor() {
      this.pos = []; this.rgb = []; this.idx = [];
    }
    tube(path, tint, axis=up, steps=2, sides=10, vertical=false) {
      const start = this.pos.length / 3, n = (path.length-1)*steps;
      const normal = new V(...axis), p = new V(), a = new V(), b = new V();
      const center = new V(), tangent = new V(), sample = [0,0,0,0,0];
      const from = color(Array.isArray(tint) ? tint[0] : tint);
      const to = color(Array.isArray(tint) ? tint[1] : tint), shade = new T.Color();
      for (let i=0;i<=n;i++) {
        const j = min(Math.floor(i/steps),path.length-2);
        const v = i/steps-j;
        const A = path[max(0,j-1)], B = path[j], C = path[j+1], D = path[min(path.length-1,j+2)];
        for (let k=0;k<5;k++) {
          const h = (C[k]-A[k])*.5, f = (D[k]-B[k])*.5, d = C[k]-B[k];
          sample[k] = B[k]+v*(h+v*(3*d-2*h-f+v*(h+f-2*d)));
          if (k<3) tangent.setComponent(k,h+v*(2*(3*d-2*h-f)+v*3*(h+f-2*d)));
        }
        center.set(sample[0],sample[1],sample[2]);
        if (vertical) tangent.set(0,1,0);
        a.crossVectors(normal,tangent).normalize();
        b.crossVectors(tangent,a).normalize();
        a.multiplyScalar(max(.0001,sample[3]));
        b.multiplyScalar(max(.0001,sample[4]));
        shade.lerpColors(from,to,i/n);
        for (let k=0;k<sides;k++) {
          const angle = k*PI*2/sides, x=cos(angle), y=sin(angle);
          p.copy(center).addScaledVector(a,x).addScaledVector(b,y);
          this.pos.push(p.x,p.y,p.z);
          const vane = sides===8;
          const light = vane
            ? (.72+.32*i/n)*(1.13-.55*x*x+.1*y)
            : (1-.12*x*x+.072*y);
          this.rgb.push(shade.r*light,shade.g*light,shade.b*light);
          if (i<n) {
            const m = start+i*sides+k, o = start+i*sides+(k+1)%sides;
            this.idx.push(m,o,m+sides, o,o+sides,m+sides);
          }
        }
      }
    }
    oval(x,y,z,w,h,d,tint,segments=14) {
      const path=[], count=max(5,Math.round(segments*.58));
      for (let i=0;i<=count;i++) {
        const t=i/count*PI;
        path.push([x,y-h*cos(t),z,w*sin(t),d*sin(t)]);
      }
      this.tube(path,tint,front,1,segments);
    }
    // Asymmetric vane with a soft camber and rounded rachis.
    feather(start,end,width,tint,lift=0,axis=up,thickness=.23) {
      const mid = (t,scale) => [
        start[0]+(end[0]-start[0])*t + axis[0]*lift,
        start[1]+(end[1]-start[1])*t + axis[1]*lift,
        start[2]+(end[2]-start[2])*t + axis[2]*lift,
        scale*width,scale*width*thickness];
      this.tube([[...start,0,0],mid(.29,.9),mid(.64,1),mid(.91,.69),[...end,0,0]],tint,axis,2,8);
    }
    geometry() {
      const geo = new T.BufferGeometry();
      geo.setIndex(this.idx);
      geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
      geo.computeVertexNormals();
      return geo;
    }
    finish(node, roughness=.76) {
      const mesh = new T.Mesh(this.geometry(), new T.MeshStandardMaterial({
        vertexColors:true,roughness
      }));
      mesh.castShadow = true;
      node.add(mesh);
    }
  }

  // Back, primary tips, coverts, coverts' edges, body, throat, cheeks, brow.
  const plumage = {
    chough: [0x182340,0x101328,0x233356,0x4b5c7a,0x191b30,0x252944,0x202c4b,0x11152a],
    vulture:[0x4c3227,0x241b20,0x604638,0xbb8253,0xa24515,0xfa9b3a,0xffdb96,0x32201b],
    eagle:  [0x4b3227,0x20191d,0x704226,0xd6a45b,0x4d2a19,0x904622,0xcf863c,0x6d3b1b],
    duck:   [0x45332c,0x232132,0x8b7863,0xe1ceb0,0xb7aca2,0x924433,0x108864,0x065443],
    goose:  [0x635148,0x342d30,0x746659,0xd7baa1,0xdfd3c2,0xb39f8b,0xc2ae98,0x7d624c]
  };

  function soaringWing(kind,wing) {
    const [back,tips,cover,edge] = plumage[kind];
    const chough=kind==='chough', eagle=kind==='eagle';
    const arm = new Plumage(), hand = new Plumage();
    const wrist = group(wing,1.065,.045,-.058);
    arm.tube([[-.11,0,0,0,0],[.16,0,.07,.31,.126],[.65,.057,.053,.3,.104],
      [1,.056,-.023,.255,.078],[1.29,.05,-.01,0,0]],[back,cover],up,4,14);
    // Secondary remiges. A broad, slightly swept trailing edge.
    for (let i=0;i<11;i++) {
      const t=i/10, x=.047+.94*t;
      const z=(chough ? .56:eagle ? .82:.75)+.128*sin(t*PI)-t*.14;
      const shade = blend(back,cover,.19+.17*cos(i*4));
      arm.feather([x,0,-.11],[x+.18+.17*t,-.057+.06*t,z],.105,[shade,tips],.043);
    }
    for (let side of [-1,1]) {
      for (let i=0;i<11;i++) {
        const t=i/10, x=.035+t*.94;
        arm.feather([x,.034+side*.055,-.112],[x+.188+.115*t,.018+side*.036,
          .481-.13*t+.066*sin(PI*t)],.094,[back,blend(cover,edge,.31+.13*sin(i*3))],side*.037);
      }
      for (let i=0;i<9;i++) {
        const t=i/8, x=.045+t*.955;
        arm.feather([x,.026+side*.05,-.21],[x+.184,.05+side*.076,.285-.141*t],.115,
          [cover,blend(back,edge,.36+.12*sin(i*4))],side*.044);
      }
    }
    // Leading edge, then nine separate, splayed primary fingers.
    hand.tube([[-.16,0,0,0,0],[.08,.008,.025,.228,.075],[.43,.035,.015,.19,.052],
      [.78,.084,-.06,0,0]],[cover,back],up,3);
    const shape = chough ?
      [[1.16,.14,.118],[1.28,.138,.25],[1.235,.11,.393],[1.139,.08,.519],[.99,.038,.605],[.83,.013,.637],[.687,0,.661],[.54,-.013,.668],[.412,-.026,.64]] :
      [[1.029,.24,-.322],[1.195,.22,-.123],[1.29,.178,.088],[1.27,.116,.296],[1.197,.073,.491],[1.046,.032,.637],[.858,.007,.731],[.65,-.008,.771],[.48,-.022,.768]];
    shape.forEach(([x,y,z],i)=>{
      const t=i/8, end=z*(eagle ? 1.12:1);
      const base=[.265-t*.28,.025-.024*t,-.129+t*.203];
      const width=.072+.05*t;
      const mid=[base[0]+(x-base[0])*.49,.017+y*.21,base[2]+(end-base[2])*.46];
      hand.tube([[...base,0,0],[...mid,width,.027],[x*.81,y*.56,end*.83-.007,width*.82,.019],
        [x*.949,y*.876,end*.953,width*.482,.011],[x,y,end,0,0]],[blend(cover,back,.15+.22*sin(i)),tips],up,2,8);
      for (const side of [-1,1]) {
        hand.feather([base[0]-.096,side*.027,base[2]], [mid[0]+.04,mid[1]+side*.034,mid[2]+.045],.094,
          [back,blend(edge,cover,.64+.18*sin(i*2.17))],side*.031);
      }
    });
    arm.finish(wing); hand.finish(wrist);
    return wrist;
  }

  function foldedWing(kind,wing) {
    const [back,tips,cover,edge] = plumage[kind], duck=kind==='duck';
    const feathers=new Plumage(), out=[1,0,0];
    feathers.tube([[-.06,0,-.149,0,0],[.03,.017,.02,.215,.098],
      [.057,-.006,.31,.284,.143],[.011,.037,.64,.206,.122],
      [-.136,.118,1.025,0,0]],[cover,back],out,4,14);
    for(let i=0;i<6;i++) {
      const t=i/5;
      feathers.feather([.1,-.13+.31*t,.22],[-.157+t*.033,.046+.177*t,1.098+.137*t],.091,
        [cover,tips],.057,out,.26);
    }
    for(let i=0;i<9;i++) {
      const t=i/8, x=.122+.077*sin(PI*t), z=.283+.488*t, h=-.224+.137*t;
      const base=[x,.096,z-.226], end=[x-.041,h,z+.132];
      // Each speculum feather carries both white borders on its own vane.
      const begin=feathers.rgb.length;
      feathers.feather(base,end,.102,[cover,edge],.055,out,.342);
      if(duck && i>=3) {
        for(let k=0;k<9;k++) {
          const col=color(k===8||k===7||k===3 ? 0xfff5dd:k<3 ? cover:k===4 ? 0x202959:0x3453a2);
          for(let v=0;v<8;v++){
            const j=begin+3*(8*k+v), lum=.91-.38*cos(v*PI/4)**2;
            feathers.rgb[j]=col.r*lum; feathers.rgb[j+1]=col.g*lum; feathers.rgb[j+2]=col.b*lum;
          }
        }
      }
    }
    for(let row=0;row<2;row++) for(let i=0;i<8;i++) {
      const t=i/7, x=.098+.098*sin(PI*t), z=.026+t*.606;
      const y=-.091+.153*row-.033*sin(PI*t)+.101*t;
      feathers.feather([x-.047,.178+.012*row,z-.068],[x-.004,y,z+.226-.095*row],.079,[back,blend(cover,edge,.61+.14*cos(4*i))],.065,out,.32);
    }
    feathers.finish(wing);
  }

  function flippers(part,duck) {
    const leg = duck ? 0xf27a22:0xe18b65;
    for(const side of [-1,1]) {
      const x=side*.162;
      part.tube([[x,.032,-.056,0,0],[x,.088,-.019,.059,.064],[x,.217,.045,.037,.032],
        [x,.387,.018,.058,.051],[x,.547,.018,0,0]],[leg,0xae4222],front,3);
      part.tube([[x,.091,.074,0,0],[x,.076,-.035,.066,.042],
        [x+side*.053,.038,-.251,.166,.032],[x+side*.06,.032,-.328,.108,.021],
        [x+side*.061,.033,-.366,0,0]],[leg,0xdd5817],up,3,14);
      for(let i=-1;i<=1;i++) {
        const end =x+side*.069+.164*i, z=-.441+.076*abs(i);
        part.tube([[x,.095,0,0,0],[x,.08,-.069,.033,.039],
          [end-.018*i,.038,z+.058,.024,.029],[end,.033,z,0,0]],[leg,0xff9a38],up,3);
      }
    }
  }

  function bodyPlumes(kind,body,tail) {
    const [back,tips,cover,edge,breast,neck,cheek] = plumage[kind];
    const duck=kind==='duck', goose=kind==='goose', chough=kind==='chough';
    const torso = new Plumage(), fan = new Plumage();
    if (duck||goose) {
      // One continuous cross-section from keel to neck. Near the tail the
      // rings lengthen aft while the head end rises into an upright neck.
      const profile = [
        [-.46,0,.02,0],[-.397,-.403,.407,.238],[-.274,-.615,.565,.383],
        [-.126,-.717,.771,.448],[0,-.752,.89,.464],[.084,-.757,.984,.451],
        [.14,-.741,.996,.42],[.197,-.722,.855,.397],[.255,-.693,.653,.36],
        [.297,-.672,.434,.318],[.342,-.649,.179,.275],[.389,-.632,-.034,.243],
        [.442,-.619,-.17,.212],[.515,-.612,-.223,.192],[.588,-.61,-.24,.181],
        [.703,-.607,-.251,.179],[.802,-.609,-.255,.178],
        ...(duck?[[.995,-.459,-.458,0]]:[[1.021,-.617,-.271,.172],
          [1.207,-.632,-.28,.176],[1.372,-.644,-.288,.178],[1.498,-.472,-.47,0]])
      ];
      torso.tube(profile.map(([y,f,b,w])=>[0,y,(f+b)*.5,w,(b-f)*.5]),
        breast,front,5,52,true);
      const shade=new T.Color(), undercoat=color(breast), bibTint=color(neck), mantle=color(back);
      for(let i=0;i<torso.pos.length;i+=3) {
        const x=torso.pos[i],y=torso.pos[i+1],z=torso.pos[i+2];
        const clamp=v=>max(0,min(1,v));
        const bib=duck ? clamp((y*.25-z-.329)*17) : clamp(y+.256);
        shade.copy(undercoat).lerp(bibTint,bib);
        const dark=clamp(.23+.38*y+.625*z);
        shade.lerp(mantle,dark);
        const stripe=cos(17*Math.atan2(x,.354-z)-y*6.75);
        const band=cos(67*y-1.36*stripe+.95*cos(x*10.4));
        const mottling=1+.073*stripe+.021*band-.182*max(0,band)**7;
        const occlusion=1-.33*clamp(1.13-((z-.183)*1.5)**2-((y-.04)*2.86)**2)*clamp(abs(x)*4);
        shade.multiplyScalar(mottling*occlusion*(1-.21*clamp((y-(duck ? .411:1.077))*5)));
        torso.rgb[i]=shade.r; torso.rgb[i+1]=shade.g; torso.rgb[i+2]=shade.b;
      }
      if(duck) {
        torso.tube([[0,.472,-.416,0,0],[0,.515,-.416,.2,.207],[0,.554,-.42,.2,.198],
          [0,.6,-.42,.186,.189],[0,.615,-.42,0,0]],0xfffaeb,front,2,20);
        torso.tube([[0,.581,-.42,.179,.18],[0,.643,-.42,.19,.195],[0,.846,-.462,.219,.216],
          [0,.931,-.465,0,0]],[0x075343,cheek],front,3,20);
        for(let s of [-1,1]) {
          fan.tube([[s*.064,.069,-.13,0,0],[s*.066,.123,.176,.042,.061],
            [s*.066,.241,.283,.038,.049],[s*.066,.31,.209,.03,.028],[s*.066,.299,.164,0,0]],[tips,0x26304b],[1,0,0],3);
        }
      }
      for(let i=-4;i<=4;i++) fan.feather([0,0,-.18],[.054*i,.135-.014*abs(i),.471-.046*abs(i)],
        .08,[duck ? tips:back,duck ? 0x31405a:0xffeee0],.023);
    } else {
      torso.tube([[0,.051,-.677,0,0],[0,.048,-.423,.244,.259],[0,-.014,-.138,.33,.315],
        [0,-.03,.22,.287,.252],[0,.004,.511,.177,.154],[0,.009,.774,0,0]],[neck,breast],up,4,20);
      torso.tube([[0,.076,-.52,0,0],[0,.109,-.309,.245,.181],
        [0,.093,.026,.307,.195],[0,.09,.303,.234,.153],[0,.035,.724,0,0]],
        [back,cover],up,4,16);
      for(let i=-4;i<=4;i++) {
        const a=i*.236;
        torso.feather([.188*sin(a),.061-.155*cos(a),-.515],
          [.286*sin(a),.025-.299*cos(a),-.137],.067,
          [blend(neck,breast,.45),neck],.041,[sin(a),-cos(a),0],.27);
        torso.feather([.187*sin(a),.074+.173*cos(a),-.351],
          [.297*sin(a),.08+.193*cos(a),.198],.076,
          [back,blend(cover,edge,.365)],.051,[sin(a),cos(a),0],.259);
      }
      for (const s of [-1,1]) {
        for(let i=0;i<7;i++) {
          const t=i/6;
          torso.feather([s*.112,.09-t*.194,-.397],[s*(.305-.058*t*t),.132-.305*t,.116+t*.043],
            .079,[back,blend(neck,edge,t)],.078,[s,0,0],.36);
        }
        const foot = chough ? 0xf1461d:kind==='eagle' ? 0xc38730:0x645246;
        torso.feather([s*.112,-.109,.167],[s*.118,-.108,chough ? .861:.724],.056,[breast,foot],-.036,up,.79);
        for(let k=-1;k<=1;k++) torso.feather([s*.115,-.116,.54],[s*.115+k*.033,-.09,chough ? .938:.795],
          .016,[foot,tips],-.016,up,.95);
      }
      const fork=kind==='vulture' ? .131:chough ? .039:.048;
      for(let i=-5;i<=5;i++) {
        const len=kind==='vulture' ? 1.22:chough ? .993:.863;
        fan.feather([.02*i,0,-.127],[.071*i,-.033-.003*i*i,len-fork*abs(i)],
          .10,[back,tips],.026);
        fan.feather([.018*i,.018,-.131],[.056*i,-.004-.002*i*i,.45-fork*.41*abs(i)],
          .09,[cover,blend(back,edge,.26)],.044);
      }
    }
    torso.finish(body,chough ? .45:.76); fan.finish(tail);
  }

  function face(kind,head) {
    const [back,tips,cover,edge,breast,neck,cheek,brow]=plumage[kind];
    const duck=kind==='duck', goose=kind==='goose', chough=kind==='chough';
    const eagle=kind==='eagle', vulture=kind==='vulture', raptor=eagle||vulture;
    const skin=new Plumage(), upper=new Plumage(), lower=new Plumage(), eyes=[], brows=[];
    const jaw=group(head,0,-.093,-.195);
    const bill=duck ? 0xffb721:goose ? 0xf49455:chough ? 0xffc300:eagle ? 0xffbf31:0x9e8d7e;
    const horn=raptor ? 0x130f15:duck ? 0xffc423:goose ? 0xffb784:0xffde32;
    const lip=raptor ? 0x291b1e:0x76301a;

    skin.tube([[0,-.289,.024,0,0],[0,-.197,.016,.231,.245],
      [0,-.073,.005,.301,.30],[0,.095,.009,.287,.283],
      [0,.247,.057,.196,.206],[0,.293,.072,0,0]],
      [duck ? 0x033432:raptor ? neck:chough ? 0x0f1328:0x957a69,duck ? 0x0c9570:goose ? 0xded1c5:vulture ? 0xffe9b3:eagle ? 0xf3b956:0x364464],front,4,24);
    for (let s of [-1,1]) {
      for(let i=0;i<5;i++) {
        const a=i/4;
        skin.feather([s*.202,-.117+.221*a,-.081],[s*(.172-.031*a),
          -.163+.272*a, (raptor ? .284:.2)+.048*sin(i*.76)],.055,
          [blend(cheek,neck,duck||chough ? .05:.19),blend(cheek,brow,.088)],.069,[s,0,0],.32);
      }
      if (raptor) {
        // A dark band behind the vulture's eye extends all the way to the bill.
        skin.tube([[s*.046,.035,-.261,0,0],[s*.164,.064,-.192,.106,.053],
          [s*.249,.061,-.123,.106,.056],[s*.28,.042,.018,.057,.03],
          [s*.249,.038,.134,.029,.034],[s*.199,.038,.274,0,0]],
          vulture ? 0x261d20:0x8e4a21,[s,0,0],3,12);
      }
      if (vulture) for(let j=0;j<4;j++) skin.feather([s*(.042+j*.025),-.061,-.277],
        [s*(.019+.028*j),-.353+.035*j,-.242+j*.023],.043,[0x332420,0x1c1215],.006,front,.54);
    }
    for(let i=-2;i<=2;i++){
      const length=duck ? .256:chough ? .293:raptor ? .414:.269;
      const height=duck ? .353:chough ? .364:raptor ? .223:.204;
      skin.tube([[i*.045,.181,-.062,0,0],[i*.054,.247,.064,.06,.047],
        [i*.059,height-.024-.033*abs(i),length*.784,.039,.026],
        [i*.06-.031,height-.049*abs(i),length-.012*abs(i),0,0]],
        [cheek,blend(cheek,brow,.1)],up,3,8);
    }
    if(raptor) {
      upper.tube([[0,-.006,-.123,0,0],[0,-.014,-.229,.109,.099],
        [0,-.021,-.322,.111,.097],[0,-.045,-.394,.086,.069],
        [0,-.084,-.434,.061,.054],[0,-.164,-.443,.024,.027],[0,-.203,-.419,0,0]],
        [bill,horn],[1,0,0],4,18);
      upper.tube([[0,-.018,-.172,0,0],[0,-.017,-.274,.122,.108],
        [0,-.027,-.329,.112,.085],[0,-.045,-.361,0,0]],[bill,vulture ? 0xbfb6aa:0xffc347],up,3,16);
      lower.tube([[0,.02,.063,0,0],[0,-.018,-.027,.113,.05],
        [0,-.038,-.154,.069,.04],[0,-.043,-.217,0,0]],[bill,horn],up,4,16);
      lower.oval(0,.003,-.095,.086,.015,.116,lip);
      for(let side of [-1,1]) upper.oval(side*.093,.019,-.319,.018,.012,.021,tips,10);
    } else {
      const width=duck ? .178:goose ? .146:.101, length=duck ? .37:goose ? .335:.33;
      upper.tube([[0,-.021,-.127,0,0],[0,-.038,-.235,width,.103],
        [0,-.055,-.326,width*.885,.068],[0,-.073,-.44,width*(duck ? .92:goose ? .67:.41),.042],
        [0,-.068,-.19-length,width*(duck ? .731:.269),.029],[0,-.082,-.226-length,0,0]],[bill,horn],up,4,18);
      upper.oval(0,-.101,-.319,width*.802,.016,length*.485,lip);
      lower.tube([[0,.004,.084,0,0],[0,-.021,-.048,width*.943,.058],
        [0,-.045,-.149,width*.806,.038],[0,-.046,-length*.782,width*(duck ? .86:.438),.032],
        [0,-.023,-length,0,0]],[0xdf6619,bill],up,4,16);
      lower.oval(0,-.014,-.141,width*.817,.021,length*.487,lip);
      lower.oval(0,.001,-.171,width*.58,.017,length*.299,0xfa8669);
      for(let side of [-1,1]) upper.oval(side*width*.585,-.004,-.34,.012,.01,.022,
        duck ? 0x9b6018:0xa04b23,10);
    }
    skin.finish(head,chough ? .39:duck ? .5:.71);
    upper.finish(head,.38); lower.finish(jaw,.43);
    for(const s of [-1,1]) {
      const x=raptor ? .179:.157, z=raptor?-.22:-.212;
      const socket=group(head,x*s,.08,z);
      socket.rotation.y=-s*(raptor ? .804:.655);
      const eye=group(socket), eyebrow=group(socket,0,.104,.013);
      const lens=new Plumage(), ridge=new Plumage(), iris=raptor ? .065:.059;
      lens.oval(0,0,0,.098,.117,.048,vulture ? 0xc73415:brow,18);
      lens.oval(0,-.004,-.008,.091,.107,.058,vulture ? 0xffcc68:0xfff7e3,20);
      lens.oval(-s*.012,-.014,-.046,iris*1.06,.081,.033,0x24191c,18);
      lens.oval(-s*.012,-.017,-.053,iris,.073,.029,
        [raptor ? 0xfaa329:chough ? 0x6b9eb2:0xae6531,0x27171c],18);
      lens.oval(-s*.015,-.009,-.065,.046,.058,.021,0x100e18,18);
      lens.oval(-s*.016-.015,.021,-.083,.019,.021,.009,0xffffff,12);
      lens.oval(-s*.012+.016,-.039,-.083,.008,.008,.005,0xffefc9,8);
      ridge.tube([[-s*.109,-.008,0,0,0],[-s*.072,.013,-.041,.031,.034],
        [s*.014,.025,-.046,.034,.031],[s*.092,.016,.003,.021,.021],
        [s*.147,-.001,.052,0,0]],[brow,blend(brow,cheek,.496)],front,3);
      lens.finish(eye,.245); ridge.finish(eyebrow);
      eyes.push(eye); brows.push(eyebrow);
    }
    return {jaw,eyes,brows};
  }

  window.createBird = function(kind) {
    const feet=kind==='duck'||kind==='goose', duck=kind==='duck', ch=kind==='chough';
    const root=group(), body=group(root), base=feet ? (duck ? .805:.872):0;
    const head=group(body,0,feet ? (duck ? .888:1.331):.122,feet?-.479:-.55);
    head.scale.setScalar(feet ? (duck ? 1.148:1.067):ch ? .963:.844);
    const tail=group(body,0,feet ? .073:0,feet ? .681:.39), arms=[], wrists=[];
    if(feet) {
      const legs=new Plumage(); flippers(legs,duck); legs.finish(root);
    }
    bodyPlumes(kind,body,tail);
    const {jaw,eyes,brows}=face(kind,head);
    for(let s of [-1,1]) {
      const mirror=group(body,s*(feet ? .339:.17),feet ? .038:.088,feet?-.263:-.143);
      mirror.scale.x=s;
      const wing=group(mirror);
      if(feet) foldedWing(kind,wing); else wrists.push(soaringWing(kind,wing));
      arms.push(wing);
    }
    function pose({time:t=0,bank=0,talk=0,flap=0,point=0}={}) {
      const phase=t*(ch ? 13.5:kind==='eagle' ? 5.62:4.69);
      const beat=sin(phase), voice=talk*(.56+.31*sin(t*24)+.13*sin(t*36));
      const gesture=abs(point), breath=sin(t*3.5);
      const blink=max(0,1-abs(((t+kind.length*.32)%4.13)-3.28)*11);
      body.position.y=base+(feet ? .008*breath:.023*breath-.044*beat*flap);
      body.rotation.z=feet ? .019*breath:.58*bank+.028*sin(t*2.85);
      body.rotation.x=feet ? .014*breath:.037*beat*flap;
      head.rotation.x=.057*breath+.116*voice+.066*gesture;
      head.rotation.z=feet?-.073*gesture+.06*sin(t*1.9):-.275*bank+.062*sin(t*2);
      head.rotation.y=.116*sin(t*1.64)+(feet?-.33*point:-.2*bank);
      jaw.rotation.x=-(feet ? .075:.015)-voice*(feet ? .72:.52);
      tail.rotation.x=.047*sin(t*4)+.09*flap*beat;
      tail.rotation.y=-.18*bank+.041*sin(t*6);
      for(let i=0;i<2;i++) {
        const s=i*2-1;
        eyes[i].scale.y=1-.962*blink;
        brows[i].rotation.z=s*((kind==='eagle' ? .336:duck ? .16:.097)-.21*talk);
        brows[i].position.y=.107+voice*.035-.024*blink;
        if(feet) {
          const p=max(0,s*point);
          arms[i].rotation.order='YXZ';
          arms[i].rotation.set(-.106*p-.014*breath,2.184*p+.013+.018*breath,-.035-.149*p);
          arms[i].scale.z=1+.184*p;
        } else {
          arms[i].rotation.z=.066+.049*breath+.669*flap*beat-.123*s*bank;
          arms[i].rotation.x=.052*sin(phase-1)*flap;
          wrists[i].rotation.z=.047+.053*sin(3*t-1)+flap*.538*sin(phase-1.54);
          wrists[i].rotation.y=-.199*flap*(1+cos(phase));
        }
      }
    }
    root.name=kind; pose();
    return {root,pose};
  };

  // All 11 migrating greylags share a body draw and a mirrored pair of wings.
  window.createFlock = function() {
    const root=group(), body=new Plumage(), wing=new Plumage(), count=11;
    body.tube([[0,.024,-.882,0,0],[0,.033,-.78,.064,.066],[0,.043,-.612,.046,.046],
      [0,.018,-.292,.077,.078],[0,0,-.048,.178,.159],[0,-.014,.231,.132,.115],
      [0,.034,.541,0,0]],[0x9f8f7f,0x45383a],up,1,7);
    body.oval(0,.045,-.756,.093,.087,.136,0x796655,6);
    body.tube([[0,.034,-.986,0,0],[0,.034,-.86,.064,.044],[0,.033,-.783,0,0]],0xe88947,up,1,6);
    body.tube([[0,.026,.18,0,0],[0,.052,.46,.145,.036],[0,.046,.588,0,0]],[0xb3a18c,0x695340],up,1,6);
    wing.tube([[0,0,0,0,0],[.244,.049,.009,.2,.057],[.562,.051,-.083,.153,.049],
      [.818,.029,.022,.132,.035],[1.05,.004,.251,0,0]],[0x786861,0x392f32],up,2,6);
    for(let i=0;i<6;i++) wing.tube([[.091+i*.129,.024,-.112,0,0],
      [.176+i*.151,.04,.091,.122,.034],[.208+i*.166,.031,.236,.09,.022],
      [.26+.172*i,.016,.293+.037*cos(i*1.26),0,0]],[0x695447,0x30262d],up,1,5);
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
    const bodies=new T.InstancedMesh(body.geometry(),mat,count);
    const wings=new T.InstancedMesh(wing.geometry(),mat,count*2);
    // Mirroring a wing changes its winding, hence the double-sided material.
    root.add(bodies,wings);
    bodies.frustumCulled=wings.frustumCulled=false;
    const tr=new T.Object3D(),joint=new T.Object3D();
    const temp=new T.Matrix4();
    function pose({time:t=0}={}) {
      for (let i=0;i<count;i++) {
        const rank=Math.ceil(i/2), side=i%2 ? 1:-1;
        const phase=t*(5.23+.32*sin(5*i))-.924*rank+1.09*side;
        tr.position.set(side*rank*2.038+.127*sin(i+t),
          .213*cos(i*1.53+t*1.3)-.085*sin(phase),rank*1.92+.28*sin(i*7));
        tr.rotation.z=.057*sin(i+t);
        tr.scale.setScalar(i ? .849+.091*sin(i*4.15):1);
        tr.updateMatrix();
        bodies.setMatrixAt(i,tr.matrix);
        for(let j=0;j<2;j++){
          const s=2*j-1;
          joint.position.set(.083*s,.039,0);
          joint.scale.x=s;
          joint.rotation.z=s*(.081+.581*sin(phase));
          joint.updateMatrix();
          wings.setMatrixAt(i*2+j,temp.multiplyMatrices(tr.matrix,joint.matrix));
        }
      }
      bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
    }
    root.name='greylags'; pose();
    return {root,pose};
  };
})();
