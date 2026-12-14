const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(224),obs={gravityObjects:true,gravityStrength:9.8,fieldStrength:0,windX:0,collisions:true};
assert.equal(C.COMBINATIONS.length,10);
const body=C.physicalBody({x:1,y:1,z:0,size:.5});
C.compositeImpulse(body,['impulso alto','impulso esquerda']);assert.equal(body.vx,-3);assert.equal(body.vy,4);
const p=C.procedural(s,B.decide(s,r)),before=JSON.stringify(p);
let wins=0;
for(let i=0;i<60;i++){
 const d=B.chooseCombination(s,obs,r),trial=C.compareCombination(p.objects,d.parts,obs);
 assert.equal(trial.components.length,2);assert.equal(trial.candidate.steps,45);
 assert.equal(trial.better,trial.improvement>.005);
 assert(trial.improvement>=-1&&trial.improvement<=1);
 assert(B.learnCombination(s,d,trial));if(trial.better)wins++;
}
const stats=B.combinationStats(s,obs);assert(stats.every(x=>x.n>=1));assert.equal(stats.reduce((n,x)=>n+x.n,0),60);
assert.equal(JSON.stringify(p),before);assert.equal(s.brain.feedback,0);
assert(B.combinationStats(s,{...obs,gravityStrength:-9.8}).every(x=>x.n===0));
assert.equal(JSON.stringify(B.combinationStats(B.fork(s),obs)),JSON.stringify(stats));
// Controlled promotion threshold check; synthetic values only in unit test, not production.
const isolated=C.state(),d=B.chooseCombination(isolated,obs,r);
B.learnCombination(isolated,d,{improvement:.02});
assert(!B.combinationStats(isolated,obs).find(x=>x.id===d.id).promoted);
B.learnCombination(isolated,d,{improvement:.02});
assert(B.combinationStats(isolated,obs).find(x=>x.id===d.id).promoted);
assert.equal(B.learnCombination(s,{...d,context:'__proto__'},{improvement:1}),false);
console.log(JSON.stringify({experiments:60,simulationSteps:10800,combinations:10,wins,promoted:stats.filter(x=>x.promoted).length,passed:true}));
