// ════════════════════════════════════════════════════════════
// editar.js — Página para editar datos personales, dieta y pesos
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function page(){ return document.getElementById("page-editar"); }

  function renderSeccion(titulo, contenido){
    return "<div style='margin:0 16px 16px;background:var(--surface);border-radius:var(--radius-lg);border:1px solid var(--border);box-shadow:var(--shadow-card);overflow:hidden;'>" +
      "<div style='padding:14px 16px 10px;border-bottom:1px solid var(--border);'>" +
        "<div style='font-size:13px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.6px;'>" + titulo + "</div>" +
      "</div>" +
      "<div style='padding:8px 0;'>" + contenido + "</div>" +
    "</div>";
  }

  function renderFila(label, id, tipo, valor, placeholder){
    tipo = tipo || "text";
    return "<div style='display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--border);'>" +
      "<label for='" + id + "' style='font-size:15px;font-weight:500;color:var(--text);flex:1;'>" + label + "</label>" +
      "<input id='" + id + "' type='" + tipo + "' value='" + (valor||"") + "' placeholder='" + (placeholder||"") + "' " +
        "style='text-align:right;border:none;outline:none;background:transparent;font-size:15px;font-weight:600;color:var(--accent-text);font-family:inherit;width:120px;'>" +
    "</div>";
  }

  window.init_editar = function(){
    var alumno = window.db.getAlumnoPorId(window.ALUMNO_ID);
    if(!alumno) return;

    document.getElementById("app-header").innerHTML =
      "<div class='ah-top'><div></div></div><div class='ah-title'>Editar perfil</div>";
    var pesos = window.db.getPesos ? window.db.getPesos(alumno.id) : [];
    var ultimoPeso = pesos.length > 0 ? pesos[pesos.length-1].kg : (alumno.peso_kg || "");

    var html =
      "<div style='padding-bottom:100px;'>" +

      "<div style='height:16px;'></div>" +

      // Datos personales
      renderSeccion("Datos personales",
        renderFila("Nombre", "ed-nombre", "text", alumno.nombre, "Tu nombre") +
        renderFila("Altura (cm)", "ed-altura", "number", alumno.altura || alumno.altura_cm || "", "167") +
        renderFila("Edad (años)", "ed-edad", "number", alumno.edad || "", "19") +
        "<div style='padding:12px 16px 4px;" + (alumno.auto ? "display:none" : "") + "'>" +
          "<div style='font-size:13px;font-weight:600;color:var(--text-muted);margin-bottom:6px;'>Objetivo</div>" +
          "<div id='ed-objetivo-opts' style='display:flex;gap:8px;flex-wrap:wrap;'>" +
            [["perdida_grasa","Perder grasa"],["ganancia_muscular","Ganar músculo"],["mantenimiento","Mantenerme"]].map(function(par){
              var obj = par[0];
              var sel = alumno.objetivo === obj;
              return "<button class='ed-obj-btn' data-obj='" + obj + "' style='padding:7px 14px;border-radius:50px;border:1.5px solid " + (sel?"var(--accent)":"var(--border)") + ";background:" + (sel?"var(--accent)":"var(--surface)") + ";color:" + (sel?"#1C1C1E":"var(--text)") + ";font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;'>" + par[1] + "</button>";
            }).join("") +
          "</div>" +
        "</div>"
      ) +

      // Registro de peso
      renderSeccion("Registrar peso hoy",
        "<div style='padding:14px 16px;'>" +
          "<div style='display:flex;align-items:center;gap:12px;margin-bottom:12px;'>" +
            "<input id='ed-nuevo-peso' type='number' inputmode='decimal' placeholder='kg' " +
              "style='flex:1;height:48px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;text-align:center;font-size:20px;font-weight:700;color:var(--text);font-family:inherit;outline:none;'>" +
            "<button id='ed-btn-peso' style='height:48px;padding:0 20px;background:var(--accent);color:#1C1C1E;border:none;border-radius:12px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;white-space:nowrap;'>Guardar</button>" +
          "</div>" +
          (pesos.length > 0
            ? "<div style='font-size:12px;color:var(--text-muted);'>Último registro: " + ultimoPeso + " kg</div>"
            : "") +
        "</div>"
      ) +

      // Botón guardar todo
      "<div style='padding:0 16px 16px;'>" +
        "<button id='ed-btn-guardar' style='width:100%;height:52px;background:var(--accent);color:#1C1C1E;border:none;border-radius:50px;font-size:16px;font-weight:800;font-family:inherit;cursor:pointer;box-shadow:0 4px 16px rgba(168,188,0,0.28);'>" +
          "Guardar cambios" +
        "</button>" +
      "</div>" +

      // Cerrar sesión
      "<div style='padding:0 16px 32px;'>" +
        "<button id='ed-btn-logout' style='width:100%;height:48px;background:transparent;border:1.5px solid var(--border);border-radius:50px;font-size:15px;font-weight:600;color:var(--text-muted);font-family:inherit;cursor:pointer;'>" +
          "Cerrar sesión" +
        "</button>" +
      "</div>" +

      "</div>";

    page().innerHTML = html;

    // Objetivo pills
    var objSeleccionado = alumno.objetivo;
    page().querySelectorAll(".ed-obj-btn").forEach(function(btn){
      btn.addEventListener("click", function(){
        objSeleccionado = this.getAttribute("data-obj");
        page().querySelectorAll(".ed-obj-btn").forEach(function(b){
          var s = b.getAttribute("data-obj") === objSeleccionado;
          b.style.background = s ? "var(--accent)" : "var(--surface)";
          b.style.borderColor = s ? "var(--accent)" : "var(--border)";
          b.style.color = s ? "#1C1C1E" : "var(--text)";
        });
      });
    });

    // Guardar peso individual
    document.getElementById("ed-btn-peso").addEventListener("click", function(){
      var val = parseFloat(document.getElementById("ed-nuevo-peso").value.replace(",", "."));
      if(!val || val < 30 || val > 300){ window.mostrarToast("Escribe un peso entre 30 y 300 kg"); return; }
      if(window.db.addPeso) window.db.addPeso(alumno.id, val);
      window.mostrarToast("✓ " + val + " kg registrado");
      window.mostrarMedallasNuevas(window.db.checkMedallas(alumno.id));
      window.init_editar();
    });

    // Guardar todo
    document.getElementById("ed-btn-guardar").addEventListener("click", function(){
      function entre(id, min, max){ var v = parseInt(document.getElementById(id).value, 10); return v >= min && v <= max ? v : 0; }
      if((document.getElementById("ed-altura").value && !entre("ed-altura", 100, 230)) || (document.getElementById("ed-edad").value && !entre("ed-edad", 12, 100))){
        window.mostrarToast("Revisa la altura y la edad"); return;
      }
      var cambios = {
        nombre: (document.getElementById("ed-nombre").value || alumno.nombre).trim(),
        altura_cm: entre("ed-altura", 100, 230) || alumno.altura,
        edad: entre("ed-edad", 12, 100) || alumno.edad,
        objetivo: objSeleccionado
      };
      if(window.db.updateAlumno) window.db.updateAlumno(alumno.id, cambios);
      window.mostrarToast("✓ Perfil actualizado");
    });

    // Logout
    document.getElementById("ed-btn-logout").addEventListener("click", function(){
      if(confirm("¿Cerrar sesión?")){
        window.db.clearSesion();
        location.href = "../index.html";
      }
    });
  };

})();
