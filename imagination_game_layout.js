/* R4 original layout challenge; same 12 native scene proposals per arm.
   Synthetic route simulator is an independent objective, not a playable game or human feedback. */
(function(root){
'use strict';
const C=typeof module!=='undefined'?require('./core'):root.Cain,
 B=typeof module!=='undefined'?require('./brain'):root.Brain,
 M=typeof module!=='undefined'?require('./imagination'):root.CainImagination,
 R=typeof module!=='undefined'?require('./imagination_repertoire'):root.CainImaginationRepertoire;
const TRAIN_F=['passage','pockets','courtyard'],HOLD_F=['crossgate','switchback'],TRAIN=Array.from({length:72},(_,i)=>381241+i*59),CAL=Array.from({length:36},(_,i)=>427879+i*73),HOLD=Array.from({length:60},(_,i)=>512123+i*113);
const F=['compact','weave','balance'],n=31,step=8.4/(n-1),clamp=C.clamp,avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,idx=(x,y)=>y*n+x,xy=i=>[i%n,Math.floor(i/n)],point=i=>xy(i).map(v=>(v-15)*step),norm=x=>clamp(x,0,1);
function room(seed,family){
 const r=C.rng(seed),wall=new Uint8Array(n*n),turn=Math.floor(r()*4),reflect=r()<.5;
 const rotate=(x,y)=>{if(reflect)x=30-x;for(let a=0;a<turn;a++)[x,y]=[30-y,x];return [x,y];};
 const mark=(x,y)=>idx(...rotate(x,y)),solid=(x,y)=>wall[mark(x,y)]=1;
 for(let i=5;i<=25;i++){
  if(family==='passage'&&(i<9||i>13))solid(15,i);
  if(family==='pockets'){if(i!==8&&i!==9&&i!==10)solid(i,11);if(i!==21&&i!==22&&i!==23)solid(i,20);}
  if(family==='crossgate'){if(i<10||i>13)solid(15,i);if(i<18||i>22)solid(i,15);}
 }
 if(family==='courtyard'){
  for(let i=9;i<=21;i++){if(i<13||i>16)solid(i,9);if(i<15||i>18)solid(i,21);solid(9,i);solid(21,i);}
 }
 if(family==='switchback'){
  for(let y=0;y<n;y++){if(y<4||y>8)solid(11,y);if(y<22||y>26)solid(20,y);}
 }
 const raw={passage:[[2,3],[7,24],[24,5],[28,27]],pockets:[[2,2],[21,6],[4,16],[25,27]],courtyard:[[3,3],[15,15],[26,7],[28,27]],crossgate:[[2,2],[25,5],[7,24],[28,28]],switchback:[[2,3],[15,15],[25,8],[28,27]]}[family];
 if(!raw)throw Error('Unknown layout family');
 const markers=raw.map(x=>mark(...x));if(markers.some(i=>wall[i]))throw Error('Marker blocked in base room');
 return {family,seed,wall,markers,avatar:.14};
}
function bfs(free,start,goal){
 if(!free[start]||!free[goal])return null;
 const q=[start],prev=new Int16Array(n*n).fill(-1);prev[start]=start;
 for(let i=0;i<q.length;i++){
  const u=q[i];if(u===goal)break;const [x,y]=xy(u);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const X=x+dx,Y=y+dy,v=idx(X,Y);if(X<0||X>=n||Y<0||Y>=n||!free[v]||prev[v]>=0)continue;prev[v]=u;q.push(v);}
 }
 if(prev[goal]<0)return null;
 const path=[];for(let u=goal;;u=prev[u]){path.push(u);if(u===start)break;}return path.reverse();
}
function route(free,markers){
 let arr=[];for(let i=1;i<markers.length;i++){const p=bfs(free,markers[i-1],markers[i]);if(!p)return null;arr=arr.concat(p.slice(i>1?1:0));}return arr;
}
function coverage(free,start){
 if(!free[start])return 0;const q=[start],seen=new Uint8Array(n*n);seen[start]=1;
 for(let i=0;i<q.length;i++){
  const [x,y]=xy(q[i]);for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const X=x+dx,Y=y+dy,v=idx(X,Y);if(X<0||X>=n||Y<0||Y>=n||!free[v]||seen[v])continue;seen[v]=1;q.push(v);}
 }
 return q.length/(n*n);
}
function staticRoute(room){const free=Uint8Array.from(room.wall,x=>!x),path=route(free,room.markers);if(!path)throw Error('Invalid fixed-room reference path');return path;}
function obstacleClear(p,objects,avatar){return Math.min(...objects.map(o=>Math.hypot(p[0]-o.x,p[1]-o.z)-o.size-avatar));}
function features(metrics,objects,room,basePath){
 const points=room.markers.map(point),dist=points.map(p=>obstacleClear(p,objects,room.avatar)),mins=Math.min(...dist),samples=basePath.map(point),ob=samples.map(p=>obstacleClear(p,objects,room.avatar)),nearest=objects.map(o=>Math.min(...samples.map(p=>Math.hypot(p[0]-o.x,p[1]-o.z))));
 const nearKinds=new Set(objects.filter((o,i)=>nearest[i]<=o.size+step*2.5).map(o=>o.kind)).size;
 return [metrics.score,metrics.utility,metrics.novelty,norm(metrics.extent/8.4),norm(avg(objects.map(o=>o.size))/.5),norm(objects.length/22),norm(new Set(objects.map(o=>o.kind)).size/6),
 norm((mins+1)/2),norm((avg(dist)+1)/4),ob.filter(x=>x<=0).length/ob.length,ob.filter(x=>x>0&&x<.6).length/ob.length,norm(avg(nearest)/4),nearKinds/6,norm(avg(objects.map(o=>Math.abs(o.x)))/4.2),norm(avg(objects.map(o=>Math.abs(o.z)))/4.2),norm((basePath.length-1)/150)];
}
function judge(objects,room,basePath){
 const free=Uint8Array.from(room.wall,(w,i)=>!w&&obstacleClear(point(i),objects,room.avatar)>0);
 const path=route(free,room.markers);
 if(!path)return {valid:false,utility:0,stretch:null,coverage:coverage(free,room.markers[0]),interactionKinds:0,reason:'objective unreachable'};
 const stretch=(path.length-1)/(basePath.length-1),cv=coverage(free,room.markers[0]),p=path.map(point),
  kinds=new Set(objects.filter(o=>p.some(q=>Math.hypot(q[0]-o.x,q[1]-o.z)<o.size+room.avatar+step*2)).map(o=>o.kind)).size;
 // Explicit synthetic objective: moderate detour, space accessibility, nearby landmark variety.
 const challenge=norm(1-Math.abs(stretch-1.22)/.9),utility=.45*challenge+.25*norm(cv/.85)+.30*kinds/6;
 return {valid:true,utility,stretch,coverage:cv,interactionKinds:kinds,pathLength:path.length-1,reason:null};
}
function proposals(seed,family){
 const world=room(seed,family),base=staticRoute(world),d=M.makeDonors(seed,F[seed%3]),items=[];
 for(let round=0;round<2;round++)for(let m=0;m<6;m++){
  let q,metrics;try{q=R.proposal(d,seed,m,[0,3][round]);metrics=M.inspect(q,d);}catch(e){metrics={valid:false,pass:false,score:0,reason:String(e.message).slice(0,120)};}
  const objects=metrics.valid?M.strictProposal(q).objects:[];
  const f=metrics.valid?features(metrics,objects,world,base):null;
  const markerSafe=metrics.valid&&world.markers.every(k=>obstacleClear(point(k),objects,world.avatar)>0);
  items.push({index:items.length,objects,metrics,features:f,eligible:!!metrics.pass&&markerSafe});
 }
 const eligible=items.filter(x=>x.eligible),rank=(eligible.some(x=>x.metrics.utility>=.83)?eligible.filter(x=>x.metrics.utility>=.83):eligible).slice().sort((a,b)=>b.metrics.score-a.metrics.score||a.index-b.index);
 return {world,base,items,baseline:rank[0]||null};
}
function diff(a,b){return a.features.map((x,i)=>x-b.features[i]);}
function predict(w,a,b){return diff(a,b).reduce((s,x,i)=>s+x*w[i],0);}
function solve(rows,lambda=.12){
 const dim=rows[0].x.length,A=Array.from({length:dim},(_,i)=>Array.from({length:dim+1},(_,j)=>j===i?lambda:0));
 for(const {x,y} of rows)for(let i=0;i<dim;i++){for(let j=0;j<dim;j++)A[i][j]+=x[i]*x[j];A[i][dim]+=x[i]*y;}
 for(let i=0;i<dim;i++){let im=i;for(let k=i+1;k<dim;k++)if(Math.abs(A[k][i])>Math.abs(A[im][i]))im=k;[A[i],A[im]]=[A[im],A[i]];const v=A[i][i];if(Math.abs(v)<1e-10)throw Error('Singular model');for(let k=i;k<=dim;k++)A[i][k]/=v;for(let j=0;j<dim;j++)if(j!==i){const f=A[j][i];for(let k=i;k<=dim;k++)A[j][k]-=f*A[i][k];}}
 return A.map(a=>a[dim]);
}
function alternative(p,weights){
 if(!p.baseline)return null;
 return p.items.filter(x=>x.eligible&&x.index!==p.baseline.index).map(x=>({item:x,predicted:predict(weights,x,p.baseline)})).sort((a,b)=>b.predicted-a.predicted||a.item.index-b.item.index)[0]||null;
}
function evaluateItem(p,item){return item?judge(item.objects,p.world,p.base):{valid:false,utility:0,coverage:0,interactionKinds:0,stretch:null,reason:'no eligible scene'};}
function train(){
 const rows=[],coverageByFamily={};
 for(let i=0;i<TRAIN.length;i++){const family=TRAIN_F[i%3],p=proposals(TRAIN[i],family);if(!p.baseline)continue;const baseline=evaluateItem(p,p.baseline);for(const item of p.items.filter(x=>x.eligible&&x.index!==p.baseline.index)){rows.push({x:diff(item,p.baseline),y:evaluateItem(p,item).utility-baseline.utility});coverageByFamily[family]=(coverageByFamily[family]||0)+1;}}
 const weights=solve(rows),residuals=[],calibration=[];
 for(let i=0;i<CAL.length;i++){const family=TRAIN_F[i%3],p=proposals(CAL[i],family),alt=alternative(p,weights);if(!alt)continue;const a=evaluateItem(p,alt.item),b=evaluateItem(p,p.baseline),actual=a.utility-b.utility,residual=alt.predicted-actual;residuals.push(residual);calibration.push({seed:CAL[i],family,predicted:alt.predicted,actual,baselineValid:b.valid,alternativeValid:a.valid});}
 residuals.sort((a,b)=>a-b);if(!residuals.length)throw Error('No calibration');
 // Conservative top-alternative residual on independent calibration; if uncertain keep baseline.
 const margin=Math.max(.015,residuals[Math.min(residuals.length-1,Math.floor(.90*residuals.length))]);
 return {schema:'cain-lab-r4-advantage/1',source:'synthetic comparative feedback',trainSeeds:TRAIN,calibrationSeeds:CAL,trainFamilies:TRAIN_F,trainPairs:rows.length,coverageByFamily,weights,margin,calibration,calibrationAccepted:calibration.filter(x=>x.predicted>margin).length};
}
function nativeCommit(item,seed){
 if(!item)return null;
 const s=C.state(),v=M.strictProposal({objects:item.objects,title:'R4 layout',action:'add'});
 const x=B.commit(s,v,{seed,mode:'architecture',source:null,action:'add',pressure:0,command:'layout-repertoire-r4'},'procedural',true);
 if(s.cycle!==1||B.brain(s).simulated!==1||x.preview.length!==item.objects.length)throw Error('Invalid native sandbox');
 return {simulated:1,cycle:1,descriptor:item.metrics.descriptor,objects:x.preview};
}
function evaluate(seed,family,model){
 if(!HOLD_F.includes(family)||model.trainSeeds.includes(seed)||model.calibrationSeeds.includes(seed)||model.trainFamilies.includes(family))throw Error('Evaluation family/seed not held out');
 const p=proposals(seed,family),alt=alternative(p,model.weights),accepted=!!alt&&alt.predicted>model.margin,choice=accepted?alt.item:p.baseline;
 const b=evaluateItem(p,p.baseline),d=evaluateItem(p,choice),baseNative=nativeCommit(p.baseline,seed),learnNative=nativeCommit(choice,seed);
 // Same candidates and feature evaluations in both arms; labels queried only for selected scenes.
 return {seed,family,attempts:p.items.length,eligible:p.items.filter(x=>x.eligible).length,candidatesSame:true,baseline:{index:p.baseline?.index??null,...b,native:baseNative},learned:{index:choice?.index??null,...d,native:learnNative},changeAccepted:accepted,predictedAdvantage:alt?.predicted??null,margin:model.margin,abstainedFromChange:!accepted,scope:'2D discrete original synthetic gameplay proxy'};
}
const api={room,staticRoute,judge,proposals,train,evaluate,TRAIN,CAL,HOLD,TRAIN_F,HOLD_F};
if(typeof module!=='undefined')module.exports=api;else root.CainImaginationLayout=api;
})(globalThis);
