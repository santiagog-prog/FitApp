// ════════════════════════════════════════════════════════════
// coach.js — Panel del entrenador. Router de secciones + CRUD.
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";
  function safe(fn, name){ try{ fn(); }catch(e){ console.error("[coach] " + name, e); } }
  function $(sel){ return document.querySelector(sel); }
  function el(html){ var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }

  var SECCIONES = ["dashboard","alumnos","rutinas","alimentacion","ejercicios","mensajes","gym","videos","intakes","ingresos"];

  function showSec(id){
    SECCIONES.forEach(function(s){
      document.getElementById("sec-"+s).style.display = "none";
      var b = document.querySelector('[data-sec="'+s+'"]');
      if(b) b.classList.remove("active");
    });
    document.getElementById("sec-"+id).style.display = "block";
    var btn = document.querySelector('[data-sec="'+id+'"]');
    if(btn) btn.classList.add("active");
    var fn = window["render_" + id];
    if(typeof fn === "function") safe(fn, "render_"+id);
  }

  function coachModal(titulo, bodyHtml, onMount){
    var overlay = el("<div id='coach-modal-overlay'><div class='modal-box'><h2>" + titulo + "</h2><div id='modal-body'>" + bodyHtml + "</div></div></div>");
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function(e){ if(e.target === overlay) overlay.remove(); });
    if(onMount) onMount(overlay);
    return overlay;
  }
  window.cerrarCoachModal = function(){ var o = document.getElementById("coach-modal-overlay"); if(o) o.remove(); };

  function inicial(a){ return (a.nombre||"?").charAt(0).toUpperCase(); }
  function nombreObjetivo(o){ return { perdida_grasa:"Perder grasa", ganancia_muscular:"Ganar músculo", mantenimiento:"Mantenerse" }[o] || (o||"—").replace(/_/g," "); }
  function pesoDe(a){ var p = window.db.getPesos(a.id), kg = p.length ? p[p.length-1].kg : a.peso_actual; return kg ? kg + " kg" : "—"; }
  function hace(a){ var d = diasSin(a); return d === 999 ? "Aún no empieza" : d <= 0 ? "Hoy" : d === 1 ? "Ayer" : "Hace " + d + " días"; }
  // Días desde el último entreno; 999 si nunca ha entrenado
  function diasSin(a){
    var r = window.db.getRegistros(a.id);
    return r.length ? Math.round((new Date(window.db.fechaHoy()+"T12:00") - new Date(r[r.length-1].fecha+"T12:00")) / 86400000) : 999;
  }

  // ── DASHBOARD ────────────────────────────────────────────
  window.render_dashboard = function(){
    var alumnos = window.db.getAlumnos();
    var rutinas = window.db.getRutinas();
    var planes = window.db.getPlanes();
    var hoy = window.db.fechaHoy();
    var entrenaronHoy = alumnos.filter(function(a){ return window.db.getRegistros(a.id).some(function(r){ return r.fecha === hoy; }); }).length;

    var diasStr = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
    var mesesStr = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
    var ahora = new Date();
    var fechaStr = diasStr[ahora.getDay()] + " " + ahora.getDate() + " " + mesesStr[ahora.getMonth()] + " " + ahora.getFullYear();

    var html =
      '<div style="background:linear-gradient(135deg,#F3FFB0 0%,#FFFFFF 55%,#F2F2F7 100%);border:1.5px solid rgba(200,224,0,0.35);border-radius:20px;padding:24px 28px;margin-bottom:24px;position:relative;overflow:hidden;">' +
        '<div style="position:absolute;top:-40px;right:-40px;width:200px;height:200px;background:radial-gradient(circle,rgba(200,224,0,0.12) 0%,transparent 70%);pointer-events:none;border-radius:50%;"></div>' +
        '<div style="font-size:11px;font-weight:700;color:#5A8000;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">Creator Studio</div>' +
        '<div style="font-size:28px;font-weight:900;color:#1C1C1E;letter-spacing:-1px;line-height:1.1;margin-bottom:4px;">Panel del Coach</div>' +
        '<div style="font-size:13px;color:#8E8E93;">' + fechaStr + '</div>' +
        '<div style="display:flex;gap:24px;margin-top:20px;flex-wrap:wrap;">' +
          '<div><div style="font-size:32px;font-weight:900;color:#5A8000;letter-spacing:-1px;">' + alumnos.length + '</div><div style="font-size:11px;color:#8E8E93;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:2px;">Alumnos</div></div>' +
          '<div style="width:1px;background:rgba(0,0,0,0.08);"></div>' +
          '<div><div style="font-size:32px;font-weight:900;color:#5A8000;letter-spacing:-1px;">' + rutinas.length + '</div><div style="font-size:11px;color:#8E8E93;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:2px;">Rutinas</div></div>' +
          '<div style="width:1px;background:rgba(0,0,0,0.08);"></div>' +
          '<div><div style="font-size:32px;font-weight:900;color:#5A8000;letter-spacing:-1px;">' + planes.length + '</div><div style="font-size:11px;color:#8E8E93;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:2px;">Planes</div></div>' +
          '<div style="width:1px;background:rgba(0,0,0,0.08);"></div>' +
          '<div><div style="font-size:32px;font-weight:900;color:#5A8000;letter-spacing:-1px;">' + entrenaronHoy + '</div><div style="font-size:11px;color:#8E8E93;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:2px;">Hoy</div></div>' +
        '</div>' +
      '</div>';

    // ── Cuadrícula de caras para acceso rápido ───────────────
    html += '<div class="coach-card" style="margin-bottom:20px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
        '<h3 style="margin:0;">Alumnos</h3>' +
        '<button id="dash-ver-todos" class="btn-coach secondary" style="font-size:12px;padding:6px 14px;">Ver todos →</button>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:14px;">';
    alumnos.forEach(function(a){
      var regs = window.db.getRegistros(a.id);
      var ultimaFecha = regs.length ? regs[regs.length-1].fecha : null;
      var diasSin = ultimaFecha ? Math.round((new Date()-new Date(ultimaFecha+"T12:00"))/86400000) : 999;
      var activo = diasSin <= 3;
      var statusColor = activo ? "#34C759" : (diasSin > 7 ? "#FF453A" : "#FF9500");
      var fotos = window.db.getFotos(a.id);
      var fotoUrl = fotos.length ? fotos[fotos.length-1].url : null;
      html +=
        '<div class="dash-alumno-face" data-id="'+a.id+'" style="display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;width:56px;">' +
          '<div style="position:relative;">' +
            (fotoUrl
              ? '<img src="'+fotoUrl+'" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2.5px solid '+statusColor+';">'
              : '<div style="width:48px;height:48px;border-radius:50%;background:rgba(200,224,0,0.12);border:2.5px solid '+statusColor+';display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#5A8000;">'+inicial(a)+'</div>')+
            '<div style="position:absolute;bottom:1px;right:1px;width:10px;height:10px;border-radius:50%;background:'+statusColor+';border:2px solid #F2F2F7;"></div>'+
          '</div>' +
          '<div style="font-size:10px;font-weight:700;color:#636366;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:56px;">'+a.nombre+'</div>' +
        '</div>';
    });
    html += '</div></div>';

    html += "<div class='coach-card'><h3 style='margin-bottom:12px;'>Actividad reciente</h3><table class='coach-table'><tr><th>Alumno</th><th>Última sesión</th><th>Racha</th></tr>";
    alumnos.forEach(function(a){
      var regs = window.db.getRegistros(a.id);
      var ultima = regs.length ? regs[regs.length-1].fecha : "—";
      html += "<tr><td>" + a.nombre + " " + (a.apellido||"") + "</td><td>" + hace(a) + "</td><td>" + window.db.calcularRacha(a.id) + "</td></tr>";
    });
    html += "</table></div>";

    // Videos de técnica pendientes
    var pendientesHtml = "";
    var totalPend = 0;
    alumnos.forEach(function(alumno){
      var videos = [];
      videos = window.db.getDato(alumno.id,"videos_tecnica")||[];
      videos.filter(function(v){ return !v.revisado; }).forEach(function(v){
        totalPend++;
        pendientesHtml += '<div style="background:#FFFFFF;border:1px solid rgba(0,0,0,0.07);border-radius:12px;padding:14px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">' +
          '<div><div style="font-size:14px;font-weight:600;">' + alumno.nombre + ' — ' + v.ejercicio + '</div>' +
          '<div style="font-size:12px;color:#8E8E93;margin-top:3px;">' + v.fecha + (v.hora?" · "+v.hora:"") + ' · ' + (v.tamano_mb||"?") + ' MB</div></div>' +
          '<button class="btn-coach secondary" onclick="window._marcarVideoRevisado(\''+alumno.id+'\',\''+v.id+'\')">Revisado</button>' +
        '</div>';
      });
    });
    if(totalPend > 0 || pendientesHtml){
      html += '<div class="coach-card"><h3 style="margin-bottom:12px;">📹 Videos de técnica pendientes (' + totalPend + ')</h3>' +
        (pendientesHtml || '<div style="color:#555;text-align:center;padding:16px;">Sin videos pendientes</div>') +
      '</div>';
    }

    // ── Detección de riesgo de abandono ──────────────────
    var riesgoHtml = "";
    alumnos.forEach(function(a){
      var regs7  = window.db.getActividadReciente(a.id, 7);
      var regs28 = window.db.getActividadReciente(a.id, 28);
      if(!window.db.getRegistros(a.id).length) return; // aún no empieza: no es abandono
      var promAnt = regs28.length / 4;
      var pct = promAnt >= 1 ? Math.round((1 - regs7.length / promAnt) * 100) : 0;
      var diasSinEntreno = diasSin(a);
      if(pct >= 50 || diasSinEntreno >= 4){
        var msg = "";
        if(diasSinEntreno >= 4) msg = "Lleva " + diasSinEntreno + " días sin entrenar.";
        else msg = "Esta semana entrenó un " + pct + "% menos que su promedio.";
        var waTxt = encodeURIComponent("Hola " + a.nombre + ", ¿todo bien? Notamos que has bajado el ritmo últimamente. Aquí estamos para ayudarte 💪");
        riesgoHtml += '<div class="risk-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<div class="risk-card-name">⚠️ ' + a.nombre + ' ' + (a.apellido||"") + '</div>' +
            '<a class="btn-coach secondary" target="_blank" rel="noopener" href="https://wa.me/' + numeroWA(a.whatsapp) + '?text=' + waTxt + '" style="font-size:12px;padding:6px 12px;">WhatsApp</a>' +
          '</div>' +
          '<div class="risk-card-msg">' + msg + '</div>' +
        '</div>';
      }
    });
    if(riesgoHtml){
      html += '<div class="coach-card"><h3 style="margin-bottom:12px;color:#D70015;">Escríbeles hoy: están aflojando</h3>' + riesgoHtml + '</div>';
    }

    // ── Objetivos asignados ──────────────────────────────
    html += '<div class="coach-card"><h3 style="margin-bottom:12px;">🎯 Objetivos por alumno</h3>';
    if(alumnos.length === 0){
      html += '<div style="color:#555;text-align:center;padding:16px;">Sin alumnos</div>';
    } else {
      var TIPOS_OBJ = [
        { tipo:"pasos",    nombre:"Pasos diarios",     unidad:"pasos",  meta:10000, icono:"👟" },
        { tipo:"agua",     nombre:"Agua diaria",        unidad:"ml",     meta:2000,  icono:"💧" },
        { tipo:"proteina", nombre:"Proteína diaria",    unidad:"g",      meta:180,   icono:"💪" },
        { tipo:"calorias", nombre:"Calorías diarias",   unidad:"kcal",   meta:2400,  icono:"🔥" },
        { tipo:"sueno",    nombre:"Horas de sueño",     unidad:"horas",  meta:8,     icono:"😴" },
        { tipo:"entreno",  nombre:"Sesiones semanales", unidad:"sesiones",meta:4,    icono:"🏋️" }
      ];
      html += '<select id="sel-alumno-obj" style="width:100%;height:40px;background:#FFFFFF;border:1px solid rgba(0,0,0,0.09);border-radius:10px;color:#1C1C1E;padding:0 12px;font-family:inherit;font-size:14px;margin-bottom:12px;">';
      alumnos.forEach(function(a){ html += '<option value="' + a.id + '">' + a.nombre + ' ' + (a.apellido||"") + '</option>'; });
      html += '</select>';
      html += '<div id="obj-alumno-list"></div>';
      html += '<div style="margin-top:10px;background:#FFFFFF;border-radius:12px;padding:12px;">';
      html += '<div style="font-size:13px;font-weight:700;margin-bottom:8px;">Agregar objetivo</div>';
      html += '<select id="sel-tipo-obj" style="width:100%;height:36px;background:#F0F0F5;border:1px solid rgba(0,0,0,0.09);border-radius:8px;color:#1C1C1E;padding:0 10px;font-family:inherit;font-size:13px;margin-bottom:8px;">';
      TIPOS_OBJ.forEach(function(t){ html += '<option value="' + t.tipo + '">' + t.icono + ' ' + t.nombre + '</option>'; });
      html += '</select>';
      html += '<input id="inp-meta-obj" type="number" placeholder="Meta (ej: 10000)" style="width:100%;height:36px;background:#F0F0F5;border:1px solid rgba(0,0,0,0.09);border-radius:8px;color:#1C1C1E;padding:0 10px;font-family:inherit;font-size:13px;margin-bottom:8px;">';
      html += '<button id="btn-add-obj" class="btn-coach" style="width:100%;height:36px;font-size:13px;">+ Agregar objetivo</button>';
      html += '</div>';
    }
    html += '</div>';

    $("#sec-dashboard").innerHTML = html;

    // Caras del dashboard → ir a detalle
    document.querySelectorAll(".dash-alumno-face").forEach(function(f){
      f.addEventListener("click", function(){ showSec("alumnos"); renderAlumnoDetalle(this.getAttribute("data-id")); });
    });
    var btnVerTodos = document.getElementById("dash-ver-todos");
    if(btnVerTodos) btnVerTodos.addEventListener("click", function(){ showSec("alumnos"); });

    // Bind: selector alumno → mostrar objetivos
    var selA = document.getElementById("sel-alumno-obj");
    if(selA){
      function renderObjetivosAlumno(){
        var aid = selA.value;
        window.db.cargarObjetivos(aid).then(function(objs){
          if(selA.value === aid) pintarObjetivos(aid, objs);
        }).catch(function(){ window.mostrarToast("No se pudieron cargar los objetivos. Revisa tu conexión."); });
      }
      function pintarObjetivos(aid, objs){
        var TIPOS_OBJ_LOCAL = [
          { tipo:"pasos",icono:"👟" },{ tipo:"agua",icono:"💧" },{ tipo:"proteina",icono:"💪" },
          { tipo:"calorias",icono:"🔥" },{ tipo:"sueno",icono:"😴" },{ tipo:"entreno",icono:"🏋️" }
        ];
        var listEl = document.getElementById("obj-alumno-list");
        if(!listEl) return;
        if(!objs.length){ listEl.innerHTML = '<div style="color:#555;font-size:13px;padding:4px 0;">Sin objetivos asignados</div>'; return; }
        listEl.innerHTML = objs.map(function(o){
          var ic = (TIPOS_OBJ_LOCAL.find(function(t){ return t.tipo===o.tipo; })||{}).icono || "🎯";
          return '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.06);">' +
            '<div style="font-size:13px;">' + ic + ' ' + o.nombre + ' — <span style="color:#5A8000;font-weight:700;">' + (o.meta||0).toLocaleString() + ' ' + (o.unidad||"") + '</span></div>' +
            '<button onclick="window._deleteObjetivoCoach(\'' + aid + '\',\'' + o.id + '\')" style="background:none;border:none;color:#FF453A;font-size:18px;cursor:pointer;">✕</button>' +
          '</div>';
        }).join('');
      }
      renderObjetivosAlumno();
      selA.addEventListener("change", renderObjetivosAlumno);

      var btnAddObj = document.getElementById("btn-add-obj");
      if(btnAddObj){
        var TIPOS_ALL = [
          { tipo:"pasos",nombre:"Pasos diarios",unidad:"pasos" },
          { tipo:"agua",nombre:"Agua diaria",unidad:"ml" },
          { tipo:"proteina",nombre:"Proteína diaria",unidad:"g" },
          { tipo:"calorias",nombre:"Calorías diarias",unidad:"kcal" },
          { tipo:"sueno",nombre:"Horas de sueño",unidad:"horas" },
          { tipo:"entreno",nombre:"Sesiones semanales",unidad:"sesiones" }
        ];
        btnAddObj.addEventListener("click", function(){
          var aid2 = selA.value;
          var tipo = (document.getElementById("sel-tipo-obj")||{}).value;
          var meta = parseFloat((document.getElementById("inp-meta-obj")||{}).value);
          if(!tipo || !meta) return;
          var tipoInfo = TIPOS_ALL.find(function(t){ return t.tipo===tipo; }) || {};
          var obj = { id:"obj_"+Date.now(), tipo:tipo, nombre:tipoInfo.nombre||tipo, unidad:tipoInfo.unidad||"", meta:meta, fecha_creacion:window.db.fechaHoy() };
          window.db.saveObjetivo(aid2, obj);
          pintarObjetivos(aid2, window.db.getObjetivos(aid2));
          window.mostrarToast("Objetivo asignado");
          var inp = document.getElementById("inp-meta-obj"); if(inp) inp.value = "";
        });
      }
    }
  };

  window._deleteObjetivoCoach = function(alumnoId, objId){
    window.db.deleteObjetivo(alumnoId, objId);
    window.render_dashboard();
  };

  window._marcarVideoRevisado = function(alumnoId, videoId){
    var videos = window.db.getDato(alumnoId,"videos_tecnica")||[];
    var idx = videos.findIndex(function(v){ return v.id===videoId; });
    if(idx>=0){ videos[idx].revisado = true; window.db.setDato(alumnoId,"videos_tecnica",videos); }
    window.render_dashboard();
  };

  // ── ALUMNOS ──────────────────────────────────────────────
  function getIntake(alumnoId){
    return window.db.getDato(alumnoId,"intake")||{};
  }

  function alumnoAvatarHTML(a, size){
    size = size || 56;
    var fotos = window.db.getFotos(a.id);
    var fotoUrl = fotos.length ? fotos[fotos.length-1].url : null;
    var regs = window.db.getRegistros(a.id);
    var ultimaFecha = regs.length ? regs[regs.length-1].fecha : null;
    var diasSin = ultimaFecha ? Math.round((new Date() - new Date(ultimaFecha+"T12:00")) / 86400000) : 999;
    var activo = diasSin <= 3;
    var statusColor = activo ? "#34C759" : (diasSin > 7 ? "#FF453A" : "#FF9500");
    var inner = fotoUrl
      ? '<img src="'+fotoUrl+'" style="width:'+size+'px;height:'+size+'px;border-radius:50%;object-fit:cover;border:2.5px solid '+statusColor+';">'
      : '<div style="width:'+size+'px;height:'+size+'px;border-radius:50%;background:rgba(200,224,0,0.12);border:2.5px solid '+statusColor+';display:flex;align-items:center;justify-content:center;font-size:'+(size*0.4)+'px;font-weight:900;color:#5A8000;flex-shrink:0;">'+inicial(a)+'</div>';
    return '<div style="position:relative;flex-shrink:0;">'+inner+
      '<div style="position:absolute;bottom:1px;right:1px;width:12px;height:12px;border-radius:50%;background:'+statusColor+';border:2px solid #F2F2F7;"></div>'+
    '</div>';
  }

  window.render_alumnos = function(filtro){
    filtro = filtro || "todos";
    var alumnos = window.db.getAlumnos();
    var rutinas = window.db.getRutinas();
    var planes  = window.db.getPlanes();
    var hoy = window.db.fechaHoy();

    var html =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">' +
        '<h1 style="margin:0;">Mis alumnos</h1>' +
        '<button class="btn-coach" id="btn-add-alumno">+ Agregar</button>' +
      '</div>';

    // Filtros rápidos
    var activos   = alumnos.filter(function(a){ var r=window.db.getRegistros(a.id); return r.length && Math.round((new Date()-new Date(r[r.length-1].fecha+"T12:00"))/86400000)<=3; });
    var inactivos = alumnos.filter(function(a){ var r=window.db.getRegistros(a.id); return !r.length || Math.round((new Date()-new Date(r[r.length-1].fecha+"T12:00"))/86400000)>3; });
    html +=
      '<div style="display:flex;gap:8px;margin-bottom:18px;flex-wrap:wrap;">' +
        '<button class="coach-fil'+(filtro==="todos"?" active":"")+'" data-fil="todos">Todos ('+alumnos.length+')</button>' +
        '<button class="coach-fil'+(filtro==="activos"?" active":"")+'" data-fil="activos">✅ Activos ('+activos.length+')</button>' +
        '<button class="coach-fil'+(filtro==="inactivos"?" active":"")+'" data-fil="inactivos">⚠️ Inactivos ('+inactivos.length+')</button>' +
      '</div>';

    var lista = filtro==="activos" ? activos : (filtro==="inactivos" ? inactivos : alumnos);

    html += '<div class="alumnos-grid">';
    lista.forEach(function(a){
      var regs = window.db.getRegistros(a.id);
      var ultimaFecha = regs.length ? regs[regs.length-1].fecha : null;
      var diasSin = ultimaFecha ? Math.round((new Date()-new Date(ultimaFecha+"T12:00"))/86400000) : 999;
      var activo = diasSin <= 3;
      var statusColor = activo ? "#34C759" : (diasSin > 7 ? "#FF453A" : "#FF9500");
      var statusTxt   = diasSin===999 ? "Aún no empieza" : diasSin<=0 ? "Entrenó hoy" : diasSin===1 ? "Entrenó ayer" : "Hace "+diasSin+" días que no entrena";
      var racha = window.db.calcularRacha(a.id);
      var rutina = window.db.getRutinaPorId(a.rutina_id);
      var intake = getIntake(a.id);
      var fotos = window.db.getFotos(a.id);
      var fotoUrl = fotos.length ? fotos[fotos.length-1].url : null;

      var avatarInner = fotoUrl
        ? '<img src="'+fotoUrl+'" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:3px solid '+statusColor+';">'
        : '<div style="width:64px;height:64px;border-radius:50%;background:rgba(200,224,0,0.12);border:3px solid '+statusColor+';display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#5A8000;">'+inicial(a)+'</div>';

      var intakeTags = "";
      if(intake.objetivos){ var objs = Array.isArray(intake.objetivos)?intake.objetivos:[intake.objetivos]; intakeTags += '<span style="background:rgba(200,224,0,0.15);color:#5A8000;border-radius:50px;padding:2px 8px;font-size:10px;font-weight:700;margin-right:4px;margin-bottom:4px;display:inline-block;">🎯 '+objs[0]+'</span>'; }
      if(intake.gym_nombre){ intakeTags += '<span style="background:rgba(90,200,250,0.1);color:#5AC8FA;border-radius:50px;padding:2px 8px;font-size:10px;font-weight:700;margin-right:4px;margin-bottom:4px;display:inline-block;">🏟️ '+intake.gym_nombre.split("(")[0].trim()+'</span>'; }
      if(intake.experiencia_gym){ intakeTags += '<span style="background:rgba(0,0,0,0.05);color:#636366;border-radius:50px;padding:2px 8px;font-size:10px;font-weight:700;margin-right:4px;margin-bottom:4px;display:inline-block;">💪 '+intake.experiencia_gym+'</span>'; }
      if(intake.condiciones_medicas && intake.condiciones_medicas.indexOf("Ninguna")===-1 && intake.condiciones_medicas.length){
        intakeTags += '<span style="background:rgba(255,149,0,0.12);color:#FF9500;border-radius:50px;padding:2px 8px;font-size:10px;font-weight:700;margin-right:4px;margin-bottom:4px;display:inline-block;">⚠️ '+(Array.isArray(intake.condiciones_medicas)?intake.condiciones_medicas.join(", "):intake.condiciones_medicas)+'</span>';
      }

      var whatsappNum = numeroWA(a.whatsapp||intake.whatsapp);

      html +=
        '<div class="alumno-card" style="cursor:default;">' +
          '<div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;">' +
            '<div style="position:relative;flex-shrink:0;">'+avatarInner+
              '<div style="position:absolute;bottom:2px;right:2px;width:14px;height:14px;border-radius:50%;background:'+statusColor+';border:2px solid #F2F2F7;"></div>'+
            '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-size:17px;font-weight:800;color:#1C1C1E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+a.nombre+' '+(a.apellido||"")+'</div>' +
              '<div style="font-size:11px;font-weight:700;color:'+statusColor+';margin-top:3px;">'+statusTxt+'</div>' +
              '<div style="font-size:11px;color:#8E8E93;margin-top:4px;">'+(rutina?'🏋️ '+rutina.nombre:'<span style="color:#FF9500;">⚠️ Sin rutina asignada</span>')+'</div>' +
              (racha>0?'<div style="font-size:11px;color:#5A8000;margin-top:2px;">🔥 '+racha+(racha===1?' entreno':' entrenos seguidos')+'</div>':'')+
            '</div>' +
          '</div>' +
          (intakeTags?'<div style="margin-bottom:12px;line-height:1;">'+intakeTags+'</div>':'')+
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">' +
            '<button class="ac-quick ac-ver" data-id="'+a.id+'" style="padding:9px 6px;background:rgba(0,0,0,0.04);border:1px solid rgba(0,0,0,0.08);border-radius:10px;color:#1C1C1E;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">👁 Ver perfil</button>' +
            '<button class="ac-quick ac-asignar" data-id="'+a.id+'" style="padding:9px 6px;background:rgba(200,224,0,0.12);border:1px solid rgba(200,224,0,0.35);border-radius:10px;color:#5A8000;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">⚙️ Asignar</button>' +
            (whatsappNum?'<a href="https://wa.me/'+whatsappNum+'" target="_blank" rel="noopener" style="padding:9px 6px;background:rgba(52,199,89,0.08);border:1px solid rgba(52,199,89,0.25);border-radius:10px;color:#2A9E47;font-size:12px;font-weight:700;text-decoration:none;text-align:center;">💬 WhatsApp</a>':'<div></div>')+
            '<button class="ac-quick ac-notif" data-id="'+a.id+'" data-nombre="'+a.nombre+'" style="padding:9px 6px;background:rgba(0,122,255,0.07);border:1px solid rgba(0,122,255,0.18);border-radius:10px;color:#007AFF;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;">📣 Notificar</button>' +
          '</div>' +
        '</div>';
    });

    if(lista.length === 0){
      html += '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#8E8E93;">Sin alumnos en esta categoría</div>';
    }
    html += '</div>';

    $("#sec-alumnos").innerHTML = html;
    $("#btn-add-alumno").addEventListener("click", function(){ abrirModalAlumno(); });

    document.querySelectorAll(".coach-fil").forEach(function(b){
      b.addEventListener("click", function(){ window.render_alumnos(this.getAttribute("data-fil")); });
    });
    document.querySelectorAll(".ac-ver").forEach(function(b){
      b.addEventListener("click", function(){ renderAlumnoDetalle(this.getAttribute("data-id")); });
    });
    document.querySelectorAll(".ac-asignar").forEach(function(b){
      b.addEventListener("click", function(){ abrirModalAsignarRapido(this.getAttribute("data-id"), rutinas, planes); });
    });
    document.querySelectorAll(".ac-notif").forEach(function(b){
      b.addEventListener("click", function(){ abrirModalNotificar(this.getAttribute("data-id"), this.getAttribute("data-nombre")); });
    });
  };

  function abrirModalAsignarRapido(alumnoId, rutinas, planes){
    var a = window.db.getAlumnoPorId(alumnoId);
    if(!a) return;
    var body =
      '<div class="coach-form">' +
        '<label>Rutina</label>' +
        '<select id="ras-rutina">' +
          '<option value="">— sin cambio —</option>' +
          rutinas.map(function(r){ return '<option value="'+r.id+'"'+(a.rutina_id===r.id?' selected':'')+'>'+r.nombre+'</option>'; }).join("") +
        '</select>' +
        '<label style="margin-top:14px;">Plan de alimentación</label>' +
        '<select id="ras-plan">' +
          '<option value="">— sin cambio —</option>' +
          planes.map(function(p){ return '<option value="'+p.id+'"'+(a.plan_alimentacion_id===p.id?' selected':'')+'>'+p.nombre+'</option>'; }).join("") +
        '</select>' +
        '<button class="btn-coach" id="ras-guardar" style="margin-top:20px;width:100%;">Guardar asignación</button>' +
      '</div>';
    coachModal("Asignar a "+a.nombre, body, function(){
      $("#ras-guardar").addEventListener("click", function(){
        var rut = $("#ras-rutina").value;
        var plan = $("#ras-plan").value;
        if(rut)  a.rutina_id = rut;
        if(plan) a.plan_alimentacion_id = plan;
        window.db.saveAlumno(a);
        window.cerrarCoachModal();
        window.mostrarToast && window.mostrarToast("✅ Asignación guardada para "+a.nombre);
        window.render_alumnos();
      });
    });
  }

  function abrirModalNotificar(alumnoId, nombre){
    var PLANTILLAS = [
      "💪 ¡Hoy toca entreno! Te espero fuerte.",
      "🥗 Recuerda registrar tus comidas de hoy.",
      "📊 Es hora de tu check-in semanal. ¿Cómo te has sentido?",
      "🔥 Llevas "+window.db.calcularRacha(alumnoId)+" entrenos seguidos. ¡No rompas la racha!",
      "⚠️ Hace días que no te veo en la app. ¿Todo bien?",
      "🎯 Revisamos tus objetivos esta semana. ¡Vas muy bien!"
    ];
    var body =
      '<div class="coach-form">' +
        '<label>Plantillas rápidas</label>' +
        '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">' +
          PLANTILLAS.map(function(t,i){
            return '<button class="notif-tpl" data-txt="'+t.replace(/"/g,'&quot;')+'" style="text-align:left;padding:10px 14px;background:#F2F2F7;border:1px solid rgba(0,0,0,0.09);border-radius:10px;color:#636366;font-size:13px;cursor:pointer;font-family:inherit;">'+t+'</button>';
          }).join("") +
        '</div>' +
        '<label>O escribe un mensaje personalizado</label>' +
        '<textarea id="notif-texto" rows="3" placeholder="Escribe el mensaje para '+nombre+'..." style="width:100%;box-sizing:border-box;background:#F2F2F7;border:1px solid rgba(0,0,0,0.09);border-radius:10px;color:#1C1C1E;padding:12px;font-family:inherit;font-size:13px;resize:none;"></textarea>' +
        '<button class="btn-coach" id="notif-enviar" style="margin-top:14px;width:100%;">📣 Enviar notificación</button>' +
      '</div>';
    coachModal("Notificar a "+nombre, body, function(){
      document.querySelectorAll(".notif-tpl").forEach(function(b){
        b.addEventListener("click", function(){
          var ta = document.getElementById("notif-texto");
          if(ta) ta.value = this.getAttribute("data-txt");
        });
      });
      document.getElementById("notif-enviar").addEventListener("click", function(){
        var texto = (document.getElementById("notif-texto")||{}).value||"";
        if(!texto.trim()){ alert("Escribe un mensaje primero"); return; }
        window.db.saveNota(alumnoId, { texto: texto, fecha: window.db.fechaHoy(), leida: false });
        window.cerrarCoachModal();
        window.mostrarToast && window.mostrarToast("✅ Notificación enviada a "+nombre);
      });
    });
  }

  function abrirModalAlumno(previo, alGuardar){
    previo = (previo && previo.nombre) ? previo : {};
    var d0 = previo.datos || {};
    var rutinas = window.db.getRutinas(), planes = window.db.getPlanes();
    var body = "<div class='coach-form'>" +
      "<div class='row2'><div><label>Nombre</label><input id='f-nombre' value='" + (previo.nombre||"") + "'></div><div><label>Apellido</label><input id='f-apellido' value='" + (previo.apellido||"") + "'></div></div>" +
      "<div class='row2'><label style='display:none;'></label></div>" +
      "<div class='row2'><div><label>WhatsApp (con código de país)</label><input id='f-wa' type='tel' value='" + (previo.whatsapp||"") + "'></div><div><label>Edad</label><input id='f-edad' type='number' value='" + (d0.edad||"") + "'></div></div>" +
      "<div class='row2'><div><label>Objetivo</label><select id='f-objetivo'><option value='ganancia_muscular'>Ganancia muscular</option><option value='perdida_grasa'>Pérdida de grasa</option><option value='mantenimiento'>Mantenimiento</option></select></div>" +
      "<div><label>Nivel</label><select id='f-nivel'><option value='principiante'>Principiante</option><option value='intermedio'>Intermedio</option><option value='avanzado'>Avanzado</option></select></div></div>" +
      "<div class='row2'><div><label>Peso inicial (kg)</label><input id='f-peso' type='number' step='0.1' value='" + (d0.peso_kg||"") + "'></div><div><label>Altura (cm)</label><input id='f-altura' type='number' value='" + (d0.altura_cm||"") + "'></div></div>" +
      "<label>Rutina asignada</label><select id='f-rutina'><option value=''>— ninguna —</option>" + rutinas.map(function(r){ return "<option value='"+r.id+"'>"+r.nombre+"</option>"; }).join("") + "</select>" +
      "<label>Plan de alimentación asignado</label><select id='f-plan'><option value=''>— ninguno —</option>" + planes.map(function(p){ return "<option value='"+p.id+"'>"+p.nombre+"</option>"; }).join("") + "</select>" +
      "<button class='btn-coach' id='f-guardar' style='margin-top:16px;'>Guardar alumno</button></div>";

    coachModal("Nuevo alumno", body, function(){
      if(d0.objetivos){
        var quiere = [].concat(d0.objetivos); // el cuestionario de alumnos permite varios
        $("#f-objetivo").value = quiere.indexOf("Perder grasa") >= 0 ? "perdida_grasa" : quiere.indexOf("Ganar músculo") >= 0 ? "ganancia_muscular" : "mantenimiento";
      }
      if(/^(1–2|Más de 2)/.test(d0.experiencia_gym||"")) $("#f-nivel").value = "intermedio";
      $("#f-guardar").addEventListener("click", function(){
        var a = {
          id: window.db.generarId("a"),
          codigo: window.db.generarCodigo(), whatsapp: numeroWA($("#f-wa").value),
          nombre: $("#f-nombre").value.trim(),
          apellido: $("#f-apellido").value.trim(),
          edad: parseInt($("#f-edad").value,10) || 0,
          genero: d0.genero || "", objetivo: $("#f-objetivo").value, nivel: $("#f-nivel").value,
          peso_inicial: parseFloat($("#f-peso").value) || 0, peso_actual: parseFloat($("#f-peso").value) || 0,
          altura: parseFloat($("#f-altura").value) || 0, fecha_inicio: window.db.fechaHoy(),
          rutina_id: $("#f-rutina").value, plan_alimentacion_id: $("#f-plan").value, activo:true
        };
        if(!a.nombre){ alert("El nombre es obligatorio"); return; }
        window.db.saveAlumno(a);
        if(alGuardar) alGuardar(a);
        window.cerrarCoachModal();
        render_alumnos();
        mostrarCodigo(a);
      });
    });
  }

  // 0991234567 (Ecuador) → 593991234567, que es lo que pide wa.me
  function numeroWA(n){ n = String(n||"").replace(/\D/g,""); return /^0\d{9}$/.test(n) ? "593" + n.slice(1) : n; }
  function codigoBonito(c){ return c ? c.slice(0,4) + "-" + c.slice(4) : ""; }

  // Enseña el código y arma el mensaje de bienvenida para WhatsApp
  function mostrarCodigo(a){
    var link = location.href.replace(/coach\/.*$/,"");
    var msg = "Hola, " + a.nombre + ". Ya tienes tu cuenta en FitApp.\n\n1. Abre: " + link + "\n2. Toca Soy alumno\n3. Escribe tu código: " + codigoBonito(a.codigo) + "\n\nTu código es personal, no lo compartas.";
    coachModal("Código de " + a.nombre,
      "<div style='font-size:32px;font-weight:900;letter-spacing:3px;text-align:center;padding:18px 0;' id='mc-codigo'>" + codigoBonito(a.codigo) + "</div>" +
      "<a class='btn-coach' style='display:block;text-align:center;text-decoration:none;' target='_blank' rel='noopener' href='https://wa.me/" + numeroWA(a.whatsapp) + "?text=" + encodeURIComponent(msg) + "'>Enviar por WhatsApp</a>");
  }
  window.mostrarCodigoAlumno = function(id){ mostrarCodigo(window.db.getAlumnoPorId(id)); };

  // Edita TODOS los parámetros del alumno (corrige typos del coach: peso,
  // nombre, código, edad, etc.) — separado de abrirModalAlumno (creación)
  // porque aquí se pre-rellenan los valores actuales.
  function abrirModalEditarAlumno(a, onGuardado){
    var body = "<div class='coach-form'>" +
      "<div class='row2'><div><label>Nombre</label><input id='ef-nombre' value='" + (a.nombre||"") + "'></div><div><label>Apellido</label><input id='ef-apellido' value='" + (a.apellido||"") + "'></div></div>" +
      "<div class='row2'><div><label>Código de acceso</label><input id='ef-codigo' readonly value='" + (a.codigo||"") + "'><label><input type='checkbox' id='ef-nuevo-codigo'> Cambiar código (cierra su sesión)</label><label><input type='checkbox' id='ef-pausar' " + (a.activo===false?"checked":"") + "> Pausar acceso (no pagó)</label></div><div><label>Edad</label><input id='ef-edad' type='number' value='" + (a.edad||"") + "'></div></div>" +
      "<div class='row2'><div><label>Género</label><select id='ef-genero'>" +
        ["", "masculino", "femenino", "otro"].map(function(g){ return "<option value='"+g+"'" + (a.genero===g?" selected":"") + ">" + (g||"— sin especificar —") + "</option>"; }).join("") +
      "</select></div><div><label>Nivel</label><select id='ef-nivel'>" +
        ["principiante","intermedio","avanzado"].map(function(n){ return "<option value='"+n+"'" + (a.nivel===n?" selected":"") + ">" + n.charAt(0).toUpperCase()+n.slice(1) + "</option>"; }).join("") +
      "</select></div></div>" +
      "<label>Objetivo</label><select id='ef-objetivo'>" +
        [["ganancia_muscular","Ganancia muscular"],["perdida_grasa","Pérdida de grasa"],["mantenimiento","Mantenimiento"]].map(function(o){ return "<option value='"+o[0]+"'" + (a.objetivo===o[0]?" selected":"") + ">"+o[1]+"</option>"; }).join("") +
      "</select>" +
      "<div class='row2'><div><label>Peso inicial (kg)</label><input id='ef-peso-ini' type='number' step='0.1' value='" + (a.peso_inicial||"") + "'></div><div><label>Peso actual (kg)</label><input id='ef-peso-act' type='number' step='0.1' value='" + (a.peso_actual||"") + "'></div></div>" +
      "<div class='row2'><div><label>Altura (cm)</label><input id='ef-altura' type='number' value='" + (a.altura||"") + "'></div><div><label>Fecha de inicio</label><input id='ef-fecha' type='date' value='" + (a.fecha_inicio||"") + "'></div></div>" +
      "<button class='btn-coach' id='ef-guardar' style='margin-top:16px;'>Guardar cambios</button></div>";

    coachModal("Editar perfil de " + a.nombre, body, function(){
      $("#ef-guardar").addEventListener("click", function(){
        var nombre = $("#ef-nombre").value.trim();
        var codigo = $("#ef-nuevo-codigo").checked ? window.db.generarCodigo() : a.codigo;
        a.activo = !$("#ef-pausar").checked;
        if(!nombre || !codigo){ alert("Nombre y código son obligatorios"); return; }
        var otro = window.db.getAlumnos().find(function(x){ return x.codigo === codigo && x.id !== a.id; });
        if(otro){ alert("Ese código ya lo usa " + otro.nombre + ". Elige otro."); return; }

        a.nombre = nombre;
        a.apellido = $("#ef-apellido").value.trim();
        a.codigo = codigo;
        a.edad = parseInt($("#ef-edad").value,10) || 0;
        a.genero = $("#ef-genero").value;
        a.nivel = $("#ef-nivel").value;
        a.objetivo = $("#ef-objetivo").value;
        a.peso_inicial = parseFloat($("#ef-peso-ini").value) || 0;
        a.peso_actual  = parseFloat($("#ef-peso-act").value) || 0;
        a.altura = parseFloat($("#ef-altura").value) || 0;
        a.fecha_inicio = $("#ef-fecha").value || a.fecha_inicio;

        window.db.saveAlumno(a);
        window.cerrarCoachModal();
        window.mostrarToast ? window.mostrarToast("✓ Perfil actualizado") : null;
        if(onGuardado) onGuardado(a);
      });
    });
  }

  function renderAlumnoDetalle(id){
    var a = window.db.getAlumnoPorId(id);
    if(!a) return;
    var tabs = ["seguimiento","resumen","rutina","alimentacion","progreso","notas"];
    var tabActivo = "seguimiento";

    function render(){
      var html = "<h1>" + a.nombre + " " + (a.apellido||"") + "</h1>" +
        "<button class='btn-coach secondary' id='btn-volver-alumnos' style='margin-bottom:14px;'>← Volver a alumnos</button>" +
        "<div class='coach-tabs'>" + tabs.map(function(t){
          var tabLabels = {seguimiento:"📊 Seguimiento",resumen:"Resumen",rutina:"Rutina",alimentacion:"Alimentación",progreso:"Progreso",notas:"Notas"};
        return "<button data-t='" + t + "' class='" + (t===tabActivo?"active":"") + "'>" + (tabLabels[t]||t.charAt(0).toUpperCase()+t.slice(1)) + "</button>";
        }).join("") + "</div><div id='tab-content'></div>";
      $("#sec-alumnos").innerHTML = html;
      $("#btn-volver-alumnos").addEventListener("click", render_alumnos);
      document.querySelectorAll(".coach-tabs button").forEach(function(b){
        b.addEventListener("click", function(){ tabActivo = this.getAttribute("data-t"); render(); });
      });
      renderTab();
    }

    // Editar una rutina compartida la cambia para todos: hay que avisarlo
    function avisoCompartido(campo, que, btnId){
      var otros = window.db.getAlumnos().filter(function(x){ return x[campo] === a[campo] && x.id !== a.id; }).length;
      if(!otros) return "";
      return "<div style='background:rgba(255,149,0,0.1);border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px;line-height:1.5;'>" +
        (que === "plan" ? "Este plan" : "Esta rutina") + " también la usa" + (otros === 1 ? " 1 alumno" : "n " + otros + " alumnos") + " más: lo que cambies aquí les cambia a todos." +
        "<button class='btn-coach secondary' id='" + btnId + "' style='display:block;margin-top:10px;font-size:12px;padding:7px 14px;'>Hacer una copia solo para " + a.nombre + "</button></div>";
    }

    function renderTab(){
      var box = $("#tab-content"); var html = "";
      if(tabActivo === "seguimiento"){
        var hoy7 = window.db.fechaHoy();
        var regs7d = window.db.getRegistros(a.id);
        var nutPlan = window.db.getPlanPorId(a.plan_alimentacion_id);

        // Last 7 days
        var dias7 = [];
        for(var di7 = 6; di7 >= 0; di7--){
          var d7 = new Date(); d7.setDate(d7.getDate() - di7);
          var fkey = window.db.fechaDe(d7);
          var dayNames = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
          dias7.push({
            key: fkey,
            label: dayNames[d7.getDay()] + " " + d7.getDate(),
            entrenó: regs7d.some(function(r){ return r.fecha === fkey; }),
            nutri: (function(){ var n = window.db.getNutricion(a.id, fkey); return !!(n && n.comidos && Object.keys(n.comidos).some(function(k){ return n.comidos[k] === true; })); })()
          });
        }

        var semanaHTML = '<div style="display:flex;gap:6px;margin-bottom:20px;flex-wrap:wrap;">';
        dias7.forEach(function(d){
          var isHoy = d.key === hoy7;
          semanaHTML +=
            '<div style="flex:1;min-width:38px;background:' + (isHoy ? 'rgba(200,224,0,0.15)' : '#F2F2F7') + ';border:1px solid ' + (isHoy ? 'rgba(200,224,0,0.3)' : 'rgba(0,0,0,0.06)') + ';border-radius:12px;padding:8px 4px;text-align:center;">' +
            '<div style="font-size:10px;color:#8E8E93;margin-bottom:6px;">' + d.label + '</div>' +
            '<div style="font-size:14px;">' + (d.entrenó ? '🏋️' : '—') + '</div>' +
            '<div style="font-size:14px;margin-top:2px;">' + (d.nutri ? '🥗' : '—') + '</div>' +
            '</div>';
        });
        semanaHTML += '</div>';
        semanaHTML += '<div style="display:flex;gap:12px;margin-bottom:16px;font-size:12px;color:#8E8E93;">' +
          '<span>🏋️ Entrenó</span><span>🥗 Registró nutrición</span></div>';

        // Last workout
        var lastReg = regs7d.length ? regs7d[regs7d.length - 1] : null;
        var workoutHTML = '';
        if(lastReg){
          var ejsData = Array.isArray(lastReg.ejercicios) ? lastReg.ejercicios : [];
          var stars = '';
          var sens = Number(lastReg.rating) || Number(lastReg.sensacion) || 0;
          if(sens){ for(var si=0;si<5;si++) stars += (si < sens ? '★' : '☆'); }
          workoutHTML =
            '<div style="background:#F2F2F7;border:1px solid rgba(0,0,0,0.07);border-radius:16px;padding:16px;margin-bottom:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">' +
              '<div><div style="font-size:14px;font-weight:700;">' + (lastReg.sesion_nombre||lastReg.dia_numero||'Entrenamiento') + '</div>' +
              '<div style="font-size:12px;color:#8E8E93;margin-top:2px;">' + lastReg.fecha + (lastReg.duracion_min ? ' · ' + lastReg.duracion_min + ' min' : '') + '</div></div>' +
              (stars ? '<div style="color:#5A8000;font-size:18px;letter-spacing:1px;">' + stars + '</div>' : '') +
            '</div>' +
            (lastReg.nota ? '<div style="background:rgba(200,224,0,0.06);border-radius:8px;padding:8px 12px;font-size:13px;color:#636366;margin-bottom:10px;">' + lastReg.nota + '</div>' : '') +
            (ejsData.length ?
              '<table style="width:100%;border-collapse:collapse;font-size:12px;">' +
              '<tr style="color:#8E8E93;"><th style="text-align:left;padding:4px 0;font-weight:600;">Ejercicio</th><th style="text-align:center;padding:4px;">Series</th><th style="text-align:center;padding:4px;">Reps</th><th style="text-align:right;padding:4px;">Peso</th></tr>' +
              ejsData.map(function(ej){
                var setsArr = (ej.series || []).filter(function(st){ return st.done; });
                var totalReps = setsArr.reduce(function(s,st){ return s + (parseInt(st.reps)||0); }, 0);
                var maxPeso = setsArr.reduce(function(mx,st){ return Math.max(mx, parseFloat(st.kg)||0); }, 0);
                return '<tr style="border-top:1px solid rgba(0,0,0,0.06);">' +
                  '<td style="padding:6px 0;color:#1C1C1E;">' + (ej.nombre||ej.name||'—') + '</td>' +
                  '<td style="text-align:center;color:#636366;">' + setsArr.length + '</td>' +
                  '<td style="text-align:center;color:#636366;">' + (totalReps||ej.repeticiones||'—') + '</td>' +
                  '<td style="text-align:right;color:#5A8000;font-weight:700;">' + (maxPeso ? maxPeso + ' kg' : '—') + '</td>' +
                '</tr>';
              }).join('') +
              '</table>' : '<div style="color:#8E8E93;font-size:13px;">Sin detalle de ejercicios</div>') +
            '</div>';
        } else {
          workoutHTML = '<div style="background:#F2F2F7;border-radius:12px;padding:16px;color:#8E8E93;font-size:13px;margin-bottom:16px;">Sin entrenamientos registrados todavía</div>';
        }

        // Today's nutrition
        var nutHoy = window.db.getNutricion(a.id, hoy7);
        var nutHTML = '';
        if(nutPlan && nutPlan.comidas && nutPlan.comidas.length){
          var totalKcal = Math.round(window.NutriUI.calcularTotalesDia(nutPlan, nutHoy).kcal), metaKcal = nutPlan.calorias_objetivo || 0;
          nutHTML = '<div style="background:#F2F2F7;border:1px solid rgba(0,0,0,0.07);border-radius:16px;padding:16px;">' +
            '<div style="font-size:13px;font-weight:700;margin-bottom:10px;">Nutrición hoy</div>';
          nutPlan.comidas.forEach(function(comida, ci){
            var opIdx = nutHoy.opciones && nutHoy.opciones[ci] !== undefined ? nutHoy.opciones[ci] : null;
            var comidoKeys = nutHoy.comidos || {};
            var eaten = Object.keys(comidoKeys).some(function(k){ return comidoKeys[k] === true && k.split('_')[0] === String(ci); });
            var opNombre = '';
            if(opIdx !== null && comida.opciones && comida.opciones[opIdx]) {
              opNombre = comida.opciones[opIdx].nombre;
            }
            nutHTML +=
              '<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(0,0,0,0.06);">' +
              '<div>' +
                '<span style="font-size:13px;color:' + (eaten ? '#1C1C1E' : '#8E8E93') + ';">' + comida.nombre + '</span>' +
                (opNombre ? '<span style="font-size:11px;color:#5A8000;margin-left:6px;">· ' + opNombre + '</span>' : '') +
              '</div>' +
              '<span style="font-size:18px;">' + (eaten ? '✅' : '⬜') + '</span>' +
              '</div>';
          });
          var pct = metaKcal ? Math.min(100, Math.round(totalKcal / metaKcal * 100)) : 0;
          nutHTML +=
            '<div style="margin-top:10px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;color:#8E8E93;margin-bottom:4px;">' +
              '<span>' + totalKcal + ' kcal consumidas</span><span>Meta: ' + metaKcal + ' kcal</span>' +
            '</div>' +
            '<div style="height:6px;background:rgba(0,0,0,0.05);border-radius:99px;overflow:hidden;">' +
              '<div style="height:100%;width:' + pct + '%;background:#C8E000;border-radius:99px;"></div>' +
            '</div>' +
            '</div></div>';
        } else {
          nutHTML = '<div style="background:#F2F2F7;border-radius:12px;padding:16px;color:#8E8E93;font-size:13px;">Sin plan de alimentación asignado</div>';
        }

        html = '<div class="coach-card">' +
          '<h3 style="margin-bottom:14px;">📅 Últimos 7 días</h3>' + semanaHTML +
          '<h3 style="margin-bottom:10px;margin-top:4px;">💪 Último entrenamiento</h3>' + workoutHTML +
          '<h3 style="margin-bottom:10px;">🥗 Nutrición hoy</h3>' + nutHTML +
          '</div>';

      } else if(tabActivo === "resumen"){
        var rNombre = (function(){ var r = window.db.getRutinaPorId(a.rutina_id); return r ? r.nombre : (a.rutina_id || "Sin rutina"); })();
        var pNombre = (function(){ var p = window.db.getPlanPorId(a.plan_alimentacion_id); return p ? p.nombre : (a.plan_alimentacion_id || "Sin plan"); })();
        html = "<div class='coach-card'>" +
          "<p>Nombre: " + a.nombre + " " + (a.apellido||"") + " · Edad: " + (a.edad||"—") + (a.genero ? " · " + a.genero : "") + "</p>" +
          "<p>Objetivo: " + nombreObjetivo(a.objetivo) + " · Nivel: " + (a.nivel||"—") + "</p>" +
          "<p>Peso inicial: " + (a.peso_inicial ? a.peso_inicial + " kg" : "—") + " · Peso actual: " + pesoDe(a) + " · Altura: " + (a.altura ? a.altura + " cm" : "—") + "</p>" +
          "<p>Código de acceso: <strong>" + codigoBonito(a.codigo) + "</strong> <button class='btn-coach secondary' style='font-size:11px;padding:4px 10px;' onclick='window.mostrarCodigoAlumno(\"" + a.id + "\")'>Compartir</button>" + (a.activo===false ? " · <strong style='color:#FF453A;'>PAUSADO</strong>" : "") + " · Inicio: " + a.fecha_inicio + "</p>" +
          "<p style='margin-top:8px;'>Rutina: <strong style='color:#5A8000;'>" + rNombre + "</strong></p>" +
          "<p>Plan de alimentación: <strong style='color:#5A8000;'>" + pNombre + "</strong></p>" +
          "<button class='btn-coach secondary' id='btn-editar-perfil' style='margin-top:14px;'>✏️ Editar perfil del alumno</button>" +
          "<button class='btn-coach secondary' id='btn-eliminar-alumno' style='margin-top:8px;color:#FF6B5B;border-color:rgba(255,69,58,.3);'>🗑️ Eliminar alumno</button>" +
        "</div>";
      } else if(tabActivo === "rutina"){
        var rut = window.db.getRutinaPorId(a.rutina_id);
        var ejBib = window.db.getEjercicios();
        html = "<div class='coach-card'>" +
          "<div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;'>" +
            "<div>" +
              "<div style='font-size:14px;font-weight:700;'>" + (rut ? rut.nombre : "Sin rutina asignada") + "</div>" +
              (rut && rut.mesociclo ? "<span style='background:#1C1C1E;border-radius:99px;padding:3px 10px;font-size:11px;color:#C8E000;margin-top:4px;display:inline-block;'>" + rut.mesociclo + "</span>" : "") +
            "</div>" +
            "<button class='btn-coach secondary' id='btn-cambiar-rutina' style='font-size:12px;padding:7px 14px;'>Cambiar rutina</button>" +
          "</div>" +
          (rut ? avisoCompartido("rutina_id", "rutina", "btn-copia-rutina") : "") +
          (rut ? rut.dias.map(function(dia, di){
            return "<div style='margin-bottom:16px;'>" +
              "<div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(0,0,0,0.07);'>" +
                "<span style='font-size:12px;font-weight:700;color:#5A8000;text-transform:uppercase;letter-spacing:0.5px;'>" + dia.nombre + " <span style='color:#8E8E93;font-weight:400;text-transform:none;letter-spacing:0;'>" + (dia.tipo||"") + "</span></span>" +
                "<button class='btn-coach secondary btn-add-ej-dia' data-di='" + di + "' style='font-size:11px;padding:4px 10px;'>+ Ejercicio</button>" +
              "</div>" +
              (dia.ejercicios && dia.ejercicios.length ? dia.ejercicios.map(function(ej, ei){
                return "<div style='display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:#F2F2F7;border-radius:10px;margin-bottom:6px;'>" +
                  "<div style='flex:1;min-width:0;'>" +
                    "<div style='font-size:14px;font-weight:600;'>" + ej.nombre + "</div>" +
                    "<div style='font-size:12px;color:#8E8E93;margin-top:2px;'>" + (ej.series||3) + " series × " + (ej.repeticiones||"12") + (ej.descanso_seg ? " · " + ej.descanso_seg + "s descanso" : "") + (ej.peso_sugerido ? " · " + ej.peso_sugerido + "kg sugerido" : "") + "</div>" +
                    (ej.nota_tecnica ? "<div style='font-size:11px;color:#5A8000;margin-top:4px;line-height:1.4;'>💡 " + ej.nota_tecnica.slice(0,80) + (ej.nota_tecnica.length>80?"…":"") + "</div>" : "") +
                  "</div>" +
                  "<button class='btn-coach secondary btn-edit-ej' data-di='" + di + "' data-ei='" + ei + "' style='font-size:11px;padding:5px 10px;flex-shrink:0;'>✏️ Editar</button>" +
                  "<button class='btn-del-ej' data-di='" + di + "' data-ei='" + ei + "' style='background:none;border:none;color:#FF453A;cursor:pointer;font-size:18px;flex-shrink:0;padding:4px;'>✕</button>" +
                "</div>";
              }).join("") : "<p style='font-size:13px;color:#8E8E93;margin:6px 0;'>Sin ejercicios en este día</p>") +
            "</div>";
          }).join("") : "<p style='color:#8E8E93;text-align:center;padding:20px 0;'>Asigna una rutina para editarla aquí</p>") +
        "</div>";
      } else if(tabActivo === "alimentacion"){
        var plan = window.db.getPlanPorId(a.plan_alimentacion_id);
        html = "<div class='coach-card'>" +
          "<div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;'>" +
            "<div style='font-size:14px;font-weight:700;'>" + (plan ? plan.nombre : "Sin plan asignado") + "</div>" +
            "<button class='btn-coach secondary' id='btn-cambiar-plan' style='font-size:12px;padding:7px 14px;'>Cambiar plan</button>" +
          "</div>" +
          (plan ? avisoCompartido("plan_alimentacion_id", "plan", "btn-copia-plan") : "") +
          (plan ? (
            "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:16px;'>" +
              "<div style='background:#F2F2F7;border-radius:10px;padding:10px 14px;'><div style='font-size:10px;color:#8E8E93;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:4px;'>Kcal objetivo</div><div style='font-size:18px;font-weight:800;color:#5A8000;'>" + (plan.calorias_objetivo||0) + "</div></div>" +
              "<div style='background:#F2F2F7;border-radius:10px;padding:10px 14px;'><div style='font-size:10px;color:#8E8E93;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:4px;'>Proteína</div><div style='font-size:18px;font-weight:800;color:#248A3D;'>" + ((plan.macros||{}).proteina||0) + "g</div></div>" +
              "<div style='background:#F2F2F7;border-radius:10px;padding:10px 14px;'><div style='font-size:10px;color:#8E8E93;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:4px;'>Carbohidratos</div><div style='font-size:18px;font-weight:800;color:#0066CC;'>" + ((plan.macros||{}).carbohidratos||0) + "g</div></div>" +
              "<div style='background:#F2F2F7;border-radius:10px;padding:10px 14px;'><div style='font-size:10px;color:#8E8E93;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:4px;'>Grasas</div><div style='font-size:18px;font-weight:800;color:#B25000;'>" + ((plan.macros||{}).grasas||0) + "g</div></div>" +
            "</div>" +
            "<button class='btn-coach secondary' id='btn-edit-macros' style='width:100%;margin-bottom:14px;'>✏️ Editar kcal y macros</button>" +
            "<div id='comidas-list'>" +
            (plan.comidas||[]).map(function(comida, ci){
              return "<div style='background:#F2F2F7;border-radius:12px;padding:12px 14px;margin-bottom:8px;'>" +
                "<div style='display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;'>" +
                  "<div>" +
                    "<div style='font-size:14px;font-weight:700;'>" + comida.nombre + (comida.hora ? " <span style='color:#8E8E93;font-size:12px;font-weight:400;'>· " + comida.hora + "</span>" : "") + "</div>" +
                    "<div style='font-size:12px;color:#8E8E93;margin-top:2px;'>" + (comida.opciones||[]).length + " opciones</div>" +
                  "</div>" +
                  "<div style='display:flex;gap:6px;'>" +
                    "<button class='btn-coach secondary btn-edit-comida' data-ci='" + ci + "' style='font-size:11px;padding:5px 10px;'>✏️</button>" +
                    "<button class='btn-del-comida' data-ci='" + ci + "' style='background:none;border:none;color:#FF453A;cursor:pointer;font-size:18px;padding:4px;'>✕</button>" +
                  "</div>" +
                "</div>" +
                (comida.opciones||[]).map(function(op, oi){
                  return "<div style='display:flex;align-items:center;gap:8px;padding:6px 8px;background:#FFFFFF;border-radius:8px;margin-bottom:4px;'>" +
                    "<div style='flex:1;font-size:12px;color:#636366;'>" + op.nombre + "</div>" +
                    "<div style='font-size:11px;color:#8E8E93;'>" + (op.calorias_total||0) + " kcal</div>" +
                    "<button class='btn-edit-opcion btn-coach secondary' data-ci='" + ci + "' data-oi='" + oi + "' style='font-size:10px;padding:3px 8px;'>✏️</button>" +
                    "<button class='btn-del-opcion' data-ci='" + ci + "' data-oi='" + oi + "' style='background:none;border:none;color:#FF453A;cursor:pointer;font-size:14px;padding:2px 4px;'>✕</button>" +
                  "</div>";
                }).join("") +
                "<button class='btn-coach secondary btn-add-opcion' data-ci='" + ci + "' style='font-size:11px;padding:5px 10px;margin-top:6px;width:100%;'>+ Opción de comida</button>" +
              "</div>";
            }).join("") +
            "</div>" +
            "<button class='btn-coach secondary' id='btn-add-comida' style='width:100%;margin-top:6px;'>+ Agregar comida</button>"
          ) : "<p style='color:#8E8E93;text-align:center;padding:20px 0;'>Asigna un plan para editarlo aquí</p>") +
        "</div>";
      } else if(tabActivo === "progreso"){
        var pesos = window.db.getPesos(a.id), regs = window.db.getRegistros(a.id), medallas = window.db.getMedallas(a.id);
        html = "<div class='coach-card'><h3 style='margin-bottom:10px;'>Peso</h3><div id='coach-graf-peso' style='margin-bottom:16px;'></div>" +
          "<p>" + regs.length + (regs.length===1?" entreno":" entrenos") + " · racha de " + window.db.calcularRacha(a.id) + " · " + medallas.length + "/" + window.db.MEDALLAS_DEF.length + " medallas</p>" +
          "<div style='margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;'>" +
          window.db.MEDALLAS_DEF.filter(function(m){ return medallas.indexOf(m.id) !== -1; }).map(function(m){ return "<span style='background:#F2F2F7;border-radius:8px;padding:6px 10px;font-size:12px;'>" + m.icono + " " + m.nombre + "</span>"; }).join("") +
          "</div></div>";
      } else if(tabActivo === "notas"){
        var notas = window.db.getNotas(a.id);
        html = "<div class='coach-card'>" + notas.map(function(n){ return "<p style='margin-bottom:8px;border-bottom:1px solid rgba(0,0,0,0.06);padding-bottom:8px;'>" + n.fecha + " — " + n.texto + "</p>"; }).join("") +
          "<textarea id='nueva-nota' placeholder='Escribe una nota de seguimiento...' style='width:100%;margin-top:10px;padding:10px;border-radius:8px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);'></textarea>" +
          "<button class='btn-coach' id='btn-enviar-nota' style='margin-top:8px;'>Enviar nota</button></div>";
      }
      box.innerHTML = html;
      if(tabActivo === "progreso") window.FITAPP_GRAFICA.peso($("#coach-graf-peso"), window.db.getPesos(a.id), { unidad:"kg" });
      function copiaPropia(btnId, coleccion, campo, guardar){
        var btn = document.getElementById(btnId);
        if(btn) btn.addEventListener("click", function(){
          var copia = JSON.parse(JSON.stringify(coleccion(a[campo])));
          copia.id = window.db.generarId(campo === "rutina_id" ? "r" : "p"); copia.nombre += " · " + a.nombre;
          guardar(copia); a[campo] = copia.id; window.db.saveAlumno(a); renderTab();
          window.mostrarToast("Ahora " + a.nombre + " tiene su propia copia");
        });
      }
      copiaPropia("btn-copia-rutina", window.db.getRutinaPorId, "rutina_id", window.db.saveRutina);
      copiaPropia("btn-copia-plan", window.db.getPlanPorId, "plan_alimentacion_id", window.db.savePlan);

      if(tabActivo === "resumen"){
        $("#btn-editar-perfil").addEventListener("click", function(){
          abrirModalEditarAlumno(a, function(actualizado){
            a = actualizado;
            render();
          });
        });
        $("#btn-eliminar-alumno").addEventListener("click", function(){
          if(!confirm("¿Eliminar a " + a.nombre + " " + (a.apellido||"") + "? Esta acción no se puede deshacer.")) return;
          window.db.deleteAlumno(a.id);
          render_alumnos();
        });
      }
      if(tabActivo === "rutina"){
        var ejBib2 = window.db.getEjercicios();
        // Cambiar rutina asignada
        var btnCambiarRut = document.getElementById("btn-cambiar-rutina");
        if(btnCambiarRut) btnCambiarRut.addEventListener("click", function(){
          var rutinas = window.db.getRutinas();
          coachModal("Cambiar rutina", "<select id='sel-rutina' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;'>" +
            rutinas.map(function(r){ return "<option value='"+r.id+"'" + (r.id===a.rutina_id?" selected":"") + ">"+r.nombre+"</option>"; }).join("") +
            "</select><button class='btn-coach' id='guardar-rutina-sel' style='margin-top:14px;'>Guardar</button>", function(){
            document.getElementById("guardar-rutina-sel").addEventListener("click", function(){
              a.rutina_id = document.getElementById("sel-rutina").value; window.db.saveAlumno(a); window.cerrarCoachModal(); renderTab();
            });
          });
        });
        // Editar ejercicio
        box.querySelectorAll(".btn-edit-ej").forEach(function(btn){
          btn.addEventListener("click", function(){
            var di = parseInt(this.getAttribute("data-di"),10), ei = parseInt(this.getAttribute("data-ei"),10);
            var rr = window.db.getRutinaPorId(a.rutina_id); if(!rr) return;
            var ej = rr.dias[di].ejercicios[ei];
            coachModal("✏️ Editar ejercicio", "<div class='coach-form'>" +
              "<label>Nombre</label><input id='ee-nom' value='" + (ej.nombre||"").replace(/'/g,"&#39;") + "'>" +
              "<div class='row2'><div><label>Series</label><input id='ee-series' type='number' value='" + (ej.series||3) + "'></div><div><label>Reps / RIR</label><input id='ee-reps' value='" + (ej.repeticiones||"12") + "'></div></div>" +
              "<div class='row2'><div><label>Descanso (seg)</label><input id='ee-desc' type='number' value='" + (ej.descanso_seg||90) + "'></div><div><label>Peso sugerido (kg)</label><input id='ee-peso' type='number' step='0.5' value='" + (ej.peso_sugerido||0) + "'></div></div>" +
              "<label>Video URL (YouTube / TikTok)</label><input id='ee-vid' value='" + (ej.video_url||"") + "' placeholder='https://...'>" +
              "<label>💡 Técnica TikTok</label><p style='font-size:11px;color:#8E8E93;margin:-6px 0 6px;'>Escribe cues, errores comunes y tips estilo TikTok trainer</p>" +
              "<textarea id='ee-tec' style='width:100%;min-height:130px;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;resize:vertical;font-family:inherit;font-size:13px;' placeholder='🔥 Cue: empuja el suelo, no jales la barra&#10;⚠️ Error: no redondees la espalda baja&#10;✅ Tip: exhala en el esfuerzo, inhala en la bajada'>" + (ej.nota_tecnica||"") + "</textarea>" +
              "<button class='btn-coach' id='ee-guardar' style='margin-top:14px;'>Guardar cambios</button>" +
            "</div>", function(){
              document.getElementById("ee-guardar").addEventListener("click", function(){
                var rr2 = window.db.getRutinaPorId(a.rutina_id); if(!rr2) return;
                var e2 = rr2.dias[di].ejercicios[ei];
                e2.nombre = document.getElementById("ee-nom").value;
                e2.series = parseInt(document.getElementById("ee-series").value,10)||3;
                e2.repeticiones = document.getElementById("ee-reps").value;
                e2.descanso_seg = parseInt(document.getElementById("ee-desc").value,10)||90;
                e2.peso_sugerido = parseFloat(document.getElementById("ee-peso").value)||0;
                e2.video_url = document.getElementById("ee-vid").value;
                e2.nota_tecnica = document.getElementById("ee-tec").value;
                e2.sets = Array.from({length:e2.series}, function(_,si){ return (e2.sets&&e2.sets[si]) ? e2.sets[si] : {reps:10,peso:e2.peso_sugerido||0}; });
                window.db.saveRutina(rr2); window.cerrarCoachModal(); renderTab();
              });
            });
          });
        });
        // Eliminar ejercicio
        box.querySelectorAll(".btn-del-ej").forEach(function(btn){
          btn.addEventListener("click", function(){
            if(!confirm("¿Quitar este ejercicio?")) return;
            var di = parseInt(this.getAttribute("data-di"),10), ei = parseInt(this.getAttribute("data-ei"),10);
            var rr = window.db.getRutinaPorId(a.rutina_id); if(!rr) return;
            rr.dias[di].ejercicios.splice(ei,1); window.db.saveRutina(rr); renderTab();
          });
        });
        // Agregar ejercicio al día
        box.querySelectorAll(".btn-add-ej-dia").forEach(function(btn){
          btn.addEventListener("click", function(){
            var di = parseInt(this.getAttribute("data-di"),10);
            coachModal("➕ Agregar ejercicio", "<div class='coach-form'>" +
              "<label>Ejercicio</label><select id='ae-bib' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;'>" +
              ejBib2.map(function(e){ return "<option value='"+e.id+"'>"+e.nombre+" ("+e.grupo+")</option>"; }).join("") + "</select>" +
              "<div class='row2'><div><label>Series</label><input id='ae-series' type='number' value='3'></div><div><label>Reps / RIR</label><input id='ae-reps' value='12'></div></div>" +
              "<div class='row2'><div><label>Descanso (seg)</label><input id='ae-desc' type='number' value='90'></div><div><label>Peso sugerido (kg)</label><input id='ae-peso' type='number' step='0.5' value='0'></div></div>" +
              "<label>Video URL (opcional)</label><input id='ae-vid' placeholder='https://...'>" +
              "<label>💡 Técnica TikTok</label>" +
              "<textarea id='ae-tec' style='width:100%;min-height:100px;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;resize:vertical;font-family:inherit;font-size:13px;' placeholder='Tips de técnica para este ejercicio...'></textarea>" +
              "<button class='btn-coach' id='ae-confirmar' style='margin-top:14px;'>Agregar</button>" +
            "</div>", function(){
              document.getElementById("ae-confirmar").addEventListener("click", function(){
                var selId = document.getElementById("ae-bib").value;
                var ejBase = ejBib2.filter(function(e){ return e.id===selId; })[0] || {};
                var series = parseInt(document.getElementById("ae-series").value,10)||3;
                var rr = window.db.getRutinaPorId(a.rutina_id); if(!rr) return;
                rr.dias[di].ejercicios.push({
                  id: window.db.generarId("ej"), nombre: ejBase.nombre||"Ejercicio", grupo: ejBase.grupo||"",
                  series: series, repeticiones: document.getElementById("ae-reps").value||"12",
                  descanso_seg: parseInt(document.getElementById("ae-desc").value,10)||90,
                  peso_sugerido: parseFloat(document.getElementById("ae-peso").value)||0,
                  video_url: document.getElementById("ae-vid").value || (ejBase.video_url||""),
                  foto: ejBase.foto||"", nota_tecnica: document.getElementById("ae-tec").value,
                  sets: Array.from({length:series}, function(){ return {reps:10,peso:0}; })
                });
                window.db.saveRutina(rr); window.cerrarCoachModal(); renderTab();
              });
            });
          });
        });
      }
      if(tabActivo === "alimentacion"){
        var planEdit = window.db.getPlanPorId(a.plan_alimentacion_id);
        // Cambiar plan asignado
        var btnCambiarPlan = document.getElementById("btn-cambiar-plan");
        if(btnCambiarPlan) btnCambiarPlan.addEventListener("click", function(){
          var planes = window.db.getPlanes();
          coachModal("Cambiar plan", "<select id='sel-plan' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;'>" +
            planes.map(function(p){ return "<option value='"+p.id+"'" + (p.id===a.plan_alimentacion_id?" selected":"") + ">"+p.nombre+"</option>"; }).join("") +
            "</select><button class='btn-coach' id='guardar-plan-sel' style='margin-top:14px;'>Guardar</button>", function(){
            document.getElementById("guardar-plan-sel").addEventListener("click", function(){
              a.plan_alimentacion_id = document.getElementById("sel-plan").value; window.db.saveAlumno(a); window.cerrarCoachModal(); renderTab();
            });
          });
        });
        if(planEdit){
          // Editar kcal y macros
          var btnEditMacros = document.getElementById("btn-edit-macros");
          if(btnEditMacros) btnEditMacros.addEventListener("click", function(){
            var m = planEdit.macros||{};
            coachModal("✏️ Editar kcal y macros", "<div class='coach-form'>" +
              "<label>Kcal objetivo</label><input id='em-kcal' type='number' value='" + (planEdit.calorias_objetivo||2000) + "'>" +
              "<div class='row2'><div><label>Proteína (g)</label><input id='em-prot' type='number' value='" + (m.proteina||150) + "'></div><div><label>Carbohidratos (g)</label><input id='em-carb' type='number' value='" + (m.carbohidratos||250) + "'></div></div>" +
              "<div><label>Grasas (g)</label><input id='em-gras' type='number' value='" + (m.grasas||70) + "'></div>" +
              "<button class='btn-coach' id='em-guardar' style='margin-top:14px;'>Guardar</button>" +
            "</div>", function(){
              document.getElementById("em-guardar").addEventListener("click", function(){
                var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
                pp.calorias_objetivo = parseInt(document.getElementById("em-kcal").value,10)||2000;
                pp.macros = { proteina: parseInt(document.getElementById("em-prot").value,10)||150, carbohidratos: parseInt(document.getElementById("em-carb").value,10)||250, grasas: parseInt(document.getElementById("em-gras").value,10)||70 };
                window.db.savePlan(pp); window.cerrarCoachModal(); renderTab();
              });
            });
          });
          // Editar comida (nombre + hora)
          box.querySelectorAll(".btn-edit-comida").forEach(function(btn){
            btn.addEventListener("click", function(){
              var ci = parseInt(this.getAttribute("data-ci"),10);
              var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
              var com = pp.comidas[ci];
              coachModal("✏️ Editar comida", "<div class='coach-form'>" +
                "<label>Nombre</label><input id='ec-nom' value='" + (com.nombre||"").replace(/'/g,"&#39;") + "'>" +
                "<label>Hora</label><input id='ec-hora' type='time' value='" + (com.hora||"12:00") + "'>" +
                "<label>Descripción</label><textarea id='ec-desc' style='width:100%;padding:8px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;min-height:60px;'>" + (com.descripcion||"") + "</textarea>" +
                "<button class='btn-coach' id='ec-guardar' style='margin-top:14px;'>Guardar</button>" +
              "</div>", function(){
                document.getElementById("ec-guardar").addEventListener("click", function(){
                  var pp2 = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp2) return;
                  pp2.comidas[ci].nombre = document.getElementById("ec-nom").value;
                  pp2.comidas[ci].hora = document.getElementById("ec-hora").value;
                  pp2.comidas[ci].descripcion = document.getElementById("ec-desc").value;
                  window.db.savePlan(pp2); window.cerrarCoachModal(); renderTab();
                });
              });
            });
          });
          // Eliminar comida
          box.querySelectorAll(".btn-del-comida").forEach(function(btn){
            btn.addEventListener("click", function(){
              if(!confirm("¿Eliminar esta comida del plan?")) return;
              var ci = parseInt(this.getAttribute("data-ci"),10);
              var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
              pp.comidas.splice(ci,1); window.db.savePlan(pp); renderTab();
            });
          });
          // Editar opción de comida
          box.querySelectorAll(".btn-edit-opcion").forEach(function(btn){
            btn.addEventListener("click", function(){
              var ci = parseInt(this.getAttribute("data-ci"),10), oi = parseInt(this.getAttribute("data-oi"),10);
              var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
              var op = pp.comidas[ci].opciones[oi];
              coachModal("✏️ Editar opción", "<div class='coach-form'>" +
                "<label>Nombre de la opción</label><input id='eo-nom' value='" + (op.nombre||"").replace(/'/g,"&#39;") + "'>" +
                "<label>Kcal totales</label><input id='eo-kcal' type='number' value='" + (op.calorias_total||0) + "'>" +
                "<label>Alimentos (uno por línea: cantidad nombre kcal prot carb gras)</label>" +
                "<textarea id='eo-ings' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;min-height:140px;font-family:monospace;font-size:12px;'>" +
                (op.alimentos||[]).map(function(al){ return (al.cantidad||"") + " | " + al.nombre + " | " + (al.calorias||0) + " kcal | P:" + (al.proteina||0) + "g | C:" + (al.carbos||0) + "g | G:" + (al.grasas||0) + "g"; }).join("\n") +
                "</textarea>" +
                "<p style='font-size:10px;color:#8E8E93;margin-top:4px;'>Formato: cantidad | nombre | kcal | P:Xg | C:Xg | G:Xg</p>" +
                "<button class='btn-coach' id='eo-guardar' style='margin-top:14px;'>Guardar</button>" +
              "</div>", function(){
                document.getElementById("eo-guardar").addEventListener("click", function(){
                  var pp2 = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp2) return;
                  var op2 = pp2.comidas[ci].opciones[oi];
                  op2.nombre = document.getElementById("eo-nom").value;
                  op2.calorias_total = parseInt(document.getElementById("eo-kcal").value,10)||0;
                  var lines = document.getElementById("eo-ings").value.split("\n").filter(function(l){ return l.trim(); });
                  op2.alimentos = lines.map(function(line){
                    var parts = line.split("|").map(function(s){ return s.trim(); });
                    return {
                      cantidad: parts[0]||"", nombre: parts[1]||"Alimento",
                      calorias: parseInt((parts[2]||"0").replace(/[^\d]/g,""))||0,
                      proteina: parseInt((parts[3]||"0").replace(/[^\d]/g,""))||0,
                      carbos: parseInt((parts[4]||"0").replace(/[^\d]/g,""))||0,
                      grasas: parseInt((parts[5]||"0").replace(/[^\d]/g,""))||0
                    };
                  });
                  window.db.savePlan(pp2); window.cerrarCoachModal(); renderTab();
                });
              });
            });
          });
          // Eliminar opción
          box.querySelectorAll(".btn-del-opcion").forEach(function(btn){
            btn.addEventListener("click", function(){
              if(!confirm("¿Eliminar esta opción?")) return;
              var ci = parseInt(this.getAttribute("data-ci"),10), oi = parseInt(this.getAttribute("data-oi"),10);
              var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
              pp.comidas[ci].opciones.splice(oi,1); window.db.savePlan(pp); renderTab();
            });
          });
          // Agregar opción a comida
          box.querySelectorAll(".btn-add-opcion").forEach(function(btn){
            btn.addEventListener("click", function(){
              var ci = parseInt(this.getAttribute("data-ci"),10);
              coachModal("➕ Nueva opción", "<div class='coach-form'>" +
                "<label>Nombre de la opción</label><input id='ao-nom' placeholder='Ej: Avena proteica con banana 🔥'>" +
                "<label>Kcal totales</label><input id='ao-kcal' type='number' value='0'>" +
                "<label>Alimentos (uno por línea)</label>" +
                "<textarea id='ao-ings' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;min-height:120px;font-family:monospace;font-size:12px;' placeholder='70g | Avena en hojuelas | 266 kcal | P:10g | C:47g | G:5g\n1 unidad | Banana | 89 kcal | P:1g | C:23g | G:0g'></textarea>" +
                "<button class='btn-coach' id='ao-guardar' style='margin-top:14px;'>Agregar opción</button>" +
              "</div>", function(){
                document.getElementById("ao-guardar").addEventListener("click", function(){
                  var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
                  var lines = document.getElementById("ao-ings").value.split("\n").filter(function(l){ return l.trim(); });
                  pp.comidas[ci].opciones.push({
                    nombre: document.getElementById("ao-nom").value||"Nueva opción",
                    calorias_total: parseInt(document.getElementById("ao-kcal").value,10)||0,
                    alimentos: lines.map(function(line){
                      var parts = line.split("|").map(function(s){ return s.trim(); });
                      return { cantidad:parts[0]||"", nombre:parts[1]||"Alimento", calorias:parseInt((parts[2]||"0").replace(/[^\d]/g,""))||0, proteina:parseInt((parts[3]||"0").replace(/[^\d]/g,""))||0, carbos:parseInt((parts[4]||"0").replace(/[^\d]/g,""))||0, grasas:parseInt((parts[5]||"0").replace(/[^\d]/g,""))||0 };
                    })
                  });
                  window.db.savePlan(pp); window.cerrarCoachModal(); renderTab();
                });
              });
            });
          });
          // Agregar comida nueva
          var btnAddComida = document.getElementById("btn-add-comida");
          if(btnAddComida) btnAddComida.addEventListener("click", function(){
            coachModal("➕ Nueva comida", "<div class='coach-form'>" +
              "<label>Nombre</label><input id='nc-nom' placeholder='Ej: Desayuno'>" +
              "<label>Hora</label><input id='nc-hora' type='time' value='08:00'>" +
              "<label>Descripción</label><textarea id='nc-desc' style='width:100%;padding:8px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;min-height:60px;'></textarea>" +
              "<button class='btn-coach' id='nc-guardar' style='margin-top:14px;'>Crear comida</button>" +
            "</div>", function(){
              document.getElementById("nc-guardar").addEventListener("click", function(){
                var pp = window.db.getPlanPorId(a.plan_alimentacion_id); if(!pp) return;
                pp.comidas.push({ nombre: document.getElementById("nc-nom").value||"Comida", hora: document.getElementById("nc-hora").value, descripcion: document.getElementById("nc-desc").value, opciones:[] });
                window.db.savePlan(pp); window.cerrarCoachModal(); renderTab();
              });
            });
          });
        }
      }
      if(tabActivo === "notas"){
        $("#btn-enviar-nota").addEventListener("click", function(){
          var txt = $("#nueva-nota").value.trim();
          if(!txt) return;
          window.db.saveNota(a.id, { fecha: window.db.fechaHoy(), texto: txt, leida:false });
          renderTab();
        });
      }
    }
    $("#sec-alumnos").innerHTML = "<p style='color:#636366;padding:40px 0;text-align:center;'>Abriendo la ficha de " + a.nombre + "…</p>";
    window.db.initAlumnoParaCoach(id).catch(function(){
      window.mostrarToast("Sin conexión: puede faltar información");
    }).then(render);
  }

  // ── RUTINAS ──────────────────────────────────────────────
  window.render_rutinas = function(){
    var rutinas = window.db.getRutinas().filter(function(r){ return !r.auto; });
    var html = "<h1>Rutinas</h1><button class='btn-coach' id='btn-add-rutina' style='margin-bottom:18px;'>+ Nueva rutina</button>";
    rutinas.forEach(function(r){
      html += "<div class='coach-card'><strong>" + r.nombre + "</strong>" + (r.mesociclo ? " — " + r.mesociclo : "") + "<br>" +
        "<span style='color:#999;font-size:.85rem;'>" + r.dias.length + (r.dias.length===1?" día · ":" días · ") + (r.nivel||"") + " · " + cuantos("rutina_id", r.id) + "</span>" + botonesEditar(r.id) + "</div>";
    });
    $("#sec-rutinas").innerHTML = html;
    $("#btn-add-rutina").addEventListener("click", function(){ abrirBuilderRutina(); });
    enlazarEditar("#sec-rutinas", "rutina_id", "rutina", function(id){ abrirBuilderRutina(window.db.getRutinaPorId(id)); },
      function(id){ window.db.deleteRutina(id); window.render_rutinas(); });
  };

  function cuantos(campo, id){
    var n = window.db.getAlumnos().filter(function(a){ return a[campo] === id; }).length;
    return n === 0 ? "sin alumnos" : n === 1 ? "1 alumno" : n + " alumnos";
  }
  function botonesEditar(id){
    return "<div style='display:flex;gap:8px;margin-top:12px;'>" +
      "<button class='btn-coach secondary be-editar' data-id='" + id + "' style='font-size:12px;padding:7px 14px;'>Editar</button>" +
      "<button class='btn-coach secondary be-borrar' data-id='" + id + "' style='font-size:12px;padding:7px 14px;color:#D70015;'>Eliminar</button></div>";
  }
  function enlazarEditar(sec, campo, que, editar, borrar){
    document.querySelectorAll(sec + " .be-editar").forEach(function(b){ b.addEventListener("click", function(){ editar(this.getAttribute("data-id")); }); });
    document.querySelectorAll(sec + " .be-borrar").forEach(function(b){ b.addEventListener("click", function(){
      var id = this.getAttribute("data-id"), n = window.db.getAlumnos().filter(function(a){ return a[campo] === id; });
      if(n.length){ alert("No se puede eliminar porque está en uso por " + n.map(function(a){ return a.nombre; }).join(", ") + ". Cámbiaselo antes."); return; }
      if(confirm("¿Eliminar " + (que === "plan" ? "este plan" : "esta rutina") + "? No se puede deshacer.")) borrar(id);
    }); });
  }

  function abrirBuilderRutina(previa){
    var rutina = previa ? JSON.parse(JSON.stringify(previa)) : { id: window.db.generarId("r"), nombre:"", descripcion:"", objetivo:"ganancia_muscular", nivel:"principiante", duracion_semanas:4, mesociclo:"", dias:[] };

    function render(){
      var body = "<div class='coach-form'>" +
        "<label>Nombre</label><input id='rb-nombre' value='" + rutina.nombre + "'>" +
        "<label>Mesociclo (texto del chip)</label><input id='rb-meso' value='" + (rutina.mesociclo||"") + "'>" +
        "<div class='row2'><div><label>Nivel</label><select id='rb-nivel'><option value='principiante'>Principiante</option><option value='intermedio'>Intermedio</option><option value='avanzado'>Avanzado</option></select></div>" +
        "<div><label>Semanas</label><input id='rb-semanas' type='number' value='" + (rutina.duracion_semanas||4) + "'></div></div>" +
        "<div id='rb-dias-list'></div>" +
        "<button class='btn-coach secondary' id='rb-add-dia' style='margin-top:8px;'>+ Agregar día</button>" +
        "<button class='btn-coach' id='rb-guardar' style='margin-top:16px;'>Guardar rutina</button></div>";
      var overlay = coachModal(previa ? "Editar rutina" : "Nueva rutina", body, mount);
      function mount(){
        if(rutina.nivel) $("#rb-nivel").value = rutina.nivel;
        $("#rb-add-dia").addEventListener("click", function(){
          rutina.dias.push({ numero: rutina.dias.length+1, nombre:"Día " + (rutina.dias.length+1), tipo:"fuerza", ejercicios:[] });
          renderDias();
        });
        $("#rb-guardar").addEventListener("click", function(){
          rutina.nombre = $("#rb-nombre").value.trim();
          rutina.mesociclo = $("#rb-meso").value.trim();
          rutina.nivel = $("#rb-nivel").value;
          rutina.duracion_semanas = parseInt($("#rb-semanas").value,10) || 4;
          if(!rutina.nombre){ alert("Ponle un nombre a la rutina"); return; }
          if(!rutina.dias.length){ alert("Agrega al menos un día"); return; }
          var fijos = rutina.dias.map(function(d){ return d.dia_semana; }).filter(Boolean);
          if(fijos.length && fijos.length < rutina.dias.length){ alert("Pon el día de la semana en todos los días, o en ninguno."); return; }
          if(fijos.some(function(d,i){ return fijos.indexOf(d) !== i; })){ alert("Hay dos sesiones el mismo día de la semana."); return; }
          rutina.dias.forEach(function(d,i){ d.numero = i+1; });
          window.db.saveRutina(rutina);
          window.cerrarCoachModal();
          render_rutinas();
        });
        renderDias();
      }
      function renderDias(){
        var box = $("#rb-dias-list");
        box.innerHTML = rutina.dias.map(function(d, di){
          return "<div class='dia-builder-block'><div class='row2'>" +
            "<input value='" + d.nombre + "' data-di='" + di + "' class='dia-nombre-input' placeholder='Nombre del día'>" +
            "<select data-di='" + di + "' class='dia-tipo-select'><option value='fuerza'" + (d.tipo==="fuerza"?" selected":"") + ">Fuerza</option><option value='cardio'" + (d.tipo==="cardio"?" selected":"") + ">Cardio</option><option value='descanso'" + (d.tipo==="descanso"?" selected":"") + ">Descanso</option></select></div>" +
            "<div class='row2'><select data-di='" + di + "' class='dia-semana-select' aria-label='Día de la semana'><option value=''>Repartir solo</option>" +
              ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"].map(function(x){ return "<option" + (d.dia_semana===x?" selected":"") + ">" + x + "</option>"; }).join("") + "</select>" +
            "<button class='btn-coach secondary btn-quitar-dia' data-di='" + di + "' style='font-size:.8rem;color:#D70015;'>Quitar día</button></div>" +
            "<div id='ej-list-" + di + "'>" + d.ejercicios.map(function(e,ei){ return "<div class='ejercicio-builder-row'><span>" + e.nombre + " — " + e.series + "x" + e.repeticiones + "</span><button data-di='" + di + "' data-ei='" + ei + "' class='btn-quitar-ej' style='background:none;border:none;color:#c0392b;cursor:pointer;'>✕</button></div>"; }).join("") + "</div>" +
            "<button class='btn-coach secondary' data-di='" + di + "' style='margin-top:6px;font-size:.8rem;' id='btn-add-ej-" + di + "'>+ Ejercicio</button>" +
            "</div>";
        }).join("");

        box.querySelectorAll(".dia-nombre-input").forEach(function(inp){ inp.addEventListener("input", function(){ rutina.dias[this.getAttribute("data-di")].nombre = this.value; }); });
        box.querySelectorAll(".dia-tipo-select").forEach(function(sel){ sel.addEventListener("change", function(){ rutina.dias[this.getAttribute("data-di")].tipo = this.value; }); });
        box.querySelectorAll(".dia-semana-select").forEach(function(sel){ sel.addEventListener("change", function(){ rutina.dias[this.getAttribute("data-di")].dia_semana = this.value; }); });
        box.querySelectorAll(".btn-quitar-dia").forEach(function(b){ b.addEventListener("click", function(){ rutina.dias.splice(this.getAttribute("data-di"),1); renderDias(); }); });
        box.querySelectorAll(".btn-quitar-ej").forEach(function(b){ b.addEventListener("click", function(){
          rutina.dias[this.getAttribute("data-di")].ejercicios.splice(this.getAttribute("data-ei"),1); renderDias();
        }); });
        rutina.dias.forEach(function(d, di){
          var btn = document.getElementById("btn-add-ej-" + di);
          if(btn) btn.addEventListener("click", function(){ abrirSelectorEjercicio(di); });
        });
      }
      function abrirSelectorEjercicio(diIdx){
        var biblioteca = window.db.getEjercicios();
        var sub = el("<div id='coach-modal-overlay'><div class='modal-box'><h2>Agregar ejercicio</h2>" +
          "<select id='sel-ej-bib' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;margin-bottom:10px;'>" +
          biblioteca.map(function(e){ return "<option value='"+e.id+"'>"+e.nombre+" ("+e.grupo+")</option>"; }).join("") + "</select>" +
          "<div class='row2'><input id='ej-series' type='number' placeholder='Series' value='3'><input id='ej-reps' placeholder='Reps/RIR' value='12/RIR 2'></div>" +
          "<div class='row2'><input id='ej-descanso' type='number' placeholder='Descanso seg' value='90'><input id='ej-video' placeholder='URL de vídeo (opcional)'></div>" +
          "<input id='ej-foto' placeholder='URL de imagen del ejercicio (opcional)' style='width:100%;margin-top:8px;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;'>" +
          "<textarea id='ej-nota' placeholder='Nota técnica' style='width:100%;margin-top:8px;padding:8px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;'></textarea>" +
          "<button class='btn-coach' id='ej-confirmar' style='margin-top:12px;'>Agregar</button></div></div>");
        document.body.appendChild(sub);
        sub.addEventListener("click", function(e){ if(e.target===sub) sub.remove(); });
        sub.querySelector("#ej-confirmar").addEventListener("click", function(){
          var ejBib = biblioteca.filter(function(e){ return e.id === sub.querySelector("#sel-ej-bib").value; })[0];
          rutina.dias[diIdx].ejercicios.push({
            id: window.db.generarId("ej"), nombre: ejBib.nombre, grupo: ejBib.grupo,
            series: parseInt(sub.querySelector("#ej-series").value,10)||3, repeticiones: sub.querySelector("#ej-reps").value,
            descanso_seg: parseInt(sub.querySelector("#ej-descanso").value,10)||90, nota_tecnica: sub.querySelector("#ej-nota").value,
            video_url: sub.querySelector("#ej-video").value, foto: sub.querySelector("#ej-foto").value,
            sets: Array.from({length: parseInt(sub.querySelector("#ej-series").value,10)||3}, function(){ return {reps:10, peso:0}; })
          });
          sub.remove();
          renderDias();
        });
      }
    }
    render();
  }

  // ── ALIMENTACIÓN ─────────────────────────────────────────
  window.render_alimentacion = function(){
    var planes = window.db.getPlanes().filter(function(p){ return !p.auto; });
    var html = "<h1>Alimentación</h1><button class='btn-coach' id='btn-add-plan' style='margin-bottom:18px;'>+ Nuevo plan</button>";
    planes.forEach(function(p){
      html += "<div class='coach-card'><strong>" + p.nombre + "</strong><br><span style='color:#999;font-size:.85rem;'>" + p.calorias_objetivo + " kcal · " + p.comidas.length + " comidas · " + cuantos("plan_alimentacion_id", p.id) + "</span>" + botonesEditar(p.id) + "</div>";
    });
    $("#sec-alimentacion").innerHTML = html;
    $("#btn-add-plan").addEventListener("click", function(){ abrirBuilderPlan(); });
    enlazarEditar("#sec-alimentacion", "plan_alimentacion_id", "plan", function(id){ abrirBuilderPlan(window.db.getPlanPorId(id)); },
      function(id){ window.db.deletePlan(id); window.render_alimentacion(); });
  };

  function abrirBuilderPlan(previo){
    var plan = previo ? JSON.parse(JSON.stringify(previo)) : { id: window.db.generarId("p"), nombre:"", objetivo:"ganancia_muscular", calorias_objetivo:2200, macros:{proteina:150,carbohidratos:250,grasas:70}, descripcion:"", comidas:[] };
    function render(){
      var body = "<div class='coach-form'>" +
        "<label>Nombre del plan</label><input id='pb-nombre' value='" + plan.nombre + "'>" +
        "<label>Descripción</label><textarea id='pb-desc'>" + (plan.descripcion||"") + "</textarea>" +
        "<div class='row2'><div><label>Kcal objetivo</label><input id='pb-kcal' type='number' value='" + plan.calorias_objetivo + "'></div><div><label>Proteína obj (g)</label><input id='pb-prot' type='number' value='" + plan.macros.proteina + "'></div></div>" +
        "<div class='row2'><div><label>Carbos obj (g)</label><input id='pb-carb' type='number' value='" + plan.macros.carbohidratos + "'></div><div><label>Grasas obj (g)</label><input id='pb-gras' type='number' value='" + plan.macros.grasas + "'></div></div>" +
        "<div id='pb-comidas-list'></div>" +
        "<button class='btn-coach secondary' id='pb-add-comida' style='margin-top:8px;'>+ Agregar comida</button>" +
        "<button class='btn-coach' id='pb-guardar' style='margin-top:16px;'>Guardar plan</button></div>";
      coachModal(previo ? "Editar plan" : "Nuevo plan de alimentación", body, function(){
        $("#pb-add-comida").addEventListener("click", function(){
          plan.comidas.push({ nombre:"Comida " + (plan.comidas.length+1), hora:"08:00", descripcion:"", opciones:[] });
          renderComidas();
        });
        $("#pb-guardar").addEventListener("click", function(){
          plan.nombre = $("#pb-nombre").value.trim();
          plan.descripcion = $("#pb-desc").value;
          plan.calorias_objetivo = parseInt($("#pb-kcal").value,10)||2200;
          plan.macros = { proteina: parseInt($("#pb-prot").value,10)||150, carbohidratos: parseInt($("#pb-carb").value,10)||250, grasas: parseInt($("#pb-gras").value,10)||70 };
          if(!plan.nombre){ alert("Ponle un nombre al plan"); return; }
          var vacia = plan.comidas.find(function(c){ return !c.opciones.length; });
          if(!plan.comidas.length || vacia){ alert(vacia ? "Agrega alimentos a " + vacia.nombre + ", o quítala." : "Agrega al menos una comida"); return; }
          window.db.savePlan(plan);
          window.cerrarCoachModal();
          render_alimentacion();
        });
        renderComidas();
      });
      function renderComidas(){
        var box = $("#pb-comidas-list");
        box.innerHTML = plan.comidas.map(function(c, ci){
          return "<div class='dia-builder-block'><input class='comida-nombre' data-ci='" + ci + "' value='" + c.nombre + "' placeholder='Nombre comida'>" +
            "<div id='op-list-" + ci + "'>" + c.opciones.map(function(o,oi){ return "<div class='ejercicio-builder-row'><span>" + o.nombre + " — " + o.alimentos.length + " alimentos — " + o.calorias_total + " kcal</span></div>"; }).join("") + "</div>" +
            "<button class='btn-coach secondary' data-ci='" + ci + "' style='margin-top:6px;font-size:.8rem;' id='btn-add-op-" + ci + "'>+ Opción de alimentos</button> " +
            "<button class='btn-coach secondary btn-quitar-comida' data-ci='" + ci + "' style='margin-top:6px;font-size:.8rem;color:#D70015;'>Quitar comida</button></div>";
        }).join("");
        box.querySelectorAll(".comida-nombre").forEach(function(inp){ inp.addEventListener("input", function(){ plan.comidas[this.getAttribute("data-ci")].nombre = this.value; }); });
        box.querySelectorAll(".btn-quitar-comida").forEach(function(b){ b.addEventListener("click", function(){ plan.comidas.splice(this.getAttribute("data-ci"),1); renderComidas(); }); });
        plan.comidas.forEach(function(c, ci){
          var btn = document.getElementById("btn-add-op-" + ci);
          if(btn) btn.addEventListener("click", function(){ abrirBuilderOpcion(ci); });
        });
      }
      function abrirBuilderOpcion(ci){
        var opcion = { nombre: "Opción " + (plan.comidas[ci].opciones.length+1), calorias_total:0, alimentos:[] };
        var sub = el("<div id='coach-modal-overlay'><div class='modal-box'><h2>Alimentos de la opción</h2>" +
          "<div id='alim-list'></div>" +
          "<div class='row2'><input id='al-nombre' placeholder='Alimento'><input id='al-cant' placeholder='Cantidad (ej: 140g)'></div>" +
          "<div class='row2'><input id='al-kcal' type='number' placeholder='Kcal'><input id='al-prot' type='number' placeholder='Proteína g'></div>" +
          "<div class='row2'><input id='al-carb' type='number' placeholder='Carbos g'><input id='al-gras' type='number' placeholder='Grasas g'></div>" +
          "<button class='btn-coach secondary' id='al-add' style='margin-top:8px;'>+ Agregar alimento</button>" +
          "<button class='btn-coach' id='al-guardar-op' style='margin-top:14px;'>Guardar opción</button></div></div>");
        document.body.appendChild(sub);
        sub.addEventListener("click", function(e){ if(e.target===sub) sub.remove(); });
        function renderAlim(){
          sub.querySelector("#alim-list").innerHTML = opcion.alimentos.map(function(a){ return "<div class='ejercicio-builder-row'><span>" + a.cantidad + " " + a.nombre + " — " + a.calorias + " kcal</span></div>"; }).join("");
        }
        sub.querySelector("#al-add").addEventListener("click", function(){
          if(!sub.querySelector("#al-nombre").value.trim()){ alert("Escribe el alimento"); return; }
          var kcal = parseInt(sub.querySelector("#al-kcal").value,10)||0;
          opcion.alimentos.push({ nombre: sub.querySelector("#al-nombre").value, cantidad: sub.querySelector("#al-cant").value, calorias:kcal,
            proteina: parseFloat(sub.querySelector("#al-prot").value)||0, carbos: parseFloat(sub.querySelector("#al-carb").value)||0, grasas: parseFloat(sub.querySelector("#al-gras").value)||0 });
          opcion.calorias_total += kcal;
          sub.querySelector("#al-nombre").value=""; sub.querySelector("#al-cant").value=""; sub.querySelector("#al-kcal").value=""; sub.querySelector("#al-prot").value=""; sub.querySelector("#al-carb").value=""; sub.querySelector("#al-gras").value="";
          renderAlim();
        });
        sub.querySelector("#al-guardar-op").addEventListener("click", function(){
          if(!opcion.alimentos.length){ alert("Agrega al menos un alimento"); return; }
          plan.comidas[ci].opciones.push(opcion);
          sub.remove();
          renderComidas();
        });
      }
    }
    render();
  }

  // ── EJERCICIOS (biblioteca) ──────────────────────────────
  window.render_ejercicios = function(){
    var lista = window.db.getEjercicios();
    var grupos = lista.map(function(e){ return e.grupo; }).filter(function(g,i,arr){ return arr.indexOf(g)===i; });
    var html = "<h1>Biblioteca de ejercicios</h1><button class='btn-coach' id='btn-add-ej' style='margin-bottom:14px;'>+ Agregar ejercicio</button>";
    html += "<div class='coach-tabs' id='filtro-grupos'><button data-g='todos' class='active'>Todos</button>" + grupos.map(function(g){ return "<button data-g='"+g+"'>"+g+"</button>"; }).join("") + "</div>";
    html += "<table class='coach-table'><tr><th>Nombre</th><th>Grupo</th><th>Equipo</th><th>Vídeo</th></tr><tbody id='ej-tbody'></tbody></table>";
    $("#sec-ejercicios").innerHTML = html;

    function renderTabla(filtro){
      var rows = lista.filter(function(e){ return filtro==="todos" || e.grupo===filtro; })
        .map(function(e){ return "<tr><td>" + e.nombre + "</td><td>" + e.grupo + "</td><td>" + (e.equipamiento||"—") + "</td><td>" + (e.video_url ? "✅" : "—") + "</td></tr>"; }).join("");
      $("#ej-tbody").innerHTML = rows;
    }
    renderTabla("todos");
    document.querySelectorAll("#filtro-grupos button").forEach(function(b){
      b.addEventListener("click", function(){
        document.querySelectorAll("#filtro-grupos button").forEach(function(x){ x.classList.remove("active"); });
        this.classList.add("active");
        renderTabla(this.getAttribute("data-g"));
      });
    });
    $("#btn-add-ej").addEventListener("click", function(){
      coachModal("Nuevo ejercicio", "<div class='coach-form'>" +
        "<label>Nombre</label><input id='ne-nombre'>" +
        "<div class='row2'><div><label>Grupo muscular</label><input id='ne-grupo'></div><div><label>Equipamiento</label><input id='ne-equipo'></div></div>" +
        "<label>URL de vídeo (opcional)</label><input id='ne-video'>" +
        "<label>URL de imagen (opcional)</label><input id='ne-foto'>" +
        "<label>Descripción técnica</label><textarea id='ne-desc'></textarea>" +
        "<button class='btn-coach' id='ne-guardar' style='margin-top:14px;'>Guardar ejercicio</button></div>", function(){
        $("#ne-guardar").addEventListener("click", function(){
          var nombre = $("#ne-nombre").value.trim();
          if(!nombre) return;
          window.db.saveEjercicio({ id: window.db.generarId("ej"), nombre: nombre, grupo: $("#ne-grupo").value||"General",
            equipamiento: $("#ne-equipo").value, video_url: $("#ne-video").value, foto: $("#ne-foto").value, descripcion: $("#ne-desc").value });
          window.cerrarCoachModal();
          render_ejercicios();
        });
      });
    });
  };

  // ── MENSAJES ─────────────────────────────────────────────
  // Un mensaje es una nota: al alumno le aparece en la campana de Inicio
  function getMensajesCoach(alumnoId){
    return window.db.getNotas(alumnoId);
  }
  function saveMensajeCoach(alumnoId, msg){
    msg.leida = false;
    window.db.saveNota(alumnoId, msg);
  }

  window.render_mensajes = function(){
    var alumnos = window.db.getAlumnos();
    var html = "<h1>Mensajes</h1><div style='display:flex;gap:20px;flex-wrap:wrap;'>";
    html += "<div style='width:220px;flex-shrink:0;'>" + alumnos.map(function(a){
      var msgs = getMensajesCoach(a.id);
      var sinLeer = msgs.filter(function(m){ return !m.leida; }).length;
      var badge = sinLeer ? "<span style='float:right;background:#C8E000;color:#1C1C1E;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700;'>" + sinLeer + " sin leer</span>" : "";
      return "<div class='coach-card' style='cursor:pointer;padding:12px;margin-bottom:8px;' data-id='" + a.id + "'>" + a.nombre + " " + (a.apellido||"") + badge + "</div>";
    }).join("") + "</div>";
    html += "<div style='flex:1;min-width:260px;' id='hilo-mensajes'><p style='color:#999;padding:20px 0;'>Selecciona un alumno para ver el hilo de mensajes.</p></div></div>";
    $("#sec-mensajes").innerHTML = html;

    document.querySelectorAll("#sec-mensajes [data-id]").forEach(function(c){
      c.addEventListener("click", function(){ renderHilo(this.getAttribute("data-id")); });
    });

    function renderHilo(id){
      var a = window.db.getAlumnoPorId(id);
      var msgs = getMensajesCoach(id);
      var hiloHtml = "<div class='coach-card'>" +
        "<h3 style='margin-bottom:12px;'>" + a.nombre + " " + (a.apellido||"") + "</h3>" +
        "<div style='max-height:320px;overflow-y:auto;margin-bottom:12px;'>" +
        (msgs.length ? msgs.map(function(m){
          return "<div style='background:#F2F2F7;border-radius:8px;padding:10px;margin-bottom:8px;'>" +
            "<div style='font-size:13px;'>" + m.texto + "</div>" +
            "<div style='font-size:11px;color:#555;margin-top:4px;'>" + m.fecha + " · " + (m.leida ? "Leído" : "Sin leer") + "</div>" +
          "</div>";
        }).join("") : "<p style='color:#555;font-size:13px;'>Sin mensajes todavía.</p>") +
        "</div>" +
        "<textarea id='msg-nuevo' style='width:100%;padding:10px;background:#F2F2F7;color:#1C1C1E;border:1px solid rgba(0,0,0,0.09);border-radius:8px;min-height:70px;font-family:inherit;font-size:13px;' placeholder='Escribe un mensaje para " + a.nombre + "...'></textarea>" +
        "<button class='btn-coach' id='msg-enviar' style='margin-top:8px;width:100%;'>Enviar mensaje</button></div>";
      $("#hilo-mensajes").innerHTML = hiloHtml;
      $("#msg-enviar").addEventListener("click", function(){
        var txt = ($("#msg-nuevo").value||"").trim();
        if(!txt) return;
        saveMensajeCoach(id, { fecha: window.db.fechaHoy(), texto: txt });
        window.render_mensajes();
        document.querySelector("#sec-mensajes [data-id='" + id + "']").click();
      });
    }
  };

  // ── MI GIMNASIO ──────────────────────────────────────────
  window.render_gym = function(){
    var gym = window.db.getGymInfo();
    if(!gym.cupones) gym.cupones = [];
    if(!gym.promociones) gym.promociones = [];
    if(!gym.referidos) gym.referidos = { activo:false, premio_referidor:"", premio_referido:"", descripcion:"" };
    if(!gym.puntos_config) gym.puntos_config = { activo:false, puntos_por_entreno:10, texto_canje:"" };

    var html = "<h1>Mi Gimnasio</h1>" +
      "<p style='color:#999;margin-bottom:18px;max-width:640px;'>Esta sección no es solo para que tus alumnos vean horarios — son herramientas para que <strong style='color:#1C1C1E;'>el gimnasio crezca</strong>: cupones que generan ventas en tienda, promociones que atraen nuevas inscripciones, y un programa de referidos que convierte a tus alumnos en vendedores del gym.</p>" +
      "<div class='coach-card coach-form'>" +
      "<label><input type='checkbox' id='gy-activo' " + (gym.activo?"checked":"") + "> Asociar app a un gimnasio</label>" +
      "<label>Nombre</label><input id='gy-nombre' value='" + (gym.nombre||"") + "'>" +
      "<label>Tagline</label><input id='gy-tagline' value='" + (gym.tagline||"") + "'>" +
      "<label>Dirección</label><input id='gy-direccion' value='" + (gym.direccion||"") + "'>" +
      "<div class='row2'><div><label>Teléfono</label><input id='gy-tel' value='" + (gym.telefono||"") + "'></div><div><label>WhatsApp</label><input id='gy-wa' value='" + (gym.whatsapp||"") + "'></div></div>" +
      "<label>Instagram (usuario sin @)</label><input id='gy-ig' value='" + (gym.instagram||"") + "'>" +
      "<button class='btn-coach' id='gy-guardar' style='margin-top:16px;'>Guardar configuración del gym</button></div>";

    html += "<div class='coach-card'><h3 style='margin-bottom:14px;'>🎁 Cupones</h3><div id='gy-cupones-list'></div>" +
      "<button class='btn-coach secondary' id='gy-add-cupon' style='margin-top:8px;'>+ Nuevo cupón</button></div>";

    html += "<div class='coach-card'><h3 style='margin-bottom:14px;'>🗓️ Clases</h3>" +
      "<div id='gy-clases-list'></div>" +
      "<button class='btn-coach secondary' id='gy-add-clase' style='margin-top:8px;'>+ Agregar clase</button></div>";

    html += "<div class='coach-card'><h3 style='margin-bottom:10px;'>🔥 Promociones</h3><div id='gy-promos-list'></div>" +
      "<button class='btn-coach secondary' id='gy-add-promo' style='margin-top:8px;'>+ Nueva promoción</button></div>";

    html += "<div class='coach-card coach-form'><h3 style='margin-bottom:10px;'>👥 Programa de referidos</h3>" +
      "<label><input type='checkbox' id='gy-ref-activo' " + (gym.referidos.activo?"checked":"") + "> Activar programa de referidos</label>" +
      "<label>Descripción para el alumno</label><textarea id='gy-ref-desc'>" + (gym.referidos.descripcion||"") + "</textarea>" +
      "<div class='row2'><div><label>Premio para quien refiere</label><input id='gy-ref-premio1' value='" + (gym.referidos.premio_referidor||"") + "'></div>" +
      "<div><label>Premio para el referido</label><input id='gy-ref-premio2' value='" + (gym.referidos.premio_referido||"") + "'></div></div>" +
      "<button class='btn-coach' id='gy-ref-guardar' style='margin-top:12px;'>Guardar programa de referidos</button></div>";

    html += "<div class='coach-card coach-form'><h3 style='margin-bottom:10px;'>🏆 Puntos de fidelidad</h3>" +
      "<label><input type='checkbox' id='gy-pts-activo' " + (gym.puntos_config.activo?"checked":"") + "> Activar puntos por entrenar</label>" +
      "<div class='row2'><div><label>Puntos por cada entreno</label><input id='gy-pts-valor' type='number' value='" + gym.puntos_config.puntos_por_entreno + "'></div></div>" +
      "<label>Texto de cómo canjear los puntos</label><textarea id='gy-pts-texto'>" + (gym.puntos_config.texto_canje||"") + "</textarea>" +
      "<button class='btn-coach' id='gy-pts-guardar' style='margin-top:12px;'>Guardar configuración de puntos</button></div>";

    $("#sec-gym").innerHTML = html;

    $("#gy-guardar").addEventListener("click", function(){
      gym.activo = $("#gy-activo").checked;
      gym.nombre = $("#gy-nombre").value;
      gym.tagline = $("#gy-tagline").value;
      gym.direccion = $("#gy-direccion").value;
      gym.telefono = $("#gy-tel").value;
      gym.whatsapp = $("#gy-wa").value;
      gym.instagram = $("#gy-ig").value;
      window.db.saveGymInfo(gym);
      window.mostrarToast("Configuración del gym guardada");
    });

    var CUPON_COLORS = [
      { bg:"#FFFFFF", border:"rgba(200,224,0,0.3)", accent:"#5A8000" },
      { bg:"linear-gradient(135deg,#001F14,#000D0A)", border:"rgba(52,199,89,0.3)",  accent:"#34C759" },
      { bg:"linear-gradient(135deg,#1F0D00,#150900)", border:"rgba(255,159,10,0.3)",  accent:"#FF9F0A" },
      { bg:"linear-gradient(135deg,#0D001F,#09000F)", border:"rgba(175,82,222,0.3)",  accent:"#AF52DE" },
      { bg:"linear-gradient(135deg,#1F0014,#0F000A)", border:"rgba(255,55,95,0.3)",   accent:"#FF375F" }
    ];
    function renderCupones(){
      if(!gym.cupones.length){ $("#gy-cupones-list").innerHTML="<p style='color:#777;font-size:.85rem;'>Sin cupones todavía.</p>"; return; }
      $("#gy-cupones-list").innerHTML = "<div style='display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;'>" +
        gym.cupones.map(function(c, i){
          var col = CUPON_COLORS[i % CUPON_COLORS.length];
          var expires = c.vence ? "Vence " + c.vence : "";
          return "<div style='background:" + col.bg + ";border:1px solid " + col.border + ";border-radius:18px;padding:20px;position:relative;overflow:hidden;'>" +
            "<div style='position:absolute;top:-20px;right:-20px;width:80px;height:80px;background:" + col.accent + ";opacity:.07;border-radius:50%;'></div>" +
            "<div style='font-size:10px;font-weight:700;color:" + col.accent + ";text-transform:uppercase;letter-spacing:1.5px;margin-bottom:6px;'>Cupón</div>" +
            "<div style='font-size:17px;font-weight:800;color:#1C1C1E;margin-bottom:4px;'>" + c.titulo + "</div>" +
            "<div style='font-size:22px;font-weight:900;color:" + col.accent + ";letter-spacing:-1px;margin:8px 0;'>" + (c.descuento||"") + "</div>" +
            "<div style='background:rgba(0,0,0,0.05);border-radius:8px;padding:6px 12px;display:inline-block;font-size:13px;font-weight:700;color:#1C1C1E;letter-spacing:2px;margin-bottom:8px;'>" + (c.codigo||"") + "</div>" +
            (expires ? "<div style='font-size:11px;color:#8E8E93;'>" + expires + "</div>" : "") +
            "<button class='btn-quitar-cupon' data-i='" + i + "' style='position:absolute;top:10px;right:10px;width:24px;height:24px;background:rgba(0,0,0,0.06);border:none;border-radius:50%;color:#1C1C1E;cursor:pointer;font-size:14px;line-height:1;'>×</button>" +
          "</div>";
        }).join("") + "</div>";
      document.querySelectorAll(".btn-quitar-cupon").forEach(function(b){
        b.addEventListener("click", function(){ gym.cupones.splice(this.getAttribute("data-i"),1); window.db.saveGymInfo(gym); renderCupones(); });
      });
    }
    function renderClases(){
      if(!gym.clases) gym.clases = [];
      var DIAS_SEMANA = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
      if(!gym.clases.length){ $("#gy-clases-list").innerHTML="<p style='color:#777;font-size:.85rem;'>Sin clases programadas.</p>"; return; }
      $("#gy-clases-list").innerHTML = gym.clases.map(function(c, i){
        return "<div style='background:#F2F2F7;border:1px solid rgba(0,0,0,0.07);border-radius:14px;padding:14px 16px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;'>" +
          "<div>" +
            "<div style='font-size:14px;font-weight:700;color:#1C1C1E;'>" + c.nombre + "</div>" +
            "<div style='font-size:12px;color:#8E8E93;margin-top:3px;'>" + c.dia + " · " + c.hora + (c.duracion?" · "+c.duracion+" min":"") + (c.instructor?" · "+c.instructor:"") + "</div>" +
          "</div>" +
          "<div style='display:flex;gap:8px;align-items:center;'>" +
            "<button class='btn-del-clase' data-i='" + i + "' style='background:none;border:none;color:#8E8E93;cursor:pointer;font-size:18px;'>×</button>" +
          "</div>" +
        "</div>";
      }).join("");
      document.querySelectorAll(".btn-del-clase").forEach(function(b){
        b.addEventListener("click", function(){ gym.clases.splice(parseInt(this.getAttribute("data-i"),10),1); window.db.saveGymInfo(gym); renderClases(); });
      });
    }
    function renderPromos(){
      $("#gy-promos-list").innerHTML = gym.promociones.map(function(p, i){
        return "<div class='ejercicio-builder-row'><span>" + p.titulo + " — vence " + p.fecha_fin + "</span>" +
          "<button class='btn-quitar-promo' data-i='" + i + "' style='background:none;border:none;color:#c0392b;cursor:pointer;'>✕</button></div>";
      }).join("") || "<p style='color:#777;font-size:.85rem;'>Sin promociones todavía.</p>";
      document.querySelectorAll(".btn-quitar-promo").forEach(function(b){
        b.addEventListener("click", function(){ gym.promociones.splice(this.getAttribute("data-i"),1); window.db.saveGymInfo(gym); renderPromos(); });
      });
    }
    renderCupones();
    renderPromos();
    renderClases();

    $("#gy-add-cupon").addEventListener("click", function(){
      coachModal("Nuevo cupón", "<div class='coach-form'>" +
        "<label>Título</label><input id='cu-titulo'>" +
        "<label>Descripción</label><textarea id='cu-desc'></textarea>" +
        "<div class='row2'><div><label>Descuento (ej: 10% o 100%)</label><input id='cu-descuento'></div><div><label>Código</label><input id='cu-codigo'></div></div>" +
        "<label>Vence (AAAA-MM-DD)</label><input id='cu-vence' type='date'>" +
        "<button class='btn-coach' id='cu-guardar' style='margin-top:12px;'>Guardar cupón</button></div>", function(){
        $("#cu-guardar").addEventListener("click", function(){
          var titulo = $("#cu-titulo").value.trim();
          if(!titulo) return;
          gym.cupones.push({ id: window.db.generarId("cup"), titulo: titulo, descripcion: $("#cu-desc").value, descuento: $("#cu-descuento").value, codigo: $("#cu-codigo").value, vence: $("#cu-vence").value });
          window.db.saveGymInfo(gym);
          window.cerrarCoachModal();
          renderCupones();
        });
      });
    });

    $("#gy-add-clase").addEventListener("click", function(){
      coachModal("Nueva clase", "<div class='coach-form'>" +
        "<label>Nombre de la clase</label><input id='cl-nombre' placeholder='Ej: CrossFit, Yoga, Spinning...'>" +
        "<div class='row2'><div><label>Día</label><select id='cl-dia'><option>Lunes</option><option>Martes</option><option>Miércoles</option><option>Jueves</option><option>Viernes</option><option>Sábado</option><option>Domingo</option></select></div><div><label>Hora</label><input id='cl-hora' type='time'></div></div>" +
        "<div class='row2'><div><label>Duración (min)</label><input id='cl-duracion' type='number' placeholder='60'></div><div><label>Instructor</label><input id='cl-instructor'></div></div>" +
        "<button class='btn-coach' id='cl-guardar' style='margin-top:12px;'>Guardar clase</button></div>", function(){
        $("#cl-guardar").addEventListener("click", function(){
          var nombre = $("#cl-nombre").value.trim();
          if(!nombre) return;
          if(!gym.clases) gym.clases = [];
          gym.clases.push({ nombre:nombre, dia:$("#cl-dia").value, hora:$("#cl-hora").value, duracion:$("#cl-duracion").value, instructor:$("#cl-instructor").value });
          window.db.saveGymInfo(gym);
          window.cerrarCoachModal();
          renderClases();
        });
      });
    });

    $("#gy-add-promo").addEventListener("click", function(){
      coachModal("Nueva promoción", "<div class='coach-form'>" +
        "<label>Título</label><input id='pr-titulo'>" +
        "<label>Descripción</label><textarea id='pr-desc'></textarea>" +
        "<label>Válido hasta (AAAA-MM-DD)</label><input id='pr-fin' type='date'>" +
        "<label><input type='checkbox' id='pr-destacado'> Destacar esta promoción</label>" +
        "<button class='btn-coach' id='pr-guardar' style='margin-top:12px;'>Guardar promoción</button></div>", function(){
        $("#pr-guardar").addEventListener("click", function(){
          var titulo = $("#pr-titulo").value.trim();
          if(!titulo) return;
          gym.promociones.push({ id: window.db.generarId("promo"), titulo: titulo, descripcion: $("#pr-desc").value, fecha_fin: $("#pr-fin").value, destacado: $("#pr-destacado").checked });
          window.db.saveGymInfo(gym);
          window.cerrarCoachModal();
          renderPromos();
        });
      });
    });

    $("#gy-ref-guardar").addEventListener("click", function(){
      gym.referidos.activo = $("#gy-ref-activo").checked;
      gym.referidos.descripcion = $("#gy-ref-desc").value;
      gym.referidos.premio_referidor = $("#gy-ref-premio1").value;
      gym.referidos.premio_referido = $("#gy-ref-premio2").value;
      window.db.saveGymInfo(gym);
      window.mostrarToast("Programa de referidos guardado");
    });

    $("#gy-pts-guardar").addEventListener("click", function(){
      gym.puntos_config.activo = $("#gy-pts-activo").checked;
      gym.puntos_config.puntos_por_entreno = parseInt($("#gy-pts-valor").value,10) || 10;
      gym.puntos_config.texto_canje = $("#gy-pts-texto").value;
      window.db.saveGymInfo(gym);
      window.mostrarToast("Configuración de puntos guardada");
    });
  };

  // ── VIDEOS ───────────────────────────────────────────────
  window.render_videos = function(){
    var gym = window.db.getGymInfo() || {};
    var edu = gym.videos_educativos || [];
    var rec = gym.videos_recetas    || [];

    function videoRow(v, arr, tipo, i){
      return "<div style='background:#F2F2F7;border:1px solid rgba(0,0,0,0.07);border-radius:14px;overflow:hidden;margin-bottom:10px;display:flex;gap:0;'>" +
        (v.thumbnail ? "<img src='" + v.thumbnail + "' style='width:100px;min-width:100px;object-fit:cover;'>" : "<div style='width:100px;min-width:100px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:28px;'>▶</div>") +
        "<div style='flex:1;padding:12px 14px;'>" +
          "<div style='font-size:14px;font-weight:700;color:#1C1C1E;margin-bottom:2px;'>" + v.titulo + "</div>" +
          (v.subtitulo ? "<div style='font-size:12px;color:#8E8E93;margin-bottom:4px;'>" + v.subtitulo + "</div>" : "") +
          "<div style='display:flex;align-items:center;gap:8px;'>" +
            (v.categoria ? "<span style='font-size:10px;background:rgba(200,224,0,0.12);color:#5A8000;border-radius:99px;padding:2px 10px;font-weight:600;'>" + v.categoria + "</span>" : "") +
            (v.url ? "<a href='" + v.url + "' target='_blank' style='font-size:11px;color:#8E8E93;text-decoration:none;'>Ver en YouTube ↗</a>" : "") +
          "</div>" +
        "</div>" +
        "<button data-tipo='" + tipo + "' data-i='" + i + "' class='btn-del-video' style='background:none;border:none;color:#8E8E93;cursor:pointer;padding:0 14px;font-size:20px;'>×</button>" +
      "</div>";
    }
    function secHTML(titulo, arr, tipo){
      return "<div class='coach-card' style='margin-bottom:16px;'><h3 style='margin-bottom:10px;'>" + titulo + "</h3>" +
        "<div id='videos-list-" + tipo + "'>" + (arr.map(function(v,i){ return videoRow(v,arr,tipo,i); }).join("")||"<p style='color:#777;font-size:.85rem;'>Vacío.</p>") + "</div>" +
        "<button class='btn-coach secondary btn-add-video' data-tipo='" + tipo + "' style='margin-top:10px;'>+ Agregar video</button></div>";
    }
    $("#sec-videos").innerHTML = "<h1>Videos del Coach</h1>" + secHTML("📚 Educativos / Técnica", edu, "edu") + secHTML("🥗 Recetas fit", rec, "rec");

    document.querySelectorAll(".btn-add-video").forEach(function(b){
      b.addEventListener("click", function(){
        var tipo = this.getAttribute("data-tipo");
        coachModal("Nuevo video", "<div class='coach-form'>" +
          "<label>Título</label><input id='vd-titulo'>" +
          "<label>Categoría</label><select id='vd-cat'><option value='tecnica'>Técnica / Forma</option><option value='calentamiento'>Calentamiento</option><option value='estiramiento'>Estiramiento</option><option value='nutricion'>Nutrición</option><option value='motivacion'>Motivación</option><option value='receta'>Receta fit</option><option value='otro'>Otro</option></select>" +
          "<label>URL de YouTube</label><input id='vd-url' placeholder='https://youtu.be/...' style='margin-bottom:8px;'>" +
          "<div id='vd-thumb-preview' style='display:none;margin-bottom:10px;border-radius:10px;overflow:hidden;'><img id='vd-thumb-img' src='' style='width:100%;max-height:160px;object-fit:cover;display:block;'></div>" +
          "<label>Subtítulo / descripción</label><input id='vd-sub'>" +
          "<button class='btn-coach' id='vd-guardar' style='margin-top:12px;'>Guardar video</button></div>", function(){
          function ytVideoId(url){
            var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&\s]{11})/);
            return m ? m[1] : null;
          }
          document.getElementById("vd-url").addEventListener("input", function(){
            var vid = ytVideoId(this.value.trim());
            var preview = document.getElementById("vd-thumb-preview");
            var img = document.getElementById("vd-thumb-img");
            if(vid){ img.src="https://img.youtube.com/vi/"+vid+"/hqdefault.jpg"; preview.style.display="block"; }
            else { preview.style.display="none"; }
          });
          $("#vd-guardar").addEventListener("click", function(){
            var t = $("#vd-titulo").value.trim();
            if(!t) return;
            var urlVal = (document.getElementById("vd-url").value||"").trim();
            var vid = ytVideoId(urlVal);
            var thumb = vid ? "https://img.youtube.com/vi/"+vid+"/hqdefault.jpg" : "";
            var arr2 = tipo==="edu" ? (gym.videos_educativos||(gym.videos_educativos=[])) : (gym.videos_recetas||(gym.videos_recetas=[]));
            arr2.push({ titulo:t, url:urlVal, subtitulo:(document.getElementById("vd-sub").value||"").trim(), categoria:(document.getElementById("vd-cat").value||"otro"), thumbnail:thumb });
            window.db.saveGymInfo(gym);
            window.cerrarCoachModal();
            window.render_videos();
          });
        });
      });
    });
    document.querySelectorAll(".btn-del-video").forEach(function(b){
      b.addEventListener("click", function(){
        var tipo=this.getAttribute("data-tipo"), i=parseInt(this.getAttribute("data-i"),10);
        var arr2 = tipo==="edu" ? gym.videos_educativos : gym.videos_recetas;
        arr2.splice(i,1);
        window.db.saveGymInfo(gym);
        window.render_videos();
      });
    });
  };

  // ── INTAKES ──────────────────────────────────────────────
  window.render_intakes = function(){
    var alumnos = window.db.getAlumnos();

    var ETIQ_SOL = {
      "q1-nombre":"Nombre","q2-edad":"Edad","q3-whatsapp":"WhatsApp","q4-peso":"Peso (kg)","q4-altura":"Altura (cm)",
      q5:"Quiere lograr",q6:"Tiempo",q7:"Tuvo coach antes","q8-experiencia":"Por qué dejó el gym",q9:"Días de entreno",q10:"Tipo de entreno",
      q11:"Lesiones","q11-detalle":"Detalle lesión",q12:"Acceso a gym",q13:"Alergias",q14:"Condición médica",q15:"Medicación","q15-cual":"Cuál",
      veces_dejado:"Veces que lo dejó",cuando_deja:"Cuándo lo deja",semana_critica:"Semana crítica",edad:"Edad",prueba_sentadillas:"Sentadillas en 30 s",
      prueba_flexiones:"Flexiones en 30 s",tipo_flexion:"Tipo de flexión",calorias_estimadas:"Calorías estimadas","q16-no-gusta":"No le gusta",q17:"Horario",q18:"Agua al día",q19:"Revisión","q20-nota":"Nota"
    };
    var LABELS = {
      nombre_completo:"Nombre completo", fecha_nacimiento:"Fecha nacimiento", genero:"Género",
      whatsapp:"WhatsApp", ocupacion:"Ocupación", peso_kg:"Peso (kg)", altura_cm:"Altura (cm)",
      peso_objetivo_kg:"Peso objetivo (kg)", cintura_cm:"Cintura (cm)", cadera_cm:"Cadera (cm)",
      pecho_cm:"Pecho (cm)", brazo_cm:"Brazo (cm)", horas_sueno:"Horas de sueño",
      nivel_estres:"Nivel de estrés (1–5)", objetivos:"Objetivos", zona_prioritaria:"Zona prioritaria",
      tiempo_objetivo:"Tiempo para lograr objetivo", experiencia_gym:"Experiencia en gym",
      dias_disponibles:"Días disponibles", duracion_sesion:"Duración por sesión",
      horario_entreno:"Horario de entreno", lugar_entreno:"Lugar de entreno",
      tipos_entreno:"Tipos de entrenamiento previos", lesiones:"Lesiones", lesiones_detalle:"Detalle lesiones",
      condiciones_medicas:"Condiciones médicas", condiciones_detalle:"Detalle condiciones",
      medicacion:"Medicación", medicacion_detalle:"Detalle medicación", alergias:"No come",
      comidas_diarias:"Comidas al día", alimentos_evitar:"Alimentos que evita",
      hidratacion:"Hidratación", suplementos:"Suplementos", suplementos_detalle:"Detalle suplementos",
      gym_nombre:"Gimnasio", gym_horario:"Horario en el gym", compania_gym:"Entrena con",
      motivacion:"Motivación", que_fallo:"Qué le ha fallado antes", extra:"Notas extra",
      veces_dejado:"Veces que lo dejó", cuando_deja:"Cuándo lo deja", semana_critica:"Semana crítica", edad:"Edad", enfoque:"Quiere trabajar más", flexiones:"Flexiones seguidas", permiso_medico:"Permiso médico",
      prueba_sentadillas:"Sentadillas en 30 s", prueba_flexiones:"Flexiones en 30 s", tipo_flexion:"Tipo de flexión",
      calorias_estimadas:"Calorías estimadas", fecha_intake:"Fecha de intake"
    };

    var html = "<h1>Solicitudes y cuestionarios</h1>";
    var nuevas = window.db.getSolicitudes().filter(function(s){ return s.estado === "nueva"; });
    html += "<div class='coach-card'><h3 style='margin-bottom:12px;'>Quieren empezar (" + nuevas.length + ")</h3>" +
      (nuevas.length ? nuevas.map(function(s){
        var d = s.datos || {}, wa = numeroWA(s.whatsapp);
        return "<div style='padding:12px 0;border-top:1px solid rgba(0,0,0,0.06);'><strong>" + s.nombre + "</strong> · " + new Date(s.creado).toLocaleDateString("es") +
          "<details style='margin:6px 0;font-size:13px;'><summary>Ver respuestas</summary>" + Object.keys(d).filter(function(k){ return d[k] != null && String(d[k]).length; }).map(function(k){
            return "<div style='margin-top:4px;'><span style='color:#8E8E93;'>" + (ETIQ_SOL[k]||LABELS[k]||k) + ":</span> " + (Array.isArray(d[k]) ? d[k].join(", ") : d[k]) + "</div>"; }).join("") + "</details>" +
          (wa ? "<a class='btn-coach secondary' style='font-size:12px;padding:7px 14px;text-decoration:none;' target='_blank' rel='noopener' href='https://wa.me/" + wa + "'>Escribirle</a> " : "") +
          "<button class='btn-coach sol-crear' data-id='" + s.id + "' style='font-size:12px;padding:7px 14px;'>Crear alumno</button> " +
          "<button class='btn-coach secondary sol-listo' data-id='" + s.id + "' style='font-size:12px;padding:7px 14px;'>Descartar</button></div>";
      }).join("") : "<p style='color:#777;'>Cuando alguien complete «Quiero empezar» aparecerá aquí.</p>") + "</div>";

    var conIntake = alumnos.filter(function(a){
      var d = getIntake(a.id); return Object.keys(d).length > 0;
    });
    var sinIntake = alumnos.filter(function(a){
      var d = getIntake(a.id); return Object.keys(d).length === 0;
    });

    if(conIntake.length === 0){
      html += '<div class="coach-card"><p style="color:#777;">Ningún alumno ha completado el onboarding en la app todavía.</p>' +
        '<p style="color:#555;font-size:13px;">Cuando un alumno inicie la app por primera vez, sus respuestas aparecerán aquí automáticamente.</p></div>';
    } else {
      conIntake.forEach(function(a){
        var intake = getIntake(a.id);
        var fotos = window.db.getFotos(a.id);
        var fotoUrl = fotos.length ? fotos[fotos.length-1].url : null;
        var regs = window.db.getRegistros(a.id);
        var diasSin = regs.length ? Math.round((new Date()-new Date(regs[regs.length-1].fecha+"T12:00"))/86400000) : 999;
        var activo = diasSin <= 3;
        var statusColor = activo?"#34C759":(diasSin>7?"#FF453A":"#FF9500");

        html +=
          '<div class="coach-card" style="margin-bottom:16px;">' +
            '<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid rgba(0,0,0,0.06);">' +
              (fotoUrl
                ? '<img src="'+fotoUrl+'" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid '+statusColor+';">'
                : '<div style="width:56px;height:56px;border-radius:50%;background:rgba(200,224,0,0.12);border:3px solid '+statusColor+';display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#5A8000;">'+inicial(a)+'</div>') +
              '<div>' +
                '<div style="font-size:17px;font-weight:800;color:#1C1C1E;">'+a.nombre+' '+(a.apellido||"")+'</div>' +
                '<div style="font-size:11px;color:#8E8E93;margin-top:3px;">'+(intake.fecha_intake?new Date(intake.fecha_intake).toLocaleDateString("es"):"")+'</div>' +
              '</div>' +
              '<button class="btn-coach secondary int-notif" data-id="'+a.id+'" data-nombre="'+a.nombre+'" style="margin-left:auto;font-size:12px;padding:7px 14px;">📣 Notificar</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;">' +
              Object.keys(intake).filter(function(k){ return k!=="fecha_intake" && intake[k] && intake[k].toString().trim(); }).map(function(k){
                var val = intake[k];
                if(Array.isArray(val)) val = val.join(", ");
                return '<div><div style="font-size:10px;font-weight:700;color:#8E8E93;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px;">'+(LABELS[k]||k)+'</div>' +
                  '<div style="font-size:13px;color:#1C1C1E;font-weight:500;">'+val+'</div></div>';
              }).join("") +
            '</div>' +
          '</div>';
      });
    }

    if(sinIntake.length){
      html += '<div class="coach-card"><h3 style="margin-bottom:10px;color:#8E8E93;">Sin onboarding ('+sinIntake.length+')</h3>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        sinIntake.map(function(a){
          return '<span style="padding:5px 12px;background:#FFFFFF;border-radius:50px;font-size:13px;color:#8E8E93;">'+a.nombre+'</span>';
        }).join("") +
        '</div></div>';
    }

    $("#sec-intakes").innerHTML = html;
    document.querySelectorAll(".sol-listo").forEach(function(b){
      b.addEventListener("click", function(){ window.db.atenderSolicitud(this.getAttribute("data-id")); window.render_intakes(); });
    });
    document.querySelectorAll(".sol-crear").forEach(function(b){
      b.addEventListener("click", function(){
        var id = this.getAttribute("data-id"), s = nuevas.find(function(x){ return x.id === id; }), p = s.nombre.trim().split(/\s+/);
        abrirModalAlumno({ nombre:p[0], apellido:p.slice(1).join(" "), whatsapp:numeroWA(s.whatsapp), datos:s.datos||{} }, function(a){
          // Lo que ya contestó pasa a su ficha: no se le pregunta dos veces
          if(s.datos && s.datos.objetivos) window.db.setDato(a.id, "intake", Object.assign({ fecha_intake:s.creado }, s.datos));
          window.db.atenderSolicitud(id); window.render_intakes(); });
      });
    });

    document.querySelectorAll(".int-notif").forEach(function(b){
      b.addEventListener("click", function(){ abrirModalNotificar(this.getAttribute("data-id"), this.getAttribute("data-nombre")); });
    });
  };

  // ── INGRESOS (PARTE 4) ───────────────────────────────────
  window.render_ingresos = function(){
    var alumnos = window.db.getAlumnos();
    var hoy = new Date();
    var totalMes = 0;
    var vencenProx = [];

    alumnos.forEach(function(a){
      var precio = parseFloat(a.precio_mensual) || 0;
      var pagos = (window.db.getDato(a.id,"pagos")||[]);
      var mesHoy = window.db.fechaHoy().slice(0,7);
      var proximoVence = a.fecha_pago_proximo || "";
      var diasRestantes = precio > 0 && proximoVence ? Math.round((new Date(proximoVence+"T12:00") - new Date(window.db.fechaHoy()+"T12:00")) / 86400000) : 999;
      totalMes += pagos.reduce(function(s,p){ return s + (p.mes === mesHoy ? parseFloat(p.monto)||0 : 0); }, 0);
      if(diasRestantes <= 7){
        vencenProx.push({ alumno: a, precio: precio, diasRestantes: diasRestantes, proximoVence: proximoVence });
      }
    });

    var html = "<h1>💰 Ingresos</h1>";

    // KPIs
    html += "<div class='coach-grid-stats'>" +
      "<div class='cstat'><div class='cs-val'>$" + totalMes.toFixed(0) + "</div><div class='cs-label'>Recaudado este mes</div></div>" +
      "<div class='cstat'><div class='cs-val'>" + alumnos.filter(function(a){ return parseFloat(a.precio_mensual) > 0; }).length + "</div><div class='cs-label'>Alumnos con tarifa</div></div>" +
      "<div class='cstat'><div class='cs-val'>" + vencenProx.length + "</div><div class='cs-label'>Por cobrar</div></div>" +
      "<div class='cstat'><div class='cs-val'>$" + alumnos.reduce(function(s,a){ return s + (parseFloat(a.precio_mensual)||0); }, 0).toFixed(0) + "</div><div class='cs-label'>Potencial mensual</div></div>" +
    "</div>";

    // Alertas próximos vencimientos
    if(vencenProx.length){
      html += "<div class='coach-card'><h3 style='margin-bottom:12px;color:#5A8000;'>Por cobrar</h3>";
      vencenProx.forEach(function(v){
        var label = v.diasRestantes < 0 ? "Vencido hace " + Math.abs(v.diasRestantes) + (v.diasRestantes === -1 ? " día" : " días") : (v.diasRestantes === 0 ? "Vence hoy" : "Vence en " + v.diasRestantes + " día" + (v.diasRestantes!==1?"s":""));
        var color = v.diasRestantes < 0 ? "#FF453A" : (v.diasRestantes <= 2 ? "#B25000" : "#5A8000");
        html += "<div style='display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid rgba(0,0,0,0.06);'>" +
          "<div><div style='font-weight:600;'>" + v.alumno.nombre + " " + (v.alumno.apellido||"") + "</div>" +
          "<div style='font-size:12px;color:" + color + ";margin-top:2px;'>" + label + " · $" + (v.precio||0) + "/mes</div></div>" +
          "<button class='btn-coach' style='font-size:12px;padding:7px 14px;' onclick='window.marcarPagoRecibido(\"" + v.alumno.id + "\")'>✓ Marcar pagado</button>" +
        "</div>";
      });
      html += "</div>";
    }

    // Tabla general de alumnos + tarifas
    html += "<div class='coach-card'><h3 style='margin-bottom:12px;'>Tarifas y pagos</h3>" +
      "<table class='coach-table'><tr><th>Alumno</th><th>Tarifa/mes</th><th>Próximo cobro</th><th>Estado</th><th></th></tr>";
    alumnos.forEach(function(a){
      var precio = parseFloat(a.precio_mensual) || 0;
      var vence = a.fecha_pago_proximo || "—";
      var pagos = (window.db.getDato(a.id,"pagos")||[]);
      var hoyStr = window.db.fechaHoy();
      var alDia = !!pagos.length && a.fecha_pago_proximo > hoyStr;
      var estado = precio === 0 ? "<span style='color:#636366;'>Sin tarifa</span>" :
        alDia ? "<span style='color:#248A3D;'>Al día</span>" :
        a.fecha_pago_proximo && a.fecha_pago_proximo < hoyStr ? "<span style='color:#D70015;'>Vencido</span>" : "<span style='color:#B25000;'>Por cobrar</span>";
      html += "<tr><td>" + a.nombre + " " + (a.apellido||"") + "</td>" +
        "<td>$" + (precio||0) + "</td>" +
        "<td>" + vence + "</td>" +
        "<td>" + estado + "</td>" +
        "<td><button class='btn-coach secondary' style='font-size:11px;padding:5px 10px;' onclick='window.abrirEditarTarifa(\"" + a.id + "\")'>Editar</button>" +
        (precio > 0 && !alDia ? " <button class='btn-coach' style='font-size:11px;padding:5px 10px;' onclick='window.marcarPagoRecibido(\"" + a.id + "\")'>Cobrado</button>" : "") +
        "</td></tr>";
    });
    html += "</table></div>";

    // Historial de pagos
    var todosPagos = [];
    alumnos.forEach(function(a){
      var pagos = (window.db.getDato(a.id,"pagos")||[]);
      pagos.forEach(function(p){ todosPagos.push({ nombre: a.nombre + " " + (a.apellido||""), monto: p.monto, fecha: p.fecha, mes: p.mes }); });
    });
    todosPagos.sort(function(a,b){ return b.fecha > a.fecha ? 1 : -1; });
    if(todosPagos.length){
      html += "<div class='coach-card'><h3 style='margin-bottom:12px;'>Historial de cobros</h3>" +
        "<table class='coach-table'><tr><th>Alumno</th><th>Monto</th><th>Fecha</th><th>Mes</th></tr>";
      todosPagos.slice(0,20).forEach(function(p){
        html += "<tr><td>" + p.nombre + "</td><td style='color:#5A8000;'>$" + p.monto + "</td><td>" + p.fecha + "</td><td>" + p.mes + "</td></tr>";
      });
      html += "</table></div>";
    }

    $("#sec-ingresos").innerHTML = html;
  };

  // 31 de enero + 1 mes = 28 de febrero, no 3 de marzo
  function sumarMes(f){
    var d = new Date(f+"T12:00"), dia = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth()+1);
    d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth()+1, 0).getDate()));
    return window.db.fechaDe(d);
  }

  window.marcarPagoRecibido = function(alumnoId){
    var a = window.db.getAlumnoPorId(alumnoId);
    if(!a || !confirm("¿Registrar el pago de $" + (parseFloat(a.precio_mensual)||0) + " de " + a.nombre + "?")) return;
    var hoy = new Date();
    var mes = hoy.getFullYear() + "-" + String(hoy.getMonth()+1).padStart(2,"0");
    var pagos = window.db.getDato(alumnoId,"pagos")||[];
    pagos.push({ mes: mes, fecha: window.db.fechaHoy(), monto: parseFloat(a.precio_mensual)||0 });
    window.db.setDato(alumnoId,"pagos",pagos);
    // Se cuenta desde la fecha que tocaba, para que pagar tarde no regale días;
    // si llevaba más de un mes sin pagar, el ciclo empieza hoy.
    var hoyStr = window.db.fechaHoy(), prox = sumarMes(a.fecha_pago_proximo || hoyStr);
    a.fecha_pago_proximo = prox > hoyStr ? prox : sumarMes(hoyStr);
    window.db.saveAlumno(a);
    window.render_ingresos();
  };

  window.abrirEditarTarifa = function(alumnoId){
    var a = window.db.getAlumnoPorId(alumnoId);
    if(!a) return;
    coachModal("Tarifa de " + a.nombre, "<div class='coach-form'>" +
      "<label>Precio mensual ($)</label><input id='et-precio' type='number' value='" + (a.precio_mensual||0) + "'>" +
      "<label>Fecha próximo pago (AAAA-MM-DD)</label><input id='et-vence' type='date' value='" + (a.fecha_pago_proximo||"") + "'>" +
      "<button class='btn-coach' id='et-guardar' style='margin-top:14px;'>Guardar</button></div>", function(){
      $("#et-guardar").addEventListener("click", function(){
        a.precio_mensual = parseFloat($("#et-precio").value)||0;
        a.fecha_pago_proximo = $("#et-vence").value;
        window.db.saveAlumno(a);
        window.cerrarCoachModal();
        window.render_ingresos();
      });
    });
  };

  function mostrarLoginCoach(cont){
    var campo = "width:100%;height:50px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:#1C1C1C;color:#fff;padding:0 16px;font:500 16px Inter,sans-serif;";
    cont.innerHTML =
      '<form id="login-coach" style="width:min(340px,88vw);display:flex;flex-direction:column;gap:12px;font-family:Inter,sans-serif;">' +
        '<div style="color:#fff;font-weight:900;font-size:26px;">Panel del coach</div>' +
        '<label style="color:#aaa;font-size:13px;" for="lc-correo">Correo</label><input id="lc-correo" type="email" autocomplete="username" required style="' + campo + '">' +
        '<label style="color:#aaa;font-size:13px;" for="lc-clave">Contraseña</label><input id="lc-clave" type="password" autocomplete="current-password" required style="' + campo + '">' +
        '<div id="lc-error" role="alert" style="color:#FF6B60;font-size:13px;min-height:18px;"></div>' +
        '<button style="height:50px;border:0;border-radius:99px;background:#C8E000;color:#1C1C1E;font:800 16px Inter,sans-serif;cursor:pointer;">Entrar</button>' +
        '<a href="../index.html" style="color:#aaa;font-size:13px;text-align:center;">Volver</a>' +
      '</form>';
    document.getElementById("login-coach").addEventListener("submit", function(e){
      e.preventDefault();
      var err = document.getElementById("lc-error"); err.textContent = "";
      window.db.entrarCoach(document.getElementById("lc-correo").value.trim(), document.getElementById("lc-clave").value)
        .then(function(){ location.reload(); })
        .catch(function(x){ err.textContent = x.codigo === "red" ? "Sin conexión. Intenta otra vez." : x.codigo === "sin_config" ? "Falta conectar la base de datos." : "Correo o contraseña incorrectos."; });
    });
  }

  document.addEventListener("DOMContentLoaded", function(){
    document.getElementById("salir-coach").addEventListener("click", function(){ window.db.clearSesion(); });
    document.querySelectorAll("#coach-sidebar [data-sec]").forEach(function(b){
      b.addEventListener("click", function(){ showSec(this.getAttribute("data-sec")); });
    });

    var loadEl = document.createElement("div");
    loadEl.id = "coach-db-loading";
    loadEl.style.cssText = "position:fixed;inset:0;z-index:999;background:#0A0A0A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;";
    loadEl.innerHTML =
      '<div style="font-size:40px;">🏋️</div>' +
      '<div style="color:#C8E000;font-weight:800;font-size:16px;font-family:Inter,sans-serif;">Cargando panel...</div>' +
      '<div style="width:160px;height:3px;background:#1a1a1a;border-radius:99px;overflow:hidden;">' +
        '<div id="coach-load-bar" style="height:100%;width:0;background:#C8E000;border-radius:99px;transition:width 2s ease;"></div>' +
      '</div>';
    document.body.appendChild(loadEl);
    setTimeout(function(){ var b = document.getElementById("coach-load-bar"); if(b) b.style.width = "80%"; }, 50);

    window.db.initCoach()
      .then(function(){
        loadEl.remove();
        showSec("dashboard");
      })
      .catch(function(err){
        if(err.codigo === "sin_sesion"){ mostrarLoginCoach(loadEl); return; }
        console.error("[coach] db.initCoach error:", err);
        loadEl.innerHTML =
          '<div style="text-align:center;color:#fff;padding:32px;font-family:Inter,sans-serif;">' +
            '<div style="font-weight:700;margin-bottom:16px;">No se pudo conectar. Revisa tu internet.</div>' +
            '<button class="btn-coach" onclick="location.reload()">Reintentar</button>' +
          '</div>';
      });
  });
})();


