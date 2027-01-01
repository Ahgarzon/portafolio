// Nosotros: los tres pasos de «Lo que ve tu cliente / Lo que pasa por dentro» se mueven solo mientras se ven.
// El movimiento está en nosotros.css. Sin esto, con ahorro de datos, fuera de la vista o con la pestaña oculta, se ve completo y quieto.
(function () {
  'use strict';
  var dos = document.querySelector('.nos-dos');
  if (!dos || !('IntersectionObserver' in window) || (navigator.connection && navigator.connection.saveData)) return;
  var visto = false;
  var poner = function () { dos.classList.toggle('nos-viva', visto && !document.hidden); };
  // Se miran los avisos: así empieza cuando asoma el primero, sin que se note que se apagan.
  new IntersectionObserver(function (v) { visto = v[v.length - 1].isIntersecting; poner(); }).observe(dos.querySelector('.nos-tel'));
  document.addEventListener('visibilitychange', poner);
})();
