/* shared controls, plots, exports */
(function(root){"use strict";
const $=id=>document.getElementById(id), v=id=>+$(id).value, val=id=>$(id).value, fmt=(x,n=3)=>Number.isFinite(x)?Number(x).toFixed(n):"indef.";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* Scientific notation for HTML labels and SVG axis/legend text.
   Native select options remain plain text for reliable cross-browser rendering. */
// A notation token is distinct from ordinary Portuguese text and unit names.
// Book convention: italic scalar quantities, upright descriptive subscripts,
// upright operators/differentials; explicit bold symbols are used for full tensors.
const unicodeSub={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","ᵢ":"i","ⱼ":"j","ₓ":"x","ᵧ":"y"};
const unicodeSup={"ᵖ":"p","ᵉ":"e","²":"2","³":"3"};
const indexPattern='(?:min|max|eq|iso|[xyzijk]+[′xyzijk]*|C|[0-9]+|[₀₁₂₃₄₅₆₇₈₉ᵢⱼₓᵧ]+)';
const greek='αβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ';
const letters='ABCDEFGHIKLMNPQRSTUVWX YZabcefghijklmnpqrstuvwxyz'.replace(/ /g,'');
const scientificPattern=new RegExp('Δ(?:[lVAIFJ]'+indexPattern+'?|['+greek.replace('Δ','')+'](?:'+indexPattern+')?)|(?:atanh|det|exp|ln|log(?:₁₀)?|tan|sin|cos|tr)(?=\\s*\\(|\\s+['+greek+'])|(?:d(?=['+greek+'WXYp])|∂)|['+greek+'](?:'+indexPattern+')?(?:[ᵖᵉ²³])?|(?<![\\p{L}\\p{N}])['+letters+'](?:'+indexPattern+')?(?:[ᵖᵉ²³])?(?![\\p{L}\\p{N}])|[²³ᵖᵉ]','gu');
function scientific(value,svg=false){
 let s=String(value),out="",pos=0;
 function atom(base,sub='',sup='',upright=false){
  const sr=/^(?:[0-9]+|C|min|max|eq|iso)$/.test(sub),pr=/^(?:[0-9]+|p|e)$/.test(sup);
  if(svg)return '<tspan font-family="Cambria Math, STIX Two Math, Georgia, serif" font-style="'+(upright?'normal':'italic')+'" font-weight="400">'+esc(base)+(sub?'<tspan baseline-shift="sub" font-size="75%" font-style="'+(sr?'normal':'italic')+'">'+esc(sub)+'</tspan>':'')+(sup?'<tspan baseline-shift="super" font-size="75%" font-style="'+(pr?'normal':'italic')+'">'+esc(sup)+'</tspan>':'')+'</tspan>';
  return '<span class="math-symbol'+(upright?' math-upright':'')+'">'+esc(base)+(sub?'<sub class="'+(sr?'math-upright':'math-index')+'">'+esc(sub)+'</sub>':'')+(sup?'<sup class="'+(pr?'math-upright':'math-index')+'">'+esc(sup)+'</sup>':'')+'</span>';
 }
 for(let match of s.matchAll(scientificPattern)){
  let token=match[0],i=match.index,before=s.slice(0,i),after=s.slice(i+token.length);out+=esc(s.slice(pos,i));pos=i+token.length;
  // Do not turn the Portuguese conjunctions/articles "e", "a" or "o" into math
  // unless they are isolated labels or occur next to a mathematical operator.
  if(/^[aAeEoO]$/.test(token)&&s.trim()!==token&&!/[=+−*×/([,]\s*$/.test(before)&&!/^\s*[=+−*×/)\],]/.test(after)&&!(i===0&&/^\s*(?:real|máxim|mínim|\[)/i.test(after))){out+=esc(token);continue}
  // A standalone exponent in a unit stays in the roman surrounding font.
  if(token.length===1&&unicodeSup[token]){out+=svg?'<tspan baseline-shift="super" font-size="75%" font-style="normal">'+esc(unicodeSup[token])+'</tspan>':'<sup class="math-upright">'+esc(unicodeSup[token])+'</sup>';continue}
  const leftBracket=before.lastIndexOf('['),rightBracket=after.indexOf(']'),unitString=leftBracket>before.lastIndexOf(']')&&rightBracket>=0?before.slice(leftBracket+1)+token+after.slice(0,rightBracket):s.trim();
  if(/^(?:MPa|GPa|Pa|kN|N|MJ|J|mm|m|µm|rad|kJ|%|°)(?:[²³]|\s*[/·]\s*(?:MPa|GPa|Pa|kN|N|MJ|J|mm|m|µm|rad|kJ)[²³]?)*$/.test(unitString)&&(leftBracket>=0||unitString.length>1)){out+=esc(token);continue}
  if(token.startsWith('Δ')&&token.length>1){let rest=token.slice(1),sub=[...rest.slice(1)].map(c=>unicodeSub[c]||c).join('');out+=atom('Δ','','',true)+atom(rest[0],sub);continue}
  if(/^(?:atanh|det|exp|ln|log(?:₁₀)?|tan|sin|cos|tr|d|∂|Δ)$/.test(token)){
   out+=token==='log₁₀'?atom('log','10','',true):atom(token,'','',true);continue;
  }
  let base=token[0],tail=token.slice(1),sup=unicodeSup[tail.at(-1)]||'';if(sup)tail=tail.slice(0,-1);
  let sub=[...tail].map(c=>unicodeSub[c]||c).join('');
  out+=atom(base,sub,sup);
 }
 return out+esc(s.slice(pos));
}
// Apply the same formatting to mathematical tokens in explanatory prose and tables.
function fixMathIndices(node){
 if(!node||node.nodeType!==1)return;
 let list=[];if(node.matches('mi'))list.push(node);list.push(...node.querySelectorAll('math mi'));
 for(const el of list){
  const t=el.textContent;if(!/^[xyzijk]+(?:′[xyzijk]*)*[0-9]*$/.test(t)||el.getAttribute('mathvariant')==='normal')continue;
  if(t.length===1){el.setAttribute('mathvariant','italic');continue}
  const group=document.createElementNS('http://www.w3.org/1998/Math/MathML','mrow');
  for(const c of t){const mi=document.createElementNS(group.namespaceURI,c==='′'?'mo':/^[0-9]$/.test(c)?'mn':'mi');mi.textContent=c;if(mi.localName==='mi')mi.setAttribute('mathvariant','italic');group.append(mi)}el.replaceWith(group)
 }
}
function typesetProse(node){
 if(!node||typeof document==='undefined')return;
 const eligible=t=>{let par=t.parentElement;return par&&!par.closest('math,svg,canvas,script,style,select,option,button,input,textarea,.math-symbol,.math-upright')&&par.closest('p,li,th,h3,.note,.book-note,.stress-formula')&&/[αβγδεηθικλμνξρστυφχψωΔΘΦ]|[A-Za-z][₀₁₂₃₄₅₆₇₈₉ᵖᵉ]/u.test(t.data)};
 const nodes=[];if(node.nodeType===3){if(eligible(node))nodes.push(node)}else if(node.nodeType===1){const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);while(walk.nextNode())if(eligible(walk.currentNode))nodes.push(walk.currentNode)}
 for(let t of nodes){let html=scientific(t.data);if(html!==esc(t.data)){let template=document.createElement('template');template.innerHTML=html;t.replaceWith(template.content)}}
}
if(typeof document!=='undefined'&&typeof MutationObserver!=='undefined'){
 document.addEventListener('DOMContentLoaded',()=>{fixMathIndices(document.body);typesetProse(document.body);const observer=new MutationObserver(records=>{for(let r of records)for(let n of r.addedNodes){fixMathIndices(n);typesetProse(n)}});observer.observe(document.body,{childList:true,subtree:true})})
}
function controls(target,defs,fn){
$(target).innerHTML=defs.map(d=>{let [id,label,lo,hi,step,x]=d;if(Array.isArray(lo)){let coordinates=lo.every(a=>/^[στξεγ][xyz′]+$/.test(a[1]));return '<div class="control"><label for="'+id+'">'+scientific(label)+'</label>'+(coordinates?'<div class="math-select">':'')+'<select id="'+id+'">'+lo.map(a=>'<option value="'+esc(a[0])+'" '+(a[0]===hi?'selected':'')+'>'+esc(a[1])+'</option>').join("")+'</select>'+(coordinates?'<span class="math-select-value" aria-hidden="true"></span></div>':'')+'</div>';}return '<div class="control"><label for="'+id+'">' +scientific(label)+'<output id="'+id+'Out"></output></label><div class="range-row"><input id="'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"><input id="'+id+'Num" aria-label="'+esc(label)+' — valor" type="number" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"></div></div>'}).join("");
for(let d of defs){let id=d[0],r=$(id);r.oninput=()=>{refresh();fn()};if(!Array.isArray(d[2])){let n=$(id+"Num");n.onchange=()=>{if(n.value!==""&&Number.isFinite(+n.value)){r.value=Math.max(d[2],Math.min(d[3],+n.value));}refresh();fn()};n.onkeydown=e=>{if(e.key==="Enter")n.blur()}}}
function refresh(){for(let d of defs){if(Array.isArray(d[2])){let select=$(d[0]),visual=select.parentElement.querySelector('.math-select-value');if(visual)visual.innerHTML=scientific(select.selectedOptions[0]?.textContent||'');continue}let id=d[0],s=fmt(v(id),Math.max(0,(String(d[4]).split(".")[1]||"").length));$(id+"Out").textContent=s;$(id+"Num").value=s}}refresh();return refresh}
function metric(id,items){$(id).innerHTML=items.map(([a,b])=>'<div class="metric">' +scientific(a)+'<b>'+esc(b)+'</b></div>').join("")}
const colors=["#226b91","#bc7926","#14856b","#a459aa","#84929c","#c54f51"];
function plot(id,series,o={}){const W=490,H=350+Math.max(0,Math.ceil(series.filter(a=>a.name).length/2)-1)*16,T=20,B=285,L=o.square?115:69,R=o.square?380:468;
 let all=series.flatMap(a=>a.p).filter(a=>a.every(Number.isFinite));if(!all.length)all=[[0,0],[1,1]];
 let minX=o.x?.[0]??Math.min(...all.map(a=>a[0])),maxX=o.x?.[1]??Math.max(...all.map(a=>a[0])),minY=o.y?.[0]??Math.min(...all.map(a=>a[1])),maxY=o.y?.[1]??Math.max(...all.map(a=>a[1]));if(minX===maxX){minX-=1;maxX+=1}if(minY===maxY){minY-=1;maxY+=1}
 if(o.square){let m=Math.max(...[minX,maxX,minY,maxY].map(Math.abs));minX=minY=-m;maxX=maxY=m}
 let X=x=>L+(x-minX)/(maxX-minX)*(R-L),Y=y=>B-(y-minY)/(maxY-minY)*(B-T),num=(x,r)=>fmt(x,r>30?0:r>4?1:r>.4?2:3);
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||"Gráfico científico")+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'" fill="#ffffff"/><defs><clipPath id="clip-'+id+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'"/></clipPath></defs>';
 for(let i=0;i<=4;i++){let x=minX+(maxX-minX)*i/4,y=minY+(maxY-minY)*i/4;s+='<path d="M'+X(x)+' '+T+'V'+B+' M'+L+' '+Y(y)+'H'+R+'" stroke="#e2e4e6"/><text x="'+X(x)+'" y="'+(B+15)+'" text-anchor="middle">'+num(x,maxX-minX)+'</text><text x="'+(L-8)+'" y="'+(Y(y)+4)+'" text-anchor="end">'+num(y,maxY-minY)+'</text>'}
 s+='<path d="M'+L+' '+T+'V'+B+'H'+R+'" fill="none" stroke="#555"/>';
 if(minX<0&&maxX>0)s+='<path d="M'+X(0)+' '+T+'V'+B+'" stroke="#b1c0c9"/>';if(minY<0&&maxY>0)s+='<path d="M'+L+' '+Y(0)+'H'+R+'" stroke="#b1c0c9"/>';
 s+='<text x="'+((L+R)/2)+'" y="317" text-anchor="middle">'+scientific(o.xlab||"",true)+'</text><text transform="translate(14 '+((T+B)/2)+') rotate(-90)" text-anchor="middle">'+scientific(o.ylab||"",true)+'</text><g clip-path="url(#clip-'+id+')">';
 series.forEach((a,i)=>{let color=a.c||colors[i%colors.length];if(a.dots){s+=a.p.filter(p=>p.every(Number.isFinite)).map(p=>'<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="3" fill="'+color+'"/>').join("")}else{let path="",open=false;for(let p of a.p){if(p.every(Number.isFinite)&&Math.abs(p[1])<1e8){path+=(open?"L":"M")+X(p[0])+" "+Y(p[1])+" ";open=true}else open=false} s+='<path d="'+path+'" stroke="'+color+'" stroke-width="2.1" fill="none" '+(a.dash?'stroke-dasharray="5 4"':'')+'/>'}});
 if(o.extra)s+=o.extra(X,Y);s+="</g>";
 let pos=0;series.forEach((a,i)=>{if(!a.name)return;let x=17+pos%2*238,y=335+Math.floor(pos/2)*16;pos++;s+=(a.dots?'<circle cx="'+(x+7)+'" cy="'+(y-4)+'" r="3.5" fill="'+(a.c||colors[i%colors.length])+'"/>':'<path d="M'+x+' '+(y-4)+'h15" stroke="'+(a.c||colors[i%colors.length])+'" stroke-width="2.5" '+(a.dash?'stroke-dasharray="5 4"':'')+'/>')+'<text x="'+(x+19)+'" y="'+y+'">'+scientific(a.name,true)+'</text>'});$(id).innerHTML=s+"</svg>";
}
function locus(f,scale=1){return Array.from({length:361},(_,i)=>{let a=i*Math.PI/180,x=Math.cos(a),y=Math.sin(a),s=scale/f(x,y);return [s*x,s*y]})}
function csv(name,head,rows){let out=[head.join(","),...rows.map(r=>r.map(x=>typeof x==="number"?Number.isFinite(x)?x:"":'"'+String(x).replaceAll('"','""')+'"').join(","))].join("\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([out],{type:"text/csv;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function preparedSvg(id){let original=$(id).querySelector("svg");if(!original)return null;let e=original.cloneNode(true),dark=document.documentElement.dataset.exportTheme==="dark",ns="http://www.w3.org/2000/svg";e.setAttribute("xmlns",ns);let vb=e.getAttribute("viewBox").split(/\s+/).map(Number);let bg=document.createElementNS(ns,"rect");bg.setAttribute("x",vb[0]);bg.setAttribute("y",vb[1]);bg.setAttribute("width",vb[2]);bg.setAttribute("height",vb[3]);bg.setAttribute("fill",dark?"#1b2225":"#fff");e.prepend(bg);let style=document.createElementNS(ns,"style");style.textContent="text{font:12px Arial,sans-serif;fill:"+(dark?"#cddadd":"#222")+"}";e.prepend(style);if(dark){const palette={"#226b91":"#94c9e2","#bc7926":"#edb573","#14856b":"#87cafa","#a459aa":"#db9ee6","#84929c":"#a8b5bb","#c54f51":"#ff8b90","#8998a0":"#a5b7bc","#e1e9ed":"#344650","#90a5b0":"#99b0bc","#ffffff":"#1b2225","#fafcfd":"#1b2225","#e2e4e6":"#38484d","#e0e8ed":"#38484d","#555":"#8ba0a5","#718493":"#8ba0a5","#b1c0c9":"#8ba0a5"};for(let el of e.querySelectorAll("[fill],[stroke]"))for(let a of ["fill","stroke"]){let v=el.getAttribute(a);if(palette[v])el.setAttribute(a,palette[v])}}e.setAttribute("width",vb[2]);e.setAttribute("height",vb[3]);return{data:new XMLSerializer().serializeToString(e),w:vb[2],h:vb[3]}}
function download(blob,name){let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function svgExport(id){let p=preparedSvg(id);if(p)download(new Blob([p.data],{type:"image/svg+xml;charset=utf-8"}),id+".svg")}
function pngExport(id){let p=preparedSvg(id);if(!p)return;let url=URL.createObjectURL(new Blob([p.data],{type:"image/svg+xml;charset=utf-8"})),img=new Image();img.onload=()=>{let c=document.createElement("canvas");c.width=p.w*3;c.height=p.h*3;c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(blob=>{if(blob)download(blob,id+".png")},"image/png")};img.onerror=()=>{URL.revokeObjectURL(url);alert("Não foi possível converter a figura para PNG.")};img.src=url}
function canvasExport(id,render){let c=$(id),theme=document.documentElement.dataset.exportTheme||"light";try{render(theme);let e=document.createElement("canvas");e.width=c.width;e.height=c.height;let x=e.getContext("2d");x.fillStyle=theme==="dark"?"#1b2225":"#fff";x.fillRect(0,0,e.width,e.height);x.drawImage(c,0,0);e.toBlob(blob=>{if(blob)download(blob,id+".png")},"image/png")}finally{render()}}
function buttons(id,items){$(id).innerHTML="";for(let [s,f] of items){let b=document.createElement("button");b.className="secondary";b.textContent=s;b.onclick=f;$(id).appendChild(b)}}
function tabset(id,items,fn){let t=$(id);t.innerHTML="";for(let [v,s] of items){let b=document.createElement("button");b.textContent=s;b.dataset.v=v;b.onclick=()=>{[...t.children].forEach(a=>a.classList.toggle("active",a===b));fn(v)};t.appendChild(b)}t.firstChild.classList.add("active")}
root.UI={$ ,v,val,fmt,scientific,controls,metric,plot,locus,csv,svgExport,pngExport,canvasExport,buttons,tabset,colors};
})(globalThis);

