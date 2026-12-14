const assert=require('node:assert/strict'),C=require('./core');
const mk=x=>C.physicalBody({kind:'sphere',x,y:0,z:0,size:.3});
const a=mk(-1),b=mk(1),l=C.makeLink(a,b,'motor');
assert.equal(l.rest,2);assert.equal(C.linkTarget(l),2);
const entries=[a,b].map(body=>({body,gravity:false}));
const options={links:[l],held:a,motors:{enabled:true,frequency:1,amplitude:.25}};
let low=Infinity,high=-Infinity,maxError=0;
for(let i=0;i<120;i++){
 C.stepWorld(entries,1/60,options);const target=C.linkTarget(l);
 low=Math.min(low,target);high=Math.max(high,target);maxError=Math.max(maxError,C.linkError(l));
 assert.equal(a.x,-1);assert(Number.isFinite(b.x));assert(target>=1.5-1e-8&&target<=2.5+1e-8);
}
assert(low<1.51&&high>2.49);assert(maxError<.05);
const phase=l.phase,target=l.target;
C.stepWorld(entries,0,options);assert.equal(l.phase,phase);assert.equal(l.target,target);
C.stepWorld(entries,1/60,{...options,motors:{enabled:false}});assert.equal(l.phase,phase);assert.equal(l.target,target);
const points=Array.from({length:12},(_,i)=>C.physicalBody({kind:'cube',x:(i%4-1.5)*1.1,y:Math.floor(i/4)*1.1,z:0,size:.3},'variado'));
const links=C.connectBodies(points,'motor');assert.equal(links.length,11);
let maxNetworkError=0;
for(let i=0;i<600;i++){
 C.stepWorld(points.map(body=>({body,gravity:true,wind:1})),1/60,{links,collisions:true,motors:{enabled:true,frequency:.8,amplitude:.2}});
 assert(points.every(b=>['x','y','z'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=5-b.r+1e-8)));
 maxNetworkError=Math.max(maxNetworkError,...links.map(C.linkError));
}
console.log(JSON.stringify({steps:721,bodies:12,motors:11,minTarget:low,maxTarget:high,maxError,maxNetworkError,passed:true}));
