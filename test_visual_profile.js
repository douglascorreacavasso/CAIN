const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(42),input={name:'amostra',fingerprint:'visual',kind:'image/jpeg',cells:Array(36).fill('#000000'),width:320,height:160};
const labels=C.visualFeatures(input);assert(labels.includes('luminosidade baixa'));assert(labels.includes('formato horizontal'));
B.offer(s,input);const n=Object.keys(s.brain.visualObservations).length;assert.equal(n,6);assert.equal(B.observeVisual(s,input,labels),0);
assert.equal(B.observeVisual(s,input,['árvore','folhas','árvore'],'modelo','local'),2);
assert(Object.values(s.brain.edges).some(e=>e.type==='hipótese do modelo'));assert(Object.values(s.brain.edges).some(e=>e.type==='característica medida'));
for(let i=0;i<40;i++){const d=B.decide(s,r);B.commit(s,C.procedural(s,d),d,'live');if(i%4===0)B.feedback(s,1);}
for(let i=0;i<20;i++){const d=B.decide(s,r);B.commit(s,C.procedural(s,d),d,'training',true);}
assert.equal(B.behaviorProfile(s).live,40);assert.equal(B.behaviorProfile(s).evaluations,10);
assert.equal(B.behaviorProfile(B.fork(s)).live,0);assert.equal(B.behaviorProfile(B.fork(s)).evaluations,0);
console.log(JSON.stringify({measuredFeatures:n,modelFixtureConcepts:2,liveCycles:40,trainingCycles:20,feedback:10,passed:true}));