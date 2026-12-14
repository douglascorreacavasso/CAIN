const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(684),obs={gravityObjects:true,gravityStrength:9.8,windX:1,fieldStrength:0,collisions:true,materialMode:'variado',dimension:3};
const p=C.procedural(s,B.decide(s,r)),before=JSON.stringify(p),genome={topology:'corrente',pattern:'alternado',frequency:1,amplitude:.2};
const plan=C.motorPlan(p.objects,genome);assert(plan.some(x=>x.phaseOffset===Math.PI));assert(plan.some(x=>x.mode==='barra'));
assert.equal(C.compareMotorGenome(p.objects,{...genome,pattern:'sincrono'},obs).better,false);
let wins=0,steps=0;
for(let i=0;i<36;i++){
 const d=B.chooseMotorGenome(s,obs,r),geometry=C.procedural(s,B.decide(s,r)),trial=C.compareMotorGenome(geometry.objects,d.genome,obs),seed=Math.floor(r()*4294967296);
 assert(C.validMotorGenome(d.genome));assert(Number.isFinite(trial.improvement));assert(trial.candidate.retention>=0&&trial.candidate.retention<=1);
 assert(B.learnMotorGenome(s,d,trial,seed));assert.equal(B.learnMotorGenome(s,d,trial,seed),false);
 if(trial.better)wins++;steps+=d.genome.pattern==='sincrono'?240:360;
 assert(B.motorStats(s,obs).length<=24);
}
assert.equal(JSON.stringify(p),before);assert.equal(s.brain.feedback,0);
assert.equal(JSON.stringify(B.motorStats(B.fork(s),obs)),JSON.stringify(B.motorStats(s,obs)));
assert(B.motorStats(s,{...obs,materialMode:'uniforme'}).length===0);
console.log(JSON.stringify({experiments:36,simulationSteps:steps,wins,retained:B.motorStats(s,obs).length,promoted:B.motorStats(s,obs).filter(x=>x.promoted).length,passed:true}));
