// diagnostico.js — preguntas → análisis → plan listo → adentro de la app, sin entrenador de por medio.
// Solo se pregunta lo que cambia el plan. Todo número que se enseña sale de una fórmula conocida.
// Con ?cambiar=1 sirve también para rehacer el plan de alguien que ya usa la app.
(function(){
  "use strict";
  var GEN = window.FITAPP_GEN, CAMBIAR = /[?&]cambiar=1/.test(location.search);
  var m = document.getElementById("m");
  var R = {}, hist = [], reloj = null;
  try { R = JSON.parse(sessionStorage.getItem("fitapp_diag")) || {}; } catch(e){}
  function guardar(){ try { sessionStorage.setItem("fitapp_diag", JSON.stringify(R)); } catch(e){} }

  // ── CÁLCULOS (sin pantalla, para poder probarlos) ────────
  function calcular(r){
    var o = {}, w = +r.peso_kg, h = +r.altura_cm, e = +r.edad;
    o.medico = GEN.salud(r).length > 0;
    o.menor = e < 18;
    o.dias = parseInt(r.dias_disponibles,10) || 3;
    o.min = parseInt(r.duracion_sesion,10) || 45;
    o.sesiones = o.dias * 8;
    o.horasMes = Math.round(o.dias * o.min * 52 / 12 / 60);
    o.pctMes = Math.max(1, Math.round(o.horasMes / (16*30) * 100));
    o.critica = { "En la primera semana":1, "Entre 2 y 4 semanas":3, "Al segundo mes":6, "Después de 3 meses":8 }[r.cuando_deja] || 3;
    o.pesoMin = Math.ceil(18.5 * Math.pow(h/100,2));       // IMC 18,5
    var bajar = r.objetivos === "Perder grasa", subir = r.objetivos === "Ganar músculo";
    o.numeros = !o.medico && !o.menor;
    if(o.numeros){
      // Mifflin-St Jeor; sin sexo indicado se usa el punto medio
      var k = r.genero === "Hombre" ? 5 : r.genero === "Mujer" ? -161 : -78;
      var basal = 10*w + 6.25*h - 5*e + k;
      var act = { "Casi todo sentado":1.2, "Mitad y mitad":1.3, "De pie o caminando":1.4, "Trabajo físico pesado":1.55 }[r.ocupacion] || 1.3;
      var gasto = basal * act + o.dias * o.min * 5 / 7;      // ~5 kcal por minuto de fuerza
      var igual = r.peso_objetivo_kg && +r.peso_objetivo_kg === w;   // quiere mantenerse
      var puedeBajar = bajar && w > o.pesoMin + 2 && !igual;
      if(igual) subir = false;
      var piso = r.genero === "Hombre" ? 1500 : 1200;
      var meta = puedeBajar ? Math.min(gasto, Math.max(basal, piso, gasto*0.85)) : subir ? gasto*1.07 : gasto;
      o.gasto = Math.round(gasto); o.kcal = Math.round(Math.max(meta, piso)/10)*10;
      var ref = Math.min(w, 25*Math.pow(h/100,2));
      o.prot = Math.round(ref*1.6/5)*5;
      if(puedeBajar || subir){
        o.signo = puedeBajar ? -1 : 1;
        o.meta = +r.peso_objetivo_kg || w;
        if(puedeBajar) o.meta = Math.max(o.meta, o.pesoMin);
        o.ritmo = puedeBajar ? [0.0025,0.005,0.0075] : [0.0008,0.0015,0.0025];
        if((o.meta - w) * o.signo <= 0) o.meta = null;
      }
    }
    return o;
  }
  // Peso día a día si se cumple una fracción c del plan. No es una recta: al bajar,
  // los primeros días se va también agua, y cerca de la meta el cuerpo se frena.
  function trayecto(r, o, c, i, semanas){
    var w = +r.peso_kg, x = w, total = o.meta ? Math.abs(o.meta-w) : 0, out = [w], d;
    var agua = o.signo < 0 ? w * [0.004,0.008,0.012][i] * c : 0;
    if(total) agua = Math.min(agua, total*0.25);
    for(d=1; d<=semanas*7; d++){
      var falta = total ? Math.max(0, (o.meta-x)*o.signo) : 1;
      var freno = total ? 0.35 + 0.65*Math.min(1, falta/(total*0.5)) : 1;
      x += o.signo * (x*o.ritmo[i]*c*freno/7 + agua*(Math.exp(-(d-1)/5) - Math.exp(-d/5)));
      if(total && (o.meta-x)*o.signo < 0) x = o.meta;
      out.push(x);
    }
    return out;
  }
  function pesoEn(r, o, s, c, i){ return trayecto(r,o,c,i,s)[s*7]; }
  // Semanas hasta la meta; Infinity si pasa de dos años
  function semanasA(r, o, c, i){
    var d = trayecto(r,o,c,i,104).findIndex(function(x){ return (o.meta-x)*o.signo <= 0.05; });
    return d < 0 ? Infinity : Math.max(1, Math.ceil(d/7));
  }
  // Qué tan automático se siente un hábito el día d (Lally y col., 2010: mediana de 66 días)
  function habito(d, c){ return 1 - Math.exp(-3*d*(c||1)/66); }
  window.FITAPP_DIAG = { calcular:calcular, pesoEn:pesoEn, semanasA:semanasA, trayecto:trayecto, habito:habito };

  // ── PANTALLAS ────────────────────────────────────────────
  var NINGUNA = "Ninguna", TODO = "Como de todo";
  function sano(){ return !GEN.salud(R).length; }
  var P = [
    { c:"objetivos", t:"¿Qué quieres lograr?", o:["Perder grasa","Ganar músculo","Mejorar fuerza","Más energía y salud"] },
    { c:"experiencia_gym", t:"¿Cuánto llevas entrenando?", o:["Estoy empezando","Menos de 1 año","Más de 1 año"] },
    { c:"lugar_entreno", t:"¿Dónde vas a entrenar?", o:["Gimnasio con todo el equipo","Gimnasio básico","Casa con pesas","Casa sin equipo"] },
    { c:"flexiones", t:"¿Cuántas flexiones seguidas te salen?", o:["Ninguna","1 a 5","6 a 15","Más de 15"], si:function(){ return /^Casa/.test(R.lugar_entreno||""); } },
    { c:"dias_disponibles", t:"¿Cuántos días a la semana puedes?", s:"Piensa en una semana complicada.", o:["2 días","3 días","4 días","5 días"] },
    { c:"duracion_sesion", t:"¿Cuánto tiempo por día?", o:["20 min","30 min","45 min","60 min"] },
    { c:"enfoque", t:"¿Qué quieres trabajar más?", o:["Todo parejo","Piernas y glúteos","Pecho y brazos","Espalda","Abdomen"] },
    { c:"cuando_deja", t:"Antes, ¿cuándo dejaste de entrenar?", s:"Esa semana la app te va a ayudar más.", o:["En la primera semana","Entre 2 y 4 semanas","Al segundo mes","Después de 3 meses","Nunca lo he dejado"] },
    { c:"lesiones", multi:1, t:"¿Te duele algo?", s:"Quitamos los ejercicios que cargan esa zona.", o:["Rodilla","Espalda baja","Hombro","Cuello","Muñeca / Codo","Tobillo / Pie","Cadera",NINGUNA] },
    { c:"condiciones_medicas", multi:1, t:"¿Algo de tu salud que debamos cuidar?", o:["Dolor de pecho o mareos al esforzarme","Problema del corazón","Presión alta","Diabetes","Asma","Embarazo o posparto","Trastorno alimentario","Tomo medicación","Otra",NINGUNA] },
    { ver:permiso, si:function(){ return !sano(); } },
    { c:"genero", t:"¿Cómo te identificas?", s:"Cambia el cálculo de tus calorías.", o:["Hombre","Mujer","Prefiero no decir"], si:sano },
    { ver:medidas },
    { ver:pesoMeta, si:function(){ return sano() && /grasa|músculo/.test(R.objetivos||""); } },
    { c:"ocupacion", t:"¿Cómo es tu día, sin contar el ejercicio?", o:["Casi todo sentado","Mitad y mitad","De pie o caminando","Trabajo físico pesado"], si:sano },
    { g:"comida", c:"estilo", t:"Ahora tu comida. ¿Cómo comes?", o:["Como de todo","Sin carnes rojas","Pescado sí, carnes no","Vegetariano","Vegano"], si:sano },
    { c:"alergias", multi:1, t:"¿Qué no puedes comer?", s:"Lo sacamos de tu menú.", o:["Lácteos","Gluten","Huevo","Mariscos y pescado","Carne y pollo","Maní y frutos secos","Soya",TODO], si:sano },
    { g:"comida", c:"proteinas", multi:1, t:"¿Qué te gusta más?", s:"Tu menú sale con esto. Marca varios.", o:["Pollo","Carne de res","Pescado","Atún","Camarón","Huevo","Queso y yogur","Lenteja y fréjol","Tofu"], solo:1, si:sano },
    { g:"comida", c:"acompanan", multi:1, t:"¿Con qué lo acompañas?", s:"Marca varios.", o:["Arroz","Papa","Verde","Yuca","Camote","Quinua","Choclo","Pan","Avena"], solo:1, si:sano },
    { ver:gustosP, si:sano },
    { g:"comida", c:"comidas", t:"¿Cuántas veces comes al día?", o:["3 comidas","4 comidas","5 comidas"], si:sano },
    { g:"comida", c:"cocina", t:"¿Cuánto tiempo tienes para cocinar?", o:["10 minutos","30 minutos","Lo que haga falta"], si:sano },
    { ver:analizar, pasa:1 },
    { ver:resultado }
  ];

  function visible(i){ return !P[i].si || P[i].si(); }
  function ir(i){
    clearInterval(reloj); reloj = null;
    while(i < P.length && !visible(i)) i++;
    hist.push(i); pintar();
  }
  function sigue(){ ir(hist[hist.length-1] + 1); }
  document.getElementById("atras").onclick = function(){
    clearInterval(reloj); reloj = null; hist.pop();
    if(hist.length && P[hist[hist.length-1]].pasa) hist.pop();
    if(!hist.length){ location.href = CAMBIAR ? "alumno/index.html" : "index.html"; return; }
    pintar();
  };
  function pon(html){
    m.innerHTML = html; m.classList.remove("entra"); void m.offsetWidth; m.classList.add("entra"); window.scrollTo(0,0);
  }
  function el(id){ return document.getElementById(id); }
  // Con sus palabras: qué le gusta y qué no. Se puede saltar
  function gustosP(){
    var C = R.comida = R.comida || {}, G = window.Gustos, t;
    pon("<h1>¿Algo que no te guste, o que te encante?</h1><p class='sub'>Escríbelo como hablas. Tu menú sale así desde el primer día.</p><textarea id='gu' rows='4' maxlength='600' aria-label='Tus gustos' placeholder='No me gusta el tomate. Me encanta el encebollado.'></textarea><div id='gu-r' role='status'></div><div class='pie'><button class='btn' id='ok'></button></div>");
    t = el("gu"); t.value = (C.gustos || {}).texto || "";
    function mira(){ el("gu-r").innerHTML = G.fichas(G.leer(t.value)); el("ok").textContent = t.value.trim() ? "Continuar" : "Me da igual"; }
    t.oninput = mira; mira();
    el("ok").onclick = function(){ var x = t.value.trim(); if(x) C.gustos = Object.assign(G.leer(x), { texto:x }); else delete C.gustos; sigue(); };
  }
  function pintar(){
    var i = hist[hist.length-1], p = P[i], pct = Math.round((i+1)/P.length*100);
    el("fill").style.width = pct + "%"; el("barra").setAttribute("aria-valuenow", pct);
    guardar();
    if(p.ver) return p.ver();
    var B = p.g ? (R[p.g] = R[p.g] || {}) : R, ops = p.solo ? p.o.filter(GEN.vale(R.comida || {}, R.alergias)) : p.o;
    if(p.solo && B[p.c]) B[p.c] = B[p.c].filter(function(x){ return ops.indexOf(x) >= 0; });
    pon("<h1>" + p.t + "</h1>" + (p.s ? "<p class='sub'>" + p.s + "</p>" : "<div style='height:14px'></div>") +
      ops.map(function(x,k){ return "<button class='op' data-k='" + k + "' aria-pressed='false'>" + x + "</button>"; }).join("") +
      (p.multi ? "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>" : "<div style='height:30px'></div>"));
    var bs = [].slice.call(m.querySelectorAll(".op"));
    function marcar(){
      bs.forEach(function(b,k){ var on = p.multi ? (B[p.c]||[]).indexOf(ops[k]) >= 0 : B[p.c] === ops[k]; b.classList.toggle("si",on); b.setAttribute("aria-pressed",on); });
      if(p.multi) el("ok").disabled = !(B[p.c]||[]).length;
    }
    var listo = false;
    bs.forEach(function(b,k){ b.onclick = function(){
      var v = ops[k];
      if(!p.multi){ if(listo) return; listo = true; B[p.c] = v; marcar(); setTimeout(sigue, 180); return; }
      var a = B[p.c] || [];
      if(a.indexOf(v) >= 0) a = a.filter(function(x){ return x !== v; });
      else a = v === NINGUNA || v === TODO ? [v] : a.filter(function(x){ return x !== NINGUNA && x !== TODO; }).concat(v);
      B[p.c] = a; marcar();
    }; });
    marcar();
    if(p.multi) el("ok").onclick = sigue;
  }

  var DIA = 864e5, G = window.FITAPP_GRAFICA;
  function graficaHabito(caja, critica, c, animar){
    var pts = [], base = [], s;
    for(s=0;s<=10;s+=0.5){ pts.push({ t:s, v:habito(s*7,c)*100 }); base.push({ t:s, v:habito(s*7,1)*100 }); }
    G.linea(caja, { pts:pts, fantasma:c < 1 ? base : null, min:0, max:104, alto:220, claro:true, animar:animar,
      ticksY:[{v:0,texto:"Cuesta"},{v:50,texto:"Mitad"},{v:100,texto:"Sale solo"}],
      ticksX:[0,2,4,6,8,10].map(function(n){ return { t:n, texto:n ? "S" + n : "Hoy" }; }),
      hitos:[{ t:critica, texto:"Tu semana " + critica, abajo:true, color:"#FF9500" }],
      lectura:function(p){ return [Math.round(p.v) + " % automático", p.t ? "Semana " + G.num(p.t) : "Hoy"]; },
      aria:"Curva del hábito: en la semana " + critica + " vas por el " + Math.round(habito(critica*7,c)*100) + " %, en la semana 8 por el " + Math.round(habito(56,c)*100) + " %" });
  }
  function alto(titulo, texto){
    pon("<div style='margin:auto 0'><h1>" + titulo + "</h1><p>" + texto + "</p></div><div class='pie'><button class='btn' id='ok'>Entendido</button></div>");
    el("ok").onclick = function(){ location.href = CAMBIAR ? "alumno/index.html" : "index.html"; };
  }
  function permiso(){
    if(GEN.alto(R)) return alto("Primero, tu médico", "Con dolor de pecho, mareos o un problema del corazón no te armamos una rutina automática. Pide una revisión antes de hacer esfuerzo.");
    pon("<h1>¿Tu médico te dio permiso para entrenar?</h1><p class='sub'>Con lo que marcaste, te haremos una rutina suave, sin calorías ni metas de peso.</p>" +
      "<button class='op' id='si'>Sí, ya tengo permiso</button><button class='op' id='no'>Todavía no</button>");
    el("si").onclick = function(){ R.permiso_medico = "Sí"; sigue(); };
    el("no").onclick = function(){ alto("Pregúntale primero", "Cuando tengas su visto bueno, vuelve y armamos tu plan en 2 minutos."); };
  }
  function barra(id, nom, min, max, paso, v, u){
    return "<div class='dato'><label for='" + id + "'><span>" + nom + "</span><span><output id='o-" + id + "'>" + v + "</output> " + u + "</span></label><input type='range' id='" + id + "' min='" + min + "' max='" + max + "' step='" + paso + "' value='" + v + "'></div>";
  }
  function enlazar(id, clave, fn){
    var i = el(id); function f(){ R[clave] = +i.value; el("o-"+id).textContent = String(i.value).replace(".",","); if(fn) fn(); }
    i.oninput = f; f();
  }
  function medidas(){
    var antes = [R.peso_kg, R.altura_cm];
    pon("<h1>Tu punto de partida</h1><p class='sub'>Mueve cada barra.</p>" +
      barra("edad","Edad",14,80,1,R.edad||25,"años") + barra("alt","Altura",140,210,1,R.altura_cm||168,"cm") + barra("peso","Peso",40,180,0.5,R.peso_kg||70,"kg") +
      "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    enlazar("edad","edad"); enlazar("alt","altura_cm"); enlazar("peso","peso_kg");
    el("ok").onclick = function(){ if(R.peso_kg !== antes[0] || R.altura_cm !== antes[1]) delete R.peso_objetivo_kg;
      if(R.edad < 18) return alto("Todavía no", "Por ahora FitApp es solo para mayores de 18 años."); sigue(); };
  }
  function pesoMeta(){
    var o = calcular(R), w = R.peso_kg, bajar = R.objetivos === "Perder grasa";
    if(bajar && w <= o.pesoMin + 2){
      pon("<h1>No te conviene bajar de peso</h1><p>Ya estás cerca del mínimo saludable para tu altura. Tu plan irá por fuerza.</p><div class='pie'><button class='btn' id='ok'>Entendido</button></div>");
      el("ok").onclick = sigue; return;
    }
    var min = bajar ? Math.max(o.pesoMin, Math.floor(w*0.75)) : Math.ceil(w), max = bajar ? Math.floor(w) : Math.ceil(w*1.2);
    var v = R.peso_objetivo_kg || (bajar ? Math.max(min, Math.round(w*0.93)) : Math.round(w*1.04));
    pon("<h1>¿A qué peso te gustaría llegar?</h1><p class='sub'>" + (bajar ? "La barra para en el mínimo saludable para tu altura." : "El músculo sube despacio.") + "</p>" +
      barra("meta","Peso meta",min,max,0.5,v,"kg") + "<p id='dif' style='margin-top:18px'></p><div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    enlazar("meta","peso_objetivo_kg", function(){ var d = Math.abs(w-R.peso_objetivo_kg); el("dif").innerHTML = d ? "Son <strong>" + String(d).replace(".",",") + " kg</strong> de diferencia." : "Mantener tu peso también es una meta."; });
    el("ok").onclick = sigue;
  }

  // ── ANÁLISIS ─────────────────────────────────────────────
  // Cada línea enseña un resultado real del cálculo; la pausa solo deja leerlo
  var listo = null;
  function armar(){
    var o = calcular(R);
    listo = { o:o, rutina:GEN.rutina(R, "r"), plan:GEN.plan(R, o, "p") };
    return listo;
  }
  function analizar(){
    var a = armar(), les = GEN.lesiones(R), no = (R.alergias||[]).filter(function(x){ return x !== TODO; });
    var pasos = [];
    if(a.o.kcal) pasos.push(["Tus calorías", a.o.kcal.toLocaleString("es-EC") + " al día"]);
    pasos.push([/^Casa/.test(R.lugar_entreno) ? "Ejercicios en casa" : "Ejercicios en el gym", GEN.disponibles(R).length + " encontrados"]);
    if(les.length) pasos.push(["Cuidamos: " + les.join(", ").toLowerCase(), GEN.descartados(R) + " descartados"]);
    pasos.push(["Tu semana", a.rutina.dias.length + " entrenos"]);
    if(a.plan) pasos.push([no.length ? "Menú sin " + no.join(", ").toLowerCase() : "Tu menú", a.plan.comidas.reduce(function(t,c){ return t + c.opciones.length; }, 0) + " opciones"]);
    else pasos.push(["Tu ritmo", "suave"]);
    pon("<div style='margin:auto 0' aria-live='polite'><div class='pulso' aria-hidden='true'><i></i><i></i><i></i></div><h1 style='text-align:center;margin-bottom:26px'>Armando tu plan</h1>" +
      pasos.map(function(p){ return "<div class='paso'><b class='ck'></b><span>" + p[0] + "</span><span class='r'>" + p[1] + "</span></div>"; }).join("") + "</div>");
    var f = m.querySelectorAll(".paso"), i = 0;
    f[0].classList.add("va");
    reloj = setInterval(function(){
      if(i < f.length){ f[i].classList.remove("va"); f[i].classList.add("ok"); if(f[++i]) f[i].classList.add("va"); return; }
      clearInterval(reloj); reloj = null; sigue();
    }, 850);
  }

  // ── DIAGNÓSTICO ──────────────────────────────────────────
  function kg(x){ return x.toFixed(1).replace(".",","); }
  // «hacia mediados de abril»: una estimación no merece un día exacto
  function cuando(semanas){
    var d = new Date(Date.now() + semanas*7*DIA), n = d.getDate();
    return (n <= 10 ? "principios" : n <= 20 ? "mediados" : "finales") + " de " + d.toLocaleDateString("es", { month:"long" }) + (semanas > 44 ? " de " + d.getFullYear() : "");
  }
  function grafica(caja, o, c, animar){
    // El eje se queda fijo en el plan completo: al faltar, se mueve la curva y no la regla
    var plan = o.meta ? semanasA(R,o,1,1) : 12, sem = Math.min(52, Math.max(10, plan + 1)), hoy = Date.now();
    var paso = sem > 26 ? 7 : 3, T = [0,1,2].map(function(i){ return trayecto(R,o,c,i,sem); }), P1 = trayecto(R,o,1,1,sem);
    function serie(a, fn){ return a.map(function(v,d){ return fn(v,d); }).filter(function(_,d){ return d % paso === 0 || d === a.length-1 || d === 56; }); }
    function pt(v,d){ return { t:hoy + d*DIA, v:v }; }
    G.linea(caja, { pts:serie(T[1],pt), fantasma:c < 1 ? serie(P1,pt) : null, alto:230, claro:true, animar:animar,
      banda:serie(T[0], function(v,d){ return { t:hoy + d*DIA, a:v, b:T[2][d] }; }),
      ref:o.meta ? { v:o.meta, texto:"Meta " + G.num(o.meta) + " kg" } : null,
      hitos:[{ t:hoy + 56*DIA, texto:"Semana 8", abajo:o.signo > 0 }],
      lectura:function(p){ var d = Math.round((p.t-hoy)/DIA); return [kg(p.v) + " kg", d ? G.fecha(p.t) + " · semana " + Math.ceil(d/7) : "Hoy"]; },
      aria:"Peso estimado: de " + kg(+R.peso_kg) + " a " + kg(T[1][56]) + " kilos en 8 semanas" });
  }
  function resultado(){
    var a = armar(), o = a.o, c = 1, hoy = new Date().getDay(), h = "", D = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
    h += "<h1>" + (CAMBIAR ? "Tu plan nuevo está listo" : "Tu plan está listo") + "</h1><p class='sub'>" + a.rutina.dias.length + " días, " + o.min + " minutos, " + (/^Casa/.test(R.lugar_entreno) ? "en casa" : "en el gym") + ".</p>";
    h += "<div class='panel'><h2 id='g-t'></h2><p id='g-s' style='margin-bottom:14px'></p><div id='g'></div>" +
      "<div style='border-top:1px solid #E8E9E4;margin-top:14px;padding-top:16px'><label for='dias' style='font-size:15px;color:#565A52'>¿Y si faltas? <strong id='d-t'></strong></label><input type='range' id='dias' min='1' max='" + o.dias + "' step='1' value='" + o.dias + "'></div></div>";
    h += "<div class='panel'><h2>Tu semana</h2>" + a.rutina.dias.map(function(d){
      return "<div class='fila'><span><b>" + (d.dia_semana === D[hoy] ? "Hoy" : d.dia_semana) + "</b><br><small>" + d.nombre + "</small></span><span>" + d.minutos + " min</span></div>"; }).join("") + "</div>";
    h += "<div class='panel'><h2>Por qué esta rutina es para ti</h2>" + GEN.porqueHTML(GEN.porqueRutina(R, a.rutina)) + "</div>";
    if(a.plan) h += "<div class='panel'><div class='nums' style='margin-bottom:14px'><div><b class='grande' style='font-size:34px'>" + o.kcal.toLocaleString("es-EC") + "</b><span>calorías al día</span></div><div><b class='grande' style='font-size:34px'>" + o.prot + " g</b><span>proteína al día</span></div></div>" +
      GEN.porqueHTML(GEN.porqueComida(R, a.plan, o.gasto)) + "</div><div class='panel'><h2>Tu comida de hoy</h2><p>¿No te provoca? Toca otro plato y lo cambias.</p>" +
      a.plan.comidas.map(function(x,i){ return "<div class='plato' data-i='" + i + "'></div>"; }).join("") + "</div>";
    h += "<details><summary>¿Cómo lo calculamos?</summary>" + (o.kcal ? "Calorías: fórmula Mifflin-St Jeor más tu actividad. Proteína: 1,6 g por kilo. " : "") + (o.ritmo ? "Peso: " + (o.signo<0 ? "de 0,25 % a 0,75 % menos" : "de 0,08 % a 0,25 % más") + " por semana si cumples; la zona sombreada va del ritmo lento al rápido. " : "Costumbre: estudio de Lally (2010). ") + "Es una estimación, no una promesa ni consejo médico.</details>";
    h += "<div class='panel'>" + (CAMBIAR ? "" : "<label for='nom' style='font-size:14px;color:#565A52'>¿Cómo te llamas?</label><input type='text' id='nom' autocomplete='given-name' maxlength='40' style='margin-top:8px'>" +
      "<label class='check'><input type='checkbox' id='acepto'><span>Acepto que FitApp guarde mis respuestas, también las de salud, para armar mi plan. Solo las vemos tú y el equipo de FitApp. Si preguntas algo, una IA lo lee para responderte.</span></label>") +
      "<div id='err' role='alert'></div><button class='btn' id='enviar'>" + (CAMBIAR ? "Usar este plan" : "Empezar gratis") + "</button></div>";
    pon(h + "<div style='height:40px'></div>");

    var primera = true;
    function mover(){
      var d = +el("dias").value; c = d / o.dias;
      el("d-t").textContent = "Vas " + d + " de " + o.dias + " días";
      if(o.ritmo){
        var x0 = pesoEn(R,o,8,c,0), b = pesoEn(R,o,8,c,2), n = o.meta ? semanasA(R,o,c,1) : 0;
        var x = kg(Math.min(x0,b)), y = kg(Math.max(x0,b));
        el("g-t").innerHTML = "En 8 semanas: " + (x === y ? "<span class='lima'>" + x + " kg</span>" : "entre <span class='lima'>" + x + " y " + y + "&nbsp;kg</span>");
        el("g-s").textContent = !o.meta ? "Hoy pesas " + kg(+R.peso_kg) + " kg." : n > 104 ? "Así tardarías más de dos años en llegar a " + kg(o.meta) + " kg." : "Llegarías a " + kg(o.meta) + " kg hacia " + cuando(n) + ".";
        grafica(el("g"), o, c, primera);
      } else {
        el("g-t").innerHTML = "En 8 semanas: <span class='lima'>" + d*8 + " entrenos</span>";
        el("g-s").textContent = d === o.dias ? "Y entrenar ya casi te sale solo." : "Son " + (o.dias-d)*8 + " menos que en tu plan.";
        graficaHabito(el("g"), o.critica, c, primera);
      }
      primera = false;
    }
    m.querySelectorAll(".plato").forEach(function(caja){ platos(caja, a.plan.comidas[+caja.dataset.i]); });
    el("dias").oninput = mover; mover();
    el("enviar").onclick = enviar;
  }

  // El plato de hoy y los demás a la vista. El que toca pasa a ser el de hoy
  function platos(caja, c){
    var n = c.opciones.length, hoy = Math.round(Date.parse(window.db.fechaHoy() + "T00:00Z")/864e5 + 3) % n;
    function pinta(){
      var o = c.opciones[hoy];
      caja.innerHTML = "<small>" + c.nombre + "</small><b>" + o.nombre + "</b><p>" + GEN.texto(o.alimentos) + ". " + o.calorias_total + " kcal</p>" +
        (n > 1 ? "<div class='otros' aria-label='Otros platos'>" + c.opciones.map(function(q,j){ return j === hoy ? "" : "<button data-j='" + j + "'>" + q.nombre + "<i>" + q.calorias_total + " kcal</i></button>"; }).join("") + "</div>" : "");
    }
    caja.onclick = function(e){ var b = e.target.closest("[data-j]"); if(!b) return; var j = +b.dataset.j, t = c.opciones[hoy]; c.opciones[hoy] = c.opciones[j]; c.opciones[j] = t; pinta(); caja.classList.remove("nuevo"); void caja.offsetWidth; caja.classList.add("nuevo"); };
    pinta();
  }

  // ── ENTRAR ───────────────────────────────────────────────
  function enviar(){
    var err = el("err"), b = el("enviar"), antes = b.textContent, nom = CAMBIAR ? (R.nombre_completo || "") : el("nom").value.trim();
    err.textContent = CAMBIAR ? "" : !nom ? "Escribe tu nombre." : !el("acepto").checked ? "Marca la casilla para continuar." : "";
    if(err.textContent) return;
    var a = listo, intake = {}; Object.keys(R).forEach(function(k){ intake[k] = R[k]; });
    intake.nombre_completo = nom; intake.semana_critica = a.o.critica; intake.fecha_intake = new Date().toISOString();
    if(a.o.kcal){ intake.calorias_estimadas = a.o.kcal; intake.gasto_estimado = a.o.gasto; }
    b.disabled = true; b.textContent = "Guardando...";
    window.db.crearMiPlan(nom, { edad:R.edad, genero:R.genero || null, objetivo:R.objetivos, nivel:a.rutina.nivel, peso:R.peso_kg, altura:R.altura_cm }, a.rutina, a.plan, intake).then(function(x){
      try { sessionStorage.removeItem("fitapp_diag"); } catch(e){}
      if(CAMBIAR){ location.replace("alumno/index.html"); return; }
      bienvenida(nom, x.codigo);
    }).catch(function(e){
      console.error("[diagnostico]", e); b.disabled = false; b.textContent = antes;
      err.textContent = e.codigo === "red" ? "Sin conexión. Toca de nuevo: tus respuestas siguen aquí." : "No se pudo guardar. Intenta de nuevo en unos minutos.";
    });
  }
  function bienvenida(nom, codigo){
    var cod = codigo.slice(0,4) + "-" + codigo.slice(4);
    document.getElementById("top").style.display = "none";
    pon("<div style='margin:auto 0;text-align:center'><h1>Listo, <span class='lima' id='nf'></span></h1><p>Guarda tu código. Con él entras desde otro teléfono.</p><div class='codigo'>" + cod + "</div><button class='btn gris' id='copiar'>Guardar mi código</button></div>" +
      "<div class='pie'><p style='text-align:center;margin:0 0 12px;font-size:15px'>Desde ahora contamos tus pasos con la app abierta. Si tu iPhone pide permiso, toca Permitir.</p><button class='btn' id='ya'>Ver mi entreno</button></div>");
    el("nf").textContent = nom.split(" ")[0];
    // Los pasos empiezan a contar desde aquí. iPhone pide el permiso con este toque
    el("ya").onclick = function(){
      var D = window.DeviceMotionEvent, sigue = function(){ location.replace("alumno/index.html"); };
      function guarda(v){ try { localStorage.setItem("fitapp_pasos_on", v); } catch(e){} }
      if(!D || !matchMedia("(pointer:coarse)").matches) return sigue();
      if(typeof D.requestPermission !== "function"){ guarda("1"); return sigue(); }
      D.requestPermission().then(function(x){ guarda(x === "granted" ? "1" : "0"); sigue(); }, sigue);
    };
    el("copiar").onclick = function(){
      var t = "Mi código de FitApp: " + cod, b = this;
      if(navigator.share) return navigator.share({ text:t }).catch(function(){});
      navigator.clipboard.writeText(t).then(function(){ b.textContent = "Copiado"; }, function(){ b.textContent = "Anótalo: " + cod; });
    };
  }
  ir(0);
})();
