// ════════════════════════════════════════════════════════════
// cardio.js — Pasos manual + contador en vivo DeviceMotion
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function fechaKey(){
    var d = new Date();
    return d.getFullYear() + "" + _pad(d.getMonth()+1) + "" + _pad(d.getDate());
  }
  function _pad(n){ return n<10?"0"+n:""+n; }

  function _fechaISO(){
    var d = new Date();
    return d.getFullYear() + "-" + _pad(d.getMonth()+1) + "-" + _pad(d.getDate());
  }

  function getPasosHoy(){
    var alumnoId = window.db.getAlumnoActual();
    // Fuente primaria: Supabase (progreso_diario), misma que usa agenda
    var prog = window.db.getProgresoDiario(alumnoId, _fechaISO());
    if(prog && prog.pasos > 0) return prog.pasos;
    // Fallback: localStorage (compatibilidad)
    try {
      var data = JSON.parse(localStorage.getItem("fitapp_pasos_"+alumnoId+"_"+fechaKey())||"null");
      return data ? (data.pasos||0) : 0;
    } catch(e){ return 0; }
  }

  function guardarPasos(pasos, fuente){
    var alumnoId = window.db.getAlumnoActual();
    var fecha = _fechaISO();
    // Guardar en Supabase (fuente primaria compartida con agenda)
    window.db.patchProgresoDiario(alumnoId, fecha, { pasos: pasos });
    // También en localStorage para acceso offline/rápido
    var key = "fitapp_pasos_"+alumnoId+"_"+fechaKey();
    try {
      var existente = JSON.parse(localStorage.getItem(key)||'{"pasos":0}');
      existente.pasos = pasos; existente.fuente = fuente||"manual";
      localStorage.setItem(key, JSON.stringify(existente));
    } catch(e){}
  }

  function renderResumenUltimos7(){
    var alumnoId = window.db.getAlumnoActual();
    var meta = window.db.metaDe(alumnoId, "pasos");
    var html = '<div style="display:flex;gap:8px;justify-content:space-between;padding:0 20px 4px;scrollbar-width:none;">';
    for(var i=6; i>=0; i--){
      var d = new Date(); d.setDate(d.getDate()-i);
      var k = d.getFullYear()+""+_pad(d.getMonth()+1)+""+_pad(d.getDate());
      var fechaISO = d.getFullYear()+"-"+_pad(d.getMonth()+1)+"-"+_pad(d.getDate());
      // Leer de Supabase primero, fallback localStorage
      var prog = window.db.getProgresoDiario(alumnoId, fechaISO);
      var pasos = (prog && prog.pasos > 0) ? prog.pasos : (function(){
        try { var dt=JSON.parse(localStorage.getItem("fitapp_pasos_"+alumnoId+"_"+k)||"null"); return dt?(dt.pasos||0):0; } catch(e){ return 0; }
      })();
      var pct = Math.min(100, Math.round(pasos/meta*100));
      var dias = ["D","L","M","X","J","V","S"];
      var esHoy = i===0;
      html += '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0;width:36px;">' +
        '<div style="font-size:10px;font-weight:600;color:' + (esHoy?"var(--accent-text)":"var(--text-muted)") + ';">' + (pasos>999?(Math.round(pasos/100)/10)+"k":(pasos||"—")) + '</div>' +
        '<div style="width:8px;background:var(--surface3);border-radius:4px;height:48px;display:flex;align-items:flex-end;">' +
          '<div style="width:100%;border-radius:4px;background:' + (esHoy?"var(--accent)":(pct>0?"rgba(var(--accent-rgb),0.4)":"transparent")) + ';height:' + Math.max(4,pct) + '%;transition:height .4s;"></div>' +
        '</div>' +
        '<div style="font-size:10px;color:var(--text-muted);">' + dias[d.getDay()] + '</div>' +
      '</div>';
    }
    html += '</div>';
    return html;
  }

  window.init_cardio = function(){
    window.Pasos.guardar();
    var header = document.getElementById("app-header");
    if(header){
      header.innerHTML =
        "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
        "<div class='ah-subtitle'>Actividad</div>" +
        "<div class='ah-title'>Cardio y Pasos</div>";
    }

    var pasosHoy = getPasosHoy();
    var meta = window.db.metaDe(window.db.getAlumnoActual(), "pasos");
    var pctObj = Math.min(100, Math.round(pasosHoy/meta*100));

    var html = '<div style="padding:4px 0 calc(env(safe-area-inset-bottom,0px) + 80px);">';

    // Resumen hoy
    html += '<div style="margin:0 20px 16px;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:24px;text-align:center;box-shadow:var(--shadow-card);">' +
      '<div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Pasos hoy</div>' +
      '<div id="pasos-hoy-display" style="font-size:52px;font-weight:900;color:var(--accent-text);letter-spacing:-2px;line-height:1;">' + pasosHoy.toLocaleString("es") + '</div>' +
      '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">Meta: ' + meta.toLocaleString("es") + ' pasos · ' + pctObj + '%</div>' +
      '<div style="background:var(--surface3);border-radius:99px;height:8px;margin:14px 0 0;overflow:hidden;">' +
        '<div style="width:'+pctObj+'%;height:100%;background:var(--accent);border-radius:99px;transition:width .6s;"></div>' +
      '</div>' +
    '</div>';

    // Últimos 7 días
    html += '<div style="margin:0 0 16px;">';
    html += '<div style="padding:0 20px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px;">Últimos 7 días</div>';
    html += renderResumenUltimos7();
    html += '</div>';

    // iPhone: el atajo manda los datos de Salud (Apple no deja que una página los lea)
    var atajo = (window.FITAPP_CONFIG||{}).ATAJO_IPHONE, iphone = /iPhone/.test(navigator.userAgent);
    if(atajo && iphone) html += '<div class="cs"><b>Conecta Salud</b><p>Tus pasos, sueño y calorías llegan solos, sin escribirlos.</p>' +
      '<ol><li>Copia tu clave.</li><li>Agrega el atajo y pégala.</li><li>En Atajos, en Automatización, ponlo cada día a las 21:00, sin confirmar.</li></ol>' +
      '<button id="cs-clave">Copiar mi clave</button><a href="' + atajo + '" target="_blank" rel="noopener">Agregar el atajo</a></div>';

    // Registro manual
    html += '<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;margin:0 20px 12px;">' +
      '<div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:4px;">Registrar pasos manualmente</div>' +
      '<div style="font-size:12px;color:var(--text-muted);margin-bottom:14px;">Copia el número desde Salud (iPhone) o Samsung Health</div>' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">' +
        '<input id="pasos-input" type="number" inputmode="numeric" placeholder="0" style="flex:1;height:56px;background:var(--surface2);border:1.5px solid var(--border);border-radius:12px;padding:0 16px;color:var(--text);font-size:28px;font-weight:800;font-family:inherit;text-align:center;box-sizing:border-box;">' +
        '<span style="font-size:13px;color:var(--text-muted);flex-shrink:0;">pasos</span>' +
      '</div>' +
      '<button id="btn-guardar-pasos" style="width:100%;height:48px;background:var(--accent);color:#1C1C1E;border:none;border-radius:50px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;touch-action:manipulation;">Guardar pasos</button>' +
    '</div>';

    // Conteo solo, mientras la app está abierta
    html += "<section class='gl' style='margin-top:20px'><div class='gl-c'><button class='gl-f sin' role='switch' id='btn-toggle-cardio' aria-checked='" + window.Pasos.activo() + "'><span class='gl-x'>Contar mis pasos</span><span class='sw'></span></button></div><div class='gl-n'>Se enciende solo y cuenta mientras FitApp está abierta. Con la app cerrada, copia el número de Salud o Samsung Health.</div></section>";

    html += '</div>';
    document.getElementById("page-cardio").innerHTML = html;

    var cs = document.getElementById("cs-clave"), claveLista = null;
    if(cs) cs.addEventListener("click", function(){
      // iPhone solo deja copiar justo después de un toque: primero se pide, luego se copia
      if(claveLista){ navigator.clipboard.writeText(claveLista).then(function(){ window.mostrarToast("Clave copiada"); }, function(){ window.prompt("Copia tu clave", claveLista); }); return; }
      cs.disabled = true;
      window.db.claveSalud().then(function(c){ claveLista = c; cs.textContent = "Toca otra vez para copiarla"; }, function(){ window.mostrarToast("No se pudo. Revisa tu internet."); }).then(function(){ cs.disabled = false; });
    });
    document.getElementById("btn-guardar-pasos").addEventListener("click", function(){
      var v = parseInt(document.getElementById("pasos-input").value, 10);
      if(!(v > 0 && v <= 100000)){ window.mostrarToast("Escribe un número de pasos válido"); return; }
      guardarPasos(v, "manual");
      window.mostrarToast(v.toLocaleString("es") + " pasos registrados");
      window.mostrarMedallasNuevas(window.db.checkMedallas(window.db.getAlumnoActual()));
      window.init_cardio();
    });

    document.getElementById("btn-toggle-cardio").addEventListener("click", function(){
      var b = this, si = !window.Pasos.activo();
      if(!si){ window.Pasos.parar(); b.setAttribute("aria-checked", "false"); return; }
      window.Pasos.empezar(true).then(function(){ b.setAttribute("aria-checked", "true"); window.mostrarToast("Listo. Guarda el celular en el bolsillo y camina."); }, function(e){ window.mostrarToast(e.message); });
    });
  };

  // ── CONTADOR ── sigue en cualquier pantalla de la app. Un paso es un pico del movimiento;
  // solo cuenta desde 6 seguidos con ritmo de caminar, para no sumar golpes ni toques.
  window.Pasos = (function(){
    var on = false, sueltos = 0, racha = 0, ultimo = 0, senal = 0, desde = 0, media = 9.8, suave = 0, arriba = false;
    function mover(e){
      var a = e.accelerationIncludingGravity; if(!a || a.x === null) return; senal = Date.now();
      var m = Math.sqrt(a.x*a.x + a.y*a.y + a.z*a.z), t = Date.now(), d;
      media += (m - media)*.02; suave += (m - media - suave)*.3;
      if(!arriba && suave > .9){
        arriba = true; d = t - ultimo;
        if(d < 280) return;
        racha = d < 1300 ? racha + 1 : 1; ultimo = t; avisa();
        if(racha === 6) sueltos += 6; else if(racha > 6) sueltos++;
        if(racha >= 6) ver();
      } else if(arriba && suave < .2) arriba = false;
    }
    function ver(){ ["pasos-hoy-display","pasos-inicio"].forEach(function(id){ var x = document.getElementById(id); if(x) x.textContent = (getPasosHoy() + sueltos).toLocaleString("es-EC"); }); avisa(); if(sueltos >= 25) guardar(); }
    function guardar(){ if(!sueltos) return; var n = sueltos; sueltos = 0; guardarPasos(getPasosHoy() + n, "sensor"); }
    function escuchar(){ if(on) return; on = true; desde = Date.now(); window.addEventListener("devicemotion", mover); }
    function recuerda(v){ try { localStorage.setItem("fitapp_pasos_on", v ? "1" : "0"); } catch(e){} avisa(); }
    function avisa(){ document.dispatchEvent(new CustomEvent("fitapp:pasos")); }
    // Solo dice "contando" si de verdad llegan pasos; si el sensor calla, lo dice también
    function estado(){
      if(!window.DeviceMotionEvent || !matchMedia("(pointer:coarse)").matches) return "sin";
      if(!on) return "apagado";
      if(racha >= 6 && Date.now() - ultimo < 2500) return "camina";
      return Date.now() - senal < 4000 ? "listo" : Date.now() - desde < 4000 ? "espera" : "callado";
    }
    var DICE = { sin:["Aquí no hay sensor de pasos", "Abre FitApp en tu celular."], apagado:["El contador está apagado", "Actívalo para sumar tus pasos."], camina:["Contando tus pasos", "Vas bien, sigue."], listo:["Contador encendido", "Camina y el número sube solo."], espera:["Encendiendo el contador", "Un momento."], callado:["No llega señal del sensor", "Revisa el permiso de movimiento de tu celular."] };
    // Prueba de 10 pasos: la persona ve con sus ojos que sí cuenta
    function probar(){
      var h, reloj;
      function pinta(){
        var e = estado(), v = Math.min(10, e === "sin" || e === "apagado" || Date.now() - ultimo > 2500 ? 0 : racha), c = h.cuerpo;
        if(c.dataset.ya) return;
        c.querySelector(".pr b").textContent = v; c.querySelector(".pr").classList.toggle("va", v > 0); c.querySelector(".pr circle + circle").style.strokeDashoffset = 100 - v*10;
        c.querySelector("h1").textContent = v >= 10 ? "Sí cuenta" : e === "camina" || e === "listo" ? "Camina 10 pasos" : DICE[e][0];
        c.querySelector(".sub").textContent = v >= 10 ? "Tus pasos se suman mientras FitApp está abierta en pantalla." : e === "camina" || e === "listo" ? "Lleva el celular en la mano o en el bolsillo, con la pantalla encendida." : DICE[e][1];
        c.querySelector("#pr-on").hidden = e !== "apagado";
        if(v >= 10){ c.dataset.ya = 1; c.querySelector(".pr").classList.add("ok"); if(navigator.vibrate) navigator.vibrate(30); }
      }
      h = window.IOS.hoja("<div class='pr'><svg viewBox='0 0 36 36' aria-hidden='true'><circle cx='18' cy='18' r='15.900' pathLength='100'/><circle cx='18' cy='18' r='15.900' pathLength='100'/></svg><b>0</b></div><h1 aria-live='polite'></h1><p class='sub'></p><div style='padding:0 16px 20px'><button class='bt' id='pr-on' hidden>Activar</button></div>" +
        "<div class='gl'><div class='gl-c'><button class='gl-f' id='pr-man'><span class='gl-x'>Anotar mis pasos a mano</span>" + window.IOS.FL + "</button></div><div class='gl-n'>Con la app cerrada no cuenta. Al volver, copia el número de Salud o Samsung Health.</div></div>", { titulo:"Mis pasos", alCerrar:function(){ clearInterval(reloj); document.removeEventListener("fitapp:pasos", pinta); } });
      h.cuerpo.querySelector("#pr-on").onclick = function(){ empezar().then(pinta, function(e){ window.mostrarToast(e.message); }); };
      h.cuerpo.querySelector("#pr-man").onclick = function(){ h.cerrar(); window.irAPagina("cardio"); };
      document.addEventListener("fitapp:pasos", pinta); reloj = setInterval(pinta, 1000); pinta();
    }
    function empezar(){
      var D = window.DeviceMotionEvent;
      if(!D || !matchMedia("(pointer:coarse)").matches) return Promise.reject(new Error("Este equipo no tiene sensor de movimiento."));
      var p = typeof D.requestPermission === "function" ? D.requestPermission() : Promise.resolve("granted");
      return p.then(function(x){ if(x !== "granted"){ recuerda(0); throw new Error("Falta el permiso de movimiento."); } escuchar(); recuerda(1); }, function(){ throw new Error("Toca otra vez para dar el permiso."); });
    }
    document.addEventListener("visibilitychange", function(){ if(document.hidden && window.ALUMNO_ID) guardar(); });
    return { probar:probar, estado:estado, dice:function(){ return DICE[estado()]; }, hoy:function(){ return getPasosHoy() + sueltos; }, empezar:empezar, guardar:guardar, activo:function(){ return on; },
      parar:function(){ guardar(); on = false; window.removeEventListener("devicemotion", mover); recuerda(0); },
      // Arranca solo desde el registro, salvo que la persona lo apague. En iPhone hace falta un toque para el permiso
      reanudar:function(){
        try { if(localStorage.getItem("fitapp_pasos_on") === "0") return; } catch(e){ return; }
        empezar().catch(function(){
          if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function" && localStorage.getItem("fitapp_pasos_on") !== "0") document.addEventListener("click", function(){ if(!on) empezar().catch(function(){}); }, { once:true });
        });
      } };
  })();
})();
