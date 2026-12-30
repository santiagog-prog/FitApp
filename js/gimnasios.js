// gimnasios.js — busca tu gimnasio por país, supone qué máquinas tiene y pinta la app con su color.
// Los gimnasios salen de OpenStreetMap (buscador Photon). Si no está, se agrega a mano.
(function(){
  "use strict";
  var E = function(s){ return window.IOS.esc(s); };
  var PAISES = [["EC","Ecuador","Ecuador"],["US","Estados Unidos","United States"],["CO","Colombia","Colombia"],["PE","Perú","Peru"],["MX","México","Mexico"],["ES","España","Spain"],["CL","Chile","Chile"],["AR","Argentina","Argentina"],["","Otro país",""]];
  var MAQ = [["prensa","Prensa de piernas"],["extension","Extensión de piernas"],["femoral","Curl femoral"],["pecho","Aperturas de pecho"],["hombro","Press de hombro"],["polea","Poleas"],["asistida","Dominadas asistidas"],["barra","Barras y discos"],["mancuernas","Mancuernas"],["colgarse","Barra para colgarse"]];
  // Cadenas conocidas: color parecido al suyo y lo que normalmente no tienen
  var CADENAS = [[/smart ?fit/i,"#FFC400",[]],[/planet fitness/i,"#FFE100",["barra"]],[/gold'?s gym/i,"#FFC72C",[]],[/anytime/i,"#A97BE0",[]],[/la fitness/i,"#F58A33",[]],[/crunch/i,"#F47B3E",[]],[/24 hour/i,"#F0645C",[]],[/basic.?fit/i,"#FF8A1F",[]],[/mcfit/i,"#FFE500",[]],[/pure ?gym/i,"#43C7BE",[]],[/bodytech/i,"#F58A33",[]],
    [/cross ?fit|crossbox/i,"#EF6B5B",["prensa","extension","femoral","pecho","hombro","polea","asistida"]],[/yoga|pilates/i,"#B9A6E8",["prensa","extension","femoral","pecho","hombro","polea","asistida","barra","colgarse"]]];
  var COLORES = ["#C8E000","#FFC400","#F58A33","#F0776C","#F08FB8","#B79AEA","#7FB2F5","#4CC9BE","#6FCB7F","#C9CCC4"];

  // ── COLOR ── se ajusta solo para que siempre se lea
  function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
  function luz(c){ var l = c.map(function(v){ v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }); return .2126*l[0]+.7152*l[1]+.0722*l[2]; }
  function contraste(a,b){ var x = luz(a), y = luz(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
  function mezcla(c, f, t){ return c.map(function(v){ return Math.round(v + (f-v)*t); }); }
  function pintar(hex){
    var s = document.documentElement.style;
    if(!/^#[0-9a-f]{6}$/i.test(hex || "") || hex === COLORES[0]){ ["--accent","--accent-rgb","--accent-text"].forEach(function(p){ s.removeProperty(p); }); return; }
    var c = rgb(hex), t = c, i;
    for(i=0; i<20 && contraste(c,[29,31,27]) < 6; i++) c = mezcla(c, 255, .08);
    for(i=0; i<40 && contraste(t,[230,231,227]) < 5; i++) t = mezcla(t, 0, .06);
    s.setProperty("--accent", "rgb(" + c + ")"); s.setProperty("--accent-rgb", c.join(",")); s.setProperty("--accent-text", "rgb(" + t + ")");
  }
  function mio(){ return window.ALUMNO_ID ? window.db.getDato(window.ALUMNO_ID, "gimnasio") : null; }
  function recordar(g){ try { g && g.color ? localStorage.setItem("fitapp_color", g.color) : localStorage.removeItem("fitapp_color"); } catch(e){} }
  try { pintar(localStorage.getItem("fitapp_color")); } catch(e){}

  // ── BUSCAR ──
  function abrir(){ var g = mio(); if(g) ficha(g); else buscar(); }
  function buscar(){
    var pais = "EC", reloj, vez = 0;
    try { pais = localStorage.getItem("fitapp_pais") || "EC"; } catch(e){}
    var h = window.IOS.hoja("<div class='ch'>" + PAISES.map(function(p){ return "<button data-p='" + p[0] + "'>" + p[1] + "</button>"; }).join("") + "</div><input class='bs' type='search' enterkeyhint='search' autocomplete='off' aria-label='Nombre o ciudad' placeholder='Nombre del gimnasio o tu ciudad' maxlength='60'><div id='gy-l' aria-live='polite'></div><p class='gl-n' style='padding:0 22px'>Lugares: © colaboradores de OpenStreetMap</p>", { titulo:"Elige tu gimnasio", alta:true, izq:"Cancelar" });
    var q = h.cuerpo.querySelector(".bs"), l = h.cuerpo.querySelector("#gy-l"), datos = [];
    function chips(){ h.cuerpo.querySelectorAll("[data-p]").forEach(function(b){ b.classList.toggle("si", b.dataset.p === pais); b.setAttribute("aria-pressed", b.dataset.p === pais); }); }
    chips();
    h.cuerpo.addEventListener("click", function(e){
      var p = e.target.closest("[data-p]"), g = e.target.closest("[data-g]");
      if(p){ pais = p.dataset.p; try { localStorage.setItem("fitapp_pais", pais); } catch(x){} chips(); ir(); }
      if(g){ var d = g.dataset.g === "mano" ? { nombre:q.value.trim(), lugar:"", pais:pais } : datos[+g.dataset.g]; h.cerrar(); nuevo(d); }
    });
    q.addEventListener("input", function(){ clearTimeout(reloj); reloj = setTimeout(ir, 450); });
    q.focus({ preventScroll:true });
    function pintaLista(nota){
      var t = q.value.trim();
      l.innerHTML = (datos.length ? "<section class='gl'><div class='gl-c'>" + datos.map(function(d,i){ return "<button class='gl-f sin' data-g='" + i + "'><span class='gl-x'>" + E(d.nombre) + "<small>" + E(d.lugar) + "</small></span>" + window.IOS.FL + "</button>"; }).join("") + "</div></section>" : "") +
        (nota ? "<p class='sub'>" + nota + "</p>" : "") +
        (t.length > 2 ? "<section class='gl'><div class='gl-c'><button class='gl-f sin' data-g='mano'><span class='gl-x' style='color:var(--accent-text)'>Agregar “" + E(t) + "”</span></button></div></section>" : "");
    }
    function ir(){
      var t = q.value.trim(), mia = ++vez, p = PAISES.find(function(x){ return x[0] === pais; });
      if(t.length < 3){ datos = []; l.innerHTML = ""; return; }
      if(!datos.length) l.innerHTML = "<p class='sub'>Buscando</p>";
      Promise.all(["", "gym "].map(function(a){
        return fetch("https://photon.komoot.io/api/?limit=20&osm_tag=leisure:fitness_centre&q=" + encodeURIComponent(a + t + " " + p[2])).then(function(r){ if(!r.ok) throw 0; return r.json(); });
      })).then(function(rs){
        if(mia !== vez) return;
        var ya = {}; datos = [];
        rs.forEach(function(r){ (r.features||[]).forEach(function(f){ var x = f.properties || {}; if(!x.name || ya[x.osm_id] || (pais && x.countrycode !== pais)) return; ya[x.osm_id] = 1; datos.push({ nombre:x.name, lugar:[x.street, x.city || x.county, x.state].filter(Boolean).slice(0,2).join(", "), pais:x.countrycode }); }); });
        datos = datos.slice(0, 25); pintaLista(datos.length ? "" : "No lo encontramos en el mapa. Agrégalo tú.");
      }).catch(function(){ if(mia === vez){ datos = []; pintaLista("No pudimos buscar ahora. Puedes agregarlo tú."); } });
    }
  }
  function nuevo(d){
    var c = CADENAS.find(function(x){ return x[0].test(d.nombre); });
    ficha({ nombre:d.nombre.slice(0,60), lugar:(d.lugar||"").slice(0,90), pais:d.pais||"", color:c ? c[1] : COLORES[0], faltan:c ? c[2].slice() : [], cadena:!!c }, true);
  }

  // ── FICHA ── color y máquinas
  function ficha(g, esNuevo){
    g = JSON.parse(JSON.stringify(g)); g.faltan = g.faltan || [];
    var guardado = mio(), col = COLORES.indexOf(g.color) < 0 ? [g.color].concat(COLORES) : COLORES, ok = false;
    pintar(g.color);
    var h = window.IOS.hoja("<h1>" + E(g.nombre) + "</h1><p class='sub'>" + E(g.lugar || "Agregado por ti") + "</p>" +
      "<div class='gl-t' style='margin:0 16px'>Color de tu app</div><div class='ch' role='radiogroup' style='gap:12px;padding:4px 20px 24px'>" + col.map(function(c){ return "<button class='co' role='radio' aria-label='Color " + c + "' data-co='" + c + "' style='min-height:44px;width:44px;padding:0;background:" + c + "'></button>"; }).join("") + "</div>" +
      "<section class='gl'><div class='gl-t'>" + (g.cadena ? "Lo que suele tener esta cadena" : "Lo que suele tener un gimnasio") + "</div><div class='gl-c'>" + MAQ.map(function(m){ return "<button class='gl-f sin' role='switch' data-m='" + m[0] + "' aria-checked='" + (g.faltan.indexOf(m[0]) < 0) + "'><span class='gl-x'>" + m[1] + "</span><span class='sw'></span></button>"; }).join("") + "</div><div class='gl-n'>Apaga lo que no tenga el tuyo. Cambiamos esos ejercicios por otros parecidos.</div></section>" +
      (esNuevo ? "" : "<section class='gl'><div class='gl-c'><button class='gl-f sin' data-otro><span class='gl-x'>Elegir otro gimnasio</span>" + window.IOS.FL + "</button><button class='gl-f sin rojo' data-quitar>Quitar</button></div></section>"),
      { titulo:"Mi gimnasio", alta:true, izq:"Cancelar", pie:"<button class='bt'>Guardar y adaptar mi rutina</button>", alCerrar:function(){ if(!ok) pintar((mio()||{}).color); } });
    function marca(){ h.cuerpo.querySelectorAll(".co").forEach(function(b){ var on = b.dataset.co === g.color; b.setAttribute("aria-checked", on); b.style.boxShadow = on ? "0 0 0 3px var(--bg), 0 0 0 5px var(--text)" : "none"; }); }
    marca();
    h.cuerpo.addEventListener("click", function(e){
      var c = e.target.closest("[data-co]"), m = e.target.closest("[data-m]");
      if(c){ g.color = c.dataset.co; pintar(g.color); marca(); }
      if(m){ var i = g.faltan.indexOf(m.dataset.m); if(i < 0) g.faltan.push(m.dataset.m); else g.faltan.splice(i,1); m.setAttribute("aria-checked", i >= 0); }
      if(e.target.closest("[data-otro]")){ h.cerrar(); buscar(); }
      if(e.target.closest("[data-quitar]")){ ok = true; window.db.setDato(window.ALUMNO_ID, "gimnasio", null); recordar(null); pintar(); h.cerrar(); refrescar(); }
    });
    h.pie.firstChild.onclick = function(){
      ok = true; window.db.setDato(window.ALUMNO_ID, "gimnasio", g); recordar(g);
      var n = adaptar(g.faltan); h.cerrar(); refrescar();
      window.mostrarToast(n ? "Cambiamos " + n + (n === 1 ? " ejercicio" : " ejercicios") : "Tu rutina ya sirve en este gimnasio");
    };
  }
  function refrescar(){ var p = document.getElementById("page-agenda"); if(p && p.style.display !== "none" && !(window.entrenoAbierto && window.entrenoAbierto())) window.init_agenda(); }

  // ── RUTINA ── cambia solo lo que ese gimnasio no tiene
  function perfil(){ return Object.assign({ lugar_entreno:"Gimnasio con todo el equipo" }, window.db.getDato(window.ALUMNO_ID, "intake") || {}, mio() ? { lugar_entreno:"Gimnasio con todo el equipo", sin_aparatos:mio().faltan || [] } : {}); }
  function adaptar(faltan){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID), r = window.db.getRutinaPorId(a.rutina_id), G = window.FITAPP_GEN, total = 0;
    if(!r || !faltan.length) return 0;
    var pool = G.disponibles(perfil());
    r.dias.forEach(function(d){
      var ya = {}, n = 0; (d.ejercicios||[]).forEach(function(e){ ya[e.nombre] = 1; });
      var l = (d.ejercicios||[]).map(function(e){
        var x = G.porNombre(e.nombre); if(!x || faltan.indexOf(x.aparato) < 0) return e;
        var s = G.parecidos(e.nombre, pool).find(function(y){ return !ya[y.nombre]; }); if(!s) return e;
        ya[s.nombre] = 1; n++; return Object.assign(G.item(s, perfil()), s.seg ? {} : { series:e.series, descanso_seg:e.descanso_seg });
      });
      if(n){ total += n; window.db.guardarMiDia(r.id, d.numero, l); }
    });
    return total;
  }
  window.Gimnasios = { abrir:abrir, mio:mio, pintar:pintar, perfil:perfil, sincronizar:function(){ var g = mio(); recordar(g); pintar(g && g.color); } };
})();
