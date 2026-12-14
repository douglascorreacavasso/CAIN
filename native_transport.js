/* Native desktop adapter, loaded before app.js. No HTTP requests for local APIs. */
(function(){
 const fallback=window.fetch.bind(window);
 let bridge;
 function ready(){
  if(window.pywebview?.api?.request)return Promise.resolve(window.pywebview.api);
  if(!bridge)bridge=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{window.removeEventListener('pywebviewready',onReady);reject(new Error('Ponte desktop indisponível'));},12000);
   function onReady(){clearTimeout(timer);if(window.pywebview?.api?.request)resolve(window.pywebview.api);else reject(new Error('Ponte desktop incompleta'));}
   window.addEventListener('pywebviewready',onReady,{once:true});
  }).catch(e=>{bridge=null;throw e;});
  return bridge;
 }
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
   return new Response(JSON.stringify(result.data),{status:result.status,headers:{'Content-Type':'application/json'}});
  }finally{signal?.removeEventListener('abort',abort);}
 };
})();
