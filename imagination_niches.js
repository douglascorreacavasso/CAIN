/* CAIN_Lab experimental quality-diversity/niche search. Same 12 proposals per arm. */
(function(root){
'use strict';
const C=typeof module!=='undefined'?require('./core'):root.Cain,Brain=typeof module!=='undefined'?require('./brain'):root.Brain,M=typeof module!=='undefined'?require('./imagination'):root.CainImagination;
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,clamp=C.clamp;
const NICHES=[
 {name:'radial',recipes:['portal','anéis'],types:['ring','sphere'],scale:[1.1,1.1,.55],axis:'z'},
 {name:'pilares',recipes:['torres','rede'],types:['cube','pyramid'],scale:[.72,1.25,.70],axis:'y'},
 {name:'trama',recipes:['rede','ondas'],types:['line','cube'],scale:[1.18,.65,.75],axis:'x'},
 {name:'organismo',recipes:['órgão','espiral'],types:['sphere','spark'],scale:[.85,.9,1.25],axis:'z'},
 {name:'hélice',recipes:['espiral','ondas'],types:['ring','line'],scale:[1.20,.85,.85],axis:'x'},
 {name:'estrela',recipes:['simetria','portal'],types:['pyramid','spark'],scale:[.92,1.15,.68],axis:'y'}
];
function nativeRecipe(name,fallback){return C.GEOMETRY_BASES.includes(name)?name:C.GEOMETRY_BASES[fallback%C.GEOMETRY_BASES.length];}
function proposal(d,seed,nicheIndex,revision,parent,archive){
 const z=NICHES[nicheIndex],i=nicheIndex+revision*6,r=C.rng((seed^Math.imul(i+1,0x8e34f125))>>>0);
 let a=nativeRecipe(z.recipes[0],nicheIndex),b=nativeRecipe(z.recipes[1],nicheIndex+2);if(a===b)b=C.GEOMETRY_BASES[(C.GEOMETRY_BASES.indexOf(a)+1)%C.GEOMETRY_BASES.length];
 const mode=['orbit','architecture','constellation','garden','rhythm','sculpture'][nicheIndex];
 const genome={a,b,scale:C.GEOMETRY_SCALES[(i+revision)%3],spacing:C.GEOMETRY_SPACING[(i+1)%3],axis:z.axis,mirror:revision===1};
 const d0={seed:(seed^Math.imul(i+1,0x51e20bb5))>>>0,source:d.visual,mode,action:'add',pressure:0};
 const raw=C.geometryPair(C.state(),d0,genome).candidate.objects;
 const n=12+(nicheIndex*2+revision*3)%11,points=Array.from({length:n},(_,j)=>({...raw[Math.floor(j*raw.length/n)]}));
 // Niche policies differ in role distribution and genuine spatial transformations.
 const noveltyPoor=!!parent&&parent.novelty<.16,near=!!parent?.descriptor&&archive.some(x=>x.niche!==z.name&&x.descriptor&&C.shapeDistance(x.descriptor,parent.descriptor)<.20);
 const infeasible=!!parent&&!parent.feasible;
 const blend=revision?((near||noveltyPoor)?.08:.20):.18;
 const typeDominance=revision?(near?.82:.68):.76;
 for(let j=0;j<n;j++){
  const p=points[j],q=d.structure.objects[Math.floor(j*d.structure.objects.length/n)];
  for(let k=0;k<3;k++){const key=['x','y','z'][k];p[key]=(1-blend)*p[key]*z.scale[k]+blend*q[key];}
  if(j%5!==0&&r()<typeDominance)p.kind=z.types[j%2];
  p.color=d.visual.palette[(j+nicheIndex+revision)%d.visual.palette.length];
  p.size=.19+.16*d.audio.envelope[Math.floor(j*12/n)];
  p.motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];p.phase=(j/n)*6.283;
 }
 const spanLimit=d.brief.maxExtent-(infeasible?1.0:.82);
 const span=Math.max(...['x','y','z'].map(k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]))));
 const factor=Math.min(1,spanLimit/Math.max(.001,span))*(revision&&near?.85:1);
 for(const key of ['x','y','z']){const center=avg(points.map(p=>p[key]));for(const p of points)p[key]=(p[key]-center)*factor;}
 if(d.family==='weave'){points.sort((a,b)=>a.x-b.x);for(let j=0;j<n;j++)points[j].z=(j%2?1:-1)*(.30+Math.abs(points[j].z)*.58);}
 let adjustments=0;
 for(let step=0;step<6;step++)for(let j=0;j<n;j++)for(let k=0;k<j;k++){
  const p=points[j],q=points[k],need=p.size+q.size+.03,dv=['x','y','z'].map(t=>p[t]-q[t]),len=Math.hypot(...dv);
  if(len<need){const unit=len>1e-6?dv.map(v=>v/len):[Math.cos(j),Math.sin(j),0],shift=(need-len)*.51;for(let a=0;a<3;a++){const key=['x','y','z'][a];p[key]=clamp(p[key]+unit[a]*shift,-3.9,3.9);q[key]=clamp(q[key]-unit[a]*shift,-3.9,3.9);}adjustments++;}
 }
 for(const key of ['x','y','z']){const center=avg(points.map(p=>p[key]));for(const p of points)p[key]-=center;}
 points.sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);for(let j=0;j<n;j++)points[j].motion=.15+1.7*d.audio.envelope[Math.floor(j*12/n)];
 return {title:'Nicho '+z.name+' '+(revision+1),objects:points,action:'add',usedInput:true,genome,adjustments,niche:z.name,revision,repelled:near||noveltyPoor};
}
function sandbox(q,seed){
 const state=C.state(),v=M.strictProposal(q),d={seed,mode:'sculpture',source:null,action:'add',pressure:0,command:'niche-pilot'};
 const item=Brain.commit(state,v,d,'procedural',true);
 if(state.cycle!==1||Brain.brain(state).simulated!==1||state.objects.length!==v.objects.length)throw Error('Sandbox inválido');
 return {schema:'cain-lab-imagination-sandbox/1',objects:JSON.parse(JSON.stringify(item.preview)),simulated:1,cycle:1};
}
function dominates(a,b){return a.feasible>=b.feasible&&a.utility>=b.utility&&a.novelty>=b.novelty&&(a.feasible>b.feasible||a.utility>b.utility||a.novelty>b.novelty);}
function pareto(rows){return rows.filter(a=>!rows.some(b=>b!==a&&dominates(b,a)));}
function run(seed,family){
 const d=M.makeDonors(seed,family),base=M.run(seed,family),rows=[],archive=[];
 for(let i=0;i<12;i++){
  const niche=i%6,revision=i>=6?1:0,parent=revision?rows[niche]:null;
  let q,metrics,native=null;try{q=proposal(d,seed,niche,revision,parent,archive);metrics=M.inspect(q,d);if(metrics.valid)native=sandbox(q,seed);}catch(e){metrics={valid:false,feasible:false,pass:false,score:0,utility:0,novelty:0,reason:String(e.message).slice(0,120)};}
  const row={index:i,niche:NICHES[niche].name,revision,repelled:!!q?.repelled,genome:q?.genome||null,adjustments:q?.adjustments||0,objectsTested:q?.objects?.length||0,...metrics,native};
  rows.push(row);
  if(row.valid&&row.native){
   // Keep one Pareto-quality representative per niche, but do not discard evaluated alternatives.
   const old=archive.findIndex(a=>a.niche===row.niche);
   if(old<0)archive.push(row);
   else if(dominates(row,archive[old])||(!dominates(archive[old],row)&&row.score>archive[old].score))archive[old]=row;
  }
 }
 const valid=rows.filter(x=>x.valid&&x.native),passed=valid.filter(x=>x.pass),front=pareto(valid);
 const best=(passed.length?passed:valid).slice().sort((a,b)=>b.score-a.score||a.index-b.index)[0]||null;
 const ds=[];for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++)ds.push(C.shapeDistance(valid[i].descriptor,valid[j].descriptor));
 const signatures=new Set(valid.map(r=>JSON.stringify([...r.descriptor.kinds,...r.descriptor.dist].map(v=>Math.round(v*20)))));
 const arm={attempts:rows.length,valid:valid.length,feasible:valid.filter(r=>r.feasible).length,passing:passed.length,unique:signatures.size,diversity:avg(ds),objectsTested:rows.reduce((s,r)=>s+r.objectsTested,0),adjustments:rows.reduce((s,r)=>s+r.adjustments,0),nichesRetained:archive.map(x=>({name:x.niche,index:x.index,score:x.score,utility:x.utility,novelty:x.novelty,feasible:x.feasible})),pareto:front.map(x=>x.index),repelled:rows.filter(x=>x.repelled).length,best:best?JSON.parse(JSON.stringify(best)):null,trials:rows.map(({native,...r})=>r)};
 return {schema:'cain-lab-imagination-niches/1',seed,family,donorIds:base.donorIds,arms:{A:base.arms.A,B:base.arms.B,C:arm},scope:'experimental only, no live mutation'};
}
const api={run,NICHES:NICHES.map(x=>x.name),pareto};
if(typeof module!=='undefined')module.exports=api;else root.CainImaginationNiches=api;
})(globalThis);
