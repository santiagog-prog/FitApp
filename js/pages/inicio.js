// ════════════════════════════════════════════════════════════
// inicio.js — Inicio del alumno
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";


  // ── NOTIFICACIONES ───────────────────────────────────────
  window.abrirNotificaciones = function(){
    var alumnoId = window.db.getAlumnoActual();
    var notas = window.db.getNotas(alumnoId);
    var modal = document.createElement('div');
    modal.className = 'modal-bottom';
    var itemsHTML = notas.length > 0 ?
      notas.slice().reverse().map(function(n){
        return '<div class="notif-item"><div class="notif-icon"></div>' +
          '<div><div style="font-size:14px;color:var(--text);line-height:1.4;">' + n.texto + '</div>' +
          '<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">' + n.fecha + '</div></div></div>';
      }).join('') :
      '<div style="text-align:center;padding:40px 0;color:var(--text-muted);font-size:14px;">Todavía no hay mensajes</div>';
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
    if(!alumno.auto && window.mostrarBienvenidaPrimeraVez && window.mostrarBienvenidaPrimeraVez(alumno)) return;

    // Header
    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'>" +
        "<div class='ah-logo' id='ah-logo-btn' style='cursor:pointer;background:linear-gradient(135deg,var(--accent),#8FB200);border-radius:12px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(var(--accent-rgb),0.35);'>" +
          "<svg viewBox='0 0 24 24' fill='none' stroke='#1C1C1E' stroke-width='2.2' stroke-linecap='round' width='20' height='20'><path d='M6 4v16M18 4v16M6 12h12M2 7h4M18 7h4M2 17h4M18 17h4'/></svg>" +
        "</div>" +
        "<div class='ah-icons'>" +
          "<button class='ah-icon-btn' id='ah-btn-ayuda' aria-label='Preguntar' style='position:relative;color:var(--text-secondary)'>" + window.icono("chat", 19) + "</button>" +
          "<button class='ah-icon-btn' id='ah-btn-notif' aria-label='Mensajes' style='position:relative;'>" +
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
      "<div style='font-size:26px;font-weight:900;color:var(--text);letter-spacing:-0.8px;line-height:1.2;'>" + alumno.nombre + "</div>" +
      (racha2 > 0 ? "<div style='display:inline-flex;align-items:center;gap:6px;margin-top:8px;background:rgba(var(--accent-rgb),0.1);border:1px solid rgba(var(--accent-rgb),0.2);border-radius:50px;padding:5px 12px;'>" +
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
              ? "background:var(--accent);color:#1C1C1E;font-weight:900;"
              : tieneEnt
                ? "background:rgba(90,128,0,0.12);color:var(--accent-text);font-weight:700;border:1.5px solid rgba(90,128,0,0.3);"
                : "background:var(--surface);color:var(--text-muted);font-weight:600;border:1px solid var(--border);") +
            "font-size:13px;'>" + dayNum + "</div>" +
          (tieneEnt && !isHoy ? "<div style='width:5px;height:5px;border-radius:50%;background:var(--accent);opacity:0.6;'></div>" : "<div style='width:5px;height:5px;'></div>") +
        "</div>";
      }
      html += "</div><div id='detalle-dia-home' hidden style='margin:0 20px 14px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px;'></div>";
    })();

    // ── Semana en la que suele dejarlo: se le baja la vara ──
    var intake = window.db.getDato(alumno.id, "intake") || {};
    var semana = alumno.fecha_inicio ? Math.floor((new Date(fechaHoyStr) - new Date(alumno.fecha_inicio))/6048e5) + 1 : 0;
    if(alumno.auto && intake.semana_critica && semana === +intake.semana_critica && !/^Nunca/.test(intake.cuando_deja||"")){
      html += "<div style='margin:0 20px 12px;background:rgba(255,149,0,0.1);border:1px solid rgba(255,149,0,0.3);border-radius:20px;padding:16px;'>" +
        "<div style='font-size:15px;font-weight:800;color:var(--text);'>Aquí es donde sueles parar</div>" +
        "<div style='font-size:13px;line-height:1.45;color:var(--text-secondary);margin-top:4px;'>Esta semana basta con los 3 primeros ejercicios. También cuenta.</div></div>";
    }
    // ── Entreno de hoy ───────────────────────────────────
    function min(d){ return d.minutos || Math.round(d.ejercicios.reduce(function(t,e){ return t + (e.series||3)*(40 + (e.descanso_seg||60))/60; }, 4)); }
    if(diaRutina && diaRutina.tipo !== "descanso"){
      html += hechoHoy
        ? "<button class='hm' id='btn-ir-rutina'><small>Hoy</small><h2>Entreno hecho</h2><small style='margin-top:6px'>" + diaRutina.nombre + "</small></button>"
        : "<button class='hm hm-hoy' id='btn-ir-rutina'><small>Hoy</small><h2>" + diaRutina.nombre + "</h2><span class='hm-pie'><small>" + min(diaRutina) + " min<br>" + diaRutina.ejercicios.length + " ejercicios</small><span class='hm-ir'>Empezar</span></span></button>";
    } else {
      var prox = null;
      for(var k=1; k<8 && rutina && !prox; k++){
        var fx = new Date(hoy); fx.setDate(hoy.getDate()+k);
        var dx = window.db.diaDeRutina(rutina, window.db.fechaDe(fx));
        if(dx && dx.tipo !== "descanso") prox = { dia:dx, cuando:k === 1 ? "Mañana" : DIAS_ES[fx.getDay()] };
      }
      html += "<button class='hm' id='btn-ir-rutina'><small>Hoy</small><h2>" + (rutina ? "Descanso" : "Tu rutina está en camino") + "</h2>" + (prox ? "<small style='margin-top:6px'>" + prox.cuando + ": " + prox.dia.nombre + "</small>" : "") + "</button>";
    }

    // ── Asesor ───────────────────────────────────────────
    var cons = window.Asesor.prioridad(window.Asesor.datos());
    html += "<button class='hm' id='btn-asesor'><small>Tu asesor</small><h2>" + cons[0] + "</h2><small style='margin-top:6px'>" + cons[1] + "</small></button>";

    // ── Comida de hoy ────────────────────────────────────
    var metaK = planObj ? planObj.calorias_objetivo : 0, comidos = nutriHoy.comidos || {};
    var hora = pad2(hoy.getHours()) + ":" + pad2(hoy.getMinutes());
    var sigue = planObj && ((planObj.comidas||[]).filter(function(c){ return c.hora >= hora; })[0] || planObj.comidas[0]);
    var plato = sigue && sigue.opciones[(nutriHoy.opciones||{})[planObj.comidas.indexOf(sigue)] || 0];
    html += "<button class='hm home-sec-tile' data-tab='nutricion'><span class='hm-cab'><span><small>" + (sigue ? sigue.nombre : "Tu comida") + "</small><h2>" + (plato ? (/^Opci/.test(plato.nombre) ? "Ver opciones" : plato.nombre) : "Anota lo que comes") + "</h2></span>" +
      "<span style='text-align:right'><b>" + kcalHoy2.toLocaleString("es-EC") + "</b><small>" + (metaK ? "de " + (+metaK).toLocaleString("es-EC") + " kcal" : "kcal hoy") + "</small></span></span>" +
      (metaK ? "<div class='hm-barra'><i style='width:" + Math.min(100, kcalHoy2/metaK*100) + "%'></i></div>" : "") + "</button>";

    // ── Camino de 8 semanas ──────────────────────────────
    var total = rutina ? rutina.dias.filter(function(d){ return d.tipo !== "descanso"; }).length * (rutina.duracion_semanas||8) : 0;
    if(total){
      var hechos = Math.min(total, registros.length);
      html += "<button class='hm home-sec-tile' data-tab='evolucion'><span class='hm-cab'><span><small>Tu plan</small><h2>" + (rutina.duracion_semanas||8) + " semanas</h2></span><span style='text-align:right'><b>" + hechos + "</b><small>de " + total + " entrenos</small></span></span>" +
        "<div class='hm-barra'><i style='width:" + hechos/total*100 + "%'></i></div></button>";
    }
    var habs = window.db.getHabitos ? window.db.getHabitos(alumno.id) : [];
    html += "<div class='hm-dos'><button class='hm home-sec-tile' data-tab='cardio'><small id='pasos-et'>" + (window.Pasos.activo() ? "Pasos, contando" : "Pasos") + "</small><b id='pasos-inicio'>" + pasosHoy.toLocaleString("es-EC") + "</b><small>de " + window.db.metaDe(alumno.id, "pasos").toLocaleString("es-EC") + "</small></button>" +
      "<button class='hm home-sec-tile' data-tab='habitos'><small>Hábitos</small><b>" + (habs.length || "Crear") + "</b></button></div>";

    if(window.Avisos) html += window.Avisos.tarjeta();
    html += "</div>";

    page.innerHTML = html;
    if(window.Avisos) window.Avisos.enlazar(page);

    // ── Logo btn ─────────────────────────────────────────
    var ahLogo = document.getElementById("ah-logo-btn");
    if(ahLogo) ahLogo.addEventListener("click", function(){ window.irAPagina("inicio"); });

    // ── Header buttons ────────────────────────────────────
    document.getElementById("ah-btn-ayuda").addEventListener("click", window.Ayuda.abrir);
    window.Ayuda.revisar();
    var ahNotif = document.getElementById("ah-btn-notif");
    if(ahNotif) ahNotif.addEventListener("click", function(){ window.abrirNotificaciones(); });

    document.getElementById("btn-asesor").addEventListener("click", window.Asesor.abrir);
    // ── Ir a rutina ──────────────────────────────────────
    var btnRutina = document.getElementById("btn-ir-rutina");
    if(btnRutina) btnRutina.addEventListener("click", function(){ window.irAPagina("agenda"); });

    // ── Tiles de sección ─────────────────────────────────
    document.querySelectorAll(".home-sec-tile").forEach(function(tile){
      tile.addEventListener("click", function(){ window.irAPagina(this.getAttribute("data-tab")); });
    });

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
        if(circulo) circulo.style.outline = "2px solid var(--accent)";
        // Mostrar detalle del día
        var detalle = document.getElementById("detalle-dia-home");
        detalle.hidden = false;
        var regsDelDia = window.db.getRegistros(window.ALUMNO_ID).filter(function(r){ return r.fecha === fecha; });
        var nutDelDia  = window.db.getNutricion(window.ALUMNO_ID, fecha);
        nutDelDia.scans = window.db.getFoodScans(window.ALUMNO_ID, fecha);
        var kcalDia = Math.round(window.NutriUI.calcularTotalesDia(planObj, nutDelDia).kcal);
        var contenido = "";
        if(regsDelDia.length){
          contenido += regsDelDia.map(function(r){ return '<div style="font-size:13px;font-weight:600;color:var(--text);">' + r.sesion_nombre + (r.duracion_min ? ' · ' + r.duracion_min + ' min' : '') + '</div>'; }).join("");
        } else {
          contenido += '<div style="font-size:13px;color:var(--text-muted);">Sin entrenamiento este día</div>';
        }
        if(kcalDia > 0) contenido += '<div style="font-size:12px;color:var(--accent-text);font-weight:600;margin-top:6px;">' + kcalDia + ' kcal registradas</div>';
        detalle.innerHTML = '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">' + new Date(fecha + "T12:00").toLocaleDateString("es", { weekday:"long", day:"numeric", month:"long" }) + '</div>' + contenido;
      });
    });
  };
})();
