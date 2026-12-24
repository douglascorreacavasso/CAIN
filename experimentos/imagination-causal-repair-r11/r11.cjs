'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert').strict;
const M=require('../imagination-mechanics-r9/mechanics'),C=require('../../core');
const ROOT=__dirname,OUT=path.join(ROOT,'.checkpoint-r11');
const actions=['noop','swap','key-early','key-middle','sw-early','sw-middle'];
const parts={train:Array.from({length:48},(_,i)=>({seed:8100001+173*i,family:['wide','striped'][i%2],target:18+i%5*3})),dev:Array.from({length:24},(_,i)=>({seed:8200001+179*i,family:['wide','striped'][i%2],target:18+i%5*3})),hold:Array.from({length:48},(_,i)=>({seed:8300001+181*i,family:['comb','pockets'][i%2],target:18+i%5*3}))};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),canon=x=>JSON.stringify(x),mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const all=Object.values(parts).flat();assert.equal(new Set(all.map(x=>x.seed)).size,120);
const adj=i=>[i%9>0?i-1:-1,i%9<8?i+1:-1,i>=9?i-9:-1,i<72?i+9:-1].filter(x=>x>=0);
function level(b){
 const rng=C.rng(b.seed^C.hash('r11-chambers')),rnd=n=>Math.floor(rng()*n);
 const turn=rnd(4),mirror=rnd(2),t=(x,y)=>{if(mirror)x=8-x;for(let i=0;i<turn;i++)[x,y]=[8-y,x];return y*9+x;};
 const free=new Set(),rooms=[new Set(),new Set(),new Set()],bounds=[[0,1],[3,4],[6,8]],ya=1+rnd(7),yb=1+rnd(7),firstKey=rnd(2)===0;
 const add=(r,x,y)=>{rooms[r].add(t(x,y));free.add(t(x,y));};
 for(let r=0;r<3;r++){const[lo,hi]=bounds[r],sp=lo+rnd(hi-lo+1);for(let y=0;y<9;y++)add(r,sp,y);
  const must=r===0?[1,ya]:r===1?[ya,yb]:[yb,7];
  for(let y=0;y<9;y++)if(must.includes(y)||(b.family==='wide')||(b.family==='striped'&&y%2===r%2)||(b.family==='comb'&&(y+r)%3===0)||(b.family==='pockets'&&(y===2+r||y===6-r||rnd(4)===0)))for(let x=lo;x<=hi;x++)add(r,x,y);
 }
 const start=t(0,1),exit=t(8,7),g1=t(2,ya),g2=t(5,yb);free.add(g1);free.add(g2);
 let er=0,lr=1;const defect=rnd(7);
 if(defect===1)er=2;else if(defect===2)lr=0;else if(defect===3){er=1;lr=0;}else if(defect===4){er=2;lr=2;}else if(defect===5){er=0;lr=0;}else if(defect===6)lr=2;
 function pick(r,ban=-1){const xs=[...rooms[r]].filter(x=>![start,exit,ban].includes(x)).sort((a,b)=>a-b);assert(xs.length>0);return xs[rnd(xs.length)];}
 const early=pick(er),late=pick(lr,early);
 const q={schema:'cain-mechanics-level/1',mode:'compound',N:9,start,exit,gate:firstKey?g1:g2,bridge:firstKey?g2:g1,key:firstKey?early:late,sw:firstKey?late:early,walls:Array.from({length:81},(_,i)=>i).filter(i=>!free.has(i)),target:b.target,index:0};
 assert(M.valid(q));return q;
}
function flood(q,start){
 const blocked=new Set([...q.walls,q.gate,q.bridge]);assert(!blocked.has(start));
 const seen=new Set([start]),stack=[start];for(let j=0;j<stack.length;j++)for(const k of adj(stack[j]))if(!blocked.has(k)&&!seen.has(k)){seen.add(k);stack.push(k);}return seen;
}
function structure(q){
 const early=flood(q,q.start),late=flood(q,q.exit);
 const rest=Array.from({length:81},(_,i)=>i).filter(i=>!q.walls.includes(i)&&![q.gate,q.bridge].includes(i)&&!early.has(i)&&!late.has(i));
 const middle=flood(q,rest[0]);assert.equal(middle.size,rest.length);assert(!early.has(q.exit));
 const first=adj(q.gate).some(i=>early.has(i))?'key':'sw';assert(adj(first==='key'?q.gate:q.bridge).some(i=>early.has(i)));
 const classify=i=>early.has(i)?'early':middle.has(i)?'middle':late.has(i)?'late':'blocked';
 return {early,middle,first,classify,profile:first+'|'+classify(q.key)+'|'+classify(q.sw)};
}
function candidates(b,q,st){
 return actions.map((a,index)=>{
  const z={...q,index,walls:[...q.walls]};
  if(a==='swap')[z.key,z.sw]=[z.sw,z.key];
  else if(a!=='noop'){const[role,region]=a.split('-'),other=role==='key'?z.sw:z.key;
    const xs=[...st[region]].filter(i=>![z.start,z.exit,other].includes(i)).sort((a,b)=>a-b);
    const rng=C.rng(b.seed^C.hash('r11-repair:'+a));z[role]=xs[Math.floor(rng()*xs.length)];
  }
  assert(M.valid(z));assert(z.gate===q.gate&&z.bridge===q.bridge&&canon(z.walls)===canon(q.walls)&&z.key!==z.sw);
  const first=st.first==='key'?z.key:z.sw,second=st.first==='key'?z.sw:z.key;
  const pre=Number(st.early.has(first))+Number(st.middle.has(second));
  return {q:z,action:a,profile:st.profile,pre,score:M.score(z),cost:Number(z.key!==q.key)+Number(z.sw!==q.sw)};
 });
}
// Independent exhaustive BFS. Disabled trigger never acquires its bit. No M.step/solve.
function bfs(q,disable=0,goal=q.exit){
 const w=new Set(q.walls),bits=i=>((i===q.key?1:0)|(i===q.sw?2:0))&~disable;
 const s=q.start*4+bits(q.start),d=new Int16Array(324).fill(-1),queue=[s];d[s]=0;
 for(let z=0;z<queue.length;z++){const s=queue[z],i=s>>2,m=s&3;if(i===goal)return d[s];
  for(const j of adj(i)){if(w.has(j)||(j===q.gate&&!(m&1))||(j===q.bridge&&!(m&2)))continue;
   const k=j*4+(m|bits(j));if(d[k]<0){d[k]=d[s]+1;queue.push(k);}
  }
 }return null;
}
function observe(p,st){
 const q=p.q,e=M.evaluate(q),full=bfs(q),withoutKey=bfs(q,1),withoutSw=bfs(q,2);
 assert.equal(full,e.full.steps);
 const bit=st.first==='key'?1:2,first=bit===1?q.key:q.sw,later=bit===1?q.sw:q.key;
 const necessity=full!==null&&withoutKey===null&&withoutSw===null;
 const order=full!==null&&bfs(q,3,first)!==null&&bfs(q,bit,later)===null;
 const success=e.feasible&&necessity&&order;
 return {action:p.action,index:q.index,pre:p.pre,profile:p.profile,cost:p.cost,quality:e.reward,feasible:e.feasible,steps:full,disable_key_steps:withoutKey,disable_switch_steps:withoutSw,ordered:order,necessity,success,signature:sha(M.signature(q))};
}
const tally=(map,k,y)=>{if(!map[k])map[k]={n:0,w:0};map[k].n++;map[k].w+=Number(y);};
function fit(rows){
 const coarse={},conditional={};
 for(const r of rows)for(const a of r.observations){tally(coarse,a.action,a.success);tally(conditional,a.profile+'|'+a.action,a.success);}
 return {coarse,conditional,n:rows.reduce((s,r)=>s+r.observations.length,0)};
}
function estimate(p,w){const a=w.coarse[p.action]||{n:0,w:0},prior=(a.w+1)/(a.n+2),b=w.conditional[p.profile+'|'+p.action]||{n:0,w:0};return (b.w+2*prior)/(b.n+2);}
function pick(ps,arm,w){
 return [...ps].sort((a,b)=> (arm==='A'?0:b.pre-a.pre)||(arm==='B'?estimate(b,w)-estimate(a,w):0)||b.score-a.score||a.q.index-b.q.index)[0];
}
function check(path,tag,create){
 if(fs.existsSync(path)){const x=JSON.parse(fs.readFileSync(path));assert.equal(x.tag,tag);assert.equal(x.sha256,sha(canon(x.record)));return {r:x.record,fresh:false};}
 const r=create(),x={tag,record:r,sha256:sha(canon(r))},tmp=path+'.tmp-'+process.pid;
 const fd=fs.openSync(tmp,'wx');try{fs.writeFileSync(fd,canon(x));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 fs.renameSync(tmp,path);const dir=fs.openSync(OUT,'r');try{fs.fsyncSync(dir);}finally{fs.closeSync(dir);}
 const y=JSON.parse(fs.readFileSync(path));assert.equal(y.sha256,sha(canon(y.record)));return {r:y.record,fresh:true};
}
function row(b,part,w){
 const q=level(b),st=structure(q),ps=candidates(b,q,st);
 assert.equal(ps.length,6);
 if(part==='train')return {id:'cain-r11-train-'+b.seed,b,profile:st.profile,observations:ps.map(p=>observe(p,st))};
 const chosen={A:pick(ps,'A',w),C:pick(ps,'C',w),B:pick(ps,'B',w)},memo=new Map();
 const results={};for(const k of ['A','C','B']){const p=chosen[k],id=p.q.index;if(!memo.has(id))memo.set(id,observe(p,st));results[k]={...memo.get(id),estimated_success:k==='B'?estimate(p,w):null};}
 return {id:'cain-r11-'+part+'-'+b.seed,b,profile:st.profile,candidate_budget:6,selected_proposals_per_arm:1,oracle_evaluations_after_selection:memo.size,results};
}
function summary(rows){return Object.fromEntries(['A','C','B'].map(k=>{const xs=rows.map(r=>r.results[k]);return [k,{n:xs.length,success:xs.filter(x=>x.success).length,necessity:xs.filter(x=>x.necessity).length,ordered:xs.filter(x=>x.ordered).length,feasible:xs.filter(x=>x.feasible).length,quality:mean(xs.map(x=>x.quality)),changed_fields:xs.reduce((s,x)=>s+x.cost,0)}];}));}
function run(){
 assert.equal(process.argv.length,2);const start=Date.now();fs.mkdirSync(OUT,{recursive:true});
 const pin={schema:'cain-r11-repair/1',source:sha(fs.readFileSync(__filename)),prereg:sha(fs.readFileSync(path.join(ROOT,'PREREG.md'))),mechanics:sha(fs.readFileSync(path.join(ROOT,'../imagination-mechanics-r9/mechanics.js'))),core:sha(fs.readFileSync(path.join(ROOT,'../../core.js'))),parts};
 const tag=sha(canon(pin));let reused=0,fresh=0;const train=[];
 for(const b of parts.train){const x=check(path.join(OUT,'train-'+b.seed+'.json'),tag,()=>row(b,'train',null));train.push(x.r);fresh+=Number(x.fresh);reused+=Number(!x.fresh);}
 const pol=check(path.join(OUT,'policy.json'),tag,()=>fit(train)).r;assert.equal(pol.n,288);const ptag=sha(canon([tag,pol]));
 const out={dev:[],hold:[]};for(const part of ['dev','hold'])for(const b of parts[part]){const x=check(path.join(OUT,part+'-'+b.seed+'.json'),ptag,()=>row(b,part,pol));out[part].push(x.r);fresh+=Number(x.fresh);reused+=Number(!x.fresh);}
 const h=summary(out.hold),d=summary(out.dev),pairs=out.hold.map(r=>Number(r.results.B.success)-Number(r.results.C.success));
 const wins=pairs.filter(x=>x>0).length,losses=pairs.filter(x=>x<0).length,changed=out.hold.filter(r=>r.results.B.index!==r.results.C.index).length;
 const g={success_gain:h.B.success>=h.C.success+4,paired:wins>losses,changed:changed>=4,quality:h.B.quality>=h.C.quality-1e-9,feasibility:h.B.feasible>=h.C.feasible,cost:h.B.changed_fields<=h.C.changed_fields,aboveA:h.B.success>=h.A.success,one_operation:true};
 const report={schema:'cain-r11-causal-repair-report/1',pin,policy_hash:sha(canon(pol)),counts:{train:48,train_candidates:288,dev:24,hold:48,hold_candidate_pool:288},metrics:{dev:d,hold:h},wins,losses,changed,gates:g,passed:Object.values(g).every(Boolean),checkpoints:{fresh,reused},runtime_llm_calls:0,elapsed_seconds:(Date.now()-start)/1000,limits:'fixture causal repair only; no human creativity or operational PLAYER integration'};
 const write=(name,data)=>{const p=path.join(OUT,name);if(fs.existsSync(p))throw Error('result already finalized; read only');const f=fs.openSync(p,'wx');try{fs.writeFileSync(f,data);fs.fsyncSync(f);}finally{fs.closeSync(f);}};
 write('report.json',JSON.stringify(report,null,2)+'\n');write('policy-summary.json',JSON.stringify(pol,null,2)+'\n');write('cases.json',JSON.stringify({train,dev:out.dev,hold:out.hold})+'\n');console.log(JSON.stringify(report,null,2));
}
run();
