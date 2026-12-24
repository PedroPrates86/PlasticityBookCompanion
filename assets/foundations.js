/* Original educational calculations for chapters 1–4 and 6. MPa, mm, N. */
(function(root){
'use strict';
const I=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j))), T=A=>A[0].map((_,j)=>A.map(r=>r[j])), mul=(A,B)=>A.map(r=>T(B).map(c=>r.reduce((s,x,i)=>s+x*c[i],0))), mv=(A,v)=>A.map(r=>r.reduce((s,x,i)=>s+x*v[i],0)), add=(A,B,sign=1)=>A.map((r,i)=>r.map((x,j)=>x+sign*B[i][j])), scale=(A,k)=>A.map(r=>r.map(x=>k*x)), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), norm=a=>Math.hypot(...a), trace=A=>A.reduce((s,r,i)=>s+r[i],0), det=A=>A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1])-A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0])+A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0]), diag=v=>I(v.length).map((r,i)=>r.map(x=>x*v[i])), sym=A=>scale(add(A,T(A)),.5), Rz=a=>[[Math.cos(a),-Math.sin(a),0],[Math.sin(a),Math.cos(a),0],[0,0,1]];
function eig(A){let D=A.map(r=>r.slice()),V=I(A.length),n=A.length;for(let k=0;k<100*n*n;k++){let p=0,q=1,b=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(D[i][j])>b){b=Math.abs(D[i][j]);p=i;q=j}if(b<1e-13*Math.max(1,...D.flat().map(Math.abs)))break;let a=.5*Math.atan2(2*D[p][q],D[q][q]-D[p][p]),J=I(n);J[p][p]=J[q][q]=Math.cos(a);J[p][q]=Math.sin(a);J[q][p]=-Math.sin(a);D=mul(T(J),mul(D,J));V=mul(V,J)}let order=Array.from({length:n},(_,i)=>i).sort((a,b)=>D[b][b]-D[a][a]);return {values:order.map(i=>D[i][i]),vectors:V.map(r=>order.map(i=>r[i]))}}
function inv(A){let n=A.length,B=A.map((r,i)=>r.concat(I(n)[i]));for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(B[j][i])>Math.abs(B[p][i]))p=j;[B[p],B[i]]=[B[i],B[p]];let d=B[i][i];if(Math.abs(d)<1e-15)throw Error('Matriz singular');B[i]=B[i].map(x=>x/d);for(let j=0;j<n;j++)if(j!==i){let f=B[j][i];B[j]=B[j].map((x,k)=>x-f*B[i][k])}}return B.map(r=>r.slice(n))}
function tensor(v){let [x,y,z,yz,xz,xy]=v;return [[x,xy,xz],[xy,y,yz],[xz,yz,z]]}
function stress(A,n){let e=eig(A),m=trace(A)/3,H=scale(I(3),m),S=add(A,H,-1),J2=dot(S.flat(),S.flat())/2,J3=det(S),q=Math.sqrt(3*J2),trac=mv(A,n),sn=dot(n,trac),tau=trac.map((v,i)=>v-sn*n[i]);return {e,m,H,S,J2,J3,q,trac,sn,tau,I1:trace(A),I2:(trace(A)**2-dot(A.flat(),A.flat()))/2,I3:det(A),lode:J2>1e-14?Math.acos(Math.max(-1,Math.min(1,3*Math.sqrt(3)*J3/(2*J2**1.5))))/3:NaN}}
function strain(F){let C=mul(T(F),F),e=eig(C);if(e.values.some(x=>x<=0)||det(F)<=0)return null;let spectral=fn=>mul(e.vectors,mul(diag(e.values.map(fn)),T(e.vectors))),U=spectral(Math.sqrt),H=spectral(x=>.5*Math.log(x)),R=mul(F,inv(U));return {small:sym(add(F,I(3),-1)),green:scale(add(C,I(3),-1),.5),H,U,R,J:det(F),stretch:e.values.map(Math.sqrt)}}
function compliance(p){let {Ex,Ey,Ez,nxy,nxz,nyz,Gyz,Gxz,Gxy}=p;return [[1/Ex,-nxy/Ex,-nxz/Ex,0,0,0],[-nxy/Ex,1/Ey,-nyz/Ey,0,0,0],[-nxz/Ex,-nyz/Ey,1/Ez,0,0,0],[0,0,0,1/Gyz,0,0],[0,0,0,0,1/Gxz,0],[0,0,0,0,0,1/Gxy]]}
function direction(S,a){let c=Math.cos(a),s=Math.sin(a),v=[c*c,s*s,0,0,0,c*s],e=mv(S,v),ax=e[0]*c*c+e[1]*s*s+e[5]*c*s,lat=e[0]*s*s+e[1]*c*c-e[5]*c*s,shear=2*c*s*(e[1]-e[0])+e[5]*(c*c-s*s),shearLoad=[-2*c*s,2*c*s,0,0,0,c*c-s*s],es=mv(S,shearLoad),gs=2*c*s*(es[1]-es[0])+es[5]*(c*c-s*s);return {E:1/ax,nu:-lat/ax,G:1/gs,coupling:shear}}
function law(kind,p,x){if(kind==='Hollomon')return p.K*x**p.n;if(kind==='Ludwik')return p.Y0+p.K*x**p.n;if(kind==='Swift')return p.K*(p.e0+x)**p.n;if(kind==='Voce')return p.Y0+p.Q*(1-Math.exp(-p.b*x));return NaN}
function hardeningRate(kind,p,x){
 if(kind==='Voce')return p.Q*p.b*Math.exp(-p.b*x);
 if(p.n===0||p.K===0)return 0;
 let y=kind==='Swift'?p.e0+x:x;
 return p.K*p.n*y**(p.n-1);
}
function trueStressRate(kind,p,x){let H=hardeningRate(kind,p,x);return H===Infinity?p.E:H/(1+H/p.E)}
function tensile(kind,p){let rows=[],n=p.end>0?400:0,Y0=law(kind,p,0);if(Y0>0)for(let i=0;i<30;i++){let s=Y0*i/30,e=s/p.E;rows.push({p:0,e,s,eng:Math.expm1(e),nom:s*Math.exp(-2*p.nu*e),A:p.A0*Math.exp(-2*p.nu*e),F:s*p.A0*Math.exp(-2*p.nu*e)})}for(let i=0;i<=n;i++){let x=n?p.end*i/n:0,s=law(kind,p,x),e=x+s/p.E,A=p.A0*Math.exp(-x-2*p.nu*s/p.E);rows.push({p:x,e,s,eng:Math.expm1(e),nom:s*A/p.A0,A,F:s*A})}let imax=rows.reduce((i,r,j)=>r.F>rows[i].F?j:i,0);if(rows[imax].F===0)imax=rows.length-1;return {rows,peak:rows[imax],imax,interior:imax<rows.length-1}}
function fit(kind,rows,e0){let data=rows.filter(r=>r.p>0&&r.s>0);if(data.length<2)return null;let y0=kind==='Ludwik'?rows[0].s:0,pts=data.filter(r=>r.s>y0).map(r=>[Math.log(r.p+(kind==='Swift'?e0:0)),Math.log(r.s-y0)]);if(pts.length<2)return null;let x=pts.reduce((a,r)=>a+r[0],0)/pts.length,y=pts.reduce((a,r)=>a+r[1],0)/pts.length,n=pts.reduce((a,r)=>a+(r[0]-x)*(r[1]-y),0)/pts.reduce((a,r)=>a+(r[0]-x)**2,0),K=Math.exp(y-n*x);return {K,n,Y0:y0,e0}}
function barFE(N,L,E,A0,A1,F){let h=L/N,A=x=>A0+(A1-A0)*x/L,u=[0],s=[],d=0;for(let i=0;i<N;i++){let area=(A(i*h)+A((i+1)*h))/2;d+=F*h/(E*area);u.push(d);s.push(F/area)}let exact=Math.abs(A1-A0)<1e-12?F*L/(E*A0):F*L*Math.log(A1/A0)/(E*(A1-A0));return {u,s,exact,error:Math.abs(d-exact)/Math.max(Math.abs(exact),1e-20),h}}
function bend(E,Y,t,k){let I=t**3/12,M=0,rows=[];for(let i=0;i<600;i++){let z=-t/2+t*(i+.5)/600,s=Math.max(-Y,Math.min(Y,E*k*z));M+=s*z*t/600;rows.push({z,s})}let unloading=M/(E*I),res=k-unloading;return {M,unloading,res,rows:rows.map(r=>({...r,sr:r.s-E*unloading*r.z})),elastic:k<=2*Y/(E*t)}}
function plate(E,nu,t,a,b,m,n){let D=E*t**3/(12*(1-nu**2)),kx=m*Math.PI/a,ky=n*Math.PI/b;return D*(kx*kx+ky*ky)**2/(kx*kx)}
root.Foundation={I,T,mul,mv,add,scale,dot,norm,trace,det,diag,sym,Rz,eig,inv,tensor,stress,strain,compliance,direction,law,hardeningRate,trueStressRate,tensile,fit,barFE,bend,plate};
if(typeof module!=='undefined')module.exports=root.Foundation;
})(globalThis);


