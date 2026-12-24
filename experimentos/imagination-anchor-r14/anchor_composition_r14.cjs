'use strict';
/** Explicit native opt-in entrypoint for R13-style anchored geometry only.
 * No caller/live state, no media, ranking, persistence or promotion. */
const C=require('../../core'),Brain=require('../../brain'),M=require('../../imagination'),{anchorRoute}=require('./anchor_route_guard.cjs');
const colors=['#cc4a59','#4389cb','#8a9850'],schema='cain.anchored-composition/1';
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const bounded=(x,limit)=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=limit;
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const deepFreeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))deepFreeze(v);Object.freeze(o);}return o};
function contract(raw){
 if(!exact(raw,['schema','seed','sourceRoles','obstacles'])||raw.schema!==schema||!Number.isSafeInteger(raw.seed)||raw.seed<1||raw.seed>2147483647||!Array.isArray(raw.sourceRoles)||raw.sourceRoles.length!==2||raw.sourceRoles.some(r=>!Array.isArray(r)||r.length!==4||new Set(r).size!==4||r.some(k=>!C.TYPES.includes(k)))||!Array.isArray(raw.obstacles)||raw.obstacles.length>32||raw.obstacles.some(o=>!exact(o,['x','y','z','r'])||!['x','y','z'].every(k=>bounded(o[k],4.2))||!bounded(o.r,3)||o.r<=0))return null;
 return {spec:{seed:raw.seed},sources:raw.sourceRoles.map(r=>({roles:r.map(kind=>({kind}))})),obstacles:raw.obstacles.map(o=>({...o}))};
}
function validateGroups(o,f){
 if(o.length!==14)return false;
 for(let j=0;j<2;j++){
  const group=o.filter(p=>p.color===colors[j]).map(p=>p.kind).sort(),roles=f.sources[j].roles.map(p=>p.kind).sort();
  if(!same(group,roles))return false;
 }
 const connectors=o.filter(p=>p.color===colors[2]);return connectors.length===6&&connectors.every(p=>p.kind==='line');
}
function commitAnchoredProposal(rawProposal,rawContract){
 const blank={schema:'cain.anchored-receipt/1',accepted:false,nativeCommitted:false,cycle:0,simulated:0,preview:null,route:null,promotionAllowed:false,persistentLearning:false};
 const fail=(reason,extra={})=>deepFreeze({...blank,...extra,reason});
 let f,q;
 try{f=contract(rawContract);}catch{return fail('contract_invalid');}
 if(!f)return fail('contract_invalid');
 if(!rawProposal||rawProposal.action!=='add')return fail('proposal_action');
 try{q=M.strictProposal(rawProposal);}catch{return fail('native_validation');}
 q.objects=q.objects.map(o=>({...o,color:o.color.toLowerCase()}));
 if(!validateGroups(q.objects,f))return fail('typed_groups_invalid');
 const route=anchorRoute(q.objects,f);
 if(!route.pass)return fail('anchor_route_rejected',{route});
 // Deliberately create a fresh isolated sandbox only after successful native+route checks.
 // Brain.commit mutates its local sandbox (including simulated graph/weights); it is not returned/persisted.
 const s=C.state();let item;
 try{item=Brain.commit(s,q,{seed:f.spec.seed,mode:'architecture',source:null,action:'add',pressure:0,command:'anchored-composition-r14'},'procedural',true);}
 catch{return fail('native_commit_failed',{route});}
 const after={nativeCommitted:true,cycle:s.cycle,simulated:Brain.brain(s).simulated};
 const post=anchorRoute(item.preview,f);
 if(s.cycle!==1||after.simulated!==1||s.objects.length!==14||!validateGroups(item.preview,f)||!same(q.objects,item.preview)||!post.pass)return fail('native_postcondition',{...after,route:post});
 return deepFreeze({...blank,...after,accepted:true,reason:'connected_native_sandbox',route:post,preview:item.preview.map(o=>({...o}))});
}
module.exports=Object.freeze({commitAnchoredProposal});

