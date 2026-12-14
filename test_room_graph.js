const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const room=C.roomShape({x:10,y:7,z:8,sy:.45,sz:-.25}),body=C.physicalBody({x:0,y:0,z:0,size:.5});
const inside=b=>C.roomPlanes(room).every(([x,y,z,d])=>x*b.x+y*b.y+z*b.z<=d-b.r+1e-5);
for(const mode of C.GRAVITY_MODES){
 const b={...body,x:2,y:2,z:2};
 for(let i=0;i<300;i++){C.stepWorld([{body:b,gravity:true,wind:1}],1/60,{room,gravityMode:mode,gravityStrength:12,time:i/60});assert(inside(b));}
}
const far={...body,x:9,y:0,z:0};C.stepBody(far,1/60,false,0,{room});assert(far.x>8);
const v=C.gravityVector({x:2,y:0,z:0},10,'radial');assert(v.x<0);assert(C.gravityVector({x:2,y:0,z:0},-10,'radial').x>0);
assert.equal(C.gravityVector(body,10,'lateral').x,-10);
const s=C.state(),r=C.rng(117);
for(let i=0;i<700;i++){const d=B.decide(s,r);B.commit(s,C.procedural(s,d),d,'live');if(i%10===0)B.feedback(s,1);}
const b=B.brain(s),nodes=Object.keys(b.nodes).length,edges=Object.keys(b.edges).length;
assert(nodes>220&&edges>650);assert.equal(Object.values(b.nodes).filter(x=>x.id.startsWith('feedback-event:')).length,70);
const original=nodes;
for(let i=0;i<2000;i++){const d=B.decide(s,r,'training');B.commit(s,C.procedural(s,d),d,'training',true);}
assert(Object.keys(b.nodes).length-original<100);assert(Object.keys(b.nodes).length<=B.maxNodes);assert(Object.keys(b.edges).length<=B.maxEdges);assert(Object.values(b.edges).every(e=>b.nodes[e.a]&&b.nodes[e.b]));
console.log(JSON.stringify({physicsSteps:2100,liveCycles:700,trainingCycles:2000,liveNodes:nodes,liveEdges:edges,finalNodes:Object.keys(b.nodes).length,finalEdges:Object.keys(b.edges).length,passed:true}));
