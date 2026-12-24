/* Normalized yield surfaces: radial sampling in bounded sections and exact
   extrusion along the hydrostatic direction in the three-normal-stress section. */
(function(root){
"use strict";
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>Math.hypot(...a), unit=a=>a.map(x=>x/(norm(a)||1));
const zero=()=>[0,0,0], lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function build(evaluate,ids,n=240,m=120){
 if(new Set(ids).size!==3)return {vertices:[],faces:[],lines:[],bound:1,invalid:true};
 const hydro=ids.every(i=>i<3), h=unit([1,1,1]), e=unit([1,-1,0]), f=cross(h,e), vertices=[],faces=[],lines=[];
 let clipped=false,max=0;
 function radial(u){let s=[0,0,0,0,0,0];ids.forEach((v,i)=>s[v]=u[i]);let a=evaluate(s);if(!Number.isFinite(a)||a<1/8){clipped=true;return null}return u.map(x=>x/a)}
 if(hydro){
  let ring=Array.from({length:n},(_,i)=>{let t=2*Math.PI*i/n;return radial(e.map((x,j)=>x*Math.cos(t)+f[j]*Math.sin(t)))});
  let r=Math.max(1,...ring.filter(Boolean).map(norm)),length=2.2*r;
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){let p=ring[i];vertices.push(p&&p.map((x,k)=>x+h[k]*length*(2*j/m-1)))}
 }else{
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){let t=2*Math.PI*i/n,b=Math.PI*j/m-Math.PI/2;vertices.push(radial([Math.cos(b)*Math.cos(t),Math.cos(b)*Math.sin(t),Math.sin(b)]))}
 }
 for(const p of vertices)if(p)max=Math.max(max,...p.map(Math.abs));
 const at=(j,i)=>j*n+(i+n)%n;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const q=[at(j,i),at(j,i+1),at(j+1,i+1),at(j+1,i)];
  if(q.some(k=>!vertices[k]))continue;
  const p=q.map(k=>vertices[k]),c=p[0].map((_,k)=>p.reduce((s,v)=>s+v[k],0)/4);
  let normal=cross(sub(p[2],p[0]),sub(p[3],p[1]));if(norm(normal)<1e-12)continue;
  const outward=hydro?sub(c,h.map(x=>x*dot(c,h))):c;
  if(dot(normal,outward)<0)normal=normal.map(x=>-x);
  faces.push({q,normal:unit(normal),c});
 }
 // Sparse, correctly occluded mesh overlay, using edges of the actual sampling.
 for(let j=0;j<=m;j+=8)for(let i=0;i<n;i++)lines.push([at(j,i),at(j,i+1)]);
 for(let i=0;i<n;i+=10)for(let j=0;j<m;j++)lines.push([at(j,i),at(j+1,i)]);
 return {vertices,faces,lines,hydro,clipped,bound:Math.max(1,max)*1.12,n,m};
}
function renderer(canvas,{names,getIds,getMode,getMesh,getReference=()=>null,getOpacity=()=>1,getReferenceOpacity=()=>.32,getReferenceName=()=>''}){
 const ctx=canvas.getContext("2d");let yaw=.68,pitch=.43,zoom=1,drag=null,frame=0;
 const W=960,H=600;canvas.width=W*3;canvas.height=H*3;
 function paint(theme=document.documentElement.dataset.theme){
  const mesh=getMesh(drag!==null),reference=getReference(drag!==null),opacity=getOpacity(),refOpacity=getReferenceOpacity(),ids=getIds(),mode=getMode(),dark=theme==="dark",bg=dark?"#121b20":"#f7fafb",ink=dark?"#dce8ed":"#2d4652",grid=dark?"#33434b":"#dce5e9",axis=dark?"#839aa5":"#81959e";
  ctx.setTransform(3,0,0,3,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  if(!mesh||!mesh.faces.length){ctx.font="17px system-ui";ctx.fillStyle=ink;ctx.textAlign="center";ctx.fillText("Selecione três coordenadas distintas e parâmetros admissíveis.",W/2,H/2);ctx.textAlign="start";return}
  const meshes=[{mesh,ref:false},...(reference?.faces?.length&&refOpacity>0?[{mesh:reference,ref:true}]:[])];const b=Math.max(...meshes.map(a=>a.mesh.bound)), cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const rotate=([x,y,z])=>[cy*x-sy*y,cp*z-sp*(sy*x+cy*y),sp*z+cp*(sy*x+cy*y)];
  // Fit to the projected surface and axes, preserving equal coordinate scales.
  const extent=[b*.75,b*.75];for(const {mesh:m} of meshes)for(const p of m.vertices){if(!p)continue;const q=rotate(p);extent[0]=Math.max(extent[0],Math.abs(q[0]));extent[1]=Math.max(extent[1],Math.abs(q[1]))}
  for(let i=0;i<3;i++){let p=zero();p[i]=b;let q=rotate(p);extent[0]=Math.max(extent[0],Math.abs(q[0]));extent[1]=Math.max(extent[1],Math.abs(q[1]))}
  const k=Math.min(H/(2.18*b),(H-96)/(2*extent[1]),(W-144)/(2*extent[0]))*zoom;
  const proj=p=>{let [x,y,z]=rotate(p);return [W/2+x*k,H/2-y*k,z]};
  for(const item of meshes)item.vs=item.mesh.vertices.map(p=>p&&proj(p));
  function line(a,b,col,w=1,dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([])}
  // Quiet floor grid provides a spatial reference without hiding the surface.
  for(let i=0;i<=8;i++){let r=.82*b,t=r*(i/4-1);line(proj([-r,t,-r]),proj([r,t,-r]),grid,.8);line(proj([t,-r,-r]),proj([t,r,-r]),grid,.8)}
  const tips=[];
  for(let i=0;i<3;i++){let a=zero(),z=zero();a[i]=-b;z[i]=b;let A=proj(a),B=proj(z);line(A,B,axis,1.3,[5,4]);tips.push({B,A,i});
   const dx=B[0]-A[0],dy=B[1]-A[1],ll=Math.hypot(dx,dy);if(ll<10)continue;
   const step=b>4?2:b>2?1:.5;ctx.fillStyle=ink;ctx.font="12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
   for(let t=step;t<b*.93;t+=step)for(let sign of [-1,1]){let p=zero();p[i]=sign*t;const u=proj(p),a=[-dy/ll,dx/ll];line([u[0]-3*a[0],u[1]-3*a[1]],[u[0]+3*a[0],u[1]+3*a[1]],axis,.9);ctx.fillText(String(sign*t).replace("-","−"),u[0]+13*a[0],u[1]+13*a[1])}
  }
  const light=unit([-.50,.70,.85]), view=[0,0,1], half=unit(lerp(light,view,.5));
  // Sort both surfaces together in camera depth, so either can occlude the other.
  // Reference and active surfaces retain independent opacity and distinct colors.
  let faces=[];
  for(const item of meshes)for(const f of item.mesh.faces){let n=rotate(f.normal),a=item.ref?refOpacity:opacity;
   if(!item.mesh.hydro&&n[2]<-.015&&a>=.99)continue;
   if(!item.ref&&mode==="wire"&&n[2]<0)continue;
   faces.push({item,f,n,z:rotate(f.c)[2]})
  }
  faces.sort((a,b)=>a.z-b.z||Number(a.item.ref)-Number(b.item.ref));
  for(let {item,f,n} of faces){
   const points=f.q.map(i=>item.vs[i]),ref=item.ref,a=ref?refOpacity:opacity,visible=ref||mode!=="wire";
   const palette=ref?(dark?[243,169,86]:[201,113,32]):(dark?[77,200,189]:[19,144,157]);
   const shade=.34+.61*Math.max(0,dot(n,light)),spec=.26*Math.pow(Math.max(0,dot(n,half)),20);
   const color="rgb("+palette.map(x=>Math.min(255,Math.round(x*shade+(255-x)*spec+10))).join(",")+")";
   ctx.globalAlpha=n[2]<0&&!item.mesh.hydro?a*.40:a;
   if(visible){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(a>=.99){ctx.strokeStyle=color;ctx.lineWidth=.6;ctx.stroke()}}
   if(ref||mode!=="solid"){
    const mesh=item.mesh,j=Math.floor(f.q[0]/mesh.n),i=f.q[0]%mesh.n,outline=ref?(dark?"#ffd397":"#9d561d"):(dark?"#b8eeeb":"#164e5b");
    ctx.globalAlpha=ref?Math.max(.4,a):.35;
    if(j%15===0)line(points[0],points[1],outline,.65);
    if((j+1)%15===0)line(points[2],points[3],outline,.65);
    if(i%24===0)line(points[0],points[3],outline,.65);
    if((i+1)%24===0)line(points[1],points[2],outline,.65);
   }
  }
  ctx.globalAlpha=1;
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(let {A,B,i} of tips){
   // Positive axis arrow and its mathematical label remain legible.
   let dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
   line([B[0]-dx*14,B[1]-dy*14],B,axis,1.5);
   ctx.beginPath();ctx.moveTo(B[0],B[1]);ctx.lineTo(B[0]-dx*8-dy*4,B[1]-dy*8+dx*4);ctx.lineTo(B[0]-dx*8+dy*4,B[1]-dy*8-dx*4);ctx.closePath();ctx.fillStyle=axis;ctx.fill();
   let x=Math.max(32,Math.min(W-50,B[0]+23*dx)),y=Math.max(18,Math.min(H-18,B[1]+23*dy)),s=names[ids[i]];
   ctx.textAlign="left";ctx.font='italic 22px "Times New Roman",serif';const w=ctx.measureText(s[0]).width;ctx.font='italic 15px "Times New Roman",serif';const sw=ctx.measureText(s.slice(1)).width;ctx.font='italic 20px "Times New Roman",serif';const yw=ctx.measureText(" / Y").width;let start=x-(w+sw+yw)/2;
   ctx.fillStyle=ink;ctx.strokeStyle=bg;ctx.lineWidth=4;function label(t,x,y,size){ctx.font='italic '+size+'px "Times New Roman",serif';ctx.strokeText(t,x,y);ctx.fillText(t,x,y)}label(s[0],start,y,22);label(s.slice(1),start+w,y+5,15);label(" / Y",start+w+sw,y,20);
  }
  ctx.textAlign="left";ctx.textBaseline="alphabetic";ctx.font="13px system-ui";ctx.fillStyle=ink;ctx.fillText(mesh.hydro?"Cilindro aberto · direção hidrostática ilimitada":"Superfície normalizada · Y = 1",18,26);
  if(reference?.faces?.length&&refOpacity>0){ctx.fillStyle=dark?"#f6b56c":"#ad631e";ctx.fillText("●  Referência: "+getReferenceName(),18,46)}
  if(mesh.clipped||reference?.clipped){ctx.fillStyle=dark?"#ffc380":"#a15e13";ctx.fillText("Direções degeneradas ou fora da janela: malha interrompida.",18,H-18)}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];schedule()};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;schedule()};
 function action(a){if(a==="reset"){yaw=.68;pitch=.43;zoom=1}else if(a==="xy"){yaw=0;pitch=Math.PI/2}else if(a==="xz"){yaw=0;pitch=0}else if(a==="yz"){yaw=Math.PI/2;pitch=0}else zoom=Math.max(.55,Math.min(1.8,zoom*(a==="in"?1.15:1/1.15)));schedule()}
 canvas.ondblclick=()=>action("reset");canvas.addEventListener("view-action",e=>action(e.detail));
 canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();if(e.key==="ArrowLeft")yaw-=.12;if(e.key==="ArrowRight")yaw+=.12;if(e.key==="ArrowUp")pitch=Math.min(1.5,pitch+.12);if(e.key==="ArrowDown")pitch=Math.max(-1.5,pitch-.12);schedule()});
 return paint;
}
const api={build,renderer};if(typeof module!=="undefined")module.exports=api;else root.Yield3D=api;
})(globalThis);
