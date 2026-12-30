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
    // patrón, nombre, grupo, donde, cuida, nivel, video, cómo hacerlo, extra
    ["rodilla","Prensa de piernas","Cuádriceps","G",[RO,CA,EB],0,"hl-EJUQ2yuc","Pies al ancho de los hombros. Baja hasta 90° sin despegar la cadera del asiento.","peso"],
    ["rodilla","Sentadilla con barra","Cuádriceps","GB",[RO,EB,CA,HO,CU,TO],1,"dsCuiccYNGs","Pecho arriba, rodillas en línea con los pies. Baja hasta donde mantengas la espalda recta.","peso"],
    ["rodilla","Sentadilla goblet","Cuádriceps","GBP",[RO,CA,TO,MU],0,"dB3TCDQFUtQ","Mancuerna pegada al pecho. Baja entre tus piernas y sube empujando el piso.","peso"],
    ["rodilla","Extensión de cuádriceps","Cuádriceps","G",[RO],0,"DI34ngDC8FU","Sube en 1 segundo, baja en 3. Sin impulso.","peso"],
    ["rodilla","Sentadilla libre","Cuádriceps","NP",[RO,CA,TO],0,"MY7ZE1iBV28","Brazos al frente, peso en todo el pie. Baja lento y sube fuerte."],
    ["rodilla","Sentadilla a la silla","Cuádriceps","NPB",[RO],0,"I63oel2pBKM","Toca la silla sin dejarte caer y sube. Más alta la silla, más fácil."],
    ["zancada","Zancadas con mancuernas","Cuádriceps","GBP",[RO,CA,TO],0,"-iGRWD09Jn8","Paso largo, tronco recto. La rodilla de atrás casi toca el piso. Reps por pierna.","peso"],
    ["zancada","Zancada hacia atrás","Cuádriceps","NP",[RO,CA,TO],0,"wF96HPOuf7E","Paso atrás y baja recto. Agárrate de una pared si pierdes el equilibrio. Reps por pierna."],
    ["zancada","Sentadilla búlgara","Glúteos","GBPN",[RO,CA,TO],1,"K-6DG1hcHzU","Pie de atrás sobre una banca. Baja recto y empuja con el talón. Reps por pierna."],
    ["zancada","Subida al escalón","Glúteos","NPB",[RO,TO],0,"tLOhKheqPN8","Escalón firme. Sube con el talón, sin impulsarte con el pie de abajo. Reps por pierna."],
    ["bisagra","Peso muerto rumano con barra","Isquiotibiales","GB",[EB,MU],1,"BJgFG614Ljs","Lleva la cadera atrás con la espalda recta. Barra pegada a las piernas.","peso"],
    ["bisagra","Peso muerto rumano con mancuernas","Isquiotibiales","GBP",[EB,MU],0,"yxLk9X5C7RU","Rodillas apenas dobladas, cadera atrás, espalda recta. Siente estirar la parte de atrás del muslo.","peso"],
    ["bisagra","Peso muerto con mochila","Isquiotibiales","N",[EB,MU],0,"eEFw05wsO9s","Mochila con libros. Cadera atrás, espalda recta, mochila pegada a las piernas.","peso"],
    ["femoral","Curl femoral acostado","Isquiotibiales","G",[],0,"9xbBr5Ytl8c","Cadera pegada a la banca. Sube rápido, baja lento.","peso"],
    ["gluteo","Hip thrust con barra","Glúteos","GB",[CA,EB],1,"14wE63cK26I","Omóplatos en la banca, mentón al pecho. Aprieta los glúteos 1 segundo arriba.","peso"],
    ["gluteo","Patada de glúteo en polea","Glúteos","GB",[EB,TO],0,"frL1ODvCZWM","Tronco quieto. Lleva el talón atrás sin arquear la espalda. Reps por pierna.","peso"],
    ["gluteo","Puente de glúteos","Glúteos","GBPN",[],0,"NUFvi-gPojg","Pies cerca de la cola. Sube la cadera y aprieta 1 segundo arriba."],
    ["gluteo","Puente a una pierna","Glúteos","PN",[EB,CA],1,"S0oUDi076k8","Una pierna estirada. Sube sin girar la cadera. Reps por pierna."],
    ["gluteo","Abducción de cadera acostado","Glúteos","GBPN",[CA],0,"o6EczVyf8VA","De lado, pierna estirada. Sube despacio sin girar el pie. Reps por pierna."],
    ["pecho","Press de banca con barra","Pecho","GB",[HO,MU],1,"xxVztNVtoSE","Omóplatos juntos. Baja la barra al medio del pecho. Pide ayuda si vas pesado.","peso"],
    ["pecho","Press inclinado con mancuernas","Pecho","GB",[HO,MU],0,"qhKStczz27Q","Banca a 30°. Codos a unos 45° del cuerpo.","peso"],
    ["pecho","Aperturas en máquina","Pecho","G",[HO],0,"Om6ABTzZrQY","Codos apenas doblados. Junta las manos como en un abrazo.","peso"],
    ["pecho","Press de pecho en el suelo","Pecho","P",[MU],0,"UiW_Ygc3P8k","Acostado en el piso. Baja hasta que los brazos toquen el suelo y empuja.","peso"],
    ["pecho","Flexiones en la pared","Pecho","GBPN",[HO,MU],0,"_ifxX0U-xrM","Cuerpo recto como tabla. Aleja los pies para hacerlo más difícil.","flex0"],
    ["pecho","Flexiones con manos elevadas","Pecho","GBPN",[HO,MU],0,"uCTbmCjiF7Y","Manos en una mesa o banca firme. Cuerpo recto, pecho al borde.","flex1"],
    ["pecho","Flexiones de rodillas","Pecho","GBPN",[HO,MU,RO],0,"QjN9gIpaOAQ","Recto de rodillas a cabeza. Baja el pecho, no la cadera.","flex1"],
    ["pecho","Flexiones","Pecho","GBPN",[HO,MU],0,"5HL5WY0WVJQ","Manos bajo los hombros, abdomen firme, pecho casi al piso.","flex2"],
    ["hombro","Press de hombro en máquina","Hombros","G",[HO,CU],0,"A20O8ZMn190","Espalda pegada al respaldo. Sube sin bloquear los codos.","peso"],
    ["hombro","Press de hombro con mancuernas","Hombros","GBP",[HO,CU,MU,EB],0,"GELRUlUSxeI","Sentado o de pie, abdomen firme. Empuja hacia arriba sin arquear la espalda.","peso"],
    ["hombro","Flexiones en pica","Hombros","N",[HO,CU,MU],2,"f-y4Z2gCmLg","Cadera arriba, forma una V. Baja la cabeza entre las manos.","flex2"],
    ["lateral","Elevaciones laterales","Hombros","GBP",[HO,CU],0,"OCoQIC9ojAA","Sube hasta la altura del hombro con los codos apenas doblados.","peso"],
    ["lateral","Pájaros con mancuernas","Hombros","GBP",[HO,EB,CU],0,"OpHqGI6A1bY","Tronco inclinado, espalda recta. Abre los brazos juntando los omóplatos.","peso"],
    ["lateral","Elevaciones laterales con botellas","Hombros","N",[HO,CU],0,"NX4twx9uRok","Una botella llena en cada mano. Sube hasta el hombro, baja lento."],
    ["postura","Ángeles en la pared","Espalda","GBPN",[],0,"c9hHcb5tk9E","Espalda y brazos contra la pared. Sube y baja los brazos hasta donde no duela."],
    ["jalon","Jalón al pecho","Espalda","GB",[HO,MU],0,"oLQj4fySWQQ","Pecho arriba. Lleva la barra a la clavícula bajando los codos.","peso"],
    ["jalon","Dominadas asistidas","Espalda","G",[HO,MU],0,"EnaADJvdHlM","Más peso en la máquina, más ayuda. Sube el pecho a la barra."],
    ["jalon","Pullover con mancuerna","Espalda","P",[HO,EB],0,"NfCTdUmWYx0","Brazos casi rectos. Baja la mancuerna detrás de la cabeza y regresa con la espalda.","peso"],
    ["jalon","Superman","Espalda","NP",[EB,CU],0,"7p4l-KnxxaY","Boca abajo. Levanta pecho y piernas poco, aguanta 2 segundos."],
    ["remo","Remo sentado en polea","Espalda","GB",[MU],0,"JtTusrYzAos","Espalda recta. Lleva el agarre al ombligo juntando los omóplatos.","peso"],
    ["remo","Remo con barra","Espalda","GB",[EB,MU],1,"12AQkpfSN9E","Tronco inclinado y quieto. Lleva la barra al ombligo.","peso"],
    ["remo","Remo con mancuerna","Espalda","GBP",[MU],0,"-NcnNvxKnFc","Apoya una mano. Lleva el codo hacia la cadera. Reps por brazo.","peso"],
    ["remo","Remo con mochila","Espalda","N",[MU,EB],0,"h1WBkphGkN0","Mochila con peso, tronco inclinado. Lleva la mochila al ombligo.","peso"],
    ["biceps","Curl con barra","Bíceps","GB",[MU],0,"PY9QylAMtyE","Codos pegados al cuerpo. Sube sin balancearte.","peso"],
    ["biceps","Curl alterno con mancuernas","Bíceps","GBP",[MU],0,"OLF39uJo9YM","Gira la palma hacia arriba al subir. Baja lento. Reps por brazo.","peso"],
    ["biceps","Curl martillo","Bíceps","GBP",[MU],0,"RHdacbwKbTo","Palmas mirándose. Codos quietos.","peso"],
    ["biceps","Curl con mochila","Bíceps","N",[MU],0,"w8RveOmDrao","Agarra la mochila del asa. Codos quietos, baja en 3 segundos.","peso"],
    ["triceps","Extensión de tríceps en polea","Tríceps","GB",[MU],0,"cGEPFQ99pyQ","Codos pegados al cuerpo. Estira del todo abajo.","peso"],
    ["triceps","Press francés","Tríceps","GB",[MU,HO],1,"PTO862T8U7Y","Codos apuntando al techo. Baja la barra hacia la frente, lento.","peso"],
    ["triceps","Tríceps con mancuerna sobre la cabeza","Tríceps","GBP",[MU,HO,CU],0,"EmhtA32fmcU","Una mancuerna con las dos manos. Codos cerca de la cabeza.","peso"],
    ["triceps","Fondos en banco","Tríceps","PN",[HO,MU],0,"EZSjDiiTi2o","Silla firme contra la pared. Cadera cerca del borde, baja hasta 90°."],
    ["abdomen","Plancha","Abdomen","GBPN",[HO,CU],0,"hAqEhJb9oDs","Antebrazos en el piso, glúteos apretados, sin hundir la cadera.","seg"],
    ["abdomen","Bicho muerto","Abdomen","GBPN",[],0,"XkTtXA3-IqU","Boca arriba, brazos y piernas al aire. Baja brazo y pierna contrarios sin despegar la espalda del piso."],
    ["abdomen","Perro pájaro","Abdomen","GBPN",[RO,MU],0,"O1HWwhYmQGE","En cuatro apoyos. Estira brazo y pierna contrarios, aguanta 2 segundos."],
    ["abdomen","Plancha lateral","Abdomen","GBPN",[HO,CU],1,"qPtIWsI0Fws","Codo bajo el hombro, cadera arriba. Segundos por lado.","seg"],
    ["abdomen","Elevación de rodillas colgado","Abdomen","G",[HO,MU,EB],2,"ATdaJ6WgVco","Sube las rodillas al pecho sin balancearte."],
    ["pantorrilla","Elevación de talones","Pantorrillas","GBPN",[TO],0,"xDrezw4UkoE","Al borde de un escalón. Sube del todo, baja lento."]
  ];
  var EJERCICIOS = LISTA.map(function(x){
    var ex = x[8] || "";
    return { patron:x[0], nombre:x[1], grupo:x[2], donde:x[3], cuida:x[4], niv:x[5], nota:x[7],
      video:x[6] ? "https://www.youtube.com/watch?v=" + x[6] : "", foto:x[6] ? "https://img.youtube.com/vi/" + x[6] + "/mqdefault.jpg" : "",
      peso:ex === "peso", seg:ex === "seg", flex:/^flex/.test(ex) ? +ex.slice(4) : null };
  });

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
      if(e.donde.indexOf(d) < 0) return false;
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
        var it = { id:"g_" + e.nombre.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g,"_"), nombre:e.nombre, grupo:e.grupo, series:d.s,
          repeticiones:e.seg ? (nivel(r) ? "30-45 segundos" : "20-30 segundos") : (e.peso ? d.a + "-" + d.b : Math.max(d.a,8) + "-" + (Math.max(d.b,12) + (e.flex == null ? 3 : 0))),
          descanso_seg:e.seg ? 45 : d.d, nota_tecnica:e.nota, video_url:e.video, foto:e.foto, con_peso:e.peso };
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
      ["Tofu revuelto con papa",{tofu:150},{papa:150},{ensalada:80}] ],
    Almuerzo:[
      ["Pollo con arroz y menestra",{pollo:130},{arroz:150,lenteja:80},{ensalada:120,aceite:5}],
      ["Encebollado casero",{atun:140},{yuca:180},{ensalada:120,aceite:5}],
      ["Carne con papas y ensalada",{res:130},{papa:250},{ensalada:150,aceite:5}],
      ["Pescado con verde y ensalada",{pescado:160},{verde:170},{ensalada:150,aguacate:40}],
      ["Lentejas con arroz y huevo",{huevo:100},{arroz:120,lenteja:150},{ensalada:120}],
      ["Tofu con quinua y verduras",{tofu:170},{quinua:180},{brocoli:120,aceite:5}],
      ["Arroz con fréjol y aguacate",{frejol:200},{arroz:130},{ensalada:120,aguacate:50}],
      ["Quinua con lentejas",{lenteja:200},{quinua:150},{ensalada:120,aceite:7}] ],
    Merienda:[
      ["Pollo con camote y brócoli",{pollo:120},{camote:200},{brocoli:150,aceite:5}],
      ["Ensalada de atún con papa",{atun:130},{papa:200},{ensalada:150,aceite:7}],
      ["Tortilla de huevo con papa",{huevo:150},{papa:150},{ensalada:150}],
      ["Camarones con arroz",{camaron:150},{arroz:140},{ensalada:150,aceite:7}],
      ["Carne con choclo y ensalada",{res:110},{choclo:150},{ensalada:150}],
      ["Tofu salteado con arroz",{tofu:150},{arroz:130},{brocoli:150}],
      ["Sopa de lentejas y papa",{lenteja:220},{papa:130},{ensalada:100,aceite:7}],
      ["Fréjol con quinua y brócoli",{frejol:180},{quinua:120},{brocoli:150,aguacate:40}] ],
    Snack:[
      ["Yogur con guineo",{yogur:150},{guineo:100},{}],
      ["Choclo con queso",{queso:25},{choclo:120},{}],
      ["Huevo cocido y fruta",{huevo:50},{manzana:150},{}],
      ["Pan con queso",{queso:25},{pan:30},{}],
      ["Guineo con maní",{},{guineo:110},{mani:15}],
      ["Choclo tierno y papaya",{},{choclo:130},{papaya:150}],
      ["Guineo y manzana",{},{guineo:100,manzana:100},{}] ]
  };
  var MAX = { arroz:350, quinua:350, papa:500, yuca:350, verde:350, choclo:350, camote:450, avena:110, pan:180, lenteja:320, frejol:320, pollo:260, res:240, pescado:300, atun:260, camaron:300, huevo:200, queso:70, yogur:350, tofu:320, guineo:260, manzana:300 };
  var EVITA = { "Gluten":"gluten", "Lácteos":"lacteos", "Mariscos y pescado":"mar", "Huevo":"huevo", "Maní y frutos secos":"nueces", "Soya":"soya", "Carne y pollo":"carne" };

  function suma(lista, i){ return Object.keys(lista).reduce(function(t,k){ return t + F[k][i]*lista[k]/100; }, 0); }
  function redondo(k, g){ var u = F[k][6]; g = Math.min(MAX[k]||999, g); return u ? Math.max(1, Math.round(g/u))*u : g < 20 ? Math.max(5, Math.round(g/5)*5) : Math.round(g/10)*10; }
  function escala(l, x){ var o = {}; Object.keys(l).forEach(function(k){ o[k] = redondo(k, l[k]*x); }); return o; }
  function acota(x, a, b){ return Math.min(b, Math.max(a, isFinite(x) ? x : 1)); }
  function porcion(c, kcal, prot){
    var P = c[1], C = c[2], V = c[3], Kv = suma(V,1), Pv = suma(V,2);
    var Kp = suma(P,1), Pp = suma(P,2), Kc = suma(C,1), Pc = suma(C,2), a = 1, b = 1;
    if(Kp){ a = acota(((prot-Pv)*Kc - (kcal-Kv)*Pc) / (Pp*Kc - Kp*Pc), 0.5, 2.4); }
    P = escala(P, a);
    b = acota((kcal - Kv - suma(P,1)) / Kc, 0.35, 3); C = escala(C, b);
    // Lo que falte o sobre se corrige con la proteína, ya con los redondeos hechos
    if(Kp && Math.abs(kcal - Kv - suma(P,1) - suma(C,1)) > kcal*0.08) P = escala(c[1], acota((kcal - Kv - suma(C,1)) / Kp, 0.5, 2.6));
    var als = [P,C,V].reduce(function(t,l){ return t.concat(Object.keys(l).map(function(k){
      var f = F[k], g = l[k], n = f[6] ? g/f[6] : 0;
      return { nombre:f[0], cantidad:n ? n + " " + f[7] + (n > 1 ? (f[7] === "unidad" ? "es" : "s") : "") : g + " g", calorias:Math.round(f[1]*g/100), proteina:Math.round(f[2]*g/100), carbos:Math.round(f[3]*g/100), grasas:Math.round(f[4]*g/100) };
    })); }, []);
    return { nombre:c[0], alimentos:als, calorias_total:als.reduce(function(t,x){ return t + x.calorias; }, 0) };
  }
  function permitida(c, no){
    return [1,2,3].every(function(i){ return Object.keys(c[i]).every(function(k){ return no.indexOf(F[k][5]) < 0; }); });
  }
  function plan(r, o, id){
    if(!o.kcal || conSaludSinComida(r)) return null;
    var no = (r.alergias||[]).map(function(x){ return EVITA[x]; }).filter(Boolean);
    var reparto = o.kcal > 2500 ? [["Desayuno","07:30",.22],["Snack","10:30",.12],["Almuerzo","13:00",.32],["Snack","16:30",.10],["Merienda","19:30",.24]]
                                : [["Desayuno","07:30",.26],["Almuerzo","13:00",.36],["Snack","16:30",.11],["Merienda","19:30",.27]];
    var vistos = 0;
    var comidas = reparto.map(function(x){
      var c = COMIDAS[x[0]].filter(function(c){ return permitida(c, no); });
      if(x[0] === "Snack" && vistos++) c = c.slice(1).concat([c[0]]);
      var ops = c.map(function(q){ return porcion(q, o.kcal*x[2], o.prot*x[2]); });
      // Primero las que clavan mejor las calorías y la proteína de esa comida
      function error(p){ var pr = p.alimentos.reduce(function(t,a){ return t + a.proteina; }, 0); return Math.round((Math.abs(p.calorias_total/(o.kcal*x[2]) - 1) + Math.max(0, 1 - pr/(o.prot*x[2])))*5); }
      ops = ops.map(function(p,i){ return [error(p),i,p]; }).sort(function(a,b){ return a[0]-b[0] || a[1]-b[1]; }).slice(0,4).map(function(y){ return y[2]; });
      return { hora:x[1], nombre:x[0], opciones:ops };
    });
    var g = Math.round(o.kcal*0.28/9);
    return { id:id, nombre:"Tu comida · " + o.kcal + " kcal", objetivo:r.objetivos, calorias_objetivo:o.kcal,
      macros:{ proteina:o.prot, grasas:g, carbohidratos:Math.round((o.kcal - o.prot*4 - g*9)/4) }, descripcion:"Elige una opción por comida.", suplementos:[], comidas:comidas };
  }
  function conSaludSinComida(r){ return salud(r).length > 0; }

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

  window.FITAPP_GEN = { rutina:rutina, plan:plan, siguiente:siguiente, disponibles:disponibles, descartados:descartados, alto:alto, salud:salud, lesiones:lesiones, conCuidado:conCuidado, nivel:nivel, EJERCICIOS:EJERCICIOS, COMIDAS:COMIDAS, EVITA:EVITA };
})();
