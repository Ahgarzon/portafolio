// ZosaSell: los dos celulares. Sin esto la página se lee completa; esto hace bajar los chats.
(function () {
  'use strict';
  var uno = function (s, b) { return (b || document).querySelector(s); };
  var todos = function (s, b) { return Array.prototype.slice.call((b || document).querySelectorAll(s)); };
  var BORDE = 28; // lo que se difumina arriba y abajo del hilo

  // El desplazamiento de un chat, suelto para poder llevarlo a otra página. Devuelve lleva(meta, fin, ya, tope): el hilo se desliza
  // hasta la meta sin saltar ni pasarse, o va de una vez con "ya". "fin" es el final de la conversación: los bordes se difuminan
  // sólo por donde queda algo por leer. "ritmo", cuanto más alto, antes llega. alMover(x) avisa en cada fotograma.
  // "tope", si se da, es lo más que corre, en px por segundo: de una punta a la otra, el hilo no vuela.
  function desliza(hilo, ritmo, alMover) {
    var rollo = hilo.firstElementChild, x = 0, v = 0, meta = 0, fin = 0, antes = 0, turno = 0, corre = Infinity;
    function pon() {
      rollo.style.translate = '0 ' + -x + 'px';
      hilo.style.setProperty('--difumina-arriba', Math.min(BORDE, x) + 'px');
      hilo.style.setProperty('--difumina-abajo', Math.min(BORDE, Math.max(0, fin - x)) + 'px');
      if (alMover) alMover(x);
    }
    function anda(t) {
      var s = antes ? Math.min(.034, (t - antes) / 1000) : 1 / 60, d = x - meta, c = (v + ritmo * d) * s, e = Math.exp(-ritmo * s), era = x;
      x = meta + (d + c) * e; v = (v - ritmo * c) * e; antes = t;
      if (Math.abs(x - era) > corre * s) { v = x > era ? corre : -corre; x = era + v * s; }
      if (Math.abs(x - meta) < .3 && Math.abs(v) < 4) { x = meta; v = antes = turno = 0; } else turno = requestAnimationFrame(anda);
      pon();
    }
    return function (a, hasta, ya, tope) {
      meta = Math.round(a); fin = hasta; corre = tope || Infinity;
      if (ya) { cancelAnimationFrame(turno); x = meta; v = antes = turno = 0; pon(); } else if (!turno) turno = requestAnimationFrame(anda);
    };
  }

  // Arriba: la venta entera desde el principio. Si no cabe, baja una sola vez, de la pregunta al pedido listo, sin perder la foto.
  var muestra = uno('.z-muestra');
  if (muestra && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    muestra.classList.add('corre');
    var chat = uno('.z-hilo', muestra), venta = uno('.z-rollo', chat), foto = uno('.con-foto', chat), baja = desliza(chat, 5), ancho = innerWidth, visto = false;
    var acomoda = function (ya) {
      var pie = venta.offsetTop + venta.offsetHeight, asoma = Math.min(chat.clientHeight, innerHeight - chat.getBoundingClientRect().top);
      baja(visto ? Math.max(0, Math.min(pie + 4 - asoma, venta.offsetTop + foto.offsetTop - 6)) : 0, pie + 10 - chat.clientHeight, ya);
    };
    // Empieza cuando el celular se ve casi entero, o ya asoma su parte de abajo.
    var ojo = new IntersectionObserver(function (v) {
      if (!v.some(function (e) { return e.isIntersecting; })) return;
      ojo.disconnect();
      setTimeout(function () { visto = true; acomoda(); }, 600);
    }, { threshold: .8 });
    acomoda(true);
    ojo.observe(uno('.z-celular', muestra));
    ojo.observe(uno('.z-escribe', muestra));
    addEventListener('resize', function () { if (innerWidth !== ancho) { ancho = innerWidth; acomoda(true); } });
  }

  // En celular, la barra de WhatsApp espera a que el botón principal salga de la vista.
  var boton = uno('.z-texto .boton');
  if (boton && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (v) {
      document.documentElement.classList.toggle('wa-espera', v[v.length - 1].isIntersecting);
    }, { rootMargin: '-64px 0px 0px' }).observe(boton);
  }

  // Los pasos: los trozos de chat se juntan en el celular, en un solo hilo. Al lado del texto, baja con la página ("vivo"); en una
  // pantalla angosta o muy baja no cabe ahí, y el hilo se desliza hasta el paso que se toca ("toca").
  var caja = uno('.z-pasos');
  if (!caja) return;
  var pasos = todos('li', uno('ol', caja)), fijo = uno('.z-fijo', caja), hilo = uno('.z-hilo', fijo), rollo = uno('.z-rollo', fijo);
  var mando = uno('.z-mando', caja), botones = todos('button', mando), titulos = pasos.map(function (p) { return uno('h3', p); });
  var trozos = pasos.map(function (p) { return uno('.z-trozo, .z-caso', p); }), lleva = desliza(hilo, 14, enciende), barra = uno('.wa-fijo');
  var cabe = matchMedia('(min-width: 900px) and (min-height: 620px)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  // CAMBIA: lo bajado, en pasos, cuando le toca a cada uno (el último número es el final). va: el que toca.
  // vista: de dónde a dónde va el chat en cada paso, con su mensaje entero a la vista. Si no cabe entero, se recorre.
  // dentro: esta parte está en pantalla. CORRE: lo más que corre el hilo al tocar, en px por segundo.
  var CAMBIA = [0, .35, 1.7, 2.6, 3.6, 4.4], CORRE = 1700, va = 0, vista = [], fin = 0, tope = 0, tramo = 1, vivo = null, dentro = false, ancho = 0;

  function mide() {
    var y = rollo.offsetTop, alto = hilo.clientHeight;
    ancho = innerWidth;
    if (!vivo) { // al tocarlo, cada paso empieza arriba del chat; el aviso al equipo llena lo que queda debajo
      caja.style.setProperty('--resto', alto - BORDE + 'px');
      vista = trozos.map(function (t, i) {
        var de = i ? y + t.offsetTop - BORDE : 0;
        return { de: de, a: Math.max(de, y + t.offsetTop + largo(i) + BORDE - alto) };
      });
      fin = Math.max(vista[vista.length - 1].a, y + rollo.offsetHeight + y - alto);
      return;
    }
    tope = parseFloat(getComputedStyle(fijo).top);
    tramo = Math.max(1, (caja.offsetHeight - fijo.offsetHeight) / 4.4);
    var asoma = Math.min(alto, innerHeight - tope - hilo.getBoundingClientRect().top + fijo.getBoundingClientRect().top - 8);
    var limpio = Math.min(asoma, alto - BORDE);
    fin = Math.max(0, y + rollo.offsetHeight + y - asoma);
    vista = trozos.map(function (t) {
      var entero = t.offsetHeight <= limpio - BORDE, pie = entero ? t : t.firstElementChild, de = Math.min(fin, Math.max(0, y + t.offsetTop + pie.offsetHeight - limpio));
      return { de: de, a: !entero ? fin : quieto.matches ? de : y + t.offsetTop - BORDE };
    });
    vista[vista.length - 1].de = fin;
    vista.forEach(function (p, i) { p.a = Math.max(p.de, Math.min(p.a, i + 1 < vista.length ? vista[i + 1].de : fin)); });
  }
  // Lo que ocupa un trozo de verdad, sin el fondo que le sobra al último.
  function largo(i) { var u = trozos[i].lastElementChild; return u.offsetTop + u.offsetHeight - trozos[i].offsetTop; }

  function mira(ya) {
    var c = caja.getBoundingClientRect(), medio = innerHeight / 2, p, parte;
    dentro = c.top < medio && c.bottom > medio;
    if (vivo) {
      var b = (tope - c.top) / tramo;
      va = 0;
      while (va < pasos.length - 1 && b >= CAMBIA[va + 1]) va++;
      parte = (b - CAMBIA[va]) / (CAMBIA[va + 1] - CAMBIA[va]);
    }
    p = vista[va];
    if (!vivo) { if (p.a === p.de && ya !== true) return; parte = (scrollY - sitio(va)) / Math.max(1, p.a - p.de); }
    lleva(p.de + (p.a - p.de) * Math.min(1, Math.max(0, parte)), fin, ya === true || quieto.matches, vivo ? 0 : CORRE);
  }
  // Se enciende el paso cuyo mensaje ya está a la vista, no el que apenas viene llegando.
  function enciende(x) {
    if (!vivo) return;
    var esta = function (p) { return x > p.de - .4 && x < p.a + .4; };
    marca(esta(vista[va]) ? va : vista.findIndex(esta));
  }
  function marca(n) {
    [pasos, titulos].forEach(function (l) { l.forEach(function (e, i) { e.classList.toggle('aqui', i === n); }); });
    botones.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); });
  }

  // Dónde queda la página para leer un paso. Para tocar: con su texto y el celular debajo de los botones; si así la barra de WhatsApp
  // tapa el mensaje, baja hasta el celular, y si no basta, lo justo para que se lea entero. Si no cabe, sale desde su principio.
  function sitio(i) {
    var c = Math.round(caja.getBoundingClientRect().top + scrollY);
    if (vivo) return c - tope + tramo * (CAMBIA[i] + (i ? .05 : 0));
    var cabecera = parseFloat(getComputedStyle(mando.parentNode).top) || parseFloat(getComputedStyle(mando).top), pie = barra ? barra.getBoundingClientRect() : { width: 0 };
    var techo = cabecera + (fijo.offsetLeft > mando.offsetWidth / 2 ? 0 : mando.offsetHeight), suelo = pie.width ? pie.top : innerHeight;
    var principio = hilo.getBoundingClientRect().top + scrollY + (i ? BORDE : rollo.offsetTop), final = principio + Math.min(largo(i), hilo.clientHeight - 2 * BORDE);
    var texto = c - cabecera, celular = fijo.getBoundingClientRect().top + scrollY - techo - 6, justo = Math.ceil(final + 6 - suelo);
    if (scrollY < texto && scrollY >= justo) return scrollY; // ya se ve todo: la página no se mueve
    return Math.round(Math.min(justo <= texto + 6 ? Math.max(texto, justo) : Math.max(celular, justo), principio - 8 - techo));
  }
  function elige(i) {
    va = i; marca(i); mide();
    lleva(vista[i].de, fin, quieto.matches, CORRE);
    scrollTo({ top: sitio(i), behavior: quieto.matches ? 'instant' : 'smooth' });
  }
  botones.forEach(function (b, i) { b.addEventListener('click', function () { elige(i); }); });

  function reparte() {
    vivo = cabe.matches;
    caja.classList.toggle('vivo', vivo);
    caja.classList.toggle('toca', !vivo);
    mando.hidden = vivo;
    trozos.forEach(function (t) { rollo.appendChild(t); });
    titulos.forEach(function (t, i) { if (vivo) pasos[i].insertBefore(t, pasos[i].firstChild); else mando.lastElementChild.appendChild(t); });
    if (!vivo) marca(va);
    ajusta();
  }
  function ajusta() { mide(); mira(true); }
  // Al girar la pantalla o cambiar el ancho, el chat sigue en su paso. En un teléfono, al esconderse la barra del navegador sólo cambia el alto.
  function gira() {
    var otro = vivo !== cabe.matches, estaba = dentro, era = va;
    if (!otro && !vivo && innerWidth === ancho) return;
    if (otro) reparte(); else ajusta();
    if (!estaba || (vivo && !otro)) return;
    va = era;
    scrollTo({ top: sitio(era), behavior: 'instant' });
    mira(true);
  }
  reparte();
  cabe.addEventListener('change', gira);
  addEventListener('scroll', mira, { passive: true });
  addEventListener('resize', gira);
  if (document.fonts) document.fonts.ready.then(ajusta);
})();
