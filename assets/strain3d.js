/* Reference and current material elements, homogeneous deformation. */
(function(root){
'use strict';
const F=root.Foundation,pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const V=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])V.push([x,y,z]);let E=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(V[i].filter((x,k)=>x!==V[j][k]).length===1)E.push([i,j]);
let cfg={yaw:Math.PI/4,pitch:Math.asin(1/Math.sqrt(3)),view:'iso',fraction:1,compare:'overlay',dimensions:true},dispose=null;
const cameras={iso:[Math.PI/4,Math.asin(1/Math.sqrt(3))],xy:[-pi/2,pi/2],xz:[-pi/2,0],yz:[0,0]};
// Chord geometry: directional log strains and tangent of angular change (book §3.1).
// C is the Gram matrix of the three deformed edge vectors. A positive definite C
// is necessary and sufficient for a nondegenerate, orientation-preserving element.
function geometryMatrix(p){
 const l=[p.lx,p.ly,p.lz].map(Math.exp),cor=g=>g/Math.hypot(1,g);
 const a=cor(p.gxy),b=cor(p.gxz),c=cor(p.gyz),d=Math.sqrt(1-a*a),v=(c-a*b)/d,w2=1-b*b-v*v;
 if(!(w2>1e-10))return null;
 return [[l[0],l[1]*a,l[2]*b],[0,l[1]*d,l[2]*v],[0,0,l[2]*Math.sqrt(w2)]];
}
function deformation(p,t=1){
 const B=geometryMatrix(p);if(!B)return null;
 // Interpolate the positive-diagonal triangular map, so det stays positive.
 const A=F.add(F.I(3),F.scale(F.add(B,F.I(3),-1),t));
 return F.mul(F.Rz(t*p.rotation),A);
}
function geometryMeasures(A){
 const cols=F.T(A),l=cols.map(F.norm),e=l.map(Math.log),gamma=(i,j)=>{let cos=Math.max(-1,Math.min(1,F.dot(cols[i],cols[j])/(l[i]*l[j])));return cos/Math.sqrt(Math.max(1e-16,1-cos*cos))};
 const gxy=gamma(0,1),gxz=gamma(0,2),gyz=gamma(1,2);
 return {l,e,gxy,gxz,gyz,D:F.tensor([...e,gyz/2,gxz/2,gxy/2])};
}
function markup(){return '<div class="strain-visual"><div class="strain-figure-bar"><label>Vista<select id="strain-view"><option value="iso">3D (isométrica)</option><option value="xy">Plano Oxy</option><option value="xz">Plano Oxz</option><option value="yz">Plano Oyz</option><option value="free">Livre</option></select></label><label>Configurações<select id="strain-compare"><option value="overlay">Sobrepostas</option><option value="side">Lado a lado</option><option value="deformed">Só deformada</option></select></label><button id="strain-play">▶ Animar</button><button id="strain-reset">Repor vista</button><label class="strain-dim-toggle"><input type="checkbox" id="strain-dimensions" checked> Cotas</label></div><canvas class="strain-canvas" tabindex="0" aria-label="Cubo inicial e cubo deformado. Arraste ou use as teclas de seta para rodar."></canvas><div class="strain-key"><span class="initial-key">Configuração inicial</span><span class="deformed-key">Configuração atual</span><span class="axis-key">Referencial Oxyz</span></div><label class="strain-fraction">Evolução da configuração <output id="strain-percent"></output><input id="strain-fraction" type="range" min="0" max="1" step=".01" value="1"></label><p class="book-note">Altere as deformações lineares ε e de corte γ no painel. Arraste para rodar. As cotas indicam as relações de alongamento l/l₀ (o comprimento inicial vale 1). A animação interpola a transformação homogénea, sem representar uma trajetória constitutiva.</p></div>'}
function mount(container,p,update){
 if(dispose)dispose();let el=typeof container==='string'?document.querySelector(container):container;if(!el)return;let c=el.querySelector('canvas'),v=el.querySelector('#strain-view'),comp=el.querySelector('#strain-compare'),slider=el.querySelector('#strain-fraction'),play=el.querySelector('#strain-play'),dim=el.querySelector('#strain-dimensions'),running=false,frame=0,last=0,drag=null;
 function paint(notify=true){
  if(!el.isConnected)return;let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}let g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const dark=document.documentElement.dataset.theme==='dark',ink=dark?'#dce9e9':'#25383c',ref=dark?'#9caeb2':'#647e85',deformed=dark?'#69dac8':'#087e76',fill=dark?'#69dac829':'#087e7626';
  let A=deformation(p,cfg.fraction),nodes=V.map(x=>F.mv(A,x)),y=cfg.yaw,z=cfg.pitch,n=[Math.cos(y)*Math.cos(z),Math.sin(y)*Math.cos(z),Math.sin(z)],r=[-Math.sin(y),Math.cos(y),0],u=[-Math.sin(z)*Math.cos(y),-Math.sin(z)*Math.sin(y),Math.cos(z)],side=cfg.compare==='side',ext=Math.max(1.7,...V.map(x=>F.norm(F.mv(deformation(p),x)))),scale=Math.min(w/(side?4.7:2.5),h/2.5)/ext*(cfg.dimensions?.80:1);
  function project(p,x){return [x+F.dot(p,r)*scale,h*.48-F.dot(p,u)*scale]}
  function line(a,b,col,ww,dash=[]){g.strokeStyle=col;g.lineWidth=ww;g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([])}
  function face(i,sg){let j=(i+1)%3,k=(i+2)%3;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{let v=[0,0,0];v[i]=sg;v[j]=a;v[k]=b;return F.mv(A,v)})}
  let x0=side?w*.25:w*.50,x1=side?w*.75:w*.50;
  if(cfg.compare!=='deformed')for(let [a,b] of E)line(project(V[a],x0),project(V[b],x0),ref,1.7,[5,4]);
  let faces=[];for(let i=0;i<3;i++)for(let sg of [-1,1]){let cube=face(i,sg);faces.push({p:cube,depth:cube.reduce((s,x)=>s+F.dot(x,n),0)/4})}faces.sort((a,b)=>a.depth-b.depth);
  for(let f of faces){g.beginPath();f.p.forEach((v,i)=>{let pt=project(v,x1);i?g.lineTo(...pt):g.moveTo(...pt)});g.closePath();g.fillStyle=fill;g.fill()}
  for(let [a,b] of E)line(project(nodes[a],x1),project(nodes[b],x1),deformed,2);
  // draw reference again dashed so that the initial cube remains legible
  if(cfg.compare==='overlay')for(let [a,b] of E)line(project(V[a],x0),project(V[b],x0),ref,1.4,[4,5]);
  // Edge dimensions: choose a well-exposed edge for each material direction.
  if(cfg.dimensions){
   const lengths=geometryMeasures(A).l,center=project([0,0,0],x1),used=[];
   function textLabel(axis,value,x,y){
    const parts=[['l',false,true],[axis,true,true],[' / ',false,false],['l',false,true],[axis,true,true],['0',true,false],[' = '+value.toFixed(2),false,false]];
    let widths=parts.map(([t,sub,italic])=>{g.font=(italic?'italic ':'')+(sub?'11':'15')+'px "Times New Roman",serif';return g.measureText(t).width}),total=widths.reduce((a,b)=>a+b,0);
    x=clamp(x-total/2,4,Math.max(4,w-total-4));y=clamp(y,15,h-12);
    g.strokeStyle=dark?'#171e21':'#ffffff';g.lineWidth=4;g.fillStyle=deformed;
    for(let i=0;i<parts.length;i++){let [t,sub,italic]=parts[i];g.font=(italic?'italic ':'')+(sub?'11':'15')+'px "Times New Roman",serif';g.strokeText(t,x,y+(sub?3:0));g.fillText(t,x,y+(sub?3:0));x+=widths[i]}
   }
   for(let axis=0;axis<3;axis++){
    let candidates=E.filter(([a,b])=>V[a][axis]!==V[b][axis]).map(([a,b])=>{
     let p=project(nodes[a],x1),q=project(nodes[b],x1),mid=[(p[0]+q[0])/2,(p[1]+q[1])/2],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy),n=[-dy/Math.max(len,1),dx/Math.max(len,1)];
     if(n[0]*(mid[0]-center[0])+n[1]*(mid[1]-center[1])<0)n=n.map(v=>-v);
     let pos=[mid[0]+n[0]*36,mid[1]+n[1]*36],margin=Math.min(pos[0],w-pos[0],pos[1],h-pos[1]),separation=used.length?Math.min(...used.map(v=>Math.hypot(v[0]-pos[0],v[1]-pos[1]))):90;
     return {p,q,n,len,pos,score:Math.min(90,separation)*.9+Math.min(50,margin)+Math.hypot(mid[0]-center[0],mid[1]-center[1])*.35};
    }).filter(e=>e.len>=25).sort((a,b)=>b.score-a.score);
    if(!candidates.length)continue;
    let {p,q,n,len,pos}=candidates[0],a=p.map((v,i)=>v+20*n[i]),b=q.map((v,i)=>v+20*n[i]),extend=(p,d)=>p.map((v,i)=>v+d*n[i]);
    line(p,extend(p,25),deformed,.8);line(q,extend(q,25),deformed,.8);line(a,b,deformed,1);
    let tangent=[(q[0]-p[0])/len,(q[1]-p[1])/len];
    for(let [tip,sg] of [[a,1],[b,-1]])for(let k of [-1,1])line(tip,tip.map((v,i)=>v+sg*6*tangent[i]+k*3*n[i]),deformed,1);
    textLabel(['x','y','z'][axis],lengths[axis],pos[0],pos[1]+4);used.push(pos);
   }
  }
  if(side){g.font='12px system-ui';g.fillStyle=ref;g.fillText('Inicial',x0-20,h-17);g.fillStyle=deformed;g.fillText('Atual',x1-17,h-17)}
  let o=[55,h-58];for(let i=0;i<3;i++){let e=F.I(3)[i],q=[o[0]+35*F.dot(e,r),o[1]-35*F.dot(e,u)],ang=Math.atan2(q[1]-o[1],q[0]-o[0]);line(o,q,ink,1.5);if(Math.hypot(q[0]-o[0],q[1]-o[1])>2){g.fillStyle=ink;g.beginPath();g.moveTo(...q);g.lineTo(q[0]-7*Math.cos(ang-.5),q[1]-7*Math.sin(ang-.5));g.lineTo(q[0]-7*Math.cos(ang+.5),q[1]-7*Math.sin(ang+.5));g.closePath();g.fill();g.font='italic 15px "Times New Roman",serif';g.fillText(['x','y','z'][i],q[0]+4,q[1]-4)}else{g.font='italic 15px serif';g.fillStyle=ink;g.fillText('⊙'+['x','y','z'][i],o[0]-24,o[1]+20)}}
  slider.value=cfg.fraction;el.querySelector('#strain-percent').textContent=Math.round(100*cfg.fraction)+'%';v.value=cfg.view;comp.value=cfg.compare;dim.checked=cfg.dimensions;play.textContent=running?'Ⅱ Pausar':'▶ Animar';
  if(notify)update(A);
 }
 function pause(){running=false;cancelAnimationFrame(frame);frame=0}
 function tick(t){if(!running||!el.isConnected){pause();return}if(!last)last=t;cfg.fraction=Math.min(1,cfg.fraction+(t-last)/4000);last=t;if(cfg.fraction>=1)pause();paint();if(running)frame=requestAnimationFrame(tick)}
 play.onclick=()=>{if(running){pause();paint(false);return}if(cfg.fraction>=1)cfg.fraction=0;running=true;last=0;frame=requestAnimationFrame(tick);paint()};
 slider.oninput=()=>{pause();cfg.fraction=+slider.value;paint()};v.onchange=()=>{cfg.view=v.value;if(cameras[cfg.view])[cfg.yaw,cfg.pitch]=cameras[cfg.view];paint(false)};comp.onchange=()=>{cfg.compare=comp.value;paint(false)};dim.onchange=()=>{cfg.dimensions=dim.checked;paint(false)};el.querySelector('#strain-reset').onclick=()=>{cfg.view='iso';[cfg.yaw,cfg.pitch]=cameras.iso;paint(false)};
 c.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!drag)return;cfg.view='free';cfg.yaw+=(e.clientX-drag[0])*.009;cfg.pitch=clamp(cfg.pitch+(e.clientY-drag[1])*.009,-1.45,1.45);drag=[e.clientX,e.clientY];paint(false)});for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,()=>drag=null);
 c.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();cfg.view='free';if(e.key==='Home'){cfg.view='iso';[cfg.yaw,cfg.pitch]=cameras.iso}else if(e.key==='ArrowLeft')cfg.yaw-=.13;else if(e.key==='ArrowRight')cfg.yaw+=.13;else cfg.pitch=clamp(cfg.pitch+(e.key==='ArrowUp'?.13:-.13),-1.45,1.45);paint(false)});
 let o=new ResizeObserver(()=>{if(el.isConnected)paint(false);else o.disconnect()});o.observe(c);dispose=()=>{pause();o.disconnect()};paint();
}
root.Strain3D={deformation,geometryMatrix,geometryMeasures,markup,mount};
if(typeof module!=='undefined')module.exports=root.Strain3D;
})(globalThis);

