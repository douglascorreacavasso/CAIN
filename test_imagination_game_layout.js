'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),L=require('./imagination_game_layout'),C=require('./core'),R=require('./imagination_repertoire');
const mode=process.argv[2];assert(['--train','--hold'].includes(mode));const out=process.env.CAIN_PROOF||path.join(__dirname,'proof-r4');fs.mkdirSync(out,{recursive:true});
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),files=['core.js','brain.js','imagination.js','imagination_niches.js','imagination_repertoire.js','imagination_game_layout.js','test_imagination_game_layout.js'];
const hashes=Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(__dirname,f)))]));
const prevHold=Array.from({length:60},(_,i)=>234673+i*137),all=[...L.TRAIN,...L.CAL,...L.HOLD,...R.TRAIN,...R.DEV,...prevHold];
assert.equal(new Set(all).size,all.length);assert(!L.HOLD_F.some(f=>L.TRAIN_F.includes(f)));
for(const f of [...L.TRAIN_F,...L.HOLD_F])assert(L.staticRoute(L.room(700001,f)).length>0);
const world=L.room(700003,'passage'),base=L.staticRoute(world);
const invalid=L.judge([{x:0,z:0,size:10,kind:'sphere'}],world,base);assert.equal(invalid.valid,false);assert.equal(invalid.utility,0);
const model=L.train(),fixed=JSON.stringify(model),manifest={schema:'cain-lab-r4-freeze/1',hashes,modelSHA256:sha(fixed),trainSeeds:L.TRAIN,calibrationSeeds:L.CAL,holdoutSeeds:L.HOLD,trainFamilies:L.TRAIN_F,holdoutFamilies:L.HOLD_F,
gate:'same 12 proposals; valid routes >= baseline, no regression on valid baseline, utility delta >=.02 with paired bootstrap lower >0; changeCoverage >=.15; diversity >=.95 baseline and coverage within -.03; every held-out family noninferior valid routes and positive mean utility gain. Never promote from proxy alone.'};
assert.deepEqual(model,L.train());assert.throws(()=>L.evaluate(L.TRAIN[0],L.HOLD_F[0],model));assert.throws(()=>L.evaluate(L.HOLD[0],L.TRAIN_F[0],model));
if(mode==='--train'){fs.writeFileSync(path.join(out,'model.json'),fixed);fs.writeFileSync(path.join(out,'frozen.json'),JSON.stringify(manifest,null,2));console.log(JSON.stringify({modelSHA256:manifest.modelSHA256,trainPairs:model.trainPairs,trainWorlds:model.trainSeeds.length,calibrationWorlds:model.calibration.length,calibrationAccepted:model.calibrationAccepted,margin:model.margin}));}
else{
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'frozen.json'),'utf8')),manifest);
 assert.equal(fs.readFileSync(path.join(out,'model.json'),'utf8'),fixed);
 const rows=[];for(let i=0;i<L.HOLD.length;i++){const r=L.evaluate(L.HOLD[i],L.HOLD_F[i%2],model);assert(r.candidatesSame&&r.attempts===12);assert.equal(JSON.stringify(model),fixed);for(const k of ['baseline','learned'])if(r[k].native)assert.equal(r[k].native.simulated,1);rows.push(r);}
 const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
 const summary=a=>Object.fromEntries(['baseline','learned'].map(k=>{const r=a.map(x=>x[k]),valid=r.filter(x=>x.valid),ds=[];for(let i=0;i<r.length;i++)for(let j=0;j<i;j++)if(r[i].native&&r[j].native)ds.push(C.shapeDistance(r[i].native.descriptor,r[j].native.descriptor));
  return [k,{attempts:a.length*12,worlds:a.length,valid:valid.length,utility:mean(r.map(x=>x.utility)),coverage:mean(r.map(x=>x.coverage)),stretchValid:valid.length?mean(valid.map(x=>x.stretch)):null,interactionKinds:mean(r.map(x=>x.interactionKinds)),selectionDiversity:ds.length?mean(ds):0}];}));
 const overall=summary(rows),families=Object.fromEntries(L.HOLD_F.map(f=>[f,summary(rows.filter(x=>x.family===f))])),changes=rows.filter(r=>r.changeAccepted).length,deltas=rows.map(r=>r.learned.utility-r.baseline.utility),
 rng=C.rng(827331),bootstrap=Array.from({length:3000},()=>mean(Array.from({length:deltas.length},()=>deltas[Math.floor(rng()*deltas.length)]))).sort((a,b)=>a-b),ci=[bootstrap[74],bootstrap[2924]],regressions=rows.filter(x=>x.baseline.valid&&!x.learned.valid).length,b=overall.baseline,d=overall.learned;
 const gates={valid:d.valid>=b.valid,zeroValidRegressions:regressions===0,utilityGain:d.utility>=b.utility+.02&&ci[0]>0,coverage:changes/rows.length>=.15,diversity:d.selectionDiversity>=.95*b.selectionDiversity,spaceCoverage:d.coverage>=b.coverage-.03,families:Object.values(families).every(x=>x.learned.valid>=x.baseline.valid&&x.learned.utility>x.baseline.utility)};
 const rec={schema:'cain-lab-r4-proof/1',manifest,overall,families,changes,abstainedFromChange:rows.length-changes,regressions,gates,passed:Object.values(gates).every(Boolean),promotion:false,delta:{mean:mean(deltas),ci,wins:deltas.filter(x=>x>1e-12).length,losses:deltas.filter(x=>x<-1e-12).length,ties:deltas.filter(x=>Math.abs(x)<=1e-12).length},rows};
 fs.writeFileSync(path.join(out,'holdout-full.json'),JSON.stringify(rec));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(Object.fromEntries(Object.entries(rec).filter(([k])=>k!=='rows')),null,2));console.log(JSON.stringify(Object.fromEntries(Object.entries(rec).filter(([k])=>!['rows','manifest'].includes(k))),null,2));
}
