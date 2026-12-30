// generador.js — arma solo la rutina y la comida con las respuestas del diagnóstico.
// Son reglas fijas, sin IA ni costo por persona. No toca la pantalla, para poder probarlo.
(function(){
  "use strict";

  // ── EJERCICIOS ───────────────────────────────────────────
  // donde: G gimnasio completo · B gimnasio básico · P casa con pesas · N sin equipo
  // cuida: zonas lesionadas con las que NO se usa · niv: 0 cualquiera, 1 ya entrena, 2 avanzado
  // seg: se cuenta en segundos · peso: se carga con peso
  var RO="Rodilla", EB="Espalda baja", HO="Hombro", CU="Cuello", MU="Muñeca / Codo", TO="Tobillo / Pie", CA="Cadera";
  var LISTA = [
    // patrón, nombre, grupo, donde, cuida, nivel, (sin uso), cómo hacerlo, extra
    ["rodilla","Prensa de piernas","Cuádriceps","G",[RO,CA,EB],0,"IZxyjW7MPJQ","Pies al ancho de los hombros. Baja hasta 90° sin despegar la cadera del asiento.","peso"],
    ["rodilla","Sentadilla con barra","Cuádriceps","GB",[RO,EB,CA,HO,CU,TO],1,"SW_C1A-rejs","Pecho arriba, rodillas en línea con los pies. Baja hasta donde mantengas la espalda recta.","peso"],
    ["rodilla","Sentadilla goblet","Cuádriceps","GBP",[RO,CA,TO,MU],0,"MeIiIdhvXT4","Mancuerna pegada al pecho. Baja entre tus piernas y sube empujando el piso.","peso"],
    ["rodilla","Extensión de cuádriceps","Cuádriceps","G",[RO],0,"YyvSfVjQeL0","Sube en 1 segundo, baja en 3. Sin impulso.","peso"],
    ["rodilla","Sentadilla libre","Cuádriceps","NP",[RO,CA,TO],0,"jQr-Zo4m0os","Brazos al frente, peso en todo el pie. Baja lento y sube fuerte."],
    ["rodilla","Sentadilla a la silla","Cuádriceps","NPB",[RO],0,"I63oel2pBKM","Toca la silla sin dejarte caer y sube. Más alta la silla, más fácil."],
    ["zancada","Zancadas con mancuernas","Cuádriceps","GBP",[RO,CA,TO],0,"D7KaRcUTQeE","Paso largo, tronco recto. La rodilla de atrás casi toca el piso. Reps por pierna.","peso"],
    ["zancada","Zancada hacia atrás","Cuádriceps","NP",[RO,CA,TO],0,"raQl44N_REc","Paso atrás y baja recto. Agárrate de una pared si pierdes el equilibrio. Reps por pierna."],
    ["zancada","Sentadilla búlgara","Glúteos","GBPN",[RO,CA,TO],1,"2C-uNgKwPLE","Pie de atrás sobre una banca. Baja recto y empuja con el talón. Reps por pierna."],
    ["zancada","Subida al escalón","Glúteos","NPB",[RO,TO],0,"tLOhKheqPN8","Escalón firme. Sube con el talón, sin impulsarte con el pie de abajo. Reps por pierna."],
    ["bisagra","Peso muerto rumano con barra","Isquiotibiales","GB",[EB,MU],1,"JCXUYuzwNrM","Lleva la cadera atrás con la espalda recta. Barra pegada a las piernas.","peso"],
    ["bisagra","Peso muerto rumano con mancuernas","Isquiotibiales","GBP",[EB,MU],0,"FQKfr1YDhEk","Rodillas apenas dobladas, cadera atrás, espalda recta. Siente estirar la parte de atrás del muslo.","peso"],
    ["bisagra","Peso muerto con mochila","Isquiotibiales","N",[EB,MU],0,"FQKfr1YDhEk","Mochila con libros. Cadera atrás, espalda recta, mochila pegada a las piernas.","peso"],
    ["femoral","Curl femoral acostado","Isquiotibiales","G",[],0,"1Tq3QdYUuHs","Cadera pegada a la banca. Sube rápido, baja lento.","peso"],
    ["gluteo","Hip thrust con barra","Glúteos","GB",[CA,EB],1,"SEdqd1n0cvg","Omóplatos en la banca, mentón al pecho. Aprieta los glúteos 1 segundo arriba.","peso"],
    ["gluteo","Patada de glúteo en polea","Glúteos","GB",[EB,TO],0,"frL1ODvCZWM","Tronco quieto. Lleva el talón atrás sin arquear la espalda. Reps por pierna.","peso"],
    ["gluteo","Puente de glúteos","Glúteos","GBPN",[],0,"8bbE64NuDTU","Pies cerca de la cola. Sube la cadera y aprieta 1 segundo arriba."],
    ["gluteo","Puente a una pierna","Glúteos","PN",[EB,CA],1,"S0oUDi076k8","Una pierna estirada. Sube sin girar la cadera. Reps por pierna."],
    ["gluteo","Abducción de cadera acostado","Glúteos","GBPN",[CA],0,"o6EczVyf8VA","De lado, pierna estirada. Sube despacio sin girar el pie. Reps por pierna."],
    ["pecho","Press de banca con barra","Pecho","GB",[HO,MU],1,"rT7DgCr-3pg","Omóplatos juntos. Baja la barra al medio del pecho. Pide ayuda si vas pesado.","peso"],
    ["pecho","Press inclinado con mancuernas","Pecho","GB",[HO,MU],0,"8iPEnn-ltC8","Banca a 30°. Codos a unos 45° del cuerpo.","peso"],
    ["pecho","Aperturas en máquina","Pecho","G",[HO],0,"Om6ABTzZrQY","Codos apenas doblados. Junta las manos como en un abrazo.","peso"],
    ["pecho","Press de pecho en el suelo","Pecho","P",[MU],0,"uUGDRwge4F8","Acostado en el piso. Baja hasta que los brazos toquen el suelo y empuja.","peso"],
    ["pecho","Flexiones en la pared","Pecho","GBPN",[HO,MU],0,"_ifxX0U-xrM","Cuerpo recto como tabla. Aleja los pies para hacerlo más difícil.","flex0"],
    ["pecho","Flexiones con manos elevadas","Pecho","GBPN",[HO,MU],0,"uCTbmCjiF7Y","Manos en una mesa o banca firme. Cuerpo recto, pecho al borde.","flex1"],
    ["pecho","Flexiones de rodillas","Pecho","GBPN",[HO,MU,RO],0,"QjN9gIpaOAQ","Recto de rodillas a cabeza. Baja el pecho, no la cadera.","flex1"],
    ["pecho","Flexiones","Pecho","GBPN",[HO,MU],0,"wxhNoKZlfY8","Manos bajo los hombros, abdomen firme, pecho casi al piso.","flex2"],
    ["hombro","Press de hombro en máquina","Hombros","G",[HO,CU],0,"Wqq43dKW1TU","Espalda pegada al respaldo. Sube sin bloquear los codos.","peso"],
    ["hombro","Press de hombro con mancuernas","Hombros","GBP",[HO,CU,MU,EB],0,"qEwKCR5JCog","Sentado o de pie, abdomen firme. Empuja hacia arriba sin arquear la espalda.","peso"],
    ["hombro","Flexiones en pica","Hombros","N",[HO,CU,MU],2,"f-y4Z2gCmLg","Cadera arriba, forma una V. Baja la cabeza entre las manos.","flex2"],
    ["lateral","Elevaciones laterales","Hombros","GBP",[HO,CU],0,"3VcKaXpzqRo","Sube hasta la altura del hombro con los codos apenas doblados.","peso"],
    ["lateral","Pájaros con mancuernas","Hombros","GBP",[HO,EB,CU],0,"ttvfGg9d76c","Tronco inclinado, espalda recta. Abre los brazos juntando los omóplatos.","peso"],
    ["lateral","Elevaciones laterales con botellas","Hombros","N",[HO,CU],0,"3VcKaXpzqRo","Una botella llena en cada mano. Sube hasta el hombro, baja lento."],
    ["postura","Ángeles en la pared","Espalda","GBPN",[],0,"c9hHcb5tk9E","Espalda y brazos contra la pared. Sube y baja los brazos hasta donde no duela."],
    ["jalon","Jalón al pecho","Espalda","GB",[HO,MU],0,"7D2t1XnrW2s","Pecho arriba. Lleva la barra a la clavícula bajando los codos.","peso"],
    ["jalon","Dominadas asistidas","Espalda","G",[HO,MU],0,"EnaADJvdHlM","Más peso en la máquina, más ayuda. Sube el pecho a la barra."],
    ["jalon","Pullover con mancuerna","Espalda","P",[HO,EB],0,"tpLnfSQJ0gg","Brazos casi rectos. Baja la mancuerna detrás de la cabeza y regresa con la espalda.","peso"],
    ["jalon","Superman","Espalda","NP",[EB,CU],0,"goynWxHQCWw","Boca abajo. Levanta pecho y piernas poco, aguanta 2 segundos."],
    ["remo","Remo sentado en polea","Espalda","GB",[MU],0,"JtTusrYzAos","Espalda recta. Lleva el agarre al ombligo juntando los omóplatos.","peso"],
    ["remo","Remo con barra","Espalda","GB",[EB,MU],1,"12AQkpfSN9E","Tronco inclinado y quieto. Lleva la barra al ombligo.","peso"],
    ["remo","Remo con mancuerna","Espalda","GBP",[MU],0,"pYcpY20QaE8","Apoya una mano. Lleva el codo hacia la cadera. Reps por brazo.","peso"],
    ["remo","Remo con mochila","Espalda","N",[MU,EB],0,"h1WBkphGkN0","Mochila con peso, tronco inclinado. Lleva la mochila al ombligo.","peso"],
    ["biceps","Curl con barra","Bíceps","GB",[MU],0,"PY9QylAMtyE","Codos pegados al cuerpo. Sube sin balancearte.","peso"],
    ["biceps","Curl alterno con mancuernas","Bíceps","GBP",[MU],0,"sAq_ocpRh_I","Gira la palma hacia arriba al subir. Baja lento. Reps por brazo.","peso"],
    ["biceps","Curl martillo","Bíceps","GBP",[MU],0,"zC3nLlEvin4","Palmas mirándose. Codos quietos.","peso"],
    ["biceps","Curl con mochila","Bíceps","N",[MU],0,"w8RveOmDrao","Agarra la mochila del asa. Codos quietos, baja en 3 segundos.","peso"],
    ["triceps","Extensión de tríceps en polea","Tríceps","GB",[MU],0,"2-LAMcpzODU","Codos pegados al cuerpo. Estira del todo abajo.","peso"],
    ["triceps","Press francés","Tríceps","GB",[MU,HO],1,"d_KZxkY_0cM","Codos apuntando al techo. Baja la barra hacia la frente, lento.","peso"],
    ["triceps","Tríceps con mancuerna sobre la cabeza","Tríceps","GBP",[MU,HO,CU],0,"-Vyt2QdsR7E","Una mancuerna con las dos manos. Codos cerca de la cabeza.","peso"],
    ["triceps","Fondos en banco","Tríceps","PN",[HO,MU],0,"c3ZGl4pAwZ4","Silla firme contra la pared. Cadera cerca del borde, baja hasta 90°."],
    ["abdomen","Plancha","Abdomen","GBPN",[HO,CU],0,"pSHjTRCQxIw","Antebrazos en el piso, glúteos apretados, sin hundir la cadera.","seg"],
    ["abdomen","Bicho muerto","Abdomen","GBPN",[],0,"XkTtXA3-IqU","Boca arriba, brazos y piernas al aire. Baja brazo y pierna contrarios sin despegar la espalda del piso."],
    ["abdomen","Perro pájaro","Abdomen","GBPN",[RO,MU],0,"O1HWwhYmQGE","En cuatro apoyos. Estira brazo y pierna contrarios, aguanta 2 segundos."],
    ["abdomen","Plancha lateral","Abdomen","GBPN",[HO,CU],1,"qPtIWsI0Fws","Codo bajo el hombro, cadera arriba. Segundos por lado.","seg"],
    ["abdomen","Elevación de rodillas colgado","Abdomen","G",[HO,MU,EB],2,"X-ACS9vpRyU","Sube las rodillas al pecho sin balancearte."],
    ["pantorrilla","Elevación de talones","Pantorrillas","GBPN",[TO],0,"xDrezw4UkoE","Al borde de un escalón. Sube del todo, baja lento."]
  ];
  var EJERCICIOS = LISTA.map(function(x){
    var ex = x[8] || "", dm = window.Demo && window.Demo.de(x[1]) || {};
    return { patron:x[0], nombre:x[1], grupo:x[2], donde:x[3], cuida:x[4], niv:x[5], nota:x[7],
      video:dm.url || "", foto:dm.foto || "",
      peso:ex === "peso", seg:ex === "seg", flex:/^flex/.test(ex) ? +ex.slice(4) : null };
  });

  // Qué aparato pide cada ejercicio
  var APARATO = { "Prensa de piernas":"prensa","Extensión de cuádriceps":"extension","Curl femoral acostado":"femoral","Aperturas en máquina":"pecho","Press de hombro en máquina":"hombro","Dominadas asistidas":"asistida",
    "Sentadilla con barra":"barra","Peso muerto rumano con barra":"barra","Hip thrust con barra":"barra","Press de banca con barra":"barra","Remo con barra":"barra","Curl con barra":"barra","Press francés":"barra",
    "Patada de glúteo en polea":"polea","Jalón al pecho":"polea","Remo sentado en polea":"polea","Extensión de tríceps en polea":"polea","Elevación de rodillas colgado":"colgarse" };
  EJERCICIOS.forEach(function(e){ e.aparato = APARATO[e.nombre] || (/mancuerna|goblet|lateral|martillo|búlgara/i.test(e.nombre) && e.donde.indexOf("N") < 0 ? "mancuernas" : null); });
  function porNombre(n){ return EJERCICIOS.find(function(e){ return e.nombre === n; }) || null; }
  // Un ejercicio de la lista, con sus series, listo para meterlo en un entreno
  function item(e, r, i){
    var d = dosis(r || {}, i == null ? 3 : i);
    return { id:"g_" + e.nombre.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g,"_"), nombre:e.nombre, grupo:e.grupo, series:d.s,
      repeticiones:e.seg ? (nivel(r||{}) ? "30-45 segundos" : "20-30 segundos") : (e.peso ? d.a + "-" + d.b : Math.max(d.a,8) + "-" + (Math.max(d.b,12) + (e.flex == null ? 3 : 0))),
      descanso_seg:e.seg ? 45 : d.d, nota_tecnica:e.nota, video_url:e.video, foto:e.foto, con_peso:e.peso };
  }
  // Otros que trabajan lo mismo, primero los más parecidos
  function parecidos(nombre, pool){
    var e = porNombre(nombre); if(!e) return [];
    return pool.filter(function(x){ return x.nombre !== nombre && (x.patron === e.patron || x.grupo === e.grupo); }).sort(function(a,b){ return (b.patron === e.patron) - (a.patron === e.patron); });
  }

  var DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
  // Orden = prioridad: si el tiempo es corto se quedan los primeros
  var MOLDES = {
    A:["Cuerpo completo A",["rodilla","pecho","remo","bisagra","hombro","abdomen","biceps","pantorrilla"]],
    B:["Cuerpo completo B",["gluteo","jalon","zancada","hombro","abdomen","pecho","triceps","femoral"]],
    C:["Cuerpo completo C",["zancada","remo","pecho","gluteo","lateral","abdomen","biceps","triceps"]],
    S1:["Tren superior A",["pecho","remo","hombro","jalon","biceps","triceps","lateral","abdomen"]],
    S2:["Tren superior B",["jalon","pecho","remo","lateral","triceps","biceps","postura","abdomen"]],
    I1:["Tren inferior A",["rodilla","bisagra","zancada","gluteo","abdomen","pantorrilla","femoral"]],
    I2:["Tren inferior B",["gluteo","zancada","femoral","rodilla","abdomen","pantorrilla","bisagra"]]
  };
  var SEMANA = { 2:[["A",0],["B",3]], 3:[["A",0],["B",2],["C",4]], 4:[["S1",0],["I1",1],["S2",3],["I2",4]], 5:[["S1",0],["I1",1],["C",2],["S2",4],["I2",5]] };
  var ENFOQUE = { "Piernas y glúteos":["gluteo","zancada"], "Pecho y brazos":["pecho","biceps","triceps"], "Espalda":["jalon","remo"], "Abdomen":["abdomen"] };
  // Cuando una zona lesionada deja un patrón vacío, se cubre con otro que no la toque
  var SUPLENTES = ["gluteo","femoral","abdomen","postura","remo","jalon","lateral","pecho","biceps","triceps","pantorrilla","rodilla"];

  function lugar(r){ return { "Gimnasio con todo el equipo":"G", "Gimnasio básico":"B", "Casa con pesas":"P" }[r.lugar_entreno] || "N"; }
  function lesiones(r){ return (r.lesiones||[]).filter(function(x){ return !/^Ningun/.test(x); }); }
  function nivel(r){ return { "Menos de 1 año":1, "Más de 1 año":2 }[r.experiencia_gym] || 0; }
  function flexNivel(r){ return { "1 a 5":1, "6 a 15":2, "Más de 15":2 }[r.flexiones] || (r.flexiones ? 0 : nivel(r) ? 2 : 1); }

  function disponibles(r){
    var d = lugar(r), les = lesiones(r), n = nivel(r), f = flexNivel(r), suave = conCuidado(r);
    return EJERCICIOS.filter(function(e){
      if(e.donde.indexOf(d) < 0 || (r.sin_aparatos||[]).indexOf(e.aparato) >= 0) return false;
      if(e.niv > (suave ? 0 : n)) return false;
      if(e.flex != null && e.flex !== f) return false;
      return !e.cuida.some(function(z){ return les.indexOf(z) >= 0; });
    });
  }
  function descartados(r){
    var les = lesiones(r), d = lugar(r);
    return EJERCICIOS.filter(function(e){ return e.donde.indexOf(d) >= 0 && e.cuida.some(function(z){ return les.indexOf(z) >= 0; }); }).length;
  }

  // ── SALUD ────────────────────────────────────────────────
  function salud(r){ return (r.condiciones_medicas||[]).filter(function(x){ return !/^Ningun/.test(x); }); }
  function alto(r){ return salud(r).some(function(x){ return /pecho|corazón/i.test(x); }); }
  function conCuidado(r){ return salud(r).length > 0 || +r.edad >= 65; }

  // ── RUTINA ───────────────────────────────────────────────
  function dosis(r, i){
    var n = nivel(r), suave = conCuidado(r), obj = r.objetivos, d;
    if(obj === "Mejorar fuerza" && n > 0 && !suave) d = i < 2 ? { s:4, a:5, b:6, d:120 } : { s:3, a:8, b:10, d:75 };
    else if(obj === "Ganar músculo") d = i < 2 ? { s:n ? 4 : 3, a:8, b:10, d:90 } : { s:3, a:10, b:12, d:60 };
    else if(obj === "Perder grasa") d = { s:3, a:10, b:12, d:60 };
    else d = { s:3, a:10, b:12, d:60 };
    if(suave) d = { s:2, a:10, b:12, d:75 };
    // Con poco tiempo se recorta el descanso, no los ejercicios
    var t = parseInt(r.duracion_sesion,10) || 45;
    if(t <= 20) d = { s:2, a:d.a, b:d.b, d:Math.min(d.d, 45) };
    else if(t <= 30) d = { s:Math.min(d.s, 3), a:d.a, b:d.b, d:Math.min(d.d, 75) };
    return d;
  }
  function minutos(ejs){ // 40 s por serie + descanso + 45 s para acomodarse, y 4 min de calentamiento
    return 4 + ejs.reduce(function(t,e){ return t + (e.series*(40 + e.descanso_seg) - e.descanso_seg + 45)/60; }, 0);
  }
  function rutina(r, id, hoy){
    var n = Math.min(5, Math.max(2, parseInt(r.dias_disponibles,10) || 3)), tope = parseInt(r.duracion_sesion,10) || 45;
    var pool = disponibles(r), usos = {}, extra = ENFOQUE[r.enfoque] || [], ini = ((hoy || new Date()).getDay() + 6) % 7;
    var dias = SEMANA[n].map(function(par, k){
      var m = MOLDES[par[0]], orden = m[1].slice(), ya = {}, ejs = [];
      // El enfoque va segundo, cuando todavía hay energía
      if(extra.length){ var ex = extra[k % extra.length]; orden = orden.filter(function(p){ return p !== ex; }); orden.splice(1, 0, ex); }
      orden = orden.concat(SUPLENTES, extra);
      for(var i=0; i<orden.length && ejs.length < 8; i++){
        var c = pool.filter(function(e){ return e.patron === orden[i] && !ya[e.nombre]; });
        if(!c.length) continue;
        // El menos usado en la semana; a igualdad, el primero de la lista
        c.sort(function(a,b){ return (usos[a.nombre]||0) - (usos[b.nombre]||0); });
        var e = c[0], d = dosis(r, ejs.length);
var it = item(e, r, ejs.length);
        if(ejs.length >= 3 && minutos(ejs.concat(it)) > tope) break;
        ejs.push(it); ya[e.nombre] = 1; usos[e.nombre] = (usos[e.nombre]||0) + 1;
      }
      return { numero:k+1, nombre:m[0], dia_semana:DIAS[(ini + par[1]) % 7], tipo:"fuerza", ejercicios:ejs, minutos:Math.round(minutos(ejs)) };
    });
    return { id:id, nombre:({ "Perder grasa":"Perder grasa", "Ganar músculo":"Ganar músculo", "Mejorar fuerza":"Más fuerza" }[r.objetivos] || "Energía y salud") + " · " + n + " días",
      descripcion:"Hecha con tus respuestas.", objetivo:r.objetivos, nivel:["principiante","intermedio","avanzado"][nivel(r)], duracion_semanas:8, mesociclo:"", dias:dias };
  }

  // ── COMIDA ───────────────────────────────────────────────
  // Por 100 g ya cocido: kcal, proteína, carbohidratos, grasa (valores redondeados de tablas USDA)
  var F = {
    arroz:["Arroz cocido",130,2.7,28,0.3], quinua:["Quinua cocida",120,4.4,21,1.9], papa:["Papa cocida",87,1.9,20,0.1], yuca:["Yuca cocida",160,1.4,38,0.3],
    verde:["Plátano verde cocido",116,0.8,31,0.2], choclo:["Choclo cocido",96,3.4,21,1.5], camote:["Camote cocido",86,1.6,20,0.1],
    avena:["Avena en hojuelas",389,17,66,7,"gluten"], pan:["Pan integral",247,13,41,3.4,"gluten",30,"rebanada"],
    lenteja:["Lentejas cocidas",116,9,20,0.4], frejol:["Fréjol cocido",127,8.7,23,0.5],
    pollo:["Pechuga de pollo a la plancha",165,31,0,3.6,"carne"], res:["Carne de res magra",190,29,0,8,"carne"],
    pescado:["Pescado blanco al vapor",128,26,0,2.7,"mar"], atun:["Atún en agua",116,26,0,0.8,"mar"], camaron:["Camarón cocido",99,24,0.2,0.3,"mar"],
    huevo:["Huevo",148,12.6,1,10,"huevo",50,"unidad"], queso:["Queso fresco",265,18,3,20,"lacteos"], yogur:["Yogur griego natural",73,10,4,2,"lacteos"], leche:["Leche semidescremada",50,3.3,4.8,2,"lacteos"],
    tofu:["Tofu firme",144,17,3,9,"soya"], mani:["Maní sin sal",567,26,16,49,"nueces"], aguacate:["Aguacate",160,2,8.5,14.7], aceite:["Aceite de oliva",884,0,0,100],
    guineo:["Guineo",89,1.1,23,0.3], papaya:["Papaya",43,0.5,11,0.3], manzana:["Manzana",52,0.3,14,0.2], ensalada:["Ensalada fresca",20,1,4,0.2], brocoli:["Brócoli cocido",35,2.4,7,0.4]
  };
  // [nombre, proteínas, carbohidratos, fijos] — las dos primeras se ajustan a cada persona
  var COMIDAS = {
    Desayuno:[
      ["Huevos con pan y aguacate",{huevo:100},{pan:60},{aguacate:40,papaya:150}],
      ["Tigrillo ligero",{huevo:100,queso:20},{verde:150},{papaya:150}],
      ["Avena con yogur y guineo",{yogur:170},{avena:45},{guineo:100}],
      ["Sánduche de pollo",{pollo:80},{pan:60},{ensalada:60,manzana:150}],
      ["Yogur con quinua y fruta",{yogur:200},{quinua:120},{papaya:150,mani:10}],
      ["Verde con fréjol y aguacate",{frejol:150},{verde:120},{aguacate:40,papaya:100}],
      ["Quinua tibia con guineo",{},{quinua:200},{guineo:100}],
      ["Tofu revuelto con papa",{tofu:150},{papa:150},{ensalada:80}],
      ["Omelette de queso con pan",{huevo:100,queso:20},{pan:60},{manzana:150}],
      ["Avena con leche y manzana",{leche:250},{avena:50},{manzana:150,mani:10}],
      ["Tostadas con queso y papaya",{queso:45},{pan:60},{papaya:200}],
      ["Choclo con huevo y queso",{huevo:50,queso:25},{choclo:150},{papaya:150}],
      ["Pan con atún y aguacate",{atun:90},{pan:60},{aguacate:40,ensalada:60}],
      ["Avena con guineo y maní",{},{avena:55},{guineo:100,mani:15}] ],
    Almuerzo:[
      ["Pollo con arroz y menestra",{pollo:130},{arroz:150,lenteja:80},{ensalada:120,aceite:5}],
      ["Encebollado casero",{atun:140},{yuca:180},{ensalada:120,aceite:5}],
      ["Carne con papas y ensalada",{res:130},{papa:250},{ensalada:150,aceite:5}],
      ["Pescado con verde y ensalada",{pescado:160},{verde:170},{ensalada:150,aguacate:40}],
      ["Lentejas con arroz y huevo",{huevo:100},{arroz:120,lenteja:150},{ensalada:120}],
      ["Tofu con quinua y verduras",{tofu:170},{quinua:180},{brocoli:120,aceite:5}],
      ["Arroz con fréjol y aguacate",{frejol:200},{arroz:130},{ensalada:120,aguacate:50}],
      ["Quinua con lentejas",{lenteja:200},{quinua:150},{ensalada:120,aceite:7}],
      ["Seco de pollo con arroz",{pollo:130},{arroz:160},{ensalada:120,aguacate:40}],
      ["Arroz con camarón",{camaron:150},{arroz:170},{ensalada:120,aceite:7}],
      ["Carne con arroz y fréjol",{res:120},{arroz:130,frejol:80},{ensalada:120}],
      ["Pollo con quinua y brócoli",{pollo:130},{quinua:190},{brocoli:150,aceite:5}],
      ["Pescado con yuca",{pescado:160},{yuca:160},{ensalada:150,aceite:7}],
      ["Pollo al horno con papa",{pollo:140},{papa:260},{ensalada:150,aceite:7}] ],
    Merienda:[
      ["Pollo con camote y brócoli",{pollo:120},{camote:200},{brocoli:150,aceite:5}],
      ["Ensalada de atún con papa",{atun:130},{papa:200},{ensalada:150,aceite:7}],
      ["Tortilla de huevo con papa",{huevo:150},{papa:150},{ensalada:150}],
      ["Camarones con arroz",{camaron:150},{arroz:140},{ensalada:150,aceite:7}],
      ["Carne con choclo y ensalada",{res:110},{choclo:150},{ensalada:150}],
      ["Tofu salteado con arroz",{tofu:150},{arroz:130},{brocoli:150}],
      ["Sopa de lentejas y papa",{lenteja:220},{papa:130},{ensalada:100,aceite:7}],
      ["Fréjol con quinua y brócoli",{frejol:180},{quinua:120},{brocoli:150,aguacate:40}],
      ["Pescado con camote",{pescado:140},{camote:180},{brocoli:150,aceite:5}],
      ["Wrap abierto de pollo",{pollo:110},{pan:60},{ensalada:150,aguacate:40}],
      ["Ensalada de pollo y choclo",{pollo:120},{choclo:140},{ensalada:180,aceite:5}],
      ["Huevos con verde",{huevo:100},{verde:130},{ensalada:150}],
      ["Papa con queso y ensalada",{queso:45},{papa:220},{ensalada:180}],
      ["Carne salteada con arroz",{res:110},{arroz:130},{brocoli:150}] ],
    Snack:[
      ["Yogur con guineo",{yogur:150},{guineo:100},{}],
      ["Choclo con queso",{queso:25},{choclo:120},{}],
      ["Huevo cocido y fruta",{huevo:50},{manzana:150},{}],
      ["Pan con queso",{queso:25},{pan:30},{}],
      ["Guineo con maní",{},{guineo:110},{mani:15}],
      ["Choclo tierno y papaya",{},{choclo:130},{papaya:150}],
      ["Guineo y manzana",{},{guineo:100,manzana:100},{}],
      ["Yogur con manzana y maní",{yogur:150},{manzana:100},{mani:8}],
      ["Tostada con aguacate",{},{pan:30},{aguacate:50}],
      ["Papaya con yogur",{yogur:130},{papaya:200},{}] ]
  };
  var MAX = { arroz:350, quinua:350, papa:500, yuca:350, verde:350, choclo:350, camote:450, avena:110, pan:180, lenteja:320, frejol:320, pollo:260, res:240, pescado:300, atun:260, camaron:300, huevo:200, queso:70, yogur:350, tofu:320, guineo:260, manzana:300 };
  var EVITA = { "Gluten":"gluten", "Lácteos":"lacteos", "Mariscos y pescado":"mar", "Huevo":"huevo", "Maní y frutos secos":"nueces", "Soya":"soya", "Carne y pollo":"carne" };

  function suma(lista, i){ return Object.keys(lista).reduce(function(t,k){ return t + F[k][i]*lista[k]/100; }, 0); }
  function redondo(k, g){ var u = F[k][6]; g = Math.min(MAX[k]||999, g); return u ? Math.max(1, Math.round(g/u))*u : g < 20 ? Math.max(5, Math.round(g/5)*5) : Math.round(g/10)*10; }
  function escala(l, x){ var o = {}; Object.keys(l).forEach(function(k){ o[k] = redondo(k, l[k]*x); }); return o; }
  function acota(x, a, b){ return Math.min(b, Math.max(a, isFinite(x) ? x : 1)); }
  function porcion(c, kcal, prot, ver){
    var P = c[1], C = c[2], V = c[3], Kv = suma(V,1), Pv = suma(V,2);
    var Kp = suma(P,1), Pp = suma(P,2), Kc = suma(C,1), Pc = suma(C,2), a = 1, b = 1;
    if(Kp){ a = acota(((prot-Pv)*Kc - (kcal-Kv)*Pc) / (Pp*Kc - Kp*Pc), 0.5, 2.4); }
    P = escala(P, a);
    b = acota((kcal - Kv - suma(P,1)) / Kc, 0.35, 3); C = escala(C, b);
    // Lo que falte o sobre se corrige con la proteína, ya con los redondeos hechos
    if(Kp && Math.abs(kcal - Kv - suma(P,1) - suma(C,1)) > kcal*0.08) P = escala(c[1], acota((kcal - Kv - suma(C,1)) / Kp, 0.5, 2.6));
    var als = [P,C,V].reduce(function(t,l){ return t.concat(Object.keys(l).map(function(k){
      var f = F[k], g = l[k], n = f[6] ? g/f[6] : 0;
      return { nombre:k === "ensalada" && ver && ver.length ? f[0] + " sin " + ver.join(" ni ") : f[0], cantidad:n ? n + " " + f[7] + (n > 1 ? (f[7] === "unidad" ? "es" : "s") : "") : g + " g", calorias:Math.round(f[1]*g/100), proteina:Math.round(f[2]*g/100), carbos:Math.round(f[3]*g/100), grasas:Math.round(f[4]*g/100) };
    })); }, []);
    return { nombre:c[0], alimentos:als, calorias_total:als.reduce(function(t,x){ return t + x.calorias; }, 0) };
  }
  // ── ENCUESTA DE COMIDA ── lo que dice la persona y qué hace con el menú
  var GUSTO = { "Pollo":["pollo"], "Carne de res":["res"], "Pescado":["pescado"], "Atún":["atun"], "Camarón":["camaron"], "Huevo":["huevo"], "Queso y yogur":["queso","yogur","leche"], "Lenteja y fréjol":["lenteja","frejol"], "Tofu":["tofu"],
    "Arroz":["arroz"], "Papa":["papa"], "Verde":["verde"], "Yuca":["yuca"], "Camote":["camote"], "Quinua":["quinua"], "Choclo":["choclo"], "Pan":["pan"], "Avena":["avena"] };
  var ESTILO = { "Sin carnes rojas":["res"], "Pescado sí, carnes no":["res","pollo"], "Vegetariano":["res","pollo","pescado","atun","camaron"], "Vegano":["res","pollo","pescado","atun","camaron","huevo","queso","yogur","leche"] };
  var LENTO = { res:1, pescado:1, yuca:1, camote:1, papa:1, lenteja:1, frejol:1, quinua:1, brocoli:1 };
  function claves(c){ return Object.keys(c[1]).concat(Object.keys(c[2]), Object.keys(c[3])); }
  function permitida(c, no, sin){ return claves(c).every(function(k){ return no.indexOf(F[k][5]) < 0 && (sin||[]).indexOf(k) < 0; }); }
  var REPARTO = {
    3:[["Desayuno","07:30",.30],["Almuerzo","13:00",.40],["Merienda","19:30",.30]],
    4:[["Desayuno","07:30",.26],["Almuerzo","13:00",.36],["Snack","16:30",.11],["Merienda","19:30",.27]],
    5:[["Desayuno","07:30",.22],["Snack","10:30",.12],["Almuerzo","13:00",.32],["Snack","16:30",.10],["Merienda","19:30",.24]] };
  function plan(r, o, id){
    if(!o.kcal || conSaludSinComida(r)) return null;
    var q = r.comida || {}, no = (r.alergias||[]).map(function(x){ return EVITA[x]; }).filter(Boolean), sin = (ESTILO[q.estilo] || []).slice(), g0 = q.gustos || {}, quita = g0.no || [], fav = g0.platos || [];
    // Lo que escribió: si el alimento es la base del plato, sale el plato; si es un acompañante, solo sale el acompañante. Una alergia lo saca siempre
    sin = sin.concat(g0.alergia || []); no = no.concat((g0.alergia||[]).map(function(k){ return F[k][5]; }).filter(Boolean));
    function sirve(c){ return (g0.noPlatos||[]).indexOf(c[0]) < 0 && !Object.keys(c[1]).concat(Object.keys(c[2])).some(function(k){ return quita.indexOf(k) >= 0; }); }
    function arregla(c){ var v = {}, falta = 0; Object.keys(c[3]).forEach(function(k){ if(quita.indexOf(k) < 0) v[k] = c[3][k]; else falta = 1; }); return falta ? [c[0].replace(/ y (ensalada|aguacate|brócoli|maní|papaya|guineo|manzana)$/i, function(t, x){ return quita.map(function(k){ return F[k][0].split(" ")[0].toLowerCase(); }).indexOf(x.toLowerCase()) >= 0 ? "" : t; }), c[1], c[2], v] : c; }
    var gusta = (g0.si||[]).concat( (q.proteinas||[]).concat(q.acompanan||[]).reduce(function(t,x){ return t.concat(GUSTO[x]||[]); }, []));
    var reparto = REPARTO[parseInt(q.comidas,10)] || REPARTO[o.kcal > 2500 ? 5 : 4], vistos = 0;
    var comidas = reparto.map(function(x, slot){
      var c = COMIDAS[x[0]].filter(function(c){ return permitida(c, no, sin) && sirve(c); }).map(arregla);
      var ops = c.map(function(q){ return porcion(q, o.kcal*x[2], o.prot*x[2], g0.noVer); });
      function error(p){ var pr = p.alimentos.reduce(function(t,a){ return t + a.proteina; }, 0); return Math.abs(p.calorias_total/(o.kcal*x[2]) - 1) + Math.max(0, 1 - pr/(o.prot*x[2]))*0.6; }
      ops = ops.map(function(p,i){
        var ks = Object.keys(c[i][1]).concat(Object.keys(c[i][2])), g = 0;
        if(gusta.length) ks.forEach(function(k){ g += gusta.indexOf(k) >= 0 ? 0.12 : -0.25; });
        if(q.cocina === "10 minutos" && x[0] !== "Snack") ks.forEach(function(k){ if(LENTO[k]) g -= 0.15; });
        if(fav.indexOf(p.nombre) >= 0) g += 9;
        return { p:p, e:error(p) - g, fav:fav.indexOf(p.nombre) >= 0, si:gusta.indexOf(Object.keys(c[i][1])[0]) >= 0, k:Object.keys(c[i][1])[0] || Object.keys(c[i][2])[0], i:i };
      }).sort(function(a,b){ return a.e - b.e || a.i - b.i; });
      var suyas = ops.filter(function(y){ return y.si || y.fav; });
      if((q.proteinas||[]).length){
        // Fuera las proteínas que no marcó, mientras queden al menos 3 platos
        var ajena = Object.keys(GUSTO).slice(0, 9).reduce(function(t,z){ return q.proteinas.indexOf(z) < 0 ? t.concat(GUSTO[z]) : t; }, []);
        var bien = ops.filter(function(y){ return y.fav || !Object.keys(c[y.i][1]).some(function(k){ return ajena.indexOf(k) >= 0; }); });
        ops = suyas.length >= 4 ? suyas : bien.length >= 3 ? bien : ops;
      }
      ops = ops.slice(0, 10);
      // Se ordenan para que la misma proteína no salga dos días seguidos
      var fila = [], n = ops.length, giro = (x[0] === "Snack" ? vistos++ * 3 : slot * 2);
      while(ops.length){ var ant = fila.length ? fila[fila.length-1].k : "", j = ops.findIndex(function(y){ return y.k !== ant; }); fila.push(ops.splice(j < 0 ? 0 : j, 1)[0]); }
      fila = fila.map(function(y){ return y.p; });
      return { hora:x[1], nombre:x[0], opciones:n ? fila.slice(giro % n).concat(fila.slice(0, giro % n)) : [] };
    }).filter(function(c){ return c.opciones.length; });
    var g = Math.round(o.kcal*0.28/9);
    return { id:id, nombre:"Tu comida · " + o.kcal + " kcal", objetivo:r.objetivos, calorias_objetivo:o.kcal,
      macros:{ proteina:o.prot, grasas:g, carbohidratos:Math.round((o.kcal - o.prot*4 - g*9)/4) }, descripcion:"Un plato distinto cada día.", suplementos:[], comidas:comidas };
  }
  function conSaludSinComida(r){ return salud(r).length > 0; }

  // ── POR QUÉ ── cada razón sale de una respuesta suya y de lo que el plan trae de verdad
  function junta(l){ l = l.map(function(x){ return x.toLowerCase(); }); return l.length > 1 ? l.slice(0,-1).join(", ") + (/^h?i/.test(l[l.length-1]) ? " e " : " y ") + l[l.length-1] : l[0] || ""; }
  function porqueRutina(r, ru){
    var l = [], ds = (ru.dias||[]).filter(function(d){ return d.tipo !== "descanso"; }), n = ds.length, e = (ds[0]||{ejercicios:[]}).ejercicios[0] || {}, les = lesiones(r);
    if(conCuidado(r)) l.push(["Va suave", "Pocas series y más descanso, por tu edad o por lo que marcaste en tu salud."]);
    else {
      var reps = /segundo/.test(e.repeticiones||"") ? "" : " Empiezas con " + e.series + " series de " + String(e.repeticiones||"").replace(/\s*[-–]\s*/, " a ").replace(/ repeticiones.*/, "") + " repeticiones.";
      l.push({ "Perder grasa":["Quieres perder grasa", "La fuerza cuida tu músculo mientras bajas de peso." + reps], "Ganar músculo":["Quieres ganar músculo", "Trabajas cada músculo varias veces por semana y subes el peso poco a poco." + reps],
        "Mejorar fuerza":["Quieres más fuerza", "Los ejercicios grandes van primero, cuando estás fresco." + reps] }[r.objetivos] || ["Quieres más energía", "Trabajas todo el cuerpo sin terminar agotado." + reps]);
    }
    l.push(["Tienes " + n + " días", n <= 3 ? "Cada día entrenas el cuerpo completo. Si faltas uno, ningún músculo se queda sin trabajar." : "Un día va la parte de arriba y otro la de abajo. Una descansa mientras la otra trabaja."]);
    l.push(["Tienes " + (parseInt(r.duracion_sesion,10)||45) + " minutos", /^Casa/.test(r.lugar_entreno||"") ? "Entra en tu tiempo y se hace en casa" + (lugar(r) === "N" ? ", sin comprar nada." : " con tus pesas.") : "Entra en tu tiempo y usa lo que hay en tu gimnasio."]);
    if(les.length) l.push(["Te duele: " + junta(les), descartados(r) ? "Quitamos " + descartados(r) + " ejercicios que cargan esa zona." : "Elegimos ejercicios que no cargan esa zona."]);
    if(ENFOQUE[r.enfoque]) l.push(["Quieres trabajar más " + r.enfoque.toLowerCase(), "Eso va casi al principio, cuando todavía tienes energía."]);
    if(!nivel(r) && !conCuidado(r)) l.push(["Estás empezando", "Son ejercicios fáciles de aprender, con video y pasos."]);
    return l;
  }
  function porqueComida(r, pl, gasto){
    var l = [], q = r.comida || {}, k = +pl.calorias_objetivo, usa = {}, no = (r.alergias||[]).filter(function(x){ return EVITA[x]; });
    pl.comidas.forEach(function(c){ c.opciones.forEach(function(o){ o.alimentos.forEach(function(a){ usa[a.nombre] = 1; }); }); });
    var gusta = (q.proteinas||[]).concat(q.acompanan||[]).filter(function(x){ return (GUSTO[x]||[]).some(function(y){ return usa[F[y][0]]; }); });
    var d = gasto ? Math.round((k/gasto - 1)*100) : 0;
    l.push([k.toLocaleString("es-EC") + " calorías al día", !gasto ? "Calculadas con tu peso, altura, edad y actividad." : d <= -3 ? "Gastas unas " + (Math.round(gasto/10)*10).toLocaleString("es-EC") + ". Comes " + -d + " % menos para bajar despacio." : d >= 3 ? "Es un " + d + " % más de lo que gastas, para construir músculo." : "Es lo que gastas en un día, para mantenerte."]);
    if(pl.macros && pl.macros.proteina) l.push([pl.macros.proteina + " g de proteína", r.objetivos === "Perder grasa" ? "Para bajar grasa y no músculo." : "Es lo que tu músculo necesita para recuperarse."]);
    if(gusta.length) l.push(["Lo que te gusta", "Hay platos con " + junta(gusta) + "."]);
    var gu = q.gustos || {}, fuera = no.concat((gu.no||[]).map(function(k){ return F[k][0].split(" ")[0]; }), gu.noVer||[]);
    if(fuera.length || (q.estilo && ESTILO[q.estilo])) l.push(["Lo que no comes", (fuera.length ? "Sin " + junta(fuera) + ". " : "") + (ESTILO[q.estilo] ? ({ "Vegetariano":"Menú vegetariano", "Vegano":"Menú vegano" }[q.estilo] || q.estilo) + "." : "")]);
    if((gu.platos||[]).length) l.push(["Pediste " + junta(gu.platos), "Lo pusimos en tu menú, con tu porción."]);
    if(q.cocina === "10 minutos") l.push(["Tienes 10 minutos para cocinar", "Damos prioridad a los platos rápidos."]);
    return l;
  }
  // «3 huevos, 1 rebanada de pan integral»
  function texto(als){ return (als||[]).map(function(a){ var c = String(a.cantidad||"").trim(), n = String(a.nombre||"").toLowerCase(), u = c.match(/^(\d+) unidad(es)?$/); return u ? u[1] + " " + n + (+u[1] > 1 && /[aeo]$/.test(n) ? "s" : "") : c ? c + " de " + n : n; }).join(", "); }
  function porqueHTML(l){ return "<ul class='pq'>" + l.map(function(x){ return "<li><b>" + x[0] + "</b>" + x[1].trim() + "</li>"; }).join("") + "</ul>"; }

  // ── PROGRESIÓN ───────────────────────────────────────────
  // Qué poner hoy según lo que hizo la última vez. Doble progresión: primero suben
  // las repeticiones; al completar el tope en todas las series, sube el peso.
  function siguiente(ej, prev){
    var m = String(ej.repeticiones||"").match(/(\d+)\s*[-–]\s*(\d+)/);
    if(!m || !prev || !prev.length) return null;
    var a = +m[1], b = +m[2], seg = /segundo/.test(ej.repeticiones), kg = Math.max.apply(null, prev.map(function(s){ return +s.kg||0; }));
    var todas = prev.length >= (ej.series||1), min = Math.min.apply(null, prev.map(function(s){ return +s.reps||0; }));
    if(todas && min >= b && kg > 0){
      var paso = /Cuádriceps|Glúteos|Isquio/.test(ej.grupo||"") && kg >= 40 ? 5 : kg < 10 ? 1 : 2.5;
      return { kg:kg + paso, reps:a, texto:"Subimos " + String(paso).replace(".",",") + " kg: la vez pasada lo lograste todo." };
    }
    if(!todas || min < a) return { kg:kg, reps:Math.max(1, Math.min(min || a, a)), texto:"Hoy repetimos igual. Busca completarlo." };
    return { kg:kg, reps:min + (seg ? 5 : 1), texto:seg ? "Hoy 5 segundos más." : "Hoy busca 1 repetición más." };
  }

  window.FITAPP_GEN = { porqueRutina:porqueRutina, porqueComida:porqueComida, porqueHTML:porqueHTML, texto:texto, vale:function(q, no){ var v = ESTILO[q.estilo] || []; return function(x){ return !(GUSTO[x]||[]).every(function(k){ return v.indexOf(k) >= 0 || (no||[]).some(function(a){ return EVITA[a] && EVITA[a] === F[k][5]; }); }); }; }, item:item, porNombre:porNombre, parecidos:parecidos, GUSTO:GUSTO, rutina:rutina, plan:plan, siguiente:siguiente, disponibles:disponibles, descartados:descartados, alto:alto, salud:salud, lesiones:lesiones, conCuidado:conCuidado, nivel:nivel, EJERCICIOS:EJERCICIOS, COMIDAS:COMIDAS, EVITA:EVITA };
})();
