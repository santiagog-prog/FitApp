// gimnasios.js — busca tu gimnasio por país, supone qué máquinas tiene y pinta la app con su color.
// Los gimnasios salen de OpenStreetMap (buscador Photon). Si no está, se agrega a mano.
(function(){
  "use strict";
  var E = function(s){ return window.IOS.esc(s); };
  var PAISES = [["EC","Ecuador","Ecuador"],["US","Estados Unidos","United States"],["CO","Colombia","Colombia"],["PE","Perú","Peru"],["MX","México","Mexico"],["ES","España","Spain"],["CL","Chile","Chile"],["AR","Argentina","Argentina"],["","Otro país",""]];
  var MAQ = [["prensa","Prensa de piernas"],["extension","Extensión de piernas"],["femoral","Curl femoral"],["pecho","Aperturas de pecho"],["hombro","Press de hombro"],["polea","Poleas"],["asistida","Dominadas asistidas"],["barra","Barras y discos"],["mancuernas","Mancuernas"],["colgarse","Barra para colgarse"]];
  // Cadenas conocidas: color parecido al suyo y lo que normalmente no tienen
  var CADENAS = [[/smart ?fit/i,"#FFC400",[]],[/planet fitness/i,"#FFE100",["barra"]],[/gold'?s gym/i,"#FFC72C",[]],[/anytime/i,"#A97BE0",[]],[/la fitness/i,"#F58A33",[]],[/crunch/i,"#F47B3E",[]],[/24 hour/i,"#F0645C",[]],[/basic.?fit/i,"#FF8A1F",[]],[/mcfit/i,"#FFE500",[]],[/pure ?gym/i,"#43C7BE",[]],[/bodytech/i,"#F58A33",[]],
    [/cross ?fit|crossbox/i,"#EF6B5B",["prensa","extension","femoral","pecho","hombro","polea","asistida"]],[/yoga|pilates/i,"#B9A6E8",["prensa","extension","femoral","pecho","hombro","polea","asistida","barra","colgarse"]]];
  var COLORES = ["#C8E000","#FFC400","#F58A33","#F0776C","#F08FB8","#B79AEA","#7FB2F5","#4CC9BE","#6FCB7F","#C9CCC4"];

  // ── COLOR ── se ajusta solo para que siempre se lea
  function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
  function luz(c){ var l = c.map(function(v){ v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }); return .2126*l[0]+.7152*l[1]+.0722*l[2]; }
  function contraste(a,b){ var x = luz(a), y = luz(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
  function mezcla(c, f, t){ return c.map(function(v){ return Math.round(v + (f-v)*t); }); }
  function pintar(hex){
    var s = document.documentElement.style;
    if(!/^#[0-9a-f]{6}$/i.test(hex || "") || hex === COLORES[0]){ ["--accent","--accent-rgb","--accent-text"].forEach(function(p){ s.removeProperty(p); }); return; }
    var c = rgb(hex), t = c, i;
    for(i=0; i<20 && contraste(c,[29,31,27]) < 6; i++) c = mezcla(c, 255, .08);
    for(i=0; i<40 && contraste(t,[230,231,227]) < 5; i++) t = mezcla(t, 0, .06);
    s.setProperty("--accent", "rgb(" + c + ")"); s.setProperty("--accent-rgb", c.join(",")); s.setProperty("--accent-text", "rgb(" + t + ")");
  }
  function mio(){ return window.ALUMNO_ID ? window.db.getDato(window.ALUMNO_ID, "gimnasio") : null; }
  function recordar(g){ try { g && g.color ? localStorage.setItem("fitapp_color", g.color) : localStorage.removeItem("fitapp_color"); } catch(e){} }
  try { pintar(localStorage.getItem("fitapp_color")); } catch(e){}

  // ── GIMNASIOS QUE CONOCEMOS ── datos tomados de su propia web (dic 2026); el mapa no los trae
  var CLASES = ["Musculación","Funcional","Bailoterapia","Spinning","Kickboxing","Yoga","Pilates","Piscina"];
  function partner(suc, lugar, lat, lon, tel){ return { nombre:"Partner Gym " + suc, lugar:lugar + ", Cuenca", pais:"EC", lat:lat, lon:lon, tel:tel, wa:"593995863065", ig:"https://www.instagram.com/partnergymec", web:"https://partnergym.ec",
    horario:{ s:["05:00","23:00"], v:["05:00","22:00"], f:["08:00","18:00"] }, clases:CLASES, aparte:["Pilates","Piscina"], fuente:"su web" }; }
  var PROPIOS = [partner("El Tejar", "Av. del Tejar y Del Ataco", -2.8861, -79.0404, "0968568645"), partner("Remigio Crespo", "Juan Bautista Vásquez", -2.9073, -79.0140, "0995863065"), partner("3 Puentes", "Paseo Río Tarqui", -2.9175, -79.0079, "0982762001")];
  function plano(t){ return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function km(a, b, c, d){ var r = Math.PI/180, x = (d-b)*r*Math.cos((a+c)/2*r), y = (c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
  function lejos(k){ return k < 1 ? "a " + Math.max(50, Math.round(k*20)*50) + " m" : "a " + k.toFixed(1).replace(".", ",") + " km"; }
  function url(u){ u = String(u||"").trim(); if(!u) return ""; if(!/^https?:\/\//i.test(u)) u = "https://" + u; try { return new URL(u).href; } catch(e){ return ""; } }
  function insta(x){ x = String(x||"").trim(); return !x ? "" : /instagram\.com/i.test(x) ? url(x) : "https://www.instagram.com/" + encodeURIComponent(x.replace(/^@/, "")); }
  function digitos(t){ return String(t||"").split(/[;,]/)[0].replace(/\D/g, ""); }

  // ── BUSCAR ── los que están cerca; si no hay ubicación, pregunta la ciudad
  function abrir(){ var g = mio(); if(g) panel(); else buscar(); }
  function buscar(){
    var yo = null, cerca = [], datos = [], reloj, vez = 0, pide1 = 0;
    var h = window.IOS.hoja("<input class='bs' type='search' enterkeyhint='search' autocomplete='off' aria-label='Nombre del gimnasio' placeholder='Nombre del gimnasio' maxlength='60'><div id='gy-l' aria-live='polite'></div><p class='gl-n' style='padding:0 22px'>Tu ubicación no se guarda. Al mapa solo le llega tu zona aproximada. Lugares: © colaboradores de OpenStreetMap</p>", { titulo:"Gimnasios cerca de ti", alta:true, izq:"Cancelar" });
    var q = h.cuerpo.querySelector(".bs"), l = h.cuerpo.querySelector("#gy-l");
    h.cuerpo.addEventListener("click", function(e){
      var g = e.target.closest("[data-g]"), z = e.target.closest("[data-z]");
      if(e.target.closest("[data-ubi]")) ubicar();
      if(z) zona(ciudades[+z.dataset.z]);
      if(g){ var d = g.dataset.g === "mano" ? { nombre:q.value.trim(), lugar:"", pais:"" } : datos[+g.dataset.g]; h.cerrar(); nuevo(d); }
    });
    q.addEventListener("input", function(){ clearTimeout(reloj); if(yo) filtra(); reloj = setTimeout(ir, 450); });

    function lista(nota, boton){
      var t = q.value.trim();
      l.innerHTML = (nota ? "<p class='sub'>" + nota + "</p>" : "") + (boton ? "<div style='padding:0 16px 18px'><button class='bt' data-ubi>" + boton + "</button></div>" : "") +
        (datos.length ? "<section class='gl'><div class='gl-c'>" + datos.map(function(d,i){ return "<button class='gl-f sin' data-g='" + i + "'><span class='gl-x'>" + E(d.nombre) + "<small>" + E(d.lugar) + "</small></span>" + (d.km != null ? "<span class='gl-v'>" + lejos(d.km) + "</span>" : "") + window.IOS.FL + "</button>"; }).join("") + "</div></section>" : "") +
        (t.length > 2 ? "<section class='gl'><div class='gl-c'><button class='gl-f sin' data-g='mano'><span class='gl-x' style='color:var(--accent-text)'>No está. Agregar “" + E(t) + "”</span></button></div></section>" : "");
    }
    function lee(r){ return (r.features||[]).map(function(f){ var x = f.properties || {}, c = f.geometry && f.geometry.coordinates || []; return { nombre:x.name, lugar:[x.street, x.city || x.county].filter(Boolean).join(", "), pais:x.countrycode || "", lat:c[1], lon:c[0], osm:x.osm_type && x.osm_id ? ({ N:"node", W:"way", R:"relation" })[x.osm_type] + "/" + x.osm_id : "" }; }).filter(function(d){ return d.nombre; }); }
    function junta(L){ var ya = {}; return L.filter(function(d){ var k = d.osm || d.nombre; if(ya[k]) return false; ya[k] = 1; return true; }); }
    function mide(L){ return L.map(function(d){ return Object.assign({}, d, { km:km(yo.lat, yo.lon, d.lat, d.lon) }); }).filter(function(d){ return d.km < 25; }).sort(function(a,b){ return a.km - b.km; }); }
    function pide(u){ return fetch("https://photon.komoot.io/" + u).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(lee); }
    function filtra(){ var t = plano(q.value.trim()); datos = (t ? cerca.filter(function(d){ return t.split(/\s+/).every(function(p){ return plano(d.nombre + " " + d.lugar).indexOf(p) >= 0; }); }) : cerca).slice(0, 40); lista(datos.length ? "" : t ? "No lo veo cerca de ti." : "No encontré gimnasios cerca. Escribe el nombre."); }

    var ciudades = [], AYUDA = /iPhone|iPad/.test(navigator.userAgent) ?
      "En tu iPhone: Ajustes, Privacidad y seguridad, Localización. Actívala y, en Sitios web de Safari, elige «Al usar la app»." :
      "En tu celular: toca el candado junto a la dirección, Permisos, Ubicación, Permitir. Si abres FitApp desde tu inicio, mantén apretado su ícono, Información, Permisos.";
    // Si el permiso ya fue negado, el navegador falla al instante y no vuelve a preguntar: hay que decirlo y dar otra salida
    function ubicar(){
      var mio1 = ++pide1, fin = false;
      function mal(c){ if(fin || mio1 !== pide1) return; fin = true; sinPermiso(c); }
      if(!navigator.geolocation){ mal(1); return; }
      datos = []; l.innerHTML = "<p class='sub'>Buscando dónde estás. Si te pregunta, toca Permitir.</p>";
      function bien(p){ if(mio1 !== pide1 || !h.el.isConnected) return; fin = true; cercaDe(p.coords.latitude, p.coords.longitude); }
      navigator.geolocation.getCurrentPosition(bien, function(e){
        if(e.code === 1){ mal(1); return; }
        navigator.geolocation.getCurrentPosition(bien, function(x){ mal(x.code); }, { enableHighAccuracy:true, timeout:9000, maximumAge:6e5 });
      }, { timeout:7000, maximumAge:6e5 });
      // A veces el teléfono no contesta nada
      setTimeout(function(){ mal(3); }, 18000);
    }
    function cercaDe(lat, lon){
      yo = { lat:lat, lon:lon }; var mia = ++vez; l.innerHTML = "<p class='sub'>Buscando gimnasios</p>";
      cerca = mide(PROPIOS); if(cerca.length) filtra();
      pide("reverse?lat=" + yo.lat.toFixed(2) + "&lon=" + yo.lon.toFixed(2) + "&radius=10&limit=50&osm_tag=leisure:fitness_centre").then(function(L){ if(mia !== vez) return; cerca = mide(junta(PROPIOS.concat(L))); filtra(); }).catch(function(){ if(mia === vez){ filtra(); if(!cerca.length) lista("No pudimos buscar ahora. Escribe el nombre y agrégalo."); } });
    }
    function zona(c){ pide1++; q.value = ""; try { localStorage.setItem("fitapp_zona", JSON.stringify(c)); } catch(e){} cercaDe(c.lat, c.lon); }
    function sinPermiso(c){
      if(!h.el.isConnected) return; var z; try { z = JSON.parse(localStorage.getItem("fitapp_zona")); } catch(e){}
      if(z && z.lat && !yo && !sinPermiso.ya){ sinPermiso.ya = 1; zona(z); return; }
      yo = null; datos = []; ciudades = [];
      l.innerHTML = "<div class='gy-z'><b>¿En qué ciudad estás?</b><form><input type='search' enterkeyhint='search' autocomplete='address-level2' aria-label='Tu ciudad' placeholder='Cuenca' maxlength='50'><button class='bt'>Buscar</button></form><div id='gy-c'></div></div>" +
        "<div class='gy-u'><b>" + (c === 1 ? "Tu celular tiene bloqueada la ubicación" : "Tu celular no respondió dónde estás") + "</b><p>" + (c === 1 ? AYUDA : "Revisa que la ubicación esté encendida e intenta otra vez.") + "</p><button data-ubi>Probar otra vez</button></div>";
      l.querySelector("form").onsubmit = function(e){
        e.preventDefault(); var i = this.querySelector("input"), t = i.value.trim(), d = l.querySelector("#gy-c"); if(t.length < 2){ i.focus(); return; } i.blur(); d.innerHTML = "<p class='sub'>Buscando</p>";
        fetch("https://photon.komoot.io/api/?limit=8&layer=city&q=" + encodeURIComponent(t)).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(r){
          var ec = /Guayaquil/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ""), v = {};
          ciudades = (r.features||[]).map(function(f){ var x = f.properties, g = f.geometry.coordinates; return { n:x.name, d:[x.state, x.country].filter(Boolean).join(", "), p:x.countrycode, lat:g[1], lon:g[0] }; }).filter(function(x){ var k = x.n + x.d; return x.n && !v[k] && (v[k] = 1); }).sort(function(a,b){ return ec ? (b.p === "EC") - (a.p === "EC") : 0; }).slice(0, 5);
          if(!d.isConnected) return;
          d.innerHTML = ciudades.length ? "<div class='gl-c'>" + ciudades.map(function(x,i){ return "<button class='gl-f sin' data-z='" + i + "'><span class='gl-x'>" + E(x.n) + "<small>" + E(x.d) + "</small></span>" + window.IOS.FL + "</button>"; }).join("") + "</div>" : "<p class='sub'>No la encontré. Revisa cómo está escrita.</p>";
        }).catch(function(){ if(d.isConnected) d.innerHTML = "<p class='sub'>No pudimos buscar. Revisa tu internet.</p>"; });
      };
    }
    function ir(){
      var t = q.value.trim(), mia = ++vez;
      if(t.length < 3){ if(yo) filtra(); else sinPermiso(3); return; }
      if(!yo) pide1++;
      if(yo){
        // Solo su zona: unos 25 km a la redonda
        var a = +yo.lat.toFixed(2), o = +yo.lon.toFixed(2);
        pide("api/?limit=20&osm_tag=leisure:fitness_centre&bbox=" + [o-.23, a-.23, o+.23, a+.23].map(function(x){ return x.toFixed(2); }).join(",") + "&q=" + encodeURIComponent(t)).then(function(L){ if(mia !== vez) return; cerca = mide(junta(cerca.concat(L))); filtra(); }).catch(function(){});
        return;
      }
      if(!datos.length) l.innerHTML = "<p class='sub'>Buscando</p>";
      Promise.all(["", "gym "].map(function(a){ return pide("api/?limit=20&osm_tag=leisure:fitness_centre&q=" + encodeURIComponent(a + t)); })).then(function(rs){
        if(mia !== vez) return;
        datos = junta(PROPIOS.filter(function(d){ return plano(t).split(/\s+/).every(function(w){ return plano(d.nombre + " " + d.lugar).indexOf(w) >= 0; }); }).concat(rs[0], rs[1])).slice(0, 25);
        lista(datos.length ? "" : "No está en el mapa. Agrégalo tú.");
      }).catch(function(){ if(mia === vez){ datos = []; lista("No pudimos buscar ahora. Puedes agregarlo tú."); } });
    }
    ubicar();
  }
  function nuevo(d){
    var c = CADENAS.find(function(x){ return x[0].test(d.nombre); }), g = { nombre:d.nombre.slice(0,60), lugar:(d.lugar||"").slice(0,90), pais:d.pais||"", color:c ? c[1] : COLORES[0], faltan:c ? c[2].slice() : [], cadena:!!c, mis:null, horas:{} };
    ["lat","lon","tel","wa","ig","web","horario","clases","aparte","fuente"].forEach(function(k){ if(d[k]) g[k] = d[k]; });
    guarda(g); adaptar(g.faltan); refrescar(); plan(true);
    // Teléfono, Instagram y horario, si alguien los puso en el mapa
    if(d.osm && !d.fuente) fetch("https://api.openstreetmap.org/api/0.6/" + d.osm + ".json").then(function(r){ return r.json(); }).then(function(r){
      var t = (r.elements && r.elements[0] || {}).tags || {}, x = mio(); if(!x || x.nombre !== g.nombre) return;
      x.tel = x.tel || digitos(t.phone || t["contact:phone"] || t["contact:mobile"]); x.wa = x.wa || digitos(t["contact:whatsapp"]); x.ig = x.ig || insta(t["contact:instagram"]); x.web = x.web || url(t.website || t["contact:website"]);
      if(t.opening_hours) x.abre = String(t.opening_hours).slice(0, 80); guarda(x);
    }).catch(function(){});
  }
  function guarda(g){ window.db.setDato(window.ALUMNO_ID, "gimnasio", g); sinc(); }

  // ── MI PLAN ── qué clases entran en lo que paga
  function plan(primera){
    var g = JSON.parse(JSON.stringify(mio())), L = (g.clases || CLASES).slice(), aparte = g.aparte || [], P = ["Mensual","Trimestral","Anual","Por día"], p = g.plan || "Mensual", sel = g.mis || (g.clases ? L.filter(function(c){ return aparte.indexOf(c) < 0; }) : ["Musculación"]);
    (g.mis||[]).forEach(function(c){ if(L.indexOf(c) < 0) L.push(c); });
    var h = window.IOS.hoja("", { titulo:g.nombre, alta:true, izq:primera ? "Después" : "Cancelar", pie:"<button class='bt'>Guardar mi plan</button>", alCerrar:function(){ refrescar(); } });
    function pinta(){ var y = h.cuerpo.scrollTop; h.cuerpo.innerHTML = "<h1>¿Qué plan tienes?</h1><div class='ch' style='padding-top:12px'>" + P.map(function(x){ return "<button data-pl='" + x + "' class='" + (x === p ? "si" : "") + "' aria-pressed='" + (x === p) + "'>" + x + "</button>"; }).join("") + "</div><section class='gl'><div class='gl-t'>¿A qué puedes entrar?</div><div class='gl-c'>" + L.map(function(c,i){ return "<button class='gl-f sin' role='switch' data-cl='" + i + "' aria-checked='" + (sel.indexOf(c) >= 0) + "'><span class='gl-x'>" + E(c) + (aparte.indexOf(c) >= 0 ? "<small>Se paga aparte</small>" : "") + "</span><span class='sw'></span></button>"; }).join("") + "</div><div class='gl-n'>Solo vas a ver lo que marques.</div></section><section class='gl'><div class='gl-c'><label class='gl-f sin'><span class='gl-x'>Otra clase</span><input id='gy-o' class='su-t' style='width:52%' maxlength='30' placeholder='Nombre'></label></div></section>"; h.cuerpo.scrollTop = y; }
    pinta();
    h.cuerpo.addEventListener("click", function(e){ var a = e.target.closest("[data-pl]"), c = e.target.closest("[data-cl]"); if(a){ p = a.dataset.pl; pinta(); } if(c){ var n = L[+c.dataset.cl], i = sel.indexOf(n); if(i < 0) sel.push(n); else sel.splice(i,1); pinta(); } });
    h.cuerpo.addEventListener("change", function(e){ var v = e.target.id === "gy-o" && e.target.value.trim(); if(v && L.indexOf(v) < 0){ L.push(v); sel.push(v); pinta(); } });
    h.pie.firstChild.onclick = function(){ var x = mio(); x.plan = p; x.mis = L.filter(function(c){ return sel.indexOf(c) >= 0; }); guarda(x); h.cerrar(); panel(); };
  }

  // ── MI GIMNASIO ── todo en un lugar: si está abierto, mis clases y a quién escribir
  var DS = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
  function abierto(g){
    if(!g.horario) return g.abre ? "Horario: " + g.abre : "";
    var n = new Date(), d = n.getDay(), r = g.horario[d === 5 ? "v" : d === 0 || d === 6 ? "f" : "s"], t = ("0" + n.getHours()).slice(-2) + ":" + ("0" + n.getMinutes()).slice(-2), c = function(x){ return x.replace(/^0/, ""); };
    return t < r[0] ? "Abre a las " + c(r[0]) : t < r[1] ? "Abierto hasta las " + c(r[1]) : "Cerrado por hoy";
  }
  // La clase que sigue, según los días que la persona puso
  function sigue(g){
    var n = new Date(), m = n.getHours()*60 + n.getMinutes(), mejor = null;
    (g.mis||[]).forEach(function(c){ var x = (g.horas||{})[c]; if(!x || !x.h) return; var p = x.h.split(":"), t = +p[0]*60 + +p[1]; (x.d||[]).forEach(function(d){ var f = (d - n.getDay() + 7) % 7; if(!f && t < m) f = 7; var v = f*1440 + t; if(!mejor || v < mejor.v) mejor = { v:v, c:c, t:(f === 0 ? "Hoy" : f === 1 ? "Mañana" : DS[d]) + " " + x.h.replace(/^0/, "") }; }); });
    return mejor;
  }
  function wa(g, txt){ return "https://wa.me/" + digitos(g.wa) + "?text=" + encodeURIComponent(txt); }
  function enlaces(g){
    var L = []; if(g.wa) L.push(["WhatsApp", wa(g, "Hola, entreno en " + g.nombre + ". Tengo una consulta.")]); if(g.tel) L.push(["Llamar", "tel:" + digitos(g.tel)]); if(g.ig) L.push(["Instagram", g.ig]); if(g.web) L.push(["Página web", g.web]);
    L.push(["Cómo llegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(g.nombre + " " + g.lugar)]);
    return L.map(function(x){ return "<a href='" + E(x[1]) + "'" + (/^tel/.test(x[1]) ? "" : " target='_blank' rel='noopener noreferrer'") + ">" + x[0] + "</a>"; }).join("");
  }
  function panel(){
    var h = window.IOS.hoja("", { titulo:"Mi gimnasio", alta:true, alCerrar:refrescar });
    function pinta(){
      var g = mio(); if(!g){ h.cerrar(); return; } var s = sigue(g), mis = g.mis || [], y = h.cuerpo.scrollTop;
      h.poner("<section class='gy'><small>" + E(abierto(g) || g.lugar) + "</small><h1>" + E(g.nombre) + "</h1>" + (abierto(g) && g.lugar ? "<p>" + E(g.lugar) + "</p>" : "") + (s ? "<div class='gy-s'><small>Tu próxima clase</small><b>" + s.t + ", " + E(s.c) + "</b></div>" : "") + "<div class='gy-e'>" + enlaces(g) + "</div></section>" +
        (mis.length ? "<section class='gl'><div class='gl-t'>Lo que incluye tu plan" + (g.plan ? " " + g.plan.toLowerCase() : "") + "</div><div class='gl-c'>" + mis.map(function(c,i){ var x = (g.horas||{})[c]; return "<button class='gl-f sin' data-c='" + i + "'><span class='gl-x'>" + E(c) + "<small>" + (x && x.h && x.d.length ? x.d.map(function(d){ return DS[d]; }).join(", ") + " a las " + x.h.replace(/^0/, "") : c === "Musculación" ? "Tu rutina de FitApp" : "Poner mi horario y reservar") + "</small></span>" + window.IOS.FL + "</button>"; }).join("") + "</div></section>" : "") +
        "<section class='gl'><div class='gl-c'><button class='gl-f sin' data-x='plan'><span class='gl-x'>" + (mis.length ? "Cambiar mi plan" : "Decir qué plan tengo") + "</span>" + window.IOS.FL + "</button><button class='gl-f sin' data-x='con'><span class='gl-x'>WhatsApp e Instagram</span>" + window.IOS.FL + "</button><button class='gl-f sin' data-x='ficha'><span class='gl-x'>Máquinas y color</span>" + window.IOS.FL + "</button><button class='gl-f sin' data-x='otro'><span class='gl-x'>Buscar otro gimnasio</span>" + window.IOS.FL + "</button><button class='gl-f sin rojo' data-x='quitar'>Quitar</button></div>" + (g.fuente ? "<div class='gl-n'>Datos de " + E(g.fuente) + ", diciembre de 2026. Confirma los horarios con ellos.</div>" : "") + "</section>");
      h.cuerpo.scrollTop = y;
    }
    h.cuerpo.addEventListener("click", function(e){
      var b = e.target.closest("[data-x]"), c = e.target.closest("[data-c]"), g = mio();
      if(c){ var n = g.mis[+c.dataset.c]; if(n === "Musculación"){ h.cerrar(); window.irAPagina("agenda"); } else clase(n, pinta); }
      if(!b) return; var x = b.dataset.x;
      if(x === "con"){ contacto(pinta); return; }
      if(x === "quitar"){ if(!confirm("¿Quitar " + g.nombre + "?")) return; window.db.setDato(window.ALUMNO_ID, "gimnasio", null); sinc(); h.cerrar(); return; }
      h.cerrar(); if(x === "plan") plan(); if(x === "ficha") ficha(g); if(x === "otro") buscar();
    });
    pinta();
  }
  function clase(n, listo){
    var g = mio(), x = Object.assign({ d:[], h:"" }, (g.horas||{})[n]), h = window.IOS.hoja("<h1>" + E(n) + "</h1><p class='sub'>¿Qué días vas y a qué hora?</p><div class='gy-d'>" + [1,2,3,4,5,6,0].map(function(d){ return "<button data-d='" + d + "' aria-pressed='" + (x.d.indexOf(d) >= 0) + "'>" + DS[d] + "</button>"; }).join("") + "</div><section class='gl'><div class='gl-c'><label class='gl-f sin'><span class='gl-x'>Hora</span><input type='time' id='gy-h' class='su-t' value='" + E(x.h) + "'></label></div></section>",
      { titulo:"Mi clase", pie:"<button class='bt' data-ok>Guardar</button>" + (g.wa || g.tel ? "<a class='bt o' style='margin-top:10px'>Reservar</a>" : "") });
    var r = h.pie.querySelector("a");
    function mira(){ x.h = h.cuerpo.querySelector("#gy-h").value; x.d.sort(); if(!r) return; r.href = g.wa ? wa(g, "Hola, quiero reservar " + n + " en " + g.nombre + (x.d.length ? ", " + x.d.map(function(d){ return DS[d]; }).join(" y ") : "") + (x.h ? " a las " + x.h : "") + ". ¿Hay cupo?") : "tel:" + digitos(g.tel); if(g.wa){ r.target = "_blank"; r.rel = "noopener noreferrer"; } }
    h.cuerpo.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var d = +b.dataset.d, i = x.d.indexOf(d); if(i < 0) x.d.push(d); else x.d.splice(i,1); b.setAttribute("aria-pressed", i < 0); mira(); });
    h.cuerpo.addEventListener("input", mira); mira();
    h.pie.querySelector("[data-ok]").onclick = function(){ mira(); if(x.d.length && !x.h){ window.mostrarToast("Falta la hora"); return; } var y = mio(); y.horas = y.horas || {}; y.horas[n] = x; guarda(y); h.cerrar(); listo(); };
  }
  function contacto(listo){
    var g = mio(), h = window.IOS.hoja("<h1>¿Cómo les escribes?</h1><section class='gl' style='margin-top:16px'><div class='gl-c'><label class='gl-f sin'><span class='gl-x'>WhatsApp</span><input id='gy-w' class='su-t' style='width:58%' inputmode='tel' maxlength='20' placeholder='593 99 999 9999' value='" + E(g.wa||"") + "'></label><label class='gl-f sin'><span class='gl-x'>Instagram</span><input id='gy-i' class='su-t' style='width:58%' autocapitalize='none' maxlength='90' placeholder='@tugimnasio' value='" + E((g.ig||"").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "@").replace(/\/$/, "")) + "'></label></div><div class='gl-n'>El número va con el código del país.</div></section>", { titulo:"Contacto", izq:"Cancelar", pie:"<button class='bt'>Guardar</button>" });
    h.pie.firstChild.onclick = function(){ var w = digitos(h.cuerpo.querySelector("#gy-w").value); if(/^09\d{8}$/.test(w)) w = "593" + w.slice(1); if(w && w.length < 10){ window.mostrarToast("Revisa el número"); return; } g = mio(); g.wa = w; g.ig = insta(h.cuerpo.querySelector("#gy-i").value); guarda(g); h.cerrar(); listo(); };
  }
  // Tarjeta destacada: en Inicio, Entrena y Perfil
  function tarjeta(siempre){
    var g = mio(), i = window.db.getDato(window.ALUMNO_ID, "intake") || {};
    if(!g){ if(!siempre && /^Casa/.test(i.lugar_entreno||"")) return ""; return "<button class='gy gy-c' data-gy style='--f:url(../assets/fotos/gym.webp)'><small>Mi gimnasio</small><b>¿Dónde entrenas?</b><p>Tus clases, reservas y máquinas en un toque.</p><em>Ver los que están cerca</em></button>"; }
    var s = sigue(g); return "<button class='gy gy-c' data-gy><small>" + E(abierto(g) || "Mi gimnasio") + "</small><b>" + E(g.nombre) + "</b><p>" + E(s ? s.t + ", " + s.c : g.mis && g.mis.length ? g.mis.slice(0,3).join(", ") + (g.mis.length > 3 ? " y " + (g.mis.length-3) + " más" : "") : "Dime qué plan tienes") + "</p><em>" + (g.mis ? "Mis clases y reservas" : "Poner mi plan") + "</em></button>";
  }
  document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("[data-gy]")) abrir(); });

  // ── FICHA ── color y máquinas
  function ficha(g){
    g = JSON.parse(JSON.stringify(g)); g.faltan = g.faltan || [];
    var guardado = mio(), col = COLORES.indexOf(g.color) < 0 ? [g.color].concat(COLORES) : COLORES, ok = false;
    pintar(g.color);
    var h = window.IOS.hoja("<h1>" + E(g.nombre) + "</h1><p class='sub'>" + E(g.lugar || "Agregado por ti") + "</p>" +
      "<div class='gl-t' style='margin:0 16px'>Color de tu app</div><div class='ch' role='radiogroup' style='gap:12px;padding:4px 20px 24px'>" + col.map(function(c){ return "<button class='co' role='radio' aria-label='Color " + c + "' data-co='" + c + "' style='min-height:44px;width:44px;padding:0;background:" + c + "'></button>"; }).join("") + "</div>" +
      "<section class='gl'><div class='gl-t'>" + (g.cadena ? "Lo que suele tener esta cadena" : "Lo que suele tener un gimnasio") + "</div><div class='gl-c'>" + MAQ.map(function(m){ return "<button class='gl-f sin' role='switch' data-m='" + m[0] + "' aria-checked='" + (g.faltan.indexOf(m[0]) < 0) + "'><span class='gl-x'>" + m[1] + "</span><span class='sw'></span></button>"; }).join("") + "</div><div class='gl-n'>Apaga lo que no tenga el tuyo. Cambiamos esos ejercicios por otros parecidos.</div></section>" +
      "",
      { titulo:"Mi gimnasio", alta:true, izq:"Cancelar", pie:"<button class='bt'>Guardar y adaptar mi rutina</button>", alCerrar:function(){ if(!ok) sinc(); } });
    function marca(){ h.cuerpo.querySelectorAll(".co").forEach(function(b){ var on = b.dataset.co === g.color; b.setAttribute("aria-checked", on); b.style.boxShadow = on ? "0 0 0 3px var(--bg), 0 0 0 5px var(--text)" : "none"; }); }
    marca();
    h.cuerpo.addEventListener("click", function(e){
      var c = e.target.closest("[data-co]"), m = e.target.closest("[data-m]");
      if(c){ g.color = c.dataset.co; pintar(g.color); marca(); }
      if(m){ var i = g.faltan.indexOf(m.dataset.m); if(i < 0) g.faltan.push(m.dataset.m); else g.faltan.splice(i,1); m.setAttribute("aria-checked", i >= 0); }
    });
    h.pie.firstChild.onclick = function(){
      ok = true; window.db.setDato(window.ALUMNO_ID, "mi_color", null); guarda(g);
      var n = adaptar(g.faltan); h.cerrar(); refrescar();
      window.mostrarToast(n ? "Cambiamos " + n + (n === 1 ? " ejercicio" : " ejercicios") : "Tu rutina ya sirve en este gimnasio");
    };
  }
  function refrescar(){ ["agenda","inicio","mas"].forEach(function(n){ var p = document.getElementById("page-" + n); if(p && p.style.display !== "none" && !(n === "agenda" && window.entrenoAbierto && window.entrenoAbierto())) window["init_" + n](); }); }
  // Manda el color ganado con un logro; si no, el del gimnasio
  function sinc(){ var g = mio(), c = window.db.getDato(window.ALUMNO_ID, "mi_color"); g = c ? { color:c } : g; recordar(g); pintar(g && g.color); }

  // ── RUTINA ── cambia solo lo que ese gimnasio no tiene
  function perfil(){ return Object.assign({ lugar_entreno:"Gimnasio con todo el equipo" }, window.db.getDato(window.ALUMNO_ID, "intake") || {}, mio() ? { lugar_entreno:"Gimnasio con todo el equipo", sin_aparatos:mio().faltan || [] } : {}); }
  function adaptar(faltan){
    var a = window.db.getAlumnoPorId(window.ALUMNO_ID), r = window.db.getRutinaPorId(a.rutina_id), G = window.FITAPP_GEN, total = 0;
    if(!r || !faltan.length) return 0;
    var pool = G.disponibles(perfil());
    r.dias.forEach(function(d){
      var ya = {}, n = 0; (d.ejercicios||[]).forEach(function(e){ ya[e.nombre] = 1; });
      var l = (d.ejercicios||[]).map(function(e){
        var x = G.porNombre(e.nombre); if(!x || faltan.indexOf(x.aparato) < 0) return e;
        var s = G.parecidos(e.nombre, pool).find(function(y){ return !ya[y.nombre]; }); if(!s) return e;
        ya[s.nombre] = 1; n++; return Object.assign(G.item(s, perfil()), s.seg ? {} : { series:e.series, descanso_seg:e.descanso_seg });
      });
      if(n){ total += n; window.db.guardarMiDia(r.id, d.numero, l); }
    });
    return total;
  }
  window.Gimnasios = { abrir:abrir, mio:mio, pintar:pintar, perfil:perfil, sincronizar:sinc, tarjeta:tarjeta, buscar:buscar, sigue:sigue };
})();
