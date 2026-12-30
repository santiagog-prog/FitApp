// ════════════════════════════════════════════════════════════
// mas.js — Pestaña "Más"
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function svgIcon(tipo){
    if(tipo === "bell") return window.icono("campana", 20);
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

  function itemRow(icono, color, titulo, sub, id){
    return '<button id="' + id + '" style="display:flex;align-items:center;gap:14px;width:100%;background:var(--surface);border-radius:16px;padding:16px;margin-bottom:10px;border:1px solid var(--border);cursor:pointer;text-align:left;font-family:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent;">' +
      '<div style="width:46px;height:46px;border-radius:12px;background:' + color + '1A;color:' + color + ';display:flex;align-items:center;justify-content:center;flex-shrink:0;">' + svgIcon(icono) + '</div>' +
      '<div style="flex:1;">' +
        '<div style="font-size:15px;font-weight:600;color:var(--text);margin-bottom:2px;">' + titulo + '</div>' +
        '<div style="font-size:12px;color:var(--text-muted);">' + sub + '</div>' +
      '</div>' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>' +
    '</button>';
  }

  window.init_mas = function(){
    var alumno  = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var gymInfo = window.db.getGymInfo();

    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'>" +
        "<div class='ah-logo-area'><div class='ah-wordmark'>Más</div></div>" +
        "<div class='ah-icons'></div>" +
      "</div>";

    var html = '<div style="padding:16px 0 80px;">';

    // Foto de perfil real
    var fotos = (window.db.getFotos && alumno) ? window.db.getFotos(alumno.id) : [];
    var fotoUrl = fotos.length ? fotos[fotos.length-1].url : null;
    var avatarHtml = fotoUrl
      ? '<img src="'+fotoUrl+'" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2.5px solid var(--accent);flex-shrink:0;">'
      : '<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#C8E000,#5A8000);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:#1C1C1E;flex-shrink:0;">'+(alumno && alumno.nombre ? alumno.nombre.charAt(0).toUpperCase() : "S")+'</div>';

    html += '<div style="display:flex;align-items:center;gap:14px;padding:0 20px 20px;">' +
      avatarHtml +
      '<div style="flex:1;">' +
        '<div style="font-size:17px;font-weight:700;color:var(--text);">' + (alumno ? alumno.nombre + " " + (alumno.apellido||"") : "—") + '</div>' +
        '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Código: <strong style="color:var(--accent-text);">' + (alumno ? alumno.codigo : "—") + '</strong></div>' +
        (gymInfo && gymInfo.nombre ? '<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">'+gymInfo.nombre+'</div>' : '') +
      '</div>' +
      '<button id="mas-btn-salir" style="padding:6px 14px;background:rgba(255,59,48,0.08);border:1px solid rgba(255,59,48,0.2);border-radius:99px;color:#FF3B30;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">Salir</button>' +
    '</div>';

    html += '<div style="padding:0 20px;">';

    // Sección: Yo
    html += '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Yo</div>';
    html += itemRow("person",   "#0A84FF", "Mi perfil",         "Datos personales y preferencias",      "mas-btn-perfil");
    if(alumno && alumno.auto) html += itemRow("target", "#6F8C00", "Cambiar mi plan", "Otros días, otro lugar u otra meta", "mas-btn-plan");
    html += itemRow("camera",   "#0A84FF", "Fotos de progreso", "Sube tu foto semanal",                 "mas-btn-fotos");
    html += itemRow("edit",     "#8E44AD", "Editar perfil",     "Nombre, altura, edad y peso",   "mas-btn-editar");

    if(window.Avisos) html += itemRow("bell", "#6F8C00", "Avisos", window.Avisos.texto(), "mas-btn-avisos");

    // Sección: Actividad
    html += '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin:16px 0 8px;">Actividad</div>';
    html += itemRow("target",   "#FF9500", "Hábitos",           "Marca tus hábitos diarios",            "mas-btn-habitos");
    html += itemRow("shoe",     "#5AC8FA", "Cardio y pasos",    "Registra tus pasos y sesiones",        "mas-btn-cardio");
    html += itemRow("video", "#FF6B5B", "Videos de ejercicios", "Cómo hacer cada uno", "mas-btn-tecnica");
    if(gymInfo && gymInfo.whatsapp) html += itemRow("video", "#FF6B5B", "Videos de técnica", "Historial enviado a tu coach", "mas-btn-videos");

    // Sección: Ayuda. Con entrenador, le escribe a él; sin entrenador, a quien hace la app
    var wa = String((gymInfo && gymInfo.whatsapp) || "").replace(/\D/g,""), propio = !wa;
    if(propio) wa = String(window.db.config.WHATSAPP_COACH || "").replace(/\D/g,"");
    html += '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin:16px 0 8px;">Ayuda</div>';
    html += itemRow("chat", "#0A84FF", "Preguntar", "Sobre tu rutina o tu comida", "mas-btn-preg");
    if(gymInfo && gymInfo.activo) html += itemRow("building", "#34C759", "Mi gimnasio", gymInfo.nombre || "Horarios y clases", "mas-btn-gym");
    if(wa) html += itemRow("chat", "#25D366", propio ? "Dar mi opinión" : "Hablar con mi coach", propio ? "Dinos qué falla o qué falta" : "Por WhatsApp", "mas-btn-coach");

    html += '</div></div>';

    document.getElementById("page-mas").innerHTML = html;

    // Event listeners
    function nav(id, pagina){ var el=document.getElementById(id); if(el) el.addEventListener("click",function(){ window.irAPagina(pagina); }); }
    nav("mas-btn-perfil",  "perfil");
    nav("mas-btn-fotos",   "fotos");
    nav("mas-btn-editar",  "editar");
    nav("mas-btn-habitos", "habitos");
    nav("mas-btn-cardio",  "cardio");
    nav("mas-btn-tecnica", "videos");
    nav("mas-btn-gym",     "gym");

    document.getElementById("mas-btn-preg").addEventListener("click", window.Ayuda.abrir);
    var btnAv = document.getElementById("mas-btn-avisos");
    if(btnAv) btnAv.addEventListener("click", function(){ window.Avisos.abrir(); });

    var btnVideos = document.getElementById("mas-btn-videos");
    if(btnVideos) btnVideos.addEventListener("click", window._abrirHistorialVideos);

    var btnCoach = document.getElementById("mas-btn-coach");
    if(btnCoach) btnCoach.addEventListener("click", function(){
      window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(propio ? "Hola, estoy probando FitApp. Mi opinión: " : "¡Hola! Tengo una consulta sobre mi entrenamiento."), "_blank", "noopener");
    });

    // Rehacer el plan: el diagnóstico abre con sus respuestas de antes ya marcadas
    var btnPlan = document.getElementById("mas-btn-plan");
    if(btnPlan) btnPlan.addEventListener("click", function(){
      try { sessionStorage.setItem("fitapp_diag", JSON.stringify(window.db.getDato(alumno.id, "intake") || {})); } catch(e){}
      location.href = "../intake.html?cambiar=1";
    });

    var btnSalir = document.getElementById("mas-btn-salir");
    if(btnSalir){
      btnSalir.addEventListener("click", function(){
        if(confirm("¿Cerrar sesión?")){
          window.db.clearSesion();
          location.href = "../index.html";
        }
      });
    }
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
