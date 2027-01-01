// Inicio, debajo de la portada: el camino se dibuja al bajar y cada bloque entra una sola vez.
// Sin esto, con «reducir movimiento» o donde el navegador no sepa, la página sale quieta y completa: lo que espera, espera solo
// con la clase «aguarda» que se pone aquí. Casi todo es «transform» y «opacity», que no obligan a repintar la página.
(function () {
  'use strict';
  var raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)');
  if (quieto.matches || !('IntersectionObserver' in window) || !window.DOMPoint || !window.KeyframeEffect || !('pseudoElement' in KeyframeEffect.prototype)) return;
  var todos = function (s, b) { return Array.prototype.slice.call((b || document).querySelectorAll(s)); };
  var uno = function (s) { return document.querySelector(s); };
  var CHAT_UNO_A_UNO = true; // con false, los mensajes de ZosaSell salen enteros desde el principio
  var LINEA = .74, BORDE = 8; // a qué altura de la ventana va la punta del camino; lo que sobresale el brillo de la línea

  // --- El camino: todos los tramos seguidos. "hecho" es el largo ya dibujado y "meta", hasta donde toca según lo que se ha bajado.
  // Va por pasos: aquí se dice de dónde a dónde corre la línea y el navegador la mueve solo. Unas cinco veces por segundo, no en cada cuadro.
  var tramos = [], puntos = [], total = 0, hecho = 0, meta = 0, corren = [], anda = false, alto = innerHeight, ancho = innerWidth;
  var punta = document.createElement('i'), pasos = todos('.tres li');
  punta.className = 'punta';

  function apunta(x, y) { puntos.push({ x: x, y: Math.max(y, puntos.length ? puntos[puntos.length - 1].y : y), l: total }); }
  // Un hueco fijo del tamaño del tramo: lo que se mueve dentro no obliga a repintar lo de fuera.
  function hueco(caja, padre) {
    var h = document.createElement('span');
    h.className = 'persiana';
    h.style.cssText = 'left:' + (caja.left - padre.left - BORDE) + 'px;top:' + (caja.top - padre.top) + 'px;width:' + (caja.width + BORDE * 2) + 'px;height:' + caja.height + 'px';
    return h;
  }
  // Un tramo que solo baja se descubre como una persiana: la hoja se corre hacia arriba y la línea, lo mismo hacia abajo.
  function persiana(s, caja, padre) {
    var h = hueco(caja, padre), hoja = document.createElement('span');
    s.style.cssText = 'inset:0 auto auto ' + BORDE + 'px;width:' + caja.width + 'px;height:' + caja.height + 'px';
    s.parentNode.insertBefore(h, s); h.appendChild(hoja); hoja.appendChild(s);
    return { hueco: h, hoja: hoja, linea: s, alto: caja.height };
  }
  function mide() {
    var baja = scrollY;
    // Primero se mide todo y después se cambia: así el navegador coloca la página una sola vez.
    todos('.camino').forEach(function (s) {
      var forma = s.lastElementChild;
      if (forma.nodeName !== 'path' || !s.getClientRects().length) return;
      var caja = s.getBoundingClientRect(), dentro = s.parentNode, padre = dentro.getBoundingClientRect();
      var trozo = { s: s, caja: caja, padre: { left: padre.left + dentro.clientLeft, top: padre.top + dentro.clientTop } };
      if (s.classList.contains('otra')) { tramos[0].trozos.push(trozo); return; } // los dos bordes de la portada, a la vez
      var t = { ini: total, a: puntos.length, x: caja.left - BORDE, y: caja.top + baja, trozos: [trozo], traza: s.classList.contains('vuelta') };
      var matriz = forma.getScreenCTM(), n = 40, largo = forma.getTotalLength(), x0, y0;
      for (var i = 0; i <= n; i++) {
        var p = forma.getPointAtLength(largo * i / n), q = new DOMPoint(p.x, p.y).matrixTransform(matriz);
        if (i) total += Math.hypot(q.x - x0, q.y - y0);
        x0 = q.x; y0 = q.y; apunta(x0, y0 + baja);
      }
      t.fin = total; t.b = puntos.length; t.llega = /vuelta|entra/.test(s.getAttribute('class')) && pasos[0];
      tramos.push(t);
    });
    pasos.slice(0, -1).forEach(function (li, i) {
      var a = li.getBoundingClientRect(), b = pasos[i + 1].getBoundingClientRect(), lado = a.top === b.top;
      var t = { paso: li, eje: lado ? 'X' : 'Y', ini: total, a: puntos.length, llega: pasos[i + 1] };
      apunta(a.left + (lado ? 48 : 24), a.top + (lado ? 24 : 48) + baja);
      total += lado ? b.left - a.left - 48 : b.top - a.top - 48;
      apunta(lado ? b.left : a.left + 24, (lado ? a.top + 24 : b.top) + baja);
      t.fin = total; t.b = puntos.length; tramos.push(t);
    });
    tramos.forEach(function (t) {
      if (t.paso) { t.paso.style.setProperty('--trazo', 0); return; }
      if (!t.traza) { t.persianas = t.trozos.map(function (z) { return persiana(z.s, z.caja, z.padre); }); t.hueco = t.persianas[0].hueco; return; }
      var z = t.trozos[0];
      t.hueco = hueco(z.caja, z.padre); z.s.parentNode.insertBefore(t.hueco, z.s.nextSibling); z.s.style.visibility = 'hidden';
      t.hueco.style.clipPath = 'inset(-8px -60px)'; // al final, este trazo sale por la izquierda de su caja
    });
  }
  // El punto de la lista donde "que" («y», la altura en la página, o «l», el largo) llega a ese valor.
  function donde(que, valor, lista) {
    var v = lista || puntos, a = 0, b = v.length - 1;
    if (valor <= v[0][que]) return { x: v[0].x, y: v[0].y, l: valor < v[0][que] ? -1 : 0 };
    if (valor >= v[b][que]) return v[b];
    while (b - a > 1) { var m = (a + b) >> 1; if (v[m][que] <= valor) a = m; else b = m; }
    var p = v[a], q = v[b], k = (valor - p[que]) / (q[que] - p[que] || 1);
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, l: p.l + (q.l - p.l) * k };
  }
  function completa(t) {
    t.listo = true;
    if (t.persianas) t.persianas.forEach(function (p) { p.linea.removeAttribute('style'); p.hueco.replaceWith(p.linea); });
    if (t.traza) { t.hueco.remove(); t.trozos[0].s.removeAttribute('style'); todos('path', t.trozos[0].s).forEach(function (f) { f.removeAttribute('style'); }); }
    if (t.paso) t.paso.removeAttribute('style');
  }
  // Dibuja un tramo de un largo a otro. Se deja escrito cómo termina, y encima corre el movimiento; sin duración, queda puesto y ya.
  // Lo escrito va todo junto y al final: escribir y animar por turnos obliga al navegador a recalcular la página cada vez.
  function dibuja(t, desde, hasta, dura) {
    var v = puntos.slice(t.a, t.b), cabo = function (l) { var p = donde('l', l, v); return { x: p.x, y: p.y, l: l }; };
    var ruta = [cabo(desde)].concat(v.filter(function (p) { return p.l > desde && p.l < hasta; }), cabo(hasta));
    var finales = [], lleva = function (e, prop, valor, seudo) {
      if (!seudo) finales.push([e, prop, valor(ruta[ruta.length - 1])]);
      if (dura) corren.push(e.animate(ruta.map(function (p) { var k = { offset: (p.l - desde) / (hasta - desde) }; k[prop] = valor(p); return k; }), { duration: dura, pseudoElement: seudo }));
    };
    var parte = function (p) { return (p.l - t.ini) / (t.fin - t.ini); };
    corren = [];
    if (t.persianas) t.persianas.forEach(function (z) {
      var falta = function (p) { return Math.max(0, z.alto - (p.y - t.y) + 1.5); }; // un poco antes: la línea no asoma por delante del punto
      lleva(z.hoja, 'transform', function (p) { return 'translateY(' + -falta(p) + 'px)'; });
      lleva(z.linea, 'transform', function (p) { return 'translateY(' + falta(p) + 'px)'; });
    });
    if (t.traza) todos('path', t.trozos[0].s).forEach(function (f) { lleva(f, 'strokeDasharray', function (p) { return p.l - t.ini + ' 99999'; }); });
    if (t.paso) {
      lleva(t.paso, 'transform', function (p) { return 'scale' + t.eje + '(' + parte(p) + ')'; }, '::after');
    } else if (t !== tramos[0]) lleva(punta, 'transform', function (p) { return 'translate(' + (p.x - t.x) + 'px,' + (p.y - t.y) + 'px)'; });
    if (!t.empezado) {
      t.empezado = true;
      if (t.traza) t.trozos[0].s.style.visibility = '';
      if (t.hueco && t !== tramos[0]) t.hueco.appendChild(punta); // si la persona se detiene, un punto de luz: el camino no queda cortado en seco
      (t.persianas || [t]).forEach(function (z) { if (z.hueco) z.hueco.classList.add('va'); });
    }
    finales.forEach(function (x) { x[0].style[x[1]] = x[2]; });
    if (t.paso) t.paso.style.setProperty('--trazo', parte(ruta[ruta.length - 1]));
  }
  function sigue(ya) {
    hecho = Math.max(hecho, Math.min(meta, donde('y', scrollY).l)); // lo que ya quedó por encima de la ventana no se espera
    var t = null;
    tramos.forEach(function (u) {
      if (u.listo || t) return;
      if (hecho < u.fin) { t = u; return; }
      completa(u);
      if (u.llega && ya !== true) u.llega.classList.add('llega');
    });
    anda = !!t && hecho < meta;
    if (!t) { removeEventListener('scroll', baja); return; }
    if (!anda) { if (hecho > t.ini && !t.empezado) dibuja(t, hecho, hecho, 0); return; }
    var hasta = Math.min(meta, t.fin), falta = meta - hecho, dura = (hasta - hecho) / Math.max(falta / 900, Math.min(2.6, falta / 200)); // en milésimas: lo poco, en 200; lo mucho, en un segundo o algo más
    dibuja(t, hecho, hasta, dura);
    corren[0].onfinish = function () { hecho = hasta; sigue(); };
  }
  function baja() {
    var y = scrollY + alto;
    meta = Math.max(meta, y >= puntos[puntos.length - 1].y && y >= raiz.scrollHeight - 2 ? total : donde('y', y - alto * (1 - LINEA)).l);
    if (!anda && hecho < meta) sigue();
  }

  // --- Lo que entra. Cuenta también lo que quedó por encima de la ventana: así, bajando de golpe, nada se queda escondido.
  function ojo(margen, hace) {
    var o = new IntersectionObserver(function (v) {
      v.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); hace(e.target, e.boundingClientRect.bottom < 0); } });
    }, { rootMargin: '1000000px 0px ' + -margen + '% 0px' });
    return o;
  }
  var LLEGA = 'cubic-bezier(.2,.9,.3,1.15)', SUBE = 'cubic-bezier(.2,.7,.2,1)', vivas = [];
  // El final va escrito entero: si se deja vacío, el navegador mueve la pieza repintando en cada cuadro.
  function mueve(e, desde, dura, espera, curva) { vivas.push(e.animate([desde, 'opacity' in desde ? { opacity: 1, transform: 'none' } : { transform: 'none' }], { duration: dura, delay: espera, easing: curva, fill: 'backwards' })); }
  // Los títulos y los textos solo se mueven, 16 puntos; nunca se desvanecen. Se mueve lo de dentro y el título hace de marco:
  // sin un marco que lo recorte, el navegador repinta toda la página que viene detrás.
  var suave = ojo(0, function (e, paso) { if (!paso) mueve(e.firstChild, { transform: 'translateY(16px)' }, 600, 0, SUBE); });
  function enmarca(e) {
    var d = document.createElement('span');
    d.style.display = 'block';
    while (e.firstChild) d.appendChild(e.firstChild);
    e.appendChild(d); e.style.clipPath = 'inset(-20px)';
  }
  var partes = ojo(22, function (e, paso) {
    var caja = e.closest('.aguarda');
    if (!caja) return;
    caja.classList.remove('aguarda');
    if (paso) return;
    todos('.z-b', caja).forEach(function (m, i) { mueve(m, { opacity: 0, transform: 'translateY(14px) scale(.96)' }, 380, [0, 500, 1050, 1450][i] || 0, LLEGA); });
    todos('.i-aviso', caja).forEach(function (a) { mueve(a, { opacity: 0, transform: 'translateY(22px) scale(.96)' }, 480, 0, LLEGA); });
    todos('li>svg', caja).forEach(function (d, i) { mueve(d, { opacity: .2, transform: 'scale(.94)' }, 450, i * 650, SUBE); });
  });

  function termina() {
    corren.forEach(function (a) { a.cancel(); });
    suave.disconnect(); partes.disconnect();
    hecho = meta = total; sigue(true);
    vivas.forEach(function (a) { a.cancel(); });
    todos('.aguarda').forEach(function (e) { e.classList.remove('aguarda'); });
  }

  function arranca() {
    // Lo que ya está a la vista al abrir (un enlace a mitad de página, volver atrás) se queda como está.
    mide();
    hecho = meta = Math.max(0, donde('y', scrollY + alto).l); sigue(true);
    todos('.titulo-y-frase>h2,.i-dice,.llegada h2,.quienes>h2').forEach(function (e) {
      if (e.getBoundingClientRect().top > alto) { enmarca(e); suave.observe(e); }
    });
    [['.i-zosasell .i-ver', '.z-rollo'], ['.i-boro .i-ver', '.i-aviso'], ['.i-caso', 'ol']].forEach(function (p) {
      var caja = uno(p[0]), pieza = caja.querySelector(p[1]);
      if (!CHAT_UNO_A_UNO && p[1] === '.z-rollo') return;
      if (pieza.getBoundingClientRect().top > alto) { caja.classList.add('aguarda'); partes.observe(pieza); }
    });
    addEventListener('scroll', baja, { passive: true });
    // Al girar el celular o cambiar el ancho, todo queda completo.
    addEventListener('resize', function () { alto = innerHeight; if (innerWidth !== ancho) { ancho = innerWidth; termina(); } });
    if (quieto.addEventListener) quieto.addEventListener('change', termina);
  }
  // Con la letra ya puesta: si llega tarde, los renglones cambian y el camino quedaría mal medido.
  if (document.fonts && document.fonts.load) document.fonts.load('440 17px Inter').then(arranca, arranca); else arranca();
})();
