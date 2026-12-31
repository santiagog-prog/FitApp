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

  // Lector principal: zxing-cpp (MIT), en js/lector. Lee torcido, de lado, movido y borroso. El de arriba queda de respaldo
  var lector = null, RUTA = (document.currentScript && document.currentScript.src || "").replace(/escaner\.js.*$/, "lector/");
  function prepara(){
    if(lector) return lector;
    lector = new Promise(function(ok, no){
      var x = document.createElement("script"); x.src = RUTA + "lector.js"; x.onerror = no;
      x.onload = function(){ window.ZXingWASM.prepareZXingModule({ overrides:{ locateFile:function(p){ return RUTA + p; } }, fireImmediately:true }).then(ok, no); }; document.head.appendChild(x);
    });
    lector.catch(function(){ lector = null; }); return lector;
  }
  var OPC = { formats:["EAN13","EAN8","UPCA"], tryHarder:true, tryRotate:true, tryInvert:false, maxNumberOfSymbols:1 };
  function bien(t){ t = String(t || "").replace(/\D/g, ""); return valido(t) ? t : null; }
  function leerCon(img){ return window.ZXingWASM.readBarcodes(img, OPC).then(function(l){ var q = l.filter(function(z){ return z.isValid !== false; })[0]; return q ? bien(q.text) : null; }); }

  // Seis formas de mirar el mismo cuadro: entero, de cerca, más nítido y girado. Una de ellas suele acertar aunque el código esté mal puesto
  var lz = document.createElement("canvas"), lx = lz.getContext("2d", { willReadFrequently:true });
  var MODOS = [[1,0,0],[.6,0,1],[.75,30,0],[.75,-30,0],[1,0,2],[.6,30,1],[.6,-30,1],[.45,0,2]];
  function vista(f, w, a, n){
    var o = MODOS[n % MODOS.length], sw = w*o[0], sh = a*o[0], e = Math.min(o[0] < 1 ? 2 : 1, 1100/Math.max(sw, sh)), W = Math.round(sw*e), H = Math.round(sh*e);
    lz.width = W; lz.height = H; lx.imageSmoothingQuality = "high"; lx.fillStyle = "#888"; lx.fillRect(0, 0, W, H); lx.translate(W/2, H/2); lx.rotate(o[1]*Math.PI/180); lx.drawImage(f, -w*e/2, -a*e/2, w*e, a*e); lx.setTransform(1,0,0,1,0,0);
    var im = lx.getImageData(0, 0, W, H); if(o[2]) nitida(im, o[2] === 2 ? 5 : 3, o[2] === 2 ? 4 : 2.5); return im;
  }
  // Quita el desenfoque: resta el promedio de alrededor (radio q) y exagera la diferencia
  function nitida(im, q, fz){
    var d = im.data, W = im.width, H = im.height, N = W*H, g = new Float32Array(N), t = new Float32Array(N), i, x, y, s, k = 2*q + 1;
    for(i=0;i<N;i++) g[i] = (d[i*4]*77 + d[i*4+1]*150 + d[i*4+2]*29)/256;
    for(y=0;y<H;y++){ i = y*W; s = 0; for(x=-q;x<=q;x++) s += g[i + Math.max(0, Math.min(W-1, x))]; for(x=0;x<W;x++){ t[i+x] = s/k; s += g[i + Math.min(W-1, x+q+1)] - g[i + Math.max(0, x-q)]; } }
    for(x=0;x<W;x++){ s = 0; for(y=-q;y<=q;y++) s += t[Math.max(0, Math.min(H-1, y))*W + x]; for(y=0;y<H;y++){ i = y*W + x; var v = g[i] + fz*(g[i] - s/k); d[i*4] = d[i*4+1] = d[i*4+2] = v < 0 ? 0 : v > 255 ? 255 : v; s += t[Math.min(H-1, y+q+1)*W + x] - t[Math.max(0, y-q)*W + x]; } }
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
  function limpio(t){ return String(t || "").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, "").trim(); }
  function arma(c, x){
    var u = x.nutriments || {}, cat = (x.categories_tags || []).join(" "), kcal = n(u["energy-kcal_100g"]) || n(u["energy_100g"])/4.184;
    // Muchos registros no dicen que es bebida, y como comida saldría con mejor nota de la que merece: se mira también el nombre
    var be = /en:beverages/.test(cat) && !/en:(milks|dairy-drinks)/.test(cat), tb = be ? null : bebidaDe(limpio(x.product_name_es || x.product_name) + " " + (x.brands || ""));
    return { codigo:c, nombre:limpio(x.product_name_es || x.product_name).slice(0, 80), marca:String(x.brands || "").split(",")[0].slice(0, 40), foto:/^https:\/\/images\.openfoodfacts\.org\//.test(x.image_front_small_url || "") ? x.image_front_small_url : "",
      kcal:kcal, prot:n(u.proteins_100g), carb:n(u.carbohydrates_100g), azucar:n(u.sugars_100g), gras:n(u.fat_100g), sat:n(u["saturated-fat_100g"]), sal:n(u.salt_100g), fibra:n(u.fiber_100g), porcion:n(x.serving_quantity),
      falta:["energy-kcal_100g","sugars_100g","saturated-fat_100g","salt_100g"].filter(function(k){ return u[k] == null || u[k] === ""; }), cero:u["energy-kcal_100g"] === 0 || u["energy-kcal_100g"] === "0",
      nota:x.nutriscore_grade, nova:+x.nova_group || (tb ? tb[10] : 0), ing:String(x.ingredients_text_es || x.ingredients_text || "").slice(0, 1500), aler:x.allergens_tags || [], cat:cat, bebida:be || !!tb };
  }
  function busca(c){
    var g = mios()[c]; if(g) return Promise.resolve(g);
    var k = window.AbortController ? new AbortController() : null, t = setTimeout(function(){ if(k) k.abort(); }, 12000);
    return fetch(API + c + "?fields=" + CAMPOS, k ? { signal:k.signal } : {}).then(function(r){ clearTimeout(t); if(r.status === 404) return null; if(!r.ok) throw new Error("red"); return r.json(); }, function(e){ clearTimeout(t); throw e; })
      .then(function(d){ return d && d.status === 1 && d.product ? arma(c, d.product) : null; });
  }
  // Por nombre, para lo que no sale por código. Primero lo de su país, que se saca de la zona horaria del teléfono: no pide permiso
  var PAIS = { Guayaquil:"ecuador", Galapagos:"ecuador", Bogota:"colombia", Lima:"peru", La_Paz:"bolivia", Santiago:"chile", Caracas:"venezuela", Mexico_City:"mexico", Monterrey:"mexico", Tijuana:"mexico", Cancun:"mexico", Buenos_Aires:"argentina", Montevideo:"uruguay", Asuncion:"paraguay", Panama:"panama", Costa_Rica:"costa-rica", Guatemala:"guatemala", El_Salvador:"el-salvador", Tegucigalpa:"honduras", Managua:"nicaragua", Santo_Domingo:"dominican-republic", Madrid:"spain" };
  var PRE = { ecuador:"786", colombia:"770", peru:"775", bolivia:"777", chile:"780", venezuela:"759", mexico:"750", argentina:"779", uruguay:"773", paraguay:"784", panama:"745", "costa-rica":"744", guatemala:"740", "el-salvador":"741", honduras:"742", nicaragua:"743", "dominican-republic":"746", spain:"84" };
  function pais(){ try { return PAIS[Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").pop()] || ""; } catch(e){ return ""; } }
  function pide(q){
    var k = window.AbortController ? new AbortController() : null, t = setTimeout(function(){ if(k) k.abort(); }, 12000);
    return fetch("https://search.openfoodfacts.org/search?page_size=24&langs=es,en&fields=code,product_name,product_name_es,brands,quantity,image_front_small_url,nutriments&q=" + encodeURIComponent(q), k ? { signal:k.signal } : {})
      .then(function(r){ if(!r.ok) throw new Error("red"); return r.json(); }).then(function(d){ clearTimeout(t); return d.hits || []; }, function(e){ clearTimeout(t); throw e; });
  }
  // Palabras sueltas, sin acentos ni plural: "galletas" también encuentra "galleta"
  function palabras(t){ return limpio(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(function(w){ return w && !/^(de|del|la|las|el|los|con|sin|y|o|a|en|al|sabor|para|and|or|not)$/.test(w); }).map(function(w){ return w.length > 4 ? w.replace(/([^aeiou])es$|s$/, "$1") : w; }); }
  function porNombre(txt){
    var w = palabras(txt).slice(0, 6), z = pais(), vi = {}; if(!w.length) return Promise.resolve([]);
    var q = w.map(function(x){ return x.length > 2 ? x + "*" : x; }), aqui = z ? ' (countries:"en:' + z + '" OR code:' + PRE[z] + "*)" : "";
    // Con tres palabras o más, también lo que coincide en todas menos una: la gente rara vez escribe el nombre exacto
    var casi = q.length > 2 ? "(" + q.map(function(_, i){ return "(" + q.filter(function(_, k){ return k !== i; }).join(" ") + ")"; }).join(" OR ") + ")" : "";
    var L = [[aqui ? q.join(" ") + aqui : "", 1], [q.join(" "), 0], [aqui && casi ? casi + aqui : "", 1]];
    return Promise.all(L.map(function(x){ return x[0] ? pide(x[0]).then(function(l){ return l.map(function(y){ y.aqui = x[1]; return y; }); }, function(){ return null; }) : []; })).then(function(l){
      if(!l[1] && !(l[0] || []).length && !(l[2] || []).length) throw new Error("red");
      return [].concat(l[0] || [], l[1] ? l[1].slice(0, 8) : [], l[2] || [], l[1] ? l[1].slice(8) : []).filter(function(x){
        var u = x.nutriments || {}, no = x.product_name_es || x.product_name, k = String(no).toLowerCase() + "|" + (x.brands || [])[0] + "|" + (x.quantity || "");
        if(!no || !(n(u["energy-kcal_100g"]) || n(u["energy-kj_100g"])) || vi[k]) return false; return vi[k] = 1;
      }).slice(0, 12);
    });
  }
  // Valores típicos por tipo, para lo que no está en ninguna parte. Mediana de los productos de ese tipo en Open Food Facts (diciembre de 2026).
  // Por 100 g o ml: calorías, proteína, carbohidratos, azúcar, grasa, saturada, sal, fibra; luego procesado (1 a 4) y si es bebida
  var TIPOS = [
    ["Galletas de avena","",438,7.5,60.1,18,18,3.8,0.4,6.6,4,0],
    ["Galletas de chocolate","",494,6.7,62,32,23,12.5,0.5,3.2,4,0],
    ["Galletas de avena y chocolate","",470,7.3,61,24,20.6,4.6,0.6,5.7,4,0],
    ["Galletas rellenas de crema","oreo",479,5.9,68,31,20,9.5,0.5,3,4,0],
    ["Galletas de vainilla","",445,5.3,69.2,25.1,16,6.4,0.5,2.1,4,0],
    ["Galletas de coco","",479.5,6,61,24.8,23,10.6,0.4,2.7,4,0],
    ["Galletas saladas","soda cracker ducales ritz saltin",465,7.2,64,6,19.8,2.5,2.2,2.5,4,0],
    ["Galletas integrales","",449.3,7.7,65.2,16,16.8,3,0.7,5.7,4,0],
    ["Waffer","wafer oblea",500,5.8,62,37,24,11,0.3,3,4,0],
    ["Papas fritas de funda","papitas chips snack ruffles lays pringles",500,5.4,59,0.5,26,5,1.5,3.8,4,0],
    ["Chifles o plátano frito","platanito maduro verde snack",516,2.2,63.6,1,26.7,8,0.4,3.8,3,0],
    ["Doritos o tortillas de maíz","nachos snack tostito",494,6.5,58.4,3.1,25,3.1,1.2,5,4,0],
    ["Canguil o palomitas","popcorn snack",458.8,8,53.3,1.1,21,7.5,1.7,8.7,4,0],
    ["Maní salado","cacahuate snack",615,26,10.9,4.5,50,7.5,0.9,8.2,3,0],
    ["Frutos secos","almendra nuez nueces pistacho",686,15.2,10,2.6,65,6.1,0,6.5,1,0],
    ["Chocolate con leche","barra",542,6.9,56,54,32,19.7,0.2,2,4,0],
    ["Chocolate negro","amargo oscuro cacao",534,7.3,45.5,29,36.5,22,0,9,4,0],
    ["Barra de cereal","granola avena",391.3,6.5,61.1,23.2,12,4.2,0.4,5.4,4,0],
    ["Barra de proteína","protein",372,32,35,12.2,12,5,0.6,8.8,4,0],
    ["Caramelos o gomitas","chupete dulce",332.5,0.5,87,52.5,0.1,0,0.1,0,4,0],
    ["Pan blanco","molde",255,9.1,46,3.8,3,0.6,1.1,3,4,0],
    ["Pan integral","",250,10,44.1,3.2,3.1,0.6,1.1,6.6,4,0],
    ["Tostadas de pan","",388.5,12.5,64.5,4.2,5.9,0.8,1.3,9.2,4,0],
    ["Pastelito o ponqué","bizcocho torta cake magdalena",403,5.6,50,26.1,22,3.1,0.6,1.9,4,0],
    ["Avena en hojuelas","",371,12.9,65,0,7,1,0,9.1,1,0],
    ["Granola","cereal avena",424,10.5,56,13,15.1,2.8,0.2,7.6,4,0],
    ["Cereal de chocolate","chocapic",437.5,7.7,67,25,14,3.9,0.4,5.8,4,0],
    ["Cereal azucarado","zucarita",376,3.9,87.6,40,0.8,0.2,0.8,1.7,4,0],
    ["Yogur natural","yogurt",63,3.7,4.7,4.5,3,2,0.1,0,4,0],
    ["Yogur de sabores","yogurt frutilla mora durazno fresa",84.6,3.9,12.5,9.7,2,1.1,0.1,0,4,0],
    ["Yogur griego","yogurt",91.5,7,6,4.7,4,2.4,0.1,0,4,0],
    ["Leche entera","",63,3.1,4.6,4.6,3.6,2.4,0.1,0,1,0],
    ["Leche descremada","light",34,3.2,4.8,4.8,0.3,0.2,0.1,0,1,0],
    ["Leche de sabores","chocolatada chocolate",62.3,3,10,9.5,1.6,1.1,0.2,0,4,0],
    ["Queso fresco","",213,12.7,3,2.6,15.7,10,0.8,0,3,0],
    ["Queso mozzarella","",281,21.9,1.4,0.8,21,13,1.1,0,3,0],
    ["Mantequilla","",739.8,0.6,0.6,0.6,82,53.5,0.2,0,2,0],
    ["Helado","",221,2.9,26,23,10.6,8.2,0.2,0.5,4,0],
    ["Gaseosa","cola refresco soda coca pepsi sprite fanta fioravanti",30,0,7.9,7.5,0,0,0,0,4,1],
    ["Gaseosa sin azúcar","cola zero light refresco",0.2,0,0,0,0,0,0,0,4,1],
    ["Jugo de cartón","nectar naranja durazno jugo",46.7,0.1,11.1,10.9,0,0,0,0.1,4,1],
    ["Té helado","te ice tea nestea fuze lipton",20,0,4.9,4.8,0,0,0,0,4,1],
    ["Bebida energizante","energetica energy redbull monster volt energizer",46.6,0,11,11,0,0,0.2,0,4,1],
    ["Bebida hidratante","isotonica deportiva gatorade powerade sporade electrolit",24,0,6,6,0,0,0.1,0,4,1],
    ["Atún en agua","",100.4,22,0,0,0.6,0.2,0.7,0,3,0],
    ["Atún en aceite","",200.5,24,0,0,12,1.6,1.2,0,3,0],
    ["Sardina en salsa de tomate","",177,17,1.1,0.3,11,2.6,1,0,3,0],
    ["Jamón","",107.2,18,2.5,0.6,3,1,2,0,4,0],
    ["Salchichas","",221,13,2.1,0.5,16,6,2,0.4,4,0],
    ["Mortadela","",260,11,5,1,21,8,2.1,0,4,0],
    ["Mayonesa","",608,0.8,2.5,1.4,66,7.5,1.1,0,4,0],
    ["Kétchup","salsa tomate",100,1.3,22,19,0.2,0,2.1,0.8,4,0],
    ["Mermelada","",200,0.5,48.4,42,0,0,0,1.1,4,0],
    ["Crema de avellana y cacao","untar chocolate nutella",546,4.2,57,56,33,6.9,0.1,2.9,4,0],
    ["Mantequilla de maní","crema cacahuate",597,24.4,16.7,5.2,49,7.7,0.3,6.7,1,0],
    ["Fideos","tallarin espagueti pasta",349,12,70,2.9,1.5,0.3,0,3,1,0],
    ["Arroz","",346,7.8,71,0.5,2.5,0.5,0,3.7,1,0],
    ["Lenteja o fréjol seco","frijol menestra",333,21.4,56.7,2.2,1.2,0,0,14.9,1,0],
    ["Proteína en polvo","whey",378,73,8,3.6,5.8,1.5,0.9,2.5,4,0]
  ];
  var CERO = /\b(zero|cero|light|diet|sin azucar|no sugar|sugar free|zero sugar)\b/;
  function simple(t){ return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(new RegExp(CERO.source, "g"), " "); }
  // "Naranja" sola puede ser un caramelo: una fruta no basta para decir que es bebida
  function bebidaDe(t){ var l = puntos(simple(t).replace(/\b(naranja|durazno|limon|mango|manzana)\b/g, " "))[0], x = l && TIPOS[l[1]]; return x && x[11] ? x : null; }
  function puntos(txt){
    var w = palabras(txt).filter(function(x){ return x.length > 1; }); if(!w.length) return [];
    return TIPOS.map(function(t, i){
      var a = palabras(t[0]), b = palabras(t[1]), s = 0;
      w.forEach(function(x){ var h = function(y){ return y === x || (x.length > 3 && y.indexOf(x) === 0); }; if(a.some(h)) s += a.findIndex(h) ? 2 : 3; else if(b.some(h)) s += 1.5; });
      return [s - (s ? a.length*.1 : 0), i];
    }).filter(function(x){ return x[0] > 1; }).sort(function(x, y){ return y[0] - x[0]; });
  }
  function tipos(txt){ return puntos(txt).slice(0, 3).map(function(x){ return TIPOS[x[1]]; }); }
  // Está registrado pero sin tabla nutricional: si el nombre dice claramente qué es, sale el puntaje típico con su nombre y su foto. Si hay duda, se pregunta
  function completa(p){
    var t = p.nombre + " " + p.marca, l = puntos(simple(t)); if(!l.length || (l[1] && l[0][0] - l[1][0] < .5)) return null;
    var x = TIPOS[l[0][1]]; if(x[11] && !bebidaDe(t)) return null; if(x[11] && CERO.test(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) x = TIPOS.filter(function(y){ return y[0] === "Gaseosa sin azúcar"; })[0];
    return Object.assign(deTipo(x, p.codigo), { nombre:p.nombre, marca:p.marca, foto:p.foto, ing:p.ing, aler:p.aler, porcion:p.porcion || deTipo(x, "").porcion, tipo:x[0] === "Gaseosa sin azúcar" ? "Bebida sin azúcar" : x[0] });
  }
  function deTipo(t, c){ return { codigo:c, nombre:t[0], marca:"Valor típico", foto:"", kcal:t[2], prot:t[3], carb:t[4], azucar:t[5], gras:t[6], sat:t[7], sal:t[8], fibra:t[9], porcion:/^(Yogur|Leche)/.test(t[0]) ? 200 : /^(Atún|Sardina|Helado)/.test(t[0]) ? 80 : /^(Fideos|Arroz|Lenteja)/.test(t[0]) ? 60 : /^(Mayonesa|Kétchup|Mantequilla$|Mermelada)/.test(t[0]) ? 15 : 0, cero:t[2] < 1, nova:t[10], bebida:!!t[11], ing:"", aler:[], cat:"", apro:1 }; }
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
    var viva = true, st = null, rep = "", wasm = false;
    function para(){ viva = false; if(st) st.getTracks().forEach(function(t){ t.stop(); }); st = null; }
    var h = window.IOS.hoja("<div class='es-v'><video playsinline muted autoplay></video><i></i><button id='es-l' aria-pressed='false' aria-label='Linterna' hidden><svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.900' stroke-linejoin='round' aria-hidden='true'><path d='M13 2 5 13.500h6L10 22l9-12.500h-6.500z'/></svg></button></div><p class='es-m' id='es-m' role='status'>Muéstrale las barras del producto</p>" +
      "<div class='es-ot'><button id='es-f'>Usar una foto</button><button id='es-n'>Escribir el número</button><button id='es-s'>Buscar por nombre</button></div><input type='file' accept='image/*' id='es-i' hidden>", { titulo:"Escanear", alta:true, alCerrar:para });
    var caja = h.cuerpo.querySelector(".es-v"), v = h.cuerpo.querySelector("video"), m = h.cuerpo.querySelector("#es-m"), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently:true });
    prepara().then(function(){ wasm = true; }, function(){});
    // Se ve el "ya lo tengo" y el producto entra de una; la búsqueda empieza en ese mismo instante
    function listo(cod){ if(!viva) return; viva = false; if(navigator.vibrate) navigator.vibrate(40); v.pause(); caja.classList.add("ok"); m.textContent = "¡Listo!"; var p = busca(cod); p.catch(function(){}); setTimeout(function(){ para(); muestra(h, cod, p); }, 240); }
    var det = null; if("BarcodeDetector" in window) try { det = new window.BarcodeDetector({ formats:["ean_13","ean_8","upc_a"] }); } catch(e){}
    // Un código limpio entra a la primera. Si hizo falta afinar la imagen, se confirma con otra lectura igual (unas décimas más)
    var vuelta = 0;
    function mira(){
      if(!viva) return; if(!v.videoWidth) return setTimeout(mira, 40);
      var n = vuelta++, im, seguro = false, p;
      if(det && n % 3 === 2){ p = det.detect(v).then(function(l){ return l.map(function(z){ return bien(z.rawValue); }).filter(Boolean)[0] || null; }); }
      else { im = vista(v, v.videoWidth, v.videoHeight, wasm ? n : 0); p = wasm ? leerCon(im) : Promise.resolve(leerImagen(im.data, im.width, im.height)); }
      p.catch(function(){ return null; }).then(function(cod){
        if(cod && cod === rep) seguro = true; if(cod) rep = cod;
        if(seguro) return listo(cod); if(cod) vuelta = n; // con una primera lectura se insiste en la misma vista
        setTimeout(mira, 8);
      });
    }
    if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
      navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ ideal:"environment" }, width:{ ideal:1920 }, height:{ ideal:1080 } }, audio:false }).then(function(s){
        if(!viva){ s.getTracks().forEach(function(t){ t.stop(); }); return; } st = s; v.srcObject = s; v.play().catch(function(){}); mira();
        // Enfoque continuo y algo de acercamiento: así la persona no tiene que pegar el teléfono, que es cuando se ve borroso
        var t = s.getVideoTracks()[0], q = t.getCapabilities ? t.getCapabilities() : {}, z = {}; 
        if((q.focusMode || []).indexOf("continuous") >= 0) z.focusMode = "continuous"; if(q.zoom && q.zoom.max >= 1.6) z.zoom = Math.max(q.zoom.min, 1.6);
        if(Object.keys(z).length) t.applyConstraints({ advanced:[z] }).catch(function(){});
        var luz = h.cuerpo.querySelector("#es-l"); if(q.torch){ luz.hidden = false; luz.onclick = function(){ var on = luz.getAttribute("aria-pressed") !== "true"; t.applyConstraints({ advanced:[{ torch:on }] }).then(function(){ luz.setAttribute("aria-pressed", on); }, function(){}); }; }
        setTimeout(function(){ if(viva) m.textContent = "Aléjalo un poco si se ve borroso"; }, 5000);
      }, function(){ if(!viva) return; caja.hidden = true; m.textContent = "No hay permiso para la cámara. Actívalo en los ajustes del navegador, o usa una foto."; });
    } else { caja.hidden = true; m.textContent = "Usa una foto o escribe el número."; }
    var ent = h.cuerpo.querySelector("#es-i"); h.cuerpo.querySelector("#es-f").onclick = function(){ ent.click(); };
    ent.onchange = function(){ var f = ent.files[0]; ent.value = ""; if(!f) return; var u = URL.createObjectURL(f), im = new Image(); m.textContent = "Leyendo la foto…";
      im.onerror = function(){ URL.revokeObjectURL(u); m.textContent = "Esa foto no se pudo abrir."; };
      im.onload = function(){
        URL.revokeObjectURL(u); var L = MODOS.length + 1;
        function prueba(i){
          if(!viva) return; if(i >= L){ m.textContent = "No encontré el código en esa foto. Que se vean todas las barras y con luz."; return; }
          var d; if(i > 0) d = vista(im, im.width, im.height, i - 1); else { var k = Math.min(1, 2000/Math.max(im.width, im.height)); c.width = Math.round(im.width*k); c.height = Math.round(im.height*k); x.drawImage(im, 0, 0, c.width, c.height); d = x.getImageData(0, 0, c.width, c.height); }
          prepara().then(function(){ return leerCon(d); }).catch(function(){ return leerImagen(d.data, d.width, d.height); }).then(function(cod){ if(cod) listo(cod); else prueba(i + 1); });
        }
        prueba(0); }; im.src = u; };
    h.cuerpo.querySelector("#es-n").onclick = function(){ para(); numero(h); };
    h.cuerpo.querySelector("#es-s").onclick = function(){ para(); nombre(h, ""); };
  }
  function numero(h){
    h.poner("<h1>Escribe el número</h1><p class='sub'>Está debajo de las barras. Son 8, 12 o 13 cifras.</p><label class='mt-c' style='margin:0 16px'><input class='es-in' id='es-c' inputmode='numeric' autocomplete='off' maxlength='13' aria-label='Número del código'></label><p class='gl-n' id='es-e' role='alert' style='padding:8px 22px'></p>", "<button class='bt'>Buscar</button>");
    var i = h.cuerpo.querySelector("#es-c"); i.focus();
    h.pie.firstChild.onclick = function(){ var c = i.value.replace(/\D/g, ""); if(!valido(c)){ h.cuerpo.querySelector("#es-e").textContent = "Ese número no es correcto. Revísalo."; return; } muestra(h, c); };
  }
  function muestra(h, c, ya){
    h.poner("<div class='es-b'></div><h1 role='status'>Buscando el producto</h1><p class='sub'>" + c + "</p>", "");
    (ya || busca(c)).then(function(p){
      if(p && p.nombre && (p.kcal || p.cero)) return ficha(h, p);
      var a = p && p.nombre && completa(p); if(a) return ficha(h, a);
      nombre(h, c, p);
    }, function(){ h.poner("<h1>Sin conexión</h1><p class='sub'>No pude buscar el producto. Revisa tu internet.</p>", "<button class='bt'>Intentar de nuevo</button>"); h.pie.firstChild.onclick = function(){ muestra(h, c); }; });
  }
  // No salió por código: se busca por nombre y queda unido a ese código para la próxima
  function nombre(h, c, p){
    var t = 0, vez = 0;
    h.poner("<h1>" + (c ? "Búscalo por su nombre" : "Buscar producto") + "</h1><p class='sub'>" + (c ? "Ese código aún no está registrado, pero el producto puede estar." : "Escribe la marca y qué es.") + "</p><div class='es-bu'><input class='es-in' id='es-bq' type='search' enterkeyhint='search' autocomplete='off' maxlength='60' placeholder='Marca y producto' aria-label='Marca y producto' value='" + E(p && p.nombre || "") + "'></div><p class='gl-n' id='es-be' role='status' style='padding:0 22px'></p><div id='es-bl'></div><div id='es-bt'></div>", "<button class='bt g'>No está: copiar la etiqueta</button>");
    var i = h.cuerpo.querySelector("#es-bq"), e = h.cuerpo.querySelector("#es-be"), l = h.cuerpo.querySelector("#es-bl"), bt = h.cuerpo.querySelector("#es-bt"), hay = [], ts = [];
    // Debajo de los resultados: el puntaje típico de ese tipo, para no irse con las manos vacías
    function parecidos(q){
      ts = tipos(q); bt.innerHTML = ts.length ? "<section class='gl'><div class='gl-t'>¿No está el tuyo?</div><div class='gl-c'>" + ts.map(function(x, k){ var N = puntaje(deTipo(x, "")); return "<button class='gl-f es-bf' data-t='" + k + "'><i class='es-tn'>" + N + "</i><span class='gl-x'><b>" + E(x[0]) + "</b><small>Puntaje aproximado</small></span></button>"; }).join("") + "</div></section>" : "";
    }
    bt.onclick = function(v){ var b = v.target.closest("[data-t]"), x = b && ts[b.dataset.t]; if(!x) return; vez++; var r = deTipo(x, c || "tipo-" + x[0]); if(c) guarda(c, r); ficha(h, r); };
    function ir(){
      clearTimeout(t); var q = i.value.trim(), yo = ++vez; if(q.length < 3){ l.innerHTML = bt.innerHTML = ""; e.textContent = ""; return; } e.textContent = "Buscando…"; parecidos(q);
      porNombre(q).then(function(r){
        if(yo !== vez || !l.isConnected) return; hay = r; e.textContent = r.length ? "Toca el que sea igual al tuyo." : ts.length ? "No encontré ese producto, pero te doy un puntaje aproximado." : "No encontré nada. Prueba con qué es: galletas, yogur, jugo…";
        l.innerHTML = r.length ? "<section class='gl'><div class='gl-c'>" + r.map(function(x, k){ return "<button class='gl-f es-bf' data-k='" + k + "'>" + (/^https:\/\/images\.openfoodfacts\.org\//.test(x.image_front_small_url || "") ? "<img alt='' loading='lazy' src='" + E(x.image_front_small_url) + "'>" : "<i></i>") + "<span class='gl-x'><b>" + E(limpio(x.product_name_es || x.product_name).slice(0, 80)) + "</b><small>" + E([String((x.brands || [])[0] || "").replace(/^\w+:/, ""), x.quantity, x.aqui ? "En tu país" : ""].filter(Boolean).join(" · ")) + "</small></span></button>"; }).join("") + "</div></section>" : "";
      }, function(){ if(yo === vez && l.isConnected){ l.innerHTML = ""; e.textContent = "No pude buscar. Revisa tu internet e intenta otra vez."; } });
    }
    i.oninput = function(){ clearTimeout(t); t = setTimeout(ir, 450); }; i.onkeydown = function(v){ if(v.key === "Enter"){ i.blur(); ir(); } };
    l.onclick = function(v){
      var b = v.target.closest("[data-k]"), x = b && hay[b.dataset.k]; if(!x) return; vez++; e.textContent = "Abriendo…";
      busca(String(x.code)).then(function(r){
        if(!l.isConnected) return; if(!r || !r.nombre || !(r.kcal || r.cero)){ e.textContent = "A ese le faltan datos. Elige otro o copia la etiqueta."; return; }
        if(c){ r = Object.assign({}, r, { codigo:c, fuente:r.fuente || r.codigo, eleg:1 }); guarda(c, r); } ficha(h, r);
      }, function(){ if(l.isConnected) e.textContent = "No pude abrirlo. Revisa tu internet."; });
    };
    h.pie.firstChild.onclick = function(){ vez++; etiqueta(h, c || "sin-" + Date.now(), p || { nombre:i.value.trim() }); };
    if(i.value) ir(); else i.focus();
  }
  function guarda(c, r){ var l = mios(), ks = Object.keys(l); if(ks.length > 150) delete l[ks[0]]; l[c] = r; window.db.setDato(window.ALUMNO_ID, "productos", l); }
  function ficha(h, p){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID) || {}, pl = window.db.getPlanPorId(a.plan_alimentacion_id), dia = pl && +pl.calorias_objetivo || 0, N = puntaje(p), g = Math.round(p.porcion >= 5 && p.porcion <= 500 ? p.porcion : p.bebida ? 250 : 30), u = p.bebida ? "ml" : "g", col = N >= 6 ? "b" : N >= 4 ? "m" : "x", ch = choca(p), inc = !p.mio && p.falta && p.falta.length;
    h.poner("<div class='es-t'>" + (p.foto ? "<img alt='' src='" + E(p.foto) + "'>" : "") + "<div><h1>" + E(p.nombre) + "</h1><p>" + E(p.marca) + "</p></div></div>" +
      "<div class='es-p " + col + "'><div class='es-n' aria-label='Puntaje " + N + " de 10'><b>" + N + "</b><span>de 10</span></div><div><strong>" + dice(N) + "</strong><div class='es-r' aria-hidden='true'>" + Array.apply(0, Array(10)).map(function(_, i){ return "<i" + (i < N ? " class='si' style='animation-delay:" + i*45 + "ms'" : "") + "></i>"; }).join("") + "</div></div></div>" +
      ch.map(function(c){ return "<p class='es-a'>" + (c[1] ? "<b>Cuidado: puede tener " + E(c[0]) + ".</b> Dijiste que te hace daño. Lee la etiqueta antes de comerlo." : "<b>Tiene " + E(c[0]) + ".</b> Dijiste que no te gusta.") + "</p>"; }).join("") +
      (p.eleg ? "<p class='es-el'>Lo elegiste por su nombre. Compáralo con tu etiqueta, puede cambiar un poco. <button class='es-l' id='es-otro'>No es este</button></p>" : "") +
      (p.apro ? "<p class='es-el'><b>Es un aproximado.</b> " + (p.tipo ? "Nadie ha registrado la tabla de este producto. Usé valores típicos de: " + E(p.tipo.toLowerCase()) + ". " : "Son los valores típicos de este tipo de producto, no los del tuyo. ") + "No puedo revisar tus alergias: lee los ingredientes. <button class='es-l' id='es-ex'>Copiar mi etiqueta para el exacto</button><button class='es-l' id='es-otro'>Buscar otro</button></p>" : "") +
      "<section class='gl'><div class='gl-t'>Por qué ese puntaje</div><div class='gl-c'>" + porque(p).map(function(l){ return "<div class='gl-f sin'><i class='es-o " + "xbm"[l[0]] + "'></i><span class='gl-x'>" + l[1] + "</span><span class='gl-v'>" + (l[2] == null ? "" : f1(l[2]) + " g") + "</span></div>"; }).join("") + "</div><div class='gl-n'>Cantidades por 100 " + u + "." + (inc ? " Faltan algunos datos de este producto, así que el puntaje es aproximado." : "") + "</div></section>" +
      "<section class='gl'><div class='gl-t'>Cuánto vas a comer</div><div class='gl-c es-q'><button data-d='-1' aria-label='Menos'>−</button><b id='es-g' aria-live='polite'></b><button data-d='1' aria-label='Más'>+</button></div><div class='gl-n' id='es-d'></div></section><div class='fk' id='es-k'></div>" +
      "<p class='gl-n' style='padding:0 22px'>" + (p.mio ? "Datos que copiaste de la etiqueta." : p.apro ? "Calculado con productos parecidos de <a href='https://world.openfoodfacts.org' target='_blank' rel='noopener'>Open Food Facts</a>." : "Datos de <a href='https://world.openfoodfacts.org/product/" + (p.fuente || p.codigo) + "' target='_blank' rel='noopener'>Open Food Facts</a>, los sube la gente y pueden tener errores.") + " El puntaje es una guía, no un consejo médico. <button class='es-l' id='es-ed'" + (p.apro ? " hidden" : "") + ">Corregir datos</button></p>", "<button class='bt'>Agregar a mi día</button>");
    function v(k){ return Math.round(p[k]*g/100); }
    function pinta(){
      var pc = dia ? Math.round(p.kcal*g/dia) : 0; h.cuerpo.querySelector("#es-g").textContent = g + " " + u;
      h.cuerpo.querySelector("#es-d").textContent = dia ? "Es el " + pc + " % de tus calorías del día. " + (pc <= 10 ? "Cabe bien en tu plan." : pc <= 20 ? "Cuenta como una merienda completa." : "Es bastante para una sola cosa.") : "";
      h.cuerpo.querySelector("#es-k").innerHTML = [["kcal","kcal",""],["prot","Proteína"," g"],["azucar","Azúcar"," g"],["gras","Grasas"," g"]].map(function(k){ return "<div><b>" + v(k[0]) + k[2] + "</b><span>" + k[1] + "</span></div>"; }).join("");
    }
    pinta();
    h.cuerpo.querySelector(".es-q").onclick = function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var s = p.bebida ? 50 : g >= 100 && (b.dataset.d > 0 || g > 100) ? 25 : 10; g = Math.max(p.bebida ? 50 : 5, Math.min(1000, g + b.dataset.d*s)); pinta(); };
    var ot = h.cuerpo.querySelector("#es-otro"); if(ot) ot.onclick = function(){ var l = mios(); delete l[p.codigo]; window.db.setDato(window.ALUMNO_ID, "productos", l); nombre(h, p.codigo); };
    var ex = h.cuerpo.querySelector("#es-ex"); if(ex) ex.onclick = function(){ etiqueta(h, /^tipo-/.test(p.codigo) ? "sin-" + Date.now() : p.codigo, { nombre:p.tipo ? p.nombre : "", marca:p.tipo ? p.marca : "", foto:p.foto, bebida:p.bebida }); };
    h.cuerpo.querySelector("#es-ed").onclick = function(){ etiqueta(h, p.codigo, p, true); };
    h.pie.firstChild.onclick = function(){
      var id = window.ALUMNO_ID, f = window.db.fechaHoy(), d = window.db.getNutricion(id, f); d.extras = d.extras || [];
      d.extras.push({ nombre:E(p.nombre) + (p.apro ? ", aproximado" : "") + " (" + g + " " + u + ")", calorias:v("kcal"), proteina:v("prot"), carbos:v("carb"), grasas:v("gras") });
      window.db.saveNutricion(id, f, d); h.cerrar(); window.irAPagina("nutricion"); window.mostrarToast("Agregado: " + v("kcal") + " kcal");
    };
  }
  // No está en la base, o le faltan datos: se copia la etiqueta una vez y queda guardado
  function etiqueta(h, c, p, corrige){
    var k0 = p && p.kcal ? 1 : 0, C = [["porcion","Tamaño de la porción (g o ml)",100],["kcal","Calorías",p&&p.kcal],["gras","Grasa total (g)",p&&p.gras],["sat","Grasa saturada (g)",p&&p.sat],["carb","Carbohidratos (g)",p&&p.carb],["azucar","Azúcares (g)",p&&p.azucar],["fibra","Fibra (g)",p&&p.fibra],["prot","Proteína (g)",p&&p.prot],["sodio","Sodio (mg)",p&&p.sal*400]];
    h.poner("<h1>" + (corrige ? "Corrige los datos" : p && p.codigo ? "Le faltan datos" : "Copia la etiqueta") + "</h1><p class='sub'>Está en la tabla de información nutricional. Lo guardo para la próxima vez.</p><div class='es-f'><label class='mt-c'><small>Nombre</small><input class='es-in' data-c='nombre' maxlength='80' value='" + E(p && p.nombre || "") + "'></label>" +
      C.map(function(x){ return "<label class='mt-c'><small>" + x[1] + "</small><input class='es-in' data-c='" + x[0] + "' inputmode='decimal' value='" + (x[2] && (k0 || x[0] === "porcion") ? f1(x[2]) : "") + "'></label>"; }).join("") +
      "<label class='es-z'><input type='checkbox' data-c='bebida'" + (p && p.bebida ? " checked" : "") + "> Es una bebida</label></div><p class='gl-n' id='es-e' role='alert' style='padding:0 22px'></p>", "<button class='bt'>Ver su puntaje</button>");
    h.pie.firstChild.onclick = function(){
      var o = {}, e = h.cuerpo.querySelector("#es-e"); h.cuerpo.querySelectorAll("[data-c]").forEach(function(i){ o[i.dataset.c] = i.type === "checkbox" ? i.checked : i.dataset.c === "nombre" ? i.value.trim() : n(i.value.replace(",", ".")); });
      var kc = h.cuerpo.querySelector("[data-c=kcal]").value.trim();
      if(!o.nombre || !o.porcion || !kc){ e.textContent = "Faltan el nombre, la porción o las calorías."; return; }
      var k = 100/o.porcion, r = { codigo:c, nombre:o.nombre, marca:p && p.marca || "", foto:p && p.foto || "", porcion:corrige && p.porcion || o.porcion, bebida:o.bebida, nova:p && p.nova || 0, ing:p && p.ing || "", aler:p && p.aler || [], cat:p && p.cat || "", mio:1, cero:!o.kcal };
      ["kcal","gras","sat","carb","azucar","fibra","prot"].forEach(function(z){ r[z] = o[z]*k; }); r.sal = o.sodio*k/400;
      if(r.kcal > 905 || r.gras + r.carb + r.prot > 105 || r.azucar > r.carb + 1 || r.sat > r.gras + 1){ e.textContent = "Algo no cuadra. Revisa la porción y los números."; return; }
      guarda(c, r); ficha(h, r);
    };
  }
  window.Escaner = { abrir:abrir, puntaje:puntaje, letra:letra, arma:arma, leerImagen:leerImagen, prepara:prepara, leerCon:leerCon, vista:vista, MODOS:MODOS, valido:valido, muestra:muestra, tipos:tipos, completa:completa, deTipo:deTipo, TIPOS:TIPOS };
  // El lector se baja apenas se toca el botón, y antes si ya está en Nutrición
  document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("[data-escaner]")) abrir(); });
})();
