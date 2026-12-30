// ayuda.js — "Preguntar": lo común se responde al instante; el resto lo responde la IA
// (.github/workflows/preguntas.yml) y llega como aviso.
(function(){
  "use strict";
  var COMUNES = [
    ["No entiendo mi rutina","“3 × 10” es hacer 10 repeticiones, descansar, y repetir eso 3 veces. Toca un ejercicio para ver el video."],
    ["¿Qué peso uso?","Uno con el que las 2 últimas repeticiones cuesten, sin perder la postura."],
    ["Me duele algo","Para ese ejercicio. Si el dolor es fuerte, hay hinchazón o no se va en unos días, ve a un médico. Escríbenos cuál fue y te damos otro."],
    ["Falté un día","No pasa nada. Haz ese entreno mañana y sigue igual."],
    ["No tengo ese alimento","En Nutrición, toca las flechas junto al alimento y anota lo que comiste en su lugar."],
    ["¿Cuándo subo de nivel?","Cuando completes todas las repeticiones de todas las series. La app te avisa."]
  ];
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
  function vista(l){ var m = l.filter(function(p){ return p.respuesta; }).map(function(p){ return p.id; }); return m.length ? Math.max.apply(0, m) : 0; }

  // Tarjeta del Inicio: preguntas de ejemplo que ya se responden con un toque
  function tarjeta(){ return "<section class='aq'><button class='aq-t' data-ay><span><b>Pregúntame lo que sea</b><small>Tu rutina, tu comida o un dolor</small></span>" + window.icono("chat", 30) + "</button><div>" + [1,2,0,3].map(function(i){ return "<button data-ay='" + i + "'>" + COMUNES[i][0] + "</button>"; }).join("") + "</div></section>"; }
  document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-ay]"); if(b) abrir("", b.dataset.ay); });

  function abrir(sobre, cual){
    sobre = typeof sobre === "string" ? sobre : "";
    var m = document.createElement("div");
    m.className = "av-fondo"; m.id = "ay";
    m.innerHTML = "<div class='av ay' role='dialog' aria-modal='true' aria-label='Preguntar'>" +
      "<h2>" + (sobre ? esc(sobre) : "¿Qué no te queda claro?") + "</h2>" +
      (sobre ? "" : "<div class='ay-chips'>" + COMUNES.map(function(c,i){ return "<button data-i='" + i + "'>" + c[0] + "</button>"; }).join("") + "</div>") +
      "<div id='ay-r' class='ay-r' role='status' hidden></div>" +
      "<textarea id='ay-t' maxlength='500' rows='3' aria-label='Tu pregunta' placeholder='Escribe tu duda'></textarea>" +
      "<button class='btn-av' id='ay-ok'>Preguntar</button>" +
      "<small class='ay-n'>" + (window.db.escanerActivo ? "Responde una IA con los datos de tu plan. Tarda unos segundos." : "Responde una IA, casi siempre en menos de 1 hora.") + "</small>" +
      "<div id='ay-l'></div><button class='av-no' data-cerrar>Cerrar</button></div>";
    document.body.appendChild(m);
    var r = m.querySelector("#ay-r"), t = m.querySelector("#ay-t"), ok = m.querySelector("#ay-ok");
    function decir(x){ r.hidden = false; r.textContent = x; }
    m.addEventListener("click", function(e){
      if(e.target === m || e.target.hasAttribute("data-cerrar")){ m.remove(); return; }
      var i = e.target.getAttribute("data-i");
      if(i !== null){ m.querySelectorAll(".ay-chips button").forEach(function(b){ b.classList.toggle("si", b === e.target); }); decir(COMUNES[i][1]); }
    });
    ok.onclick = function(){
      if(t.value.trim().length < 3){ t.focus(); return; }
      ok.disabled = true; ok.textContent = "Enviando...";
      window.db.preguntar(t.value.trim(), sobre).then(function(x){
        if(x === "ok"){
          t.value = ""; r.hidden = true; lista();
          // Con la IA publicada responde en segundos; si no, llega más tarde como aviso
          return window.db.responderAhora().then(lista, function(){ decir("Recibida. Te respondemos aquí mismo."); });
        }
        else decir(x === "limite" ? "Llegaste al máximo de preguntas por hoy." : "No se pudo enviar. Intenta otra vez.");
      }, function(e){ decir(e.codigo === "red" ? "Sin conexión. Intenta otra vez." : "No se pudo enviar. Intenta otra vez."); })
      .then(function(){ ok.disabled = false; ok.textContent = "Preguntar"; });
    };
    function lista(){
      window.db.getPreguntas().then(function(l){
        localStorage.setItem("fitapp_ay_visto", vista(l)); punto(false);
        m.querySelector("#ay-l").innerHTML = l.slice(0,10).map(function(p){
          return "<div class='ay-p'><b>" + esc(p.texto) + "</b><p>" + (p.respuesta ? esc(p.respuesta).replace(/\n+/g,"<br>") : "Pensando tu respuesta") + "</p></div>"; }).join("");
      }).catch(function(){});
    }
    lista();
    if(typeof cual === "string" && cual) m.querySelector(".ay-chips [data-i='" + cual + "']").click();
  }
  function punto(si){ var b = document.getElementById("ah-btn-ayuda"); if(!b) return; var d = b.querySelector(".badge-dot"); if(d) d.remove(); if(si) b.insertAdjacentHTML("beforeend", "<span class='badge-dot'></span>"); }

  window.Ayuda = { abrir:abrir, tarjeta:tarjeta, revisar:function(){
    window.db.getPreguntas().then(function(l){ punto(vista(l) > +(localStorage.getItem("fitapp_ay_visto")||0)); }).catch(function(){});
  } };
})();
