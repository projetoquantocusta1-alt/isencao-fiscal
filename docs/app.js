/* Quanto Custa · Isenção Fiscal */
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s);};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};

/* ---------- formatação ---------- */
function brl(v){
  return "R$ "+ (v||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
}
function compact(v){
  v=v||0; var a=Math.abs(v);
  if(a>=1e9) return "R$ "+(v/1e9).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" bi";
  if(a>=1e6) return "R$ "+(v/1e6).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" mi";
  if(a>=1e3) return "R$ "+(v/1e3).toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:0})+" mil";
  return brl(v);
}
function extenso(v){
  v=v||0;
  if(v>=1e9) return (v/1e9).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" bilhões de reais";
  if(v>=1e6) return (v/1e6).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" milhões de reais";
  return brl(v);
}
function periodo(a,b){ return a===b ? a : (a+"–"+b); }

/* ---------- navegação ---------- */
function mostrar(pag){
  $$(".pagina").forEach(function(s){ s.classList.toggle("ativa", s.dataset.pag===pag); });
  $$(".menu nav button").forEach(function(b){ b.classList.toggle("ativo", b.dataset.pag===pag); });
  document.body.classList.remove("menu-aberto");
  window.scrollTo(0,0);
  if(pag==="empresas") iniEmpresas();
}
$$(".menu nav button[data-pag]").forEach(function(b){
  b.addEventListener("click", function(){ mostrar(b.dataset.pag); });
});
$$("[data-ir]").forEach(function(b){ b.addEventListener("click", function(){ mostrar(b.dataset.ir); }); });
var abrir=$("#abrir-menu");
if(abrir) abrir.addEventListener("click", function(){ document.body.classList.toggle("menu-aberto"); });
var veu=$("#veu");
if(veu) veu.addEventListener("click", function(){ document.body.classList.remove("menu-aberto"); });

/* ---------- carga de dados ---------- */
function carregar(url){ return fetch(url).then(function(r){ if(!r.ok) throw new Error(url); return r.json(); }); }

var RESUMO=null, EMPRESAS=null, detCache={};

carregar("dados/resumo.json?v=1").then(function(d){
  RESUMO=d; pintarInicio(d); pintarProgramas(d); pintarMetodo(d);
}).catch(function(){ 
  $("#i-total").textContent="indisponível";
});

/* ---------- INÍCIO ---------- */
function pintarInicio(d){
  $("#i-total").textContent=compact(d.total);
  $("#i-ext").textContent="Ou seja, "+extenso(d.total)+" que deixaram de entrar nos cofres públicos.";
  var anos=d.anos, pi=anos[0], pf=anos[anos.length-1];
  var nprog=d.porPrograma.length;
  var maior=d.porPrograma[0];
  var kpis=[
    [d.empresas.toLocaleString("pt-BR"),"empresas beneficiadas"],
    [periodo(pi,pf),"período coberto"],
    [nprog.toLocaleString("pt-BR"),"programas de incentivo"],
    [compact(maior[1]),"no maior programa"]
  ];
  $("#i-kpis").innerHTML=kpis.map(function(k){
    return '<div class="kpi"><b>'+k[0]+'</b><span>'+k[1]+'</span></div>';
  }).join("");

  // gráfico por ano
  if(window.Chart){
    var cv=$("#g-ano");
    new Chart(cv.getContext("2d"),{
      type:"bar",
      data:{labels:d.porAno.map(function(x){return x[0];}),
        datasets:[{data:d.porAno.map(function(x){return x[1]/1e9;}),
          backgroundColor:"#2463A6",borderRadius:5,maxBarThickness:46}]},
      options:{responsive:true,maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return compact(c.raw*1e9);}}}},
        scales:{y:{ticks:{callback:function(v){return v+" bi";}},grid:{color:"#EEF2F6"}},
          x:{grid:{display:false}}}}
    });
  }

  // barras de programas (top 8)
  pintarBarras($("#i-prog"), d.porPrograma.slice(0,8));

  // top 10 empresas
  $("#i-top").innerHTML=d.top50.slice(0,10).map(function(e){
    return '<li data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'"><span class="nm">'+esc(e[1])+'</span><span class="vl">'+compact(e[2])+'</span></li>';
  }).join("");
  $$("#i-top li").forEach(function(li){
    li.addEventListener("click", function(){ abrirFicha(li.dataset.cnpj, li.dataset.nome); });
  });
}

function pintarBarras(cont, pares){
  var max=pares.reduce(function(m,p){return Math.max(m,p[1]);},0)||1;
  cont.innerHTML=pares.map(function(p){
    var pct=(p[1]/max*100).toFixed(1);
    return '<div class="barra"><div class="rot"><span>'+esc(p[0])+'</span><b>'+compact(p[1])+'</b></div>'+
      '<div class="trilho"><div class="fill" style="width:'+pct+'%"></div></div></div>';
  }).join("");
}

/* ---------- PROGRAMAS ---------- */
function pintarProgramas(d){ pintarBarras($("#p-lista"), d.porPrograma); }

/* ---------- MÉTODO ---------- */
function pintarMetodo(d){
  var anos=d.anos;
  $("#m-periodo").textContent=periodo(anos[0],anos[anos.length-1]);
  $("#m-empresas").textContent=d.empresas.toLocaleString("pt-BR");
  $("#m-total").textContent=brl(d.total);
  $("#m-progs").textContent=d.porPrograma.length.toLocaleString("pt-BR");
  var at=$("#atualizado"); if(at) at.textContent="Fonte: Receita Federal (ECF) · "+periodo(anos[0],anos[anos.length-1]);
}

/* ---------- EMPRESAS ---------- */
var LOTE=100, mostrados=0, filtradas=[], empresasIniciado=false;
function iniEmpresas(){
  if(empresasIniciado) return;
  empresasIniciado=true;
  $("#e-contagem").textContent="Carregando lista de empresas…";
  carregar("dados/empresas.json?v=1").then(function(d){
    EMPRESAS=d; ligarControlesEmpresas(); aplicarFiltro();
  }).catch(function(){ $("#e-contagem").textContent="Não foi possível carregar a lista."; });
}
function ligarControlesEmpresas(){
  var busca=$("#f-busca"), ordem=$("#f-ordem"), mais=$("#e-mais");
  var t;
  busca.addEventListener("input", function(){ clearTimeout(t); t=setTimeout(aplicarFiltro,180); });
  ordem.addEventListener("change", aplicarFiltro);
  mais.addEventListener("click", function(){ render(mostrados+LOTE); });
}
function normal(s){ return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function aplicarFiltro(){
  var q=normal($("#f-busca").value.trim());
  var qd=q.replace(/\D/g,"");
  filtradas = !q ? EMPRESAS.slice() : EMPRESAS.filter(function(e){
    if(normal(e[1]).indexOf(q)>=0) return true;
    if(qd.length>=3 && e[0].replace(/\D/g,"").indexOf(qd)>=0) return true;
    return false;
  });
  var ord=$("#f-ordem").value;
  if(ord==="total") filtradas.sort(function(a,b){return b[3]-a[3];});
  else if(ord==="totalasc") filtradas.sort(function(a,b){return a[3]-b[3];});
  else if(ord==="nome") filtradas.sort(function(a,b){return a[1].localeCompare(b[1],"pt-BR");});
  render(LOTE);
}
function render(ate){
  mostrados=Math.min(ate, filtradas.length);
  var linhas="";
  for(var i=0;i<mostrados;i++){
    var e=filtradas[i];
    linhas+='<tr data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'">'+
      '<td class="col-pos">'+(i+1)+'</td>'+
      '<td><span class="nm">'+esc(e[1])+'</span><span class="cnpj">'+e[0]+'</span></td>'+
      '<td class="col-num">'+compact(e[3])+'</td>'+
      '<td class="col-per">'+periodo(e[4],e[5])+'</td></tr>';
  }
  $("#e-corpo").innerHTML=linhas;
  $$("#e-corpo tr").forEach(function(tr){
    tr.addEventListener("click", function(){ abrirFicha(tr.dataset.cnpj, tr.dataset.nome); });
  });
  $("#e-contagem").textContent=filtradas.length.toLocaleString("pt-BR")+" empresa(s) · mostrando "+mostrados.toLocaleString("pt-BR");
  $("#e-mais").hidden = mostrados>=filtradas.length;
}

/* ---------- FICHA ---------- */
function abrirFicha(cnpj, nome){
  var shard=cnpj.slice(0,2);
  var cx=$("#ficha-corpo");
  cx.innerHTML='<div class="ficha-cab"><h2>'+esc(nome)+'</h2></div><p class="ficha-cnpj">'+cnpj+'</p><p class="ficha-rot">Carregando detalhe…</p>';
  mostrarFicha();
  var p = detCache[shard] ? Promise.resolve(detCache[shard]) : carregar("dados/det/"+shard+".json?v=1").then(function(d){detCache[shard]=d;return d;});
  p.then(function(d){
    var reg=d[cnpj];
    if(!reg){ cx.querySelector(".ficha-rot").textContent="Detalhe indisponível."; return; }
    var total=0, progs=[], anos=[];
    Object.keys(reg.p||{}).forEach(function(k){ progs.push([k,reg.p[k]]); total+=reg.p[k]; });
    Object.keys(reg.y||{}).forEach(function(k){ anos.push([k,reg.y[k]]); });
    progs.sort(function(a,b){return b[1]-a[1];});
    anos.sort(function(a,b){return a[0]<b[0]?-1:1;});
    var h='<div class="ficha-cab"><h2>'+esc(nome)+'</h2></div>'+
      '<p class="ficha-cnpj">'+cnpj+'</p>'+
      '<div class="ficha-total">'+brl(total)+'</div>'+
      '<p class="ficha-rot">total desonerado em IRPJ e CSLL ('+periodo(anos[0][0],anos[anos.length-1][0])+')</p>';
    h+='<div class="ficha-sec"><h3>Por programa</h3><div class="barras">'+barrasHTML(progs)+'</div></div>';
    h+='<div class="ficha-sec"><h3>Por ano</h3><div class="barras">'+barrasHTML(anos)+'</div></div>';
    cx.innerHTML=h;
  }).catch(function(){ var r=cx.querySelector(".ficha-rot"); if(r) r.textContent="Detalhe indisponível."; });
}
function barrasHTML(pares){
  var max=pares.reduce(function(m,p){return Math.max(m,p[1]);},0)||1;
  return pares.map(function(p){
    var pct=(p[1]/max*100).toFixed(1);
    return '<div class="barra"><div class="rot"><span>'+esc(p[0])+'</span><b>'+compact(p[1])+'</b></div>'+
      '<div class="trilho"><div class="fill" style="width:'+pct+'%"></div></div></div>';
  }).join("");
}
var ficha=$("#ficha");
function mostrarFicha(){ ficha.hidden=false; document.body.style.overflow="hidden"; }
function fecharFicha(){ ficha.hidden=true; document.body.style.overflow=""; }
$("#ficha-fechar").addEventListener("click", fecharFicha);
ficha.addEventListener("click", function(e){ if(e.target===ficha) fecharFicha(); });
document.addEventListener("keydown", function(e){ if(e.key==="Escape" && !ficha.hidden) fecharFicha(); });

/* ---------- util ---------- */
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }

})();
