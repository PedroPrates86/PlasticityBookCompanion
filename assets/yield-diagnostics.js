/* Numerical screening only: finite directional samples and homogeneous
 * triangle-inequality checks, not a certificate of convexity or physical admissibility. */
(function(root){
"use strict";
function scan(P,model,p){
 const rows=[],hits={normal:[],shear:[],largeNormal:[],largeShear:[],negativeR:[],largeR:[],poleR:[],undefinedR:[],nondiffR:[]},breakR=new Set();
 const f=s=>P.yieldStress(model,s,p);
 let valid=Number.isFinite(f(P.T(1)))&&Math.abs(f(P.T(1))-1)<1e-8,prev=null;
 for(let i=0;i<=180;i++){
  const a=i/2,z=P.orientation(model,p,a*Math.PI/180),g=z.flow,den=g[2],ng=Math.hypot(...g),ratio=ng>1e-12?Math.abs(den)/ng:0;
  let row=[a,z.sig,z.tau,z.r];rows.push(row);
  if(!Number.isFinite(z.sig)||z.sig<=0)hits.normal.push(a);else if(z.sig>25)hits.largeNormal.push(a);
  if(!Number.isFinite(z.tau)||z.tau<=0)hits.shear.push(a);else if(z.tau>25)hits.largeShear.push(a);
  if(!Number.isFinite(z.r))hits.undefinedR.push(a);
  else{if(z.r<0)hits.negativeR.push(a);if(Math.abs(z.r)>25)hits.largeR.push(a)}
  if(ratio<1e-3){hits.poleR.push(a);breakR.add(i)}
  if(prev&&Number.isFinite(prev.den)&&Number.isFinite(den)&&prev.den*den<0){hits.poleR.push((prev.a+a)/2);breakR.add(i)}
  if(model==="Tresca")hits.nondiffR.push(a);
  prev={den,a};
 }
 let count=0,bad=0,invalid=0,worst=0,seed=9218;
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 for(let t=0;t<480;t++){
  let a=P.dev(Array.from({length:6},()=>2*rand()-1)),b=P.dev(Array.from({length:6},()=>2*rand()-1)),fa=f(a),fb=f(b),fc=f(P.add(a,b));count++;
  if(![fa,fb,fc].every(Number.isFinite)||Math.min(fa,fb)<1e-8||fc<0){invalid++;continue}
  let delta=(fc-fa-fb)/Math.max(1e-10,fa+fb);if(delta>1e-6){bad++;worst=Math.max(worst,delta)}
 }
 return {rows,hits,valid,bad,count,invalid,worst,breakR};
}
const api={scan};if(typeof module!=="undefined")module.exports=api;else root.YieldDiagnostics=api;
})(globalThis);
