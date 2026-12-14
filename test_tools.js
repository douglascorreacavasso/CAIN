const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(28),obs={gravityObjects:true,gravityStrength:9.8,windX:0,fieldStrength:0,collisions:true};
const p=C.procedural(s,B.decide(s,r));const before=JSON.stringify(p);
for(const action of C.TOOLS){const t=C.compareTool(p.objects,action,obs);assert(t.baseline.retention>=0&&t.baseline.retention<=1);assert(t.candidate.retention>=0&&t.candidate.retention<=1);assert(t.reward>=-1&&t.reward<=1);assert.equal(t.candidate.steps,45);assert.equal(JSON.stringify(p),before);}
assert.equal(C.compareTool(p.objects,'observar',obs).reward,0);
const first=B.chooseTool(s,obs,r);assert(B.learnTool(s,first,.5));assert.equal(B.fork(s).brain.toolMemory[first.context][first.action].mean,.5);
const bad={context:'__proto__',action:'observar'};assert.equal(B.learnTool(s,bad,1),false);
let total=0;
for(let i=0;i<120;i++){const d=B.chooseTool(s,obs,r),q=C.compareTool(p.objects,d.action,obs);assert(B.learnTool(s,d,q.reward));total+=q.baseline.steps+(d.action==='observar'?0:q.candidate.steps);}
assert(C.TOOLS.every(k=>s.brain.toolMemory[first.context][k].n>0));
assert.equal(s.brain.feedback,0);assert.equal(JSON.stringify(p),before);assert.equal(Object.keys(B.chooseTool(s,{...obs,gravityStrength:-9.8},r).counts).length,6);
assert(Object.values(B.chooseTool(s,{...obs,gravityStrength:-9.8},r).counts).every(n=>n===0));
console.log(JSON.stringify({experiments:120,simulationSteps:total,tools:C.TOOLS.length,passed:true}));
