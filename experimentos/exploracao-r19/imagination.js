/* CAIN_Lab optional pilot. Uses its own native Core/Brain; no Autotelic code. */
(function(root){
'use strict';
const C=typeof module!=='undefined'?require('./core'):root.Cain,B=typeof module!=='undefined'?require('./brain'):root.Brain;
const FAMILIES=['compact','weave','balance'],MODES=['constellation','orbit','architecture','swarm','fracture','garden','rhythm','sculpture'];
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,clamp=C.clamp,copy=x=>JSON.parse(JSON.stringify(x));
const RGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),rgbDist=(a,b)=>Math.hypot(...RGB(a).map((v,i)=>v-RGB(b)[i]))/Math.sqrt(3);
function paletteColor(h){const x=1-Math.abs((h/60)%2-1),q=h<60?[1,x,0]:h<120?[x,1,0]:h<180?[0,1,x]:h<240?[0,x,1]:h<300?[x,0,1]:[1,0,x];return '#'+q.map(v=>Math.round(32+v*210).toString(16).padStart(2,'0')).join('');}
function makeDonors(seed,family){
 if(!Number.isSafeInteger(seed)||seed<1||seed>2147483647||!FAMILIES.includes(family))throw Error('Semente/desafio inválido.');
 const r=C.rng(seed),h=r()*360,palette=Array.from({length:4},(_,i)=>paletteColor((h+i*(55+15*r()))%360));
 const cells=Array.from({length:36},(_,i)=>palette[(i+Math.floor(i/6)+Math.floor(r()*2))%4]);
 const visual={name:'Visual sintético '+seed,fingerprint:'lab-v-'+seed,palette,cells,width:6,height:6};
 const audio=[];for(let j=0;j<12;j++){const amp=.13+.75*r(),hz=170+850*r();for(let i=0;i<64;i++)audio.push(amp*Math.sin(2*Math.PI*hz*i/8000)*(.7+.3*Math.sin(Math.PI*i/63)));}
 const rms=Array.from({length:12},(_,j)=>Math.sqrt(avg(audio.slice(j*64,j*64+64).map(x=>x*x))));
 const lo=Math.min(...rms),hi=Math.max(...rms),envelope=rms.map(x=>hi>lo?(x-lo)/(hi-lo):.5);
 const state=C.state(),recipe=family==='compact'?'rede':family==='weave'?'ondas':'simetria';
 const structure=C.validate(C.procedural(state,{seed:seed^0x4203,source:null,mode:'architecture',action:'add',pressure:0},recipe)).objects;
 const references=[
  C.validate(C.procedural(C.state(),{seed:seed^0x1825,source:visual,mode:'orbit',action:'add',pressure:0},'portal')).objects,
  C.validate(C.procedural(C.state(),{seed:seed^0x2811,source:null,mode:'rhythm',action:'add',pressure:0},'ondas')).objects,
  structure
 ];
 return {schema:'cain-lab-imagination-donors/1',seed,family,visual:{...visual,features:C.visualFeatures(visual)},audio:{id:'lab-a-'+seed,rate:8000,samples:audio,envelope},structure:{id:'lab-s-'+seed,recipe,objects:structure},references:references.map(o=>C.shapeDescriptor(o,3)),
  brief:{countMin:12,countMax:22,maxExtent:family==='compact'?4.3:6.8,maxOverlap:.025,centerMax:family==='balance'?.6:1.6,kindMin:2}};
}
function strictProposal(result){
 if(!result||!Array.isArray(result.objects)||result.objects.length<1||result.objects.length>40||result.objects.some(o=>!o||!C.TYPES.includes(o.kind)||!['x','y','z','size','motion','phase'].every(k=>Number.isFinite(o[k]))||Math.max(...['x','y','z'].map(k=>Math.abs(o[k])))>4.2||o.size<.1||o.size>.85||!/^#[0-9a-f]{6}$/i.test(o.color)))throw Error('Proposta fora dos limites.');
 return C.validate(result);
}
function inspect(result,donors){
 let q;try{q=strictProposal(result);}catch(e){return {valid:false,feasible:false,pass:false,score:0,utility:0,novelty:0,reason:e.message};}
 const o=q.objects,b=donors.brief,n=o.length,descriptor=C.shapeDescriptor(o,3),distances=donors.references.map(x=>C.shapeDistance(descriptor,x)),novelty=Math.min(...distances);
 const overlap=[];for(let i=0;i<n;i++)for(let j=0;j<i;j++)overlap.push(clamp(1-Math.hypot(o[i].x-o[j].x,o[i].y-o[j].y,o[i].z-o[j].z)/(o[i].size+o[j].size),0,1));
 const maxOverlap=overlap.length?Math.max(...overlap):0,clearance=C.geometryClearance(o,3);
 const extent=Math.max(...['x','y','z'].map(k=>Math.max(...o.map(p=>p[k]+p.size))-Math.min(...o.map(p=>p[k]-p.size))));
 const center=Math.hypot(...['x','y','z'].map(k=>avg(o.map(p=>p[k]))));
 const sorted=o.slice().sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z),depth=sorted.slice(1).filter((p,i)=>p.z*sorted[i].z<0).length/Math.max(1,n-1);
 const constraints={count:n>=b.countMin&&n<=b.countMax,extent:extent<=b.maxExtent,clearance:maxOverlap<=b.maxOverlap,center:center<=b.centerMax,kinds:new Set(o.map(p=>p.kind)).size>=b.kindMin,depth:donors.family!=='weave'||depth>=.45};
 const feasibility=avg(Object.values(constraints).map(Number)),feasible=Object.values(constraints).every(Boolean);
 const color=1-avg(o.map(p=>Math.min(...donors.visual.palette.map(h=>rgbDist(p.color,h)))));
 // Match 12-bin envelope to sizes/motion by spatial order, not hidden generator indices.
 const rhythm=1-avg(sorted.map((p,i)=>Math.abs(clamp((p.motion-.15)/1.7,0,1)-donors.audio.envelope[Math.floor(i*12/n)])));
 const layout=1-C.shapeDistance(descriptor,donors.references[2]);
 const utility=.35*color+.35*rhythm+.30*layout,score=(.65*utility+.35*novelty)*(.45+.55*feasibility);
 return {valid:true,feasible,pass:feasible&&utility>=.65&&novelty>=.12,score,utility,novelty,descriptor,distances,clearance,maxOverlap,extent,center,depth,color,rhythm,layout,constraints,reason:feasible?novelty<.12?'novidade_insuficiente':utility<.65?'utilidade_insuficiente':null:'restrições:'+Object.keys(constraints).filter(k=>!constraints[k]).join(',')};
}
function proposalA(d,seed,i){
 const state=C.state(),mode=MODES[i%MODES.length],recipe=C.GEOMETRY_BASES[i%C.GEOMETRY_BASES.length],dec={seed:(seed^Math.imul(i+1,0x9e3779b1))>>>0,source:d.visual,mode,action:'add',pressure:0};
 return C.procedural(state,dec,recipe);
}
function proposalB(d,seed,i){
 const state=C.state(),r=C.rng((seed^Math.imul(i+1,0x9e3779b1))>>>0),a=C.GEOMETRY_BASES[(i*3)%C.GEOMETRY_BASES.length],b0=C.GEOMETRY_BASES[(i*5+2)%C.GEOMETRY_BASES.length],b=a===b0?C.GEOMETRY_BASES[(i*5+3)%C.GEOMETRY_BASES.length]:b0;
 const genome={a,b,scale:C.GEOMETRY_SCALES[i%3],spacing:C.GEOMETRY_SPACING[(i+1)%3],axis:C.GEOMETRY_AXES[i%3],mirror:i%2===0};
 const dec={seed:(seed^Math.imul(i+1,0x9e3779b1))>>>0,source:d.visual,mode:MODES[i%8],action:'add',pressure:0};
 const paired=C.geometryPair(state,dec,genome),raw=paired.candidate.objects;
 if(!Array.isArray(raw)||raw.length<12)throw Error('Genoma nativo sem objetos');
 const n=12+i%7,objects=Array.from({length:n},(_,j)=>({...raw[Math.floor(j*raw.length/n)]}));
 // Multi-objective construction: varies geometry pair/axis/scale, blends selected structural donor.
 const layout=d.structure.objects,blend=[.12,.28,.42][i%3];
 for(let j=0;j<n;j++){const p=objects[j],q=layout[Math.floor(j*layout.length/n)];for(const k of ['x','y','z'])p[k]=(1-blend)*p[k]+blend*q[k];p.color=d.visual.palette[(j+i)%d.visual.palette.length];p.size=.22+.18*d.audio.envelope[Math.floor(j*12/n)];p.motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];p.phase=(j/n)*6.283;}
 // Before scoring, deterministic bounded clearance relaxation. Unlike copying a donor, uses distinct transformed paired recipes.
 const spanLimit=d.brief.maxExtent-.9;
 const initialSpan=Math.max(...['x','y','z'].map(k=>Math.max(...objects.map(p=>p[k]))-Math.min(...objects.map(p=>p[k])))),factor=Math.min(1,spanLimit/Math.max(.001,initialSpan));
 for(const k of ['x','y','z']){const c=avg(objects.map(p=>p[k]));for(const p of objects)p[k]=(p[k]-c)*factor;}
 if(d.family==='weave'){objects.sort((a,b)=>a.x-b.x);for(let j=0;j<n;j++)objects[j].z=(j%2?1:-1)*(.35+Math.abs(objects[j].z)*.6);}
 let adjustments=0;
 for(let step=0;step<6;step++)for(let j=0;j<n;j++)for(let k=0;k<j;k++){
  const p=objects[j],q=objects[k],need=p.size+q.size+.025,delta=['x','y','z'].map(t=>p[t]-q[t]),len=Math.hypot(...delta);
  if(len<need){const unit=len>1e-6?delta.map(v=>v/len):[Math.cos(j),Math.sin(j),0],shift=(need-len)*.50;for(let a=0;a<3;a++){const key=['x','y','z'][a];p[key]=clamp(p[key]+unit[a]*shift,-3.9,3.9);q[key]=clamp(q[key]-unit[a]*shift,-3.9,3.9);}adjustments++;}
 }
 const center=['x','y','z'].map(k=>avg(objects.map(p=>p[k])));if(d.family==='balance')for(const p of objects)for(let j=0;j<3;j++)p[['x','y','z'][j]]-=center[j];
 // Sort merely for mapping envelope to final spatial order.
 objects.sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);for(let j=0;j<n;j++)objects[j].motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];
 return {title:'Hipótese combinatória '+(i+1),objects,action:'add',usedInput:true,genome,adjustments};
}
function sandbox(result,seed,mode){
 const s=C.state(),p=strictProposal(result),d={seed,mode,source:null,action:'add',pressure:0,command:'imagination-pilot'};
 const item=B.commit(s,p,d,'procedural',true);
 if(s.cycle!==1||s.objects.length!==p.objects.length||B.brain(s).simulated!==1)throw Error('Sandbox inválido');
 return {objects:copy(item.preview),schema:'cain-lab-imagination-sandbox/1',simulated:B.brain(s).simulated,cycle:s.cycle,graph:{nodes:Object.keys(B.brain(s).nodes).length,edges:Object.keys(B.brain(s).edges).length}};
}
function run(seed,family){
 const donors=makeDonors(seed,family),arms={A:[],B:[]};
 for(let i=0;i<12;i++)for(const k of ['A','B']){
  let q,metrics,native=null;try{q=k==='A'?proposalA(donors,seed,i):proposalB(donors,seed,i);metrics=inspect(q,donors);if(metrics.valid)native=sandbox(q,seed,MODES[i%8]);}catch(e){metrics={valid:false,feasible:false,pass:false,score:0,utility:0,novelty:0,reason:String(e.message).slice(0,120)};}
  arms[k].push({index:i,genome:q?.genome||null,adjustments:q?.adjustments||0,objectsTested:q?.objects?.length||0,...metrics,native});
 }
 const summary={};for(const [k,rows] of Object.entries(arms)){
  const valid=rows.filter(r=>r.valid&&r.native),pass=valid.filter(r=>r.pass),best=(pass.length?pass:valid).slice().sort((a,b)=>b.score-a.score||a.index-b.index)[0]||null;
  const ds=[];for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++)ds.push(C.shapeDistance(valid[i].descriptor,valid[j].descriptor));
  const signatures=new Set(valid.map(r=>JSON.stringify([...r.descriptor.kinds,...r.descriptor.dist].map(v=>Math.round(v*20)))));
  summary[k]={attempts:rows.length,valid:valid.length,feasible:valid.filter(r=>r.feasible).length,passing:pass.length,unique:signatures.size,diversity:avg(ds),objectsTested:rows.reduce((s,r)=>s+r.objectsTested,0),adjustments:rows.reduce((s,r)=>s+r.adjustments,0),best:best?copy(best):null,trials:rows.map(({native,...r})=>r)};
 }
 return {schema:'cain-lab-imagination-report/1',seed,family,donorIds:[donors.visual.fingerprint,donors.audio.id,donors.structure.id],scope:'sandbox isolated; no live state',arms:summary};
}
const api={makeDonors,run,inspect,strictProposal};
if(typeof module!=='undefined')module.exports=api;else root.CainImagination=api;
})(globalThis);
