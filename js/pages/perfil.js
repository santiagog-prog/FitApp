// ════════════════════════════════════════════════════════════
// perfil.js — Perfil dark redesign
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  window.init_perfil = function(){
    var alumno    = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var registros = window.db.getRegistros(alumno.id);
    var horasTotal= Math.round(registros.reduce(function(s,r){ return s+(+r.duracion_min||0); },0)/60);
    var racha     = window.db.calcularRacha(alumno.id);
    var medallas  = window.db.getMedallas(alumno.id);
    var notas     = window.db.getNotas(alumno.id);
    var pesos     = window.db.getPesos(alumno.id);
    var pesoActual= pesos.length ? pesos[pesos.length-1].kg : (alumno.peso_actual||"—");
    var initials  = (alumno.nombre||"?")[0].toUpperCase() + ((alumno.apellido||"")[0]||"").toUpperCase();

    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
      "<div class='ah-subtitle'>Mi cuenta</div>" +
      "<div class='ah-title'>Perfil</div>";

    var html = "<div style='padding-top:4px;'>";

    // Avatar + info
    html +=
      "<div class='perfil-header-grad'>" +
        "<div class='perfil-avatar' id='perfil-avatar-wrap' style='cursor:pointer;position:relative;overflow:hidden;'>" +
        "<span id='perfil-avatar-initials'>" + initials + "</span>" +
        "<img id='perfil-avatar-img' src='' style='display:none;position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;border-radius:50%;'>" +
        "<div style='position:absolute;bottom:0;right:0;width:22px;height:22px;background:#C8E000;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;'>✏️</div>" +
      "</div>" +
      "<input type='file' id='perfil-foto-input' accept='image/*' style='display:none;'>" +
        "<div class='perfil-nombre'>" + alumno.nombre + " " + (alumno.apellido||"") + "</div>" +
        "<div class='perfil-codigo'>Código: " + alumno.codigo + "</div>" +
        "<div style='display:flex;gap:8px;justify-content:center;margin-top:10px;'>" +
          "<span style='background:rgba(200,224,0,.2);color:var(--accent-text);border-radius:99px;padding:4px 14px;font-size:12px;font-weight:600;'>" + ({ perdida_grasa:"Perder grasa", ganancia_muscular:"Ganar músculo", mantenimiento:"Mantenerme" }[alumno.objetivo] || "Sin objetivo") + "</span>" +
          "<span style='background:var(--surface2);color:var(--text-secondary);border-radius:99px;padding:4px 14px;font-size:12px;font-weight:600;'>" + (alumno.nivel||"") + "</span>" +
        "</div>" +
      "</div>";

    // Stats 2x2
    html += "<div class='perfil-stat-grid'>" +
      stat(registros.length, "Entrenos") +
      stat(horasTotal + "h",  "Horas totales") +
      stat(racha,             "Racha · entrenos") +
      stat(medallas.length,   "Medallas") +
    "</div>";

    // Datos del programa
    html += sectionHead("Mi programa");
    html += "<div style='margin:0 20px 16px;background:var(--surface);border-radius:18px;overflow:hidden;border:1px solid var(--border);'>" +
      row("Fecha de inicio", alumno.fecha_inicio||"—") +
      row("Rutina", (window.db.getRutinaPorId(alumno.rutina_id)||{}).nombre||"Por asignar") +
      row("Peso inicial", alumno.peso_inicial ? alumno.peso_inicial + " kg" : "—") +
      row("Peso actual", pesoActual === "—" ? "—" : pesoActual + " kg") +
    "</div>";

    // Notas del coach
    html += sectionHead("Notas de mi coach");
    if(notas.length === 0){
      html += "<div style='margin:0 20px 16px;background:var(--surface);border-radius:18px;padding:20px;border:1px solid var(--border);color:var(--text-secondary);font-size:13px;text-align:center;'>Tu coach aún no te ha escrito.</div>";
    } else {
      html += "<div style='margin:0 20px 16px;display:flex;flex-direction:column;gap:8px;'>";
      notas.slice().reverse().slice(0,5).forEach(function(n){
        html += "<div style='background:var(--surface);border-radius:14px;padding:14px 16px;border:1px solid " + (!n.leida?"rgba(90,128,0,0.35)":"var(--border)") + ";'>" +
          (!n.leida ? "<div style='font-size:10px;font-weight:700;color:var(--accent-text);text-transform:uppercase;letter-spacing:1px;margin-bottom:5px;'>● Nueva</div>" : "") +
          "<div style='font-size:13px;color:var(--text);line-height:1.5;'>" + n.texto + "</div>" +
          "<div style='font-size:11px;color:var(--text-secondary);margin-top:6px;'>" + n.fecha + "</div>" +
        "</div>";
      });
      html += "</div>";
    }

    // Logout
    html += "<div style='padding:20px 20px 32px;'>" +
      "<button id='btn-logout' style='width:100%;height:48px;background:rgba(255,69,58,0.1);border:1px solid rgba(255,69,58,0.3);border-radius:50px;color:#FF453A;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;'>Cerrar sesión</button>" +
    "</div></div>";

    document.getElementById("page-perfil").innerHTML = html;
    window.db.marcarNotasLeidas(alumno.id);

    document.getElementById("btn-logout").addEventListener("click", function(){
      window.db.clearSesion();
      location.href = "../index.html";
    });

    // Avatar foto editable + full-screen view
    var savedPhoto = localStorage.getItem("fitapp_avatar_" + alumno.id);
    if(savedPhoto){
      document.getElementById("perfil-avatar-initials").style.display = "none";
      var imgEl = document.getElementById("perfil-avatar-img");
      imgEl.src = savedPhoto;
      imgEl.style.display = "block";
    }

    document.getElementById("perfil-avatar-wrap").addEventListener("click", function(){
      var photo = localStorage.getItem("fitapp_avatar_" + alumno.id);
      if(photo){
        // Full-screen TikTok-style modal
        var modal = document.createElement("div");
        modal.id = "avatar-fullscreen-modal";
        modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.96);display:flex;flex-direction:column;align-items:center;justify-content:center;animation:lsIn .2s ease both;";
        modal.innerHTML =
          '<img src="' + photo + '" style="max-width:100%;max-height:80vh;object-fit:contain;border-radius:12px;">' +
          '<div style="position:absolute;top:env(safe-area-inset-top,16px);right:16px;display:flex;gap:12px;">' +
            '<button id="avatar-fs-cambiar" style="height:40px;padding:0 20px;background:rgba(255,255,255,0.12);color:#FFF;border:none;border-radius:99px;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;">Cambiar foto</button>' +
            '<button id="avatar-fs-cerrar" style="width:40px;height:40px;background:rgba(255,255,255,0.12);color:#FFF;border:none;border-radius:50%;font-size:20px;font-family:inherit;cursor:pointer;">×</button>' +
          '</div>';
        document.body.appendChild(modal);
        document.getElementById("avatar-fs-cerrar").addEventListener("click", function(){ modal.remove(); });
        document.getElementById("avatar-fs-cambiar").addEventListener("click", function(){ modal.remove(); document.getElementById("perfil-foto-input").click(); });
        modal.addEventListener("click", function(e){ if(e.target===modal) modal.remove(); });
      } else {
        document.getElementById("perfil-foto-input").click();
      }
    });

    document.getElementById("perfil-foto-input").addEventListener("change", function(e){
      var file = e.target.files[0];
      if(!file) return;
      var reader = new FileReader();
      reader.onload = function(ev){
        var img = new Image();
        img.onload = function(){
          var canvas = document.createElement("canvas");
          var size = 200;
          canvas.width = size; canvas.height = size;
          var ctx = canvas.getContext("2d");
          var scale = Math.max(size/img.width, size/img.height);
          var w = img.width*scale, h = img.height*scale;
          ctx.drawImage(img, (size-w)/2, (size-h)/2, w, h);
          var dataUrl = canvas.toDataURL("image/jpeg", 0.8);
          localStorage.setItem("fitapp_avatar_" + alumno.id, dataUrl);
          document.getElementById("perfil-avatar-initials").style.display = "none";
          var imgEl2 = document.getElementById("perfil-avatar-img");
          imgEl2.src = dataUrl;
          imgEl2.style.display = "block";
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  function sectionHead(label){
    return '<h2 style="margin:20px 20px 10px;font-size:17px;font-weight:800;color:var(--text);letter-spacing:-.3px;">' + label + '</h2>';
  }
  function stat(val, label){
    return '<div style="background:var(--surface);border-radius:16px;padding:18px 12px;text-align:center;border:1px solid var(--border);">' +
      '<div style="font-size:26px;font-weight:900;color:var(--text);letter-spacing:-.5px;line-height:1;">' + val + '</div>' +
      '<div style="font-size:11px;font-weight:600;color:var(--text-secondary);margin-top:5px;text-transform:uppercase;letter-spacing:.5px;">' + label + '</div>' +
    '</div>';
  }
  function row(label, val){
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:15px 20px;border-bottom:1px solid var(--border);">' +
      '<span style="font-size:14px;color:var(--text-secondary);font-weight:500;">' + label + '</span>' +
      '<span style="font-size:14px;font-weight:700;color:var(--text);">' + val + '</span>' +
    '</div>';
  }
})();
