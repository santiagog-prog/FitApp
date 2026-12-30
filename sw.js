// FitApp Service Worker — v20260703c
// Strategy: pre-cache app shell on install, stale-while-revalidate for assets,
// network-first for navigation. Works offline indefinitely.

var CACHE = "fitapp-shell-v20261230f";

// App shell — files that must be available offline
var SHELL = [
  "./",
  "./index.html",
  "./alumno/index.html",
  "./coach/index.html",
  "./manifest.json",
  "./styles/global.css",
  "./styles/alumno.css",
  "./styles/coach.css",
  "./intake.html",
  "./js/diagnostico.js",
  "./js/grafica.js",
  "./js/demos.js",
  "./js/tecnica.js",
  "./js/ios.js",
  "./js/comida.js",
  "./js/gustos.js",
  "./js/metas.js",
  "./js/escaner.js",
  "./js/lector/lector.js",
  "./js/lector/zxing_reader.wasm",
  "./js/gimnasios.js",
  "./js/sueno.js",
  "./js/cuerpo.js",
  "./js/premios.js",
  "./js/compu.js",
  "./assets/fotos/ejercicio.webp",
  "./assets/fotos/comida.webp",
  "./assets/fotos/caminar.webp",
  "./assets/fotos/descanso.webp",
  "./assets/fotos/habitos.webp",
  "./assets/fotos/gym.webp",
  "./js/asesor.js",
  "./styles/ios.css",
  "./js/config.js",
  "./js/db.js",
  "./js/shared.js",
  "./js/fitscore.js",
  "./js/ejercicios-default.js",
  "./js/alumno.js",
  "./js/coach.js",
  "./js/pages/inicio.js",
  "./js/pages/nutricion.js",
  "./js/pages/agenda.js",
  "./js/pages/evolucion.js",
  "./js/pages/perfil.js",
  "./js/pages/gym.js",
  "./js/pages/videos.js",
  "./js/pages/fotos.js",
  "./js/pages/habitos.js",
  "./js/pages/mas.js",
  "./js/pages/cardio.js",
  "./js/ejercicio-animaciones.js",
  "./js/pages/editar.js",
  "./js/generador.js",
  "./js/avisos.js",
  "./js/ayuda.js",
  "./js/cronometro.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png"
];

// ── Install: pre-cache everything ────────────────────────
self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE).then(function(cache){
      // addAll is all-or-nothing; individual failures logged but don't abort
      return Promise.allSettled(SHELL.map(function(url){
        return cache.add(new Request(url, { cache:"reload" })).catch(function(err){
          console.warn("[SW] Failed to cache:", url, err);
        });
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

// ── Activate: delete old caches ───────────────────────────
self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(
        keys.filter(function(k){ return k !== CACHE && k !== "fitapp-videos-1"; }).map(function(k){ return caches.delete(k); })
      );
    }).then(function(){ return self.clients.claim(); })
  );
});

// ── Fetch: stale-while-revalidate for same-origin assets ─
self.addEventListener("fetch", function(event){
  var req = event.request;

  // Only handle GET requests
  if(req.method !== "GET") return;

  var url = req.url;

  // Let cross-origin requests (Railway API, Unsplash, Google Fonts, YouTube) go straight to network
  if(url.indexOf(self.location.origin) === -1) return;

  // Demostraciones: se guardan al verlas. iPhone pide el video por partes, así que se le responde por partes
  if(/\.mp4$/.test(url.split("?")[0])){
    event.respondWith(caches.open("fitapp-videos-1").then(function(c){
      return c.match(url).then(function(g){
        return g || fetch(url).then(function(r){ if(r.status === 200) c.put(url, r.clone()); return r; });
      });
    }).then(function(r){
      var m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") || "");
      if(!m || r.status !== 200) return r;
      return r.arrayBuffer().then(function(b){
        var a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
        if(a > z) return new Response("", { status:416, headers:{ "Content-Range":"bytes */" + b.byteLength } });
        return new Response(b.slice(a, z + 1), { status:206, headers:{ "Content-Type":"video/mp4", "Accept-Ranges":"bytes", "Content-Length":String(z - a + 1), "Content-Range":"bytes " + a + "-" + z + "/" + b.byteLength } });
      });
    }));
    return;
  }

  // Navigation requests (loading HTML pages): network first, fallback to cached shell
  if(req.mode === "navigate"){
    event.respondWith(
      fetch(req).catch(function(){
        // Sin internet: la misma página que pidió; si no está guardada, la portada
        return caches.match(req, { ignoreSearch:true })
          .then(function(r){ return r || caches.match(new URL("index.html", url).href); })
          .then(function(r){ return r || caches.match("./index.html"); })
          .then(function(r){ return r || Response.error(); });
      })
    );
    return;
  }

  // All other same-origin GET requests: stale-while-revalidate
  // Serve from cache instantly, update cache in background
  event.respondWith(
    caches.open(CACHE).then(function(cache){
      return cache.match(req).then(function(cached){
        // Fetch fresh copy in background regardless
        var networkFetch = fetch(req).then(function(response){
          if(response && response.ok){
            cache.put(req, response.clone());
          }
          return response;
        }).catch(function(){
          // Lo precargado se guarda sin "?v="; solo se usa así cuando no hay red
          return cache.match(req, { ignoreSearch:true }).then(function(r){ return r || Response.error(); });
        });

        // Return cached immediately if available, otherwise wait for network
        return cached || networkFetch;
      });
    })
  );
});

// ── Push notifications ────────────────────────────────────
self.addEventListener("push", function(event){
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch(e){}
  event.waitUntil(
    self.registration.showNotification(data.title || "FitApp", {
      body: data.body || "",
      icon: self.location.pathname.replace("sw.js","") + "assets/icons/icon-192.png",
      badge: self.location.pathname.replace("sw.js","") + "assets/icons/icon-192.png",
      tag: data.tag || "fitapp",
      data: data
    })
  );
});

self.addEventListener("notificationclick", function(event){
  event.notification.close();
  var base = self.location.pathname.replace("sw.js","");
  event.waitUntil(
    clients.matchAll({ type:"window", includeUncontrolled:true }).then(function(cs){
      for(var i = 0; i < cs.length; i++){
        if(cs[i].url.indexOf(base) > -1 && "focus" in cs[i]) return cs[i].focus();
      }
      return clients.openWindow(base + "alumno/index.html");
    })
  );
});
