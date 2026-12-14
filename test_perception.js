const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),rows=[{x:0,y:-4.5,z:0,ox:0,oy:2,oz:0,size:.5},{x:0,y:0,z:0,ox:0,oy:0,oz:0,size:.5}];
const obs=C.observeRoom(rows,{gravityObjects:true,dimension:3,entities:1});
assert.equal(obs.floorCount,1);assert.equal(obs.movedCount,1);assert.equal(obs.meanDisplacement,3.25);assert.equal(obs.centerFraction,.5);
const original={objects:[{kind:'sphere',x:0,y:0,z:0,size:.5,color:'#ffffff',motion:0},{kind:'cube',x:1,y:1,z:0,size:.5,color:'#ffffff',motion:0}]};
const changed=C.layoutCreation(original,'direita');assert.equal(changed.objects[0].x,2);assert.equal(changed.objects[1].x-changed.objects[0].x,1);assert.equal(original.objects[0].x,0);
const context=B.layoutContext(obs);B.learnLayout(s,{context,action:'direita'},1);B.learnLayout(s,{context,action:'baixo'},-1);
assert.equal(B.chooseLayout(s,obs,()=>.99).action,'direita');
assert.equal(B.chooseLayout(s,{...obs,gravityObjects:false},()=>.99).scores.direita,0);
assert.equal(B.fork(s).brain.layoutMemory[context].direita.mean,1);
assert.equal(B.learnLayout(s,{context:'__proto__',action:'direita'},1),false);
let rng=C.rng(95);
for(let i=0;i<1000;i++){
 const d=B.decide(s,rng),p=C.procedural(s,d),choice=B.chooseLayout(s,obs,rng),q=C.layoutCreation(p,choice.action);
 assert(q.objects.every(o=>['x','y','z'].every(k=>Math.abs(o[k])<=4.2000001)));
 assert.equal(q.objects.length,p.objects.length);
 const a=B.commit(s,q,d,'test',true);assert(!a.audit);
}
assert.equal(s.brain.layoutMemory[context].direita.n,1);
console.log('1000 cycles: perception, isolated contexts, learned preferences, geometry bounds, inheritance and no synthetic feedback passed');
