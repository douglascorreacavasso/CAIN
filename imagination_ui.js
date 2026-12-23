/* Opt-in CAIN_Lab dialog; no access to live agent, fetch, storage or Ollama. */
(function(){
'use strict';
const $=id=>document.getElementById(id),dialog=$('lab-imagine-dialog');if(!dialog)return;
const M=globalThis.CainImagination,N=globalThis.CainImaginationNiches;let latest=null,donors=null;
const families=['imagine','test','critique'];
function tab(name){for(const k of families){$('im-'+k).hidden=k!==name;$('im-tab-'+k).setAttribute('aria-selected',String(k===name));}}
for(const k of families)$('im-tab-'+k).onclick=()=>tab(k);
$('im-open').onclick=()=>{dialog.showModal();tab('imagine');};
$('im-close').onclick=()=>dialog.close();
function value(){return [Number($('im-seed').value),$('im-family').value];}
function bg(c){const x=c.getContext('2d');x.fillStyle='#07131e';x.fillRect(0,0,c.width,c.height);return x;}
function drawObjects(c,objects){const x=bg(c),w=c.width,h=c.height;
 x.strokeStyle='#183347';for(let i=1;i<8;i++){x.beginPath();x.moveTo(w*i/8,0);x.lineTo(w*i/8,h);x.stroke();}for(let i=1;i<6;i++){x.beginPath();x.moveTo(0,h*i/6);x.lineTo(w,h*i/6);x.stroke();}
 if(!objects?.length)return;const scale=Math.min(w,h)/10;
 for(const p of objects.slice().sort((a,b)=>a.z-b.z)){
  const px=w/2+(p.x+p.z*.25)*scale,py=h/2-(p.y+p.z*.12)*scale,r=Math.max(3,p.size*scale);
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
 const keys=r.arms.C?['A','B','C']:['A','B'];$('im-preview-c').hidden=!r.arms.C;$('im-head-c').hidden=!r.arms.C;$('im-niche-archive').hidden=!r.arms.C;
 for(const k of keys){const arm=r.arms[k],best=arm.best;drawObjects($('im-view-'+k.toLowerCase()),best?.native?.objects);$('im-result-'+k.toLowerCase()).textContent=best?(best.feasible?'Viável':'Não viável')+' • '+(best.pass?'critério atendido':'critério não atendido')+' • utilidade '+fmt(best.utility)+' • novidade '+fmt(best.novelty):'Nenhuma proposta válida';}
 const a=r.arms.A,b=r.arms.B,c=r.arms.C,rows=[['Ensaios',a.attempts,b.attempts],['Válidos',a.valid,b.valid],['Viáveis',a.feasible,b.feasible],['Aprovados',a.passing,b.passing],['Utilidade melhor',fmt(a.best?.utility),fmt(b.best?.utility)],['Novidade melhor',fmt(a.best?.novelty),fmt(b.best?.novelty)],['Diversidade geométrica',fmt(a.diversity),fmt(b.diversity)],['Descritores distintos',a.unique,b.unique]];
 if(c){const extra=[c.attempts,c.valid,c.feasible,c.passing,fmt(c.best?.utility),fmt(c.best?.novelty),fmt(c.diversity),c.unique];rows.forEach((row,i)=>row.push(extra[i]));$('im-niche-list').textContent=c.nichesRetained.map(n=>n.name+' (#'+(n.index+1)+')').join(' • ')+' | Pareto: '+c.pareto.length+' propostas';}
 const tbody=$('im-metrics');tbody.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=String(value);tr.append(td);}tbody.append(tr);}
 const challenger=c||b,quality=challenger.passing>=a.passing&&!!challenger.best&&!!a.best&&challenger.best.score>=a.best.score+.02&&(!c||!!b.best&&challenger.best.score>=b.best.score-.02&&challenger.best.utility>=b.best.utility-.03),novel=!!challenger.best&&!!a.best&&challenger.best.novelty>=Math.max(.12,a.best.novelty-.03,c&&b.best?b.best.novelty-.03:0),diverse=challenger.diversity>=.85*a.diversity&&(!c||challenger.diversity>=b.diversity+.04);
 $('im-verdict').textContent=quality&&novel&&diverse?'Nesta tarefa o candidato atende os critérios experimentais; não é promoção.':'Revisão necessária: '+[!quality?'utilidade/viabilidade':null,!novel?'novidade':null,!diverse?'diversidade':null].filter(Boolean).join(', ')+'. Nenhuma promoção.';
 $('im-feasible').textContent=(c?'C: ':'B: ')+challenger.feasible+'/'+challenger.attempts+' propostas viáveis; núcleo e sandbox nativos.';
 $('im-novelty').textContent=(c?'C: ':'B: ')+fmt(challenger.best?.novelty)+' • A: '+fmt(a.best?.novelty)+' • distância de formas, não autoria.';
 $('im-diversity').textContent=(c?'C: ':'B: ')+fmt(challenger.diversity)+' • A: '+fmt(a.diversity)+'.';
 const list=$('im-rejections');list.replaceChildren();for(const k of keys)for(const row of r.arms[k].trials.filter(x=>!x.pass)){const li=document.createElement('li');li.textContent=k+' #'+(row.index+1)+': '+(row.reason||'critério insuficiente');list.append(li);}
 $('im-export').disabled=false;
}
$('im-run').onclick=()=>{try{generate();latest=M.run(donors.seed,donors.family);render(latest);$('im-status').textContent='24 propostas testadas em sandbox; nenhum ciclo vivo registrado.';tab('test');}catch(e){$('im-status').textContent='Falha: '+e.message;}};
$('im-run-niches').onclick=()=>{try{generate();latest=N.run(donors.seed,donors.family);render(latest);$('im-status').textContent='36 propostas testadas em sandbox; seis nichos experimentais, nenhum ciclo vivo registrado.';tab('test');}catch(e){$('im-status').textContent='Falha: '+e.message;}};
$('im-export').onclick=()=>{if(!latest)return;const blob=new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cain-lab-imaginacao-'+latest.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
})();
