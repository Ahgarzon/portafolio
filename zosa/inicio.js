// Inicio: la última línea del título va cambiando de final. Sin esto, o con ahorro de datos, se queda la primera.
// Se mueve también con «reducir movimiento», como la imagen de la portada.
(function () {
  'use strict';
  var linea = document.querySelector('.final');
  if (!linea) return;
  var finales = JSON.parse(linea.dataset.finales), ahorro = (navigator.connection || {}).saveData;
  var QUIETA = 3000, FUNDIDO = 250; // el fundido de salida y el de entrada; el mismo tiempo que en inicio.css
  var cual = 0, visible = true, reloj;

  // La frase del HTML sigue en su sitio, transparente: guarda el hueco y es la única que se lee en voz alta.
  // La que se ve va encima y la escribe el CSS con estos datos, así que no cuenta como texto de la página.
  var viva = document.createElement('span'), frase = document.createElement('i');
  viva.className = 'viva';
  viva.setAttribute('aria-hidden', 'true');
  viva.dataset.quieta = linea.dataset.quieta;
  viva.appendChild(frase);
  function poner(n) { cual = n; frase.dataset.a = finales[n][0]; frase.dataset.b = finales[n][1]; }
  function cambiar() {
    viva.classList.add('se-va');
    reloj = setTimeout(function () {
      poner((cual + 1) % finales.length);
      viva.classList.remove('se-va');
      reloj = setTimeout(cambiar, FUNDIDO + QUIETA);
    }, FUNDIDO);
  }
  // Se para con la pestaña oculta o el título fuera de la vista, y sigue con la frase que estaba.
  function seguir() {
    clearTimeout(reloj);
    viva.classList.remove('se-va');
    if (!ahorro && !document.hidden && visible) reloj = setTimeout(cambiar, QUIETA);
  }
  poner(0);
  linea.appendChild(viva);
  linea.classList.add('con-viva');
  document.addEventListener('visibilitychange', seguir);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (v) { visible = v[v.length - 1].isIntersecting; seguir(); }).observe(linea);
  else seguir();
})();
