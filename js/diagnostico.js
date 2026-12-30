// diagnostico.js — "Quiero empezar": preguntas → prueba física → diagnóstico → contacto.
// Todo número que se enseña sale de una fórmula conocida o de lo que la persona midió.
// Las claves de R son las mismas del cuestionario interno, para no preguntar dos veces.
(function(){
  "use strict";
  var CFG = window.FITAPP_CONFIG || {};
  var m = document.getElementById("m");
  var R = {}, hist = [], reloj = null;
  try { R = JSON.parse(sessionStorage.getItem("fitapp_diag")) || {}; } catch(e){}
  function guardar(){ try { sessionStorage.setItem("fitapp_diag", JSON.stringify(R)); } catch(e){} }

  // ── CÁLCULOS (sin pantalla, para poder probarlos) ────────
  function calcular(r){
    var o = {}, w = +r.peso_kg, h = +r.altura_cm, e = +r.edad;
    var sinCond = (r.condiciones_medicas||[]).filter(function(c){ return c !== "Ninguna"; });
    o.medico = sinCond.length > 0 || r.medicacion === "Sí";
    o.lesion = (r.lesiones||[]).some(function(c){ return c !== "Ninguna"; });
    o.menor = e < 18;
    o.dias = parseInt(r.dias_disponibles,10) || 3;
    o.min = parseInt(r.duracion_sesion,10) || 45;
    o.sesiones = o.dias * 8;
    o.horasMes = Math.round(o.dias * o.min * 52 / 12 / 60);
    o.pctMes = Math.max(1, Math.round(o.horasMes / (16*30) * 100));
    o.critica = { "En la primera semana":1, "Entre 2 y 4 semanas":3, "Al segundo mes":6, "Después de 3 meses":8 }[/^N/.test(r.veces_dejado||"") ? "" : r.cuando_deja] || 3;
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
      o.kcal = Math.round(Math.max(meta, piso)/10)*10;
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
  function entreno(r){
    function reps(n, base){ return Math.max(4, Math.round((n || base)*0.6)); }
    var s = reps(r.prueba_sentadillas, 12), f = reps(r.prueba_flexiones, 8);
    return [["Sentadilla", s], ["Flexiones " + (r.tipo_flexion||"en la pared").toLowerCase(), f], ["Puente de glúteos", s]];
  }
  window.FITAPP_DIAG = { calcular:calcular, pesoEn:pesoEn, semanasA:semanasA, trayecto:trayecto, habito:habito, entreno:entreno };

  // ── PANTALLAS ────────────────────────────────────────────
  var NINGUNA = "Ninguna";
  function salud(){ var o = calcular(R); return o.medico || o.lesion || o.menor; }
  var P = [
    { c:"objetivos", t:"¿Qué quieres lograr primero?", s:"Con esto armamos tu diagnóstico. Son unos 3 minutos.", o:["Perder grasa","Ganar músculo","Más energía y salud","Mejorar fuerza"] },
    { c:"veces_dejado", t:"¿Cuántas veces empezaste a entrenar y lo dejaste?", s:"Sin juzgar. Es el dato que más nos sirve.", o:["Nunca he empezado","Una vez","2 o 3 veces","Más de 3 veces","No lo he dejado"] },
    { c:"cuando_deja", t:"¿En qué momento lo sueles dejar?", o:["En la primera semana","Entre 2 y 4 semanas","Al segundo mes","Después de 3 meses"], si:function(){ return !/^N/.test(R.veces_dejado||""); } },
    { c:"que_fallo", multi:1, t:"¿Qué se te cruza en el camino?", s:"Elige todas las que quieras.", o:["No sé qué hacer en el gym","Me falta tiempo","No veo resultados","Me da vergüenza","Me aburro","Nadie me pregunta si fui"] },
    { ver:critica },
    { c:"experiencia_gym", t:"¿Cuánto tiempo llevas entrenando?", o:["Nunca he entrenado","Menos de 6 meses","6 meses – 1 año","1–2 años","Más de 2 años"] },
    { c:"dias_disponibles", t:"¿Cuántos días puedes de verdad?", s:"No los que te gustaría. Los de una semana complicada.", o:["2 días","3 días","4 días","5 días"] },
    { c:"duracion_sesion", t:"¿Cuánto tiempo tienes por sesión?", o:["20 min","30 min","45 min","60 min"] },
    { c:"lugar_entreno", t:"¿Dónde vas a entrenar?", o:["Gimnasio con todo el equipo","Gimnasio básico","Casa con pesas","Casa sin equipo"] },
    { ver:tiempo },
    { c:"genero", t:"¿Cómo te identificas?", s:"Cambia el cálculo de tus calorías.", o:["Hombre","Mujer","Prefiero no decir"] },
    { ver:medidas },
    { c:"ocupacion", t:"¿Cómo es tu día, sin contar el ejercicio?", o:["Casi todo sentado","Mitad y mitad","De pie o caminando","Trabajo físico pesado"] },
    { ver:pesoMeta, si:function(){ return /grasa|músculo/.test(R.objetivos||"") && R.edad >= 18; } },
    { c:"lesiones", multi:1, t:"¿Te duele o tienes lesionado algo?", o:["Rodilla","Espalda baja","Hombro","Cuello","Muñeca / Codo","Tobillo / Pie","Cadera",NINGUNA] },
    { c:"condiciones_medicas", multi:1, t:"¿Algo de tu salud que debamos cuidar?", s:"Solo lo verá tu coach, y solo si decides enviarle tu diagnóstico.", o:["Dolor de pecho o mareos al esforzarme","Problema del corazón","Hipertensión","Diabetes","Asma","Embarazo o posparto","Trastorno alimentario","Otra",NINGUNA] },
    { c:"medicacion", t:"¿Tomas alguna medicación?", o:["No","Sí"] },
    { c:"alergias", multi:1, t:"¿Tienes alguna alergia o intolerancia?", o:["Gluten / Trigo","Lácteos","Mariscos / Pescado","Huevo","Nueces / Frutos secos","Soya",NINGUNA] },
    { ver:prueba, si:function(){ return !salud(); } },
    { c:"motivacion", t:"Si esta vez no lo dejas, ¿qué cambia?", o:["Me siento bien con mi cuerpo","Tengo energía para mi gente","Cuido mi salud a tiempo","Me demuestro que sí puedo"] },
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
    if(!hist.length){ location.href = "index.html"; return; }
    pintar();
  };
  function pon(html){
    m.innerHTML = html; m.classList.remove("entra"); void m.offsetWidth; m.classList.add("entra"); window.scrollTo(0,0);
  }
  function el(id){ return document.getElementById(id); }
  function pintar(){
    var i = hist[hist.length-1], p = P[i], pct = Math.round((i+1)/P.length*100);
    el("fill").style.width = pct + "%"; el("barra").setAttribute("aria-valuenow", pct);
    guardar();
    if(p.ver) return p.ver();
    pon("<h1>" + p.t + "</h1>" + (p.s ? "<p class='sub'>" + p.s + "</p>" : "<div style='height:14px'></div>") +
      p.o.map(function(x,k){ return "<button class='op' data-k='" + k + "' aria-pressed='false'>" + x + "</button>"; }).join("") +
      (p.multi ? "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>" : "<div style='height:30px'></div>"));
    var bs = [].slice.call(m.querySelectorAll(".op"));
    function marcar(){
      bs.forEach(function(b,k){ var on = p.multi ? (R[p.c]||[]).indexOf(p.o[k]) >= 0 : R[p.c] === p.o[k]; b.classList.toggle("si",on); b.setAttribute("aria-pressed",on); });
      if(p.multi) el("ok").disabled = !(R[p.c]||[]).length;
    }
    var listo = false;
    bs.forEach(function(b,k){ b.onclick = function(){
      var v = p.o[k];
      if(!p.multi){ if(listo) return; listo = true; R[p.c] = v; marcar(); setTimeout(sigue, 180); return; }
      var a = R[p.c] || [];
      if(a.indexOf(v) >= 0) a = a.filter(function(x){ return x !== v; });
      else a = v === NINGUNA ? [v] : a.filter(function(x){ return x !== NINGUNA; }).concat(v);
      R[p.c] = a; marcar();
    }; });
    marcar();
    if(p.multi) el("ok").onclick = sigue;
  }

  var ARREGLO = {
    "No sé qué hacer en el gym":"Abres la app y ves qué ejercicio toca, cómo se hace y cuánto descansar.",
    "Me falta tiempo":"Tu plan se arma con los días que de verdad tienes, no con los ideales.",
    "No veo resultados":"Cada serie queda anotada. Ves tus repeticiones subir antes de verlo en el espejo.",
    "Me da vergüenza":"Llegas sabiendo tu rutina. No tienes que preguntarle a nadie.",
    "Me aburro":"Tu coach cambia los ejercicios cuando la rutina se te hace pesada.",
    "Nadie me pregunta si fui":"Tu coach ve si entrenaste y te escribe cuando faltas."
  };
  var DIA = 864e5, G = window.FITAPP_GRAFICA;
  function graficaHabito(caja, critica, c, animar){
    var pts = [], base = [], s;
    for(s=0;s<=10;s+=0.5){ pts.push({ t:s, v:habito(s*7,c)*100 }); base.push({ t:s, v:habito(s*7,1)*100 }); }
    G.linea(caja, { pts:pts, fantasma:c < 1 ? base : null, min:0, max:104, alto:220, animar:animar,
      ticksY:[{v:0,texto:"Cuesta"},{v:50,texto:"Mitad"},{v:100,texto:"Sale solo"}],
      ticksX:[0,2,4,6,8,10].map(function(n){ return { t:n, texto:n ? "S" + n : "Hoy" }; }),
      hitos:[{ t:critica, texto:"Tu semana " + critica, abajo:true, color:"#FF9500" }],
      lectura:function(p){ return [Math.round(p.v) + " % automático", p.t ? "Semana " + G.num(p.t) : "Hoy"]; },
      aria:"Curva del hábito: en la semana " + critica + " vas por el " + Math.round(habito(critica*7,c)*100) + " %, en la semana 8 por el " + Math.round(habito(56,c)*100) + " %" });
  }
  function critica(){
    var o = calcular(R), deja = !/^N/.test(R.veces_dejado||"");
    pon("<h1>" + (deja ? "Tu semana crítica es la <span class='lima'>" + o.critica + "</span>" : "Vamos a cuidar tu semana <span class='lima'>" + o.critica + "</span>") + "</h1>" +
      "<p>" + (deja ? "Ahí es donde sueles soltarlo, cuando entrenar todavía cuesta. Cada semana que pasas de ese punto se hace más fácil." : "Al principio entrenar cuesta. Cada semana que sigues se hace más fácil.") + "</p>" +
      "<div class='panel' style='margin-top:20px'><h2>Así se forma la costumbre</h2><div id='gh'></div><p style='font-size:13px;margin-top:10px'>Estimación basada en un estudio de la University College London (Lally, 2010): la mitad tardó 66 días o menos; el rango fue de 18 a 254.</p></div>" +
      (R.que_fallo||[]).slice(0,3).map(function(q){ return "<div class='panel'><h2>" + q + "</h2><p>" + ARREGLO[q] + "</p></div>"; }).join("") +
      "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    graficaHabito(el("gh"), o.critica, 1, true);
    el("ok").onclick = sigue;
  }
  function tiempo(){
    var o = calcular(R);
    pon("<h1>Eso es apenas el <span class='lima'>" + o.pctMes + " %</span> de tu tiempo despierto</h1>" +
      "<p>" + o.dias + " días de " + o.min + " minutos son unas " + o.horasMes + " horas al mes.</p>" +
      "<div style='display:grid;grid-template-columns:repeat(10,1fr);gap:7px;margin:28px 0' aria-hidden='true'>" + Array.from({length:100},function(_,i){ return "<i style='aspect-ratio:1;border-radius:5px;background:" + (i<o.pctMes?"#C8E000":"#222") + "'></i>"; }).join("") + "</div>" +
      "<p>En 8 semanas son <strong>" + o.sesiones + " entrenos</strong>. Ese es el número que vamos a perseguir.</p>" +
      "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    el("ok").onclick = sigue;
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
    pon("<h1>Tu punto de partida</h1><p class='sub'>Mueve cada barra hasta tu número.</p>" +
      barra("edad","Edad",14,80,1,R.edad||25,"años") + barra("alt","Altura",140,210,1,R.altura_cm||168,"cm") + barra("peso","Peso",40,180,0.5,R.peso_kg||70,"kg") +
      "<div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    enlazar("edad","edad"); enlazar("alt","altura_cm"); enlazar("peso","peso_kg");
    el("ok").onclick = function(){ if(R.peso_kg !== antes[0] || R.altura_cm !== antes[1]) delete R.peso_objetivo_kg; sigue(); };
  }
  function pesoMeta(){
    var o = calcular(R), w = R.peso_kg, bajar = R.objetivos === "Perder grasa";
    if(bajar && w <= o.pesoMin + 2){
      pon("<h1>No te conviene bajar de peso</h1><p>Para tu altura ya estás cerca del mínimo saludable. Tu plan va a ir por ganar fuerza, no por perder kilos.</p><div class='pie'><button class='btn' id='ok'>Entendido</button></div>");
      el("ok").onclick = sigue; return;
    }
    var min = bajar ? Math.max(o.pesoMin, Math.floor(w*0.75)) : Math.ceil(w), max = bajar ? Math.floor(w) : Math.ceil(w*1.2);
    var v = R.peso_objetivo_kg || (bajar ? Math.max(min, Math.round(w*0.93)) : Math.round(w*1.04));
    pon("<h1>¿A qué peso te gustaría llegar?</h1><p class='sub'>" + (bajar ? "La barra se detiene en el mínimo saludable para tu altura." : "El músculo sube despacio. Una meta corta se cumple.") + "</p>" +
      barra("meta","Peso meta",min,max,0.5,v,"kg") + "<p id='dif' style='margin-top:18px'></p><div class='pie'><button class='btn' id='ok'>Continuar</button></div>");
    enlazar("meta","peso_objetivo_kg", function(){ var d = Math.abs(w-R.peso_objetivo_kg); el("dif").innerHTML = d ? "Son <strong>" + String(d).replace(".",",") + " kg</strong> de diferencia." : "Mantener tu peso también es una meta."; });
    el("ok").onclick = sigue;
  }

  // ── PRUEBA DE 30 SEGUNDOS ────────────────────────────────
  function prueba(){
    pon("<h1>Ahora te medimos <span class='lima'>de verdad</span></h1><p>Dos ejercicios de 30 segundos, con tu cuerpo. Con tus repeticiones armamos tu primer entreno.</p>" +
      "<div style='height:22px'></div><div class='panel'><h2>1. Sentadillas</h2><p>Baja como si te sentaras en una silla. Si quieres, pon una detrás.</p></div>" +
      "<div class='panel'><h2>2. Flexiones</h2><p>En la pared, de rodillas o completas. Tú eliges.</p></div>" +
      "<p>Despeja el espacio. Para si algo te duele o te mareas.</p>" +
      "<div class='pie'><button class='btn' id='ok'>Estoy listo</button><button class='btn gris' id='no'>Ahora no puedo</button></div>");
    el("no").onclick = function(){ delete R.prueba_sentadillas; delete R.prueba_flexiones; sigue(); };
    el("ok").onclick = function(){ ronda("Baja hasta donde puedas sin dolor y sube del todo.","Sentadillas","prueba_sentadillas", function(){
      pon("<h1>¿Cómo haces las flexiones?</h1><div style='height:14px'></div>" + ["En la pared","De rodillas","Completas"].map(function(x){ return "<button class='op'>" + x + "</button>"; }).join(""));
      [].forEach.call(m.querySelectorAll(".op"), function(b){ b.onclick = function(){ R.tipo_flexion = b.textContent; ronda("Cuerpo recto. Baja el pecho y empuja.","Flexiones","prueba_flexiones", sigue); }; });
    }); };
  }
  function ronda(guia, titulo, clave, fin){
    pon("<h1 style='text-align:center'>" + titulo + "</h1><p style='text-align:center' id='est'>Prepárate</p><div class='aro'><svg viewBox='0 0 200 200' aria-hidden='true'><circle cx='100' cy='100' r='90' stroke='#222'/><circle id='arco' cx='100' cy='100' r='90' stroke='#C8E000' stroke-dasharray='565.5' stroke-dashoffset='0'/></svg><div class='crono' id='cr'>5</div></div><p style='text-align:center'>" + guia + "</p>" +
      "<div class='pie'><button class='btn gris' id='ya'>Terminar antes</button></div>");
    var fase = 0, hasta = Date.now() + 5000;
    // Reloj por hora real: si el teléfono se frena, los segundos siguen bien
    reloj = setInterval(function(){
      var q = Math.ceil((hasta - Date.now())/1000);
      if(q <= 0){
        if(navigator.vibrate) navigator.vibrate(200);
        if(fase === 0){ fase = 1; hasta = Date.now() + 30000; el("est").textContent = "¡Ya! Cuenta tus repeticiones"; el("cr").classList.add("lima"); q = 30; }
        else return cuenta();
      }
      el("cr").textContent = q;
      if(fase) el("arco").setAttribute("stroke-dashoffset", 565.5*(1 - (hasta-Date.now())/30000));
    }, 200);
    el("ya").onclick = cuenta;
    function cuenta(){
      clearInterval(reloj); reloj = null;
      pon("<h1>¿Cuántas hiciste?</h1><p class='sub'>Pon las que salieron. Pocas también sirve: es tu punto de partida.</p>" + barra("rep",titulo,0,50,1,R[clave]||10,"") + "<div class='pie'><button class='btn' id='ok'>Guardar</button></div>");
      enlazar("rep", clave); el("ok").onclick = function(){ guardar(); fin(); };
    }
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
    G.linea(caja, { pts:serie(T[1],pt), fantasma:c < 1 ? serie(P1,pt) : null, alto:230, animar:animar,
      banda:serie(T[0], function(v,d){ return { t:hoy + d*DIA, a:v, b:T[2][d] }; }),
      ref:o.meta ? { v:o.meta, texto:"Meta " + G.num(o.meta) + " kg" } : null,
      hitos:[{ t:hoy + 56*DIA, texto:"Semana 8", abajo:o.signo > 0 }],
      lectura:function(p){ var d = Math.round((p.t-hoy)/DIA); return [kg(p.v) + " kg", d ? G.fecha(p.t) + " · semana " + Math.ceil(d/7) : "Hoy"]; },
      aria:"Peso estimado: de " + kg(+R.peso_kg) + " a " + kg(T[1][56]) + " kilos en 8 semanas" });
  }
  function resultado(){
    var o = calcular(R), c = 1, h = "";
    var coach = new URLSearchParams(location.search).get("coach");
    h += "<h1>Este es tu plan de 8 semanas</h1><p class='sub'>" + o.dias + " días por semana, " + o.min + " minutos, " + (/^Casa/.test(R.lugar_entreno) ? "en casa" : "en el gimnasio") + ".</p>";
    if(o.menor) h += "<div class='aviso'>Tienes menos de 18 años, así que no calculamos calorías ni metas de peso. Entrena con el permiso y la compañía de un adulto.</div>";
    else if(o.medico) h += "<div class='aviso'><b>Primero, tu médico.</b> Por lo que nos contaste, no te damos calorías ni metas de peso automáticas. Pide su visto bueno antes de empezar" + ((R.condiciones_medicas||[]).some(function(x){ return /pecho|corazón/.test(x); }) ? ", y no hagas esfuerzo hasta tenerlo" : "") + ".</div>";
    if(o.lesion) h += "<div class='aviso'>Marcaste una molestia o lesión. Tu coach tiene que adaptar los ejercicios antes de que empieces.</div>";
    h += "<div class='panel'><h2 id='g-t'></h2><p id='g-s' style='margin-bottom:14px'></p><div id='g'></div>";
    h += "<div style='border-top:1px solid #242424;margin-top:14px;padding-top:16px'><label for='dias' style='font-size:15px;color:#A6A6A6'>¿Y si faltas? Muévelo: <strong id='d-t'></strong></label><input type='range' id='dias' min='1' max='" + o.dias + "' step='1' value='" + o.dias + "'></div></div>";
    if(o.kcal) h += "<div class='panel'><div class='nums'><div><b class='grande' style='font-size:38px'>" + o.kcal.toLocaleString("es-EC") + "</b><span>calorías al día</span></div><div><b class='grande' style='font-size:38px'>" + o.prot + " g</b><span>proteína al día</span></div></div></div>";
    if(!salud()){
      var medido = R.prueba_sentadillas != null;
      h += "<div class='panel'><h2>Tu primer entreno</h2><p style='margin-bottom:10px'>" + (medido ? "Hecho con lo que acabas de medir: " + R.prueba_sentadillas + " sentadillas y " + (R.prueba_flexiones||0) + " flexiones en 30 segundos." : "Una versión suave para empezar. Con la prueba de 30 segundos sale a tu medida.") + "</p>" +
        entreno(R).map(function(x){ return "<div class='fila'><span>" + x[0] + "</span><span>3 × " + x[1] + "</span></div>"; }).join("") + "<div class='fila'><span>Descanso entre series</span><span>60 s</span></div></div>";
    }
    h += "<div class='panel'><h2>Tu camino</h2>" + [[1,"Aprendes tu rutina, sin apuro"],[o.critica,"Tu semana crítica: tu coach te escribe"],[4,"Revisas tu avance con tu coach"],[8,o.sesiones + " entrenos completados"]]
      .filter(function(x,i,a){ return i === 1 || x[0] !== o.critica; }).sort(function(a,b){ return a[0]-b[0]; }).map(function(x){ return "<div class='fila'><span>" + x[1] + "</span><span>Semana " + x[0] + "</span></div>"; }).join("") + "</div>";
    h += "<details><summary>¿Cómo lo calculamos?</summary>" + (o.kcal ? "Calorías: fórmula Mifflin-St Jeor más tu actividad" + (o.signo ? ", con un ajuste moderado" : "") + ". Proteína: 1,6 g por kilo. " : "") + (o.ritmo ? "Peso: " + (o.signo<0 ? "entre 0,25 % y 0,75 % menos" : "entre 0,08 % y 0,25 % más") + " por semana, si cumples entreno y comida" + (o.signo<0 ? "; la primera semana baja más rápido porque también sueltas agua" : "") + (o.meta ? "; cerca de la meta va más lento" : "") + ". La zona sombreada va del ritmo lento al rápido. " : "") + (o.ritmo ? "" : "Costumbre: curva del estudio de Lally (2010), ajustada a los días que cumples. ") + "Es una estimación para orientarte, no una promesa ni un consejo médico. Cada cuerpo responde distinto.</details>";
    // Contacto
    var dias = +CFG.PRUEBA_DIAS || 0, precio = String(CFG.PRECIO_MES||"").replace(/[^\d.,]/g,"");
    h += "<div class='panel' id='cta'><h2>" + (R.motivacion ? "«" + R.motivacion + "»" : "Empieza hoy") + "</h2><p style='margin-bottom:16px'>Eso dijiste que cambiaría. <span id='coach-n'></span> revisa tu diagnóstico y te arma la rutina en la app." + (dias ? " Pruébalo <strong>" + dias + " días gratis</strong>" + (precio ? "; luego $" + precio + " al mes si quieres seguir" : "") + ". No te pedimos tarjeta." : "") + "</p>";
    if(o.menor) h += "<p><strong>Pídele a tu mamá, papá o representante que haga el contacto por ti.</strong></p></div>";
    else h += "<label for='nom' style='font-size:14px;color:#A6A6A6'>Nombre</label><input type='text' id='nom' autocomplete='name' maxlength='100'><label for='wa' style='font-size:14px;color:#A6A6A6'>WhatsApp</label><input type='tel' id='wa' autocomplete='tel' placeholder='099 123 4567' maxlength='20'>" +
      "<label class='check'><input type='checkbox' id='acepto'><span>Acepto que mi coach reciba estas respuestas, incluidas las de salud, para preparar mi plan y escribirme.</span></label><div id='err' role='alert'></div>" +
      "<button class='btn' id='enviar'>" + (dias ? "Empezar mis " + dias + " días gratis" : "Enviar a mi coach") + "</button></div>";
    pon(h + "<div style='height:40px'></div>");
    el("coach-n").textContent = coach ? coach.slice(0,60) : "Tu coach";

    var primera = true;
    function mover(){
      var d = +el("dias").value; c = d / o.dias;
      el("d-t").textContent = d + " de " + o.dias + (o.dias === 1 ? " día" : " días");
      if(o.ritmo){
        var a = pesoEn(R,o,8,c,0), b = pesoEn(R,o,8,c,2), n = o.meta ? semanasA(R,o,c,1) : 0;
        var x = kg(Math.min(a,b)), y = kg(Math.max(a,b));
        el("g-t").innerHTML = "En 8 semanas: " + (x === y ? "<span class='lima'>" + x + " kg</span>" : "entre <span class='lima'>" + x + " y " + y + "&nbsp;kg</span>");
        el("g-s").textContent = !o.meta ? "Hoy pesas " + kg(+R.peso_kg) + " kg." : n > 104 ? "Así tardarías más de dos años en llegar a " + kg(o.meta) + " kg." : "Llegarías a " + kg(o.meta) + " kg hacia " + cuando(n) + ".";
        grafica(el("g"), o, c, primera);
      } else {
        el("g-t").innerHTML = "En 8 semanas: <span class='lima'>" + d*8 + " entrenos</span>";
        el("g-s").textContent = d === o.dias ? "Y entrenar ya casi te sale solo." : "Son " + (o.dias-d)*8 + " menos que en tu plan, y la costumbre tarda más.";
        graficaHabito(el("g"), o.critica, c, primera);
      }
      primera = false;
    }
    el("dias").oninput = mover; mover();
    if(!o.menor) el("enviar").onclick = enviar;
  }
  function enviar(){
    var nom = el("nom").value.trim(), wa = el("wa").value.trim(), err = el("err"), b = el("enviar"), antes = b.textContent;
    err.textContent = !nom ? "Escribe tu nombre." : wa.replace(/\D/g,"").length < 8 ? "Escribe un WhatsApp válido." : !el("acepto").checked ? "Marca la casilla para poder enviarlo." : "";
    if(err.textContent) return;
    var o = calcular(R), datos = {}; Object.keys(R).forEach(function(k){ datos[k] = R[k]; });
    datos.nombre_completo = nom; datos.whatsapp = wa; datos.semana_critica = o.critica;
    if(o.kcal) datos.calorias_estimadas = o.kcal;
    b.disabled = true; b.textContent = "Enviando...";
    window.db.enviarSolicitud(nom, wa, datos).then(function(){
      try { sessionStorage.removeItem("fitapp_diag"); } catch(e){}
      document.getElementById("top").style.display = "none";
      pon("<div style='margin:auto 0'><h1>Listo, <span class='lima' id='nf'></span></h1><p>Tu coach ya tiene tu diagnóstico y te escribirá por WhatsApp con tu código de acceso.</p>" + (salud() ? "" : "<div style='height:22px'></div><div class='panel'><h2>Mientras tanto</h2><p>Haz hoy tu primer entreno: " + entreno(R).map(function(x){ return x[0].toLowerCase() + " 3 × " + x[1]; }).join(", ") + ".</p></div>") + "</div><div class='pie'><button class='btn gris' id='wsp'>Escribirle a mi coach</button></div>");
      el("nf").textContent = nom.split(" ")[0];
      var n = String(CFG.WHATSAPP_COACH||"").replace(/\D/g,"");
      if(n) el("wsp").onclick = function(){ window.open("https://wa.me/" + n + "?text=" + encodeURIComponent("Hola, soy " + nom + ". Acabo de hacer mi diagnóstico en FitApp."), "_blank", "noopener"); };
      else el("wsp").remove();
    }, function(e){
      console.error("[diagnostico]", e); b.disabled = false; b.textContent = antes;
      err.textContent = "No se pudo enviar. Revisa tu internet y toca de nuevo: tus respuestas siguen aquí.";
    });
  }
  ir(0);
})();
