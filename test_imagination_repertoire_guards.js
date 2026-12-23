'use strict';
const assert=require('node:assert/strict'),R=require('./imagination_repertoire'),M=require('./imagination'),C=require('./core');
const p=R.train(),before=JSON.stringify(p),d=M.makeDonors(299993,'compact');
d.brief.countMin=39;d.brief.countMax=40;
const a=R.arm(d,299993,p);assert.equal(a.attempts,12);assert.equal(a.passing,0);assert.equal(a.abstained,true);assert.equal(a.best,null);assert.equal(a.route,null);assert.equal(JSON.stringify(p),before);
const q=C.state();const q0=JSON.stringify(q);assert.throws(()=>R.run(R.TRAIN[1],'compact',p),/Training seed/);assert.equal(JSON.stringify(q),q0);
assert.throws(()=>R.feedback(p,'compact',-1,0,{score:0},0));
assert.throws(()=>R.feedback(p,'compact',0,0,{score:0},2));
console.log(JSON.stringify({guard:'PASS',impossibleBriefAbstention:true,noAcceptedScene:true,modelFrozen:true,trainingSeedForbidden:true,invalidFeedbackRejected:true}));
