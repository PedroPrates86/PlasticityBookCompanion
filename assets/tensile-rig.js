/* Educational virtual tensile machine, no experimental data. */
(function(root){
'use strict';
const F=root.Foundation, U=root.UI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function buildPath(kind,p){
 const q=F.tensile(kind,p),f=.25,peak=q.peak;
 let rows=q.rows.slice(0,q.imax+1).map(z=>({...z,dl:z.eng*p.L0,localE:z.e,outerE:z.e,outerA:z.A,neck:false}));
 // Simple two-zone continuation: the centre continues plastically; outer
 // zone is elastically unloaded at fixed plastic strain, at the same force.
 if(q.interior)for(let z of q.rows.slice(q.imax+1)){
   let lo=0,hi=peak.s;for(let k=0;k<52;k++){let s=(lo+hi)/2,force=s*p.A0*Math.exp(-peak.p-2*p.nu*s/p.E);if(force>z.F)hi=s;else lo=s}
   let outerS=(lo+hi)/2,outerE=peak.p+outerS/p.E,outerA=p.A0*Math.exp(-peak.p-2*p.nu*outerS/p.E),eng=f*Math.expm1(z.e)+(1-f)*Math.expm1(outerE),dl=eng*p.L0;
   if(dl>rows.at(-1).dl)rows.push({...z,e:Math.log1p(eng),eng,dl,localE:z.e,outerE,outerA,neck:true});
 }
 return {...q,rows,peak:rows[q.imax],end:rows.at(-1).dl,yieldDL:rows.filter(x=>x.p===0).at(-1)?.dl||0,f};
}
// Transformation of a single measured point, following book Eqs. (1.2)–(1.3).
// The engineering quantities remain valid after necking; the real curve
// obtained from global elongation and volume conservation does not.
function curvePoint(z,p){
 const e=z.dl/p.L0,nom=z.F/p.A0,eps=Math.log1p(e);
 return {dl:z.dl,F:z.F,e,nom,eps,uniform:!z.neck,
  areaEstimate:z.neck?null:p.A0/(1+e),
  stressConverted:z.neck?null:nom*(1+e),
  areaModel:z.A,stressModel:z.F/z.A,localE:z.localE};
}
function sample(rows,dl){if(dl<=0)return rows[0];if(dl>=rows.at(-1).dl)return rows.at(-1);let hi=rows.findIndex(x=>x.dl>=dl),a=rows[hi-1],b=rows[hi],t=(dl-a.dl)/(b.dl-a.dl),o={};for(let k of Object.keys(a))o[k]=typeof a[k]==='number'?a[k]+(b[k]-a[k])*t:b[k];return o}
let progress=0,dispose=null;
function markup(){return '<div class="tensile-controls"><div class="rig-actions"><button type="button" id="rig-play">▶ Iniciar</button><button type="button" id="rig-reset">Reiniciar</button><button type="button" id="rig-yield">Limite de elasticidade</button><button type="button" id="rig-peak">Força máxima</button></div><label for="rig-travel">Alongamento <span class="math-symbol">Δl</span> [mm] <output id="rig-dl">0.000</output></label><div class="rig-range"><input id="rig-travel" type="range" min="0" max="1" step=".001" value="0"><input id="rig-mm" aria-label="Alongamento em milímetros" type="number" min="0" step=".001" value="0"></div></div><div class="rig-workspace"><div class="rig-machine"><canvas id="rig-canvas" tabindex="0" aria-label="Máquina de tração virtual. Arraste a amarra superior para cima para puxar o provete."></canvas><p class="book-note">Arraste a amarra superior para cima ou use o controlo de alongamento. Recuar revê o percurso, não simula descarga.</p><div id="rig-status" role="status" class="rig-status"></div></div><div class="rig-plots"><div class="chart-card"><div class="chart-head"><h3>Diagrama força – alongamento</h3><div class="chart-actions"><button type="button" data-export="rig-force">SVG</button><button type="button" data-png="rig-force">PNG</button></div></div><div id="rig-force" class="chart"></div></div><div class="chart-card"><div class="chart-head"><h3>Curvas de tração</h3><div class="chart-actions"><button type="button" data-export="rig-stress">SVG</button><button type="button" data-png="rig-stress">PNG</button></div></div><div id="rig-stress" class="chart"></div></div></div></div><p class="book-note" id="rig-note"></p>'}
function machine(c,z,path,p){
 let w=c.clientWidth,h=c.clientHeight,dp=Math.min(2,window.devicePixelRatio||1);if(c.width!==Math.round(w*dp)||c.height!==Math.round(h*dp)){c.width=Math.round(w*dp);c.height=Math.round(h*dp)}let g=c.getContext('2d');g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);
 const dark=document.documentElement.dataset.theme==='dark',ink=dark?'#dce7e6':'#22373b',mute=dark?'#9aafb0':'#526b6e',steel=dark?'#577176':'#b4c6ca',accent=dark?'#72ddcf':'#087e76',orange=dark?'#f4b65e':'#ac6917',x=w*.51;
 const base=h-42,lower=base-50,initialTop=lower-(h*.34),travel=(h*.25)*(z.dl/Math.max(path.end,1e-10)),upper=initialTop-travel,gap=lower-upper,clampH=30,gaugeY0=upper+30,gaugeY1=lower-30;let useful=Math.max(12,gaugeY1-gaugeY0),halfW=Math.min(27,w*.075,Math.min(23,w*.065)*Math.sqrt(p.A0/30)),outer=halfW*Math.sqrt(z.outerA/p.A0),neck=halfW*Math.sqrt(z.A/p.A0);
 function rect(a,b,ww,hh,fill,stroke){g.fillStyle=fill;g.fillRect(a,b,ww,hh);if(stroke){g.strokeStyle=stroke;g.strokeRect(a,b,ww,hh)}}
 function line(a,b,cc,width=1,dash=[]){g.strokeStyle=cc;g.lineWidth=width;g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([])}
 function txt(t,a,b,color=ink,math=false){g.fillStyle=color;g.font=math?'italic 16px "Times New Roman",serif':'12px system-ui';g.fillText(t,a,b)}
 function arrow(a,b,color){line(a,b,color,2);let ang=Math.atan2(b[1]-a[1],b[0]-a[0]);g.fillStyle=color;g.beginPath();g.moveTo(...b);g.lineTo(b[0]-8*Math.cos(ang-.45),b[1]-8*Math.sin(ang-.45));g.lineTo(b[0]-8*Math.cos(ang+.45),b[1]-8*Math.sin(ang+.45));g.closePath();g.fill()}
 // frame and guide rails
 const railL=w*.10,railR=w*.90,railW=11;let metal=g.createLinearGradient(railL,0,railL+railW,0);metal.addColorStop(0,dark?'#303c40':'#8c9da1');metal.addColorStop(.45,dark?'#73888a':'#d6e0e1');metal.addColorStop(1,dark?'#3b4b50':'#a2b3b6');
 rect(railL,19,railW,base-19,metal);rect(railR-railW,19,railW,base-19,metal);rect(railL-7,18,railR-railL+14,17,steel);rect(railL-9,base,railR-railL+18,18,steel);rect(x-9,35,18,Math.max(3,upper-35-clampH/2),metal);
 // ghost initial gauge and end positions
 line([x-46,initialTop+30],[x+46,initialTop+30],mute,1,[4,4]);
 function grip(y){let grad=g.createLinearGradient(x-52,y-15,x+52,y+15);grad.addColorStop(0,dark?'#53666b':'#9aadb2');grad.addColorStop(.5,dark?'#34464b':'#cbd7d9');grad.addColorStop(1,dark?'#788e92':'#8ca2a7');rect(x-52,y-clampH/2,104,clampH,grad,steel);rect(x-28,y-clampH/2+4,56,clampH-8,dark?'#242e31':'#81969b');for(let i=0;i<5;i++)line([x-25,y-9+i*4],[x+25,y-9+i*4],steel,.8)}
 // specimen silhouette, smoothly transition from grip shoulder to gauge
 const shoulder=halfW*1.75,ys=[],widthAt=t=>{if(!z.neck)return outer;let local=Math.exp(-(((t-.5)/.18)**4));return outer+(neck-outer)*local};
 ys.push([upper,shoulder],[upper+14,shoulder],[gaugeY0,outer]);for(let i=1;i<40;i++){let t=i/40;ys.push([gaugeY0+t*useful,widthAt(t)])}ys.push([gaugeY1,outer],[lower-14,shoulder],[lower,shoulder]);let grad=g.createLinearGradient(x-shoulder,0,x+shoulder,0);grad.addColorStop(0,dark?'#91a7ac':'#8da0a6');grad.addColorStop(.25,'#d7e3e5');grad.addColorStop(.55,'#a8bfc3');grad.addColorStop(.8,dark?'#70868a':'#b2c4c7');grad.addColorStop(1,'#667f84');g.beginPath();ys.forEach(([y,b],i)=>i?g.lineTo(x-b,y):g.moveTo(x-b,y));ys.slice().reverse().forEach(([y,b])=>g.lineTo(x+b,y));g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle=ink;g.lineWidth=1;g.stroke();grip(upper);grip(lower);
 // gauge marks, displacement marker and force arrows
 for(let y of [gaugeY0,gaugeY1])line([x-outer-1,y],[x+outer+1,y],accent,2);
 let dx=x-outer-13;line([dx,gaugeY0],[dx,gaugeY1],accent,1);line([dx-5,gaugeY0],[dx+5,gaugeY0],accent);line([dx-5,gaugeY1],[dx+5,gaugeY1],accent);txt('l',dx-10,(gaugeY0+gaugeY1)/2,accent,true);
 if(z.F>0){arrow([x+66,upper+15],[x+66,upper-22],orange);arrow([x+66,lower-15],[x+66,lower+22],orange);txt('F',x+70,upper-15,orange,true);txt('F',x+70,lower+20,orange,true)}
 txt('↑ Puxar amarra',Math.max(8,x-49),Math.max(49,upper-22),accent);if(z.neck){line([x+neck,(gaugeY0+gaugeY1)/2],[x+52,(gaugeY0+gaugeY1)/2],orange);txt('Estrição',x+56,(gaugeY0+gaugeY1)/2+4,orange)}
 return {upper,travelScale:(h*.25)/Math.max(path.end,1e-10)};
}
function mount(container,kind,p,onData){
 if(dispose)dispose();let el=typeof container==='string'?document.querySelector(container):container;if(!el)return;
 const path=buildPath(kind,p),rows=path.rows,c=el.querySelector('#rig-canvas'),slider=el.querySelector('#rig-travel'),mm=el.querySelector('#rig-mm'),play=el.querySelector('#rig-play'),end=path.end;let dl=clamp(progress,0,1)*end,playing=false,frame=0,last=0,drag=null,geo=null;
 slider.max=end;slider.disabled=end<=0;mm.disabled=end<=0;play.disabled=end<=0;slider.step=Math.max(.0001,end/5000);mm.max=end;
 const maxForce=Math.max(...rows.map(x=>x.F))/1000,maxStrain=Math.max(...rows.map(x=>Math.max(x.eng,x.neck?0:x.e))),maxStress=Math.max(...rows.map(x=>Math.max(x.nom,x.neck?0:x.s)));
 function paint(){
  const z=sample(rows,dl),trace=rows.filter(x=>x.dl<dl);trace.push(z);let pre=trace.filter(x=>!x.neck),phase=z.neck?'Estrição (modelo aproximado)':z.p>1e-9?'Deformação plástica homogénea':dl>1e-9?'Deformação elástica':'Início do ensaio';
  if(dl>=end-1e-8)phase+=' · fim do percurso';
  slider.value=dl;mm.value=dl.toFixed(3);el.querySelector('#rig-dl').textContent=dl.toFixed(3);el.querySelector('#rig-status').textContent=phase;play.textContent=playing?'Ⅱ Pausar':dl>=end-1e-8?'▶ Repetir':'▶ Iniciar';el.querySelector('#rig-peak').disabled=!path.interior;el.querySelector('#rig-yield').disabled=path.yieldDL<=0;
  geo=machine(c,z,path,p);
  U.metric('stats',[['F [kN]',(z.F/1000).toFixed(2)],['σC [MPa]',z.nom.toFixed(1)],['σ [MPa]'+(z.neck?' (local, aprox.)':''),z.s.toFixed(1)],['e',z.eng.toFixed(4)]]);
  const blue='#226b91',orange='#bc7926',red='#c54f51';
  U.plot('rig-force',[{p:trace.map(x=>[x.dl,x.F/1000]),c:blue},{p:[[dl,z.F/1000]],dots:true,c:red,name:'Estado atual'}],{x:[0,end*1.04],y:[0,maxForce*1.12],xlab:'Δl [mm]',ylab:'F [kN]'});
  const series=[{p:trace.map(x=>[x.eng,x.nom]),name:'Convencional (σC, e)',c:blue},{p:pre.map(x=>[x.e,x.s]),name:'Real (σ, ε)',c:orange},{p:[[z.eng,z.nom]],dots:true,c:blue}];if(!z.neck)series.push({p:[[z.e,z.s]],dots:true,c:orange});
  U.plot('rig-stress',series,{x:[0,maxStrain*1.04],y:[0,maxStress*1.12],xlab:'e, ε',ylab:'σC, σ [MPa]'});
  el.querySelector('#rig-note').textContent=path.interior?'Até à força máxima: deformação uniforme. Após o máximo: modelo didático de duas zonas (25% do comprimento inicial localiza a deformação; exterior descarrega elasticamente). A curva real termina no máximo; não se prevê rotura.':'O máximo de força não foi atingido no intervalo escolhido; apenas deformação homogénea. Aumente a deformação plástica final.';
  if(onData)onData(z,path);
 }
 function pause(){playing=false;cancelAnimationFrame(frame);frame=0}
 function set(v){pause();dl=clamp(v,0,end);progress=dl/Math.max(end,1e-9);paint()}
 function tick(t){if(!playing||!el.isConnected){pause();return}if(!last)last=t;dl=Math.min(end,dl+(t-last)/1000*end/11);last=t;progress=dl/Math.max(end,1e-9);if(dl>=end)pause();paint();if(playing)frame=requestAnimationFrame(tick)}
 play.onclick=()=>{if(playing){pause();paint();return}if(dl>=end){dl=0;progress=0}playing=true;last=0;frame=requestAnimationFrame(tick);paint()};
 slider.oninput=()=>set(+slider.value);mm.onchange=()=>{if(Number.isFinite(+mm.value))set(+mm.value)};el.querySelector('#rig-reset').onclick=()=>set(0);el.querySelector('#rig-peak').onclick=()=>set(path.peak.dl);el.querySelector('#rig-yield').onclick=()=>set(path.yieldDL);
 c.addEventListener('pointerdown',e=>{let y=e.clientY-c.getBoundingClientRect().top;if(!geo||Math.abs(y-geo.upper)>45)return;drag=[e.clientY,dl];pause();c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(drag)set(drag[1]+(drag[0]-e.clientY)/geo.travelScale)});for(let n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,()=>drag=null);
 c.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();set(e.key==='Home'?0:e.key==='End'?end:dl+(e.key==='ArrowUp'?1:-1)*end/100)}});
 let observer=new ResizeObserver(()=>{if(el.isConnected)geo=machine(c,sample(rows,dl),path,p);else observer.disconnect()});observer.observe(c);dispose=()=>{pause();observer.disconnect()};paint();
}
root.TensileRig={buildPath,curvePoint,sample,markup,mount};
if(typeof module!=='undefined')module.exports=root.TensileRig;
})(globalThis);

