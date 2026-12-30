// asesor.js — "Mi asesor" (qué hacer hoy, con los números de cada persona) y "Mi cambio" (figura de hoy y de la meta).
// Todo sale de reglas conocidas; no hay IA aquí. Con una condición médica marcada no se enseñan números de peso.
(function(){
  "use strict";
  function num(x, d){ return (+x).toFixed(d||0).replace(".", ","); }
  function miles(x){ return Math.round(x).toLocaleString("es-EC"); }
  function datos(){
    var id = window.ALUMNO_ID, a = window.db.getAlumnoPorId(id), i = window.db.getDato(id, "intake") || {}, p = window.db.getPlanPorId(a.plan_alimentacion_id), ps = window.db.getPesos(id), regs = window.db.getRegistros(id), ru = window.db.getRutinaPorId(a.rutina_id);
    var o = { id:id, a:a, i:i, plan:p, regs:regs, peso:ps.length ? +ps[ps.length-1].kg : +a.peso_actual || 0, alt:+a.altura || +a.altura_cm || +i.altura_cm || 0, edad:+a.edad || +i.edad || 0, medico:window.FITAPP_GEN.salud(i).length > 0 };
    o.obj = /grasa/i.test(a.objetivo || i.objetivos || "") ? "bajar" : /m[uú]sc/i.test(a.objetivo || i.objetivos || "") ? "subir" : "igual";
    o.dias = ru ? ru.dias.filter(function(d){ return d.tipo !== "descanso"; }).length : 0;
    o.meta = +i.peso_objetivo_kg || 0;
    // Pasos: se parte de lo que ya camina y se sube de a poco
    var l = [], hoy = 0; for(var k=0;k<8;k++){ var d = new Date(); d.setDate(d.getDate()-k); var x = +(window.db.getProgresoDiario(id, window.db.fechaDe(d))||{}).pasos || 0; if(!k) hoy = x; else if(x) l.push(x); }
    o.pasosHoy = hoy; o.prom = l.length >= 3 ? l.reduce(function(t,x){ return t+x; }, 0)/l.length : 0;
    var tope = o.edad >= 60 ? 7000 : o.obj === "bajar" ? 10000 : 8000;
    o.pasos = o.prom ? Math.min(tope, Math.max(4000, Math.round((o.prom + 1000)/500)*500)) : Math.min(tope, 7000);
    if(o.pasos !== +window.db.getDato(id, "meta_pasos")) window.db.setDato(id, "meta_pasos", o.pasos); // misma meta en toda la app
    var ref = o.alt ? Math.min(o.peso, 25*Math.pow(o.alt/100,2)) : o.peso;
    o.prot = p && p.macros ? +p.macros.proteina : Math.round(ref*1.6/5)*5;
    return o;
  }
  // Una sola cosa: la que más pesa hoy
  function prioridad(o){
    var u = o.regs.length ? Math.floor((Date.now() - new Date(o.regs[o.regs.length-1].fecha + "T12:00"))/864e5) : null, r = window.db.getRutinaPorId(o.a.rutina_id), toca = r && window.db.diaDeRutina(r, window.db.fechaHoy()), hizo = o.regs.some(function(x){ return x.fecha === window.db.fechaHoy(); });
    if(toca && toca.tipo !== "descanso" && !hizo) return u !== null && u > 4 ? ["Vuelve con poco", "Haz solo los 2 primeros ejercicios. Retomar vale más que hacerlo completo.", "agenda", "Ir al entreno"] : ["Haz tu entreno", toca.nombre + ". Es lo que más cuenta hoy.", "agenda", "Ir al entreno"];
    if(o.pasosHoy < o.pasos) return ["Camina un poco más", o.pasosHoy ? "Te faltan " + miles(o.pasos - o.pasosHoy) + " pasos. Son unos " + Math.max(5, Math.round((o.pasos-o.pasosHoy)/110/5)*5) + " minutos." : "Tu meta son " + miles(o.pasos) + " pasos.", "cardio", "Ver mis pasos"];
    return ["Hoy ya cumpliste", "Duerme bien: el músculo se arma mientras descansas.", "evolucion", "Ver mi progreso"];
  }
  function fila(t, s, v){ return "<div class='gl-f sin'><span class='gl-x'>" + t + "<small>" + s + "</small></span><span class='gl-v' style='color:var(--text);font-weight:600'>" + v + "</span></div>"; }
  function abrir(){
    var o = datos(), p = prioridad(o), comidas = o.plan ? o.plan.comidas.filter(function(c){ return c.nombre !== "Snack"; }).length || 3 : 3, l = [];
    if(!o.medico && o.prot) l.push(fila("Proteína", "Unos " + Math.round(o.prot/comidas) + " g en cada comida fuerte", o.prot + " g"));
    l.push(fila("Entrenos de fuerza", o.obj === "bajar" ? "Le dicen a tu cuerpo que guarde el músculo" : "Sube el peso cuando completes todo", (o.dias||2) + " por semana"));
    if(!o.medico && o.peso && o.obj !== "igual") l.push(o.obj === "bajar" ? fila("Bajar despacio", "Como máximo. Más rápido se pierde músculo", num(o.peso*.0075,1) + " kg / sem") : fila("Subir despacio", "Como máximo. Más rápido suele ser grasa", num(o.peso*.0025,1) + " kg / sem"));
    l.push(fila("Dormir", "Ahí se recupera el músculo", o.edad >= 65 ? "7 a 8 h" : "7 a 9 h"));
    var h = window.IOS.hoja("<h1>" + p[0] + "</h1><p class='sub'>" + p[1] + "</p><div style='padding:0 16px 26px'><button class='bt' id='as-ir'>" + p[3] + "</button></div>" +
      "<section class='gl'><div class='gl-t'>" + (o.obj === "bajar" ? "Para bajar grasa sin perder músculo" : o.obj === "subir" ? "Para ganar músculo" : "Para mantenerte fuerte") + "</div><div class='gl-c'>" + l.join("") + "</div></section>" +
      "<section class='gl'><div class='gl-t'>Tus pasos</div><div class='gl-c'>" + fila("Meta de cada día", o.prom ? "Caminas " + miles(o.prom) + " en promedio. Subimos de a poco." : "La ajustamos cuando tengamos 3 días tuyos.", miles(o.pasos)) + "</div></section>" +
      "<p class='gl-n' style='padding:0 22px'>Sale de tu edad, peso, altura, meta y lo que ya hiciste. No reemplaza a un médico.</p>",
      { titulo:"Mi asesor", alta:true, pie:"<button class='bt o'>Hacerle una pregunta</button>" });
    h.cuerpo.querySelector("#as-ir").onclick = function(){ h.cerrar(); window.irAPagina(p[2]); };
    h.pie.firstChild.onclick = function(){ h.cerrar(); window.Ayuda.abrir(); };
  }

  // ── MI CAMBIO ── el mismo personaje de los ejercicios, según peso y altura; no es una foto de la persona
  function cuerpo(imc, mujer, gana){
    var n = Math.round(Math.max(17, Math.min(gana ? 32 : 38, imc)));
    return "../assets/cuerpo/" + (mujer ? "m" : "h") + "-" + (gana ? "f" : "") + n + ".webp";
  }
  // Figura de hoy y de la meta, para la tarjeta de Progreso
  function figuras(){
    var o = datos(); if(o.medico || !o.peso || !o.alt || (o.edad && o.edad < 18)) return null;
    var m2 = Math.pow(o.alt/100,2), x = Math.max(18.5*m2, o.meta || (o.obj === "bajar" ? o.peso*.93 : o.obj === "subir" ? o.peso*1.04 : o.peso)), mujer = /mujer|fem/i.test(o.a.genero || o.i.genero || "");
    return [cuerpo(o.peso/m2, mujer), cuerpo(x/m2, mujer, x - o.peso > -.3 && o.peso/m2 < 26)];
  }
  function cambio(){
    var o = datos();
    if(o.medico || !o.peso || !o.alt || (o.edad && o.edad < 18)){ window.IOS.hoja("<h1>Tu cambio, sin números</h1><p class='sub'>" + (o.medico ? "Por lo que marcaste en tu salud, aquí no hablamos de peso. Fíjate en cómo duermes, tu energía y tu fuerza." : "Falta tu peso o tu altura. Complétalos en Perfil, Mis datos y altura.") + "</p>", { titulo:"Mi cambio" }); return; }
    var m2 = Math.pow(o.alt/100,2), sano = [Math.ceil(18.5*m2), Math.floor(25*m2)], min = Math.max(sano[0], Math.floor(o.peso*.75)), max = Math.ceil(o.peso*1.2), v = Math.min(max, Math.max(min, o.meta || (o.obj === "bajar" ? o.peso*.93 : o.obj === "subir" ? o.peso*1.04 : o.peso))), mujer = /mujer|fem/i.test(o.a.genero || o.i.genero || "");
    if(min >= max) max = min + 1;
    var h = window.IOS.hoja("<div class='cb' style='margin-top:6px'><div class='cb-f'><figure><img alt='' width='612' height='640' src='" + cuerpo(o.peso/m2, mujer) + "'><b>Hoy</b><small>" + num(o.peso,1) + " kg</small></figure><figure id='cb-m'><img alt='' width='612' height='640'><b>Tu meta</b><small></small></figure></div><input type='range' aria-label='Peso meta' min='" + min + "' max='" + max + "' step='0.5' value='" + v + "'><p id='cb-t' class='gl-n' style='padding:0;text-align:center;font-size:16px' aria-live='polite'></p></div>" +
      "<section class='gl'><div class='gl-t'>Para ti, con " + (o.edad ? o.edad + " años y " : "") + num(o.alt/100,2) + " m</div><div class='gl-c'>" + fila("Peso saludable", "Para tu altura", sano[0] + " a " + sano[1] + " kg") + (o.plan ? fila("Calorías", "Para tu meta actual", miles(o.plan.calorias_objetivo)) : "") + fila("Proteína", "Cuida tu músculo", o.prot + " g") + fila("Pasos", "Cada día", miles(o.pasos)) + (o.edad ? fila("Pulso máximo", "No entrenes ahí mucho rato", Math.round(208-.7*o.edad)) : "") + "</div><div class='gl-n'>La figura es aproximada, no una foto tuya. Cada cuerpo guarda la grasa y el músculo a su manera.</div></section>",
      { titulo:"Mi cambio", alta:true, pie:"<button class='bt'>Guardar mi foto de hoy</button>" });
    var r = h.cuerpo.querySelector("input"), f = h.cuerpo.querySelector("#cb-m"), t = h.cuerpo.querySelector("#cb-t");
    function mover(){ var x = +r.value, d = x - o.peso, sem = Math.max(1, Math.ceil(Math.abs(d)/(o.peso*(d < 0 ? .005 : .0018))));
      var u = cuerpo(x/m2, mujer, d > -.3 && o.peso/m2 < 26), im = f.firstChild; if(im.getAttribute("src") !== u) im.src = u;
      f.lastChild.textContent = num(x,1) + " kg";
      t.textContent = Math.abs(d) < .3 ? "Mismo peso, más fuerza." : "A buen ritmo, unas " + sem + " semanas."; }
    r.oninput = mover; mover();
    // Deja listos los demás pesos para que la barra no parpadee
    for(var k = Math.floor(min/m2); k <= Math.ceil(max/m2); k++) new Image().src = cuerpo(k, mujer, k >= o.peso/m2 && o.peso/m2 < 26);
    h.pie.firstChild.onclick = function(){ h.cerrar(); window.irAPagina("fotos"); };
  }
  window.Asesor = { abrir:abrir, datos:datos, prioridad:prioridad };
  window.Cambio = { abrir:cambio, figuras:figuras };
})();
