const assert=require('node:assert/strict'),C=require('./core');
const mk=(x=0,y=0,z=0)=>C.physicalBody({x,y,z,size:.5});
let a=mk(3),b=mk(3),c=mk(3);
for(let i=0;i<60;i++){C.stepBody(a,1/60,false,0,{field:4});C.stepBody(b,1/60,false,0,{field:-4});C.stepBody(c,1/60,false);}
assert(a.x<3&&b.x>3);assert.equal(c.x,3);
a=mk();b=mk();
for(let i=0;i<180;i++){C.stepBody(a,1/60,true,0,{gravityStrength:-9.8});C.stepBody(b,1/60,true,0,{gravityStrength:9.8});}
assert(a.y>4.4&&b.y< -4.4);
a=mk();for(let i=0;i<60;i++)C.stepBody(a,1/60,false,.2);assert(a.x>.02);
a=mk();C.stepBody(a,1/60,false,0,{gravityStrength:20});assert.equal(a.y,0);
a=mk(1);const snapshot=JSON.stringify(a);C.stepBody(a,0,true,5,{field:8});assert.equal(JSON.stringify(a),snapshot);
assert.equal(C.fieldAcceleration(mk(),8).x,0);
let r=C.rng(9),entries=Array.from({length:72},()=>({body:mk((r()-.5)*8,(r()-.5)*8,(r()-.5)*8),gravity:true,wind:.2,field:6}));
let contacts=0;
for(let i=0;i<1200;i++){contacts+=C.stepWorld(entries,1/60,{gravityStrength:i<600?-3:3,collisions:true});assert(entries.every(({body:b})=>['x','y','z'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=5-b.r+1e-8)));}
assert(contacts>0);console.log(JSON.stringify({stressSteps:1200,bodies:72,contacts,passed:true}));
