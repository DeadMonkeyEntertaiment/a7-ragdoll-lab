(function(){
"use strict";
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function get(u){return fetch(u,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
function num(v){return typeof v==="number"?(Math.round(v*100)/100).toString():String(v)}

function metricsTable(rows,showScn,titles){
  var w=el("div","tablewrap"),t=el("table"),h=el("tr");
  var cols=(showScn?["Escenario"]:[]).concat(["Métrica","Unidad","Actual","Mejorado","Cambio"]);
  cols.forEach(function(c,i){var th=el("th",i>=cols.length-3?"n":"",c);h.appendChild(th)});
  t.appendChild(h);
  rows.forEach(function(m){
    var tr=el("tr",m.sample?"sample":"");
    if(showScn)tr.appendChild(el("td","",titles[m.scenario]||m.scenario));
    tr.appendChild(el("td","metric",m.metric));
    tr.appendChild(el("td","",m.unit||""));
    var c=el("td","n",num(m.current)),e=el("td","n",num(m.enhanced));
    var better=m.current===m.enhanced?null:((m.enhanced<m.current)===!!m.lowerIsBetter?"enh":"cur");
    if(better==="enh")e.className="n win";
    if(better==="cur")c.className="n win cur";
    tr.appendChild(c);tr.appendChild(e);
    var d="0%";
    if(m.current!==0)d=(m.enhanced>=m.current?"+":"")+Math.round((m.enhanced-m.current)/Math.abs(m.current)*100)+"%";
    tr.appendChild(el("td","n",d+(better==="cur"?" (peor)":"")));
    t.appendChild(tr);
  });
  w.appendChild(t);return w;
}

function pending(stage,vid,s){
  var p=el("div","pend");
  if(s.poster){var i=new Image();i.alt="";i.onload=function(){p.insertBefore(i,p.firstChild)};i.src=s.poster}
  p.appendChild(el("span","","Video pendiente"));
  stage.replaceChild(p,vid);
}

var io="IntersectionObserver" in window?new IntersectionObserver(function(es){
  es.forEach(function(en){
    var v=en.target;
    if(en.isIntersecting){
      if(!v.dataset.checked){
        v.dataset.checked="1";
        fetch(v.dataset.src,{method:"HEAD"}).then(function(r){
          if(!r.ok)throw 0;
          v.src=v.dataset.src;v.load();v.play().catch(function(){});
        }).catch(function(){pending(v.parentNode,v,v._s)});
      }else if(v.src&&v.paused)v.play().catch(function(){});
    }else if(!v.paused)v.pause();
  });
},{threshold:.4}):null;

function scenario(s,rows){
  var f=el("article","scn");f.id=s.id;
  var h=el("h3","",s.title);
  if(s.sample)h.appendChild(el("span","tag","muestra"));
  f.appendChild(h);
  if(s.description)f.appendChild(el("p","",s.description));
  var st=el("div","stage");
  st.appendChild(el("span","lab l","Actual"));st.appendChild(el("span","lab r","Mejorado"));
  var v=document.createElement("video");
  v.muted=true;v.loop=true;v.controls=true;v.playsInline=true;v.setAttribute("playsinline","");
  v.setAttribute("muted","");v.preload="none";
  if(s.poster)v.poster=s.poster;
  v.setAttribute("aria-label",s.title+": izquierda actual, derecha mejorado");
  v.dataset.src=s.video;v._s=s;
  st.appendChild(v);f.appendChild(st);
  if(s.note)f.appendChild(el("p","note",s.note));
  if(rows.length)f.appendChild(metricsTable(rows,false));
  if(io)io.observe(v);else{v.preload="metadata";v.src=s.video}
  return f;
}

Promise.all([get("data/meta.json"),get("data/scenarios.json"),get("data/metrics.json")]).then(function(r){
  var meta=r[0],scs=r[1],ms=r[2],titles={};
  document.getElementById("summary").textContent=meta.summary||"";
  var anySample=meta.sample||scs.some(function(s){return s.sample})||ms.some(function(m){return m.sample});
  document.getElementById("sample-banner").hidden=!anySample;
  var list=document.getElementById("scenario-list");
  scs.forEach(function(s){titles[s.id]=s.title;
    list.appendChild(scenario(s,ms.filter(function(m){return m.scenario===s.id})))});
  if(!scs.length)list.appendChild(el("p","hint","Sin escenarios cargados."));
  var mt=document.getElementById("metrics-table");
  if(ms.length)mt.appendChild(metricsTable(ms,true,titles));else mt.appendChild(el("p","hint","Sin métricas cargadas."));
  var ul=document.getElementById("issue-list");
  (meta.knownIssues||[]).forEach(function(i){ul.appendChild(el("li","",i))});
  if(!ul.children.length)ul.appendChild(el("li","","Sin problemas registrados."));
  var parts=["Fecha: "+meta.date,"Rama: "+meta.branch,"Commit: "+meta.commit];
  if(meta.characters&&meta.characters.length)parts.push("Personajes: "+meta.characters.join(", "));
  document.getElementById("foot").textContent=parts.join("  |  ");
}).catch(function(){
  document.getElementById("summary").textContent="No se pudieron cargar los datos. Si abriste el archivo directamente, usa un servidor local o la versión publicada.";
});
})();
