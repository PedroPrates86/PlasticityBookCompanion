/* Run with: node validation/constitutive.test.js */
"use strict";
require("../assets/constitutive.js");
const P=globalThis.Plasticity;
const close=(a,b,tol=1e-8)=>{if(!Number.isFinite(a)||Math.abs(a-b)>tol)throw Error(a+" != "+b+" (tol "+tol+")")},assert=(ok,m)=>{if(!ok)throw Error(m)};
let A=[.6,-.3,1.2,.3,-.25,.4],B=P.rotate(P.rotate(A,.7),-.7);A.forEach((v,i)=>close(v,B[i]));close(P.q(A),P.q(P.rotate(A,.8)));close(P.q(A),P.q(P.add(A,[7,7,7,0,0,0])));let eig=P.principal(A);close(eig.reduce((s,x)=>s+x,0),P.tr(A));close(eig.reduce((s,x)=>s+x*x,0),P.dot(A,A)); 
for(let i=0;i<20;i++){let s=[Math.sin(i),Math.cos(i),.2,.1,.2,.3],ref=P.q(s);close(P.yieldStress("Hill",s,P.isoHill),ref);close(P.yieldStress("Hosford",s,{m:2}),ref);close(P.yieldStress("Hosford",s,{m:4}),ref);close(P.yieldStress("Drucker",s,{c:0}),ref);close(P.yieldStress("DruckerL",s,{c:0,Lcoeff:[1,1,1,1,1,1]}),ref);close(P.yieldStress("CPB",s,{a:2,k:0}),ref);close(P.yieldStress("CPB06",s,{a:2,k:0,Ccoeff:[1,1,1,0,0,0,1,1,1]}),ref);close(P.dot(s,P.grad("Hill",s,P.defaultHill)),P.yieldStress("Hill",s,P.defaultHill));close(P.tr(P.grad("Hill",s,P.defaultHill)),0)}
let a=P.tension(P.isoHill,.73,.2).at(-1);close(a.theta,0);close(a.ep,.2);close(P.tension(P.defaultHill,Math.PI/4,.2).at(-1).theta,0);assert(P.tension(P.defaultHill,22.5*Math.PI/180,.2).at(-1).theta>0,"Expected case 1 positive rotation");
for(let i=0;i<20;i++){let b=i*.1;for(let mode of ["free","fixed"]){let z=P.shearState(P.isoHill,b,mode);close(z.x,0);close(z.y,0);close(z.tau,1/Math.sqrt(3));let a=P.shearState(P.defaultHill,b,mode);close(a.g[0],0);if(mode==="fixed")close(a.g[1],0);close(P.dot(P.T(a.x,a.y,a.tau),a.g),1);}}
let bulge=P.bulge(P.isoHill,1,6,50,50,1,.12);close(bulge.l,1);close(bulge.s1,bulge.s2);close(bulge.error,0);let anis=P.bulge(P.defaultHill,.75,6,40,70,1,.12);close(anis.s1/40+anis.s2/70,6/anis.t);let ga=P.hillGrad(P.T(anis.s1,anis.s2),P.defaultHill);close(ga[1]/ga[0],.75);
let p={kind:"Voce",E:210000,nu:.3,y0:200,Q:150,b:10,C:18000,gamma:90},st=P.initial();for(let i=0;i<300;i++){let a=P.uniaxial(st,i<100?.00015:i<200?-.0003:.0003,p);close(a.s[1],0,1e-5);close(a.s[2],0,1e-5);close(P.tr(a.ep),0);assert(a.p>=st.p,"Accumulated p nondecreasing");if(a.dp>0)close(a.res,0,1e-6);st=a}
let perfect={...p,kind:"perfect",C:0,gamma:0},s=P.initial();for(let i=0;i<100;i++)s=P.uniaxial(s,.0002,perfect);close(s.s[0],200,1e-5);let e=P.uniaxial(s,-.00001,perfect);close(e.s[0],200-210000*.00001,1e-4);
let pr={...p,C:15000,gamma:0},v=P.initial();for(let i=0;i<100;i++)v=P.uniaxial(v,.0002,pr);close(v.X[0],2/3*pr.C*v.ep[0],1e-6);
let data=Array.from({length:31},(_,i)=>({x:i*.01,y:650*(.01+i*.01)**.25}));let fit=P.fitSwift(data);close(fit.K,650,1e-5);close(fit.n,.25,1e-7);
console.log("PASS: tensor transformation, eigenvalues, isotropic limits, Euler identity, tension rotation, shear constraints, membrane equilibrium, J2 return mapping, reversal, Prager and Swift fitting.");
const hs={kind:"Hockett",y0:100,Q:200,b:10,aHS:1};close(P.law(hs,.13),P.law({...hs,kind:"Voce"},.13));
