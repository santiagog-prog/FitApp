// ════════════════════════════════════════════════════════════
// alumno.js — router SPA del shell del alumno.
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";
  function safe(fn, name){ try{ fn(); }catch(e){ console.error("[alumno] " + name, e); } }

  var tabPages = ["inicio", "agenda", "nutricion", "evolucion", "mas"];
  var allPages = tabPages.concat(["perfil", "gym", "fotos", "habitos", "videos", "cardio", "editar"]);
  var initialized = {}, anterior = "inicio";

  window.ALUMNO_ID = null;

  function ensureSesion(){
    // Solo valida que exista un id de sesión guardado (localStorage).
    // NO se puede validar contra getAlumnoPorId aquí todavía porque el
    // caché de db.js está vacío hasta que termine db.init() — esa
    // validación real ocurre en el .then() de db.init() más abajo.
    var id = window.db.getAlumnoActual();
    if(!id){
      location.href = "../index.html";
      return false;
    }
    window.ALUMNO_ID = id;
    return true;
  }

  function showPage(pageId, noTransition){
    allPages.forEach(function(p){
      document.getElementById("page-" + p).style.display = "none";
      var btn = document.querySelector('#bottom-nav [data-tab="' + p + '"]');
      if(btn) btn.classList.remove("active");
    });
    var el = document.getElementById("page-" + pageId);
    el.style.display = "block";
    window.scrollTo(0, 0);
    var cont = document.getElementById("app-content"); if(cont) cont.scrollTop = 0;
    if(!noTransition){
      el.classList.remove("page-transition-enter");
      void el.offsetWidth; // reflow
      el.classList.add("page-transition-enter");
    }
    var activeBtn = document.querySelector('#bottom-nav [data-tab="' + (tabPages.indexOf(pageId) === -1 ? anterior : pageId) + '"]');
    if(activeBtn) activeBtn.classList.add("active");

    var initFn = window["init_" + pageId];
    if(typeof initFn === "function"){
      safe(function(){ initFn(); }, "init_" + pageId);
    }
    initialized[pageId] = true;
    // Las pantallas que no están en la barra de abajo necesitan cómo volver
    var hueco = document.querySelector("#app-header .ah-top > div:first-child");
    if(tabPages.indexOf(pageId) === -1 && hueco && !hueco.childNodes.length){
      hueco.innerHTML = "<button class='ah-volver'><svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><path d='M15 18l-6-6 6-6'/></svg>Volver</button>";
      hueco.firstChild.addEventListener("click", function(){ showPage(anterior); });
    }
    if(tabPages.indexOf(pageId) !== -1) anterior = pageId;
  }

  window.irAPagina = function(pageId){ showPage(pageId); };

  // Entrada: la barra se carga, se levanta y aparece el nombre. Una vez cada vez que se abre la app
  function entrada(){
    try { if(sessionStorage.getItem("fitapp_entrada")) return Promise.resolve(); sessionStorage.setItem("fitapp_entrada","1"); } catch(e){}
    var d = document.createElement("div"); d.className = "sp"; d.setAttribute("aria-hidden","true");
    d.innerHTML = "<div><svg viewBox='0 0 96 96' fill='currentColor'><g class='lev'><rect class='bar' x='8' y='45' width='80' height='6' rx='3'/><rect class='d1' x='22' y='32' width='9' height='32' rx='4'/><rect class='d2' x='65' y='32' width='9' height='32' rx='4'/><rect class='d3' x='13' y='38' width='7' height='20' rx='3.500'/><rect class='d4' x='76' y='38' width='7' height='20' rx='3.500'/></g></svg><b>FitApp</b></div>";
    document.body.appendChild(d);
    var ms = matchMedia("(prefers-reduced-motion:reduce)").matches ? 500 : 1900;
    return new Promise(function(ok){ setTimeout(ok, ms); d.addEventListener("click", ok); }).then(function(){ return function(){ d.classList.add("ya"); setTimeout(function(){ d.remove(); }, 520); }; });
  }

  document.addEventListener("DOMContentLoaded", function(){
    if(!ensureSesion()) return;
    // La entrada se queda hasta tener los datos (6 s como mucho) y al abrirse arranca Inicio
    var cargado, datos = new Promise(function(ok){ cargado = ok; setTimeout(ok, 6000); });
    entrada().then(function(f){ return datos.then(function(){ if(f) f(); window.FITAPP_LISTA = true; document.dispatchEvent(new CustomEvent("fitapp:lista")); }); });
    document.querySelectorAll("[data-tab]").forEach(function(btn){
      btn.addEventListener("click", function(){ showPage(this.getAttribute("data-tab")); });
    });

    // Pantalla de carga mientras se obtienen los datos de Supabase
    var loadEl = document.createElement("div");
    loadEl.id = "db-loading-screen";
    loadEl.style.cssText = "position:fixed;inset:0;z-index:99998;background:#E6E7E3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;";
    var LOGO_SMALL =
      '<svg width="56" height="56" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">' +
        '<rect width="96" height="96" rx="22" fill="#0F1500"/>' +
        '<rect x="30" y="44" width="36" height="8" rx="4" fill="var(--accent)"/>' +
        '<rect x="19" y="38" width="12" height="20" rx="4" fill="var(--accent)"/>' +
        '<rect x="11" y="42" width="9" height="12" rx="3" fill="var(--accent)" opacity=".55"/>' +
        '<rect x="65" y="38" width="12" height="20" rx="4" fill="var(--accent)"/>' +
        '<rect x="76" y="42" width="9" height="12" rx="3" fill="var(--accent)" opacity=".55"/>' +
      '</svg>';
    function renderCargando(msg){
      loadEl.innerHTML =
        LOGO_SMALL +
        '<div id="db-load-msg" style="color:#1D1F1B;font-weight:800;font-size:15px;letter-spacing:.5px;text-align:center;">' + (msg||"Cargando tu perfil...") + '</div>' +
        '<div style="width:120px;height:3px;background:#D6D8D2;border-radius:99px;overflow:hidden;">' +
          '<div id="db-load-bar" style="height:100%;width:0;background:var(--accent);border-radius:99px;transition:width 18s linear;"></div>' +
        '</div>' +
        '<div id="db-load-sub" style="color:#62665E;font-size:12px;text-align:center;max-width:220px;line-height:1.5;"></div>';
    }
    renderCargando("Cargando tu perfil...");
    document.body.appendChild(loadEl);
    setTimeout(function(){ var b=document.getElementById("db-load-bar"); if(b) b.style.width="90%"; }, 80);
    // Si tarda más de 5s mostramos mensaje tranquilizador
    var _slowTimer = setTimeout(function(){
      var msg=document.getElementById("db-load-msg");
      var sub=document.getElementById("db-load-sub");
      if(msg) msg.textContent="Conectando con el servidor...";
      if(sub) sub.textContent="Esto puede tardar unos segundos la primera vez del día.";
    }, 5000);

    var _dbInitRetries = 0;
    function intentarInit(){
      window.db.init(window.ALUMNO_ID)
        .then(function(){
          // API respondió — validar que el alumno exista de verdad
          if(!window.db.getAlumnoPorId(window.ALUMNO_ID)){
            // El alumno no existe en la base de datos (código incorrecto o borrado)
            window.db.clearSesion();
            location.href = "../index.html";
            return;
          }
          clearTimeout(_slowTimer);
          loadEl.remove(); cargado(); window.Gimnasios.sincronizar(); window.Pasos.reanudar();
          showPage(window.entrenoAbierto && window.entrenoAbierto() ? "agenda" : "inicio", true); // sin transición: los tiles tienen su propia animación
        })
        .catch(function(err){
          if(err.codigo === "sin_sesion"){ window.db.clearSesion(); location.href = "../index.html"; return; }
          console.error("[alumno] db.init error:", err); cargado();
          clearTimeout(_slowTimer);
          _dbInitRetries++;
          var mensaje = _dbInitRetries >= 2
            ? "El servidor está temporalmente caído.<br>Inténtalo más tarde."
            : "Sin conexión al servidor.<br>Reintentando...";
          loadEl.innerHTML =
            '<div style="text-align:center;padding:32px;max-width:280px;">' +
              '' +
              '<div style="font-weight:800;font-size:16px;color:#1D1F1B;margin-bottom:8px;">No se pudo conectar</div>' +
              '<div style="color:#565A52;font-size:13px;line-height:1.5;margin-bottom:20px;">' + mensaje + '</div>' +
              '<button id="btn-reintentar" style="background:var(--accent);color:#0A0A0A;font-weight:800;font-size:14px;padding:12px 28px;border:none;border-radius:99px;cursor:pointer;margin-bottom:10px;display:block;width:100%;">Reintentar</button>' +
              '<button id="btn-cerrar-sesion" style="background:transparent;color:#62665E;font-size:12px;padding:8px;border:none;cursor:pointer;display:block;width:100%;">Cerrar sesión</button>' +
            '</div>';
          // Reintentar manual
          document.getElementById("btn-reintentar").addEventListener("click", function(){
            loadEl.innerHTML = '<div style="color:#1D1F1B;font-weight:800;font-size:15px;">Conectando...</div>';
            setTimeout(intentarInit, 300);
          });
          // Cerrar sesión y volver al login
          document.getElementById("btn-cerrar-sesion").addEventListener("click", function(){
            window.db.clearSesion(); location.href = "../index.html";
          });
          // Auto-reintentar UNA sola vez después de 8s (no loop infinito)
          if(_dbInitRetries < 2){
            setTimeout(intentarInit, 8000);
          }
        });
    }
    intentarInit();
  });
})();

// Al volver a la app, trae los pasos que haya mandado el celular mientras tanto
document.addEventListener("visibilitychange", function(){
  if(document.hidden || !window.ALUMNO_ID || !window.db || !window.db.traerSalud) return;
  window.db.traerSalud().catch(function(){});
});
