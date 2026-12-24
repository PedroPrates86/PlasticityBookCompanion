const assert=require('node:assert/strict');
const F=require('../assets/foundations.js');
const S=require('../assets/stress3d.js');
const D=require('../assets/strain3d.js');
const T=require('../assets/tensile-rig.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t, a+' != '+b);
for(let [az,el,n] of [[0,90,[0,0,1]],[90,0,[0,1,0]],[0,0,[1,0,0]],[45,-45,[.5,.5,-Math.SQRT1_2]]])S.normalFromAngles(az,el).forEach((a,i)=>near(a,n[i]));
const A=F.tensor([120,40,-30,20,10,50]);
for(let mode of ['fixed','moving']){let Q=S.rotationMatrix(.42,.51,-.37,mode),R=F.T(Q),B=F.mul(R,F.mul(A,F.T(R)));near(F.det(Q),1);near(F.trace(B),F.trace(A));near(F.stress(B,[1,0,0]).J2,F.stress(A,[1,0,0]).J2)}
let p={lx:0,ly:0,lz:0,gxy:0,gxz:0,gyz:0,rotation:Math.PI/2};for(let t of [0,.5,1]){let q=F.strain(D.deformation(p,t));near(q.J,1);near(F.norm(q.green.flat()),0);near(F.norm(q.H.flat()),0)}
p={E:210000,nu:.3,K:650,n:.22,e0:.005,Y0:200,Q:300,b:10,end:.4,A0:30,L0:50};
for(let kind of ['Swift','Ludwik','Voce','Hollomon']){let q=T.buildPath(kind,p);assert.ok(q.interior);near(q.rows[0].dl,0);for(let i=1;i<q.rows.length;i++){let z=q.rows[i];assert.ok(z.dl>q.rows[i-1].dl);near(z.F,z.s*z.A);near(z.nom,z.F/p.A0);near(z.eng,z.dl/p.L0);if(z.neck){let outerS=(z.outerE-q.peak.p)*p.E;near(z.F,outerS*z.outerA,1e-5);assert.ok(z.A<=z.outerA);assert.ok(z.F<=q.peak.F+1e-6)}}}
console.log('PASS: camera plane normals, fixed/moving rotation invariants, strain rigid rotation, tensile equilibrium and continuity.');
// Check actual axes, not merely invariants: use a nontrivial starting frame.
const Q0=S.rotationMatrix(.8,-.4,.7,'moving');
for(const axis of ['x','y','z']){
 const e=F.I(3)['xyz'.indexOf(axis)],qaxis=F.mv(Q0,e);
 for(const a of [-1.1,.37,Math.PI/2]){
  const M=S.incrementRotation(Q0,axis,a,'moving'),W=S.incrementRotation(Q0,axis,a,'fixed');
  F.mv(M,e).forEach((v,i)=>near(v,qaxis[i])); // moving axis stays fixed
  F.mv(F.mul(W,F.T(Q0)),e).forEach((v,i)=>near(v,e[i])); // fixed axis stays fixed
  const rel=F.mul(M,F.T(Q0));F.mv(rel,qaxis).forEach((v,i)=>near(v,qaxis[i]));
  near(F.det(M),1);near(F.det(W),1);
  F.mul(F.T(M),M).flat().forEach((v,i)=>near(v,F.I(3).flat()[i]));
 }
}
let base=F.I(3);base=S.incrementRotation(base,'x',Math.PI/2,'moving');let after=S.incrementRotation(base,'y',Math.PI/2,'moving');
F.mv(after,[0,1,0]).forEach((v,i)=>near(v,[0,0,1][i]));
F.mv(after,[1,0,0]).forEach((v,i)=>near(v,[0,1,0][i]));
for(let kind of ['Swift','Ludwik','Voce','Hollomon'])for(let end of [0,.001,2]){
 let path=T.buildPath(kind,{...p,end});assert.ok(path.rows.every(z=>Object.values(z).every(v=>typeof v!=='number'||Number.isFinite(v))));
 for(let i=1;i<path.rows.length;i++)assert.ok(path.rows[i].dl>=path.rows[i-1].dl);
}
for(let kind of ['Swift','Ludwik','Voce','Hollomon']){let path=T.buildPath(kind,{...p,K:0,Y0:0,Q:0,n:0,e0:0,b:0,end:2});assert.ok(!path.interior);assert.ok(path.rows.every(z=>z.F===0&&Number.isFinite(z.dl)))}
console.log('PASS: incremental moving and fixed axes, 90° counterexample, tensile zero and extended endpoints.');
// Three-slider event sequences: a change is an increment, not a reconstruction from Euler angles.
for(let mode of ['fixed','moving']){
 let st={Q:F.I(3),mode,values:[0,0,0],axis:null};
 st=S.advanceRotationControls(st,[90,0,0],mode);st=S.advanceRotationControls(st,[90,90,0],mode);
 let before=st.Q,axis=S.axisDirection(before,'x',mode);
 st=S.advanceRotationControls(st,[83,90,0],mode);
 let delta=F.mul(st.Q,F.T(before));F.mv(delta,axis).forEach((v,i)=>near(v,axis[i]));
 const expected=S.incrementRotation(before,'x',-7*Math.PI/180,mode);st.Q.flat().forEach((v,i)=>near(v,expected.flat()[i]));
 let unchanged=S.advanceRotationControls(st,[83,90,0],mode);unchanged.Q.flat().forEach((v,i)=>near(v,st.Q.flat()[i]));
 let switched=S.advanceRotationControls(st,[83,90,0],mode==='fixed'?'moving':'fixed');assert.deepEqual(switched.values,[0,0,0]);switched.Q.flat().forEach((v,i)=>near(v,st.Q.flat()[i]));
}
console.log('PASS: three sliders update the current axis, mode switch preserves orientation.');
// The book's controls prescribe edge length ratios and tangent of angular change,
// not the raw entries of the displacement gradient. Check all six simultaneously.
for(const rotation of [0,.82,-1.3]){
 const input={lx:.21,ly:-.17,lz:.1,gxy:.35,gxz:-.2,gyz:.42,rotation};
 const A=D.deformation(input),g=D.geometryMeasures(A);
 [input.lx,input.ly,input.lz].forEach((v,i)=>near(v,g.e[i]));
 for(const k of ['gxy','gxz','gyz'])near(input[k],g[k]);
 near(g.D[0][1],input.gxy/2);near(g.D[0][2],input.gxz/2);near(g.D[1][2],input.gyz/2);
 for(let t=0;t<=1;t+=.05)assert.ok(F.det(D.deformation(input,t))>0);
 const q=F.strain(A),unrotated=F.strain(D.deformation({...input,rotation:0}));q.green.flat().forEach((v,i)=>near(v,unrotated.green.flat()[i]));
}
assert.equal(D.geometryMatrix({lx:0,ly:0,lz:0,gxy:-.8,gxz:-.8,gyz:-.8}),null);
for(let eps of [0,.2,.6,1]){let angle=2*Math.atan(Math.tanh(eps));near(Math.atanh(Math.tan(angle/2)),eps)}
console.log('PASS: book strain geometry, all six components, angular compatibility, finite strain objectivity.');
