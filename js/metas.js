// metas.js — metas grandes convertidas en una acción pequeña para hoy: correr, leer o la que escriba.
(function(){
  "use strict";
  var DIA = 864e5, SEM = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
  function hoy(){ return window.db.fechaHoy(); }
  function f(s){ return new Date(s + "T12:00"); }
  function dias(a, b){ return Math.round((f(b) - f(a))/DIA); }
  function num(x){ return String(x).replace(".", ","); }
  function todas(){ return window.db.getDato(window.ALUMNO_ID, "metas") || []; }
  function guarda(l){ window.db.setDato(window.ALUMNO_ID, "metas", l); }

  // ── CORRER ── empieza alternando trote y caminata; después la carrera larga sube como mucho 10 % (o medio km) por semana
  var CARRERA = { "5 km":[5,4], "10 km":[10,8], "Media maratón (21 km)":[21,18], "Maratón (42 km)":[42,32] };
  var INICIO = [[1,2,8],[2,2,6],[3,2,5],[4,2,5],[5,2,4],[8,2,3],[12,2,2],[20,0,1]];
  function semanas(meta, base){
    var pico = CARRERA[meta][1], km = CARRERA[meta][0], l = [], L = base || 3, n = 0;
    function r(x){ return Math.max(1, Math.round(x*2)/2); }
    if(!base) INICIO.forEach(function(p){ var t = p[1] ? "Trota " + p[0] + " min y camina " + p[1] + ". Repite " + p[2] + " veces" : "Trota " + p[0] + " min suave"; l.push([t,t,t]); });
    while(L < pico && n < 90){
      n++; if(n % 4 === 0){ l.push([r(L*.4), r(L*.4), r(L*.7)]); continue; } // semana suave
      L = Math.min(pico, Math.max(L*1.1, L + .5)); l.push([r(Math.min(10, L*.45)), r(Math.min(14, L*.55)), r(L)]);
    }
    if(pico > 8){ l.push([r(pico*.3), r(pico*.35), r(pico*.5)]); }
    l.push([r(Math.min(5, pico*.4)), r(3), km]);
    return l.map(function(s){ return s.map(function(x){ return typeof x === "number" ? "Corre " + num(x) + " km" : x; }); });
  }
  function sesion(m){ var l = [].concat.apply([], semanas(m.nombre, m.base)); return { l:l, i:m.log.length, total:l.length }; }

  // Qué toca hoy: { accion, nota, hecho, pct }
  function toca(m){
    var h = hoy(), ya = m.log.some(function(x){ return x.f === h; });
    if(m.tipo === "correr"){
      var s = sesion(m), k = ya ? s.i - 1 : s.i, ult = m.log.length ? m.log[m.log.length-1].f : null;
      if(s.i >= s.total) return { accion:"¡Lo lograste!", nota:m.nombre, fin:1, hecho:1, pct:100 };
      var falta = ult && !ya ? Math.max(0, 2 - dias(ult, h)) : 0; // al menos un día de descanso entre carreras
      return { accion:falta ? "Hoy descansas" : s.l[k], nota:"Semana " + (Math.floor(k/3)+1) + " de " + s.total/3 + (falta ? ". Mañana: " + s.l[k].toLowerCase() : ""), descanso:!!falta, hecho:ya, pct:s.i/s.total*100 };
    }
    if(m.tipo === "libro"){
      var pag = m.log.reduce(function(t,x){ return t + x.n; }, 0), hoyP = m.log.filter(function(x){ return x.f === h; }).reduce(function(t,x){ return t + x.n; }, 0);
      if(pag >= m.total) return { accion:"¡Lo terminaste!", nota:m.nombre, fin:1, hecho:1, pct:100 };
      var quedan = Math.max(1, m.dias - dias(m.inicio, h)), n = ya ? hoyP : Math.ceil((m.total - pag)/quedan);
      return { accion:(ya ? "Leíste " : "Lee ") + n + (n === 1 ? " página" : " páginas"), nota:"Vas en la " + pag + " de " + m.total, n:n, hecho:ya, pct:pag/m.total*100 };
    }
    var d = m.log.length;
    return d >= m.dias ? { accion:"¡Lo lograste!", nota:m.nombre, fin:1, hecho:1, pct:100 } : { accion:m.accion, nota:d + " de " + m.dias + " días", hecho:ya, pct:d/m.dias*100 };
  }
  function titulo(m){ return m.tipo === "libro" ? "Terminar " + m.nombre : m.tipo === "correr" ? "Correr " + (/km\)$/.test(m.nombre) ? "una " + m.nombre.split(" (")[0].toLowerCase() : m.nombre) : m.nombre; }
  function marca(id){
    var l = todas(), m = l.filter(function(x){ return x.id === id; })[0]; if(!m) return; var t = toca(m), h = hoy(); if(t.fin || t.descanso) return;
    if(t.hecho) m.log = m.log.filter(function(x){ return x.f !== h; }); else m.log.push({ f:h, n:t.n || 1 });
    guarda(l); if(navigator.vibrate) navigator.vibrate(12);
    if(!t.hecho) window.mostrarToast(toca(m).fin ? "¡Meta cumplida!" : "Un paso más");
  }
  var CK = "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M6 12.5l4 4L18 8.5'/></svg>";
  function tarjeta(){
    var l = todas(), E = window.IOS.esc;
    if(!l.length) return "<button class='hm' data-meta-nueva><small>Tus metas</small><h2>¿Qué quieres lograr?</h2><small style='margin-top:6px'>Correr una maratón, acabar un libro. Te decimos qué hacer hoy.</small></button>";
    return "<section class='hm mt'><div class='mt-t'><small>Tus metas</small><button data-meta-nueva>Agregar</button></div>" + l.map(function(m){ var t = toca(m);
      return "<div class='mt-f" + (t.hecho ? " ya" : "") + "'><button class='mt-x' data-meta-ver='" + m.id + "'><small>" + E(titulo(m)) + "</small><b>" + E(t.accion) + "</b><small>" + E(t.nota) + "</small></button>" +
        (t.descanso ? "" : "<button class='mt-ok' role='checkbox' aria-checked='" + !!t.hecho + "' aria-label='" + E(t.accion) + "' data-meta-ok='" + m.id + "'>" + CK + "</button>") + "<div class='hm-barra'><i style='width:" + t.pct + "%'></i></div></div>"; }).join("") + "</section>";
  }
  function crea(m){ m.id = window.db.generarId("meta"); m.inicio = hoy(); m.log = []; guarda(todas().concat(m)); window.init_inicio(); ver(m.id); }
  function ver(id){
    var m = todas().filter(function(x){ return x.id === id; })[0]; if(!m) return; var t = toca(m), E = window.IOS.esc, filas = [];
    if(m.tipo === "correr"){ var s = sesion(m); filas = s.l.slice(s.i, s.i+6).map(function(x, k){ return ["Semana " + (Math.floor((s.i+k)/3)+1), x]; }); }
    else if(m.tipo === "libro" && !t.fin){ var n = Math.ceil(m.total/m.dias), fin = new Date(+f(m.inicio) + (m.dias-1)*DIA); filas = [["Cada día", n + " páginas"], ["Lo terminas", fin.getDate() + " de " + fin.toLocaleDateString("es", { month:"long" })]]; }
    else filas = [["Cada día", m.accion], ["Durante", m.dias + " días"]];
    var h = window.IOS.hoja("<h1>" + E(titulo(m)) + "</h1><p class='sub'>" + E(t.nota) + "</p><section class='gl'><div class='gl-t'>Hoy</div><div class='gl-c'><div class='gl-f sin'><span class='gl-x'><b>" + E(t.accion) + "</b></span></div></div></section>" +
      "<section class='gl'><div class='gl-t'>" + (m.tipo === "correr" ? "Lo que sigue" : "Tu plan") + "</div><div class='gl-c'>" + filas.map(function(x){ return "<div class='gl-f sin mt-p'><span class='gl-x'><small>" + E(x[0]) + "</small>" + E(x[1]) + "</span></div>"; }).join("") + "</div>" +
      (m.tipo === "correr" ? "<div class='gl-n'>Tres carreras por semana, con un día de descanso entre ellas. Si algo te duele, para. Si vas a correr 21 km o más, hazte ver antes por un médico.</div>" : "") + "</section><section class='gl'><div class='gl-c'><button class='gl-f sin rojo' id='mt-q'>Quitar esta meta</button></div></section>", { alta:true, titulo:"Tu meta" });
    h.cuerpo.querySelector("#mt-q").onclick = function(){ window.IOS.acciones("Se borra tu avance", [["Quitar meta", function(){ guarda(todas().filter(function(x){ return x.id !== id; })); h.cerrar(); window.init_inicio(); }, 1]]); };
  }
  function nueva(){
    var h = window.IOS.hoja("<h1>¿Qué quieres lograr?</h1><p class='sub'>Lo dividimos en pasos pequeños.</p><section class='gl'><div class='gl-c'>" + [["correr","Correr una carrera","5 km, 10 km, 21 km o maratón"],["libro","Terminar un libro","Unas páginas cada día"],["propia","Otra meta","Tú escribes qué hacer cada día"]].map(function(x){ return "<button class='gl-f sin' data-t='" + x[0] + "'><span class='gl-x'>" + x[1] + "<small>" + x[2] + "</small></span>" + window.IOS.FL + "</button>"; }).join("") + "</div></section>", { titulo:"Nueva meta", alta:true });
    h.cuerpo.addEventListener("click", function(e){ var b = e.target.closest("[data-t]"); if(!b) return; h.cerrar(); ({ correr:correr, libro:libro, propia:propia })[b.dataset.t](); });
  }
  function correr(){
    var i = window.db.getDato(window.ALUMNO_ID, "intake") || {};
    if(window.FITAPP_GEN.salud(i).length){ window.IOS.hoja("<h1>Primero, tu médico</h1><p class='sub'>Marcaste algo en tu salud. Pregúntale si puedes correr y cuánto. Mientras tanto, caminar suma.</p>", {}); return; }
    window.IOS.encuesta("Tu carrera", [ { c:"meta", t:"¿Cuánto quieres correr?", o:Object.keys(CARRERA) }, { c:"base", t:"¿Cuánto corres hoy sin parar?", s:"Desde ahí empezamos.", o:["Todavía nada","2 km","5 km","10 km"] } ], {}, function(R){ crea({ tipo:"correr", nombre:R.meta, base:parseInt(R.base,10) || 0 }); });
  }
  function formulario(t, campos, pie, listo){
    var h = window.IOS.hoja("<h1>" + t + "</h1><div class='gu'>" + campos.map(function(c){ return "<label class='mt-c'><small>" + c[1] + "</small><input id='mt-" + c[0] + "' " + c[2] + "></label>"; }).join("") + "<p class='gl-n' id='mt-r' role='status'></p></div>", { alta:true, titulo:"Nueva meta", pie:"<button class='bt' disabled>Crear meta</button>" });
    function v(){ var o = {}; campos.forEach(function(c){ o[c[0]] = h.cuerpo.querySelector("#mt-" + c[0]).value.trim(); }); return o; }
    function mira(){ var x = pie(v()); h.cuerpo.querySelector("#mt-r").textContent = x || ""; h.pie.firstChild.disabled = !x; }
    h.cuerpo.addEventListener("input", mira); mira(); h.pie.firstChild.onclick = function(){ var o = v(); h.cerrar(); listo(o); };
  }
  function libro(){
    formulario("¿Qué libro quieres terminar?", [["n","Nombre del libro","maxlength='60' autocomplete='off'"],["p","¿Cuántas páginas tiene?","inputmode='numeric' maxlength='4'"],["d","¿En cuántos días?","inputmode='numeric' maxlength='3' value='30'"]],
      function(o){ var p = parseInt(o.p,10), d = parseInt(o.d,10); return o.n && p > 0 && d > 0 ? "Son " + Math.ceil(p/d) + " páginas al día." : ""; },
      function(o){ crea({ tipo:"libro", nombre:o.n, total:parseInt(o.p,10), dias:parseInt(o.d,10) }); });
  }
  function propia(){
    formulario("Tu meta", [["n","¿Qué quieres lograr?","maxlength='60' autocomplete='off' placeholder='Dormir mejor'"],["a","¿Qué vas a hacer cada día?","maxlength='80' autocomplete='off' placeholder='Apagar el celular a las 10'"],["d","¿Cuántos días?","inputmode='numeric' maxlength='3' value='30'"]],
      function(o){ var d = parseInt(o.d,10); return o.n && o.a && d > 0 ? "Te la recordamos aquí durante " + d + " días." : ""; },
      function(o){ crea({ tipo:"propia", nombre:o.n, accion:o.a, dias:parseInt(o.d,10) }); });
  }
  document.addEventListener("click", function(e){
    var c = e.target.closest ? function(s){ return e.target.closest(s); } : function(){}, x;
    if(c("[data-meta-nueva]")) nueva(); else if((x = c("[data-meta-ok]"))){ marca(x.dataset.metaOk); window.init_inicio(); } else if((x = c("[data-meta-ver]"))) ver(x.dataset.metaVer);
  });
  window.Metas = { tarjeta:tarjeta, toca:toca, semanas:semanas, nueva:nueva };
})();
