// All distances in metres. Road yaw rotates the model's local -Z into the forward vector.
(function(){
window.makeRoad=function(){
 const route=[
  [0,0],[0,-60],[0,-96],[-5,-119],[-37,-154],[-44,-184],[-35,-214],[-5,-246],[0,-269],[0,-298],
  [10,-333],[43,-347],[101,-346],[131,-332],[141,-294],[155,-268],[186,-260],[264,-260],
  [296,-244],[309,-214],[309,-167],[297,-134],[263,-119],[215,-116],[192,-96],[192,-61],[214,-39],[258,-36],
  [282,-22],[293,7],[290,54],[265,86],[218,95],[154,94],[128,81],[100,62],[66,60],[24,60],[5,44],[0,22]
 ];
 const curve=new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal');
 curve.arcLengthDivisions=8000;const L=curve.getLength(),N=Math.ceil(L*2);
 const wrap=s=>s-Math.floor(s/L)*L,delta=(a,b)=>wrap(a-b+L/2)-L/2;
 const positions=curve.getSpacedPoints(N),dirs=[];
 for(let i=0;i<=N;i++){
  const a=positions[(i+N-3)%N],b=positions[(i+3)%N],len=Math.hypot(b.x-a.x,b.z-a.z);
  dirs.push([(b.x-a.x)/len,(b.z-a.z)/len])
 }
 const ix=i=>curve.getLengths(8000)[i*200];
 const f={start:ix(2),end:ix(8),side:1,width:2.35};
 function at(s,x=0,branch=false){
  s=wrap(s);if(branch&&s>=f.start&&s<=f.end)return {x:x+4.55,z:-96-173*(s-f.start)/(f.end-f.start),yaw:0};
  let i=s*N/L,k=Math.min(i|0,N-1),t=i-k,a=positions[k],b=positions[k+1],p=dirs[k],q=dirs[k+1],dx=p[0]+(q[0]-p[0])*t,dz=p[1]+(q[1]-p[1])*t;
  return {x:a.x+t*(b.x-a.x)-x*dz,z:a.z+t*(b.z-a.z)+x*dx,yaw:Math.atan2(-dx,-dz)};
 }
 const bend=(s,d=6)=>{let a=at(s-d).yaw-at(s+d).yaw;return Math.atan2(Math.sin(a),Math.cos(a))/(2*d)};
 const pits=[ix(11)+26,ix(19)+22,ix(31)+31];
 f.factor=(f.end-f.start)/173;
 // One marked space per entrant, plus a four-metre apron at each end.
 const pitGap=10,pitHalf=3*pitGap+4,pitX=5.65;
 const pitAt=(s,margin=0)=>pits.findIndex(p=>Math.abs(delta(s,p))<=pitHalf+margin);
 return {length:L,at,wrap,delta,bend,pits,pitAt,pitHalf,pitGap,pitX,forks:[f],ix}
};
})();
