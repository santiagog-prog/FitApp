// ════════════════════════════════════════════════════════════
// cardio.js — Pasos manual + contador en vivo DeviceMotion
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  var _cardio = { activo:false, pasos:0, pasosBase:0, umbral:11, ultimoPaso:0, inicio:null, interval:null };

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
          '<div style="width:100%;border-radius:4px;background:' + (esHoy?"#C8E000":(pct>0?"rgba(200,224,0,0.4)":"transparent")) + ';height:' + Math.max(4,pct) + '%;transition:height .4s;"></div>' +
        '</div>' +
        '<div style="font-size:10px;color:var(--text-muted);">' + dias[d.getDay()] + '</div>' +
      '</div>';
    }
    html += '</div>';
    return html;
  }

  window.init_cardio = function(){
    if(_cardio.activo) _detenerContador(true); // venía de otra pantalla: guarda lo contado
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
        '<div style="width:'+pctObj+'%;height:100%;background:#C8E000;border-radius:99px;transition:width .6s;"></div>' +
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
      '<button id="btn-guardar-pasos" style="width:100%;height:48px;background:#C8E000;color:#1C1C1E;border:none;border-radius:50px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;touch-action:manipulation;">Guardar pasos</button>' +
    '</div>';

    // Contador en vivo con sensor real del teléfono
    html += '<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;margin:0 20px 12px;">' +
      '<div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:4px;">Contar mientras camino</div>' +
      '<div style="font-size:12px;color:var(--text-muted);margin-bottom:16px;">Deja esta pantalla abierta y encendida mientras caminas. Es un conteo aproximado.</div>' +
      '<div style="text-align:center;padding:16px 0;">' +
        '<div id="pasos-vivo-numero" style="font-size:52px;font-weight:900;color:var(--accent-text);letter-spacing:-2px;line-height:1;">0</div>' +
        '<div style="font-size:12px;color:var(--text-muted);margin-top:6px;">pasos en esta sesión</div>' +
      '</div>' +
      '<button id="btn-toggle-cardio" style="width:100%;height:52px;background:#C8E000;color:#1C1C1E;border:none;border-radius:50px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;touch-action:manipulation;">▶ Iniciar conteo</button>' +
      '<div id="sensor-info" style="font-size:11px;color:var(--text-muted);text-align:center;margin-top:10px;">En iPhone te pedirá permiso de movimiento.</div>' +
    '</div>';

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
      if(_cardio.activo) _detenerContador(true);
      guardarPasos(v, "manual");
      window.mostrarToast(v.toLocaleString("es") + " pasos registrados");
      window.mostrarMedallasNuevas(window.db.checkMedallas(window.db.getAlumnoActual()));
      window.init_cardio();
    });

    document.getElementById("btn-toggle-cardio").addEventListener("click", function(){
      if(_cardio.activo) _detenerContador(); else _iniciarContador();
    });
  };

  function _iniciarContador(){
    function activar(){
      _cardio.activo = true; _cardio.pasos = 0;
      _cardio.pasosBase = getPasosHoy();
      _cardio.ultimoPaso = 0; _cardio.inicio = Date.now();
      var btn = document.getElementById("btn-toggle-cardio");
      if(btn){ btn.textContent = "Detener conteo"; btn.style.background = "#FF453A"; btn.style.color = "#FFF"; }
      window.addEventListener("devicemotion", _handleMotion);
      if(navigator.vibrate) navigator.vibrate(100);
    }

    if(typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function"){
      DeviceMotionEvent.requestPermission().then(function(r){
        if(r === "granted"){
          var info = document.getElementById("sensor-info");
          if(info){ info.textContent = "Sensor de movimiento activo"; info.style.color = "rgba(48,209,88,0.7)"; }
          activar();
        } else {
          window.mostrarToast && window.mostrarToast("Permiso denegado. Ve a Ajustes → Safari → Movimiento y orientación.");
        }
      }).catch(function(){ activar(); });
    } else if(window.DeviceMotionEvent){
      activar();
    } else {
      window.mostrarToast && window.mostrarToast("Tu dispositivo no soporta esta función. Usa registro manual.");
    }
  }

  function _handleMotion(e){
    if(!_cardio.activo) return;
    var acc = e.accelerationIncludingGravity;
    if(!acc) return;
    var mag = Math.sqrt((acc.x||0)*(acc.x||0)+(acc.y||0)*(acc.y||0)+(acc.z||0)*(acc.z||0));
    var ahora = Date.now();
    if(mag > _cardio.umbral && (ahora - _cardio.ultimoPaso) > 300){
      _cardio.pasos++;
      _cardio.ultimoPaso = ahora;
      // Actualizar contador de sesión
      var elVivo = document.getElementById("pasos-vivo-numero");
      if(elVivo) elVivo.textContent = _cardio.pasos;
      // Actualizar display principal en tiempo real (base + sesión)
      var elTotal = document.getElementById("pasos-hoy-display");
      if(elTotal) elTotal.textContent = (_cardio.pasosBase + _cardio.pasos).toLocaleString("es");
    }
  }

  function _detenerContador(callado){
    _cardio.activo = false;
    window.removeEventListener("devicemotion", _handleMotion);
    var btn = document.getElementById("btn-toggle-cardio");
    if(btn){ btn.textContent = "▶ Iniciar conteo"; btn.style.background = "#C8E000"; btn.style.color = "#1C1C1E"; }
    var durMin = Math.round((Date.now()-(_cardio.inicio||Date.now()))/60000);
    var total = _cardio.pasosBase + _cardio.pasos;
    if(_cardio.pasos > 0) guardarPasos(total, "sensor");
    if(callado) return;
    var display = document.getElementById("pasos-hoy-display");
    if(display) display.textContent = total.toLocaleString("es");
    window.mostrarToast(_cardio.pasos > 0 ? _cardio.pasos + " pasos en " + durMin + " min guardados" : "No se detectaron pasos. ¿Tu teléfono tiene sensor de movimiento?");
    if(navigator.vibrate) navigator.vibrate([100,50,100]);
  }
})();
