// ════════════════════════════════════════════════════════════
// videos.js — ejercicios por músculo, y videos del entrenador si los hay
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  function ytThumb(url){
    var m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
    return m ? "https://img.youtube.com/vi/" + m[1] + "/mqdefault.jpg" : null;
  }

  function renderVideoCard(v){
    var thumb = v.foto || (v.url ? ytThumb(v.url) : null);
    var safeTit = (v.titulo||v.nombre||"").replace(/'/g,"");
    return '<div class="video-card" onclick="window.abrirVideoPlayer(\'' + (v.url||"") + '\',\'' + safeTit + '\')">' +
      '<div class="video-thumb">' +
        (thumb ? '<img src="' + thumb + '" loading="lazy">' : "") +
        '<div class="video-play-btn">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFF"><polygon points="5 3 19 12 5 21 5 3"/></svg>' +
        '</div>' +
      '</div>' +
      '<div class="video-info">' +
        '<div class="video-titulo">' + (v.titulo||v.nombre||"Video") + '</div>' +
        '<div class="video-sub">' + (v.subtitulo||v.grupo||"") + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderSeccion(titulo, subtitulo, videos, emptyMsg){
    return '<div class="videos-section">' +
      '<div class="videos-section-header">' +
        '<div class="videos-section-title">' + titulo + '</div>' +
        '<div class="videos-section-sub">' + subtitulo + '</div>' +
      '</div>' +
      (videos.length > 0
        ? '<div class="videos-scroll">' + videos.map(renderVideoCard).join("") + '</div>'
        : '<p style="padding:0 20px;font-size:13px;color:var(--text-secondary);line-height:1.5;">' + emptyMsg + '</p>'
      ) +
    '</div>';
  }

  // Biblioteca: los ejercicios divididos por el músculo que trabajan
  var filtro = "";
  function biblioteca(rutina){
    var mios = {}; if(rutina) rutina.dias.forEach(function(d){ (d.ejercicios||[]).forEach(function(e){ mios[window.Demo.base(e.nombre)] = 1; }); });
    var G = window.Tecnica.porMusculo();
    return "<div class='bm-f' role='group' aria-label='Elige un músculo'>" + [""].concat(window.Tecnica.ORDEN).map(function(m){
        return "<button data-m='" + m + "' aria-pressed='" + (m === filtro) + "'>" + (m || "Todos") + "</button>"; }).join("") + "</div>" +
      G.map(function(g){
        return "<section class='bm' data-m='" + g.musculo + "'" + (filtro && filtro !== g.musculo ? " hidden" : "") + "><h2>" + g.musculo + (g.donde ? "<small>" + g.donde + "</small>" : "") + "</h2><div class='bm-g'>" +
          g.ejercicios.map(function(n){ var d = window.Demo.de(n); return "<button class='bm-c' data-n='" + n + "'>" + (d ? "<img src='" + d.foto + "' alt='' loading='lazy' width='400' height='300'>" : "") + "<b>" + n + "</b>" + (mios[n] ? "<span>En tu rutina</span>" : "") + "</button>"; }).join("") +
        "</div></section>"; }).join("");
  }
  function conectar(p){
    p.onclick = function(ev){
      var b = ev.target.closest(".bm-f button"), c = ev.target.closest(".bm-c");
      if(c){ var dm = window.Demo.de(c.dataset.n); if(dm) window.abrirModalVideo(dm.url, c.dataset.n); else window.IOS.hoja(window.Tecnica.html(c.dataset.n), { titulo:c.dataset.n }); return; }
      if(!b) return; filtro = b.dataset.m;
      p.querySelectorAll(".bm-f button").forEach(function(x){ x.setAttribute("aria-pressed", x === b); });
      p.querySelectorAll(".bm").forEach(function(s){ s.hidden = !!filtro && s.dataset.m !== filtro; });
      b.scrollIntoView({ inline:"center", block:"nearest", behavior:"smooth" });
    };
  }

  // El reproductor vive en shared.js
  window.abrirVideoPlayer = function(url, titulo){ window.abrirModalVideo(url, titulo); };

  window.init_videos = function(){
    var header = document.getElementById("app-header");
    header.innerHTML =
      "<div class='ah-top'><div></div><div class='ah-icons'></div></div>" +
      "<div class='ah-subtitle'>Por músculo</div>" +
      "<div class='ah-title'>Ejercicios</div>";

    var alumno   = window.db.getAlumnoPorId(window.ALUMNO_ID);
    var rutina   = alumno ? window.db.getRutinaPorId(alumno.rutina_id) : null;
    var gymInfo  = window.db.getGymInfo() || {};

    // Sección 2: Educativos
    var videosEdu = gymInfo.videos_educativos || [];

    // Sección 3: Recetas 
    var videosRec = gymInfo.videos_recetas || [];

    var html = "<div style='padding-top:8px;padding-bottom:20px;'>";
    html += biblioteca(rutina);
    if(videosEdu.length) html += renderSeccion("Aprende",                "Nutrición, progreso y hábitos",      videosEdu, "Próximamente videos educativos de tu coach.");
    if(videosRec.length) html += renderSeccion("Recetas fit",            "Hamburguesas, pizzas y snacks sanos",videosRec, "Próximamente recetas.");
    html += "</div>";

    var p = document.getElementById("page-videos"); p.innerHTML = html; conectar(p);
  };
})();
