'use strict';
const A=require('assert').strict,fs=require('fs'),path=require('path'),M=require('./mechanics');
const B=(family,seed,target)=>({schema:'cain-mechanics-brief/1',family,seed,target});
const train=Array.from({length:48},(_,i)=>B(['aisle','courtyard'][i%2],1909011+i*127,18+(i%5)*3));
const hold=Array.from({length:32},(_,i)=>B(['zigzag','cross'][i%2],2909033+i*131,17+(i%5)*3));
const pool=b=>Array.from({length:12},(_,k)=>M.generate(b,k));
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const uniq=x=>new Set(x.map(M.signature)).size;
// Independent verifier: exhaustive relaxation; does not call step or solve.
function independent(q){const D=Array(324).fill(Infinity),mask=i=>(i===q.key?1:0)|(i===q.sw?2:0);D[q.start*4+mask(q.start)]=0;
 for(let iter=0;iter<324;iter++){let changed=false;for(let s=0;s<324;s++){if(!Number.isFinite(D[s]))continue;const i=Math.floor(s/4),m=s%4;for(let j=0;j<81;j++){if(Math.abs(i%9-j%9)+Math.abs(Math.floor(i/9)-Math.floor(j/9))!==1||q.walls.includes(j)||(j===q.gate&&!(m&1))||(j===q.bridge&&!(m&2)))continue;const k=j*4+(m|mask(j));if(D[k]>D[s]+1){D[k]=D[s]+1;changed=true;}}}if(!changed)break;}
 const d=Math.min(...D.slice(q.exit*4,q.exit*4+4));return Number.isFinite(d)?d:null;}
let p=M.policy(),initial=JSON.stringify(p),history=[];
for(const b of train){const qs=pool(b);for(const q of qs){const e=M.evaluate(q);A.equal(independent(q),e.full.steps);p=M.update(p,{id:b.seed+':'+q.index,origin:'simulation',features:M.features(q),rating:e.reward});}history.push({seed:b.seed,events:p.events.length,weights:p.weights});}
A.equal(p.events.length,576);A.notEqual(JSON.stringify(p.weights),JSON.stringify(M.policy().weights));
A.equal(JSON.stringify(M.rollback(p,0)),initial);A.deepEqual(M.rollback(p,576),p);A.deepEqual(M.rollback(p,12).weights,history[0].weights);
A.throws(()=>M.update(p,p.events[0]));A.throws(()=>M.generate(B('unsupported',1,20),0));A.throws(()=>M.generate(B('aisle',1,20),12));A.throws(()=>M.generate({...train[0],unknown:'value'},0));A.throws(()=>M.update(p,{id:'bad',origin:'human',features:Array(16).fill(0),rating:2}));
A.equal(new Set([...train,...hold].map(b=>b.seed)).size,80);
const records=[],selected={baseline:[],learned:[],rollback:[]};let changed=0;
for(const b of hold){const qs=pool(b);A.deepEqual(qs,pool(b));const a=M.choose(qs),c=M.choose(qs,p),d=M.choose(qs,M.rollback(p,0));const ev=qs.map(q=>{const e=M.evaluate(q);A.equal(independent(q),e.full.steps);return {index:q.index,mode:q.mode,feasible:e.feasible,reward:e.reward,steps:e.full.steps,ka:e.ka,sa:e.sa,interacting:e.interacting};});
 changed+=a.index!==c.index;
 for(const [k,q] of Object.entries({baseline:a,learned:c,rollback:d}))selected[k].push(q);
 records.push({brief:b,pool:ev,baseline:ev[a.index],learned:ev[c.index],rollback:ev[d.index]});
}
const summarize=k=>({feasible:records.filter(r=>r[k].feasible).length,meanReward:mean(records.map(r=>r[k].reward)),compound:records.filter(r=>r[k].mode==='compound').length,interacting:records.filter(r=>r[k].interacting).length,unique:uniq(selected[k]),diversity:mean(selected[k].flatMap((a,i)=>selected[k].slice(i+1).map(b=>M.diversity(a,b))))});
const baseline=summarize('baseline'),learned=summarize('learned'),rollback=summarize('rollback');
const wins=records.filter(x=>x.learned.reward>x.baseline.reward+1e-9).length,losses=records.filter(x=>x.learned.reward<x.baseline.reward-1e-9).length;
const gates={quality:learned.meanReward>=baseline.meanReward+.025,feasibility:learned.feasible>=baseline.feasible,diversity:learned.diversity>=baseline.diversity*.95,novelty:learned.unique>=baseline.unique,paired:wins>losses,policyChange:changed>=8,interactions:learned.interacting>=baseline.interacting};
const report={train:train.length,hold:hold.length,proposals:960,trainEvents:p.events.length,changed,wins,losses,ties:32-wins-losses,baseline,learned,rollback,gates,passed:Object.values(gates).every(Boolean),limitations:'Independent BFS transition validation and simulated feedback; no human preference, general creativity, PLAYER native export or neural learning.'};
fs.writeFileSync(path.join(__dirname,'report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(__dirname,'cases.json'),JSON.stringify(records));fs.writeFileSync(path.join(__dirname,'policy.json'),JSON.stringify({p,history}));
const pick=records.find(x=>x.learned.interacting&&x.learned.feasible)||records.find(x=>x.learned.feasible)||records[0];
fs.writeFileSync(path.join(__dirname,'example.json'),JSON.stringify({brief:pick.brief,A:M.generate(pick.brief,pick.baseline.index),B:M.generate(pick.brief,pick.learned.index),report:pick},null,2));console.log(JSON.stringify(report,null,2));

