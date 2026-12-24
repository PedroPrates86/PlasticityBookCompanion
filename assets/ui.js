/* shared controls, plots, exports */
(function(root){"use strict";
const $=id=>document.getElementById(id), v=id=>+$(id).value, val=id=>$(id).value, fmt=(x,n=3)=>Number.isFinite(x)?Number(x).toFixed(n):"indef.";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function controls(target,defs,fn){$(target).innerHTML=defs.map(d=>{let [id,label,lo,hi,step,x]=d;if(Array.isArray(lo))return '<div class="control"><label for="'+id+'">'+esc(label)+'</label><select id="'+id+'">'+lo.map(a=>'<option value="'+esc(a[0])+'" '+(a[0]===hi?'selected':'')+'>'+esc(a[1])+'</option>').join("")+'</select></div>';return '<div class="control"><label for="'+id+'">'+esc(label)+'<output id="'+id+'Out"></output></label><input id="'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"></div>'}).join("");for(let d of defs){$(d[0]).oninput=()=>{refresh();fn()}}function refresh(){for(let d of defs)if(!Array.isArray(d[2]))$(d[0]+"Out").textContent=fmt(v(d[0]),Math.max(0,(String(d[4]).split(".")[1]||"").length))}refresh();return refresh}
function metric(id,items){$(id).innerHTML=items.map(([a,b])=>'<div class="metric">'+esc(a)+'<b>'+esc(b)+'</b></div>').join("")}
const colors=["#226b91","#bc7926","#14856b","#a459aa","#84929c","#c54f51"];
function plot(id,series,o={}){const W=490,H=350,T=20,B=285,L=o.square?115:62,R=o.square?380:468;
 let all=series.flatMap(a=>a.p).filter(a=>a.every(Number.isFinite));if(!all.length)all=[[0,0],[1,1]];
 let minX=o.x?.[0]??Math.min(...all.map(a=>a[0])),maxX=o.x?.[1]??Math.max(...all.map(a=>a[0])),minY=o.y?.[0]??Math.min(...all.map(a=>a[1])),maxY=o.y?.[1]??Math.max(...all.map(a=>a[1]));if(minX===maxX){minX-=1;maxX+=1}if(minY===maxY){minY-=1;maxY+=1}
 if(o.square){let m=Math.max(...[minX,maxX,minY,maxY].map(Math.abs));minX=minY=-m;maxX=maxY=m}
 let X=x=>L+(x-minX)/(maxX-minX)*(R-L),Y=y=>B-(y-minY)/(maxY-minY)*(B-T),num=(x,r)=>fmt(x,r>30?0:r>4?1:r>.4?2:3);
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||"Gráfico científico")+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'" fill="#fafcfd"/><defs><clipPath id="clip-'+id+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'"/></clipPath></defs>';
 for(let i=0;i<=4;i++){let x=minX+(maxX-minX)*i/4,y=minY+(maxY-minY)*i/4;s+='<path d="M'+X(x)+' '+T+'V'+B+' M'+L+' '+Y(y)+'H'+R+'" stroke="#e0e8ed"/><text x="'+X(x)+'" y="'+(B+15)+'" text-anchor="middle">'+num(x,maxX-minX)+'</text><text x="'+(L-8)+'" y="'+(Y(y)+4)+'" text-anchor="end">'+num(y,maxY-minY)+'</text>'}
 s+='<path d="M'+L+' '+T+'V'+B+'H'+R+'" fill="none" stroke="#718493"/>';
 if(minX<0&&maxX>0)s+='<path d="M'+X(0)+' '+T+'V'+B+'" stroke="#b1c0c9"/>';if(minY<0&&maxY>0)s+='<path d="M'+L+' '+Y(0)+'H'+R+'" stroke="#b1c0c9"/>';
 s+='<text x="'+((L+R)/2)+'" y="317" text-anchor="middle">'+esc(o.xlab||"")+'</text><text transform="translate(14 '+((T+B)/2)+') rotate(-90)" text-anchor="middle">'+esc(o.ylab||"")+'</text><g clip-path="url(#clip-'+id+')">';
 series.forEach((a,i)=>{let color=a.c||colors[i%colors.length];if(a.dots){s+=a.p.filter(p=>p.every(Number.isFinite)).map(p=>'<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="3" fill="'+color+'"/>').join("")}else{let path="",open=false;for(let p of a.p){if(p.every(Number.isFinite)&&Math.abs(p[1])<1e8){path+=(open?"L":"M")+X(p[0])+" "+Y(p[1])+" ";open=true}else open=false} s+='<path d="'+path+'" stroke="'+color+'" stroke-width="2.1" fill="none" '+(a.dash?'stroke-dasharray="5 4"':'')+'/>'}});
 if(o.extra)s+=o.extra(X,Y);s+="</g>";
 let pos=0;series.forEach((a,i)=>{if(!a.name)return;let x=15+pos%4*119,y=335+Math.floor(pos/4)*12;pos++;s+='<path d="M'+x+' '+(y-4)+'h15" stroke="'+(a.c||colors[i%colors.length])+'" stroke-width="2.5"/><text x="'+(x+19)+'" y="'+y+'">'+esc(a.name)+'</text>'});$(id).innerHTML=s+"</svg>";
}
function locus(f,scale=1){return Array.from({length:361},(_,i)=>{let a=i*Math.PI/180,x=Math.cos(a),y=Math.sin(a),s=scale/f(x,y);return [s*x,s*y]})}
function csv(name,head,rows){let out=[head.join(","),...rows.map(r=>r.map(x=>typeof x==="number"?Number.isFinite(x)?x:"":'"'+String(x).replaceAll('"','""')+'"').join(","))].join("\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([out],{type:"text/csv;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function svgExport(id){let e=$(id).querySelector("svg");if(!e)return;let a=document.createElement("a");let data=new XMLSerializer().serializeToString(e);a.href=URL.createObjectURL(new Blob([data],{type:"image/svg+xml"}));a.download=id+".svg";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function buttons(id,items){$(id).innerHTML="";for(let [s,f] of items){let b=document.createElement("button");b.className="secondary";b.textContent=s;b.onclick=f;$(id).appendChild(b)}}
function tabset(id,items,fn){let t=$(id);t.innerHTML="";for(let [v,s] of items){let b=document.createElement("button");b.textContent=s;b.dataset.v=v;b.onclick=()=>{[...t.children].forEach(a=>a.classList.toggle("active",a===b));fn(v)};t.appendChild(b)}t.firstChild.classList.add("active")}
root.UI={$ ,v,val,fmt,controls,metric,plot,locus,csv,svgExport,buttons,tabset,colors};
})(globalThis);