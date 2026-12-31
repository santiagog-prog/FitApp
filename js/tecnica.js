// ════════════════════════════════════════════════════════════
// tecnica.js — cómo se hace cada ejercicio: 3 pasos, el error común y qué músculos trabaja
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";
  // nombre: [músculo principal, ayuda, paso 1, paso 2, paso 3, evita]
  var T = {
    "Sentadilla con barra":["Cuádriceps","Glúteos","Barra sobre la parte alta de la espalda, no en el cuello. Pies al ancho de los hombros.","Baja como si te sentaras, con el pecho arriba y las rodillas hacia donde apuntan los pies.","Empuja el piso con todo el pie hasta quedar de pie.","Que las rodillas se junten o los talones se levanten."],
    "Sentadilla goblet":["Cuádriceps","Glúteos","Sujeta la mancuerna pegada al pecho. Pies un poco más abiertos que los hombros.","Baja entre tus piernas con la espalda recta.","Sube empujando el piso con todo el pie.","Que la mancuerna se aleje del pecho."],
    "Sentadilla libre":["Cuádriceps","Glúteos","De pie, pies al ancho de los hombros y brazos al frente.","Lleva la cadera atrás y abajo, lento, con el pecho arriba.","Sube fuerte hasta estirar las piernas.","Levantar los talones."],
    "Sentadilla a la silla":["Cuádriceps","Glúteos","Párate delante de una silla firme, de espaldas a ella.","Baja despacio hasta rozar el asiento.","Sube sin impulso apenas lo toques.","Dejarte caer sobre la silla."],
    "Prensa de piernas":["Cuádriceps","Glúteos","Espalda y cadera pegadas al asiento. Pies al ancho de los hombros.","Baja la plataforma hasta que las rodillas queden cerca de 90°.","Empuja sin estirar las rodillas del todo.","Despegar la cadera del asiento."],
    "Extensión de cuádriceps":["Cuádriceps","","Siéntate con la espalda apoyada y el rodillo sobre los tobillos.","Estira las piernas y aguanta un segundo arriba.","Baja en 3 segundos.","Subir con impulso."],
    "Zancadas con mancuernas":["Cuádriceps","Glúteos","Mancuernas a los lados y un pie bien adelante.","Baja recto hasta que la rodilla de atrás casi toque el piso.","Sube empujando con el pie de adelante.","Inclinar el tronco hacia adelante."],
    "Zancada hacia atrás":["Cuádriceps","Glúteos","De pie, manos en la cintura.","Da un paso largo hacia atrás y baja recto.","Empuja con el pie de adelante para volver.","Apoyar la rodilla de atrás de golpe."],
    "Sentadilla búlgara":["Cuádriceps","Glúteos","Apoya el empeine de atrás en una banca. El otro pie, adelante.","Baja recto, con el peso en la pierna de adelante.","Sube empujando con el talón.","Poner el pie de adelante muy cerca de la banca."],
    "Subida al escalón":["Cuádriceps","Glúteos","Pon todo un pie sobre un escalón firme.","Sube empujando solo con esa pierna.","Baja lento y con control.","Impulsarte con el pie de abajo."],
    "Peso muerto rumano con barra":["Isquiotibiales","Glúteos","De pie, barra pegada a los muslos y rodillas apenas dobladas.","Lleva la cadera atrás y baja la barra pegada a las piernas, con la espalda recta.","Sube llevando la cadera adelante y aprieta los glúteos.","Redondear la espalda."],
    "Peso muerto rumano con mancuernas":["Isquiotibiales","Glúteos","De pie, mancuernas delante de los muslos y rodillas apenas dobladas.","Lleva la cadera atrás hasta sentir que estira la parte de atrás del muslo.","Vuelve llevando la cadera adelante.","Bajar doblando la espalda en vez de la cadera."],
    "Peso muerto con mochila":["Isquiotibiales","Glúteos","Sujeta la mochila cargada con las dos manos, cerca del cuerpo.","Lleva la cadera atrás con la espalda recta.","Sube llevando la cadera adelante.","Alejar la mochila de las piernas."],
    "Curl femoral acostado":["Isquiotibiales","","Boca abajo, cadera pegada a la banca y rodillo sobre los talones.","Lleva los talones hacia los glúteos.","Baja en 3 segundos.","Levantar la cadera."],
    "Hip thrust con barra":["Glúteos","Isquiotibiales","Omóplatos en la banca, barra acolchada sobre la cadera y mentón al pecho.","Sube la cadera hasta que el tronco quede recto y aprieta un segundo.","Baja con control.","Arquear la espalda baja arriba."],
    "Patada de glúteo en polea":["Glúteos","","Sujétate del soporte con el tronco quieto.","Lleva la pierna atrás apretando el glúteo.","Vuelve lento, sin que el peso te jale.","Arquear la espalda para subir más."],
    "Puente de glúteos":["Glúteos","Isquiotibiales","Boca arriba, rodillas dobladas y pies cerca de la cadera.","Sube la cadera y aprieta los glúteos un segundo.","Baja lento hasta casi tocar el piso.","Empujar con la punta de los pies."],
    "Puente a una pierna":["Glúteos","Isquiotibiales","Boca arriba, un pie apoyado y la otra pierna estirada.","Sube la cadera sin que se incline.","Baja lento.","Que la cadera gire hacia un lado."],
    "Abducción de cadera acostado":["Glúteos","","Acuéstate de lado con las piernas estiradas.","Sube la pierna de arriba con el pie mirando al frente.","Baja lento sin apoyarla del todo.","Girar la cadera hacia atrás."],
    "Press de banca con barra":["Pecho","Tríceps","Omóplatos juntos y pies firmes en el piso. Manos algo más abiertas que los hombros.","Baja la barra al medio del pecho con control.","Empuja hasta estirar los brazos.","Rebotar la barra en el pecho."],
    "Press inclinado con mancuernas":["Pecho","Hombros","Banca a unos 30° y mancuernas a los lados del pecho.","Empuja hacia arriba hasta estirar los brazos.","Baja lento, codos a unos 45° del cuerpo.","Abrir los codos del todo."],
    "Aperturas en máquina":["Pecho","","Espalda apoyada y codos apenas doblados.","Junta las manos al frente, como en un abrazo.","Abre lento hasta sentir estirar el pecho.","Despegar los hombros del respaldo."],
    "Press de pecho en el suelo":["Pecho","Tríceps","Acostado en el piso, rodillas dobladas y mancuernas arriba.","Baja hasta que los brazos toquen suave el suelo.","Empuja hasta estirar los brazos.","Golpear los codos contra el piso."],
    "Flexiones en la pared":["Pecho","Tríceps","Manos en la pared a la altura del pecho y cuerpo recto.","Dobla los codos y acerca el pecho a la pared.","Empuja hasta estirar los brazos.","Hundir la cadera."],
    "Flexiones con manos elevadas":["Pecho","Tríceps","Manos en una banca firme y cuerpo recto.","Baja el pecho hasta el borde.","Empuja hasta estirar los brazos.","Usar un apoyo que se mueva."],
    "Flexiones de rodillas":["Pecho","Tríceps","Rodillas en el piso. Recto de las rodillas a la cabeza.","Baja el pecho casi hasta el suelo.","Empuja sin doblar la cadera.","Bajar la cadera antes que el pecho."],
    "Flexiones":["Pecho","Tríceps","Manos un poco más abiertas que los hombros y abdomen firme.","Baja el pecho casi hasta el piso.","Empuja con el cuerpo en bloque.","Hundir la cadera o levantarla."],
    "Press de hombro en máquina":["Hombros","Tríceps","Espalda pegada al respaldo y manos a la altura de los hombros.","Empuja hacia arriba sin bloquear los codos.","Baja lento hasta los hombros.","Arquear la espalda."],
    "Press de hombro con mancuernas":["Hombros","Tríceps","Mancuernas a la altura de los hombros y abdomen firme.","Empuja hacia arriba hasta estirar los brazos.","Baja lento hasta los hombros.","Echar el tronco hacia atrás."],
    "Flexiones en pica":["Hombros","Tríceps","Manos y pies en el piso, cadera arriba formando una V.","Baja la cabeza por delante de las manos.","Empuja hasta estirar los brazos.","Bajar la cadera como en una flexión normal."],
    "Elevaciones laterales":["Hombros","","De pie, mancuernas a los lados y codos apenas doblados.","Sube los brazos hasta la altura de los hombros.","Baja en 3 segundos.","Encoger los hombros o balancearte."],
    "Elevaciones laterales con botellas":["Hombros","","De pie, una botella llena en cada mano.","Sube los brazos hasta la altura de los hombros.","Baja en 3 segundos.","Subir con impulso."],
    "Pájaros con mancuernas":["Hombros","Espalda","Tronco inclinado, espalda recta y brazos colgando.","Abre los brazos hacia los lados juntando los omóplatos.","Baja lento.","Levantar el tronco para ayudarte."],
    "Ángeles en la pared":["Espalda","Hombros","Espalda, cabeza y brazos contra la pared.","Sube los brazos deslizándolos, hasta donde no duela.","Baja juntando los omóplatos.","Despegar la espalda baja."],
    "Jalón al pecho":["Espalda","Bíceps","Muslos bajo el rodillo y pecho arriba.","Lleva la barra a la parte alta del pecho, bajando los codos.","Sube lento hasta estirar los brazos.","Jalar la barra detrás de la nuca."],
    "Dominadas asistidas":["Espalda","Bíceps","Rodillas en el apoyo y manos algo más abiertas que los hombros.","Sube el pecho hacia la barra bajando los codos.","Baja lento hasta estirar los brazos.","Encoger los hombros."],
    "Pullover con mancuerna":["Espalda","Pecho","Boca arriba, mancuerna sobre el pecho y brazos casi rectos.","Llévala lento detrás de la cabeza hasta sentir el estiramiento.","Regresa sin doblar más los codos.","Arquear la espalda baja."],
    "Superman":["Espalda","Glúteos","Boca abajo con los brazos al frente.","Levanta un poco el pecho y las piernas. Aguanta 2 segundos.","Baja suave.","Doblar el cuello hacia atrás."],
    "Remo sentado en polea":["Espalda","Bíceps","Sentado, rodillas apenas dobladas y espalda recta.","Lleva el agarre al ombligo juntando los omóplatos.","Estira los brazos lento.","Balancear el tronco."],
    "Remo con barra":["Espalda","Bíceps","Tronco inclinado, espalda recta y rodillas apenas dobladas.","Lleva la barra al ombligo, codos pegados al cuerpo.","Baja lento sin mover el tronco.","Redondear la espalda."],
    "Remo con mancuerna":["Espalda","Bíceps","Apoya una mano en la banca y deja la espalda recta.","Lleva el codo hacia la cadera.","Baja lento hasta estirar el brazo.","Girar el tronco para subir más."],
    "Remo con mochila":["Espalda","Bíceps","Tronco inclinado, espalda recta y mochila colgando.","Llévala al ombligo juntando los omóplatos.","Baja lento.","Redondear la espalda."],
    "Curl con barra":["Bíceps","","De pie, codos pegados al cuerpo y palmas al frente.","Sube la barra sin mover los codos.","Baja en 3 segundos.","Balancear el cuerpo."],
    "Curl alterno con mancuernas":["Bíceps","","De pie, una mancuerna en cada mano.","Sube una girando la palma hacia arriba.","Baja lento y cambia de brazo.","Adelantar el codo."],
    "Curl martillo":["Bíceps","","De pie, palmas mirándose.","Sube las mancuernas sin mover los codos.","Baja lento.","Girar las muñecas."],
    "Curl con mochila":["Bíceps","","Sujeta la mochila con las palmas hacia arriba.","Súbela con los codos quietos.","Baja en 3 segundos.","Echar el tronco hacia atrás."],
    "Extensión de tríceps en polea":["Tríceps","","De pie, codos pegados al cuerpo.","Empuja hacia abajo hasta estirar los brazos.","Sube lento hasta 90°.","Separar los codos."],
    "Press francés":["Tríceps","","Acostado, brazos estirados sobre el pecho.","Dobla solo los codos y baja la barra hacia la frente.","Estira los brazos.","Abrir los codos."],
    "Tríceps con mancuerna sobre la cabeza":["Tríceps","","Una mancuerna con las dos manos, arriba de la cabeza.","Dobla los codos y bájala detrás de la cabeza.","Estira los brazos.","Arquear la espalda."],
    "Fondos en banco":["Tríceps","Pecho","Manos en el borde de una banca firme y cadera cerca.","Baja doblando los codos hacia atrás, hasta 90°.","Empuja hasta estirar los brazos.","Bajar demasiado o alejar la cadera."],
    "Plancha":["Abdomen","","Antebrazos en el piso, codos bajo los hombros.","Levanta el cuerpo y mantenlo recto.","Aprieta abdomen y glúteos hasta terminar.","Hundir la cadera."],
    "Bicho muerto":["Abdomen","","Boca arriba, brazos al techo y rodillas a 90°.","Baja un brazo y la pierna contraria, lento.","Vuelve y cambia de lado.","Despegar la espalda baja del piso."],
    "Perro pájaro":["Abdomen","Glúteos","En cuatro apoyos, espalda recta.","Estira un brazo y la pierna contraria. Aguanta 2 segundos.","Vuelve y cambia de lado.","Girar la cadera."],
    "Plancha lateral":["Abdomen","","De lado, codo bajo el hombro.","Sube la cadera hasta quedar en línea recta.","Aguanta y cambia de lado.","Dejar caer la cadera."],
    "Elevación de rodillas colgado":["Abdomen","","Cuélgate de la barra con los hombros firmes.","Sube las rodillas hacia el pecho.","Baja lento sin columpiarte.","Balancear el cuerpo."],
    "Elevación de talones":["Pantorrillas","","Puntas de los pies en el borde de un escalón.","Sube todo lo que puedas y aguanta un segundo.","Baja lento, talón por debajo del escalón.","Rebotar abajo."],
    "Press horizontal en máquina":["Pecho","Tríceps","Espalda pegada al respaldo y agarres a la altura del pecho.","Empuja al frente sin trabar los codos.","Vuelve lento hasta sentir estirado el pecho.","Despegar la espalda del respaldo."],
    "Aperturas con mancuernas":["Pecho","Hombros","Boca arriba en el banco, mancuernas arriba y codos apenas doblados.","Abre los brazos en arco hasta la altura del pecho.","Cierra como si abrazaras un árbol.","Bajar más allá de donde el hombro está cómodo."],
    "Jalón neutro en polea":["Espalda","Bíceps","Muslos bajo el rodillo, palmas mirándose.","Lleva el agarre a la parte alta del pecho, codos hacia abajo.","Sube lento hasta estirar los brazos.","Echarte hacia atrás para ayudarte."],
    "Jalón supino en polea":["Espalda","Bíceps","Muslos bajo el rodillo, palmas hacia ti y manos al ancho de los hombros.","Lleva la barra a la parte alta del pecho, codos pegados.","Sube lento hasta estirar los brazos.","Encoger los hombros al bajar."],
    "Encogimiento de hombros en polea":["Espalda","","De pie frente a la polea baja, brazos estirados.","Sube los hombros hacia las orejas y aguanta un segundo.","Baja lento.","Girar los hombros o doblar los codos."],
    "Face Pull":["Hombros","Espalda","Polea a la altura de la cara, brazos estirados al frente.","Lleva la cuerda hacia la cara, con los codos abiertos y altos.","Vuelve lento sin soltar la postura.","Echar el cuerpo hacia atrás."],
    "Press militar con barra":["Hombros","Tríceps","De pie, barra a la altura de las clavículas y abdomen firme.","Empuja hacia arriba hasta estirar los brazos.","Baja lento a las clavículas.","Arquear la espalda baja."],
    "Press militar sentado con mancuernas":["Hombros","Tríceps","Sentado con la espalda apoyada, mancuernas a la altura de los hombros.","Empuja hacia arriba hasta casi juntarlas.","Baja lento.","Despegar la espalda del respaldo."],
    "Elevaciones frontales":["Hombros","","De pie, mancuernas delante de los muslos.","Sube los brazos al frente hasta la altura de los hombros.","Baja lento.","Balancear el cuerpo."],
    "Fondos en máquina":["Tríceps","Pecho","Sentado, espalda apoyada y un agarre en cada mano.","Empuja hacia abajo hasta estirar los brazos.","Sube lento, codos hacia atrás.","Subir los hombros hacia las orejas."],
    "Crunch en máquina":["Abdomen","","Espalda apoyada y manos en los agarres.","Dobla el tronco llevando las costillas hacia la cadera.","Vuelve lento sin soltar el peso.","Jalar con los brazos."],
    "Elevación de piernas colgado":["Abdomen","","Cuélgate de la barra con los hombros firmes.","Sube las piernas casi estiradas hasta la altura de la cadera.","Baja lento sin columpiarte.","Balancear el cuerpo."],
    "Gemelos en prensa":["Pantorrillas","","Puntas de los pies en el borde bajo de la plataforma, rodillas casi estiradas.","Empuja con las puntas y aguanta un segundo.","Vuelve lento hasta sentir estirada la pantorrilla.","Trabar las rodillas."],
    "Cinta de correr":["Cardio","Cuádriceps y pantorrillas","Empieza caminando 3 minutos.","Sube la velocidad hasta un ritmo en que aún puedas hablar.","Baja la velocidad poco a poco para terminar.","Agarrarte de los apoyos todo el tiempo."],
    "Bicicleta estática":["Cardio","Cuádriceps y pantorrillas","Ajusta el asiento: con el pedal abajo, la rodilla queda apenas doblada.","Pedalea parejo, a un ritmo en que aún puedas hablar.","Baja el ritmo los últimos 2 minutos.","Poner el asiento muy bajo."]
  };
  var ORDEN = ["Pecho","Espalda","Hombros","Bíceps","Tríceps","Abdomen","Glúteos","Cuádriceps","Isquiotibiales","Pantorrillas","Cardio"];
  var DONDE = { "Cuádriceps":"Muslo por delante", "Isquiotibiales":"Muslo por detrás" };
  var QUIETO = { "Plancha":1, "Plancha lateral":1, "Superman":1, "Perro pájaro":1, "Cinta de correr":1, "Bicicleta estática":1 };

  function de(nombre){
    var n = window.Demo && window.Demo.base ? window.Demo.base(nombre) : nombre, t = T[n]; if(!t) return null;
    return { nombre:n, musculo:t[0], ayuda:t[1], pasos:[t[2],t[3],t[4]], evita:t[5],
      respira:QUIETO[n] ? "Respira normal, sin aguantar el aire." : "Suelta el aire al hacer fuerza. Tómalo al volver." };
  }
  function esc(s){ return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
  function html(nombre){
    var t = de(nombre); if(!t) return "";
    return "<div class='tc'><div class='tc-m'><b>" + t.musculo + "</b>" + (t.ayuda ? "<span>También " + t.ayuda.toLowerCase() + "</span>" : "") + "</div>" +
      "<ol>" + t.pasos.map(function(p){ return "<li>" + esc(p) + "</li>"; }).join("") + "</ol>" +
      "<dl><div><dt>Respira</dt><dd>" + t.respira + "</dd></div><div class='tc-e'><dt>Evita</dt><dd>" + esc(t.evita) + "</dd></div></dl></div>";
  }
  // [{musculo, donde, ejercicios:[nombre]}]
  function porMusculo(){ return ORDEN.map(function(m){ return { musculo:m, donde:DONDE[m] || "", ejercicios:Object.keys(T).filter(function(n){ return T[n][0] === m; }) }; }); }
  window.Tecnica = { de:de, html:html, porMusculo:porMusculo, ORDEN:ORDEN };
})();
