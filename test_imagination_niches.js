'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),M=require('./imagination_niches'),C=require('./core');
const DEV=Array.from({length:12},(_,i)=>96101+i*19),HOLD=Array.from({length:36},(_,i)=>108601+i*31),families=['compact','weave','balance'],avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
assert.equal(new Set([...DEV,...HOLD]).size,48);assert.equal(M.NICHES.length,6);assert.equal(new Set(M.NICHES).size,6);
const sample=M.run(DEV[0],'compact');assert.deepEqual(sample,M.run(DEV[0],'compact'));
const state=C.state(),before=JSON.stringify(state);M.run(DEV[1],'weave');assert.equal(JSON.stringify(state),before);
function execute(seeds,split){
 const rows=[];let example=null;
 for(let i=0;i<seeds.length;i++){
  const seed=seeds[i],family=families[i%3],r=M.run(seed,family),row={seed,family,split,arms:{}};
  for(const [key,a] of Object.entries(r.arms)){
   assert.equal(a.attempts,12);assert.equal(a.trials.length,12);if(a.best){assert.equal(a.best.native.simulated,1);assert(C.validDescriptor(a.best.descriptor,3));}
   if(key==='C'){assert.equal(a.trials.slice(0,6).filter(x=>x.revision===0).length,6);assert.equal(new Set(a.trials.slice(0,6).map(x=>x.niche)).size,6);assert(a.nichesRetained.length<=6);assert(a.pareto.every(j=>a.trials[j].valid));if(a.best?.pass&&!example)example={seed,family,native:a.best.native,metrics:{score:a.best.score,utility:a.best.utility,novelty:a.best.novelty,niche:a.best.niche},archive:a.nichesRetained};}
   row.arms[key]={...a,best:a.best?Object.fromEntries(Object.entries(a.best).filter(([k])=>k!=='native')):null};
  }
  rows.push(row);
 }
 function summary(rs){return Object.fromEntries(['A','B','C'].map(k=>{const a=rs.map(r=>r.arms[k]),b=a.map(x=>x.best).filter(Boolean);
  return [k,{attempts:a.reduce((s,x)=>s+x.attempts,0),valid:a.reduce((s,x)=>s+x.valid,0),feasible:a.reduce((s,x)=>s+x.feasible,0),passing:a.reduce((s,x)=>s+x.passing,0),worldsPassing:b.filter(x=>x.pass).length,unique:a.reduce((s,x)=>s+x.unique,0),objectsTested:a.reduce((s,x)=>s+x.objectsTested,0),adjustments:a.reduce((s,x)=>s+x.adjustments,0),meanScore:avg(b.map(x=>x.score)),meanUtility:avg(b.map(x=>x.utility)),meanNovelty:avg(b.map(x=>x.novelty)),meanDiversity:avg(a.map(x=>x.diversity)),meanNiches:k==='C'?avg(a.map(x=>x.nichesRetained.length)):null,repelled:k==='C'?a.reduce((s,x)=>s+x.repelled,0):null}];}));}
 const overall=summary(rows),byFamily=Object.fromEntries(families.map(f=>[f,summary(rows.filter(r=>r.family===f))])),a=overall.A,b=overall.B,c=overall.C;
 const winsA=rows.filter(r=>(r.arms.C.best?.score||0)>(r.arms.A.best?.score||0)+1e-10).length,winsB=rows.filter(r=>(r.arms.C.best?.score||0)>(r.arms.B.best?.score||0)+1e-10).length;
 const gate={qualityA:c.worldsPassing>=a.worldsPassing&&c.meanScore>=a.meanScore+.03&&winsA>=.60*seeds.length,qualityB:c.worldsPassing>=b.worldsPassing-1&&c.meanScore>=b.meanScore-.02&&c.meanUtility>=b.meanUtility-.03,novelty:c.meanNovelty>=.12&&c.meanNovelty>=a.meanNovelty-.03&&c.meanNovelty>=b.meanNovelty-.03,
 diversity:c.meanDiversity>=.85*a.meanDiversity&&c.meanDiversity>=b.meanDiversity+.04&&c.unique>=.85*a.unique,families:Object.values(byFamily).every(x=>x.C.worldsPassing>=Math.max(x.A.worldsPassing,x.B.worldsPassing)-1)};
 return {overall,byFamily,winsA,winsB,gate,passed:Object.values(gate).every(Boolean),rows,example};
}
const dev=execute(DEV,'development'),hold=execute(HOLD,'holdout'),report={schema:'cain-lab-niche-proof/1',base:'e5f47258c37ccd70e03bd50bea302d9821c0c21e',developmentSeeds:DEV,holdoutSeeds:HOLD,budget:12,protocol:'A and B exact R1; C 6 native recipe/role/affine niches and 6 bounded revisions, archive one representative per niche, Pareto fronts and repulsion. Gate same or stricter R1; C noninferior B score -.02, utility -.03, novelty -.03, diversity +.04 vs B and >=85%A. No retuning, model external or live mutation.',development:{overall:dev.overall,byFamily:dev.byFamily,winsA:dev.winsA,winsB:dev.winsB,gate:dev.gate,passed:dev.passed},holdout:{overall:hold.overall,byFamily:hold.byFamily,winsA:hold.winsA,winsB:hold.winsB,gate:hold.gate,passed:hold.passed},rows:[...dev.rows,...hold.rows],promotion:false};
if(process.env.CAIN_PROOF){fs.mkdirSync(process.env.CAIN_PROOF,{recursive:true});fs.writeFileSync(path.join(process.env.CAIN_PROOF,'niche-evidence.json'),JSON.stringify(report));if(hold.example)fs.writeFileSync(path.join(process.env.CAIN_PROOF,'niche-example.json'),JSON.stringify(hold.example));}
console.log(JSON.stringify({development:report.development,holdout:report.holdout},null,2));
