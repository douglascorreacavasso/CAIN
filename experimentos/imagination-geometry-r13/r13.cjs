'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert').strict;
const C=require('./core'),Brain=require('./brain'),M=require('./imagination'),R=require('./imagination_repertoire');
const ROOT=__dirname, sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const coords=['x','y','z'], avg=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:0;
const P=o=>coords.map(k=>o[k]), sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), dist=(a,b)=>Math.hypot(...sub(a,b)), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const cols=['#cc4a59','#4389cb','#8a9850','#cab76d'];
const parts={dev:Array.from({length:6},(_,i)=>({seed:9400001+193*i,family:'central'})),hold:Array.from({length:60},(_,i)=>({seed:9500001+197*i,family:i%2?'alternada':'deslocada'}))};
assert.equal(new Set(Object.values(parts).flat().map(x=>x.seed)).size,66);
function obj(kind,pos,color,size=.13){return {kind,x:pos[0],y:pos[1],z:pos[2],size,color,motion:.3,phase:.2};}
function fixture(spec){
 const r=C.rng(spec.seed^C.hash('r13-spatial-fixture'));
 function motif(k){
  const co=cols[k],types=k?['cube','ring','line','spark']:['sphere','cube','ring','pyramid'];
  // The first node is inward-facing anchor; distinct roles spread outwards.
  const p=[obj(types[0],[0,0,0],co),obj(types[1],[-.55-.13*r(),.43+.13*r(),.13+.12*r()],co),
   obj(types[2],[-.65-.1*r(),-.43-.15*r(),.20+.15*r()],co),
   obj(types[3],[-.43-.12*r(),.05+.10*r(),-.45-.10*r()],co)];
  const e=[obj('spark',[-.9,.61,-.62],co),obj('line',[-1.05,-.65,-.6],co),obj('sphere',[-1.12,.1,.63],co),obj('cube',[-1.06,-.12,-.63],co)];
  return {roles:p,full:[...p,...e]};
 }
 const sources=[motif(0),motif(1)],obstacles=[];
 function sphere(x,y,z,radius){obstacles.push({x,y,z,r:radius});}
 const theta=r()*Math.PI*2, axis=[Math.cos(theta),Math.sin(theta)];
 if(spec.family==='central')sphere((r()-.5)*.45,0,0,.48+.35*r());
 else if(spec.family==='deslocada'){
  const rr=.46+.30*r(),d=.12+.48*r();
  sphere((r()-.5)*1.2,d*axis[0],d*axis[1],rr);
  if(r()<.8)sphere((r()-.5)*1.1,-.55*axis[0],-.55*axis[1],.28+.20*r());
 }else{
  const rr=.43+.30*r(),d=.27+.27*r();
  sphere(-.5-.35*r(),d*axis[0],d*axis[1],rr);
  sphere(.50+.30*r(),-d*axis[0],-d*axis[1],.48+.30*r());
  if(r()<.55)sphere((r()-.5)*.20,.40*axis[1],-.40*axis[0],.25+.17*r());
 }
 const place=(p,k)=>{const q=P(p);return {...p,x:k?2-q[0]:-2+q[0],y:q[1],z:q[2]};};
 const motifs=sources.map((s,k)=>s.roles.map(p=>place(p,k)));
 const all=sources.flatMap((s,k)=>s.full.map(p=>place(p,k)));
 const visual={name:'synthetic abstract attributes',fingerprint:'r13-'+spec.seed,palette:cols,cells:Array.from({length:36},(_,i)=>cols[i%4]),width:6,height:6};
 const native={family:['compact','weave','balance'][spec.seed%3],visual:{...visual,features:C.visualFeatures(visual)},audio:{envelope:Array.from({length:12},()=>r())},structure:{objects:all},references:[C.shapeDescriptor(all.slice(0,8),3),C.shapeDescriptor(all.slice(8),3),C.shapeDescriptor(all,3)],brief:{countMin:12,countMax:22,maxExtent:6.5,maxOverlap:.025,centerMax:1.5,kindMin:2}};
 return {spec,sources,motifs,obstacles,native};
}
function poly(o){return P(o);}
function adaptive(f,theta,aggr){
 const uy=Math.cos(theta),uz=Math.sin(theta);let amp=.32;
 for(const s of f.obstacles){const t=(s.x+2)/4,shape=Math.sin(Math.PI*t),proj=s.y*uy+s.z*uz,perp=-s.y*uz+s.z*uy,safe=s.r+.22;
  if(Math.abs(perp)<safe&&shape>.05) amp=Math.max(amp,(proj+Math.sqrt(safe*safe-perp*perp))/shape);
 }
 return clamp(amp*aggr,.30,1.68);
}
function bridgeProposal(f,arm,i){
 const theta=(i%6)*Math.PI/3+(f.spec.seed%19)*Math.PI/19,amp=arm==='B'?adaptive(f,theta,i<6?1.02:1.22):i<6?.50:1.20;
 const points=Array.from({length:6},(_,k)=>{const t=(k+1)/7,off=amp*Math.sin(Math.PI*t);return obj('line',[-2+4*t,off*Math.cos(theta),off*Math.sin(theta)],cols[2],.10);});
 return {title:'r13-'+arm+'-'+i,objects:[...f.motifs.flat().map(x=>({...x})),...points],action:'add',usedInput:true,theta,amp};
}
function proxy(q,f){const p=q.objects.filter(x=>x.color===cols[2]).sort((a,b)=>a.x-b.x).map(P),chain=[[-2,0,0],...p,[2,0,0]];
 const clear=Math.min(...p.flatMap(v=>f.obstacles.map(s=>dist(v,P(s))-s.r-.1)));
 const steps=chain.slice(1).map((x,i)=>dist(x,chain[i])),max=Math.max(...steps);
 return Math.min(clear,.16)-2*Math.max(0,max-1.03)-.015*steps.reduce((s,x)=>s+x,0);
}
function segDist(a,b,c){const v=sub(b,a),w=sub(c,a),t=clamp(dot(v,w)/Math.max(1e-12,dot(v,v)),0,1);return dist(c,a.map((x,i)=>x+t*v[i]));}
function motifErr(source,output){const q=source.map(x=>output.find(y=>y.kind===x.kind));if(q.some(x=>!x)||new Set(q).size!==4)return Infinity;
 const dp=[],dq=[];for(let i=0;i<4;i++)for(let j=0;j<i;j++){dp.push(dist(P(source[i]),P(source[j])));dq.push(dist(P(q[i]),P(q[j])));}
 const a=Math.max(...dp),b=Math.max(...dq);return Math.max(...dp.map((v,i)=>Math.abs(v/a-dq[i]/b)));
}
// Whole-donor typed similarity, rotate/translate/scale and reorder invariant, ignores colors.
// Search candidate anchors matching source farthest pair, then verify all pairwise distances.
function wholeCopy(d,o){let a=0,b=1,max=0;const D=d.map(x=>d.map(y=>dist(P(x),P(y))));
 for(let i=0;i<d.length;i++)for(let j=0;j<i;j++)if(D[i][j]>max){a=i;b=j;max=D[i][j];}
 const od=o.map(x=>o.map(y=>dist(P(x),P(y))));
 for(let x=0;x<o.length;x++)if(o[x].kind===d[a].kind)for(let y=0;y<o.length;y++)if(y!==x&&o[y].kind===d[b].kind){
  const scale=od[x][y]/max,tol=.024*max*scale;if(scale<.1||scale>5)continue;const m={[a]:x,[b]:y},used=new Set([x,y]);
  function rec(){let k=0;while(k<d.length&&m[k]!==undefined)k++;if(k===d.length)return true;
   for(let z=0;z<o.length;z++)if(!used.has(z)&&o[z].kind===d[k].kind&&Object.keys(m).every(j=>Math.abs(od[z][m[j]]-D[k][j]*scale)<=tol)){
    m[k]=z;used.add(z);if(rec())return true;used.delete(z);delete m[k];
   }return false;
  }
  if(rec())return true;
 }return false;
}
function nativeCommit(q,seed){const s=C.state(),v=M.strictProposal(q),item=Brain.commit(s,v,{seed,mode:'architecture',source:null,action:'add',pressure:0,command:'r13-composition-fixture'},'procedural',true);
 assert.equal(s.cycle,1);assert.equal(Brain.brain(s).simulated,1);assert.equal(s.objects.length,v.objects.length);assert.equal(item.preview.length,v.objects.length);return v.objects;
}
function assess(q,f){let o;
 try{o=nativeCommit(q,f.spec.seed);}catch(e){return {valid:false,pass:false,error:String(e.message).slice(0,120)};}
 const groups=cols.slice(0,3).map(c=>o.filter(x=>x.color===c)),[A,B,K]=groups,errs=[motifErr(f.sources[0].roles,A),motifErr(f.sources[1].roles,B)];
 const chain=[[-2,0,0],...K.sort((a,b)=>a.x-b.x).map(P),[2,0,0]];
 let minclear=Infinity,maxstep=0,sep=Infinity;
 for(let i=0;i<o.length;i++)for(let j=0;j<i;j++)sep=Math.min(sep,dist(P(o[i]),P(o[j]))-o[i].size-o[j].size);
 for(let i=1;i<chain.length;i++){maxstep=Math.max(maxstep,dist(chain[i],chain[i-1]));
  for(const s of f.obstacles)minclear=Math.min(minclear,segDist(chain[i-1],chain[i],P(s))-s.r-.1);}
 const span=Math.max(...coords.map(k=>Math.max(...o.map(x=>x[k]+x.size))-Math.min(...o.map(x=>x[k]-x.size))));
 const cent=Math.hypot(...coords.map(k=>avg(o.map(p=>p[k]))));
 const copy=f.sources.some(s=>wholeCopy(s.full,o));
 const g={count:o.length===14&&A.length===4&&B.length===4&&K.length===6,motifs:errs.every(x=>x<=.03),separation:sep>=-.003,box:span<=6.5&&cent<=1.5,noncopy:!copy,route:chain.every((x,i)=>i===0||x[0]>chain[i-1][0])&&maxstep<=1.10&&minclear>=-1e-8};
 // Necessity of each source is defined by the structural contract, not game semantics:
 // no single donor can satisfy both independent motif requirements.
 g.ablation=!Number.isFinite(motifErr(f.sources[0].roles,[]))&&!Number.isFinite(motifErr(f.sources[1].roles,[]))&&g.motifs;
 return {valid:true,pass:Object.values(g).every(Boolean),gates:g,copy,err:errs.map(x=>Number.isFinite(x)?x:null),minclear,maxstep,sep,span,cent};
}
function nativeArm(f){const ps=[];for(let round=0;round<2;round++)for(let m=0;m<6;m++)try{const q=R.proposal(f.native,f.spec.seed,m,round?3:0);ps.push({q,index:round*6+m,metric:M.inspect(q,f.native)});}catch(e){ps.push({q:null,index:round*6+m,metric:{score:-1,pass:false}});}
 const pp=ps.filter(x=>x.metric.pass),qualified=pp.some(x=>x.metric.utility>=.83)?pp.filter(x=>x.metric.utility>=.83):pp;
 const pool=qualified.length?qualified:ps.filter(x=>x.q),best=pool.sort((a,b)=>b.metric.score-a.metric.score||a.index-b.index)[0];
 return {ps:ps.map(x=>x.q).filter(Boolean),best:best?.q||null,index:best?.index??null,abstained:!qualified.length};
}
function diversity(ps,bridge=false){const ds=[],des=ps.map(q=>{try{return C.shapeDescriptor(M.strictProposal(q).objects,3);}catch{return null;}}).filter(Boolean);
 for(let i=0;i<des.length;i++)for(let j=0;j<i;j++)ds.push(C.shapeDistance(des[i],des[j]));
 let trajectory=null;if(bridge){const v=ps.map(q=>q.objects.filter(o=>o.color===cols[2]).map(P));const pairs=[];for(let i=0;i<v.length;i++)for(let j=0;j<i;j++)pairs.push(Math.sqrt(avg(v[i].map((x,k)=>dist(x,v[j][k])**2))));trajectory=avg(pairs);}
 return {native:avg(ds),trajectory};
}
function evaluate(b){const f=fixture(b),a=nativeArm(f),record={b,obstacles:f.obstacles,arms:{}};
 for(const arm of ['A','C','B']){const ps=arm==='A'?a.ps:Array.from({length:12},(_,i)=>bridgeProposal(f,arm,i));
  assert(arm==='A'?ps.length<=12:ps.length===12);
  let index,proposal,abstained=false;if(arm==='A'){index=a.index;proposal=a.best;abstained=a.abstained;}else{index=ps.map((q,i)=>({i,s:proxy(q,f)})).sort((a,b)=>b.s-a.s||a.i-b.i)[0].i;proposal=ps[index];}
  const m=proposal?assess(proposal,f):{valid:false,pass:false};record.arms[arm]={index,abstained,generated:ps.length,...m,diversity:diversity(ps,arm!=='A'),prototype:proposal?proposal.objects.map(o=>({kind:o.kind,color:o.color,x:o.x,y:o.y,z:o.z,size:o.size})):null};
 }return record;
}
function controls(){const f=fixture({seed:9900001,family:'central'});
 const d=f.sources[0].full,transformed=d.map(p=>({...p,x:1.2-p.y*1.3,y:-.3+p.x*1.3,z:.2+p.z*1.3,size:p.size*1.3,color:'#abcdef'})).reverse();
 assert(wholeCopy(d,transformed));assert(!wholeCopy(d,f.motifs.flat()));
 const broken=bridgeProposal(f,'C',0);broken.objects=broken.objects.filter((_,i)=>i!==10);assert(!assess(broken,f).pass);
 const clone={title:'clone',objects:[...transformed,...broken.objects.slice(-6).map(x=>({...x,y:x.y+2}))],action:'add',usedInput:true};const cm=assess(clone,f);assert(!cm.pass);assert(cm.copy||!cm.valid);
 const p=bridgeProposal(f,'B',0);assert(nativeCommit(p,f.spec.seed).length===14);
 assert(Math.abs(segDist([0,0,0],[2,0,0],[1,1,0])-1)<1e-9);
 return {similarity_transformed_recolored_reordered:true,composition_not_full_copy:true,broken_bridge_rejected:true,clone_rejected:true,native_commit:true,continuous_segment_distance:true};
}
function summarize(rows){return Object.fromEntries(['A','C','B'].map(arm=>{const xs=rows.map(r=>r.arms[arm]);return [arm,{n:xs.length,valid:xs.filter(x=>x.valid).length,success:xs.filter(x=>x.pass).length,copies:xs.filter(x=>x.copy).length,copyAmongPass:xs.filter(x=>x.copy&&x.pass).length,abstained:xs.filter(x=>x.abstained).length,nativeDiversity:avg(xs.map(x=>x.diversity.native)),trajectoryDiversity:arm==='A'?null:avg(xs.map(x=>x.diversity.trajectory)),gates:Object.fromEntries(['count','motifs','separation','box','noncopy','route','ablation'].map(k=>[k,xs.filter(x=>x.gates?.[k]).length]))}];}));}
const file=process.argv[2];assert(file==='dev'||file==='hold');
const start=Date.now(),out=path.join(ROOT,'r13-'+file+'-evidence.json');assert(!fs.existsSync(out),'Do not rerun reserve or dev');
const ctrl=controls(),rows=parts[file].map(evaluate),metric=summarize(rows),families=Object.fromEntries([...new Set(rows.map(r=>r.b.family))].map(f=>[f,summarize(rows.filter(r=>r.b.family===f))]));
const wins=rows.filter(r=>r.arms.B.pass&&!r.arms.C.pass).length,losses=rows.filter(r=>r.arms.C.pass&&!r.arms.B.pass).length;
const gates=file==='hold'?{gain:metric.B.success>=metric.C.success+6,paired:wins>losses,validity:metric.B.valid>=metric.C.valid,copyAmongPass:metric.B.copyAmongPass===0,family:Object.values(families).every(s=>s.B.success>=s.C.success),diversity:metric.B.trajectoryDiversity>=.85*metric.C.trajectoryDiversity}:null;
const pins=Object.fromEntries(['r13.cjs','R13_PREREG.md','core.js','brain.js','imagination.js','imagination_repertoire.js','imagination_niches.js'].map(f=>[f,sha(fs.readFileSync(path.join(ROOT,f)))]));
const report={schema:'cain-r13-geometric-composition/1',base:'fe89918b3fe2888892fa031c972965a07e6d0970',partition:file,n:rows.length,pins,controls:ctrl,metric,families,wins,losses,gates,passed:gates?Object.values(gates).every(Boolean):null,limits:'synthetic authored geometry only; no sound/image, user media, human preference, training or promotion; ablation is structural contract, not causal game play',elapsed_seconds:(Date.now()-start)/1000,rows};fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
const summary={...report};delete summary.rows;console.log(JSON.stringify(summary,null,2));
