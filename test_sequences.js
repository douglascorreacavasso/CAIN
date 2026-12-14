const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(3401),obs={gravityObjects:true,gravityStrength:9.8,windX:0,fieldStrength:0,collisions:true};
const p={first:'impulso alto',second:'impulso esquerda',delay:20,gain:1};
const shape=C.procedural(s,B.decide(s,r)),before=JSON.stringify(shape);
const a=C.compareSequence(shape.objects,p,obs,'forma'),b=C.compareSequence(shape.objects,{...p,first:p.second,second:p.first},obs,'forma');
assert.equal(a.candidate.steps,45);assert(JSON.stringify(a.candidate)!==JSON.stringify(b.candidate));
assert.equal(C.validSequence({...p,delay:999}),false);
let wins=0,steps=0;
for(let i=0;i<90;i++){
 const objective=C.SEQUENCE_OBJECTIVES[i%3],environment={...obs,gravityStrength:i%2?9.8:-9.8};
 const d=B.chooseSequence(s,environment,objective,r);
 const geometry=C.procedural(s,B.decide(s,r));
 const q=C.compareSequence(geometry.objects,d.plan,environment,objective);
 assert(q.improvement>=-1&&q.improvement<=1);assert(B.learnSequence(s,d,q));steps+=225;if(q.better)wins++;
}
for(const objective of C.SEQUENCE_OBJECTIVES)assert(B.sequenceStats(s,obs,objective).length<=24);
assert.equal(JSON.stringify(shape),before);assert.equal(s.brain.feedback,0);
assert.equal(JSON.stringify(B.sequenceStats(B.fork(s),obs,'forma')),JSON.stringify(B.sequenceStats(s,obs,'forma')));
const d=B.chooseSequence(s,obs,'forma',r);assert.equal(B.learnSequence(s,d,{objective:'estabilidade',improvement:1}),false);
assert.equal(B.learnSequence(s,{...d,context:'__proto__'},{objective:'forma',improvement:1}),false);
const isolated=C.state(),x=B.chooseSequence(isolated,obs,'forma',r);
for(let i=0;i<3;i++)B.learnSequence(isolated,x,{objective:'forma',improvement:.02});
assert(B.sequenceStats(isolated,obs,'forma')[0].promoted);
assert.equal(B.sequenceStats(isolated,obs,'estabilidade').length,0);
console.log(JSON.stringify({experiments:90,simulationSteps:steps,wins,retained:Object.values(s.brain.sequenceMemory).reduce((n,v)=>n+Object.keys(v).length,0),promoted:Object.values(s.brain.sequenceMemory).flatMap(v=>Object.values(v)).filter(v=>v.n>=3&&v.wins/v.n>=.6&&v.mean>.005).length,passed:true}));
