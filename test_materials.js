const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const make=(kind,x=0,mode='variado')=>C.physicalBody({kind,x,y:0,z:0,size:.5},mode);
const heavy=make('cube',-.4),light=make('ring',.4);
assert(heavy.mass>light.mass);assert.equal(C.materialName({kind:'sphere'},'variado'),'elastico');
heavy.vx=2;light.vx=-2;const momentum=heavy.mass*heavy.vx+light.mass*light.vx;
C.collideBodies([heavy,light]);assert(Math.abs(momentum-(heavy.mass*heavy.vx+light.mass*light.vx))<1e-8);
assert(Math.abs(heavy.x+.4)<Math.abs(light.x-.4));
const a=make('ring'),b=make('cube');
for(let i=0;i<60;i++){C.stepBody(a,1/60,false,2);C.stepBody(b,1/60,false,2);}
assert(a.x>b.x);
const e=make('sphere',4.4),d=make('line',4.4);e.vx=d.vx=8;
C.stepBody(e,.05,false);C.stepBody(d,.05,false);assert(Math.abs(e.vx)>Math.abs(d.vx));
assert.equal(make('cube',0,'uniforme').mass,1);
const state=C.state(),r=C.rng(14),obs={gravityObjects:true,gravityStrength:9.8,windX:2,fieldStrength:0,collisions:true,materialMode:'variado'};
const original=C.procedural(state,B.decide(state,r)),saved=JSON.stringify(original);
const choice=B.chooseTool(state,obs,r),result=C.compareTool(original.objects,choice.action,obs);assert(B.learnTool(state,choice,result.reward));
assert(Object.values(B.chooseTool(state,{...obs,materialMode:'uniforme'},r).counts).every(n=>n===0));
const combo=B.chooseCombination(state,obs,r);assert(B.learnCombination(state,combo,C.compareCombination(original.objects,combo.parts,obs)));
const seq=B.chooseSequence(state,obs,'forma',r);assert(B.learnSequence(state,seq,C.compareSequence(original.objects,seq.plan,obs,'forma')));
assert.equal(JSON.stringify(original),saved);
const entries=Array.from({length:80},(_,i)=>({body:C.physicalBody({kind:C.TYPES[i%C.TYPES.length],x:(r()-.5)*8,y:(r()-.5)*8,z:(r()-.5)*8,size:.2+r()*.5},'variado'),gravity:true,wind:1,field:2}));
let contacts=0;for(let i=0;i<600;i++){contacts+=C.stepWorld(entries,1/60,{collisions:true});assert(entries.every(({body:b})=>['x','y','z'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=5-b.r+1e-8)));}
assert(contacts>0);console.log(JSON.stringify({stressSteps:600,bodies:80,contacts,passed:true}));
