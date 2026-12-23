/* R5: exact finite-grid reachability + conservative wall certificate before any selection.
   Both arms share the same 12 native proposals and certificate calls. No game integration. */
'use strict';
const C=require('./core'),B=require('./brain'),M=require('./imagination'),R=require('./imagination_repertoire'),L=require('./imagination_game_layout');
const TRAIN=Array.from({length:96},(_,i)=>662113+i*83),CAL=Array.from({length:48},(_,i)=>731701+i*97),HOLD=Array.from({length:80},(_,i)=>851119+i*109);
const TRAIN_F=['passage','pockets','courtyard'],HOLD_F=['islands','doublegate'],F=['compact','weave','balance'],n=31,step=8.4/30,idx=(x,y)=>y*n+x,point=i=>[(i%n-15)*step,(Math.floor(i/n)-15)*step],avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,norm=x=>C.clamp(x,0,1);
function room(seed,family){
 if(TRAIN_F.includes(family))return L.room(seed,family);
 const r=C.rng(seed),wall=new Uint8Array(n*n),turn=Math.floor(r()*4),mirror=r()<.5;
 const mark=(x,y)=>{if(mirror)x=30-x;for(let j=0;j<turn;j++)[x,y]=[30-y,x];return idx(x,y);};
 const solid=(x,y)=>wall[mark(x,y)]=1;
 let raw;
 if(family==='islands'){for(let y=8;y<=12;y++)for(let x=5;x<=9;x++)solid(x,y);for(let y=17;y<=21;y++)for(let x=21;x<=25;x++)solid(x,y);raw=[[2,2],[25,6],[4,24],[28,28]];}
 else if(family==='doublegate'){for(let y=0;y<n;y++){if(y<12||y>16)solid(10,y);if(y<15||y>19)solid(20,y);}raw=[[2,3],[15,8],[25,22],[28,27]];}
 else throw Error('Unknown R5 family');
 const markers=raw.map(v=>mark(...v));if(markers.some(i=>wall[i]))throw Error('Marker in fixed obstacle');return {family,seed,wall,markers,avatar:.14};
}
function wallDistance(o,walls){
 let min=Math.min(4.2+step/2-Math.abs(o.x),4.2+step/2-Math.abs(o.z))-o.size;
 for(const [x,z] of walls)min=Math.min(min,Math.hypot(Math.max(0,Math.abs(x-o.x)-step/2),Math.max(0,Math.abs(z-o.z)-step/2))-o.size);
 return min;
}
function certify(objects,metrics,room,basePath){
 if(!metrics?.valid||!metrics?.pass||!Array.isArray(objects)||objects.length<1)return {ok:false,reason:'native geometric goal not met',judge:null,wallMargin:null};
 const walls=Array.from(room.wall).flatMap((v,i)=>v?[point(i)]:[]),margin=Math.min(...objects.map(o=>wallDistance(o,walls)));
 // Hard wall certificate before selection (disc vs cell square; projected body proxy).
 if(margin<=.001)return {ok:false,reason:'object intersects wall or room boundary',judge:null,wallMargin:margin};
 const judge=L.judge(objects,room,basePath);
 if(!judge.valid)return {ok:false,reason:'objective unreachable on finite grid',judge,wallMargin:margin};
 return {ok:true,reason:null,judge,wallMargin:margin};
}
function features(metrics,o,room,basePath,margin){
 const ps=basePath.map(point),near=o.map(a=>Math.min(...ps.map(p=>Math.hypot(p[0]-a.x,p[1]-a.z))));
 const mk=room.markers.map(point).map(p=>Math.min(...o.map(a=>Math.hypot(p[0]-a.x,p[1]-a.z)-a.size-room.avatar)));
 const pathClear=ps.map(p=>Math.min(...o.map(a=>Math.hypot(p[0]-a.x,p[1]-a.z)-a.size-room.avatar)));
 return [metrics.score,metrics.utility,metrics.novelty,norm(metrics.extent/8.4),norm(avg(o.map(a=>a.size))/.5),o.length/22,new Set(o.map(a=>a.kind)).size/6,norm((Math.min(...mk)+1)/2),norm((avg(mk)+1)/4),pathClear.filter(x=>x<.6).length/ps.length,norm(avg(near)/4),new Set(o.filter((a,i)=>near[i]<=a.size+.14+step*2).map(a=>a.kind)).size/6,norm(avg(o.map(a=>Math.abs(a.x)))/4.2),norm(avg(o.map(a=>Math.abs(a.z)))/4.2),norm((basePath.length-1)/150),norm(margin/2)];
}
function pool(seed,family){
 const world=room(seed,family),base=L.staticRoute(world),d=M.makeDonors(seed,F[seed%3]),items=[];
 for(let round=0;round<2;round++)for(let m=0;m<6;m++){
  let q,metrics;try{q=R.proposal(d,seed,m,[0,3][round]);metrics=M.inspect(q,d);}catch(e){metrics={valid:false,pass:false,reason:String(e.message).slice(0,80)};}
  const objects=metrics.valid?M.strictProposal(q).objects:[],certificate=certify(objects,metrics,world,base);
  items.push({index:items.length,objects,metrics,certificate,f:certificate.ok?features(metrics,objects,world,base,certificate.wallMargin):null});
 }
 const eligible=items.filter(x=>x.certificate.ok),choices=(eligible.some(x=>x.metrics.utility>=.83)?eligible.filter(x=>x.metrics.utility>=.83):eligible).slice().sort((a,b)=>b.metrics.score-a.metrics.score||a.index-b.index);
 return {seed,family,items,eligible,baseline:choices[0]||null,certificateCalls:items.length};
}
const difference=(a,b)=>a.f.map((x,i)=>x-b.f[i]),adv=(w,a,b)=>difference(a,b).reduce((s,x,i)=>s+x*w[i],0);
function solve(rows,lambda=.12){
 const dim=rows[0].x.length,A=Array.from({length:dim},(_,i)=>Array.from({length:dim+1},(_,j)=>j===i?lambda:0));
 for(const {x,y} of rows)for(let i=0;i<dim;i++){for(let j=0;j<dim;j++)A[i][j]+=x[i]*x[j];A[i][dim]+=x[i]*y;}
 for(let i=0;i<dim;i++){let im=i;for(let j=i+1;j<dim;j++)if(Math.abs(A[j][i])>Math.abs(A[im][i]))im=j;[A[i],A[im]]=[A[im],A[i]];const v=A[i][i];if(Math.abs(v)<1e-10)throw Error('Singular model');for(let k=i;k<=dim;k++)A[i][k]/=v;for(let j=0;j<dim;j++)if(j!==i){const f=A[j][i];for(let k=i;k<=dim;k++)A[j][k]-=f*A[i][k];}}return A.map(a=>a[dim]);
}
function alt(p,w){
 if(!p.baseline||!w)return null;
 return p.eligible.filter(x=>x.index!==p.baseline.index).map(x=>({item:x,predicted:adv(w,x,p.baseline)})).sort((a,b)=>b.predicted-a.predicted||a.item.index-b.item.index)[0]||null;
}
function train(){
 const rows=[],trainWorlds={certified:0,alternative:0},calWorlds={certified:0,alternative:0};
 for(let i=0;i<TRAIN.length;i++){const p=pool(TRAIN[i],TRAIN_F[i%TRAIN_F.length]);if(!p.baseline)continue;trainWorlds.certified++;if(p.eligible.length>1)trainWorlds.alternative++;for(const x of p.eligible.filter(x=>x.index!==p.baseline.index))rows.push({x:difference(x,p.baseline),y:x.certificate.judge.utility-p.baseline.certificate.judge.utility});}
 const w=rows.length>=128?solve(rows):null,cal=[],res=[];
 for(let i=0;i<CAL.length;i++){const p=pool(CAL[i],TRAIN_F[i%TRAIN_F.length]);if(!p.baseline)continue;calWorlds.certified++;const a=alt(p,w);if(!a)continue;calWorlds.alternative++;const actual=a.item.certificate.judge.utility-p.baseline.certificate.judge.utility;res.push(a.predicted-actual);cal.push({seed:CAL[i],family:p.family,predicted:a.predicted,actual});}
 res.sort((a,b)=>a-b);const margin=res.length>=24?Math.max(.015,res[Math.min(res.length-1,Math.floor(.90*res.length))]):null;
 return {schema:'cain-lab-r5-certified-advantage/1',source:'simulation-only comparative feedback',trainSeeds:TRAIN,calibrationSeeds:CAL,trainFamilies:TRAIN_F,trainPairs:rows.length,trainWorlds,calWorlds,weights:w,margin,calibration:cal,calibrationAccepted:margin===null?0:cal.filter(x=>x.predicted>margin).length,supported:!!w&&margin!==null};
}
function result(item,seed){
 if(!item)return {index:null,valid:false,utility:0,coverage:0,interactionKinds:0,stretch:null,wallMargin:null,descriptor:null,objects:null,reason:'no certified scene; abstained'};
 if(!item.certificate.ok||!item.certificate.judge.valid)throw Error('Uncertified selection');
 const s=C.state(),q=M.strictProposal({objects:item.objects,title:'Certified R5 layout',action:'add'});const record=B.commit(s,q,{seed,mode:'architecture',source:null,action:'add',pressure:0,command:'layout-certified-r5'},'procedural',true);if(s.cycle!==1||B.brain(s).simulated!==1||record.preview.length!==q.objects.length)throw Error('Native sandbox invalid');return {index:item.index,...item.certificate.judge,wallMargin:item.certificate.wallMargin,descriptor:item.metrics.descriptor,objects:record.preview,simulated:1};
}
function evaluate(seed,family,model){
 if(!HOLD_F.includes(family)||model.trainSeeds.includes(seed)||model.calibrationSeeds.includes(seed)||model.trainFamilies.includes(family))throw Error('Not a novel held-out family/seed');
 const p=pool(seed,family),a=alt(p,model.supported?model.weights:null),accepted=!!a&&model.margin!==null&&a.predicted>model.margin,chosen=accepted?a.item:p.baseline;
 const reasons={};for(const x of p.items)if(!x.certificate.ok)reasons[x.certificate.reason]=(reasons[x.certificate.reason]||0)+1;
 return {seed,family,attempts:p.items.length,certificateCalls:p.certificateCalls,certified:p.eligible.length,reasons,baseline:result(p.baseline,seed),learned:result(chosen,seed),changed:accepted,abstainedFromChange:!accepted,predictedAdvantage:a?.predicted??null};
}
module.exports={TRAIN,CAL,HOLD,TRAIN_F,HOLD_F,room,certify,pool,train,evaluate};
