// ════════════════════════════════════════════════════════════
// nutricion.js — Nutrición dark: semana, macros, agua, historial
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  var DIAS_SEMANA = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
  var _openMeals = {};

  // Auto-genera nombre descriptivo de una opción a partir de sus 2 ingredientes principales
  function _nombreOpcion(op){
    var als = op.alimentos || [];
    if(!als.length) return op.nombre;
    return als.slice(0,2).map(function(a){ return a.nombre.split(' ')[0]; }).join(' + ');
  }

  // Genera descripción legible de la receta basada en los ingredientes
  function _generarDescReceta(opcion){
    if(!opcion || !opcion.alimentos || !opcion.alimentos.length) return "";
    var items = opcion.alimentos.map(function(a){ return a.cantidad + " de " + a.nombre.toLowerCase(); });
    if(items.length === 1) return items[0].charAt(0).toUpperCase() + items[0].slice(1) + ".";
    if(items.length === 2) return items[0].charAt(0).toUpperCase() + items[0].slice(1) + " con " + items[1] + ".";
    var ultimo = items.pop();
    return items[0].charAt(0).toUpperCase() + items[0].slice(1) + " con " + items.slice(1).join(", ") + " y " + ultimo + ".";
  }

  // Índice 0=Lun … 6=Dom (igual que el resto de la app)
  function diaIdxHoy(){ return (new Date().getDay() + 6) % 7; }

  function padZ(n){ return n < 10 ? "0" + n : n; }

  function fechaDia(offsetDesdeHoy){
    var d = new Date();
    d.setDate(d.getDate() + offsetDesdeHoy);
    return d.getFullYear() + "-" + padZ(d.getMonth()+1) + "-" + padZ(d.getDate());
  }

  // Genera el array de 7 fechas: Mon…Sun de la semana actual
  function semanaActual(){
    var hoy = new Date();
    var diaSemana = (hoy.getDay() + 6) % 7; // 0=Lun
    var semana = [];
    for (var i = 0; i < 7; i++){
      var d = new Date(hoy);
      d.setDate(hoy.getDate() - diaSemana + i);
      semana.push(d.getFullYear() + "-" + padZ(d.getMonth()+1) + "-" + padZ(d.getDate()));
    }
    return semana;
  }

  // ── BARRA DE MACRO ──────────────────────────────────────
  function macroBar(label, actual, objetivo, color){
    var pct = objetivo > 0 ? Math.min(100, Math.round(actual / objetivo * 100)) : 0;
    return '<div class="macro-bar-row">' +
      '<div class="mbr-head">' +
        '<span class="mbr-label">' + label + '</span>' +
        '<span class="mbr-val"><span style="color:var(--text);font-weight:700;">' + Math.round(actual) + '</span> / ' + objetivo + ' g</span>' +
        '<span class="mbr-pct" style="color:' + color + ';">' + pct + '%</span>' +
      '</div>' +
      '<div class="mbr-track"><div class="mbr-fill" style="width:' + pct + '%;background:' + color + ';"></div></div>' +
    '</div>';
  }

  // Colores neutros consistentes con inicio.js
  var COLOR_PROT = "#60A5FA", COLOR_CARB = "#FBBF24", COLOR_GRAS = "#A78BFA";

  // ── ANILLO MACROS (3 colores, se llena progresivamente) ──
  var _anilloUid = 0;

  function anilloKcal(kcalConsum, kcalObj, prot, carb, grasa){
    var cP = COLOR_PROT, cC = COLOR_CARB, cG = COLOR_GRAS;
    var R = 52, CX = 65, CY = 65, SW = 10;
    var circ = 2 * Math.PI * R;
    var pct = kcalObj > 0 ? Math.min(100, kcalConsum / kcalObj * 100) : 0;
    var totalArc = (pct / 100) * circ;
    var macTotal = prot + carb + grasa;
    var uid = 'an' + (++_anilloUid);
    var svgBase = '<svg width="130" height="130" viewBox="0 0 130 130">' +
      '<circle cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="none" stroke="rgba(0,0,0,0.07)" stroke-width="'+SW+'"/>';

    if(macTotal <= 0 || pct === 0){
      svgBase +=
        '<text x="'+CX+'" y="'+(CY-4)+'" text-anchor="middle" font-size="20" font-weight="800" fill="#8E8E93" font-family="Inter,sans-serif">0</text>' +
        '<text x="'+CX+'" y="'+(CY+14)+'" text-anchor="middle" font-size="10" fill="#8E8E93" font-family="Inter,sans-serif">kcal</text>';
      return svgBase + '</svg>';
    }

    var arcP = (prot / macTotal) * totalArc;
    var arcC = (carb / macTotal) * totalArc;
    var arcG = (grasa / macTotal) * totalArc;
    var offP = circ - arcP, offC = circ - arcC, offG = circ - arcG;
    var rotP = -90;
    var rotC = rotP + (prot  / macTotal) * (pct / 100) * 360;
    var rotG = rotC + (carb  / macTotal) * (pct / 100) * 360;

    // Circles start empty (dashoffset=circ) — animated to target via animarAnillos()
    svgBase +=
      '<circle id="'+uid+'P" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="none" stroke="'+cP+'" stroke-width="'+SW+'" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+circ.toFixed(1)+'" data-to="'+offP.toFixed(1)+'" transform="rotate('+rotP+' '+CX+' '+CY+')" stroke-linecap="butt" style="transition:stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1);"/>' +
      '<circle id="'+uid+'C" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="none" stroke="'+cC+'" stroke-width="'+SW+'" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+circ.toFixed(1)+'" data-to="'+offC.toFixed(1)+'" transform="rotate('+rotC+' '+CX+' '+CY+')" stroke-linecap="butt" style="transition:stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1) 0.1s;"/>' +
      '<circle id="'+uid+'G" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="none" stroke="'+cG+'" stroke-width="'+SW+'" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+circ.toFixed(1)+'" data-to="'+offG.toFixed(1)+'" transform="rotate('+rotG+' '+CX+' '+CY+')" stroke-linecap="butt" style="transition:stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1) 0.2s;"/>' +
      '<text x="'+CX+'" y="'+(CY-4)+'" text-anchor="middle" font-size="19" font-weight="800" fill="#1C1C1E" font-family="Inter,sans-serif">' + Math.round(kcalConsum) + '</text>' +
      '<text x="'+CX+'" y="'+(CY+12)+'" text-anchor="middle" font-size="9" fill="#8E8E93" font-family="Inter,sans-serif">kcal</text>' +
      '<text x="'+CX+'" y="'+(CY+24)+'" text-anchor="middle" font-size="8" fill="#8E8E93" font-family="Inter,sans-serif">' + Math.round(pct) + '% objetivo</text>';

    return svgBase + '</svg>';
  }

  function animarAnillos(){
    requestAnimationFrame(function(){
      document.querySelectorAll('[data-to]').forEach(function(el){
        var target = el.getAttribute('data-to');
        if(target !== null) el.style.strokeDashoffset = target;
      });
    });
  }

  // Suma kcal/macros del día a partir del plan + estado (comidos/extras).
  // Misma lógica usada en Nutrición y en el resumen de Inicio — una sola
  // fuente de verdad para que ambas pantallas marquen exactamente lo mismo.
  function calcularTotalesDia(plan, estado){
    var totKcal=0, totProt=0, totCarb=0, totGrasa=0;
    if(plan && plan.comidas) plan.comidas.forEach(function(comida, ci){
      var opIdx = (estado.opciones && estado.opciones[ci]) || 0;
      var op = (comida.opciones||[])[opIdx];
      if(op) (op.alimentos||[]).forEach(function(a, ai){
        var key = ci + "_" + ai;
        if(!estado.comidos || estado.comidos[key] !== true) return;
        if(estado.reemplazos && estado.reemplazos[key]) return;
        totKcal  += (a.calorias  || 0);
        totProt  += (a.proteina  || 0);
        totCarb  += (a.carbos    || 0);
        totGrasa += (a.grasas    || 0);
      });
    });
    (estado.extras||[]).forEach(function(ex){
      totKcal  += (ex.calorias  || 0);
      totProt  += (ex.proteina  || 0);
      totCarb  += (ex.carbos    || 0);
      totGrasa += (ex.grasas    || 0);
    });
    (estado.scans||[]).forEach(function(s){
      totKcal  += (s.calorias  || 0);
      totProt  += (s.proteinas || 0);
      totCarb  += (s.carbos    || 0);
      totGrasa += (s.grasas    || 0);
    });
    return { kcal:totKcal, prot:totProt, carb:totCarb, grasa:totGrasa };
  }

  // Tarjeta de resumen (anillo + barras) — idéntica en Nutrición e Inicio
  function renderResumenCard(plan, estado){
    if(!plan){
      var t = calcularTotalesDia(null, estado);
      return '<div class="nutri-resumen-card" style="display:block;"><div class="nutri-kcal-big">' + Math.round(t.kcal) + '</div>' +
        '<div class="nutri-kcal-obj">kcal registradas</div>' +
        '<div style="font-size:14px;line-height:1.5;color:var(--text-secondary);margin-top:10px;">Tu coach todavía no te asigna un plan. Mientras tanto, anota aquí lo que comes y el agua.</div></div>';
    }
    var obj = plan.calorias_objetivo || 2000;
    var mac = plan.macros || { proteina:150, carbohidratos:200, grasas:65 };
    var tot = calcularTotalesDia(plan, estado);
    return '<div class="nutri-resumen-card">' +
      '<div>' +
        '<div class="nutri-kcal-big">' + Math.round(tot.kcal) + '</div>' +
        '<div class="nutri-kcal-obj">/ ' + obj + ' kcal</div>' +
        '<div class="nutri-macros-bars">' +
          macroBar("Proteína",      tot.prot,  mac.proteina,      COLOR_PROT) +
          macroBar("Carbohidratos", tot.carb,  mac.carbohidratos, COLOR_CARB) +
          macroBar("Grasas",        tot.grasa, mac.grasas,        COLOR_GRAS) +
        '</div>' +
      '</div>' +
      '<div style="flex-shrink:0;">' + anilloKcal(tot.kcal, obj, tot.prot, tot.carb, tot.grasa) + '</div>' +
    '</div>';
  }

  // Módulo compartido: usado también desde inicio.js para que la tarjeta
  // de macros de Inicio sea exactamente la misma que la de Nutrición.
  window.NutriUI = {
    macroBar: macroBar,
    anilloKcal: anilloKcal,
    animarAnillos: animarAnillos,
    calcularTotalesDia: calcularTotalesDia,
    renderResumenCard: renderResumenCard,
    COLOR_PROT: COLOR_PROT, COLOR_CARB: COLOR_CARB, COLOR_GRAS: COLOR_GRAS
  };

  // ── COMIDA BLOQUE ───────────────────────────────────────
  function comidaHTML(comida, ci, opcionElegida, estado, alumnoId, hoyKey){
    var elegida = opcionElegida;
    var COMIDA_ICONS = { "Desayuno":"☀️", "Comida":"🥗", "Cena":"🌙", "Post-entreno":"⚡", "Merienda":"🍎" };
    var icono = COMIDA_ICONS[comida.nombre] || "🍽️";
    var isOpen = !!_openMeals[ci];
    var selectedName = elegida ? _nombreOpcion(elegida) : null;

    var html = '<div class="nutri-comida-blk" data-ci="' + ci + '">' +
      '<div class="ncb-head ncb-toggle" data-ci="' + ci + '" style="cursor:pointer;">' +
        '<div class="ncb-icon">' + icono + '</div>' +
        '<div class="ncb-info">' +
          '<div class="ncb-nombre">' + comida.nombre +
            (comida.hora ? ' <span style="font-size:11px;color:var(--text-muted);font-weight:400;">· ' + comida.hora + '</span>' : '') +
          '</div>' +
          (selectedName ? '<div style="font-size:12px;color:var(--text-secondary);margin-top:1px;">' + selectedName + '</div>' : '') +
        '</div>' +
        (elegida ? '<div class="ncb-kcal">' + (elegida.calorias_total || 0) + ' kcal</div>' : '') +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" stroke-width="2.5" stroke-linecap="round" style="flex-shrink:0;transition:transform .25s;' + (isOpen ? 'transform:rotate(90deg);' : '') + '"><polyline points="9 18 15 12 9 6"/></svg>' +
      '</div>';

    if(isOpen){
      if(comida.opciones && comida.opciones.length > 1){
        html += '<div class="opciones-scroll" style="display:flex;gap:10px;overflow-x:auto;padding:8px 14px 14px;scrollbar-width:none;-webkit-overflow-scrolling:touch;">';
        comida.opciones.forEach(function(op, oi){
          var sel = (estado.opciones[ci] || 0) === oi;
          var nombre = _nombreOpcion(op);
          var ingredientes = (op.alimentos||[]).slice(0,3).map(function(a){ return a.cantidad + ' ' + a.nombre; }).join(' · ');
          html += '<div class="opcion-card' + (sel ? " sel" : "") + '" data-ci="' + ci + '" data-oi="' + oi + '" ' +
            'style="position:relative;flex-shrink:0;width:160px;padding:12px 13px;border-radius:16px;cursor:pointer;transition:all .15s;' +
            (sel ? 'transform:scale(1.02);' : '') +
            'background:' + (sel ? 'rgba(200,224,0,0.12)' : 'var(--surface2)') + ';' +
            'border:1.5px solid ' + (sel ? '#C8E000' : 'var(--border)') + ';' +
            (sel ? 'box-shadow:0 4px 18px rgba(200,224,0,0.15);' : '') + '">' +
            (sel ? '<div style="position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:50%;background:#C8E000;display:flex;align-items:center;justify-content:center;">' +
              '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1C1C1E" stroke-width="3.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' +
            '</div>' : '') +
            '<div style="font-size:12px;font-weight:700;color:' + (sel?'var(--accent-text)':'var(--text)') + ';margin-bottom:4px;">' + nombre + '</div>' +
            '<div style="font-size:10px;color:var(--text-muted);line-height:1.4;margin-bottom:6px;height:28px;overflow:hidden;">' + ingredientes + '</div>' +
            '<div style="font-size:12px;font-weight:700;color:' + (sel?'var(--accent-text)':'var(--text-secondary)') + ';">' + (op.calorias_total||0) + ' kcal</div>' +
          '</div>';
        });
        html += '</div>';
      }

      if(window.db.escanerActivo) html += '<button class="food-scan-btn ncb-scan" data-ci="' + ci + '" style="width:calc(100% - 28px);margin:0 14px 12px;">' +
        '<span style="font-size:18px;">📸</span>' +
        '<span>Identificar con cámara</span>' +
        '<span style="font-size:11px;background:rgba(200,224,0,0.15);color:var(--accent-text);border-radius:99px;padding:3px 8px;font-weight:700;">IA</span>' +
      '</button>';
    }

    // ── Resultados de escaneo asociados a esta comida ──
    var scansComida = (estado.scans||[]).filter(function(s){ return s.comida_idx === ci; });
    if(scansComida.length){
      html += '<div style="margin:4px 0 10px;">';
      scansComida.forEach(function(sc){
        html += '<div class="scan-result-card" style="margin-bottom:10px;">' +
          '<div class="scan-result-hero">' +
            (sc.foto_preview ? '<img src="' + sc.foto_preview + '" class="scan-img-preview">' : '') +
            '<div style="display:flex;align-items:center;justify-content:space-between;">' +
              '<div class="scan-ns-badge">' +
                '<div class="scan-ns-num">' + (sc.nutrition_score||0) + '</div>' +
                '<div class="scan-ns-txt">Nutrition<br>Score</div>' +
              '</div>' +
              '<div style="text-align:right;">' +
                '<div style="font-size:22px;font-weight:900;color:var(--text);">' + (sc.calorias||0) + '</div>' +
                '<div style="font-size:11px;color:var(--text-muted);">kcal</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="scan-macro-grid">' +
            '<div class="scan-macro-item"><div class="scan-macro-val" style="color:var(--blue);">' + (sc.proteinas||0) + 'g</div><div class="scan-macro-name">Prot.</div></div>' +
            '<div class="scan-macro-item"><div class="scan-macro-val" style="color:var(--orange);">' + (sc.carbos||0) + 'g</div><div class="scan-macro-name">Carbos</div></div>' +
            '<div class="scan-macro-item"><div class="scan-macro-val" style="color:var(--purple);">' + (sc.grasas||0) + 'g</div><div class="scan-macro-name">Grasas</div></div>' +
            '<div class="scan-macro-item"><div class="scan-macro-val" style="color:var(--green);">' + (sc.fibra||0) + 'g</div><div class="scan-macro-name">Fibra</div></div>' +
          '</div>' +
          (sc.match_opcion !== undefined && sc.match_opcion !== null && sc.match_opcion >= 0 ?
            '<div style="font-size:11px;color:#34C759;font-weight:700;padding:0 14px 6px;">✓ Coincide con ' + (comida.opciones[sc.match_opcion]?comida.opciones[sc.match_opcion].nombre:'') + ' — marcada automáticamente</div>' : '') +
          '<div class="scan-analysis-text">' + (sc.analisis||"") + '</div>' +
          '<div class="scan-alimentos-list">' +
            (sc.alimentos||[]).map(function(a){ return '<span class="scan-alimento-chip">' + a + '</span>'; }).join('') +
          '</div>' +
        '</div>';
      });
      html += '</div>';
    }

    if(elegida){
      html += '<div class="alimentos-lista">';
      elegida.alimentos.forEach(function(a, ai){
        var key = ci + "_" + ai;
        var reemplazo = estado.reemplazos && estado.reemplazos[key];
        var comido = !!(estado.comidos && estado.comidos[key] === true);
        html += '<div class="ali-row' + (reemplazo ? " reemplazado" : "") + '">' +
          '<button class="ali-check' + (comido && !reemplazo ? " done" : "") + '" onclick="window._toggleComido(' + ci + ',' + ai + ')">' +
            (comido && !reemplazo ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#C8E000" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : '') +
          '</button>' +
          '<div class="ali-body">' +
            '<div class="ali-nombre">' + a.cantidad + ' ' + a.nombre + '</div>' +
            (reemplazo ? '<div class="ali-reemplazo">🔄 ' + reemplazo.nombre + '</div>' : '') +
          '</div>' +
          '<div class="ali-kcal">' + a.calorias + '</div>' +
          '<button class="ali-swap-btn" onclick="window._abrirReemplazo(' + ci + ',' + ai + ')" aria-label="Comí otra cosa"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"/></svg></button>' +
        '</div>';
      });
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  // ── ESTADO COMPARTIDO ────────────────────────────────────
  var _alumno, _plan, _diasFecha, _diaSelIdx, _estado;

  window._elegirOpcion = function(ci, oi){
    _estado.opciones[ci] = oi;
    _openMeals[ci] = false;
    window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
    window.init_nutricion();
  };

  window._toggleComido = function(ci, ai){
    if(!_estado.comidos) _estado.comidos = {};
    var key = ci + "_" + ai;
    if(_estado.reemplazos && _estado.reemplazos[key]) return;
    _estado.comidos[key] = _estado.comidos[key] === true ? false : true;
    window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
    window.init_nutricion();
  };

  window._abrirReemplazo = function(ci, ai){
    var key = ci + "_" + ai;
    var actual = (_estado.reemplazos && _estado.reemplazos[key]) || { nombre:"", motivo:"" };
    var modal = document.createElement("div");
    modal.className = "modal-celebracion";
    modal.innerHTML =
      '<div class="mc-card" style="text-align:left;">' +
        '<h2 style="text-align:center;margin-bottom:16px;">🔄 ¿Qué comiste en su lugar?</h2>' +
        '<label style="font-size:12px;color:var(--text-muted);">Alimento</label>' +
        '<input id="remp-nombre" value="' + actual.nombre + '" style="width:100%;height:44px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:0 12px;color:var(--text);font-size:15px;font-family:inherit;margin:6px 0 12px;">' +
        '<label style="font-size:12px;color:var(--text-muted);">Motivo (opcional)</label>' +
        '<input id="remp-motivo" value="' + (actual.motivo||"") + '" style="width:100%;height:44px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:0 12px;color:var(--text);font-size:15px;font-family:inherit;margin:6px 0 16px;">' +
        '<button class="pill-btn" id="remp-guardar">Guardar</button>' +
        ((_estado.reemplazos && _estado.reemplazos[key]) ? '<button style="width:100%;margin-top:8px;height:44px;background:none;border:1px solid rgba(255,69,58,.3);color:#FF453A;border-radius:50px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;" id="remp-quitar">Quitar reemplazo</button>' : '') +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
    document.getElementById("remp-guardar").addEventListener("click", function(){
      var nombre = document.getElementById("remp-nombre").value.trim();
      if(!nombre) return;
      if(!_estado.reemplazos) _estado.reemplazos = {};
      _estado.reemplazos[key] = { nombre:nombre, motivo:document.getElementById("remp-motivo").value.trim() };
      window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
      modal.remove();
      window.init_nutricion();
    });
    var qb = document.getElementById("remp-quitar");
    if(qb) qb.addEventListener("click", function(){
      delete _estado.reemplazos[key];
      window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
      modal.remove();
      window.init_nutricion();
    });
  };

  // ── INIT ────────────────────────────────────────────────
  window.init_nutricion = function(){
    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
      "<div class='ah-subtitle'>Plan alimentario</div>" +
      "<div class='ah-title'>Nutrición</div>";

    _alumno = window.db.getAlumnoPorId(window.ALUMNO_ID);
    _plan   = window.db.getPlanPorId(_alumno.plan_alimentacion_id);
    _diasFecha = semanaActual();

    if(_diaSelIdx === undefined || _diaSelIdx === null) _diaSelIdx = diaIdxHoy();

    var fechaSel = _diasFecha[_diaSelIdx];
    _estado = window.db.getNutricion(_alumno.id, fechaSel);
    if(!_estado.opciones)   _estado.opciones   = {};
    if(!_estado.comidos)    _estado.comidos    = {};
    if(!_estado.reemplazos) _estado.reemplazos = {};
    if(!_estado.extras)     _estado.extras     = [];
    if(!_estado.suplementos) _estado.suplementos = {};
    if(typeof _estado.agua !== "number") _estado.agua = 0;

    // Escaneos del día — se incluyen en el total (igual que en Inicio)
    var scansSel = window.db.getFoodScans(_alumno.id, fechaSel);
    _estado.scans = scansSel;

    var html = '<div style="padding-top:4px;">';

    // ── Selector de día de la semana ──
    var hoyIdx = diaIdxHoy();
    html += '<div class="semana-selector">';
    DIAS_SEMANA.forEach(function(d, i){
      var isHoy = (i === hoyIdx);
      var isSel = (i === _diaSelIdx);
      html += '<button class="sd-btn' + (isSel ? " sel" : "") + '" onclick="window._selDia(' + i + ')">' +
        '<span class="sd-dia">' + d + '</span>' +
        (isHoy ? '<span class="sd-dot"></span>' : '') +
      '</button>';
    });
    html += '</div>';

    // ── Resumen de calorías (idéntico al de Inicio) ──
    html += renderResumenCard(_plan, _estado);

    // ── Comidas del día ──
    ((_plan && _plan.comidas) || []).forEach(function(comida, ci){
      var opIdx = _estado.opciones[ci] || 0;
      var op = (comida.opciones||[])[opIdx];
      html += comidaHTML(comida, ci, op, _estado, _alumno.id, fechaSel);
    });

    html += '<div style="padding:4px 16px 14px;">' +
      '<button id="btn-otra-comida" style="width:100%;min-height:48px;background:var(--surface);border:1px solid var(--border);border-radius:50px;color:var(--text);font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;">+ Registrar otra comida</button></div>';

    // ── Lo que comió fuera del plan ──
    if(_estado.extras.length){
      html += '<div class="nutri-comida-blk"><div class="ncb-head"><div class="ncb-icon">🍽️</div><div class="ncb-info"><div class="ncb-nombre">Otras comidas</div></div></div><div class="alimentos-lista">';
      _estado.extras.forEach(function(ex, exi){
        html += '<div class="ali-row">' +
          (ex.foto ? '<img src="' + ex.foto + '" style="width:36px;height:36px;border-radius:8px;object-fit:cover;flex-shrink:0;">' : '<div class="ali-check done"></div>') +
          '<div class="ali-body"><div class="ali-nombre">' + (ex.icono||"") + ' ' + ex.nombre + '</div></div>' +
          '<div class="ali-kcal">' + ex.calorias + '</div>' +
          '<button class="ali-swap-btn" onclick="window._quitarExtra(' + exi + ')" aria-label="Quitar">✕</button>' +
        '</div>';
      });
      html += '</div></div>';
    }

    // ── Suplementos ──
    if(_plan && _plan.suplementos && _plan.suplementos.length){
      html += '<div style="padding:0 16px 4px;">';
      html += '<div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:10px;">Suplementos 💊</div>';
      html += '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">';
      _plan.suplementos.forEach(function(sup){
        var tomado = _estado.suplementos[sup.id] === true;
        html += '<div onclick="window._toggleSuplemento(\'' + sup.id + '\')" style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;cursor:pointer;' +
          'background:' + (tomado ? 'rgba(52,199,89,0.08)' : 'var(--surface2)') + ';' +
          'border:1px solid ' + (tomado ? 'rgba(52,199,89,0.3)' : 'var(--border)') + ';">' +
          '<span style="font-size:22px;">' + (sup.icono||'💊') + '</span>' +
          '<div style="flex:1;">' +
            '<div style="font-size:14px;font-weight:700;color:var(--text);">' + sup.nombre + '</div>' +
            '<div style="font-size:11px;color:var(--text-muted);margin-top:1px;">' + (sup.instruccion||'') + '</div>' +
          '</div>' +
          '<div style="width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;' +
            'background:' + (tomado ? '#34C759' : 'var(--surface3)') + ';border:1px solid ' + (tomado ? '#34C759' : 'var(--border)') + ';">' +
            (tomado ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : '') +
          '</div>' +
        '</div>';
      });
      html += '</div></div>';
    }

    // ── Hidratación ──
    html += '<div style="padding:0 16px 4px;"><div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:10px;">Hidratación 💧</div>';
    html += '<div style="display:flex;gap:8px;flex-wrap:wrap;padding:4px 0;">';
    for(var wi=0; wi<8; wi++){
      var wFull = wi < _estado.agua;
      html += '<button onclick="window._toggleAgua(' + wi + ')" style="background:none;border:none;cursor:pointer;padding:2px;transition:transform .15s;" aria-label="Vaso ' + (wi+1) + '" aria-pressed="' + wFull + '">' +
        '<svg width="32" height="46" viewBox="0 0 32 46" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M6 3 L3 43 H29 L26 3 Z" stroke="' + (wFull?"rgba(0,160,220,0.7)":"rgba(0,0,0,0.18)") + '" stroke-width="1.5" fill="none" stroke-linejoin="round"/>' +
          (wFull ? '<path d="M7.5 22 L4.5 43 H27.5 L24.5 22 Z" fill="rgba(0,160,220,0.25)"/><path d="M7.3 20.5 L24.7 20.5 C24.7 20.5 25 22 16 22 C7 22 7.3 20.5 7.3 20.5Z" fill="rgba(0,160,220,0.4)"/>' : '') +
          '<line x1="9" y1="8" x2="7.5" y2="38" stroke="' + (wFull?"rgba(255,255,255,0.25)":"rgba(0,0,0,0.08)") + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '</svg>' +
      '</button>';
    }
    html += '</div>';
    html += '<div style="font-size:11px;color:var(--text-muted);margin-top:6px;">' + _estado.agua + ' de 8 vasos · ' + (_estado.agua * 0.25).toFixed(2).replace(/\.?0+$/, "").replace(".", ",") + ' litros</div></div>';

    html += '<input type="file" accept="image/*" capture="environment" id="ia-foto-input" style="display:none;">';

    html += '<div style="height:20px;"></div></div>';
    document.getElementById("page-nutricion").innerHTML = html;
    if(window.NutriUI && window.NutriUI.animarAnillos) window.NutriUI.animarAnillos();

    // ── Event delegation: toggle expand/collapse de comida ──
    // Se limpia el listener previo reemplazando el nodo con un clone
    var pageEl = document.getElementById("page-nutricion");
    var newPage = pageEl.cloneNode(true);
    pageEl.parentNode.replaceChild(newPage, pageEl);
    newPage.addEventListener("click", function(e){
      var toggle = e.target.closest(".ncb-toggle");
      if(toggle){
        var ci = parseInt(toggle.getAttribute("data-ci"), 10);
        _openMeals[ci] = !_openMeals[ci];
        window.init_nutricion();
        return;
      }
      var opCard = e.target.closest(".opcion-card");
      if(opCard && !e.target.closest(".ncb-toggle")){
        var ci2 = parseInt(opCard.getAttribute("data-ci"), 10);
        var oi  = parseInt(opCard.getAttribute("data-oi"), 10);
        window._elegirOpcion(ci2, oi);
        return;
      }
      var scanBtn = e.target.closest(".ncb-scan");
      if(scanBtn){
        window._abrirCamaraComida(parseInt(scanBtn.getAttribute("data-ci"), 10));
        return;
      }
    });

    document.getElementById("btn-otra-comida").addEventListener("click", abrirRegistroManual);

    // AI scan: la API Key vive en el backend, el navegador solo sube la foto
    var iaFotoInput = document.getElementById("ia-foto-input");
    if(iaFotoInput){
      iaFotoInput.addEventListener("change", function(e){
        var file = e.target.files[0];
        if(!file) return;
        _procesarFoodScanIA(file, _iaTargetCi);
        e.target.value = "";
      });
    }
  };

  // Guarda a qué comida (índice) corresponde la próxima foto tomada
  var _iaTargetCi = 0;
  window._abrirCamaraComida = function(ci){
    _iaTargetCi = ci;
    document.getElementById("ia-foto-input").click();
  };

  // ── FOOD VISION AI ───────────────────────────────────────
  // La API Key de OpenAI vive solo en el backend (Railway).
  // Aquí solo se sube la foto a db.escanearComidaIA() y se recibe
  // el resultado ya validado.
  //
  // ci: índice de la comida (Desayuno/Comida/Cena) a la que pertenece la
  // foto — viene del botón "Identificar con cámara" que el usuario tocó,
  // así que ya sabemos exactamente en qué apartado debe aparecer.
  function _procesarFoodScanIA(file, ci){
    _mostrarOverlayEscaneo(file);

    var reader = new FileReader();
    reader.onload = function(ev){
      var previewUrl = ev.target.result;

      window.db.escanearComidaIA(file)
        .then(function(result){
          result.fecha = _diasFecha[_diaSelIdx];
          result.foto_preview = previewUrl;
          result.id = "scan_" + Date.now();
          result.comida_idx = ci;

          // Auto-match: ¿coincide con alguna de las opciones de esta comida?
          var comida = _plan.comidas[ci];
          var matchIdx = comida ? _matchOpcionPorAlimentos(comida, result.alimentos||[]) : -1;
          result.match_opcion = matchIdx;
          if(matchIdx >= 0){
            _estado.opciones[ci] = matchIdx;
            var opMatch = comida.opciones[matchIdx];
            opMatch.alimentos.forEach(function(a, ai){ _estado.comidos[ci + "_" + ai] = true; });
          }

          window.db.saveFoodScan(_alumno.id, result);
          window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
          _ocultarOverlayEscaneo();
          window.mostrarToast(matchIdx >= 0
            ? "✅ Identificado como " + comida.opciones[matchIdx].nombre + " · " + (result.calorias||0) + " kcal"
            : "✅ Comida analizada · " + (result.calorias||0) + " kcal");
          window.init_nutricion();
        })
        .catch(function(err){
          console.error("Food Vision AI error:", err);
          _ocultarOverlayEscaneo();
          window.mostrarToast("❌ " + (err.message || "Error al analizar la foto"));
        });
    };
    reader.readAsDataURL(file);
  }

  // Compara los nombres detectados por la IA contra los ingredientes de
  // cada opción de la comida; devuelve el índice de la opción con más
  // coincidencias, o -1 si ninguna tiene al menos una coincidencia clara.
  function _matchOpcionPorAlimentos(comida, detectados){
    if(!comida.opciones || !detectados.length) return -1;
    var detLower = detectados.map(function(d){ return (d||"").toLowerCase(); });
    var mejorIdx = -1, mejorScore = 0;
    comida.opciones.forEach(function(op, oi){
      var score = 0;
      (op.alimentos||[]).forEach(function(a){
        var primerToken = (a.nombre||"").toLowerCase().split(" ")[0];
        if(primerToken.length < 3) return;
        if(detLower.some(function(d){ return d.indexOf(primerToken) >= 0 || primerToken.indexOf(d) >= 0; })) score++;
      });
      if(score > mejorScore){ mejorScore = score; mejorIdx = oi; }
    });
    return mejorScore >= 1 ? mejorIdx : -1;
  }

  // ── Animación de escaneo ─────────────────────────────────
  function _mostrarOverlayEscaneo(file){
    if(!document.getElementById("scan-anim-style")){
      var s = document.createElement("style");
      s.id = "scan-anim-style";
      s.textContent =
        "@keyframes scanLine{0%{top:6%}50%{top:92%}100%{top:6%}}" +
        "@keyframes scanPulse{0%,100%{transform:scale(1);opacity:.7}50%{transform:scale(1.15);opacity:1}}";
      document.head.appendChild(s);
    }
    var overlay = document.createElement("div");
    overlay.id = "scan-overlay";
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,5,5,0.94);z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;";
    var previewSrc = "";
    try{ previewSrc = URL.createObjectURL(file); }catch(e){}
    overlay.innerHTML =
      '<div style="position:relative;width:220px;height:220px;border-radius:24px;overflow:hidden;border:1px solid rgba(200,224,0,0.25);background:#111;">' +
        (previewSrc ? '<img src="' + previewSrc + '" style="width:100%;height:100%;object-fit:cover;opacity:.8;">' : '') +
        '<div style="position:absolute;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,#C8E000,transparent);box-shadow:0 0 12px #C8E000;animation:scanLine 1.6s ease-in-out infinite;"></div>' +
      '</div>' +
      '<div style="font-size:30px;animation:scanPulse 1.2s ease-in-out infinite;">🤖</div>' +
      '<div style="font-size:14px;font-weight:700;color:#FFF;">Identificando tu comida...</div>' +
      '<div style="font-size:12px;color:rgba(255,255,255,0.4);">Esto toma unos segundos</div>';
    document.body.appendChild(overlay);
  }
  function _ocultarOverlayEscaneo(){
    var ov = document.getElementById("scan-overlay");
    if(ov) ov.remove();
  }

  window._selDia = function(idx){
    _diaSelIdx = idx;
    _openMeals = {};
    window.init_nutricion();
  };

  window._toggleSuplemento = function(supId){
    if(!_estado.suplementos) _estado.suplementos = {};
    _estado.suplementos[supId] = _estado.suplementos[supId] === true ? false : true;
    window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
    window.init_nutricion();
  };

  window._toggleAgua = function(i){
    _estado.agua = (_estado.agua === i+1) ? i : i+1;
    window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
    window.mostrarMedallasNuevas(window.db.checkMedallas(_alumno.id));
    window.init_nutricion();
  };

  window._quitarExtra = function(exi){
    _estado.extras.splice(exi, 1);
    window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
    window.init_nutricion();
  };

  // ── REGISTRO MANUAL ──────────────────────────────────────
  // [nombre, kcal, proteína, carbos, grasas] por porción normal. Son valores aproximados.
  var COMUNES = [
    ["Huevo (1)",72,6,0,5],["Pechuga de pollo (120 g)",198,37,0,4],["Carne de res magra (120 g)",260,31,0,14],
    ["Pescado blanco (120 g)",125,27,0,2],["Atún al agua (1 lata)",130,29,0,1],["Arroz cocido (1 taza)",205,4,45,0],
    ["Papa cocida (1 mediana)",130,3,30,0],["Pasta cocida (1 taza)",220,8,43,1],["Lentejas (1 taza)",230,18,40,1],
    ["Fréjol (1 taza)",225,15,40,1],["Pan (1 rebanada)",80,3,15,1],["Arepa (1 mediana)",190,4,38,2],
    ["Avena (40 g)",150,5,27,3],["Plátano maduro cocido (1/2)",180,1,47,0],["Guineo (1)",105,1,27,0],["Manzana (1)",95,0,25,0],
    ["Aguacate (1/2)",160,2,9,15],["Queso fresco (30 g)",80,5,1,6],["Yogur natural (1 vaso)",150,8,12,8],
    ["Leche entera (1 vaso)",150,8,12,8],["Batido de proteína (1 medida)",120,24,3,2],["Maní (30 g)",170,7,5,14],
    ["Ensalada sin aderezo (1 plato)",40,2,8,0],["Aceite (1 cucharada)",120,0,0,14],["Hamburguesa (1)",500,25,40,26],
    ["Pizza (1 porción)",285,12,36,10],["Papas fritas (1 porción)",365,4,48,17],["Gaseosa (1 lata)",140,0,39,0],
    ["Cerveza (1 lata)",150,1,13,0],["Chocolate (30 g)",160,2,17,10]
  ];

  function abrirRegistroManual(){
    var campo = "width:100%;height:48px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:0 14px;color:var(--text);font-size:16px;font-family:inherit;box-sizing:border-box;";
    function num(id, txt){
      return '<label style="flex:1;min-width:0;font-size:12px;color:var(--text-secondary);">' + txt +
        '<input id="' + id + '" type="number" inputmode="decimal" min="0" placeholder="0" style="' + campo + 'margin-top:4px;padding:0 8px;text-align:center;"></label>';
    }
    var modal = document.createElement("div");
    modal.className = "modal-bottom";
    modal.innerHTML =
      '<div class="modal-bottom-sheet" role="dialog" aria-label="Registrar otra comida" style="max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;">' +
        '<div class="modal-handle"></div>' +
        '<div style="font-size:18px;font-weight:800;color:var(--text);margin-bottom:14px;">¿Qué más comiste?</div>' +
        '<input id="rm-nombre" autocomplete="off" aria-label="Alimento" placeholder="Escribe o elige de la lista" style="' + campo + '">' +
        '<div id="rm-lista" style="display:flex;gap:8px;overflow-x:auto;padding:12px 0;scrollbar-width:none;"></div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">' +
          '<span style="font-size:14px;color:var(--text);">Porciones</span>' +
          '<div style="display:flex;align-items:center;gap:14px;">' +
            '<button id="rm-menos" aria-label="Menos" style="width:44px;height:44px;border-radius:50%;border:none;background:var(--surface2);color:var(--text);font-size:20px;">−</button>' +
            '<strong id="rm-porc" style="min-width:28px;text-align:center;font-size:18px;color:var(--text);">1</strong>' +
            '<button id="rm-mas" aria-label="Más" style="width:44px;height:44px;border-radius:50%;border:none;background:var(--surface2);color:var(--text);font-size:20px;">+</button>' +
          '</div></div>' +
        '<div style="display:flex;gap:8px;">' + num("rm-kcal","Kcal") + num("rm-prot","Proteína g") + num("rm-carb","Carbos g") + num("rm-gras","Grasas g") + '</div>' +
        '<div style="font-size:12px;color:var(--text-secondary);margin:10px 0 16px;">Valores aproximados por porción. Cámbialos si tienes la etiqueta.</div>' +
        '<button id="rm-guardar" style="width:100%;height:52px;background:#C8E000;color:#1C1C1E;border:none;border-radius:50px;font-size:16px;font-weight:800;font-family:inherit;">Registrar</button>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener("click", function(e){ if(e.target === modal) modal.remove(); });
    function q(id){ return document.getElementById(id); }
    function sinTildes(t){ return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    var porc = 1;
    function lista(){
      var t = sinTildes(q("rm-nombre").value.trim());
      q("rm-lista").innerHTML = COMUNES.map(function(c, i){
        return t && sinTildes(c[0]).indexOf(t) === -1 ? "" :
          '<button class="rm-op" data-i="' + i + '" style="flex-shrink:0;min-height:40px;padding:0 14px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:13px;font-family:inherit;white-space:nowrap;">' + c[0] + '</button>';
      }).join("");
    }
    lista();
    q("rm-nombre").addEventListener("input", lista);
    q("rm-lista").addEventListener("click", function(e){
      var b = e.target.closest(".rm-op"); if(!b) return;
      var c = COMUNES[+b.getAttribute("data-i")];
      q("rm-nombre").value = c[0];
      ["rm-kcal","rm-prot","rm-carb","rm-gras"].forEach(function(id, i){ q(id).value = c[i+1]; });
    });
    function porciones(d){ porc = Math.min(10, Math.max(0.5, porc + d)); q("rm-porc").textContent = String(porc).replace(".", ","); }
    q("rm-menos").addEventListener("click", function(){ porciones(-0.5); });
    q("rm-mas").addEventListener("click", function(){ porciones(0.5); });
    q("rm-guardar").addEventListener("click", function(){
      function v(id){ return Math.round(Math.max(0, parseFloat(q(id).value) || 0) * porc); }
      var nombre = q("rm-nombre").value.trim(), kcal = v("rm-kcal");
      if(!nombre){ window.mostrarToast("Escribe qué comiste"); return; }
      if(!kcal || kcal > 5000){ window.mostrarToast("Revisa las calorías"); return; }
      _estado.extras.push({ nombre: nombre + (porc === 1 ? "" : " ×" + String(porc).replace(".", ",")), calorias: kcal, proteina: v("rm-prot"), carbos: v("rm-carb"), grasas: v("rm-gras") });
      window.db.saveNutricion(_alumno.id, _diasFecha[_diaSelIdx], _estado);
      modal.remove();
      window.mostrarToast("Registrado: " + kcal + " kcal");
      window.init_nutricion();
    });
  }

  // Versiones viejas guardaban aquí una clave privada: se borra
  localStorage.removeItem("fitapp_claude_api_key");
})();
