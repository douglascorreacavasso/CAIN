const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(891);let adopted=0,rejected=0,evaluated=0,keys=new Set();
function step(){
 const d=B.decide(s,r);d.source=null;d.action='add';d.auditLive={agentId:1,worldOtherCount:0};
 const base=C.procedural(s,d),before=JSON.stringify(s.objects);
 const t=C.curiousWorld(s,d,base,B.curiosityStats(s).records),{result,...audit}=t;d.reuse=audit;
 assert(t.trials.length<=8);assert(t.trials.every(x=>Number.isFinite(x.score)));
 assert.equal(JSON.stringify(s.objects),before);
 if(t.adopted){adopted++;assert(t.trials.some(x=>x.key===t.selected&&x.eligible));assert(!B.curiosityStats(s).records.some(x=>x.key===t.selected));keys.add(t.selected);}
 else rejected++;
 evaluated+=t.trials.length;
 const item=B.commit(s,result||base,d,'procedural');assert.equal(item.audit.reuse.adopted,t.adopted);assert(s.objects.length<=180);
 assert(Object.keys(s.brain.nodes).length<=B.maxNodes);assert(Object.keys(s.brain.edges).length<=B.maxEdges);
}
for(let i=0;i<500;i++)step();
const stats=B.curiosityStats(s);assert(adopted>0&&rejected>0);assert.equal(stats.attempts,500);assert.equal(stats.adopted,adopted);assert.equal(stats.rejected,rejected);assert.equal(stats.evaluated,evaluated);assert(stats.records.length<=96);
const restored=JSON.parse(JSON.stringify(s));C.restoreObjects(restored);assert.deepEqual(B.curiosityStats(restored),stats);
const child=B.fork(s);assert.deepEqual(B.curiosityStats(child),stats);
const two=C.state();two.dimension=2;two.objects=[{kind:'cube',x:0,y:0,z:0,size:.5,color:'#ffffff'},{kind:'sphere',x:1,y:0,z:0,size:.5,color:'#ffffff'}];C.ensureObjectIds(two);const d={seed:1,mode:'orbit',action:'add',pressure:0};const base=C.procedural(two,d);const t=C.curiousWorld(two,d,base,[]);assert(t.trials.every(x=>x.layout!=='hélice'));if(t.result)assert(t.result.objects.every(x=>x.z===0));
assert.equal(C.curiosityMemory([{key:'bad',descriptor:{}}],2).length,0);
console.log(JSON.stringify({cycles:500,adopted,rejected,evaluated,distinctKeys:keys.size,retained:stats.records.length,passed:true}));
