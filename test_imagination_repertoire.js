/* Reproducible experiment. Run --dev first, then --hold after solver frozen. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),R=require('./imagination_repertoire'),C=require('./core');
const HOLD=Array.from({length:60},(_,i)=>234673+i*137),F=['compact','weave','balance'],KEYS=['A','B','C','D0','D'],avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const mode=process.argv[2];assert(['--dev','--hold'].includes(mode));const out=process.env.CAIN_PROOF||path.join(__dirname,'proof-r3');fs.mkdirSync(out,{recursive:true});
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),codeHash=sha(fs.readFileSync(path.join(__dirname,'imagination_repertoire.js')));
assert.equal(new Set([...R.TRAIN,...R.DEV,...HOLD]).size,108);
const model=R.train(),frozen=JSON.stringify(model),frozenHash=sha(frozen);
assert.equal(JSON.stringify(R.train()),frozen);assert.equal(model.trainSeeds.length,36);assert(Object.values(model.stats).flat(2).every(x=>x.n>0));
assert.equal(Object.values(model.stats).flat(2).reduce((s,x)=>s+x.n,0),36*12);
for(const f of F)for(let m=0;m<6;m++)assert.equal(new Set(R.variants(model,f,m)).size,2);
assert.throws(()=>R.run(R.TRAIN[0],'compact',model),/Training seed/);
assert.throws(()=>R.feedback(model,'compact',0,0,{score:NaN},0));
assert.throws(()=>R.feedback(model,'other',0,0,{score:1},0));
const state=C.state(),before=JSON.stringify(state);const a=R.run(R.DEV[0],'compact',model);assert.deepEqual(a,R.run(R.DEV[0],'compact',model));assert.equal(JSON.stringify(state),before);assert.equal(JSON.stringify(model),frozen);
const alone=R.routeProbe([],4);assert(alone.reachable);assert.equal(alone.stretch,1);
const wall=Array.from({length:11},(_,i)=>({x:0,z:(i-5)*.5,size:.35}));assert(!R.routeProbe(wall,4).reachable);
const manifest={schema:'cain-lab-r3-frozen/1',codeHash,testHash:sha(fs.readFileSync(__filename)),policySha256:frozenHash,trainSeeds:R.TRAIN,developmentSeeds:R.DEV,holdoutSeeds:HOLD,criterion:'same R2 gates (raw returned best including fallback, abstention zero) vs A/B, noninferior C quality and higher diversity, separate learned-vs-untrained criterion. Holdout never used to choose or adjust parameters. Automatic objective, not human feedback.'};
if(mode==='--dev'){fs.writeFileSync(path.join(out,'frozen-model.json'),frozen);fs.writeFileSync(path.join(out,'frozen-manifest.json'),JSON.stringify(manifest,null,2));}
else assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'frozen-manifest.json'),'utf-8')),manifest);
function summary(rows){return Object.fromEntries(KEYS.map(k=>{const aa=rows.map(r=>r.arms[k]),b=aa.map(x=>x.best).filter(x=>x?.pass),route=aa.map(x=>x.route).filter(Boolean);
 return [k,{attempts:aa.reduce((s,x)=>s+x.attempts,0),valid:aa.reduce((s,x)=>s+x.valid,0),feasible:aa.reduce((s,x)=>s+x.feasible,0),passing:aa.reduce((s,x)=>s+x.passing,0),worldsPassing:b.length,abstentions:rows.length-b.length,unique:aa.reduce((s,x)=>s+x.unique,0),objectsTested:aa.reduce((s,x)=>s+x.objectsTested,0),adjustments:aa.reduce((s,x)=>s+x.adjustments,0),meanScore:avg(aa.map(x=>x.best?.score||0)),meanUtility:avg(aa.map(x=>x.best?.utility||0)),meanNovelty:avg(aa.map(x=>x.best?.novelty||0)),acceptedOnlyScoreAllWorlds:avg(aa.map(x=>x.best?.pass?x.best.score:0)),meanDiversity:avg(aa.map(x=>x.diversity)),routesReachable:route.filter(x=>x.reachable).length,routeCoverage:avg(route.map(x=>x.coverage)),routeStretch:avg(route.map(x=>x.stretch).filter(Number.isFinite))}];}));}
function gates(overall,families,rows){
 const a=overall.A,b=overall.B,c=overall.C,d=overall.D,d0=overall.D0,winsA=rows.filter(r=>(r.arms.D.best?.score||0)>(r.arms.A.best?.score||0)+1e-10).length;
 const fixed={qualityA:d.worldsPassing>=a.worldsPassing&&d.meanScore>=a.meanScore+.03&&winsA>=.60*rows.length,qualityB:d.worldsPassing>=b.worldsPassing-1&&d.meanScore>=b.meanScore-.02&&d.meanUtility>=b.meanUtility-.03,
  novelty:d.meanNovelty>=.12&&d.meanNovelty>=a.meanNovelty-.03&&d.meanNovelty>=b.meanNovelty-.03,diversity:d.meanDiversity>=.85*a.meanDiversity&&d.meanDiversity>=b.meanDiversity+.04&&d.unique>=.85*a.unique,
  families:Object.values(families).every(x=>x.D.worldsPassing>=Math.max(x.A.worldsPassing,x.B.worldsPassing)-1)};
 const extra={vsR2Quality:d.worldsPassing>=c.worldsPassing-1&&d.meanScore>=c.meanScore-.02&&d.meanUtility>=c.meanUtility-.03,vsR2Diversity:d.meanDiversity>=c.meanDiversity+.02,learningGain:d.worldsPassing>=d0.worldsPassing&&d.meanScore>=d0.meanScore+.002&&d.meanDiversity>=d0.meanDiversity-.01,routeNoninferior:d.routesReachable>=c.routesReachable-1&&d.routeCoverage>=c.routeCoverage-.05};
 return {R2:fixed,R3:extra,passed:Object.values(fixed).every(Boolean)&&Object.values(extra).every(Boolean),winsA};
}
const seeds=mode==='--dev'?R.DEV:HOLD,rows=[],examples=[];
for(let i=0;i<seeds.length;i++){
 const seed=seeds[i],family=F[i%3],r=R.run(seed,family,model);assert.equal(JSON.stringify(model),frozen);
 for(const [k,x] of Object.entries(r.arms)){assert.equal(x.attempts,12);assert.equal(x.trials.length,12);if(x.best){assert.equal(x.best.native.simulated,1);assert(C.validDescriptor(x.best.descriptor,3));}if(k==='D'||k==='D0'){assert.equal(x.abstained,!x.best);assert(!x.best||x.best.pass);}}
 if(i<3)examples.push(r);
 rows.push({seed,family,arms:Object.fromEntries(Object.entries(r.arms).map(([k,x])=>[k,{...x,best:x.best?Object.fromEntries(Object.entries(x.best).filter(([n])=>n!=='native')):null}]))});
}
const overall=summary(rows),families=Object.fromEntries(F.map(f=>[f,summary(rows.filter(r=>r.family===f))])),gate=gates(overall,families,rows),rec={schema:'cain-lab-repertoire-proof/1',mode,manifest,overall,families,gate,promotion:false,rows};
fs.writeFileSync(path.join(out,mode.slice(2)+'-full.json'),JSON.stringify(rec));fs.writeFileSync(path.join(out,mode.slice(2)+'-examples.json'),JSON.stringify(examples));
console.log(JSON.stringify({mode,overall,gate,modelHash:frozenHash,codeHash},null,2));
