"use strict";
const assert=require("node:assert/strict");require("../assets/constitutive.js");const P=globalThis.Plasticity,S=require("../assets/yield3d.js");
const p={...P.isoHill,m:8,a:4,k:.2,c:0,Lcoeff:[1,1,1,1,1,1],Ccoeff:[1,1,1,0,0,0,1,1,1]};
let count=0;
for(const model of ["VM","Tresca","Hosford","Drucker","Hill","DruckerL","CPB","CPB06"]){
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++){
  const ids=[i,j,k],fun=s=>P.yieldStress(model,s,p),mesh=S.build(fun,ids,48,24);
  assert.ok(mesh.faces.length>0,model+" "+ids);
  for(const a of mesh.vertices.filter(Boolean)){
   const s=P.z();ids.forEach((v,i)=>s[v]=a[i]);
   assert.ok(Math.abs(fun(s)-1)<1e-8,model+" "+ids+" "+fun(s));count++;
  }
  assert.equal(mesh.hydro,ids.every(i=>i<3));
 }
}
assert.equal(S.build(s=>P.q(s),[0,0,1]).faces.length,0);
let h=S.build(s=>P.q(s),[0,1,2],48,24);
for(let i=0;i<h.n;i++){const a=h.vertices[i],b=h.vertices[h.n*h.m+i];assert.ok(Math.abs((b[0]-a[0])-(b[1]-a[1]))<1e-10)}
console.log("PASS: "+count+" surface vertices, eight criteria, all 20 coordinate combinations, hydrostatic extrusion and duplicate-axis validation.");
