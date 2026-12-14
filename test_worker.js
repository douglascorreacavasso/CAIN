/* Test the same training script as the browser in an isolated JS context. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const C=require('./core'),B=require('./brain');
const state=C.state();B.offer(state,{name:'árvore',kind:'texto',fingerprint:'tree',text:'árvore'});
let checkpoints=0,final=null,last=0;
const box=vm.createContext({performance,console,onmessage:null,postMessage(m){if(m.error)throw Error(m.error);if(m.checkpoint){assert.equal(m.progress,m.checkpoint.simulated);assert(m.progress>last);last=m.progress;checkpoints++;}if(m.done)final=m;}});
box.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(f,'utf8'),box,{filename:f}));
vm.runInContext(fs.readFileSync('train.js','utf8'),box,{filename:'train.js'});
box.onmessage({data:{state:JSON.parse(JSON.stringify(state)),cycles:50000,seed:91}});
assert(final);assert.equal(final.brain.simulated,50000);assert.equal(final.brain.feedback,0);assert.equal(checkpoints,49);assert(Number.isFinite(final.mean));assert.equal(B.brain(state).simulated,0);
console.log(JSON.stringify({cycles:50000,checkpoints,ms:Math.round(final.ms),meanNovelty:final.mean,passed:true}));
