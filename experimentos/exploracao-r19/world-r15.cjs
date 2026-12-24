'use strict';
/** Opt-in bounded creative rearrangement of a closed virtual world. Core/Brain are native and untouched. */
const C=require('./core'), B=require('./brain'), M=require('./imagination'),crypto=require('node:crypto');
const K=['x','y','z'],avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,clamp=C.clamp,EPS=.006,GAP=.045,BUDGET=192;
const V=o=>K.map(k=>o[k]),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0),norm=a=>Math.hypot(...a),distance=(a,b)=>norm(sub(a,b));
const clone=x=>JSON.parse(JSON.stringify(x)),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),pose=(o,p)=>Object.assign(o,Object.fromEntries(K.map((k,i)=>[k,p[i]])));
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b,vec=(p,a,b)=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x,a,b));
function segNear(a,b,c){let d=sub(b,a),t=clamp(dot(sub(c,a),d)/Math.max(dot(d,d),1e-12),0,1);return add(a,mul(d,t))}
function direction(delta,r){const n=norm(delta);if(n>1e-8)return mul(delta,1/n);const a=[r()-.5,r()-.5,r()-.5];return mul(a,1/Math.max(norm(a),1e-8))}
function checkContract(w){
 if(!exact(w,['schema','seed','room','parts','obstacles','links','corridors'])||w.schema!=='cain.world-reform/1'||!Number.isSafeInteger(w.seed)||w.seed<1||w.seed>2147483647||!vec(w.room,3,4.2)||!Array.isArray(w.parts)||w.parts.length<2||w.parts.length>32||!Array.isArray(w.obstacles)||w.obstacles.length>24||!Array.isArray(w.corridors)||w.corridors.length>6||!Array.isArray(w.links)||w.links.length>80)throw Error('contrato fechado');
 const ids=new Set();
 for(const p of w.parts){
  if(!exact(p,['id','object','fixed','zone','minSize','maxSize'])||typeof p.id!=='string'||!/^p[0-9]{1,2}$/.test(p.id)||ids.has(p.id)||typeof p.fixed!=='boolean'||!exact(p.object,['kind','x','y','z','size','color','motion','phase'])||!C.TYPES.includes(p.object.kind)||!vec(V(p.object),-4.2,4.2)||!finite(p.object.size,.1,.85)||!/^#[0-9a-f]{6}$/.test(p.object.color)||!finite(p.object.motion,0,3)||!finite(p.object.phase,0,6.283)||!Array.isArray(p.zone)||p.zone.length!==2||!p.zone.every(z=>vec(z,-4.2,4.2))||!p.zone[0].every((x,i)=>x<=p.zone[1][i])||!finite(p.minSize,.1,p.object.size)||!finite(p.maxSize,p.object.size,.85)||p.fixed&&(p.minSize!==p.object.size||p.maxSize!==p.object.size))throw Error('papel ou região inválida');ids.add(p.id);
 }
 for(const o of w.obstacles)if(!exact(o,['p','r'])||!vec(o.p,-4.2,4.2)||!finite(o.r,.05,2.5))throw Error('obstáculo inválido');
 for(const o of w.corridors)if(!exact(o,['a','b','r'])||!vec(o.a,-4.2,4.2)||!vec(o.b,-4.2,4.2)||distance(o.a,o.b)<.1||!finite(o.r,.05,1.5))throw Error('corredor inválido');
 const seen=new Set();for(const e of w.links){if(!exact(e,['a','b','min','max'])||!ids.has(e.a)||!ids.has(e.b)||e.a===e.b||!finite(e.min,0,3)||!finite(e.max,e.min,6))throw Error('ligação inválida');let k=[e.a,e.b].sort().join(':');if(seen.has(k))throw Error('ligação duplicada');seen.add(k);}
 return w;
}
function prepare(w){
 checkContract(w);const positions=new Map(w.parts.map((p,i)=>[p.id,i]));
 return {w,planes:C.roomPlanes(C.roomShape(Object.fromEntries(K.map((k,i)=>[k,w.room[i]])))),links:w.links.map(e=>({...e,i:positions.get(e.a),j:positions.get(e.b)})),origin:w.parts.map(p=>clone(p.object))};
}
function metric(p,o,withChange=true){
 const w=p.w,origin=p.origin,errs={roles:0,fixed:0,bounds:0,size:0,volume:0,zone:0,pair:0,obstacle:0,clearance:0,links:0,linkPath:0,change:0};
 let severities=[];
 function record(k,v){if(!Number.isFinite(v))v=100;v=Math.max(0,v);errs[k]=Math.max(errs[k],v);if(v>EPS)severities.push(v);}
 if(!Array.isArray(o)||o.length!==w.parts.length)return {pass:false,loss:1e9,reason:['roles']};
 let vol=0,ov=0;for(let i=0;i<o.length;i++){
  let a=o[i],s=w.parts[i],p0=origin[i];if(!a||typeof a!=='object')return {pass:false,loss:1e9,reason:['roles']};let q=V(a);
  if(!a||!exact(a,['kind','x','y','z','size','color','motion','phase'])||!q.every(Number.isFinite)||!Number.isFinite(a.size)||a.kind!==p0.kind||a.color!==p0.color||a.motion!==p0.motion||a.phase!==p0.phase)record('roles',10);
  if(s.fixed)record('fixed',distance(q,V(p0))+Math.abs(a.size-p0.size));
  for(const h of p.planes)record('bounds',dot(h.slice(0,3),q)+a.size+GAP-h[3]);
  record('size',Math.max(s.minSize-a.size,a.size-s.maxSize));
  if(!finite(a.size,.1,.85)||!vec(q,-4.2,4.2))record('bounds',10);
  for(let j=0;j<3;j++)record('zone',Math.max(s.zone[0][j]-q[j],q[j]-s.zone[1][j]));
  for(const obs of w.obstacles)record('obstacle',obs.r+a.size+GAP-distance(q,obs.p));
  for(const obs of w.corridors)record('clearance',obs.r+a.size+GAP-distance(q,segNear(obs.a,obs.b,q)));
  for(let j=0;j<i;j++)record('pair',a.size+o[j].size+GAP-distance(q,V(o[j])));
  vol+=Math.pow(a.size,3);ov+=Math.pow(p0.size,3);
 }
 record('volume',Math.max(0,.70-vol/ov));
 for(const e of p.links){const a=V(o[e.i]),b=V(o[e.j]),d=distance(a,b);record('links',Math.max(e.min-d,d-e.max));for(const ob of w.obstacles)record('linkPath',ob.r+.065-distance(ob.p,segNear(a,b,ob.p)));}
 const rel=[],shift=[];for(let i=0;i<o.length;i++){shift.push(distance(V(o[i]),V(origin[i])));for(let j=0;j<i;j++)rel.push(Math.abs(distance(V(o[i]),V(o[j]))-distance(V(origin[i]),V(origin[j]))))}
 const relative=avg(rel),movement=avg(shift);if(withChange)record('change',Math.max(.1-relative,.25-movement));
 const pass=Object.values(errs).every(v=>v<=EPS),loss=severities.reduce((s,v)=>s+v*v,0)+severities.length*.005;
 return {pass,loss,errs,reason:Object.keys(errs).filter(k=>errs[k]>EPS),relative,movement,volumeRatio:vol/ov};
}
function fit(p,arr){
 const {w}=p;arr.forEach((o,i)=>{const s=w.parts[i];if(s.fixed){Object.assign(o,s.object);return;}o.size=clamp(o.size,s.minSize,s.maxSize);for(let k=0;k<3;k++){const lo=Math.max(s.zone[0][k],-w.room[k]+o.size+GAP),hi=Math.min(s.zone[1][k],w.room[k]-o.size-GAP);o[K[k]]=lo<=hi?clamp(o[K[k]],lo,hi):(lo+hi)/2}});return arr;
}
function sample(p,r,k){
 const arr=p.origin.map((x,i)=>{const s=p.w.parts[i];if(s.fixed)return clone(x);const q=s.zone[0].map((v,j)=>{const hi=s.zone[1][j],u=r(),a=V(x)[j];return k===0?clamp(a,v,hi):k%3===1?(v+hi)/2+(u-.5)*(hi-v)*.7:v+(hi-v)*u;});return pose({...x,size:k%4===2?s.minSize+(s.maxSize-s.minSize)*r():x.size},q)});
 return fit(p,arr);
}
function repair(p,arr,r,step){
 const {w,links}=p;const push=(i,delta)=>{if(!w.parts[i].fixed)pose(arr[i],add(V(arr[i]),delta))};
 const pair=(i,j,need,sign=1)=>{
  if(need<=0)return;let a=arr[i],b=arr[j],u=direction(sub(V(a),V(b)),r),ma=!w.parts[i].fixed,mb=!w.parts[j].fixed;if(!ma&&!mb)return;
  push(i,mul(u,sign*need*(ma&&mb?.51:1.02)));push(j,mul(u,-sign*need*(ma&&mb?.51:1.02)));
 };
 for(let i=0;i<arr.length;i++)if(!w.parts[i].fixed){let a=arr[i],q=V(a);
  for(const ob of w.obstacles){const d=sub(q,ob.p),need=ob.r+a.size+GAP+.025-norm(d);if(need>0){push(i,mul(direction(d,r),need));q=V(a);}}
  for(const ob of w.corridors){const d=sub(q,segNear(ob.a,ob.b,q)),need=ob.r+a.size+GAP+.025-norm(d);if(need>0){push(i,mul(direction(d,r),need));q=V(a);}}
 }
 for(let i=0;i<arr.length;i++)for(let j=0;j<i;j++){let a=arr[i],b=arr[j],d=distance(V(a),V(b)),need=a.size+b.size+GAP+.02-d;if(need>0)pair(i,j,need);}
 for(const e of links){let a=V(arr[e.i]),b=V(arr[e.j]),d=distance(a,b);if(d>e.max-.02)pair(e.i,e.j,d-e.max+.02,-1);else if(d<e.min+.02)pair(e.i,e.j,e.min+.02-d,1);a=V(arr[e.i]);b=V(arr[e.j]);
  for(const ob of w.obstacles){const delta=sub(segNear(a,b,ob.p),ob.p),need=ob.r+.085-norm(delta);if(need>0){const u=direction(delta,r);push(e.i,mul(u,need));push(e.j,mul(u,need));}}
 }
 // Bounded deformation; only if crowded. Stay within each explicit minimum and volume floor.
 if(step%4===3)for(let i=0;i<arr.length;i++)if(!w.parts[i].fixed){let a=arr[i],s=w.parts[i],obs=w.obstacles.some(ob=>distance(V(a),ob.p)<ob.r+a.size+GAP)||arr.some((b,j)=>i!==j&&distance(V(a),V(b))<a.size+b.size+GAP);if(obs)a.size=Math.max(s.minSize,a.size*.96);}
 if(step%5===4){const v=arr.reduce((x,a)=>x+a.size**3,0),ov=p.origin.reduce((x,a)=>x+a.size**3,0);if(v<ov*.73)for(let i=0;i<arr.length;i++)if(!w.parts[i].fixed)arr[i].size=Math.min(w.parts[i].maxSize,arr[i].size*1.04)}
 return fit(p,arr);
}
function randomMutation(p,arr,r,k){
 const a=clone(arr),t=(k%14)/13,scale=.45*(1-t)+.065;
 for(let i=0;i<a.length;i++)if(!p.w.parts[i].fixed&&r()<.55){pose(a[i],add(V(a[i]),Array.from({length:3},()=>scale*(r()-.5)*2)));if(r()<.16)a[i].size=clamp(a[i].size+(r()-.5)*.08,p.w.parts[i].minSize,p.w.parts[i].maxSize);}
 return fit(p,a);
}
function select(w,arm,options={}){
 const p=prepare(w),r=C.rng((w.seed^0x61a612ac)>>>0),seen=new Set(),types=[],history=[];let best=null,m=null,evaluations=0,valids=0,novels=0;
 function assess(q){
  const z=metric(p,q);evaluations++;for(const e of z.reason)types.push(e);if(z.pass){valids++;const h=hash(q);if(!seen.has(h)){seen.add(h);novels++;history.push(C.shapeDescriptor(q,3));}}
  if(!m||z.loss<m.loss||z.loss===m.loss&&z.relative>m.relative){m=z;best=clone(q);}
  return z;
 }
 if(arm==='native'){
  const s=C.state();s.objects=clone(p.origin);B.brain(s);
  for(let k=0;k<24;k++){let d=B.decide(s,r,'auto'),base=C.procedural(s,{...d,action:'add'}),x=C.curiousWorld(s,d,base,B.curiosityStats(s).records),g=(x.adopted?x.result:base).objects;
   const q=p.origin.map((a,i)=>w.parts[i].fixed?clone(a):pose(clone(a),V(g[Math.floor(i*g.length/p.origin.length)])));assess(fit(p,q));}
 }else if(arm==='random'||arm==='repair'){
  for(let k=0;k<12;k++){let initR=C.rng((w.seed^Math.imul(k+1,0x9e3779b9))>>>0),searchR=C.rng((w.seed^Math.imul(k+1,0x85ebca6b))>>>0);let candidate=sample(p,initR,k),v=assess(candidate);for(let j=1;j<16;j++){
   let q=arm==='repair'?repair(p,clone(candidate),searchR,j):randomMutation(p,candidate,searchR,j),z=assess(q);
   if(arm==='repair'){candidate=q;v=z;}else if(z.loss<v.loss||z.loss===v.loss&&z.relative>v.relative){candidate=q;v=z;}
  }}
 }else throw Error('arm inválido');
 let ds=[];for(let i=0;i<history.length;i++)for(let j=0;j<i;j++)ds.push(C.shapeDistance(history[i],history[j]));
 return {arm,evaluations,valids,novels,diversity:avg(ds),best,metric:m,rejections:Object.fromEntries([...new Set(types)].sort().map(x=>[x,types.filter(y=>y===x).length]))};
}
function commit(w,objects){
 let p,m;try{p=prepare(w);m=metric(p,objects);}catch(e){return {accepted:false,nativeCommitted:false,persistentLearning:false,reason:'invalid_contract_or_proposal'};}const blank={accepted:false,nativeCommitted:false,persistentLearning:false,reason:'contract_rejected',metric:m};
 if(!m.pass)return blank;
 const inputHash=hash(w),oHash=hash(objects);let sandbox,item,initial;
 try{
  sandbox=C.state();initial=M.strictProposal({title:'Mundo-fonte',action:'add',objects:p.origin});
  B.commit(sandbox,initial,{seed:w.seed,mode:'architecture',source:null,action:'add',pressure:0,command:'sandbox-source'},'procedural',true);
  const strict=M.strictProposal({title:'Reforma candidata',action:'replace',objects});
  if(hash(strict.objects)!==oHash)return {...blank,reason:'native_canonicalization_changed'};
  item=B.commit(sandbox,strict,{seed:w.seed,mode:'architecture',source:null,action:'replace',pressure:0,command:'r15-reform'},'procedural',true);
 }catch(e){return {...blank,reason:'native_refused:'+String(e.message).slice(0,150)};}
 const post=metric(p,item.preview),nativeEqual=hash(item.preview)===oHash&&hash(sandbox.objects)===oHash&&hash(w)===inputHash;
 if(!post.pass||!nativeEqual||sandbox.cycle!==2||B.brain(sandbox).simulated!==2)return {...blank,nativeCommitted:true,reason:'native_postcondition',metric:post};
 return {...blank,accepted:true,nativeCommitted:true,reason:'native_virtual_geometry_commit',metric:post,cycle:sandbox.cycle,simulated:B.brain(sandbox).simulated,sourceHash:inputHash,outputHash:oHash,roleBindings:w.parts.map((p,i)=>({role:p.id,inputKind:p.object.kind,outputIndex:i})),descriptor:C.shapeDescriptor(item.preview,3)};
}
// Explicitly bounded exploration. No external objective, no external state. Goals inferred from observed violations or an optional search for a different valid arrangement.
function idle(world,history=[]){
 if(!Array.isArray(history)||history.length>96||history.some(h=>typeof h!=='string'||!/^[0-9a-f]{64}$/.test(h)))throw Error('memória inválida');const p=prepare(world),before=metric(p,p.origin,false),reason=before.pass?'explorar variação geométrica':'consertar '+before.reason.join(', '),res=select(world,'repair');
 const receipt=res.metric.pass?commit(world,res.best):{accepted:false,reason:'no_valid_hypothesis',metric:res.metric};
 if(receipt.accepted&&history.includes(receipt.outputHash))return {reason,before,search:res,receipt:{accepted:false,reason:'duplicate_memory'}};
 // Since output gate requires structural variation, stable worlds keep constraint validity and differ from source.
 return {reason,before,search:res,receipt};
}
module.exports=Object.freeze({checkContract,prepare,metric,select,commit,idle,GAP,EPS,BUDGET,hash});
