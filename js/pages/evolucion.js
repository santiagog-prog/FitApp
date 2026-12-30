// ════════════════════════════════════════════════════════════
// evolucion.js — Progreso: gráfica peso, historial, logros, medidas
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  // ── Unidad de peso (kg/lbs) ──────────────────────────────
  function getUnit(){ return localStorage.getItem("fitapp_unit") || "kg"; }
  function setUnit(u){ localStorage.setItem("fitapp_unit", u); }
  function kgToDisplay(kg){ return getUnit() === "lbs" ? Math.round(kg * 2.20462 * 4) / 4 : parseFloat(kg); }
  function displayToKg(v){ return getUnit() === "lbs" ? Math.round(v / 2.20462 * 10) / 10 : parseFloat(v); }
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
          "<div style='height:100%;width:" + pct + "%;background:" + (si === 3 ? "var(--accent)" : "rgba(200,224,0,0.45)") + ";border-radius:99px;transition:width .6s;'></div>" +
        "</div>" +
        // cuadritos de días
        "<div style='display:flex;gap:4px;'>" +
        sem.dias.map(function(dia, di){
          var color = dia.num ? "var(--accent)" : dia.esHoy ? "rgba(200,224,0,0.2)" : "var(--surface3)";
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
                  return '<span style="display:inline-block;padding:3px 8px;background:rgba(200,224,0,0.1);border-radius:6px;font-size:11px;font-weight:700;color:var(--accent-text);margin:2px;">' +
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
              '<span style="font-size:11px;color:var(--text-muted);">⏱ ' + (r.duracion_min || 0) + ' min</span>' +
              '<span style="font-size:11px;color:var(--text-muted);">·</span>' +
              '<span style="font-size:11px;color:var(--text-muted);">🏋️ ' + (r.ejercicios_completados || 0) + ' ejercicios</span>' +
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
    var pesos     = window.db.getPesos(alumno.id);
    var medidas   = window.db.getMedidas(alumno.id);
    var hoyKey    = window.db.fechaHoy();
    var regsMes   = registros.filter(function(r){ return r.fecha.slice(0,7) === hoyKey.slice(0,7); });
    var horasTotal= registros.reduce(function(s, r){ return s + (+r.duracion_min || 0); }, 0);
    var unit      = getUnit();

    var html = "<div style='padding-top:4px;'>";

    // Stats chips
    var rachaVal = window.db.calcularRacha(alumno.id);
    html += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 20px 20px;'>" +
      chip(regsMes.length, "Este mes", "📅", "#C8E000") +
      chip(rachaVal, rachaVal === 1 ? "Entreno en racha" : "Entrenos en racha", "🔥", "#FF9F0A") +
      chip(Math.floor(horasTotal / 60) + "h " + (horasTotal % 60) + "m", "Horas totales", "⏱️", "#60A5FA") +
      chip(registros.length, "Entrenamientos", "🏋️", "#A78BFA") +
    "</div>";

    // Botón fotos
    html += "<div style='padding:0 20px 16px;'>" +
      "<button id='btn-ir-fotos-evo' style='width:100%;height:44px;background:rgba(200,224,0,0.08);color:var(--accent-text);border:1px solid rgba(200,224,0,0.2);border-radius:50px;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;'>📸 Ver fotos de progreso</button>" +
    "</div>";

    // Sección peso con toggle kg/lbs
    html += "<div style='padding:0 20px 6px;display:flex;align-items:center;justify-content:space-between;'>" +
      "<div style='font-size:18px;font-weight:700;color:var(--text);'>Peso corporal</div>" +
      "<div style='display:flex;gap:0;border:1px solid var(--border);border-radius:20px;overflow:hidden;'>" +
        "<button id='unit-kg' style='padding:4px 12px;font-size:12px;font-weight:700;font-family:inherit;border:none;cursor:pointer;background:" + (unit==="kg"?"var(--accent)":"var(--surface2)") + ";color:" + (unit==="kg"?"#1C1C1E":"var(--text-muted)") + ";'>kg</button>" +
        "<button id='unit-lbs' style='padding:4px 12px;font-size:12px;font-weight:700;font-family:inherit;border:none;cursor:pointer;background:" + (unit==="lbs"?"var(--accent)":"var(--surface2)") + ";color:" + (unit==="lbs"?"#1C1C1E":"var(--text-muted)") + ";'>lbs</button>" +
      "</div>" +
    "</div>";

    // Verde solo si el cambio va hacia lo que la persona busca
    var quiere = { perdida_grasa:-1, ganancia_muscular:1 }[alumno.objetivo] || 0;
    if(pesos.length > 0){
      var pesoActual = parseFloat(pesos[pesos.length - 1].kg);
      var diff = pesos.length > 1 ? Math.round((pesoActual - parseFloat(pesos[0].kg))*10)/10 : 0;
      var dispActual = kgToDisplay(pesoActual);
      var dispDiff   = unit === "lbs" ? Math.round(diff * 22.0462)/10 : diff;
      var colDiff    = !diff || !quiere ? "var(--text-secondary)" : diff*quiere > 0 ? "#1E8E3E" : "#C2410C";
      html += "<div style='padding:0 20px 4px;'>" +
        "<div style='font-size:32px;font-weight:800;color:var(--text);letter-spacing:-.5px;'>" + dispActual.toLocaleString("es") + " " + unitLabel() +
          (pesos.length > 1 ? "<span style='font-size:14px;font-weight:600;letter-spacing:0;color:" + colDiff + ";margin-left:10px;'>" + (diff > 0 ? "+" : "") + dispDiff.toLocaleString("es") + " " + unitLabel() + " desde que empezaste</span>" : "") + "</div>" +
      "</div>";
    }

    html += "<div id='grafica-peso' style='margin:8px 16px 16px;padding:14px 10px 6px;background:var(--surface);border-radius:18px;box-shadow:var(--shadow-card);'></div>";

    // Input registrar peso hoy
    var yaRegistroHoy = pesos.some(function(p){ return p.fecha === hoyKey; });
    if(!yaRegistroHoy){
      var placeholder = unit === "lbs" ? "Tu peso hoy (lbs)" : "Tu peso hoy (kg)";
      html += "<div style='padding:0 20px 20px;display:flex;gap:10px;'>" +
        "<input type='text' inputmode='decimal' aria-label='Tu peso de hoy' id='peso-input' placeholder='" + placeholder + "' " +
          "style='flex:1;height:48px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:0 16px;color:var(--text);font-size:16px;font-family:inherit;outline:none;'>" +
        "<button id='btn-registrar-peso' style='height:48px;padding:0 20px;background:var(--accent);color:#1C1C1E;border:none;border-radius:12px;font-weight:700;font-size:15px;cursor:pointer;font-family:inherit;'>+ Guardar</button>" +
      "</div>";
    }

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
      var TIPO_COLORS = { Push:"#C8E000", Pull:"#34C759", Legs:"#FF9F0A", Upper:"#5AC8FA", Lower:"#AF52DE", "Full Body":"#FF375F", Cardio:"#FF6B35", Core:"#30D158", HIIT:"#FF453A", Otros:"var(--text-muted)" };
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

    // Medidas
    html += "<div style='padding:16px 20px 10px;'>" +
      "<div style='font-size:18px;font-weight:700;color:var(--text);margin-bottom:10px;'>Medidas corporales</div>" +
      "<button id='btn-medidas' style='width:100%;height:44px;background:var(--surface2);border:1px solid var(--border);border-radius:50px;color:var(--text-muted);font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;'>📏 Registrar mis medidas</button>" +
    "</div>";

    if(medidas.length){
      html += "<div style='padding:0 20px 16px;overflow-x:auto;'><table class='medidas-tabla'><tr><th>Fecha</th><th>Cintura</th><th>Cadera</th><th>Brazo</th><th>Muslo</th></tr>";
      medidas.slice(-4).forEach(function(m){
        html += "<tr><td>" + window.FITAPP_GRAFICA.fecha(m.fecha + "T12:00") + "</td>" + ["cintura","cadera","brazo_der","muslo_der"].map(function(c){ return "<td>" + (+m[c] || "—") + "</td>"; }).join("") + "</tr>";
      });
      html += "</table></div>";
    }

    // Logros
    var logrosDef = window.db.MEDALLAS_DEF;
    var tengo = window.db.getMedallas(alumno.id);
    var desbloqueadas = logrosDef.filter(function(l){ return tengo.indexOf(l.id) !== -1; }).map(function(l){ return l.id; });
    html += "<div style='padding:0 20px 10px;'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;'>" +
        "<div style='font-size:18px;font-weight:700;color:var(--text);'>Logros</div>" +
        "<div style='font-size:12px;color:var(--accent-text);font-weight:700;'>" + desbloqueadas.length + " desbloqueados</div>" +
      "</div>" +
    "</div>";

    html += "<div class='logros-grid' style='margin-bottom:8px;'>" + logrosDef.map(function(l){
      var ok = desbloqueadas.indexOf(l.id) !== -1;
      return "<button class='logro-badge " + (ok ? "unlocked" : "locked") + "' style='font-family:inherit;cursor:pointer;' aria-label='" + l.nombre + ": " + l.desc + (ok ? ". Conseguido" : "") + "' onclick='window.mostrarToast(this.getAttribute(\"data-d\"))' data-d='" + l.desc + "'>" +
        "<span class='lb-icon' aria-hidden='true'>" + l.icono + "</span><span class='lb-name'>" + l.nombre + "</span></button>";
    }).join("") + "</div>";

    html += "<div style='height:20px;'></div></div>";

    document.getElementById("page-evolucion").innerHTML = html;

    window.FITAPP_GRAFICA.peso(document.getElementById("grafica-peso"), pesos, { convertir:function(k){ return Math.round(kgToDisplay(k)*10)/10; }, unidad:unitLabel(), animar:true });

    document.getElementById("btn-ir-fotos-evo").addEventListener("click", function(){ window.irAPagina("fotos"); });

    document.getElementById("unit-kg").addEventListener("click", function(){ setUnit("kg"); window.init_evolucion(); });
    document.getElementById("unit-lbs").addEventListener("click", function(){ setUnit("lbs"); window.init_evolucion(); });

    var btnPeso = document.getElementById("btn-registrar-peso");
    if(btnPeso) btnPeso.addEventListener("click", function(){
      var val = parseFloat(((document.getElementById("peso-input") || {}).value || "").replace(",", "."));
      var kgVal = displayToKg(val);
      if(!(kgVal >= 30 && kgVal <= 300)){ window.mostrarToast("Revisa el peso: escribe un número en " + unitLabel()); return; }
      window.db.savePeso(alumno.id, { fecha:hoyKey, kg:kgVal });
      window.mostrarToast("Peso registrado: " + val + " " + unitLabel());
      window.init_evolucion();
    });

    document.getElementById("btn-medidas").addEventListener("click", function(){ abrirModalMedidas(alumno.id); });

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
    return '<div style="background:var(--surface2);border-radius:18px;padding:18px 16px;border:1px solid var(--border);box-shadow:var(--shadow-card);position:relative;overflow:hidden;">' +
      '<div style="position:absolute;top:-10px;right:-6px;font-size:42px;opacity:.07;">' + icon + '</div>' +
      '<div style="font-size:11px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">' + label + '</div>' +
      '<div style="font-size:26px;font-weight:900;color:var(--text);letter-spacing:-.5px;line-height:1;">' + val + '</div>' +
    '</div>';
  }

  function abrirModalMedidas(alumnoId){
    var campos = ["cuello","pecho","cintura","cadera","brazo_izq","brazo_der","muslo_izq","muslo_der","pantorrilla"];
    var labels  = ["Cuello","Pecho","Cintura","Cadera","Brazo izq.","Brazo der.","Muslo izq.","Muslo der.","Pantorrilla"];
    var modal = document.createElement("div");
    modal.className = "modal-celebracion";
    var inputs = campos.map(function(c, i){
      return '<div style="margin-bottom:10px;text-align:left;">' +
        '<label style="font-size:12px;font-weight:600;color:var(--text-muted);">' + labels[i] + ' (cm)</label>' +
        '<input type="text" inputmode="decimal" aria-label="' + labels[i] + ' en centímetros" data-campo="' + c + '" ' +
          'style="width:100%;height:44px;margin-top:4px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:0 12px;color:var(--text);font-size:16px;font-family:inherit;box-sizing:border-box;"></div>';
    }).join("");
    modal.innerHTML =
      '<div class="mc-card" style="max-height:80vh;overflow-y:auto;text-align:left;">' +
        '<h2 style="text-align:center;margin-bottom:16px;color:var(--text);">📏 Mis medidas</h2>' +
        inputs +
        '<button class="pill-btn" id="guardar-medidas" style="margin-top:10px;">Guardar medidas</button>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener("click", function(e){ if(e.target === modal) modal.remove(); });
    document.getElementById("guardar-medidas").addEventListener("click", function(){
      var data = { fecha:window.db.fechaHoy() }, algo = false, mal = null;
      modal.querySelectorAll("[data-campo]").forEach(function(inp){
        if(!inp.value.trim()) return;
        var v = parseFloat(inp.value.replace(",", "."));
        if(v >= 10 && v <= 250){ data[inp.getAttribute("data-campo")] = v; algo = true; } else mal = mal || inp;
      });
      if(mal){ mal.focus(); window.mostrarToast("Revisa esa medida: va en centímetros"); return; }
      if(!algo){ window.mostrarToast("Escribe al menos una medida"); return; }
      window.db.saveMedidas(alumnoId, data);
      var nuevas = window.db.checkMedallas(alumnoId);
      modal.remove();
      window.mostrarToast("Medidas guardadas");
      window.mostrarMedallasNuevas(nuevas);
      window.init_evolucion();
    });
  }
})();
