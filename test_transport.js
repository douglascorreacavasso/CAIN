/* Regression tests for the same native bridge JS, without WebView2. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('native_transport.js','utf8');
function fixture(){
 const w=new EventTarget();w.fetch=async()=>new Response('fallback');
 new Function('window',source)(w);return w;
}
async function run(){
 let w=fixture(),calls=0;
 let pending=w.CAIN_WAIT_FOR_BRIDGE();
 // An early event without the API must not reject the handshake.
 w.dispatchEvent(new Event('pywebviewready'));
 w.pywebview={api:{request:async(path,method,body)=>{calls++;return {status:200,data:{path,method,body}};}}};
 w.dispatchEvent(new Event('pywebviewready'));
 await pending;
 let res=await w.fetch('/api/save',{method:'POST',body:'{}'});
 assert.equal(res.status,200);assert.equal((await res.json()).body,'{}');assert.equal(calls,1);
 assert.equal(await (await w.fetch('asset.txt')).text(),'fallback');
 w=fixture();const ctrl=new AbortController();const task=w.fetch('/api/session',{signal:ctrl.signal});ctrl.abort();
 await assert.rejects(task,{name:'AbortError'});
 w.pywebview={api:{request:async()=>{calls++;return {status:200,data:{}};}}};
 w.dispatchEvent(new Event('pywebviewready'));await w.CAIN_WAIT_FOR_BRIDGE();await Promise.resolve();assert.equal(calls,1);
 w.pywebview.api.request=async()=>({status:undefined});
 await assert.rejects(w.fetch('/api/session'),/Resposta inválida/);
 console.log('native bridge: handshake, cancellation, response validation, fallback — OK');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
