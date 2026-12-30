// premios.js — cada logro abre algo que se usa: un color para la app, una rutina corta o una receta.
(function(){
  "use strict";
  var P = {
    primera_llama:{ t:"color", n:"Color coral", v:"#FF9A80" }, hidratado:{ t:"receta", n:"Sandía helada con limón", v:["Corta 2 tazas de sandía y congélalas 3 horas.","Licúa con el jugo de medio limón y un chorrito de agua.","Sirve enseguida, sin azúcar."] },
    me_mido:{ t:"color", n:"Color turquesa", v:"#4FD1D9" }, pasos_10k:{ t:"rutina", n:"Piernas frescas, 6 minutos", v:["Elevación de talones","Puente de glúteos","Perro pájaro"] },
    racha_3:{ t:"rutina", n:"Abdomen, 8 minutos", v:["Plancha","Bicho muerto","Perro pájaro"] }, madrugador:{ t:"color", n:"Color amanecer", v:"#FFB45C" },
    semana_completa:{ t:"receta", n:"Helado de guineo", v:["Congela 2 guineos maduros en rodajas.","Licúa hasta que quede cremoso, con una cucharadita de cacao puro.","Sírvelo al momento, con canela."] }, decimo_entreno:{ t:"color", n:"Color violeta", v:"#B49CFF" },
    mes_fuego:{ t:"rutina", n:"Cuerpo completo, 12 minutos", v:["Flexiones de rodillas","Puente de glúteos","Plancha","Ángeles en la pared"] }, cincuenton:{ t:"color", n:"Color rosa", v:"#FF9FCB" }, elite:{ t:"color", n:"Color oro", v:"#E9BE55" }
  };
  function tengo(id){ return window.db.getMedallas(window.ALUMNO_ID).indexOf(id) >= 0; }
  function abrir(id){
    var l = window.db.MEDALLAS_DEF.find(function(x){ return x.id === id; }), p = P[id], ok = tengo(id), E = window.IOS.esc; if(!l || !p) return;
    var cab = "<div class='lo-c" + (ok ? "" : " no") + "'><span aria-hidden='true'>" + l.icono + "</span><h1>" + E(l.nombre) + "</h1><p class='sub'>" + E(l.desc) + "</p></div>";
    if(!ok){ window.IOS.hoja(cab + "<div class='lo-p'><small>Tu premio</small><b>" + E(p.n) + "</b></div>", { titulo:"Logro" }); return; }
    if(p.t === "receta"){ window.IOS.hoja(cab + "<div class='lo-p'><small>Tu premio</small><b>" + E(p.n) + "</b></div><ol class='lo-l'>" + p.v.map(function(x){ return "<li>" + E(x) + "</li>"; }).join("") + "</ol>", { titulo:"Logro", alta:true }); return; }
    if(p.t === "color"){
      var puesto = window.db.getDato(window.ALUMNO_ID, "mi_color") === p.v, h = window.IOS.hoja(cab + "<div class='lo-p'><i style='background:" + p.v + "'></i><small>Tu premio</small><b>" + E(p.n) + "</b></div>", { titulo:"Logro", pie:"<button class='bt'>" + (puesto ? "Volver al color de antes" : "Poner este color") + "</button>" });
      h.pie.firstChild.onclick = function(){ window.db.setDato(window.ALUMNO_ID, "mi_color", puesto ? null : p.v); window.Gimnasios.sincronizar(); h.cerrar(); window.init_evolucion(); }; return;
    }
    // Rutina: solo lo que esta persona puede hacer con sus molestias
    var G = window.FITAPP_GEN, puede = G.disponibles(Object.assign({}, window.db.getDato(window.ALUMNO_ID, "intake") || {}, { lugar_entreno:"Casa sin equipo" })).map(function(e){ return e.nombre; }), ej = p.v.filter(function(n){ return puede.indexOf(n) >= 0; });
    var r = window.IOS.hoja(cab + "<div class='lo-p'><small>Tu premio</small><b>" + E(p.n) + "</b></div>" + (ej.length ? "<section class='gl'><div class='gl-t'>2 vueltas. Descansa 30 segundos entre cada uno</div><div class='gl-c'>" + ej.map(function(n){ var d = window.Demo.de(n); return "<button class='gl-f sin' data-n='" + E(n) + "'>" + (d ? "<img class='lo-f' alt='' src='" + d.foto + "'>" : "") + "<span class='gl-x'>" + E(n) + "<small>" + (n === "Plancha" ? "30 segundos" : "12 repeticiones") + "</small></span>" + window.IOS.FL + "</button>"; }).join("") + "</div></section>" : "<p class='sub'>Con las molestias que marcaste, mejor deja esta para después.</p>"), { titulo:"Logro", alta:true });
    r.cuerpo.addEventListener("click", function(e){ var b = e.target.closest("[data-n]"); if(b){ var d = window.Demo.de(b.dataset.n); if(d) window.abrirVideoPlayer(d.url, b.dataset.n); } });
  }
  function html(){
    window.db.checkMedallas(window.ALUMNO_ID);
    var D = window.db.MEDALLAS_DEF, n = D.filter(function(l){ return tengo(l.id); }).length, sig = D.find(function(l){ return !tengo(l.id); });
    return "<h2 class='pi-t'>Logros y premios <small>" + n + " de " + D.length + "</small></h2>" + (sig ? "<button class='lo-s' data-lo='" + sig.id + "'><span aria-hidden='true'>" + sig.icono + "</span><div><small>" + window.IOS.esc(sig.desc) + "</small><b>Ganas: " + window.IOS.esc(P[sig.id].n) + "</b></div></button>" : "") +
      "<div class='lo-g'>" + D.map(function(l){ var ok = tengo(l.id); return "<button class='" + (ok ? "ok" : "") + "' data-lo='" + l.id + "'><span aria-hidden='true'>" + l.icono + "</span><b>" + l.nombre + "</b><small>" + (ok ? "Abrir premio" : P[l.id].n) + "</small></button>"; }).join("") + "</div>";
  }
  document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-lo]"); if(b) abrir(b.dataset.lo); });
  window.Premios = { html:html, abrir:abrir, P:P };
})();
