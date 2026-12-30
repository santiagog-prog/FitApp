// avisos.js — Poner FitApp en la pantalla de inicio y avisar los días de entreno.
// Los avisos los manda .github/workflows/avisos.yml; aquí solo se da permiso y se guarda la hora.
(function(){
  "use strict";
  var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var DENTRO = /TikTok|musical_ly|Bytedance|Instagram|FBAN|FBAV/i.test(UA); // navegador de otra app: no deja instalar
  var HORAS = [[7,"7 de la mañana"],[12,"12 del día"],[17,"5 de la tarde"],[19,"7 de la noche"]];
  var instalar = null;
  window.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); instalar = e; });

  function instalada(){ return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; }
  function puede(){ return "Notification" in window && "PushManager" in window && "serviceWorker" in navigator; }
  function guardado(){ return window.db.getDato(window.ALUMNO_ID, "avisos"); }
  function activo(){ return puede() && Notification.permission === "granted" && !!guardado(); }

  // Qué toca cada día de la semana, para que el aviso diga el nombre del entreno
  function dias(){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID), r = window.db.getRutinaPorId(a.rutina_id), o = {};
    for(var i=0; i<7 && r; i++){
      var f = new Date(); f.setDate(f.getDate()+i);
      var d = window.db.diaDeRutina(r, window.db.fechaDe(f));
      if(d && d.tipo !== "descanso") o[f.getDay()] = d.nombre + (d.minutos ? ". " + d.minutos + " min" : "");
    }
    return o;
  }
  function clave(){
    var s = window.db.config.AVISOS_CLAVE.replace(/-/g,"+").replace(/_/g,"/");
    while(s.length % 4) s += "=";
    return Uint8Array.from(atob(s), function(c){ return c.charCodeAt(0); });
  }
  function activar(hora){
    return Notification.requestPermission().then(function(p){
      if(p !== "granted") throw new Error("permiso");
      return navigator.serviceWorker.ready;
    }).then(function(r){
      return r.pushManager.getSubscription().then(function(s){ return s || r.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:clave() }); });
    }).then(function(s){ window.db.setDato(window.ALUMNO_ID, "avisos", { sub:s.toJSON(), hora:hora, dias:dias() }); });
  }
  function apagar(){
    window.db.setDato(window.ALUMNO_ID, "avisos", {});
    return navigator.serviceWorker.ready.then(function(r){ return r.pushManager.getSubscription(); }).then(function(s){ return s && s.unsubscribe(); });
  }

  function hoja(h){
    cerrar();
    var m = document.createElement("div");
    m.className = "av-fondo"; m.id = "av";
    m.innerHTML = "<div class='av' role='dialog' aria-modal='true'>" + h + "<button class='av-no' data-cerrar>Ahora no</button></div>";
    document.body.appendChild(m);
    m.addEventListener("click", function(e){ if(e.target === m || e.target.hasAttribute("data-cerrar")) cerrar(); });
    return m;
  }
  function cerrar(){ var m = document.getElementById("av"); if(m) m.remove(); }
  function paso(n, t, s){ return "<div class='av-paso'><b>" + n + "</b><span>" + t + (s ? "<small>" + s + "</small>" : "") + "</span></div>"; }

  function pasosInstalar(){
    var cod = (window.db.getAlumnoPorId(window.ALUMNO_ID)||{}).codigo || "", bonito = cod.slice(0,4) + "-" + cod.slice(4), n = 1, h = "<h2>Ponla en tu inicio</h2>";
    if(DENTRO) h += paso(n++, "Abre esta página en " + (IOS ? "Safari" : "Chrome"), "Desde el menú de los tres puntos");
    if(IOS) h += paso(n++, "Toca Compartir", "El cuadrado con la flecha hacia arriba") + paso(n++, "Elige “Agregar a inicio”") + paso(n++, "Ábrela desde ahí y pon tu código", bonito) + "<button class='btn-av' id='av-copiar'>Copiar mi código</button>";
    else if(instalar && !DENTRO) h += "<p>Se abre con un toque, como cualquier app.</p><button class='btn-av' id='av-instalar'>Agregar</button>";
    else h += paso(n++, "Toca los tres puntos", "Arriba a la derecha") + paso(n++, "Elige “Agregar a pantalla principal”") + paso(n++, "Ábrela desde ahí");
    var m = hoja(h), c = m.querySelector("#av-copiar"), i = m.querySelector("#av-instalar");
    if(c) c.onclick = function(){ navigator.clipboard.writeText(bonito).then(function(){ c.textContent = "Copiado"; }, function(){ c.textContent = bonito; }); };
    if(i) i.onclick = function(){ instalar.prompt(); instalar.userChoice.then(function(){ instalar = null; cerrar(); }); };
  }
  function elegirHora(){
    var g = guardado(), on = activo() && g.sub;
    if(!puede()){ hoja("<h2>Este teléfono no permite avisos</h2><p>Actualiza el sistema y vuelve a intentar.</p>"); return; }
    if(Notification.permission === "denied"){ hoja("<h2>Los avisos están bloqueados</h2><p>Actívalos en Ajustes, Notificaciones, FitApp.</p>"); return; }
    var m = hoja("<h2>¿A qué hora te aviso?</h2><p>Solo los días que te toca entrenar.</p>" +
      HORAS.map(function(x){ return "<button class='av-hora" + (on && g.hora === x[0] ? " si" : "") + "' data-h='" + x[0] + "'>" + x[1] + "</button>"; }).join("") +
      (on ? "<button class='av-no' id='av-off'>Apagar avisos</button>" : ""));
    m.querySelectorAll(".av-hora").forEach(function(b){
      b.onclick = function(){
        b.textContent = "Activando...";
        activar(+b.getAttribute("data-h")).then(function(){ window.mostrarToast("Avisos activados"); }, function(e){
          window.mostrarToast(e.message === "permiso" ? "Falta tu permiso para avisarte" : "No se pudo activar. Intenta otra vez.");
        }).then(function(){ cerrar(); refrescar(); });
      };
    });
    var off = m.querySelector("#av-off");
    if(off) off.onclick = function(){ apagar().catch(function(){}).then(function(){ window.mostrarToast("Avisos apagados"); cerrar(); refrescar(); }); };
  }
  function encendido(){ return activo() && !!guardado().sub; }
  function refrescar(){ ["inicio","mas"].forEach(function(p){ if(document.getElementById("page-" + p).style.display !== "none") window["init_" + p](); }); }

  window.Avisos = {
    abrir: function(){ (instalada() ? elegirHora : pasosInstalar)(); },
    texto: function(){
      if(!instalada()) return "Pon FitApp en tu inicio";
      return encendido() ? (HORAS.filter(function(x){ return x[0] === guardado().hora; })[0]||["",""])[1] : "Apagados";
    },
    tarjeta: function(){
      if(encendido() || localStorage.getItem("fitapp_av_no")) return "";
      var ya = instalada();
      return "<div class='hm av-tarjeta'><span class='av-ic'>" + window.icono("campana", 20) + "</span><span><h2>" + (ya ? "Activa tus alarmas" : "Pon FitApp en tu inicio") + "</h2><small>" + (ya ? "Te avisa los días que entrenas" : "Se abre como app y te avisa") + "</small></span>" +
        "<button id='av-ir'>" + (ya ? "Activar" : "Ver cómo") + "</button><button id='av-x' aria-label='Ocultar'>✕</button></div>";
    },
    enlazar: function(p){
      var a = p.querySelector("#av-ir"), x = p.querySelector("#av-x");
      if(a) a.onclick = window.Avisos.abrir;
      if(x) x.onclick = function(){ localStorage.setItem("fitapp_av_no", "1"); x.parentNode.remove(); };
      // Si el plan cambió, se actualizan los días guardados
      if(encendido()){ var g = guardado(), d = dias(); if(JSON.stringify(d) !== JSON.stringify(g.dias)){ g.dias = d; window.db.setDato(window.ALUMNO_ID, "avisos", g); } }
    }
  };
})();
