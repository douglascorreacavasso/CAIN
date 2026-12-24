'use strict';
// Independent geometric verifier: no calls to world-r15 or its solver/gates.
// Recomputes scalar violations and pair distance shift from the stored closed contract.
function check(w,out){
 const failures=[],close=(v)=>v<=.0060000001,je=(a,b)=>JSON.stringify(a)===JSON.stringify(b),m=new Map(),aDist=(p,q)=>Math.sqrt((p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2),xyz=p=>[p.x,p.y,p.z];
 if(out.length!==w.parts.length)return {pass:false,failures:['count']};
 let volume=0,base=0,shift=0,rel=0,pairs=0,changedSizes=0;
 const nearest=(a,b,c)=>{const z=b.map((x,k)=>x-a[k]),d=c.map((x,k)=>x-a[k]);const t=Math.max(0,Math.min(1,z.reduce((s,x,k)=>s+x*d[k],0)/Math.max(z.reduce((s,x)=>s+x*x,0),1e-16)));return a.map((x,k)=>x+z[k]*t);};
 w.parts.forEach((p,i)=>{
  const o=out[i],q=xyz(o),s=p.object;m.set(p.id,o);if(!['kind','color','motion','phase'].every(k=>o[k]===s[k]))failures.push('role:'+p.id);
  if(p.fixed&&!je(o,s))failures.push('fixed:'+p.id);
  if(![...q,o.size].every(Number.isFinite)||o.size<.1||o.size>.85||q.some(x=>Math.abs(x)>4.2)||!close(p.minSize-o.size)||!close(o.size-p.maxSize))failures.push('size:'+p.id);
  for(let j=0;j<3;j++){if(!close(Math.abs(q[j])+o.size+.045-w.room[j]))failures.push('room:'+p.id);if(!close(p.zone[0][j]-q[j])||!close(q[j]-p.zone[1][j]))failures.push('zone:'+p.id);}
  for(const obs of w.obstacles)if(!close(obs.r+o.size+.045-aDist(q,obs.p)))failures.push('obstacle:'+p.id);
  for(const c of w.corridors)if(!close(c.r+o.size+.045-aDist(q,nearest(c.a,c.b,q))))failures.push('corridor:'+p.id);
  for(let j=0;j<i;j++){const d=aDist(q,xyz(out[j]));if(!close(o.size+out[j].size+.045-d))failures.push('pair:'+p.id+':'+j);rel+=Math.abs(d-aDist(xyz(s),xyz(w.parts[j].object)));pairs++;}
  volume+=o.size**3;base+=s.size**3;shift+=aDist(q,xyz(s));if(Math.abs(o.size-s.size)>=.01)changedSizes++;
 });
 for(const l of w.links){const a=xyz(m.get(l.a)),b=xyz(m.get(l.b)),d=aDist(a,b);if(!close(l.min-d)||!close(d-l.max))failures.push('link:'+l.a+':'+l.b);for(const ob of w.obstacles)if(!close(ob.r+.065-aDist(ob.p,nearest(a,b,ob.p))))failures.push('linkPath:'+l.a+':'+l.b);}
 if(!close(.70-volume/base))failures.push('volume');if(!close(.10-rel/Math.max(pairs,1))||!close(.25-shift/out.length))failures.push('copy');
 return {pass:!failures.length,failures,relative:rel/Math.max(1,pairs),movement:shift/out.length,volumeRatio:volume/base,changedSizes};
}
module.exports={check};
