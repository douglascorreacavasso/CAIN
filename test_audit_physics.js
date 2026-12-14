const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),rng=C.rng(7);
for(let i=0;i<500;i++){let d=B.decide(s,rng);const proposed=d.action;d.action='add';const p=C.procedural(s,d);d.auditLive={agentId:1,at:'test',keepBefore:true,keepAtCommit:true,actionAfterPolicy:'add',motorAction:'add',worldBefore:s.objects.length,worldOtherCount:0};const a=B.commit(s,p,d,'procedural');assert.equal(a.audit.policy.proposedAction,proposed);assert.equal(a.audit.finalAction,'add');assert.equal(a.audit.removedByReplacement,0);assert.equal(a.audit.removedByCapacity,a.removed);assert.equal(a.audit.after.count,s.objects.length);}
const original={x:0,y:3,z:0,size:.5},b=C.physicalBody(original);
for(let i=0;i<600;i++)C.stepBody(b,1/60,true);
assert(Math.abs(b.y+4.5)<.03);assert.equal(original.y,3);
C.throwBody(b,{x:20,y:4,z:-8});assert.equal(b.vx,12);
for(let i=0;i<600;i++){C.stepBody(b,1/60,true);assert(Math.abs(b.x)<=4.5&&Math.abs(b.y)<=4.5&&Math.abs(b.z)<=4.5);}
const orb=C.physicalBody(original);C.stepBody(orb,.05,false);assert.equal(orb.y,3);
assert.equal(C.spatial([{x:0,y:0,z:0},{x:4,y:4,z:4}]).centerFraction,.5);
console.log('500 audited cycles + 1200 physics steps passed');
