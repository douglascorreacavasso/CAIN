'use strict';
// Local experimental entry point; deliberately has no promotion or stable-state write operation.
const fs=require('node:fs'),R=require('./world-r15.cjs'),I=require('./independent-verify.cjs');
const [input,dir]=process.argv.slice(2);
function save(file,obj){fs.writeFileSync(file,JSON.stringify(obj,null,2)+'\n',{flag:'wx'});}
function main(){
 if(!input||!dir||process.argv.length!==4)throw Error('node explore.cjs fila.json pasta-experimental-existente');
 if(fs.statSync(input).size>1048576)throw Error('fila grande');
 const q=JSON.parse(fs.readFileSync(input,'utf8'));
 if(!Array.isArray(q)||q.length<1||q.length>24)throw Error('1–24 experimentos por lote; novos lotes permitidos');
 let prev=new Set(),shapes=new Set(),ids=new Set();
 // Ledger immutable, one directory per sandbox; reserve/replay not validation.
 for(const name of fs.readdirSync(dir).filter(n=>/^receipt-[0-9a-f]{64}\.json$/.test(n))){
  const p=JSON.parse(fs.readFileSync(dir+'/'+name));prev.add(p.key);shapes.add(p.worldHash);ids.add(p.seed);for(const t of p.trials)ids.add(t.seed);
 }
 const rows=[];
 for(const j of q){
  if(typeof j.hypothesis!=='string'||!j.hypothesis.trim()||j.hypothesis.length>500||typeof j.protocol!=='string'||!j.protocol.trim()||j.protocol.length>200||!['repair','random','native'].includes(j.arm)||!Number.isInteger(j.cycles)||j.cycles<1||j.cycles>8)throw Error('hipótese/protocolo/orçamento inválido');
  R.checkContract(j.world);
  if(j.world.seed<25000000)throw Error('namespace exploratório novo; não usar reservas antigas');
  const worldHash=R.hash(j.world),key=R.hash([j.hypothesis,j.protocol,j.arm,j.cycles,worldHash]);
  const cycleSeeds=Array.from({length:j.cycles},(_,i)=>25000000+((j.world.seed-25000000+i*104729)%2000000000));
  if(prev.has(key)||shapes.has(worldHash)||ids.has(j.world.seed)||cycleSeeds.some(x=>ids.has(x))){rows.push({key,status:'duplicate',usedEvaluations:0});continue;}
  let w=JSON.parse(JSON.stringify(j.world)), trials=[],max=j.cycles*192,used=0,no=0;
  // Each cycle derives a new seed; keep source geometry, so rejection does not end analysis.
  for(let i=0;i<j.cycles;i++){
   const local=JSON.parse(JSON.stringify(w));local.seed=cycleSeeds[i];
   const res=R.select(local,j.arm);used+=res.evaluations;
   const proof=res.metric.pass?I.check(local,res.best):null;
   const receipt=proof?.pass?R.commit(local,res.best):{accepted:false,reason:'unverified_geometry'};
   if(!receipt.accepted)no++;
   trials.push({seed:local.seed,evaluations:res.evaluations,metric:res.metric,rejections:res.rejections,proposal:res.best,proof,receipt});
  }
  if(used>max||R.hash(j.world)!==worldHash)throw Error('invariante');
  const p={key,worldHash,seed:j.world.seed,hypothesis:j.hypothesis,protocol:j.protocol,arm:j.arm,status:'exploratory',promotion:'await_owner_no_promotion_available',usedEvaluations:used,rejected:no,trials};
  save(dir+'/receipt-'+key+'.json',p);prev.add(key);shapes.add(worldHash);ids.add(j.world.seed);for(const x of cycleSeeds)ids.add(x);rows.push({key,status:p.status,usedEvaluations:used,rejected:no});
 }
 console.log(JSON.stringify(rows));
}
let fd;try{if(!dir)throw Error('pasta experimental obrigatória');fd=fs.openSync(dir+'/.queue-lock','wx');main()}catch(e){console.error(e.message);process.exitCode=2}finally{if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(dir+'/.queue-lock')}}
