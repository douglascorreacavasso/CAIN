'use strict';
const fs=require('fs'),crypto=require('crypto'),Module=require('module');
const C=require('./core'), M=require('./imagination'), R=require('./imagination_repertoire'), L=require('./imagination_game_layout'), Nav=require('./npc_navigation'), Obj=require('./npc_objectives');
const source=fs.readFileSync(__dirname+'/imagination_layout_certified.js','utf8'),loaded=new Module(__dirname+'/r5_export_only.js',module);loaded.filename=__dirname+'/r5_export_only.js';loaded.paths=module.paths;
if(!source.includes('module.exports={TRAIN,CAL,HOLD,TRAIN_F,HOLD_F,room,certify,pool,train,evaluate};'))throw Error('Unexpected frozen source');
loaded._compile(source.replace('module.exports={TRAIN,CAL,HOLD,TRAIN_F,HOLD_F,room,certify,pool,train,evaluate};','module.exports={certify,features,alt,result};'),loaded.filename);
const F=loaded.exports, model=require('./model.json'), N=31, step=.28, pt=i=>[(i%N-15)*step,(Math.floor(i/N)-15)*step],xy=i=>({x:i%N,y:Math.floor(i/N)}), avg=a=>a.reduce((s,x)=>s+x,0)/a.length, norm=x=>Math.max(0,Math.min(1,x));
const scenarios=['garden','canal'],seeds=Array.from({length:40},(_,i)=>941009+i*149);
function world(seed,family){
 const rng=C.rng(seed),wall=new Uint8Array(N*N),turn=Math.floor(rng()*4),mirror=rng()<.5;
 const mark=(x,y)=>{if(mirror)x=30-x;for(let j=0;j<turn;j++)[x,y]=[30-y,x];return y*N+x;};
 const solid=(x,y)=>wall[mark(x,y)]=1;
 let raw;
 if(family==='garden'){for(let x=6;x<=14;x++)solid(x,8);for(let y=8;y<=16;y++)solid(14,y);for(let x=17;x<=24;x++)solid(x,22);for(let y=15;y<=22;y++)solid(17,y);raw=[[2,2],[24,4],[6,25],[28,28]];}
 else if(family==='canal'){for(let y=5;y<=23;y++){if(y<9||y>12)solid(8,y);if(y<17||y>20)solid(22,y);}for(let x=12;x<=18;x++)solid(x,15);raw=[[2,4],[16,4],[14,26],[28,28]];}
 else throw Error('Unknown reserve');
 return {seed,family,wall,markers:raw.map(p=>mark(...p)),avatar:.14};
}
function grid(room,objects){return Array.from({length:N},(_,y)=>Array.from({length:N},(_,x)=>{let i=y*N+x,p=pt(i);return room.wall[i]||objects.some(o=>Math.hypot(p[0]-o.x,p[1]-o.z)<=o.size+room.avatar)?'#':'.';}).join(''));}
function play(room,objects){
 const g=grid(room,objects),m=room.markers.map(xy);let runtime={npc:{...m[0],hp:1},collected:[]},ticks=0,moves=0,trace=[{...m[0]}],events=[];
 for(let i=1;i<4;i++){let goal={type:i===3?'go':'pickup',id:i===3?'exit':'token-'+i,target:m[i],maxTicks:1000,run:true};for(let j=0;j<1000;j++){const prev=runtime.npc;runtime=Obj.stepRuntime(Nav,g,runtime,goal);ticks++;const q=runtime.npc;
 if(g[q.y][q.x]==='#'||Math.abs(q.x-prev.x)+Math.abs(q.y-prev.y)>1)throw Error('Native illegal motion');
 if(q.x!==prev.x||q.y!==prev.y){moves++;trace.push({x:q.x,y:q.y});}if(q.event)events.push({tick:ticks,type:q.event,id:goal.id});
 if(q.task?.done)break;if(q.status==='bloqueado')return {valid:false,ticks,moves,events,collected:runtime.collected,trace,reason:'native blocked'};}
 if(!runtime.npc.task?.done)return {valid:false,ticks,moves,events,collected:runtime.collected,trace,reason:'native timeout'};
 }
 // Re-trigger item already collected, verify no extra inventory; do not move actual game save.
 const repeat=Obj.stepRuntime(Nav,g,{npc:{...m[2],hp:1},collected:runtime.collected},{type:'pickup',id:'token-2',target:m[2]});
 const valid=runtime.collected.join(',')==='item:token-1,item:token-2' && runtime.npc.x===m[3].x && runtime.npc.y===m[3].y && repeat.collected.length===2 && !repeat.npc.event;
 return {valid,ticks,moves,events,collected:runtime.collected,trace,grid:g,duplicateBlocked:!repeat.npc.event};
}
function pool(room){
 const base=L.staticRoute(room),d=M.makeDonors(room.seed,['compact','weave','balance'][room.seed%3]),items=[];
 for(let round=0;round<2;round++)for(let mode=0;mode<6;mode++){let q,metrics;try{q=R.proposal(d,room.seed,mode,[0,3][round]);metrics=M.inspect(q,d);}catch(e){metrics={valid:false,pass:false};}
 const objects=metrics.valid?M.strictProposal(q).objects:[],certificate=F.certify(objects,metrics,room,base);let native=null;
 if(certificate.ok)native=play(room,objects);
 items.push({index:items.length,objects,metrics,certificate,native,f:certificate.ok?F.features(metrics,objects,room,base,certificate.wallMargin):null});
 }
 const eligible=items.filter(x=>x.certificate.ok&&x.native.valid),choices=(eligible.some(x=>x.metrics.utility>=.83)?eligible.filter(x=>x.metrics.utility>=.83):eligible).slice().sort((a,b)=>b.metrics.score-a.metrics.score||a.index-b.index);
 return {items,eligible,baseline:choices[0]||null,baseLength:base.length-1};
}
function measure(x,baseLength,room){if(!x)return {valid:false,utility:0,coverage:0};const native=play(room,x.objects),trace=native.trace.map(p=>pt(p.y*N+p.x)),kinds=new Set(x.objects.filter(o=>trace.some(q=>Math.hypot(q[0]-o.x,q[1]-o.z)<o.size+room.avatar+step*2)).map(o=>o.kind)).size,stretch=native.moves/baseLength,utility=.45*norm(1-Math.abs(stretch-1.22)/.9)+.25*norm(x.certificate.judge.coverage/.85)+.30*kinds/6;
 if(!native.valid)throw Error('Selected native invalid');
 return {index:x.index,valid:true,utility,coverage:x.certificate.judge.coverage,nativeMoves:native.moves,ticks:native.ticks,trace:native.trace,grid:native.grid,events:native.events,duplicateBlocked:native.duplicateBlocked,objects:x.objects,wallMargin:x.certificate.wallMargin,kinds,stretch,descriptor:x.metrics.descriptor};
}
const reports=[];
for(let i=0;i<seeds.length;i++){let seed=seeds[i],family=scenarios[i%2],room=world(seed,family),p=pool(room),alt=F.alt(p,model.weights),change=!!alt&&alt.predicted>model.margin,chosen=change?alt.item:p.baseline;reports.push({seed,family,attempts:p.items.length,certificateCalls:p.items.length,nativeCalls:p.items.filter(x=>x.native).length,certified:p.eligible.length,changed:change,baseline:measure(p.baseline,p.baseLength,room),learned:measure(chosen,p.baseLength,room)});}
const delta=reports.map(x=>x.learned.utility-x.baseline.utility),rnd=C.rng(918631),boot=Array.from({length:4000},()=>avg(delta.map(()=>delta[Math.floor(rnd()*delta.length)]))).sort((a,b)=>a-b),ci=[boot[100],boot[3900]],dist=C.shapeDistance,div=key=>{let s=0,n=0;for(let i=0;i<reports.length;i++)for(let j=i+1;j<reports.length;j++){const a=reports[i][key].descriptor,b=reports[j][key].descriptor;if(a&&b){s+=dist(a,b);n++;}}return n?s/n:0;};
const family=scenarios.map(f=>{const a=reports.filter(r=>r.family===f);return {family:f,baselineValid:a.filter(r=>r.baseline.valid).length,learnedValid:a.filter(r=>r.learned.valid).length,delta:avg(a.map(r=>r.learned.utility-r.baseline.utility))};});
const summary={scope:'Native PLAYER NPC grid route+objective runtime; original synthetic project, no human experience, no production integration',cases:reports.length,proposals:reports.reduce((s,r)=>s+r.attempts,0),certified:reports.reduce((s,r)=>s+r.certified,0),nativeCalls:reports.reduce((s,r)=>s+r.nativeCalls,0),baselineValid:reports.filter(r=>r.baseline.valid).length,learnedValid:reports.filter(r=>r.learned.valid).length,changes:reports.filter(r=>r.changed).length,wins:delta.filter(v=>v>1e-9).length,losses:delta.filter(v=>v< -1e-9).length,ties:delta.filter(v=>Math.abs(v)<=1e-9).length,utilityBaseline:avg(reports.map(r=>r.baseline.utility)),utilityLearned:avg(reports.map(r=>r.learned.utility)),delta:avg(delta),pairedCI95:ci,coverageBaseline:avg(reports.map(r=>r.baseline.coverage)),coverageLearned:avg(reports.map(r=>r.learned.coverage)),diversityBaseline:div('baseline'),diversityLearned:div('learned'),family,promotion:false};
summary.gates={both40:summary.baselineValid===40&&summary.learnedValid===40,utility:summary.delta>=.02&&ci[0]>0,nonnegativeFamilies:family.every(f=>f.delta>=0),coverage:summary.coverageLearned-summary.coverageBaseline>=-.03,diversity:summary.diversityLearned>=summary.diversityBaseline,changes:summary.changes>=10,duplicateInventory:reports.every(r=>r.baseline.duplicateBlocked&&r.learned.duplicateBlocked)};
fs.writeFileSync(__dirname+'/r6-summary.json',JSON.stringify(summary,null,2));fs.writeFileSync(__dirname+'/r6-cases.json',JSON.stringify(reports));console.log(JSON.stringify(summary,null,2));

