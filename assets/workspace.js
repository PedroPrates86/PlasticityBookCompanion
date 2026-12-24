/* Presentation helpers; constitutive calculations remain in the original modules. */
(function(){
"use strict";
const $=id=>document.getElementById(id), page=document.body.dataset.lab;
const create=(tag,cls)=>{let e=document.createElement(tag);if(cls)e.className=cls;return e};
const panel=document.querySelector(".layout>aside"),results=document.querySelector(".layout>div");
if(!panel||!results)return;
const layout=panel.parentElement;panel.id=panel.id||"material-parameters";
const mobileToggle=create("button","mobile-parameters");mobileToggle.type="button";mobileToggle.setAttribute("aria-controls",panel.id);mobileToggle.setAttribute("aria-expanded","false");mobileToggle.textContent="Parâmetros e configurações +";layout.insertBefore(mobileToggle,panel);mobileToggle.addEventListener("click",()=>{const open=layout.classList.toggle("params-open");mobileToggle.setAttribute("aria-expanded",String(open));mobileToggle.textContent=open?"Parâmetros e configurações −":"Parâmetros e configurações +"});
function group(container,title,ids,open=true){let p=$(container),d=create("details","control-group"),s=create("summary");s.textContent=title;d.append(s);d.open=open;p.append(d);for(let id of ids){let e=$(id);if(e)d.append(e.closest(".control"))}return d}
function showControl(id,show){let e=$(id);if(e)e.closest(".control").hidden=!show}
function primary(id,index=0){let e=$(id)?.children[index];if(e)e.classList.add("primary")}
function topTools(anchor){let t=$("tools");if(t&&$(anchor))$(anchor).before(t)}
function chart(id,title,cls=""){let e=$(id);if(!e)return;let card=create("div","chart-card "+cls),head=create("div","chart-head"),h=create("h3"),b=create("button");h.innerHTML=UI.scientific(title);b.textContent="SVG";b.title="Exportar "+title+" em SVG";b.setAttribute("aria-label",b.title);b.onclick=()=>UI.svgExport(id);head.append(h,b);e.before(card);card.append(head,e);return card}
function chartTitle(id,title){let h=$(id)?.closest(".chart-card")?.querySelector("h3");if(h){h.innerHTML=UI.scientific(title);let b=h.nextElementSibling;if(b){b.title="Exportar "+title+" em SVG";b.setAttribute("aria-label",b.title)}}}
function tabs(parent,sections,labels,onChange=()=>{}){let nav=create("div","workspace-tabs");nav.setAttribute("role","tablist");nav.setAttribute("aria-label","Vistas do laboratório");parent.insertBefore(nav,sections[0]);let bs=labels.map((label,i)=>{let b=create("button");b.type="button";b.textContent=label;b.id="view-tab-"+i;b.setAttribute("role","tab");b.setAttribute("aria-controls","view-panel-"+i);b.onclick=()=>activate(i);nav.append(b);sections[i].id=sections[i].id||"view-panel-"+i; b.setAttribute("aria-controls",sections[i].id);sections[i].setAttribute("role","tabpanel");sections[i].setAttribute("aria-labelledby",b.id);return b});function activate(i){sections.forEach((s,j)=>{s.hidden=i!==j;bs[j].setAttribute("aria-selected",String(i===j));bs[j].tabIndex=i===j?0:-1});onChange(i)}nav.onkeydown=e=>{let i=bs.indexOf(document.activeElement);if(i<0)return;let next=e.key==="ArrowRight"?(i+1)%bs.length:e.key==="ArrowLeft"?(i+bs.length-1)%bs.length:e.key==="Home"?0:e.key==="End"?bs.length-1:-1;if(next>=0){e.preventDefault();activate(next);bs[next].focus()}};activate(0);return activate}
const sections=[...results.children].filter(e=>e.tagName==="SECTION");
function watch(ids,fn){document.addEventListener("input",e=>{if(ids.includes(e.target.id))fn()});document.addEventListener("change",e=>{if(ids.includes(e.target.id))fn()});fn()}
if(page==="fundamentals"){
 let t=panel.querySelector("h2"),intro=panel.querySelector(".sub"),stress=["sx","sy","sz","tyz","txz","txy"],flow=["angle","pot","pf","pg","ph","dl"];topTools("ctrl");
 chart("principal","Tensões principais","plot-single");chart("normal","Superfície e direção de fluxo");chart("flow","Incrementos de deformação plástica");chart("convex","Dois estados de cedência","plot-single");
 let current=0;let sync=()=>{let non=$("pot").value==="non";for(let id of [...stress,...flow,"angleB"])showControl(id,current===0?stress.includes(id):current===1?flow.includes(id)&&(!["pf","pg","ph"].includes(id)||non):current===2?["angle","angleB"].includes(id):false);[...$("tools").children].forEach((b,j)=>b.hidden=current===0?j===3:current===1?j!==3:true);intro.hidden=current!==0;t.textContent=["Estado de tensão","Potencial e fluxo","Pontos A e B","Exercícios"][current];$("ctrl").hidden=current===3};
 tabs(results,sections,["Tensões e invariantes","Normalidade","Convexidade","Exercícios"],i=>{current=i;sync()});watch(["pot"],sync);
}else if(page==="yield"){
 $("sectionControls").classList.add("compact-controls");$("viewCtrls").classList.add("compact-controls");$("params").before($("tools"));
 chart("locus","Corte normalizado","plot-single");for(let [id,label] of [["sig","Tensão de cedência σ(α) / Y"],["tau","Tensão de corte τ(α) / Y"],["r","Coeficiente de Lankford r(α)"]])chart(id,label);
 let canvas=$("surface"),a=create("div","view-actions");for(let [label,action] of [["−","out"],["+","in"],["Repor vista","reset"]]){let b=create("button");b.textContent=label;b.setAttribute("aria-label",action==="out"?"Reduzir zoom":action==="in"?"Aumentar zoom":label);b.onclick=()=>canvas.dispatchEvent(new CustomEvent("view-action",{detail:action}));a.append(b)}canvas.before(a);
 let title=create("h3");title.textContent="Parâmetros do critério";$("params").before(title);let sync=()=>{title.hidden=$("params").children.length===0};new MutationObserver(sync).observe($("params"),{childList:true});sync();
 tabs(results,sections,["Superfície 2D","Superfície 3D","Resposta direcional","Formulação e exercícios"]);
}else if(page==="hardening"){
 group("ctrl","Elasticidade",["E","nu"]);group("ctrl","Encruamento isotrópico",["kind","y0","H","K","n","Q","b"]);group("ctrl","Encruamento cinemático",["kin","C","gamma"]);group("ctrl","Percurso de carga",["pathType","amp","steps"]);
 let sync=()=>{let k=$("kind").value,c=$("kin").value;for(let [id,show] of [["H",["linear","mixed"].includes(k)],["K",["Swift","Ludwik"].includes(k)],["n",["Swift","Ludwik"].includes(k)],["Q",["Voce","mixed"].includes(k)],["b",["Voce","mixed"].includes(k)],["C",c!=="none"],["gamma",c==="af"]])showControl(id,show)};watch(["kind","kin"],sync);
 let first=sections[0].querySelector(".charts"),second=sections[1].querySelector(".charts"),locus=$("locus").parentElement,path=$("path").parentElement;let ph=path.querySelector("h3");if(ph)ph.remove();let rh=$("response").parentElement.querySelector("h3");if(rh)rh.remove();first.append(locus);second.prepend(path);
 let frame=create("div","frame-box");$("metrics").after(frame);frame.append($("frameControl"),$("tools"));primary("tools");chart("response","Tensão–deformação");chart("locus","Evolução do corte de cedência");chart("path","Trajetória de tensão");chart("hard","Encruamento e translação");chart("work","Trabalho plástico");
 tabs(results,sections,["Simulação","Trajetória e variáveis internas","Formulação e exercícios"]);
}else if(page==="identification"){
 topTools("ctrl");primary("tools");group("ctrl","Material real (Hill48)",["TF","TG","TN"]);group("ctrl","Dados sintéticos",["angles","noise","seed","useR","useS","useB"]);group("ctrl","Otimização e pesos",["init","method","wr","ws"]);watch(["useR","useS"],()=>{showControl("wr",$("useR").value==="yes");showControl("ws",$("useS").value==="yes")});
 for(let [id,title] of [["sig","Tensão de cedência"],["r","Coeficiente r"],["tau","Tensão de corte"],["history","Convergência da função objetivo"],["swift","Curva de encruamento Swift"]])chart(id,title,id==="swift"?"plot-single":"");$("swiftCtrl").classList.add("compact-controls");primary("swiftTools");tabs(results,sections,["Identificação Hill48","Sensibilidade","Identificação Swift","Metodologia e exercícios"],i=>panel.hidden=i===2||i===3); // use full results width when no Hill controls
 let obs=new MutationObserver(()=>document.querySelector(".layout").classList.toggle("results-full",panel.hidden));obs.observe(panel,{attributes:true,attributeFilter:["hidden"]});
}else if(page==="virtual"){
 topTools("common");panel.insertBefore($("specific"),$("common"));let a=create("h3"),b=create("h3");a.textContent="Condições do ensaio";b.textContent="Material e encruamento";$("specific").before(a);$("common").before(b);group("common","Anisotropia Hill48",["F","G","H","N"]);group("common","Lei Swift",["Y0","K","n"],false);
 let diagram=chart("diagram","Esquema do ensaio","diagram-card");$("metrics").after(diagram);diagram.style.marginBottom="14px";
 for(let j=1;j<=4;j++)chart("chart"+j,"Resultado "+j);
 let names={tension:["Rotação dos eixos","Tensão axial","Curva equivalente","Anisotropia instantânea"],shear:["Tensões","Razões de tensão","Curva equivalente","Razões de deformação"],bulge:["Tensões biaxiais","Curva equivalente","Pressão hidráulica","Evolução da espessura"]};
 function labels(){let t=$("tabs").querySelector(".active")?.dataset.v||"tension";names[t].forEach((name,i)=>chartTitle("chart"+(i+1),name))} $("tabs").addEventListener("click",labels);labels();
 tabs(results,sections,["Resultados","Formulação e interpretação","Exercícios e casos"]);
}
})();
