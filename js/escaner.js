// escaner.js — lee el código de barras de un producto, dice qué tiene, le pone un puntaje del 1 al 10 y lo compara con el día de la persona.
// Datos: Open Food Facts (base abierta, la llena la gente). Lo que no está se copia de la etiqueta y queda guardado.
(function(){
  "use strict";
  var API = "https://world.openfoodfacts.org/api/v2/product/", CAMPOS = "code,product_name,product_name_es,brands,quantity,serving_quantity,nutriments,nutriscore_grade,nova_group,ingredients_text,ingredients_text_es,allergens_tags,categories_tags,image_front_small_url";

  // ── LEER LAS BARRAS ── EAN-13, UPC-A y EAN-8. Sirve en iPhone, que no trae lector propio en el navegador
  var L = ["3211","2221","2122","1411","1132","1231","1114","1312","1213","3112"].map(function(s){ return s.split("").map(Number); });
  var G = L.map(function(p){ return p.slice().reverse(); }), PAR = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
  function valido(c){ if(!/^(\d{8}|\d{12,13})$/.test(c)) return false; var s = 0; for(var i = c.length - 2, k = 3; i >= 0; i--, k = 4 - k) s += c[i]*k; return (10 - s % 10) % 10 === +c[c.length - 1]; }
  function cifra(r, i, mod, tabla){
    var t = r[i] + r[i+1] + r[i+2] + r[i+3], best = -1, m = 9, m2 = 9;
    if(Math.abs(t/mod - 7) > 1.6) return null;
    for(var d = 0; d < 10; d++){ var e = 0; for(var k = 0; k < 4; k++) e += .45*Math.abs(r[i+k]*7/t - tabla[d][k]) + (k < 3 ? .55*Math.abs((r[i+k] + r[i+k+1])*7/t - tabla[d][k] - tabla[d][k+1]) : 0); if(e < m){ m2 = m; m = e; best = d; } else if(e < m2) m2 = e; }
    return m > 1.3 || m2 - m < .3 ? null : [best, m]; // dudosa: mejor no leerla
  }
  function guardas(r, i, n, mod){ for(var k = 0; k < n; k++) if(Math.abs(r[i+k]/mod - 1) > .8 || (k && Math.abs((r[i+k] + r[i+k-1])/mod - 2) > .8)) return false; return true; }
  function desde(r, i, n){ // n = cifras por lado: 6 en EAN-13, 4 en EAN-8
    var N = 11 + n*8, tot = 0, k; if(i + N > r.length) return null;
    for(k = 0; k < N; k++) tot += r[i+k];
    var mod = tot/(11 + n*14); if(mod < .9 || (i && r[i-1] < mod*4)) return null;
    if(!guardas(r, i, 3, mod) || !guardas(r, i + 3 + n*4, 5, mod) || !guardas(r, i + N - 3, 3, mod)) return null;
    var out = "", par = "";
    for(k = 0; k < n; k++){ var a = cifra(r, i + 3 + k*4, mod, L), b = n === 6 ? cifra(r, i + 3 + k*4, mod, G) : null; if(!a && !b || (a && b && Math.abs(a[1] - b[1]) < .3)) return null; if(a && (!b || a[1] <= b[1])){ out += a[0]; par += "L"; } else { out += b[0]; par += "G"; } }
    if(n === 6){ var p = PAR.indexOf(par); if(p < 0) return null; out = p + out; }
    for(k = 0; k < n; k++){ var c = cifra(r, i + 8 + n*4 + k*4, mod, L); if(!c) return null; out += c[0]; }
    return valido(out) ? out : null;
  }
  function linea(v){
    var n = v.length, ac = new Float32Array(n + 1), i, R = Math.max(12, n >> 5), r = [], col = 0, l = 0, mn = 255, mx = 0;
    for(i = 0; i < n; i++){ if(v[i] < mn) mn = v[i]; if(v[i] > mx) mx = v[i]; } if(mx - mn < 18) return null; var hi = Math.max(2, (mx - mn)*.045); // margen para que el ruido no parta las franjas
    for(i = 0; i < n; i++) ac[i+1] = ac[i] + v[i];
    for(i = 0; i < n; i++){ var a = Math.max(0, i - R), b = Math.min(n, i + R), me = (ac[b] - ac[a])/(b - a), o = v[i] < me - hi ? 1 : v[i] > me + hi ? 0 : col; if(o !== col){ r.push(l); l = 0; col = o; } l++; }
    r.push(l); // r[0] es blanco; los impares son barras
    for(var vuelta = 0; vuelta < 2; vuelta++){
      for(i = vuelta && r.length % 2 ? 1 : vuelta ? 0 : 1; i < r.length; i += 2){ var c = desde(r, i, 6) || desde(r, i, 4); if(c) return c; }
      r = r.slice().reverse();
    }
    return null;
  }
  // Dos franjas de la imagen tienen que dar el mismo número
  function leerImagen(d, w, h){
    var vistos = {};
    for(var k = 0; k < 15; k++){
      var y = Math.round(h*(.5 + (k % 2 ? 1 : -1)*Math.ceil(k/2)*.055)), v = new Float32Array(w), x, q; if(y < 2 || y > h - 3) continue;
      for(x = 0; x < w; x++){ v[x] = 0; for(q = -2; q < 3; q++){ var i = ((y+q)*w + x)*4; v[x] += (d[i]*.3 + d[i+1]*.59 + d[i+2]*.11)/5; } }
      var c = linea(v); if(c){ if(vistos[c]) return c; vistos[c] = 1; }
    }
    return null;
  }

  // ── PUNTAJE ── nota de nutrición de la A a la E (puntos por energía, azúcar, grasa saturada, sal, fibra y proteína) y cuánto se procesó
  function pasos(x, t){ var n = 0; while(n < t.length && x > t[n]) n++; return n; }
  function serie(a, n){ var l = []; for(var i = 1; i <= n; i++) l.push(a*i); return l; }
  function letra(p){
    var kj = p.kcal*4.184, m, b;
    if(p.bebida){
      if(p.kcal < 1 && p.azucar < .1 && /water|agua/.test(p.cat)) return "a";
      m = pasos(kj, [30,90,150,210,240,270,300,330,360,390]) + pasos(p.azucar, [.5,2,3.5,5,6,7,8,9,10,11]) + pasos(p.sat, serie(1,10)) + pasos(p.sal, serie(.2,20)); b = m - pasos(p.prot, [1.2,1.5,1.8,2.1,2.4,2.7,3]);
      return b <= 2 ? "b" : b <= 6 ? "c" : b <= 9 ? "d" : "e";
    }
    m = pasos(kj, serie(335,10)) + pasos(p.azucar, [3.4,6.8,10,14,17,20,24,27,31,34,37,41,44,48,51]) + pasos(p.sat, serie(1,10)) + pasos(p.sal, serie(.2,20));
    b = m - pasos(p.fibra, [3,4.1,5.2,6.3,7.4]) - (m < 11 ? pasos(p.prot, [2.4,4.8,7.2,9.6,12,14,17]) : 0);
    return b <= 0 ? "a" : b <= 2 ? "b" : b <= 10 ? "c" : b <= 18 ? "d" : "e";
  }
  function puntaje(p){
    var g = /^[a-e]$/.test(p.nota || "") ? p.nota : letra(p), n = { a:9, b:7.6, c:5.6, d:3.6, e:2 }[g];
    n += p.nova === 4 ? -.7 : p.nova === 1 ? 1 : 0;
    return Math.max(1, Math.min(10, Math.round(n)));
  }
  function dice(n){ return n >= 8 ? "Muy buena opción" : n >= 6 ? "Buena opción" : n >= 4 ? "Está bien de vez en cuando" : "Mejor poco y no todos los días"; }
  function f1(x){ return String(Math.round(x*10)/10).replace(".", ","); }
  // Por qué ese número, en palabras. Límites por 100 g o 100 ml
  function porque(p){
    var b = p.bebida ? .5 : 1, l = [];
    if(p.azucar > 22.5*b) l.push([0, "Mucha azúcar", p.azucar]); else if(p.azucar <= 5*b) l.push([1, "Poca azúcar", p.azucar]); else l.push([2, "Azúcar media", p.azucar]);
    if(p.sat > 5*b) l.push([0, "Mucha grasa saturada", p.sat]); else if(p.sat <= 1.5*b) l.push([1, "Poca grasa saturada", p.sat]);
    if(p.sal > 1.5*b) l.push([0, "Mucha sal", p.sal]); else if(p.sal <= .3*b) l.push([1, "Poca sal", p.sal]);
    if(p.fibra >= 6) l.push([1, "Mucha fibra", p.fibra]); else if(p.fibra >= 3) l.push([1, "Tiene fibra", p.fibra]);
    if(p.prot >= 12) l.push([1, "Mucha proteína", p.prot]);
    if(p.nova === 4) l.push([0, "Ultraprocesado", null]); else if(p.nova === 1) l.push([1, "Casi sin procesar", null]);
    return l.sort(function(a, b){ return [0,2,1].indexOf(a[0]) - [0,2,1].indexOf(b[0]); });
  }

  // ── DATOS ──
  function n(x){ x = parseFloat(x); return isFinite(x) && x > 0 ? x : 0; }
  function mios(){ return window.db.getDato(window.ALUMNO_ID, "productos") || {}; }
  function arma(c, x){
    var u = x.nutriments || {}, cat = (x.categories_tags || []).join(" "), kcal = n(u["energy-kcal_100g"]) || n(u["energy_100g"])/4.184;
    return { codigo:c, nombre:String(x.product_name_es || x.product_name || "").trim().slice(0, 80), marca:String(x.brands || "").split(",")[0].slice(0, 40), foto:/^https:\/\/images\.openfoodfacts\.org\//.test(x.image_front_small_url || "") ? x.image_front_small_url : "",
      kcal:kcal, prot:n(u.proteins_100g), carb:n(u.carbohydrates_100g), azucar:n(u.sugars_100g), gras:n(u.fat_100g), sat:n(u["saturated-fat_100g"]), sal:n(u.salt_100g), fibra:n(u.fiber_100g), porcion:n(x.serving_quantity),
      falta:["energy-kcal_100g","sugars_100g","saturated-fat_100g","salt_100g"].filter(function(k){ return u[k] == null || u[k] === ""; }), cero:u["energy-kcal_100g"] === 0 || u["energy-kcal_100g"] === "0",
      nota:x.nutriscore_grade, nova:+x.nova_group || 0, ing:String(x.ingredients_text_es || x.ingredients_text || "").slice(0, 1500), aler:x.allergens_tags || [], cat:cat, bebida:/en:beverages/.test(cat) && !/en:(milks|dairy-drinks)/.test(cat) };
  }
  function busca(c){
    var g = mios()[c]; if(g) return Promise.resolve(g);
    var k = window.AbortController ? new AbortController() : null, t = setTimeout(function(){ if(k) k.abort(); }, 12000);
    return fetch(API + c + "?fields=" + CAMPOS, k ? { signal:k.signal } : {}).then(function(r){ clearTimeout(t); if(r.status === 404) return null; if(!r.ok) throw new Error("red"); return r.json(); }, function(e){ clearTimeout(t); throw e; })
      .then(function(d){ return d && d.status === 1 && d.product ? arma(c, d.product) : null; });
  }
  // Lo que la persona dijo que no come, buscado en los ingredientes y alérgenos
  var ALE = { leche:"milk", queso:"milk", yogur:"milk", huevo:"eggs", mani:"peanuts", pescado:"fish", atun:"fish", camaron:"crustaceans", tofu:"soybeans", pan:"gluten", avena:"gluten" };
  function choca(p){
    var r = ((window.db.getDato(window.ALUMNO_ID, "mi_comida") || {}).r || {}).gustos; if(!r) return [];
    var a = r.alergia || [];
    return (r.no || []).concat(r.noVer || [], a).filter(function(k, i, l){ return l.indexOf(k) === i; }).filter(function(k){ return window.Gustos.hay(p.ing, k) || (a.indexOf(k) >= 0 && ALE[k] && p.aler.indexOf("en:" + ALE[k]) >= 0); }).map(function(k){ return [window.Gustos.nombre(k), a.indexOf(k) >= 0]; });
  }

  // ── PANTALLAS ──
  var E = function(s){ return window.IOS.esc(s); };
  function abrir(){
    var viva = true, st = null, rep = "", busy = false;
    function para(){ viva = false; if(st) st.getTracks().forEach(function(t){ t.stop(); }); st = null; }
    var h = window.IOS.hoja("<div class='es-v'><video playsinline muted></video><i></i></div><h1>Apunta a las barras</h1><p class='sub' id='es-m' role='status'>Pon el código dentro del cuadro.</p>" +
      "<div class='nf'><button id='es-f'>Usar una foto</button><button id='es-n'>Escribir el número</button></div><input type='file' accept='image/*' id='es-i' hidden>", { titulo:"Escanear producto", alta:true, alCerrar:para });
    var v = h.cuerpo.querySelector("video"), m = h.cuerpo.querySelector("#es-m"), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently:true });
    function listo(cod){ if(!viva) return; para(); if(navigator.vibrate) navigator.vibrate(40); muestra(h, cod); }
    var det = null; if("BarcodeDetector" in window) try { det = new window.BarcodeDetector({ formats:["ean_13","ean_8","upc_a"] }); } catch(e){}
    function mira(){
      if(!viva) return;
      if(v.videoWidth && !busy){
        busy = true; var w = v.videoWidth, a = v.videoHeight, W = Math.min(960, w), H = Math.round(a*.5*W/w); c.width = W; c.height = H; x.drawImage(v, 0, a*.25, w, a*.5, 0, 0, W, H);
        var propio = function(){ return leerImagen(x.getImageData(0, 0, W, H).data, W, H); };
        (det ? det.detect(c).then(function(l){ var q = l.filter(function(z){ return valido(z.rawValue); })[0]; return q ? q.rawValue : propio(); }, propio) : Promise.resolve(propio())).then(function(cod){ busy = false; if(cod && cod === rep) return listo(cod); if(cod) rep = cod; });
      }
      setTimeout(mira, 110);
    }
    if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
      navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ ideal:"environment" }, width:{ ideal:1280 } }, audio:false }).then(function(s){
        if(!viva){ s.getTracks().forEach(function(t){ t.stop(); }); return; } st = s; v.srcObject = s; v.play().catch(function(){}); mira();
        setTimeout(function(){ if(viva) m.textContent = "¿No lo lee? Acércate, busca más luz o usa una foto."; }, 9000);
      }, function(){ h.cuerpo.querySelector(".es-v").hidden = true; m.textContent = "No hay permiso para la cámara. Puedes usar una foto o escribir el número."; });
    } else { h.cuerpo.querySelector(".es-v").hidden = true; m.textContent = "Usa una foto o escribe el número."; }
    var ent = h.cuerpo.querySelector("#es-i"); h.cuerpo.querySelector("#es-f").onclick = function(){ ent.click(); };
    ent.onchange = function(){ var f = ent.files[0]; ent.value = ""; if(!f) return; var u = URL.createObjectURL(f), im = new Image(); m.textContent = "Leyendo la foto…";
      im.onerror = function(){ URL.revokeObjectURL(u); m.textContent = "Esa foto no se pudo abrir."; };
      im.onload = function(){ URL.revokeObjectURL(u); var cod = null; [1400,900,600].forEach(function(W){ [0,1].forEach(function(gi){ if(cod) return; var k = Math.min(1, W/Math.max(im.width, im.height)), w = Math.round(im.width*k), a = Math.round(im.height*k); c.width = gi ? a : w; c.height = gi ? w : a; if(gi){ x.translate(a, 0); x.rotate(Math.PI/2); } x.drawImage(im, 0, 0, w, a); x.setTransform(1,0,0,1,0,0); cod = leerImagen(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); }); });
        if(cod) listo(cod); else m.textContent = "No encontré el código en esa foto. Que se vean todas las barras, rectas y con luz."; }; im.src = u; };
    h.cuerpo.querySelector("#es-n").onclick = function(){ para(); numero(h); };
  }
  function numero(h){
    h.poner("<h1>Escribe el número</h1><p class='sub'>Está debajo de las barras. Son 8, 12 o 13 cifras.</p><label class='mt-c' style='margin:0 16px'><input class='es-in' id='es-c' inputmode='numeric' autocomplete='off' maxlength='13' aria-label='Número del código'></label><p class='gl-n' id='es-e' role='alert' style='padding:8px 22px'></p>", "<button class='bt'>Buscar</button>");
    var i = h.cuerpo.querySelector("#es-c"); i.focus();
    h.pie.firstChild.onclick = function(){ var c = i.value.replace(/\D/g, ""); if(!valido(c)){ h.cuerpo.querySelector("#es-e").textContent = "Ese número no es correcto. Revísalo."; return; } muestra(h, c); };
  }
  function muestra(h, c){
    h.poner("<div class='es-b'></div><h1 role='status'>Buscando el producto</h1><p class='sub'>" + c + "</p>", "");
    busca(c).then(function(p){
      if(p && p.nombre && (p.kcal || p.cero)) return ficha(h, p);
      etiqueta(h, c, p);
    }, function(){ h.poner("<h1>Sin conexión</h1><p class='sub'>No pude buscar el producto. Revisa tu internet.</p>", "<button class='bt'>Intentar de nuevo</button>"); h.pie.firstChild.onclick = function(){ muestra(h, c); }; });
  }
  function ficha(h, p){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID) || {}, pl = window.db.getPlanPorId(a.plan_alimentacion_id), dia = pl && +pl.calorias_objetivo || 0, N = puntaje(p), g = Math.round(p.porcion >= 5 && p.porcion <= 500 ? p.porcion : p.bebida ? 250 : 30), u = p.bebida ? "ml" : "g", col = N >= 6 ? "b" : N >= 4 ? "m" : "x", ch = choca(p), inc = !p.mio && p.falta && p.falta.length;
    h.poner("<div class='es-t'>" + (p.foto ? "<img alt='' src='" + E(p.foto) + "'>" : "") + "<div><h1>" + E(p.nombre) + "</h1><p>" + E(p.marca) + "</p></div></div>" +
      "<div class='es-p " + col + "'><div class='es-n' aria-label='Puntaje " + N + " de 10'><b>" + N + "</b><span>de 10</span></div><div><strong>" + dice(N) + "</strong><div class='es-r' aria-hidden='true'>" + Array.apply(0, Array(10)).map(function(_, i){ return "<i" + (i < N ? " class='si' style='animation-delay:" + i*45 + "ms'" : "") + "></i>"; }).join("") + "</div></div></div>" +
      ch.map(function(c){ return "<p class='es-a'>" + (c[1] ? "<b>Cuidado: puede tener " + E(c[0]) + ".</b> Dijiste que te hace daño. Lee la etiqueta antes de comerlo." : "<b>Tiene " + E(c[0]) + ".</b> Dijiste que no te gusta.") + "</p>"; }).join("") +
      "<section class='gl'><div class='gl-t'>Por qué ese puntaje</div><div class='gl-c'>" + porque(p).map(function(l){ return "<div class='gl-f sin'><i class='es-o " + "xbm"[l[0]] + "'></i><span class='gl-x'>" + l[1] + "</span><span class='gl-v'>" + (l[2] == null ? "" : f1(l[2]) + " g") + "</span></div>"; }).join("") + "</div><div class='gl-n'>Cantidades por 100 " + u + "." + (inc ? " Faltan algunos datos de este producto, así que el puntaje es aproximado." : "") + "</div></section>" +
      "<section class='gl'><div class='gl-t'>Cuánto vas a comer</div><div class='gl-c es-q'><button data-d='-1' aria-label='Menos'>−</button><b id='es-g' aria-live='polite'></b><button data-d='1' aria-label='Más'>+</button></div><div class='gl-n' id='es-d'></div></section><div class='fk' id='es-k'></div>" +
      "<p class='gl-n' style='padding:0 22px'>" + (p.mio ? "Datos que copiaste de la etiqueta." : "Datos de <a href='https://world.openfoodfacts.org/product/" + p.codigo + "' target='_blank' rel='noopener'>Open Food Facts</a>, los sube la gente y pueden tener errores.") + " El puntaje es una guía, no un consejo médico. <button class='es-l' id='es-ed'>Corregir datos</button></p>", "<button class='bt'>Agregar a mi día</button>");
    function v(k){ return Math.round(p[k]*g/100); }
    function pinta(){
      var pc = dia ? Math.round(p.kcal*g/dia) : 0; h.cuerpo.querySelector("#es-g").textContent = g + " " + u;
      h.cuerpo.querySelector("#es-d").textContent = dia ? "Es el " + pc + " % de tus calorías del día. " + (pc <= 10 ? "Cabe bien en tu plan." : pc <= 20 ? "Cuenta como una merienda completa." : "Es bastante para una sola cosa.") : "";
      h.cuerpo.querySelector("#es-k").innerHTML = [["kcal","kcal",""],["prot","Proteína"," g"],["azucar","Azúcar"," g"],["gras","Grasas"," g"]].map(function(k){ return "<div><b>" + v(k[0]) + k[2] + "</b><span>" + k[1] + "</span></div>"; }).join("");
    }
    pinta();
    h.cuerpo.querySelector(".es-q").onclick = function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var s = p.bebida ? 50 : g >= 100 && (b.dataset.d > 0 || g > 100) ? 25 : 10; g = Math.max(p.bebida ? 50 : 5, Math.min(1000, g + b.dataset.d*s)); pinta(); };
    h.cuerpo.querySelector("#es-ed").onclick = function(){ etiqueta(h, p.codigo, p, true); };
    h.pie.firstChild.onclick = function(){
      var id = window.ALUMNO_ID, f = window.db.fechaHoy(), d = window.db.getNutricion(id, f); d.extras = d.extras || [];
      d.extras.push({ nombre:E(p.nombre) + " (" + g + " " + u + ")", calorias:v("kcal"), proteina:v("prot"), carbos:v("carb"), grasas:v("gras") });
      window.db.saveNutricion(id, f, d); h.cerrar(); window.irAPagina("nutricion"); window.mostrarToast("Agregado: " + v("kcal") + " kcal");
    };
  }
  // No está en la base, o le faltan datos: se copia la etiqueta una vez y queda guardado
  function etiqueta(h, c, p, corrige){
    var k0 = p && p.kcal ? 1 : 0, C = [["porcion","Tamaño de la porción (g o ml)",100],["kcal","Calorías",p&&p.kcal],["gras","Grasa total (g)",p&&p.gras],["sat","Grasa saturada (g)",p&&p.sat],["carb","Carbohidratos (g)",p&&p.carb],["azucar","Azúcares (g)",p&&p.azucar],["fibra","Fibra (g)",p&&p.fibra],["prot","Proteína (g)",p&&p.prot],["sodio","Sodio (mg)",p&&p.sal*400]];
    h.poner("<h1>" + (corrige ? "Corrige los datos" : p && p.nombre ? "Le faltan datos" : "Aún no está en la lista") + "</h1><p class='sub'>Copia la tabla de la etiqueta. Lo guardo para la próxima vez.</p><div class='es-f'><label class='mt-c'><small>Nombre</small><input class='es-in' data-c='nombre' maxlength='80' value='" + E(p && p.nombre || "") + "'></label>" +
      C.map(function(x){ return "<label class='mt-c'><small>" + x[1] + "</small><input class='es-in' data-c='" + x[0] + "' inputmode='decimal' value='" + (x[2] && (k0 || x[0] === "porcion") ? f1(x[2]) : "") + "'></label>"; }).join("") +
      "<label class='es-z'><input type='checkbox' data-c='bebida'" + (p && p.bebida ? " checked" : "") + "> Es una bebida</label></div><p class='gl-n' id='es-e' role='alert' style='padding:0 22px'></p>", "<button class='bt'>Ver su puntaje</button>");
    h.pie.firstChild.onclick = function(){
      var o = {}, e = h.cuerpo.querySelector("#es-e"); h.cuerpo.querySelectorAll("[data-c]").forEach(function(i){ o[i.dataset.c] = i.type === "checkbox" ? i.checked : i.dataset.c === "nombre" ? i.value.trim() : n(i.value.replace(",", ".")); });
      var kc = h.cuerpo.querySelector("[data-c=kcal]").value.trim();
      if(!o.nombre || !o.porcion || !kc){ e.textContent = "Faltan el nombre, la porción o las calorías."; return; }
      var k = 100/o.porcion, r = { codigo:c, nombre:o.nombre, marca:p && p.marca || "", foto:p && p.foto || "", porcion:corrige && p.porcion || o.porcion, bebida:o.bebida, nova:p && p.nova || 0, ing:p && p.ing || "", aler:p && p.aler || [], cat:p && p.cat || "", mio:1, cero:!o.kcal };
      ["kcal","gras","sat","carb","azucar","fibra","prot"].forEach(function(z){ r[z] = o[z]*k; }); r.sal = o.sodio*k/400;
      if(r.kcal > 905 || r.gras + r.carb + r.prot > 105 || r.azucar > r.carb + 1 || r.sat > r.gras + 1){ e.textContent = "Algo no cuadra. Revisa la porción y los números."; return; }
      var l = mios(), ks = Object.keys(l); if(ks.length > 150) delete l[ks[0]]; l[c] = r; window.db.setDato(window.ALUMNO_ID, "productos", l); ficha(h, r);
    };
  }
  window.Escaner = { abrir:abrir, puntaje:puntaje, letra:letra, arma:arma, leerImagen:leerImagen, valido:valido, muestra:muestra };
  document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("[data-escaner]")) abrir(); });
})();
