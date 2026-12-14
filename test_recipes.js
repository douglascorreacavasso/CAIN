const assert=require('node:assert/strict'),C=require('./core'),B=require('./brain');
const s=C.state(),random=C.rng(922),cells=Array.from({length:36},(_,i)=>i<18?'#ff0000':'#0000ff'),src={name:'imagem.png',kind:'image/png',fingerprint:'pic',cells,palette:['#ff0000','#0000ff']};
B.offer(s,src);let seen=new Set(),mosaics=0,ignored=0;
for(let i=0;i<2000;i++){
 const d=B.decide(s,random);let p=C.procedural(s,d),a=B.commit(s,p,d,'test');seen.add(a.recipe);
 if(a.recipe==='mosaico') {mosaics++;assert.equal(a.preview.length,36);assert(a.preview.slice(0,18).every(o=>o.color==='#ff0000'&&o.y>0));assert(a.preview.slice(18).every(o=>o.color==='#0000ff'&&o.y<0));assert.equal(a.source,src.name);}
 if(!d.source){ignored++;assert.equal(a.source,null);assert.notEqual(a.recipe,'mosaico');}
 assert(a.preview.length<=40);
}
assert.equal(seen.size,C.RECIPES.length);assert(mosaics&&ignored);const k=s.last.recipe, before=s.brain.recipeStats[k].mean;B.feedback(s,1);assert(s.brain.recipeStats[k].mean>before);const copy=B.fork(s);assert.deepEqual(copy.brain.recipeStats,s.brain.recipeStats);copy.brain.recipeStats[k].mean=-1;assert.notEqual(copy.brain.recipeStats[k].mean,s.brain.recipeStats[k].mean);assert(Object.values(s.brain.nodes).some(n=>n.type==='recipe'));console.log(JSON.stringify({cycles:2000,recipes:[...seen],mosaics,ignored,feedback:true,inheritance:true}));
