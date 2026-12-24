/* Interactive stress element. Orthographic camera, Cauchy traction convention. */
(function(root){
'use strict';
const F=root.Foundation, vadd=(a,b)=>a.map((x,i)=>x+b[i]), sc=(a,s)=>a.map(x=>x*s), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>sc(a,1/F.norm(a)), basis=F.I(3), axes=['x','y','z'];
let dispose=null;const settings={yaw:Math.PI/4,pitch:Math.asin(1/Math.sqrt(3)),mode:'components',faces:'visible',frame:'cartesian',labels:true,spin:false,scale:'auto',view:'iso'};
const cameraViews={iso:[Math.PI/4,Math.asin(1/Math.sqrt(3))],xy:[-Math.PI/2,Math.PI/2],xz:[-Math.PI/2,0],yz:[0,0]};
function setCamera(view){settings.view=view;if(cameraViews[view])[settings.yaw,settings.pitch]=cameraViews[view]}
const defaultCamera=()=>setCamera('iso');
function normalFromAngles(direction,elevation){const a=direction*Math.PI/180,b=elevation*Math.PI/180;return [Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)].map(x=>Math.abs(x)<1e-14?0:x)}
function axisRotation(axis,angle){let c=Math.cos(angle),s=Math.sin(angle);if(axis==='x')return [[1,0,0],[0,c,-s],[0,s,c]];if(axis==='y')return [[c,0,s],[0,1,0],[-s,0,c]];if(axis==='z')return F.Rz(angle);throw Error('Eixo inválido')}
function incrementRotation(Q,axis,angle,mode='fixed'){const D=axisRotation(axis,angle);return mode==='moving'?F.mul(Q,D):F.mul(D,Q)}
function axisDirection(Q,axis,mode='fixed'){const e=basis[axes.indexOf(axis)];return mode==='moving'?F.mv(Q,e):e.slice()}
// A slider changes the orientation by its delta about the selected current axis.
function advanceRotationControls(state,values,mode){
 if(mode!==state.mode)return {...state,mode,values:[0,0,0],axis:null};
 let Q=state.Q,axis=state.axis;
 for(let i=0;i<3;i++){let d=values[i]-state.values[i];if(d){axis=axes[i];Q=incrementRotation(Q,axis,d*Math.PI/180,mode)}}
 return {Q,mode,values:values.slice(),axis};
}
function rotationMatrix(x,y,z,mode='fixed'){return ['x','y','z'].reduce((Q,axis,i)=>incrementRotation(Q,axis,[x,y,z][i],mode),F.I(3))}


const verts=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])verts.push([x,y,z]);
const edges=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(verts[i].filter((x,k)=>x!==verts[j][k]).length===1)edges.push([verts[i],verts[j]]);
function planePolygon(n){let out=[];for(let [a,b] of edges){let da=F.dot(a,n),db=F.dot(b,n);for(let p of [Math.abs(da)<1e-10?a:null,Math.abs(db)<1e-10?b:null,da*db<0?vadd(a,sc(vadd(b,sc(a,-1)),da/(da-db))):null])if(p&&!out.some(q=>F.norm(vadd(p,sc(q,-1)))<1e-8))out.push(p)}let u=unit(cross(n,Math.abs(n[2])<.9?[0,0,1]:[0,1,0])),w=cross(n,u);return out.sort((a,b)=>Math.atan2(F.dot(a,w),F.dot(a,u))-Math.atan2(F.dot(b,w),F.dot(b,u)))}
function rightHanded(Q){return F.det(Q)<0?Q.map(r=>[r[0],r[1],-r[2]]):Q}
function faceTractions(A,i,sign){return A.map(row=>sign*row[i])}
function markup(options={}){let plane=options.kind==='plane',rotation=options.kind==='rotation';return '<div class="stress-figure"><div class="stress-figure-bar"><div class="stress-options"><label>Vista<select data-stress="view"><option value="iso">3D (isométrica)</option><option value="xy">Plano Oxy</option><option value="xz">Plano Oxz</option><option value="yz">Plano Oyz</option><option value="free">Livre</option></select></label>'+(!plane&&!rotation&&options.kind!=='principal'?'<label>Referencial<select data-stress="frame"><option value="cartesian">Oxyz</option><option value="principal">O123 (principal)</option></select></label>':'')+(!plane?'<label>Setas<select data-stress="mode"><option value="components">Componentes</option><option value="resultants">Resultantes</option><option value="none">Sem setas</option></select></label><label>Faces<select data-stress="faces"><option value="visible">Visíveis</option><option value="all">Todas</option><option value="x">±x / ±1</option><option value="y">±y / ±2</option><option value="z">±z / ±3</option></select></label>':'')+'<label>Escala<select data-stress="scale"><option value="fixed">Fixa (300 MPa)</option><option value="auto">Automática</option></select></label></div><div class="stress-actions"><button type="button" data-stress="spin" aria-pressed="false">▶ Rodar</button><button type="button" data-stress="reset">Repor vista</button><label class="stress-check"><input type="checkbox" data-stress="labels" checked> Símbolos</label></div></div><canvas class="stress-canvas" tabindex="0" aria-label="Cubo elementar tridimensional; arraste ou use as teclas de seta para rodar." width="960" height="465"></canvas><div class="stress-legend">'+(plane?'<span class="normal-key">Normal ao plano</span><span class="traction-key">Vetor de tensão</span><span class="normal-stress-key">Componente normal</span><span class="shear-key">Componente tangencial</span>':'<span class="normal-stress-key">Tensão normal</span><span class="shear-key">Tensão de corte</span><span class="traction-key">Resultante</span>')+(rotation?'<span class="axis-key">Oxyz</span><span class="new-axis-key">Ox′y′z′</span><span class="shear-key">Eixo da rotação</span>':'')+'</div><p class="book-note stress-hint">Arraste para rodar · teclas de seta · a rotação da vista não altera o estado de tensão. '+(plane?'O plano passa pelo centro do elemento.':'Nas vistas ortogonais, ⊙ indica saída e ⊗ entrada no plano da imagem.')+'</p><p class="book-note stress-scale" aria-live="polite"></p></div>'}
function mount(container,A,opt={}){
 if(dispose)dispose();const el=typeof container==='string'?document.querySelector(container):container;if(!el)return;
 const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d');let running=true,frameId=0,oldTime=0,drag=null,observer;
 const plane=opt.kind==='plane',rotation=opt.kind==='rotation';
 const controls=[...el.querySelectorAll('[data-stress]')],spin=el.querySelector('[data-stress="spin"]');
 function sync(){for(let c of controls){let k=c.dataset.stress;if(k==='spin'){c.textContent=settings.spin?'Ⅱ Pausar':'▶ Rodar';c.setAttribute('aria-pressed',String(settings.spin))}else if(k==='labels')c.checked=settings.labels;else if(c.tagName==='SELECT')c.value=settings[k]}}
 function paint(){
  const dark=document.documentElement.dataset.theme==='dark',C=dark?{ink:'#e3eeed',muted:'#829398',edge:'#6e9095',faces:['#24363b','#2d4449','#3a5557'],normal:'#72ddcf',shear:'#f4b65e',traction:'#e7a5fa',n:'#8fbeff',new:'#a6e78b',bg:'#171e21'}:{ink:'#22383c',muted:'#667d82',edge:'#718d90',faces:['#d6e5e9','#c9dee2','#e1ecec'],normal:'#007f76',shear:'#b66a12',traction:'#8d399f',n:'#235da4',new:'#408329',bg:'#fff'};
  let w=canvas.clientWidth||960,h=canvas.clientHeight||465,dpr=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  let principal=opt.kind==='principal'||(!plane&&!rotation&&settings.frame==='principal'),Q=rotation?opt.Q:principal?rightHanded(F.stress(A,[1,0,0]).e.vectors):F.I(3),B=F.mul(F.T(Q),F.mul(A,Q)), names=rotation?['x′','y′','z′']:principal?['1','2','3']:axes;
  const yaw=settings.yaw,pitch=settings.pitch,view=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)],right=[-Math.sin(yaw),Math.cos(yaw),0],up=cross(view,right),scale=Math.min(w/6.1,h/5.15),origin=[w*.52,h*.5],pr=(p,o=origin,k=scale)=>[o[0]+k*F.dot(p,right),o[1]-k*F.dot(p,up)],depth=p=>F.dot(p,view),world=p=>F.mv(Q,p);
  const stroke=(a,b,col,width=1.2,dash=false)=>{ctx.beginPath();ctx.setLineDash(dash?[5,4]:[]);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.setLineDash([])};
  const polygon=(points,fill,col,width=1)=>{ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()};
  const occupied=[];function txt(p,t,sub,col,bold=false,force=false){if(!settings.labels&&!force)return;ctx.font=(bold?'bold ':'italic ')+'18px "Times New Roman",serif';let width=ctx.measureText(t).width;ctx.font='italic 12px "Times New Roman",serif';let sw=ctx.measureText(sub||'').width;let candidates=[[8,-7],[8,16],[-width-sw-7,-7],[-width-sw-7,16],[8,30]];let box;for(let [dx,dy] of candidates){let x=Math.max(5,Math.min(w-width-sw-5,p[0]+dx)),y=Math.max(19,Math.min(h-8,p[1]+dy));box=[x,y-16,width+sw+3,23,y];if(!occupied.some(b=>box[0]<b[0]+b[2]&&box[0]+box[2]>b[0]&&box[1]<b[1]+b[3]&&box[1]+box[3]>b[1]))break}occupied.push(box);let [x,,, ,y]=box;ctx.font=(bold?'bold ':'italic ')+'18px "Times New Roman",serif';ctx.lineWidth=3.5;ctx.strokeStyle=C.bg;ctx.strokeText(t,x,y);ctx.fillStyle=col;ctx.fillText(t,x,y);if(sub){ctx.font='italic 12px "Times New Roman",serif';ctx.strokeText(sub,x+width,y+4);ctx.fillText(sub,x+width,y+4)}}
  function arrow3(a,b,col,t='',sub='',dashed=false,bold=false,o=origin,k=scale){let p=pr(a,o,k),q=pr(b,o,k),len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<2){if(F.norm(vadd(b,sc(a,-1)))>.005){ctx.beginPath();ctx.arc(...q,5,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.stroke();const outward=F.dot(vadd(b,sc(a,-1)),view)>0;if(outward){ctx.beginPath();ctx.arc(...q,1.9,0,2*Math.PI);ctx.fillStyle=col;ctx.fill()}else{stroke([q[0]-3,q[1]-3],[q[0]+3,q[1]+3],col,1.4);stroke([q[0]-3,q[1]+3],[q[0]+3,q[1]-3],col,1.4)}if(t)txt(q,t,sub,col,bold,o!==origin)}return}let head=Math.min(10,len*.36),ang=Math.atan2(q[1]-p[1],q[0]-p[0]);stroke(p,q,col,dashed?1.5:2.4,dashed);ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(q[0]-head*Math.cos(ang-.48),q[1]-head*Math.sin(ang-.48));ctx.lineTo(q[0]-head*Math.cos(ang+.48),q[1]-head*Math.sin(ang+.48));ctx.closePath();ctx.fillStyle=col;ctx.fill();if(t)txt(q,t,sub,col,bold,o!==origin)}
  function face(i,sg){let j=(i+1)%3,k=(i+2)%3;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>world(basis[i].map((x,z)=>sg*x+u*basis[j][z]+v*basis[k][z])))}
  let faces=[];for(let i=0;i<3;i++)for(let sg of [-1,1])faces.push({i,sg,n:world(sc(basis[i],sg)),p:face(i,sg)});faces.sort((a,b)=>depth(a.n)-depth(b.n));
  // Back edges first; visible faces marked by outward normal dot camera.
  edges.forEach(([a,b])=>stroke(pr(world(a)),pr(world(b)),C.edge,.8,true));
  for(let f of faces)if(depth(f.n)>0)polygon(f.p.map(p=>pr(p)),plane?(dark?'#344b5040':'#b8d3da55'):C.faces[f.i],C.edge,1.3);
  const reference=settings.scale==='fixed'?300:Math.max(1,...(plane?[F.norm(opt.z.trac),Math.abs(opt.z.sn),F.norm(opt.z.tau)]:settings.mode==='resultants'?F.T(B).map(F.norm):B.flat().map(Math.abs)));
  const factor=1.10/reference;const scaleText='Escala das setas de tensão: '+reference.toFixed(1)+' MPa ↔ 1,10 semi-arestas do cubo. Comprimentos projetados variam com a vista.',scaleLabel=el.querySelector('.stress-scale');if(scaleLabel.textContent!==scaleText)scaleLabel.textContent=scaleText;
  if(plane){let n=opt.n,z=opt.z,p=planePolygon(n);if(p.length>2)polygon(p.map(a=>pr(a)),dark?'#438fbb55':'#5aa3ce55',C.n,1.7);
    let zero=[0,0,0],sn=sc(n,z.sn*factor),tau=sc(z.tau,factor),t=sc(z.trac,factor);
    arrow3(zero,sc(n,1.6),C.n,'n','',false,true);
    if(F.norm(sn)>1e-9)arrow3(zero,sn,C.normal,'σ');
    if(F.norm(tau)>1e-9)arrow3(zero,tau,C.shear,'τ');
    stroke(pr(sn),pr(t),C.muted,1,true);stroke(pr(tau),pr(t),C.muted,1,true);
    if(F.norm(t)>1e-9)arrow3(zero,t,C.traction,'T','n',false,true);
  }else if(settings.mode!=='none'){
    for(let f of faces){let front=depth(f.n)>=-1e-9,sel=settings.faces==='all'||(settings.faces==='visible'?front:settings.faces===axes[f.i]);if(!sel)continue;
      let local=sc(basis[f.i],f.sg),p=world(local),t=faceTractions(B,f.i,f.sg);
      if(settings.mode==='resultants'){if(F.norm(t)>1e-8)arrow3(p,vadd(p,world(sc(t,factor))),C.traction,'T',(f.sg<0?'−':'')+names[f.i],!front,true)}
      else for(let j=0;j<3;j++){if(Math.abs(t[j])<1e-8)continue;let a=p,b=vadd(p,world(sc(basis[j],t[j]*factor)));arrow3(a,b,j===f.i?C.normal:C.shear,j===f.i?'σ':'τ',principal&&j===f.i?names[j]:names[f.i]+names[j],!front)}
    }
  }
  if(rotation&&opt.rotationAxis){let axis=opt.rotationAxis;stroke(pr(sc(axis,-2.0)),pr(sc(axis,2.0)),C.shear,1.8,true);arrow3(sc(axis,1.5),sc(axis,2.05),C.shear);}
  // Common origin for original and transformed coordinate triads, separate from the element.
  const triad=[Math.min(83,w*.15),h-72],triadScale=Math.min(37,w*.09);
  ctx.beginPath();ctx.arc(...triad,2.7,0,2*Math.PI);ctx.fillStyle=C.ink;ctx.fill();txt([triad[0]-11,triad[1]+8],'O','',C.ink,false,true);
  for(let i=0;i<3;i++)arrow3([0,0,0],sc(basis[i],1.22),C.ink,axes[i],'',false,false,triad,triadScale);
  if(rotation||principal)for(let i=0;i<3;i++)arrow3([0,0,0],sc(world(basis[i]),1.42),C.new,names[i],'',false,false,triad,triadScale);
  ctx.font='12px system-ui';ctx.fillStyle=C.muted;ctx.fillText(plane?'Plano e trações':rotation?'Elemento orientado em Ox′y′z′':principal?'Elemento orientado em O123':'Elemento orientado em Oxyz',14,21);
 }
 function tick(t){if(!running||!el.isConnected){running=false;observer?.disconnect();return}if(!settings.spin){frameId=0;return}if(oldTime)settings.yaw+=Math.min(.1,(t-oldTime)/1000)*.42;oldTime=t;paint();frameId=requestAnimationFrame(tick)}
 function start(){if(settings.spin&&!frameId){oldTime=0;frameId=requestAnimationFrame(tick)}}
 for(let c of controls){let k=c.dataset.stress;if(k==='spin')c.onclick=()=>{settings.spin=!settings.spin;if(settings.spin){settings.view='free';settings.pitch=Math.max(-1.45,Math.min(1.45,settings.pitch))}sync();start()};else if(k==='reset')c.onclick=()=>{settings.spin=false;defaultCamera();sync();paint()};else c.onchange=()=>{if(k==='view'){settings.spin=false;setCamera(c.value)}else settings[k]=k==='labels'?c.checked:c.value;sync();paint()}}
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);settings.spin=false;sync()});canvas.addEventListener('pointermove',e=>{if(!drag)return;settings.view='free';settings.yaw+=(e.clientX-drag[0])*.009;settings.pitch=Math.max(-1.45,Math.min(1.45,settings.pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];sync();paint()});for(let name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>drag=null);
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();settings.spin=false;if(e.key==='Home')defaultCamera();else settings.view='free';if(e.key==='ArrowLeft')settings.yaw-=.13;if(e.key==='ArrowRight')settings.yaw+=.13;if(e.key==='ArrowUp')settings.pitch=Math.min(1.45,settings.pitch+.13);if(e.key==='ArrowDown')settings.pitch=Math.max(-1.45,settings.pitch-.13);sync();paint()});
 observer=new ResizeObserver(()=>{if(el.isConnected)paint();else observer.disconnect()});observer.observe(canvas);dispose=()=>{running=false;cancelAnimationFrame(frameId);observer.disconnect()};sync();paint();start();
 }
 root.Stress3D={markup,mount,planePolygon,rightHanded,faceTractions,normalFromAngles,rotationMatrix,incrementRotation,axisDirection,advanceRotationControls,cameraViews};
 if(typeof module!=='undefined')module.exports=root.Stress3D;
})(globalThis);

