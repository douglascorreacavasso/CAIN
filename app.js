'use strict';
// Compatible timeout signal for older WebView2 builds.
function timeoutSignal(ms){
 if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);
 const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;
}
// Fingerprint fallback for desktop HTML contexts without Web Crypto.
async function fingerprintBytes(bytes){
 if(globalThis.crypto?.subtle){
  try{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');}catch{}
 }
 let a=2166136261,b=0x9e3779b9;
 for(const x of new Uint8Array(bytes)){a=Math.imul(a^x,16777619);b=Math.imul(b^x,0x85ebca6b);}
 return 'local-'+bytes.byteLength+'-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
}
const $=id=>document.getElementById(id), C=Cain;let s=C.state(),active=false,busy=false,queued=0,epoch=0,abort=null,next=0,notice='',camera={yaw:.62,pitch:.42,zoom:1.0};
const B=Brain;let agents=[{id:1,name:'CAIN 01',color:'#ff3159',parent:null,state:s}],selected=1,serial=1,turn=0,ready=false,worker=null,training=false,dirty=false,saving=false,saveTimer=null,roomDimension=3;const colors=['#ff3159','#50bfff','#f8d34e','#ae7aff','#53e6a4','#ff9249'];
const world=$('world'),ctx=world.getContext('2d'),cube=$('cube'),cc=cube.getContext('2d');let w=1,h=1,drag=null,preview=null,transferTimer=null,chatBusy=false,chatAbort=null,blockedSave=false,reason="Carregando memória local…",step="01 · Inicializando",recentEvents=[],chatHistory=[],lastTransfer=0,receipts=[],receiptSerial=0,transferQueue=[],flashing=false,pulse=null,chatSerial=0,liveResult=null,graphHits=[];
function resize(){const r=world.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;world.width=Math.round(w*d);world.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);}new ResizeObserver(resize).observe(world);resize();
const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const faces=[{v:[0,1,2,3],n:[0,0,-1],label:'TRÁS',view:'back'},{v:[4,5,6,7],n:[0,0,1],label:'FRENTE',view:'front'},{v:[0,3,7,4],n:[-1,0,0],label:'ESQ',view:'left'},{v:[1,2,6,5],n:[1,0,0],label:'DIR',view:'right'},{v:[3,2,6,7],n:[0,1,0],label:'TOPO',view:'top'},{v:[0,1,5,4],n:[0,-1,0],label:'BASE',view:'bottom'}];
function rotate(x,y,z){let a=camera.yaw,b=camera.pitch,xx=Math.cos(a)*x-Math.sin(a)*z,zz=Math.sin(a)*x+Math.cos(a)*z;return [xx,Math.cos(b)*y-Math.sin(b)*zz,Math.sin(b)*y+Math.cos(b)*zz];}
let roomGeometry=C.roomShape(),roomDrag=null,physicsTime=0,cornerHits=[],explorationTargets=new Map(),gravityZones={},cameraRoomRadius=9;
function project(x,y,z){if(s.dimension===2){let scale=Math.min(w,h)*.082*camera.zoom*Math.min(1,5/Math.max(roomGeometry.x,roomGeometry.y));return [w/2+x*scale,h/2-y*scale,z,scale];}let [a,b,c]=rotate(x,y,z),scale=Math.min(w,h)*1.08*camera.zoom/Math.max(2,Math.max(17,1.8*cameraRoomRadius)-c);return [w/2+a*scale,h/2-b*scale,c,scale];}
function line(g,a,b,color,width=1){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
function poly(g,pts,fill,stroke){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}}
function room(){
 const r=roomGeometry,pr=(x,y,z)=>project(...C.roomPoint(r,x,y,z));cornerHits=[];
 const pts=vertices.map(v=>pr(v[0]*r.x,v[1]*r.y,v[2]*r.z));
 if(s.dimension===2){
  poly(ctx,[pr(-r.x,-r.y,0),pr(r.x,-r.y,0),pr(r.x,r.y,0),pr(-r.x,r.y,0)],'#0d1522','#536c87');
  for(let k=-4;k<=4;k++){line(ctx,pr(k*r.x/5,-r.y,0),pr(k*r.x/5,r.y,0),'#25384d');line(ctx,pr(-r.x,k*r.y/5,0),pr(r.x,k*r.y/5,0),'#25384d');}
  cornerHits=vertices.slice(0,4).map((v,i)=>({v,p:pr(v[0]*r.x,v[1]*r.y,0)}));
 }else if(r.corners){const hull=C.roomHull(r.corners);for(const f of hull.faces.filter(f=>rotate(...f.normal)[2]<0))poly(ctx,f.ids.map(i=>pts[i]),'#0d1624','#26384f');for(const [a,b] of hull.edges)line(ctx,pts[a],pts[b],'#526a85',1.2);cornerHits=vertices.map((v,i)=>({v,p:pts[i],index:i}));
 }else{
  for(const f of faces.filter(f=>rotate(...f.n)[2]<0))poly(ctx,f.v.map(i=>pts[i]),'#0d1624','#26384f');
  for(let k=-4;k<=4;k++){line(ctx,pr(k*r.x/5,-r.y,-r.z),pr(k*r.x/5,-r.y,r.z),'#25384d');line(ctx,pr(-r.x,-r.y,k*r.z/5),pr(r.x,-r.y,k*r.z/5),'#25384d');}
  for(const [a,b] of edges)line(ctx,pts[a],pts[b],'#526a85',1.2);
  cornerHits=vertices.map((v,i)=>({v,p:pts[i],index:i}));
 }
}
function drawRoomHandles(){
 if(!$('editroom').checked||preview)return;
 for(const h of cornerHits){ctx.beginPath();ctx.arc(h.p[0],h.p[1],6,0,Math.PI*2);ctx.fillStyle='#70edff';ctx.fill();ctx.strokeStyle='#16314a';ctx.lineWidth=1;ctx.stroke();}
}
function beginRoomDrag(e){
 if(!$('editroom').checked||preview)return false;
 const rect=world.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 const hit=cornerHits.map(q=>({...q,d:Math.hypot(q.p[0]-x,q.p[1]-y)})).sort((a,b)=>a.d-b.d||b.p[2]-a.p[2])[0];
 if(!hit||hit.d>14)return false;
 roomDrag={v:hit.v,scale:hit.p[3],x:e.clientX,y:e.clientY,initial:{...roomGeometry},index:hit.index,independent:s.dimension===3&&($('roomdragmode').value==='vertex'||!!roomGeometry.corners),shear:e.shiftKey||$('roomdragmode').value==='shear'};world.setPointerCapture(e.pointerId);return true;
}
function moveRoomDrag(e){
 const d=roomDrag,delta=worldDelta(e.clientX-d.x,e.clientY-d.y,d.scale),v=d.v,r=d.initial;
 if(d.independent)roomGeometry=C.editRoomCorner(r,d.index,[delta.x,delta.y,delta.z]);else if(!r.corners)roomGeometry=C.roomShape(d.shear?{...r,sy:r.sy+delta.x*v[1]/r.y,sz:s.dimension===2?r.sz:r.sz+delta.z*v[2]/r.z}:{...r,x:r.x+delta.x*v[0],y:r.y+delta.y*v[1],z:s.dimension===2?r.z:r.z+delta.z*v[2]});
 updateRoomStatus();
}
function endRoomDrag(){if(!roomDrag)return;roomDrag=null;physicsEvent('Sala redimensionada/deformada: '+JSON.stringify(roomGeometry));updateRoomStatus();}
function updateRoomStatus(){const r=roomGeometry;cameraRoomRadius=Math.max(...C.roomVertices(r).map(p=>Math.hypot(...p)));explorationTargets.clear();$('roomstatus').textContent='Dimensões '+[r.x,r.y,r.z].map(x=>(2*x).toFixed(1)).join(' × ')+(r.corners?' · volume '+C.roomHull(r.corners).volume.toFixed(0)+' · vértices independentes':' · inclinação '+r.sy.toFixed(2)+' / '+r.sz.toFixed(2));}
function object(o,t){
 const amp=o.motion*.12,limit=4.1;
 let b={x:o.x+Math.sin(t*.9+o.phase)*amp,y:o.y+Math.cos(t*1.1+o.phase)*amp,z:o.z+Math.sin(t*.7+o.phase)*amp,r:o.size};
 if(!o.physical&&C.defaultRoom(roomGeometry)&&['x','y','z'].every(k=>Math.abs(o[k])<=4.2)){for(const k of ['x','y','z'])b[k]=C.clamp(b[k],-limit,limit);}
 else if(!o.physical)C.constrainRoom(b,roomGeometry,false);
 const {x,y,z}=b,p=project(x,y,z),r=o.size*p[3];return {o,x,y,z,p,r};
}
function drawObject({o,x,y,z,p,r}){if(o.kind==='sphere'||o.kind==='spark'){let g=ctx.createRadialGradient(p[0]-r*.3,p[1]-r*.4,0,p[0],p[1],Math.max(r,1));g.addColorStop(0,'#fff4f5');g.addColorStop(.28,o.color);g.addColorStop(1,o.color+'25');ctx.beginPath();ctx.arc(p[0],p[1],Math.max(r,1),0,Math.PI*2);ctx.fillStyle=g;ctx.fill();return;}
 if(o.kind==='ring'){let pts=[];for(let i=0;i<=40;i++){let a=i/40*2*Math.PI;pts.push(project(x+Math.cos(a)*o.size,y+Math.sin(a)*o.size,z+Math.sin(a)*o.size*.4));}for(let i=1;i<pts.length;i++)line(ctx,pts[i-1],pts[i],o.color,2);return;}
 if(o.kind==='line'){line(ctx,project(x-o.size,y-o.size,z),project(x+o.size,y+o.size,z+o.size*.5),o.color,2);return;}
 let pts=vertices.map(v=>project(x+v[0]*o.size*.65,y+v[1]*o.size*.65,z+v[2]*o.size*.65));if(o.kind==='pyramid'){let top=project(x,y+o.size,z);let base=[0,1,5,4];for(let i=0;i<4;i++)poly(ctx,[pts[base[i]],pts[base[(i+1)%4]],top],o.color+'38',o.color);return;}
 for(let f of faces.filter(f=>s.dimension===2||rotate(...f.n)[2]>0).sort((a,b)=>rotate(...a.n)[2]-rotate(...b.n)[2]))poly(ctx,f.v.map(i=>pts[i]),o.color+'45',o.color);
}
let visibleFaces=[];function drawCube(){cc.clearRect(0,0,128,128);let pts=vertices.map(v=>{let [x,y,z]=rotate(...v);return [64+x*30,64-y*30,z];});visibleFaces=faces.filter(f=>rotate(...f.n)[2]>.001).sort((a,b)=>rotate(...a.n)[2]-rotate(...b.n)[2]);for(let f of visibleFaces){let p=f.v.map(i=>pts[i]);f.points=p;poly(cc,p,'#202f46','#9bb1c9');let x=p.reduce((a,b)=>a+b[0],0)/4,y=p.reduce((a,b)=>a+b[1],0)/4;cc.fillStyle='#e5f3ff';cc.font='bold 9px system-ui';cc.textAlign='center';cc.fillText(f.label,x,y+3);}}
// Observer-only physics overlay. Never mutates creative memory or training coordinates.
let physicsBodies=new WeakMap(),orbBodies=new Map(),pickables=[],grab=null,physicsEvents=[],physicsContacts=0,stepRequested=false,physicsLinks=[],linkStart=null;
function bodyEntry(o,key,isOrb,t){
 const map=isOrb?orbBodies:physicsBodies;
 const gravity=isOrb?$('gravityorbs').checked:$('gravityobjects').checked;
 const wind=isOrb?0:Number($('windforce').value)||0;
 const field=isOrb&&!$('fieldorbs').checked?0:Number($('fieldstrength').value)||0;
 let b=map.get(key);
 if(!b&&(gravity||wind||field||(!isOrb&&$('collide').checked)||(isOrb&&$('freeorbs').checked)||!C.defaultRoom(roomGeometry))){
  const p=object(o,t);b=C.physicalBody({...o,x:p.x,y:p.y,z:p.z},isOrb?'uniforme':$('materialmode').value);map.set(key,b);
 }
 if(b){C.setMaterial(b,o,isOrb?'uniforme':$('materialmode').value);if(!C.defaultRoom(roomGeometry))C.constrainRoom(b,roomGeometry,false);}
 return {original:o,key,orb:isOrb,body:b,gravity,wind,field};
}
function physicalView(e){
 const b=e.body,o=e.original;
 return b?{...o,x:b.x,y:b.y,z:b.z,motion:0,phase:0,physical:true}:o;
}
function senseRoom(){
 const samples=agents.flatMap(g=>g.state.objects.map(o=>{const b=physicsBodies.get(o);return {x:b?.x??o.x,y:b?.y??o.y,z:b?.z??o.z,ox:o.x,oy:o.y,oz:o.z,size:o.size};}));
 return {...C.observeRoom(samples,{gravityObjects:$('gravityobjects').checked,gravityOrbs:$('gravityorbs').checked,entities:agents.length,dimension:roomDimension}),collisions:$('collide').checked,contactsLastStep:physicsContacts,windX:+$('windforce').value,gravityStrength:+$('gravitystrength').value,fieldStrength:+$('fieldstrength').value,fieldOrbs:$('fieldorbs').checked,physicsSpeed:+$('physicsspeed').value,materialMode:$('materialmode').value,gravityMode:$('gravitymode').value,gravityZones:{...gravityZones},room:{...roomGeometry},freeOrbs:$('freeorbs').checked,orbPositions:agents.map(g=>{const b=orbBodies.get(g.id);return {id:g.id,mode:b?'fisico':'animacao programada',position:b?{x:b.x,y:b.y,z:b.z}:null};}),links:physicsLinks.length,cainLinks:physicsLinks.filter(l=>l.origin==='CAIN').length,motorLinks:physicsLinks.filter(l=>l.mode==='motor').length,motorsEnabled:$('motorsenabled').checked,motorFrequency:+$('motorfreq').value,motorAmplitude:+$('motoramp').value,meanLinkError:physicsLinks.length?physicsLinks.reduce((n,l)=>n+C.linkError(l),0)/physicsLinks.length:0};
}
function standardLab(o){return o.gravityMode==='vertical'&&C.defaultRoom(o.room)&&!Object.keys(o.gravityZones||{}).length;}
function samePhysics(a,b){return standardLab(a)&&standardLab(b)&& ['gravityObjects','gravityStrength','windX','fieldStrength','collisions','materialMode'].every(k=>a[k]===b[k]);}
function showPerception(){const brain=B.brain(s),profile=B.behaviorProfile(s);const reuse=s.last?.audit?.reuse,life=s.last?.audit?.objectLifecycle;const cs=B.curiosityStats(s);const fx=s.last?.audit?.functionalExperiment;const catalog=B.toolCatalog(s),tx=s.last?.audit?.toolTransfer;$('transferstatus').textContent=catalog.filter(x=>x.ready).length+' ferramentas com evidência de transferência · '+catalog.length+' candidatas'+(tx?.status&&tx?.decision?' · último: '+tx.decision.kind+' / '+tx.decision.goal+' · '+tx.status.wins+'/'+tx.status.n+' geometrias favoráveis':'');$('functionstatus').textContent=fx?.trial?.skipped?'Bancada: '+fx.trial.reason:fx?.decision&&Number.isFinite(fx.gain)?fx.decision.goal+' · '+fx.decision.kind+' · ganho '+fx.gain.toFixed(3)+' · '+(fx.won?'efeito consistente':'efeito insuficiente')+' · '+(fx.validated?.promoted?'evidência acumulada':'em investigação'):'Nenhum ensaio funcional recente.';$('curiositystatus').textContent=cs.attempts+' ciclos de hipóteses · '+cs.evaluated+' arranjos avaliados · '+cs.adopted+' adotados · '+cs.rejected+' sem adoção · '+cs.records.length+' descobertas retidas nesta dimensão'+(reuse?.version===2?' · último lote: '+(Array.isArray(reuse.trials)?reuse.trials.length:0)+' hipóteses':'');$('reusestatus').textContent=(reuse?(reuse.adopted?'E se? '+reuse.selected+' · geração '+reuse.generation+' · origem '+(Array.isArray(reuse.parents)?reuse.parents.join(', '):'não identificada'):'Experimento não adotado: '+reuse.reason):'Nenhum ensaio de recombinação recente.')+(Array.isArray(life?.removed)?' · '+life.removed.length+' retirados no último ciclo':'');$('behaviorstatus').textContent=profile.live+' criações próprias registradas desde V0.6.5 · '+profile.evaluations+' avaliações registradas · '+profile.rows.filter(x=>x.creations||x.positive||x.negative||x.preference).map(x=>x.mode+': '+x.creations+' criações, +'+x.positive+' / −'+x.negative+' · preferência '+x.preference).join(' | ');$('regionalstatus').textContent=Object.keys(brain.regionPreferences?.[roomDimension]||{}).length+' regiões avaliadas para construir · '+Object.keys(brain.peerRegions||{}).length+' relatos de outras entidades · '+Object.values(brain.explorationFailures||{}).reduce((a,b)=>a+b,0)+' destinos não alcançados';const visits=B.brain(s).explorationVisits||{};$('explorationstatus').textContent=Object.keys(visits).length+' regiões visitadas · '+Object.values(visits).reduce((a,b)=>a+b,0)+' chegadas registradas · '+s.objects.length+'/'+C.roomCapacity(roomGeometry,roomDimension)+' objetos';
 const motors=B.motorStats(s,senseRoom());$('motorlearnstatus').textContent='Planos motorizados: '+motors.length+'/24 · '+motors.filter(x=>x.promoted).length+' validados neste contexto';
 const structures=B.structureStats(s,senseRoom());$('structurestatus').textContent='Estratégias estruturais: '+structures.filter(x=>x.n).length+'/5 · '+structures.filter(x=>x.promoted).length+' validadas · '+structures.filter(x=>x.n).map(x=>x.kind+' '+x.n+' (Δ '+x.mean.toFixed(3)+')').join(' · ');
 $('linkstatus').textContent=physicsLinks.length+' / '+C.MAX_LINKS+' conexões · erro médio '+(physicsLinks.length?physicsLinks.reduce((n,l)=>n+C.linkError(l),0)/physicsLinks.length:0).toFixed(3)+' · '+physicsLinks.filter(l=>l.mode==='motor').length+' motores'+(linkStart?' · selecione o segundo objeto':'');
 const genomes=B.genomeStats(s);$('genomestatus').textContent='Receitas (métrica v2): '+genomes.length+'/32 · '+genomes.filter(x=>x.promoted).length+' validadas · '+genomes.reduce((n,x)=>n+x.n,0)+' ensaios retidos na dimensão atual';
 const o=senseRoom();$('orbstatus').textContent=o.orbPositions.map(x=>'CAIN '+x.id+': '+(x.position?[x.position.x,x.position.y,x.position.z].map(v=>v.toFixed(2)).join(', '):'órbita visual programada')).join(' · ');$('experimentcompat').textContent=standardLab(o)?'Ensaios físicos compatíveis com a sala padrão.':'Ensaios físicos autônomos suspensos neste ambiente; geometria e aprendizado normal continuam.';$('perceptionstatus').textContent=o.count+' objetos · '+o.floorCount+' no piso · '+o.movedCount+' deslocados · centro '+Math.round(o.centerFraction*100)+'% · '+(o.gravityObjects?'gravidade ligada':'gravidade desligada')+' · '+o.contactsLastStep+' contatos no último passo · vento X '+o.windX+' · gravidade '+o.gravityStrength+' · campo '+o.fieldStrength+' · materiais '+o.materialMode;
 const m=s.brain?.layoutMemory||{},stats=m[B.layoutContext(o)]||{};
 const seq=B.sequenceStats(s,o,$('sequenceobjective').value);$('sequencestatus').textContent='Planos retidos: '+seq.length+'/24 · '+seq.filter(x=>x.promoted).length+' validados no objetivo atual';
 const combinations=B.combinationStats(s,o);$('combinationstatus').textContent='Compostas: '+combinations.filter(x=>x.n).length+'/10 testadas · '+combinations.filter(x=>x.promoted).length+' descobertas validadas neste contexto'+(combinations.some(x=>x.promoted)?' · '+combinations.filter(x=>x.promoted).map(x=>x.id+' (Δ '+x.mean.toFixed(3)+')').join(' · '):'');
 const tools=s.brain?.toolMemory?.[B.toolContext(o)]||{}; $('toolstatus').textContent='Ensaios neste contexto: '+(Object.entries(tools).filter(([k,v])=>C.TOOLS.includes(k)&&Number.isFinite(v?.mean)).map(([k,v])=>k+' '+v.n+' (Δ '+v.mean.toFixed(3)+')').join(' · ')||'nenhum');
 $('layoutstatus').textContent='Avaliações espaciais neste contexto: '+Object.entries(stats).filter(([k,v])=>C.LAYOUTS.includes(k)&&Number.isFinite(v?.mean)).map(([k,v])=>k+' '+v.n+' ('+v.mean.toFixed(2)+')').join(' · ');
}
$('learnspace').onchange=()=>{markSave();showPerception();};
 $('toollearn').onchange=()=>{if(!$('toollearn').checked)$('toolapply').checked=false;$('toolapply').disabled=!$('toollearn').checked;$('toolcombine').disabled=!$('toollearn').checked;$('toolsequence').disabled=!$('toollearn').checked;markSave();};$('toolapply').onchange=markSave;$('toolcombine').onchange=markSave;$('toolsequence').onchange=markSave;$('sequenceobjective').onchange=markSave;$('geoevolve').onchange=markSave;$('reuseworld').onchange=markSave;$('curiosityworld').onchange=markSave;$('functionlearn').onchange=markSave;$('transferlearn').onchange=markSave;$('regionalbuild').onchange=markSave;$('contextregion').onchange=markSave;$('shareknowledge').onchange=markSave;$('autorecall').onchange=markSave;
setInterval(()=>{if(ready)showPerception();},800);
function physicsEvent(text){physicsEvents.push({at:new Date().toISOString(),text});physicsEvents=physicsEvents.slice(-120);$('physicsstatus').textContent=text+' · intervenção do observador';markSave();}
function resetPhysics(log=true){if(replay)leaveReplay();if(recording?.active)endRecording('Física restaurada');gravityZones={};updateZones();explorationTargets.clear();$('exploreorbs').checked=false;$('gravitymode').value='vertical';$('freeorbs').checked=false;physicsTime=0; $('motorsenabled').checked=false;$('motorfreq').value='.6';$('motoramp').value='.25';$('motorfreqvalue').textContent='0.6';$('motorampvalue').textContent='25%';physicsLinks=[];linkStart=null;$('linkmode').checked=false;physicsBodies=new WeakMap();orbBodies=new Map();grab=null;$('gravityobjects').checked=false;$('gravityorbs').checked=false;$('collide').checked=false;$('windforce').value=0;$('windvalue').textContent='0';$('gravitystrength').value='9.8';$('gravityvalue').textContent='9.8';$('fieldstrength').value='0';$('fieldvalue').textContent='0';$('fieldorbs').checked=false;$('materialmode').value='uniforme';$('physicsspeed').value='1';physicsContacts=0;stepRequested=false;if(log)physicsEvent('Posições originais restauradas');else $('physicsstatus').textContent='Física restaurada sem intervenção';}
function worldDelta(dx,dy,scale){
 const u=dx/Math.max(scale,.1),v=-dy/Math.max(scale,.1);
 if(s.dimension===2)return {x:u,y:v,z:0};
 const a=camera.yaw,b=camera.pitch,zz=-Math.sin(b)*v;
 return {x:Math.cos(a)*u+Math.sin(a)*zz,y:Math.cos(b)*v,z:-Math.sin(a)*u+Math.cos(a)*zz};
}
function pickBody(e,allowOrb=true){
 const rect=world.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
 return pickables.filter(p=>allowOrb||!p.orb).sort((a,b)=>b.draw.p[2]-a.draw.p[2]).find(p=>Math.hypot(p.draw.p[0]-x,p.draw.p[1]-y)<=Math.max(9,p.draw.r+4));
}
function ensureBody(hit){
 const map=hit.orb?orbBodies:physicsBodies;
 let b=map.get(hit.key);
 if(!b){b=C.physicalBody({...hit.original,x:hit.draw.x,y:hit.draw.y,z:hit.draw.z},hit.orb?'uniforme':$('materialmode').value);map.set(hit.key,b);}
 return b;
}
function addLink(a,b,mode){
 if(physicsLinks.length>=C.MAX_LINKS||physicsLinks.some(l=>l.a===a&&l.b===b||l.a===b&&l.b===a))return false;
 const link=C.makeLink(a,b,mode);if(!link)return false;
 physicsLinks.push(link);return true;
}
function pickLink(e){
 if(preview||!$('linkmode').checked)return false;
 const hit=pickBody(e,false);if(!hit)return true;
 const body=ensureBody(hit);
 if(!linkStart){linkStart=body;physicsEvent('Primeiro ponto da conexão selecionado');return true;}
 if(linkStart===body){linkStart=null;physicsEvent('Seleção de conexão cancelada');return true;}
 const added=addLink(linkStart,body,$('linktype').value);linkStart=null;
 physicsEvent(added?'Conexão criada pelo observador':'Conexão não criada: duplicada, muito curta ou limite atingido');return true;
}
$('linkmode').onchange=e=>{linkStart=null;if(e.target.checked)$('grabmode').checked=false;physicsEvent(e.target.checked?'Modo conectar dois objetos':'Modo conectar desligado');};
$('connectlatest').onclick=()=>{
 if(!ready||preview||!s.last?.preview?.length)return;
 const live=new Set(s.objects),latest=new Set(s.last.preview);
 // Object identity is not shared after JSON reload, so use only confirmed live references.
 const hits=pickables.filter(p=>!p.orb&&live.has(p.key)&&latest.has(p.key));
 if(hits.length<2){physicsEvent('Criação recente não identificável na sala; gere uma nova ou conecte manualmente');return;}
 const bodies=hits.map(ensureBody),links=C.connectBodies(bodies,$('linktype').value);
 let added=0;for(const l of links)if(addLink(l.a,l.b,l.mode))added++;
 physicsEvent('Rede automática do observador: '+added+' conexões na criação recente');
};
$('structurelearn').onchange=()=>{if(!$('structurelearn').checked)$('structureapply').checked=false;$('structureapply').disabled=!$('structurelearn').checked;markSave();};$('structureapply').onchange=markSave;$('motorlearn').onchange=markSave;
$('motorsenabled').onchange=e=>physicsEvent('Motores lineares '+(e.target.checked?'ligados':'pausados'));
$('motorfreq').oninput=e=>$('motorfreqvalue').textContent=e.target.value;$('motorfreq').onchange=e=>physicsEvent('Frequência dos motores: '+e.target.value+' Hz');
$('motoramp').oninput=e=>$('motorampvalue').textContent=Math.round(+e.target.value*100)+'%';$('motoramp').onchange=e=>physicsEvent('Amplitude dos motores: '+Math.round(+e.target.value*100)+'%');
$('clearlinks').onclick=()=>{physicsLinks=[];linkStart=null;physicsEvent('Conexões removidas; posições físicas mantidas');};
function beginGrab(e){
 if(preview||!$('grabmode').checked)return false;
 const rect=world.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 const hit=pickables.slice().sort((a,b)=>b.draw.p[2]-a.draw.p[2]).find(p=>Math.hypot(p.draw.p[0]-x,p.draw.p[1]-y)<=Math.max(9,p.draw.r+4));
 if(!hit)return false;
 const map=hit.orb?orbBodies:physicsBodies;
 let body=map.get(hit.key);if(!body){body=C.physicalBody({...hit.original,x:hit.draw.x,y:hit.draw.y,z:hit.draw.z},hit.orb?'uniforme':$('materialmode').value);map.set(hit.key,body);}
 C.throwBody(body,{x:0,y:0,z:0});grab={body,x:e.clientX,y:e.clientY,scale:hit.draw.p[3],at:performance.now(),v:{x:0,y:0,z:0},label:hit.orb?'Esfera '+hit.key:hit.original.kind};
 world.setPointerCapture(e.pointerId);physicsEvent('Objeto agarrado: '+grab.label);return true;
}
function moveGrab(e){if(!grab)return;const now=performance.now(),dt=Math.max(.016,(now-grab.at)/1000),delta=worldDelta(e.clientX-grab.x,e.clientY-grab.y,grab.scale);for(const k of ['x','y','z']){grab.body[k]+=delta[k];grab.v[k]=delta[k]/dt;}C.constrainRoom(grab.body,roomGeometry,false);grab.x=e.clientX;grab.y=e.clientY;grab.at=now;}
function endGrab(cancel=false){if(!grab)return;const moving=!cancel&&performance.now()-grab.at<140;C.throwBody(grab.body,moving?grab.v:{x:0,y:0,z:0});physicsEvent((moving?'Arremessado: ':'Solto: ')+grab.label);grab=null;}
function updateZones(){ $('zonestatus').textContent=Object.entries(gravityZones).map(([id,z])=>id+': '+z.mode+' '+z.strength).join(' · ')||'Nenhuma região personalizada';}
$('zoneregion').replaceChildren(...C.regionCells(C.roomShape(),3).map(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.id;return o;}));
$('zoneapply').onclick=()=>{const id=$('zoneregion').value;gravityZones=C.sanitizeZones({...gravityZones,[id]:{mode:$('zonemode').value,strength:Number($('zonestrength').value)}});updateZones();physicsEvent('Gravidade regional '+id+': '+JSON.stringify(gravityZones[id]));};
$('zoneremove').onclick=()=>{delete gravityZones[$('zoneregion').value];updateZones();physicsEvent('Gravidade regional removida');};
$('gravitymode').onchange=e=>physicsEvent('Modo gravitacional: '+e.target.value);
$('exploreorbs').onchange=e=>{explorationTargets.clear();if(e.target.checked)$('freeorbs').checked=true;markSave();};
$('freeorbs').onchange=e=>{if(!e.target.checked){orbBodies=new Map();$('exploreorbs').checked=false;explorationTargets.clear();}physicsEvent(e.target.checked?'Esferas livres: sem trajetória visual imposta':'Esferas: trajetória visual quando sem forças');};
$('editroom').onchange=e=>{roomDrag=null;physicsEvent(e.target.checked?'Edição da sala ligada':'Edição da sala desligada');};
$('resetroom').onclick=()=>{roomGeometry=C.roomShape();roomDrag=null;for(const g of agents){for(const o of g.state.objects){const b=physicsBodies.get(o);if(b)C.constrainRoom(b,roomGeometry);}const b=orbBodies.get(g.id);if(b)C.constrainRoom(b,roomGeometry);}updateRoomStatus();physicsEvent('Geometria da sala restaurada');};
$('gravityobjects').onchange=e=>physicsEvent('Gravidade nas criações '+(e.target.checked?'ligada':'desligada'));
$('gravityorbs').onchange=e=>physicsEvent('Gravidade nas entidades '+(e.target.checked?'ligada':'desligada'));
$('grabmode').onchange=e=>{if(e.target.checked){$('linkmode').checked=false;linkStart=null;}physicsEvent(e.target.checked?'Modo agarrar / arremessar':'Modo câmera');};
$('resetphysics').onclick=resetPhysics;
$('materialmode').onchange=e=>physicsEvent('Materiais virtuais: '+e.target.value);
$('collide').onchange=e=>physicsEvent('Colisões aproximadas '+(e.target.checked?'ligadas':'desligadas'));
$('windforce').oninput=e=>$('windvalue').textContent=e.target.value;
$('windforce').onchange=e=>physicsEvent('Vento eixo X: '+e.target.value);
$('gravitystrength').oninput=e=>$('gravityvalue').textContent=e.target.value;
$('gravitystrength').onchange=e=>physicsEvent('Gravidade vertical: '+e.target.value+' (negativa sobe)');
$('fieldstrength').oninput=e=>$('fieldvalue').textContent=e.target.value;
$('fieldstrength').onchange=e=>physicsEvent('Campo central: '+e.target.value+' (positivo atrai, negativo repele)');
$('fieldorbs').onchange=e=>physicsEvent('Campo nas esferas '+(e.target.checked?'ligado':'desligado'));
$('physicsspeed').onchange=e=>physicsEvent('Tempo físico: '+e.target.value+'×');
$('stepphysics').onclick=()=>{if(preview){physicsEvent('Retorne à sala ao vivo para avançar a física');return;}$('physicsspeed').value='0';stepRequested=true;physicsEvent('Avanço físico manual de 1/60 s');};
let frozen=0,lastT=0;
function exploreOrbs(dt){
 if(!ready||!active||!$('exploreorbs').checked||dt<=0)return;
 for(const agent of agents){
  const body=orbBodies.get(agent.id);if(!body||body===grab?.body)continue;
  let target=explorationTargets.get(agent.id);
  if(!target){const b=B.brain(agent.state),visits={...b.explorationVisits},failed=b.explorationFailures||{};for(const [id,n] of Object.entries(failed))visits[id]=(visits[id]||0)+Math.min(5,n)*.25;target={...C.explorationTarget(roomGeometry,roomDimension,visits,Math.random),elapsed:0};explorationTargets.set(agent.id,target);}
  target.elapsed+=dt;if(target.elapsed>20){const b=B.brain(agent.state),failed=b.explorationFailures||(b.explorationFailures={});failed[target.id]=Math.min(1000000,(failed[target.id]||0)+1);explorationTargets.delete(agent.id);entry($('log'),agent.name+' · destino não alcançado '+target.id);markSave();continue;}
  const [x,y,z]=target.point,dx=x-body.x,dy=y-body.y,dz=z-body.z,dist=Math.hypot(dx,dy,dz);
  if(dist<.65){B.recordExploration(agent.state,target.id);if($('shareknowledge').checked){for(const peer of agents)if(peer!==agent){const count=B.shareRegions(agent.state,peer.state,agent.id);if(count)entry($('log'),agent.name+' → '+peer.name+' · '+count+' relatos de exploração');}}explorationTargets.delete(agent.id);entry($('log'),agent.name+' · região explorada '+target.id);markSave();continue;}
  for(const [k,d] of [['x',dx],['y',dy],['z',dz]])body['v'+k]=C.clamp(body['v'+k]+(d/Math.max(1,dist)*4-body['v'+k])*Math.min(1,dt*2),-4,4);
 }
}
// Capture visible geometry at half-second intervals. Replay never writes into live agents.
let recording=null,replay=null,replayPlaying=false,replayIndex=-1,replayDue=0;
function recordingStatus(text){
 $('recordstatus').textContent=text;$('recordseek').max=Math.max(0,(recording?.frames.length||0)-1);$('recordexport').disabled=!recording?.frames.length;$('recordplay').disabled=!recording?.frames.length;$('recordseek').disabled=!recording?.frames.length;
}
function endRecording(text='Gravação encerrada'){
 if(!recording)return;recording.active=false;recordingStatus(text+' · '+recording.frames.length+' quadros · '+recording.count+' objetos amostrados');
}
function captureFrame(ms,draws){
 if(!recording?.active||preview||replay||ms<recording.next)return;
 const objects=draws.map(d=>({kind:d.o.kind,x:d.x,y:d.y,z:d.z,size:d.o.size,color:d.o.color,orb:false}));
 // Entries for the CAIN spheres are drawn last before depth sorting; preserve their visual identity.
 for(let i=0;i<objects.length;i++)objects[i].orb=draws[i].replayOrb===true;
 if(recording.frames.length>=C.REPLAY_MAX_FRAMES||recording.count+objects.length>C.REPLAY_MAX_OBJECTS){endRecording('Limite de gravação atingido');return;}
 try{
  const frame=C.replayFrame({t:(ms-recording.start)/1000,physicsTime,dimension:roomDimension,room:roomGeometry,objects,links:physicsLinks.map(l=>({a:[l.a.x,l.a.y,l.a.z],b:[l.b.x,l.b.y,l.b.z],mode:l.mode,origin:l.origin})),environment:senseRoom()});
  recording.frames.push(frame);recording.count+=frame.objects.length;recording.next=ms+500;recordingStatus('Gravando · '+recording.frames.length+' quadros · '+frame.t.toFixed(1)+' s');
 }catch(e){endRecording('Falha na captura: '+e.message);}
}
function leaveReplay(){
 replay=null;replayPlaying=false;replayIndex=-1;$('recordplay').textContent='Reproduzir gravação';$('worldresult').textContent='Sala atual · memória preservada';recordingStatus(recording?'Gravação disponível · '+recording.frames.length+' quadros':'Nenhuma gravação');
}
function seekReplay(index){
 if(!recording?.frames.length)return;
 endRecording();if(!replay){stop();preview=null;$('returnlive').hidden=true;}replayIndex=C.clamp(index,0,recording.frames.length-1);replay=recording.frames[replayIndex];$('recordseek').value=replayIndex;
 $('recordstatus').textContent='Reprodução '+(replayIndex+1)+'/'+recording.frames.length+' · '+replay.t.toFixed(1)+' s · tempo físico '+replay.physicsTime.toFixed(1)+' s · '+replay.environment.gravityMode;
 $('worldresult').textContent='REPRODUÇÃO · universo gravado, sem alteração da memória atual';
}
function renderReplay(ms){
 if(replayPlaying&&ms>=replayDue){if(replayIndex+1<recording.frames.length){const previous=replay.t;seekReplay(replayIndex+1);replayDue=ms+Math.max(80,(replay.t-previous)*1000);}else{replayPlaying=false;$('recordplay').textContent='Reproduzir gravação';}}
 const oldRoom=roomGeometry,oldRadius=cameraRoomRadius,oldDimension=s.dimension;
 try{
  roomGeometry=replay.room;cameraRoomRadius=Math.max(...C.roomVertices(roomGeometry).map(p=>Math.hypot(...p)));s.dimension=replay.dimension;ctx.clearRect(0,0,w,h);room();pickables=[];
  for(const l of replay.links)line(ctx,project(...l.a),project(...l.b),l.origin==='CAIN'?'#a98affcc':l.mode==='motor'?'#ff769acc':l.mode==='flexivel'?'#f5bf62aa':'#67e4f4bb',l.mode==='motor'?3:2);
  for(const o of replay.objects.map(o=>object(o,0)).sort((a,b)=>a.p[2]-b.p[2]))drawObject(o);drawCube();
 }finally{roomGeometry=oldRoom;cameraRoomRadius=oldRadius;s.dimension=oldDimension;}
}
$('recordstart').onclick=()=>{if(!ready||preview||replay)return;if(recording?.frames.length&&!confirm('Substituir a gravação atual? Exporte primeiro se desejar preservá-la.'))return;const now=performance.now();recording={active:true,start:now,next:now,count:0,frames:[]};recordingStatus('Gravando…');};
$('recordstop').onclick=()=>endRecording();
$('recordexport').onclick=()=>{if(!recording?.frames.length)return;endRecording();const blob=new Blob([JSON.stringify({format:'cain-replay-v1',frames:recording.frames})],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cain-gravacao-v1.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
$('recordimport').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>32*1024*1024)throw Error('Arquivo excede 32 MB');const data=C.validateReplay(JSON.parse(await file.text()));if(recording?.frames.length&&!confirm('Substituir a gravação atual?'))return;leaveReplay();recording={active:false,frames:data.frames,count:data.frames.reduce((n,f)=>n+f.objects.length,0)};recordingStatus('Gravação importada · '+recording.frames.length+' quadros');}catch(err){$('recordstatus').textContent='Importação recusada: '+err.message;}finally{e.target.value='';}};
$('recordseek').oninput=e=>{replayPlaying=false;$('recordplay').textContent='Reproduzir gravação';seekReplay(+e.target.value);};
$('recordplay').onclick=()=>{if(replayPlaying){replayPlaying=false;$('recordplay').textContent='Reproduzir gravação';return;}if(!recording?.frames.length)return;seekReplay(replayIndex>=0&&replayIndex<recording.frames.length-1?replayIndex:0);replayPlaying=true;replayDue=performance.now()+500;$('recordplay').textContent='Pausar reprodução';};
$('recordexit').onclick=leaveReplay;
recordingStatus('Nenhuma gravação');
function frame(ms){
 const dt=Math.min(.05,(ms-lastT)/1000||0);lastT=ms;if(replay){renderReplay(ms);requestAnimationFrame(frame);return;}
 if(active||busy)frozen+=dt;
 const t=frozen;ctx.clearRect(0,0,w,h);room();pickables=[];
 let entries=preview?preview.objects.map(o=>({original:o,key:o,orb:false})):agents.flatMap(g=>g.state.objects.map(o=>bodyEntry(o,o,false,t)));
 for(const [i,g] of agents.entries()){
  const angle=i*2.39996,rad=i?2.1:0,c={kind:'sphere',x:Math.cos(angle)*rad+Math.sin(t*(1+g.state.impulse*2)+i)*.55,y:Math.cos(t*1.8+i)*.45,z:Math.sin(angle)*rad+Math.sin(t*.7+i)*.45,size:.6+Math.sin(t*5+i)*.06+g.state.pressure*.001,color:g.color,motion:0,phase:0};
  entries.push(preview?{original:c,key:g.id,orb:true}:bodyEntry(c,g.id,true,t));
 }
 if(!preview){
  const elapsed=stepRequested?1/60:dt*(Number($('physicsspeed').value)||0);
  stepRequested=false;
  const liveBodies=new Set(entries.filter(e=>e.body).map(e=>e.body));
  physicsLinks=physicsLinks.filter(l=>liveBodies.has(l.a)&&liveBodies.has(l.b));if(linkStart&&!liveBodies.has(linkStart))linkStart=null;
  if(elapsed>0){exploreOrbs(elapsed);physicsContacts=C.stepWorld(entries.filter(e=>e.body),elapsed,{collisions:$('collide').checked,held:grab?.body,gravityStrength:+$('gravitystrength').value,links:physicsLinks,motors:{enabled:$('motorsenabled').checked,frequency:+$('motorfreq').value,amplitude:+$('motoramp').value},gravityMode:$('gravitymode').value,time:physicsTime,zones:gravityZones,dimension:roomDimension,room:C.defaultRoom(roomGeometry)?undefined:roomGeometry});physicsTime+=elapsed;}
  for(const l of physicsLinks){const a=project(l.a.x,l.a.y,l.a.z),b=project(l.b.x,l.b.y,l.b.z);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=l.origin==='CAIN'?'#a98affcc':l.mode==='motor'?'#ff769acc':l.mode==='flexivel'?'#f5bf62aa':'#67e4f4bb';ctx.lineWidth=l.mode==='motor'?3:2;ctx.stroke();}
  if(linkStart){const p=project(linkStart.x,linkStart.y,linkStart.z);ctx.beginPath();ctx.arc(p[0],p[1],Math.max(8,linkStart.r*p[3]+4),0,Math.PI*2);ctx.strokeStyle='#ffd166';ctx.lineWidth=2;ctx.stroke();}
 }
 const a=entries.map(e=>{const draw=object(physicalView(e),t);draw.replayOrb=e.orb;
  if(!preview)pickables.push({draw,key:e.key,original:e.original,orb:e.orb});
  if(e.orb&&pulse?.agent===e.key&&performance.now()<pulse.until){
   const k=1-(pulse.until-performance.now())/1200;
   ctx.beginPath();ctx.arc(draw.p[0],draw.p[1],draw.r*(1.5+Math.max(0,k)*3),0,Math.PI*2);ctx.strokeStyle=e.original.color;ctx.globalAlpha=Math.max(0,1-k);ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1;
  }
  return draw;
 });
 captureFrame(ms,a);a.sort((a,b)=>a.p[2]-b.p[2]);for(const o of a)drawObject(o);
 if(!preview&&$('focuslatest').checked&&liveResult&&performance.now()<liveResult.until){
  const latest=new Set(liveResult.objects);
  for(const p of pickables.filter(p=>!p.orb&&latest.has(p.key))){
   ctx.beginPath();ctx.arc(p.draw.p[0],p.draw.p[1],Math.max(4,p.draw.r+3),0,Math.PI*2);ctx.strokeStyle='#7df9e899';ctx.lineWidth=1;ctx.stroke();
  }
 }
 drawRoomHandles();drawCube();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function view(v){let views={front:[0,0],back:[Math.PI,0],left:[-Math.PI/2,0],right:[Math.PI/2,0],top:[0,Math.PI/2],bottom:[0,-Math.PI/2]};[camera.yaw,camera.pitch]=views[v];setDimension(3);}
function inside(p,pts){let sign=0;for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length],v=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);if(Math.abs(v)>1e-6){if(sign&&Math.sign(v)!==sign)return false;sign=Math.sign(v);}}return true;}
for(let el of [world,cube]){el.addEventListener('pointerdown',e=>{if(e.button!==0)return;if(!replay&&el===world&&(beginRoomDrag(e)||pickLink(e)||beginGrab(e)))return;drag={el,x:e.clientX,y:e.clientY,dist:0};el.setPointerCapture(e.pointerId);});el.addEventListener('pointermove',e=>{if(el===world&&roomDrag){moveRoomDrag(e);return;}if(el===world&&grab){moveGrab(e);return;}if(!drag||drag.el!==el)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist+=Math.abs(dx)+Math.abs(dy);if(s.dimension===3){camera.yaw+=dx*.009;camera.pitch=C.clamp(camera.pitch+dy*.009,-Math.PI/2,Math.PI/2);}drag.x=e.clientX;drag.y=e.clientY;});el.addEventListener('pointerup',e=>{if(el===world&&roomDrag){endRoomDrag();return;}if(el===world&&grab){endGrab();return;}if(drag?.el===cube&&drag.dist<5){let r=cube.getBoundingClientRect(),p=[(e.clientX-r.left)*128/r.width,(e.clientY-r.top)*128/r.height],f=visibleFaces.slice().reverse().find(f=>inside(p,f.points));if(f)view(f.view);}drag=null;});el.addEventListener('pointercancel',()=>{drag=null;if(el===world){endRoomDrag();endGrab(true);}});el.addEventListener('lostpointercapture',()=>{drag=null;if(el===world){endRoomDrag();endGrab(true);}});el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001));},{passive:false});}
function zoom(k){camera.zoom=C.clamp(camera.zoom*k,.35,3.5);}function setDimension(n){explorationTargets.clear();roomDimension=n;for(const g of agents)g.state.dimension=n;markSave();$('d2').classList.toggle('active',n===2);$('d3').classList.toggle('active',n===3);cube.style.opacity=n===2?'.4':'1';}$('d2').onclick=()=>setDimension(2);$('d3').onclick=()=>setDimension(3);$('home').onclick=()=>{camera={yaw:.62,pitch:.42,zoom:1.0};};$('zoomin').onclick=()=>zoom(1.2);$('zoomout').onclick=()=>zoom(1/1.2);document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
function entry(el,txt){if(el.id==='log'){recentEvents.unshift(txt);recentEvents=recentEvents.slice(0,60);}let d=document.createElement('div');d.className='entry';d.textContent=el.id==='log'?new Date().toLocaleTimeString()+' · '+txt:txt;el.prepend(d);while(el.children.length>60)el.lastChild.remove();}
function setStatus(message,stage){reason=message;if(stage)step=stage;ui();}
function ui(){
 $('status').textContent=!ready?'INICIALIZANDO':training?'TREINAMENTO':busy?'CRIANDO…':active?'EXPLORAÇÃO LIVRE':queued?'FILA DE CRIAÇÃO':'EM PAUSA';
 $('reason').textContent=reason;$('paceval').textContent=Number($('pace').value).toFixed(1)+' s';$('observed').textContent=agents.find(g=>g.id===selected)?.name||'CAIN';$('lasttitle').textContent=s.last?.title||'Nenhuma criação ainda';$('lastdetail').textContent=s.last?`${s.last.engine} · ${s.last.recipe?'receita '+s.last.recipe+' · ':''}${s.last.source?'inspirada em '+s.last.source:'criação livre'} · ${s.last.count} objetos${s.last.removed?' · '+s.last.removed+' retirados':''}`:'Envie material ou clique MAIS para experimentar.';$('viewlast').disabled=!s.last?.preview?.length;$('step').textContent=step;$('savebadge').textContent=$('savestatus').textContent;
 $('run').textContent=active?'Ⅱ Pausar':'▶ Ativar CAIN';$('cycles').textContent=s.cycle;$('objects').textContent=s.objects.length;$('novelty').textContent=s.last?Math.round(s.last.novelty*100)+'%':'—';$('source').textContent=s.last?(s.last.source?'Usado':'Livre'):'—';$('pressure').value=s.pressure;$('pressureval').textContent=s.pressure+'%';$('impulseval').textContent=Math.round(s.impulse*100)+'%';$('hud').textContent=`${agents.length} entidade(s) · ${s.dimension}D · FILA ${queued} · ${preview?'REVISÃO DE CRIAÇÃO':s.objects.length+' objetos da entidade'}`;
 const locked=!ready||training;
 $('retryboot').hidden=!blockedSave;$('retryboot').disabled=!ready||saving||training||busy||active||chatBusy||!!queued;
 $('train').disabled=locked||busy;$('save').disabled=!ready||saving;$('fork').disabled=locked||agents.length>=6;$('fresh').disabled=$('fork').disabled;$('agent').disabled=training;$('run').disabled=locked;$('more').disabled=locked||queued>=100;$('like').disabled=locked||!s.last;$('dislike').disabled=$('like').disabled;$('reset').disabled=locked;$('restore').disabled=locked||saving;$('restorefile').disabled=locked;$('files').disabled=locked;$('stimulus').disabled=locked;$('sendstim').disabled=locked;$('chattext').disabled=!ready;$('sendchat').disabled=!ready||chatBusy;$('pressure').disabled=training;$('impulse').disabled=training;
 if($('decisionpanel').open)renderDecision();
 $('run').title=locked?(training?'Pare o treino para retomar a criação.':'Carregando memória. Parar libera a sessão.'):'Inicia ou pausa a criação espontânea';$('fork').title=agents.length>=6?'Limite de seis entidades':$('run').title;
 $('lineage').textContent=`${agents.find(g=>g.id===selected)?.name||'CAIN'} · ${agents.find(g=>g.id===selected)?.parent?'descendente de '+agents.find(g=>g.id===selected).parent:'origem independente'} · ${s.cycle} ciclos vivos`;
 try{drawGraph();}catch(e){$('graphstats').textContent='Não foi possível desenhar o grafo: '+e.message;}
}
function showInputs(){let box=$('inputs');box.replaceChildren();for(let v of s.inputs){let row=document.createElement('div');row.className='inputcard';if(v.image){let im=document.createElement('img');im.src='data:image/jpeg;base64,'+v.image;im.alt='Prévia de '+v.name;row.append(im);}let info=document.createElement('div'),name=document.createElement('b'),detail=document.createElement('small');name.textContent=v.name;detail.textContent=v.kind+' · '+(v.image?'miniatura e cores extraídas':v.text?'texto recebido':'metadados e assinatura');info.append(name,detail);if(v.image){const button=document.createElement('button');button.textContent='Analisar conceitos (Ollama)';button.onclick=()=>analyzeVision(v);info.append(button);}row.append(info);box.append(row);}renderReceipts();}
let visionBusy=false;
async function analyzeVision(input){
 if(!ready||training||visionBusy||busy||chatBusy)return;
 const model=$('model').value;if(!model){$('visionstatus').textContent='Selecione um modelo multimodal local no Ollama.';return;}
 if(!$('vision').checked){$('visionstatus').textContent='Ative a opção de visão antes de analisar a imagem.';return;}
 const target=s,token=epoch;visionBusy=true;$('visionstatus').textContent='Analisando miniatura no modelo local…';
 try{
  const response=await fetch('/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},signal:timeoutSignal(45000),body:JSON.stringify({model,image:input.image})}),data=await response.json();
  if(!response.ok||!Array.isArray(data.concepts))throw Error(data.error||'Resposta visual inválida');
  if(token!==epoch||!agents.some(a=>a.state===target))return;
  const n=B.observeVisual(target,input,data.concepts,'modelo',model);
  $('visionstatus').textContent='Hipóteses de '+model+': '+(data.concepts.join(', ')||'nenhuma')+' · '+n+' novas associações';markSave();ui();
 }catch(e){$('visionstatus').textContent='Visão indisponível: '+e.message+' · características de pixels preservadas.';}
 finally{visionBusy=false;}
}
$('indexvisual').onclick=()=>{if(!ready||training||busy)return;let n=0;for(const input of s.inputs)n+=B.observeVisual(s,input,C.visualFeatures(input));$('visionstatus').textContent=n+' novas associações de características medidas';markSave();ui();};
function renderReceipts(){let box=$('receipts');box.replaceChildren();for(let r of receipts.slice(-30).reverse()){let row=document.createElement('div');row.className='entry receipt-row';let title=document.createElement('b'),detail=document.createElement('div');title.textContent=r.name+' · '+r.status;detail.textContent=r.detail;let v=s.inputs.find(x=>x.receiptId===r.id);if(v?.image){let im=document.createElement('img');im.className='receipt-thumb';im.src='data:image/jpeg;base64,'+v.image;im.alt='Prévia recebida';row.append(im);}row.append(title,detail);if(r.history?.length){let hist=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Histórico da entrada';hist.append(summary);for(const event of r.history){let e=document.createElement('div');e.textContent=event.status+' · '+event.detail;hist.append(e);}row.append(hist);}if(r.result){let g=agents.find(a=>a.id===r.result.agent),item=g?.state.archive.find(a=>a.cycle===r.result.cycle&&a.preview?.length);if(item){let btn=document.createElement('button');btn.textContent='Ver resultado desta entrada';btn.onclick=()=>{select(g.id);reviewItem(item);};row.append(btn);}}box.append(row);}if(!box.children.length)box.textContent='Nenhum material enviado nesta sessão.';}
function updateReceipt(id,status,detail){let r=receipts.find(x=>x.id===id);if(!r)return;r.status=status;r.detail=detail;r.updatedAt=new Date().toISOString();r.history=[...(r.history||[]),{status,detail,at:r.updatedAt}].slice(-12);renderReceipts();$('receipt').textContent=r.name+' · '+status+' — '+detail;markSave();}
function flashInput(a){transferQueue.push(a);advanceTransfer();}
function advanceTransfer(){if(flashing||!transferQueue.length)return;flashing=true;const a=transferQueue.shift(),box=$('transfer'),im=$('transferimg');box.hidden=false;im.hidden=!a.image;if(a.image)im.src='data:image/jpeg;base64,'+a.image;else im.removeAttribute('src');$('transfertext').textContent='Entrando na sala: '+a.name;box.classList.remove('fly');void box.offsetWidth;box.style.setProperty('--dx',Math.max(0,w/2-105)+'px');box.style.setProperty('--dy',Math.max(0,h/2-95)+'px');box.classList.add('fly');lastTransfer=performance.now();transferTimer=setTimeout(()=>{box.hidden=true;box.classList.remove('fly');flashing=false;advanceTransfer();},950);}
function offer(a){if(!ready||training){$('receipt').textContent='Envio não recebido: '+(!ready?'carregando memória':'treino em execução; pare e tente novamente');return false;}a.receivedAt=new Date().toISOString();a.receiptId=++receiptSerial;for(const g of agents)B.offer(g.state,a);receipts.push({id:a.receiptId,name:a.name,status:'RECEBIDO',detail:a.image?'Imagem lida; miniatura, paleta e matriz espacial 6×6 extraídas.':a.text?'Texto lido.':'Somente metadados e assinatura.'});receipts=receipts.slice(-120);showInputs();flashInput(a);entry($('log'),'Entrada recebida: '+a.name+' · '+a.kind);$('worldresult').textContent='Estímulo entrou: '+a.name+' — CAIN pode usar ou ignorar.';if($('review').checked&&queueTargets.length<100){queueTargets.push({id:selected,command:'entrada',input:a});queued=queueTargets.length;updateReceipt(a.receiptId,'NA FILA','Aguardando decisão de '+agents.find(g=>g.id===selected).name);setStatus('Estímulo aguardando uma decisão criativa.','02 · Estímulo recebido');}else{updateReceipt(a.receiptId,'NA MEMÓRIA','Sem experimento imediato; poderá ser usado em outro ciclo.');setStatus('Estímulo salvo na memória; poderá ser usado em qualquer ciclo.','02 · Estímulo recebido');}if(active)next=Math.max(next,lastTransfer+1050);markSave();return true;}
function reviewItem(a){if(replay)leaveReplay();preview={objects:a.preview,title:a.title,cycle:a.cycle,item:a};$('returnlive').hidden=false;$('worldresult').textContent='Revisão: '+a.title+' — sala atual preservada.';ui();}
$('viewlast').onclick=()=>{if(s.last?.preview?.length)reviewItem(s.last);};
$('pace').oninput=()=>{markSave();ui();};$('focuslatest').onchange=markSave;
function showGallery(){let box=$('gallery');box.replaceChildren();for(let a of s.archive.slice(-30).reverse()){let btn=document.createElement('button');btn.className='galleryitem';btn.textContent=`#${a.cycle} · ${a.title} · ${a.source?'usou '+a.source:'livre'}${a.removed?' · '+a.removed+' retirados':''}`;btn.disabled=!a.preview?.length;btn.title=btn.disabled?'Versão anterior não guardava os objetos da criação':'Rever esta criação';btn.onclick=()=>reviewItem(a);box.append(btn);}if(!box.children.length)box.textContent='As criações aparecerão aqui.';}
function returnLive(){preview=null;$('returnlive').hidden=true;$('worldresult').textContent='Sala atual · '+(s.last?.title||'aguardando criação');ui();}$('returnlive').onclick=returnLive;
async function imageData(file){let bmp=await createImageBitmap(file),can=document.createElement('canvas'),scale=Math.min(1,320/Math.max(bmp.width,bmp.height));can.width=Math.max(1,Math.round(bmp.width*scale));can.height=Math.max(1,Math.round(bmp.height*scale));let g=can.getContext('2d');g.drawImage(bmp,0,0,can.width,can.height);bmp.close();let p=g.getImageData(0,0,can.width,can.height).data,palette=[];for(let i=0;i<6;i++){let n=Math.min(p.length-4,Math.floor((i+.5)*p.length/24)*4);palette.push('#'+[p[n],p[n+1],p[n+2]].map(x=>x.toString(16).padStart(2,'0')).join(''));}const sample=document.createElement('canvas');sample.width=sample.height=6;let sg=sample.getContext('2d');sg.drawImage(can,0,0,6,6);const data=sg.getImageData(0,0,6,6).data,cells=[];for(let i=0;i<data.length;i+=4)cells.push('#'+[data[i],data[i+1],data[i+2]].map(x=>x.toString(16).padStart(2,'0')).join(''));let image=can.toDataURL('image/jpeg',.72).split(',')[1];if(image.length>80000)image=can.toDataURL('image/jpeg',.4).split(',')[1];return {palette,cells,image,width:can.width,height:can.height};}
async function importFiles(files){if(!ready||training){$('receipt').textContent='Envio indisponível durante inicialização ou treino.';return;}let myEpoch=epoch;for(let f of Array.from(files).slice(0,20)){try{$('receipt').textContent='Lendo '+f.name+'…';if(f.size>32*1024*1024){$('receipt').textContent='Recusado: '+f.name+' excede 32 MB.';entry($('log'),$('receipt').textContent);continue;}let bytes=await f.arrayBuffer(),hash=await fingerprintBytes(bytes),a={name:f.name.slice(0,160),kind:f.type||'binário',fingerprint:hash,size:f.size};if(f.type.startsWith('image/')||/\.(jfif|jpe?g|png|webp|bmp|gif)$/i.test(f.name)){try{Object.assign(a,await imageData(f));a.kind=f.type||'image/decoded';}catch{a.kind+=' (somente metadados: imagem não decodificada)';}}else if(f.type.startsWith('text/')||/\.(txt|md|json|csv|js|py|html|xml|sql|log)$/i.test(f.name)){a.text=new TextDecoder().decode(bytes.slice(0,12000));}if(myEpoch!==epoch){$('receipt').textContent='Leitura cancelada; envie novamente.';return;}offer(a);}catch(e){$('receipt').textContent='Falha na leitura: '+f.name+' · '+e.message;entry($('log'),$('receipt').textContent);}}}
$('files').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';importFiles(files);};const drop=$('drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging');};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');importFiles(Array.from(e.dataTransfer.files));};$('textform').onsubmit=e=>{e.preventDefault();let v=$('stimulus').value.trim();if(v&&offer({name:v.slice(0,80),kind:'texto',text:v,fingerprint:String(C.hash(v))}))$('stimulus').value='';};
function chatRender(){let box=$('chatlog');box.replaceChildren();for(let m of chatHistory.slice(-40)){let row=document.createElement('div');row.className='entry '+m.role;row.textContent=m.name+': '+m.text;box.append(row);}box.scrollTop=box.scrollHeight;}
function localChat(text,agent){let q=text.toLowerCase(),st=agent.state;if(/^(oi|olá|ola|hello|opa|e aí|bom dia|boa noite|boa tarde)[!?. ]*$/.test(q))return 'OI! Eu sou '+agent.name+'! Jogue uma ideia aqui e veja o que eu invento. Posso usar ou ignorar!';if(/(parou|paus|trav|bloque)/.test(q))return 'Estado do laboratório: '+$('status').textContent+'. '+reason;if(/(criou|criação|fazendo|resultado)/.test(q))return st.last?'Minha última criação foi '+st.last.title+(st.last.source?', inspirada em '+st.last.source: ', criada livremente')+'.':'Ainda não tenho uma criação registrada.';return 'Recebi sua mensagem! Meu diálogo procedural é limitado. Posso experimentar essa ideia na sala se você enviá-la em Enviar ideia, ou conversar livremente com um modelo Ollama.';}
$('chatform').onsubmit=async e=>{e.preventDefault();let text=$('chattext').value.trim();if(!ready||chatBusy||!text)return;let agent=agents.find(g=>g.id===selected),token=epoch,chatToken=++chatSerial,model=$('model').value;chatHistory.push({role:'user',name:'Você → '+agent.name,text});chatHistory=chatHistory.slice(-40);$('chattext').value='';chatRender();chatBusy=true;$('chatstatus').textContent='CAIN recebeu a mensagem…';ui();let answer,engine='resposta procedural';try{if(model){chatAbort=new AbortController();const ownAbort=chatAbort;let timer=setTimeout(()=>ownAbort.abort(),45000);try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:chatAbort.signal,body:JSON.stringify({model,text,agent:agent.name,context:{last:agent.state.last?.title,cycle:agent.state.cycle,inputs:agent.state.inputs.slice(0,5).map(x=>x.name)},history:chatHistory.slice(-8)})});let j=await r.json();if(!r.ok||typeof j.reply!=='string')throw Error(j.error||'Modelo não respondeu');answer=j.reply;engine='Ollama';}finally{clearTimeout(timer);}}}catch(e){engine='resposta procedural · Ollama indisponível: '+e.message;}finally{if(token===epoch&&chatToken===chatSerial){answer=answer||localChat(text,agent);chatHistory.push({role:'cain',name:agent.name,text:answer});chatHistory=chatHistory.slice(-40);chatRender();$('chatstatus').textContent=engine;markSave();}if(chatToken===chatSerial){chatBusy=false;chatAbort=null;ui();}}};
async function models(){try{if(window.CAIN_WAIT_FOR_BRIDGE)await window.CAIN_WAIT_FOR_BRIDGE();let r=await fetch('/api/models',{signal:timeoutSignal(6000)}),j=await r.json(),old=$('model').value;$('model').replaceChildren(new Option('Procedural / sem modelo',''));for(let m of j.models||[])$('model').add(new Option(m,m));if([...$('model').options].some(o=>o.value===old))$('model').value=old;$('modelnote').textContent=j.error||`${j.models.length} modelo(s) local(is) encontrado(s).`;}catch{$('modelnote').textContent='Servidor local indisponível. Motor procedural disponível.';}}$('refresh').onclick=models;models();
async function create(command,target=selected,input=null){if(replay)return;if(busy||training||!ready)return;const agent=agents.find(g=>g.id===target);if(!agent)return;const st=agent.state;busy=true;let token=epoch,model=$('model').value,engine='procedural',result=null,notice='',d;try{
 d=B.decide(st,Math.random,command);const observation=senseRoom(),learnSpatial=$('learnspace').checked,experimentTools=$('toollearn').checked,experimentCombinations=$('toolcombine').checked,experimentSequences=$('toolsequence').checked,sequenceObjective=$('sequenceobjective').value;let sourceDecision={rule:'seleção inicial',roll:d.policy.sourceRoll,probability:.67};if(input){d.offered=input;let roll=Math.random();d.source=roll<.77?input:null;sourceDecision={rule:'entrada explícita',roll,probability:.77};d.features=B.features(st,d);}else{const peers=agents.filter(g=>g.id!==agent.id&&g.state.last&&g.state.objects.length);let roll=peers.length?Math.random():null;if(peers.length&&roll<.23){sourceDecision={rule:'inspiração em outra entidade',roll,probability:.23};let peer=peers[Math.floor(Math.random()*peers.length)];d.source={name:peer.name+' · '+peer.state.last.title,kind:'criação de outra entidade',fingerprint:'peer-'+peer.id+'-'+peer.state.cycle,palette:[...new Set(peer.state.objects.slice(-12).map(o=>o.color))].slice(0,6)};}}
 if(input)updateReceipt(input.receiptId,'PROCESSANDO',d.source?'Explorando material.':'Escolheu criar sem este material.');let keepBefore=$('keep').checked;if(keepBefore)d.action='add';const actionAfterPolicy=d.action;d.features=B.features(st,d);let memoryRecall=null;
 if($('autorecall').checked&&d.source&&d.policy.modePolicy==='contextual'){try{const j=await archiveRequest({action:'recall',timeline:archiveTimeline,agent:agent.id,source:B.sourceId(d.source)},3500);if(token!==epoch)return;memoryRecall=B.recallDecision(st,d,j);$('recallstatus').textContent=memoryRecall?'Memória: '+Object.keys(memoryRecall.recalled).length+' associações históricas ausentes da RAM · '+(memoryRecall.changed?'estratégia alterada':'estratégia mantida'):'Nenhuma associação compatível';}catch(e){if(token!==epoch)return;memoryRecall={error:e.message,applied:false};$('recallstatus').textContent='Consulta indisponível; criação normal preservada.';}}
 setStatus(agent.name+(d.source?' está experimentando '+d.source.name:' decidiu criar livremente')+'.','03 · Decisão e criação');if(!preview)$('worldresult').textContent=reason;
 if(model){try{let src=d.source?{...d.source}:null;if(src&&!$('vision').checked)delete src.image;abort=new AbortController();const ownAbort=abort;let timer=setTimeout(()=>ownAbort.abort(),45000);try{let r=await fetch('/api/create',{method:'POST',headers:{'Content-Type':'application/json'},signal:abort.signal,body:JSON.stringify({model,context:{command,pressure:st.pressure,impulse:st.impulse,dimension:roomDimension,observation,source:src,world:agents.flatMap(g=>g.state.objects).slice(-45),recent:st.archive.slice(-8).map(x=>({title:x.title,mode:x.mode,source:x.source})),feedback:st.preferences,mayIgnoreInput:true}})}),j=await r.json();if(!r.ok)throw Error(j.error||'Modelo indisponível');result=C.validate(j.result);engine='Ollama: '+model;}finally{clearTimeout(timer);}}catch(e){notice='Modelo falhou; fallback procedural: '+e.message;}}
 if(token!==epoch)return;let placement=null,geometryExperiment=null;if(!result){result=C.procedural(st,d);if(($('reuseworld').checked||$('curiosityworld').checked)&&!input&&!d.source){const trial=$('curiosityworld').checked?C.curiousWorld(st,d,result,B.curiosityStats(st).records):C.reuseWorld(st,d),{result:candidate,...audit}=trial;d.reuse=audit;if(candidate)result=candidate;}if(!d.reuse?.adopted&&$('geoevolve').checked){const decision=B.chooseGenome(st,Math.random),experiment=B.compareGenome(st,d,decision,result);B.learnGenome(st,decision,experiment.trial);const adopted=experiment.trial.better;if(adopted)result=experiment.result;geometryExperiment={decision,trial:experiment.trial,adopted,validated:B.genomeStats(st).find(x=>C.genomeId(x.genome)===decision.id)||null};}if(learnSpatial&&!$('regionalbuild').checked){placement=B.chooseLayout(st,observation,Math.random);result=C.layoutCreation(result,placement.action,roomDimension);}}if(!d.source)result.usedInput=false;const motorAction=result.action,keepAtCommit=$('keep').checked;if(keepAtCommit)result.action='add';const worldOtherCount=agents.filter(g=>g.id!==agent.id).reduce((n,g)=>n+g.state.objects.length,0);d.auditLive={agentId:agent.id,at:new Date().toISOString(),sourceDecision,keepBefore,keepAtCommit,actionAfterPolicy,motorAction,worldBefore:worldOtherCount+st.objects.length,worldOtherCount};st.objectCapacity=C.roomCapacity(roomGeometry,roomDimension);if($('regionalbuild').checked&&engine==='procedural')d.regionPlacement=$('contextregion').checked?B.chooseContextRegion(st,roomGeometry,roomDimension,result,Math.random):B.chooseRegion(st,roomGeometry,roomDimension,Math.random);let item=B.commit(st,result,d,engine);item.audit.observation=observation;item.audit.memoryRecall=memoryRecall;item.audit.placement=placement;item.audit.geometryExperiment=geometryExperiment;if(d.regionPlacement)item.audit.layoutOrigin='região escolhida por política espacial: '+d.regionPlacement.id+' · aplicada: '+item.audit.regionPlacement?.applied;if(d.regionPlacement||!standardLab(observation))item.audit.physicsExperimentSkipped='Ambiente não padrão; evitar aprendizado físico incompatível';
 if($('transferlearn').checked&&roomDimension===3&&engine==='procedural'&&item.preview?.length>1){
  try{const decision=B.chooseTransfer(st,item.preview,observation.materialMode,Math.random);if(decision){const trial=C.compareFunction(item.preview,decision.kind,observation.materialMode,(d.seed^0x4d3c2b1a)>>>0);if(trial.skipped)item.audit.toolTransfer={decision,trial,applied:false};else if(B.learnTransfer(st,item,decision,trial,observation.materialMode))entry($('log'),agent.name+' · reteste de ferramenta '+decision.kind+' / '+decision.goal+' · '+(item.audit.toolTransfer.won?'favorável':'insuficiente'));}}catch(e){item.audit.toolTransfer={error:e.message,applied:false};}
 }
 if($('functionlearn').checked&&!item.audit.toolTransfer?.status&&roomDimension===3&&engine==='procedural'&&item.preview?.length>1){
  try{const decision=B.chooseFunction(st,item.preview,observation.materialMode,Math.random),trial=C.compareFunction(item.preview,decision.kind,observation.materialMode,d.seed);if(trial.skipped)item.audit.functionalExperiment={trial,applied:false};else if(B.learnFunction(st,item,decision,trial))entry($('log'),agent.name+' · função '+decision.goal+' · '+decision.kind+' · Δ '+item.audit.functionalExperiment.gain.toFixed(3)+' · bancada isolada');}catch(e){item.audit.functionalExperiment={trial:{skipped:true,reason:'Erro recuperável: '+e.message},applied:false};}
 }
 if(!d.regionPlacement&&standardLab(observation)&&$('motorlearn').checked&&engine==='procedural'&&item.preview?.length>1){
  const decision=B.chooseMotorGenome(st,observation,Math.random),trial=C.compareMotorGenome(item.preview,decision.genome,observation);
  B.learnMotorGenome(st,decision,trial,d.seed>>>0);
  const validated=B.motorStats(st,observation).find(x=>C.motorGenomeId(x.genome)===decision.id)||null;
  item.audit.motorExperiment={decision,trial,validated,applied:false,scope:'cópia isolada; sem aplicação no universo'};
  entry($('log'),agent.name+' · mecanismo '+decision.id+' · Δ '+trial.improvement.toFixed(3)+' · ensaio isolado');
 }else if(!d.regionPlacement&&standardLab(observation)&&$('structurelearn').checked&&engine==='procedural'&&item.preview?.length>1){
  const decision=B.chooseStructure(st,observation,Math.random),trial=C.compareStructure(item.preview,decision.kind,observation,d.seed);
  B.learnStructure(st,decision,trial);
  const validated=B.structureStats(st,observation).find(x=>x.kind===decision.kind);
  let applied=false,reason='ensaio isolado';
  if($('structureapply').checked&&trial.better&&validated?.promoted&&samePhysics(observation,senseRoom())&&!physicsLinks.length&&!preview&&trial.plan.length<=C.MAX_LINKS){
   const bodies=item.preview.map(o=>C.physicalBody(o,observation.materialMode));
   const links=C.instantiateStructure(bodies,trial.plan);
   for(let i=0;i<bodies.length;i++)physicsBodies.set(item.preview[i],bodies[i]);
   for(const l of links){l.origin='CAIN';l.agentId=agent.id;l.cycle=item.cycle;}physicsLinks.push(...links);applied=true;reason='aplicação autorizada na cópia visual';
  }
  item.audit.structureExperiment={decision,trial,validated,applied,reason};
  entry($('log'),agent.name+' · estrutura '+decision.kind+' · Δ '+trial.improvement.toFixed(3)+' · '+reason);
 }
 if(!d.regionPlacement&&standardLab(observation)&&experimentTools&&$('toollearn').checked&&item.preview?.length&&engine==='procedural'){
 if(experimentSequences&&$('toolsequence').checked){
 const decision=B.chooseSequence(st,observation,sequenceObjective,Math.random),trial=C.compareSequence(item.preview,decision.plan,observation,decision.objective);
 B.learnSequence(st,decision,trial);
 const validated=B.sequenceStats(st,observation,decision.objective).find(x=>C.sequenceId(x.plan)===decision.id)||null;
 item.audit.toolExperiment={decision,trial,validated,applied:false,scope:'sequência isolada; comparação com referência, componentes e execução simultânea'};
 entry($('log'),agent.name+' · sequência '+decision.id+' · Δ '+trial.improvement.toFixed(3)+' · somente ensaio');
 }else if(experimentCombinations&&$('toolcombine').checked){
 const decision=B.chooseCombination(st,observation,Math.random),trial=C.compareCombination(item.preview,decision.parts,observation);
 B.learnCombination(st,decision,trial);
 const validated=B.combinationStats(st,observation).find(x=>x.id===decision.id);
 const apply=$('toolapply').checked&&trial.better&&validated?.promoted===true&&samePhysics(observation,senseRoom())&&!physicsLinks.length;
 if(apply){for(const o of item.preview){const b=C.physicalBody(o,$('materialmode').value);C.compositeImpulse(b,decision.parts);physicsBodies.set(o,b);}}
 item.audit.toolExperiment={decision,trial,validated,applied:apply,scope:'combinação declarativa; comparação com referência e componentes individuais; aplicação apenas autorizada e validada'};
 entry($('log'),agent.name+' · composição '+decision.id+' · ganho sobre componentes '+trial.improvement.toFixed(3)+(apply?' · aplicada':' · ensaio isolado'));
 }else{
 const decision=B.chooseTool(st,observation,Math.random),trial=C.compareTool(item.preview,decision.action,observation);
 B.learnTool(st,decision,trial.reward);
 const apply=$('toolapply').checked&&decision.action!=='observar'&&trial.reward>0&&samePhysics(observation,senseRoom())&&!physicsLinks.length;
 if(apply){for(const o of item.preview){const b=C.physicalBody(o,$('materialmode').value);C.toolImpulse(b,decision.action);physicsBodies.set(o,b);}}
 item.audit.toolExperiment={decision,trial,applied:apply,scope:'cópia isolada; aplicação visual apenas se autorizada e melhor que referência'};
 entry($('log'),agent.name+' · ensaio '+decision.action+' · Δ forma '+trial.reward.toFixed(3)+(apply?' · aplicado à cópia visual':' · somente simulação'));
 }}if(d.reuse?.adopted)item.audit.layoutOrigin=d.reuse.version===2?'hipótese parametrizada de objetos existentes, avaliada em cópias isoladas':'recombinação de objetos existentes em cópias isoladas';if(geometryExperiment?.adopted)item.audit.layoutOrigin='composição experimental de duas receitas programadas, selecionada por métrica geométrica';if(placement)item.audit.layoutOrigin+=' + ação espacial ('+placement.action+'); não altera objetos anteriores';let message=`${agent.name} #${item.cycle} · ${item.title} · ${item.source?'usou '+item.source:input?'ignorou '+input.name:'criação livre'} · +${item.count} objetos${item.removed?' · −'+item.removed+' ('+(item.action==='replace'?'substituição criativa':'limite da sala')+')':''}`;entry($('log'),message+' · '+engine+(notice?' · '+notice:''));if(!preview)$('worldresult').textContent=message;pulse={agent:agent.id,until:performance.now()+1200};liveResult={objects:item.preview,until:performance.now()+Math.max(1800,+$('pace').value*1000)};if(input){let receipt=receipts.find(r=>r.id===input.receiptId);if(receipt)receipt.result={agent:agent.id,cycle:item.cycle};updateReceipt(input.receiptId,item.source?'UTILIZADO':'IGNORADO',item.title+' · '+engine);}else if(item.source&&d.source?.receiptId){let receipt=receipts.find(r=>r.id===d.source.receiptId);if(receipt)receipt.result={agent:agent.id,cycle:item.cycle};updateReceipt(d.source.receiptId,'UTILIZADO',item.title+' · '+engine);}step='04 · Resultado disponível';reason=notice|| (active?'Exploração livre: próxima criação automática.':'Criação concluída; sala em pausa. MAIS continua disponível.');markSave();if(agent.id===selected)showGallery();
 }catch(e){if(token===epoch){active=false;if(input)updateReceipt(input.receiptId,'FALHA',e.message);entry($('log'),'Falha na criação: '+e.message);reason='Erro recuperável: '+e.message+' — use MAIS ou Ativar para tentar novamente.';step='Falha recuperável';}}finally{if(token===epoch){busy=false;abort=null;manualNext=performance.now()+Math.min(1000,+$('pace').value*500);next=performance.now()+Math.max(+$('pace').value*1000,850,5200*(1-st.impulse)+1100);ui();}}}
let queueTargets=[],manualNext=0;setInterval(()=>{if(!ready||busy||training||chatBusy||flashing||performance.now()-lastTransfer<1000)return;if(queueTargets.length&&performance.now()>=manualNext){let task=queueTargets.shift();queued=queueTargets.length;create(task.command,task.id,task.input);}else if(!queueTargets.length&&active&&performance.now()>=next){let a=agents[turn++%agents.length];create('auto',a.id);}},100);
let bootGeneration=0;
function stop(){active=false;queued=0;queueTargets=[];manualNext=0;for(const r of receipts)if(['NA FILA','PROCESSANDO'].includes(r.status)){r.status='NA MEMÓRIA';r.detail='Experimento interrompido; material preservado.';}renderReceipts();markSave();epoch++;chatSerial++;if(transferTimer)clearTimeout(transferTimer);transferQueue=[];flashing=false;$('transfer').hidden=true;abort?.abort();abort=null;busy=false;chatAbort?.abort();chatAbort=null;chatBusy=false;if(worker||training){worker?.terminate();worker=null;training=false;$('trainstatus').textContent='Treino interrompido; último checkpoint de aprendizagem preservado.';}if(!ready){bootGeneration++;ready=true;blockedSave=true;agentsUI();$('savestatus').textContent='Memória não carregada; salvamento bloqueado até restaurar ou confirmar Salvar agora.';}reason='Pausado pelo observador. Ativar, MAIS e envio estão disponíveis.';step='Pausa manual';ui();}
$('stop').onclick=stop;$('run').onclick=()=>{if(replay)leaveReplay();if(active){stop();return;}active=true;next=0;setStatus('Exploração livre iniciada: CAIN vai criar espontaneamente.','03 · Exploração livre');};$('more').onclick=()=>{if(replay)leaveReplay();if(!ready||training||queueTargets.length>=100)return;C.demand(s);queueTargets.push({id:selected,command:'mais'});queued=queueTargets.length;setStatus('MAIS recebido: '+queued+' pedido(s) na fila.','03 · Pressão criativa');markSave();};
$('like').onclick=()=>{if(B.feedback(s,1)){entry($('log'),'Avaliação positiva registrada.');markSave();ui();}};$('dislike').onclick=()=>{if(B.feedback(s,-1)){entry($('log'),'Avaliação negativa registrada.');markSave();ui();}};$('pressure').oninput=e=>{s.pressure=+e.target.value;markSave();ui();};$('impulse').oninput=e=>{s.impulse=+e.target.value/100;markSave();ui();};
function select(id){if(replay)leaveReplay();graphPage=0;selected=id;s=agents.find(g=>g.id===id).state;$('agent').value=String(id);$('impulse').value=Math.round(s.impulse*100);$('graphdetail').textContent='Clique em um nó para ver relações e pesos.';$('lineage').textContent=`${agents.find(g=>g.id===id).name} · ${agents.find(g=>g.id===id).parent?'descendente de '+agents.find(g=>g.id===id).parent:'origem independente'} · ${s.cycle} ciclos vivos`;showInputs();preview=null;$('returnlive').hidden=true;showGallery();ui();}
function agentsUI(){$('agent').replaceChildren(...agents.map(g=>new Option(g.name,g.id)));select(selected);}
$('agent').onchange=e=>{select(+e.target.value);markSave();};
function spawn(inherit){if(agents.length>=6||training||!ready)return;const parent=agents.find(g=>g.id===selected);let id=++serial,st=inherit?B.fork(s):C.state();st.cycle=0;st.dimension=roomDimension;st.pressure=0;st.objects=[];if(!inherit)for(let a of [...s.inputs].reverse())B.offer(st,a);agents.push({id,name:'CAIN '+String(id).padStart(2,'0'),color:colors.find(c=>!agents.some(g=>g.color===c))||colors[0],parent:inherit?parent.name:null,state:st});selected=id;agentsUI();entry($('log'),`${agents.at(-1).name} entrou na mesma sala.`);markSave();}
$('fork').onclick=()=>spawn(true);$('fresh').onclick=()=>spawn(false);
const graph=$('graph'),gg=graph.getContext('2d'),gcolors={input:'#50bfff',strategy:'#f8d34e',creation:'#ff5268',shape:'#ae7aff',feedback:'#53e6a4',recipe:'#fbad72',concept:'#78e6c1',object:'#65e6a6',hypothesis:'#e7a7ff'};
let graphPage=0;
function drawGraph(){
 const b=B.brain(s),archived=$('grapharchive').checked,all=Object.values(archived?{...b.coldNodes,...b.nodes}:b.nodes),es=Object.values(archived?{...b.coldEdges,...b.edges}:b.edges),type=$('graphfilter').value,query=$('graphsearch').value.trim().toLowerCase(),size=+ $('graphlimit').value||150;
 const filtered=all.filter(n=>(type==='all'||type===n.type)&&(!query||String(n.label).toLowerCase().includes(query)||n.id.toLowerCase().includes(query))).sort((a,b)=>b.t-a.t||a.id.localeCompare(b.id));
 const pages=Math.max(1,Math.ceil(filtered.length/size));graphPage=C.clamp(graphPage,0,pages-1);
 const nodes=filtered.slice(graphPage*size,(graphPage+1)*size),positions=Object.create(null);graphHits=[];gg.clearRect(0,0,310,240);
 nodes.forEach((n,i)=>{const angle=i*2.399963,r=104*Math.sqrt((i+.5)/Math.max(1,nodes.length));positions[n.id]=[155+Math.cos(angle)*r*1.35,120+Math.sin(angle)*r];});
 for(const e of es){if(!positions[e.a]||!positions[e.b])continue;gg.beginPath();gg.moveTo(...positions[e.a]);gg.lineTo(...positions[e.b]);gg.strokeStyle=e.weight<0?'#9c344a':'#42536b';gg.globalAlpha=.45;gg.stroke();}
 gg.globalAlpha=1;for(const n of nodes){const [x,y]=positions[n.id];graphHits.push({x,y,n});gg.beginPath();gg.arc(x,y,n.type==='strategy'?4:nodes.length>150?2:3,0,Math.PI*2);gg.fillStyle=gcolors[n.type]||'#fff';gg.fill();if(nodes.length<=50&&(n.type==='strategy'||n.type==='recipe')){gg.font='9px system-ui';gg.fillText(n.label,x+5,y);}}
 $('graphstats').textContent=Object.keys(b.nodes).length+'/'+B.maxNodes+' nós ativos · '+Object.keys(b.coldNodes||{}).length+' arquivados · '+Object.keys(b.edges).length+'/'+B.maxEdges+' relações ativas · '+Object.keys(b.coldEdges||{}).length+' arquivadas · '+b.feedback+' avaliações · '+b.simulated+' ciclos simulados · descartes desde esta versão: '+(b.prunedNodes||0)+' nós / '+(b.prunedEdges||0)+' relações';
 $('graphpage').textContent='Página '+(graphPage+1)+'/'+pages+' · '+nodes.length+' de '+filtered.length+' nós filtrados · '+b.updates+' ajustes';
 $('graphprev').disabled=graphPage===0;$('graphnext').disabled=graphPage+1>=pages;
}
for(const id of ['graphfilter','graphlimit','graphsearch','grapharchive'])$(id).oninput=()=>{graphPage=0;drawGraph();};
$('graphprev').onclick=()=>{graphPage--;drawGraph();};$('graphnext').onclick=()=>{graphPage++;drawGraph();};
graph.onclick=e=>{let r=graph.getBoundingClientRect(),x=(e.clientX-r.left)*310/r.width,y=(e.clientY-r.top)*240/r.height;let a=graphHits.map(a=>({...a,d:Math.hypot(a.x-x,a.y-y)})).sort((a,b)=>a.d-b.d)[0];if(!a||a.d>14)return;let b=B.brain(s),links=Object.values({...b.coldEdges,...b.edges}).filter(v=>v.a===a.n.id||v.b===a.n.id);$('graphdetail').textContent=a.n.label+' · '+a.n.type+' · '+a.n.visits+' visitas · '+links.slice(0,5).map(v=>v.type+' '+((b.nodes[v.a===a.n.id?v.b:v.a]||b.coldNodes?.[v.a===a.n.id?v.b:v.a])?.label||'?')+' ('+v.weight.toFixed(1)+')').join(' / ');};
$('train').onclick=()=>{if(!ready||training||busy)return;stop();let token=++epoch,target=s,cycles=+$('batch').value,prior=target.brain?.last||null;training=true;setStatus('Treinamento acelerado: criação pausada. Parar desbloqueia os controles.','Treino · 0 / '+cycles);$('trainstatus').textContent=`Treinando 0 / ${cycles}…`;let timer;const finish=()=>{clearTimeout(timer);worker?.terminate();worker=null;training=false;reason='Treino encerrado; controles liberados.';step='Treino concluído';ui();};const watchdog=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(token===epoch&&training){$('trainstatus').textContent='Treino sem resposta; último checkpoint preservado.';finish();}},45000);};try{worker=new Worker(window.CAIN_WORKER_URL||'train.js?v=042');watchdog();worker.onmessage=({data:d})=>{if(token!==epoch)return;watchdog();if(d.checkpoint){target.brain=d.checkpoint;target.brain.last=prior;markSave();}if(d.progress){$('trainstatus').textContent=`Treinando ${d.progress} / ${cycles}…`;step='Treino · '+d.progress+' / '+cycles;ui();return;}if(d.error){$('trainstatus').textContent=d.error;finish();return;}if(d.done){target.brain=d.brain;target.brain.last=prior;$('trainstatus').textContent=`${cycles} ciclos em ${(d.ms/1000).toFixed(2)} s · novidade estrutural média ${(d.mean*100).toFixed(1)}% · sala preservada.`;finish();markSave();}};worker.onerror=e=>{if(token!==epoch)return;$('trainstatus').textContent='Falha no worker: '+e.message;finish();};worker.postMessage({state:target,cycles,seed:crypto.getRandomValues(new Uint32Array(1))[0]});}catch(e){$('trainstatus').textContent='Não foi possível iniciar treino: '+e.message;finish();}};
function newArchiveTimeline(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');}
let archiveTimeline=newArchiveTimeline(),restoring=false;
function snapshot(){return {version:2,archiveTimeline,agents,selected,serial,dimension:roomDimension,chatHistory,recentEvents,receipts,receiptSerial,physicsEvents,roomGeometry,gravityZones,settings:{keep:$('keep').checked,review:$('review').checked,pace:+$('pace').value,focuslatest:$('focuslatest').checked,learnspace:$('learnspace').checked,toollearn:$('toollearn').checked,toolapply:$('toolapply').checked,toolcombine:$('toolcombine').checked,toolsequence:$('toolsequence').checked,sequenceobjective:$('sequenceobjective').value,geoevolve:$('geoevolve').checked,reuseworld:$('reuseworld').checked,curiosityworld:$('curiosityworld').checked,functionlearn:$('functionlearn').checked,transferlearn:$('transferlearn').checked,structurelearn:$('structurelearn').checked,structureapply:$('structureapply').checked,motorlearn:$('motorlearn').checked,gravitymode:$('gravitymode').value,freeorbs:$('freeorbs').checked,exploreorbs:$('exploreorbs').checked,regionalbuild:$('regionalbuild').checked,contextregion:$('contextregion').checked,shareknowledge:$('shareknowledge').checked,autorecall:$('autorecall').checked},savedAt:new Date().toISOString()};}
function markSave(){if(!ready)return;dirty=true;if(blockedSave){$('savestatus').textContent='Proteção ativa: exporte ou confirme Salvar agora.';return;}$('savestatus').textContent='Alterações aguardando gravação…';if(!saveTimer)saveTimer=setTimeout(()=>{saveTimer=null;persist();},300);}
async function persist(force=false){if(!ready||saving||restoring||blockedSave||(!dirty&&!force))return;saving=true;dirty=false;let slow=null;try{if(window.CAIN_WAIT_FOR_BRIDGE)slow=setTimeout(()=>{$('savestatus').textContent='Gravação local ainda em andamento; aguarde a confirmação ou exporte uma cópia.';ui();},15000);let r=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot()),signal:window.CAIN_WAIT_FOR_BRIDGE?undefined:timeoutSignal(10000)});if(!r.ok)throw Error('HTTP '+r.status);const saved=await r.json();if(saved.saved!==true)throw Error('Confirmação de gravação inválida');$('archiveStatus').textContent=saved.archive?.indexed?'Arquivo cognitivo atualizado · '+saved.archive.records+' registros nesta gravação':'JSON salvo; arquivo cognitivo não atualizado: '+(saved.archive?.error||saved.archive?.reason||'resposta sem índice');$('savestatus').textContent=dirty?'Novas alterações aguardando gravação…':'Salvo em disco · '+new Date().toLocaleTimeString();}catch(e){dirty=true;$('savestatus').textContent='NÃO SALVO: '+e.message+' — exporte uma cópia.';}finally{clearTimeout(slow);saving=false;ui();}}
setInterval(()=>{if(dirty)persist();},3000);$('save').onclick=()=>{if(blockedSave){if(!confirm('A sessão anterior não foi carregada. Gravar esta sessão por cima da atual? Faça uma exportação antes se necessário.'))return;blockedSave=false;}persist(true);};$('keep').onchange=markSave;$('review').onchange=markSave;window.addEventListener('beforeunload',e=>{if(dirty||saving||training){e.preventDefault();e.returnValue='';}});
function load(data){if(data.version!==2||!Array.isArray(data.agents)||!data.agents.length||data.agents.length>6)throw Error('Sessão incompatível');let ids=new Set();for(let g of data.agents){if(!Number.isSafeInteger(g.id)||ids.has(g.id)||typeof g.name!=='string'||!/^#[0-9a-f]{6}$/i.test(g.color)||!g.state||!Array.isArray(g.state.inputs)||!Array.isArray(g.state.objects)||!Array.isArray(g.state.archive))throw Error('Entidade inválida');ids.add(g.id);let st=g.state;for(let k of ['cycle','pressure','impulse'])if(!Number.isFinite(st[k]))throw Error('Estado inválido');C.restoreObjects(st);st.inputs=st.inputs.slice(0,30);st.archive=st.archive.slice(-400);let b=B.brain(st);for(const [key,limit] of [['coldNodes',B.maxColdNodes],['coldEdges',B.maxColdEdges]])if(b[key]&&(typeof b[key]!=='object'||Array.isArray(b[key])||Object.keys(b[key]).length>limit||Object.values(b[key]).some(v=>!v||(key==='coldNodes'?(typeof v.id!=='string'||typeof v.label!=='string'||!Number.isFinite(v.t)):(typeof v.a!=='string'||typeof v.b!=='string'||!Number.isFinite(v.weight)||!Number.isFinite(v.t))))))throw Error('Arquivo cognitivo inválido');if(!b.nodes||!b.edges||!b.counts||!b.weights||Object.keys(b.nodes).length>B.maxNodes||Object.keys(b.edges).length>B.maxEdges||Object.values(b.nodes).some(n=>!n||typeof n.id!=='string'||typeof n.label!=='string')||Object.values(b.edges).some(e=>!e||typeof e.a!=='string'||typeof e.b!=='string'||!Number.isFinite(e.weight)))throw Error('Grafo inválido');if(b.recipeStats){if(typeof b.recipeStats!=='object'||Array.isArray(b.recipeStats))throw Error('Receitas inválidas');for(const [k,v] of Object.entries(b.recipeStats))if(!C.RECIPES.includes(k)||!v||!Number.isFinite(v.mean)||!Number.isSafeInteger(v.n)||v.n<0)throw Error('Aprendizado de receitas inválido');}for(let m of ['constellation','orbit','architecture','swarm','fracture','garden','rhythm','sculpture'])if(!Array.isArray(b.weights[m])||b.weights[m].length!==9||b.weights[m].some(x=>!Number.isFinite(x))||!Number.isFinite(b.counts[m]))throw Error('Pesos inválidos');}archiveTimeline=typeof data.archiveTimeline==='string'&&/^[a-f0-9]{32}$/.test(data.archiveTimeline)?data.archiveTimeline:newArchiveTimeline();liveResult=null;resetPhysics(false);roomGeometry=C.roomShape(data.roomGeometry||{});gravityZones=C.sanitizeZones(data.gravityZones);updateZones();updateRoomStatus();physicsEvents=Array.isArray(data.physicsEvents)?data.physicsEvents.slice(-120):[];agents=data.agents;receipts=Array.isArray(data.receipts)?data.receipts.filter(r=>r&&typeof r.name==='string'&&typeof r.status==='string'&&typeof r.detail==='string').slice(-120).map(r=>({...r,...(['NA FILA','PROCESSANDO'].includes(r.status)?{status:'NA MEMÓRIA',detail:'Sessão restaurada; material preservado.'}:{})})):[];receiptSerial=Math.max(Number.isSafeInteger(data.receiptSerial)?data.receiptSerial:0,...receipts.map(r=>Number.isSafeInteger(r.id)?r.id:0));chatHistory=Array.isArray(data.chatHistory)?data.chatHistory.slice(-40).filter(m=>m&&typeof m.text==='string'&&typeof m.name==='string'):[];chatRender();recentEvents=Array.isArray(data.recentEvents)?data.recentEvents.slice(0,60).filter(x=>typeof x==='string'):[];$('log').replaceChildren();for(let text of recentEvents){let d=document.createElement('div');d.className='entry';d.textContent=text;$('log').append(d);}$('keep').checked=data.settings?.keep!==false;$('review').checked=data.settings?.review!==false;$('pace').value=C.clamp(Number(data.settings?.pace)||2.5,.5,10);$('focuslatest').checked=data.settings?.focuslatest!==false;$('learnspace').checked=data.settings?.learnspace===true;$('toollearn').checked=data.settings?.toollearn===true;$('toolapply').checked=$('toollearn').checked&&data.settings?.toolapply===true;$('toolapply').disabled=!$('toollearn').checked;$('toolcombine').checked=data.settings?.toolcombine===true;$('toolcombine').disabled=!$('toollearn').checked;$('toolsequence').checked=data.settings?.toolsequence===true;$('toolsequence').disabled=!$('toollearn').checked;$('sequenceobjective').value=C.SEQUENCE_OBJECTIVES.includes(data.settings?.sequenceobjective)?data.settings.sequenceobjective:'forma';$('geoevolve').checked=data.settings?.geoevolve===true;$('reuseworld').checked=data.settings?.reuseworld===true;$('curiosityworld').checked=data.settings?.curiosityworld===true;$('functionlearn').checked=data.settings?.functionlearn===true;$('transferlearn').checked=data.settings?.transferlearn===true;$('structurelearn').checked=data.settings?.structurelearn===true;$('structureapply').checked=$('structurelearn').checked&&data.settings?.structureapply===true;$('structureapply').disabled=!$('structurelearn').checked;$('motorlearn').checked=data.settings?.motorlearn===true;$('gravitymode').value=C.GRAVITY_MODES.includes(data.settings?.gravitymode)?data.settings.gravitymode:'vertical';$('freeorbs').checked=data.settings?.freeorbs===true;$('exploreorbs').checked=$('freeorbs').checked&&data.settings?.exploreorbs===true;$('regionalbuild').checked=data.settings?.regionalbuild===true;$('contextregion').checked=data.settings?.contextregion===true;$('shareknowledge').checked=data.settings?.shareknowledge===true;$('autorecall').checked=data.settings?.autorecall===true;serial=Math.max(...ids,Number.isSafeInteger(data.serial)?data.serial:0);selected=ids.has(data.selected)?data.selected:agents[0].id;roomDimension=data.dimension===2?2:3;agentsUI();setDimension(roomDimension);}
async function boot(){const token=++bootGeneration;try{if(window.CAIN_WAIT_FOR_BRIDGE){setStatus('Aguardando a comunicação interna do aplicativo…','01 · Conectando ponte desktop');await window.CAIN_WAIT_FOR_BRIDGE();if(token!==bootGeneration)return;}let r=await fetch('/api/session',{signal:timeoutSignal(6000)});if(!r.ok)throw Error('HTTP '+r.status);let j=await r.json();if(token!==bootGeneration)return;if(j.session)load(j.session);blockedSave=false;$('savestatus').textContent=j.session?'Sessão restaurada do disco.':'Nova sessão; salvamento automático ativo.';reason=j.session?'Sessão restaurada em pausa; clique Ativar CAIN ou MAIS.':'Pronto. Envie uma imagem, ideia ou diga oi.';step='01 · Laboratório pronto';}catch(e){if(token!==bootGeneration)return;blockedSave=true;$('savestatus').textContent='Falha ao carregar: '+e.message+' — gravação automática protegida.';reason='Memória indisponível. Controles liberados; restaure ou exporte antes de gravar.';step='Modo de recuperação';}finally{if(token===bootGeneration){ready=true;agentsUI();}}}
$('restore').onclick=async()=>{if(saving||restoring)return;if(!confirm('Restaurar a gravação anterior? Exporte a atual primeiro se desejar.'))return;restoring=true;stop();try{let r=await fetch('/api/previous',{signal:timeoutSignal(6000)});if(!r.ok)throw Error('Cópia anterior indisponível');let j=await r.json();if(!j.session)throw Error('Nenhuma cópia anterior');load(j.session);archiveTimeline=newArchiveTimeline();blockedSave=false;markSave();}catch(e){$('savestatus').textContent=e.message;}finally{restoring=false;}};
$('restorefile').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(saving||restoring){e.target.value='';return;}if(!confirm('Substituir a sala pela sessão importada?')){e.target.value='';return;}restoring=true;stop();try{let d=JSON.parse(await f.text());if(!d.version&&d.objects)d={version:2,agents:[{id:1,name:'CAIN 01',color:colors[0],parent:null,state:d}],selected:1,serial:1,dimension:d.dimension};load(d);archiveTimeline=newArchiveTimeline();blockedSave=false;markSave();}catch(err){$('savestatus').textContent='Importação recusada: '+err.message;}finally{restoring=false;e.target.value='';}};
$('reset').onclick=()=>{if(!confirm('Reiniciar todas as entidades? Exporte a sessão para preservá-la.'))return;stop();epoch++;archiveTimeline=newArchiveTimeline();liveResult=null;resetPhysics();roomGeometry=C.roomShape();updateRoomStatus();physicsEvents=[];s=C.state();agents=[{id:1,name:'CAIN 01',color:colors[0],parent:null,state:s}];serial=selected=1;setDimension(3);agentsUI();$('log').replaceChildren();recentEvents=[];receipts=[];receiptSerial=0;renderReceipts();chatHistory=[];chatRender();showGallery();markSave();};
$('retryboot').onclick=()=>{if(saving||training||busy||active||chatBusy||queued)return;if(dirty&&!confirm('Recarregar a memória do disco descarta as alterações não gravadas. Exporte uma cópia antes, se necessário. Continuar?'))return;ready=false;dirty=false;blockedSave=true;ui();boot();models();};
function reportItem(a){
 if(!a)return 'Nenhuma criação registrada.';
 const t=a.audit,lines=['#'+a.cycle+' · '+a.title,'Motor: '+a.engine+' · estratégia: '+a.mode+' · receita: '+(a.recipe||'não registrada'),'Estímulo utilizado: '+(a.source||'nenhum'),'Ação executada: '+a.action+' · criados: '+a.count+' · retirados: '+a.removed];
 if(!t||t.version!==1){lines.push('Registro antigo: proposta original e intervenções não registradas.','Retirada: '+(a.action==='replace'?'substituição':a.removed?'limite automático':'nenhuma'));if(a.preview?.length)lines.push('Geometria disponível: '+JSON.stringify(C.spatial(a.preview)));return lines.join('\n');}
 const pct=v=>Number.isFinite(v)?(v*100).toFixed(1)+'%':'—';
 lines.push('Entidade: '+t.agentId+' · '+t.at+' · comando: '+t.command,
 'Proposta inicial: '+t.policy?.proposedAction+' · probabilidade de substituir '+pct(t.policy?.replaceProbability)+' · sorteio '+pct(t.policy?.actionRoll),
 'Estratégia: '+t.policy?.modePolicy+' · inicial: '+t.policy?.initialMode+' · final: '+t.mode,
 'Estímulo: '+t.sourceDecision?.rule+' · sorteio '+pct(t.sourceDecision?.roll)+' / '+pct(t.sourceDecision?.probability),
 'Preservação do observador: '+(t.keepBefore?'ligada':'desligada')+' na decisão / '+(t.keepAtCommit?'ligada':'desligada')+' na execução',
 'Após regra do observador: '+t.actionAfterPolicy+' · motor: '+t.motorAction+' · final: '+t.finalAction,
 'Retirada por substituição: '+t.removedByReplacement+' · por capacidade: '+t.removedByCapacity,
 'Posições: '+t.layoutOrigin,
 'Percepção anterior à criação: '+(t.observation?JSON.stringify(t.observation):'não registrada'),
 'Recuperação cognitiva: '+(t.memoryRecall?JSON.stringify(t.memoryRecall):'não consultada'),
 'Escolha espacial: '+(t.placement?JSON.stringify(t.placement):'não aplicada'),
 'Construção regional: '+(t.regionPlacement?JSON.stringify(t.regionPlacement):'não aplicada'),
 'Evolução geométrica: '+(t.geometryExperiment?JSON.stringify(t.geometryExperiment):'não realizada'),
 'Compatibilidade física: '+(t.physicsExperimentSkipped||'ambiente padrão ou registro anterior'),
 'Experimento estrutural: '+(t.structureExperiment?JSON.stringify(t.structureExperiment):'não realizado'),
 'Experimento motorizado: '+(t.motorExperiment?JSON.stringify(t.motorExperiment):'não realizado'),
 'Ensaio de ferramentas: '+(t.toolExperiment?JSON.stringify(t.toolExperiment):'não realizado'),
 'Centro (raio 2,5): antes '+pct(t.before.centerFraction)+' · criação '+pct(t.created.centerFraction)+' · depois '+pct(t.after.centerFraction),
 'Centroide: '+JSON.stringify(t.created.centroid)+' · limites XYZ: '+JSON.stringify(t.created.bounds),
 'Objetos: '+t.before.count+' → '+t.after.count+' / '+t.capacity+' · sala: '+t.worldBefore+' → '+t.worldAfter,
 'Semente: '+t.seed+' · pressão: '+t.pressure+' · impulsividade: '+pct(t.impulse));
 return lines.join('\n');
}
function renderDecision(){const a=preview?.item||s.last;$('decisiontext').textContent=reportItem(a);}
$('decisionpanel').ontoggle=()=>{if($('decisionpanel').open)renderDecision();};
$('exportdecision').onclick=()=>{
 const data={version:1,generatedAt:new Date().toISOString(),limits:'Até 400 registros por entidade; histórico pode ser herdado. Auditoria não retroativa. Física visual não altera coordenadas criativas antigas. Aprendizagem espacial opcional usa avaliações humanas reais.',currentRoom:C.spatial(agents.flatMap(g=>g.state.objects)),observedRoom:senseRoom(),observerInterventions:physicsEvents,agents:agents.map(g=>({id:g.id,name:g.name,parent:g.parent,current:C.spatial(g.state.objects),records:g.state.archive.map(a=>({cycle:a.cycle,title:a.title,audit:a.audit||null,summary:reportItem(a),geometry:a.preview||null}))}))};
 let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cain-relatorio-decisoes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
let archiveOffset=0,archiveQuerySerial=0;
async function archiveRequest(data,timeout=20000){const r=await fetch('/api/archive',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:timeoutSignal(timeout)}),j=await r.json();if(!r.ok)throw Error(j.error||'Arquivo indisponível');return j;}
$('archiveRefresh').onclick=async()=>{try{const j=await archiveRequest({action:'catalog'}),box=$('archiveAgent');box.replaceChildren();for(const row of j.timelines||[]){const op=new Option(row.name+' · '+row.timeline.slice(0,8)+' · '+row.saved.slice(0,10),row.timeline+':'+row.agent);box.add(op);}const current=archiveTimeline+':'+selected;if([...box.options].some(o=>o.value===current))box.value=current;$('archiveStatus').textContent=box.options.length+' entidades arquivadas. Selecione e consulte.';}catch(e){$('archiveStatus').textContent='Arquivo indisponível: '+e.message;}};
async function searchArchive(offset=0){const [timeline,id]=$('archiveAgent').value.split(':');if(!timeline)return;const serial=++archiveQuerySerial;try{const j=await archiveRequest({timeline,agent:Number(id),kind:$('archiveKind').value,term:$('archiveTerm').value,offset});if(serial!==archiveQuerySerial)return;archiveOffset=j.offset;const box=$('archiveResults');box.replaceChildren();for(const row of j.items){const detail=document.createElement('details'),title=document.createElement('summary'),pre=document.createElement('pre');title.textContent=row.label+' · '+row.id;pre.textContent=JSON.stringify(row.data,null,2);detail.append(title,pre);box.append(detail);}$('archivePage').textContent=j.total?`${j.offset+1}–${j.offset+j.items.length} de ${j.total}`:'Nenhum registro';$('archivePrev').disabled=j.offset===0;$('archiveNext').disabled=j.offset+j.items.length>=j.total;}catch(e){if(serial===archiveQuerySerial)$('archivePage').textContent='Falha na consulta: '+e.message;}}
$('archiveSearch').onclick=()=>searchArchive();$('archivePrev').onclick=()=>searchArchive(Math.max(0,archiveOffset-50));$('archiveNext').onclick=()=>searchArchive(archiveOffset+50);
$('export').onclick=()=>{let blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cain-sessao-v2.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};ui();boot();

// Desktop: para a exploração antes de confirmar a última gravação.
window.cainCloseState=()=>{
 if(!ready)return 'loading';
 if(active||busy||training||chatBusy||queued)stop();
 if(blockedSave&&dirty)return 'blocked';
 if(dirty||saving){if(!saving)persist();reason='Encerrando: aguardando gravação local…';ui();return 'pending';}
 return 'saved';
};
