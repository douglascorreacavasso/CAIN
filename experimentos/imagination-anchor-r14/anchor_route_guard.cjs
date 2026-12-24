'use strict';
/** R14 structural candidate. Resolves actual source poles from typed groups;
 * re-expresses ordering in their local axis, rather than hard-coded world X.
 * No learning, ranking, generation, rendering, network or active-session access.
 * The input objects must already be native-validated by the caller. */
const P=o=>[o.x,o.y,o.z],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a),dist=(a,b)=>norm(sub(a,b)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function segDist(a,b,c){const d=sub(b,a),t=clamp(dot(sub(c,a),d)/Math.max(1e-12,dot(d,d)),0,1);return dist(c,a.map((x,i)=>x+t*d[i]));}
function anchorRoute(objects,f,{colors=['#cc4a59','#4389cb','#8a9850'],maxStep=1.10,clearance=.1}={}){
 const abstain=reason=>({pass:false,reason,minClear:null,maxStep:null,anchorKinds:null,ordered:false});
 if(!Array.isArray(objects)||!f?.sources||f.sources.length!==2||!Array.isArray(f.obstacles)||!objects.every(o=>o&&P(o).every(Number.isFinite)))return abstain('invalid_input');
 const find=(k)=>objects.filter(o=>o.color===colors[k]&&o.kind===f.sources[k].roles[0].kind);
 const matches=[find(0),find(1)];if(matches.some(q=>q.length!==1))return abstain('anchor_ambiguous_or_missing');
 const [a,b]=matches.map(q=>P(q[0])),d=sub(b,a),dd=dot(d,d);if(dd<1e-8)return abstain('coincident_anchors');
 const connectors=objects.filter(o=>o.color===colors[2]);if(connectors.length!==6||connectors.some(o=>o.kind!=='line'))return abstain('connector_schema');
 const v=connectors.map(o=>({p:P(o),t:dot(sub(P(o),a),d)/dd})).sort((a,b)=>a.t-b.t);
 const ordered=v.every((q,i)=>q.t>1e-8&&q.t<1-1e-8&&(!i||q.t-v[i-1].t>1e-8));
 const chain=[a,...v.map(x=>x.p),b];
 let max=0,clear=Infinity;
 for(let i=1;i<chain.length;i++){max=Math.max(max,dist(chain[i-1],chain[i]));for(const s of f.obstacles){if(!s||!P(s).every(Number.isFinite)||!Number.isFinite(s.r)||s.r<0)return abstain('invalid_obstacle');clear=Math.min(clear,segDist(chain[i-1],chain[i],P(s))-s.r-clearance);}}
 const pass=ordered&&max<=maxStep+1e-8&&clear>=-1e-8;
 return {pass,reason:pass?'connected':'route_disconnected_or_blocked',minClear:Number.isFinite(clear)?clear:null,maxStep:max,anchorKinds:matches.map(q=>q[0].kind),ordered};
}
module.exports={anchorRoute};

