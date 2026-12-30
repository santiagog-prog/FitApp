// grafica.js — Única gráfica de líneas de FitApp (diagnóstico, alumno y coach).
// Curva cúbica monótona (Fritsch-Carlson): pasa por todos los puntos y nunca
// inventa subidas ni bajadas que no estén en los datos. El eje X es tiempo real.
(function(){
  "use strict";
  var MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  var OSCURO = { texto:"#A6A6A6", fuerte:"#FFFFFF", rejilla:"rgba(255,255,255,.09)", fondo:"#141414", trazo:"#C8E000", area:"#C8E000", ref:"#8A8A8A", globo:"#262626" };
  var CLARO  = { texto:"#565A52", fuerte:"#1D1F1B", rejilla:"rgba(29,31,27,.09)", fondo:"#FBFBF9", trazo:"#6F8C00", area:"#C8E000", ref:"#62665E", globo:"#1D1F1B" };

  // pts: [[x,y],…] con x creciente → camino SVG
  function curva(p){
    var n = p.length, i;
    if(!n) return "";
    if(n === 1) return "M" + f(p[0][0]) + "," + f(p[0][1]);
    var d = [], t = [];
    for(i=0;i<n-1;i++) d[i] = (p[i+1][1]-p[i][1]) / ((p[i+1][0]-p[i][0]) || 1e-6);
    t[0] = d[0]; t[n-1] = d[n-2];
    for(i=1;i<n-1;i++){
      if(d[i-1]*d[i] <= 0){ t[i] = 0; continue; }
      var a = p[i][0]-p[i-1][0], b = p[i+1][0]-p[i][0];
      t[i] = 3*(a+b) / ((2*b+a)/d[i-1] + (b+2*a)/d[i]);
    }
    var s = "M" + f(p[0][0]) + "," + f(p[0][1]);
    for(i=0;i<n-1;i++){
      var h = (p[i+1][0]-p[i][0]) / 3;
      s += "C" + f(p[i][0]+h) + "," + f(p[i][1]+t[i]*h) + " " + f(p[i+1][0]-h) + "," + f(p[i+1][1]-t[i+1]*h) + " " + f(p[i+1][0]) + "," + f(p[i+1][1]);
    }
    return s;
  }
  function f(x){ return Math.round(x*10)/10; }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
  function num(v){ return (Math.round(v*10)/10).toLocaleString("es-EC", { maximumFractionDigits:1 }); }
  function fecha(t){ var d = new Date(t); return d.getDate() + " " + MES[d.getMonth()]; }

  function escala(lo, hi){
    var r = (hi-lo) || 1, base = Math.pow(10, Math.floor(Math.log(r/3)/Math.LN10)), q = r/3/base;
    var paso = (q <= 1.2 ? 1 : q <= 2.5 ? 2 : q <= 6 ? 5 : 10) * base, v = [], x;
    for(x = Math.ceil(lo/paso - 1e-9)*paso; x <= hi + 1e-9; x += paso) v.push(Math.round(x*100)/100);
    return v;
  }

  /* o = { pts:[{t,v}], fantasma:[{t,v}], banda:[{t,a,b}], ref:{v,texto}, hitos:[{t,texto,abajo,color}],
           puntos:bool, ticksX:[{t,texto}], ticksY:[{v,texto}], min, max, alto, unidad,
           lectura:function(punto){ return [grande, chico]; }, aria, claro, animar } */
  function linea(caja, o){
    if(!caja) return;
    if(caja._obs) caja._obs.disconnect();
    dibujar(caja, o, o.animar);
    if(window.ResizeObserver){
      var ancho = caja.clientWidth;
      caja._obs = new ResizeObserver(function(){ if(caja.clientWidth && caja.clientWidth !== ancho){ ancho = caja.clientWidth; dibujar(caja, o, false); } });
      caja._obs.observe(caja);
    }
  }

  function dibujar(caja, o, animar){
    var C = o.claro ? CLARO : OSCURO, W = caja.clientWidth || 320, H = o.alto || 210, P = o.pts;
    var todos = P.concat(o.fantasma||[]).map(function(p){ return p.v; });
    (o.banda||[]).forEach(function(b){ todos.push(b.a, b.b); });
    if(o.ref) todos.push(o.ref.v);
    var lo = Math.min.apply(0,todos), hi = Math.max.apply(0,todos), aire = Math.max((hi-lo)*.12, .3);
    lo = o.min != null ? o.min : lo-aire; hi = o.max != null ? o.max : hi+aire;
    var ty = o.ticksY || escala(lo,hi).map(function(v){ return { v:v, texto:num(v) }; });
    var L = 12 + Math.max.apply(0, ty.map(function(x){ return x.texto.length; }))*6.6, R = 14, T = 14, B = 28;
    var t0 = P[0].t, t1 = P[P.length-1].t;
    if(t1 === t0) t1 = t0 + 1;
    function X(t){ return L + (t-t0)/(t1-t0)*(W-L-R); }
    function Y(v){ return T + (hi-v)/(hi-lo)*(H-T-B); }
    function xy(a){ return a.map(function(p){ return [X(p.t), Y(p.v)]; }); }
    function texto(x,y,s,anc,col,extra){ return "<text x='" + f(x) + "' y='" + f(y) + "' text-anchor='" + anc + "' fill='" + col + "' font-size='12' " + (extra||"") + ">" + esc(s) + "</text>"; }

    var camino = curva(xy(P)), id = "g" + Math.random().toString(36).slice(2,8), s = "";
    s += "<defs><linearGradient id='" + id + "' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='" + C.area + "' stop-opacity='.26'/><stop offset='1' stop-color='" + C.area + "' stop-opacity='0'/></linearGradient></defs>";
    ty.forEach(function(k){ s += "<line x1='" + f(L) + "' x2='" + (W-R) + "' y1='" + f(Y(k.v)) + "' y2='" + f(Y(k.v)) + "' stroke='" + C.rejilla + "'/>" + texto(L-8, Y(k.v)+4, k.texto, "end", C.texto); });
    var tx = o.ticksX || [0,1/3,2/3,1].map(function(q){ var t = t0+(t1-t0)*q; return { t:t, texto:fecha(t) }; });
    tx.forEach(function(k,i){ s += texto(X(k.t), H-8, k.texto, k.texto.length <= 4 ? "middle" : i === 0 ? "start" : i === tx.length-1 ? "end" : "middle", C.texto); });

    s += "<path d='" + camino + "L" + f(X(P[P.length-1].t)) + "," + (H-B) + "L" + f(X(P[0].t)) + "," + (H-B) + "Z' fill='url(#" + id + ")'/>";
    if(o.banda && o.banda.length){
      var arriba = curva(o.banda.map(function(b){ return [X(b.t), Y(b.a)]; }));
      // El borde de vuelta es la misma curva al revés, para que la banda no se tuerza
      var abajo = curva(o.banda.map(function(b){ return [-X(b.t), Y(b.b)]; }).reverse()).replace(/^M/,"L").replace(/(-?[\d.]+),(-?[\d.]+)/g, function(_,x,y){ return f(-x) + "," + y; });
      s += "<path d='" + arriba + abajo + "Z' fill='" + C.area + "' opacity='.15'/>";
    }
    if(o.ref) s += "<line x1='" + f(L) + "' x2='" + (W-R) + "' y1='" + f(Y(o.ref.v)) + "' y2='" + f(Y(o.ref.v)) + "' stroke='" + C.ref + "' stroke-width='1.5' stroke-dasharray='5 5'/>" + texto(L+4, Y(o.ref.v)-7, o.ref.texto, "start", C.fuerte, "font-weight='600'");
    if(o.fantasma) s += "<path d='" + curva(xy(o.fantasma)) + "' fill='none' stroke='" + C.ref + "' stroke-width='2' stroke-dasharray='2 6' stroke-linecap='round'/>";
    s += "<path class='gr-trazo' pathLength='1' d='" + camino + "' fill='none' stroke='" + C.trazo + "' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/>";
    if(o.puntos && P.length <= 14) P.slice(0,-1).forEach(function(p){ s += "<circle cx='" + f(X(p.t)) + "' cy='" + f(Y(p.v)) + "' r='3' fill='" + C.trazo + "'/>"; });
    function marca(p, col){ return "<circle cx='" + f(X(p.t)) + "' cy='" + f(Y(p.v)) + "' r='5.5' fill='" + col + "' stroke='" + C.fondo + "' stroke-width='2.5'/>"; }
    s += marca(P[P.length-1], C.trazo);
    (o.hitos||[]).forEach(function(k){
      var p = cerca(k.t), x = X(p.t), izq = x > W-R-70;
      s += marca(p, k.color || C.fuerte) + texto(izq ? x-2 : x+9, Y(p.v) + (k.abajo ? 20 : -9), k.texto, izq ? "end" : "start", C.fuerte, "font-weight='600'");
    });
    s += "<g class='gr-guia' style='display:none'><line y1='" + T + "' y2='" + (H-B) + "' stroke='" + C.ref + "'/><circle r='6' fill='" + C.trazo + "' stroke='" + C.fondo + "' stroke-width='2.5'/></g>";

    caja.innerHTML = "<div class='gr' tabindex='0' role='img' aria-label='" + esc(o.aria||"Gráfica") + "' style='position:relative;touch-action:pan-y;-webkit-user-select:none;user-select:none;cursor:crosshair;outline-offset:4px;border-radius:8px'>" +
      "<svg width='" + W + "' height='" + H + "' viewBox='0 0 " + W + " " + H + "' style='display:block;overflow:visible;font-family:inherit;font-variant-numeric:tabular-nums' aria-hidden='true'>" + s + "</svg>" +
      "<div class='gr-globo' aria-live='polite' style='display:none;position:absolute;top:0;left:0;pointer-events:none;background:" + C.globo + ";color:#fff;border-radius:10px;padding:7px 11px;font-size:12px;line-height:1.35;white-space:nowrap;z-index:2'></div></div>";

    var g = caja.firstChild, guia = g.querySelector(".gr-guia"), globo = g.querySelector(".gr-globo"), sel = P.length-1;
    if(animar && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      var tr = g.querySelector(".gr-trazo");
      if(tr.animate) tr.animate([{ strokeDasharray:"1 1", strokeDashoffset:1 }, { strokeDasharray:"1 1", strokeDashoffset:0 }], { duration:900, easing:"cubic-bezier(.16,1,.3,1)" });
    }
    function cerca(t){ return P.reduce(function(a,p){ return Math.abs(p.t-t) < Math.abs(a.t-t) ? p : a; }); }
    function leer(p){
      var x = X(p.t), y = Y(p.v), tx2 = o.lectura ? o.lectura(p) : [num(p.v) + (o.unidad ? " " + o.unidad : ""), fecha(p.t)];
      sel = P.indexOf(p);
      guia.style.display = ""; guia.firstChild.setAttribute("x1",x); guia.firstChild.setAttribute("x2",x);
      guia.lastChild.setAttribute("cx",x); guia.lastChild.setAttribute("cy",y);
      globo.innerHTML = "<b style='font-size:15px'>" + esc(tx2[0]) + "</b><br><span style='color:#C7C7CC'>" + esc(tx2[1]) + "</span>";
      globo.style.display = "block";
      var gx = Math.max(0, Math.min(W-globo.offsetWidth, x-globo.offsetWidth/2)), gy = y-globo.offsetHeight-14;
      globo.style.transform = "translate(" + f(gx) + "px," + f(gy < -8 ? y+16 : gy) + "px)";
    }
    function soltar(){ guia.style.display = globo.style.display = "none"; }
    function mover(e){ var r = g.getBoundingClientRect(); leer(cerca(t0 + (e.clientX-r.left-L)/(W-L-R)*(t1-t0))); }
    g.addEventListener("pointerdown", mover);
    g.addEventListener("pointermove", mover);
    g.addEventListener("pointerleave", soltar);
    g.addEventListener("pointercancel", soltar);
    g.addEventListener("blur", soltar);
    g.addEventListener("keydown", function(e){
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if(d){ e.preventDefault(); leer(P[Math.max(0, Math.min(P.length-1, sel+d))]); }
    });
  }

  // Lista de pesos [{fecha:"AAAA-MM-DD", kg}] → gráfica de peso con fechas reales
  function peso(caja, pesos, o){
    o = o || {};
    var aU = o.convertir || function(k){ return k; }, u = o.unidad || "kg";
    var P = pesos.map(function(p){ return { t:new Date(p.fecha + "T12:00").getTime(), v:aU(parseFloat(p.kg)) }; })
      .filter(function(p){ return isFinite(p.t) && isFinite(p.v); }).sort(function(a,b){ return a.t-b.t; });
    if(P.length < 2){
      caja.innerHTML = "<p style='text-align:center;padding:32px 20px;color:#636366;font-size:14px;margin:0'>" + (P.length ? "Falta un registro más para dibujar la curva." : "Todavía no hay registros de peso.") + "</p>";
      return;
    }
    var dias = (P[P.length-1].t-P[0].t)/864e5, pocos = dias < 3;
    linea(caja, { pts:P, puntos:true, claro:true, alto:o.alto||210, unidad:u, animar:o.animar,
      ticksX: pocos ? [P[0],P[P.length-1]].map(function(p){ return { t:p.t, texto:fecha(p.t) }; }) : null,
      aria:"Peso: de " + num(P[0].v) + " a " + num(P[P.length-1].v) + " " + u + " entre el " + fecha(P[0].t) + " y el " + fecha(P[P.length-1].t) });
  }
  window.FITAPP_GRAFICA = { linea:linea, peso:peso, curva:curva, fecha:fecha, num:num };
})();
