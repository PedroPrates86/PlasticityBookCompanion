"use strict";
const assert=require("node:assert/strict");require("../assets/constitutive.js");const I=require("../assets/identification-core.js");
const settings={seed:42,noise:0,angles:7,pmax:.4,weights:{sig:1,r:1,tau:1,biax:1,comp:1,hard:1}};
for(const criterion of Object.keys(I.criteria))for(const law of Object.keys(I.laws)){
 let defs=I.schema(criterion,law),truth=I.initial(defs,"target"),ref=I.model(criterion,law,defs,truth),data=I.dataFor(ref,settings).data,ev=I.evaluator(criterion,law,defs,data);
 assert.ok(data.length>30);assert.ok(ev.cost(truth)<1e-14,criterion+" "+law);assert.ok(defs.every((d,i)=>I.encode(d,I.decode(d,truth[i]))>=0));
}
let d=I.schema("Hill","Swift"),x=I.initial(d),t=I.initial(d,"target"),ref=I.model("Hill","Swift",d,t),data=I.dataFor(ref,settings).data,e=I.evaluator("Hill","Swift",d,data),all=d.map((_,i)=>i),opt=I.createOptimizer(e,x,all);
while(!opt.state.done)opt.step();
assert.ok(opt.state.cost<1e-10);assert.ok(opt.state.trace.every((s,i,a)=>i===0||s.cost<=a[i-1].cost));assert.ok(opt.state.x.every((u,i)=>Math.abs(u-t[i])<1e-5));
let partial=I.createOptimizer(e,x,[0,1]);while(!partial.state.done)partial.step();assert.ok(partial.state.x.slice(2).every((v,i)=>v===x[i+2]));assert.ok(partial.state.cost<e.cost(x));assert.ok(I.singular(I.jacobian(e.residual,opt.state.x,all),all.length).every(Number.isFinite));
let noisy={...settings,noise:4};assert.deepEqual(I.dataFor(ref,noisy),I.dataFor(ref,noisy));
console.log("PASS: 56 model combinations, noise-free Hill+Swift recovery, monotonic accepted cost, locked parameters, sensitivity and seeded noise.");
