// comida.js — encuesta de comida: arma un menú nuevo sin tocar la rutina.
(function(){
  "use strict";
  var NADA = "Como de todo";
  var P = [
    { c:"estilo", t:"¿Cómo comes?", o:["Como de todo","Sin carnes rojas","Pescado sí, carnes no","Vegetariano","Vegano"] },
    { c:"alergias", multi:1, nada:NADA, t:"¿Qué no puedes comer?", s:"No aparecerá en tu menú.", o:["Lácteos","Gluten","Huevo","Mariscos y pescado","Carne y pollo","Maní y frutos secos","Soya",NADA] },
    { c:"proteinas", multi:1, t:"¿Qué te gusta más?", o:["Pollo","Carne de res","Pescado","Atún","Camarón","Huevo","Queso y yogur","Lenteja y fréjol","Tofu"] },
    { c:"acompanan", multi:1, t:"¿Con qué lo acompañas?", o:["Arroz","Papa","Verde","Yuca","Camote","Quinua","Choclo","Pan","Avena"] },
    { c:"comidas", t:"¿Cuántas veces comes al día?", o:["3 comidas","4 comidas","5 comidas"] },
    { c:"cocina", t:"¿Cuánto tiempo tienes para cocinar?", o:["10 minutos","30 minutos","Lo que haga falta"] }
  ];
  function encuesta(){
    var id = window.ALUMNO_ID, a = window.db.getAlumnoPorId(id), base = window.db.getPlanPorId(a.plan_alimentacion_id), intake = window.db.getDato(id, "intake") || {}, antes = (window.db.getDato(id, "mi_comida") || {}).r || {};
    if(window.FITAPP_GEN.salud(intake).length){ window.IOS.hoja("<h1>Tu comida la ve un médico</h1><p class='sub'>Por lo que marcaste en tu salud, no te damos calorías ni menús. Pídele una guía a tu médico o nutricionista.</p>", {}); return; }
    var kcal = base && +base.calorias_objetivo, prot = base && base.macros && +base.macros.proteina;
    if(!kcal || !prot){ window.IOS.hoja("<h1>Primero, tu plan</h1><p class='sub'>Falta calcular tus calorías. Haz la encuesta de ejercicio y vuelve.</p>", {}); return; }
    var R = Object.assign({}, intake.comida, { alergias:intake.alergias }, antes);
    window.IOS.encuesta("Encuesta de comida", P, R, function(R){
      var r = { objetivos:intake.objetivos || base.objetivo, alergias:(R.alergias||[]).filter(function(x){ return x !== NADA; }), comida:R };
      var plan = window.FITAPP_GEN.plan(r, { kcal:kcal, prot:prot }, "mi_comida");
      if(!plan || plan.comidas.length < 3){ window.mostrarToast("Con esas respuestas no alcanza para un menú. Quita alguna restricción."); return; }
      window.db.setDato(id, "mi_comida", { r:R, plan:plan, fecha:new Date().toISOString() });
      // Lo de hoy en adelante usa los platos nuevos; lo que ya marcó se queda
      var hoy = window.db.fechaHoy(), n = window.db.getNutricion(id, hoy);
      if(!Object.keys(n.comidos||{}).some(function(k){ return n.comidos[k]; })){ n.opciones = {}; n.comidos = {}; n.reemplazos = {}; window.db.saveNutricion(id, hoy, n); }
      listo(plan);
    });
  }
  function listo(plan){
    var h = window.IOS.hoja("<h1>Tu menú está listo</h1><p class='sub'>" + plan.calorias_objetivo.toLocaleString("es-EC") + " calorías y " + plan.macros.proteina + " g de proteína al día. Cada día cambia el plato.</p>" +
      plan.comidas.map(function(c){ return "<section class='gl'><div class='gl-t'>" + c.nombre + "</div><div class='gl-c'>" + c.opciones.slice(0,3).map(function(o){ return "<div class='gl-f sin'><span class='gl-x'>" + o.nombre + "</span><span class='gl-v'>" + o.calorias_total + "</span></div>"; }).join("") + "</div><div class='gl-n'>" + (c.opciones.length > 3 ? "Y " + (c.opciones.length-3) + " más." : "") + "</div></section>"; }).join("") +
      "<p class='gl-n' style='padding:0 22px'>Calculado con tu peso, altura, edad y actividad. Valores de alimentos: tablas USDA.</p>", { alta:true, titulo:"Tu comida", pie:"<button class='bt'>Ver mi menú de hoy</button>" });
    h.pie.firstChild.onclick = function(){ h.cerrar(); window.irAPagina("nutricion"); };
  }
  window.Comida = { encuesta:encuesta };
})();
