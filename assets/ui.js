/* shared controls, plots, exports */
(function(root){"use strict";
const $=id=>document.getElementById(id), v=id=>+$(id).value, val=id=>$(id).value, fmt=(x,n=3)=>Number.isFinite(x)?Number(x).toFixed(n):"indef.";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* Scientific notation for HTML labels and SVG axis/legend text.
   Native select options remain plain text for reliable cross-browser rendering. */
const scientificPattern=/(?:[στεXCFGHLMNρJYt]([xyz′]{1,5}|[0-9]{1,2}|[₀₁₂₃₄₅₆₇₈₉ᵢⱼₓᵧ]+)([ᵖ²³])?)|[στεαγβλνΦθρσπτ](?:[ᵖ²³])?|[WdpY][ᵖ²³]|(?:\b[KFEGHLMNCQabrnpY]\b)|[²³ᵖ]/gu;
const unicodeSub={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","ᵢ":"i","ⱼ":"j","ₓ":"x","ᵧ":"y"};
const unicodeSup={"ᵖ":"p","²":"2","³":"3"};
function scientific(value,svg=false){let s=String(value),out="",pos=0;for(let m of s.matchAll(scientificPattern)){out+=esc(s.slice(pos,m.index));let token=m[0],base=token[0],sub=m[1]||"",power=m[2]||(!sub&&unicodeSup[token.at(-1)]?token.at(-1):"");sub=[...sub].map(c=>unicodeSub[c]||c).join("");let sup=unicodeSup[power]||"";
if(token.length===1&&unicodeSup[token]){out+=svg?'<tspan baseline-shift="super" font-size="75%">'+esc(unicodeSup[token])+'</tspan>':'<sup>'+esc(unicodeSup[token])+'</sup>';}
else if(svg){out+='<tspan font-family="Cambria Math, STIX Two Math, Georgia, serif" font-style="italic">'+esc(base)+(sub?'<tspan baseline-shift="sub" font-size="75%">'+esc(sub)+'</tspan>':'')+(sup?'<tspan baseline-shift="super" font-size="75%">'+esc(sup)+'</tspan>':'')+'</tspan>'}
else{out+='<span class="math-symbol">'+esc(base)+(sub?'<sub>'+esc(sub)+'</sub>':'')+(sup?'<sup>'+esc(sup)+'</sup>':'')+'</span>'}
pos=m.index+token.length}return out+esc(s.slice(pos))}
function controls(target,defs,fn){
$(target).innerHTML=defs.map(d=>{let [id,label,lo,hi,step,x]=d;if(Array.isArray(lo))return '<div class="control"><label for="'+id+'">' +scientific(label)+'</label><select id="'+id+'">'+lo.map(a=>'<option value="'+esc(a[0])+'" '+(a[0]===hi?'selected':'')+'>'+esc(a[1])+'</option>').join("")+'</select></div>';return '<div class="control"><label for="'+id+'">' +scientific(label)+'<output id="'+id+'Out"></output></label><div class="range-row"><input id="'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"><input id="'+id+'Num" aria-label="'+esc(label)+' — valor" type="number" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"></div></div>'}).join("");
for(let d of defs){let id=d[0],r=$(id);r.oninput=()=>{refresh();fn()};if(!Array.isArray(d[2])){let n=$(id+"Num");n.onchange=()=>{if(n.value!==""&&Number.isFinite(+n.value)){r.value=Math.max(d[2],Math.min(d[3],+n.value));}refresh();fn()};n.onkeydown=e=>{if(e.key==="Enter")n.blur()}}}
function refresh(){for(let d of defs)if(!Array.isArray(d[2])){let id=d[0],s=fmt(v(id),Math.max(0,(String(d[4]).split(".")[1]||"").length));$(id+"Out").textContent=s;$(id+"Num").value=s}}refresh();return refresh}
function metric(id,items){$(id).innerHTML=items.map(([a,b])=>'<div class="metric">' +scientific(a)+'<b>'+esc(b)+'</b></div>').join("")}
const colors=["#226b91","#bc7926","#14856b","#a459aa","#84929c","#c54f51"];
function plot(id,series,o={}){const W=490,H=350+Math.max(0,Math.ceil(series.filter(a=>a.name).length/3)-1)*16,T=20,B=285,L=o.square?115:69,R=o.square?380:468;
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
 let pos=0;series.forEach((a,i)=>{if(!a.name)return;let x=17+pos%3*158,y=335+Math.floor(pos/3)*16;pos++;s+=(a.dots?'<circle cx="'+(x+7)+'" cy="'+(y-4)+'" r="3.5" fill="'+(a.c||colors[i%colors.length])+'"/>':'<path d="M'+x+' '+(y-4)+'h15" stroke="'+(a.c||colors[i%colors.length])+'" stroke-width="2.5" '+(a.dash?'stroke-dasharray="5 4"':'')+'/>')+'<text x="'+(x+19)+'" y="'+y+'">'+scientific(a.name,true)+'</text>'});$(id).innerHTML=s+"</svg>";
}
function locus(f,scale=1){return Array.from({length:361},(_,i)=>{let a=i*Math.PI/180,x=Math.cos(a),y=Math.sin(a),s=scale/f(x,y);return [s*x,s*y]})}
function csv(name,head,rows){let out=[head.join(","),...rows.map(r=>r.map(x=>typeof x==="number"?Number.isFinite(x)?x:"":'"'+String(x).replaceAll('"','""')+'"').join(","))].join("\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([out],{type:"text/csv;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function svgExport(id){let e=$(id).querySelector("svg");if(!e)return;e=e.cloneNode(true);e.setAttribute("xmlns","http://www.w3.org/2000/svg");let style=document.createElementNS("http://www.w3.org/2000/svg","style");style.textContent="text{font:12px Arial,sans-serif;fill:#222}";e.prepend(style);let a=document.createElement("a");let data=new XMLSerializer().serializeToString(e);a.href=URL.createObjectURL(new Blob([data],{type:"image/svg+xml"}));a.download=id+".svg";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function buttons(id,items){$(id).innerHTML="";for(let [s,f] of items){let b=document.createElement("button");b.className="secondary";b.textContent=s;b.onclick=f;$(id).appendChild(b)}}
function tabset(id,items,fn){let t=$(id);t.innerHTML="";for(let [v,s] of items){let b=document.createElement("button");b.textContent=s;b.dataset.v=v;b.onclick=()=>{[...t.children].forEach(a=>a.classList.toggle("active",a===b));fn(v)};t.appendChild(b)}t.firstChild.classList.add("active")}
root.UI={$ ,v,val,fmt,scientific,controls,metric,plot,locus,csv,svgExport,buttons,tabset,colors};
})(globalThis);