/* Opt-in CAIN_Lab dialog; no access to live agent, fetch, storage or Ollama. */
(function(){
'use strict';
const $=id=>document.getElementById(id),dialog=$('lab-imagine-dialog');if(!dialog)return;
const M=globalThis.CainImagination,N=globalThis.CainImaginationNiches,R=globalThis.CainImaginationRepertoire;let latest=null,donors=null;
const families=['imagine','test','critique'];
const reviewApi=globalThis.CainReviewLedger,ledger=reviewApi?.createLedger();let reviewBusy=false;
function ledgerStatus(note=''){if(!ledger)return;$('im-review-ledger-status').textContent=note+' '+ledger.summary().distinctPairs+' pares únicos; arquivo importado: '+ledger.summary().counts.imported+'. Nenhum treino/promoção.';}

function tab(name){for(const k of families){$('im-'+k).hidden=k!==name;$('im-tab-'+k).setAttribute('aria-selected',String(k===name));}}
for(const k of families)$('im-tab-'+k).onclick=()=>tab(k);
$('im-open').onclick=()=>{dialog.showModal();tab('imagine');};
$('im-close').onclick=()=>dialog.close();
function value(){return [Number($('im-seed').value),$('im-family').value];}
function bg(c){const x=c.getContext('2d');x.fillStyle='#07131e';x.fillRect(0,0,c.width,c.height);return x;}
function drawObjects(c,objects,fit=false){const x=bg(c),w=c.width,h=c.height;
 x.strokeStyle='#183347';for(let i=1;i<8;i++){x.beginPath();x.moveTo(w*i/8,0);x.lineTo(w*i/8,h);x.stroke();}for(let i=1;i<6;i++){x.beginPath();x.moveTo(0,h*i/6);x.lineTo(w,h*i/6);x.stroke();}
 if(!objects?.length)return;let scale=Math.min(w,h)/10,ox=0,oy=0;if(fit){const loX=Math.min(...objects.map(p=>p.x+p.z*.25-p.size)),hiX=Math.max(...objects.map(p=>p.x+p.z*.25+p.size)),loY=Math.min(...objects.map(p=>p.y+p.z*.12-p.size)),hiY=Math.max(...objects.map(p=>p.y+p.z*.12+p.size));scale=Math.min(w*.79/Math.max(.1,hiX-loX),h*.79/Math.max(.1,hiY-loY));ox=(loX+hiX)/2;oy=(loY+hiY)/2;}
 for(const p of objects.slice().sort((a,b)=>a.z-b.z)){
  const px=w/2+(p.x+p.z*.25-ox)*scale,py=h/2-(p.y+p.z*.12-oy)*scale,r=Math.max(3,p.size*scale);
  x.fillStyle=p.color;x.strokeStyle=p.color;x.lineWidth=2;x.beginPath();
  if(p.kind==='sphere'||p.kind==='ring'){x.arc(px,py,r,0,2*Math.PI);p.kind==='ring'?x.stroke():x.fill();}
  else if(p.kind==='cube'){x.fillRect(px-r,py-r,r*2,r*2);}
  else if(p.kind==='line'){x.moveTo(px-r,py+r);x.lineTo(px+r,py-r);x.stroke();}
  else{x.moveTo(px,py-r);x.lineTo(px+r,py+r);x.lineTo(px-r,py+r);x.closePath();x.fill();}
 }
}
function generate(){
 const [seed,family]=value();donors=M.makeDonors(seed,family);latest=null;$('im-export').disabled=true;
 $('im-visual').textContent=donors.visual.features.slice(0,3).join(' • ');
 $('im-audio').textContent='PCM procedural • 12 janelas RMS';$('im-structure').textContent='Receita nativa: '+donors.structure.recipe;
 const v=$('im-donor-visual'),x=bg(v);for(let i=0;i<36;i++){x.fillStyle=donors.visual.cells[i];x.fillRect((i%6)*v.width/6,Math.floor(i/6)*v.height/6,v.width/6+1,v.height/6+1);}
 const a=$('im-donor-audio'),y=bg(a);y.strokeStyle='#46d5e3';y.beginPath();donors.audio.samples.forEach((p,i)=>{const xx=i/(donors.audio.samples.length-1)*a.width,yy=a.height*(.5-.43*p);i===0?y.moveTo(xx,yy):y.lineTo(xx,yy);});y.stroke();
 drawObjects($('im-donor-structure'),donors.structure.objects);$('im-status').textContent='Doadores sintéticos gerados; nenhuma ação no universo.';
}
$('im-generate').onclick=()=>{try{generate();}catch(e){$('im-status').textContent=e.message;}};
const fmt=x=>Number.isFinite(x)?x.toFixed(3):'—';
function render(r){
 const keys=r.arms.D?['A','B','C','D0','D']:r.arms.C?['A','B','C']:['A','B'];for(const k of ['d0','d']){$('im-preview-'+k).hidden=!r.arms.D;$('im-head-'+k).hidden=!r.arms.D;}$('im-r3-details').hidden=!r.arms.D;$('im-r3-gallery-section').hidden=!r.arms.D;$('im-r3-gallery').replaceChildren();$('im-preview-c').hidden=!r.arms.C;$('im-head-c').hidden=!r.arms.C;$('im-niche-archive').hidden=!r.arms.C;
 for(const k of keys){const arm=r.arms[k],best=arm.best;drawObjects($('im-view-'+k.toLowerCase()),best?.native?.objects);$('im-result-'+k.toLowerCase()).textContent=best?(best.feasible?'Viável':'Não viável')+' • '+(best.pass?'critério atendido':'critério não atendido')+' • utilidade '+fmt(best.utility)+' • novidade '+fmt(best.novelty):'Nenhuma proposta válida';}
 const a=r.arms.A,b=r.arms.B,c=r.arms.C,rows=[['Ensaios',a.attempts,b.attempts],['Válidos',a.valid,b.valid],['Viáveis',a.feasible,b.feasible],['Aprovados',a.passing,b.passing],['Utilidade melhor',fmt(a.best?.utility),fmt(b.best?.utility)],['Novidade melhor',fmt(a.best?.novelty),fmt(b.best?.novelty)],['Diversidade geométrica',fmt(a.diversity),fmt(b.diversity)],['Descritores distintos',a.unique,b.unique]];
 if(c){const extra=[c.attempts,c.valid,c.feasible,c.passing,fmt(c.best?.utility),fmt(c.best?.novelty),fmt(c.diversity),c.unique];rows.forEach((row,i)=>row.push(extra[i]));$('im-niche-list').textContent=c.nichesRetained.map(n=>n.name+' (#'+(n.index+1)+')').join(' • ')+' | Pareto: '+c.pareto.length+' propostas';}
 if(r.arms.D){for(const k of ['D0','D']){const x=r.arms[k],extra=[x.attempts,x.valid,x.feasible,x.passing,fmt(x.best?.utility),fmt(x.best?.novelty),fmt(x.diversity),x.unique];rows.forEach((row,i)=>row.push(extra[i]));}const d=r.arms.D,d0=r.arms.D0,p=r.training;$('im-r3-summary').textContent='Treinamento objetivo: '+p.worlds+' mundos distintos / '+p.proposals+' propostas; D0 usa repertório fixo. D: '+(d.abstained?'absteve-se':'houve uma proposta experimental viável')+'; rotas projetadas D0='+String(d0.route?.reachable??false)+' D='+String(d.route?.reachable??false)+'. No holdout R3 de 60 mundos, gates anteriores passaram, mas ganho do treino sobre D0 ficou abaixo do mínimo; opção não promovida ao PLAYER.';$('im-r3-review').textContent='Nenhuma avaliação interativa.';for(const row of d.trials){const card=document.createElement('div');card.className='im-card';const label=document.createElement('strong'),cv=document.createElement('canvas'),details=document.createElement('p');label.textContent='#'+(row.index+1)+' '+row.motif+' • '+(row.pass?'viável':'rejeitada')+(d.best?.index===row.index?' • selecionada':'');cv.width=240;cv.height=140;cv.setAttribute('aria-label',label.textContent);let objects=[];try{const q=R.proposal(donors,r.seed,row.index%6,row.variant),metrics=M.inspect(q,donors);if(metrics.valid&&row.valid&&Math.abs(metrics.score-row.score)<1e-12)objects=M.strictProposal(q).objects;}catch(_){}drawObjects(cv,objects,true);details.textContent='U '+fmt(row.utility)+' • novidade '+fmt(row.novelty)+' • '+(objects.length?objects.length+' objetos':row.reason||'sem proposta válida');card.append(label,cv,details);$('im-r3-gallery').append(card);}}
 const tbody=$('im-metrics');tbody.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=String(value);tr.append(td);}tbody.append(tr);}
 const challenger=r.arms.D||c||b,quality=challenger.passing>=a.passing&&!!challenger.best&&!!a.best&&challenger.best.score>=a.best.score+.02&&(!c||!!b.best&&challenger.best.score>=b.best.score-.02&&challenger.best.utility>=b.best.utility-.03),novel=!!challenger.best&&!!a.best&&challenger.best.novelty>=Math.max(.12,a.best.novelty-.03,c&&b.best?b.best.novelty-.03:0),diverse=challenger.diversity>=.85*a.diversity&&(!c||challenger.diversity>=b.diversity+.04);
 $('im-verdict').textContent=quality&&novel&&diverse?'Nesta tarefa o candidato atende os critérios experimentais; não é promoção.':'Revisão necessária: '+[!quality?'utilidade/viabilidade':null,!novel?'novidade':null,!diverse?'diversidade':null].filter(Boolean).join(', ')+'. Nenhuma promoção.';
 $('im-feasible').textContent=(r.arms.D?'D: ':c?'C: ':'B: ')+challenger.feasible+'/'+challenger.attempts+' propostas viáveis; núcleo e sandbox nativos.';
 $('im-novelty').textContent=(r.arms.D?'D: ':c?'C: ':'B: ')+fmt(challenger.best?.novelty)+' • A: '+fmt(a.best?.novelty)+' • distância de formas, não autoria.';
 $('im-diversity').textContent=(r.arms.D?'D: ':c?'C: ':'B: ')+fmt(challenger.diversity)+' • A: '+fmt(a.diversity)+'.';
 const list=$('im-rejections');list.replaceChildren();for(const k of keys)for(const row of r.arms[k].trials.filter(x=>!x.pass)){const li=document.createElement('li');li.textContent=k+' #'+(row.index+1)+': '+(row.reason||'critério insuficiente');list.append(li);}
 $('im-export').disabled=false;
}
$('im-run').onclick=()=>{try{generate();latest=M.run(donors.seed,donors.family);render(latest);$('im-status').textContent='24 propostas testadas em sandbox; nenhum ciclo vivo registrado.';tab('test');}catch(e){$('im-status').textContent='Falha: '+e.message;}};
$('im-run-niches').onclick=()=>{try{generate();latest=N.run(donors.seed,donors.family);render(latest);$('im-status').textContent='36 propostas testadas em sandbox; seis nichos experimentais, nenhum ciclo vivo registrado.';tab('test');}catch(e){$('im-status').textContent='Falha: '+e.message;}};
$('im-run-repertoire').onclick=()=>{try{generate();const model=R.train();latest=R.run(donors.seed,donors.family,model);latest.training={worlds:model.trainSeeds.length,proposals:model.trainSeeds.length*R.BUDGET,policy:model,source:'automatic-synthetic-objective'};latest.interactiveReview=[];render(latest);$('im-status').textContent='Treino sintético 432 + 60 propostas comparadas em sandbox; nenhum ciclo vivo registrado. R3 ainda experimental.';tab('test');}catch(e){$('im-status').textContent='Falha: '+e.message;}};
for(const [id,choice] of [['pos','D'],['neg','D0'],['abstain','abstain']])$('im-r3-feedback-'+id).onclick=async()=>{
 if(!ledger||reviewBusy||!latest?.arms.D)return;const current=latest;reviewBusy=true;
 try{const pair=await reviewApi.preparePair(current);if(current!==latest)throw Error('Resultado mudou; faça nova revisão.');
 const prior=ledger.get(pair);let correct=false;if(prior&&prior.choice!==choice){correct=confirm('Corrigir a avaliação anterior deste mesmo par? Nenhuma nova contagem será criada.');if(!correct)return}
 const r=ledger.record(pair,choice,{correct,expected:prior?.choice??null});
 $('im-r3-review').textContent='Preferência: '+r.choice+' • '+r.state+' • nenhuma alteração de pesos.';ledgerStatus();
 }catch(e){$('im-r3-review').textContent='Abstenção: '+e.message;}finally{reviewBusy=false}
};
$('im-review-ledger-export').onclick=async()=>{if(!ledger||reviewBusy)return;reviewBusy=true;try{const text=await ledger.exportText(),url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cain-revisao-comparativa.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);ledgerStatus('Registro exportado.')}catch(e){ledgerStatus(e.message)}finally{reviewBusy=false}};
$('im-review-ledger-import').onchange=async()=>{if(!ledger||reviewBusy)return;reviewBusy=true;const input=$('im-review-ledger-import');try{const file=input.files[0];if(!file||file.size>1200000)throw Error('Selecione recibo JSON local de até 1,2 MB.');const r=await ledger.importText(await file.text());ledgerStatus(r.added+' pares arquivados sem autenticar origem.')}catch(e){ledgerStatus('Importação recusada: '+e.message)}finally{input.value='';reviewBusy=false}};
$('im-export').onclick=()=>{if(!latest)return;const blob=new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cain-lab-imaginacao-'+latest.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
})();
