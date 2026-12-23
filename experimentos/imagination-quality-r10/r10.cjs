'use strict';
const M=require('../imagination-mechanics-r9/mechanics'), C=require('../../core'), assert=require('assert').strict,fs=require('fs'),crypto=require('crypto');
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length, hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const brief=(family,seed,target)=>({family,seed,target});
const train=Array.from({length:48},(_,i)=>brief(['bent','offset'][i%2],7100001+157*i,16+i%5*3));
const dev=Array.from({length:24},(_,i)=>brief(['bent','offset'][i%2],7200001+163*i,16+i%5*3));
const hold=Array.from({length:32},(_,i)=>brief(['perpendicular','ring'][i%2],7300001+167*i,16+i%5*3));
const all=[...train,...dev,...hold];assert.equal(new Set(all.map(x=>x.seed)).size,104);
function generate(b,k){
 const rng=C.rng(b.seed^C.hash('r10:'+k)), randint=n=>Math.floor(rng()*n), mode=['key','switch','compound'][k%3], walls=new Set(), rot=randint(4), mir=randint(2);
 function t(x,y){if(mir)x=8-x;for(let i=0;i<rot;i++)[x,y]=[8-y,x];return y*9+x;}
 const start=t(0,0),exit=t(8,8);
 let a,d,first,second;
 if(b.family==='bent'||b.family==='offset'){
  const x1=2+randint(2),x2=5+randint(2),y1=1+randint(7),y2=1+randint(7);
  for(let y=0;y<9;y++){walls.add(t(x1+(b.family==='bent'&&y>=5?1:0),y));walls.add(t(x2-(b.family==='offset'&&y<4?1:0),y));}
  a=t(x1+(b.family==='bent'&&y1>=5?1:0),y1);d=t(x2-(b.family==='offset'&&y2<4?1:0),y2);
  first=t(randint(2),1+randint(7));second=t(4,1+randint(7));
 }else if(b.family==='perpendicular'){
  const x=3+randint(2),y=4+randint(2);
  for(let i=0;i<9;i++)walls.add(t(x,i));
  for(let i=x+1;i<9;i++)walls.add(t(i,y));
  a=t(x,randint(y));d=t(x+1+randint(8-x),y);first=t(randint(x),1+randint(7));second=t(x+1+randint(8-x),randint(y));
 }else if(b.family==='ring'){
  // two independent, nested enclosures; exit located inside inner enclosure.
  for(let y=1;y<=8;y++)for(let x=1;x<=8;x++)if(x===1||y===1||x===8||y===8)walls.add(t(x,y));
  for(let y=4;y<=7;y++)for(let x=4;x<=7;x++)if(x===4||y===4||x===7||y===7)walls.add(t(x,y));
  a=t(1,2+randint(5));d=t(4,5+randint(2));first=t(0,2+randint(7));second=t(2+randint(2),2+randint(5));
 }
 const goal=b.family==='ring'?t(5+randint(2),5+randint(2)):exit;
 let key=mode==='switch'?-1:first,sw=mode==='key'?-1:second,gate=mode==='switch'?-1:a,bridge=mode==='key'?-1:d;
 if(mode==='switch')sw=first;
 if(mode==='compound'&&randint(2)){[key,sw]=[sw,key];[gate,bridge]=[bridge,gate];}
 for(const i of [start,goal,a,d,key,sw,gate,bridge])walls.delete(i);
 for(let j=0;j<3;j++){const i=t(1+randint(7),1+randint(7));if(![start,goal,a,d,key,sw,gate,bridge].includes(i))walls.add(i);}
 return {schema:'cain-mechanics-level/1',mode,N:9,start,exit:goal,key,sw,gate,bridge,walls:[...walls].sort((a,b)=>a-b),target:b.target,index:k};
}
// Independent BFS implementation: no use of M.step or M.solve; relax gates only when requested.
function bfs(q,block=-1,relax=0){
 const masks=i=>(i===q.key?1:0)|(i===q.sw?2:0), start=q.start*4+masks(q.start), w=new Set(q.walls);w.add(block);
 const d=new Int16Array(324).fill(-1), queue=[start];d[start]=0;
 for(let j=0;j<queue.length;j++){const s=queue[j],i=s>>2,m=s&3;if(i===q.exit)return d[s];const x=i%9,y=Math.floor(i/9);
 for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(a<0||a>8||b<0||b>8)continue;const n=b*9+a;if(w.has(n)||(n===q.gate&&!(m&1)&&relax!==1)||(n===q.bridge&&!(m&2)&&relax!==2))continue;const k=n*4+(m|masks(n));if(d[k]<0){d[k]=d[s]+1;queue.push(k);}}
 }return null;
}
function robustness(q,b){
 const cells=Array.from({length:81},(_,i)=>i).filter(i=>!q.walls.includes(i)&&![q.start,q.exit,q.key,q.sw,q.gate,q.bridge].includes(i));
 const r=C.rng(b.seed^C.hash('r10-shock:'+q.index));let good=0;for(let i=0;i<4;i++){const x=cells.splice(Math.floor(r()*cells.length),1)[0];if(bfs(q,x)!==null)good++;}return good/4;
}
function pool(b){return Array.from({length:12},(_,k)=>{const q=generate(b,k),e=M.evaluate(q);assert.equal(bfs(q),e.full.steps);assert.equal(e.ka,e.full.steps===null||bfs(q,-1,1)===null?0:e.full.steps-bfs(q,-1,1));assert.equal(e.sa,e.full.steps===null||bfs(q,-1,2)===null?0:e.full.steps-bfs(q,-1,2));return {q,e};});}
const features=q=>{const f=M.features(q),free=Array.from({length:81},(_,i)=>i).filter(i=>!q.walls.includes(i));const degree=i=>[i%9>0?i-1:-1,i%9<8?i+1:-1,i>=9?i-9:-1,i<72?i+9:-1].filter(j=>j>=0&&!q.walls.includes(j)).length;return [...f,mean(free.map(i=>degree(i)/4)),free.filter(i=>degree(i)<=1).length/free.length,degree(q.start)/4,degree(q.exit)/4];};
function fit(rows){let weights=Array(20).fill(0),events=[];for(const {b,ps} of rows)for(const {q} of ps){const x=features(q),y=robustness(q,b),err=y-x.reduce((s,v,i)=>s+v*weights[i],0);weights=weights.map((w,i)=>w+.035*(err*x[i]-.003*w));events.push({seed:b.seed,index:q.index,x,y});}return {weights,events};}
const estimate=(q,w)=>features(q).reduce((s,v,i)=>s+v*w[i],0);
const rows=bs=>bs.map(b=>({b,ps:pool(b)}));
const summary=a=>({quality:mean(a.map(x=>x.e.reward)),feasible:a.filter(x=>x.e.feasible).length,compound:a.filter(x=>x.q.mode==='compound').length,causal:a.filter(x=>x.e.interacting).length,robustness:mean(a.map(x=>robustness(x.q,x.b))),diversity:mean(a.flatMap((x,i)=>a.slice(i+1).map(y=>M.diversity(x.q,y.q)))),abstain:a.filter(x=>x.abstain).length,unique:new Set(a.map(x=>M.signature(x.q))).size});
function select(data,mode,w,weight){
 const past=[],result=[];
 for(const {b,ps} of data){const A=ps.slice().sort((x,y)=>M.score(y.q)-M.score(x.q)||x.q.index-y.q.index)[0];let p=A,abstain=false;
 const novelty=x=>past.length?mean(past.slice(-8).map(y=>M.diversity(x.q,y.q))):.5;
 if(mode==='N')p=ps.slice().sort((x,y)=>(M.score(y.q)+.4*novelty(y))-(M.score(x.q)+.4*novelty(x))||x.q.index-y.q.index)[0];
 if(mode==='B'||mode==='C'){
 const admissible=ps.filter(x=>x.e.feasible&&x.e.reward>=A.e.reward-1e-9);
 if(!admissible.length)abstain=true;else{
 const rank=x=>x.e.reward+.12*novelty(x)+(mode==='B'?weight*estimate(x.q,w):0);
 p=admissible.sort((x,y)=>Number(y.e.interacting)-Number(x.e.interacting)||rank(y)-rank(x)||x.q.index-y.q.index)[0];}
 assert(p.e.reward>=A.e.reward-1e-9);
 }
 result.push({...p,b,abstain});past.push(p);}
 return result;
}
const phase=process.argv[2], file=__dirname+'/frozen.json';
if(phase==='fit'){
 const tr=rows(train),dv=rows(dev),p=fit(tr);
 const options=[.25,.5,1,2].map(weight=>({weight,summary:summary(select(dv,'B',p.weights,weight))})).sort((a,b)=>b.summary.robustness-a.summary.robustness||a.weight-b.weight);
 fs.writeFileSync(file,JSON.stringify({schema:'cain-r10-policy/1',sourceHash:hash(fs.readFileSync(__filename)),preregHash:hash(fs.readFileSync(__dirname+'/PREREG.md')),policy:p,options,weight:options[0].weight},null,2));console.log('Frozen dev',JSON.stringify(options));
}else if(phase==='hold'){
 assert(!fs.existsSync(__dirname+'/hold-report.json'),'reserve already evaluated');const f=JSON.parse(fs.readFileSync(file));assert.equal(f.sourceHash,hash(fs.readFileSync(__filename)));assert.equal(f.preregHash,hash(fs.readFileSync(__dirname+'/PREREG.md')));
 const data=rows(hold),out=Object.fromEntries(['A','N','C','B'].map(k=>[k,select(data,k,f.policy.weights,f.weight)])),m=Object.fromEntries(Object.entries(out).map(([k,v])=>[k,summary(v)]));
 const pairs=out.B.map((x,i)=>robustness(x.q,x.b)-robustness(out.C[i].q,x.b)),wins=pairs.filter(x=>x>0).length,losses=pairs.filter(x=>x<0).length,changed=out.B.filter((x,i)=>x.q.index!==out.C[i].q.index).length;
 const gates={quality:m.B.quality>=m.A.quality-1e-9,feasible:m.B.feasible>=m.A.feasible,diversity:m.B.diversity>=m.A.diversity*.95,causal:m.B.causal>=Math.max(1,m.A.causal+1),robustness:m.B.robustness>=m.A.robustness,feedback:m.B.robustness>=m.C.robustness+.025,paired:wins>losses,changed:changed>=4};
 const report={schema:'cain-r10-report/1',counts:{train:48,dev:24,hold:32,candidates:384},sourceHash:f.sourceHash,preregHash:f.preregHash,frozenHash:hash(fs.readFileSync(file)),metrics:m,wins,losses,changed,gates,passed:Object.values(gates).every(Boolean)};
 fs.writeFileSync(__dirname+'/hold-report.json',JSON.stringify(report,null,2));fs.writeFileSync(__dirname+'/hold-cases.json',JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.map(({q,e,b,abstain})=>({b,q,abstain,quality:e.reward,feasible:e.feasible,causal:e.interacting,steps:e.full.steps,ka:e.ka,sa:e.sa,robustness:robustness(q,b)}))]))));console.log(JSON.stringify(report,null,2));
}else throw Error('fit or hold');
