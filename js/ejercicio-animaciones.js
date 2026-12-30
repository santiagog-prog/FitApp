// ════════════════════════════════════════════════════════════
// ejercicio-animaciones.js — Canvas 60fps multi-fase (7-9s)
// Anatomía real, segmentos gruesos, texto de fase animado
// ════════════════════════════════════════════════════════════
(function(){
"use strict";

// ── Traducción automática de nombres inglés → español ──────
var TRADUCCIONES = {
  "pec deck":          "Aperturas en máquina",
  "peck deck":         "Aperturas en máquina",
  "chest fly":         "Aperturas con mancuerna",
  "cable fly":         "Aperturas en polea",
  "bench press":       "Press de banca con barra",
  "incline press":     "Press inclinado con barra",
  "decline press":     "Press declinado",
  "overhead press":    "Press militar",
  "shoulder press":    "Press de hombro",
  "lat pulldown":      "Jalón al pecho",
  "pull down":         "Jalón al pecho",
  "seated row":        "Remo en polea baja",
  "cable row":         "Remo en polea",
  "barbell row":       "Remo con barra",
  "deadlift":          "Peso muerto",
  "rdl":               "Peso muerto rumano",
  "romanian":          "Peso muerto rumano",
  "squat":             "Sentadilla",
  "leg press":         "Prensa de piernas",
  "leg extension":     "Extensión de cuádriceps",
  "leg curl":          "Curl femoral",
  "hip thrust":        "Empuje de cadera",
  "glute bridge":      "Puente de glúteos",
  "lunge":             "Zancada",
  "split squat":       "Sentadilla búlgara",
  "bulgarian":         "Sentadilla búlgara",
  "calf raise":        "Elevación de talones",
  "bicep curl":        "Curl de bíceps",
  "hammer curl":       "Curl martillo",
  "preacher curl":     "Curl en predicador",
  "tricep pushdown":   "Extensión de tríceps en polea",
  "skull crusher":     "Press francés",
  "overhead extension":"Extensión de tríceps sobre la cabeza",
  "lateral raise":     "Elevaciones laterales",
  "front raise":       "Elevaciones frontales",
  "face pull":         "Jalón a la cara",
  "shrug":             "Encogimiento de hombros",
  "pull up":           "Dominadas",
  "chin up":           "Dominadas supinas",
  "push up":           "Flexiones",
  "dip":               "Fondos en paralelas",
  "plank":             "Plancha abdominal",
  "crunch":            "Crunch abdominal",
  "sit up":            "Abdominales",
  "russian twist":     "Giro ruso",
  "mountain climber":  "Escalador",
  "burpee":            "Burpee",
  "treadmill":         "Cinta de correr",
  "bike":              "Bicicleta estática"
};

window.traducirEjercicio = function(nombre){
  if(!nombre) return nombre;
  var lower = nombre.toLowerCase().trim();
  if(TRADUCCIONES[lower]) return TRADUCCIONES[lower];
  var keys = Object.keys(TRADUCCIONES);
  for(var i=0; i<keys.length; i++){
    if(lower.indexOf(keys[i]) !== -1) return TRADUCCIONES[keys[i]];
  }
  return nombre;
};

// ── Técnica por tipo ───────────────────────────────────────
window.TECNICA_EJ = {
  press: {
    musculos: "Pecho · Tríceps · Deltoides anterior",
    pasos: [
      "Hombros atrás y abajo, espalda con arco natural contra el banco",
      "Baja controlado (~3s) hasta que la barra toque el esternón inferior",
      "Codos a 75° del cuerpo — no completamente abiertos al costado"
    ]
  },
  squat: {
    musculos: "Cuádriceps · Glúteos · Isquiotibiales",
    pasos: [
      "Pecho erguido y core muy apretado durante todo el recorrido",
      "Rodillas siguiendo exactamente la dirección de los pies",
      "Baja hasta muslos paralelos o más — talones siempre en el suelo"
    ]
  },
  deadlift: {
    musculos: "Erector espinal · Glúteos · Isquios · Trapecio",
    pasos: [
      "Espalda plana (no redonda), barra sobre el medio del pie",
      "Hombros y cadera suben juntos — ni primero uno ni el otro",
      "Desliza la barra pegada a las piernas durante todo el tirón"
    ]
  },
  curl: {
    musculos: "Bíceps braquial · Braquialis · Braquiorradial",
    pasos: [
      "Codos fijos a los lados — solo el antebrazo se mueve",
      "Sube en 1s, baja en 2-3s para mayor tensión muscular",
      "Supina la muñeca al curvar para máxima contracción del bíceps"
    ]
  },
  row: {
    musculos: "Dorsal ancho · Romboides · Bíceps",
    pasos: [
      "Bisagra en la cadera con espalda completamente plana",
      "Lleva el codo hacia la cadera (no hacia la axila)",
      "Retrae el omóplato 1 segundo en el punto de contracción máxima"
    ]
  },
  shoulder: {
    musculos: "Deltoides medial · Trapecio superior · Supraespinoso",
    pasos: [
      "Codos ligeramente doblados durante todo el recorrido — no rígidos",
      "Sube solo hasta la altura del hombro, ni un centímetro más",
      "Baja en 2-3 segundos para activar más el deltoides"
    ]
  },
  pull: {
    musculos: "Dorsal ancho · Bíceps · Romboides · Infraespinoso",
    pasos: [
      "Activa los dorsales antes de jalar — hombros bajos y atrás",
      "Lleva el pecho hacia la barra, codos pegados al costado",
      "Control total en la bajada, brazo casi completamente extendido"
    ]
  },
  pecdeck: {
    musculos: "Pectoral mayor (porción esternal) · Coracobraquial",
    pasos: [
      "Codos a la altura de los hombros en semicírculo constante",
      "El pecho es quien mueve — no los brazos — cierra como un abrazo",
      "Abre lentamente hasta sentir estiramiento pectoral — no abras de golpe"
    ]
  },
  ohp: {
    musculos: "Deltoides anterior · Tríceps · Trapecio",
    pasos: [
      "Barra apoyada en clavículas, muñecas rectas alineadas con los codos",
      "Empuja la cabeza ligeramente atrás al pasar la barra por la cara",
      "Bloquea arriba con las orejas entre los brazos — hombros activos"
    ]
  },
  core: {
    musculos: "Recto abdominal · Oblicuos · Transverso abdominal",
    pasos: [
      "Lumbar pegada al suelo durante todo el movimiento sin excepción",
      "Exhala al subir contrayendo el abdomen, inhala al bajar",
      "Mueve el torso, nunca el cuello — manos detrás de las orejas"
    ]
  },
  cardio: {
    musculos: "Sistema cardiovascular · Cuádriceps · Gemelos",
    pasos: [
      "Frecuencia cardíaca en zona aeróbica: 60-75% de tu FC máxima",
      "Postura erguida, mirada al frente, hombros completamente relajados",
      "Respira rítmicamente — inhala por la nariz, exhala por la boca"
    ]
  },
  lunge: {
    musculos: "Cuádriceps · Glúteos · Isquiotibiales",
    pasos: [
      "Paso largo hacia adelante, torso erguido sin inclinarte",
      "La rodilla trasera desciende cerca del suelo sin golpearlo",
      "Empuja con el talón de la pierna delantera para volver al inicio"
    ]
  },
  default: {
    musculos: "Músculos del grupo trabajado",
    pasos: [
      "Controla la fase excéntrica (bajada) en 2-3 segundos siempre",
      "Nunca sacrifiques la técnica correcta por usar más peso",
      "Respira de manera controlada durante todo el movimiento"
    ]
  }
};

// ── Canvas drawing helpers ─────────────────────────────────
function lerp(a, b, t){ return a + (b - a) * t; }
function clamp(v, lo, hi){ return v < lo ? lo : v > hi ? hi : v; }
function ease(t){ t = clamp(t,0,1); return t<0.5 ? 2*t*t : -1+(4-2*t)*t; }
function phaseT(t, start, end){ if(end<=start) return 0; return clamp((t-start)/(end-start),0,1); }

function drawLimb(ctx, x1, y1, x2, y2, w, color){
  ctx.save();
  ctx.strokeStyle = color||"#2D3748"; ctx.lineWidth=w; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.restore();
}
function drawHead(ctx, cx, cy, r){
  ctx.save();
  ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2);
  ctx.strokeStyle="#2D3748"; ctx.lineWidth=4; ctx.fillStyle="rgba(255,255,255,0)"; ctx.stroke();
  ctx.restore();
}
function drawJoint(ctx, x, y, r){
  ctx.save(); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle="#2D3748"; ctx.fill(); ctx.restore();
}
function drawBarbell(ctx, cx, cy, bw){
  var ph=24, pw=12;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx-bw/2, cy-4, bw, 8, 3);
  ctx.fillStyle="#C8E000"; ctx.fill();
  [[cx-bw/2-pw, cy-ph/2],[cx+bw/2, cy-ph/2]].forEach(function(p){
    ctx.beginPath(); ctx.roundRect(p[0], p[1], pw, ph, 3); ctx.fillStyle="#5A8000"; ctx.fill();
  });
  ctx.restore();
}
function drawDumbbell(ctx, cx, cy, angle){
  ctx.save(); ctx.translate(cx,cy); if(angle) ctx.rotate(angle);
  ctx.beginPath(); ctx.roundRect(-14,-4,28,8,3); ctx.fillStyle="#C8E000"; ctx.fill();
  [[-26,-11],[12,-11]].forEach(function(p){
    ctx.beginPath(); ctx.roundRect(p[0],p[1],14,22,3); ctx.fillStyle="#5A8000"; ctx.fill();
  });
  ctx.restore();
}
function drawBench(ctx, x1, y, w, h){
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x1, y, w, h, 6);
  ctx.fillStyle="#E2E8F0"; ctx.fill(); ctx.strokeStyle="#CBD5E0"; ctx.lineWidth=1.5; ctx.stroke();
  ctx.restore();
}
function drawFloor(ctx, W, y){
  ctx.save(); ctx.strokeStyle="#D1D5DB"; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); ctx.restore();
}
function drawMuscle(ctx, x, y, rx, ry, alpha){
  ctx.save(); ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle="rgba(200,224,0,"+(alpha||0.18)+")"; ctx.fill(); ctx.restore();
}
function drawPhase(ctx, W, H, label, active){
  ctx.save();
  ctx.font="bold 10.5px system-ui,sans-serif";
  ctx.fillStyle = active ? "#C8E000" : "#9CA3AF";
  ctx.textAlign="center"; ctx.fillText(label, W/2, H-8); ctx.restore();
}

// ── DRAW FUNCTIONS ────────────────────────────────────────

var DRAW = {};

// BENCH PRESS — 8s
DRAW.press = function(ctx, t, W, H){
  var top=H*0.28, bot=H*0.58;
  var barY, phase;
  if(t<0.12){       barY=top; phase="Posición inicial — brazos extendidos"; }
  else if(t<0.48){  barY=lerp(top,bot,ease(phaseT(t,0.12,0.48))); phase="↓ Excéntrica 3s — barra al esternón"; }
  else if(t<0.60){  barY=bot; phase="Pausa en el pecho — sin rebotar"; }
  else if(t<0.87){  barY=lerp(bot,top,ease(phaseT(t,0.60,0.87))); phase="↑ Concéntrica — empuja con el pecho"; }
  else {            barY=top; phase="Extensión completa — bloquea codos"; }
  var isConc = t>=0.60 && t<0.87;

  drawBench(ctx, W*0.06, H*0.60, W*0.88, H*0.07);
  drawLimb(ctx, W*0.14, H*0.67, W*0.14, H*0.88, 7, "#A0AEC0");
  drawLimb(ctx, W*0.86, H*0.67, W*0.86, H*0.88, 7, "#A0AEC0");
  drawFloor(ctx, W, H*0.88);

  // Person lying
  var headX=W*0.88, headY=H*0.52;
  drawHead(ctx, headX, headY, 12);
  var shX=W*0.78, shY=H*0.595;
  drawLimb(ctx, headX-10, headY+4, shX, shY, 10);
  drawLimb(ctx, shX, shY, W*0.28, shY, 16);
  drawLimb(ctx, W*0.28, shY, W*0.24, H*0.76, 14);
  drawLimb(ctx, W*0.24, H*0.76, W*0.22, H*0.88, 11);
  drawLimb(ctx, W*0.12, H*0.88, W*0.34, H*0.88, 10);

  // Pec highlight
  drawMuscle(ctx, W*0.58, H*0.575, 26, 12, isConc?0.28:0.10);

  // Arm
  var ap=(barY-top)/(bot-top);
  var elbX=shX-16, elbY=lerp(top+18, shY-2, ap);
  var handX=shX-26, handY=barY+4;
  drawLimb(ctx, shX, shY, elbX, elbY, 13);
  drawLimb(ctx, elbX, elbY, handX, handY, 10);
  drawJoint(ctx, elbX, elbY, 6); drawJoint(ctx, shX, shY, 7);
  drawBarbell(ctx, W*0.5, barY, W*0.72);
  drawPhase(ctx, W, H, phase, isConc);
};

// SQUAT — 9s
DRAW.squat = function(ctx, t, W, H){
  var stand=H*0.40, deep=H*0.68;
  var hipY, phase;
  if(t<0.10){       hipY=stand; phase="Posición inicial — core activado"; }
  else if(t<0.45){  hipY=lerp(stand,deep,ease(phaseT(t,0.10,0.45))); phase="↓ Descenso 3s — pecho erguido"; }
  else if(t<0.56){  hipY=deep; phase="Posición inferior — talones en suelo"; }
  else if(t<0.88){  hipY=lerp(deep,stand,ease(phaseT(t,0.56,0.88))); phase="↑ Ascenso — empuja el suelo"; }
  else {            hipY=stand; phase="Posición inicial"; }
  var isAsc = t>=0.56 && t<0.88;

  var floorY=H*0.88;
  drawFloor(ctx, W, floorY);

  var barY=hipY-H*0.30, bodyX=W*0.5;
  var lean=lerp(0,10,(hipY-stand)/(deep-stand));

  drawBarbell(ctx, bodyX, barY, W*0.80);
  drawHead(ctx, bodyX, barY-14, 12);
  drawLimb(ctx, bodyX, barY+6, bodyX+lean, hipY, 17);
  drawLimb(ctx, bodyX-W*0.22, barY, bodyX-W*0.10, barY+10, 10);
  drawLimb(ctx, bodyX+W*0.22, barY, bodyX+W*0.10, barY+10, 10);

  var kneeX=W*0.5+lean*0.5, kneeY=lerp(hipY, floorY, 0.56);
  var sfwd=lerp(0,10,(hipY-stand)/(deep-stand));
  drawLimb(ctx, bodyX+lean, hipY, kneeX, kneeY, 16);
  drawJoint(ctx, kneeX, kneeY, 7);
  drawLimb(ctx, kneeX, kneeY, kneeX+sfwd, floorY, 13);
  drawLimb(ctx, kneeX+sfwd-12, floorY, kneeX+sfwd+22, floorY, 10);

  drawMuscle(ctx, bodyX, lerp(hipY,kneeY,0.4), 22, 20, isAsc?0.24:0.10);
  drawPhase(ctx, W, H, phase, isAsc);
};

// DEADLIFT — 9s
DRAW.deadlift = function(ctx, t, W, H){
  var floorY=H*0.87, barFloor=H*0.83;
  var hipY, barY, phase;
  if(t<0.10){       hipY=H*0.62; barY=barFloor; phase="Setup — espalda plana, tensión"; }
  else if(t<0.18){  hipY=H*0.62; barY=barFloor; phase="Sacar holgura... respirar profundo"; }
  else if(t<0.52){  var p=ease(phaseT(t,0.18,0.52)); hipY=lerp(H*0.62,H*0.36,p); barY=lerp(barFloor,H*0.60,p); phase="↑ Tirón — hombros y cadera juntos"; }
  else if(t<0.64){  hipY=H*0.36; barY=H*0.60; phase="Posición erguida — bloquea las caderas"; }
  else if(t<0.88){  var p=ease(phaseT(t,0.64,0.88)); hipY=lerp(H*0.36,H*0.62,p); barY=lerp(H*0.60,barFloor,p); phase="↓ Bajar controlado — pegado a las piernas"; }
  else {            hipY=H*0.62; barY=barFloor; phase="Posición inicial"; }
  var isPull = t>=0.18 && t<0.52;

  drawFloor(ctx, W, floorY);
  drawBarbell(ctx, W*0.5, barY, W*0.76);
  drawLimb(ctx, W*0.30, floorY, W*0.54, floorY, 10);

  var ang=(hipY-H*0.36)/(H*0.62-H*0.36);
  var kneeY=lerp(floorY-20, floorY-30, ang);
  var kneeX=W*0.44;
  drawLimb(ctx, kneeX, floorY, kneeX-lerp(0,5,ang), kneeY, 13);
  drawJoint(ctx, kneeX, hipY, 8);
  drawLimb(ctx, kneeX, hipY, kneeX, kneeY, 16);

  var txTop=lerp(W*0.50, W*0.52+22, ang);
  var tyTop=hipY-lerp(H*0.28,H*0.16,ang);
  drawLimb(ctx, kneeX, hipY, txTop, tyTop, 18);
  drawHead(ctx, txTop+2, tyTop-13, 12);
  drawLimb(ctx, txTop-10, tyTop+H*0.10, W*0.5-8, barY, 11);

  drawMuscle(ctx, txTop-4, lerp(hipY,tyTop,0.4), 16, 22, isPull?0.24:0.08);
  drawPhase(ctx, W, H, phase, isPull);
};

// CURL — 7s
DRAW.curl = function(ctx, t, W, H){
  var fa, phase;
  if(t<0.10){      fa=0; phase="Posición inicial — codos fijos"; }
  else if(t<0.48){ fa=ease(phaseT(t,0.10,0.48)); phase="↑ Concéntrica 2.5s — supina la muñeca"; }
  else if(t<0.60){ fa=1; phase="Contracción máxima del bíceps"; }
  else if(t<0.92){ fa=1-ease(phaseT(t,0.60,0.92)); phase="↓ Excéntrica 2s — no dejes caer"; }
  else {           fa=0; phase="Posición inicial"; }

  var floorY=H*0.88;
  drawFloor(ctx, W, floorY);
  var bX=W*0.5;
  drawHead(ctx, bX, H*0.10, 12);
  drawLimb(ctx, bX, H*0.22, bX, H*0.54, 16);
  drawLimb(ctx, bX, H*0.54, bX-8, H*0.72, 15);
  drawLimb(ctx, bX-8, H*0.72, bX-10, floorY, 12);
  drawLimb(ctx, bX-22, floorY, bX+8, floorY, 10);

  var shY=H*0.33, elbX=bX, elbY=H*0.54;
  var ang=lerp(Math.PI*0.52, Math.PI*0.03, fa);
  var fLen=52;
  var handX=elbX+fLen*Math.sin(ang), handY=elbY+fLen*Math.cos(ang);

  drawLimb(ctx, bX+4, shY, elbX, elbY, 13);
  drawJoint(ctx, elbX, elbY, 7);
  drawLimb(ctx, elbX, elbY, handX, handY, 11);
  drawDumbbell(ctx, handX, handY, -ang+Math.PI*0.5);

  drawMuscle(ctx, lerp(bX,elbX,0.5), lerp(shY,elbY,0.5), 14, 18, fa>0.5?0.26:0.08);
  drawPhase(ctx, W, H, phase, fa>0.5);
};

// ROW — 8s
DRAW.row = function(ctx, t, W, H){
  var ext, phase;
  if(t<0.12){      ext=0; phase="Brazos extendidos — espalda plana"; }
  else if(t<0.50){ ext=ease(phaseT(t,0.12,0.50)); phase="↑ Tirón 2.5s — codo a la cadera"; }
  else if(t<0.62){ ext=1; phase="Omóplato retraído — 1 segundo aquí"; }
  else if(t<0.92){ ext=1-ease(phaseT(t,0.62,0.92)); phase="↓ Extensión controlada"; }
  else {           ext=0; phase="Posición inicial"; }

  var floorY=H*0.88;
  drawFloor(ctx, W, floorY);

  var hX=W*0.80, hY=H*0.18;
  var hipX=W*0.48, hipY=H*0.52;
  var kneeX=W*0.43, kneeY=H*0.72;
  drawHead(ctx, hX, hY, 12);
  drawLimb(ctx, hX, hY+12, hipX, hipY, 16);
  drawLimb(ctx, hipX, hipY, kneeX, kneeY, 15);
  drawLimb(ctx, kneeX, kneeY, W*0.38, floorY, 12);
  drawLimb(ctx, W*0.26, floorY, W*0.50, floorY, 10);
  drawJoint(ctx, kneeX, kneeY, 7); drawJoint(ctx, hipX, hipY, 8);

  var shX=lerp(hX,hipX,0.80), shY=lerp(hY+12,hipY,0.80);
  var elbX=lerp(W*0.14,W*0.30,ext), elbY=lerp(H*0.52,H*0.42,ext);
  var handX=lerp(W*0.08,W*0.26,ext), handY=lerp(H*0.55,H*0.46,ext);

  drawLimb(ctx, shX, shY, elbX, elbY, 13);
  drawLimb(ctx, elbX, elbY, handX, handY, 11);
  drawJoint(ctx, elbX, elbY, 6);
  drawDumbbell(ctx, handX-8, handY, -0.15);

  drawMuscle(ctx, lerp(hX,hipX,0.42), lerp(hY,hipY,0.42), 20, 26, ext>0.5?0.26:0.08);
  drawPhase(ctx, W, H, phase, ext>0.5);
};

// LATERAL RAISE — 7s
DRAW.shoulder = function(ctx, t, W, H){
  var ra, phase;
  if(t<0.10){      ra=0; phase="Brazos al costado — codos levemente doblados"; }
  else if(t<0.45){ ra=ease(phaseT(t,0.10,0.45)); phase="↑ Elevar 2s — hasta la altura del hombro"; }
  else if(t<0.58){ ra=1; phase="Tope — ¡no subas más de los hombros!"; }
  else if(t<0.92){ ra=1-ease(phaseT(t,0.58,0.92)); phase="↓ Bajar controlado 2s"; }
  else {           ra=0; phase="Posición inicial"; }

  var floorY=H*0.88;
  drawFloor(ctx, W, floorY);
  var bX=W*0.5;
  drawHead(ctx, bX, H*0.10, 12);
  drawLimb(ctx, bX, H*0.22, bX, H*0.54, 16);
  drawLimb(ctx, bX, H*0.54, bX-8, H*0.72, 15);
  drawLimb(ctx, bX, H*0.54, bX+8, H*0.72, 15);
  drawLimb(ctx, bX-8, H*0.72, bX-10, floorY, 12);
  drawLimb(ctx, bX+8, H*0.72, bX+10, floorY, 12);
  drawLimb(ctx, bX-22, floorY, bX-2, floorY, 10);
  drawLimb(ctx, bX+2, floorY, bX+22, floorY, 10);

  var shY=H*0.30, armLen=48;
  var ang=lerp(0,-Math.PI*0.44,ra);
  var lEX=bX-12+Math.sin(ang)*armLen, lEY=shY+6-Math.cos(ang)*armLen+armLen;
  var lHX=bX-12+Math.sin(ang)*(armLen+24), lHY=shY+6-Math.cos(ang)*(armLen+24)+armLen;
  var rEX=bX+12-Math.sin(ang)*armLen, rHX=bX+12-Math.sin(ang)*(armLen+24);

  drawLimb(ctx, bX-12, shY+6, lEX, lEY, 12);
  drawLimb(ctx, lEX, lEY, lHX, lHY, 10);
  drawDumbbell(ctx, lHX, lHY, ang);
  drawLimb(ctx, bX+12, shY+6, rEX, lEY, 12);
  drawLimb(ctx, rEX, lEY, rHX, lHY, 10);
  drawDumbbell(ctx, rHX, lHY, -ang);
  drawJoint(ctx, bX-12, shY+6, 6); drawJoint(ctx, bX+12, shY+6, 6);

  drawMuscle(ctx, bX-30, shY+8, 14, 12, ra>0.4?0.28:0.08);
  drawMuscle(ctx, bX+30, shY+8, 14, 12, ra>0.4?0.28:0.08);
  drawPhase(ctx, W, H, phase, ra>0.4);
};

// JALÓN / PULL — 8s
DRAW.pull = function(ctx, t, W, H){
  var pu, phase;
  if(t<0.12){      pu=0; phase="Brazos extendidos — dorsales activados"; }
  else if(t<0.50){ pu=ease(phaseT(t,0.12,0.50)); phase="↓ Jalar al pecho 2.5s — codos al costado"; }
  else if(t<0.62){ pu=1; phase="Pecho hacia la barra — omóplatos juntos"; }
  else if(t<0.92){ pu=1-ease(phaseT(t,0.62,0.92)); phase="↑ Extensión controlada"; }
  else {           pu=0; phase="Posición inicial"; }

  drawBarbell(ctx, W*0.5, H*0.08, W*0.78);
  drawLimb(ctx, W*0.18, 0, W*0.18, H*0.10, 5, "#A0AEC0");
  drawLimb(ctx, W*0.82, 0, W*0.82, H*0.10, 5, "#A0AEC0");

  var lift=lerp(0,14,pu);
  var headY=H*0.42-lift, hipY=H*0.66-lift, shY=headY+26;
  var armY=lerp(H*0.08, shY+6, pu);
  var lAX=lerp(W*0.22,W*0.38,pu), rAX=lerp(W*0.78,W*0.62,pu);

  drawHead(ctx, W*0.5, headY, 12);
  drawLimb(ctx, W*0.5, headY+12, W*0.5, hipY, 16);
  drawLimb(ctx, W*0.5, hipY, W*0.44, hipY+H*0.20, 15);
  drawLimb(ctx, W*0.5, hipY, W*0.56, hipY+H*0.20, 15);
  drawLimb(ctx, W*0.5-14, shY, lAX, armY, 12);
  drawLimb(ctx, W*0.5+14, shY, rAX, armY, 12);
  drawJoint(ctx, W*0.5-14, shY, 6); drawJoint(ctx, W*0.5+14, shY, 6);

  drawMuscle(ctx, W*0.5, lerp(shY,hipY,0.4), 22, 20, pu>0.5?0.26:0.08);
  drawPhase(ctx, W, H, phase, pu>0.5);
};

// PEC DECK / APERTURAS EN MÁQUINA — 8s
DRAW.pecdeck = function(ctx, t, W, H){
  var cl, phase;
  if(t<0.12){      cl=0; phase="Brazos abiertos — siente el estiramiento del pecho"; }
  else if(t<0.48){ cl=ease(phaseT(t,0.12,0.48)); phase="→ Juntar 2.5s — el pecho mueve, no los brazos"; }
  else if(t<0.60){ cl=1; phase="Contracción máxima — exprime el pecho"; }
  else if(t<0.92){ cl=1-ease(phaseT(t,0.60,0.92)); phase="← Abrir controlado 2s — no dejes caer"; }
  else {           cl=0; phase="Posición abierta"; }

  var bX=W*0.5, shY=H*0.36;
  // Machine seat
  ctx.save(); ctx.beginPath(); ctx.roundRect(bX-W*0.12,H*0.56,W*0.24,H*0.14,6);
  ctx.fillStyle="#E2E8F0"; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(bX-W*0.08,H*0.28,W*0.16,H*0.30,6);
  ctx.fillStyle="#EDF2F7"; ctx.fill(); ctx.restore();

  drawHead(ctx, bX, H*0.16, 12);
  drawLimb(ctx, bX, H*0.28, bX, H*0.54, 16);
  drawLimb(ctx, bX, H*0.54, bX-8, H*0.70, 15);
  drawLimb(ctx, bX, H*0.54, bX+8, H*0.70, 15);

  var padOpen=W*0.22, padClosed=W*0.44;
  var lPX=lerp(padOpen,padClosed,cl), rPX=lerp(W-padOpen,W-padClosed,cl);
  var aY=shY+14;

  // Pads (lime color)
  ctx.save(); ctx.beginPath(); ctx.roundRect(lPX-10,aY-6,20,40,8);
  ctx.fillStyle="#C8E000"; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(rPX-10,aY-6,20,40,8);
  ctx.fillStyle="#C8E000"; ctx.fill(); ctx.restore();

  drawLimb(ctx, bX-14, shY, lPX+2, aY+18, 12);
  drawLimb(ctx, bX+14, shY, rPX-2, aY+18, 12);
  drawJoint(ctx, bX-14, shY, 6); drawJoint(ctx, bX+14, shY, 6);

  drawMuscle(ctx, bX, shY+22, 30, 18, cl>0.5?0.32:0.10);
  drawPhase(ctx, W, H, phase, cl>0.5);
};

// PRESS MILITAR — 8s
DRAW.ohp = function(ctx, t, W, H){
  var floorY=H*0.88, barLow=H*0.34, barHigh=H*0.08;
  var barY, phase;
  if(t<0.12){       barY=barLow; phase="Barra en clavículas — core activado"; }
  else if(t<0.48){  barY=lerp(barLow,barHigh,ease(phaseT(t,0.12,0.48))); phase="↑ Press overhead 2.5s — empuja vertical"; }
  else if(t<0.60){  barY=barHigh; phase="Extensión — orejas entre los brazos"; }
  else if(t<0.88){  barY=lerp(barHigh,barLow,ease(phaseT(t,0.60,0.88))); phase="↓ Bajar controlado 2s"; }
  else {            barY=barLow; phase="Posición inicial"; }

  var bX=W*0.5, shY=H*0.30;
  drawFloor(ctx, W, floorY);
  drawHead(ctx, bX, H*0.12, 12);
  drawLimb(ctx, bX, H*0.24, bX, H*0.54, 16);
  drawLimb(ctx, bX, H*0.54, bX-8, H*0.72, 15); drawLimb(ctx, bX, H*0.54, bX+8, H*0.72, 15);
  drawLimb(ctx, bX-8, H*0.72, bX-10, floorY, 12); drawLimb(ctx, bX+8, H*0.72, bX+10, floorY, 12);
  drawLimb(ctx, bX-22, floorY, bX+22, floorY, 10);

  var ap=1-(barY-barHigh)/(barLow-barHigh);
  var elbY=lerp(shY+12, shY-22, ap);
  drawLimb(ctx, bX-14, shY, bX-24, elbY, 12);
  drawLimb(ctx, bX+14, shY, bX+24, elbY, 12);
  drawLimb(ctx, bX-24, elbY, bX-22, barY+4, 10);
  drawLimb(ctx, bX+24, elbY, bX+22, barY+4, 10);
  drawJoint(ctx, bX-24, elbY, 5); drawJoint(ctx, bX+24, elbY, 5);

  drawBarbell(ctx, bX, barY, W*0.72);
  drawMuscle(ctx, bX, shY+2, 30, 14, ap>0.5?0.22:0.08);
  drawPhase(ctx, W, H, phase, ap>0.5);
};

// CORE / CRUNCH — 7s
DRAW.core = function(ctx, t, W, H){
  var cr, phase;
  if(t<0.10){      cr=0; phase="Lumbar pegada al suelo — manos en orejas"; }
  else if(t<0.42){ cr=ease(phaseT(t,0.10,0.42)); phase="↑ Exhala y sube 2s — abdomen aprieta"; }
  else if(t<0.55){ cr=1; phase="Contracción máxima — mantén 1s"; }
  else if(t<0.88){ cr=1-ease(phaseT(t,0.55,0.88)); phase="↓ Bajar lento 2s — lumbar siempre pegada"; }
  else {           cr=0; phase="Posición inicial"; }

  var floorY=H*0.78;
  drawFloor(ctx, W, floorY);
  var hipX=W*0.5, hipY=floorY-12;
  drawLimb(ctx, hipX-26, floorY, hipX+26, floorY, 14); // pelvis
  var kneeX=W*0.5, kneeY=H*0.54;
  drawLimb(ctx, hipX, floorY-8, kneeX, kneeY, 14);
  drawLimb(ctx, kneeX, kneeY, W*0.5, floorY-4, 12);
  drawLimb(ctx, W*0.5-14, floorY, W*0.5+14, floorY, 9);

  var cAng=lerp(Math.PI*0.46, Math.PI*0.06, cr);
  var tLen=H*0.28;
  var tTX=hipX-Math.sin(cAng)*tLen, tTY=hipY-Math.cos(cAng)*tLen;
  drawLimb(ctx, hipX, hipY, tTX, tTY, 16);
  drawHead(ctx, tTX, tTY-14, 12);
  drawLimb(ctx, tTX-4, tTY-2, tTX-14, tTY+8, 10);
  drawLimb(ctx, tTX+4, tTY-2, tTX+14, tTY+8, 10);

  drawMuscle(ctx, lerp(hipX,tTX,0.4), lerp(hipY,tTY,0.4), 20, 16, cr>0.4?0.32:0.08);
  drawPhase(ctx, W, H, phase, cr>0.4);
};

// CARDIO — 1.4s cycle
DRAW.cardio = function(ctx, t, W, H){
  var floorY=H*0.86;
  drawFloor(ctx, W, floorY);
  var bX=W*0.5;
  var lPhase=Math.sin(t*Math.PI*2)*0.38;

  drawHead(ctx, bX-4, H*0.11, 12);
  drawLimb(ctx, bX-4, H*0.23, bX, H*0.50, 15);

  var tLen=H*0.20, sLen=H*0.18;
  var flA=Math.PI*0.45+lPhase;
  var flKX=bX+tLen*Math.sin(flA)*0.7, flKY=H*0.50+tLen*Math.cos(flA)*0.7;
  var flSA=flA+0.3;
  var flFX=flKX+sLen*Math.sin(flSA)*0.7, flFY=Math.min(flKY+sLen*Math.cos(flSA)*0.7,floorY);

  drawLimb(ctx, bX, H*0.50, flKX, flKY, 14);
  drawLimb(ctx, flKX, flKY, flFX, flFY, 11);
  drawJoint(ctx, flKX, flKY, 6);

  var blA=Math.PI*0.45-lPhase;
  var blKX=bX+tLen*Math.sin(-blA+Math.PI*0.2)*0.7, blKY=H*0.50+tLen*Math.cos(blA)*0.7;
  drawLimb(ctx, bX, H*0.50, blKX, blKY, 14, "#5A8000");
  drawLimb(ctx, blKX, blKY, blKX-8, floorY, 11, "#5A8000");

  var aLen=36, aS=-lPhase*0.6;
  drawLimb(ctx, bX-14, H*0.30, bX-14+aLen*Math.sin(aS+0.4), H*0.34+aLen*Math.cos(aS+0.4), 10);
  drawLimb(ctx, bX+14, H*0.30, bX+14+aLen*Math.sin(-aS-0.4), H*0.34+aLen*Math.cos(-aS-0.4), 10, "#5A8000");

  drawPhase(ctx, W, H, "Cardio — frecuencia en zona aeróbica", false);
};

// LUNGE — 8s
DRAW.lunge = function(ctx, t, W, H){
  var ld, phase;
  if(t<0.10){      ld=0; phase="Posición inicial"; }
  else if(t<0.45){ ld=ease(phaseT(t,0.10,0.45)); phase="↓ Descender 2.5s — torso erguido"; }
  else if(t<0.58){ ld=1; phase="Rodilla trasera cerca del suelo"; }
  else if(t<0.90){ ld=1-ease(phaseT(t,0.58,0.90)); phase="↑ Empujar con el talón delantero (2s)"; }
  else {           ld=0; phase="Posición inicial"; }

  var floorY=H*0.88;
  drawFloor(ctx, W, floorY);
  var drop=lerp(0,H*0.14,ld), bX=W*0.46;

  drawHead(ctx, bX, H*0.14+drop, 12);
  drawLimb(ctx, bX, H*0.26+drop, bX, H*0.50+drop, 16);

  // Front leg
  var fKX=W*0.34, fKY=H*0.50+drop+H*0.10;
  var fFX=W*0.30;
  drawLimb(ctx, bX, H*0.50+drop, fKX, fKY, 15);
  drawLimb(ctx, fKX, fKY, fFX, floorY, 12);
  drawLimb(ctx, fFX-10, floorY, fFX+22, floorY, 10);
  drawJoint(ctx, fKX, fKY, 7);

  // Rear leg
  var rKX=W*0.60, rKY=lerp(H*0.50+drop+H*0.08, floorY-18, ld);
  var rFX=W*0.66;
  drawLimb(ctx, bX, H*0.50+drop, rKX, rKY, 15, "#5A8000");
  drawLimb(ctx, rKX, rKY, rFX, floorY, 12, "#5A8000");
  drawLimb(ctx, rFX-10, floorY, rFX+14, floorY, 10, "#5A8000");
  drawJoint(ctx, rKX, rKY, 7);

  drawMuscle(ctx, lerp(bX,fKX,0.4), lerp(H*0.50+drop,fKY,0.4), 18, 22, ld>0.5?0.24:0.10);
  drawPhase(ctx, W, H, phase, ld>0.5);
};

// DEFAULT — dumbbell float
DRAW.default = function(ctx, t, W, H){
  var pu=(Math.sin(t*Math.PI*2-Math.PI/2)+1)/2;
  var dbY=lerp(H*0.35,H*0.58,pu);
  ctx.save(); ctx.beginPath(); ctx.ellipse(W*0.5,H*0.76,lerp(28,18,pu),5,0,0,Math.PI*2);
  ctx.fillStyle="rgba(0,0,0,0.07)"; ctx.fill(); ctx.restore();
  drawDumbbell(ctx, W*0.5, dbY, 0);
  ctx.save(); ctx.strokeStyle="#C8E000"; ctx.lineWidth=3; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(W*0.5,dbY-26); ctx.lineTo(W*0.5,dbY-46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W*0.5-7,dbY-38); ctx.lineTo(W*0.5,dbY-48); ctx.lineTo(W*0.5+7,dbY-38); ctx.stroke();
  ctx.restore();
  drawPhase(ctx, W, H, "Técnica correcta — control en todo el recorrido", false);
};

// ── TYPE DETECTOR ─────────────────────────────────────────
function getType(nombre){
  var n=(nombre||"").toLowerCase()
    .replace(/[áàâ]/g,"a").replace(/[éèê]/g,"e").replace(/[íìî]/g,"i")
    .replace(/[óòô]/g,"o").replace(/[úùû]/g,"u").replace(/ñ/g,"n");
  var h=function(k){ return n.indexOf(k)!==-1; };
  if(h("pec deck")||h("peck deck")||h("apertura")&&h("maquina")) return "pecdeck";
  if(h("militar")||h("ohp")||h("overhead")) return "ohp";
  if(h("press")||(h("fondo")&&!h("banco"))||h("push up")||h("flexion")) return "press";
  if(h("sentadilla")||h("squat")||h("cuclilla")) return "squat";
  if(h("peso muerto")||h("deadlift")||h("rdl")||h("rumano")||h("bisagra")) return "deadlift";
  if(h("curl")||h("bicep")||h("rosca")) return "curl";
  if(h("jalon")||h("dominad")||h("pull up")||h("chin up")) return "pull";
  if(h("remo")||h("row")&&!h("cardio")) return "row";
  if(h("elevacion")||(h("lateral")||h("frontal")||h("pajaro")||h("bird"))||h("deltoid")) return "shoulder";
  if(h("plancha")||h("plank")||h("crunch")||h("abdomen")||h("abdominal")||h("core")||h("sit up")||h("russian")) return "core";
  if(h("cardio")||h("correr")||h("running")||h("cinta")||h("bicicleta")||h("sprint")||h("hiit")||h("burpee")) return "cardio";
  if(h("zancada")||h("lunge")||h("step")||h("bulgar")||h("split")) return "lunge";
  return "default";
}

var DURATIONS = { press:8,squat:9,deadlift:9,curl:7,row:8,shoulder:7,pull:8,pecdeck:8,ohp:8,core:7,cardio:1.4,lunge:8,default:4 };
var _loops = {};

// ── PUBLIC API ─────────────────────────────────────────────
window.getEjercicioAnimHTML = function(nombre, uid){
  uid = uid || ("a"+Math.random().toString(36).slice(2,8));
  var type = getType(nombre);
  return '<canvas id="ej-anim-'+uid+'" data-ej="'+(nombre||"").replace(/"/g,"&quot;")+'" data-type="'+type+'" '+
    'width="240" height="280" style="width:100%;height:auto;display:block;"></canvas>';
};

window.startEjercicioAnim = function(canvasId, nombre){
  var canvas = document.getElementById(canvasId);
  if(!canvas) return;
  var type = canvas.getAttribute("data-type") || getType(nombre || canvas.getAttribute("data-ej") || "");
  var fn = DRAW[type] || DRAW.default;
  var dur = (DURATIONS[type] || 6) * 1000;
  if(_loops[canvasId]) cancelAnimationFrame(_loops[canvasId]);
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var start = null;
  function frame(ts){
    if(!start) start = ts;
    var t = ((ts - start) / dur) % 1;
    ctx.clearRect(0, 0, W, H);
    // Subtle gradient bg
    var g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"rgba(200,224,0,0.04)");
    g.addColorStop(1,"rgba(242,242,247,0)");
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    fn(ctx, t, W, H);
    _loops[canvasId] = requestAnimationFrame(frame);
  }
  _loops[canvasId] = requestAnimationFrame(frame);
};

window.stopEjercicioAnim = function(canvasId){
  if(_loops[canvasId]){ cancelAnimationFrame(_loops[canvasId]); delete _loops[canvasId]; }
};

window.startAllAnimaciones = function(){
  document.querySelectorAll("canvas[data-ej]").forEach(function(c){
    window.startEjercicioAnim(c.id);
  });
};

// Compatibility
window.getEjercicioSVG = function(){ return null; };

window.getEjercicioTecnica = function(nombre){
  var type = getType(nombre || "");
  return window.TECNICA_EJ[type] || window.TECNICA_EJ.default;
};

})();
