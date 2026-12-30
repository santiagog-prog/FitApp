(function(){
  var D = { chef:"<path d='M7 18h10M7 14.500V21h10v-6.500a4 4 0 0 0 1-7.800 6 6 0 0 0-12 0 4 4 0 0 0 1 7.800z'/>",
    plato:"<path d='M4 3v7a3 3 0 006 0V3M7 3v18M17 3c-2 1.5-3 4-3 7 0 2 1 3 3 3v8'/>", caminar:"<circle cx='13' cy='4' r='1.6'/><path d='M9 21l2.5-6L9 12l1-5 4 2 3 2M14 21l-1-5-2-2M10 7l-3 3'/>",
    pesa:"<path d='M6 5v14M18 5v14M6 12h12M3 8v8M21 8v8'/>", luna:"<path d='M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z'/>", sol:"<circle cx='12' cy='12' r='4'/><path d='M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5'/>",
    manzana:"<path d='M12 8c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.300-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5.500-5-6-7-4zM12 8c0-2 1-4 3-5'/>", chat:"<path d='M21 11.500a8.500 8.500 0 01-12.500 7.500L3 21l2-5.500A8.500 8.500 0 1121 11.500z'/><path d='M9.800 9.300a2.300 2.300 0 114 1.600c-.9.8-1.700 1.200-1.700 2.300M12.100 15.900v.1'/>", campana:"<path d='M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 01-3.400 0'/>"
  };
  window.icono = function(n, t){ return "<svg width='" + (t||22) + "' height='" + (t||22) + "' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (D[n]||D.pesa) + "</svg>"; };
})();
// ════════════════════════════════════════════════════════════
// shared.js — utilidades comunes: modal vídeo, toast, confetti.
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  window.abrirModalVideo = function(url, titulo){
    if(!url){ window.mostrarToast("Este video aún no tiene enlace"); return; }
    var propio = /\.mp4($|\?)/i.test(url), embed = !propio && window.db.ytEmbed(url), nom = titulo || "Técnica";
    var e = window.FITAPP_GEN && window.FITAPP_GEN.porNombre(nom);
    var d = window.Demo && window.Demo.de(nom);
    // Demostración propia: hoja con el movimiento en bucle y cómo hacerlo
    if(propio && window.IOS && window.Demo){
      var h = window.IOS.hoja(window.Demo.html(d && d.url === url ? d : { url:url, foto:"" }, nom) + (window.Tecnica && window.Tecnica.html(nom) || (e ? "<div class='dm-t'><b>" + e.grupo + "</b><p>" + e.nota + "</p></div>" : "")), { titulo:nom });
      window.Demo.jugar(h.cuerpo); return;
    }
    var modal = document.createElement("div"), caja = document.createElement("div");
    modal.id = "modal-video"; caja.className = "mv-box";
    caja.innerHTML = "<div class='mv-head'><span></span><button class='mv-close' aria-label='Cerrar'>×</button></div>" +
      (propio ? "<video class='mv-v' autoplay loop muted playsinline controls></video>" : embed ? "<div class='mv-frame-wrap'><iframe allowfullscreen allow='autoplay'></iframe></div>" : "<div style='text-align:center;padding:40px;'><a target='_blank' rel='noopener' style='color:var(--accent);font-size:16px;'>Abrir video</a></div>");
    caja.querySelector("span").textContent = nom;
    if(propio) caja.querySelector("video").src = url; else if(embed) caja.querySelector("iframe").src = embed + "?autoplay=1&rel=0"; else if(/^https?:/i.test(url)) caja.querySelector("a").href = url;
    modal.appendChild(caja);
    modal.addEventListener("click", function(ev){ if(ev.target === modal || ev.target.classList.contains("mv-close")) modal.remove(); });
    document.body.appendChild(modal);
  };

  window.mostrarToast = function(texto){
    var t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    document.querySelectorAll(".toast").forEach(function(v){ v.remove(); }); // uno a la vez
    t.textContent = texto;
    document.body.appendChild(t);
    setTimeout(function(){ t.remove(); }, 3000);
  };

  window.lanzarConfetti = function(){
    var colores = ["#E8F500","#4CAF50","#2196F3","#F44336","#FF9500"];
    for(var i=0; i<40; i++){
      var p = document.createElement("div");
      p.className = "confetti-piece";
      p.style.left = Math.random()*100 + "vw";
      p.style.background = colores[Math.floor(Math.random()*colores.length)];
      p.style.animationDuration = (1.5 + Math.random()*1.5) + "s";
      p.style.animationDelay = (Math.random()*0.4) + "s";
      document.body.appendChild(p);
      (function(piece){ setTimeout(function(){ piece.remove(); }, 3500); })(p);
    }
  };

  // ── GUARDAR SEGURO (cuota localStorage) ─────────────────
  window.guardarSeguro = function(key, valor){
    try {
      localStorage.setItem(key, JSON.stringify(valor));
      return true;
    } catch(e){
      if(e.name === "QuotaExceededError"){
        window.mostrarToast("Espacio lleno. Elimina fotos o videos antiguos en Progreso, Fotos.");
      }
      return false;
    }
  };

  // ── TOASTS HUMANIZADOS ──────────────────────────────────
  window.toastConfirmacionCoach = function(accion){
    var mensajes = {
      foto_progreso:  "Foto guardada",
      video_tecnica:  "Tu coach revisará el video pronto",
      sesion_completa:"Bien hecho. Entreno guardado",
      habito:         "Hábito marcado"
    };
    window.mostrarToast(mensajes[accion] || "✓ Guardado");
  };

  // ── ONBOARDING PRIMERA VEZ ──────────────────────────────
  window.mostrarBienvenidaPrimeraVez = function(alumno){
    var yaVisto = localStorage.getItem("fitapp_bienvenida_" + alumno.id);
    if(yaVisto) return false;
    var rutina = window.db.getRutinaPorId(alumno.rutina_id);
    var plan   = window.db.getPlanPorId ? window.db.getPlanPorId(alumno.plan_alimentacion_id) : null;
    var gymInfo = window.db.getGymInfo();
    var coachNombre = (gymInfo && gymInfo.nombre_coach) ? gymInfo.nombre_coach : "tu coach";

    var container = document.getElementById("app-alumno") || document.body;
    var overlay = document.createElement("div");
    overlay.id = "bienvenida-overlay";
    overlay.style.cssText = "position:fixed;inset:0;background:#E6E7E3;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;text-align:center;overflow-y:auto;";
    overlay.innerHTML =
      '<div style="max-width:340px;width:100%;">' +
        '<div style="font-size:13px;font-weight:700;color:#4C6600;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:20px;">Bienvenido</div>' +
        '<div style="font-size:32px;font-weight:900;color:#1D1F1B;margin-bottom:8px;letter-spacing:-1px;">Hola, ' + alumno.nombre + '</div>' +
        '<div style="font-size:15px;color:#565A52;line-height:1.6;margin-bottom:32px;">' + coachNombre + ' preparó esto especialmente para ti.</div>' +
        '<div style="background:#FBFBF9;border-radius:16px;padding:18px 20px;margin-bottom:12px;text-align:left;">' +
          '<div style="font-size:11px;color:#62665E;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Tu programa</div>' +
          '<div style="font-size:16px;font-weight:700;color:#1D1F1B;">' + (rutina ? rutina.nombre : "Por asignar") + '</div>' +
        '</div>' +
        '<div style="background:#FBFBF9;border-radius:16px;padding:18px 20px;margin-bottom:32px;text-align:left;">' +
          '<div style="font-size:11px;color:#62665E;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Tu plan de alimentación</div>' +
          '<div style="font-size:16px;font-weight:700;color:#1D1F1B;">' + (plan ? plan.nombre : "Por asignar") + '</div>' +
        '</div>' +
        '<button id="btn-empezar-bienvenida" style="width:100%;height:56px;background:var(--accent);color:#1C1C1E;border:none;border-radius:50px;font-size:17px;font-weight:800;font-family:inherit;cursor:pointer;letter-spacing:-0.3px;">Empezar →</button>' +
      '</div>';
    document.body.appendChild(overlay);
    document.getElementById("btn-empezar-bienvenida").addEventListener("click", function(){
      localStorage.setItem("fitapp_bienvenida_" + alumno.id, "true");
      window.init_inicio(); // la pantalla de atrás aún no se había dibujado
      overlay.style.opacity = "0";
      overlay.style.transition = "opacity 0.4s";
      setTimeout(function(){ overlay.remove(); }, 400);
    });
    return true;
  };

  window.mostrarMedallasNuevas = function(ids){
    if(!ids || !ids.length) return;
    ids.forEach(function(id, i){
      var def = window.db.MEDALLAS_DEF.filter(function(m){ return m.id === id; })[0];
      if(!def) return;
      setTimeout(function(){ window.mostrarToast("🏆 ¡Medalla desbloqueada! " + def.nombre); }, i * 2200);
    });
  };
})();
