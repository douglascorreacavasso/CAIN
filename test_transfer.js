const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),r=C.rng(78),material='uniforme';
function sample(i){return [-2,-.65,.65,2].map((x,j)=>({kind:'cube',x,y:j===1?i*.07:0,z:0,size:.25,color:'#ffffff'}));}
function create(objects){const d=B.decide(s,r);d.action='add';d.auditLive={agentId:1,worldOtherCount:0};return B.commit(s,{title:'teste',objects,action:'add'},d,'procedural');}
for(let i=0;i<3;i++){const item=create(sample(0)),decision={kind:'corrente',goal:'transmissao',context:C.functionContext(item.preview,material)};assert(B.learnFunction(s,item,decision,C.compareFunction(item.preview,decision.kind,material,i+1)));}
assert.equal(B.toolCatalog(s).length,1);assert(!B.toolCatalog(s)[0].ready);
const origin=sample(0),shift=origin.map(o=>({...o,x:o.x+1,y:o.y+1})).reverse();assert.equal(C.functionFingerprint(origin),C.functionFingerprint(shift));
let count=0,wins=0;
for(let i=1;i<=18;i++){
 const item=create(sample(i)),decision=B.chooseTransfer(s,item.preview,material,r);assert(decision);
 const trial=C.compareFunction(item.preview,decision.kind,material,i+100);
 assert(B.learnTransfer(s,item,decision,trial,material));assert(!B.learnTransfer(s,item,decision,trial,material));assert(!B.chooseTransfer(s,item.preview,material,r));count++;if(item.audit.toolTransfer.won)wins++;
}
const catalog=B.toolCatalog(s),tool=catalog[0];assert.equal(tool.transfer.n,12);assert.equal(tool.ready,tool.transfer.wins/12>=.75&&tool.transfer.mean>.025);
assert.deepEqual(B.toolCatalog(B.fork(s)),catalog);
const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(B.toolCatalog(restored),catalog);
assert(!B.chooseTransfer(s,sample(20),'variado',r));
// Verify threshold transitions with explicit synthetic fixtures, not physical evidence.
const fixture=JSON.parse(JSON.stringify(s));fixture.brain.functionTransfer[tool.context][tool.id]=tool.transfer.history.map(v=>({...v,won:true,gain:.2}));assert(B.toolCatalog(fixture)[0].ready);
fixture.brain.functionTransfer[tool.context][tool.id]=tool.transfer.history.map((v,i)=>({...v,won:i<2,gain:i<2?.2:-.2}));assert(!B.toolCatalog(fixture)[0].ready);
console.log(JSON.stringify({discoveryBatches:3,transferBatches:count,wins,losses:count-wins,retained:tool.transfer.n,retainedWins:tool.transfer.wins,qualified:tool.ready,duplicateProtection:true,demotionRule:true,passed:true}));

 // Independent physical positive control: two connected bodies, varied radii.
const positive=C.state(),rr=C.rng(222);
function pair(i){return [{kind:'cube',x:-1,y:0,z:0,size:.2+i*.01,color:'#ffffff'},{kind:'cube',x:1,y:0,z:0,size:.25,color:'#ffffff'}];}
function pCreate(i){const d=B.decide(positive,rr);d.action='add';d.auditLive={agentId:1,worldOtherCount:0};return B.commit(positive,{title:'pair',objects:pair(i),action:'add'},d,'procedural');}
for(let i=0;i<3;i++){const item=pCreate(0),decision={kind:'corrente',goal:'transmissao',context:C.functionContext(item.preview,material)};assert(B.learnFunction(positive,item,decision,C.compareFunction(item.preview,decision.kind,material,i+50)));}
for(let i=1;i<=6;i++){
 const item=pCreate(i),decision=B.chooseTransfer(positive,item.preview,material,rr);assert(decision);
 const actual=C.compareFunction(item.preview,decision.kind,material,i+200);
 assert(!B.learnTransfer(positive,item,decision,C.compareFunction(pair(i+1),decision.kind,material,i+200),material));
 assert(B.learnTransfer(positive,item,decision,actual,material));
}
const qualified=B.toolCatalog(positive)[0];assert(qualified.ready);assert.equal(qualified.transfer.wins,6);
console.log(JSON.stringify({positiveDiscoveryBatches:3,positiveTransferBatches:6,wins:qualified.transfer.wins,qualified:qualified.ready,wrongGeometryRejected:true}));
