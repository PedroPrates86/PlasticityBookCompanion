const assert=require('node:assert/strict');
const F=require('../assets/foundations.js');
const S=require('../assets/stress3d.js');
const D=require('../assets/strain3d.js');
const T=require('../assets/tensile-rig.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t, a+' != '+b);
for(let [az,el,n] of [[0,90,[0,0,1]],[90,0,[0,1,0]],[0,0,[1,0,0]],[45,-45,[.5,.5,-Math.SQRT1_2]]])S.normalFromAngles(az,el).forEach((a,i)=>near(a,n[i]));
const A=F.tensor([120,40,-30,20,10,50]);
for(let mode of ['fixed','moving']){let Q=S.rotationMatrix(.42,.51,-.37,mode),R=F.T(Q),B=F.mul(R,F.mul(A,F.T(R)));near(F.det(Q),1);near(F.trace(B),F.trace(A));near(F.stress(B,[1,0,0]).J2,F.stress(A,[1,0,0]).J2)}
let p={lx:1,ly:1,lz:1,gxy:0,gxz:0,gyz:0,rotation:Math.PI/2};for(let t of [0,.5,1]){let q=F.strain(D.deformation(p,t));near(q.J,1);near(F.norm(q.green.flat()),0);near(F.norm(q.H.flat()),0)}
p={E:210000,nu:.3,K:650,n:.22,e0:.005,Y0:200,Q:300,b:10,end:.4,A0:30,L0:50};
for(let kind of ['Swift','Ludwik','Voce','Hollomon']){let q=T.buildPath(kind,p);assert.ok(q.interior);near(q.rows[0].dl,0);for(let i=1;i<q.rows.length;i++){let z=q.rows[i];assert.ok(z.dl>q.rows[i-1].dl);near(z.F,z.s*z.A);near(z.nom,z.F/p.A0);near(z.eng,z.dl/p.L0);if(z.neck){let outerS=(z.outerE-q.peak.p)*p.E;near(z.F,outerS*z.outerA,1e-5);assert.ok(z.A<=z.outerA);assert.ok(z.F<=q.peak.F+1e-6)}}}
console.log('PASS: camera plane normals, fixed/moving rotation invariants, strain rigid rotation, tensile equilibrium and continuity.');
