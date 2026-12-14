const assert=require('node:assert/strict'),C=require('./core.js'),B=require('./brain.js');
const s=C.state(),r=C.rng(11);
const live=()=>({agentId:1,at:'test',sourceDecision:{},worldOtherCount:0});
function create(action='add',reuse=false){
 const d=B.decide(s,r,'auto');d.source=null;d.action=action;d.auditLive=live();
 let p=C.procedural(s,d);p.action=action;
 if(reuse){const {result,...audit}=C.reuseWorld(s,d);d.reuse=audit;assert(result,'expected a geometry candidate');p=result;}
 return B.commit(s,p,d,'procedural');
}
create();const first=s.objects.map(o=>o.objectId);assert(first.length>1);assert.equal(new Set(first).size,first.length);
let maxGeneration=0;
for(let i=0;i<250;i++){
 const item=create('add',true);assert(item.audit.reuse.adopted);assert(item.audit.reuse.generation>maxGeneration);maxGeneration=item.audit.reuse.generation;
 assert.equal(item.preview.length,4);assert(item.preview.every(o=>o.generation===maxGeneration));
 assert.equal(new Set(s.objects.map(o=>o.objectId)).size,s.objects.length);
 assert(s.objects.length<=180);
 assert(Object.keys(s.brain.nodes).length<=B.maxNodes);assert(Object.keys(s.brain.edges).length<=B.maxEdges);
}
const serialized=JSON.parse(JSON.stringify(s));C.restoreObjects(serialized);assert.deepEqual(serialized.objects,s.objects);assert.equal(serialized.objectSerial,s.objectSerial);
const old=s.objects.map(o=>o.objectId),last=create('replace');assert.equal(last.audit.objectLifecycle.removed.length,old.length);
assert(last.audit.objectLifecycle.removed.every(x=>old.includes(x.id)));assert(!s.objects.some(o=>old.includes(o.objectId)));
const child=B.fork(s);assert.equal(child.objectSerial,s.objectSerial);assert.equal(child.objects.length,0);
const legacy=C.state();legacy.objects=[{kind:'cube',objectId:'obj:3'},{kind:'sphere',objectId:'obj:3'},{kind:'ring'}];C.restoreObjects(legacy);assert.equal(new Set(legacy.objects.map(o=>o.objectId)).size,3);
assert(!C.validate({objects:[{kind:'cube',objectId:'obj:1',generation:99}]}).objects[0].objectId);
const two=C.state();two.dimension=2;two.objects=[{kind:'cube',x:0,y:0,z:0,size:.5,color:'#ffffff'},{kind:'sphere',x:1,y:0,z:0,size:.5,color:'#ffffff'}];const trial=C.reuseWorld(two,{seed:1});assert(trial.adopted);assert.equal(trial.trials.length,3);assert(trial.result.objects.every(o=>o.z===0));
console.log(JSON.stringify({recursiveCycles:250,maxGeneration,removed:last.audit.objectLifecycle.removed.length,identityRoundtrip:true,legacyMigration:true,graphLimits:true,passed:true}));
