// gustos.js — la persona escribe qué le gusta y qué no; el menú cambia. También guarda las recetas.
(function(){
  "use strict";
  function plano(t){ return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  // Lo que se puede escribir y a qué alimento corresponde
  var ING = { pollo:"pollo|pechuga", res:"carne de res|carne roja|carnes rojas|carne|res", pescado:"pescados?|corvina|tilapia", atun:"atun|albacora", camaron:"camaron(?:es)?", huevo:"huevos?", queso:"quesos?", yogur:"yogurt?|yogures", leche:"leche",
    tofu:"tofu", lenteja:"lentejas?|menestra", frejol:"frejol(?:es)?|frijol(?:es)?|porotos?", arroz:"arroz", papa:"papas?", yuca:"yucas?", verde:"platano verde|verde", choclo:"choclos?|maiz", camote:"camotes?", quinua:"quinua|quinoa",
    avena:"avena", pan:"pan(?:es)?", mani:"mani(?:es)?", aguacate:"aguacates?|palta", guineo:"guineos?|banano?s?|platano maduro", papaya:"papayas?", manzana:"manzanas?", ensalada:"ensaladas?|verduras|vegetales", brocoli:"brocoli" };
  // Van dentro de la ensalada o de la receta: no quitan el plato, se quitan de él
  var VER = { tomate:"tomates?", cebolla:"cebollas?", lechuga:"lechugas?", pepino:"pepinos?", zanahoria:"zanahorias?", pimiento:"pimientos?", cilantro:"cilantro|culantro", ajo:"ajos?" };
  var DICE = { res:"carne de res", atun:"atún", camaron:"camarón", frejol:"fréjol", verde:"plátano verde", mani:"maní", brocoli:"brócoli" };
  // Platos que no existen sin ese ingrediente
  var BASE = { "Encebollado casero":["cebolla"] };
  var CORTO = { "Encebollado casero":"encebollado", "Tigrillo ligero":"tigrillo", "Pollo con arroz y menestra":"arroz con menestra|menestra con pollo", "Seco de pollo con arroz":"seco de pollo", "Arroz con camarón":"arroz con camaron(?:es)?", "Carne salteada con arroz":"lomo saltado|saltado de carne",
    "Tortilla de huevo con papa":"tortilla de papa|tortilla de huevo", "Pescado con verde y ensalada":"pescado con patacones|pescado con verde", "Sopa de lentejas y papa":"sopa de lentejas?", "Pollo al horno con papa":"pollo al horno", "Ensalada de atún con papa":"ensalada de atun" };

  function platos(){ var C = window.FITAPP_GEN.COMIDAS, l = []; Object.keys(C).forEach(function(k){ C[k].forEach(function(p){ l.push([p[0], CORTO[p[0]] || plano(p[0]).replace(/[^a-z ]/g, "")]); }); }); return l; }
  // Lee frase por frase: una palabra de rechazo vale hasta que aparezca una de gusto, y al revés
  function leer(t){
    t = plano(t); var r = { no:[], noVer:[], si:[], platos:[], noPlatos:[], alergia:[] }, ev = [];
    function busca(re, x){ var m, g = new RegExp("(^|[^a-z])(" + re + ")(?![a-z])", "g"); while((m = g.exec(t))){ var i = m.index + m[1].length; ev.push({ i:i, f:i + m[2].length, x:x }); g.lastIndex = i + m[2].length; } }
    busca("alergic[oa] (?:al?|a la|a los)|alergias? (?:al?|a la|a los)|me hacen? dano|soy intolerante|intolerante (?:al?|a la)|me caen? mal", { s:-2 });
    busca("no (?:me |le |nos )?(?:gustan?|gusta|encantan?|como|quiero|soporto|pongas?|puedo comer|tolero)|odio|detesto|sin|nada de|me da(?:n)? asco|quita(?:me)?|evit[oa]r?|tampoco", { s:-1 });
    busca("si me gustan?|me gustan?|me encantan?|me fascinan?|amo|quiero|prefiero|como hacer|receta de|se me antoja", { s:1 });
    platos().forEach(function(p){ busca(p[1], { p:p[0] }); });
    Object.keys(ING).forEach(function(k){ busca(ING[k], { k:k }); }); Object.keys(VER).forEach(function(k){ busca(VER[k], { v:k }); });
    ev.sort(function(a,b){ return a.i - b.i || b.f - a.f; });
    var s = 1, fin = -1;
    // El tramo más largo manda: "no me gusta" antes que "me gusta"
    ev = ev.filter(function(e){ if(e.i < fin) return false; fin = e.f; return true; });
    // "El aguacate no me gusta": si en la frase el gusto va al final, se lee primero
    var corte = [], c, gc = /[.,;:\n]|\s(?:pero|y|e)\s/g; while((c = gc.exec(t))) corte.push(c.index);
    function frase(e){ return corte.filter(function(x){ return x < e.i; }).length; }
    ev = ev.reduce(function(l, e){ var u = l[l.length-1]; if(u && u.n === frase(e)) u.l.push(e); else l.push({ n:frase(e), l:[e] }); return l; }, []).reduce(function(l, g){
      var u = g.l[g.l.length-1]; return l.concat(g.l.length > 1 && u.x.s && !g.l[0].x.s ? [u].concat(g.l.slice(0,-1)) : g.l); }, []);
    ev.forEach(function(e){
      if(e.x.s){ s = e.x.s; return; }
      if(e.x.p){ (s > 0 ? r.platos : r.noPlatos).push(e.x.p); return; }
      if(e.x.k){ if(s > 0) r.si.push(e.x.k); else { r.no.push(e.x.k); if(s === -2) r.alergia.push(e.x.k); } return; }
      if(s < 0) r.noVer.push(e.x.v);
    });
    Object.keys(r).forEach(function(k){ r[k] = r[k].filter(function(x, i, l){ return l.indexOf(x) === i; }); });
    // Si dijo las dos cosas, gana el no
    r.si = r.si.filter(function(x){ return r.no.indexOf(x) < 0; }); r.platos = r.platos.filter(function(x){ return r.noPlatos.indexOf(x) < 0; });
    Object.keys(BASE).forEach(function(p){ if(BASE[p].some(function(v){ return r.noVer.indexOf(v) >= 0; })){ r.platos = r.platos.filter(function(x){ return x !== p; }); if(r.noPlatos.indexOf(p) < 0) r.noPlatos.push(p); } });
    return r;
  }
  function dice(k){ return DICE[k] || k; }
  function vacio(g){ return !(g.no.length + g.noVer.length + g.si.length + g.platos.length + g.noPlatos.length); }
  function May(t){ return t.charAt(0).toUpperCase() + t.slice(1); }
  function fichas(g){
    var fuera = g.no.concat(g.noVer).map(dice).concat(g.noPlatos), mas = g.platos.concat(g.si.map(dice));
    function f(t, l, c){ return l.length ? "<div class='gu-f'><small>" + t + "</small><div>" + l.map(function(x){ return "<span class='" + c + "'>" + May(x) + "</span>"; }).join("") + "</div></div>" : ""; }
    return f("Sale de tu menú", fuera, "no") + f("Entra más", mas, "si");
  }

  // ── RECETAS ── [texto{tomate:solo si come tomate}]. Los minutos cuentan con el arroz o la menestra ya cocidos
  var R = {
    "Encebollado casero":[35,"Pela la yuca y cocínala en agua con sal unos 25 minutos, hasta que un tenedor entre fácil.","Sofríe media cebolla{ajo: con ajo}{tomate:, un tomate picado} y comino. Agrega 2 tazas de agua y deja hervir 5 minutos.","Cocina ahí el atún fresco 8 minutos. Si es de lata, agrégalo al final.","Licúa el sofrito con un pedazo de yuca y devuélvelo a la olla para espesar.","Sirve con la yuca en trozos y encima cebolla en tiras con limón{tomate:, tomate}{cilantro: y cilantro}."],
    "Tigrillo ligero":[20,"Cocina el verde pelado en agua con sal 15 minutos y májalo grueso.","En un sartén con poco aceite dora{cebolla: cebolla picada y} el verde 3 minutos.","Agrega los huevos y revuelve hasta que cuajen.","Apaga, mezcla el queso en cubos y sirve con la papaya."],
    "Pollo con arroz y menestra":[20,"Sazona el pollo con comino{ajo:, ajo}, sal y limón.","Ásalo en sartén caliente 6 minutos por lado, hasta que no quede rosado por dentro.","Calienta las lentejas con{cebolla: cebolla picada,} un poco de agua y comino hasta que espesen.","Sirve con el arroz y la ensalada."],
    "Seco de pollo con arroz":[35,"Dora el pollo en trozos 5 minutos.","Agrega{cebolla: cebolla,}{tomate: tomate,}{pimiento: pimiento,}{ajo: ajo,} comino y media taza de jugo de naranjilla o de naranja.","Tapa y cocina a fuego bajo 20 minutos, hasta que el pollo esté suave.","Termina con sal{cilantro: y cilantro}. Sirve con arroz, aguacate y ensalada."],
    "Carne con papas y ensalada":[25,"Cocina las papas en agua con sal 20 minutos.","Sazona la carne con sal, comino y pimienta.","Ásala en sartén bien caliente 3 a 4 minutos por lado y déjala reposar 2.","Sirve con las papas y la ensalada."],
    "Pescado con verde y ensalada":[25,"Cocina el verde pelado en agua con sal 15 a 20 minutos.","Sazona el pescado con limón{ajo:, ajo} y sal.","Cocínalo tapado al vapor 8 minutos, hasta que se separe con un tenedor.","Sirve con el verde, el aguacate y la ensalada."],
    "Lentejas con arroz y huevo":[15,"Calienta las lentejas con{cebolla: cebolla,}{tomate: tomate,} comino y un poco de agua.","Cocina los huevos como te gusten, con poco aceite.","Sirve las lentejas con el arroz, el huevo encima y la ensalada."],
    "Tofu con quinua y verduras":[20,"Seca el tofu con papel y córtalo en cubos.","Dóralo con el aceite 8 minutos, dando vueltas.","Cocina el brócoli al vapor 5 minutos.","Mezcla todo con la quinua y ponle limón y sal."],
    "Arroz con fréjol y aguacate":[12,"Calienta el fréjol con{cebolla: cebolla,}{ajo: ajo,} comino y un poco de agua.","Aplasta unos cuantos granos para que espese.","Sirve con el arroz, el aguacate y la ensalada."],
    "Quinua con lentejas":[12,"Calienta la quinua y las lentejas en un sartén con el aceite.","Agrega{cebolla: cebolla picada,} comino, sal y limón.","Sirve con la ensalada."],
    "Arroz con camarón":[20,"Limpia los camarones y sazónalos con sal{ajo: y ajo}.","Saltéalos 2 minutos por lado, solo hasta que estén rosados, y sácalos.","En el mismo sartén sofríe{cebolla: cebolla,}{pimiento: pimiento,} una pizca de achiote y el arroz 4 minutos.","Devuelve los camarones, mezcla y sirve con la ensalada."],
    "Carne con arroz y fréjol":[18,"Corta la carne en tiras y sazónala con sal y comino.","Saltéala en sartén bien caliente 4 minutos.","Calienta el fréjol con{cebolla: cebolla y} un poco de agua.","Sirve con el arroz y la ensalada."],
    "Pollo con quinua y brócoli":[20,"Sazona el pollo con limón{ajo:, ajo} y sal.","Ásalo 6 minutos por lado, hasta que no quede rosado por dentro.","Cocina el brócoli al vapor 5 minutos.","Sirve con la quinua y el aceite por encima."],
    "Pescado con yuca":[35,"Pela la yuca y cocínala en agua con sal 25 minutos.","Sazona el pescado con limón y sal, y cocínalo al vapor 8 minutos.","Sirve con la ensalada y el aceite por encima."],
    "Pollo al horno con papa":[50,"Calienta el horno a 200 °C.","Mezcla las papas en trozos con el aceite, sal y orégano. Hornea 15 minutos.","Agrega el pollo sazonado y hornea 25 minutos más, hasta que no quede rosado por dentro.","Sirve con la ensalada."],
    "Pollo con camote y brócoli":[30,"Cocina el camote en agua 20 minutos.","Asa el pollo con sal y limón 6 minutos por lado, hasta que no quede rosado por dentro.","Cocina el brócoli al vapor 5 minutos y sirve todo con el aceite por encima."],
    "Ensalada de atún con papa":[25,"Cocina las papas en cubos 15 minutos y déjalas enfriar.","Escurre el atún y mézclalo con la papa y la ensalada.","Ponle el aceite, limón, sal{cilantro: y cilantro}."],
    "Tortilla de huevo con papa":[25,"Cocina la papa en láminas 10 minutos en agua con sal.","Bate los huevos y mézclalos con la papa{cebolla: y cebolla picada}.","Cocina a fuego bajo 5 minutos, dale la vuelta con un plato y cocina 3 más.","Sirve con la ensalada."],
    "Camarones con arroz":[15,"Sazona los camarones con sal{ajo:, ajo} y limón.","Saltéalos en el aceite 2 minutos por lado, hasta que estén rosados.","Sirve con el arroz y la ensalada."],
    "Carne con choclo y ensalada":[20,"Cocina el choclo en agua 15 minutos.","Asa la carne con sal y comino 3 a 4 minutos por lado.","Sirve con la ensalada."],
    "Tofu salteado con arroz":[18,"Seca el tofu, córtalo en cubos y dóralo 8 minutos.","Agrega el brócoli y un chorrito de agua. Tapa 4 minutos.","Mezcla con el arroz, limón y sal."],
    "Sopa de lentejas y papa":[25,"Sofríe{cebolla: cebolla,}{ajo: ajo,}{zanahoria: zanahoria,} y comino en el aceite.","Agrega la papa en cubos y 2 tazas de agua. Cocina 15 minutos.","Suma las lentejas cocidas, hierve 5 minutos más y sirve con la ensalada."],
    "Fréjol con quinua y brócoli":[12,"Calienta el fréjol con{cebolla: cebolla y} comino.","Cocina el brócoli al vapor 5 minutos.","Sirve con la quinua y el aguacate."],
    "Pescado con camote":[25,"Cocina el camote en agua 20 minutos.","Cocina el pescado con limón y sal al vapor 8 minutos.","Agrega el brócoli los últimos 5 minutos y sirve con el aceite por encima."],
    "Wrap abierto de pollo":[15,"Asa el pollo 6 minutos por lado y córtalo en tiras.","Tuesta el pan y aplasta encima el aguacate con limón.","Pon el pollo y la ensalada."],
    "Ensalada de pollo y choclo":[20,"Asa el pollo 6 minutos por lado y córtalo en cubos.","Mézclalo con el choclo cocido y la ensalada.","Ponle el aceite, limón y sal."],
    "Huevos con verde":[20,"Cocina el verde pelado en agua con sal 15 a 20 minutos y májalo.","Cocina los huevos con poco aceite.","Sirve con la ensalada."],
    "Papa con queso y ensalada":[22,"Cocina las papas enteras 20 minutos.","Ábrelas y ponles el queso para que se derrita.","Sirve con la ensalada."],
    "Carne salteada con arroz":[15,"Corta la carne en tiras y sazónala con sal y pimienta.","Saltéala a fuego alto 3 minutos con{cebolla: cebolla en tiras y}{tomate: tomate y} el brócoli.","Sirve con el arroz."],
    "Huevos con pan y aguacate":[8,"Tuesta el pan y ponle el aguacate aplastado con sal.","Cocina los huevos con poco aceite y ponlos encima.","Sirve con la papaya."],
    "Verde con fréjol y aguacate":[20,"Cocina el verde pelado 15 a 20 minutos y májalo.","Calienta el fréjol y sirve con el aguacate y la papaya."],
    "Omelette de queso con pan":[8,"Bate los huevos con una pizca de sal.","Cocínalos a fuego bajo, pon el queso en el centro y dobla.","Sirve con el pan tostado y la manzana."],
    "Avena con leche y manzana":[8,"Cocina la avena en la leche 5 minutos, moviendo.","Sirve con la manzana en cubos, canela y maní."],
    "Tofu revuelto con papa":[20,"Cocina la papa en cubos 12 minutos.","Desmenuza el tofu y saltéalo 5 minutos con sal y cúrcuma.","Mezcla con la papa y sirve con la ensalada."],
    "Avena con yogur y guineo":[5,"Remoja la avena en el yogur 5 minutos, o déjala en la refrigeradora desde la noche.","Corta el guineo en rodajas y ponlo encima."],
    "Sánduche de pollo":[15,"Sazona el pollo con sal y limón y ásalo 6 minutos por lado, hasta que no quede rosado por dentro.","Córtalo en tiras y tuesta el pan.","Arma el sánduche con lo demás que sale en tu lista."],
    "Yogur con quinua y fruta":[5,"Usa quinua ya cocida y fría.","Mézclala con el yogur.","Pon la fruta en cubos encima."],
    "Quinua tibia con guineo":[8,"Calienta la quinua cocida con un poco de agua o leche y canela, 4 minutos a fuego bajo.","Aplasta la mitad del guineo y mézclalo para endulzar.","Sirve con el resto encima."],
    "Tostadas con queso y papaya":[6,"Tuesta el pan.","Pon el queso encima mientras está caliente para que se ablande.","Sirve con la papaya en cubos."],
    "Choclo con huevo y queso":[20,"Cocina el choclo en agua con sal 15 minutos.","Cocina los huevos 10 minutos en agua hirviendo y pélalos.","Sirve con el queso en cubos."],
    "Pan con atún y aguacate":[7,"Escurre bien el atún y mézclalo con limón{cebolla: y cebolla picada}.","Tuesta el pan y aplasta encima el aguacate con sal.","Pon el atún encima."],
    "Avena con guineo y maní":[8,"Cocina la avena en agua con canela 5 minutos, moviendo.","Agrega el guineo en rodajas.","Pon el maní encima."],
    "Yogur con guineo":[2,"Corta el guineo en rodajas.","Mézclalo con el yogur bien frío."],
    "Choclo con queso":[16,"Cocina el choclo en agua con sal 15 minutos.","Sírvelo caliente con el queso."],
    "Huevo cocido y fruta":[12,"Pon los huevos en agua hirviendo 10 minutos.","Pásalos a agua fría para pelarlos fácil.","Sirve con la fruta."],
    "Pan con queso":[4,"Pon el queso sobre el pan.","Tuéstalo en sartén tapado 3 minutos, hasta que se ablande."],
    "Guineo con maní":[1,"Pela el guineo y córtalo en rodajas.","Cómelo con el maní. Mide la porción antes."],
    "Choclo tierno y papaya":[16,"Cocina el choclo en agua con sal 15 minutos.","Sirve con la papaya en cubos y limón."],
    "Guineo y manzana":[2,"Lava la manzana y córtala con cáscara.","Mézclala con el guineo en rodajas y unas gotas de limón."],
    "Yogur con manzana y maní":[3,"Corta la manzana en cubos, con cáscara.","Mézclala con el yogur y canela.","Pon el maní encima."],
    "Tostada con aguacate":[5,"Tuesta el pan.","Aplasta el aguacate con limón y sal{tomate:. Agrega tomate si te provoca}.","Úntalo en el pan."],
    "Papaya con yogur":[3,"Corta la papaya en cubos.","Pon el yogur frío encima."]
  };
  function mios(){ var mc = window.db.getDato(window.ALUMNO_ID, "mi_comida") || {}; return (mc.r || {}).gustos || ((window.db.getDato(window.ALUMNO_ID, "intake") || {}).comida || {}).gustos || null; }
  function limpia(t, sin){ return t.replace(/\{([a-z]+):([^}]*)\}/g, function(_, k, x){ return sin.indexOf(k) >= 0 ? "" : x; }).replace(/,(\s*[.,])/g, "$1").replace(/\by y\b/g, "y").replace(/\bcon y\b/g, "con").replace(/Sofríe y comino/, "Tuesta el comino").replace(/\s+/g, " ").replace(/\s([.,])/g, "$1"); }
  function pasos(nombre, sin){ var r = R[nombre]; return r ? r.slice(1).map(function(t){ return limpia(t, sin || []); }) : null; }
  function receta(op){
    var r = R[op.nombre], g = mios() || {}, sin = (g.noVer || []); if(!r) return;
    window.IOS.hoja("<h1>" + op.nombre + "</h1><p class='sub'>" + r[0] + " minutos, " + (op.calorias_total||0) + " kcal" + (sin.length ? ". Sin " + sin.join(" ni ") : "") + "</p>" +
      "<section class='gl'><div class='gl-t'>Para ti</div><div class='gl-c'>" + op.alimentos.map(function(a){ return "<div class='gl-f sin'><span class='gl-x'>" + a.nombre + "</span><span class='gl-v'>" + a.cantidad + "</span></div>"; }).join("") + "</div></section>" +
      "<section class='gl'><div class='gl-t'>Cómo se hace</div><ol class='rc'>" + pasos(op.nombre, sin).map(function(p){ return "<li>" + p + "</li>"; }).join("") + "</ol></section>", { alta:true, titulo:"Receta" });
  }

  // ── CAMBIAR EL MENÚ ── lee lo escrito, rehace el plan con las mismas calorías y devuelve qué cambió
  function aplica(texto){
    var id = window.ALUMNO_ID, a = window.db.getAlumnoPorId(id), G = window.FITAPP_GEN, intake = window.db.getDato(id, "intake") || {}, base = window.db.getPlanPorId(a.plan_alimentacion_id), mc = window.db.getDato(id, "mi_comida") || {};
    if(G.salud(intake).length || !base || !+base.calorias_objetivo || !(base.macros||{}).proteina){ window.Comida.encuesta(); return null; } // ahí se explica qué falta
    var g = leer(texto); g.texto = texto;
    var R2 = Object.assign({}, intake.comida, { alergias:(intake.alergias||[]) }, mc.r, { gustos:g });
    var plan = G.plan({ objetivos:intake.objetivos || base.objetivo, alergias:(R2.alergias||[]).filter(function(x){ return G.EVITA[x]; }), comida:R2 }, { kcal:+base.calorias_objetivo, prot:+base.macros.proteina }, "mi_comida");
    if(!plan || plan.comidas.length < 3 || plan.comidas.some(function(c){ return c.opciones.length < 2; })){ window.mostrarToast("Sin tantas cosas no alcanza para un menú. Deja alguna."); return null; }
    window.db.setDato(id, "mi_comida", { r:R2, plan:plan, fecha:new Date().toISOString() });
    var hoy = window.db.fechaHoy(), n = window.db.getNutricion(id, hoy), limpio = !Object.keys(n.comidos||{}).some(function(k){ return n.comidos[k]; }), fav = null;
    if(limpio){ n.opciones = {}; n.comidos = {}; n.reemplazos = {}; }
    // El plato que pidió va hoy mismo, si todavía no marca nada
    plan.comidas.forEach(function(c, ci){ c.opciones.forEach(function(o, oi){ if(!fav && g.platos.indexOf(o.nombre) >= 0){ fav = o; if(limpio) n.opciones[ci] = oi; } }); });
    if(limpio) window.db.saveNutricion(id, hoy, n);
    return { g:g, plan:plan, fav:fav, hoy:limpio };
  }

  // ── "NO ME GUSTA ESTO" ── desde un plato: se toca lo que no gusta, o se comenta
  function plato(op){
    if(!op) return;
    var txt = plano(op.nombre + " " + (op.alimentos||[]).map(function(x){ return x.nombre; }).join(" ")), corto = (CORTO[op.nombre] || plano(op.nombre).replace(/[^a-z ]/g, "")).split("|")[0].replace(/\(.*/, "");
    var l = Object.keys(ING).filter(function(k){ return new RegExp("(^|[^a-z])(" + ING[k] + ")(?![a-z])").test(txt); });
    if(l.indexOf("ensalada") >= 0) l = l.concat(["tomate","cebolla","pepino"]);
    var sel = {}, h = window.IOS.hoja("<h1>¿Qué no te gusta?</h1><p class='sub'>" + window.IOS.esc(op.nombre) + "</p><div class='gp'>" + l.map(function(k){ return "<button data-k='" + k + "' aria-pressed='false'>" + May(dice(k)) + "</button>"; }).join("") + "<button data-k='*' aria-pressed='false'>Todo el plato</button></div><div class='gu'><textarea id='gu-t' rows='2' maxlength='140' aria-label='Tu comentario' placeholder='O cuéntame: sin cebolla, prefiero pescado'></textarea></div>", { titulo:"Este plato", izq:"Cancelar", pie:"<button class='bt' disabled>Cambiarlo</button>" });
    var t = h.cuerpo.querySelector("#gu-t"), b = h.pie.firstChild;
    function mira(){ b.disabled = !Object.keys(sel).length && vacio(leer(t.value)); }
    h.cuerpo.addEventListener("click", function(e){ var x = e.target.closest("[data-k]"); if(!x) return; var k = x.dataset.k; if(sel[k]) delete sel[k]; else sel[k] = 1; x.setAttribute("aria-pressed", !!sel[k]); mira(); });
    t.addEventListener("input", mira);
    b.onclick = function(){
      var nuevo = Object.keys(sel).map(function(k){ return "No me gusta " + (k === "*" ? corto : plano(dice(k))); }).concat(t.value.trim() || []).join(". "), antes = (mios() || {}).texto || "";
      var r = aplica((antes ? antes.replace(/[.\s]+$/, "") + ". " : "") + nuevo); if(!r) return;
      h.cerrar(); window.mostrarToast("Listo. Cambié tu menú, con las mismas calorías");
      ["inicio","nutricion"].forEach(function(p){ if(document.getElementById("page-" + p).style.display !== "none") window["init_" + p](); });
    };
  }

  // ── TODOS MIS GUSTOS ──
  function abrir(){
    var antes = mios() || {}, h = window.IOS.hoja("<h1>¿Qué te gusta y qué no?</h1><p class='sub'>Escríbelo como hablas.</p><div class='gu'><textarea id='gu-t' rows='3' maxlength='600' aria-label='Tus gustos' placeholder='No me gusta el tomate. Me gusta el encebollado.'>" + window.IOS.esc(antes.texto) + "</textarea><div id='gu-r' role='status'></div></div>", { alta:true, titulo:"Tus gustos", pie:"<button class='bt' disabled>Cambiar mi menú</button>" });
    var t = h.cuerpo.querySelector("#gu-t"), r = h.cuerpo.querySelector("#gu-r"), b = h.pie.firstChild, g;
    function mira(){
      g = leer(t.value); b.disabled = vacio(g) && !(antes.texto && !t.value.trim());
      r.innerHTML = fichas(g) + (g.alergia.length ? "<p class='gl-n'>Si es alergia, revisa siempre los ingredientes antes de comer.</p>" : "") + (t.value.trim().length > 12 && vacio(g) ? "<p class='gl-n'>Escribe un alimento o un plato, por ejemplo: tomate, pescado, seco de pollo.</p>" : "");
    }
    t.addEventListener("input", mira); mira(); setTimeout(function(){ t.focus({ preventScroll:true }); }, 350);
    b.onclick = function(){ var x = aplica(t.value.trim()); if(x){ h.cerrar(); listo(x.g, x.plan, x.fav, x.hoy); } };
  }
  function listo(g, plan, fav, hoy){
    var perdidos = g.platos.filter(function(p){ return !plan.comidas.some(function(c){ return c.opciones.some(function(o){ return o.nombre === p; }); }); });
    var h = window.IOS.hoja("<h1>Tu menú ya cambió</h1><p class='sub'>Mismas calorías, con lo que te gusta.</p><div class='gu'>" + fichas(g) + "</div>" +
      (fav ? "<section class='gl' style='margin-top:18px'><div class='gl-t'>" + (hoy ? "Para hoy" : "Ya está en tu menú") + "</div><div class='gl-c'><button class='gl-f sin' id='gu-v'><span class='gl-x'>" + fav.nombre + "<small>" + window.FITAPP_GEN.texto(fav.alimentos) + "</small></span><span class='gl-v'>" + (R[fav.nombre] ? "Receta" : "") + "</span>" + window.IOS.FL + "</button></div></section>" : "") +
      (perdidos.length ? "<p class='gl-n' style='padding:0 22px'>" + perdidos.join(", ") + " no entra con lo que marcaste que no comes.</p>" : ""), { titulo:"Tus gustos", pie:"<button class='bt'>Ver mi menú de hoy</button>" });
    var v = h.cuerpo.querySelector("#gu-v"); if(v) v.onclick = function(){ receta(fav); };
    h.pie.firstChild.onclick = function(){ h.cerrar(); window.irAPagina("nutricion"); };
  }
  window.Gustos = { nombre:function(k){ return DICE[k] || k; }, hay:function(t, k){ var p = ING[k] || VER[k]; return !!p && new RegExp("(^|[^a-z])(" + p + ")(?![a-z])").test(plano(t)); }, abrir:abrir, plato:plato, fichas:fichas, leer:leer, receta:receta, tiene:function(n){ return !!R[n]; }, pasos:pasos, RECETAS:R };
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-receta],[data-nogusta]"); if(!b) return; e.stopPropagation();
    if(b.dataset.nogusta){ var y = b.dataset.nogusta.split("_"), q = window.db.getPlanPorId(window.db.getAlumnoPorId(window.ALUMNO_ID).plan_alimentacion_id); plato(q.comidas[+y[0]].opciones[+y[1]]); return; }
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID), p = window.db.getPlanPorId(a.plan_alimentacion_id), x = b.dataset.receta.split("_"); receta(p.comidas[+x[0]].opciones[+x[1]]);
  });
})();
