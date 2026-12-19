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

/* ---------- cores da marca ---------- */
var COR={navy:"#10243A",azul:"#2463A6",azulClaro:"#6FA3DC",verde:"#23966B",
  verdeClaro:"#3FC491",ardosia:"#5B7189",cinza:"#F1F4F7",ambar:"#D69A32"};
var PARCIAIS={};

/* rótulo em R$ bi no topo das barras */
var rotuloBi={
  id:"rotuloBi",
  afterDatasetsDraw:function(ch){
    var ctx=ch.ctx, ds=ch.data.datasets[0], meta=ch.getDatasetMeta(0);
    ctx.save();
    ctx.font="600 11px 'IBM Plex Mono', monospace";
    ctx.fillStyle=COR.navy; ctx.textAlign="center";
    meta.data.forEach(function(bar,i){
      var v=ds.data[i]; if(v==null) return;
      var txt=v>=1 ? v.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}) :
        v.toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:1});
      ctx.fillText(txt, bar.x, bar.y-6);
    });
    ctx.restore();
  }
};

/* animação de contagem (conta até o valor) */
function animar(el, ate, fmt){
  var dur=900, ini=null;
  function passo(t){
    if(!ini) ini=t;
    var p=Math.min((t-ini)/dur,1);
    var e=1-Math.pow(1-p,3); // easeOut
    el.textContent=fmt(ate*e);
    if(p<1) requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
}

/* contador de visitas (GoatCounter), igual aos outros sites */
function visitas(){
  try{
    fetch("https://quantocustaum.goatcounter.com/counter/TOTAL.json")
      .then(function(r){return r.ok?r.json():null;})
      .then(function(d){
        var n=d&&parseInt(String(d.count||"").replace(/\D/g,""),10);
        if(!n) return;
        var linha=document.querySelector("[data-visitas]");
        if(linha){ linha.querySelector("b").textContent=n.toLocaleString("pt-BR"); linha.hidden=false; }
      }).catch(function(){});
  }catch(e){}
}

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

carregar("dados/resumo.json?v=2").then(function(d){
  RESUMO=d;
  (d.projecao&&d.projecao.parciais||[]).forEach(function(a){ PARCIAIS[a]=true; });
  pintarInicio(d); pintarProgramas(d); pintarProjecoes(d); pintarMetodo(d);
}).catch(function(){
  $("#i-total").textContent="indisponível";
});
visitas();

/* ---------- INÍCIO ---------- */
function pintarInicio(d){
  animar($("#i-total"), d.total, compact);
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

  // gráfico por ano (anos parciais em âmbar)
  if(window.Chart){
    var cv=$("#g-ano");
    new Chart(cv.getContext("2d"),{
      type:"bar",
      data:{labels:d.porAno.map(function(x){return x[0];}),
        datasets:[{data:d.porAno.map(function(x){return x[1]/1e9;}),
          backgroundColor:d.porAno.map(function(x){return PARCIAIS[x[0]]?COR.ambar:COR.azul;}),
          borderRadius:5,maxBarThickness:46}]},
      options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:22}},
        plugins:{legend:{display:false},tooltip:{callbacks:{
          title:function(c){return c[0].label+(PARCIAIS[c[0].label]?" (parcial)":"");},
          label:function(c){return compact(c.raw*1e9);}}}},
        scales:{y:{ticks:{callback:function(v){return "R$ "+v+" bi";}},grid:{color:"#EEF2F6"},beginAtZero:true},
          x:{grid:{display:false}}}},
      plugins:[rotuloBi]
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

/* ---------- PROJEÇÕES ---------- */
function pintarProjecoes(d){
  var pj=d.projecao; if(!pj) return;
  var bi=function(v){return "R$ "+(v/1e9).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" bi";};

  // KPIs
  var futUlt=pj.futuros[pj.futuros.length-1];
  var kpis=[
    [(pj.slope>=0?"+":"")+bi(pj.slope),"de crescimento por ano"],
    [(pj.r2*100).toFixed(0)+"%","de aderência da reta (R²)"],
    [bi(pj.futuros[0][1]),"projetado para "+pj.futuros[0][0]],
    [bi(futUlt[1]),"projetado para "+futUlt[0]]
  ];
  $("#pj-kpis").innerHTML=kpis.map(function(k){
    return '<div class="kpi"><b>'+k[0]+'</b><span>'+k[1]+'</span></div>';}).join("");

  // dados do gráfico
  var obs=d.porAno;                       // [[ano,valor]]
  var anosObs=obs.map(function(x){return x[0];});
  var anosFut=pj.futuros.map(function(x){return String(x[0]);});
  var labels=anosObs.concat(anosFut);
  var barras=obs.map(function(x){return x[1]/1e9;}).concat(anosFut.map(function(){return null;}));
  var corBar=obs.map(function(x){return PARCIAIS[x[0]]?COR.ambar:COR.azul;}).concat(anosFut.map(function(){return COR.azul;}));
  // linha de tendência: ajustada nos anos observados + projeção
  var trend={}; pj.tendencia.forEach(function(x){trend[String(x[0])]=x[1];});
  pj.futuros.forEach(function(x){trend[String(x[0])]=x[1];});
  var linha=labels.map(function(a){return trend[a]!=null?trend[a]/1e9:null;});
  var corte=pj.anoCorte;

  if(window.Chart){
    new Chart($("#g-proj").getContext("2d"),{
      data:{labels:labels,datasets:[
        {type:"bar",label:"Reportado",data:barras,backgroundColor:corBar,borderRadius:5,maxBarThickness:40,order:2},
        {type:"line",label:"Tendência / projeção",data:linha,borderColor:COR.verde,
          backgroundColor:COR.verde,borderWidth:2.5,pointRadius:3,pointBackgroundColor:COR.verde,
          tension:0,order:1,
          segment:{borderDash:function(c){ return Number(labels[c.p1DataIndex])>corte ? [6,5] : undefined; }}}
      ]},
      options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:10}},
        interaction:{mode:"index",intersect:false},
        plugins:{legend:{display:true,labels:{boxWidth:14,usePointStyle:true,font:{size:12}}},
          tooltip:{callbacks:{
            title:function(c){var y=c[0].label; return y+(PARCIAIS[y]?" (parcial)":(Number(y)>corte?" (projetado)":""));},
            label:function(c){ if(c.raw==null) return null; return c.dataset.label+": "+compact(c.raw*1e9);}}}},
        scales:{y:{ticks:{callback:function(v){return "R$ "+v+" bi";}},grid:{color:"#EEF2F6"},beginAtZero:true},
          x:{grid:{display:false}}}}
    });
  }

  // projeção futura (barras)
  pintarBarras($("#pj-futuros"), pj.futuros.map(function(x){return [String(x[0]),x[1]];}));

  // como foi feita
  var eqSlope=(pj.slope/1e9).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
  var eqInt=(pj.intercept/1e9).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
  $("#pj-metodo").innerHTML=
    "<p>"+esc(pj.metodo)+"</p>"+
    "<p>A reta estimada é:</p>"+
    '<p class="eq">valor ≈ '+eqSlope+' bi × (ano − '+pj.anoBase+') + '+eqInt+' bi</p>'+
    "<p>Ou seja, o total cresce cerca de <b>R$ "+eqSlope+" bi por ano</b>. "+
    "A reta explica <b>"+(pj.r2*100).toFixed(0)+"%</b> da variação dos anos usados (R² = "+pj.r2.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+").</p>";

  // aviso
  $("#pj-aviso").innerHTML="<h2>⚠️ Leia com cuidado</h2><p>Os anos de <b>"+pj.parciais.join(" e ")+
    "</b> ainda estão em consolidação na Receita (a declaração de cada ano chega no ano seguinte), por isso aparecem bem abaixo da tendência. A projeção é uma <b>tendência estatística</b>, não uma previsão oficial: serve para dar ordem de grandeza, não um número exato.</p>";
}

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
