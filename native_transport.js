/* CAIN 0.4.6 — wait for native bridge before starting API timeouts. */
(function(){
 const fallback=window.fetch.bind(window);
 let bridge;
 function ready(){
  if(typeof window.pywebview?.api?.request==='function')return Promise.resolve(window.pywebview.api);
  if(!bridge)bridge=new Promise((resolve,reject)=>{
   let timer=null, poll=null;
   const cleanup=()=>{clearTimeout(timer);clearInterval(poll);window.removeEventListener('pywebviewready',check);};
   function check(){
    if(typeof window.pywebview?.api?.request==='function'){
     cleanup();resolve(window.pywebview.api);
    }
   }
   window.addEventListener('pywebviewready',check);
   poll=setInterval(check,100);
   timer=setTimeout(()=>{cleanup();reject(new Error('Ponte desktop não respondeu em 20 segundos. Execute DIAGNOSTICO_WINDOWS.bat.'));},20000);
   check();
  }).catch(e=>{bridge=null;throw e;});
  return bridge;
 }
 window.CAIN_WAIT_FOR_BRIDGE=ready;
 window.fetch=async function(path,options={}){
  if(typeof path!=='string'||!path.startsWith('/api/'))return fallback(path,options);
  const signal=options.signal;
  let rejectAbort;
  const abort=()=>rejectAbort(new DOMException('Operação cancelada','AbortError'));
  if(signal?.aborted)throw new DOMException('Operação cancelada','AbortError');
  const cancelled=new Promise((_,reject)=>{rejectAbort=reject;});
  signal?.addEventListener('abort',abort,{once:true});
  try{
   const task=ready().then(api=>{
    if(signal?.aborted)throw new DOMException('Operação cancelada','AbortError');
    return api.request(path,options.method||'GET',options.body||'');
   });
   const result=await (signal?Promise.race([task,cancelled]):task);
   if(!result||!Number.isInteger(result.status)||result.status<200||result.status>599||!Object.prototype.hasOwnProperty.call(result,'data'))throw new Error('Resposta inválida da ponte desktop');
   return new Response(JSON.stringify(result.data),{status:result.status,headers:{'Content-Type':'application/json'}});
  }finally{signal?.removeEventListener('abort',abort);}
 };
})();
