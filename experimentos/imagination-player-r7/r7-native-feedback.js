'use strict';
const fs=require('fs'),Module=require('module'),C=require('./core'),M=require('./imagination'),R=require('./imagination_repertoire'),L=require('./imagination_game_layout');
const src=fs.readFileSync(__dirname+'/r6-native-player.js','utf8'),k=src.indexOf('const reports=[];');if(k<0)throw Error('R6 export only adapter mismatch');
const loader=new Module(__dirname+'/r6-export-only.js',module);loader.filename=__dirname+'/r6-export-only.js';loader.paths=module.paths;loader._compile(src.slice(0,k)+'module.exports={F,play,measure};',loader.filename);
const {F,play,measure}=loader.exports;
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,pt=i=>[(i%31-15)*.28,(Math.floor(i/31)-15)*.28],norm=x=>Math.max(0,Math.min(1,x));
const train=Array.from({length:96},(_,i)=>1103021+i*157),cal=Array.from({length:48},(_,i)=>1203019+i*163),hold=Array.from({length:60},(_,i)=>1303009+i*167);
const devFamilies=['terrace','arcade','workshop'],reserve=['observatory','quays'];
function room(seed,family){
 const r=C.rng(seed),wall=new Uint8Array(961),turn=Math.floor(r()*4),mirror=r()<.5;
 const mark=(x,y)=>{if(mirror)x=30-x;for(let j=0;j<turn;j++)[x,y]=[30-y,x];return y*31+x;},solid=(x,y)=>wall[mark(x,y)]=1;
 let markers;
 if(family==='terrace'){for(let x=5;x<=17;x++)solid(x,11);for(let x=14;x<=25;x++)solid(x,24);markers=[[2,3],[24,3],[7,22],[28,28]];}
 else if(family==='arcade'){for(let y=6;y<=19;y++)solid(12,y);for(let y=14;y<=24;y++)solid(20,y);markers=[[3,4],[23,4],[16,23],[27,27]];}
 else if(family==='workshop'){for(let y=9;y<=13;y++)for(let x=7;x<=11;x++)solid(x,y);for(let x=17;x<=25;x++)solid(x,17);markers=[[3,3],[18,5],[6,24],[27,28]];}
 else if(family==='observatory'){for(let y=7;y<=13;y++)solid(9,y);for(let x=9;x<=16;x++)solid(x,13);for(let y=18;y<=23;y++)solid(21,y);for(let x=16;x<=21;x++)solid(x,23);markers=[[2,4],[26,5],[4,25],[28,27]];}
 else if(family==='quays'){for(let x=7;x<=23;x++){if(x<14||x>17)solid(x,10);}for(let y=15;y<=25;y++){if(y<21||y>23)solid(18,y);}markers=[[4,4],[26,6],[5,24],[28,28]];}
 else throw Error('Unknown family');
 return {family,seed,wall,markers:markers.map(m=>mark(...m)),avatar:.14};
}
function condition(q,room,base,enabled){
 const objects=q.objects.map(o=>({...o})),walls=Array.from(room.wall,(w,i)=>w?pt(i):null).filter(Boolean),route=base.map(pt),f=enabled?1:0;
 // Identical fixed budget sham baseline; only arm-specific multiplier toggles the bounded adjustment.
 for(let pass=0;pass<8;pass++){
  for(let j=0;j<objects.length;j++){
   const o=objects[j];let dx=0,dz=0,best=0;
   for(const [x,z] of walls){let vx=o.x-x,vz=o.z-z,len=Math.hypot(vx,vz),need=o.size+.23-len;if(need>best){best=need;if(len<1e-8){vx=Math.cos(j);vz=Math.sin(j);len=1;}dx=vx/len*need;dz=vz/len*need;}}
   for(const [x,z] of route){let vx=o.x-x,vz=o.z-z,len=Math.hypot(vx,vz),need=o.size+.15-len;if(need>best){best=need;if(len<1e-8){vx=Math.cos(j);vz=Math.sin(j);len=1;}dx=vx/len*need;dz=vz/len*need;}}
   o.x+=f*.52*C.clamp(dx,-.28,.28);o.z+=f*.52*C.clamp(dz,-.28,.28);
   o.x=C.clamp(o.x,-4.18+o.size,4.18-o.size);o.z=C.clamp(o.z,-4.18+o.size,4.18-o.size);
  }
  for(let j=0;j<objects.length;j++)for(let i=0;i<j;i++){let a=objects[j],b=objects[i],v=[a.x-b.x,a.y-b.y,a.z-b.z],len=Math.hypot(...v),need=a.size+b.size+.007-len;if(need<=0)continue;if(len<1e-8){v=[Math.cos(j),0,Math.sin(j)];len=1;}let t=f*.5*need;for(let k=0;k<3;k++){let key=['x','y','z'][k];a[key]+=t*v[k]/len;b[key]-=t*v[k]/len;}}
 }
 return {...q,objects};
}
function pool(w,on){
 const base=L.staticRoute(w),donors=M.makeDonors(w.seed,['compact','weave','balance'][w.seed%3]),items=[];
 for(let round=0;round<2;round++)for(let m=0;m<6;m++){
 let q,metrics;try{q=condition(R.proposal(donors,w.seed,m,[0,3][round]),w,base,on);metrics=M.inspect(q,donors);}catch(e){metrics={valid:false,pass:false};}
 const objects=metrics.valid?M.strictProposal(q).objects:[],certificate=F.certify(objects,metrics,w,base);let native=null;
 if(certificate.ok)native=play(w,objects);
 const ok=certificate.ok&&native?.valid;
 const x={index:items.length,objects,metrics,certificate,native,f:ok?F.features(metrics,objects,w,base,certificate.wallMargin):null};
 x.outcome=ok?measure(x,base.length-1,w):null;items.push(x);
 }
 const eligible=items.filter(x=>x.outcome),choices=(eligible.some(x=>x.metrics.utility>=.83)?eligible.filter(x=>x.metrics.utility>=.83):eligible).slice().sort((a,b)=>b.metrics.score-a.metrics.score||a.index-b.index);
 return {items,eligible,baseline:choices[0]||null,baseLength:base.length-1};
}
const diff=(a,b)=>a.f.map((x,i)=>x-b.f[i]),adv=(w,a,b)=>diff(a,b).reduce((s,x,i)=>s+x*w[i],0);
function solve(rows){const d=rows[0].x.length,A=Array.from({length:d},(_,i)=>Array.from({length:d+1},(_,j)=>i===j?.12:0));for(const {x,y} of rows)for(let i=0;i<d;i++){for(let j=0;j<d;j++)A[i][j]+=x[i]*x[j];A[i][d]+=x[i]*y;}
 for(let i=0;i<d;i++){let m=i;for(let j=i+1;j<d;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[m],A[i]]=[A[i],A[m]];let t=A[i][i];for(let k=i;k<=d;k++)A[i][k]/=t;for(let j=0;j<d;j++)if(j!==i){let z=A[j][i];for(let k=i;k<=d;k++)A[j][k]-=z*A[i][k];}}
 return A.map(x=>x[d]);
}
const alternative=(p,w)=>p.baseline&&w?p.eligible.filter(x=>x.index!==p.baseline.index).map(x=>({item:x,predicted:adv(w,x,p.baseline)})).sort((a,b)=>b.predicted-a.predicted||a.item.index-b.item.index)[0]||null:null;
let rows=[],nativeTrain=0,trainCovered=0,calCovered=0;
for(let i=0;i<train.length;i++){const p=pool(room(train[i],devFamilies[i%3]),true);nativeTrain+=p.eligible.length;if(!p.baseline)continue;trainCovered++;for(const x of p.eligible.filter(x=>x.index!==p.baseline.index))rows.push({x:diff(x,p.baseline),y:x.outcome.utility-p.baseline.outcome.utility});}
const model=rows.length>=128?solve(rows):null,res=[],calData=[];
for(let i=0;i<cal.length;i++){const p=pool(room(cal[i],devFamilies[i%3]),true);if(p.baseline)calCovered++;const a=alternative(p,model);if(!a)continue;let actual=a.item.outcome.utility-p.baseline.outcome.utility;res.push(a.predicted-actual);calData.push({seed:cal[i],predicted:a.predicted,actual});}
res.sort((a,b)=>a-b);const margin=res.length>=24?Math.max(.015,res[Math.min(res.length-1,Math.floor(.9*res.length))]):null;
fs.writeFileSync(__dirname+'/r7-model.json',JSON.stringify({train,cal,devFamilies,nativeTrain,trainCovered,calCovered,pairs:rows.length,weights:model,margin,calData,supported:!!model&&margin!==null},null,2));
function pick(item){return item?.outcome||{valid:false,utility:0,coverage:0,reason:'abstention'};}
const results=[];for(let i=0;i<hold.length;i++){const w=room(hold[i],reserve[i%2]),a=pool(w,false),b=pool(w,true),alt=alternative(b,model),chosen=alt&&margin!==null&&alt.predicted>margin?alt.item:b.baseline;
 results.push({seed:w.seed,family:w.family,attemptsBaseline:a.items.length,attemptsConditioned:b.items.length,certifiedBaseline:a.eligible.length,certifiedConditioned:b.eligible.length,unconditioned:pick(a.baseline),conditioned:pick(b.baseline),learned:pick(chosen),changed:chosen!==b.baseline});
}
const keys=['unconditioned','conditioned','learned'],stats=(rr,key)=>{const a=rr.map(x=>x[key]),v=a.filter(x=>x.valid),ds=[];for(let i=0;i<v.length;i++)for(let j=0;j<i;j++)ds.push(C.shapeDistance(v[i].descriptor,v[j].descriptor));return {valid:v.length,utility:avg(a.map(x=>x.utility)),coverage:avg(a.map(x=>x.coverage)),noveltyDiversity:avg(ds),duplicateBlocked:v.filter(x=>x.duplicateBlocked).length};};
const pair=(base,key)=>{const d=results.map(x=>x[key].utility-x[base].utility),rng=C.rng(845291),bs=Array.from({length:4000},()=>avg(d.map(()=>d[Math.floor(rng()*d.length)]))).sort((a,b)=>a-b);return {delta:avg(d),ci95:[bs[100],bs[3900]],wins:d.filter(x=>x>1e-9).length,losses:d.filter(x=>x< -1e-9).length,ties:d.filter(x=>Math.abs(x)<=1e-9).length,regression:results.filter(x=>x[base].valid&&!x[key].valid).length};};
const arms=Object.fromEntries(keys.map(x=>[x,stats(results,x)])),families=Object.fromEntries(reserve.map(f=>[f,Object.fromEntries(keys.map(x=>[x,stats(results.filter(r=>r.family===f),x)]))])),coverageGain=arms.conditioned.valid-arms.unconditioned.valid,better=pair('conditioned','learned'),overall=pair('unconditioned','learned');
const out={scope:'actual PLAYER NPC runtime, synthetic original room tasks, no human evaluation',n:hold.length,attemptsPerGenerator:720,trainPairs:rows.length,trainCovered,calCovered,calExamples:res.length,margin,arms,families,coverageGain,better,overall,changeCount:results.filter(x=>x.changed).length,certifiedBefore:results.reduce((s,r)=>s+r.certifiedBaseline,0),certifiedAfter:results.reduce((s,r)=>s+r.certifiedConditioned,0),promotion:false};
out.gates={support:model!==null&&margin!==null,coverageGain:coverageGain>=6&&arms.conditioned.valid>=42,validity:overall.regression===0&&better.regression===0,learnedUtility:better.delta>=.02&&better.ci95[0]>0,overallUtility:overall.delta>=.02&&overall.ci95[0]>0,changes:out.changeCount>=9,diversity:arms.learned.noveltyDiversity>=.95*arms.conditioned.noveltyDiversity,coverage:arms.learned.coverage>=arms.conditioned.coverage-.03,families:Object.values(families).every(x=>x.learned.utility>=x.conditioned.utility&&x.learned.valid>=20),duplicate:Object.keys(arms).every(k=>arms[k].duplicateBlocked===arms[k].valid)};
fs.writeFileSync(__dirname+'/r7-summary.json',JSON.stringify(out,null,2));fs.writeFileSync(__dirname+'/r7-cases.json',JSON.stringify(results));console.log(JSON.stringify(out,null,2));
