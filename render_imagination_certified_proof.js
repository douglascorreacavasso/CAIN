'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),L=require('./imagination_layout_certified'),P=require('./imagination_game_layout');
const root=process.env.CAIN_PROOF||path.join(__dirname,'proof-r5'),d=JSON.parse(fs.readFileSync(path.join(root,'holdout-full.json'),'utf8')),n=31,px=12,step=8.4/30;
const coord=i=>[i%n,Math.floor(i/n)],worldCoord=i=>coord(i).map(x=>(x-15)*step),idx=(x,y)=>y*n+x;
function reconstruct(room,objects){
 const free=Uint8Array.from(room.wall,(w,i)=>!w&&objects.every(o=>Math.hypot(worldCoord(i)[0]-o.x,worldCoord(i)[1]-o.z)>o.size+room.avatar));
 function path2(a,b){if(!free[a]||!free[b])return null;const p=new Int16Array(n*n).fill(-1),q=[a];p[a]=a;for(let k=0;k<q.length;k++){const i=q[k];if(i===b)break;const [x,y]=coord(i);for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const X=x+dx,Y=y+dy,j=idx(X,Y);if(X<0||X>=n||Y<0||Y>=n||!free[j]||p[j]>=0)continue;q.push(j);p[j]=i;}}if(p[b]<0)return null;const a2=[];for(let i=b;;i=p[i]){a2.push(i);if(i===a)break;}return a2.reverse();}
 let total=[];for(let i=1;i<room.markers.length;i++){const r=path2(room.markers[i-1],room.markers[i]);if(!r)return {free,path:null};total=total.concat(r.slice(i>1?1:0));}return {free,path:total};
}
const number=x=>Number.isFinite(x)?x.toFixed(3):'–',escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tile(row,key){
 const a=row[key],room=L.room(row.seed,row.family),objs=a.objects||[],{free,path}=reconstruct(room,objs);
 if(a.objects){assert.equal(!!path,a.valid);if(path)assert.equal(path.length-1,a.pathLength);}
 const grid=Array.from(room.wall, (solid,i)=>{const [x,y]=coord(i);return solid||!free[i]?'<rect x="'+(x*px)+'" y="'+(y*px)+'" width="'+px+'" height="'+px+'" fill="'+(solid?'#526177':'#734451')+'"/>':'';}).join('');
 const toPixel=x=>(x/step+15.5)*px;
 const circles=objs.map(o=>'<circle cx="'+toPixel(o.x)+'" cy="'+toPixel(o.z)+'" r="'+o.size/step*px+'" fill="'+escape(o.color)+'" opacity=".85" stroke="#111827" stroke-width="1"/>').join('');
 const line=path?'<polyline fill="none" stroke="#63f8cf" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="'+path.map(i=>coord(i).map(v=>(v+.5)*px).join(',')).join(' ')+'"/>':'';
 const markers=room.markers.map((i,j)=>{const [x,y]=coord(i).map(v=>(v+.5)*px);return '<circle cx="'+x+'" cy="'+y+'" r="7" fill="#ebdc6b" stroke="#080e18"/><text x="'+x+'" y="'+(y+3)+'" text-anchor="middle" font-size="9" fill="#111">'+(j===0?'S':j===room.markers.length-1?'E':j)+'</text>';}).join('');
 return '<article><h3>'+key+' • '+(a.valid?'rota válida':'sem rota válida')+'</h3><svg role="img" aria-label="Mapa projetado de '+key+'" viewBox="0 0 '+n*px+' '+n*px+'"><rect width="100%" height="100%" fill="#18263a"/>'+grid+circles+line+markers+'</svg><p>Utilidade '+number(a.utility)+' | cobertura '+number(a.coverage)+' | tipos próximos '+a.interactionKinds+' | comprimento '+(a.pathLength??'–')+' passos</p></article>';
}
let audited=0;for(const row of d.rows)for(const k of ['baseline','learned']){const a=row[k];if(a.objects){const room=L.room(row.seed,row.family),b=P.staticRoute(room),c=L.certify(a.objects,{valid:true,pass:true},room,b);assert(c.ok&&Math.abs(c.wallMargin-a.wallMargin)<1e-12&&c.judge.pathLength===a.pathLength&&Math.abs(c.judge.utility-a.utility)<1e-12);audited++;}}
const selected=[
 ['Amostra ganho (seleção posterior)',d.rows.find(r=>r.learned.utility>r.baseline.utility+0.02)],
 ['Contraprova de utilidade com rota preservada (seleção posterior)',d.rows.find(r=>r.learned.utility<r.baseline.utility-1e-12)],
 ['Abstenção de mudança (seleção posterior)',d.rows.find(r=>r.abstainedFromChange)]
];assert(selected.every(x=>x[1]));
let html='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>CAIN Lab R5 — certificado finito</title><style>body{background:#09121e;color:#edf6fa;font:15px system-ui;margin:0;padding:24px}main{max-width:1120px;margin:auto}h1,h2,strong{color:#65ebd4}section{padding:16px;background:#101c2b;margin:15px 0;border:1px solid #344557;border-radius:10px}h3{margin:4px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}article{min-width:0}svg{width:100%;max-width:390px;display:block;border:1px solid #4a6577;border-radius:7px}p{color:#adbfce}b{color:#ffc978}@media(max-width:720px){.grid{grid-template-columns:1fr}}</style></head><body><main><h1>CAIN_Lab R5 • percurso certificado</h1><p><b>Pesquisa não promovida:</b> mesmas 12 propostas por braço, projeção 2D declarativa original. Não são jogos; diversão humana não avaliada. S início, E saída, 1/2 objetivos; cinza parede, vinho área bloqueada por obstáculos, verde percurso válido.</p><section><strong>Reserva inédita: 80 mundos</strong><p>Baseline '+d.overall.baseline.valid+'/80 válidos → aprendiz '+d.overall.learned.valid+'/80. '+d.overall.changed+' mudanças; '+(80-d.overall.changed)+' abstenções de mudança; '+d.regressions+' regressões de validade. Ganho '+number(d.delta.mean)+' (gate ≥.020) e IC95% ['+number(d.delta.ci[0])+', '+number(d.delta.ci[1])+']. Os sete critérios técnicos passaram; sem integração ao PLAYER enquanto jogo real não avaliado.</p></section>';
for(const [title,r] of selected)html+='<section class="example"><h2>'+escape(title)+'</h2><p>Família '+r.family+' | semente '+r.seed+' | diferença prevista '+number(r.predictedAdvantage)+' | margem parede baseline '+number(r.baseline.wallMargin)+' aprendida '+number(r.learned.wallMargin)+'</p><div class="grid">'+tile(r,'baseline')+tile(r,'learned')+'</div></section>';
html+='</main></body></html>';fs.writeFileSync(path.join(root,'R5_PROVA_CERTIFICADA.html'),html);console.log(JSON.stringify({examples:selected.map(([name,r])=>({name,seed:r.seed,family:r.family,baselineValid:r.baseline.valid,learnedValid:r.learned.valid})),routesReadback:'matched certificate, margin, path length and utility for every selected scene',audited,noNetwork:true}));

