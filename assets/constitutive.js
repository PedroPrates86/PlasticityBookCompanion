/* Plasticity Book Companion — educational constitutive routines. Tensor order: xx, yy, zz, yz, xz, xy; tensor shear (not engineering shear). */
(function(root){
"use strict";
const z=()=>[0,0,0,0,0,0], add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,k)=>a.map(x=>x*k), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i]*(i<3?1:2),0), tr=a=>a[0]+a[1]+a[2], dev=a=>{let m=tr(a)/3;return a.map((x,i)=>i<3?x-m:x)}, q=a=>Math.sqrt(Math.max(0,1.5*dot(dev(a),dev(a))));
const T=(s=0,y=0,t=0)=>[s,y,0,0,0,t];
function rotate(a,b){let c=Math.cos(b),s=Math.sin(b),[x,y,zz,yz,xz,t]=a;return [c*c*x+s*s*y+2*c*s*t,s*s*x+c*c*y-2*c*s*t,zz,c*yz-s*xz,c*xz+s*yz,(y-x)*c*s+(c*c-s*s)*t]}
function principal(a){let [x,y,w,u,v,t]=a,m=(x+y+w)/3,d=[x-m,y-m,w-m,u,v,t],p=Math.sqrt(dot(d,d)/6);if(p<1e-14)return [m,m,m];let [A,B,C,D,E,F]=mul(d,1/p),det=A*B*C+2*D*E*F-A*D*D-B*E*E-C*F*F,phi=Math.acos(Math.max(-1,Math.min(1,det/2)))/3;return [m+2*p*Math.cos(phi),m+2*p*Math.cos(phi+2*Math.PI/3),m+2*p*Math.cos(phi+4*Math.PI/3)]}
const defaultHill={F:.315,G:.315,H:.685,L:1.5,M:1.5,N:3.766},isoHill={F:.5,G:.5,H:.5,L:1.5,M:1.5,N:1.5};
function hillRaw(a,p){let [x,y,w,u,v,t]=a;return Math.sqrt(Math.max(0,p.F*(y-w)**2+p.G*(w-x)**2+p.H*(x-y)**2+2*(p.L*u*u+p.M*v*v+p.N*t*t)))}
function hillGrad(a,p){let [x,y,w,u,v,t]=a,den=hillRaw(a,p)*Math.sqrt(p.G+p.H);if(den<1e-14)return z();return [(p.G*(x-w)+p.H*(x-y))/den,(p.F*(y-w)+p.H*(y-x))/den,(p.F*(w-y)+p.G*(w-x))/den,p.L*u/den,p.M*v/den,p.N*t/den]}
function transformL(a,p){let [x,y,z,u,v,t]=a,[c1,c2,c3,c4,c5,c6]=p.Lcoeff;return [(c2*(x-z)+c3*(x-y))/3,(c1*(y-z)+c3*(y-x))/3,(c1*(z-y)+c2*(z-x))/3,c4*u,c5*v,c6*t]}
function transformC(a,p){let [x,y,z,u,v,t]=dev(a),[a11,a22,a33,a12,a13,a23,a44,a55,a66]=p.Ccoeff;return [a11*x+a12*y+a13*z,a12*x+a22*y+a23*z,a13*x+a23*y+a33*z,a44*u,a55*v,a66*t]}
function raw(model,a,p={}){if(model==="DruckerL")return raw("Drucker",transformL(a,p),p);if(model==="CPB06"){return principal(transformC(a,p)).reduce((s,x)=>s+Math.max(0,Math.abs(x)-p.k*x)**p.a,0)**(1/p.a)}if(model==="VM")return q(a);if(model==="Hill")return hillRaw(a,p);let e=principal(model==="CPB"?dev(a):a);if(model==="Tresca")return Math.max(...e)-Math.min(...e);if(model==="Hosford")return ((Math.abs(e[0]-e[1])**p.m+Math.abs(e[1]-e[2])**p.m+Math.abs(e[2]-e[0])**p.m)/2)**(1/p.m);if(model==="CPB")return e.reduce((s,x)=>s+Math.max(0,Math.abs(x)-p.k*x)**p.a,0)**(1/p.a);if(model==="Drucker"){let d=dev(a),j2=dot(d,d)/2,[x,y,w,u,v,t]=d,j3=x*y*w+2*u*v*t-x*u*u-y*v*v-w*t*t;return Math.max(0,j2**3-p.c*j3*j3)**(1/6)}throw Error("Unknown criterion")}
function yieldStress(model,a,p={}){return raw(model,a,p)/raw(model,T(1),p)}
function grad(model,a,p={}){if(model==="Hill")return hillGrad(a,p);if(model==="VM"){let Q=q(a);return Q>1e-14?mul(dev(a),1.5/Q):z()}let h=1e-5*Math.max(1,Math.sqrt(dot(a,a)));return a.map((_,i)=>{let b=a.slice(),c=a.slice();b[i]+=h;c[i]-=h;return (yieldStress(model,b,p)-yieldStress(model,c,p))/(2*h*(i<3?1:2))})}
function orientation(model,p,b){let a=rotate(T(1),-b),g=rotate(grad(model,a,p),b),sh=rotate(T(0,0,1),-b);return {sig:1/yieldStress(model,a,p),tau:1/yieldStress(model,sh,p),r:Math.abs(g[2])>1e-10?g[1]/g[2]:NaN,flow:g}}
function tensionRate(b,p){let g=orientation("Hill",p,b).flow;return g[5]/g[0]}
function tension(p,alpha,end,steps=400){let b=alpha,ep=0,work=0,rows=[];for(let i=0;i<=steps;i++){let g=orientation("Hill",p,b),base=orientation("Hill",p,alpha);rows.push({e:i*end/steps,beta:b,theta:b-alpha,ep,work,ratio:g.sig/base.sig,sig:g.sig,r:g.r});if(i===steps)break;let h=end/steps,k=tensionRate(b,p),bm=b+h*k/2,gm=orientation("Hill",p,bm);b+=h*tensionRate(bm,p);ep+=h*gm.sig;work+=h*gm.sig}return rows}
function solve2(a,b,c,d,e,f){let det=a*d-b*c;if(Math.abs(det)<1e-14)throw Error("Singular system");return [(d*e-b*f)/det,(a*f-c*e)/det]}
function shearState(p,b,mode){let normalFlow=s=>rotate(hillGrad(rotate(s,-b),p),b); // gradients normalized by Q: multiply by Q for linear operator
 let lin=s=>mul(normalFlow(s),hillRaw(rotate(s,-b),p)*Math.sqrt(p.G+p.H));
 let A=lin(T(1)),B=lin(T(0,1)),C=lin(T(0,0,1)),x=0,y=0;
 if(mode==="free")x=-C[0]/A[0];if(mode==="fixed")[x,y]=solve2(A[0],B[0],A[1],B[1],-C[0],-C[1]);
 let s=T(x,y,1),scale=1/yieldStress("Hill",rotate(s,-b),p),g=normalFlow(s);
 return {x:x*scale,y:y*scale,tau:scale,g,ratioX:x,ratioY:y};
}
function shear(p,alpha,end,mode,dir=1,steps=400){let rows=[],ep=0;for(let i=0;i<=steps;i++){let e=i*end/steps,b=alpha+dir*e/2,st=shearState(p,b,mode);rows.push({e,beta:b,ep,...st});if(i<steps){let mid=shearState(p,alpha+dir*(e+end/steps/2)/2,mode);ep+=end/steps/(2*mid.g[5])}}return rows}
function bulge(p,strainRatio,pressure,r1,r2,t0,e1){let l=(strainRatio*(p.G+p.H)+p.H)/(p.F+p.H+strainRatio*p.H),t=t0*Math.exp(-(1+strainRatio)*e1),s1=pressure/t/(1/r1+l/r2),s2=l*s1,eq=pressure/t/(1/r1+1/r2);let Y=yieldStress("Hill",T(s1,s2),p),Ye=yieldStress("Hill",T(eq,eq),p);return {l,t,s1,s2,eq,Y,Ye,error:100*(Ye/Y-1)}}
function law(p,e){let x=Math.max(0,e);switch(p.kind){case"perfect":return p.y0;case"linear":return p.y0+p.H*x;case"Swift":return p.K*(Math.pow(p.y0/p.K,1/p.n)+x)**p.n;case"Voce":return p.y0+p.Q*(1-Math.exp(-p.b*x));case"Hockett":return p.y0+p.Q*(1-Math.exp(-p.b*x**p.aHS));case"Ludwik":return p.y0+p.K*x**p.n;case"mixed":return p.y0+p.Q*(1-Math.exp(-p.b*x))+p.H*x;default:throw Error("Unknown hardening law")}}
function elastic(d,E,nu){let G=E/(2*(1+nu)),K=E/(3*(1-2*nu));return add(mul(dev(d),2*G),[K*tr(d),K*tr(d),K*tr(d),0,0,0])}
const initial=()=>({s:z(),X:z(),ep:z(),p:0,e:z(),work:0});
function update(old,de,p){let G=p.E/(2*(1+p.nu)),trial=add(old.s,elastic(de,p.E,p.nu)),st=dev(trial),xi=sub(st,old.X),Y=law(p,old.p);
 if(q(xi)<=Y+1e-9)return {...old,s:trial,e:add(old.e,de),dp:0,res:0};
 let C=p.C||0,g=p.gamma||0;
 let r=d=>q(sub(st,mul(old.X,1/(1+g*d))))-3*G*d-C*d/(1+g*d)-law(p,old.p+d);
 let lo=0,hi=Math.max(q(xi)/(3*G),1e-10);while(r(hi)>0&&hi<10)hi*=2;
 for(let i=0;i<70;i++){let m=(lo+hi)/2;if(r(m)>0)lo=m;else hi=m}
 let dp=(lo+hi)/2,xt=sub(st,mul(old.X,1/(1+g*dp))),n=mul(xt,1.5/q(xt)),dep=mul(n,dp),s=sub(trial,mul(dep,2*G)),X=mul(add(old.X,mul(dep,2*C/3)),1/(1+g*dp));
 return {s,X,p:old.p+dp,ep:add(old.ep,dep),e:add(old.e,de),dp,res:q(sub(s,X))-law(p,old.p+dp),work:old.work+dot(mul(add(old.s,s),.5),dep)};
}
function uniaxial(old,dx,p){let y=-p.nu*dx,w=y,st;for(let i=0;i<15;i++){st=update(old,[dx,y,w,0,0,0],p);let f=st.s[1],g=st.s[2];if(Math.hypot(f,g)<1e-7)return st;let h=1e-7,a=update(old,[dx,y+h,w,0,0,0],p),b=update(old,[dx,y,w+h,0,0,0],p),[dy,dw]=solve2((a.s[1]-f)/h,(b.s[1]-f)/h,(a.s[2]-g)/h,(b.s[2]-g)/h,-f,-g);y+=dy;w+=dw;}throw Error("Transverse stress solve did not converge")}
function fitSwift(data,lo=.05,hi=.6){let solve=n=>{let A=data.map(d=>(.01+d.x)**n),K=data.reduce((s,d,i)=>s+A[i]*d.y,0)/A.reduce((s,a)=>s+a*a,0),cost=data.reduce((s,d,i)=>s+(K*A[i]-d.y)**2,0);return {K,n,cost}};for(let i=0;i<65;i++){let a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;if(solve(a).cost<solve(b).cost)hi=b;else lo=a}return solve((lo+hi)/2)}
root.Plasticity={transformL,transformC,z,add,sub,mul,dot,tr,dev,q,T,rotate,principal,defaultHill,isoHill,hillRaw,hillGrad,yieldStress,grad,orientation,tension,shear,shearState,bulge,law,elastic,initial,update,uniaxial,fitSwift};
})(typeof globalThis!=="undefined"?globalThis:this);