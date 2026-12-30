// sueno.js — el descanso: "Me voy a dormir" y "Ya desperté". Una página no sabe cuándo se suelta el celular,
// pero sí cuándo se dejó FitApp y cuándo se volvió a abrir: con eso propone la noche y la persona solo confirma.
(function(){
  "use strict";
  var MIN = 6e4, H = 36e5, META = 8, DIA = ["D","L","M","X","J","V","S"], VISTO = "fitapp_visto";
  function p2(n){ return (n < 10 ? "0" : "") + n; }
  function hm(t){ var d = new Date(t); return d.getHours() + ":" + p2(d.getMinutes()); }
  function dura(h){ var m = Math.round(h*60); return Math.floor(m/60) + " h" + (m%60 ? " " + p2(m%60) : ""); }
  function mio(){ return window.db.getDato(window.ALUMNO_ID, "sueno") || {}; }
  function guarda(x){ window.db.setDato(window.ALUMNO_ID, "sueno", Object.assign({ despierto:"06:30" }, mio(), x)); }
  function horas(f){ return +window.db.getProgresoDiario(window.ALUMNO_ID, f || window.db.fechaHoy()).sueno_h || 0; }
  function anota(h){ window.db.patchProgresoDiario(window.ALUMNO_ID, window.db.fechaHoy(), { sueno_h:Math.round(h*10)/10 }); }
  function acostarse(){ var x = (mio().despierto || "06:30").split(":"), m = (+x[0]*60 + +x[1] - META*60 + 1440) % 1440; return Math.floor(m/60) + ":" + p2(m%60); }
  // Faltan pocos minutos para la hora de dormir, o ya pasó
  function toca(){ var a = acostarse().split(":"), n = new Date(), d = (n.getHours()*60 + n.getMinutes() - (+a[0]*60 + +a[1]) + 1440) % 1440; return !durmiendo() && (d >= 1410 || d < 240); }
  function durmiendo(){ var t = mio().desde; return t && Date.now() - t < 18*H ? t : null; }

  // ── LA NOCHE, SOLA ── última vez que se usó la app anoche y primera de hoy
  var antes = 0, ahora = Date.now(); try { antes = +localStorage.getItem(VISTO) || 0; } catch(e){}
  function ve(){ if(document.hidden) return; var n = Date.now(); try { var v = +localStorage.getItem(VISTO) || 0; if(n - v > 3*H){ antes = v; ahora = n; } localStorage.setItem(VISTO, n); } catch(e){} }
  ve(); setInterval(ve, MIN); document.addEventListener("visibilitychange", function(){ try { if(document.hidden) localStorage.setItem(VISTO, Date.now()); else { ve(); if(window.ALUMNO_ID && propuesta() && !document.querySelector(".hj")) { var i = document.getElementById("page-inicio"); if(i && i.style.display !== "none" && window.init_inicio) window.init_inicio(); } } } catch(e){} });
  function propuesta(){
    var h = (ahora - antes)/H, a = new Date(antes).getHours(), b = new Date(ahora).getHours();
    if(!antes || durmiendo() || horas() || h < 4 || h > 12 || !(a >= 20 || a < 4) || b < 4 || b > 12 || new Date(ahora).toDateString() !== new Date().toDateString() || mio().no === window.db.fechaHoy()) return null;
    return { de:antes, a:ahora, h:h };
  }

  function consejo(h){ return h < 6 ? "Dormiste poco. Hoy usa un poco menos de peso." : h < 7 ? "Casi. Acuéstate 30 minutos antes." : h <= 9.5 ? "Bien. Así se recupera el músculo." : "Dormiste bastante. Muévete un poco hoy."; }
  function dormir(){ guarda({ desde:Date.now() }); if(navigator.vibrate) navigator.vibrate(20); }
  function despertar(){
    var t = durmiendo(); if(!t) return 0; var h = (Date.now() - t)/H; guarda({ desde:null });
    if(h < .5){ window.mostrarToast("Fue menos de media hora, no la contamos"); return 0; }
    anota(h); return h;
  }
  function refresca(){ var i = document.getElementById("page-inicio"); if(i && i.style.display !== "none") window.init_inicio(); var a = document.getElementById("page-agenda"); if(a && a.style.display !== "none" && !(window.entrenoAbierto && window.entrenoAbierto())) window.init_agenda(); }

  function semana(){
    var l = []; for(var i=6;i>=0;i--){ var d = new Date(); d.setDate(d.getDate()-i); l.push({ d:DIA[d.getDay()], h:horas(window.db.fechaDe(d)), hoy:!i }); }
    return "<div class='su-s' role='img' aria-label='Horas dormidas esta semana'>" + l.map(function(x){ return "<div><small>" + (x.h ? String(x.h).replace(".", ",") : "") + "</small><span><i style='height:" + Math.min(100, x.h/10*100) + "%'></i></span><b" + (x.hoy ? " class='h'" : "") + ">" + x.d + "</b></div>"; }).join("") + "</div>";
  }
  function abrir(){
    var h = window.IOS.hoja("", { titulo:"Tu descanso", alta:true, alCerrar:refresca });
    function pinta(){
      var t = durmiendo(), x = horas(), p = propuesta(); h.el.classList.toggle("noche", !!t);
      if(t){
        h.poner("<div class='su-n'>" + window.icono("luna", 54) + "<h1>Buenas noches</h1><p class='sub'>Empezaste a las " + hm(t) + ". Deja el celular lejos; al despertar toca el botón.</p></div>", "<button class='bt' id='su-ya'>Ya desperté</button>");
        h.pie.firstChild.onclick = function(){ var r = despertar(); pinta(); if(r) window.mostrarToast("Dormiste " + dura(r)); }; return;
      }
      h.poner("<div class='su-g'><b>" + (x ? dura(x) : "Sin anotar") + "</b><small>" + (x ? consejo(x) : "Lo que dormiste anoche") + "</small></div>" +
        (p ? "<div class='su-p'><b>¿Dormiste de " + hm(p.de) + " a " + hm(p.a) + "?</b><small>Es cuando dejaste FitApp y cuando volviste.</small><div><button data-no>No</button><button data-si>Sí, " + dura(p.h) + "</button></div></div>" : "") + semana() +
        "<section class='gl'><div class='gl-c'><label class='gl-f sin'><span class='gl-x'>Me despierto a las</span><input type='time' id='su-h' class='su-t' value='" + (mio().despierto || "06:30") + "'></label><div class='gl-f sin'><span class='gl-x'>Acuéstate a las<small>Para dormir 8 horas</small></span><span class='gl-v' id='su-a'>" + acostarse() + "</span></div><button class='gl-f sin' id='su-m'><span class='gl-x'>Anotar la hora yo</span>" + window.IOS.FL + "</button></div></section>",
        "<button class='bt o' id='su-d'>Me voy a dormir</button>");
      h.pie.firstChild.onclick = function(){ dormir(); pinta(); };
      h.cuerpo.querySelector("#su-h").onchange = function(){ if(!this.value) return; guarda({ despierto:this.value }); h.cuerpo.querySelector("#su-a").textContent = acostarse(); };
      h.cuerpo.querySelector("#su-m").onclick = mano;
      if(p){ h.cuerpo.querySelector("[data-si]").onclick = function(){ anota(p.h); pinta(); }; h.cuerpo.querySelector("[data-no]").onclick = function(){ guarda({ no:window.db.fechaHoy() }); mano(); }; }
    }
    function mano(){
      h.poner("<h1>¿Cuándo dormiste?</h1><section class='gl' style='margin-top:18px'><div class='gl-c'><label class='gl-f sin'><span class='gl-x'>Me dormí</span><input type='time' class='su-t' id='su-1' value='22:30'></label><label class='gl-f sin'><span class='gl-x'>Desperté</span><input type='time' class='su-t' id='su-2' value='" + (mio().despierto || "06:30") + "'></label></div></section>", "<button class='bt'>Guardar</button>");
      h.pie.firstChild.onclick = function(){ var v = ["#su-1","#su-2"].map(function(q){ var z = h.cuerpo.querySelector(q).value.split(":"); return +z[0]*60 + +z[1]; }), d = (v[1] - v[0] + 1440) % 1440 / 60; if(!(d >= 1 && d <= 16)){ window.mostrarToast("Revisa las horas"); return; } anota(d); pinta(); };
    }
    pinta();
  }
  // Una línea para las tarjetas: [dato, detalle]
  function resumen(){ var x = horas(); return durmiendo() ? ["Durmiendo", "Toca al despertar"] : toca() ? ["Hora de dormir", "Son 8 horas hasta las " + (mio().despierto || "06:30").replace(/^0/, "")] : x ? [dura(x), "dormiste anoche"] : ["Acuéstate " + acostarse(), "para dormir 8 horas"]; }
  // Aviso arriba del Inicio: solo cuando hay algo que hacer ahora
  function tarjeta(){
    var t = durmiendo(), p = propuesta();
    if(t) return "<section class='su-c'><span><small>Te dormiste a las " + hm(t) + "</small><b>¿Ya despertaste?</b></span><button data-su='ya'>Ya desperté</button></section>";
    if(p) return "<section class='su-c'><span><small>¿Dormiste de " + hm(p.de) + " a " + hm(p.a) + "?</small><b>" + dura(p.h) + "</b></span><button data-su='si'>Sí</button><button data-su='ver' class='g'>Cambiar</button></section>";
    if(toca()) return "<section class='su-c'><span><small>Ya es hora</small><b>A dormir</b></span><button data-su='dormir'>Me voy a dormir</button></section>";
    return "";
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-su]"); if(!b) return; var q = b.dataset.su, r, p;
    if(q === "ver"){ abrir(); return; }
    if(q === "dormir"){ dormir(); abrir(); return; }
    if(q === "ya"){ r = despertar(); if(r) window.mostrarToast("Dormiste " + dura(r) + ". " + consejo(r)); }
    if(q === "si" && (p = propuesta())){ anota(p.h); window.mostrarToast(consejo(p.h)); }
    refresca();
  });
  window.Sueno = { abrir:abrir, horas:horas, resumen:resumen, tarjeta:tarjeta, propuesta:propuesta, acostarse:acostarse };
})();
