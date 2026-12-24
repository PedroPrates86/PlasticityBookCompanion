/* Reference and current material elements, homogeneous deformation. */
(function(root){
'use strict';
const F=root.Foundation,pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const V=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])V.push([x,y,z]);let E=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(V[i].filter((x,k)=>x!==V[j][k]).length===1)E.push([i,j]);
let cfg={yaw:Math.PI/4,pitch:Math.asin(1/Math.sqrt(3)),view:'iso',fraction:1,compare:'overlay'},dispose=null;
const cameras={iso:[Math.PI/4,Math.asin(1/Math.sqrt(3))],xy:[-pi/2,pi/2],xz:[-pi/2,0],yz:[0,0]};
function deformation(p,t=1){return F.mul(F.Rz(t*p.rotation),[[1+t*(p.lx-1),t*p.gxy,t*p.gxz],[0,1+t*(p.ly-1),t*p.gyz],[0,0,1+t*(p.lz-1)]])}
function markup(){return '<div class="strain-visual"><div class="strain-figure-bar"><label>Vista<select id="strain-view"><option value="iso">3D (isométrica)</option><option value="xy">Plano Oxy</option><option value="xz">Plano Oxz</option><option value="yz">Plano Oyz</option><option value="free">Livre</option></select></label><label>Configurações<select id="strain-compare"><option value="overlay">Sobrepostas</option><option value="side">Lado a lado</option><option value="deformed">Só deformada</option></select></label><button id="strain-play">▶ Animar</button><button id="strain-reset">Repor vista</button></div><canvas class="strain-canvas" tabindex="0" aria-label="Cubo inicial e cubo deformado. Arraste ou use as teclas de seta para rodar."></canvas><div class="strain-key"><span class="initial-key">Configuração inicial</span><span class="deformed-key">Configuração atual</span><span class="axis-key">Referencial Oxyz</span></div><label class="strain-fraction">Evolução da deformação <output id="strain-percent"></output><input id="strain-fraction" type="range" min="0" max="1" step=".01" value="1"></label><p class="book-note">Altere os alongamentos e componentes de corte no painel. Arraste para rodar. A animação interpola a transformação homogénea, sem representar uma trajetória constitutiva.</p></div>'}
function mount(container,p,update){
 if(dispose)dispose();let el=typeof container==='string'?document.querySelector(container):container;if(!el)return;let c=el.querySelector('canvas'),v=el.querySelector('#strain-view'),comp=el.querySelector('#strain-compare'),slider=el.querySelector('#strain-fraction'),play=el.querySelector('#strain-play'),running=false,frame=0,last=0,drag=null;
 function paint(notify=true){
  if(!el.isConnected)return;let w=c.clientWidth,h=c.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}let g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const dark=document.documentElement.dataset.theme==='dark',ink=dark?'#dce9e9':'#25383c',ref=dark?'#9caeb2':'#647e85',deformed=dark?'#69dac8':'#087e76',fill=dark?'#69dac829':'#087e7626';
  let A=deformation(p,cfg.fraction),nodes=V.map(x=>F.mv(A,x)),y=cfg.yaw,z=cfg.pitch,n=[Math.cos(y)*Math.cos(z),Math.sin(y)*Math.cos(z),Math.sin(z)],r=[-Math.sin(y),Math.cos(y),0],u=[-Math.sin(z)*Math.cos(y),-Math.sin(z)*Math.sin(y),Math.cos(z)],side=cfg.compare==='side',ext=Math.max(1.7,...V.map(x=>F.norm(F.mv(deformation(p),x)))),scale=Math.min(w/(side?4.7:2.5),h/2.5)/ext;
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
  if(side){g.font='12px system-ui';g.fillStyle=ref;g.fillText('Inicial',x0-20,h-17);g.fillStyle=deformed;g.fillText('Atual',x1-17,h-17)}
  let o=[55,h-58];for(let i=0;i<3;i++){let e=F.I(3)[i],q=[o[0]+35*F.dot(e,r),o[1]-35*F.dot(e,u)],ang=Math.atan2(q[1]-o[1],q[0]-o[0]);line(o,q,ink,1.5);if(Math.hypot(q[0]-o[0],q[1]-o[1])>2){g.fillStyle=ink;g.beginPath();g.moveTo(...q);g.lineTo(q[0]-7*Math.cos(ang-.5),q[1]-7*Math.sin(ang-.5));g.lineTo(q[0]-7*Math.cos(ang+.5),q[1]-7*Math.sin(ang+.5));g.closePath();g.fill();g.font='italic 15px "Times New Roman",serif';g.fillText(['x','y','z'][i],q[0]+4,q[1]-4)}else{g.font='15px serif';g.fillStyle=ink;g.fillText('⊙'+['x','y','z'][i],o[0]-24,o[1]+20)}}
  slider.value=cfg.fraction;el.querySelector('#strain-percent').textContent=Math.round(100*cfg.fraction)+'%';v.value=cfg.view;comp.value=cfg.compare;play.textContent=running?'Ⅱ Pausar':'▶ Animar';
  if(notify)update(A);
 }
 function pause(){running=false;cancelAnimationFrame(frame);frame=0}
 function tick(t){if(!running||!el.isConnected){pause();return}if(!last)last=t;cfg.fraction=Math.min(1,cfg.fraction+(t-last)/4000);last=t;if(cfg.fraction>=1)pause();paint();if(running)frame=requestAnimationFrame(tick)}
 play.onclick=()=>{if(running){pause();paint(false);return}if(cfg.fraction>=1)cfg.fraction=0;running=true;last=0;frame=requestAnimationFrame(tick);paint()};
 slider.oninput=()=>{pause();cfg.fraction=+slider.value;paint()};v.onchange=()=>{cfg.view=v.value;if(cameras[cfg.view])[cfg.yaw,cfg.pitch]=cameras[cfg.view];paint(false)};comp.onchange=()=>{cfg.compare=comp.value;paint(false)};el.querySelector('#strain-reset').onclick=()=>{cfg.view='iso';[cfg.yaw,cfg.pitch]=cameras.iso;paint(false)};
 c.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!drag)return;cfg.view='free';cfg.yaw+=(e.clientX-drag[0])*.009;cfg.pitch=clamp(cfg.pitch+(e.clientY-drag[1])*.009,-1.45,1.45);drag=[e.clientX,e.clientY];paint(false)});for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,()=>drag=null);
 c.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();cfg.view='free';if(e.key==='Home'){cfg.view='iso';[cfg.yaw,cfg.pitch]=cameras.iso}else if(e.key==='ArrowLeft')cfg.yaw-=.13;else if(e.key==='ArrowRight')cfg.yaw+=.13;else cfg.pitch=clamp(cfg.pitch+(e.key==='ArrowUp'?.13:-.13),-1.45,1.45);paint(false)});
 let o=new ResizeObserver(()=>{if(el.isConnected)paint(false);else o.disconnect()});o.observe(c);dispose=()=>{pause();o.disconnect()};paint();
}
root.Strain3D={deformation,markup,mount};
if(typeof module!=='undefined')module.exports=root.Strain3D;
})(globalThis);
