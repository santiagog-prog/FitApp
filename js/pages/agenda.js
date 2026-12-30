// ════════════════════════════════════════════════════════════
// agenda.js — Entrena: calendario, vista previa, modo entreno
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  var state = { weekOffset:0, selectedDate:null };
  // inicio = hora real de arranque. El tiempo se calcula, no se cuenta:
  // con la pantalla apagada los temporizadores se detienen.
  var _workout = { inicio:0, fecha:null, cronInterval:null, claves:[], seriesData:{}, historialPrev:{}, ejercicios:[], diaNumero:0 };
  var _sensacion = 3;
  var DIAS_L = ["L","M","X","J","V","S","D"];
  var MESES  = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

  function pad2(n){ return n < 10 ? "0"+n : ""+n; }
  function page(){ return document.getElementById("page-agenda"); }

  function lunesDeSemana(offset){
    var hoy = new Date();
    var diaIdx = (hoy.getDay()+6) % 7;
    var lunes = new Date(hoy); lunes.setDate(hoy.getDate()-diaIdx+offset*7);
    return lunes;
  }
  function segundos(){ return Math.max(0, Math.floor((Date.now()-_workout.inicio)/1000)); }
  function reloj(){ var s=segundos(); return pad2(Math.floor(s/60))+":"+pad2(s%60); }
  // Una clave por ejercicio; si se repite en la sesión lleva #2, #3…
  function clavesDe(ejercicios){
    var vistas={};
    return ejercicios.map(function(ej){
      var k=ej.id||ej.nombre; vistas[k]=(vistas[k]||0)+1;
      return vistas[k]>1 ? k+"#"+vistas[k] : k;
    });
  }
  function hechas(clave){ return (_workout.seriesData[clave]||[]).filter(function(s){ return s.done; }).length; }
  function completo(clave){ var ss=_workout.seriesData[clave]||[]; return ss.length>0 && ss.every(function(s){ return s.done; }); }

  // ── BORRADOR: si el teléfono cierra la app, el entreno sigue ahí ──
  function claveBorrador(){ return "fitapp_borrador_"+window.ALUMNO_ID; }
  function guardarBorrador(){
    try{ localStorage.setItem(claveBorrador(), JSON.stringify({ inicio:_workout.inicio, guardado:Date.now(), fecha:_workout.fecha,
      diaRutina:_workout.diaRutina, rutina:{ id:(_workout.rutina||{}).id, mesociclo:(_workout.rutina||{}).mesociclo },
      seriesData:_workout.seriesData, historialPrev:_workout.historialPrev, consejo:_workout.consejo })); }catch(e){}
  }
  function borrarBorrador(){ try{ localStorage.removeItem(claveBorrador()); }catch(e){} }
  // ¿Quedó un entreno abierto hace menos de 2 horas? La app vuelve directo a él
  window.entrenoAbierto = function(){
    try{ var b=JSON.parse(localStorage.getItem(claveBorrador())); return !!(b && b.diaRutina && Date.now()-b.guardado < 7200000); }catch(e){ return false; }
  };
  function recuperarBorrador(){
    var b=null;
    try{ b=JSON.parse(localStorage.getItem(claveBorrador())); }catch(e){}
    if(!b) return false;
    if(!b.diaRutina || Date.now()-b.guardado > 12*3600000){ borrarBorrador(); return false; }
    // Salir de la app no detiene el entreno: hasta 2 horas fuera siguen contando
    var fuera=Date.now()-b.guardado;
    _workout.inicio=b.inicio+(fuera>7200000?fuera:0);
    _workout.fecha=b.fecha;
    _workout.diaRutina=b.diaRutina; _workout.diaNumero=b.diaRutina.numero;
    _workout.rutina=window.db.getRutinaPorId(b.rutina.id)||b.rutina;
    _workout.ejercicios=b.diaRutina.ejercicios; _workout.claves=clavesDe(_workout.ejercicios);
    _workout.seriesData=b.seriesData; _workout.historialPrev=b.historialPrev||{}; _workout.consejo=b.consejo||{};
    arrancarCron();
    return true;
  }
  function arrancarCron(){
    if(_workout.cronInterval) clearInterval(_workout.cronInterval);
    window.Crono.encendida(true);
    _workout.cronInterval=setInterval(function(){
      var el=document.getElementById("me-timer-display");
      if(el) el.textContent=reloj();
    },1000);
  }
  function fechaKey(d){ return window.db.fechaDe(d); }

  function setHeader(back, titulo, extra){
    var header = document.getElementById("app-header");
    if(back){
      header.innerHTML =
        "<div style='display:flex;align-items:center;gap:10px;padding:14px 0 10px;'>" +
          "<button id='ag-back-btn' style='background:none;border:none;color:var(--text-secondary);font-size:22px;cursor:pointer;padding:0 4px;'>←</button>" +
          "<span style='font-size:17px;font-weight:700;color:var(--text);'>" + titulo + "</span>" +
          (extra ? "<span style='margin-left:auto;'>" + extra + "</span>" : "") +
        "</div>";
      var backBtn = document.getElementById("ag-back-btn");
      if(backBtn) backBtn.addEventListener("click", back);
    } else {
      header.innerHTML =
        "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
        "<div class='ah-title'>Entrena</div>";
    }
  }

  function getDiaRutinaEfectivo(alumno, rutina, key){
    if(!rutina) return null;
    try {
      var ov = localStorage.getItem("fitapp_rutina_override_"+alumno.id+"_"+key);
      if(ov !== null){
        var idx = parseInt(ov, 10);
        if(!isNaN(idx) && rutina.dias[idx]) return rutina.dias[idx];
      }
    } catch(e){}
    return window.db.diaDeRutina(rutina, key);
  }

  // Resuelve las "tareas" de un día específico (entreno, nutrición, pasos)
  // Usado tanto para los puntos de color del calendario como para la
  // lista de actividades del día seleccionado.
  function tareasDelDia(alumno, rutina, registros, key){
    var tareas = [];
    var diaRutina = getDiaRutinaEfectivo(alumno, rutina, key);
    var hechoEntreno = registros.some(function(r){ return r.fecha === key; });

    if(diaRutina && diaRutina.tipo !== "descanso"){
      tareas.push({ tipo:"entreno", color:"#FF9500", done:hechoEntreno, diaRutina:diaRutina });
    }

    var nut = window.db.getNutricion(alumno.id, key);
    var algoComido = nut.comidos && Object.keys(nut.comidos).some(function(k){ return nut.comidos[k] === true; });
    tareas.push({ tipo:"nutricion", color:"#34C759", done:!!algoComido });

    var prog = window.db.getProgresoDiario(alumno.id, key);
    var metaPasos = window.db.metaDe(alumno.id, "pasos");
    tareas.push({ tipo:"pasos", color:"#FF2D55", done:(prog.pasos||0) >= metaPasos, pasos:prog.pasos||0, meta:metaPasos });

    return tareas;
  }

  // Al cambiar de semana: hoy si es la actual, si no el lunes de esa semana
  function diaEnSemana(){ return fechaKey(state.weekOffset===0 ? new Date() : lunesDeSemana(state.weekOffset)); }

  // ── LISTA SEMANAL ────────────────────────────────────────
  function renderLista(){
    var alumno   = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var rutina   = window.db.getRutinaPorId(alumno.rutina_id);
    var registros= window.db.getRegistros(alumno.id);
    setHeader(null);

    var lunes  = lunesDeSemana(state.weekOffset);
    var domingo= new Date(lunes); domingo.setDate(lunes.getDate()+6);
    if(!state.selectedDate) state.selectedDate = fechaKey(new Date());

    var html =
      "<div class='agenda-semana'>" +
        "<button id='ag-prev' aria-label='Semana anterior'>‹</button>" +
        "<span>" + lunes.getDate() + " " + MESES[lunes.getMonth()].substr(0,3) + " — " + domingo.getDate() + " " + MESES[domingo.getMonth()].substr(0,3) + "</span>" +
        "<button id='ag-next' aria-label='Semana siguiente'>›</button>" +
      "</div>";

    html += "<div class='dias-pills'>";
    var diasInfo = [];
    for(var i=0; i<7; i++){
      var d = new Date(lunes); d.setDate(lunes.getDate()+i);
      var key = fechaKey(d);
      var esHoy = key === fechaKey(new Date());
      var sel   = key === state.selectedDate;
      var hecho = registros.some(function(r){ return r.fecha === key; });

      diasInfo.push({ d:d, key:key });
      var tareasDia = tareasDelDia(alumno, rutina, registros, key);
      var dots = tareasDia.map(function(t){
        return "<span class='dp-dot' style='background:" + (t.done ? t.color : "var(--surface3)") + ";'></span>";
      }).join("");

      html += "<div class='dia-pill" + (sel?" selected":"") + (esHoy?" today":"") + "' data-key='" + key + "'>" +
        "<span class='dp-letra'>" + DIAS_L[i] + "</span>" +
        "<span class='dp-num'>" + d.getDate() + "</span>" +
        "<div class='dp-dots'>" + dots + "</div>" +
      "</div>";
    }
    html += "</div>";

    var completadosSemana = diasInfo.filter(function(di){ return registros.some(function(r){ return r.fecha === di.key; }); }).length;
    var rachaAct = window.db.calcularRacha ? window.db.calcularRacha(alumno.id) : 0;
    var metaSemana = diasInfo.filter(function(di){ var dr=getDiaRutinaEfectivo(alumno, rutina, di.key); return dr && dr.tipo !== "descanso"; }).length;
    var esHoySel = state.selectedDate === fechaKey(new Date());
    html += "<div style='margin:0 16px 14px;background:var(--surface);border-radius:16px;padding:14px 16px;border:1px solid var(--border);box-shadow:var(--shadow-card);'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;'>" +
        "<div style='font-size:13px;font-weight:700;color:var(--text);'>Progreso semanal</div>" +
        "<div style='display:flex;align-items:center;gap:12px;'>" +
          "<span style='font-size:11px;color:var(--text-muted);'>" + (metaSemana ? completadosSemana + " de " + metaSemana : completadosSemana) + (metaSemana === 1 ? " entreno" : " entrenos") + "</span>" +
          (rachaAct > 0 ? "<span style='font-size:11px;font-weight:700;color:var(--accent-text);'>Racha de " + rachaAct + "</span>" : "") +
        "</div>" +
      "</div>" +
      "<div style='display:flex;gap:5px;margin-bottom:8px;'>" +
        diasInfo.map(function(di, idx){
          var hecho = registros.some(function(r){ return r.fecha === di.key; });
          var esSel = di.key === state.selectedDate;
          var esHoy = di.key === fechaKey(new Date());
          return "<div style='flex:1;height:6px;border-radius:99px;background:" + (hecho?"var(--accent)":(esHoy?"rgba(90,128,0,0.18)":"var(--surface3)")) + ";'></div>";
        }).join("") +
      "</div>" +
      "<div style='display:flex;justify-content:space-between;'>" +
        diasInfo.map(function(di){ return "<span style='flex:1;font-size:9px;text-align:center;color:var(--text-muted);font-weight:600;'>" + DIAS_L[(di.d.getDay()+6)%7] + "</span>"; }).join("") +
      "</div>" +
    "</div>";

    // Actividades del día seleccionado: entreno + nutrición + pasos
    var diaRutina = getDiaRutinaEfectivo(alumno, rutina, state.selectedDate);
    var tareasSel = tareasDelDia(alumno, rutina, registros, state.selectedDate);

    tareasSel.forEach(function(t){
      if(t.tipo === "entreno"){
        var tieneOverride = (function(){
          try{ return localStorage.getItem("fitapp_rutina_override_"+alumno.id+"_"+state.selectedDate) !== null; }catch(e){ return false; }
        })();
        html += "<div class='actividad-row" + (t.done ? " completada" : "") + "' id='ag-act-rutina'>" +
          "<div class='act-icon " + (t.done ? "ok" : "pendiente") + "'>" +
            (t.done
              ? "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='#34C759' stroke-width='2.5' stroke-linecap='round'><polyline points='20 6 9 17 4 12'/></svg>"
              : "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='#FF9500' stroke-width='2' stroke-linecap='round'><path d='M6 4v16M18 4v16M6 12h12M2 7h4M18 7h4M2 17h4M18 17h4'/></svg>") +
          "</div>" +
          "<div class='act-body'>" +
            "<div class='act-nombre" + (t.done?" done":"") + "'>" + t.diaRutina.nombre + (tieneOverride ? " <span style='font-size:10px;color:var(--accent-text);background:rgba(var(--accent-rgb),0.15);padding:2px 6px;border-radius:50px;'>cambiado</span>" : "") + "</div>" +
            "<div class='act-estado'>" + (t.done ? "Completado ✓" : t.diaRutina.ejercicios.length + " ejercicios · Toca para empezar") + "</div>" +
          "</div>" +
          "<span class='act-arrow'>›</span>" +
        "</div>" +
        "<button id='ag-cambiar-rutina' style='display:flex;align-items:center;gap:8px;width:calc(100% - 32px);margin:0 16px 4px;padding:10px 16px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;color:var(--text-muted);font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;touch-action:manipulation;'>" +
          "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'><path d='M17 1l4 4-4 4'/><path d='M3 11V9a4 4 0 014-4h14'/><path d='M7 23l-4-4 4-4'/><path d='M21 13v2a4 4 0 01-4 4H3'/></svg>" +
          (tieneOverride ? "Restaurar rutina del día" : (esHoySel ? "Cambiar rutina de hoy" : "Cambiar rutina de este día")) +
        "</button>";
      } else if(t.tipo === "nutricion"){
        html += "<div class='actividad-row" + (t.done ? " completada" : "") + "' id='ag-act-nutricion'>" +
          "<div class='act-icon' style='background:rgba(52,199,89,0.12);'>" +
            (t.done
              ? "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='#34C759' stroke-width='2.5' stroke-linecap='round'><polyline points='20 6 9 17 4 12'/></svg>"
              : window.icono('plato')) +
          "</div>" +
          "<div class='act-body'>" +
            "<div class='act-nombre" + (t.done?" done":"") + "'>Plan de alimentación</div>" +
            "<div class='act-estado'>" + (t.done ? "Registrado" : "Toca para registrar tus comidas") + "</div>" +
          "</div>" +
          "<span class='act-arrow'>›</span>" +
        "</div>";
      } else if(t.tipo === "pasos"){
        html += "<div class='actividad-row" + (t.done ? " completada" : "") + "' id='ag-act-pasos'>" +
          "<div class='act-icon' style='background:rgba(255,45,85,0.12);'>" +
            (t.done
              ? "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='#FF2D55' stroke-width='2.5' stroke-linecap='round'><polyline points='20 6 9 17 4 12'/></svg>"
              : window.icono('caminar')) +
          "</div>" +
          "<div class='act-body'>" +
            "<div class='act-nombre" + (t.done?" done":"") + "'>Caminar</div>" +
            "<div class='act-estado'>" + t.pasos.toLocaleString("es") + " / " + t.meta.toLocaleString("es") + " pasos</div>" +
          "</div>" +
          "<span class='act-arrow'>›</span>" +
        "</div>";
      }
    });

    if(!rutina){
      html += "<div class='actividad-row'><div class='act-icon pendiente'>" + window.icono('pesa') + "</div>" +
        "<div class='act-body'><div class='act-nombre'>Tu rutina está en camino</div><div class='act-estado'>La verás aquí</div></div></div>";
    } else if(!diaRutina || diaRutina.tipo === "descanso"){
      html += "<div class='actividad-row'>" +
        "<div class='act-icon nutri'>" + window.icono('luna') + "</div>" +
        "<div class='act-body'><div class='act-nombre'>Día de descanso</div><div class='act-estado'>Tu cuerpo mejora mientras descansa</div></div>" +
      "</div>" +
      "<button id='ag-cambiar-rutina' class='outline-btn' style='width:calc(100% - 32px);margin:0 16px 4px;font-family:inherit;font-size:13px;'>Quiero entrenar igual</button>";
    }

    html += "<div style='height:22px'></div>" + window.Accesos.html("entrena");
    page().innerHTML = html;

    document.getElementById("ag-prev").addEventListener("click", function(){ state.weekOffset--; state.selectedDate=diaEnSemana(); renderLista(); });
    document.getElementById("ag-next").addEventListener("click", function(){ state.weekOffset++; state.selectedDate=diaEnSemana(); renderLista(); });
    document.querySelectorAll(".dia-pill").forEach(function(p){
      p.addEventListener("click", function(){ state.selectedDate=this.getAttribute("data-key"); renderLista(); });
    });
    var actRutina = document.getElementById("ag-act-rutina");
    if(actRutina && rutina) actRutina.addEventListener("click", function(){ abrirVistaPrevia(diaRutina, rutina); });
    var btnCambiar = document.getElementById("ag-cambiar-rutina");
    if(btnCambiar && rutina) btnCambiar.addEventListener("click", function(){ abrirCambiarRutina(state.selectedDate, alumno, rutina); });
    var actNutricion = document.getElementById("ag-act-nutricion");
    if(actNutricion) actNutricion.addEventListener("click", function(){ window.irAPagina("nutricion"); });
    var actPasos = document.getElementById("ag-act-pasos");
    if(actPasos) actPasos.addEventListener("click", function(){ abrirEditarPasos(state.selectedDate); });
  }

  // ── EDITAR PASOS DEL DÍA ──────────────────────────────────
  function abrirEditarPasos(fecha){
    var alumno = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var prog = window.db.getProgresoDiario(alumno.id, fecha);
    var modal = document.createElement("div");
    modal.className = "modal-celebracion";
    modal.innerHTML =
      "<div class='mc-card' style='text-align:center;'>" +
        
        "<h2 style='margin-bottom:4px;'>Caminar</h2>" +
        "<div style='font-size:12px;color:var(--text-muted);margin-bottom:18px;'>Meta: " + window.db.metaDe(alumno.id, "pasos").toLocaleString("es") + " pasos</div>" +
        "<input id='input-pasos-dia' type='number' min='0' max='100000' inputmode='numeric' aria-label='Pasos del día' placeholder='0' value='" + (prog.pasos||"") + "' " +
          "style='width:100%;height:54px;background:var(--surface2);border:1px solid var(--border);border-radius:14px;text-align:center;color:var(--text);font-size:24px;font-weight:800;font-family:\"Space Mono\",monospace;margin-bottom:18px;'>" +
        "<button class='pill-btn' id='btn-guardar-pasos'>Guardar</button>" +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
    document.getElementById("btn-guardar-pasos").addEventListener("click", function(){
      var val = parseInt(document.getElementById("input-pasos-dia").value, 10) || 0;
      if(val < 0 || val > 100000){ window.mostrarToast("Revisa el número de pasos"); return; }
      window.db.patchProgresoDiario(alumno.id, fecha, { pasos: val });
      // Sincronizar también en localStorage para widget de Inicio y cardio.js offline
      try {
        var d2 = new Date(fecha+"T12:00"); var pad2 = function(n){ return n<10?"0"+n:""+n; };
        var k2 = d2.getFullYear()+""+pad2(d2.getMonth()+1)+""+pad2(d2.getDate());
        localStorage.setItem("fitapp_pasos_"+alumno.id+"_"+k2, JSON.stringify({pasos:val,fuente:"agenda"}));
      } catch(e){}
      modal.remove();
      window.mostrarToast("✓ " + val.toLocaleString("es") + " pasos guardados");
      renderLista();
    });
  }

  // Agrupa ejercicios consecutivos que comparten el mismo ej.superserie
  // en bloques { superserie, rondas, items:[...] } para renderizar el
  // encabezado "SUPERSERIE ×N RONDAS" igual que en la app del coach.
  function agruparPorSuperserie(ejercicios){
    var grupos = [];
    ejercicios.forEach(function(ej){
      var ultimo = grupos[grupos.length-1];
      if(ej.superserie && ultimo && ultimo.superserie === ej.superserie){
        ultimo.items.push(ej);
      } else {
        grupos.push({ superserie: ej.superserie||null, rondas: ej.superserie_rondas||3, items:[ej] });
      }
    });
    return grupos;
  }

  // Texto de progresión: compara con la sesión anterior del mismo día
  function notaProgresion(diaRutina, registros){
    var prevReg = registros.slice().reverse().find(function(r){
      return r.dia_numero === diaRutina.numero || r.sesion_nombre === diaRutina.nombre;
    });
    if(!prevReg) return "Primera vez. Anota lo que hagas y la próxima te decimos cuánto subir.";
    var fechaPrev = new Date(prevReg.fecha+"T12:00");
    var dias = Math.round((new Date() - fechaPrev) / 86400000);
    var cuando = dias <= 0 ? "hoy" : dias === 1 ? "ayer" : "hace " + dias + " días";
    return "Última vez (" + cuando + "): mantén la misma carga y busca 1-2 repeticiones más, o sube ligeramente el peso si te sentiste cómodo.";
  }

  // ── CAMBIAR RUTINA DEL DÍA ───────────────────────────────
  function abrirCambiarRutina(fecha, alumno, rutina){
    var ovKey = "fitapp_rutina_override_"+alumno.id+"_"+fecha;
    var tieneOverride = false;
    try { tieneOverride = localStorage.getItem(ovKey) !== null; } catch(e){}

    var modal = document.createElement("div");
    modal.className = "modal-bottom";

    var itemsHTML = "";
    rutina.dias.forEach(function(dia, idx){
      if(dia.tipo === "descanso") return;
      itemsHTML +=
        "<button class='ag-dia-opt' data-idx='"+idx+"' style='display:flex;align-items:center;gap:14px;width:100%;padding:14px 20px;background:none;border:none;border-bottom:1px solid var(--border);cursor:pointer;touch-action:manipulation;text-align:left;font-family:inherit;'>" +
          "<div style='width:40px;height:40px;border-radius:12px;background:rgba(var(--accent-rgb),0.12);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;'>" + window.icono('pesa') + "</div>" +
          "<div style='flex:1;'>" +
            "<div style='font-size:15px;font-weight:700;color:var(--text);'>" + dia.nombre + "</div>" +
            "<div style='font-size:12px;color:var(--text-muted);margin-top:2px;'>" + dia.ejercicios.length + " ejercicios" + (dia.dia_semana ? " · " + dia.dia_semana : "") + "</div>" +
          "</div>" +
          "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='var(--text-muted)' stroke-width='2'><path d='M9 18l6-6-6-6'/></svg>" +
        "</button>";
    });

    if(tieneOverride){
      itemsHTML +=
        "<button id='ag-restaurar-rutina' style='display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:14px 20px;background:none;border:none;color:#FF453A;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;touch-action:manipulation;'>" +
          "Restaurar rutina original del día" +
        "</button>";
    }

    modal.innerHTML =
      "<div class='modal-bottom-sheet'>" +
        "<div class='modal-handle'></div>" +
        "<div class='modal-title'>Elige el entrenamiento<button class='modal-close-btn' id='ag-cambiar-close'>×</button></div>" +
        "<div style='padding-bottom:env(safe-area-inset-bottom,0px);'>" + itemsHTML + "</div>" +
      "</div>";

    document.body.appendChild(modal);
    modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
    document.getElementById("ag-cambiar-close").addEventListener("click", function(){ modal.remove(); });

    modal.querySelectorAll(".ag-dia-opt").forEach(function(btn){
      btn.addEventListener("click", function(){
        var idx = parseInt(this.getAttribute("data-idx"), 10);
        try { localStorage.setItem(ovKey, idx); } catch(e){}
        modal.remove();
        window.mostrarToast && window.mostrarToast("✓ Rutina cambiada a: " + rutina.dias[idx].nombre);
        renderLista();
      });
    });

    var restaurar = document.getElementById("ag-restaurar-rutina");
    if(restaurar) restaurar.addEventListener("click", function(){
      try { localStorage.removeItem(ovKey); } catch(e){}
      modal.remove();
      window.mostrarToast && window.mostrarToast("Rutina restaurada al día original");
      renderLista();
    });
  }

  // ── VISTA PREVIA SESIÓN ──────────────────────────────────
  function abrirVistaPrevia(diaRutina, rutina){
    if(diaRutina.tipo === "descanso") return;

    setHeader(function(){ renderLista(); }, diaRutina.nombre);

    var html =
      "<div style='padding:22px 20px 16px'><h1 style='font-size:32px;line-height:1.08;font-weight:700;letter-spacing:-.8px;margin:0 0 6px;text-wrap:balance'>" + diaRutina.nombre + "</h1>" +
      "<p style='font-size:16px;color:var(--text-secondary);margin:0'>" + (diaRutina.minutos || diaRutina.ejercicios.length*8) + " min · " + diaRutina.ejercicios.length + " ejercicios</p></div>";

    // Notas de progresión
    var alumnoVP = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var registrosVP = window.db.getRegistros(alumnoVP.id);
    var notaVP = notaProgresion(diaRutina, registrosVP);
    html += "<div style='margin:0 16px 14px;padding:14px 16px;border-radius:18px;background:var(--accent-dim);font-size:15px;line-height:1.45'>" + notaVP + "</div>";

    // Botón INICIAR
    html += "<div style='padding:0 16px 22px'><button id='btn-iniciar-entreno' class='bt'>Empezar</button></div>";

    // Lista ejercicios con técnica, animación expandible
    html += "<div style='padding:0 16px 32px;'>";
    var contador = 0;
    agruparPorSuperserie(diaRutina.ejercicios).forEach(function(grupo){
      if(grupo.superserie){
        html += "<div style='font-size:11px;font-weight:800;color:#0A84FF;letter-spacing:.5px;text-transform:uppercase;background:rgba(10,132,255,0.1);border-radius:8px;padding:6px 10px;margin:10px 0 4px;'>SUPERSERIE ×" + grupo.rondas + " RONDAS</div>";
      }
      grupo.items.forEach(function(ej){
        contador++;
        var svgAnim = (window.getEjercicioSVG ? window.getEjercicioSVG(ej.nombre) : "");
        var propio = !!(window.Tecnica.de(ej.nombre) || (ej.foto && ej.nota_tecnica)); // trae su video y su explicación
        var tecnica = (!propio && window.getEjercicioTecnica ? window.getEjercicioTecnica(ej.nombre) : null);
        var cardId = "prev-ej-" + contador;
        html +=
          "<div style='border-radius:20px;margin-bottom:10px;overflow:hidden;background:var(--surface);'>" +
          // Cabecera siempre visible
          "<div id='head-" + cardId + "' style='display:flex;align-items:center;gap:12px;padding:14px 16px;cursor:pointer;'>" +
            "<div style='width:50px;height:50px;border-radius:12px;background:var(--surface2);flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;'>" +
              (videoDe(ej).foto ? "<img src='" + videoDe(ej).foto + "' alt='' style='width:100%;height:100%;object-fit:cover;'>" : svgAnim || window.icono("pesa")) +
            "</div>" +
            "<div style='flex:1;min-width:0;'>" +
              "<div style='font-size:15px;font-weight:700;color:var(--text);'>" + ej.nombre + "</div>" +
              "<div style='font-size:12px;color:var(--text-muted);margin-top:2px;'>" + ej.series + " × " + ej.repeticiones + " · " + (ej.descanso_seg||90) + "\" descanso</div>" +
              (tecnica ? "<div style='font-size:11px;color:var(--accent-text);font-weight:600;margin-top:2px;'>" + tecnica.musculos + "</div>" : "") +
            "</div>" +
            "<div style='color:var(--text-muted);font-size:16px;flex-shrink:0;'>›</div>" +
          "</div>" +
          // Cuerpo expandible (oculto por defecto)
          "<div id='body-" + cardId + "' style='display:none;padding:0 16px 16px;'>" +
            // Animación grande — canvas 60fps
            (propio ? renderBotonVideo(ej) : window.getEjercicioAnimHTML ? (function(){
              var uid3 = "body-anim-" + cardId;
              return "<div style='width:100%;height:200px;border-radius:14px;background:linear-gradient(135deg,rgba(var(--accent-rgb),0.06),var(--surface2));margin-bottom:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;'>" +
                window.getEjercicioAnimHTML(ej.nombre, uid3) +
              "</div>";
            })() : "") +
            // Técnica
            (tecnica ? (
              "<div style='font-size:11px;font-weight:700;color:var(--accent-text);text-transform:uppercase;letter-spacing:.6px;margin-bottom:8px;'>Cómo hacerlo</div>" +
              tecnica.pasos.map(function(paso, pi){
                return "<div style='display:flex;align-items:flex-start;gap:10px;margin-bottom:8px;'>" +
                  "<div style='width:22px;height:22px;border-radius:50%;background:var(--accent);color:#1C1C1E;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;'>" + (pi+1) + "</div>" +
                  "<div style='font-size:13px;color:var(--text);line-height:1.5;'>" + paso + "</div>" +
                "</div>";
              }).join("")
            ) : "") +
            notaDe(ej) + window.Tecnica.html(ej.nombre) +
          "</div>" +
          "</div>";
      });
    });
    html += "</div>";

    page().innerHTML = html;
    if(window.startAllAnimaciones) setTimeout(window.startAllAnimaciones, 40);

    // Toggle tarjetas técnica
    diaRutina.ejercicios.forEach(function(ej, i){
      var headEl = document.getElementById("head-prev-ej-" + (i+1));
      var bodyEl = document.getElementById("body-prev-ej-" + (i+1));
      if(headEl && bodyEl){
        headEl.addEventListener("click", function(){
          var open = bodyEl.style.display === "block";
          bodyEl.style.display = open ? "none" : "block";
          var chev = headEl.lastElementChild;
          if(chev) chev.textContent = open ? "›" : "⌄";
          // Iniciar animación al abrir
          window.Demo.jugar(bodyEl);
          if(!open && window.startAllAnimaciones){
            setTimeout(window.startAllAnimaciones, 30);
          }
        });
      }
    });

    if(window.db.miDiaCambiado(rutina.id, diaRutina.numero)){
      page().insertAdjacentHTML("beforeend", "<div class='gl'><div class='gl-c'><button class='gl-f sin' id='vp-orig' style='justify-content:center;color:var(--accent-text)'>Volver a la rutina original</button></div></div>");
      document.getElementById("vp-orig").onclick = function(){ window.db.guardarMiDia(rutina.id, diaRutina.numero, null); renderLista(); window.mostrarToast("Volvió la rutina original"); };
    }
    document.getElementById("btn-iniciar-entreno").addEventListener("click", function(){
      iniciarEntrenamiento(diaRutina, rutina);
    });
  }

  // ── MODO ENTRENO ─────────────────────────────────────────
  function iniciarEntrenamiento(diaRutina, rutina){
    diaRutina = JSON.parse(JSON.stringify(diaRutina)); // lo que cambie hoy no toca la rutina hasta que lo guarde
    _workout.ejercicios   = diaRutina.ejercicios;
    _workout.claves       = clavesDe(diaRutina.ejercicios);
    _workout.seriesData   = {};
    _workout.historialPrev = {};
    _workout.consejo      = {};
    _workout.inicio       = Date.now();
    _workout.fecha        = window.db.fechaHoy();
    _workout.diaNumero    = diaRutina.numero;
    _workout.diaRutina    = diaRutina;
    _workout.rutina       = rutina;

    // Cargar historial anterior para pre-rellenar pesos/reps
    var alumno = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var registros = window.db.getRegistros(alumno.id);
    // Buscar la última sesión del mismo día de rutina
    var prevReg = registros.slice().reverse().find(function(r){
      return r.dia_numero === diaRutina.numero ||
             r.sesion_nombre === diaRutina.nombre;
    });
    var prevEjData = {};
    if(prevReg){
      if(prevReg.series_data){
        prevEjData = Object.assign({}, prevReg.series_data);
      } else if(Array.isArray(prevReg.ejercicios)){
        var ks = clavesDe(prevReg.ejercicios);
        prevReg.ejercicios.forEach(function(ej, i){ if(ej.series && ej.series.length) prevEjData[ks[i]] = ej.series; });
      }
    }

    diaRutina.ejercicios.forEach(function(ej, i){
      var key = _workout.claves[i];
      var prev = Array.isArray(prevEjData[key]) ? prevEjData[key].filter(function(s){ return s.done !== false; }) : [];
      _workout.seriesData[key] = [];
      // Mismo ejercicio en otro día (o de un plan anterior): también sirve de referencia
      if(!prev.length) registros.slice().reverse().some(function(r){
        var s = r.series_data && r.series_data[key];
        prev = Array.isArray(s) ? s.filter(function(x){ return x.done !== false; }) : [];
        return prev.length;
      });
      _workout.historialPrev[key] = prev;
      var sug = window.FITAPP_GEN ? window.FITAPP_GEN.siguiente(ej, prev) : null;
      _workout.consejo[key] = sug ? sug.texto : ej.con_peso ? "Empieza liviano: que te sobren 2 o 3 repeticiones." : "";
      for(var s=0; s<(ej.series||3); s++){
        var prevSerie = prev[s] || {};
        _workout.seriesData[key].push({
          reps: sug ? sug.reps : prevSerie.reps || parseInt(ej.repeticiones) || 0,
          kg:   sug ? sug.kg : +prevSerie.kg || +ej.peso_sugerido || 0,
          done: false
        });
      }
    });

    arrancarCron();
    guardarBorrador();
    renderModoEntreno(diaRutina, rutina);
  }

  // ── PANTALLA DEL ENTRENO ─────────────────────────────────
  var PLAY = "<i><svg viewBox='0 0 24 24' aria-hidden='true'><path d='M7 4.500v15a1 1 0 0 0 1.500.9l12-7.500a1 1 0 0 0 0-1.800l-12-7.500A1 1 0 0 0 7 4.500z'/></svg></i>";
  var CK = "<span><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3.200' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M5 12.500l4.500 4.500L19 7.500'/></svg></span>";
  function E(s){ return window.IOS.esc(s); }
  function coma(x){ return String(x).replace(".", ","); }
  // La nota se muestra si la escribió un entrenador; la automática ya está en los pasos
  function notaDe(ej){ var g = window.FITAPP_GEN.porNombre(ej.nombre); return ej.nota_tecnica && !(window.Tecnica.de(ej.nombre) && g && g.nota === ej.nota_tecnica) ? "<p class='en-n'>" + window.IOS.esc(ej.nota_tecnica) + "</p>" : ""; }
  function videoDe(ej){
    var x = window.Demo && window.Demo.de(ej.nombre); if(x) return x; if(window.Tecnica.de(ej.nombre)) return { url:"", foto:"" };
    var b = (!ej.video_url || !ej.foto) && window.db.getEjercicios().filter(function(e){ return e.nombre === ej.nombre; })[0] || {};
    return { url:ej.video_url || b.video_url || "", foto:ej.foto || ej.foto_url || b.foto || b.foto_url || "" };
  }
  function sinPeso(ej){ return ej.con_peso === false; }
  function totales(){ var t = 0, h = 0; _workout.claves.forEach(function(k){ (_workout.seriesData[k]||[]).forEach(function(s){ t++; if(s.done) h++; }); }); return [h, t]; }
  function pintarAvance(){
    var x = totales(), a = document.getElementById("en-aro"), n = document.getElementById("progreso-entreno"), c = document.getElementById("en-cuenta");
    if(a) a.style.strokeDashoffset = 113.1*(1 - (x[1] ? x[0]/x[1] : 0));
    if(n) n.textContent = _workout.claves.filter(completo).length + "/" + _workout.claves.length;
    if(c) c.textContent = x[0] + " de " + x[1] + " series";
  }

  function filaSerie(ej, i, s, n){
    var p = (_workout.historialPrev[_workout.claves[i]]||[])[n], solo = sinPeso(ej), pv = p ? (solo || !+p.kg ? p.reps + (esTiempo(ej) ? " s" : " rep") : coma(kgAVista(p.kg)) + " × " + p.reps) : "Nueva";
    return "<div id='serie-row-" + i + "-" + n + "' class='me-serie-row en-g" + (solo ? " sin" : "") + (s.done ? " hecha" : "") + "'>" +
      "<button id='serie-num-" + i + "-" + n + "' class='me-serie-num' style='border:0;height:44px' aria-label='Opciones de la serie " + (n+1) + "' onclick='window._opSerie(" + i + "," + n + ")'>" + (n+1) + "</button><span class='en-p'>" + pv + "</span>" +
      (solo ? "" : "<button class='en-v' id='kg-" + i + "-" + n + "' aria-label='Peso, serie " + (n+1) + "' onclick='window._elegirVal(" + i + "," + n + ")'>" + coma(kgAVista(s.kg||0)) + "</button>") +
      "<button class='en-v' id='reps-" + i + "-" + n + "' aria-label='" + (esTiempo(ej) ? "Segundos" : "Repeticiones") + ", serie " + (n+1) + "' onclick='window._elegirVal(" + i + "," + n + ")'>" + (s.reps||0) + "</button>" +
      "<button id='btn-marcar-" + i + "-" + n + "' class='me-check-btn" + (s.done ? " done" : "") + "' aria-label='Marcar serie " + (n+1) + "' aria-pressed='" + !!s.done + "' onclick='window._marcarSerie(" + i + "," + n + "," + (ej.descanso_seg||90) + ")'>" + CK + "</button></div>";
  }

  function renderModoEntreno(diaRutina, rutina, abierto){
    _workout.diaRutina = diaRutina; _workout.rutina = rutina;
    setHeader(function(){ if(confirm("¿Salir sin guardar? Se perderá lo que marcaste en este entreno.")){ pararCron(); borrarBorrador(); var b = ((rutina||{}).dias||[]).find(function(d){ return d.numero === diaRutina.numero; }) || diaRutina; _workout.diaRutina = null; abrirVistaPrevia(b, rutina); } }, diaRutina.nombre);
    if(abierto == null) abierto = Math.max(0, _workout.claves.findIndex(function(k){ return !completo(k); }));
    var u = unidad() === "lbs" ? "lb" : "kg";

    var html = "<div class='en-s'><div><div id='me-timer-display' role='timer'>" + reloj() + "</div><small id='en-cuenta'></small></div>" +
      "<button class='en-u' id='en-reloj' aria-label='Abrir cronómetro'><svg width='19' height='19' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' style='display:block;margin:auto'><circle cx='12' cy='13.500' r='7.500'/><path d='M12 13.500V9.500M9.500 2.500h5'/></svg></button>" +
      "<button class='en-u' id='en-unidad' aria-label='Cambiar unidad de peso'>" + u + "</button>" +
      "<div class='en-a'><svg viewBox='0 0 46 46'><circle cx='23' cy='23' r='18'/><circle class='a' id='en-aro' cx='23' cy='23' r='18' stroke-dasharray='113.1' stroke-dashoffset='113.1'/></svg><span id='progreso-entreno'></span></div></div>";

    var cab = {}, ix = 0;
    agruparPorSuperserie(diaRutina.ejercicios).forEach(function(g){ if(g.superserie) cab[ix] = "Superserie, " + g.rondas + " rondas"; ix += g.items.length; });

    diaRutina.ejercicios.forEach(function(ej, i){
      var k = _workout.claves[i], ss = _workout.seriesData[k] || [], v = videoDe(ej), ok = completo(k), nom = window.traducirEjercicio ? window.traducirEjercicio(ej.nombre) : ej.nombre, si = i === abierto;
      if(cab[i]) html += "<div class='gl-t' style='margin:14px 16px 0'>" + cab[i] + "</div>";
      html += "<div id='ej-card-" + i + "' class='me-ej-card" + (ok ? " completado" : "") + "'><div class='me-ej-head'>" +
        (v.foto ? "<button class='me-ej-thumb' aria-label='Ver video de " + E(nom) + "' onclick='window._verVideo(" + i + ")'><img alt='' src='" + E(v.foto) + "' style='width:100%;height:100%;object-fit:cover'>" + PLAY + "</button>" : renderFotoEjercicio(ej, "me-ej-thumb")) +
        "<button class='tx' id='chev-ej-" + i + "' aria-expanded='" + si + "' onclick='window._toggleEjCard(" + i + ")'>" + E(nom) + "<small id='ok-ej-" + i + "'>" + resumen(ej, k) + "</small></button>" +
        "<button class='mas' aria-label='Opciones de " + E(nom) + "' onclick='window._opEjercicio(" + i + ")'><svg width='22' height='22' viewBox='0 0 24 24' fill='currentColor'><circle cx='5' cy='12' r='2'/><circle cx='12' cy='12' r='2'/><circle cx='19' cy='12' r='2'/></svg></button></div>" +
        "<div id='series-card-" + i + "' class='me-ej-body-expand' style='display:" + (si ? "block" : "none") + "'>" +
        (window.Demo.de(ej.nombre) ? window.Demo.html(v, nom) : "") + notaDe(ej) + (window.Tecnica.de(ej.nombre) ? "<details class='tc-d'><summary>Cómo se hace</summary>" + window.Tecnica.html(ej.nombre) + "</details>" : "") +
        ((_workout.consejo||{})[k] ? "<div class='en-c'>" + E(_workout.consejo[k]) + "</div>" : "") +
        (esTiempo(ej) ? "<button class='me-crono' onclick='window._cronoSerie(" + i + ")'>Empezar cronómetro</button>" : "") +
        "<div class='en-g t" + (sinPeso(ej) ? " sin" : "") + "'><span>Serie</span><span>Anterior</span>" + (sinPeso(ej) ? "" : "<span>" + u + "</span>") + "<span>" + (esTiempo(ej) ? "Seg" : "Reps") + "</span><span></span></div>" +
        ss.map(function(s, n){ return filaSerie(ej, i, s, n); }).join("") +
        "<button class='en-m' onclick='window._masSerie(" + i + ")'>Agregar serie</button></div></div>";
    });
    html += "<div class='en-f'><button class='bt g' id='en-mas'>Agregar ejercicio</button><button class='bt o' onclick='window._finalizarEntreno()'>Terminar entreno</button></div>";
    page().innerHTML = html; pintarAvance(); window.Demo.jugar(page());
    if(window.startAllAnimaciones) setTimeout(window.startAllAnimaciones, 40);
    document.getElementById("en-unidad").onclick = function(){ localStorage.setItem("fitapp_unit", unidad() === "lbs" ? "kg" : "lbs"); renderModoEntreno(diaRutina, rutina, abiertoAhora()); };
    document.getElementById("en-mas").onclick = function(){ elegirEjercicio("Agregar ejercicio", null, function(e){ agregar(e); }); };
    document.getElementById("en-reloj").onclick = relojLibre;
  }
  function abiertoAhora(){ return _workout.claves.findIndex(function(k,i){ var e = document.getElementById("series-card-" + i); return e && e.style.display === "block"; }); }
  function resumen(ej, k){ var ss = _workout.seriesData[k]||[], h = hechas(k); return h && h === ss.length ? "Listo" : (h ? h + " de " + ss.length : ss.length) + " series · " + E(ej.repeticiones); }

  // Cronómetro suelto: descanso a gusto, sin tener que marcar una serie
  function relojLibre(){
    window.Crono.audio(); var l = []; for(var i=5;i<=600;i+=5) l.push(i);
    window.IOS.rueda("Cronómetro", [{ u:"segundos", l:l, v:90 }], false, function(v){ window.Crono.audio(); mostrarDescanso(v[0], Math.max(0, abiertoAhora())); });
  }
  window._verVideo = function(i){ var ej = _workout.ejercicios[i], v = videoDe(ej); if(v.url) window.abrirModalVideo(v.url, ej.nombre.replace(/'/g,"")); };

  // ── CAMBIAR EL ENTRENO SOBRE LA MARCHA ───────────────────
  // Cambia la lista y vuelve a unir cada ejercicio con sus series, aunque haya nombres repetidos
  function reordenar(fn, abrir){
    var w = _workout, l = w.ejercicios.map(function(e, i){ var k = w.claves[i]; return { e:e, s:w.seriesData[k], h:w.historialPrev[k], c:(w.consejo||{})[k] }; });
    fn(l); w.ejercicios = l.map(function(x){ x.e.series = x.s.length; return x.e; }); w.diaRutina.ejercicios = w.ejercicios; w.diaRutina.cambiado = true;
    w.claves = clavesDe(w.ejercicios); w.seriesData = {}; w.historialPrev = {}; w.consejo = {};
    l.forEach(function(x, i){ var k = w.claves[i]; w.seriesData[k] = x.s; w.historialPrev[k] = x.h || []; w.consejo[k] = x.c || ""; });
    guardarBorrador(); renderModoEntreno(w.diaRutina, w.rutina, abrir);
  }
  function anteriores(k){
    var r = [], l = window.db.getRegistros(window.ALUMNO_ID);
    for(var i=l.length-1; i>=0 && !r.length; i--){ var s = (l[i].series_data||{})[k]; if(Array.isArray(s)) r = s.filter(function(x){ return x.done !== false; }); }
    return r;
  }
  function preparar(ej){
    var h = anteriores(ej.id||ej.nombre), g = window.FITAPP_GEN.siguiente(ej, h), s = [];
    for(var n=0; n<(ej.series||3); n++) s.push({ reps:g ? g.reps : (h[n]||{}).reps || parseInt(ej.repeticiones,10) || 10, kg:g ? g.kg : +(h[n]||{}).kg || 0, done:false });
    return { e:ej, s:s, h:h, c:g ? g.texto : ej.con_peso ? "Empieza liviano: que te sobren 2 o 3 repeticiones." : "" };
  }
  function agregar(e){ var ej = window.FITAPP_GEN.item(e, window.Gimnasios.perfil()), n = _workout.ejercicios.length; reordenar(function(l){ l.push(preparar(ej)); }, n); setTimeout(function(){ var c = document.getElementById("ej-card-" + n); if(c) c.scrollIntoView({ block:"center", behavior:"smooth" }); }, 60); window.mostrarToast(ej.nombre + " agregado"); }
  window._masSerie = function(i){
    var k = _workout.claves[i], ss = _workout.seriesData[k], u = ss[ss.length-1] || { reps:10, kg:0 }; if(ss.length >= 12) return;
    reordenar(function(l){ l[i].s.push({ reps:u.reps, kg:u.kg, done:false }); }, i);
  };
  window._opSerie = function(i, n){
    var ss = _workout.seriesData[_workout.claves[i]];
    window.IOS.acciones("Serie " + (n+1), [["Cambiar peso y repeticiones", function(){ window._elegirVal(i, n); }]].concat(ss.length > 1 ? [["Quitar esta serie", function(){ reordenar(function(l){ l[i].s.splice(n,1); }, i); }, 1]] : []));
  };
  window._opEjercicio = function(i){
    var ej = _workout.ejercicios[i], a = [], gym = window.db.getGymInfo()||{};
    if(videoDe(ej).url) a.push(["Ver cómo se hace", function(){ window._verVideo(i); }]);
    if(!hechas(_workout.claves[i])) a.push(["Cambiar por otro", function(){ elegirEjercicio("Cambiar ejercicio", ej.nombre, function(e){ var x = window.FITAPP_GEN.item(e, window.Gimnasios.perfil()); x.series = ej.series; reordenar(function(l){ l[i] = preparar(x); }, i); }); }]);
    a.push(["Preguntar sobre este ejercicio", function(){ window.Ayuda.abrir(ej.nombre); }]);
    if(i > 0) a.push(["Hacerlo antes", function(){ reordenar(function(l){ l.splice(i-1, 0, l.splice(i,1)[0]); }, i-1); }]);
    if(gym.whatsapp) a.push(["Enviar mi técnica al coach", function(){ window._grabarTecnica(ej.id||ej.nombre, ej.nombre); }]);
    if(_workout.ejercicios.length > 1) a.push(["Quitar de hoy", function(){ reordenar(function(l){ l.splice(i,1); }); }, 1]);
    window.IOS.acciones(ej.nombre, a);
  };
  function elegirEjercicio(titulo, porCual, listo){
    var G = window.FITAPP_GEN, ya = {}; _workout.ejercicios.forEach(function(e){ ya[e.nombre] = 1; });
    var todos = G.disponibles(window.Gimnasios.perfil()).filter(function(e){ return !ya[e.nombre]; }), par = porCual ? G.parecidos(porCual, todos) : [], grupos = [], sel = par.length ? "Parecidos" : "Todos";
    todos.forEach(function(e){ if(grupos.indexOf(e.grupo) < 0) grupos.push(e.grupo); });
    var h = window.IOS.hoja("<input class='bs' type='search' aria-label='Buscar ejercicio' placeholder='Buscar'><div class='ch'>" + (par.length ? ["Parecidos"] : []).concat("Todos", grupos).map(function(g){ return "<button data-g='" + g + "'>" + g + "</button>"; }).join("") + "</div><div id='el-l'></div>", { titulo:titulo, alta:true, izq:"Cancelar" }), q = h.cuerpo.querySelector(".bs"), vis = [];
    function limpio(t){ return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    function pinta(){
      var t = limpio(q.value.trim()); vis = (t ? todos.filter(function(e){ return limpio(e.nombre + " " + e.grupo).indexOf(t) >= 0; }) : sel === "Parecidos" ? par : todos.filter(function(e){ return sel === "Todos" || e.grupo === sel; }));
      h.cuerpo.querySelectorAll("[data-g]").forEach(function(b){ b.classList.toggle("si", !t && b.dataset.g === sel); });
      h.cuerpo.querySelector("#el-l").innerHTML = vis.length ? "<section class='gl'><div class='gl-c'>" + vis.map(function(e,i){ return "<button class='gl-f sin' data-e='" + i + "'>" + (e.foto ? "<img class='ej-m' alt='' loading='lazy' src='" + e.foto + "'>" : "<span class='ej-m'></span>") + "<span class='gl-x'>" + e.nombre + "<small>" + e.grupo + "</small></span></button>"; }).join("") + "</div></section>" : "<p class='sub'>No hay ejercicios con ese nombre.</p>";
    }
    q.oninput = pinta; pinta();
    h.cuerpo.addEventListener("click", function(e){ var g = e.target.closest("[data-g]"), x = e.target.closest("[data-e]"); if(g){ sel = g.dataset.g; q.value = ""; pinta(); } if(x){ var y = vis[+x.dataset.e]; h.cerrar(); listo(y); } });
  }

  // ── PESO Y REPETICIONES ──────────────────────────────────
  window._toggleEjCard = function(ejIdx){
    var card = document.getElementById("series-card-" + ejIdx), b = document.getElementById("chev-ej-" + ejIdx);
    if(!card) return;
    var open = card.style.display === "block";
    card.style.display = open ? "none" : "block";
    if(b) b.setAttribute("aria-expanded", !open);
    window.Demo.jugar(page());
  };

  function unidad(){ return localStorage.getItem("fitapp_unit") || "kg"; }
  function kgAVista(kg){ return unidad() === "lbs" ? Math.round(kg * 2.20462 * 2) / 2 : parseFloat(kg); }
  function vistaAKg(v){ return unidad() === "lbs" ? Math.round(v / 2.20462 * 100) / 100 : parseFloat(v); }

  function ponerVal(ejIdx, sIdx, campo, valor){
    var serie = (_workout.seriesData[_workout.claves[ejIdx]]||[])[sIdx];
    if(!serie) return;
    valor = Math.max(0, Math.min(campo === "reps" ? 600 : 1000, valor));
    if(campo === "reps") serie.reps = valor = Math.round(valor);
    else { valor = parseFloat(valor.toFixed(2)); serie.kg = vistaAKg(valor); }
    var el = document.getElementById(campo + "-" + ejIdx + "-" + sIdx);
    if(el) el.textContent = coma(valor);
    guardarBorrador();
  }
  window._elegirVal = function(i, n){
    var ej = _workout.ejercicios[i], ss = _workout.seriesData[_workout.claves[i]], s = ss[n], t = esTiempo(ej), lb = unidad() === "lbs", kg = [], rp = [], x, v = kgAVista(s.kg||0);
    if(!s) return;
    for(x=0; x<(lb ? 50 : 20); x+=(lb ? 2.5 : 1)) kg.push(x);
    for(; x<=(lb ? 700 : 320); x+=(lb ? 5 : 2.5)) kg.push(x);
    for(x=(t ? 5 : 1); x<=(t ? 600 : 100); x+=(t ? 5 : 1)) rp.push(x);
    [[kg,v],[rp,s.reps||0]].forEach(function(p){ if(p[0].indexOf(p[1]) < 0){ p[0].push(p[1]); p[0].sort(function(a,b){ return a-b; }); } });
    var c = [{ u:t ? "segundos" : "repeticiones", l:rp, v:s.reps||0 }]; if(!sinPeso(ej)) c.unshift({ u:lb ? "libras" : "kilos", l:kg, v:v });
    window.IOS.rueda("Serie " + (n+1), c, ss.some(function(y, j){ return j !== n && !y.done; }), function(r, todas){
      ss.forEach(function(y, j){ if(j !== n && !(todas && !y.done)) return; if(!sinPeso(ej)) ponerVal(i, j, "kg", r[0]); ponerVal(i, j, "reps", r[r.length-1]); });
    });
  };

  window._marcarSerie = function(ejIdx, sIdx, descansoSeg){
    var clave = _workout.claves[ejIdx];
    var serie = (_workout.seriesData[clave]||[])[sIdx];
    if(!serie) return;
    serie.done = !serie.done;
    window.Crono.audio();
    // El peso recién usado pasa a las series que aún están en cero
    if(serie.done && serie.kg) _workout.seriesData[clave].forEach(function(s, i){
      if(i > sIdx && !s.done && !s.kg) ponerVal(ejIdx, i, "kg", kgAVista(serie.kg));
    });
    guardarBorrador();

    var btn = document.getElementById("btn-marcar-" + ejIdx + "-" + sIdx);
    var num = document.getElementById("serie-num-" + ejIdx + "-" + sIdx);
    if(btn){ btn.classList.toggle("done", serie.done); btn.setAttribute("aria-pressed", serie.done); }
    if(num) num.parentNode.classList.toggle("hecha", serie.done);
    if(navigator.vibrate) navigator.vibrate(30);

    var ok = completo(clave);
    var card = document.getElementById("ej-card-" + ejIdx), marca = document.getElementById("ok-ej-" + ejIdx);
    if(card) card.classList.toggle("completado", ok);
    if(marca) marca.innerHTML = resumen(_workout.ejercicios[ejIdx], clave);

    var listos = _workout.claves.filter(completo).length;
    pintarAvance();

    // Tras la última serie de todas ya no hay nada que descansar
    if(serie.done && listos < _workout.claves.length) mostrarDescanso(descansoSeg||90, ejIdx);
    // Ejercicio completo: se cierra y se abre el siguiente
    if(serie.done && ok) pasarAlSiguiente(ejIdx);
  };
  function pasarAlSiguiente(ejIdx){
    var n = _workout.claves.findIndex(function(c, i){ return i > ejIdx && !completo(c); });
    if(n < 0) n = _workout.claves.findIndex(function(c){ return !completo(c); });
    if(n < 0) return;
    var a = document.getElementById("series-card-" + ejIdx), b = document.getElementById("series-card-" + n);
    if(a && a.style.display === "block") window._toggleEjCard(ejIdx);
    if(b && b.style.display !== "block") window._toggleEjCard(n);
    var c = document.getElementById("ej-card-" + n); if(c) c.scrollIntoView({ block:"start" });
  }

  // Qué viene después del descanso
  function loQueSigue(ejIdx){
    for(var k=0; k<_workout.claves.length; k++){
      var i = (ejIdx + k) % _workout.claves.length, l = _workout.seriesData[_workout.claves[i]] || [], n = l.findIndex(function(x){ return !x.done; });
      if(n < 0) continue;
      var ej = _workout.ejercicios[i], x = l[n];
      return "Sigue<b>" + ej.nombre + "</b>Serie " + (n+1) + " de " + l.length + ", " + x.reps + (esTiempo(ej) ? " segundos" : " repeticiones") + (x.kg ? " con " + kgAVista(x.kg) + " " + unidad() : "");
    }
    return "";
  }
  function esTiempo(ej){ return /seg/i.test(ej.repeticiones || ""); }

  function mostrarDescanso(seg, ejIdx){
    window.Crono.abrir({ titulo:"Descanso", aviso:"Terminó tu descanso", seg:seg, sigue:loQueSigue(ejIdx||0), tipo:"descanso" });
  }
  // Ejercicios por tiempo: 5 segundos para acomodarse, luego la serie, y se marca sola
  window._cronoSerie = function(ejIdx){
    var l = _workout.seriesData[_workout.claves[ejIdx]] || [], n = l.findIndex(function(x){ return !x.done; }), ej = _workout.ejercicios[ejIdx];
    if(n < 0){ window.mostrarToast("Ya completaste este ejercicio"); return; }
    window.Crono.audio();
    window.Crono.abrir({ titulo:"Prepárate", seg:5, sigue:"<b>" + ej.nombre + "</b>Serie " + (n+1) + " de " + l.length, tipo:"previo" }, function(){ correrSerie(ejIdx, n, {}); });
  };
  function correrSerie(ejIdx, n, g){
    var ej = _workout.ejercicios[ejIdx], l = _workout.seriesData[_workout.claves[ejIdx]];
    window.Crono.abrir({ titulo:ej.nombre, aviso:"Serie terminada", seg:g.seg || l[n].reps || 20, fin:g.fin, pausado:g.pausado, sigue:"Serie " + (n+1) + " de " + l.length, tipo:"serie", datos:[ejIdx, n] },
      function(ok){ if(ok && !l[n].done) window._marcarSerie(ejIdx, n, ej.descanso_seg||90); });
  }
  function retomarCrono(){
    var g = window.Crono.pendiente();
    if(!g || !_workout.cronInterval || document.getElementById("crono")) return;
    if(g.tipo === "descanso") window.Crono.abrir(g);
    if(g.tipo === "serie") correrSerie(g.datos[0], g.datos[1], g);
  }
  document.addEventListener("visibilitychange", function(){ if(!document.hidden && _workout.cronInterval) window.Crono.encendida(true); });

  function pararCron(){
    window.Crono.quitar();
    window.Crono.encendida(false);
    if(_workout.cronInterval) clearInterval(_workout.cronInterval);
    _workout.cronInterval = null;
  }

  window._finalizarEntreno = function(){
    var diaRutina = _workout.diaRutina, rutina = _workout.rutina;

    if(!_workout.claves.some(hechas)){
      window.mostrarToast("Marca al menos una serie para guardar");
      return;
    }
    var ejsIncompletos = _workout.ejercicios.filter(function(ej, i){ return !hechas(_workout.claves[i]); });
    if(ejsIncompletos.length > 0){
      var modal2 = document.createElement("div");
      modal2.className = "modal-celebracion";
      modal2.innerHTML =
        "<div class='mc-card' style='text-align:center;'>" +
          "<h2 style='margin-bottom:8px;'>Ejercicios pendientes</h2>" +
          "<div style='font-size:13px;color:var(--text-muted);margin-bottom:16px;line-height:1.5;'>" +
            "Faltan <strong>" + ejsIncompletos.length + " ejercicio" + (ejsIncompletos.length > 1 ? "s" : "") + "</strong> por completar:<br>" +
            "<span style='font-size:12px;'>" + ejsIncompletos.map(function(e){ return e.nombre; }).join(", ") + "</span>" +
          "</div>" +
          "<div style='display:flex;gap:10px;'>" +
            "<button id='btn-volver-ej' style='flex:1;height:48px;background:var(--surface2);border:1px solid var(--border);border-radius:50px;font-size:14px;font-weight:600;color:var(--text);cursor:pointer;font-family:inherit;'>Volver</button>" +
            "<button id='btn-forzar-fin' style='flex:1;height:48px;background:rgba(255,69,58,0.1);border:1px solid rgba(255,69,58,0.3);border-radius:50px;font-size:14px;font-weight:600;color:#FF6B5B;cursor:pointer;font-family:inherit;'>Terminar igual</button>" +
          "</div>" +
        "</div>";
      document.body.appendChild(modal2);
      document.getElementById("btn-volver-ej").addEventListener("click", function(){ modal2.remove(); });
      document.getElementById("btn-forzar-fin").addEventListener("click", function(){ modal2.remove(); _finalizarEntreno_confirmar(diaRutina, rutina); });
      return;
    }

    _finalizarEntreno_confirmar(diaRutina, rutina);
  };

  function _finalizarEntreno_confirmar(diaRutina, rutina){
    pararCron();
    // Guardar hora real del entreno para recordatorio inteligente
    var ahora = new Date();
    localStorage.setItem("fitapp_last_workout_hour", ahora.getHours());
    localStorage.setItem("fitapp_last_workout_min",  ahora.getMinutes());
    var totalSeries = _workout.claves.reduce(function(n,k){ return n + hechas(k); }, 0);
    var ejHechos = _workout.claves.filter(hechas).length;
    var duracion = Math.max(1, Math.round(segundos()/60));
    _sensacion = 3;
    var _rating = 0;

    window.lanzarConfetti();

    var modal = document.createElement("div");
    modal.className = "modal-celebracion";
    modal.innerHTML =
      "<div class='mc-card'>" +
        "<div style='font-size:52px;margin-bottom:10px;'>🎉</div>" +
        "<h2>" + (_workout.claves.every(completo) ? "¡Sesión completada!" : "¡Buen trabajo!") + "</h2>" +
        "<div style='display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin:10px 0 16px;'>" +
          [[duracion, duracion===1?"minuto":"minutos"], [ejHechos, ejHechos===1?"ejercicio":"ejercicios"], [totalSeries, totalSeries===1?"serie":"series"]].map(function(x){
            return "<div style='background:var(--surface2);border-radius:12px;padding:12px;'><div style='font-size:22px;font-weight:800;color:var(--text);'>" + x[0] + "</div><div style='font-size:11px;color:var(--text-secondary);'>" + x[1] + "</div></div>";
          }).join("") +
        "</div>" +
        "<div style='font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:8px;'>¿Te gustó este entrenamiento?</div>" +
        "<div class='mc-rating' style='font-size:28px;letter-spacing:6px;margin-bottom:14px;'>" +
          [1,2,3,4,5].map(function(i){ return "<span data-star='" + i + "' role='button' aria-label='" + i + " de 5' style='cursor:pointer;color:var(--surface3);'>★</span>"; }).join("") +
        "</div>" +
        "<div style='font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:8px;'>¿Cómo te sentiste?</div>" +
        "<div class='mc-sensacion'>" +
          ["😫","😕","😐","💪","🔥"].map(function(e,i){ return "<span data-val='" + (i+1) + "' role='button' aria-label='" + ["Agotado","Cansado","Normal","Fuerte","Con todo"][i] + "'" + (i===2?" class='sel'":"") + ">" + e + "</span>"; }).join("") +
        "</div>" +
        (diaRutina && diaRutina.cambiado && diaRutina.numero != null ? "<button type='button' class='gl-f sin' role='switch' aria-checked='true' id='mc-cambios' style='padding:0;margin-bottom:12px'><span class='gl-x' style='font-size:15px'>Guardar los cambios en mi rutina</span><span class='sw'></span></button>" : "") +
        "<textarea rows='2' placeholder='Nota personal (opcional)' id='mc-nota'></textarea>" +
        "<button class='pill-btn' id='mc-guardar'>Guardar y cerrar</button>" +
        "<button id='mc-editar' style='width:100%;margin-top:8px;height:44px;background:none;border:1px solid var(--border);color:var(--text-secondary);border-radius:50px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;'>Volver a mis series</button>" +
      "</div>";

    document.body.appendChild(modal);

    modal.querySelectorAll(".mc-rating span").forEach(function(star){
      star.addEventListener("click", function(){
        _rating = parseInt(star.getAttribute("data-star"),10);
        modal.querySelectorAll(".mc-rating span").forEach(function(s2){
          s2.style.color = parseInt(s2.getAttribute("data-star"),10) <= _rating ? "#F5B400" : "var(--surface3)";
        });
      });
    });

    modal.querySelectorAll(".mc-sensacion span").forEach(function(s){
      s.addEventListener("click", function(){
        modal.querySelectorAll(".mc-sensacion span").forEach(function(x){ x.classList.remove("sel"); });
        s.classList.add("sel");
        _sensacion = parseInt(s.getAttribute("data-val"),10);
      });
    });

    var mcC = document.getElementById("mc-cambios");
    if(mcC) mcC.addEventListener("click", function(){ this.setAttribute("aria-checked", this.getAttribute("aria-checked") !== "true"); });

    // Editar resultados: vuelve al modo entreno sin guardar ni perder el progreso
    document.getElementById("mc-editar").addEventListener("click", function(){
      modal.remove();
      arrancarCron();
      renderModoEntreno(diaRutina, rutina);
    });

    document.getElementById("mc-guardar").addEventListener("click", function(){
      this.disabled = true; // un doble toque guardaba dos veces
      var nota = (document.getElementById("mc-nota")||{}).value || "";
      // Build ejercicios array with series for history
      var ejArray = _workout.ejercicios.map(function(ej, i){
        var key = _workout.claves[i];
        var ss = _workout.seriesData[key] || [];
        return { id:ej.id, nombre:ej.nombre, series: ss.map(function(s){ return { reps:s.reps, kg:s.kg, done:s.done }; }) };
      });
      var nuevas = window.db.saveRegistro(window.ALUMNO_ID, {
        id: window.db.generarId("reg"),
        fecha: _workout.fecha,
        hora: pad2(ahora.getHours()) + ":" + pad2(ahora.getMinutes()),
        dia_numero: _workout.diaNumero,
        sesion_nombre: (diaRutina && diaRutina.nombre) ? diaRutina.nombre : _workout.ejercicios.length > 0 ? (_workout.ejercicios[0].grupo || _workout.ejercicios[0].nombre) : "Sesión",
        nombre_sesion: ejHechos + (ejHechos === 1 ? " ejercicio" : " ejercicios"),
        ejercicios_completados: ejHechos,
        ejercicios_total: _workout.ejercicios.length,
        duracion_min: duracion,
        sensacion: _sensacion,
        rating: _rating,
        nota: nota,
        series_data: _workout.seriesData,
        ejercicios: ejArray
      });
      if(mcC && mcC.getAttribute("aria-checked") === "true" && rutina) window.db.guardarMiDia(rutina.id, diaRutina.numero, diaRutina.ejercicios);
      modal.remove();
      _workout.seriesData = {}; _workout.diaRutina = null;
      borrarBorrador();
      renderLista();
      window.mostrarMedallasNuevas(nuevas);
    });
  };

  function renderFotoEjercicio(ej, cssClass){
    var foto = videoDe(ej).foto;
    var cls = cssClass || "";
    var wrapStyle = cls ? "" : "width:56px;height:56px;border-radius:12px;background:var(--surface2);flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;";
    if(foto){
      return "<div" + (cls ? " class='" + cls + "'" : " style='" + wrapStyle + "'") + ">" +
        "<img src='" + foto + "' style='width:100%;height:100%;object-fit:cover;" + (cls ? "" : "border-radius:12px;") + "'>" +
      "</div>";
    }
    // Canvas animation thumbnail
    var uid2 = "th-" + Math.random().toString(36).slice(2,8);
    if(window.getEjercicioAnimHTML && !window.Tecnica.de(ej.nombre)){
      return "<div" + (cls ? " class='" + cls + "'" : " style='" + wrapStyle + "'") + ">" +
        window.getEjercicioAnimHTML(ej.nombre, uid2) +
      "</div>";
    }
    return "<div" + (cls ? " class='" + cls + "'" : " style='" + wrapStyle + "'") + ">" +
      "<svg width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='var(--text-muted)' stroke-width='1.5'><path d='M6 4v16M18 4v16M6 12h12M2 7h4M18 7h4M2 17h4M18 17h4'/></svg>" +
    "</div>";
  }

  function renderBotonVideo(ej){
    var d = window.Demo.de(ej.nombre); if(d) return window.Demo.html(d, ej.nombre);
    var nombre = (ej.nombre||"").replace(/'/g,"");
    var url = videoDe(ej).url;
    if(!url) return "";
    return "<button onclick=\"window.abrirModalVideo('" + url + "','" + nombre + "')\" " +
      "style='width:100%;height:44px;background:rgba(10,132,255,0.1);border:1px solid rgba(10,132,255,0.25);border-radius:12px;" +
      "color:#0A84FF;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;margin-top:10px;" +
      "display:flex;align-items:center;justify-content:center;gap:8px;'>" +
      "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#0A84FF' stroke-width='2' stroke-linecap='round'><polygon points='5 3 19 12 5 21 5 3'/></svg>" +
      "Ver técnica" +
    "</button>";
  }

  window.init_agenda = function(){
    // Si hay un entrenamiento activo, regresar a él en vez de mostrar la lista
    if(_workout.cronInterval && _workout.diaRutina){
      renderModoEntreno(_workout.diaRutina, _workout.rutina);
      retomarCrono();
      return;
    }
    if(recuperarBorrador()){
      renderModoEntreno(_workout.diaRutina, _workout.rutina);
      window.mostrarToast("Seguimos donde lo dejaste");
      retomarCrono();
      return;
    }
    state.weekOffset = 0;
    state.selectedDate = null;
    renderLista();
  };

  // ── GRABAR TÉCNICA ───────────────────────────────────────
  window._grabarTecnica = function(ejercicioId, nombreEjercicio){
    var inputId = "video-tecnica-input-" + ejercicioId;
    var input = document.getElementById(inputId);
    if(!input){
      input = document.createElement("input");
      input.type = "file"; input.accept = "video/*"; input.capture = "environment";
      input.id = inputId; input.style.display = "none";
      document.body.appendChild(input);
    }
    input.onchange = function(){
      var file = input.files[0];
      if(!file) return;
      if(file.size > 30 * 1024 * 1024){ window.mostrarToast("Video muy pesado. Máximo 30MB."); return; }
      _procesarVideoTecnica(file, ejercicioId, nombreEjercicio);
    };
    input.click();
  };

  function _procesarVideoTecnica(file, ejercicioId, nombreEjercicio){
    var alumnoId = window.db.getAlumnoActual();
    var alumno = window.db.getAlumnoPorId(alumnoId);
    var gymInfo = window.db.getGymInfo();
    window.mostrarToast("Preparando tu video...");
    var videos = window.db.getDato(alumnoId,"videos_tecnica")||[];
    var nuevoVideo = {
      id: "vid_" + Date.now(), ejercicio: nombreEjercicio,
      fecha: window.db.fechaHoy(),
      hora: new Date().toLocaleTimeString("es-EC",{hour:"2-digit",minute:"2-digit"}),
      tamano_mb: (file.size/(1024*1024)).toFixed(1), revisado: false
    };
    videos.push(nuevoVideo);
    window.db.setDato(alumnoId,"videos_tecnica",videos);
    _mostrarModalEnviarTecnica(file, nombreEjercicio, alumno, gymInfo);
  }

  function _mostrarModalEnviarTecnica(file, nombreEjercicio, alumno, gymInfo){
    var videoURL = URL.createObjectURL(file);
    var modal = document.createElement("div");
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.93);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;";
    var nombreEsc = (nombreEjercicio||"").replace(/'/g,"\\'");
    modal.innerHTML =
      '<div style="width:100%;max-width:400px;background:#141414;border-radius:20px;padding:24px;text-align:center;">' +
        '<div style="font-size:18px;font-weight:700;color:#FFF;margin-bottom:6px;">Video listo</div>' +
        '<div style="font-size:13px;color:rgba(255,255,255,0.5);margin-bottom:20px;">Técnica de "' + nombreEjercicio + '"</div>' +
        '<video src="' + videoURL + '" style="width:100%;border-radius:12px;margin-bottom:20px;max-height:240px;" controls playsinline></video>' +
        '<button id="btn-enviar-tecnica-wa" style="width:100%;height:52px;background:#25D366;color:#FFF;border:none;border-radius:50px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:8px;">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 6.32A8.86 8.86 0 0012.05 4a8.94 8.94 0 00-7.74 13.4L3 21l3.74-1.27a8.93 8.93 0 004.31 1.1h0a8.95 8.95 0 008.94-8.94 8.85 8.85 0 00-2.39-6.57z"/></svg>' +
          'Avisar a mi coach por WhatsApp' +
        '</button>' +
        '<button id="btn-cerrar-tecnica" style="width:100%;height:44px;background:rgba(255,255,255,0.06);color:rgba(255,255,255,0.5);border:none;border-radius:50px;font-size:14px;font-family:inherit;cursor:pointer;">Guardar para después</button>' +
      '</div>';
    modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
    document.body.appendChild(modal);
    document.getElementById("btn-cerrar-tecnica").addEventListener("click", function(){ modal.remove(); });
    document.getElementById("btn-enviar-tecnica-wa").addEventListener("click", function(){
      var wa = (gymInfo && gymInfo.whatsapp ? gymInfo.whatsapp : "").replace(/[^0-9]/g,"");
      if(!wa){ window.mostrarToast("No hay un WhatsApp configurado"); return; }
      var alumnoNombre = alumno ? alumno.nombre : "tu alumno";
      var mensaje = "🎥 *Revisión de técnica*\n\nHola, soy " + alumnoNombre + ".\nAcabo de hacer \"" + nombreEjercicio + "\" y quiero que revises mi técnica.\n\n_Te adjunto el video desde mi galería ahora mismo._";
      window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(mensaje), "_blank");
      window.mostrarToast("✓ Abre WhatsApp y adjunta el video de tu galería");
      modal.remove();
    });
  }
})();
