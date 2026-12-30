// cuerpo.js — Peso y medidas en un solo lugar: el peso de hoy, el cuerpo con sus partes y cómo va cada una, semana a semana.
(function(){
  "use strict";
  // [campo, nombre, x%, y%] sobre la figura (mira de frente: su derecha queda a la izquierda)
  var PARTES = [["cuello","Cuello",50,14],["pecho","Pecho",50,25],["brazo_der","Brazo derecho",30,25.5],["brazo_izq","Brazo izquierdo",70,25.5],["cintura","Cintura",50,35],["cadera","Cadera",50,45],["muslo_der","Muslo derecho",43,57],["muslo_izq","Muslo izquierdo",57,57],["pantorrilla","Pantorrilla",42,82]];
  function lb(){ return localStorage.getItem("fitapp_unit") === "lbs"; }
  function un(){ return lb() ? "lb" : "kg"; }
  function ve(kg){ return Math.round((lb() ? kg*2.20462 : +kg)*10)/10; }
  function num(v){ return (Math.round(v*10)/10).toLocaleString("es-EC", { maximumFractionDigits:1 }); }
  function signo(v){ v = Math.round(v*10)/10; return v ? (v > 0 ? "+" : "−") + num(Math.abs(v)) : "igual"; }
  function lunes(f){ var d = new Date(f + "T12:00"); d.setDate(d.getDate() - (d.getDay()+6)%7); return window.db.fechaDe(d); }

  // Una marca por semana: la última de esa semana. l: [{fecha, v}] → [{s, v}]
  function semanas(l){
    var m = {}; l.slice().sort(function(a,b){ return a.fecha < b.fecha ? -1 : 1; }).forEach(function(x){ if(isFinite(x.v) && x.v > 0) m[lunes(x.fecha)] = x.v; });
    return Object.keys(m).sort().map(function(s){ return { s:s, v:m[s] }; });
  }
  // Dibujo semana a semana: cada punto lleva su número, sin ejes que descifrar
  function dibujo(S, u){
    S = S.slice(-6); if(!S.length) return "<p class='gl-n' style='padding:18px;text-align:center'>Todavía no hay datos.</p>";
    var W = 330, H = 138, n = S.length, vs = S.map(function(x){ return x.v; }), lo = Math.min.apply(0,vs), hi = Math.max.apply(0,vs), hoy = lunes(window.db.fechaHoy());
    function X(i){ return n === 1 ? W/2 : 30 + i*(W-60)/(n-1); } function Y(v){ return hi === lo ? 66 : 40 + (hi-v)/(hi-lo)*52; }
    var p = S.map(function(x,i){ return [X(i), Y(x.v)]; });
    return "<svg class='cu-g' viewBox='0 0 " + W + " " + H + "' role='img' aria-label='" + S.map(function(x){ return num(x.v) + " " + u; }).join(", ") + "'>" + (n > 1 ? "<path d='" + window.FITAPP_GRAFICA.curva(p) + "'/>" : "") +
      S.map(function(x,i){ var u2 = i === n-1, d = new Date(x.s + "T12:00"); return "<circle cx='" + X(i) + "' cy='" + Y(x.v) + "' r='" + (u2 ? 8 : 5) + "' class='" + (u2 ? "u" : "") + "'/><text x='" + X(i) + "' y='" + (Y(x.v)-16) + "' class='n" + (u2 ? " u" : "") + "'>" + num(x.v) + "</text><text x='" + X(i) + "' y='" + (H-8) + "'>" + (x.s === hoy ? "Esta" : d.getDate() + "/" + (d.getMonth()+1)) + "</text>"; }).join("") + "</svg>" +
      (n === 1 ? "<p class='gl-n' style='padding:0 0 14px;text-align:center'>La próxima semana verás tu primer cambio.</p>" : "");
  }
  function cambioTxt(S, u){ if(S.length < 2) return ""; var a = S[S.length-1].v, b = S[S.length-2].v, c = S[0].v, x = signo(a-b), y = signo(a-c); return (x === "igual" ? "Igual que la vez anterior" : x + " " + u + " desde la vez anterior") + (S.length > 2 ? ". " + (y === "igual" ? "Igual que al empezar" : y + " " + u + " en total") : "") + "."; }
  function pesos(id){ return semanas(window.db.getPesos(id).map(function(p){ return { fecha:p.fecha, v:ve(p.kg) }; })); }
  function parte(id, c){ return semanas(window.db.getMedidas(id).map(function(m){ return { fecha:m.fecha, v:+m[c] }; })); }
  function lee(i){ return parseFloat((i.value||"").replace(",", ".")); }

  function abrir(){
    var id = window.ALUMNO_ID, sel = "cintura", h = window.IOS.hoja("", { titulo:"Peso y medidas", alta:true, alCerrar:function(){ var p = document.getElementById("page-evolucion"); if(p.style.display !== "none") window.init_evolucion(); } });
    var a = window.db.getAlumnoPorId(id), i = window.db.getDato(id, "intake") || {}, mujer = /mujer|fem/i.test(a.genero || i.genero || "");
    function pinta(){
      var P = pesos(id), hoy = window.db.getPesos(id).find(function(p){ return p.fecha === window.db.fechaHoy(); }), y = h.cuerpo.scrollTop;
      h.poner("<section class='cu-p'><div class='cu-h'><b>Peso de hoy</b><div class='cu-u' role='group' aria-label='Unidad'><button data-u='kg' aria-pressed='" + !lb() + "'>kg</button><button data-u='lbs' aria-pressed='" + lb() + "'>lb</button></div></div>" +
        "<div class='cu-i'><input id='cu-kg' inputmode='decimal' maxlength='6' aria-label='Tu peso de hoy' placeholder='" + (P.length ? num(P[P.length-1].v) : "0") + "' value='" + (hoy ? num(ve(hoy.kg)) : "") + "'><span>" + un() + "</span><button id='cu-ok'>" + (hoy ? "Cambiar" : "Guardar") + "</button></div>" +
        dibujo(P, un()) + "<p class='cu-c'>" + cambioTxt(P, un()) + "</p></section>" +
        "<h2 class='pi-t'>Tus medidas</h2><section class='cu-f'><div class='cu-m'><img alt='' width='612' height='640' src='../assets/cuerpo/" + (mujer ? "m" : "h") + "-23.webp'>" +
        PARTES.map(function(p){ var s = parte(id, p[0]); return "<button data-c='" + p[0] + "' style='left:" + p[2] + "%;top:" + p[3] + "%' aria-label='" + p[1] + (s.length ? ", " + num(s[s.length-1].v) + " cm" : "") + "'><i>" + (s.length ? num(Math.round(s[s.length-1].v)) : "+") + "</i></button>"; }).join("") + "</div><div id='cu-d' aria-live='polite'></div></section>" +
        "<section class='gl'><div class='gl-c'>" + PARTES.map(function(p){ var s = parte(id, p[0]), n = s.length; return "<button class='gl-f sin' data-c='" + p[0] + "'><span class='gl-x'>" + p[1] + (n > 1 ? "<small>" + (signo(s[n-1].v-s[0].v) === "igual" ? "Igual" : signo(s[n-1].v-s[0].v) + " cm") + " en " + n + " semanas anotadas</small>" : "") + "</span><span class='gl-v'>" + (n ? num(s[n-1].v) + " cm" : "Medir") + "</span></button>"; }).join("") + "</div></section>");
      h.cuerpo.scrollTop = y; detalle();
    }
    function detalle(){
      var p = PARTES.find(function(x){ return x[0] === sel; }), s = parte(id, sel), hoy = window.db.getMedidas(id).find(function(m){ return m.fecha === window.db.fechaHoy(); }) || {};
      h.cuerpo.querySelectorAll(".cu-m button").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.c === sel); });
      h.cuerpo.querySelector("#cu-d").innerHTML = "<div class='cu-h'><b>" + p[1] + "</b></div><div class='cu-i'><input id='cu-cm' inputmode='decimal' maxlength='6' aria-label='" + p[1] + " en centímetros' placeholder='" + (s.length ? num(s[s.length-1].v) : "0") + "' value='" + (+hoy[sel] ? num(+hoy[sel]) : "") + "'><span>cm</span><button id='cu-gm'>Guardar</button></div>" + (s.length ? dibujo(s, "cm") + "<p class='cu-c'>" + cambioTxt(s, "cm") + "</p>" : "<p class='gl-n' style='padding:0 2px 4px'>Mide con la cinta pegada, sin apretar.</p>");
    }
    h.cuerpo.addEventListener("click", function(e){
      var b = e.target.closest("button"); if(!b) return;
      if(b.dataset.u){ localStorage.setItem("fitapp_unit", b.dataset.u); pinta(); }
      if(b.dataset.c){ sel = b.dataset.c; detalle(); if(b.classList.contains("gl-f")) h.cuerpo.querySelector(".cu-f").scrollIntoView({ behavior:"smooth", block:"start" }); }
      if(b.id === "cu-ok"){ var v = lee(h.cuerpo.querySelector("#cu-kg")), kg = Math.round((lb() ? v/2.20462 : v)*10)/10; if(!(kg >= 30 && kg <= 300)){ window.mostrarToast("Escribe tu peso en " + un()); return; } window.db.savePeso(id, { fecha:window.db.fechaHoy(), kg:kg }); pinta(); window.mostrarToast("Peso guardado"); }
      if(b.id === "cu-gm"){ var x = lee(h.cuerpo.querySelector("#cu-cm")), d = { fecha:window.db.fechaHoy() }; if(!(x >= 10 && x <= 250)){ window.mostrarToast("Escribe la medida en centímetros"); return; } d[sel] = x; window.db.saveMedidas(id, d); pinta(); window.mostrarToast("Medida guardada"); window.mostrarMedallasNuevas(window.db.checkMedallas(id)); }
    });
    h.cuerpo.addEventListener("keydown", function(e){ if(e.key === "Enter" && e.target.tagName === "INPUT") e.target.parentNode.querySelector("button").click(); });
    pinta();
  }
  window.Cuerpo = { abrir:abrir, pesos:pesos, dibujo:dibujo, cambioTxt:cambioTxt, unidad:un, num:num };
})();
