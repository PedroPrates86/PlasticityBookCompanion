/* Material Identification Lab: independent normalized yielding and isotropic hardening.
 * All parameters of the optimizer are bounded in [0,1]; integer exponents are user-selected.
 * No external dependencies. */
(function(root){
"use strict";
const P=root.Plasticity;
const param=(key,label,lo,hi,initial,target,opts={})=>({key,label,lo,hi,initial,target,...opts});
const log=(k,l,a,b,x,t)=>param(k,l,a,b,x,t,{log:true});
const int=(k,l,a,b,x,t)=>param(k,l,a,b,x,t,{integer:true});
const criteria={
 VM:{name:"von Mises",params:[],make:()=>({})},
 Tresca:{name:"Tresca",params:[],make:()=>({})},
 Hill:{name:"Hill’48",params:[log("fh","F/H",.08,4,1,.46),log("gh","G/H",.08,4,1,.61),log("nh","N/H",.3,12,3,5.5)],make:d=>{let H=1/(1+d.gh);return {...P.isoHill,F:d.fh*H,G:d.gh*H,H,N:d.nh*H}}},
 Hosford:{name:"Hosford",params:[int("m","m",2,20,8,8)],make:d=>({m:d.m})},
 Drucker:{name:"Drucker",params:[param("c","c",-3.375,2.25,0,1.3)],make:d=>({c:d.c})},
 DruckerL:{name:"Drucker + L",params:[param("c","c",-3.375,2.25,0,.8),log("l1","C1",.2,3,1,.85),log("l2","C2",.2,3,1,1.22),log("l6","C6",.2,3,1,1.4)],make:d=>({c:d.c,Lcoeff:[d.l1,d.l2,1,1,1,d.l6]})},
 CPB:{name:"CPB isotrópico",params:[int("a","a",2,12,4,4),param("k","k",-.8,.8,0,.22)],make:d=>({a:d.a,k:d.k})},
 CPB06:{name:"CPB06 ortotrópico",params:[int("a","a",2,12,4,4),param("k","k",-.8,.8,0,.18),log("c22","C22",.25,3,1,1.15),log("c33","C33",.25,3,1,.88),param("c12","C12",-.65,.65,0,-.08),param("c13","C13",-.65,.65,0,.12),param("c23","C23",-.65,.65,0,.05),log("c66","C66",.25,3,1,1.4)],make:d=>({a:d.a,k:d.k,Ccoeff:[1,d.c22,d.c33,d.c12,d.c13,d.c23,1,1,d.c66]})}
};
const y0=()=>log("y0","Y₀ [MPa]",40,1000,220,260), K=()=>log("K","K [MPa]",80,2500,480,750), n=()=>param("n","n",.05,.8,.32,.2), H=()=>log("H","H [MPa]",10,6000,800,1300), Q=()=>log("Q","Q [MPa]",10,1500,130,220), b=()=>log("b","b",.2,80,5,12);
const laws={
 perfect:{name:"Perfeitamente plástico",params:[y0()],equation:"Y = Y₀"},
 linear:{name:"Linear",params:[y0(),H()],equation:"Y = Y₀ + Hp"},
 Swift:{name:"Swift",params:[K(),log("e0","ε₀",.0001,.15,.025,.008),n()],equation:"Y = K (ε₀ + p)ⁿ"},
 Ludwik:{name:"Ludwik",params:[y0(),K(),n()],equation:"Y = Y₀ + K pⁿ"},
 Voce:{name:"Voce",params:[y0(),Q(),b()],equation:"Y = Y₀ + Q[1 − exp(−bp)]"},
 Hockett:{name:"Hockett–Sherby",params:[y0(),Q(),b(),param("aHS","a",.2,1,.85,.6)],equation:"Y = Y₀ + Q[1 − exp(−b pᵃ)]"},
 mixed:{name:"Voce + linear",params:[y0(),Q(),b(),H()],equation:"Y = Y₀ + Q[1 − exp(−bp)] + Hp"}
};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function encode(d,v){return clamp(d.log?Math.log(v/d.lo)/Math.log(d.hi/d.lo):(v-d.lo)/(d.hi-d.lo))}
function decode(d,u){let a=clamp(u),v=d.log?d.lo*Math.pow(d.hi/d.lo,a):d.lo+(d.hi-d.lo)*a;return d.integer?Math.round(v):v}
function schema(criterion,law){return [...criteria[criterion].params.map(d=>({...d,group:"yield",id:"y_"+d.key})),...laws[law].params.map(d=>({...d,group:"hard",id:"h_"+d.key}))]}
function values(defs,x){let y={},h={};defs.forEach((d,i)=>(d.group==="yield"?y:h)[d.key]=decode(d,x[i]));return {y,h}}
function initial(defs,kind="initial"){return defs.map(d=>encode(d,d[kind]))}
function model(criterion,law,defs,x){
 const {y,h}=values(defs,x),p=criteria[criterion].make(y);
 return {criterion,law,p,h:{...h,kind:law}};
}
function hard(m,p){return m.law==="Swift"?m.h.K*(m.h.e0+p)**m.h.n:P.law(m.h,p)}
function predict(m,d){
 if(d.type==="hard")return hard(m,d.a);
 if(d.type==="biax")return 1/P.yieldStress(m.criterion,P.T(1,1),m.p);
 let a=d.a*Math.PI/180;
 if(d.type==="r")return P.orientation(m.criterion,m.p,a).r;
 let stress=d.type==="tau"?P.T(0,0,1):d.type==="comp"?P.T(-1):P.T(1);
 return 1/P.yieldStress(m.criterion,P.rotate(stress,-a),m.p);
}
function rng(seed){let s=seed>>>0;return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
function dataFor(reference,settings){
 let data=[],angles=settings.angles===2?[0,90]:settings.angles===3?[0,45,90]:[0,15,30,45,60,75,90],random=rng(settings.seed);
 function add(type,as){let w=settings.weights[type]||0;if(w<=0)return;for(let a of as)data.push({type,a,w:w/as.length})}
 add("sig",angles);add("r",angles);add("tau",[0,45,90]);add("biax",[0]);add("comp",angles);
 add("hard",Array.from({length:31},(_,i)=>settings.pmax*i/30));
 for(let d of data){d.exact=predict(reference,d);d.y=d.exact*(1+settings.noise/100*(2*random()-1))}
 let omitted=data.filter(d=>!Number.isFinite(d.y)).length;data=data.filter(d=>Number.isFinite(d.y));
 // Weights are averages within each family, even if a singular reference r was discarded.
 let ns={};for(let d of data)ns[d.type]=(ns[d.type]||0)+1;
 let scale=Math.max(1,...data.filter(d=>d.type==="hard").map(d=>Math.abs(d.y)));
 for(let d of data){d.w=(settings.weights[d.type]||0)/ns[d.type];d.scale=d.type==="hard"?scale:d.type==="r"?Math.max(1,Math.abs(d.y)):1}
 return {data,omitted};
}
function evaluator(criterion,law,defs,data){
 let residual=x=>{let m=model(criterion,law,defs,x),r=data.map(d=>Math.sqrt(d.w)*(predict(m,d)-d.y)/d.scale);return r.every(Number.isFinite)&&r.every(a=>Math.abs(a)<1e8)?r:null};
 let cost=x=>{let r=residual(x);return r?dot(r,r)/2:Infinity};return {residual,cost};
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), norm=a=>Math.hypot(...a);
function jacobian(residual,x,free){
 let r=residual(x);if(!r)return null;
 let cols=free.map(j=>{let a=x.slice(),b=x.slice();a[j]=clamp(a[j]+1e-4);b[j]=clamp(b[j]-1e-4);let ra=residual(a),rb=residual(b);if(!ra&&!rb)return r.map(()=>0);if(!ra){ra=r;a[j]=x[j]}if(!rb){rb=r;b[j]=x[j]}let h=a[j]-b[j];return h>1e-12?r.map((_,i)=>(ra[i]-rb[i])/h):r.map(()=>0)});
 return r.map((_,i)=>cols.map(c=>c[i]));
}
function normal(J,n){return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>J.reduce((s,r)=>s+r[i]*r[j],0)))}
function solve(A,b){
 let n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];let d=M[i][i];if(Math.abs(d)<1e-14)return null;M[i]=M[i].map(x=>x/d);for(let j=0;j<n;j++)if(j!==i){let t=M[j][i];M[j]=M[j].map((x,k)=>x-t*M[i][k])}}
 let x=M.map(r=>r[n]);return x.every(Number.isFinite)?x:null;
}
function singular(J,n){
 let A=normal(J,n);for(let it=0;it<Math.max(1,50*n*n);it++){let p=0,q=0,max=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(A[i][j])>max){p=i;q=j;max=Math.abs(A[i][j])}if(max<1e-12)break;
  let t=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]),c=Math.cos(t),s=Math.sin(t),B=A.map(r=>r.slice());for(let i=0;i<n;i++){B[i][p]=c*A[i][p]-s*A[i][q];B[i][q]=s*A[i][p]+c*A[i][q]}A=B.map(r=>r.slice());for(let i=0;i<n;i++){A[p][i]=c*B[p][i]-s*B[q][i];A[q][i]=s*B[p][i]+c*B[q][i]}}
 return A.map((r,i)=>Math.sqrt(Math.max(0,r[i]))).sort((a,b)=>b-a);
}
function createOptimizer(ev,x,free,method="lm"){
 let state={x:x.slice(),cost:ev.cost(x),lambda:.01,iter:0,done:false,message:"",trace:[{x:x.slice(),cost:ev.cost(x),accepted:true}]};
 function stop(message){state.done=true;state.message=message;return state}
 function step(){
  if(state.done)return state;if(!free.length)return stop("Nenhum parâmetro contínuo livre.");if(!Number.isFinite(state.cost))return stop("Estimativa inicial inadmissível. Ajuste os parâmetros.");
  let r=ev.residual(state.x),J=jacobian(ev.residual,state.x,free),A=normal(J,free.length),g=free.map((_,i)=>J.reduce((s,row,j)=>s+row[i]*r[j],0));
  let pg=g.map((v,i)=>state.x[free[i]]<1e-10&&v>0||state.x[free[i]]>1-1e-10&&v<0?0:v);
  if(norm(pg)<1e-8)return stop("Gradiente projetado pequeno (convergência local).");
  // Active bounds are removed from the linearized system.
  let active=pg.map((v,i)=>v===0&&g[i]!==0?i:-1).filter(i=>i>=0);
  for(let i of active){for(let j=0;j<A.length;j++)A[i][j]=A[j][i]=0;A[i][i]=1;g[i]=0}
  if(method==="lm")for(let i=0;i<A.length;i++)A[i][i]+=state.lambda*Math.max(A[i][i],1e-7);
  let d=solve(A,g.map(a=>-a));if(!d)return stop("Sistema singular. Fixe parâmetros ou use Levenberg–Marquardt.");
  let alpha=1,trial,cost,delta;while(true){trial=state.x.slice();free.forEach((j,i)=>trial[j]=clamp(state.x[j]+alpha*d[i]));delta=norm(trial.map((v,i)=>v-state.x[i]));cost=ev.cost(trial);if(method==="lm"||cost<state.cost||alpha<1e-6)break;alpha*=.5}
  let before=state.cost,accepted=cost<before;
  if(accepted){state.x=trial;state.cost=cost;state.lambda=Math.max(1e-10,state.lambda/3)}else state.lambda=Math.min(1e12,state.lambda*10);
  state.iter++;state.trace.push({x:state.x.slice(),cost:state.cost,accepted,trial:trial.slice(),trialCost:cost});
  if(accepted&&(delta<1e-7||Math.abs(before-cost)<1e-13*Math.max(1,before)))return stop("Variação da solução pequena (convergência local).");
  if(!accepted&&(state.lambda>=1e12||method!=="lm"))return stop("Sem redução adicional da função objetivo.");
  if(state.iter>=150)return stop("Limite de 150 iterações.");return state;
 }
 return {state,step};
}
const api={criteria,laws,schema,encode,decode,initial,model,predict,hard,rng,dataFor,evaluator,jacobian,singular,createOptimizer};
if(typeof module!=="undefined")module.exports=api;else root.Identification=api;
})(globalThis);
