// ════════════════════════════════════════════════════════════
// demos.js — Demostraciones propias: mismo personaje, mismo ángulo, dentro de la app
// Un archivo por ejercicio en assets/ejercicios/<nombre>.mp4 y .jpg
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";
  var DIR = "../assets/ejercicios/";
  // Otros nombres con los que un entrenador llama al mismo ejercicio
  var IGUAL = { "Press militar en máquina":"Press de hombro en máquina","Press inclinado con mancuerna":"Press inclinado con mancuernas","Press plano con barra":"Press de banca con barra","Peck Deck":"Aperturas en máquina",
    "Pájaros (deltoide posterior)":"Pájaros con mancuernas","Jalón al pecho agarre prono":"Jalón al pecho","Peso muerto rumano":"Peso muerto rumano con barra","Curl con mancuerna alterno":"Curl alterno con mancuernas",
    "Elevación de talones de pie":"Elevación de talones","Plancha abdominal":"Plancha","Elevaciones laterales con mancuerna de pie":"Elevaciones laterales","Extensión de tríceps en polea con barra recta":"Extensión de tríceps en polea",
    "Press militar con mancuerna sentado":"Press militar sentado con mancuernas","Fondos en máquina agarre neutro":"Fondos en máquina","Remo prono con barra":"Remo con barra","Remo bajo neutro":"Remo sentado en polea","Curl de bíceps con barra Z de pie":"Curl con barra",
    "Curl martillo con mancuerna bilateral de pie":"Curl martillo","Zancadas estáticas":"Zancadas con mancuernas","Prensa inclinada":"Prensa de piernas","Patada de glúteos en polea":"Patada de glúteo en polea","Extensiones de cuádriceps":"Extensión de cuádriceps",
    "Curl femoral acostado en máquina":"Curl femoral acostado","Press militar con barra (Military Press)":"Press militar con barra","Aperturas con mancuerna":"Aperturas con mancuernas","Cinta de correr (cardio)":"Cinta de correr","Bicicleta estática (cardio)":"Bicicleta estática" };
  var POR = {}; Object.keys(IGUAL).forEach(function(k){ POR[slug(k)] = IGUAL[k]; });
  // El mismo ejercicio escrito con o sin tildes, mayúsculas o plural de más
  function base(n){ return IGUAL[n] || POR[slug(n)] || n; }
  var HAY = {}; "press-horizontal-en-maquina fondos-en-maquina jalon-neutro-en-polea jalon-supino-en-polea face-pull encogimiento-de-hombros-en-polea gemelos-en-prensa press-militar-con-barra press-militar-sentado-con-mancuernas aperturas-con-mancuernas elevaciones-frontales crunch-en-maquina elevacion-de-piernas-colgado cinta-de-correr bicicleta-estatica prensa-de-piernas sentadilla-con-barra sentadilla-goblet extension-de-cuadriceps sentadilla-libre sentadilla-a-la-silla zancadas-con-mancuernas zancada-hacia-atras sentadilla-bulgara subida-al-escalon peso-muerto-rumano-con-barra peso-muerto-rumano-con-mancuernas peso-muerto-con-mochila curl-femoral-acostado hip-thrust-con-barra patada-de-gluteo-en-polea puente-de-gluteos puente-a-una-pierna abduccion-de-cadera-acostado press-de-banca-con-barra press-inclinado-con-mancuernas aperturas-en-maquina press-de-pecho-en-el-suelo flexiones-en-la-pared flexiones-con-manos-elevadas flexiones-de-rodillas flexiones press-de-hombro-en-maquina press-de-hombro-con-mancuernas flexiones-en-pica elevaciones-laterales pajaros-con-mancuernas elevaciones-laterales-con-botellas angeles-en-la-pared jalon-al-pecho dominadas-asistidas pullover-con-mancuerna superman remo-sentado-en-polea remo-con-barra remo-con-mancuerna remo-con-mochila curl-con-barra curl-alterno-con-mancuernas curl-martillo curl-con-mochila extension-de-triceps-en-polea press-frances triceps-con-mancuerna-sobre-la-cabeza fondos-en-banco plancha bicho-muerto perro-pajaro plancha-lateral elevacion-de-rodillas-colgado elevacion-de-talones".split(" ").forEach(function(s){ HAY[s] = 1; });
  function slug(t){ return String(t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  // La licencia del cuerpo provisional no cubre la Unión Europea, Reino Unido ni Corea del Sur: ahí se muestra solo la técnica
  var ZONA = ""; try { ZONA = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch(e){}
  var SIN = /^(Europe\/|Asia\/(Seoul|Nicosia|Famagusta)|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Africa\/Ceuta|ROK|GB|Eire|Portugal|Poland)/.test(ZONA);
  function de(nombre){ var s = slug(base(nombre)); return !SIN && HAY[s] ? { url:DIR + s + ".mp4", foto:DIR + s + ".jpg" } : null; }
  function esc(s){ return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
  // Se carga solo cuando se ve: data-src pasa a src al abrir la tarjeta
  function html(d, nombre){ return "<div class='dm'><video muted loop playsinline webkit-playsinline preload='none' disablepictureinpicture poster='" + esc(d.foto) + "' data-src='" + esc(d.url) + "' aria-label='Demostración de " + esc(nombre) + "'></video></div>"; }
  function jugar(caja){
    (caja || document).querySelectorAll(".dm video").forEach(function(v){
      if(!v.offsetParent){ if(!v.paused) v.pause(); return; }
      if(!v.src && v.dataset.src) v.src = v.dataset.src;
      v.muted = true; var p = v.play(); if(p && p.catch) p.catch(function(){ v.controls = true; }); // ahorro de batería: deja el botón de reproducir
    });
  }
  window.Demo = { base:base, de:de, html:html, jugar:jugar };
})();
