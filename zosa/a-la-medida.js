// A la medida: las frases de la primera pantalla. Sin esto se leen las seis con su respuesta y su enlace.
(function () {
  'use strict';
  var raiz = document.documentElement, lista = document.querySelector('.m-opciones'), aviso = document.getElementById('m-aviso');
  if (!lista) return;
  var CADA = 5000, va = 0, reloj, tocada = false, raton = false, foco = false, dedo = false, vista = !('IntersectionObserver' in window);
  var red = navigator.connection, ahorro = !!(red && red.saveData), quieto = matchMedia('(prefers-reduced-motion: reduce)');

  var piezas = Array.prototype.map.call(lista.querySelectorAll('.m-opcion'), function (opcion) {
    var rotulo = opcion.querySelector('.m-frase span'), resp = opcion.querySelector('.m-resp'), boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = rotulo.textContent;
    boton.setAttribute('aria-controls', resp.id);
    rotulo.replaceWith(boton);
    return { opcion: opcion, resp: resp, boton: boton };
  });
  // Con el teclado se pasa por las seis frases y después por la respuesta.
  piezas.forEach(function (p) { lista.appendChild(p.resp); });

  function elegir(n) {
    va = n;
    piezas.forEach(function (p, i) {
      p.boton.setAttribute('aria-pressed', i === n);
      p.opcion.classList.toggle('va', i === n);
      p.resp.classList.toggle('va', i === n);
    });
  }

  // Pasa sola cada 5 segundos hasta que alguien toca una frase. La cuenta empieza de nuevo cada vez que algo la frena:
  // el ratón, el foco o el dedo encima, la página que baja, la pestaña oculta o el panel fuera de la vista.
  function contar() {
    clearTimeout(reloj);
    if (tocada || ahorro || raton || foco || dedo || !vista || document.hidden) return;
    reloj = setTimeout(function () { elegir((va + 1) % piezas.length); contar(); }, CADA);
  }
  lista.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { raton = true; contar(); } });
  lista.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') { raton = false; contar(); } });
  lista.addEventListener('focusin', function () { foco = true; contar(); });
  lista.addEventListener('focusout', function (e) { foco = lista.contains(e.relatedTarget); contar(); });
  ['touchstart', 'touchend', 'touchcancel'].forEach(function (que) {
    lista.addEventListener(que, function (e) { dedo = e.touches.length > 0; contar(); }, { passive: true });
  });
  document.addEventListener('visibilitychange', contar);
  window.addEventListener('scroll', contar, { passive: true });

  if (!vista) {
    new IntersectionObserver(function (v) { vista = v[v.length - 1].isIntersecting; contar(); }, { threshold: .3 }).observe(piezas[0].resp);
    // El WhatsApp fijo espera a que el botón salga de la vista, como en el Inicio. Los seis están en el mismo sitio.
    new IntersectionObserver(function (v) {
      raiz.classList.toggle('wa-espera', v[v.length - 1].isIntersecting);
    }, { rootMargin: '-64px 0px 0px' }).observe(piezas[0].resp.querySelector('.m-wa'));
  }

  // En el celular el panel va debajo de las frases: al tocar una, la página baja lo justo para verlo entero.
  function acercar() {
    var p = piezas[va].resp.getBoundingClientRect(), techo = document.querySelector('.cabecera').offsetHeight + 8;
    var baja = Math.min(p.bottom + 12 - innerHeight, p.top - techo);
    if (baja > 0 || p.top < techo) window.scrollBy({ top: baja > 0 ? baja : p.top - techo, behavior: quieto.matches ? 'instant' : 'smooth' });
  }
  piezas.forEach(function (p, i) {
    p.boton.addEventListener('click', function () {
      tocada = true;
      contar();
      elegir(i);
      aviso.textContent = p.resp.querySelector('.m-construimos').textContent;
      acercar();
    });
  });
  elegir(0);
  contar();
})();

// La llamada: mientras suena, el plano está apagado, la onda se mueve y se ve la frase que va. Al acabar se enciende la mesa cuatro.
(function () {
  'use strict';
  var audio = document.getElementById('audio'), parte = document.querySelector('.m-llamada');
  if (!audio || !parte) return;
  var frases = parte.querySelectorAll('.voz [data-t]'), quieto = matchMedia('(prefers-reduced-motion: reduce)'), vaiven = [];
  var decir = function (n) { Array.prototype.forEach.call(frases, function (p, i) { p.classList.toggle('m-dicha', i === n); }); };
  // La misma cuenta que site.js. En pausa se queda la última que se oyó.
  var seguir = function () {
    var n = 0;
    if (audio.paused) return;
    Array.prototype.forEach.call(frases, function (p, i) { if (audio.currentTime >= Number(p.dataset.t)) n = i; });
    decir(n);
  };
  // Las barras suben y bajan en cuatro grupos. Al parar, cada uno acaba su vaivén y queda como estaba.
  var mueve = function () {
    if (quieto.matches || !parte.animate) return;
    vaiven.forEach(function (a) { a.cancel(); });
    vaiven = Array.prototype.map.call(parte.querySelectorAll('.m-onda use'), function (u, i) {
      return u.animate({ transform: ['scaleY(1)', 'scaleY(' + [.45, .7, .35, .6][i % 4] + ')', 'scaleY(1)'] }, { duration: [620, 780, 540, 700][i % 4], iterations: Infinity, easing: 'ease-in-out' });
    });
  };
  var frena = function () { vaiven.forEach(function (a) { a.effect.updateTiming({ iterations: (a.effect.getComputedTiming().currentIteration || 0) + 1 }); }); };
  audio.addEventListener('playing', function () { parte.classList.add('m-apagada'); seguir(); mueve(); });
  audio.addEventListener('timeupdate', seguir);
  audio.addEventListener('pause', frena);
  audio.addEventListener('waiting', frena); // si la red se atasca no suena: la onda también para
  audio.addEventListener('ended', function () { parte.classList.remove('m-apagada'); decir(frases.length - 1); });
})();

// Los tres pasos se dibujan al llegar a ellos, uno tras otro y una sola vez. Los que ya quedaron arriba salen enteros, sin esperar.
(function () {
  'use strict';
  var pasos = Array.prototype.slice.call(document.querySelectorAll('.m-pasos li')), libre = 0, TARDA = [750, 450, 650];
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ojo = new IntersectionObserver(function (vistos) {
    vistos.forEach(function (v) {
      if (!v.isIntersecting) return;
      var li = v.target.parentNode, ahora = performance.now();
      ojo.unobserve(v.target);
      li.classList.remove('m-aguarda');
      if (v.boundingClientRect.bottom < 0) return;
      libre = Math.max(libre, ahora);
      li.style.setProperty('--turno', Math.round(libre - ahora) + 'ms');
      li.classList.add('m-llega');
      libre += TARDA[pasos.indexOf(li)];
    });
  }, { rootMargin: '99999px 0px -15% 0px', threshold: .4 });
  pasos.forEach(function (li) { li.classList.add('m-aguarda'); ojo.observe(li.querySelector('svg')); });
})();
