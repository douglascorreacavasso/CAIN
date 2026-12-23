'use strict';
const fs=require('fs'),Module=require('module'),C=require('./core'),model=require('./r7-model.json'),E=require('./player/engines/game_export'),Audit=require('./player/engines/gameplay_audit');
const src=fs.readFileSync(__dirname+'/r7-native-feedback.js','utf8'),k=src.indexOf('let rows=[],nativeTrain=0');if(k<0)throw Error('R7 frozen source mismatch');
const mod=new Module(__dirname+'/r7-export-only.js',module);mod.filename=__dirname+'/r7-export-only.js';mod.paths=module.paths;mod._compile(src.slice(0,k)+'module.exports={pool,alternative};',mod.filename);const {pool,alternative}=mod.exports;
const seeds=[1408013,1408183,1408353,1408523,1408693];
function room(seed){const r=C.rng(seed),wall=new Uint8Array(961),turn=Math.floor(r()*4),mirror=r()<.5;const mark=(x,y)=>{if(mirror)x=30-x;for(let j=0;j<turn;j++)[x,y]=[30-y,x];return y*31+x;},solid=(x,y)=>wall[mark(x,y)]=1;
 for(let y=6;y<=15;y++)solid(7,y);for(let x=7;x<=12;x++)solid(x,15);for(let x=18;x<=24;x++)solid(x,16);for(let y=16;y<=25;y++)solid(24,y);
 return {seed,family:'cloister',wall,markers:[[3,3],[24,5],[7,24],[27,27]].map(v=>mark(...v)),avatar:.14};}
let chosen=null,attempts=[];for(const seed of seeds){let w=room(seed),p=pool(w,true),a=alternative(p,model.weights),accept=!!a&&a.predicted>model.margin;attempts.push({seed,certified:p.eligible.length,margin:model.margin,predicted:a?.predicted??null,accept});if(accept&&p.baseline){chosen={w,baseline:p.baseline.outcome,candidate:a.item.outcome};break;}}
if(!chosen){fs.writeFileSync(__dirname+'/r8-selection.json',JSON.stringify({attempts,abstained:true},null,2));throw Error('No paired changed selection, stop');}
const {w,baseline,candidate}=chosen;
const result={attempts,seed:w.seed,family:w.family,modelMargin:model.margin,promotion:false,scope:'native exporter playable labirinto; selected first changed candidate by frozen model, not by observed game performance',arms:{}};
for(const [label,item] of Object.entries({A:baseline,B:candidate})){
 const grid=item.grid.map(r=>r.split('')),markers=w.markers.map(i=>({x:i%31,y:Math.floor(i/31)}));for(let i=0;i<4;i++){let p=markers[i];if(grid[p.y][p.x]!==' .'.trim())throw Error('Marker blocked');grid[p.y][p.x]=['P','o','o','F'][i];}
 const map=['#'.repeat(33),...grid.map(r=>'#'+r.join('')+'#'),'#'.repeat(33)];
 const project={nome:'Jardim das Relíquias - cenário '+label,genero:'labirinto',dimensao:'2d',tile:32,fases:[{nome:'Claustro',mapa:map,fundo:'#0c2639'}],faseAtual:0,cores:{'#':'#253e59',o:'#fcbf49',F:'#40cfa2'},corJogador:'#58d8f1',fisica:{vel:240,folgaCaixa:0,folgaQuina:0},regras:{vidas:3,meta:{tipo:'chegada',n:0},tempo:0},sons:{musica:false}};
 const sources=Object.fromEntries(E.required(project).map(n=>[n,fs.readFileSync(__dirname+'/player/'+n,'utf8')])),out=E.build(project,sources,{audit:Audit});
 fs.writeFileSync(__dirname+'/jardim-'+label+'.html',out.html);fs.writeFileSync(__dirname+'/jardim-'+label+'.json',JSON.stringify(project,null,2));
 result.arms[label]={utilityProxy:item.utility,nativeNPCMoves:item.nativeMoves,trace:item.trace.map(p=>({x:p.x+1,y:p.y+1})),markers:markers.map(p=>({x:p.x+1,y:p.y+1})),audit:Audit.inspect(project),scripts:out.scripts,warning:out.warnings};
}
fs.writeFileSync(__dirname+'/r8-selection.json',JSON.stringify(result,null,2));console.log(JSON.stringify({seed:w.seed,attempts,routeA:baseline.nativeMoves,routeB:candidate.nativeMoves,proxyA:baseline.utility,proxyB:candidate.utility}));
