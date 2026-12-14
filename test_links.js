const assert=require('node:assert/strict'),C=require('./core');
const mk=(x,y=0,z=0)=>C.physicalBody({kind:'sphere',x,y,z,size:.3});
const a=mk(-1),b=mk(1),l=C.makeLink(a,b);assert.equal(l.rest,2);assert.equal(C.makeLink(a,a),null);
a.x=-2;const old=b.x;for(let i=0;i<10;i++)C.solveLinks([l],a);
assert.equal(a.x,-2);assert(b.x<old);assert(C.linkError(l)<.001);
const c=mk(0),d=mk(2),rigid=C.makeLink(c,d),e=mk(0),g=mk(2),soft=C.makeLink(e,g,'flexivel');
d.x=3;g.x=3;C.solveLinks([rigid]);C.solveLinks([soft]);assert(C.linkError(rigid)<C.linkError(soft));
const points=Array.from({length:12},(_,i)=>mk((i%4-1.5)*1.2,Math.floor(i/4)*1.1,0)),links=C.connectBodies(points);
assert.equal(links.length,11);const connected=new Set([points[0]]);for(let i=0;i<12;i++)for(const l of links)if(connected.has(l.a)||connected.has(l.b)){connected.add(l.a);connected.add(l.b);}assert.equal(connected.size,12);
const entries=points.map(body=>({body,gravity:true,wind:1}));
let maxError=0;for(let i=0;i<600;i++){
 C.stepWorld(entries,1/60,{links,collisions:true,held:i<90?points[0]:null});
 assert(points.every(b=>['x','y','z'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=5-b.r+1e-8)));
 maxError=Math.max(maxError,...links.map(C.linkError));
}
const orphan=mk(0),live=mk(2),lost=C.makeLink(orphan,live);live.x=3;C.stepWorld([{body:live,gravity:false}],1/60,{links:[lost]});assert.equal(live.x,3);
console.log(JSON.stringify({steps:600,bodies:12,links:11,maxError,passed:true}));
