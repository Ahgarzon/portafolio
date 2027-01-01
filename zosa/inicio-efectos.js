// Inicio, debajo de la portada: el camino sigue a la página y cada bloque entra una vez. Sin JavaScript, todo sale encendido.
// El camino va también con «reducir movimiento»; lo que entra, no.
(function () {
  'use strict';
  if (!window.DOMPoint) return;
  var raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)');
  var entra = !quieto.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype;
  var todos = function (s, b) { return Array.prototype.slice.call((b || document).querySelectorAll(s)); };
  var uno = function (s) { return document.querySelector(s); };
  var CHAT_UNO_A_UNO = true; // con false, los mensajes de ZosaSell salen enteros desde el principio
  var LINEA = .74, BORDE = 8; // altura de la punta en la ventana; cuánto sobresale el brillo

  // --- El camino: «hecho» es el largo dibujado y «meta», hasta donde toca. Cada punto lleva su largo «l».
  var tramos = [], puntos = [], total = 0, hecho = 0, meta = 0, alto = innerHeight, piezas = [], activo = null, cuadro = 0, ultimo = 0;
  var punta = document.createElement('i'), pasos = todos('.tres li'), tres = pasos[0].parentNode;
  punta.className = 'punta'; punta.hidden = true;

  function apunta(x, y) { puntos.push({ x: x, y: Math.max(y, puntos.length ? puntos[puntos.length - 1].y : y), l: total }); }
  // Hueco del tamaño del tramo: lo que se mueve dentro no repinta lo de fuera.
  function hueco(caja, padre) {
    var h = document.createElement('span');
    h.className = 'persiana';
    h.style.cssText = 'left:' + (caja.left - padre.left - BORDE) + 'px;top:' + (caja.top - padre.top) + 'px;width:' + (caja.width + BORDE * 2) + 'px;height:' + caja.height + 'px';
    return h;
  }
  // Persiana: la hoja sube y la línea se queda quieta en la página.
  function persiana(s, caja, padre) {
    var h = hueco(caja, padre), hoja = document.createElement('span');
    s.style.cssText = 'inset:0 auto auto ' + BORDE + 'px;width:' + caja.width + 'px;height:' + caja.height + 'px';
    s.parentNode.insertBefore(h, s); h.appendChild(hoja); hoja.appendChild(s);
    return { hueco: h, hoja: hoja, linea: s, alto: caja.height };
  }
  function mide() {
    var desp = scrollY, r = tres.getBoundingClientRect();
    // Primero se mide todo y después se cambia: así la página se coloca una sola vez.
    // Los tramos van en el orden de la página: cada «.camino» y cada «li» de los tres pasos, menos el último, que da su tramo al siguiente círculo.
    todos('.camino, .tres li').forEach(function (s) {
      if (s.nodeName === 'LI') {
        var k = pasos.indexOf(s);
        if (k === pasos.length - 1) return;
        var a = s.getBoundingClientRect(), b = pasos[k + 1].getBoundingClientRect(), lado = a.top === b.top;
        var st = { paso: s, ini: total, a: puntos.length, llega: pasos[k + 1], hueco: tres, x: r.left + tres.clientLeft, y: r.top + tres.clientTop + desp };
        apunta(a.left + (lado ? 48 : 24), a.top + (lado ? 24 : 48) + desp);
        total += lado ? b.left - a.left - 48 : b.top - a.top - 48;
        apunta(lado ? b.left : a.left + 24, (lado ? a.top + 24 : b.top) + desp);
        st.fin = total; st.v = puntos.slice(st.a); tramos.push(st);
        return;
      }
      var forma = s.lastElementChild;
      if (forma.nodeName !== 'path' || !s.getClientRects().length) return;
      var caja = s.getBoundingClientRect(), dentro = s.parentNode, padre = dentro.getBoundingClientRect();
      var trozo = { s: s, caja: caja, padre: { left: padre.left + dentro.clientLeft, top: padre.top + dentro.clientTop } };
      if (s.classList.contains('otra')) { tramos[0].trozos.push(trozo); return; } // los dos bordes de la portada, a la vez
      var t = { ini: total, a: puntos.length, x: caja.left - BORDE, y: caja.top + desp, trozos: [trozo], traza: /\b(vuelta|sale|dobla)\b/.test(s.getAttribute('class')) };
      var matriz = forma.getScreenCTM(), n = 40, largo = forma.getTotalLength(), x0, y0;
      for (var i = 0; i <= n; i++) {
        var p = forma.getPointAtLength(largo * i / n), q = new DOMPoint(p.x, p.y).matrixTransform(matriz);
        if (i) total += Math.hypot(q.x - x0, q.y - y0);
        x0 = q.x; y0 = q.y; apunta(x0, y0 + desp);
      }
      t.fin = total; t.v = puntos.slice(t.a); t.llega = /vuelta|entra/.test(s.getAttribute('class')) && pasos[0];
      tramos.push(t);
    });
    // Ya medido, las persianas y la traza se meten en su hueco.
    tramos.forEach(function (t) {
      if (t.paso) return;
      if (t.traza) {
        var z = t.trozos[0];
        t.hueco = hueco(z.caja, z.padre); z.s.parentNode.insertBefore(t.hueco, z.s.nextSibling);
        t.hueco.style.clipPath = 'inset(-8px -60px)'; // al final, este trazo sale por la izquierda de su caja
        t.rayas = todos('path', z.s);
      } else {
        t.persianas = t.trozos.map(function (z) { return persiana(z.s, z.caja, z.padre); });
        t.hueco = t.persianas[0].hueco;
      }
    });
    // Con «hecho» por debajo del largo lleva la clase (el borde de arriba, menos 1). Los pasos, al revés: llegan al acabar su tramo.
    piezas = [];
    [['.i-boton .boton', 'apagado', 30], ['.i-zosasell', 'apagada', 90], ['.i-boro', 'apagada', 90]].forEach(function (c) {
      todos(c[0]).forEach(function (e) { piezas.push({ el: e, clase: c[1], l: donde('y', e.getBoundingClientRect().top + desp + c[2]).l - 1 }); });
    });
    tramos.forEach(function (t) { if (t.llega) piezas.push({ el: t.llega, clase: 'llega', l: t.fin - 1, llega: true }); });
  }
  // Lo que mide() metió en la página se quita, para volver a medir.
  function deshaz() {
    punta.remove(); activo = null;
    tramos.forEach(function (t) {
      if (t.paso) { t.paso.removeAttribute('style'); t.paso.classList.remove('activo'); }
      else if (t.traza) { t.rayas.forEach(function (f) { f.removeAttribute('style'); }); t.hueco.remove(); }
      else t.persianas.forEach(function (z) { z.linea.removeAttribute('style'); z.hueco.replaceWith(z.linea); });
    });
    tramos = []; puntos = []; total = 0; piezas = [];
  }
  // El punto de la lista donde «que» («y», la altura en la página, o «l», el largo) llega a ese valor.
  function donde(que, valor, lista) {
    var v = lista || puntos, a = 0, b = v.length - 1;
    if (valor <= v[0][que]) return { x: v[0].x, y: v[0].y, l: valor < v[0][que] ? -1 : 0 };
    if (valor >= v[b][que]) return v[b];
    while (b - a > 1) { var m = (a + b) >> 1; if (v[m][que] <= valor) a = m; else b = m; }
    var p = v[a], q = v[b], k = (valor - p[que]) / (q[que] - p[que] || 1);
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, l: p.l + (q.l - p.l) * k };
  }
  // Pinta el camino hasta el largo «l». Un tramo que no cambia no se toca.
  function pinta(l) {
    var cur = null;
    tramos.forEach(function (t) {
      var lc = Math.max(t.ini, Math.min(t.fin, l)), p = (lc - t.ini) / (t.fin - t.ini || 1);
      if (l >= t.ini && l < t.fin) cur = t;
      if (p === t.p) return;
      t.p = p;
      if (t.paso) t.paso.style.setProperty('--trazo', p);
      else if (t.traza) { var d = (lc - t.ini) + ' 99999'; t.rayas.forEach(function (f) { f.style.strokeDasharray = d; }); }
      else {
        var y = donde('l', lc, t.v).y - t.y;
        t.persianas.forEach(function (z) {
          var falta = Math.max(0, z.alto - y + 1.5); // un poco antes: la línea no asoma por delante del punto
          z.hoja.style.transform = 'translateY(' + -falta + 'px)';
          z.linea.style.transform = 'translateY(' + falta + 'px)';
        });
      }
    });
    // La punta va en el tramo que contiene «l»; no sale en el primero (la portada) ni al acabar.
    if (cur === tramos[0]) cur = null;
    if (cur !== activo) {
      if (activo) marca(activo, false);
      if (cur) marca(cur, true);
      activo = cur;
    }
    punta.hidden = !cur;
    if (cur) {
      var q = donde('l', l, cur.v);
      if (punta.parentNode !== cur.hueco) cur.hueco.appendChild(punta);
      punta.style.transform = 'translate(' + (q.x - cur.x) + 'px,' + (q.y - cur.y) + 'px)';
    }
    piezas.forEach(function (c) {
      var on = c.llega ? l >= c.l : l < c.l;
      if (on !== c.on) { c.on = on; c.el.classList.toggle(c.clase, on); }
    });
  }
  // Solo el tramo donde está la punta lleva «activo», y eso le da «will-change».
  function marca(t, on) {
    (t.paso ? [t.paso] : t.persianas ? t.persianas.map(function (z) { return z.hueco; }) : [t.hueco]).forEach(function (e) { e.classList.toggle('activo', on); });
  }
  // Hasta dónde toca: la punta va a LINEA de la ventana; al final de la página, todo.
  function destino() { return scrollY + alto >= raiz.scrollHeight - 2 ? total : donde('y', scrollY + LINEA * alto).l; }
  // Al bajar o subir: lo que quedó por encima de la ventana sale ya dibujado, y lo de debajo, recogido.
  function alDesplazar() {
    var arriba = donde('y', scrollY).l, abajo = donde('y', scrollY + alto).l;
    meta = destino();
    hecho = Math.min(Math.max(hecho, arriba), abajo);
    pinta(hecho); sigue();
  }
  // Hacia la meta: deprisa al principio, sin pasar de 2,6 px por milésima; se clava a menos de medio punto.
  function avanza(ahora) {
    var dt = ultimo ? Math.min(ahora - ultimo, 50) : 16, tope = 2.6 * dt;
    ultimo = ahora;
    hecho += Math.max(-tope, Math.min(tope, (meta - hecho) * (1 - Math.exp(-dt / 110))));
    if (Math.abs(meta - hecho) < .5) hecho = meta;
    pinta(hecho);
    cuadro = hecho === meta ? 0 : requestAnimationFrame(avanza);
  }
  function sigue() { if (!cuadro && hecho !== meta) { ultimo = 0; cuadro = requestAnimationFrame(avanza); } }
  // Al abrir a mitad de página o al medir otra vez, el camino sale ya en su sitio, sin recorrido.
  function salta() { hecho = meta = destino(); pinta(hecho); }

  // --- Lo que entra, una sola vez. Lo que quedó por encima de la ventana cuenta como visto.
  var LLEGA = 'cubic-bezier(.2,.9,.3,1.15)', SUBE = 'cubic-bezier(.2,.7,.2,1)', vivas = [], suave = null, partes = null;
  function ojo(margen, hace) {
    var o = new IntersectionObserver(function (v) {
      v.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); hace(e.target, e.boundingClientRect.bottom < 0); } });
    }, { rootMargin: '1000000px 0px ' + -margen + '% 0px' });
    return o;
  }
  // El final va escrito entero: si se deja vacío, el navegador mueve la pieza repintando en cada cuadro.
  function mueve(e, desde, dura, espera, curva) { vivas.push(e.animate([desde, 'opacity' in desde ? { opacity: 1, transform: 'none' } : { transform: 'none' }], { duration: dura, delay: espera, easing: curva, fill: 'backwards' })); }
  // Los títulos solo suben 16 puntos; el título hace de marco, para que no repinte lo de detrás.
  function enmarca(e) {
    var d = document.createElement('span');
    d.style.display = 'block';
    while (e.firstChild) d.appendChild(e.firstChild);
    e.appendChild(d); e.style.clipPath = 'inset(-20px)';
  }
  if (entra) {
    suave = ojo(0, function (e, paso) { if (!paso) mueve(e.firstChild, { transform: 'translateY(16px)' }, 600, 0, SUBE); });
    partes = ojo(22, function (e, paso) {
      var caja = e.closest('.aguarda');
      if (!caja) return;
      caja.classList.remove('aguarda');
      if (paso) return;
      todos('.z-b', caja).forEach(function (m, i) { mueve(m, { opacity: 0, transform: 'translateY(14px) scale(.96)' }, 380, [0, 500, 1050, 1450][i] || 0, LLEGA); });
      todos('.i-aviso', caja).forEach(function (a) { mueve(a, { opacity: 0, transform: 'translateY(22px) scale(.96)' }, 480, 0, LLEGA); });
      todos('li>svg', caja).forEach(function (d, i) { mueve(d, { opacity: .2, transform: 'scale(.94)' }, 450, i * 650, SUBE); });
    });
  }
  // Si se pide «reducir movimiento» con la página abierta, lo que espera se muestra y se deja de mirar.
  function muestra() {
    if (suave) { suave.disconnect(); partes.disconnect(); }
    vivas.forEach(function (a) { a.cancel(); });
    todos('.aguarda').forEach(function (e) { e.classList.remove('aguarda'); });
  }

  function arranca() {
    mide(); salta();
    if (entra) {
      todos('.titulo-y-frase>h2,.llegada h2,.quienes>h2').forEach(function (e) {
        if (e.getBoundingClientRect().top > alto) { enmarca(e); suave.observe(e); }
      });
      [['.i-zosasell .i-ver', '.z-rollo'], ['.i-boro .i-ver', '.i-aviso'], ['.i-caso', 'ol']].forEach(function (p) {
        var caja = uno(p[0]), pieza = caja.querySelector(p[1]);
        if (!CHAT_UNO_A_UNO && p[1] === '.z-rollo') return;
        if (pieza.getBoundingClientRect().top > alto) { caja.classList.add('aguarda'); partes.observe(pieza); }
      });
    }
    addEventListener('scroll', alDesplazar, { passive: true });
    addEventListener('resize', function () { alto = innerHeight; });
    // Si «main» cambia de tamaño, se mide otra vez 150 ms después, sin animar. La primera vez no cuenta.
    if (window.ResizeObserver) {
      var medida = '', espera = 0;
      new ResizeObserver(function (v) {
        var s = [v[0].contentRect.width, v[0].contentRect.height].join();
        if (medida && s !== medida) { clearTimeout(espera); espera = setTimeout(function () { deshaz(); mide(); salta(); }, 150); }
        medida = s;
      }).observe(uno('main'));
    }
    if (quieto.addEventListener) quieto.addEventListener('change', function () { if (quieto.matches) muestra(); });
  }
  // Con la letra ya puesta: si llega tarde, los renglones cambian y el camino quedaría mal medido.
  if (document.fonts && document.fonts.load) document.fonts.load('440 17px Inter').then(arranca, arranca); else arranca();
})();
