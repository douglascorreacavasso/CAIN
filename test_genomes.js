const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(1749);
let wins=0;
for(let i=0;i<300;i++){
 s.dimension=i%2?2:3;
 const d=B.decide(s,r),base=C.procedural(s,d),original=JSON.stringify(base),gen=B.chooseGenome(s,r),q=B.compareGenome(s,d,gen,base);
 assert(C.validGenome(gen.genome,s.dimension));assert(q.result.objects.length<=40);
 assert(q.result.objects.every(o=>['x','y','z'].every(k=>Number.isFinite(o[k])&&Math.abs(o[k])<=4.20000001)));
 assert(q.trial.improvement>=-1&&q.trial.improvement<=1);assert.equal(JSON.stringify(base),original);
 assert(B.learnGenome(s,gen,q.trial));if(q.trial.better)wins++;
 B.commit(s,q.trial.better?q.result:base,d,'test');assert(B.genomeStats(s).length<=32);
}
assert.equal(s.brain.feedback,0);assert.equal(JSON.stringify(B.genomeStats(B.fork(s))),JSON.stringify(B.genomeStats(s)));
const a=C.state(),g=B.chooseGenome(a,r);assert.equal(B.learnGenome(a,{...g,id:'__proto__'},{improvement:1}),false);
for(let i=0;i<3;i++)B.learnGenome(a,g,{improvement:.02});assert(B.genomeStats(a)[0].promoted);
a.dimension=2;assert.equal(B.genomeStats(a).length,0);
console.log(JSON.stringify({cycles:300,geometryEvaluations:1200,wins,retained:Object.values(s.brain.genomeMemory).reduce((n,v)=>n+Object.keys(v).length,0),promoted:Object.values(s.brain.genomeMemory).flatMap(v=>Object.values(v)).filter(v=>v.n>=3&&v.wins/v.n>=.6&&v.mean>.01).length,passed:true}));
