'use strict';
(function(root){
const C=typeof module!=='undefined'?require('../../core'):root.Cain;
const N=9,S=N*N,ALL=['key','switch','compound'],FAMILIES=['aisle','courtyard','zigzag','cross'];
const adj=i=>[i%N>0?i-1:-1,i%N<N-1?i+1:-1,i>=N?i-N:-1,i<S-N?i+N:-1].filter(x=>x>=0);
const dist=(a,b)=>Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N));
function brief(b){if(!b||b.schema!=='cain-mechanics-brief/1'||!FAMILIES.includes(b.family)||!Number.isSafeInteger(b.seed)||!Number.isInteger(b.target)||b.target<12||b.target>40||Object.keys(b).some(k=>!['schema','family','seed','target'].includes(k)))throw Error('unsupported brief');return b;}
function generate(b,k){
 b=brief(b);if(!Number.isInteger(k)||k<0||k>=12)throw Error('candidate budget');
 const r=C.rng(b.seed^C.hash(String(k))),mode=ALL[k%3],walls=new Set();
 const turn=Math.floor(r()*4),mirror=r()<.5;
 function transform(x,y){if(mirror)x=N-1-x;for(let t=0;t<turn;t++)[x,y]=[N-1-y,x];return y*N+x;}
 const barriers=b.family==='aisle'?[3,5]:b.family==='courtyard'?[2,6]:b.family==='zigzag'?[3,6]:[2,5];
 const openings=barriers.map((x,j)=>[1+Math.floor(r()*7),1+Math.floor(r()*7)]);
 for(let j=0;j<2;j++)for(let y=0;y<N;y++)if(y!==openings[j][0]&&y!==openings[j][1])walls.add(transform(barriers[j],y));
 const a=transform(barriers[0],openings[0][0]),d=transform(barriers[1],openings[1][0]);
 const altA=transform(barriers[0],openings[0][1]),altD=transform(barriers[1],openings[1][1]);
 const start=transform(0,1),exit=transform(8,7);
 const pick=(lo,hi)=>transform(lo+Math.floor(r()*(hi-lo+1)),1+Math.floor(r()*7));
 let key=mode==='switch'?-1:pick(0,barriers[0]-1),sw=mode==='key'?-1:pick(0,barriers[1]-1);
 if(mode==='compound'&&r()<.5){key=pick(barriers[0]+1,barriers[1]-1);sw=pick(0,barriers[0]-1);}
 let gate=mode==='switch'?-1:(mode==='compound'&&key!==-1?d:a);
 let bridge=mode==='key'?-1:(mode==='compound'?a:d);
 if(mode==='compound'&&r()<.2)[gate,bridge]=[bridge,gate];
 if(gate>=0&&r()<.75){const alt=gate===a?altA:altD;if(alt!==gate)walls.add(alt);}
 if(bridge>=0&&r()<.75){const alt=bridge===a?altA:altD;if(alt!==bridge)walls.add(alt);}
 for(let n=0;n<4;n++){let i=pick(1,7);if(![start,exit,key,sw,gate,bridge].includes(i))walls.add(i);}
 for(const i of [start,exit,key,sw,gate,bridge])walls.delete(i);
 return {schema:'cain-mechanics-level/1',mode,N,start,exit,key,sw,gate,bridge,walls:[...walls].sort((a,b)=>a-b),target:b.target,index:k};
}
function valid(q){return q&&q.schema==='cain-mechanics-level/1'&&q.N===N&&ALL.includes(q.mode)&&Number.isInteger(q.target)&&q.target>=12&&q.target<=40&&Array.isArray(q.walls)&&q.walls.length<70&&q.walls.every(x=>Number.isInteger(x)&&x>=0&&x<S)&&new Set(q.walls).size===q.walls.length&&['start','exit','key','sw','gate','bridge'].every(k=>Number.isInteger(q[k])&&q[k]>=-1&&q[k]<S)&&q.start>=0&&q.exit>=0&&q.start!==q.exit;}
function step(q,state,i,relax='none'){
 if(!valid(q)||!state||!Number.isInteger(state.cell)||!adj(state.cell).includes(i)||q.walls.includes(i))return null;
 if(i===q.gate&&!(state.mask&1)&&relax!=='key')return null;
 if(i===q.bridge&&!(state.mask&2)&&relax!=='switch')return null;
 return {cell:i,mask:state.mask|(i===q.key?1:0)|(i===q.sw?2:0)};
}
function initial(q){return {cell:q.start,mask:(q.start===q.key?1:0)|(q.start===q.sw?2:0)};}
function solve(q,relax='none'){
 if(!valid(q))throw Error('unsupported level');const s=initial(q),code=x=>x.cell*4+x.mask,queue=[s],prev=new Map([[code(s),null]]),by=new Map([[code(s),s]]);let goal=null;
 for(let z=0;z<queue.length;z++){const x=queue[z];
 if(x.cell===q.exit&&goal===null)goal=code(x);
 for(const i of adj(x.cell)){const y=step(q,x,i,relax);if(!y||prev.has(code(y)))continue;prev.set(code(y),code(x));by.set(code(y),y);queue.push(y);}
 }
 let path=[];for(let t=goal;t!==null;t=prev.get(t))path.push(by.get(t));path.reverse();
 return {reachable:goal!==null,steps:goal!==null?path.length-1:null,path,states:queue.length,coverage:new Set(queue.map(x=>x.cell)).size/(S-q.walls.length)};
}
function evaluate(q){const full=solve(q),a=solve(q,'key'),b=solve(q,'switch');const ka=full.reachable&&a.reachable?full.steps-a.steps:0,sa=full.reachable&&b.reachable?full.steps-b.steps:0;
 const feasible=full.reachable&&full.steps>=q.target*.65&&full.steps<=q.target*1.65;
 const fit=full.reachable?Math.max(0,1-Math.abs(full.steps-q.target)/q.target):0;
 // Independent runtime reward: actual completion, path length and reachable space; not generated heuristic.
 const reward=full.reachable?(feasible?.55:.15)+.25*fit+.1*full.coverage+.05*Math.min(1,ka/5)+.05*Math.min(1,sa/5):0;
 return {feasible,reward,full,ka,sa,interacting:ka>0&&sa>0};
}
function features(q){const present=x=>x>=0?1:0,d=(a,b)=>a<0||b<0?0:dist(a,b)/16;
 return [1,q.mode==='key'?1:0,q.mode==='switch'?1:0,q.mode==='compound'?1:0,q.walls.length/S,q.target/40,d(q.start,q.exit),d(q.start,q.key),d(q.start,q.sw),d(q.key,q.gate),d(q.sw,q.bridge),d(q.gate,q.exit),d(q.bridge,q.exit),d(q.key,q.sw),q.key===q.sw&&q.key>=0?1:0, q.walls.includes(q.key)?1:0];}
function score(q){return 1-Math.abs((dist(q.start,q.exit)+Math.max(0,q.key<0?0:dist(q.start,q.key)+dist(q.key,q.exit)-dist(q.start,q.exit))*.5+Math.max(0,q.sw<0?0:dist(q.start,q.sw)+dist(q.sw,q.exit)-dist(q.start,q.exit))*.5)-q.target)/40-.15*q.walls.length/S;}
function policy(){return {schema:'cain-mechanics-policy/1',events:[],weights:Array(16).fill(0)};}
function update(p,event){if(!p||p.schema!=='cain-mechanics-policy/1'||!event||typeof event.id!=='string'||event.id.length>80||!Array.isArray(event.features)||event.features.length!==16||event.features.some(x=>!Number.isFinite(x)||Math.abs(x)>1)||!Number.isFinite(event.rating)||event.rating<0||event.rating>1||!['simulation','human'].includes(event.origin)||p.events.some(x=>x.id===event.id)||p.events.length>=2048)throw Error('feedback rejected');
 const w=[...p.weights],x=event.features,err=event.rating-x.reduce((s,v,i)=>s+v*w[i],0);for(let i=0;i<w.length;i++)w[i]+=0.035*(err*x[i]-.003*w[i]);
 return {schema:p.schema,events:[...p.events,{...event,features:[...x]}],weights:w};}
function rollback(p,n){if(!Number.isInteger(n)||n<0||n>p.events.length)throw Error('rollback invalid');return p.events.slice(0,n).reduce(update,policy());}
function choose(pool,p=null){if(!Array.isArray(pool)||pool.length!==12||!pool.every(valid))throw Error('pool invalid');const rank=q=>p?features(q).reduce((s,v,i)=>s+v*p.weights[i],0):score(q);return [...pool].sort((a,b)=>rank(b)-rank(a)||a.index-b.index)[0];}
function signature(q){return JSON.stringify([q.mode,q.start,q.exit,q.key,q.sw,q.gate,q.bridge,q.walls]);}
function diversity(a,b){const x=new Set(a.walls),y=new Set(b.walls),union=new Set([...x,...y]);const wall=union.size?[...union].filter(i=>x.has(i)!==y.has(i)).length/union.size:0;return .5*wall+.5*['mode','start','exit','key','sw','gate','bridge'].filter(k=>a[k]!==b[k]).length/7;}
const api={generate,brief,valid,step,initial,solve,evaluate,features,score,policy,update,rollback,choose,signature,diversity};
if(typeof module!=='undefined')module.exports=api;else root.CainMechanicsR9=api;
})(globalThis);

