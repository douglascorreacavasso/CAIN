const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(42);
B.offer(s,{name:'arquivo raro',kind:'texto',fingerprint:'raro',text:'flor'});
const input='input:raro';
let d=B.decide(s,r);d.source=s.inputs[0];const live=B.commit(s,C.procedural(s,d),d,'live');
const b=B.brain(s),prior=b.last;b.pinnedLive=prior.creation;
B.feedback(s,1);
s.inputs=[];
for(let i=0;i<2000;i++){const decision=B.decide(s,r,'training');B.commit(s,C.procedural(s,decision),decision,'simulação',true);}
assert(b.nodes[input]);assert(b.nodes['feedback:yes']);assert(b.nodes[prior.creation]);
assert(Object.keys(b.nodes).length<=B.maxNodes);assert(Object.keys(b.edges).length<=B.maxEdges);
assert(Object.values(b.edges).every(e=>b.nodes[e.a]&&b.nodes[e.b]));
const a=['sphere:1:2:3:#ffffff','cube:2:2:1:#111111'];
assert.equal(B.structuralNovelty(['sphere:1:2:3:#000000','cube:2:2:1:#333333'],[{signatures:a}]),0);
assert.equal(B.structuralNovelty(['ring:0:0:0:#ffffff'],[{signatures:a}]),1);
assert.equal(B.structuralNovelty([a[0],a[0]],[{signatures:a}]),.5);
const child=B.fork(s);assert(!child.brain.pinnedLive);assert.equal(child.brain.feedback,1);
console.log(JSON.stringify({cycles:2000,nodes:Object.keys(b.nodes).length,edges:Object.keys(b.edges).length,passed:true}));
