// ios.js — hojas, listas y rueda al estilo iPhone, usadas por todas las pantallas nuevas.
(function(){
  "use strict";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
  var V = '<svg class="gl-ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var FL = '<svg class="gl-h" width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';

  // o: { titulo, izq, der, alta, alCerrar }. Devuelve { el, cuerpo, pie, cerrar, poner }
  function hoja(html, o){
    o = o || {};
    var antes = document.activeElement, f = document.createElement("div");
    f.className = "hj" + (o.alta ? " alta" : "");
    f.innerHTML = "<div class='hj-c' role='dialog' aria-modal='true' aria-label='" + esc(o.titulo || "Opciones") + "'><div class='hj-h'><button data-izq>" + esc(o.izq || "Cerrar") + "</button><b>" + esc(o.titulo || "") + "</b><button data-der" + (o.der ? "" : " hidden") + ">" + esc(o.der || "") + "</button></div><div class='hj-b'></div><div class='hj-p' hidden></div></div>";
    document.body.appendChild(f);
    var c = f.firstChild, h = { el:f, cuerpo:f.querySelector(".hj-b"), pie:f.querySelector(".hj-p"), izq:f.querySelector("[data-izq]"), der:f.querySelector("[data-der]"), cerrar:cerrar,
      poner:function(x, pie){ h.cuerpo.innerHTML = x; h.cuerpo.scrollTop = 0; h.pie.hidden = !pie; h.pie.innerHTML = pie || ""; } };
    var fin = false;
    function tecla(e){ if(e.key === "Escape" && f === document.body.lastElementChild) cerrar(); }
    function cerrar(){
      if(fin) return; fin = true; document.removeEventListener("keydown", tecla); f.classList.add("fuera");
      setTimeout(function(){ f.remove(); if(antes && antes.isConnected && antes.focus) antes.focus({ preventScroll:true }); }, 230);
      if(o.alCerrar) o.alCerrar();
    }
    document.addEventListener("keydown", tecla);
    f.addEventListener("click", function(e){ if(e.target === f) cerrar(); });
    h.izq.onclick = function(){ cerrar(); };
    // Se baja con el dedo desde la parte de arriba
    var y0 = null, dy = 0, cab = f.querySelector(".hj-h");
    cab.addEventListener("pointerdown", function(e){ if(e.target.closest("button")) return; y0 = e.clientY; dy = 0; cab.setPointerCapture(e.pointerId); c.style.transition = "none"; c.style.animation = "none"; });
    cab.addEventListener("pointermove", function(e){ if(y0 === null) return; dy = Math.max(0, e.clientY - y0); c.style.transform = "translateY(" + dy + "px)"; });
    function suelta(){ if(y0 === null) return; y0 = null; if(dy > 110) cerrar(); else { c.style.transition = "transform .3s cubic-bezier(.32,.72,0,1)"; c.style.transform = ""; } }
    cab.addEventListener("pointerup", suelta); cab.addEventListener("pointercancel", suelta);
    h.poner(html || "", o.pie);
    h.izq.focus({ preventScroll:true });
    return h;
  }

  // Menú de acciones: [[texto, función, rojo]]
  function acciones(titulo, l){
    var h = hoja("<div class='gl'><div class='gl-c'>" + l.map(function(a,i){ return "<button class='gl-f sin" + (a[2] ? " rojo" : "") + "' data-a='" + i + "'><span class='gl-x'>" + esc(a[0]) + "</span></button>"; }).join("") + "</div></div>", { titulo:titulo, izq:"Cancelar" });
    h.cuerpo.addEventListener("click", function(e){ var b = e.target.closest("[data-a]"); if(b){ h.cerrar(); l[+b.dataset.a][1](); } });
  }

  // Encuesta de una pregunta por pantalla. P: [{c, t, s, o:[], multi, max, nada}]
  function encuesta(titulo, P, R, listo){
    var i = 0, h = hoja("", { titulo:titulo, izq:"Cancelar", alta:true });
    function pinta(){
      var p = P[i], sel = [].concat(R[p.c] || []);
      h.izq.textContent = i ? "Atrás" : "Cancelar";
      h.izq.onclick = function(){ if(i){ i--; pinta(); } else h.cerrar(); };
      h.poner("<div class='gl-n' style='padding:0 22px'>" + (i+1) + " de " + P.length + "</div><h1>" + p.t + "</h1><p class='sub'>" + (p.s || (p.multi ? "Marca todas las que quieras." : "Elige una.")) + "</p><div class='gl'><div class='gl-c' role='" + (p.multi ? "group" : "radiogroup") + "'>" +
        p.o.map(function(x,k){ return "<button class='gl-f sin" + (sel.indexOf(x) >= 0 ? " si" : "") + "' data-k='" + k + "' aria-pressed='" + (sel.indexOf(x) >= 0) + "'><span class='gl-x'>" + x + "</span>" + V + "</button>"; }).join("") + "</div></div>",
        p.multi ? "<button class='bt'" + (sel.length ? "" : " disabled") + ">Continuar</button>" : "");
      if(p.multi) h.pie.firstChild.onclick = sigue;
      h.cuerpo.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){
        var x = p.o[+b.dataset.k];
        if(!p.multi){ R[p.c] = x; marca([x]); setTimeout(sigue, 170); return; }
        sel = x === p.nada ? [x] : sel.indexOf(x) >= 0 ? sel.filter(function(y){ return y !== x; }) : sel.filter(function(y){ return y !== p.nada; }).concat(x);
        R[p.c] = sel; marca(sel); h.pie.firstChild.disabled = !sel.length;
      }; });
      function marca(l){ h.cuerpo.querySelectorAll("[data-k]").forEach(function(b){ var on = l.indexOf(p.o[+b.dataset.k]) >= 0; b.classList.toggle("si", on); b.setAttribute("aria-pressed", on); }); }
    }
    function sigue(){ if(++i < P.length) pinta(); else { h.cerrar(); listo(R); } }
    pinta();
  }

  // Rueda. cols: [{ u:"kg", l:[números], v }]; hecho([v1,v2], todas)
  function rueda(titulo, cols, todas, hecho){
    var h = hoja("<div class='ru-u'>" + cols.map(function(c){ return "<span>" + c.u + "</span>"; }).join("") + "</div><div class='ru'>" +
      cols.map(function(c,i){ return "<div class='ru-c' data-c='" + i + "' tabindex='0' role='spinbutton' aria-label='" + c.u + "'>" + c.l.map(function(x){ return "<div>" + String(x).replace(".",",") + "</div>"; }).join("") + "</div>"; }).join("") + "</div>" +
      (todas ? "<div class='gl' style='margin-top:18px'><div class='gl-c'><button class='gl-f sin' role='switch' aria-checked='false' id='ru-t'><span class='gl-x'>Usar en las series que faltan</span><span class='sw'></span></button></div></div>" : ""), { titulo:titulo, izq:"Cancelar", der:"Listo" });
    var cs = [].slice.call(h.cuerpo.querySelectorAll(".ru-c")), ult = [];
    function idx(c, i){ return Math.max(0, Math.min(cols[i].l.length-1, Math.round(c.scrollTop/44))); }
    cs.forEach(function(c, i){
      c.scrollTop = Math.max(0, cols[i].l.indexOf(cols[i].v))*44; ult[i] = idx(c,i);
      c.addEventListener("scroll", function(){ var n = idx(c,i); if(n !== ult[i]){ ult[i] = n; c.setAttribute("aria-valuenow", cols[i].l[n]); if(navigator.vibrate) navigator.vibrate(4); } }, { passive:true });
      c.addEventListener("click", function(e){ var k = [].indexOf.call(c.children, e.target); if(k >= 0) c.scrollTo({ top:k*44, behavior:"smooth" }); });
      c.addEventListener("keydown", function(e){ var d = { ArrowDown:1, ArrowUp:-1 }[e.key]; if(d){ e.preventDefault(); c.scrollTo({ top:(idx(c,i)+d)*44 }); } });
    });
    var t = h.cuerpo.querySelector("#ru-t"); if(t) t.onclick = function(){ t.setAttribute("aria-checked", t.getAttribute("aria-checked") !== "true"); };
    h.der.onclick = function(){ var v = cs.map(function(c,i){ return cols[i].l[idx(c,i)]; }), a = !!t && t.getAttribute("aria-checked") === "true"; h.cerrar(); hecho(v, a); };
  }

  window.IOS = { esc:esc, hoja:hoja, acciones:acciones, encuesta:encuesta, rueda:rueda, V:V, FL:FL };
})();
