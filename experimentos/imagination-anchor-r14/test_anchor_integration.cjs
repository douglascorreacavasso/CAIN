'use strict';
const assert=require('assert').strict,fs=require('fs'),path=require('path'),crypto=require('crypto');
const C=require('../../core'),Brain=require('../../brain'),M=require('../../imagination'),R=require('./anchor_composition_r14.cjs');
const checks={},rows={},sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function verify(k,ok){checks[k]=Boolean(ok);}
const cols=['#cc4a59','#4389cb','#8a9850'];
const a=['sphere','cube','ring','pyramid'],b=['cube','ring','line','spark'],object=(kind,x,y,z,color,size=.12)=>({kind,x,y,z,color,size,motion:.2,phase:.1});
const obj=[object(a[0],-2,0,0,cols[0]),object(a[1],-2.55,.42,0,cols[0]),object(a[2],-2.55,-.42,0,cols[0]),object(a[3],-2.5,0,.42,cols[0]),object(b[0],2,0,0,cols[1]),object(b[1],2.55,.42,0,cols[1]),object(b[2],2.55,-.42,0,cols[1]),object(b[3],2.50,0,.42,cols[1]),...Array.from({length:6},(_,i)=>object('line',-2+4*(i+1)/7,0,0,cols[2],.1))];
const q={title:'Authorial geometry QA 9741211',action:'add',objects:obj},f={schema:'cain.anchored-composition/1',seed:9741211,sourceRoles:[a,b],obstacles:[{x:0,y:1,z:0,r:.25}]};
const unrelated=C.state();Brain.brain(unrelated);const live=JSON.stringify(unrelated);
const nativeCommit=Brain.commit,nativeStrict=M.strictProposal;let calls=0,strict=0;
Brain.commit=function(...args){calls++;verify('native_commit_isolation_and_simulation',args[0]!==unrelated&&args[4]===true&&args[0].cycle===0);return nativeCommit(...args)};
M.strictProposal=function(...args){strict++;return nativeStrict(...args)};
function run(k,p,c,success,reason){
 const before=calls,s0=strict,p0=JSON.stringify(p),c0=JSON.stringify(c),receipt=R.commitAnchoredProposal(p,c);
 verify(k,receipt.accepted===success&&receipt.nativeCommitted===success&&calls-before===(success?1:0)&&receipt.reason===reason&&receipt.promotionAllowed===false&&receipt.persistentLearning===false&&JSON.stringify(p)===p0&&JSON.stringify(c)===c0&&(!success||strict===s0+1&&receipt.cycle===1&&receipt.simulated===1&&receipt.preview.length===14));
 rows[k]={reason:receipt.reason,nativeCommitted:receipt.nativeCommitted,route:receipt.route,cycle:receipt.cycle};return receipt;
}
try{
 const base=run('native_connected',q,f,true,'connected_native_sandbox');verify('receipt_frozen',Object.isFrozen(base)&&Object.isFrozen(base.preview[0])&&Object.isFrozen(base.route));
 const rotated=o=>({...o,x:-o.y+.21,y:o.x-.1,z:o.z+.2});
 const r=run('rotated_z_same_scene',{...q,objects:obj.map(rotated)},{...f,obstacles:f.obstacles.map(rotated)},true,'connected_native_sandbox');
 verify('rotation_same_geometry',Math.abs(r.route.maxStep-base.route.maxStep)<1e-8&&Math.abs(r.route.minClear-base.route.minClear)<1e-8);
 const ry=o=>({...o,x:o.z+.15,y:o.y-.12,z:-o.x+.11});
 const r2=run('rotated_y_same_scene',{...q,objects:obj.map(ry)},{...f,obstacles:f.obstacles.map(ry)},true,'connected_native_sandbox');
 verify('rotation_y_same_geometry',Math.abs(r2.route.maxStep-base.route.maxStep)<1e-8&&Math.abs(r2.route.minClear-base.route.minClear)<1e-8);
 run('reorder_and_color_case',{...q,objects:obj.map(o=>({...o,color:o.color.toUpperCase()})).reverse()},f,true,'connected_native_sandbox');
 for(const [k,shift] of [['left',cols[0]],['right',cols[1]],['both','both']])run('detached_'+k,{...q,objects:obj.map(o=>o.color===shift||shift==='both'&&o.color!==cols[2]?{...o,y:o.y+1.4}:o)},f,false,'anchor_route_rejected');
 run('continuous_obstacle',q,{...f,obstacles:[{x:0,y:0,z:0,r:.12}]},false,'anchor_route_rejected');
 run('remove_source',{...q,objects:obj.slice(4)},f,false,'typed_groups_invalid');
 run('duplicate_anchor_role',{...q,objects:obj.map((o,i)=>i===1?{...o,kind:a[0]}:o)},f,false,'typed_groups_invalid');
 run('wrong_connector_kind',{...q,objects:obj.map((o,i)=>i===8?{...o,kind:'spark'}:o)},f,false,'typed_groups_invalid');
 run('native_out_of_bounds',{...q,objects:obj.map((o,i)=>i===0?{...o,z:4.3}:o)},f,false,'native_validation');
 run('refuse_replace',{...q,action:'replace'},f,false,'proposal_action');
 run('refuse_unknown_contract_override',q,{...f,maxStep:99},false,'contract_invalid');
 run('refuse_nan_obstacle',q,{...f,obstacles:[{x:NaN,y:0,z:0,r:.1}]},false,'contract_invalid');
 const q2={...q,title:'another independent session'},f2={...f,seed:9741212};run('fresh_independent_repeat',q2,f2,true,'connected_native_sandbox');
 verify('unrelated_state_unchanged',JSON.stringify(unrelated)===live);
 // Generic native engine remains usable; use plain authored single cube, not run/donors/holdout.
 const generic=M.strictProposal({title:'Generic unaffected',action:'add',objects:[object('cube',0,0,0,'#abcdef')]});
 const sg=C.state(),item=nativeCommit(sg,generic,{seed:9741213,mode:'architecture',source:null,action:'add',pressure:0,command:'generic-regression'},'procedural',true);
 verify('generic_native_regression',sg.cycle===1&&item.count===1&&item.preview[0].kind==='cube');
}finally{Brain.commit=nativeCommit;M.strictProposal=nativeStrict;}
const root=path.join(__dirname,'../..'),sources=Object.fromEntries(['core.js','brain.js','imagination.js','imagination_repertoire.js','imagination_review_ledger.js'].map(f=>[f,sha(fs.readFileSync(path.join(root,f)))]));
const pinned={core:'61fe781cb85de887d1e4b7871e3121a4a9b0ed38976b2dc80e619e20fbd08c9e',brain:'de0003d314a562908e904c3aed91792789a5f8e20d472610525995a4b9de55f2',imagination:'ace8445c2fd392c22527b63a8a5a4e5054cfde95a9787eca08bcbeffb86a9a6b',ledger:'073a07b63cd9ca62f00e6f667ef47aec4110a65da668775b519b821526edb996',repertoire:'3028ad9058c8a1b31e90a48de98270f950f66f0fe1d877e2aa7b5b3cd9bca8ef'};
verify('native_and_R12_pins_unchanged',sources['core.js']===pinned.core&&sources['brain.js']===pinned.brain&&sources['imagination.js']===pinned.imagination&&sources['imagination_review_ledger.js']===pinned.ledger&&sources['imagination_repertoire.js']===pinned.repertoire);
const out={schema:'cain-r14-anchored-native-entrypoint/1',source:'1b75a15fd28ba3b90123994e65520c25048e88d5',prior_receipt_sha256:'eba09563e762e82f6c1a6913d4babb81c793c1606195ea882a183f05a069b0dd',seeds:[9741211,9741212,9741213],checks,passed:Object.values(checks).filter(Boolean).length,total:Object.keys(checks).length,native_strict_calls:strict,native_anchored_commit_calls:calls,rows,source_sha256:{...sources,...Object.fromEntries(['anchor_composition_r14.cjs','anchor_route_guard.cjs','test_anchor_integration.cjs','R14-ENTRYPOINT.md'].map(f=>[f,sha(fs.readFileSync(path.join(__dirname,f)))]))},scope:'Explicit restricted geometry sandbox integration. Native isolated commits update only temporary internal state, no persistent learning, no user/live state, no R13 holdout, media, donor generation, training experiment, feedback, old metrics replay, external calls or promotion. Not universal pose/creativity validation or game physics.'};
fs.writeFileSync(path.join(__dirname,'BIM-CAIN-R14-ANCHOR-ENTRYPOINT.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out,null,2));if(out.passed!==out.total)process.exitCode=1;

