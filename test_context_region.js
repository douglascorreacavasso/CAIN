'use strict';
const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const training=['espiral','rede','ondas','anéis'],holdout=['simetria','torres','órgão','portal'];
assert(!training.some(x=>holdout.includes(x)));
const cl=copy=>JSON.parse(JSON.stringify(copy));
const rating=(room,id)=>{const x=Number(id.split(',')[0]);return x*(room.sy?-1:1);};
function build(s,room,recipe,seed,r,experimental,simulation=false){
 const d=B.decide(s,C.rng(seed));d.action='add';
 const p=C.procedural(s,d,recipe);
 d.auditLive={worldOtherCount:0};
 d.regionPlacement=experimental?B.chooseContextRegion(s,room,s.dimension,p,r):B.chooseRegion(s,room,s.dimension,r);
 return B.commit(s,p,d,'procedural',simulation);
}
const rows=[],trainArms=new Set();let train=0;
for(const dimension of [2,3]){
 const s=C.state();s.dimension=dimension;
 for(const sy of [0,.38]){
  const room=C.roomShape({x:8,y:8,z:8,sy});const cells=C.regionCells(room,dimension);
  for(let repeat=0;repeat<8;repeat++)for(const [j,cell] of cells.entries()){
   const seq=[.1,(j+.5)/cells.length];
   const item=build(s,room,training[repeat%training.length],301+repeat*50+j,()=>seq.shift(),true,true),a=item.audit.regionPlacement;
   assert.equal(a.id,cell.id);
   assert(a.applied);B.feedback(s,rating(room,a.id));train++;
   trainArms.add(a.contextLearning.context+':'+a.id);
  }
 }
 const saved=cl(s);saved.archive=saved.archive.slice(-12);const hashBefore=JSON.stringify(saved.brain.contextRegionLearning);
 assert(trainArms.size>0);assert(Object.values(saved.brain.edges).some(e=>e.type==='avaliação contextual de região'));
 const historic=cl(s);delete historic.brain.contextRegionLearning;
 for(const sy of [0,.62]){
  const room=C.roomShape({x:8.5,y:9.2,z:7.6,sy:sy>0?.59:0,sz:sy>0?.25:0});
  let baseScore=0,modelScore=0,switched=0;
  for(let k=0;k<48;k++){
   const native=build(cl(saved),room,holdout[k%4],16000+k,C.rng(27000+k),false);
   const learned=build(cl(saved),room,holdout[k%4],16000+k,C.rng(27000+k),true);
   const a=native.audit.regionPlacement,b=learned.audit.regionPlacement;
   assert.equal(b.contextLearning.baseline,a.id);
   if(b.contextLearning.used){
    switched++;assert(b.applied&&b.scale+1e-9>=a.scale);
    assert(learned.preview.every(o=>C.roomPlanes(room).every(([x,y,z,v])=>x*o.x+y*o.y+z*o.z+o.size<=v+1e-8)));
   }
   baseScore+=a.applied?rating(room,a.id):-1;modelScore+=b.applied?rating(room,b.id):-1;
  }
  rows.push({dimension,shape:sy?'shear':'regular',n:48,baseScore,modelScore,switched,worstReverseDelta:baseScore-modelScore});
 }
 const unobservedRoom=C.roomShape({x:4,y:4,z:4});
 const old=build(cl(historic),unobservedRoom,holdout[0],19001,C.rng(9),false);
 const fallback=build(cl(saved),unobservedRoom,holdout[0],19001,C.rng(9),true);
 assert.equal(old.audit.regionPlacement.id,fallback.audit.regionPlacement.id);assert(!fallback.audit.regionPlacement.contextLearning.used);
 assert.equal(JSON.stringify(saved.brain.contextRegionLearning),hashBefore);
 // Existing feedback safeguard applies the new contextual memory just once per creation.
 const roundtrip=cl(saved),item=build(roundtrip,C.roomShape({x:8,y:8,z:8}),holdout[0],19901,C.rng(33),true);
 B.feedback(roundtrip,1);const checkpoint=JSON.stringify(roundtrip.brain.contextRegionLearning);B.feedback(roundtrip,-1);
 assert.equal(JSON.stringify(roundtrip.brain.contextRegionLearning),checkpoint);
 assert.equal(JSON.stringify(cl(roundtrip).brain.contextRegionLearning),checkpoint);
 // New entities do not receive peer preferences through the exploration-sharing API.
 const peer=C.state();B.recordExploration(roundtrip,'1,0,0');B.shareRegions(roundtrip,peer,17);assert(!peer.brain.contextRegionLearning);
}
assert(rows.some(x=>x.switched>0));assert(rows.every(x=>x.modelScore>=x.baseScore));
console.log(JSON.stringify({train,holdoutN:rows.reduce((n,r)=>n+r.n,0),trainRecipes:training,holdoutRecipes:holdout,rows},null,2));

