// ════════════════════════════════════════════════════════════
// mas.js — Pestaña "Perfil" y los accesos que van en Entrena, Nutrición y Progreso
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function svgIcon(tipo){
    if(tipo === "bell") return window.icono("campana", 20);
    if(tipo === "plato") return window.icono("plato", 20);
    if(tipo === "check") return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var icons = {
      camera:   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
      target:   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
      building: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 22V12h6v10"/></svg>',
      users:    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
      video:    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
      person:   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
      chat:     '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
      shoe:     '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 18l1.5-4.5 3-1.5 3 3 4.5-6L17 13l3 1-1 4H2z"/></svg>',
      edit:     '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>'
    };
    return icons[tipo] || icons.person;
  }

  function fila(icono, color, titulo, id, valor){
    return '<button class="gl-f" id="' + id + '"><span class="gl-i" style="background:' + color + '">' + svgIcon(icono) + '</span><span class="gl-x">' + titulo + '</span>' +
      (valor ? '<span class="gl-v">' + window.IOS.esc(valor) + '</span>' : '') + window.IOS.FL + '</button>';
  }
  function grupo(titulo, filas){ filas = filas.filter(Boolean); return filas.length ? '<section class="gl">' + (titulo ? '<div class="gl-t">' + titulo + '</div>' : '') + '<div class="gl-c">' + filas.join("") + '</div></section>' : ''; }

  // Cada acceso vive en la sección donde se usa
  function irA(p){ return function(){ window.irAPagina(p); }; }
  function porque(cual){ return function(){
    var id = window.ALUMNO_ID, a = window.db.getAlumnoPorId(id), i = window.db.getDato(id, "intake") || {}, mc = window.db.getDato(id, "mi_comida"), G = window.FITAPP_GEN, plan = window.db.getPlanPorId(a.plan_alimentacion_id);
    if(mc && mc.plan && plan && plan.id === mc.plan.id) i = Object.assign({}, i, { comida:mc.r, alergias:mc.r.alergias });
    var l = cual === "rutina" ? G.porqueRutina(i, window.db.getRutinaPorId(a.rutina_id)) : G.porqueComida(i, plan, i.gasto_estimado);
    window.IOS.hoja("<h1>" + (cual === "rutina" ? "Esta rutina es para ti" : "Este menú es para ti") + "</h1><p class='sub'>Sale de lo que respondiste.</p>" + G.porqueHTML(l), { titulo:"Por qué", alta:true });
  }; }
  var ABRE = {
    "mas-btn-pqr":porque("rutina"), "mas-btn-pqc":porque("comida"),
    "mas-btn-tecnica":irA("videos"), "mas-btn-cardio":irA("cardio"), "mas-btn-fotos":irA("fotos"), "mas-btn-editar":irA("editar"), "mas-btn-medidas":function(){ window.Cuerpo.abrir(); },
    "mas-btn-gimnasio":function(){ window.Gimnasios.abrir(); }, "mas-btn-comida":function(){ window.Comida.encuesta(); }, "mas-btn-gustos":function(){ window.Gustos.abrir(); }, "mas-btn-cambio":function(){ window.Cambio.abrir(); },
    // Rehacer el plan: el diagnóstico abre con sus respuestas de antes ya marcadas
    "mas-btn-plan":function(){
      var id = window.ALUMNO_ID;
      try { sessionStorage.setItem("fitapp_diag", JSON.stringify(Object.assign(window.db.getDato(id, "intake") || {}, { comida:(window.db.getDato(id, "mi_comida")||{}).r, sin_aparatos:(window.Gimnasios.mio()||{}).faltan }))); } catch(e){}
      location.href = "../intake.html?cambiar=1";
    }
  };
  document.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[id^='mas-btn-']"); if(b && ABRE[b.id]) ABRE[b.id](); });
  window.Accesos = { html:function(lugar){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID) || {};
    if(lugar === "entrena") return window.Gimnasios.tarjeta(true) + grupo("Tu entrenamiento", [
      a.auto && window.db.getRutinaPorId(a.rutina_id) && fila("check", "#1D1F1B", "Por qué esta rutina", "mas-btn-pqr"),
      fila("video", "#B23A2E", "Ejercicios por músculo", "mas-btn-tecnica"),
      a.auto && fila("target", "#5B7300", "Cambiar mi entreno", "mas-btn-plan"),
      fila("shoe", "#B3365B", "Pasos y cardio", "mas-btn-cardio") ]);
    if(lugar === "nutricion") return grupo("", [ a.auto && window.db.getPlanPorId(a.plan_alimentacion_id) && fila("check", "#1D1F1B", "Por qué este menú", "mas-btn-pqc"), fila("plato", "#8A6A1F", "Cambiar cómo como", "mas-btn-comida") ]);
    var f = window.db.getFotos(window.ALUMNO_ID).length, cx = window.Cambio.figuras();
    return "<button class='mc' id='mas-btn-cambio'><span><small>Mi cambio</small><b>" + (cx ? "Mira a dónde vas" : "Tu cambio") + "</b><em>Abrir</em></span>" + (cx ? "<i><img alt='' src='" + cx[0] + "'><img alt='' src='" + cx[1] + "'></i>" : "") + "</button><div class='mc-2'><button id='mas-btn-fotos'>" + svgIcon("camera") + "<b>Fotos de progreso</b><small>" + (f ? f + (f === 1 ? " foto" : " fotos") : "Toma la primera") + "</small></button><button id='mas-btn-medidas'>" + svgIcon("person") + "<b>Peso y medidas</b><small>Tu cuerpo, por partes</small></button></div>";
  } };

  window.init_mas = function(){
    var alumno = window.db.getAlumnoPorId(window.ALUMNO_ID) || {}, gymInfo = window.db.getGymInfo() || {}, E = window.IOS.esc;
    document.getElementById("app-header").innerHTML = "<div class='ah-top'><div class='ah-logo-area'><div class='ah-wordmark'>Perfil</div></div><div class='ah-icons'></div></div>";
    var foto = null; try { foto = localStorage.getItem("fitapp_avatar_" + alumno.id); } catch(e){}
    var wa = String(gymInfo.whatsapp || "").replace(/\D/g,""), propio = !wa;
    if(propio) wa = String(window.db.config.WHATSAPP_COACH || "").replace(/\D/g,"");
    var avisos = window.Avisos ? window.Avisos.texto() : "";

    var html = '<div style="padding:14px 0 30px">' +
      '<section class="gl"><div class="gl-c"><button class="gl-f gl-yo" id="mas-btn-perfil">' +
        (foto ? '<img class="av-g" alt="" src="' + foto + '">' : '<span class="av-g">' + E((alumno.nombre || "?").charAt(0).toUpperCase()) + '</span>') +
        '<span class="gl-x"><b>' + E(((alumno.nombre||"") + " " + (alumno.apellido||"")).trim()) + '</b><small>Código ' + E(alumno.codigo || "") + '</small></span>' + window.IOS.FL + '</button></div></section>' +
      grupo("", [
        fila("edit", "#62665E", "Mis datos y altura", "mas-btn-editar"),
        window.Avisos && fila("bell", "#D9582B", "Mis alarmas", "mas-btn-avisos", avisos.length < 16 ? avisos : ""),
        gymInfo.whatsapp && fila("video", "#7A5B2B", "Mi técnica enviada", "mas-btn-videos")
      ]) +
      window.Gimnasios.tarjeta(true) +
      grupo("Ayuda", [
        fila("chat", "#1F5FBF", "Preguntar", "mas-btn-preg"),
        gymInfo.activo && !alumno.auto && fila("building", "#2E7D43", "Horarios y clases", "mas-btn-gym"),
        wa && fila("chat", "#2E7D43", propio ? "Dar mi opinión" : "Hablar con mi coach", "mas-btn-coach")
      ]) +
      '<section class="gl"><div class="gl-c"><button class="gl-f rojo" id="mas-btn-salir">Cerrar sesión</button></div></section></div>';
    document.getElementById("page-mas").innerHTML = html;

    function al(id, fn){ var el = document.getElementById(id); if(el) el.addEventListener("click", fn); }
    [["perfil","perfil"],["gym","gym"]].forEach(function(x){ al("mas-btn-" + x[0], function(){ window.irAPagina(x[1]); }); });
    al("mas-btn-preg", window.Ayuda.abrir);
    al("mas-btn-avisos", function(){ window.Avisos.abrir(); });
    al("mas-btn-videos", window._abrirHistorialVideos);
    al("mas-btn-coach", function(){
      window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(propio ? "Hola, estoy probando FitApp. Mi opinión: " : "¡Hola! Tengo una consulta sobre mi entrenamiento."), "_blank", "noopener");
    });
    al("mas-btn-salir", function(){ if(confirm("¿Cerrar sesión?")){ window.db.clearSesion(); location.href = "../index.html"; } });
  };

  window._abrirHistorialVideos = function(){
    var alumnoId = window.db.getAlumnoActual();
    var videos = window.db.getDato(alumnoId, "videos_tecnica") || [];

    var modal = document.createElement("div");
    modal.className = "modal-bottom";
    var itemsHtml = videos.length ? videos.slice().reverse().map(function(v){
      return '<div style="padding:14px 0;border-bottom:0.5px solid var(--border);display:flex;justify-content:space-between;align-items:center;">' +
        '<div>' +
          '<div style="font-size:14px;font-weight:600;color:var(--text);">' + v.ejercicio + '</div>' +
          '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">' + v.fecha + ' · ' + (v.hora||"") + ' · ' + (v.tamano_mb||"?") + ' MB</div>' +
        '</div>' +
        '<span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:99px;background:' + (v.revisado?"rgba(52,199,89,0.12)":"rgba(255,149,0,0.12)") + ';color:' + (v.revisado?"#34C759":"#FF9500") + ';">' + (v.revisado?"Revisado":"Pendiente") + '</span>' +
      '</div>';
    }).join("") : '<div style="text-align:center;padding:30px 0;color:var(--text-muted);font-size:13px;">Aún no has enviado videos de técnica.</div>';

    modal.innerHTML =
      '<div class="modal-bottom-sheet">' +
      '<div class="modal-handle"></div>' +
      '<div style="font-size:18px;font-weight:700;color:var(--text);margin-bottom:16px;">Mis videos de técnica</div>' +
      itemsHtml +
      '<button id="modal-close-videos" style="width:100%;height:48px;background:var(--surface2);color:var(--text-muted);border:none;border-radius:50px;font-size:14px;font-family:inherit;cursor:pointer;margin-top:16px;">Cerrar</button>' +
      '</div>';
    modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
    document.body.appendChild(modal);
    var closeBtn = document.getElementById("modal-close-videos");
    if(closeBtn) closeBtn.addEventListener("click", function(){ modal.remove(); });
  };
})();
