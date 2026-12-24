/* Explicit comparative review archive. No live graph, training, policy update or ranking. */
(function(root){
'use strict';
const M=typeof module!=='undefined'?require('./imagination'):root.CainImagination,R=typeof module!=='undefined'?require('./imagination_repertoire'):root.CainImaginationRepertoire;
const F=['compact','weave','balance'],CHOICES=['D0','D','abstain'],MAX=96,MAX_BYTES=1200000,MAX_REVISIONS=8;
const pins=Object.freeze({engine:'CAIN_Lab R3 repertoire',core_git_blob:'8755c1fc771ced24b105a62fe3cdaa1e2247e426',brain_git_blob:'527fbb97a4e42fede5960d3f883a3b7331bec1c0',imagination_git_blob:'30f1fb6bcc5e1479c4f273529476a9580a501d38',repertoire_git_blob:'c7415107b5ff34b03663b72d4cd4f78dd5139b1c'});
const fail=s=>{throw Error(s)},copy=x=>JSON.parse(JSON.stringify(x)),exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(a=>Object.hasOwn(x,a));
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),seedOk=x=>Number.isSafeInteger(x)&&x>=0&&x<=0xffffffff;
function canonical(x){if(x===null||typeof x==='boolean'||typeof x==='string')return JSON.stringify(x);if(typeof x==='number'&&Number.isFinite(x))return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';fail('Formato canônico inválido')}
async function hash(x){const data=new TextEncoder().encode(canonical(x));if(data.length>MAX_BYTES)fail('Limite de recibo');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')}
function geometry(objects){
 if(!Array.isArray(objects)||objects.length<1||objects.length>40||objects.some(o=>!exact(o,['kind','x','y','z','size','color','motion','phase'])||o.motion<0||o.motion>3||o.phase<0||o.phase>6.283))fail('Geometria nativa insuficiente');
 const a=M.strictProposal({objects,action:'add'}).objects.map(o=>({...o,color:o.color.toLowerCase()}));
 return a.sort((x,y)=>{const a=canonical(x),b=canonical(y);return a<b?-1:a>b?1:0});
}
function validatePolicy(p,seed){
 if(!exact(p,['schema','source','trainSeeds','stats'])||p.schema!=='cain-lab-repertoire-feedback/1'||p.source!=='automatic-synthetic-objective'||!Array.isArray(p.trainSeeds)||p.trainSeeds.length<12||p.trainSeeds.length>500||new Set(p.trainSeeds).size!==p.trainSeeds.length||p.trainSeeds.some(x=>!seedOk(x))||p.trainSeeds.includes(seed)||!exact(p.stats,F))fail('Política/proveniência inválida');
 let n=0;
 for(const f of F){
  if(!Array.isArray(p.stats[f])||p.stats[f].length!==6)fail('Política inválida');
  for(const row of p.stats[f]){
   if(!Array.isArray(row)||row.length!==4)fail('Política inválida');
   for(const s of row){if(!exact(s,['n','sum','passed'])||!Number.isSafeInteger(s.n)||s.n<0||!Number.isFinite(s.sum)||s.sum<-.5*s.n-1e-6||s.sum>1.35*s.n+1e-6||!Number.isSafeInteger(s.passed)||s.passed<0||s.passed>s.n)fail('Estatística de política inválida');n+=s.n}
  }
 }
 if(n!==p.trainSeeds.length*R.BUDGET)fail('Número de observações incompatível');
 return p;
}
async function arm(best,f,policy){
 if(!best||best.valid!==true||best.feasible!==true||best.pass!==true||!Number.isInteger(best.index)||best.index<0||best.index>=12||best.motif!==R.MOTIFS[best.index%6]||best.variant!==R.variants(policy,f,best.index%6)[Math.floor(best.index/6)]||!best.native||best.native.schema!=='cain-lab-imagination-sandbox/1'||best.native.simulated!==1||best.native.cycle!==1)fail('Braço sem melhor proposta nativa viável/proveniência');
 const objects=geometry(best.native.objects),object_sha256=await hash(objects);
 return {index:best.index,motif:best.motif,variant:best.variant,objects,object_sha256}
}
const prepared=new WeakSet();
function deepFreeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))deepFreeze(v);Object.freeze(x)}return x}
async function preparePair(report){
 if(!report||report.schema!=='cain-lab-repertoire-report/1'||report.scope!=='synthetic experimental sandbox, never changes active session; projection route is a proxy, not game'||!seedOk(report.seed)||!F.includes(report.family)||report.training?.source!=='automatic-synthetic-objective')fail('Relatório nativo sintético exigido');
 const seed=report.seed,family=report.family,policy=copy(validatePolicy(report.training.policy,seed)),base=copy(report.arms?.D0?.best??null),candidate=copy(report.arms?.D?.best??null);const psha=await hash(policy);
 const D0=await arm(base,family,null),D=await arm(candidate,family,policy);
 if(D0.object_sha256===D.object_sha256)fail('Propostas equivalentes: abstenção de comparação');
 const pair={schema:'cain.review.pair/1',pins:{...pins},seed,family,policy_sha256:psha,D0,D};
 const id=await hash({schema:pair.schema,pins:pair.pins,seed,family,policy_sha256:psha,D0:D0.object_sha256,D:D.object_sha256});
 const result=deepFreeze({id,pair});prepared.add(result);return result
}
async function verifyPair(pair,id){
 if(!exact(pair,['schema','pins','seed','family','policy_sha256','D0','D'])||pair.schema!=='cain.review.pair/1'||canonical(pair.pins)!==canonical(pins)||!seedOk(pair.seed)||!F.includes(pair.family)||!hex(pair.policy_sha256)||!hex(id))fail('Proveniência/forma de par inválida');
 for(const name of ['D0','D']){
  const a=pair[name];if(!exact(a,['index','motif','variant','objects','object_sha256'])||!Number.isInteger(a.index)||a.index<0||a.index>=12||a.motif!==R.MOTIFS[a.index%6]||!Number.isInteger(a.variant)||a.variant<0||a.variant>3||!hex(a.object_sha256))fail('Braço inválido');
  if(name==='D0'&&a.variant!==R.variants(null,pair.family,a.index%6)[Math.floor(a.index/6)])fail('Controle fixo incoerente');
  const o=geometry(a.objects);if(canonical(o)!==canonical(a.objects)||await hash(o)!==a.object_sha256)fail('Digest de geometria inválido');
 }
 if(pair.D0.object_sha256===pair.D.object_sha256||await hash({schema:pair.schema,pins:pair.pins,seed:pair.seed,family:pair.family,policy_sha256:pair.policy_sha256,D0:pair.D0.object_sha256,D:pair.D.object_sha256})!==id)fail('Identidade de comparação inválida');
}
function verifyHistory(h){if(!Array.isArray(h)||h.length<1||h.length>MAX_REVISIONS||h.some((v,i)=>!CHOICES.includes(v)||i&&v===h[i-1]))fail('Histórico de correções inválido')}
function parse(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)fail('Arquivo de revisão excede limite');
 // Accept only exact canonical JSON from export. Extra whitespace and duplicate keys are refused.
 let data;try{data=JSON.parse(text)}catch{fail('JSON inválido')}
 if(JSON.stringify(data)!==text)fail('Recibo não está na forma exportada ou possui chaves ambíguas');
 return data;
}
function createLedger(){
 let entries=new Map,rev=0;
 const get=p=>{const v=entries.get(p.id);return v?{choice:v.history.at(-1),revisions:v.history.length,origin:v.origin}:null};
 function record(p,choice,{correct=false,expected=null}={}){
  if(!prepared.has(p)||!CHOICES.includes(choice))fail('Par previamente validado exigido');
  const existing=entries.get(p.id);
  if(existing&&canonical(existing.pair)!==canonical(p.pair))fail('Conflito de metadados do par');
  if(existing&&existing.origin!=='local-native-review')fail('Recibo importado é arquivo, não avaliação local autenticada');
  if(existing&&existing.history.at(-1)===choice)return{state:'duplicate_ignored',...get(p)};
  if(existing&&(!correct||expected!==existing.history.at(-1)))fail('Correção explícita da preferência anterior exigida');
  if(existing&&existing.history.length>=MAX_REVISIONS||!existing&&entries.size>=MAX)fail('Limite do registro');
  const value={id:p.id,pair:copy(p.pair),history:existing?[...existing.history,choice]:[choice],origin:'local-native-review'};
  const next=new Map(entries);next.set(p.id,value);
  if(new TextEncoder().encode(canonical([...next.values()])).length>MAX_BYTES-4096)fail('Limite de armazenamento do registro');
  entries=next;rev++;return{state:existing?'corrected':'recorded',...get(p)}
 }
 function summary(){
  const counts={D0:0,D:0,abstain:0,imported:0};let revisions=0;
  for(const e of entries.values()){counts[e.history.at(-1)]++;revisions+=e.history.length-1;if(e.origin==='imported-unverified')counts.imported++}
  return{distinctPairs:entries.size,counts,revisions,trainingAllowed:false,promotionAllowed:false,reason:'Preferência subjetiva, sem efeito no treino/ranking; R11 reprovado.'}
 }
 async function exportText(){
  const body={schema:'cain.review.ledger/1',scope:'subjective-review-only; integrity-not-authentication',entries:[...entries.values()].sort((a,b)=>a.id.localeCompare(b.id))};
  const out=JSON.stringify({...body,sha256:await hash(body)});if(new TextEncoder().encode(out).length>MAX_BYTES)fail('Arquivo excede limite');return out
 }
 async function importText(text){
  const version=rev,data=parse(text);
  if(!exact(data,['schema','scope','entries','sha256'])||data.schema!=='cain.review.ledger/1'||data.scope!=='subjective-review-only; integrity-not-authentication'||!Array.isArray(data.entries)||data.entries.length>MAX||!hex(data.sha256))fail('Recibo incompatível');
  const body={schema:data.schema,scope:data.scope,entries:data.entries};if(await hash(body)!==data.sha256)fail('Hash do recibo divergente');
  const next=new Map(entries),seen=new Set;let added=0;
  for(const e of data.entries){
   if(!exact(e,['id','pair','history','origin'])||!['local-native-review','imported-unverified'].includes(e.origin)||seen.has(e.id))fail('Registro duplicado/inválido');
   seen.add(e.id);await verifyPair(e.pair,e.id);verifyHistory(e.history);
   const old=next.get(e.id);
   if(old){if(canonical(old.pair)!==canonical(e.pair)||canonical(old.history)!==canonical(e.history))fail('Históricos conflitantes; nada importado');continue}
   next.set(e.id,{id:e.id,pair:copy(e.pair),history:[...e.history],origin:'imported-unverified'});added++;
  }
  if(next.size>MAX||new TextEncoder().encode(canonical([...next.values()])).length>MAX_BYTES-4096)fail('Limite de armazenamento do registro');
  if(version!==rev)fail('Registro alterado durante importação; repita a revisão');
  if(added){entries=next;rev++}return {state:'imported_archive_only',added,...summary()};
 }
 return Object.freeze({record,get,summary,exportText,importText});
}
const api={preparePair,createLedger};
if(typeof module!=='undefined')module.exports=api;else root.CainReviewLedger=api;
})(globalThis);
