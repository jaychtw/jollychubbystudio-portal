// The orthographic painting is projected onto the ground and a receding scenic
// surface. Relief runs along the original view rays so that changing the camera
// reveals depth without changing exploration coordinates.
function makeTerrain(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, powerPreference:'low-power'});
  const flat = gl ? null : canvas.getContext('2d');
  const W=768, H=432, X=W/4, Y=H/4;
  const radians = Math.PI/180, pitch=37*radians;
  // Horizon, slope of the backdrop, roughness, lamp coordinates in scene UVs.
  const settings = {
    orphanage: [.474,60,.72], town:[.451,68,.69,.607,.274],
    tula:[.439,63,.89], factory:[.45,65,.61,.285,.272],
    city:[.50,69,.56,.472,.346], plains:[.479,27,.74],
    reach:[.434,51,.59,.407,.295], ridge:[.433,29,.74,.262,.314],
    crash:[.375,34,.88], outpost:[.458,74,.61,.686,.336], server:[.465,73,.47,.5,.198],
    epilogue:[.432,73,.75,.608,.283]
  };
  let image, location, config, program, mesh, uniforms, textures;
  let count=0, ready=false, last=-Infinity, previous=-1, wasStill=false;
  const vertex = `
    attribute vec3 world;
    attribute vec2 uv;
    uniform vec2 angle;
    uniform float battle;
    varying vec2 st;
    varying vec3 eye;
    void main() {
      st=uv;
      float depth=dot(world.yz, angle.xy);
      float up=dot(world.yz, vec2(angle.y,-angle.x));
      float w=1.0-.58*battle*depth;
      float zoom=1.003+.56*battle;
      float anchor=-.25+.196*battle;
      eye=vec3(0.,angle)-.58*battle*world;
      gl_Position=vec4((uv.x*2.-1.)*zoom,2.*up*zoom+anchor*w,-.5*depth,w);
      // Seal the outermost triangles at the viewport on software rasterizers.
      gl_Position.xy=clamp(gl_Position.xy,-w,w);
    }`;
  const fragment = `
    precision highp float;
    uniform sampler2D art, material, soft;
    uniform vec2 lamp;
    uniform vec3 light, tint;
    uniform float time, horizon, slope, battle, inside;
    varying vec2 st;
    varying vec3 eye;
    void main() {
      vec3 c=texture2D(art,st).rgb;
      vec3 blur=texture2D(soft,st).rgb;
      vec4 packedMap=texture2D(material,st);
      float wall=1.-smoothstep(horizon-.03,horizon+.05,st.y);
      float theta=wall*slope;
      vec2 bump=packedMap.rg-.5;
      vec3 N=normalize(vec3(bump.x,cos(theta)-sin(theta)*bump.y,sin(theta)+cos(theta)*bump.y));
      vec3 L=normalize(light);
      vec3 V=normalize(eye);
      vec3 halfway=normalize(L+V);
      float nl=max(dot(N,L),0.);
      float nv=max(dot(N,V),.01);
      float nh=max(dot(N,halfway),0.);
      float vh=max(dot(V,halfway),0.);
      // Cook–Torrance specular over the baked diffuse lighting.
      float r=packedMap.b;
      float a=r*r;
      float d=nh*nh*(a*a-1.)+1.;
      float D=(a*a)/(3.141593*d*d);
      float k=(r+1.)*(r+1.)*.125;
      float vis=.25/(mix(nl,1.,k)*mix(nv,1.,k));
      float F=.04+.96*pow(max(1.-vh,0.),5.);
      float spec=D*vis*F*nl;
      float edge=smoothstep(.29,.54,abs(st.y-.538)+max(.29-st.y,0.)*.46);
      float dof=clamp(edge*.88+battle*wall*.34,0.,1.);
      c=mix(clamp(c+(c-blur)*.109,0.,1.),blur,dof);
      float ao=packedMap.a;
      vec3 lit=c*c*ao*(.927+.124*nl)+tint*spec*(.23-.12*wall);
      // Broad shafts of sunlight and warm, flickering light around lamps.
      float x=st.x+.31*st.y+.014*sin(time*.34);
      float bands=.5+.5*sin(18.*x+sin(52.*x)+time*.16);
      float haze=(.005+.026*bands*bands)*(1.-st.y)*(1.-inside);
      vec2 delta=(st-lamp)*vec2(1.778,1.);
      float pulse=.94+.042*sin(5.3*time)+.034*sin(8.1*time+.37);
      float glow=pulse/(1.+dot(delta,delta)*315.);
      vec3 rgb=sqrt(max(lit,vec3(0.)))+tint*haze+glow*vec3(.21,.116,.024);
      vec2 border=st-.5;
      gl_FragColor=vec4(rgb*(1.-.16*dot(border,border)),1.);
    }`;

  function init() {
    function compile(type,src) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    program=gl.createProgram();
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    uniforms={};
    for (const name of ['angle','battle','time','light','tint','slope','horizon','lamp','inside'])
      uniforms[name]=gl.getUniformLocation(program,name);
    textures=['art','material','soft'].map((key,i)=>{
      gl.uniform1i(gl.getUniformLocation(program,key),i);
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      for (const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      return tex;
    });
    mesh=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
    for(const [name,size,offset] of [['world',3,0],['uv',2,12]]) {
      const id=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id,size,gl.FLOAT,false,20,offset);
    }
    const indices = new Uint16Array(X*Y*6);
    count=0;
    for(let y=0;y<Y;y++) for(let x=0;x<X;x++) {
      const i=y*(X+1)+x, j=i+X+1;
      indices[count++]=i; indices[count++]=j; indices[count++]=i+1;
      indices[count++]=j; indices[count++]=j+1; indices[count++]=i+1;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
  }
  function upload(unit,...data) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,...data);
  }
  function prepare() {
    const [horizon,degrees,roughness,lampX=-2,lampY=-2]=config;
    const slope=degrees*radians;
    const paper=document.createElement('canvas');
    paper.width=W; paper.height=H;
    const ctx=paper.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,W,H);
    const rgba=ctx.getImageData(0,0,W,H).data;
    const lum=new Uint8Array(W*H);
    const map=new Uint8Array(rgba.length);
    const grid=new Float32Array((X+1)*(Y+1)*5);
    for(let i=0;i<lum.length;i++) {
      lum[i]=(rgba[4*i]*54+rgba[4*i+1]*183+rgba[4*i+2]*19)>>8;
    }
    // Local gradients encode the micro-normal. Broader recesses occlude light.
    for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i++) {
      const inner=x>4 && y>4 && x<W-5 && y<H-5;
      const dx=inner?lum[i-1]-lum[i+1]:0;
      const dz=inner?lum[i-W]-lum[i+W]:0;
      const cavity=inner?(lum[i-4]+lum[i+4]+lum[i-4*W]+lum[i+4*W])*.25-lum[i]:0;
      map[4*i]=128+dx*.46;
      map[4*i+1]=128+dz*.38;
      map[4*i+2]=Math.min(248,roughness*255+.18*Math.abs(dx)+cavity*.29);
      map[4*i+3]=255-.18*Math.max(0,cavity);
    }
    let cursor=0;
    for(let y=0;y<=Y;y++) for(let x=0;x<=X;x++) {
      const u=x/X,v=y/Y;
      const along=Math.max(0,horizon-v)/Math.sin(pitch+slope);
      const i=Math.min(y*4,H-1)*W+Math.min(x*4,W-1);
      const relief=(lum[i]-128)*.000042;
      grid[cursor++]=(u-.5)*16/9;
      grid[cursor++]=along*Math.sin(slope)+relief*Math.sin(pitch);
      grid[cursor++]=(Math.max(v,horizon)-.625)/Math.sin(pitch)-along*Math.cos(slope)+relief*Math.cos(pitch);
      grid[cursor++]=u;
      grid[cursor++]=v;
    }
    gl.bufferData(gl.ARRAY_BUFFER,grid,gl.STATIC_DRAW);
    upload(0,gl.RGBA,gl.UNSIGNED_BYTE,image);
    upload(1,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
    paper.width=X; paper.height=Y;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,X,Y);
    upload(2,gl.RGBA,gl.UNSIGNED_BYTE,paper);
    gl.uniform1f(uniforms.slope,slope);
    gl.uniform1f(uniforms.horizon,horizon);
    gl.uniform2f(uniforms.lamp,lampX,lampY);
    const cool=['reach','ridge','server'].includes(location);
    gl.uniform3f(uniforms.tint,cool ? .81 : 1,cool ? .91 : .85,cool ? 1 : .58);
    gl.uniform1f(uniforms.inside,['outpost','server','epilogue'].includes(location)?1:0);
  }

  function backdrop() {
    canvas.style.backgroundImage='url("'+image.src+'")';
    canvas.style.backgroundPosition='center';
    canvas.style.backgroundSize='cover';
  }
  function set(next,loc) {
    image=next;
    location=loc;
    config=settings[loc]||settings.plains;
    previous=-1;
    ready=false;
    if(!gl) return;
    if(gl.isContextLost()) return backdrop();
    try {
      if(!program) init();
      prepare();
      canvas.style.backgroundImage='';
      ready=true;
    } catch(error) {
      // Texture upload may be forbidden for an unpacked project on file://.
      gl.clear(gl.COLOR_BUFFER_BIT);
      backdrop();
      console.warn('Using flat scenery',error.message);
    }
  }
  function draw(t=0,battle=0,reduced=false) {
    if (!image) return;
    const b=Math.max(0,Math.min(battle,1));
    if (previous===b && wasStill===reduced && (reduced || !ready || (t>=last && t-last<1/24))) return;
    last=t; previous=b; wasStill=reduced;
    if(!ready) {
      const scale=1+.28*b;
      if(flat) {
        const w=canvas.width*scale,h=canvas.height*scale;
        flat.drawImage(image,(canvas.width-w)/2,(canvas.height-h)*.61,w,h);
      } else canvas.style.backgroundSize=scale*100+'% auto';
      return;
    }
    const angle=pitch-b*16*radians;
    const seconds=reduced?0:t;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.battle,b);
    gl.uniform1f(uniforms.time,seconds);
    gl.uniform2f(uniforms.angle,Math.sin(angle),Math.cos(angle));
    gl.uniform3f(uniforms.light,-.49+.09*Math.sin(seconds*.31),.87,-.35);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  if(gl) {
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      ready=false;
      if(image) backdrop();
    });
    canvas.addEventListener('webglcontextrestored',()=>{ program=null; if(image) set(image,location); });
  }
  return {set,draw};
}
