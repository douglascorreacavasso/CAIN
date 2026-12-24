const C=require('./core'),B=require('./brain'),M=require('./imagination'),R=require('./imagination_repertoire'),L=require('./imagination_review_ledger'),fs=require('node:fs'),{createHash}=require('node:crypto'),{performance}=require('node:perf_hooks');
const hash=b=>createHash('sha256').update(b).digest('hex'),canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}',clone=structuredClone;
const checks={},check=(k,v)=>{checks[k]=Boolean(v);if(!v)throw Error(k)},refuse=async fn=>{try{await fn();return false}catch{return true}};
const F=['compact','weave','balance'],start=performance.now();
function policy(seedOffset=0){
 const p=R.freshPolicy();p.trainSeeds=Array.from({length:12},(_,i)=>9100000+seedOffset+31*i);
 for(let i=0;i<12;i++)for(let round=0;round<2;round++)for(let m=0;m<6;m++){
  let v=(Math.floor(i/3)+m+2*round)%4;
  R.feedback(p,F[i%3],m,v,{score:.42+.03*((i+m+v)%8),utility:.67+.02*v,pass:(i+m+v)%4!==0},.22+.03*v)
 }
 return p
}
function nativeObjects(seed,form){
 // Own authored geometry, no donor generation, media, audio, model, or previous fixture.
 const objects=Array.from({length:6},(_,i)=>({kind:['cube','sphere','ring','pyramid','line','spark'][i],x:(i%3-1)*1.2+form*.23,y:Math.floor(i/3)*1.1-.55,z:form?(i%2?.75:-.75):.15*(i%2),size:.22+.02*(i%3),color:form?'#d2a34b':'#3dbaac',motion:0,phase:0}));
 const q=M.strictProposal({objects,title:'QA authorial geometry',action:'add'}),s=C.state(),item=B.commit(s,q,{seed,mode:'architecture',source:null,action:'add',pressure:0,command:'review-ledger-qa'},'procedural',true);
 check('native_sandbox_'+seed+'_'+form,s.cycle===1&&B.brain(s).simulated===1&&item.preview.length===objects.length);
 return{schema:'cain-lab-imagination-sandbox/1',objects:item.preview,simulated:1,cycle:1}
}
function report(seed,p,swap=false){
 const family=F[seed%3],row=0,motif=R.MOTIFS[row],mk=(variant,native)=>({index:row,motif,variant,valid:true,pass:true,feasible:true,native});
 return{schema:'cain-lab-repertoire-report/1',scope:'synthetic experimental sandbox, never changes active session; projection route is a proxy, not game',seed,family,training:{source:'automatic-synthetic-objective',policy:p},arms:{D0:{best:mk(R.variants(null,family,row)[0],nativeObjects(seed,swap?1:0))},D:{best:mk(R.variants(p,family,row)[0],nativeObjects(seed,swap?0:1))}}}
}
(async()=>{
 const p=policy(),p0=canonical(p),live=C.state();B.brain(live);const live0=canonical(live);
 const raw=report(9200001,p),original=canonical(raw),pair=await L.preparePair(raw),ledger=L.createLedger();
 check('native_pair_fingerprint',/^[a-f0-9]{64}$/.test(pair.id)&&pair.pair.D0.object_sha256!==pair.pair.D.object_sha256);
 check('pair_deep_frozen',Object.isFrozen(pair.pair.D.objects[0]));
 check('first_preference',ledger.record(pair,'D0').state==='recorded'&&ledger.summary().counts.D0===1);
 const reversed=clone(raw);reversed.arms.D0.best.native.objects.reverse();reversed.arms.D.best.native.objects.reverse();const again=await L.preparePair(reversed);
 check('order_deduplicated',again.id===pair.id&&ledger.record(again,'D0').state==='duplicate_ignored'&&ledger.summary().distinctPairs===1);
 check('contradiction_rejected',await refuse(()=>ledger.record(pair,'D'))&&ledger.summary().counts.D0===1);
 check('stale_correction_rejected',await refuse(()=>ledger.record(pair,'D',{correct:true,expected:'abstain'})));
 check('explicit_correction_no_duplicate',ledger.record(pair,'D',{correct:true,expected:'D0'}).state==='corrected'&&ledger.summary().counts.D===1&&ledger.summary().distinctPairs===1&&ledger.summary().revisions===1);
 const raw2=report(9200002,p),pair2=await L.preparePair(raw2);check('separate_seed_different_context',pair2.id!==pair.id);ledger.record(pair2,'abstain');check('abstention_separate',ledger.summary().counts.abstain===1&&ledger.summary().distinctPairs===2);
 const raw3=report(9200001,policy(900)),pair3=await L.preparePair(raw3);check('policy_digest_changes_pair',pair3.id!==pair.id&&pair3.pair.policy_sha256!==pair.pair.policy_sha256);
 const equal=clone(raw);equal.arms.D.best.native.objects=clone(equal.arms.D0.best.native.objects);check('identical_candidates_abstain',await refuse(()=>L.preparePair(equal)));
 const bad=clone(raw);bad.arms.D.best.native.cycle=2;check('no_native_sandbox_abstain',await refuse(()=>L.preparePair(bad)));
 const invalid=clone(raw);invalid.arms.D.best.pass=false;check('nonfeasible_abstain',await refuse(()=>L.preparePair(invalid)));
 const leakage=clone(raw);leakage.seed=leakage.training.policy.trainSeeds[0];check('train_seed_reuse_refused',await refuse(()=>L.preparePair(leakage)));
 const wrong=clone(raw);wrong.arms.D0.best.variant=2;check('incorrect_fixed_control_refused',await refuse(()=>L.preparePair(wrong)));
 const badPolicy=clone(raw);badPolicy.training.policy.stats.compact[0][0].n++;check('policy_count_incoherent_refused',await refuse(()=>L.preparePair(badPolicy)));
 check('unprepared_pair_refused',await refuse(()=>ledger.record(clone(pair),'D')));
 const exported=await ledger.exportText(),restored=L.createLedger(),imp=await restored.importText(exported);
 check('archive_restored',imp.added===2&&restored.summary().counts.D===1&&restored.summary().counts.abstain===1&&restored.summary().counts.imported===2);
 check('reimport_idempotent',(await restored.importText(exported)).added===0&&restored.summary().distinctPairs===2);
 check('import_cannot_retrain_or_overwrite',await refuse(()=>restored.record(pair,'D0',{correct:true,expected:'D'}))&&restored.summary().trainingAllowed===false);
 const conflict=L.createLedger();conflict.record(pair,'D0');const c0=await conflict.exportText();check('conflict_import_atomic',await refuse(()=>conflict.importText(exported))&&await conflict.exportText()===c0);
 const tamper=JSON.parse(exported);tamper.entries[0].history[0]='abstain';check('tamper_hash_refused',await refuse(()=>restored.importText(JSON.stringify(tamper))));
 const nested=JSON.parse(exported);nested.entries[0].pair.D.objects[0].x+=.02;const {sha256,...body}=nested;nested.sha256=hash(canonical(body));check('rehashed_geometry_tamper_refused',await refuse(()=>restored.importText(JSON.stringify(nested))));
 check('duplicated_json_key_refused',await refuse(()=>restored.importText(exported.replace('{"schema":','{"schema":"bad","schema":'))));
 check('oversized_import_refused',await refuse(()=>restored.importText(' '.repeat(1200001))));
 const next=L.createLedger();next.record(pair3,'D0');const nextText=await next.exportText(),pending=ledger.importText(nextText);ledger.record(pair2,'D0',{correct:true,expected:'abstain'});check('concurrent_import_revision_refused',await refuse(()=>pending)&&ledger.summary().distinctPairs===2);
 check('policy_report_live_intact',canonical(p)===p0&&canonical(raw)===original&&canonical(live)===live0);
 check('never_promote_or_train',ledger.summary().trainingAllowed===false&&ledger.summary().promotionAllowed===false);
 const proof={schema:'cain.review.ledger.qa/1',checks,elapsed_seconds:(performance.now()-start)/1000,summary:ledger.summary(),archived:restored.summary(),source_sha256:Object.fromEntries(['imagination_review_ledger.js','imagination_ui.js','lab.html','core.js','brain.js','imagination.js','imagination_repertoire.js'].map(f=>[f,hash(fs.readFileSync(f))])),limits:'Native objects strictProposal+Brain.commit isolated, 12 invented training-seed IDs and 144 synthetic R.feedback events for policy contract only; no donor/audio generation, ranking, creative benchmark, GUI, real training or promotion.'};
 fs.writeFileSync('proof-review-r12.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:Object.values(checks).filter(Boolean).length,checks,elapsed:proof.elapsed_seconds,summary:proof.summary}));
})().catch(e=>{console.error(e);process.exitCode=1});
