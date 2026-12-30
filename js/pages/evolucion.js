// ════════════════════════════════════════════════════════════
// evolucion.js — Progreso: gráfica peso, historial, logros, medidas
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  // ── Unidad de peso (kg/lbs) ──────────────────────────────
  function getUnit(){ return localStorage.getItem("fitapp_unit") || "kg"; }
  function kgToDisplay(kg){ return getUnit() === "lbs" ? Math.round(kg * 2.20462 * 4) / 4 : parseFloat(kg); }
  function unitLabel(){ return getUnit() === "lbs" ? "lbs" : "kg"; }

  // Las series sin marcar no cuentan (los registros viejos no traían la marca)
  function seriesHechas(ej){ return (Array.isArray(ej.series) ? ej.series : []).filter(function(s){ return s.done !== false; }); }

  // ── PROGRESIÓN SEMANAL (4 semanas de entrenos + volumen) ─
  function renderSemanas(alumnoId, registros){
    // Semanas de calendario, de lunes a domingo
    var hoyKey = window.db.fechaHoy(), lunes = new Date(), semanas = [];
    lunes.setHours(12,0,0,0);
    lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7);
    for(var w = 3; w >= 0; w--){
      var dias = [];
      for(var d = 0; d < 7; d++){
        var fecha = new Date(lunes);
        fecha.setDate(lunes.getDate() - w*7 + d);
        var key = window.db.fechaDe(fecha);
        var regs = registros.filter(function(r){ return r.fecha === key; });
        var volumen = 0;
        regs.forEach(function(reg){
          (Array.isArray(reg.ejercicios) ? reg.ejercicios : []).forEach(function(ej){
            seriesHechas(ej).forEach(function(s){ volumen += (parseFloat(s.kg) || 0) * (parseInt(s.reps,10) || 0); });
          });
        });
        dias.push({ num:regs.length, volumen:volumen, esHoy:key === hoyKey });
      }
      semanas.push({ dias:dias,
        totalVol:dias.reduce(function(s, d){ return s + d.volumen; }, 0),
        numEntrenos:dias.reduce(function(s, d){ return s + d.num; }, 0) });
    }

    var DIAS_L = ["L","M","X","J","V","S","D"];
    var maxVol = Math.max.apply(null, semanas.map(function(s){ return s.totalVol; }).concat([1]));

    var html = "<div style='padding:0 20px 20px;'>" +
      "<div style='font-size:18px;font-weight:700;color:var(--text);margin-bottom:4px;'>Progresión semana a semana</div>" +
      "<div style='font-size:12px;color:var(--text-muted);margin-bottom:14px;'>Peso total levantado (peso × repeticiones)</div>";

    semanas.forEach(function(sem, si){
      var pct = maxVol > 0 ? Math.round(sem.totalVol / maxVol * 100) : 0;
      var label = si === 3 ? "Esta semana" : si === 2 ? "Hace 1 sem" : si === 1 ? "Hace 2 sem" : "Hace 3 sem";
      html += "<div style='margin-bottom:16px;'>" +
        "<div style='display:flex;justify-content:space-between;margin-bottom:6px;'>" +
          "<span style='font-size:13px;font-weight:600;color:var(--text);'>" + label + "</span>" +
          "<span style='font-size:12px;color:var(--text-muted);'>" + sem.numEntrenos + (sem.numEntrenos === 1 ? " entreno · " : " entrenos · ") +
            (sem.totalVol > 0 ? Math.round(kgToDisplay(sem.totalVol)).toLocaleString("es") + " " + unitLabel() : "sin datos") +
          "</span>" +
        "</div>" +
        // barra de volumen
        "<div style='height:8px;background:var(--surface3);border-radius:99px;overflow:hidden;margin-bottom:6px;'>" +
          "<div style='height:100%;width:" + pct + "%;background:" + (si === 3 ? "var(--accent)" : "rgba(var(--accent-rgb),0.45)") + ";border-radius:99px;transition:width .6s;'></div>" +
        "</div>" +
        // cuadritos de días
        "<div style='display:flex;gap:4px;'>" +
        sem.dias.map(function(dia, di){
          var color = dia.num ? "var(--accent)" : dia.esHoy ? "rgba(var(--accent-rgb),0.2)" : "var(--surface3)";
          return "<div style='flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;'>" +
            "<div style='width:100%;height:22px;border-radius:5px;background:" + color + ";'></div>" +
            "<span style='font-size:11px;font-weight:600;color:var(--text-secondary);'>" + DIAS_L[di] + "</span>" +
          "</div>";
        }).join("") +
        "</div>" +
      "</div>";
    });

    html += "</div>";
    return html;
  }

  // ── HISTORIAL EXPANDIBLE ─────────────────────────────────
  function renderHistorial(registros){
    if(registros.length === 0) return '<p style="padding:0 20px;color:var(--text-muted);font-size:13px;">Aún no hay entrenamientos.</p>';
    var emojis = ["😫","😕","😐","💪","🔥"];
    return registros.slice().reverse().slice(0, 10).map(function(r, i){
      var ejercsHTML = "";
      if(Array.isArray(r.ejercicios) && r.ejercicios.length){
        ejercsHTML = '<div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">' +
          r.ejercicios.map(function(ej){
            var setsInfo = seriesHechas(ej).length
              ? seriesHechas(ej).map(function(s){
                  var kgD = kgToDisplay(s.kg || 0);
                  return '<span style="display:inline-block;padding:3px 8px;background:rgba(var(--accent-rgb),0.1);border-radius:6px;font-size:11px;font-weight:700;color:var(--accent-text);margin:2px;">' +
                    (s.reps || "—") + ' reps × ' + kgD + ' ' + unitLabel() + '</span>';
                }).join("")
              : '<span style="font-size:11px;color:var(--text-muted);">No hiciste series de este ejercicio</span>';
            return '<div style="background:var(--surface2);border-radius:10px;padding:10px 12px;border:1px solid var(--border);">' +
              '<div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:6px;">' + (ej.nombre || ej.name || "Ejercicio") + '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:4px;">' + setsInfo + '</div>' +
            '</div>';
          }).join("") +
        '</div>';
      } else if(r.nota){
        ejercsHTML = '<p style="font-size:13px;color:var(--text-muted);font-style:italic;padding:8px 0 0;">"' + r.nota + '"</p>';
      } else {
        ejercsHTML = '<p style="font-size:12px;color:var(--text-muted);padding:8px 0 0;">Sin detalle disponible para esta sesión.</p>';
      }
      return '<div class="historial-row" id="hw-' + i + '">' +
        '<div class="historial-row-head" data-hw="' + i + '">' +
          '<div style="flex:1;">' +
            '<div style="font-size:11px;font-weight:600;color:var(--text-muted);margin-bottom:3px;text-transform:uppercase;letter-spacing:.5px;">' + r.fecha + '</div>' +
            '<div style="font-size:15px;font-weight:700;color:var(--text);">' + (r.sesion_nombre || r.nombre_sesion || "Sesión") + '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;">' +
              '<span style="font-size:11px;color:var(--text-muted);">' + (r.duracion_min || 0) + ' min</span>' +
              '<span style="font-size:11px;color:var(--text-muted);">·</span>' +
              '<span style="font-size:11px;color:var(--text-muted);">' + (r.ejercicios_completados || 0) + ' ejercicios</span>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:24px;line-height:1;">' + (emojis[(r.sensacion || 3) - 1] || emojis[2]) + '</div>' +
          '<div id="chev-hw-' + i + '" style="color:var(--text-muted);font-size:20px;margin-left:10px;transition:transform .3s;">›</div>' +
        '</div>' +
        '<div id="detail-hw-' + i + '" class="historial-row-body">' + ejercsHTML + '</div>' +
      '</div>';
    }).join("");
  }

  // ── INIT ─────────────────────────────────────────────────
  window.init_evolucion = function(){
    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
      "<div class='ah-subtitle'>Tu evolución</div>" +
      "<div class='ah-title'>Progreso</div>";

    var alumno    = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var registros = window.db.getRegistros(alumno.id);
    var hoyKey    = window.db.fechaHoy();
    var regsMes   = registros.filter(function(r){ return r.fecha.slice(0,7) === hoyKey.slice(0,7); });
    var horasTotal= registros.reduce(function(s, r){ return s + (+r.duracion_min || 0); }, 0);

    var html = "<div style='padding-top:12px;'>" + window.Accesos.html("progreso");

    // Stats chips
    var rachaVal = window.db.calcularRacha(alumno.id);
    html += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 16px 20px;'>" +
      chip(regsMes.length, "Este mes", "📅", "var(--accent)") +
      chip(rachaVal, rachaVal === 1 ? "Entreno en racha" : "Entrenos en racha", "", "#FF9F0A") +
      chip(Math.floor(horasTotal / 60) + "h " + (horasTotal % 60) + "m", "Horas totales", "", "#60A5FA") +
      chip(registros.length, "Entrenamientos", "", "#A78BFA") +
    "</div>";

    // Peso y medidas viven en su hoja; aquí va el resumen, semana a semana
    var sp = window.Cuerpo.pesos(alumno.id);
    html += "<button class='cu-r' data-cu><div class='cu-h'><b>Tu peso, semana a semana</b><span>" + (sp.length ? "Anotar" : "Empezar") + "</span></div>" + window.Cuerpo.dibujo(sp, window.Cuerpo.unidad()) + "<p class='cu-c'>" + window.Cuerpo.cambioTxt(sp, window.Cuerpo.unidad()) + "</p></button>" + window.Premios.html();

    // Progresión semanal
    html += renderSemanas(alumno.id, registros);

    // Historial
    html += "<div style='padding:0 20px 10px;'><div style='font-size:18px;font-weight:700;color:var(--text);margin-bottom:12px;'>Mis entrenamientos</div></div>";
    html += renderHistorial(registros);

    // Entrenos por tipo
    var tiposMap = {};
    var TIPOS_CONOCIDOS = ["Push","Pull","Legs","Upper","Lower","Full Body","Cardio","Core","HIIT"];
    registros.forEach(function(r){
      var nombre = r.sesion_nombre || r.nombre_sesion || "Sesión";
      var tipo = "Otros";
      TIPOS_CONOCIDOS.forEach(function(t){ if(nombre.toLowerCase().indexOf(t.toLowerCase()) !== -1) tipo = t; });
      if(!tiposMap[tipo]) tiposMap[tipo] = 0;
      tiposMap[tipo]++;
    });
    var tipos = Object.keys(tiposMap);
    if(tipos.length > 1){
      var totalRegs = registros.length || 1;
      var TIPO_COLORS = { Push:"var(--accent)", Pull:"#34C759", Legs:"#FF9F0A", Upper:"#5AC8FA", Lower:"#AF52DE", "Full Body":"#FF375F", Cardio:"#FF6B35", Core:"#30D158", HIIT:"#FF453A", Otros:"var(--text-muted)" };
      html += "<div style='padding:0 20px 20px;'>" +
        "<div style='font-size:18px;font-weight:700;color:var(--text);margin-bottom:14px;'>Entrenos por tipo</div>" +
        "<div style='display:flex;flex-direction:column;gap:10px;'>";
      tipos.sort(function(a, b){ return tiposMap[b] - tiposMap[a]; }).forEach(function(tipo){
        var count = tiposMap[tipo];
        var pct   = Math.round(count / totalRegs * 100);
        var color = TIPO_COLORS[tipo] || "var(--accent)";
        html += "<div>" +
          "<div style='display:flex;justify-content:space-between;margin-bottom:5px;'>" +
            "<span style='font-size:14px;font-weight:600;color:var(--text);'>" + tipo + "</span>" +
            "<span style='font-size:13px;color:var(--text-muted);'>" + count + " sesiones · " + pct + "%</span>" +
          "</div>" +
          "<div style='height:6px;background:var(--surface3);border-radius:99px;overflow:hidden;'>" +
            "<div style='height:100%;width:" + pct + "%;background:" + color + ";border-radius:99px;transition:width .6s ease;'></div>" +
          "</div>" +
        "</div>";
      });
      html += "</div></div>";
    }

    html += "<div style='height:20px;'></div></div>";

    document.getElementById("page-evolucion").innerHTML = html;

    document.querySelectorAll("#page-evolucion [data-cu]").forEach(function(x){ x.addEventListener("click", window.Cuerpo.abrir); });

    document.querySelectorAll(".historial-row-head[data-hw]").forEach(function(el){
      el.addEventListener("click", function(){
        var i      = this.getAttribute("data-hw");
        var detail = document.getElementById("detail-hw-" + i);
        var chev   = document.getElementById("chev-hw-" + i);
        if(!detail) return;
        var open = detail.classList.contains("open");
        detail.classList.toggle("open", !open);
        if(chev) chev.style.transform = open ? "" : "rotate(90deg)";
      });
    });
  };

  function chip(val, label, icon, color){
    return '<div style="background:var(--surface);border-radius:20px;padding:18px 16px;border:1px solid var(--border);box-shadow:var(--shadow-card);position:relative;overflow:hidden;">' +
      '<div style="font-size:11px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">' + label + '</div>' +
      '<div style="font-size:26px;font-weight:900;color:var(--text);letter-spacing:-.5px;line-height:1;">' + val + '</div>' +
    '</div>';
  }

})();
