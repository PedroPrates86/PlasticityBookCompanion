/* Shared appearance preferences, independent of the numerical models. */
(function(){
"use strict";
const root=document.documentElement;
function get(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,v)}catch(e){}}
root.dataset.theme=get("plasticity-book-theme","light")==="light"?"light":"dark";
root.dataset.exportTheme=get("plasticity-export-theme","light")==="dark"?"dark":"light";
document.addEventListener("DOMContentLoaded",()=>{
 const nav=document.querySelector(".lab-nav,.masthead");if(!nav)return;
 const box=document.createElement("div");box.className="appearance";
 const b=document.createElement("button");b.type="button";b.className="theme-toggle";
 function label(){let dark=root.dataset.theme==="dark";b.textContent=dark?"☀ Claro":"◐ Escuro";b.setAttribute("aria-label",dark?"Ativar tema claro":"Ativar tema escuro");b.setAttribute("aria-pressed",String(dark))}
 b.onclick=()=>{root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";save("plasticity-book-theme",root.dataset.theme);label();document.dispatchEvent(new CustomEvent("plasticity-theme-change"))};label();box.append(b);
 if(document.body.dataset.lab){const l=document.createElement("label");l.className="export-theme";l.textContent="Exportação ";const s=document.createElement("select");s.setAttribute("aria-label","Tema da figura exportada");for(const [v,t] of [["light","Claro"],["dark","Escuro"]]){let o=document.createElement("option");o.value=v;o.textContent=t;s.append(o)}s.value=root.dataset.exportTheme;s.onchange=()=>{root.dataset.exportTheme=s.value;save("plasticity-export-theme",s.value)};l.append(s);box.append(l)}
 nav.append(box);
});
})();
