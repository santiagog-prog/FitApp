// ════════════════════════════════════════════════════════════
// db.js v5 — Supabase con acceso privado, cola de envío y copia sin señal
// Misma API pública que v4. Configuración en js/config.js
// ════════════════════════════════════════════════════════════
(function(){
  "use strict";

  // ── CONFIGURACIÓN (js/config.js) ───────────────────────────
  var CFG = window.FITAPP_CONFIG || {};
  var SUPABASE_URL = (CFG.SUPABASE_URL||"").replace(/\/+$/,"");
  var SUPABASE_KEY = CFG.SUPABASE_KEY||"";
  var VISION_URL = CFG.IA ? SUPABASE_URL+"/functions/v1/ia" : "";
  var BASE = SUPABASE_URL + "/rest/v1", AUTH = SUPABASE_URL + "/auth/v1", STORAGE = SUPABASE_URL + "/storage/v1/object";

  // ── ALMACÉN LOCAL ──────────────────────────────────────────
  var _mia=null;
  function firmaDia(d){ return (d.ejercicios||[]).map(function(e){ return e.nombre; }).join("|"); }
  var LS = "fitapp_";
  function lsGet(k){ try{ return JSON.parse(localStorage.getItem(LS+k)); }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(LS+k,JSON.stringify(v)); return true; }catch(e){ return false; } }
  function lsDel(k){ try{ localStorage.removeItem(LS+k); }catch(e){} }
  function fallo(codigo, msg){ var e=new Error(msg||codigo); e.codigo=codigo; return e; }
  function aviso(msg){ if(window.mostrarToast) window.mostrarToast(msg); else console.warn("[db]",msg); }

  // ── SESIÓN ─────────────────────────────────────────────────
  // Coach: correo + contraseña. Alumno: código personal → usuario anónimo.
  function authPost(path, body){
    if(!SUPABASE_URL) return Promise.reject(fallo("sin_config","Falta configurar Supabase en js/config.js"));
    return fetch(AUTH+path,{ method:"POST", headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY}, body:JSON.stringify(body) })
      .catch(function(){ throw fallo("red","Sin conexión"); })
      .then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(d){
          if(r.ok) return d;
          throw fallo(r.status>=500||r.status===429 ? "red" : "rechazado", d.msg||d.error_description||d.message||("HTTP "+r.status));
        });
      });
  }
  function guardarAuth(d, rol){
    var s={ at:d.access_token, rt:d.refresh_token, exp:Date.now()+(d.expires_in||3600)*1000, rol:rol };
    lsSet("auth",s); return s;
  }
  var _refresco=null;
  function token(){
    var s=lsGet("auth");
    if(!s) return Promise.reject(fallo("sin_sesion"));
    if(s.exp-60000>Date.now()) return Promise.resolve(s.at);
    if(!_refresco){
      _refresco=authPost("/token?grant_type=refresh_token",{refresh_token:s.rt})
        .then(function(d){ return guardarAuth(d,s.rol).at; })
        .catch(function(e){ if(e.codigo==="rechazado"){ lsDel("auth"); throw fallo("sin_sesion"); } throw e; });
      _refresco.then(function(){ _refresco=null; },function(){ _refresco=null; });
    }
    return _refresco;
  }
  function req(url, opt){
    opt=opt||{};
    return token().then(function(t){
      return fetch(url,{ method:opt.method||"GET", body:opt.body,
        headers:Object.assign({"apikey":SUPABASE_KEY,"Authorization":"Bearer "+t}, opt.body&&!opt.archivo?{"Content-Type":"application/json"}:{}, opt.headers||{}) })
        .catch(function(){ throw fallo("red","Sin conexión"); });
    }).then(function(r){
      if(r.ok) return r.text().then(function(x){ return x?JSON.parse(x):null; });
      return r.text().then(function(x){
        throw fallo(r.status>=500||r.status===429||r.status===408 ? "red" : r.status===401 ? "sin_sesion" : "rechazado", x.slice(0,300));
      });
    });
  }

  // ── FILAS ──────────────────────────────────────────────────
  // Lo que no sea una columna conocida viaja en "extra": así un campo nuevo
  // en una pantalla nunca hace que la base rechace la fila entera.
  var COL = {
    alumnos:"id codigo nombre apellido edad genero objetivo nivel peso_inicial peso_actual altura fecha_inicio rutina_id plan_alimentacion_id whatsapp precio_mensual fecha_pago_proximo activo",
    rutinas:"id nombre descripcion objetivo nivel duracion_semanas mesociclo dias",
    planes:"id nombre objetivo calorias_objetivo macros descripcion suplementos comidas",
    ejercicios:"id nombre grupo series repeticiones descanso_seg peso_sugerido nota_tecnica video_url foto",
    gym_info:"id data updated_at",
    registros:"id alumno_id fecha dia_numero sesion_nombre duracion_min sensacion rating nota ejercicios_completados ejercicios_total series_data ejercicios",
    pesos:"alumno_id fecha kg",
    medidas:"alumno_id fecha cuello pecho cintura cadera brazo_izq brazo_der muslo_izq muslo_der pantorrilla",
    medallas_alumno:"alumno_id medalla_id",
    notas:"id alumno_id fecha texto leida",
    habitos:"id alumno_id nombre icono hora_sugerida racha creado",
    habito_checks:"alumno_id fecha checks",
    nutricion_diaria:"alumno_id fecha opciones comidos agua alimentos extras suplementos",
    progreso_diario:"alumno_id fecha pasos agua_ml sueno_h calorias_activas",
    fitscore:"alumno_id fecha score_data",
    food_scans:"id alumno_id fecha scan_data",
    objetivos:"id alumno_id data",
    fotos:"id alumno_id storage_path fecha tipo descripcion",
    datos_alumno:"alumno_id clave data",
    solicitudes:"id creado nombre whatsapp datos estado"
  };
  Object.keys(COL).forEach(function(t){ COL[t]=COL[t].split(" "); });
  function aFila(tabla, obj){
    var f={}, ex={}, hay=false;
    Object.keys(obj).forEach(function(k){
      if(obj[k]===undefined) return;
      if(COL[tabla].indexOf(k)>=0) f[k]=obj[k]; else { ex[k]=obj[k]; hay=true; }
    });
    if(hay) f.extra=ex;
    return f;
  }
  // Las pantallas arman HTML con texto que escriben otras personas. Se cambian
  // los caracteres peligrosos por parecidos inofensivos al LEER de la base.
  var SEGURO={ "<":"‹", ">":"›", '"':"”", "'":"’", "`":"’", "\\":"/" };
  function limpiar(v){
    if(typeof v==="string") return v.replace(/[<>"'`\\]/g,function(c){ return SEGURO[c]; });
    if(Array.isArray(v)) return v.map(limpiar);
    if(v&&typeof v==="object"){ var o={}; Object.keys(v).forEach(function(k){ o[limpiar(k)]=limpiar(v[k]); }); return o; }
    return v;
  }
  function deFila(f){ var ex=f.extra||{}, o=Object.assign({},ex,f); delete o.extra; return limpiar(o); }

  // ── LECTURA ────────────────────────────────────────────────
  function orden(t){
    if(t==="solicitudes") return "creado.desc,id.asc";
    var c=COL[t], o=[];
    if(c.indexOf("fecha")>=0) o.push("fecha.asc");
    if(c.indexOf("id")>=0) o.push("id.asc"); else if(c.indexOf("alumno_id")>=0) o.push("alumno_id.asc");
    if(t==="medallas_alumno") o.push("medalla_id.asc");
    if(t==="datos_alumno") o.push("clave.asc");
    return o.join(",");
  }
  function filtros(params){
    return Object.keys(params||{}).filter(function(k){ return params[k]!=null; }).map(function(k){
      var m=k.match(/^(.+)_(gte|lte|gt|lt|neq)$/);
      return (m?m[1]:k)+"="+(m?m[2]:"eq")+"."+encodeURIComponent(params[k]);
    });
  }
  function apiGet(tabla, params){
    var PAG=1000, todo=[];
    function pagina(desde){
      var q=["select=*"].concat(filtros(params),["order="+orden(tabla),"limit="+PAG,"offset="+desde]);
      return req(BASE+"/"+tabla+"?"+q.join("&")).then(function(r){
        todo=todo.concat(r||[]);
        return (r||[]).length===PAG ? pagina(desde+PAG) : todo.map(deFila);
      });
    }
    return pagina(0);
  }

  // ── ESCRITURA CON COLA ─────────────────────────────────────
  // Todo cambio se guarda primero en el teléfono y se envía en orden.
  // Sin señal espera; si la base lo rechaza, se avisa en pantalla.
  function claveCola(){ var s=lsGet("auth"); return "cola_"+(s&&s.rol==="coach"?"coach":(lsGet("alumno_actual")||"nadie")); }
  var _enviando=null, _reintento=null;
  function encolar(op){
    var k=claveCola(), c=lsGet(k)||[];
    op.n=Date.now()+"_"+Math.random(); c.push(op);
    if(!lsSet(k,c)){ borrarCopias(); if(!lsSet(k,c)) aviso("⚠️ Memoria llena: este cambio no se guardó"); }
    guardarCopiaLuego();
    enviarCola();
    return Promise.resolve({});
  }
  function enviarCola(){
    if(_enviando) return _enviando;
    var k=claveCola();
    function sig(){
      var c=lsGet(k)||[], op=c[0];
      if(!op){ marcarPendiente(0); return Promise.resolve(true); }
      return req(BASE+"/"+op.t+(op.q||""),{ method:op.m, body:op.b?JSON.stringify(op.b):undefined,
          headers:{ "Prefer":(op.m==="POST"?"resolution=merge-duplicates,":"")+"return=minimal" } })
        .then(function(){ return true; },function(e){
          if(e.codigo!=="rechazado") throw e;
          console.error("[db] rechazado",op.t,e.message);
          aviso("Un cambio no se pudo guardar.");
          return true;
        }).then(function(){
          lsSet(k,(lsGet(k)||[]).filter(function(x){ return x.n!==op.n; }));
          return sig();
        });
    }
    _enviando=sig().catch(function(){
      marcarPendiente((lsGet(k)||[]).length);
      clearTimeout(_reintento); _reintento=setTimeout(enviarCola,20000);
      return false;
    }).then(function(r){ _enviando=null; return r; });
    return _enviando;
  }
  function marcarPendiente(n){
    var el=document.getElementById("db-pendiente");
    if(!n){ if(el) el.remove(); return; }
    if(!document.body) return;
    if(!el){
      el=document.createElement("div"); el.id="db-pendiente";
      el.style.cssText="position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:9998;background:#2A2A2A;color:#FFD60A;border-radius:99px;padding:6px 14px;font:700 12px Inter,sans-serif;pointer-events:none;white-space:nowrap;";
      document.body.appendChild(el);
    }
    el.textContent="Sin señal · guardado en tu teléfono";
  }
  window.addEventListener("online",enviarCola);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden&&lsGet("auth")) enviarCola(); });

  function q(params){ return "?"+filtros(params).join("&"); }
  function apiPost(t, body){ return encolar({m:"POST",t:t,b:aFila(t,body)}); }
  function apiPatch(t, params, body){ return encolar({m:"PATCH",t:t,q:q(params),b:aFila(t,body)}); }
  function apiDelete(t, params){ return encolar({m:"DELETE",t:t,q:q(params)}); }
  function apiWrite(fn){ fn(); }

  // ── COPIA LOCAL (para abrir la app sin señal) ──────────────
  var _copiaT=null;
  function borrarCopias(){ Object.keys(localStorage).forEach(function(k){ if(k.indexOf(LS+"copia_")===0) localStorage.removeItem(k); }); }
  function guardarCopia(){ var s=lsGet("auth"); if(C._aid&&s&&s.rol==="alumno") lsSet("copia_"+C._aid,C); }
  function guardarCopiaLuego(){ clearTimeout(_copiaT); _copiaT=setTimeout(guardarCopia,400); }
  window.addEventListener("pagehide",guardarCopia);

  // ── FOTOS (privadas, con enlace temporal) ──────────────────
  function rutaUrl(p){ return p.split("/").map(encodeURIComponent).join("/"); }
  function firmarFotos(lista){
    var rutas=lista.map(function(f){ return f.storage_path; }).filter(Boolean);
    if(!rutas.length) return Promise.resolve(lista);
    return req(STORAGE+"/sign/fotos",{ method:"POST", body:JSON.stringify({expiresIn:43200,paths:rutas}) }).then(function(r){
      var m={}; (r||[]).forEach(function(x){ if(x.signedURL) m[x.path]=SUPABASE_URL+"/storage/v1"+x.signedURL; });
      lista.forEach(function(f){ f.url=m[f.storage_path]||""; });
      return lista;
    }).catch(function(){ return lista; });
  }
  function apiUploadFile(file, prefix){
    var path=prefix+"/"+Date.now()+"_"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
    return req(STORAGE+"/fotos/"+rutaUrl(path),{ method:"POST", body:file, archivo:true, headers:{"Content-Type":file.type||"application/octet-stream"} })
      .then(function(){ return firmarFotos([{storage_path:path}]); })
      .then(function(l){ return { path:path, url:l[0].url }; });
  }
  function apiDeleteUpload(path){ return req(STORAGE+"/fotos/"+rutaUrl(path),{method:"DELETE"}).catch(function(){}); }

  // ── CACHÉ EN MEMORIA ────────────────────────────────────────
  var C = {
    alumnos:[], rutinas:[], planes:[], ejercicios:[], vinculos:[],
    gym_info:null, _aid:null,
    registros:[], pesos:[], medidas:[], medallas:[], notas:[],
    habitos:[], habito_checks:{}, nutricion:{}, progreso:{},
    fitscore:{}, food_scans:{}, objetivos:[], fotos:[], datos:{}, solicitudes:[]
  };

  // ── CONSTANTES ───────────────────────────────────────────────
  // Una sola lista de logros. "si" recibe un resumen de lo que la persona hizo.
  var MEDALLAS_DEF = [
    { id:"primera_llama",   icono:"🔥", nombre:"Primer entreno",    desc:"Completa tu primer entreno",            si:function(d){ return d.entrenos>=1; } },
    { id:"racha_3",         icono:"📅", nombre:"3 seguidos",        desc:"3 entrenos sin romper la racha",        si:function(d){ return d.racha>=3; } },
    { id:"semana_completa", icono:"⚡", nombre:"7 seguidos",        desc:"7 entrenos sin romper la racha",        si:function(d){ return d.racha>=7; } },
    { id:"decimo_entreno",  icono:"💪", nombre:"10 entrenos",       desc:"Completa 10 entrenos",                  si:function(d){ return d.entrenos>=10; } },
    { id:"mes_fuego",       icono:"🏅", nombre:"30 seguidos",       desc:"30 entrenos sin romper la racha",       si:function(d){ return d.racha>=30; } },
    { id:"cincuenton",      icono:"🏆", nombre:"50 entrenos",       desc:"Completa 50 entrenos",                  si:function(d){ return d.entrenos>=50; } },
    { id:"elite",           icono:"👑", nombre:"100 entrenos",      desc:"Completa 100 entrenos",                 si:function(d){ return d.entrenos>=100; } },
    { id:"hidratado",       icono:"💧", nombre:"Hidratado",         desc:"8 vasos de agua en un día",             si:function(d){ return d.agua>=8; } },
    { id:"pasos_10k",       icono:"👟", nombre:"10.000 pasos",      desc:"Camina 10.000 pasos en un día",         si:function(d){ return d.pasos>=10000; } },
    { id:"me_mido",         icono:"📏", nombre:"Me mido",           desc:"Registra tus medidas",                  si:function(d){ return d.medidas>=1; } },
    { id:"madrugador",      icono:"🌅", nombre:"Madrugador",        desc:"Termina un entreno antes de las 8 am",  si:function(d){ return d.madrugo; } }
  ];

  var ALIMENTOS_COMUNES = [
    { nombre:"Arroz blanco cocido",           cantidad:"150g", calorias:195, proteina:4,  carbos:43, grasas:0,  icono:"🍚" },
    { nombre:"Pechuga de pollo a la plancha", cantidad:"150g", calorias:165, proteina:33, carbos:0,  grasas:4,  icono:"🍗" },
    { nombre:"Huevo cocido",                  cantidad:"50g",  calorias:74,  proteina:6,  carbos:0,  grasas:5,  icono:"🥚" },
    { nombre:"Plátano",                       cantidad:"120g", calorias:108, proteina:1,  carbos:28, grasas:0,  icono:"🍌" },
    { nombre:"Ensalada mixta",                cantidad:"100g", calorias:25,  proteina:2,  carbos:5,  grasas:0,  icono:"🥗" },
    { nombre:"Pan integral",                  cantidad:"60g",  calorias:150, proteina:6,  carbos:28, grasas:2,  icono:"🍞" },
    { nombre:"Avena cocida",                  cantidad:"200g", calorias:150, proteina:5,  carbos:27, grasas:3,  icono:"🥣" },
    { nombre:"Atún en agua",                  cantidad:"150g", calorias:150, proteina:33, carbos:0,  grasas:1,  icono:"🐟" },
    { nombre:"Papa cocida",                   cantidad:"200g", calorias:154, proteina:4,  carbos:36, grasas:0,  icono:"🥔" },
    { nombre:"Yogur natural",                 cantidad:"150g", calorias:90,  proteina:8,  carbos:10, grasas:2,  icono:"🥛" },
    { nombre:"Batido de proteína",            cantidad:"30g",  calorias:120, proteina:24, carbos:3,  grasas:1,  icono:"🥤" },
    { nombre:"Aguacate",                      cantidad:"100g", calorias:160, proteina:2,  carbos:9,  grasas:15, icono:"🥑" },
    { nombre:"Frutos secos mixtos",           cantidad:"30g",  calorias:175, proteina:6,  carbos:6,  grasas:15, icono:"🥜" }
  ];

  var HABITOS_ICONOS = {
    correr:"🏃", leer:"📖", meditar:"🧘", agua:"💧", dormir:"😴",
    ahorrar:"💰", escribir:"✍️", caminar:"🚶", estudiar:"📚", default:"✅"
  };

  // ── UTILIDADES ───────────────────────────────────────────────
  function generarId(prefix){ return (prefix||"id")+"_"+Date.now()+"_"+Math.random().toString(36).substr(2,5); }
  function fechaHoy(){ return dFecha(0); } // hora local: en UTC, después de las 7 pm en Ecuador ya era "mañana"
  function pad2(n){ return n<10?"0"+n:""+n; }
  function dFecha(diasAtras){
    var d=new Date(); d.setDate(d.getDate()-diasAtras);
    return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
  }
  function ytEmbed(url){
    if(!url) return null;
    var m=url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/);
    return m ? "https://www.youtube.com/embed/"+m[1] : null;
  }
  function rowToNutricion(row){
    return {
      opciones:    row.opciones    || {},
      comidos:     row.comidos     || {},
      agua:        row.agua        || 0,
      alimentos:   row.alimentos   || [],
      extras:      row.extras      || [],
      suplementos: row.suplementos || {},
      reemplazos:  row.reemplazos  || {}
    };
  }

  function ponerDatos(filas){
    C.datos={};
    filas.forEach(function(f){ (C.datos[f.alumno_id]=C.datos[f.alumno_id]||{})[f.clave]=f.data; });
  }
  function mezclar(lista, alumnoId){
    return function(filas){ C[lista]=C[lista].filter(function(x){ return x.alumno_id!==alumnoId; }).concat(filas); };
  }
  // Sesión anónima del teléfono: reutiliza la que haya o abre una nueva
  function sesionAlumno(){
    var s=lsGet("auth");
    function nueva(){ return authPost("/signup",{data:{}}).then(function(d){ guardarAuth(d,"alumno"); }); }
    return (s&&s.rol==="alumno") ? token().catch(function(e){ if(e.codigo==="sin_sesion") return nueva(); throw e; }) : nueva();
  }
  function de(lista, alumnoId){ return alumnoId?lista.filter(function(x){ return x.alumno_id===alumnoId; }):lista.slice(); }

  // ════════════════════════════════════════════════════════════
  // window.db — API pública (idéntica a v3)
  // ════════════════════════════════════════════════════════════
  window.db = {
    MEDALLAS_DEF:      MEDALLAS_DEF,
    ALIMENTOS_COMUNES: ALIMENTOS_COMUNES,
    HABITOS_ICONOS:    HABITOS_ICONOS,
    generarId:         generarId,
    fechaHoy:          fechaHoy,
    fechaDe:           function(d){ return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate()); },
    ytEmbed:           ytEmbed,

    // ── ACCESO ───────────────────────────────────────────────
    escanerActivo: !!VISION_URL,
    configurado: function(){ return !!SUPABASE_URL; },
    config: CFG,
    rolSesion: function(){ var s=lsGet("auth"); return s?s.rol:null; },
    // Devuelve el id del alumno, o null si el código no existe o está pausado
    entrarConCodigo: function(codigo){
      return sesionAlumno().then(function(){ return req(BASE+"/rpc/canjear_codigo",{method:"POST",body:JSON.stringify({p_codigo:codigo})}); })
        .then(function(id){ if(id){ lsSet("alumno_actual",id); enviarCola(); } return id||null; });
    },
    entrarCoach: function(email, clave){
      return authPost("/token?grant_type=password",{email:email,password:clave}).then(function(d){
        guardarAuth(d,"coach"); lsDel("alumno_actual");
        return req(BASE+"/rpc/es_coach",{method:"POST",body:"{}"});
      }).then(function(si){ if(!si){ lsDel("auth"); throw fallo("rechazado","Esta cuenta no es de coach"); } });
    },
    // "Quiero empezar": se resuelve SOLO si la solicitud llegó de verdad
    // Crea (o rehace) el plan de quien está usando el teléfono. Devuelve {id, codigo}
    crearMiPlan: function(nombre, perfil, rutina, plan, intake){
      return sesionAlumno().then(function(){
        return req(BASE+"/rpc/crear_mi_plan",{method:"POST",body:JSON.stringify({p_nombre:nombre,p_perfil:perfil,p_rutina:rutina,p_plan:plan,p_intake:intake,p_fecha:fechaHoy()})});
      }).then(function(x){ if(!x||!x.id) throw fallo("rechazado"); lsSet("alumno_actual",x.id); return x; });
    },
    claveSalud: function(){ return req(BASE+"/rpc/crear_clave_salud",{method:"POST",body:"{}"}); },
    traerSalud: function(){
      var id=window.ALUMNO_ID, f=fechaHoy();
      return req(BASE+"/progreso_diario?select=pasos,sueno_h,calorias_activas&alumno_id=eq."+encodeURIComponent(id)+"&fecha=eq."+f,{method:"GET"}).then(function(l){
        var n=l&&l[0]; if(!n) return null;
        var d=window.db.getProgresoDiario(id,f);
        ["pasos","sueno_h","calorias_activas"].forEach(function(k){ if(+n[k]>(+d[k]||0)) d[k]=+n[k]; });
        return d;
      });
    },
    preguntar: function(texto, sobre){ return req(BASE+"/rpc/preguntar",{method:"POST",body:JSON.stringify({p_texto:texto,p_sobre:sobre||null})}); },
    getPreguntas: function(){ return req(BASE+"/preguntas?select=id,texto,respuesta&order=id.desc&limit=20",{method:"GET"}).then(function(r){ return r||[]; }); },
    enviarSolicitud: function(nombre, whatsapp, datos){
      if(!SUPABASE_URL) return Promise.reject(fallo("sin_config"));
      return fetch(BASE+"/solicitudes",{ method:"POST",
        headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+SUPABASE_KEY,"Prefer":"return=minimal"},
        body:JSON.stringify({nombre:nombre,whatsapp:whatsapp,datos:datos}) })
        .then(function(r){ if(!r.ok) return r.text().then(function(x){ throw fallo("rechazado",x); }); });
    },
    getSolicitudes: function(){ return C.solicitudes.slice(); },
    atenderSolicitud: function(id){
      C.solicitudes.forEach(function(s){ if(s.id===id) s.estado="atendida"; });
      apiPatch("solicitudes",{id:id},{estado:"atendida"});
    },
    // 8 caracteres sin letras que se confundan (O/0, I/1, L)
    generarCodigo: function(){
      var L="ABCDEFGHJKMNPQRSTUVWXYZ23456789", s="";
      while(s.length<8){ var b=crypto.getRandomValues(new Uint8Array(1))[0]; if(b<L.length*8) s+=L[b%L.length]; }
      return s;
    },

    // ── DATOS SUELTOS POR ALUMNO (cuestionario, pagos, videos) ──
    getDato: function(alumnoId, clave){ var d=(C.datos[alumnoId]||{})[clave]; return d===undefined?null:JSON.parse(JSON.stringify(d)); },
    setDato: function(alumnoId, clave, data){
      if(!C.datos[alumnoId]) C.datos[alumnoId]={};
      C.datos[alumnoId][clave]=data;
      apiPost("datos_alumno",{alumno_id:alumnoId,clave:clave,data:data});
    },

    // ── INIT ALUMNO ───────────────────────────────────────────
    init: function(alumnoId){
      C._aid = alumnoId;
      var minDate = dFecha(180);
      return enviarCola().then(function(){ return Promise.all([
        apiGet("alumnos").then(function(r){ C.alumnos = r||[]; }),
        apiGet("rutinas").then(function(r){ C.rutinas = r||[]; }),
        apiGet("planes").then(function(r){ C.planes = r||[]; }),
        apiGet("ejercicios").then(function(r){ C.ejercicios = (r&&r.length)?r:(window.EJERCICIOS_DEFAULT||[]); }),
        apiGet("gym_info",{id:"main"}).then(function(r){ C.gym_info=(r&&r[0]&&r[0].data)?r[0].data:null; }),
        apiGet("registros",{alumno_id:alumnoId}).then(function(r){ C.registros=r||[]; }),
        apiGet("pesos",{alumno_id:alumnoId}).then(function(r){ C.pesos=r||[]; }),
        apiGet("medidas",{alumno_id:alumnoId}).then(function(r){ C.medidas=r||[]; }),
        apiGet("medallas_alumno",{alumno_id:alumnoId}).then(function(r){ C.medallas=(r||[]).map(function(x){ return x.medalla_id; }); }),
        apiGet("notas",{alumno_id:alumnoId}).then(function(r){ C.notas=r||[]; }),
        apiGet("habitos",{alumno_id:alumnoId}).then(function(r){ C.habitos=r||[]; }),
        apiGet("habito_checks",{alumno_id:alumnoId,fecha_gte:minDate}).then(function(r){
          C.habito_checks={};
          (r||[]).forEach(function(row){ C.habito_checks[row.fecha]=row.checks||{}; });
        }),
        apiGet("nutricion_diaria",{alumno_id:alumnoId,fecha_gte:minDate}).then(function(r){
          C.nutricion={};
          (r||[]).forEach(function(row){ C.nutricion[row.fecha]=rowToNutricion(row); });
        }),
        apiGet("progreso_diario",{alumno_id:alumnoId,fecha_gte:minDate}).then(function(r){
          C.progreso={};
          (r||[]).forEach(function(row){
            C.progreso[row.fecha]={pasos:row.pasos||0,agua_ml:row.agua_ml||0,sueno_h:row.sueno_h||0,calorias_activas:row.calorias_activas||0};
          });
        }),
        apiGet("fitscore",{alumno_id:alumnoId,fecha_gte:minDate}).then(function(r){
          C.fitscore={};
          (r||[]).forEach(function(row){ C.fitscore[row.fecha]=row.score_data; });
        }),
        apiGet("food_scans",{alumno_id:alumnoId,fecha_gte:minDate}).then(function(r){
          C.food_scans={};
          (r||[]).forEach(function(row){
            if(!C.food_scans[row.fecha]) C.food_scans[row.fecha]=[];
            C.food_scans[row.fecha].push(row.scan_data);
          });
        }),
        apiGet("objetivos",{alumno_id:alumnoId}).then(function(r){ C.objetivos=(r||[]).map(function(row){ return row.data; }); }),
        apiGet("datos_alumno",{alumno_id:alumnoId}).then(ponerDatos),
        apiGet("fotos",{alumno_id:alumnoId}).then(firmarFotos).then(function(r){ C.fotos=r||[]; })
      ]); }).then(guardarCopia).catch(function(e){
        // Sin señal: abrir con la última copia guardada en el teléfono
        var copia = e.codigo==="red" ? lsGet("copia_"+alumnoId) : null;
        if(!copia) throw e;
        Object.keys(copia).forEach(function(k){ C[k]=copia[k]; });
        marcarPendiente(1);
      });
    },

    // ── INIT COACH ────────────────────────────────────────────
    initCoach: function(){
      if(window.db.rolSesion()!=="coach") return Promise.reject(fallo("sin_sesion"));
      return enviarCola().then(function(){ return Promise.all([
        apiGet("alumnos").then(function(r){ C.alumnos=r||[]; }),
        apiGet("rutinas").then(function(r){ C.rutinas=r||[]; }),
        apiGet("planes").then(function(r){ C.planes=r||[]; }),
        apiGet("ejercicios").then(function(r){ C.ejercicios=(r&&r.length)?r:(window.EJERCICIOS_DEFAULT||[]); }),
        apiGet("gym_info",{id:"main"}).then(function(r){ C.gym_info=(r&&r[0]&&r[0].data)?r[0].data:null; }),
        apiGet("registros",{fecha_gte:dFecha(120)}).then(function(r){ C.registros=r; }),
        apiGet("pesos",{fecha_gte:dFecha(120)}).then(function(r){ C.pesos=r; }),
        apiGet("notas",{fecha_gte:dFecha(120)}).then(function(r){ C.notas=r; }),
        apiGet("datos_alumno").then(ponerDatos),
        apiGet("solicitudes").then(function(r){ C.solicitudes=r; })
      ]).then(function(){
        // Quien no entrena hace más de 120 días no es "aún no empieza": se busca su historial
        return Promise.all(C.alumnos.filter(function(a){
          return !C.registros.some(function(r){ return r.alumno_id===a.id; });
        }).map(function(a){ return apiGet("registros",{alumno_id:a.id}).then(mezclar("registros",a.id)); }));
      }).then(function(){
        if(C.rutinas.length===0) return window.db.seedPlantillas();
      }); });
    },

    // Las cargas van una tras otra: si el coach abre dos fichas seguidas, no se mezclan
    initAlumnoParaCoach: function(alumnoId){
      var self=this;
      C._carga=(C._carga||Promise.resolve()).catch(function(){}).then(function(){ return self._cargarAlumno(alumnoId); });
      return C._carga;
    },
    cargarObjetivos: function(alumnoId){
      return apiGet("objetivos",{alumno_id:alumnoId}).then(function(r){ C.objetivos=(r||[]).map(function(row){ return row.data; }); return C.objetivos.slice(); });
    },
    _cargarAlumno: function(alumnoId){
      C._aid = alumnoId;
      return Promise.all([
        apiGet("registros",{alumno_id:alumnoId}).then(mezclar("registros",alumnoId)),
        apiGet("pesos",{alumno_id:alumnoId}).then(mezclar("pesos",alumnoId)),
        apiGet("medidas",{alumno_id:alumnoId}).then(mezclar("medidas",alumnoId)),
        apiGet("notas",{alumno_id:alumnoId}).then(mezclar("notas",alumnoId)),
        apiGet("medallas_alumno",{alumno_id:alumnoId}).then(function(r){ C.medallas=(r||[]).map(function(x){ return x.medalla_id; }); }),
        apiGet("habitos",{alumno_id:alumnoId}).then(function(r){ C.habitos=r||[]; }),
        apiGet("habito_checks",{alumno_id:alumnoId,fecha_gte:dFecha(90)}).then(function(r){
          C.habito_checks={};
          (r||[]).forEach(function(row){ C.habito_checks[row.fecha]=row.checks||{}; });
        }),
        apiGet("nutricion_diaria",{alumno_id:alumnoId,fecha_gte:dFecha(90)}).then(function(r){
          C.nutricion={};
          (r||[]).forEach(function(row){ C.nutricion[row.fecha]=rowToNutricion(row); });
        }),
        apiGet("objetivos",{alumno_id:alumnoId}).then(function(r){ C.objetivos=(r||[]).map(function(row){ return row.data; }); }),
        apiGet("fotos",{alumno_id:alumnoId}).then(firmarFotos).then(mezclar("fotos",alumnoId))
      ]);
    },

    // ── ALUMNOS ──────────────────────────────────────────────
    getAlumnos: function(){ return C.alumnos.slice(); },
    getAlumnoPorCodigo: function(c){ return C.alumnos.find(function(a){ return a.codigo===c; })||null; },
    getAlumnoPorId:     function(id){ return C.alumnos.find(function(a){ return a.id===id; })||null; },
    saveAlumno: function(a){
      Object.assign(a,limpiar(a));
      var idx=C.alumnos.findIndex(function(x){ return x.id===a.id; });
      if(idx>=0) C.alumnos[idx]=a; else C.alumnos.push(a);
      apiWrite(function(){ return apiPost("alumnos",a); });
    },
    deleteAlumno: function(id){
      C.alumnos=C.alumnos.filter(function(a){ return a.id!==id; });
      apiWrite(function(){ return apiDelete("alumnos",{id:id}); });
    },
    updateAlumno: function(id, cambios){
      var idx=C.alumnos.findIndex(function(a){ return a.id===id; });
      if(idx<0) return;
      // Las pantallas de perfil usan otros nombres para peso y altura
      cambios=limpiar(cambios);
      if(cambios.peso_kg)   cambios.peso_actual=cambios.peso_kg;
      if(cambios.altura_cm) cambios.altura=cambios.altura_cm;
      Object.assign(C.alumnos[idx], cambios);
      var a=C.alumnos[idx];
      if(window.db.rolSesion()==="coach") apiPost("alumnos",a); else apiPatch("alumnos",{id:id},a);
    },

    // ── RUTINAS ──────────────────────────────────────────────
    getRutinas: function(){ return C.rutinas.slice(); },
    // En el teléfono del alumno, encima van los ejercicios que él mismo cambió
    getRutinaPorId: function(id){
      var r=C.rutinas.find(function(r){ return r.id===id; })||null, m=r&&window.ALUMNO_ID&&(C.datos[window.ALUMNO_ID]||{}).mi_rutina;
      if(!m) return r;
      if(_mia && _mia.r===r && _mia.m===m) return _mia.v;
      _mia={ r:r, m:m, v:Object.assign({},r,{ dias:(r.dias||[]).map(function(d){
        var c=m[r.id+"_"+d.numero]; return c&&c.firma===firmaDia(d)?Object.assign({},d,{ejercicios:c.ejercicios}):d; }) }) };
      return _mia.v;
    },
    miDiaCambiado: function(rutinaId, numero){ return !!((C.datos[window.ALUMNO_ID]||{}).mi_rutina||{})[rutinaId+"_"+numero]; },
    guardarMiDia: function(rutinaId, numero, ejercicios){
      var r=C.rutinas.find(function(r){ return r.id===rutinaId; }), d=r&&(r.dias||[]).find(function(d){ return d.numero===numero; });
      if(!d) return;
      var m=Object.assign({},(C.datos[window.ALUMNO_ID]||{}).mi_rutina);
      if(ejercicios) m[rutinaId+"_"+numero]={ firma:firmaDia(d), ejercicios:ejercicios }; else delete m[rutinaId+"_"+numero];
      this.setDato(window.ALUMNO_ID,"mi_rutina",m);
    },
    saveRutina: function(r){
      r=limpiar(r);
      var idx=C.rutinas.findIndex(function(x){ return x.id===r.id; });
      if(idx>=0) C.rutinas[idx]=r; else C.rutinas.push(r);
      apiWrite(function(){ return apiPost("rutinas",r); });
    },
    deleteRutina: function(id){
      C.rutinas=C.rutinas.filter(function(r){ return r.id!==id; });
      apiWrite(function(){ return apiDelete("rutinas",{id:id}); });
    },

    // Qué toca ese día. null = descanso.
    // 1) si los días tienen nombre de semana, manda eso; 2) si no, se reparten con descansos en medio
    diaDeRutina: function(rutina, fecha){
      var dias=(rutina&&rutina.dias)||[], n=dias.length;
      if(!n) return null;
      var i=(new Date(fecha+"T12:00").getDay()+6)%7;
      if(dias.some(function(d){ return d.dia_semana; })){
        var nombre=["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"][i];
        return dias.find(function(d){ return d.dia_semana===nombre; })||null;
      }
      if(dias.some(function(d){ return d.tipo==="descanso"; })) return dias[i]||null;
      var pos=({1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4]}[n]||[0,1,2,3,4,5,6]).indexOf(i);
      return dias[pos]||null;
    },
    // Meta diaria: la que puso el coach o la de siempre
    metaDe: function(alumnoId, tipo){
      var o=C.objetivos.find(function(x){ return x.tipo===tipo; });
      var m=tipo==="pasos"&&(C.datos[alumnoId]||{}).meta_pasos;
      return (o&&+o.meta)||+m||{ pasos:7000, agua:2000 }[tipo]||0;
    },

    // ── PLANES ───────────────────────────────────────────────
    getPlanes: function(){ return C.planes.slice(); },
    // En el teléfono del alumno manda la comida de su última encuesta
    getPlanPorId: function(id){
      var p=C.planes.find(function(p){ return p.id===id; })||null, d=window.ALUMNO_ID&&C.datos[window.ALUMNO_ID], m=d&&d.mi_comida;
      return m&&m.plan&&m.fecha>((d.intake||{}).fecha_intake||"")?m.plan:p;
    },
    savePlan: function(p){
      p=limpiar(p);
      var idx=C.planes.findIndex(function(x){ return x.id===p.id; });
      if(idx>=0) C.planes[idx]=p; else C.planes.push(p);
      apiWrite(function(){ return apiPost("planes",p); });
    },
    deletePlan: function(id){
      C.planes=C.planes.filter(function(p){ return p.id!==id; });
      apiWrite(function(){ return apiDelete("planes",{id:id}); });
    },

    // ── EJERCICIOS ───────────────────────────────────────────
    getEjercicios: function(){ return C.ejercicios.length?C.ejercicios.slice():(window.EJERCICIOS_DEFAULT||[]); },
    getEjercicioPorNombre: function(nombre){
      return this.getEjercicios().find(function(e){ return e.nombre.toLowerCase()===(nombre||"").toLowerCase(); })||null;
    },
    saveEjercicio: function(e){
      e=limpiar(e);
      var idx=C.ejercicios.findIndex(function(x){ return x.id===e.id; });
      if(idx>=0) C.ejercicios[idx]=e; else C.ejercicios.push(e);
      apiWrite(function(){ return apiPost("ejercicios",e); });
    },

    // ── REGISTROS ────────────────────────────────────────────
    getRegistros: function(alumnoId){
      return alumnoId?C.registros.filter(function(r){ return r.alumno_id===alumnoId; }):C.registros.slice();
    },
    saveRegistro: function(alumnoId, reg){
      reg.alumno_id=alumnoId;
      if(!reg.id) reg.id=generarId("reg");
      C.registros.push(reg);
      apiWrite(function(){ return apiPost("registros",reg); });
      return this.checkMedallas(alumnoId);
    },

    // ── PESOS ────────────────────────────────────────────────
    getPesos: function(alumnoId){
      return alumnoId?C.pesos.filter(function(p){ return p.alumno_id===alumnoId; }):C.pesos.slice();
    },
    addPeso: function(alumnoId, kg){
      var fecha=this.fechaHoy();
      var entry={alumno_id:alumnoId,fecha:fecha,kg:kg,valor:kg};
      var idx=C.pesos.findIndex(function(p){ return p.alumno_id===alumnoId&&p.fecha===fecha; });
      if(idx>=0) C.pesos[idx]=entry; else C.pesos.push(entry);
      apiWrite(function(){ return apiPost("pesos",{alumno_id:alumnoId,fecha:fecha,kg:kg}); });
    },
    savePeso: function(alumnoId, peso){
      peso.alumno_id=alumnoId;
      var idx=C.pesos.findIndex(function(p){ return p.alumno_id===alumnoId&&p.fecha===peso.fecha; });
      if(idx>=0) C.pesos[idx]=peso; else C.pesos.push(peso);
      apiWrite(function(){ return apiPost("pesos",{alumno_id:alumnoId,fecha:peso.fecha,kg:peso.kg}); });
    },

    // ── MEDIDAS ──────────────────────────────────────────────
    getMedidas: function(alumnoId){
      return alumnoId?C.medidas.filter(function(m){ return m.alumno_id===alumnoId; }):C.medidas.slice();
    },
    saveMedidas: function(alumnoId, m){
      // Si ya había medidas de hoy, se completan en vez de borrarse
      m=Object.assign({},C.medidas.find(function(x){ return x.alumno_id===alumnoId&&x.fecha===m.fecha; }),m,{alumno_id:alumnoId});
      C.medidas=C.medidas.filter(function(x){ return !(x.alumno_id===alumnoId&&x.fecha===m.fecha); });
      C.medidas.push(m);
      apiWrite(function(){ return apiPost("medidas",Object.assign({alumno_id:alumnoId},m)); });
    },

    // ── NUTRICIÓN ────────────────────────────────────────────
    getNutricion: function(alumnoId, fecha){
      var d=C.nutricion[fecha]
        ?JSON.parse(JSON.stringify(C.nutricion[fecha]))
        :{opciones:{},comidos:{},agua:0,alimentos:[],extras:[],suplementos:{},reemplazos:{}};
      var a=window.ALUMNO_ID&&this.getAlumnoPorId(alumnoId), p=a&&this.getPlanPorId(a.plan_alimentacion_id);
      // Cada día sale otro plato, hasta que la persona elige o marca algo
      if(p) (p.comidas||[]).forEach(function(c,i){
        var n=(c.opciones||[]).length; if(!d.opciones) d.opciones={};
        if(!n||(d.opciones[i]!=null&&d.opciones[i]<n)) return;
        var tocado=Object.keys(d.comidos||{}).some(function(k){ return k.indexOf(i+"_")===0; });
        d.opciones[i]=tocado?0:Math.round(Date.parse(fecha+"T00:00Z")/864e5+3)%n;
      });
      return d;
    },
    saveNutricion: function(alumnoId, fecha, datos){
      datos=limpiar(datos);
      C.nutricion[fecha]=JSON.parse(JSON.stringify(datos));
      apiWrite(function(){
        return apiPost("nutricion_diaria",{
          alumno_id:alumnoId, fecha:fecha,
          opciones:datos.opciones||{}, comidos:datos.comidos||{},
          agua:datos.agua||0, alimentos:datos.alimentos||[],
          extras:datos.extras||[], suplementos:datos.suplementos||{},
          reemplazos:datos.reemplazos||{}
        });
      });
    },
    getNutricionExtras: function(alumnoId, fecha){ return (C.nutricion[fecha]&&C.nutricion[fecha].extras)||[]; },
    saveNutricionExtra: function(alumnoId, fecha, extra){
      var data=this.getNutricion(alumnoId,fecha);
      if(!data.extras) data.extras=[];
      data.extras.push(extra);
      this.saveNutricion(alumnoId,fecha,data);
      return data;
    },

    // ── MEDALLAS ─────────────────────────────────────────────
    getMedallas: function(alumnoId){ return C.medallas.slice(); },
    desbloquearMedalla: function(alumnoId, medallaId){
      if(C.medallas.indexOf(medallaId)===-1){
        C.medallas.push(medallaId);
        apiWrite(function(){ return apiPost("medallas_alumno",{alumno_id:alumnoId,medalla_id:medallaId}); });
        return true;
      }
      return false;
    },
    checkMedallas: function(alumnoId){
      var self=this, regs=this.getRegistros(alumnoId);
      function mayor(obj,campo){ return Object.keys(obj).reduce(function(m,f){ return Math.max(m,+obj[f][campo]||0); },0); }
      var d={ entrenos:regs.length, racha:this.calcularRacha(alumnoId), medidas:this.getMedidas(alumnoId).length,
        agua:mayor(C.nutricion,"agua"), pasos:mayor(C.progreso,"pasos"),
        madrugo:regs.some(function(r){ return r.hora&&r.hora<"08:00"&&r.hora>="04:00"; }) };
      return MEDALLAS_DEF.filter(function(m){ return m.si(d)&&self.desbloquearMedalla(alumnoId,m.id); }).map(function(m){ return m.id; });
    },

    // ── NOTAS ────────────────────────────────────────────────
    getNotas: function(alumnoId){ return de(C.notas,alumnoId); },
    saveNota: function(alumnoId, nota){
      nota=limpiar(nota);
      nota.alumno_id=alumnoId;
      if(!nota.id) nota.id=generarId("nota");
      C.notas.push(nota);
      apiWrite(function(){ return apiPost("notas",nota); });
    },
    marcarNotasLeidas: function(alumnoId){
      if(!de(C.notas,alumnoId).some(function(n){ return !n.leida; })) return;
      C.notas.forEach(function(n){ if(n.alumno_id===alumnoId) n.leida=true; });
      apiWrite(function(){ return apiPatch("notas",{alumno_id:alumnoId},{leida:true}); });
    },

    // ── GYM INFO ─────────────────────────────────────────────
    getGymInfo:  function(){ return C.gym_info||{activo:false}; },
    saveGymInfo: function(info){
      C.gym_info=info;
      apiWrite(function(){ return apiPost("gym_info",{id:"main",data:info,updated_at:new Date().toISOString()}); });
    },
    migrateGymIfNeeded: function(){},

    // ── FOTOS ────────────────────────────────────────────────
    getFotos: function(alumnoId){ return de(C.fotos,alumnoId); },
    saveFoto: function(alumnoId, foto){
      foto.alumno_id=alumnoId;
      C.fotos.push(foto);
      var fila=Object.assign({},foto); delete fila.url; // el enlace es temporal, no se guarda
      apiPost("fotos",fila);
    },
    deleteFoto: function(alumnoId, id){
      var foto=C.fotos.find(function(f){ return f.id===id; });
      C.fotos=C.fotos.filter(function(f){ return f.id!==id; });
      apiWrite(function(){ return apiDelete("fotos",{id:id}); });
      if(foto&&foto.storage_path) apiDeleteUpload(foto.storage_path);
    },
    uploadFoto: function(alumnoId, file, metadata){
      var self=this;
      return apiUploadFile(file,alumnoId).then(function(r){
        if(r.error) throw new Error(r.error);
        var foto=Object.assign({id:generarId("foto"),alumno_id:alumnoId,storage_path:r.path,url:r.url},metadata||{});
        self.saveFoto(alumnoId,foto);
        return foto;
      });
    },

    // ── HÁBITOS ──────────────────────────────────────────────
    getHabitos: function(alumnoId){ return C.habitos.length?C.habitos.slice():[]; },
    saveHabito: function(alumnoId, habito){
      habito=limpiar(habito);
      habito.alumno_id=alumnoId;
      var idx=C.habitos.findIndex(function(h){ return h.id===habito.id; });
      if(idx>=0) C.habitos[idx]=habito; else C.habitos.push(habito);
      apiWrite(function(){ return apiPost("habitos",habito); });
    },
    deleteHabito: function(alumnoId, id){
      C.habitos=C.habitos.filter(function(h){ return h.id!==id; });
      apiWrite(function(){ return apiDelete("habitos",{id:id}); });
    },
    getHabitoChecks: function(alumnoId){ return JSON.parse(JSON.stringify(C.habito_checks)); },
    toggleHabitoCheck: function(alumnoId, habitoId, fecha){
      if(!C.habito_checks[fecha]) C.habito_checks[fecha]={};
      C.habito_checks[fecha][habitoId]=!C.habito_checks[fecha][habitoId];
      var checks=JSON.parse(JSON.stringify(C.habito_checks[fecha]));
      apiWrite(function(){ return apiPost("habito_checks",{alumno_id:alumnoId,fecha:fecha,checks:checks}); });
      return C.habito_checks[fecha][habitoId];
    },
    getHabitosCompletadosHoy: function(alumnoId, fecha){
      var diaChecks=C.habito_checks[fecha]||{};
      return C.habitos.filter(function(h){ return diaChecks[h.id]; }).map(function(h){ return h.id; });
    },
    calcularRachaHabito: function(alumnoId, habitoId){
      var checks=C.habito_checks;
      var fechas=Object.keys(checks).filter(function(f){ return checks[f][habitoId]; }).sort().reverse();
      if(!fechas.length||fechas[0]<dFecha(1)) return 0; // ni hoy ni ayer: se rompió
      var racha=1;
      for(var i=0;i<fechas.length-1;i++){
        if((new Date(fechas[i])-new Date(fechas[i+1]))/86400000===1) racha++; else break;
      }
      return racha;
    },

    // ── SESIÓN ───────────────────────────────────────────────
    getAlumnoActual: function(){ return lsGet("alumno_actual"); },
    setAlumnoActual: function(id){ return lsSet("alumno_actual",id); },
    clearSesion:     function(){ borrarCopias(); lsDel("alumno_actual"); lsDel("auth"); },

    // ── VISIÓN IA (escaneo de comida) ─────────────────────────
    // Requiere una función serverless con la OpenAI API key.
    // Configura VISION_URL arriba cuando tengas el endpoint.
    // foto: JPEG en base64. Devuelve { nombre, calorias, ..., quedan } o falla con código "limite"
    escanearComidaIA: function(foto){ return this._ia({foto:foto}); },
    // Responde ya las preguntas pendientes de este alumno
    responderAhora: function(){ return VISION_URL ? this._ia({}) : Promise.reject(fallo("sin_config")); },
    _ia: function(cuerpo){
      return token().then(function(t){
        return fetch(VISION_URL,{method:"POST",headers:{"apikey":SUPABASE_KEY,"Authorization":"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify(cuerpo)})
          .catch(function(){ throw fallo("red","Sin conexión. Intenta de nuevo."); });
      }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(!r.ok) throw fallo(d.codigo||"ia", d.error||"No pudimos responder ahora."); return d; }); });
    },

    // ── FOOD SCANS ───────────────────────────────────────────
    getFoodScans: function(alumnoId, fecha){ return (C.food_scans[fecha||fechaHoy()]||[]).slice(); },
    saveFoodScan: function(alumnoId, scan){
      var fecha=scan.fecha||fechaHoy();
      if(!C.food_scans[fecha]) C.food_scans[fecha]=[];
      C.food_scans[fecha].push(scan);
      if(!scan.id) scan.id=generarId("scan");
      apiWrite(function(){ return apiPost("food_scans",{id:scan.id,alumno_id:alumnoId,fecha:fecha,scan_data:scan}); });
    },
    getFoodScansHistorial: function(alumnoId, dias){
      var result=[];
      for(var i=0;i<(dias||7);i++) result=result.concat(C.food_scans[dFecha(i)]||[]);
      return result;
    },

    // ── OBJETIVOS ────────────────────────────────────────────
    getObjetivos: function(alumnoId){ return C.objetivos.slice(); },
    saveObjetivos: function(alumnoId, lista){
      C.objetivos=lista.slice();
      var self=this;
      lista.forEach(function(obj){ self.saveObjetivo(alumnoId,obj); });
    },
    saveObjetivo: function(alumnoId, obj){
      var idx=C.objetivos.findIndex(function(x){ return x.id===obj.id; });
      if(idx>=0) C.objetivos[idx]=obj; else C.objetivos.push(obj);
      apiWrite(function(){ return apiPost("objetivos",{id:obj.id||generarId("obj"),alumno_id:alumnoId,data:obj}); });
    },
    deleteObjetivo: function(alumnoId, id){
      C.objetivos=C.objetivos.filter(function(o){ return o.id!==id; });
      apiWrite(function(){ return apiDelete("objetivos",{id:id}); });
    },

    // ── PROGRESO DIARIO ──────────────────────────────────────
    getProgresoDiario: function(alumnoId, fecha){
      return Object.assign({pasos:0,agua_ml:0,sueno_h:0,calorias_activas:0},C.progreso[fecha||fechaHoy()]||{});
    },
    saveProgresoDiario: function(alumnoId, fecha, datos){
      var f=fecha||fechaHoy();
      C.progreso[f]=Object.assign({},datos);
      apiWrite(function(){ return apiPost("progreso_diario",Object.assign({alumno_id:alumnoId,fecha:f},datos)); });
    },
    patchProgresoDiario: function(alumnoId, fecha, patch){
      var d=this.getProgresoDiario(alumnoId,fecha);
      Object.keys(patch).forEach(function(k){ d[k]=patch[k]; });
      this.saveProgresoDiario(alumnoId,fecha,d);
    },

    // ── FITSCORE ─────────────────────────────────────────────
    getFitScore: function(alumnoId, fecha){ return C.fitscore[fecha||fechaHoy()]||null; },
    saveFitScore: function(alumnoId, fecha, scoreObj){
      var f=fecha||fechaHoy();
      C.fitscore[f]=scoreObj;
      apiWrite(function(){ return apiPost("fitscore",{alumno_id:alumnoId,fecha:f,score_data:scoreObj}); });
    },
    getFitScoreHistorial: function(alumnoId, dias){
      var result=[];
      for(var i=(dias||7)-1;i>=0;i--){
        var f=dFecha(i), s=C.fitscore[f];
        result.push({fecha:f,score:s?s.total:null});
      }
      return result;
    },

    // ── ACTIVIDAD / RACHAS ───────────────────────────────────
    getActividadReciente: function(alumnoId, dias){
      var corte=new Date(); corte.setDate(corte.getDate()-(dias||7));
      return this.getRegistros(alumnoId).filter(function(r){ return new Date(r.fecha+"T12:00")>=corte; });
    },
    calcularRacha: function(alumnoId){
      var registros=this.getRegistros(alumnoId);
      if(!registros.length) return 0;
      var fechas=registros.map(function(r){ return r.fecha; });
      fechas=fechas.filter(function(f,i){ return fechas.indexOf(f)===i; }).sort().reverse();
      // Dos días de descanso no rompen la racha; más, sí
      if((new Date(fechaHoy())-new Date(fechas[0]))/86400000>3) return 0;
      var racha=1;
      for(var i=0;i<fechas.length-1;i++){
        if((new Date(fechas[i])-new Date(fechas[i+1]))/86400000<=3) racha++; else break;
      }
      return racha;
    },

    // ── VÍNCULOS ─────────────────────────────────────────────
    vincularAlumnos: function(alumnoId1, alumnoId2){
      var yaExiste=C.vinculos.find(function(v){ return (v.alumno1===alumnoId1&&v.alumno2===alumnoId2)||(v.alumno1===alumnoId2&&v.alumno2===alumnoId1); });
      if(yaExiste) return yaExiste;
      var v={id:"vinc_"+Date.now(),alumno1:alumnoId1,alumno2:alumnoId2,fecha:fechaHoy(),confirmado_por:[alumnoId1]};
      C.vinculos.push(v);
      apiWrite(function(){ return apiPost("vinculos",v); });
      return v;
    },
    confirmarVinculo: function(vinculoId, alumnoId){
      var v=C.vinculos.find(function(x){ return x.id===vinculoId; });
      if(v&&v.confirmado_por.indexOf(alumnoId)===-1){
        v.confirmado_por.push(alumnoId);
        apiWrite(function(){ return apiPatch("vinculos",{id:vinculoId},{confirmado_por:v.confirmado_por}); });
      }
      return v;
    },
    rechazarVinculo: function(vinculoId){
      C.vinculos=C.vinculos.filter(function(v){ return v.id!==vinculoId; });
      apiWrite(function(){ return apiDelete("vinculos",{id:vinculoId}); });
    },
    getVinculoDe: function(alumnoId){ return C.vinculos.find(function(v){ return v.alumno1===alumnoId||v.alumno2===alumnoId; })||null; },
    vinculoEstaActivo: function(vinculo){ return vinculo&&vinculo.confirmado_por.length===2; },

    // ── PLANTILLAS INICIALES (solo si el coach no tiene rutinas) ──
    seedPlantillas: function(){
      var self=this;
      var rutina={
        id:"r_plantilla1",nombre:"Plantilla: Push Pull Legs + Torso",
        descripcion:"Push Pull Legs + Torso Pierna — Mesociclo 2",
        objetivo:"ganancia_muscular",nivel:"principiante",duracion_semanas:4,
        mesociclo:"Mesociclo 2 – Push Pull Legs + Torso – Principiante – 4 semanas",
        dias:[
          {numero:1,nombre:"PUSH",dia_semana:"Lunes",tipo:"fuerza",ejercicios:[
            {id:"ej2_1",nombre:"Peck Deck",grupo:"Pecho",series:3,repeticiones:"8-10/RIR 1",descanso_seg:90,nota_tecnica:"Rango completo, contracción en el pico",sets:[{reps:9,peso:20},{reps:9,peso:20},{reps:8,peso:20}]},
            {id:"ej2_2",nombre:"Press horizontal en máquina",grupo:"Pecho",series:3,repeticiones:"10/RIR 1",descanso_seg:90,nota_tecnica:"Codos a 45°, controla el descenso",sets:[{reps:10,peso:30},{reps:10,peso:30},{reps:10,peso:30}]},
            {id:"ej2_3",nombre:"Press militar con mancuerna sentado",grupo:"Hombros",series:3,repeticiones:"10/RIR 2",descanso_seg:90,nota_tecnica:"Espalda apoyada, sin arquear lumbar",sets:[{reps:10,peso:12},{reps:10,peso:12},{reps:10,peso:12}]},
            {id:"ej2_4",nombre:"Elevaciones laterales con mancuerna de pie",grupo:"Hombros",series:3,repeticiones:"15/RIR 2",descanso_seg:60,nota_tecnica:"Codos ligeramente flexionados, sin impulso",video_url:"https://www.youtube.com/watch?v=3VcKaXpzqRo",foto:"https://img.youtube.com/vi/3VcKaXpzqRo/mqdefault.jpg",superserie:"A",superserie_rondas:3,sets:[{reps:15,peso:8},{reps:15,peso:8},{reps:15,peso:8}]},
            {id:"ej2_5",nombre:"Extensión de tríceps en polea con barra recta",grupo:"Tríceps",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"Codos fijos pegados al torso",video_url:"https://www.youtube.com/watch?v=2-LAMcpzODU",foto:"https://img.youtube.com/vi/2-LAMcpzODU/mqdefault.jpg",superserie:"A",superserie_rondas:3,sets:[{reps:12,peso:15},{reps:12,peso:15},{reps:12,peso:15}]},
            {id:"ej2_6",nombre:"Fondos en máquina agarre neutro",grupo:"Tríceps",series:2,repeticiones:"12/RIR 2",descanso_seg:90,nota_tecnica:"Torso ligeramente inclinado adelante",sets:[{reps:12,peso:0},{reps:12,peso:0}]}
          ]},
          {numero:2,nombre:"PULL",dia_semana:"Martes",tipo:"fuerza",ejercicios:[
            {id:"ej2_7",nombre:"Jalón neutro en polea",grupo:"Espalda",series:3,repeticiones:"10-12/RIR 1",descanso_seg:90,nota_tecnica:"Estira los brazos al máximo arriba",sets:[{reps:11,peso:40},{reps:11,peso:40},{reps:10,peso:40}]},
            {id:"ej2_8",nombre:"Remo prono con barra",grupo:"Espalda",series:3,repeticiones:"10/RIR 1",descanso_seg:90,nota_tecnica:"Espalda recta, lleva la barra al abdomen",sets:[{reps:10,peso:35},{reps:10,peso:35},{reps:10,peso:35}]},
            {id:"ej2_9",nombre:"Face Pull",grupo:"Espalda",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"Tira hacia la cara, codos altos",sets:[{reps:12,peso:15},{reps:12,peso:15},{reps:12,peso:15}]},
            {id:"ej2_10",nombre:"Curl de bíceps con barra Z de pie",grupo:"Bíceps",series:3,repeticiones:"10/RIR 2",descanso_seg:60,nota_tecnica:"Sin balanceo, codos fijos",superserie:"B",superserie_rondas:3,sets:[{reps:10,peso:15},{reps:10,peso:15},{reps:10,peso:15}]},
            {id:"ej2_11",nombre:"Curl martillo con mancuerna bilateral de pie",grupo:"Bíceps",series:3,repeticiones:"10/RIR 2",descanso_seg:60,nota_tecnica:"Agarre neutro, sube ambos brazos a la vez",superserie:"B",superserie_rondas:3,sets:[{reps:10,peso:10},{reps:10,peso:10},{reps:10,peso:10}]},
            {id:"ej2_12",nombre:"Encogimiento de hombros en polea",grupo:"Trapecio",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"Sube los hombros sin rotar",sets:[{reps:12,peso:30},{reps:12,peso:30},{reps:12,peso:30}]}
          ]},
          {numero:3,nombre:"LEG 1",dia_semana:"Miércoles",tipo:"fuerza",ejercicios:[
            {id:"ej2_13",nombre:"Zancadas estáticas",grupo:"Cuádriceps",series:3,repeticiones:"8/RIR 1",descanso_seg:120,nota_tecnica:"Rodilla de atrás casi toca el suelo",sets:[{reps:8,peso:14},{reps:8,peso:14},{reps:8,peso:14}]},
            {id:"ej2_14",nombre:"Prensa inclinada",grupo:"Cuádriceps",series:3,repeticiones:"10/RIR 1",descanso_seg:120,nota_tecnica:"Pies a la anchura de hombros",sets:[{reps:10,peso:90},{reps:10,peso:90},{reps:10,peso:90}]},
            {id:"ej2_15",nombre:"Patada de glúteos en polea",grupo:"Glúteos",series:3,repeticiones:"10/RIR 1",descanso_seg:90,nota_tecnica:"Contracción en el pico, sin balanceo",sets:[{reps:10,peso:15},{reps:10,peso:15},{reps:10,peso:15}]},
            {id:"ej2_16",nombre:"Extensiones de cuádriceps",grupo:"Cuádriceps",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"No bloquear la rodilla al extender",superserie:"C",superserie_rondas:3,sets:[{reps:12,peso:35},{reps:12,peso:35},{reps:12,peso:35}]},
            {id:"ej2_17",nombre:"Curl femoral acostado en máquina",grupo:"Isquiotibiales",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"Contrae al final del recorrido",superserie:"C",superserie_rondas:3,sets:[{reps:12,peso:30},{reps:12,peso:30},{reps:12,peso:30}]},
            {id:"ej2_18",nombre:"Gemelos en prensa",grupo:"Pantorrillas",series:3,repeticiones:"15/RIR 1",descanso_seg:60,nota_tecnica:"Rango completo, pausa arriba",sets:[{reps:15,peso:60},{reps:15,peso:60},{reps:15,peso:60}]}
          ]},
          {numero:4,nombre:"TORSO",dia_semana:"Jueves",tipo:"fuerza",ejercicios:[
            {id:"ej2_19",nombre:"Aperturas en máquina",grupo:"Pecho",series:3,repeticiones:"10/RIR 1",descanso_seg:90,nota_tecnica:"Codos ligeramente flexionados",sets:[{reps:10,peso:18},{reps:10,peso:18},{reps:10,peso:18}]},
            {id:"ej2_20",nombre:"Remo bajo neutro",grupo:"Espalda",series:3,repeticiones:"12/RIR 1",descanso_seg:90,nota_tecnica:"Espalda recta, aprieta los omóplatos",sets:[{reps:12,peso:30},{reps:12,peso:30},{reps:12,peso:30}]},
            {id:"ej2_21",nombre:"Press militar con barra (Military Press)",grupo:"Hombros",series:3,repeticiones:"8/RIR 2",descanso_seg:120,nota_tecnica:"Sin arquear la espalda baja",sets:[{reps:8,peso:25},{reps:8,peso:25},{reps:8,peso:25}]},
            {id:"ej2_22",nombre:"Elevaciones laterales con mancuerna de pie",grupo:"Hombros",series:3,repeticiones:"12/RIR 2",descanso_seg:60,nota_tecnica:"Codos ligeramente flexionados, sin impulso",video_url:"https://www.youtube.com/watch?v=3VcKaXpzqRo",foto:"https://img.youtube.com/vi/3VcKaXpzqRo/mqdefault.jpg",superserie:"D",superserie_rondas:3,sets:[{reps:12,peso:8},{reps:12,peso:8},{reps:12,peso:8}]},
            {id:"ej2_23",nombre:"Jalón supino en polea",grupo:"Espalda",series:3,repeticiones:"10/RIR 1",descanso_seg:60,nota_tecnica:"Agarre supino, lleva la barra al pecho",superserie:"D",superserie_rondas:3,sets:[{reps:10,peso:35},{reps:10,peso:35},{reps:10,peso:35}]},
            {id:"ej2_24",nombre:"Fondos en máquina agarre neutro",grupo:"Tríceps",series:2,repeticiones:"10/RIR 2",descanso_seg:90,nota_tecnica:"Torso ligeramente inclinado adelante",sets:[{reps:10,peso:0},{reps:10,peso:0}]}
          ]},
          {numero:5,nombre:"Descanso activo",dia_semana:"Viernes",tipo:"descanso",ejercicios:[]}
        ]
      };

      var plan={
        id:"p_plantilla1",nombre:"Plantilla: 1760 kcal",
        objetivo:"perdida_grasa",calorias_objetivo:1760,
        macros:{proteina:141,carbohidratos:175,grasas:60},
        descripcion:"Plan de ejemplo para disminuir grasa corporal manteniendo la masa muscular. 3 comidas principales con 5 opciones cada una.",
        suplementos:[
          {id:"sup_creatina",nombre:"Creatina",instruccion:"En agua o té, sin azúcar",icono:"💊"},
          {id:"sup_magnesio",nombre:"Magnesio (Citrato)",instruccion:"Lo que indique el envase",icono:"🌙"}
        ],
        comidas:[
          {nombre:"Desayuno",hora:"07:00",descripcion:"Elige una opción. Cada una aporta entre 500-600 kcal.",opciones:[
            {nombre:"Opción 1",calorias_total:602,alimentos:[{nombre:"Humita",cantidad:"140g",calorias:215,proteina:6.3,carbos:21.4,grasas:12.6},{nombre:"Queso fresco bajo en grasa",cantidad:"15g",calorias:30,proteina:3.5,carbos:0,grasas:2},{nombre:"Huevo de gallina fresco",cantidad:"50g",calorias:74,proteina:6.3,carbos:0.4,grasas:5},{nombre:"Jamón de pechuga de pavo",cantidad:"70g",calorias:140,proteina:14,carbos:3.5,grasas:0},{nombre:"Piña",cantidad:"150g",calorias:72,proteina:0.8,carbos:18.9,grasas:0.2},{nombre:"Granola crocante",cantidad:"15g",calorias:72,proteina:1.2,carbos:10.5,grasas:2.7}]},
            {nombre:"Opción 2",calorias_total:533,alimentos:[{nombre:"Plátano Maduro",cantidad:"140g",calorias:171,proteina:1.8,carbos:44.7,grasas:0.6},{nombre:"Huevo",cantidad:"150g",calorias:222,proteina:18.9,carbos:1.2,grasas:14.8},{nombre:"Queso fresco bajo en grasa",cantidad:"55g",calorias:110,proteina:12.8,carbos:0,grasas:7.3},{nombre:"Uvas Verdes",cantidad:"50g",calorias:30,proteina:0.4,carbos:9,grasas:0.1}]},
            {nombre:"Opción 3",calorias_total:563,alimentos:[{nombre:"Leche de Almendras",cantidad:"250g",calorias:41,proteina:1.5,carbos:1.5,grasas:3.8},{nombre:"Moras Congeladas",cantidad:"90g",calorias:58,proteina:1.1,carbos:14.1,grasas:0.4},{nombre:"Nueces",cantidad:"15g",calorias:98,proteina:2.3,carbos:2,grasas:9.8},{nombre:"Pan Integral",cantidad:"60g",calorias:136,proteina:5.5,carbos:27.3,grasas:1.4},{nombre:"Queso fresco bajo en grasa",cantidad:"50g",calorias:100,proteina:11.7,carbos:0,grasas:6.7},{nombre:"Jamón de pavo ahumado",cantidad:"50g",calorias:100,proteina:10,carbos:2.5,grasas:0},{nombre:"Uvas Verdes",cantidad:"50g",calorias:30,proteina:0.4,carbos:9,grasas:0.1}]},
            {nombre:"Opción 4",calorias_total:537,alimentos:[{nombre:"Plátano Verde",cantidad:"190g",calorias:162,proteina:1.9,carbos:41.4,grasas:0.6},{nombre:"Huevo de gallina fresco",cantidad:"150g",calorias:221,proteina:18.9,carbos:1.2,grasas:14.9},{nombre:"Queso fresco bajo en grasa",cantidad:"50g",calorias:100,proteina:11.7,carbos:0,grasas:6.7},{nombre:"Tomate",cantidad:"70g",calorias:13,proteina:0.6,carbos:2.7,grasas:0.1},{nombre:"Cebolla",cantidad:"20g",calorias:8,proteina:0.2,carbos:2,grasas:0.2},{nombre:"Arándanos",cantidad:"60g",calorias:34,proteina:0.4,carbos:8.7,grasas:0.2}]},
            {nombre:"Opción 5",calorias_total:528,alimentos:[{nombre:"Yogurt griego",cantidad:"210g",calorias:168,proteina:25.2,carbos:18.9,grasas:0},{nombre:"Fresas",cantidad:"50g",calorias:16,proteina:0.3,carbos:3.9,grasas:0.1},{nombre:"Piña",cantidad:"80g",calorias:38,proteina:0.4,carbos:10.1,grasas:0.1},{nombre:"Almendras",cantidad:"15g",calorias:87,proteina:3.3,carbos:3,grasas:7.6},{nombre:"Nueces",cantidad:"15g",calorias:98,proteina:2.3,carbos:2,grasas:9.8},{nombre:"Granola crocante",cantidad:"50g",calorias:120,proteina:2,carbos:17.5,grasas:4.5}]}
          ]},
          {nombre:"Comida",hora:"13:00",descripcion:"Comida principal. Elige una opción.",opciones:[
            {nombre:"Opción 1",calorias_total:726,alimentos:[{nombre:"Mote",cantidad:"140g",calorias:158,proteina:4.2,carbos:34.4,grasas:0.8},{nombre:"Huevo de gallina fresco",cantidad:"100g",calorias:147,proteina:12.6,carbos:0.8,grasas:9.9},{nombre:"Pechuga de Pollo",cantidad:"210g",calorias:229,proteina:48.3,carbos:0,grasas:2.5},{nombre:"Pimiento Rojo",cantidad:"80g",calorias:21,proteina:0.8,carbos:4.8,grasas:0.2},{nombre:"Aguacate",cantidad:"40g",calorias:64,proteina:0.8,carbos:3.4,grasas:5.9},{nombre:"Guineo",cantidad:"120g",calorias:107,proteina:1.3,carbos:27.4,grasas:0.4}]},
            {nombre:"Opción 2",calorias_total:730,alimentos:[{nombre:"Arroz Blanco Cocido",cantidad:"130g",calorias:168,proteina:3.3,carbos:36.7,grasas:0.3},{nombre:"Lentejas Cocidas",cantidad:"30g",calorias:27,proteina:2.5,carbos:3.2,grasas:0.1},{nombre:"Pechuga de Pollo",cantidad:"260g",calorias:283,proteina:59.8,carbos:0,grasas:3.1},{nombre:"Aguacate",cantidad:"70g",calorias:112,proteina:1.4,carbos:6,grasas:10.3},{nombre:"Tomate",cantidad:"80g",calorias:14,proteina:0.7,carbos:3.1,grasas:0.2},{nombre:"Aceite de oliva",cantidad:"5g",calorias:44,proteina:0,carbos:0,grasas:5},{nombre:"Pera",cantidad:"140g",calorias:81,proteina:0.5,carbos:21.6,grasas:0.2}]},
            {nombre:"Opción 3",calorias_total:721,alimentos:[{nombre:"Papa Cocida",cantidad:"170g",calorias:136,proteina:3.7,carbos:30.9,grasas:0.2},{nombre:"Lomo de Res magro",cantidad:"270g",calorias:343,proteina:60.2,carbos:0,grasas:9.4},{nombre:"Lechuga",cantidad:"20g",calorias:3,proteina:0.2,carbos:0.6,grasas:0},{nombre:"Aguacate",cantidad:"65g",calorias:104,proteina:1.3,carbos:5.5,grasas:9.5},{nombre:"Zanahoria cruda",cantidad:"70g",calorias:29,proteina:0.7,carbos:6.7,grasas:0.2},{nombre:"Guineo",cantidad:"120g",calorias:107,proteina:1.3,carbos:27.4,grasas:0.4}]},
            {nombre:"Opción 4",calorias_total:733,alimentos:[{nombre:"Pasta Integral Cocida",cantidad:"160g",calorias:198,proteina:8.5,carbos:42.4,grasas:0.8},{nombre:"Carne Molida de Res",cantidad:"220g",calorias:376,proteina:57.9,carbos:0,grasas:14.3},{nombre:"Zanahoria cruda",cantidad:"60g",calorias:25,proteina:0.6,carbos:5.8,grasas:0.1},{nombre:"Pimiento Rojo",cantidad:"60g",calorias:16,proteina:0.6,carbos:3.6,grasas:0.2},{nombre:"Aguacate",cantidad:"30g",calorias:48,proteina:0.6,carbos:2.6,grasas:4.4},{nombre:"Manzana",cantidad:"140g",calorias:70,proteina:0.4,carbos:16.8,grasas:0}]},
            {nombre:"Opción 5",calorias_total:714,alimentos:[{nombre:"Yuca Cocida",cantidad:"110g",calorias:190,proteina:1.4,carbos:41.3,grasas:2.2},{nombre:"Corvina",cantidad:"200g",calorias:296,proteina:44.4,carbos:1,grasas:11.6},{nombre:"Lechuga",cantidad:"20g",calorias:3,proteina:0.2,carbos:0.6,grasas:0},{nombre:"Tomate",cantidad:"50g",calorias:9,proteina:0.4,carbos:2,grasas:0.1},{nombre:"Yogurt griego",cantidad:"160g",calorias:128,proteina:19.2,carbos:14.4,grasas:0},{nombre:"Nueces",cantidad:"8g",calorias:52,proteina:1.2,carbos:1.1,grasas:5.2},{nombre:"Uvas Verdes",cantidad:"60g",calorias:36,proteina:0.5,carbos:10.8,grasas:0.1}]}
          ]},
          {nombre:"Cena",hora:"19:30",descripcion:"Cena ligera rica en proteína.",opciones:[
            {nombre:"Opción 1",calorias_total:483,alimentos:[{nombre:"Isofit Protein",cantidad:"33g",calorias:124,proteina:25.8,carbos:3.1,grasas:2.1},{nombre:"Leche semidescremada",cantidad:"250g",calorias:120,proteina:8,carbos:11,grasas:5},{nombre:"Nueces",cantidad:"10g",calorias:65,proteina:1.5,carbos:1.4,grasas:6.5},{nombre:"Moras Congeladas",cantidad:"100g",calorias:64,proteina:1.2,carbos:15.7,grasas:0.4},{nombre:"Galletas integrales",cantidad:"24g",calorias:110,proteina:2,carbos:17,grasas:4}]},
            {nombre:"Opción 2",calorias_total:479,alimentos:[{nombre:"Yogurt griego",cantidad:"60g",calorias:48,proteina:7.2,carbos:5.4,grasas:0},{nombre:"Isofit Protein",cantidad:"33g",calorias:124,proteina:25.8,carbos:3.1,grasas:2.1},{nombre:"Nueces",cantidad:"18g",calorias:118,proteina:2.7,carbos:2.5,grasas:11.7},{nombre:"Guineo",cantidad:"90g",calorias:80,proteina:1,carbos:20.5,grasas:0.3},{nombre:"Galletas integrales",cantidad:"24g",calorias:110,proteina:2,carbos:17,grasas:4}]},
            {nombre:"Opción 3",calorias_total:505,alimentos:[{nombre:"Leche de Almendras",cantidad:"250g",calorias:41,proteina:1.5,carbos:1.5,grasas:3.8},{nombre:"Isofit Protein",cantidad:"33g",calorias:124,proteina:25.8,carbos:3.1,grasas:2.1},{nombre:"Nueces",cantidad:"15g",calorias:98,proteina:2.3,carbos:2,grasas:9.8},{nombre:"Guineo",cantidad:"110g",calorias:98,proteina:1.2,carbos:25.1,grasas:0},{nombre:"Pan Integral",cantidad:"30g",calorias:68,proteina:2.7,carbos:13.7,grasas:0.7},{nombre:"Jamón de pavo ahumado",cantidad:"25g",calorias:50,proteina:5,carbos:1.3,grasas:0}]},
            {nombre:"Opción 4",calorias_total:466,alimentos:[{nombre:"Yogurt griego",cantidad:"260g",calorias:208,proteina:31.2,carbos:23.4,grasas:0},{nombre:"Almendras",cantidad:"15g",calorias:87,proteina:3.3,carbos:3,grasas:7.6},{nombre:"Nueces",cantidad:"15g",calorias:98,proteina:2.3,carbos:2,grasas:9.8},{nombre:"Piña",cantidad:"150g",calorias:72,proteina:0.8,carbos:18.9,grasas:0.2}]},
            {nombre:"Opción 5",calorias_total:490,alimentos:[{nombre:"Leche semidescremada",cantidad:"250g",calorias:120,proteina:8,carbos:11,grasas:5},{nombre:"Cocoa",cantidad:"15g",calorias:33,proteina:2.9,carbos:8.1,grasas:2},{nombre:"Pan Integral",cantidad:"60g",calorias:136,proteina:5.5,carbos:27.3,grasas:1.4},{nombre:"Queso fresco bajo en grasa",cantidad:"70g",calorias:140,proteina:16.3,carbos:0,grasas:9.3},{nombre:"Jamón de pavo ahumado",cantidad:"30g",calorias:60,proteina:6,carbos:1.5,grasas:0}]}
          ]}
        ]
      };

      if(!self.getRutinas().length) self.saveRutina(rutina);
      if(!self.getPlanes().length)  self.savePlan(plan);
    }
  };
})();
