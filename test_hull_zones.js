const assert=require('node:assert/strict'),C=require('./core');
const base=C.roomShape(),initial=C.roomVertices(base),r=C.editRoomCorner(base,6,[3,2,-1]);
assert(r.corners);assert.equal(JSON.stringify(r.corners.slice(0,6)),JSON.stringify(initial.slice(0,6)));assert.equal(JSON.stringify(r.corners[7]),JSON.stringify(initial[7]));assert(C.roomHull(r.corners).volume>1000);
assert.equal(C.editRoomCorner(base,6,[-5,-5,-5]),base);
assert.equal(JSON.stringify(C.roomShape(JSON.parse(JSON.stringify(r)))),JSON.stringify(r));
const b=C.physicalBody({kind:'sphere',x:2,y:0,z:0,size:.5});
for(let i=0;i<600;i++){C.stepWorld([{body:b,gravity:true,wind:4}],1/60,{room:r,gravityMode:'orbital',gravityStrength:17,time:i/60});assert(C.roomPlanes(r).every(([x,y,z,d])=>x*b.x+y*b.y+z*b.z<=d-b.r+1e-5));}
const left=C.physicalBody({x:-3.25,y:0,z:0,size:.3}),right=C.physicalBody({x:3.25,y:0,z:0,size:.3}),zones=C.sanitizeZones({'-1,0,0':{mode:'vertical',strength:-10},'1,0,0':{mode:'vertical',strength:10},bad:{mode:'vertical',strength:10}});
assert.equal(Object.keys(zones).length,2);
for(let i=0;i<30;i++)C.stepWorld([{body:left,gravity:true},{body:right,gravity:true}],1/60,{zones,dimension:3,gravityStrength:0});
assert(left.y>0&&right.y<0);
console.log(JSON.stringify({hullFaces:C.roomHull(r.corners).faces.length,volume:C.roomHull(r.corners).volume,physicsSteps:630,oppositeGravity:true,passed:true}));