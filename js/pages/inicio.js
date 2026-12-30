// ════════════════════════════════════════════════════════════
// inicio.js — Page Home del alumno — Dark redesign
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  var FRASES = [
    "El único mal entrenamiento es el que no hiciste.",
    "Tu cuerpo puede. Es tu mente la que hay que convencer.",
    "Progreso, no perfección.",
    "Cada repetición te acerca a quien quieres ser.",
    "Disciplina es hacer lo que toca aunque no tengas ganas.",
    "No compitas con otros. Compite con quien eras ayer.",
    "Un día a la vez. Un rep a la vez.",
    "El dolor de hoy es la fuerza de mañana.",
    "Tus resultados son el reflejo de tu consistencia.",
    "Empieza despacio si hace falta. Pero empieza.",
    "La comodidad no construye músculos.",
    "Hoy te vas a agradecer haber entrenado.",
    "No hay atajos. Hay trabajo y tiempo.",
    "Tu mayor competencia está en el espejo.",
    "El gym no cambia tu vida. Tu decisión de ir sí.",
    "Sé el atleta que admiras.",
    "La constancia vence al talento que no trabaja.",
    "Pequeñas mejoras cada día = resultados enormes.",
    "El cuerpo que quieres está al otro lado de la excusa.",
    "Hoy es un gran día para mejorar."
  ];

  // ── NOTIFICACIONES ───────────────────────────────────────
  window.abrirNotificaciones = function(){
    var alumnoId = window.db.getAlumnoActual();
    var notas = window.db.getNotas(alumnoId);
    var modal = document.createElement('div');
    modal.className = 'modal-bottom';
    var itemsHTML = notas.length > 0 ?
      notas.slice().reverse().map(function(n){
        return '<div class="notif-item"><div class="notif-icon">📋</div>' +
          '<div><div style="font-size:14px;color:var(--text);line-height:1.4;">' + n.texto + '</div>' +
          '<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">' + n.fecha + '</div></div></div>';
      }).join('') :
      '<div style="text-align:center;padding:40px 0;color:var(--text-muted);font-size:14px;">Tu coach aún no te ha escrito</div>';
    modal.innerHTML =
      '<div class="modal-bottom-sheet">' +
      '<div class="modal-handle"></div>' +
      '<div class="modal-title">Notificaciones' +
        '<button class="modal-close-btn" onclick="this.closest(\'.modal-bottom\').remove()">×</button>' +
      '</div>' + itemsHTML + '</div>';
    modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
    document.body.appendChild(modal);
    window.db.marcarNotasLeidas(alumnoId);
    var punto = document.querySelector('#ah-btn-notif .badge-dot');
    if(punto) punto.remove();
  };

  // ── BÚSQUEDA ─────────────────────────────────────────────
  window.abrirBusqueda = function(){
    var modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:var(--bg);z-index:9999;overflow-y:auto;padding:calc(env(safe-area-inset-top, 0px) + 16px) 20px 20px;';
    modal.innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;">' +
        '<input id="search-input" class="search-input" style="font-size:16px;" placeholder="Buscar un ejercicio" autocomplete="off">' +
        '<button id="search-cerrar" style="min-height:44px;background:none;border:none;color:var(--accent-text);font-size:15px;font-weight:600;font-family:inherit;cursor:pointer;">Cerrar</button>' +
      '</div><div id="search-results"></div>';
    document.body.appendChild(modal);
    var inp = document.getElementById('search-input'), res = document.getElementById('search-results');
    document.getElementById('search-cerrar').addEventListener('click', function(){ modal.remove(); });
    inp.addEventListener('input', function(){ buscarEjercicio(inp.value.trim(), res); });
    res.addEventListener('click', function(e){
      var f = e.target.closest('[data-video]');
      if(f) window.abrirVideoPlayer(f.getAttribute('data-video'), f.getAttribute('data-nombre'));
    });
    inp.focus();
  };

  function buscarEjercicio(texto, res){
    if(texto.length < 2){ res.innerHTML = ''; return; }
    function plano(t){ return (t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    var q = plano(texto);
    var hallados = window.db.getEjercicios().filter(function(e){ return plano(e.nombre + ' ' + (e.grupo||'')).indexOf(q) !== -1; }).slice(0, 20);
    if(!hallados.length){
      res.innerHTML = '<div style="text-align:center;color:var(--text-secondary);padding:40px 0;">No encontré ese ejercicio.</div>';
      return;
    }
    res.innerHTML = hallados.map(function(e){
      return '<div class="search-result-row"' + (e.video_url ? ' role="button" data-video="' + e.video_url + '" data-nombre="' + e.nombre + '" style="cursor:pointer;"' : '') + '>' +
        '<div class="search-icon-box"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" stroke-width="1.5"><path d="M6 4v16M18 4v16M6 12h12"/></svg></div>' +
        '<div><div style="font-size:15px;color:var(--text);font-weight:600;">' + e.nombre + '</div>' +
        '<div style="font-size:13px;color:var(--text-secondary);">' + (e.grupo||'Ejercicio') + (e.video_url ? ' · Ver video' : '') + '</div></div>' +
      '</div>';
    }).join('');
  }

  function getFraseDelDia(){
    var inicio = new Date(new Date().getFullYear(), 0, 0);
    var diaAnio = Math.floor((new Date() - inicio) / 86400000);
    return FRASES[diaAnio % FRASES.length];
  }

  function saludoHora(){
    var h = new Date().getHours();
    if(h < 12) return "Buenos días";
    if(h < 19) return "Buenas tardes";
    return "Buenas noches";
  }

  function pad2(n){ return n < 10 ? "0"+n : ""+n; }

  // ── INIT ────────────────────────────────────────────────
  window.init_inicio = function(){
    var alumno = window.db.getAlumnoPorId(window.ALUMNO_ID);
    if(!alumno) return;
    // Onboarding primera vez
    if(window.mostrarBienvenidaPrimeraVez && window.mostrarBienvenidaPrimeraVez(alumno)) return;

    // Header
    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'>" +
        "<div class='ah-logo' id='ah-logo-btn' style='cursor:pointer;background:linear-gradient(135deg,#C8E000,#8FB200);border-radius:12px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(200,224,0,0.35);'>" +
          "<svg viewBox='0 0 24 24' fill='none' stroke='#1C1C1E' stroke-width='2.2' stroke-linecap='round' width='20' height='20'><path d='M6 4v16M18 4v16M6 12h12M2 7h4M18 7h4M2 17h4M18 17h4'/></svg>" +
        "</div>" +
        "<div class='ah-icons'>" +
          "<button class='ah-icon-btn' id='ah-btn-videos' aria-label='Videos' style='position:relative;'>" +
            "<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='var(--text-secondary)' stroke-width='2' stroke-linecap='round'><polygon points='23 7 16 12 23 17 23 7'/><rect x='1' y='5' width='15' height='14' rx='2'/></svg>" +
          "</button>" +
          "<button class='ah-icon-btn' id='ah-btn-busqueda' aria-label='Buscar' style='position:relative;'>" +
            "<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='var(--text-secondary)' stroke-width='2' stroke-linecap='round'><circle cx='11' cy='11' r='8'/><path d='M21 21l-4.35-4.35'/></svg>" +
          "</button>" +
          "<button class='ah-icon-btn' id='ah-btn-notif' aria-label='Mensajes de tu coach' style='position:relative;'>" +
            "<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='var(--text-secondary)' stroke-width='2' stroke-linecap='round'><path d='M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9'/><path d='M13.73 21a2 2 0 01-3.46 0'/></svg>" +
            (window.db.getNotas(alumno.id).some(function(n){ return !n.leida; }) ? "<span class='badge-dot'></span>" : "") +
          "</button>" +
          "<div class='ah-avatar' id='ah-avatar-btn' role='button' aria-label='Mi perfil' style='overflow:hidden;position:relative;'>" +
            "<span id='ah-avatar-initials'>" + (alumno.nombre||"?").charAt(0) + (alumno.apellido?alumno.apellido[0]:"") + "</span>" +
            "<img id='ah-avatar-img' src='' style='display:none;position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;border-radius:50%;'>" +
          "</div>" +
        "</div>" +
      "</div>";

    document.getElementById("ah-avatar-btn").addEventListener("click", function(){ window.irAPagina("perfil"); });
    var savedPhoto = localStorage.getItem("fitapp_avatar_" + alumno.id);
    if(savedPhoto){
      document.getElementById("ah-avatar-initials").style.display = "none";
      var ahImg = document.getElementById("ah-avatar-img");
      ahImg.src = savedPhoto;
      ahImg.style.display = "block";
    }

    var rutina   = window.db.getRutinaPorId(alumno.rutina_id);
    var registros= window.db.getRegistros(alumno.id);
    var hoy      = new Date();
    var diaRutina= window.db.diaDeRutina(rutina, window.db.fechaHoy());
    // Si hoy cambió de sesión en Entrena, manda esa
    var cambio = localStorage.getItem("fitapp_rutina_override_" + alumno.id + "_" + window.db.fechaHoy());
    if(cambio !== null && rutina && rutina.dias[+cambio]) diaRutina = rutina.dias[+cambio];

    var page = document.getElementById("page-inicio");

    var fechaHoyStr = window.db.fechaHoy();
    var hechoHoy = registros.some(function(r){ return r.fecha === fechaHoyStr; });
    var racha2 = window.db.calcularRacha ? window.db.calcularRacha(alumno.id) : 0;
    var nutriHoy = window.db.getNutricion(alumno.id, fechaHoyStr);
    var planObj  = window.db.getPlanPorId(alumno.plan_alimentacion_id);
    nutriHoy.scans = window.db.getFoodScans(alumno.id, fechaHoyStr);
    var kcalHoy2 = Math.round(window.NutriUI.calcularTotalesDia(planObj, nutriHoy).kcal);
    var pasosHoy = (function(){
      var d = new Date();
      var fechaISO = d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
      // Fuente primaria: Supabase (misma que agenda y cardio)
      var prog = window.db.getProgresoDiario(alumno.id, fechaISO);
      if(prog && prog.pasos > 0) return prog.pasos;
      // Fallback: localStorage
      var k = d.getFullYear()+""+pad2(d.getMonth()+1)+""+pad2(d.getDate());
      try{ var dp=JSON.parse(localStorage.getItem("fitapp_pasos_"+alumno.id+"_"+k)||"null"); return dp?(dp.pasos||0):0; }catch(e){ return 0; }
    })();

    var DIAS_ES = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
    var MESES_ES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
    var hoyDate = new Date();
    var fechaLegible = DIAS_ES[hoyDate.getDay()] + ", " + hoyDate.getDate() + " de " + MESES_ES[hoyDate.getMonth()];

    var html = "<div style='padding:20px 0 40px;'>";

    // ── SALUDO ─────────────────────────────────────────
    html += "<div class='anim-fade-up d0' style='padding:0 20px 24px;'>" +
      "<div style='font-size:13px;font-weight:600;color:var(--text-muted);margin-bottom:4px;'>" + saludoHora() + " · " + fechaLegible + "</div>" +
      "<div style='font-size:26px;font-weight:900;color:var(--text);letter-spacing:-0.8px;line-height:1.2;'>" + alumno.nombre + " 👋</div>" +
      (racha2 > 0 ? "<div style='display:inline-flex;align-items:center;gap:6px;margin-top:8px;background:rgba(200,224,0,0.1);border:1px solid rgba(200,224,0,0.2);border-radius:50px;padding:5px 12px;'>" +
        "<span style='font-size:14px;'>🔥</span>" +
        "<span style='font-size:12px;font-weight:700;color:var(--accent-text);'>" + racha2 + (racha2 === 1 ? " entreno" : " entrenos seguidos") + "</span>" +
      "</div>" : "") +
    "</div>";

    // ── Strip 7 días de la semana con fechas reales ──────
    (function(){
      var hoyD    = new Date();
      var hoyStr  = window.db.fechaHoy();
      var diaSem  = hoyD.getDay();
      var diffLun = (diaSem + 6) % 7;
      var labels  = ["L","M","X","J","V","S","D"];
      html += "<div class='anim-fade-up d1' style='display:flex;gap:0;padding:0 20px 16px;'>";
      for(var wi = 0; wi < 7; wi++){
        var d = new Date(hoyD);
        d.setDate(hoyD.getDate() - diffLun + wi);
        var f = d.getFullYear() + "-" + pad2(d.getMonth()+1) + "-" + pad2(d.getDate());
        var dayNum   = d.getDate();
        var isHoy    = f === hoyStr;
        var tieneEnt = registros.some(function(r){ return r.fecha === f; });
        html += "<div class='dia-strip-item' data-fecha='" + f + "' style='flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;'>" +
          "<div style='font-size:10px;font-weight:600;color:" + (isHoy ? "var(--accent-text)" : "var(--text-muted)") + ";text-transform:uppercase;letter-spacing:0.5px;'>" + labels[wi] + "</div>" +
          "<div class='dia-strip-circulo' style='width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;" +
            (isHoy
              ? "background:#C8E000;color:#1C1C1E;font-weight:900;"
              : tieneEnt
                ? "background:rgba(90,128,0,0.12);color:var(--accent-text);font-weight:700;border:1.5px solid rgba(90,128,0,0.3);"
                : "background:var(--surface);color:var(--text-muted);font-weight:600;border:1px solid var(--border);") +
            "font-size:13px;'>" + dayNum + "</div>" +
          (tieneEnt && !isHoy ? "<div style='width:5px;height:5px;border-radius:50%;background:#C8E000;opacity:0.6;'></div>" : "<div style='width:5px;height:5px;'></div>") +
        "</div>";
      }
      html += "</div><div id='detalle-dia-home' hidden style='margin:0 20px 14px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px;'></div>";
    })();

    // ── Entreno de hoy ───────────────────────────────────
    if(diaRutina && diaRutina.tipo !== "descanso"){
      var hechoHoyT = registros.some(function(r){ return r.fecha === fechaHoyStr; });
      html += "<div class='anim-fade-up d2' style='margin:0 20px 16px;background:" + (hechoHoyT ? "rgba(48,209,88,0.08)" : "var(--surface)") + ";border:1.5px solid " + (hechoHoyT ? "rgba(48,209,88,0.25)" : "var(--border)") + ";border-radius:20px;padding:18px 16px;cursor:pointer;' id='btn-ir-rutina'>" +
        "<div style='display:flex;align-items:center;gap:14px;'>" +
          "<div style='width:46px;height:46px;border-radius:14px;background:" + (hechoHoyT ? "rgba(48,209,88,0.15)" : "rgba(200,224,0,0.12)") + ";display:flex;align-items:center;justify-content:center;flex-shrink:0;'>" +
            (hechoHoyT
              ? "<svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='#30D158' stroke-width='2.5' stroke-linecap='round'><polyline points='20 6 9 17 4 12'/></svg>"
              : "<svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='#C8E000' stroke-width='2' stroke-linecap='round'><path d='M6 4v16M18 4v16M6 12h12M2 7h4M18 7h4M2 17h4M18 17h4'/></svg>") +
          "</div>" +
          "<div style='flex:1;min-width:0;'>" +
            "<div style='font-size:11px;font-weight:700;color:" + (hechoHoyT ? "#30D158" : "var(--accent-text)") + ";text-transform:uppercase;letter-spacing:0.8px;margin-bottom:3px;'>" + (hechoHoyT ? "Completado" : "Hoy") + "</div>" +
            "<div style='font-size:17px;font-weight:800;color:var(--text);letter-spacing:-0.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" + diaRutina.nombre + "</div>" +
            "<div style='font-size:12px;color:var(--text-muted);margin-top:2px;'>" + (diaRutina.ejercicios||[]).length + " ejercicios" + (hechoHoyT ? " · ¡Listo!" : " · Toca para empezar") + "</div>" +
          "</div>" +
          "<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='var(--text-muted)' stroke-width='2' stroke-linecap='round'><polyline points='9 18 15 12 9 6'/></svg>" +
        "</div>" +
      "</div>";
    } else {
      html += "<div style='margin:0 20px 16px;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:18px 16px;'>" +
        "<div style='font-size:14px;line-height:1.5;color:var(--text-secondary);'>" + (rutina ? "Hoy te toca descansar. El músculo crece mientras te recuperas." : "Tu coach está preparando tu rutina. Cuando esté lista, la verás aquí.") + "</div>" +
      "</div>";
    }

    // ── Grid de secciones ────────────────────────────────
    var SECCIONES = [
      { tab:"agenda",    icono:"🏋️", nombre:"Entrenar",       color:"#C8E000" },
      { tab:"nutricion", icono:"🥗", nombre:"Nutrición",      color:"#30D158" },
      { tab:"evolucion", icono:"📊", nombre:"Progreso",       color:"#0A84FF" },
      { tab:"habitos",   icono:"🌿", nombre:"Hábitos",        color:"#BF5AF2" }
    ];
    html += "<div class='anim-fade-up d3' style='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 20px 10px;'>";
    SECCIONES.forEach(function(s){
      html += "<div class='home-sec-tile' data-tab='" + s.tab + "' style='background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:18px 16px;cursor:pointer;touch-action:manipulation;'>" +
        "<div style='font-size:28px;margin-bottom:10px;'>" + s.icono + "</div>" +
        "<div style='font-size:15px;font-weight:800;color:var(--text);letter-spacing:-0.2px;'>" + s.nombre + "</div>" +
        "<div style='width:28px;height:3px;border-radius:99px;background:" + s.color + ";margin-top:8px;'></div>" +
      "</div>";
    });
    html += "</div>";
    // Cardio/Pasos — tile ancho
    html += "<div class='home-sec-tile anim-fade-up d4' data-tab='cardio' style='display:flex;align-items:center;gap:14px;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:16px 18px;margin:0 20px 20px;cursor:pointer;touch-action:manipulation;'>" +
      "<div style='font-size:28px;'>👟</div>" +
      "<div style='flex:1;'>" +
        "<div style='font-size:15px;font-weight:800;color:var(--text);'>Cardio y Pasos</div>" +
        "<div style='font-size:12px;color:var(--text-muted);margin-top:2px;'>Hoy: <strong style='color:var(--accent-text);'>" + (pasosHoy > 0 ? (pasosHoy > 999 ? (Math.round(pasosHoy/100)/10)+"k" : pasosHoy) + " pasos" : "Sin registrar aún") + "</strong></div>" +
      "</div>" +
      "<div style='width:28px;height:3px;border-radius:99px;background:#5AC8FA;'></div>" +
    "</div>";

    // ── Mini stats ───────────────────────────────────────
    var fsObj = window.calcularFitScore ? window.calcularFitScore(alumno.id, window.db.fechaHoy()) : null;
    html += "<div class='anim-fade-up d5' style='display:flex;gap:8px;margin:0 20px 20px;'>";
    html += "<div style='flex:1;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px;text-align:center;cursor:pointer;' id='mini-fitscore'>" +
      "<div style='font-size:22px;font-weight:900;color:var(--accent-text);letter-spacing:-1px;'>" + (fsObj ? Math.round(fsObj.total) : "—") + "</div>" +
      "<div style='font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-top:3px;'>FitScore</div>" +
    "</div>";
    html += "<div style='flex:1;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px;text-align:center;cursor:pointer;' id='mini-kcal'>" +
      "<div style='font-size:22px;font-weight:900;color:var(--text);letter-spacing:-1px;'>" + (kcalHoy2 > 0 ? kcalHoy2 : "—") + "</div>" +
      "<div style='font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-top:3px;'>Kcal hoy</div>" +
    "</div>";
    html += "<div style='flex:1;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px;text-align:center;cursor:pointer;' id='mini-pasos'>" +
      "<div style='font-size:22px;font-weight:900;color:var(--text);letter-spacing:-1px;'>" + (pasosHoy > 999 ? (Math.round(pasosHoy/100)/10)+"k" : (pasosHoy > 0 ? pasosHoy : "—")) + "</div>" +
      "<div style='font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-top:3px;'>Pasos</div>" +
    "</div>";
    html += "</div>";

    // ── Frase motivacional ───────────────────────────────
    html += "<div style='padding:0 20px 8px;text-align:center;'>" +
      "<div style='font-size:12px;color:var(--text-muted);font-style:italic;line-height:1.6;'>&ldquo;" + getFraseDelDia() + "&rdquo;</div>" +
    "</div>";

    html += "</div>";

    page.innerHTML = html;

    // ── Logo btn ─────────────────────────────────────────
    var ahLogo = document.getElementById("ah-logo-btn");
    if(ahLogo) ahLogo.addEventListener("click", function(){ window.irAPagina("inicio"); });

    // ── Header buttons ────────────────────────────────────
    var ahVideos = document.getElementById("ah-btn-videos");
    if(ahVideos) ahVideos.addEventListener("click", function(){ window.irAPagina("videos"); });
    var ahBusq = document.getElementById("ah-btn-busqueda");
    if(ahBusq) ahBusq.addEventListener("click", function(){ window.abrirBusqueda(); });
    var ahNotif = document.getElementById("ah-btn-notif");
    if(ahNotif) ahNotif.addEventListener("click", function(){ window.abrirNotificaciones(); });

    // ── Ir a rutina ──────────────────────────────────────
    var btnRutina = document.getElementById("btn-ir-rutina");
    if(btnRutina) btnRutina.addEventListener("click", function(){ window.irAPagina("agenda"); });

    // ── Tiles de sección ─────────────────────────────────
    document.querySelectorAll(".home-sec-tile").forEach(function(tile){
      tile.addEventListener("click", function(){ window.irAPagina(this.getAttribute("data-tab")); });
    });

    // ── Mini stats ────────────────────────────────────────
    var mFs = document.getElementById("mini-fitscore");
    if(mFs) mFs.addEventListener("click", function(){ window.irAPagina("evolucion"); });
    var mKc = document.getElementById("mini-kcal");
    if(mKc) mKc.addEventListener("click", function(){ window.irAPagina("nutricion"); });
    var mPa = document.getElementById("mini-pasos");
    if(mPa) mPa.addEventListener("click", function(){ window.irAPagina("cardio"); });

    // ── Días de la semana: clic muestra detalle ──────────
    document.querySelectorAll(".dia-strip-item").forEach(function(el){
      el.addEventListener("click", function(){
        var fecha = this.getAttribute("data-fecha");
        // Resetear todos los círculos
        document.querySelectorAll(".dia-strip-item .dia-strip-circulo").forEach(function(c){
          c.style.outline = "none";
        });
        // Resaltar el seleccionado
        var circulo = this.querySelector(".dia-strip-circulo");
        if(circulo) circulo.style.outline = "2px solid #C8E000";
        // Mostrar detalle del día
        var detalle = document.getElementById("detalle-dia-home");
        detalle.hidden = false;
        var regsDelDia = window.db.getRegistros(window.ALUMNO_ID).filter(function(r){ return r.fecha === fecha; });
        var nutDelDia  = window.db.getNutricion(window.ALUMNO_ID, fecha);
        nutDelDia.scans = window.db.getFoodScans(window.ALUMNO_ID, fecha);
        var kcalDia = Math.round(window.NutriUI.calcularTotalesDia(planObj, nutDelDia).kcal);
        var contenido = "";
        if(regsDelDia.length){
          contenido += regsDelDia.map(function(r){ return '<div style="font-size:13px;font-weight:600;color:var(--text);">✅ ' + r.sesion_nombre + (r.duracion_min ? ' · ' + r.duracion_min + ' min' : '') + '</div>'; }).join("");
        } else {
          contenido += '<div style="font-size:13px;color:var(--text-muted);">Sin entrenamiento este día</div>';
        }
        if(kcalDia > 0) contenido += '<div style="font-size:12px;color:var(--accent-text);font-weight:600;margin-top:6px;">' + kcalDia + ' kcal registradas</div>';
        detalle.innerHTML = '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">' + new Date(fecha + "T12:00").toLocaleDateString("es", { weekday:"long", day:"numeric", month:"long" }) + '</div>' + contenido;
      });
    });
  };
})();
