const assert=require('node:assert/strict');
const F=require('../assets/foundations.js');
const S=require('../assets/stress3d.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
const A=F.tensor([120,40,-30,20,10,50]);
for(let i=0;i<3;i++){let p=S.faceTractions(A,i,1),n=S.faceTractions(A,i,-1);p.forEach((v,j)=>{close(v,A[i][j]);close(v,-n[j])})}
for(let n of [[1,0,0],[0,0,1],[1,1,1],[1,2,-3]]){n=n.map(x=>x/F.norm(n));const p=S.planePolygon(n);assert.ok(p.length>=4&&p.length<=6);p.forEach(v=>{close(F.dot(n,v),0);assert.ok(v.every(x=>Math.abs(x)<=1+1e-9));assert.ok(v.some(x=>Math.abs(Math.abs(x)-1)<1e-9))});}
const Q=S.rightHanded(F.eig(A).vectors);close(F.det(Q),1);const B=F.mul(F.T(Q),F.mul(A,Q));for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j)close(B[i][j],0);
const p=F.stress(A,[0,1,0]);close(F.dot(p.tau,[0,1,0]),0);
console.log('PASS: opposite face tractions, principal frame, clipped arbitrary planes, normal/tangential decomposition.');
