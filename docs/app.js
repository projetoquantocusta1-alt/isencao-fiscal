/* Quanto Custa · Incentivos fiscais */
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s);};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};
var DEVEDORES="https://quantocustaum.com/quanto-custa-devedores/";

/* ---------- formatação ---------- */
function nf(v,d){return (v||0).toLocaleString("pt-BR",{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function brl(v){return "R$ "+nf(v,2);}
function compact(v){var a=Math.abs(v||0);
  if(a>=1e9) return "R$ "+nf(v/1e9,1)+" bi";
  if(a>=1e6) return "R$ "+nf(v/1e6,1)+" mi";
  if(a>=1e3) return "R$ "+nf(v/1e3,0)+" mil";
  return brl(v);}
function extenso(v){v=v||0;
  if(v>=1e9) return nf(v/1e9,1)+" bilhões de reais";
  if(v>=1e6) return nf(v/1e6,1)+" milhões de reais";
  return brl(v);}
function periodo(a,b){return a===b?a:(a+"–"+b);}
function raizDe(cnpj){return String(cnpj).replace(/\D/g,"").slice(0,8);}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c];});}

/* ---------- cores da marca ---------- */
var COR={navy:"#10243A",azul:"#2463A6",verde:"#23966B",verdeClaro:"#3FC491",ambar:"#D69A32",vermelho:"#A4282B"};
var PARCIAIS={};

var rotuloBi={id:"rotuloBi",afterDatasetsDraw:function(ch){
  var ctx=ch.ctx, ds=ch.data.datasets[0], meta=ch.getDatasetMeta(0);
  ctx.save(); ctx.font="600 11px 'IBM Plex Mono', monospace"; ctx.fillStyle=COR.navy; ctx.textAlign="center";
  meta.data.forEach(function(bar,i){var v=ds.data[i]; if(v==null)return;
    ctx.fillText(nf(v,v>=1?1:1), bar.x, bar.y-6);});
  ctx.restore();}};

function animar(el, ate, fmt){var dur=900,ini=null;
  function passo(t){if(!ini)ini=t;var p=Math.min((t-ini)/dur,1);var e=1-Math.pow(1-p,3);
    el.textContent=fmt(ate*e); if(p<1)requestAnimationFrame(passo);}
  requestAnimationFrame(passo);}

function visitas(){try{
  fetch("https://quantocustaum.goatcounter.com/counter/TOTAL.json").then(function(r){return r.ok?r.json():null;})
  .then(function(d){var n=d&&parseInt(String(d.count||"").replace(/\D/g,""),10); if(!n)return;
    var l=$("[data-visitas]"); if(l){l.querySelector("b").textContent=n.toLocaleString("pt-BR"); l.hidden=false;}})
  .catch(function(){});
}catch(e){}}

/* ---------- navegação ---------- */
function mostrar(pag){
  $$(".pagina").forEach(function(s){s.classList.toggle("ativa", s.dataset.pag===pag);});
  $$(".menu nav button").forEach(function(b){b.classList.toggle("ativo", b.dataset.pag===pag);});
  document.body.classList.remove("menu-aberto"); window.scrollTo(0,0);
  if(pag==="empresas") iniEmpresas();
}
$$(".menu nav button[data-pag]").forEach(function(b){b.addEventListener("click",function(){mostrar(b.dataset.pag);});});
$$("[data-ir]").forEach(function(b){b.addEventListener("click",function(){mostrar(b.dataset.ir);});});
var abrir=$("#abrir-menu"); if(abrir)abrir.addEventListener("click",function(){document.body.classList.toggle("menu-aberto");});
var veu=$("#veu"); if(veu)veu.addEventListener("click",function(){document.body.classList.remove("menu-aberto");});

/* ---------- carga ---------- */
function carregar(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.json();});}
var RESUMO=null,CRUZ=null,EMPRESAS=null,detCache={},emCache={};

Promise.all([carregar("dados/resumo.json?v=3"),carregar("dados/cruzamento.json?v=3")])
.then(function(a){RESUMO=a[0];CRUZ=a[1];
  (RESUMO.projecao&&RESUMO.projecao.parciais||[]).forEach(function(y){PARCIAIS[y]=true;});
  pintarInicio(); pintarProgramas(); pintarDivida(); pintarProjecoes(); pintarMetodo();
}).catch(function(){var t=$("#i-total"); if(t)t.textContent="indisponível";});
visitas();

/* ---------- INÍCIO ---------- */
function pintarInicio(){var d=RESUMO;
  animar($("#i-total"), d.total, compact);
  $("#i-ext").textContent="Ou seja, "+extenso(d.total)+" que deixaram de entrar nos cofres públicos.";
  var anos=d.anos, pi=anos[0], pf=anos[anos.length-1], maior=d.porPrograma[0];
  kpisEm("#i-kpis",[
    [nf(d.empresas),"empresas beneficiadas"],
    [periodo(pi,pf),"período coberto"],
    [nf(d.porPrograma.length),"programas de incentivo"],
    [compact(maior[1]),"no maior programa"]]);

  if(window.Chart){
    new Chart($("#g-ano").getContext("2d"),{type:"bar",
      data:{labels:d.porAno.map(function(x){return x[0];}),
        datasets:[{data:d.porAno.map(function(x){return x[1]/1e9;}),
          backgroundColor:d.porAno.map(function(x){return PARCIAIS[x[0]]?COR.ambar:COR.azul;}),
          borderRadius:5,maxBarThickness:46}]},
      options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:22}},
        plugins:{legend:{display:false},tooltip:{callbacks:{
          title:function(c){return c[0].label+(PARCIAIS[c[0].label]?" (parcial)":"");},
          label:function(c){return compact(c.raw*1e9);}}}},
        scales:{y:{ticks:{callback:function(v){return "R$ "+v+" bi";}},grid:{color:"#EEF2F6"},beginAtZero:true},
          x:{grid:{display:false}}}},plugins:[rotuloBi]});
  }
  barras($("#i-prog"), d.porPrograma.slice(0,7));

  // top 10 empresas
  $("#i-top").innerHTML=d.top50.slice(0,10).map(function(e){
    return '<li data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'"><span class="nm">'+esc(e[1])+
      '</span><span class="vl">'+compact(e[2])+'</span></li>';}).join("");
  ligarFicha("#i-top");

  // cruzamento incentivo x dívida (top 6)
  $("#i-cruz-sub").textContent=nf(CRUZ.nComIncentivoEDivida)+" empresas ganham incentivo e estão entre os maiores devedores da União — juntas, devem "+compact(CRUZ.somaDivida)+".";
  $("#i-cruz").innerHTML=CRUZ.top.slice(0,6).map(function(e){
    return '<li data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'"><span class="nm">'+esc(e[1])+
      '<small>incentivo '+compact(e[2])+'</small></span><span class="vl">'+compact(e[3])+'<small>deve</small></span></li>';}).join("");
  ligarFicha("#i-cruz");
}

/* ---------- PROGRAMAS ---------- */
function pintarProgramas(){barras($("#p-lista"), RESUMO.porPrograma);}

/* ---------- DEVEM & RECEBEM ---------- */
var dMostrados=0;
function pintarDivida(){
  kpisEm("#d-kpis",[
    [nf(CRUZ.nComIncentivoEDivida),"ganham incentivo e devem à União"],
    [compact(CRUZ.somaDivida),"que essas empresas devem"],
    [compact(CRUZ.somaIncentivoDesses),"que receberam em incentivos"],
    [nf(CRUZ.nComEmenda),"receberam emendas parlamentares"]]);
  renderDivida(30);
  $("#d-mais").addEventListener("click",function(){renderDivida(dMostrados+30);});
}
function renderDivida(ate){
  var t=CRUZ.top; dMostrados=Math.min(ate,t.length);
  var h='<thead><tr><th>#</th><th>Empresa</th><th class="num">Incentivo</th><th class="num">Deve à União</th><th></th></tr></thead><tbody>';
  for(var i=0;i<dMostrados;i++){var e=t[i];
    h+='<tr data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'"><td class="num sub">'+(i+1)+'</td>'+
      '<td class="quebra"><b>'+esc(e[1])+'</b><div class="sub">'+e[0]+'</div></td>'+
      '<td class="num">'+compact(e[2])+'</td>'+
      '<td class="num" style="color:'+COR.vermelho+'">'+compact(e[3])+'</td>'+
      '<td><a href="'+DEVEDORES+'#empresa-'+raizDe(e[0])+'" target="_blank" rel="noopener" class="sub" onclick="event.stopPropagation()">Dívida Ativa ↗</a></td></tr>';
  }
  h+='</tbody>'; $("#d-tab").innerHTML=h;
  ligarFichaTab("#d-tab");
  $("#d-mais").hidden = dMostrados>=t.length;
}

/* ---------- PROJEÇÕES ---------- */
function pintarProjecoes(){var d=RESUMO,pj=d.projecao; if(!pj)return;
  var bi=function(v){return "R$ "+nf(v/1e9,1)+" bi";};
  var fU=pj.futuros[pj.futuros.length-1];
  kpisEm("#pj-kpis",[
    [(pj.slope>=0?"+":"")+bi(pj.slope),"de crescimento por ano"],
    [(pj.r2*100).toFixed(0)+"%","de aderência da reta (R²)"],
    [bi(pj.futuros[0][1]),"projetado para "+pj.futuros[0][0]],
    [bi(fU[1]),"projetado para "+fU[0]]]);
  var obs=d.porAno, anosObs=obs.map(function(x){return x[0];});
  var anosFut=pj.futuros.map(function(x){return String(x[0]);});
  var labels=anosObs.concat(anosFut);
  var barr=obs.map(function(x){return x[1]/1e9;}).concat(anosFut.map(function(){return null;}));
  var corB=obs.map(function(x){return PARCIAIS[x[0]]?COR.ambar:COR.azul;}).concat(anosFut.map(function(){return COR.azul;}));
  var tr={}; pj.tendencia.forEach(function(x){tr[String(x[0])]=x[1];}); pj.futuros.forEach(function(x){tr[String(x[0])]=x[1];});
  var linha=labels.map(function(a){return tr[a]!=null?tr[a]/1e9:null;});
  var corte=pj.anoCorte;
  if(window.Chart){
    new Chart($("#g-proj").getContext("2d"),{data:{labels:labels,datasets:[
      {type:"bar",label:"Reportado",data:barr,backgroundColor:corB,borderRadius:5,maxBarThickness:40,order:2},
      {type:"line",label:"Tendência / projeção",data:linha,borderColor:COR.verde,backgroundColor:COR.verde,
        borderWidth:2.5,pointRadius:3,tension:0,order:1,
        segment:{borderDash:function(c){return Number(labels[c.p1DataIndex])>corte?[6,5]:undefined;}}}]},
      options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:10}},
        interaction:{mode:"index",intersect:false},
        plugins:{legend:{display:true,labels:{boxWidth:14,usePointStyle:true,font:{size:12}}},
          tooltip:{callbacks:{
            title:function(c){var y=c[0].label;return y+(PARCIAIS[y]?" (parcial)":(Number(y)>corte?" (projetado)":""));},
            label:function(c){if(c.raw==null)return null;return c.dataset.label+": "+compact(c.raw*1e9);}}}},
        scales:{y:{ticks:{callback:function(v){return "R$ "+v+" bi";}},grid:{color:"#EEF2F6"},beginAtZero:true},
          x:{grid:{display:false}}}}});
  }
  barras($("#pj-futuros"), pj.futuros.map(function(x){return [String(x[0]),x[1]];}));
  var s=nf(pj.slope/1e9,2), it=nf(pj.intercept/1e9,2);
  $("#pj-metodo").innerHTML="<p>"+esc(pj.metodo)+"</p><p>A reta estimada é:</p>"+
    '<p class="eq">valor ≈ '+s+' bi × (ano − '+pj.anoBase+') + '+it+' bi</p>'+
    "<p>Ou seja, o total cresce cerca de <b>R$ "+s+" bi por ano</b>. A reta explica <b>"+
    (pj.r2*100).toFixed(0)+"%</b> da variação (R² = "+nf(pj.r2,2)+").</p>";
  $("#pj-aviso").innerHTML="<h2>⚠️ Leia com cuidado</h2><p>Os anos de <b>"+pj.parciais.join(" e ")+
    "</b> ainda estão em consolidação na Receita (a declaração de cada ano chega no ano seguinte), por isso aparecem abaixo da tendência. A projeção é uma <b>tendência estatística</b>, não uma previsão oficial.</p>";
}

/* ---------- MÉTODO ---------- */
function pintarMetodo(){var a=RESUMO.anos;
  var at=$("#atualizado"); if(at)at.textContent="Fontes: Receita Federal (ECF) e PGFN · "+periodo(a[0],a[a.length-1]);}

/* ---------- EMPRESAS ---------- */
var LOTE=80,mostrados=0,filtradas=[],empIniciado=false;
function iniEmpresas(){ if(empIniciado)return; empIniciado=true;
  $("#e-contagem").textContent="Carregando lista de empresas…";
  carregar("dados/empresas.json?v=3").then(function(d){EMPRESAS=d;
    for(var i=0;i<d.length;i++){d[i]._n=normal(d[i][1]); d[i]._d=String(d[i][0]).replace(/\D/g,"");}
    kpisEm("#e-kpis",[
      [nf(RESUMO.empresas),"empresas"],
      [compact(RESUMO.total),"em incentivos"],
      [nf(CRUZ.nComIncentivoEDivida),"também devem à União"],
      [nf(CRUZ.nComEmenda),"receberam emendas"]]);
    ligarControles(); aplicarFiltro();
  }).catch(function(){$("#e-contagem").textContent="Não foi possível carregar a lista.";});
}
function ligarControles(){var t;
  $("#f-busca").addEventListener("input",function(){clearTimeout(t);t=setTimeout(aplicarFiltro,180);});
  $("#f-ordem").addEventListener("change",aplicarFiltro);
  $("#f-deve").addEventListener("change",aplicarFiltro);
  $("#f-emenda").addEventListener("change",aplicarFiltro);
  $("#e-mais").addEventListener("click",function(){renderEmp(mostrados+LOTE);});
}
function normal(s){return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function aplicarFiltro(){
  var q=normal($("#f-busca").value.trim()), qd=q.replace(/\D/g,"");
  var soDeve=$("#f-deve").checked, soEm=$("#f-emenda").checked;
  filtradas=EMPRESAS.filter(function(e){
    if(soDeve && !e[6]) return false;
    if(soEm && !e[7]) return false;
    if(!q) return true;
    if(e._n.indexOf(q)>=0) return true;
    if(qd.length>=3 && e._d.indexOf(qd)>=0) return true;
    return false;});
  var o=$("#f-ordem").value;
  if(o==="total")filtradas.sort(function(a,b){return b[3]-a[3];});
  else if(o==="totalasc")filtradas.sort(function(a,b){return a[3]-b[3];});
  else if(o==="deve")filtradas.sort(function(a,b){return (b[6]||0)-(a[6]||0);});
  else if(o==="nome")filtradas.sort(function(a,b){return a._n<b._n?-1:(a._n>b._n?1:0);});
  mostrados=0; renderEmp(LOTE);
}
function linhaEmp(e,i){
  var badges=(e[6]?'<span class="badge badge-deve">deve</span>':'')+(e[7]?'<span class="badge badge-emenda">emenda</span>':'');
  return '<tr data-cnpj="'+e[0]+'" data-nome="'+esc(e[1])+'"><td class="num sub">'+(i+1)+'</td>'+
    '<td class="quebra"><b>'+esc(e[1])+'</b> '+badges+'<div class="sub">'+e[0]+'</div></td>'+
    '<td class="num">'+compact(e[3])+'</td>'+
    '<td class="num"'+(e[6]?' style="color:'+COR.vermelho+'"':'')+'>'+(e[6]?compact(e[6]):"—")+'</td>'+
    '<td class="sub">'+periodo(e[4],e[5])+'</td></tr>';
}
function renderEmp(ate){
  var tab=$("#e-tab");
  if(mostrados===0){
    tab.innerHTML='<thead><tr><th>#</th><th>Empresa</th><th class="num">Incentivo</th><th class="num">Deve à União</th><th>Período</th></tr></thead><tbody></tbody>';
    ligarFichaTab("#e-tab");
  }
  var tb=tab.querySelector("tbody"), novo=Math.min(ate,filtradas.length), frag="";
  for(var i=mostrados;i<novo;i++) frag+=linhaEmp(filtradas[i],i);
  if(frag) tb.insertAdjacentHTML("beforeend",frag);
  mostrados=novo;
  $("#e-contagem").textContent=nf(filtradas.length)+" empresa(s) · mostrando "+nf(mostrados);
  $("#e-mais").hidden=mostrados>=filtradas.length;
}

/* ---------- FICHA ---------- */
function delegarFicha(sel){var c=$(sel); if(!c||c.__deleg)return; c.__deleg=true;
  c.addEventListener("click",function(ev){var row=ev.target.closest("[data-cnpj]");
    if(row&&c.contains(row))abrirFicha(row.dataset.cnpj,row.dataset.nome);});}
function ligarFicha(sel){delegarFicha(sel);}
function ligarFichaTab(sel){delegarFicha(sel);}

function abrirFicha(cnpj,nome){
  var shard=cnpj.slice(0,2), raiz=raizDe(cnpj);
  var cx=$("#ficha-corpo");
  cx.innerHTML='<h2>'+esc(nome)+'</h2><p class="ficha-cnpj">'+cnpj+'</p><p class="ficha-rot">Carregando…</p>';
  mostrarFicha();
  var pDet=detCache[shard]?Promise.resolve(detCache[shard]):carregar("dados/det/"+shard+".json?v=3").then(function(d){detCache[shard]=d;return d;});
  var eShard=raiz.slice(0,2);
  var pEm=emCache[eShard]?Promise.resolve(emCache[eShard]):carregar("dados/emenda/"+eShard+".json?v=3").then(function(d){emCache[eShard]=d;return d;},function(){return {};});
  // dívida vem do cruzamento (top) carregado
  var dv=null; for(var i=0;i<CRUZ.top.length;i++){if(CRUZ.top[i][0]===cnpj){dv=CRUZ.top[i];break;}}
  Promise.all([pDet,pEm]).then(function(r){
    var reg=r[0][cnpj], em=r[1][raiz];
    if(!reg){cx.querySelector(".ficha-rot").textContent="Detalhe indisponível."; return;}
    var progs=[],anos=[],total=0;
    Object.keys(reg.p||{}).forEach(function(k){progs.push([k,reg.p[k]]);total+=reg.p[k];});
    Object.keys(reg.y||{}).forEach(function(k){anos.push([k,reg.y[k]]);});
    progs.sort(function(a,b){return b[1]-a[1];}); anos.sort(function(a,b){return a[0]<b[0]?-1:1;});
    var h='<h2>'+esc(nome)+'</h2><p class="ficha-cnpj">'+cnpj+'</p>'+
      '<div class="ficha-total">'+brl(total)+'</div>'+
      '<p class="ficha-rot">total desonerado em IRPJ e CSLL ('+periodo(anos[0][0],anos[anos.length-1][0])+')</p>';
    // cruzamentos
    var cards="";
    if(dv){cards+='<div class="cruz-cartao alerta"><div class="ct-rot">Deve à União (Dívida Ativa)</div>'+
      '<div class="ct-val">'+compact(dv[3])+'</div>'+
      '<a href="'+DEVEDORES+'#empresa-'+raiz+'" target="_blank" rel="noopener">Ver na Dívida Ativa ↗</a></div>';}
    if(em){var quem=(em.quem||[]).map(function(q){return esc(q[0]);}).join(", ");
      cards+='<div class="cruz-cartao"><div class="ct-rot">Recebeu em emendas parlamentares</div>'+
      '<div class="ct-val">'+compact(em.v)+'</div>'+
      '<p class="ct-nota">'+nf(em.n)+' repasse(s)'+(em.anos?" · "+em.anos[0]+"–"+em.anos[1]:"")+(quem?" · "+quem:"")+'</p></div>';}
    if(cards) h+='<div class="cruz-cartoes">'+cards+'</div>';
    h+='<h3 class="d-sec">Por programa</h3><div class="barras">'+barrasHTML(progs)+'</div>';
    h+='<h3 class="d-sec">Por ano</h3><div class="barras">'+barrasHTML(anos)+'</div>';
    cx.innerHTML=h;
  }).catch(function(){var r=cx.querySelector(".ficha-rot"); if(r)r.textContent="Detalhe indisponível.";});
}

/* ---------- helpers de render ---------- */
function kpisEm(sel,arr){$(sel).innerHTML=arr.map(function(k){
  return '<div class="kpi"><div class="val num">'+k[0]+'</div><div class="rot">'+k[1]+'</div></div>';}).join("");}
function barras(cont,pares){cont.innerHTML=barrasHTML(pares);}
function barrasHTML(pares){
  var max=pares.reduce(function(m,p){return Math.max(m,p[1]);},0)||1;
  return pares.map(function(p){var pct=(p[1]/max*100).toFixed(1);
    return '<div class="barra"><div class="rot"><span>'+esc(p[0])+'</span><b>'+compact(p[1])+'</b></div>'+
      '<div class="trilho"><div class="fill" style="width:'+pct+'%"></div></div></div>';}).join("");}

var ficha=$("#ficha");
function mostrarFicha(){ficha.hidden=false; document.body.style.overflow="hidden";}
function fecharFicha(){ficha.hidden=true; document.body.style.overflow="";}
$("#ficha-fechar").addEventListener("click",fecharFicha);
ficha.addEventListener("click",function(e){if(e.target===ficha)fecharFicha();});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!ficha.hidden)fecharFicha();});

})();
