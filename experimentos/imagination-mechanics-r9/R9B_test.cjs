'use strict';
const assert=require('assert').strict,fs=require('fs'),M=require('./mechanics');
const B=(family,seed,target)=>({schema:'cain-mechanics-brief/1',family,seed,target});
const train=Array.from({length:48},(_,i)=>B(['aisle','courtyard'][i%2],3909117+i*139,18+(i%5)*3));
const calibration=Array.from({length:24},(_,i)=>B(['aisle','courtyard'][i%2],4909123+i*149,17+(i%5)*3));
const hold=Array.from({length:32},(_,i)=>B(['zigzag','cross'][i%2],5909131+i*151,17+(i%5)*3));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const pool=b=>Array.from({length:12},(_,k)=>M.generate(b,k));
const estimate=(p,q)=>M.features(q).reduce((s,x,i)=>s+x*p.weights[i],0);
let utility=M.policy(),causal=M.policy();
for(const b of train)for(const q of pool(b)){const e=M.evaluate(q),event={id:b.seed+':'+q.index,origin:'simulation',features:M.features(q)};utility=M.update(utility,{...event,rating:e.reward});causal=M.update(causal,{...event,rating:e.interacting?1:0});}
assert.deepEqual(M.rollback(utility,0),M.policy());assert.deepEqual(M.rollback(causal,0),M.policy());
assert.equal(new Set([...train,...calibration,...hold].map(x=>x.seed)).size,104);
const data=bs=>bs.map(b=>({b,qs:pool(b)}));
function fixed(rows,parameters,learned=true){const past=[],out=[];
 for(const {b,qs} of rows){const modeCounts=Object.fromEntries(['key','switch','compound'].map(k=>[k,past.filter(q=>q.mode===k).length]));
 const rank=q=>{const diverse=past.length?mean(past.slice(-8).map(x=>M.diversity(q,x))):.5;const pred=learned?estimate(utility,q):0,inter=learned?estimate(causal,q):0;return M.score(q)+parameters.learn*pred+parameters.inter*inter+parameters.div*diverse-parameters.quota*(modeCounts[q.mode]/Math.max(1,past.length));};
 const q=qs.slice().sort((x,y)=>rank(y)-rank(x)||x.index-y.index)[0];past.push(q);out.push({b,q,e:M.evaluate(q)});}
 return out;
}
const metrics=rows=>{const qs=rows.map(x=>x.q);return {feasible:rows.filter(x=>x.e.feasible).length,meanReward:mean(rows.map(x=>x.e.reward)),compound:qs.filter(x=>x.mode==='compound').length,interacting:rows.filter(x=>x.e.interacting).length,unique:new Set(qs.map(M.signature)).size,diversity:mean(qs.flatMap((q,i)=>qs.slice(i+1).map(x=>M.diversity(q,x))))};};
const baseline=rows=>rows.map(({b,qs})=>{const q=M.choose(qs);return {b,q,e:M.evaluate(q)};});
const cal=data(calibration),baseCal=metrics(baseline(cal)),options=[];
for(const learn of [.25,.5,1])for(const inter of [0,1,2])for(const div of [.15,.4])for(const quota of [.5,1.5]){const params={learn,inter,div,quota},m=metrics(fixed(cal,params));const loss=m.meanReward+0.15*m.diversity+.02*m.interacting-.02*Math.max(0,baseCal.feasible-m.feasible);options.push({params,m,loss});}
options.sort((a,b)=>b.loss-a.loss);const parameters=options[0].params;
fs.writeFileSync(__dirname+'/R9B_frozen_policy.json',JSON.stringify({parameters,baseCal,options,utility,causal,train,calibration},null,2));
// New unseen reserve is first evaluated here, after policy and calibration are serialized.
const rows=data(hold),aa=baseline(rows),bb=fixed(rows,parameters),cc=fixed(rows,parameters,false),A=metrics(aa),Bv=metrics(bb),C=metrics(cc);
const wins=bb.filter((x,i)=>x.e.reward>aa[i].e.reward+1e-9).length,losses=bb.filter((x,i)=>x.e.reward<aa[i].e.reward-1e-9).length;
const gates={quality:Bv.meanReward>=A.meanReward+.025,feasible:Bv.feasible>=A.feasible,diversity:Bv.diversity>=A.diversity*.95,novelty:Bv.unique>=A.unique,paired:wins>losses,interactions:Bv.interacting>=Math.max(1,A.interacting),feedbackSpecific:Bv.meanReward>=C.meanReward+.015};
const report={train:48,calibration:24,hold:32,parameters,A,B:Bv,C,wins,losses,ties:32-wins-losses,gates,passed:Object.values(gates).every(Boolean),limitations:'Simulated policies, independent holdout; not human preference, no native PLAYER export, no neural training.'};
fs.writeFileSync(__dirname+'/R9B_report.json',JSON.stringify(report,null,2));fs.writeFileSync(__dirname+'/R9B_cases.json',JSON.stringify({A:aa,B:bb,C:cc}));
console.log(JSON.stringify(report,null,2));

