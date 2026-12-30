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

  // ── LO QUE SE MUEVE ──────────────────────────────────────
  // Los anillos y números arrancan en cero una vez por apertura; después solo se mueven desde donde estaban
  var ANI = [], antes = {}, primera = true, cuadro = 0, calma = matchMedia("(prefers-reduced-motion:reduce)");
  function vuelta(a){ return a.m ? Math.min(100, a.v/a.m*100) : 0; }
  function sube(el, de, a){
    var t0 = performance.now(); if(de === a || calma.matches){ el.textContent = a.toLocaleString("es-EC"); return; }
    (function f(t){ var x = Math.min(1, Math.max(0, (t-t0)/900)), y = 1 - Math.pow(1-x, 4); el.textContent = Math.round(de + (a-de)*y).toLocaleString("es-EC"); if(x < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }
  function anillo(page, a){ var c = page.querySelector(".an-a[data-k='" + a.k + "']"), v = vuelta(a); if(c){ c.style.strokeDashoffset = 100 - v; c.style.opacity = v ? 1 : 0; } }
  function pinta(page){ ANI.forEach(function(a){ var c = page.querySelector(".an-a[data-k='" + a.k + "']"); c.style.transition = "none"; c.style.strokeDashoffset = 100 - vuelta({ v:antes[a.k]||0, m:a.m }); c.style.opacity = antes[a.k] ? 1 : 0; }); }
  function mueve(page){ void page.offsetWidth; page.querySelectorAll(".an-a").forEach(function(c){ c.style.transition = ""; }); ANI.forEach(function(a){ anillo(page, a); sube(page.querySelector("[data-v='" + a.k + "']"), antes[a.k]||0, a.v); antes[a.k] = a.v; }); }
  function pasosVivos(){
    var b = document.getElementById("btn-pasos"); if(!b || !b.offsetParent) return;
    var a = ANI[2], v = window.Pasos.hoy(); window.Pasos.pinta(b);
    if(a && v !== a.v){ a.v = antes.pasos = v; document.getElementById("pasos-inicio").textContent = v.toLocaleString("es-EC"); anillo(document.getElementById("page-inicio"), a); }
  }
  document.addEventListener("fitapp:pasos", pasosVivos); setInterval(pasosVivos, 1000);
  // Los ejercicios de hoy pasan uno tras otro
  function pase(caja, l){
    var v = caja.querySelector("video"), n = caja.querySelector(".hv-n"), bs = caja.parentNode.querySelectorAll(".hv-b i"), i = -1, mio = ++cuadro;
    if(calma.matches) return;
    function sigue(){
      if(mio !== cuadro || !v.isConnected) return;
      if(!v.offsetParent || document.hidden){ setTimeout(sigue, 800); return; }
      i = (i+1) % l.length; var d = window.Demo.de(l[i].nombre);
      bs.forEach(function(b, k){ b.className = k < i ? "ya" : k === i ? "va" : ""; });
      n.textContent = l[i].nombre; v.poster = d.foto; v.src = d.url; v.muted = true; v.loop = true;
      v.ontimeupdate = function(){ if(v.currentTime > 2.05) v.currentTime = 0; };
      var p = v.play(); if(p && p.catch) p.catch(function(){}); // con ahorro de batería queda la foto
      setTimeout(sigue, 4400);
    }
    sigue();
  }
  function vivo(page, l){
    var caja = page.querySelector(".hv-v"), hi = page.querySelector(".hi");
    cuadro++; pinta(page); pasosVivos();
    function arranca(){ if(!hi.isConnected) return; hi.classList.remove("quieto"); mueve(page); if(caja) pase(caja, l); }
    if(!primera) return arranca();
    primera = false; hi.classList.add("entra","quieto");
    ANI.forEach(function(a){ page.querySelector("[data-v='" + a.k + "']").textContent = "0"; });
    if(window.FITAPP_LISTA) arranca(); else document.addEventListener("fitapp:lista", arranca, { once:true });
  }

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
    var DIAS_ES = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
    var MESES_ES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
    var hoyDate = new Date();
    var fechaLegible = DIAS_ES[hoyDate.getDay()] + ", " + hoyDate.getDate() + " de " + MESES_ES[hoyDate.getMonth()];

    var html = "<div class='hi' style='padding:14px 0 40px;'>";
    html += "<div class='hi-s'><small>" + fechaLegible + "</small><h1>" + saludoHora() + ", " + window.IOS.esc((alumno.nombre||"").split(" ")[0]) + "</h1>" + (racha2 > 1 ? "<span>" + racha2 + " entrenos seguidos</span>" : "") + "</div>";

    var parte = { cab:html }; function corta(k){ parte[k] = html; html = ""; } html = "";
    // ── Strip 7 días de la semana con fechas reales ──────
    (function(){
      var hoyD    = new Date();
      var hoyStr  = window.db.fechaHoy();
      var diaSem  = hoyD.getDay();
      var diffLun = (diaSem + 6) % 7;
      var labels  = ["L","M","X","J","V","S","D"];
      html += "<div style='display:flex;gap:0;padding:0 20px 16px;'>";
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

    corta("semana"); html += window.Sueno.tarjeta(); corta("sueno");
    // ── ANILLOS DE HOY ───────────────────────────────────
    var metaK = planObj ? +planObj.calorias_objetivo || 0 : 0, metaP = window.db.metaDe(alumno.id, "pasos");
    var lunes = new Date(hoy); lunes.setDate(hoy.getDate() - (hoy.getDay()+6)%7); var desdeL = window.db.fechaDe(lunes);
    var porSem = rutina ? rutina.dias.filter(function(d){ return d.tipo !== "descanso"; }).length : 0, estaSem = registros.filter(function(x){ return x.fecha >= desdeL && x.fecha <= fechaHoyStr; }).length;
    var pasosHoy = window.Pasos.hoy();
    ANI = [{ k:"entreno", c:"#A9BE00", n:"Entrenos", v:estaSem, m:porSem, u:porSem ? "de " + porSem + " esta semana" : "esta semana", ir:"agenda" }, { k:"comida", c:"#1D1F1B", n:"Comida", v:kcalHoy2, m:metaK, u:metaK ? "de " + metaK.toLocaleString("es-EC") + " kcal" : "kcal", ir:"nutricion" }, { k:"pasos", c:"#8E9488", n:"Pasos", v:pasosHoy, m:metaP, u:"de " + metaP.toLocaleString("es-EC"), ir:"cardio" }];
    html += "<section class='an' aria-label='Tu día'><div class='an-f'><svg viewBox='0 0 120 120' aria-hidden='true'>" + ANI.map(function(a, k){ var R = 53 - k*14; return "<g fill='none' stroke='" + a.c + "' stroke-width='11.500' stroke-linecap='round' transform='rotate(-90 60 60)'><circle cx='60' cy='60' r='" + R + "' opacity='.16'/><circle cx='60' cy='60' r='" + R + "' pathLength='100' class='an-a' data-k='" + a.k + "'/></g>"; }).join("") + "</svg><div class='an-l'>" +
      ANI.map(function(a){ return "<button class='home-sec-tile' data-tab='" + a.ir + "'><i style='background:" + a.c + "'></i><small>" + a.n + "</small><b data-v='" + a.k + "'" + (a.k === "pasos" ? " id='pasos-inicio'" : "") + ">" + a.v.toLocaleString("es-EC") + "</b><small>" + a.u + "</small></button>"; }).join("") + "</div></div>" +
      "<button class='pv' id='btn-pasos'><i></i><span><b></b><small></small></span><em>Activar</em></button></section>";

    corta("anillos");
    // ── LA BASE: ejercicio, comida, descanso y hábitos ──
    var habs = window.db.getHabitos(alumno.id) || [], habOk = (window.db.getHabitosCompletadosHoy(alumno.id, fechaHoyStr) || []).length, su = window.Sueno.resumen();
    function pilar(k, t, d, x, ok, attr){ return "<button class='pi" + (ok ? " ok" : "") + "' " + attr + " style='background-image:url(../assets/fotos/" + k + ".webp)'><b>" + t + "</b><span>" + window.IOS.esc(d) + "</span><small>" + window.IOS.esc(x) + "</small></button>"; }
    html += "<h2 class='pi-t'>Tu base</h2><section class='pi-g'>" +
      pilar("ejercicio", "Ejercicio", hechoHoy ? "Hecho" : diaRutina && diaRutina.tipo !== "descanso" ? diaRutina.nombre : "Hoy descansas", porSem ? estaSem + " de " + porSem + " esta semana" : "Ver mi semana", hechoHoy, "data-pi='agenda'") +
      pilar("comida", "Alimentación", metaK ? kcalHoy2.toLocaleString("es-EC") + " kcal" : "Anota lo que comes", metaK ? "de " + metaK.toLocaleString("es-EC") : "Con foto o escáner", metaK && kcalHoy2 >= metaK*.9, "data-pi='nutricion'") +
      pilar("descanso", "Descanso", su[0], su[1], window.Sueno.horas() >= 7, "data-pi='sueno'") +
      pilar("habitos", "Hábitos", habs.length ? habOk + " de " + habs.length + " hoy" : "Crea el primero", habs.length ? "Toca para marcar" : "Agua, leer, estirar", habs.length && habOk >= habs.length, "data-pi='habitos'") + "</section>";

    corta("base");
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
    var visto = diaRutina && diaRutina.tipo !== "descanso" ? diaRutina.ejercicios.filter(function(e){ return window.Demo.de(e.nombre); }) : [];
    if(diaRutina && diaRutina.tipo !== "descanso"){
      html += hechoHoy
        ? "<button class='hm' id='btn-ir-rutina'><small>Hoy</small><h2>Entreno hecho</h2><small style='margin-top:6px'>" + diaRutina.nombre + "</small></button>"
        : visto.length ? "<button class='hm hv' id='btn-ir-rutina'><span class='hv-v'><video muted playsinline webkit-playsinline preload='none' disablepictureinpicture tabindex='-1' poster='" + window.Demo.de(visto[0].nombre).foto + "'></video><span class='hv-n'>" + visto[0].nombre + "</span></span><span class='hv-b'>" + visto.map(function(){ return "<i></i>"; }).join("") + "</span><small>Tu entreno de hoy</small><h2>" + diaRutina.nombre + "</h2><span class='hm-pie'><small>" + min(diaRutina) + " min, " + diaRutina.ejercicios.length + " ejercicios</small><span class='hm-ir'>Empezar</span></span></button>"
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

    corta("entreno"); html += window.Gimnasios.tarjeta(); corta("gym");
    if(window.Avisos) html += window.Avisos.tarjeta(); corta("avisos");

    // ── Comida que sigue: comerla o cambiarla sin salir de aquí ──
    var comidos = nutriHoy.comidos || {}, hace2 = window.db.fechaHoy() && new Date(hoy - 72e5), hora = hace2.getDate() !== hoy.getDate() ? "00:00" : pad2(hace2.getHours()) + ":" + pad2(hace2.getMinutes());
    function platoDe(k){ return planObj.comidas[k].opciones[(nutriHoy.opciones||{})[k] || 0]; }
    var faltan = planObj ? planObj.comidas.map(function(c, k){ return k; }).filter(function(k){ var p = platoDe(k); return p && !(p.alimentos||[]).every(function(_, x){ return comidos[k + "_" + x] === true || (nutriHoy.reemplazos||{})[k + "_" + x]; }); }) : [];
    var sig = faltan.filter(function(k){ return (planObj.comidas[k].hora || "") >= hora; })[0]; if(sig === undefined) sig = faltan[faltan.length-1];
    if(sig !== undefined){
      var co = planObj.comidas[sig], pl = platoDe(sig);
      html += "<section class='hm cm'><button class='cm-t home-sec-tile' data-tab='nutricion'><small>" + co.nombre + (co.hora ? ", " + co.hora : "") + "</small><h2>" + window.Platos.nombre(pl) + "</h2><small>" + window.FITAPP_GEN.texto(pl.alimentos) + ". " + (pl.calorias_total||0) + " kcal</small></button><div class='cm-b'>" + (window.Gustos.tiene(pl.nombre) ? "<button class='rc-v' data-receta='" + sig + "_" + ((nutriHoy.opciones||{})[sig] || 0) + "'>" + window.icono("chef", 20) + "Cómo se hace</button>" : "") + "<button id='cm-ya'>Ya lo comí</button></div>" +
        "<div class='cm-l'>" + ((co.opciones||[]).length > 1 ? "<button id='cm-otro'>Cambiar plato</button>" : "") + "<button id='cm-gu'>No me gusta</button><button data-escaner>Escanear</button></div></section>";
    } else html += "<button class='hm home-sec-tile' data-tab='nutricion'><small>Tu comida</small><h2>" + (planObj ? "Hoy ya comiste todo" : "Anota lo que comes") + "</h2></button>";
    corta("comida"); html += window.Ayuda.tarjeta(); corta("ayuda");
    var agua = nutriHoy.agua || 0;
    html += "<section class='hm ag'><span><small>Agua</small><h2 id='ag-t'>" + agua + " de 8 vasos</h2></span><button id='ag-mas' aria-label='Sumar un vaso de agua'><svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.400' stroke-linecap='round'><path d='M12 5v14M5 12h14'/></svg></button><div class='ag-v'>" + [0,1,2,3,4,5,6,7].map(function(k){ return "<i class='" + (k < agua ? "si" : "") + "'></i>"; }).join("") + "</div></section>";

    html += window.Metas.tarjeta();

    // ── Asesor ───────────────────────────────────────────
    var cons = window.Asesor.prioridad(window.Asesor.datos());
    html += "<button class='hm' id='btn-asesor'><small>Tu asesor</small><h2>" + cons[0] + "</h2><small style='margin-top:6px'>" + cons[1] + "</small></button>";

    // ── Camino de 8 semanas ──────────────────────────────
    var total = rutina ? rutina.dias.filter(function(d){ return d.tipo !== "descanso"; }).length * (rutina.duracion_semanas||8) : 0;
    if(total){
      var hechos = Math.min(total, registros.length);
      html += "<button class='hm home-sec-tile' data-tab='evolucion'><span class='hm-cab'><span><small>Tu plan</small><h2>" + (rutina.duracion_semanas||8) + " semanas</h2></span><span style='text-align:right'><b>" + hechos + "</b><small>de " + total + " entrenos</small></span></span>" +
        "<div class='hm-barra'><i style='width:" + hechos/total*100 + "%'></i></div></button>";
    }
    corta("resto");
    // El ojo entra arriba a la izquierda y casi todo se mira en las dos primeras pantallas:
    // primero lo que toca hacer, luego cómo vas, y al final lo de consultar
    html = ["cab","sueno","entreno","comida","anillos","semana","base","gym","ayuda","avisos","resto"].map(function(k){ return parte[k]; }).join("") + "</div>";

    page.innerHTML = html;
    if(window.Avisos) window.Avisos.enlazar(page);
    vivo(page, visto || []);
    var otro = document.getElementById("cm-otro"), ya = document.getElementById("cm-ya");
    var gu = document.getElementById("cm-gu"); if(gu) gu.addEventListener("click", function(){ window.Gustos.plato(pl, sig); });
    if(otro) otro.addEventListener("click", function(){ window.Platos.abrir(planObj, alumno.id, fechaHoyStr, sig, window.init_inicio); });
    if(ya) ya.addEventListener("click", function(){
      var n = window.db.getNutricion(alumno.id, fechaHoyStr); n.comidos = n.comidos || {};
      (pl.alimentos||[]).forEach(function(_, x){ if(!(n.reemplazos||{})[sig + "_" + x]) n.comidos[sig + "_" + x] = true; });
      window.db.saveNutricion(alumno.id, fechaHoyStr, n); if(navigator.vibrate) navigator.vibrate(12);
      window.mostrarToast(co.nombre + " anotado"); window.init_inicio();
    });
    document.getElementById("ag-mas").addEventListener("click", function(){
      var n = window.db.getNutricion(alumno.id, fechaHoyStr); if((n.agua||0) >= 8){ window.mostrarToast("Ya tomaste tus 8 vasos"); return; }
      n.agua = (n.agua||0) + 1; window.db.saveNutricion(alumno.id, fechaHoyStr, n); if(navigator.vibrate) navigator.vibrate(12);
      document.getElementById("ag-t").textContent = n.agua + " de 8 vasos"; page.querySelectorAll(".ag-v i")[n.agua-1].className = "si";
      window.mostrarMedallasNuevas(window.db.checkMedallas(alumno.id));
    });
    document.getElementById("btn-pasos").addEventListener("click", window.Pasos.tocar);
    page.querySelectorAll("[data-pi]").forEach(function(b){ b.addEventListener("click", function(){ if(b.dataset.pi === "sueno") window.Sueno.abrir(); else window.irAPagina(b.dataset.pi); }); });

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
