'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),M=require('./imagination'),C=require('./core');
const families=['compact','weave','balance'],DEV=Array.from({length:12},(_,i)=>73101+i*17),HOLD=Array.from({length:30},(_,i)=>84601+i*29);
const clone=x=>JSON.parse(JSON.stringify(x)),avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
assert.equal(new Set([...DEV,...HOLD]).size,DEV.length+HOLD.length);
assert.throws(()=>M.makeDonors(1,'invalid'));assert.throws(()=>M.makeDonors(0,'compact'));
const bad={objects:[{kind:'cube',x:NaN,y:0,z:0,size:.3,motion:0,phase:0,color:'#FFFFFF'}]};assert.throws(()=>M.strictProposal(bad));
const sample=M.run(DEV[0],'compact');assert.deepEqual(sample,M.run(DEV[0],'compact'));
const unrelated=C.state(),snapshot=JSON.stringify(unrelated);M.run(DEV[1],'balance');assert.equal(JSON.stringify(unrelated),snapshot);
function execute(seeds,split){
 const rows=[];let example=null;
 for(let k=0;k<seeds.length;k++){
  const seed=seeds[k],family=families[k%3],r=M.run(seed,family),row={seed,family,split,donorIds:r.donorIds,arms:{}};
  for(const [key,arm] of Object.entries(r.arms)){
   assert.equal(arm.attempts,12);assert.equal(arm.trials.length,12);assert(arm.unique<=arm.valid);
   if(arm.best){const n=arm.best.native;assert.equal(n.cycle,1);assert.equal(n.simulated,1);assert(n.graph.nodes>0);assert(n.objects.length>0);assert(C.validDescriptor(arm.best.descriptor,3));}
   if(key==='B'&&arm.best?.pass&&!example)example={seed,family,donorIds:r.donorIds,native:arm.best.native,metrics:{score:arm.best.score,utility:arm.best.utility,novelty:arm.best.novelty,constraints:arm.best.constraints}};
   row.arms[key]={...arm,best:arm.best?Object.fromEntries(Object.entries(arm.best).filter(([k])=>k!=='native')):null};
  }rows.push(row);
 }
 const sum=rs=>Object.fromEntries(['A','B'].map(key=>{
  const a=rs.map(r=>r.arms[key]),b=a.map(r=>r.best).filter(Boolean);
  return [key,{attempts:a.reduce((s,r)=>s+r.attempts,0),valid:a.reduce((s,r)=>s+r.valid,0),feasible:a.reduce((s,r)=>s+r.feasible,0),passing:a.reduce((s,r)=>s+r.passing,0),worldsPassing:b.filter(r=>r.pass).length,unique:a.reduce((s,r)=>s+r.unique,0),objectsTested:a.reduce((s,r)=>s+r.objectsTested,0),adjustments:a.reduce((s,r)=>s+r.adjustments,0),meanScore:avg(b.map(r=>r.score)),meanUtility:avg(b.map(r=>r.utility)),meanNovelty:avg(b.map(r=>r.novelty)),meanDiversity:avg(a.map(r=>r.diversity))}];
 }));
 const overall=sum(rows),byFamily=Object.fromEntries(families.map(f=>[f,sum(rows.filter(r=>r.family===f))])),a=overall.A,b=overall.B;
 const wins=rows.filter(r=>(r.arms.B.best?.score||0)>(r.arms.A.best?.score||0)+1e-10).length;
 const gate={quality:b.worldsPassing>=a.worldsPassing&&b.meanScore>=a.meanScore+.03&&wins>=.60*seeds.length,novelty:b.meanNovelty>=.12&&b.meanNovelty>=a.meanNovelty-.03,diversity:b.meanDiversity>=.85*a.meanDiversity&&b.unique>=.85*a.unique,families:Object.values(byFamily).every(x=>x.B.worldsPassing>=x.A.worldsPassing-1)};
 return {overall,byFamily,wins,gate,passed:Object.values(gate).every(Boolean),rows,example};
}
const dev=execute(DEV,'development'),hold=execute(HOLD,'holdout');
const report={schema:'cain-lab-imagination-proof/1',base:'98346ff39b085ac3a330559a832c376478271951',developmentSeeds:DEV,holdoutSeeds:HOLD,protocol:'Three constraint families, 12 candidates each arm, synthetic visual+PCM+native layout. A procedural exact native; B bounded native genome pairs, transformed and geometry repair. Gate predeclared: score +.03/60% wins, feasible passes, novelty >=.12 noninferior -.03, diversity/unique >=85%, per-family no >1 loss. No external model, no live mutation, no promotion.',
 development:{overall:dev.overall,byFamily:dev.byFamily,wins:dev.wins,gate:dev.gate,passed:dev.passed},holdout:{overall:hold.overall,byFamily:hold.byFamily,wins:hold.wins,gate:hold.gate,passed:hold.passed},rows:[...dev.rows,...hold.rows],
 checks:['disjoint seeds','invalid brief','invalid seed','nonfinite rejection','determinism','isolated state','equal budgets','native simulated commit','native descriptors','counter no real creation'],promotion:false};
if(process.env.CAIN_PROOF){fs.mkdirSync(process.env.CAIN_PROOF,{recursive:true});fs.writeFileSync(path.join(process.env.CAIN_PROOF,'imagination-evidence.json'),JSON.stringify(report));if(hold.example)fs.writeFileSync(path.join(process.env.CAIN_PROOF,'imagination-example.json'),JSON.stringify(hold.example));}
console.log(JSON.stringify({development:report.development,holdout:report.holdout,checks:report.checks},null,2));
