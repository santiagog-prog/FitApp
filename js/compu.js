// compu.js — en computadora la app va en un marco de celular, con el código para abrirla en el teléfono.
(function(){
  "use strict";
  if(!matchMedia("(min-width:700px) and (hover:hover)").matches) return;
  var r = document.documentElement, a = document.createElement("aside"); r.classList.add("compu");
  a.className = "cp"; a.innerHTML = "<b class='cp-m'>FitApp</b><h1>Mejor en tu celular</h1><p>Apunta la cámara a este código. Ahí cuenta tus pasos y escanea tu comida.</p><img alt='Código para abrir FitApp en el celular' width='168' height='168' src='../assets/qr.svg'><small>Entra con tu mismo código y verás todo igual.</small>";
  r.appendChild(a);
})();
