const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(735),obs={gravityObjects:true,gravityStrength:9.8,windX:1,fieldStrength:0,collisions:true,materialMode:'variado',dimension:3};
const geometry=C.procedural(s,B.decide(s,r)),saved=JSON.stringify(geometry);
assert.equal(C.structurePlan(geometry.objects,'livre').length,0);
for(const k of C.STRUCTURES){
 const plan=C.structurePlan(geometry.objects,k),bodies=geometry.objects.map(o=>C.physicalBody(o));
 assert(plan.every(p=>p.a>=0&&p.b>=0&&p.a!==p.b&&p.a<bodies.length&&p.b<bodies.length));
 assert.equal(C.instantiateStructure(bodies,plan).length,plan.length);
}
let wins=0,steps=0;
for(let i=0;i<50;i++){
 const d=B.chooseStructure(s,obs,r),trial=C.compareStructure(geometry.objects,d.kind,obs,Math.floor(r()*4294967296));
 assert(trial.improvement>=-1.1&&trial.improvement<=1);assert(B.learnStructure(s,d,trial));assert.equal(B.learnStructure(s,d,trial),false);
 if(trial.better)wins++;steps+=trial.plan.length?240:120;
}
const stats=B.structureStats(s,obs);assert(stats.every(x=>x.n>0));assert.equal(stats.reduce((n,v)=>n+v.n,0),50);
assert.equal(JSON.stringify(geometry),saved);assert.equal(s.brain.feedback,0);
assert.equal(JSON.stringify(B.structureStats(B.fork(s),obs)),JSON.stringify(stats));
assert(B.structureStats(s,{...obs,materialMode:'uniforme'}).every(x=>x.n===0));
console.log(JSON.stringify({experiments:50,simulationSteps:steps,wins,promoted:stats.filter(x=>x.promoted).length,passed:true}));
