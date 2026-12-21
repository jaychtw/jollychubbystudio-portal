// Arc-length based track. The offsets are always measured perpendicular to the belt.
(function () {
  const bends = [[-40,0],[8,0],[42,.58],[83,-.48],[116,-.55],[162,.25],[189,.03],[226,-.6],[272,.62],[320,-.25],[360,0],[396,.52],[451,-.6],[497,.38],[538,.63],[586,-.63],[637,.58],[682,-.57],[724,.21],[762,.58],[810,-.45],[840,0],[1100,0]];
  const slopes = [[-40,0],[35,0],[85,1.65],[152,-.44],[181,-.45],[243,-1.7],[274,-1.72],[348,.5],[401,1.54],[460,-1.1],[505,.1],[545,2.3],[583,.38],[630,-1.74],[662,.12],[705,2.2],[765,.6],[818,-.28],[840,0],[1010,0],[1050,4],[1100,4]];
  function spline(points,s) {
    let i=1;
    while(i<points.length-1 && s>points[i][0]) i++;
    const [a,u]=points[i-1], [b,v]=points[i], t=Math.min(1,Math.max(0,(s-a)/(b-a)));
    return u+(v-u)*t*t*(3-2*t);
  }
  const data=[];
  let x=0,z=40;
  for(let i=-160;i<=4401;i++){
    const s=i*.25, yaw=-spline(bends,s);
    data.push({x,y:spline(slopes,s),z,yaw});
    const h=spline(bends,s+.125);
    x+=.25*Math.sin(h);
    z-=.25*Math.cos(h);
  }
  window.frame = s => {
    const a=Math.max(0, Math.min(4560,s*4+160)), i=Math.floor(a), t=a-i;
    const p=data[i],q=data[i+1];
    return {x:p.x+(q.x-p.x)*t, y:p.y+(q.y-p.y)*t, z:p.z+(q.z-p.z)*t, yaw:p.yaw+(q.yaw-p.yaw)*t};
  };
})();
