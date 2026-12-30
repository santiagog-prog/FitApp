// ════════════════════════════════════════════════════════════
// fitscore.js — Motor de cálculo del FitScore diario (0–100)
// Factores: nutrición, actividad, hábitos, entrenos, agua
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }
  function score(actual, objetivo, peso){
    if(!objetivo || objetivo <= 0) return 0;
    return clamp(actual / objetivo, 0, 1) * peso;
  }

  window.calcularFitScore = function(alumnoId, fecha){
    fecha = fecha || window.db.fechaHoy();
    var alumno   = window.db.getAlumnoPorId(alumnoId);
    if(!alumno) return null;

    var plan      = window.db.getPlanPorId ? window.db.getPlanPorId(alumno.plan_alimentacion_id) : null;
    var nutricion = window.db.getNutricion(alumnoId, fecha);
    var progreso  = window.db.getProgresoDiario(alumnoId, fecha);
    var registros = window.db.getRegistros(alumnoId);
    var habitos   = window.db.getHabitos(alumnoId);
    var checks    = window.db.getHabitoChecks(alumnoId);
    var diaChecks = (checks[fecha] || {});

    // ── NUTRICIÓN (30 pts) ───────────────────────────────────
    var calObj  = plan ? plan.calorias_objetivo : 2000;
    var protObj = plan && plan.macros ? plan.macros.proteina : 150;
    // Misma suma que ven Nutrición e Inicio
    var tot = window.NutriUI.calcularTotalesDia(plan, Object.assign({}, nutricion, { scans:window.db.getFoodScans(alumnoId, fecha) }));
    var calActual = tot.kcal, protActual = tot.prot;

    var puntosCal  = score(calActual,  calObj  * 0.85, 12); // llegar al 85% del objetivo ya es bueno
    var puntosProteina = score(protActual, protObj * 0.85, 10);
    var puntosPlan  = Object.keys(nutricion.comidos || {}).filter(function(k){ return nutricion.comidos[k] === true; }).map(function(k){ return k.split("_")[0]; }).filter(function(k,i,a){ return a.indexOf(k) === i; }).length;
    var puntosPlanN = Math.min(8, puntosPlan * 2);
    var nutricionScore = Math.round(puntosCal + puntosProteina + puntosPlanN);

    // ── ACTIVIDAD / PASOS (25 pts) ───────────────────────────
    var pasosObj = window.db.metaDe(alumnoId, "pasos");
    var pasosActual = progreso.pasos || 0;
    // También sumar pasos del cardio.js si existe
    try {
      var cardioKey = "fitapp_pasos_" + alumnoId + "_" + fecha.replace(/-/g,"");
      var cardioRaw = localStorage.getItem(cardioKey);
      if(cardioRaw){
        var cardioData = JSON.parse(cardioRaw);
        var cp = typeof cardioData === "object" ? (cardioData.pasos||0) : (Number(cardioData)||0);
        if(!isNaN(cp)) pasosActual = Math.max(pasosActual, cp);
      }
    } catch(e){}
    var actividadScore = Math.round(score(pasosActual, pasosObj, 25));

    // ── HIDRATACIÓN (15 pts) ─────────────────────────────────
    // El agua se guarda en vasos de 250 ml
    var hidratacionScore = Math.round(score((nutricion.agua || 0) * 250, window.db.metaDe(alumnoId, "agua"), 15));

    // ── HÁBITOS (15 pts) ────────────────────────────────────
    var habitosTotal  = habitos.length;
    var habitosMarcados = habitos.filter(function(h){ return diaChecks[h.id]; }).length;
    var habitosScore = habitosTotal > 0 ? Math.round(score(habitosMarcados, habitosTotal, 15)) : 8;

    // ── ENTRENO (15 pts) ─────────────────────────────────────
    var entrenoHoy = registros.filter(function(r){ return r.fecha === fecha; });
    var entrenoScore = entrenoHoy.length > 0 ? 15 : 0;

    var total = clamp(nutricionScore + actividadScore + hidratacionScore + habitosScore + entrenoScore, 0, 100);

    var scoreObj = {
      total:        total,
      fecha:        fecha,
      factores: {
        nutricion:    nutricionScore,
        actividad:    actividadScore,
        hidratacion:  hidratacionScore,
        habitos:      habitosScore,
        entreno:      entrenoScore
      }
    };

    var previo = window.db.getFitScore(alumnoId, fecha);
    if(!previo || JSON.stringify(previo.factores) !== JSON.stringify(scoreObj.factores)) window.db.saveFitScore(alumnoId, fecha, scoreObj);
    return scoreObj;
  };

})();
