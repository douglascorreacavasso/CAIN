'use strict';
const assert=require('assert').strict,fs=require('fs'),vm=require('vm');
const x=require('./R9B_playable_path.json'),html=fs.readFileSync(__dirname+'/R9B_PLAYABLE.html','utf8');
const listeners={};
const elt=()=>({children:[],dataset:{},classList:{add(){}},append(v){this.children.push(v);},set innerHTML(v){this.children=[];},textContent:''});
const grid=elt(),stats=elt(),reset=elt(),body=elt(),ctx={console,window:{addEventListener(k,v){listeners[k]=v;}},document:{body,getElementById:(k)=>({grid,stats,reset}[k]),querySelector:(k)=>({'#grid':grid,'#stats':stats,'#reset':reset}[k]),createElement:elt}};
vm.createContext(ctx);
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(match[1],ctx);
assert.equal(grid.children.length,81);assert.equal(body.dataset.cell,x.q.start);
let blocked=false;
for(const [key,delta] of Object.entries({ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9})){
const n=x.q.start+delta;if(n<0||n>=81||x.q.walls.includes(n)||Math.abs(n%9-x.q.start%9)+Math.abs(Math.floor(n/9)-Math.floor(x.q.start/9))!==1){listeners.keydown({key,preventDefault(){}});assert.equal(body.dataset.cell,x.q.start);assert.equal(body.dataset.blocked,1);blocked=true;break;}}
for(let i=1;i<x.path.length;i++){const a=x.path[i-1],b=x.path[i],key={[-1]:'ArrowLeft',[1]:'ArrowRight',[-9]:'ArrowUp',[9]:'ArrowDown'}[b.cell-a.cell];listeners.keydown({key,preventDefault(){}});assert.equal(body.dataset.cell,b.cell);assert.equal(body.dataset.mask,b.mask);}
assert.equal(body.dataset.won,true);assert.equal(body.dataset.moves,x.steps);reset.onclick();assert.equal(body.dataset.won,false);assert.equal(body.dataset.cell,x.q.start);assert.equal(body.dataset.moves,0);
fs.writeFileSync(__dirname+'/R9B_entrypoint_vm_proof.json',JSON.stringify({seed:x.seed,steps:x.steps,keyRelax:x.keyRelax,switchRelax:x.switchRelax,blocked,win:true,reset:true,dom:'minimal DOM simulation in Node vm, not Chromium',browser:'blocked: Chromium executable missing and cloud browser localhost refused'},null,2));
console.log('HTML script entrypoint: 81 cells; keyboard handler, causal path, victory, reset passed (DOM simulation).');

