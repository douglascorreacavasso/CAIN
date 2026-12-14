const assert=require('node:assert/strict'),C=require('./core');
const mk=(x,y=0,z=0)=>C.physicalBody({x,y,z,size:.5});
let a=mk(-.4),b=mk(.4);a.vx=2;b.vx=-2;
assert.equal(C.collideBodies([a,b]),1);assert(a.x<b.x);assert(a.vx<0&&b.vx>0);assert(b.x-a.x>.95);
a=mk(0);b=mk(0);C.collideBodies([a,b],a);assert.equal(a.x,0);assert(b.x>.8);
a=mk(0,2);const original=a.y;assert.equal(C.stepWorld([{body:a,gravity:true}],0),0);assert.equal(a.y,original);
C.stepWorld([{body:a,gravity:true,wind:4}],1/60);assert(a.y<original&&a.x>0);
const source={x:0,y:3,z:0,size:.4};a=C.physicalBody(source);
for(let i=0;i<600;i++)C.stepWorld([{body:a,gravity:true,wind:2}],1/60,{collisions:true});
assert(Math.abs(a.y+4.6)<.05);assert(Math.abs(a.x)<=4.6);assert.equal(source.y,3);
let r=C.rng(11),entries=Array.from({length:80},()=>({body:mk((r()-.5)*7,(r()-.5)*7,(r()-.5)*7),gravity:true,wind:-1}));
let contacts=0;
for(let i=0;i<600;i++){contacts+=C.stepWorld(entries,1/60,{collisions:true});assert(entries.every(({body:b})=>['x','y','z'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=5-b.r+1e-8)));}
assert(contacts>0);console.log(JSON.stringify({steps:1201,stressBodies:80,contacts,passed:true}));
