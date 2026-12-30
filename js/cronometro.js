// cronometro.js — Cronómetro a pantalla completa, al estilo del Reloj de iPhone.
// Cuenta contra la hora real: si sales de la app o se apaga la pantalla, al volver sigue donde debe.
(function(){
  "use strict";
  var ctx = null, raf = 0, tic = 0, bloqueo = null, vivo = null;
  var CLAVE = "fitapp_crono", R = 150, CIRC = 2*Math.PI*R;

  function p2(n){ return n < 10 ? "0" + n : "" + n; }
  function guardar(){ try{ vivo ? localStorage.setItem(CLAVE, JSON.stringify(vivo)) : localStorage.removeItem(CLAVE); }catch(e){} }
  // iPhone solo deja sonar si el audio nació de un toque
  function audio(){ try{ ctx = ctx || new (window.AudioContext||window.webkitAudioContext)(); if(ctx.state !== "running") ctx.resume(); }catch(e){} }
  function nota(f, en, dur, vol){
    if(!ctx || ctx.state !== "running") return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + en;
    o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  function encendida(si){
    if(!si){ if(bloqueo) bloqueo.release().catch(function(){}); bloqueo = null; return; }
    if("wakeLock" in navigator && document.visibilityState === "visible" && !bloqueo)
      navigator.wakeLock.request("screen").then(function(b){ bloqueo = b; b.addEventListener("release", function(){ if(bloqueo === b) bloqueo = null; }); }, function(){});
  }

  /* o = { titulo, sigue, seg, fin (ms, al recuperar), pausado (ms que faltan), tipo, datos } ; listo(completo) */
  function abrir(o, listo){
    quitar();
    vivo = { titulo:o.titulo, sigue:o.sigue||"", seg:o.seg, fin:o.fin || Date.now() + o.seg*1000, pausado:o.pausado||0, tipo:o.tipo, datos:o.datos||null };
    guardar();
    var v = document.createElement("div");
    v.className = "cr"; v.id = "crono";
    v.innerHTML = "<div class='cr-t'>" + vivo.titulo + "</div>" +
      "<div class='cr-aro' role='timer' aria-label='" + vivo.titulo + "'><svg viewBox='0 0 320 320'><circle class='cr-f' cx='160' cy='160' r='" + R + "'/><circle class='cr-a' id='cr-arco' cx='160' cy='160' r='" + R + "' stroke-dasharray='" + CIRC + "'/></svg>" +
      "<div class='cr-n'><span id='cr-num'></span><small id='cr-hora'></small></div></div>" +
      "<div class='cr-b'><button id='cr-saltar'>Saltar</button><button id='cr-mas'>+15 s</button><button id='cr-pausa' class='si'></button></div>" +
      "<div class='cr-s'>" + vivo.sigue + "</div>";
    document.body.appendChild(v);
    var num = v.querySelector("#cr-num"), arco = v.querySelector("#cr-arco"), hora = v.querySelector("#cr-hora"), pausa = v.querySelector("#cr-pausa"), ultimo = -1;

    function falta(){ return Math.max(0, vivo.pausado || vivo.fin - Date.now()); }
    function textos(){
      var h = new Date(vivo.fin);
      hora.innerHTML = vivo.pausado ? "En pausa" : "<svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'><path d='M12 2a7 7 0 0 0-7 7v4.6L3.3 17a1 1 0 0 0 .9 1.5h15.6a1 1 0 0 0 .9-1.5L19 13.600V9a7 7 0 0 0-7-7zM9.500 20a2.600 2.600 0 0 0 5 0z'/></svg>" + h.getHours() + ":" + p2(h.getMinutes());
      pausa.textContent = vivo.pausado ? "Seguir" : "Pausa";
    }
    function dibujar(){ if(!vivo) return; arco.style.strokeDashoffset = CIRC*(1 - Math.min(1, falta()/(vivo.seg*1000))); raf = requestAnimationFrame(dibujar); }
    function contar(){
      if(!vivo) return;
      var ms = falta(), t = Math.ceil(ms/1000);
      if(t !== ultimo){
        num.textContent = Math.floor(t/60) + ":" + p2(t%60);
        if(t <= 3 && t > 0 && ultimo > t && !vivo.pausado) nota(660, 0, .12, .18);
        ultimo = t;
      }
      if(ms > 0) return;
      nota(880, 0, .25, .3); nota(1175, .16, .5, .3);
      if(navigator.vibrate) navigator.vibrate([120,60,120,60,240]);
      if(document.hidden && "Notification" in window && Notification.permission === "granted" && navigator.serviceWorker)
        navigator.serviceWorker.ready.then(function(r){ r.showNotification(o.aviso || "Listo", { body:vivoSigue, tag:"crono", icon:"../assets/icons/icon-192.png" }); }).catch(function(){});
      cerrar(true);
    }
    var vivoSigue = vivo.sigue.replace(/<[^>]*>/g, "");
    function cerrar(completo){ quitar(); if(listo) listo(completo); }
    v.querySelector("#cr-saltar").onclick = function(){ cerrar(false); };
    v.querySelector("#cr-mas").onclick = function(){ if(vivo.pausado) vivo.pausado += 15000; else vivo.fin += 15000; vivo.seg = Math.max(vivo.seg, falta()/1000); guardar(); textos(); contar(); };
    pausa.onclick = function(){ if(vivo.pausado){ vivo.fin = Date.now() + vivo.pausado; vivo.pausado = 0; } else vivo.pausado = Math.max(1, vivo.fin - Date.now()); guardar(); textos(); contar(); };
    textos(); contar();
    if(vivo){ dibujar(); tic = setInterval(contar, 200); }
  }
  function quitar(){ cancelAnimationFrame(raf); clearInterval(tic); vivo = null; guardar(); var v = document.getElementById("crono"); if(v) v.remove(); }

  window.Crono = {
    abrir:abrir, audio:audio, quitar:quitar, encendida:encendida,
    // Lo que seguía contando cuando se cerró la app (null si ya terminó)
    pendiente:function(){ var g = null; try{ g = JSON.parse(localStorage.getItem(CLAVE)); }catch(e){} return g && (g.pausado || g.fin > Date.now()) ? g : null; }
  };
})();
