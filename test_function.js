const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const sample=[-2,-.7,.7,2].map(x=>({kind:'cube',x,y:0,z:0,size:.25,color:'#ffffff'}));
const snapshot=JSON.stringify(sample),trial=C.compareFunction(sample,'corrente','uniforme',42);
assert.equal(JSON.stringify(sample),snapshot);assert.equal(trial.evaluations.length,3);assert(trial.goals.transmissao.consistent);assert(trial.evaluations.every(e=>e.free.target.every(x=>x===0)));
assert.deepEqual(trial,C.compareFunction(sample,'corrente','uniforme',42));
assert(C.compareFunction([sample[0]],'corrente','uniforme',1).skipped);
assert.throws(()=>C.compareFunction(sample,'invalid','uniforme',1));
const s=C.state(),r=C.rng(311);let batches=0,wins=0,losses=0,measurements=0;
for(let i=0;i<120;i++){
 const d=B.decide(s,r);d.action='add';d.auditLive={agentId:1,worldOtherCount:0};
 const material=i%2?'variado':'uniforme',item=B.commit(s,{title:'bench',objects:i%3?sample:C.procedural(s,d).objects,action:'add'},d,'procedural');
 const decision=B.chooseFunction(s,item.preview,material,r),t=C.compareFunction(item.preview,decision.kind,material,d.seed);
 if(t.skipped)continue;
 assert(B.learnFunction(s,item,decision,t));assert(!B.learnFunction(s,item,decision,t));assert(!item.audit.functionalExperiment.applied);
 batches++;measurements+=t.evaluations.length;item.audit.functionalExperiment.won?wins++:losses++;
 assert(Object.keys(s.brain.nodes).length<=B.maxNodes);assert(Object.keys(s.brain.edges).length<=B.maxEdges);
}
assert(batches===120&&wins>0&&losses>0);
const contexts=Object.keys(s.brain.functional),stats=contexts.flatMap(c=>B.functionStats(s,c));
assert.equal(stats.reduce((n,x)=>n+x.n,0),batches);assert.equal(stats.reduce((n,x)=>n+x.wins,0),wins);
const copy=B.fork(s);for(const c of contexts)assert.deepEqual(B.functionStats(copy,c),B.functionStats(s,c));
assert.deepEqual(JSON.parse(JSON.stringify(s)).brain.functional,s.brain.functional);
console.log(JSON.stringify({batches,measurements,wins,losses,contexts:contexts.length,promoted:stats.filter(x=>x.promoted).length,passed:true}));
