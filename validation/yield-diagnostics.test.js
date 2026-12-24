"use strict";
const assert=require("node:assert/strict");require("../assets/constitutive.js");const P=globalThis.Plasticity,D=require("../assets/yield-diagnostics.js");
let v=D.scan(P,"VM",{});assert.equal(v.bad,0);assert.equal(v.invalid,0);assert.equal(v.hits.negativeR.length,0);assert.equal(v.hits.poleR.length,0);assert.equal(v.rows.length,181);
let fake={...P,orientation(_m,_p,a){let den=a-.5;return {sig:a>.7?Infinity:1,tau:1,r:.1/den,flow:[1,.1,den,0,0,0]}}};
let x=D.scan(fake,"VM",{});assert.ok(x.hits.normal.length>0);assert.ok(x.hits.negativeR.length>0);assert.ok(x.hits.poleR.length>0);assert.ok(x.breakR.size>0);
console.log("PASS: isotropic admissibility, negative r, poles and non-finite directional stress alerts.");
