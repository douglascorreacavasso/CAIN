/* CAIN_Lab R3: experimental learned repertoire of native recipe pairs.
   Synthetic objective feedback only. No live state, model, file or network access. */
(function(root){
'use strict';
const C=typeof module!=='undefined'?require('./core'):root.Cain,
 Brain=typeof module!=='undefined'?require('./brain'):root.Brain,
 M=typeof module!=='undefined'?require('./imagination'):root.CainImagination,
 N=typeof module!=='undefined'?require('./imagination_niches'):root.CainImaginationNiches;
const F=['compact','weave','balance'], K=C.TYPES, avg=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:0,
 clamp=C.clamp, COPY=x=>JSON.parse(JSON.stringify(x)), BUDGET=12;
const MOTIFS=[
 {name:'arco aberto',a:7,b:5,axis:'z',kind:2,secondary:5,extent:.91},
 {name:'aglomerado',a:6,b:1,axis:'z',kind:0,secondary:4,extent:.50},
 {name:'espinha',a:3,b:0,axis:'x',kind:4,secondary:2,extent:.95},
 {name:'dois polos',a:4,b:1,axis:'y',kind:1,secondary:0,extent:.83},
 {name:'colunas',a:4,b:2,axis:'y',kind:3,secondary:1,extent:.88},
 {name:'casca',a:6,b:2,axis:'z',kind:5,secondary:3,extent:.78}
];
const VARS=[
 {size:.10,amp:.08,blend:.09,role:.91,space:.92},
 {size:.13,amp:.11,blend:.18,role:.77,space:1.02},
 {size:.12,amp:.12,blend:.06,role:.86,space:.82},
 {size:.13,amp:.11,blend:.63,role:.38,space:1.06}
];
const TRAIN=Array.from({length:36},(_,i)=>164003+i*53), DEV=Array.from({length:12},(_,i)=>196613+i*47);
function nativePointPair(d,seed,m,v){
 const z=MOTIFS[m],a=C.GEOMETRY_BASES[z.a],b=C.GEOMETRY_BASES[z.b],
  g={a,b,scale:C.GEOMETRY_SCALES[v%3],spacing:C.GEOMETRY_SPACING[(m+v)%3],axis:z.axis,mirror:!!(v%2)};
 const r=C.geometryPair(C.state(),{seed:(seed^Math.imul(m*4+v+1,0x9e3779b1))>>>0,source:d.visual,mode:['orbit','swarm','rhythm','architecture','sculpture','garden'][m],action:'add',pressure:0},g);
 return {g,raw:r.candidate.objects};
}
function boxFit(objects,target){
 const spans=['x','y','z'].map(k=>[Math.min(...objects.map(p=>p[k])),Math.max(...objects.map(p=>p[k]))]);
 const f=target/Math.max(.01,...spans.map(x=>x[1]-x[0]));
 for(let i=0;i<3;i++)for(const p of objects)p[['x','y','z'][i]]=(p[['x','y','z'][i]]-(spans[i][0]+spans[i][1])/2)*f;
}
function relax(o){
 let edits=0;
 for(let step=0;step<12;step++)for(let i=0;i<o.length;i++)for(let j=0;j<i;j++){
  const p=o[i],q=o[j],dv=['x','y','z'].map(k=>p[k]-q[k]),len=Math.hypot(...dv),need=p.size+q.size+.025;
  if(len<need){const u=len>1e-8?dv.map(v=>v/len):[Math.cos(i),Math.sin(i),0],f=(need-len)*.51;for(let a=0;a<3;a++){const k=['x','y','z'][a];p[k]+=u[a]*f;q[k]-=u[a]*f;}edits++;}
 }
 for(const k of ['x','y','z']){const c=avg(o.map(p=>p[k]));for(const p of o)p[k]-=c;}
 return edits;
}
function proposal(d,seed,m,v){
 const z=MOTIFS[m],cfg=VARS[v],{g,raw}=nativePointPair(d,seed,m,v);
 const n=12+(m*3+v*2)%9, r=C.rng((seed^Math.imul(m*4+v+1,0x7feb352d))>>>0);
 const o=Array.from({length:n},(_,j)=>({...raw[Math.floor(j*raw.length/n)]}));
 // Deform native two-recipe composition with different spatial/functional grammar.
 // Geometry uses relative coordinates from native recipes plus structural donor.
 const center=['x','y','z'].map(k=>avg(o.map(p=>p[k])));for(const p of o)for(let i=0;i<3;i++)p[['x','y','z'][i]]-=center[i];
 o.sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);
 const tau=Math.PI*2,rot=r()*tau;
 for(let j=0;j<n;j++){
  const p=o[j], q=d.structure.objects[Math.floor(j*d.structure.objects.length/n)], t=j/(n-1),a=t*tau+rot,
  x=p.x,y=p.y,z0=p.z, h=j%2?1:-1;
  let pos;
  switch(m){
   case 0:pos=[Math.cos(a)*1.8+.19*x,Math.sin(a)*1.5+.19*y,.25*z0+h*.18];break;
   case 1:pos=[.75*x,.8*y,.82*z0];break;
   case 2:pos=[(t-.5)*4.2,.20*y+.16*Math.sin(a*3),.18*z0];break;
   case 3:pos=[h*1.9+.28*x,.65*y,.48*z0+h*.28];break;
   case 4:pos=[.34*x,.91*y+2*(t-.5),.34*z0];break;
   default:pos=[Math.cos(a*2)*(1.04+.19*x),.95*Math.sin(a*2)+.16*y,(t-.5)*2.2+.22*z0];
  }
  for(let i=0;i<3;i++){const k=['x','y','z'][i];p[k]=pos[i]*(1-cfg.blend)+cfg.blend*q[k];}
  p.kind=(j===0||r()>cfg.role)?(v===3?q.kind:K[z.secondary]):K[z.kind];
  p.color=d.visual.palette[(j+m+v)%d.visual.palette.length];p.size=cfg.size+cfg.amp*d.audio.envelope[Math.floor(j*12/n)];
  p.motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];p.phase=t*6.283;
 }
 // Preserve explicit clearance margin even for the largest recipe/size.
 const target=Math.min(d.brief.maxExtent-.65,(d.brief.maxExtent-.65)*(v===3?1:z.extent)*cfg.space);
 boxFit(o,target);
 if(d.family==='weave'){o.sort((a,b)=>a.x-b.x||a.z-b.z);for(let j=0;j<n;j++)o[j].z=(j%2?1:-1)*(.28+Math.abs(o[j].z)*.60);}
 const adjustments=relax(o);
 o.sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);for(let j=0;j<n;j++)o[j].motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];
 return {title:'R3 '+z.name+' / '+(v+1),recipe:null,objects:o,action:'add',usedInput:true,genome:g,adjustments,motif:m,variant:v};
}
function freshPolicy(){return {schema:'cain-lab-repertoire-feedback/1',source:'automatic-synthetic-objective',trainSeeds:[],stats:Object.fromEntries(F.map(f=>[f,MOTIFS.map(()=>VARS.map(()=>({n:0,sum:0,passed:0})))]))};}
function feedback(policy,f,m,v,metrics,diversity){
 if(policy?.schema!=='cain-lab-repertoire-feedback/1'||!F.includes(f)||!Number.isInteger(m)||!MOTIFS[m]||!Number.isInteger(v)||!VARS[v]||!Number.isFinite(metrics?.score)||!Number.isFinite(diversity)||diversity<0||diversity>1)throw Error('Invalid objective feedback');
 const s=policy.stats[f][m][v];
 // Reward constructed only from evaluated metric and novelty within trial, not simulated human opinion.
 const reward=metrics.pass?metrics.score+.10*diversity+.25*metrics.utility:-.5+.15*metrics.score;
 s.n++;s.sum+=reward;s.passed+=Number(metrics.pass);return reward;
}
function variants(policy,f,m){
 if(!policy)return [0,3];
 const c=policy.stats[f][m];
 // Two distinct variants per motif, ranked on frozen objective evidence.
 return [[0,1,2].sort((a,b)=>(c[b].sum/Math.max(1,c[b].n))-(c[a].sum/Math.max(1,c[a].n))||c[b].passed-c[a].passed||a-b)[0],3];
}
function train(seeds=TRAIN){
 if(!Array.isArray(seeds)||seeds.length<12||new Set(seeds).size!==seeds.length)throw Error('Invalid training cohort');
 const policy=freshPolicy();policy.trainSeeds=[...seeds];
 for(let i=0;i<seeds.length;i++){
  const seed=seeds[i],f=F[i%3],d=M.makeDonors(seed,f),rows=[];
  for(let round=0;round<2;round++)for(let m=0;m<6;m++){
   const v=(Math.floor(i/3)+m+2*round)%4, q=proposal(d,seed,m,v),met=M.inspect(q,d),ds=rows.filter(x=>x.valid).map(x=>C.shapeDistance(x.descriptor,met.descriptor));
   feedback(policy,f,m,v,met,avg(ds.filter(Number.isFinite)));rows.push(met);
  }
 }
 return policy;
}
function routeProbe(objects,extent){
 // Independent 2D conservative projection proxy: 25x25 grid, disc collisions plus .10 avatar radius.
 // Opposite entry/exit are fixed; no geometry editing or route score enters training.
 const n=25,R=extent/2+.35,step=R*2/(n-1),idx=(x,y)=>y*n+x, free=Array.from({length:n*n},(_,i)=>{
  const x=(i%n)*step-R,y=Math.floor(i/n)*step-R;
  return objects.every(p=>Math.hypot(p.x-x,p.z-y)>p.size+.10);
 });
 const start=idx(0,12),goal=idx(24,12);
 if(!free[start]||!free[goal])return {reachable:false,coverage:0,stretch:null};
 const queue=[start],dist=new Int16Array(n*n).fill(-1);dist[start]=0;
 for(let at=0;at<queue.length;at++){
  const k=queue[at],x=k%n,y=Math.floor(k/n);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,j=idx(xx,yy);if(xx<0||xx>=n||yy<0||yy>=n||!free[j]||dist[j]>=0)continue;dist[j]=dist[k]+1;queue.push(j);}
 }
 return {reachable:dist[goal]>=0,coverage:queue.length/n**2,stretch:dist[goal]>=0?dist[goal]/(n-1):null};
}
function sandbox(q,seed,m){
 const s=C.state(),v=M.strictProposal(q),mode=['orbit','swarm','rhythm','architecture','sculpture','garden'][m];
 const item=Brain.commit(s,v,{seed,mode,source:null,action:'add',pressure:0,command:'repertoire-r3'},'procedural',true);
 if(s.cycle!==1||Brain.brain(s).simulated!==1||s.objects.length!==v.objects.length)throw Error('Invalid sandbox');
 return {schema:'cain-lab-imagination-sandbox/1',objects:COPY(item.preview),simulated:1,cycle:1};
}
function arm(d,seed,policy){
 const rows=[];for(let round=0;round<2;round++)for(let m=0;m<MOTIFS.length;m++){
  const v=variants(policy,d.family,m)[round];let q,met,native=null;
  try{q=proposal(d,seed,m,v);met=M.inspect(q,d);if(met.valid)native=sandbox(q,seed,m);}
  catch(e){met={valid:false,feasible:false,pass:false,score:0,utility:0,novelty:0,reason:String(e.message).slice(0,120)};}
  rows.push({index:rows.length,motif:MOTIFS[m].name,variant:v,adjustments:q?.adjustments||0,objectsTested:q?.objects.length||0,...met,native});
 }
 const valid=rows.filter(x=>x.valid&&x.native),passed=valid.filter(x=>x.pass),best=(passed.some(r=>r.utility>=.83)?passed.filter(r=>r.utility>=.83):passed).slice().sort((a,b)=>b.score-a.score||a.index-b.index)[0]||null,ds=[];
 for(let i=0;i<valid.length;i++)for(let j=0;j<i;j++)ds.push(C.shapeDistance(valid[i].descriptor,valid[j].descriptor));
 const signatures=new Set(valid.map(r=>JSON.stringify([...r.descriptor.kinds,...r.descriptor.dist].map(v=>Math.round(v*20)))));
 return {attempts:rows.length,valid:valid.length,feasible:valid.filter(r=>r.feasible).length,passing:passed.length,unique:signatures.size,diversity:avg(ds),objectsTested:rows.reduce((s,r)=>s+r.objectsTested,0),adjustments:rows.reduce((s,r)=>s+r.adjustments,0),best,abstained:!best,route:best?routeProbe(best.native.objects,d.brief.maxExtent):null,trials:rows.map(({native,...r})=>r)};
}
function run(seed,family,policy){
 if(policy?.trainSeeds?.includes(seed))throw Error('Training seed cannot be reused for evaluation');
 const d=M.makeDonors(seed,family),r=N.run(seed,family),arms={...r.arms,D0:arm(d,seed,null),D:arm(d,seed,policy)};
 for(const key of ['A','B','C']){const a=arms[key];a.route=a.best?.pass&&a.best.native?routeProbe(a.best.native.objects,d.brief.maxExtent):null;}
 return {schema:'cain-lab-repertoire-report/1',seed,family,donorIds:r.donorIds,arms,scope:'synthetic experimental sandbox, never changes active session; projection route is a proxy, not game'};
}
const api={train,feedback,freshPolicy,run,arm,proposal,routeProbe,variants,TRAIN,DEV,MOTIFS:MOTIFS.map(x=>x.name),BUDGET};
if(typeof module!=='undefined')module.exports=api;else root.CainImaginationRepertoire=api;
})(globalThis);
