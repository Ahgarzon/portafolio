// Boro. Sin esto la página se lee completa; esto la pone en movimiento.
(function () {
  'use strict';
  var uno = function (s, b) { return (b || document).querySelector(s); };
  var todos = function (s, b) { return Array.prototype.slice.call((b || document).querySelectorAll(s)); };

  var BORDE = 28, SALTO = 56; // lo que se difumina arriba y abajo del hilo, y lo más que baja en 1/60 de segundo

  // El desplazamiento del chat, el mismo de zosasell.js. Devuelve lleva(meta, fin, ya): el hilo se desliza hasta la meta sin saltar ni
  // pasarse, o va de una vez con "ya". "fin" es el final de la conversación: los bordes se difuminan sólo por donde queda algo por leer.
  // "ritmo", cuanto más alto, antes llega. alMover(x) avisa en cada fotograma. Aquí, además, hay un tope: bajando deprisa, el hilo no vuela.
  // Va por tiempo, no por fotograma: cada uno se anda en pasos de 1/240 de segundo, y un teléfono lento llega a la vez que uno rápido.
  function desliza(hilo, ritmo, alMover) {
    var rollo = hilo.firstElementChild, x = 0, v = 0, meta = 0, fin = 0, antes = 0, turno = 0;
    function pon() {
      rollo.style.translate = '0 ' + -x + 'px';
      hilo.style.setProperty('--difumina-arriba', Math.min(BORDE, x) + 'px');
      hilo.style.setProperty('--difumina-abajo', Math.min(BORDE, Math.max(0, fin - x)) + 'px');
      if (alMover) alMover(x);
    }
    function anda(t) {
      var falta = antes ? Math.min(.1, (t - antes) / 1000) : 1 / 60, n = Math.ceil(falta * 240), s = falta / n, e = Math.exp(-ritmo * s), tope = SALTO * s * 60;
      antes = t;
      while (n-- > 0) {
        var d = x - meta, c = (v + ritmo * d) * s, salto = (d + c) * e - d;
        v = (v - ritmo * c) * e;
        if (Math.abs(salto) > tope) { salto = salto > 0 ? tope : -tope; v = salto / s; }
        x += salto;
      }
      if (Math.abs(x - meta) < .3 && Math.abs(v) < 4) { x = meta; v = antes = turno = 0; } else turno = requestAnimationFrame(anda);
      pon();
    }
    return function (a, hasta, ya) {
      meta = Math.round(a); fin = hasta;
      if (ya) { cancelAnimationFrame(turno); x = meta; v = antes = turno = 0; pon(); } else if (!turno) turno = requestAnimationFrame(anda);
    };
  }

  // La barra de WhatsApp espera a que el botón principal ya no se vea, como en el Inicio.
  var boton = uno('.b-portada .boton');
  if (boton && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (v) {
      document.documentElement.classList.toggle('wa-espera', v[v.length - 1].isIntersecting);
    }, { rootMargin: '-64px 0px 0px' }).observe(boton);
  }

  // Botones para tocar: marcan el suyo y avisan cuál es.
  function fichas(grupo, elige) {
    var botones = todos('button', grupo);
    var marca = function (n) { botones.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); }); };
    botones.forEach(function (b, i) { b.addEventListener('click', function () { marca(i); elige(i); }); });
    return marca;
  }

  var angosta = matchMedia('(max-width: 699.9px)');
  // En móvil, «Cuida a tu equipo» y «Cómo entra» comparten el sitio. El alto es el del más largo: al tocar, la página no salta.
  var cuida = uno('#como-es');
  if (cuida) {
    var lados = todos('.b-marco>div', cuida);
    var lado = function (n) { lados.forEach(function (d, i) { d.classList.toggle('aqui', i === n); }); };
    var junta = function () { cuida.classList.toggle('toca', angosta.matches); uno('.b-fichas', cuida).hidden = !angosta.matches; };
    fichas(uno('.b-fichas', cuida), lado)(0);
    lado(0); junta();
    angosta.addEventListener('change', junta);
  }

  // El celular. En computador se queda fijo y su chat, un solo hilo, baja con la página ("vivo"); en la semana, su lista tampoco se mueve y la
  // página pasa de un momento a otro. Si no cabe al lado, la semana se toca
  // y el hilo se desliza hasta ese momento ("toca"); la pregunta lleva entonces su propio celular.
  var caja = uno('.b-pasos');
  if (!caja) return;
  var pasos = todos('.b-paso', caja), columna = uno('.b-texto', caja), cabeza = uno('.b-cabeza', caja), fijo = uno('.b-fijo', caja), hilo = uno('.b-hilo', fijo), rollo = uno('.b-rollo', hilo);
  var trozos = pasos.map(function (p) { return uno('.b-trozo', p); }), dias = todos('.b-dias span', fijo), reloj = uno('.b-reloj', fijo);
  var semana = uno('.b-semana', caja), panel = uno('.b-panel', semana), grupos = todos('.b-grupo', panel), cielos = todos('.b-cielo i', fijo);
  var mueve = !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window;
  // En una pantalla angosta o muy baja no cabe el celular al lado.
  var cabe = matchMedia('(min-width: 900px) and (min-height: 580px)'), ancho = innerWidth;
  // va: el momento que toca. vista: de dónde a dónde va el hilo mientras tanto, con ese chat entero a la vista; si no cabe, se recorre.
  // queda: a qué altura se para la lista de la semana. paso: lo que hay que bajar para cambiar de momento, más que un golpe de rueda (100 px).
  // baja: lo que hay del borde del celular a su hilo. libre: lo que dejan ver, en móvil, la cabecera, los botones y la barra de WhatsApp.
  var va = 0, vista = [], fin = 0, baja = 0, libre = { de: 0, a: 0 }, seVe = false, queda = 0, paso = 1, puesto = -1, lleva = desliza(hilo, 14);
  var grupo = uno('.b-fichas', cabeza), rotulo = uno('.b-rotulo', grupo), barra = uno('.wa-fijo'), techo = uno('.cabecera');
  var marca = fichas(grupo, function (i) { va = i + 1; marcaPaso(va); acerca(); mira(); });
  var entre = function (n, a, b) { return Math.min(b, Math.max(a, n)); };
  // En computador, cada momento de la lista es también un botón que lleva la página hasta él.
  var lugares = pasos.slice(1).map(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'b-ir'; b.setAttribute('aria-label', uno('.b-titulo', p).textContent.trim());
    b.addEventListener('click', function () { ve(i + 1); });
    p.appendChild(b);
    return b;
  });

  // Al girar la pantalla, el aviso de tamaño llega antes que reparte: entre los dos, nada está aún en su sitio.
  function listo() { return caja.classList.contains('vivo') === cabe.matches; }
  function mide() {
    var y = rollo.offsetTop, alto = hilo.clientHeight, asoma = alto;
    baja = 0;
    for (var e = hilo; e !== fijo; e = e.offsetParent) baja += e.offsetTop;
    // En una ventana baja, el celular sale cortado por abajo: cuenta lo que se ve.
    if (cabe.matches) { para(); asoma = Math.min(alto, innerHeight - 8 - parseFloat(getComputedStyle(fijo).top) - baja); } else despeja();
    fin = Math.max(0, y + rollo.offsetHeight + y - asoma);
    if (!cabe.matches) fin = Math.max(fin, y + rollo.lastChild.offsetTop - BORDE); // al tocarlo, también el último empieza arriba
    var alza = parseFloat(getComputedStyle(fijo).getPropertyValue('--alza')) || 0; // en la semana, el celular se mueve esto
    vista = trozos.map(function (t, i) {
      if (t.parentNode !== rollo) return { de: 0, a: 0 };
      var sube = y + t.offsetTop - BORDE, baja = y + t.offsetTop + t.offsetHeight - Math.min(i ? asoma - alza : asoma, alto - BORDE);
      var quieto = baja <= sube && !(mueve && cabe.matches); // cabe entero y nada lo hace bajar: se queda con su principio arriba
      var justo = i && cabe.matches && baja > sube && baja <= sube + BORDE; // cabe, pero sin sitio para el difuminado: se queda con su final a la vista
      return { de: entre(quieto ? sube : justo ? baja : Math.min(sube, baja), 0, fin), a: entre(Math.max(sube, baja), 0, fin) };
    });
    vista.forEach(function (p, i) { if (vista[i + 1]) p.a = Math.max(p.de, Math.min(p.a, vista[i + 1].de)); });
  }
  // La lista se para donde se vea entera: a la altura del celular o, en una ventana baja, con su título ya por encima. Se suelta a la vez que él.
  function para() {
    panel.style.setProperty('--abre', Math.max.apply(null, todos('.b-explica', panel).map(function (e) { return e.offsetHeight; })) + 7 + 'px');
    var alto = panel.offsetHeight, celular = fijo.offsetHeight, arriba = parseFloat(getComputedStyle(fijo).top);
    queda = Math.round(Math.min(arriba + Math.max(0, (celular - alto) / 2), innerHeight - 10 - alto));
    var titulo = uno('h2', cabeza), corte = techo.offsetHeight - titulo.offsetTop; // el título se ve entero o se esconde entero bajo la cabecera
    if (queda < corte) queda = Math.min(queda, corte - titulo.offsetHeight);
    var sobra = arriba + celular - queda - alto;
    panel.style.setProperty('--queda', queda + 'px');
    caja.style.setProperty('--suelta', Math.max(0, sobra) + 'px');
    caja.style.setProperty('--suelta-fijo', Math.max(0, -sobra) + 'px');
    paso = (semana.offsetHeight - alto) / 5.5;
  }
  // Lleva la página al medio de un momento de la lista; el primero, a cuando la lista se para.
  function ve(n, ya) { scrollTo({ top: Math.round(scrollY + semana.getBoundingClientRect().top - queda + (n > 1 ? n - .9 : 0) * paso), behavior: ya ? 'instant' : 'auto' }); }
  // Lo que queda libre para leer: debajo de los botones, si van encima del celular, y con el título sólo si así caben los seis.
  function despeja() {
    var b = barra && barra.getBoundingClientRect();
    libre.a = (b && b.width > innerWidth * .9 ? b.top : innerHeight) - 8;
    libre.de = techo.offsetHeight + 8;
    if (!angosta.matches) return;
    libre.de = parseFloat(getComputedStyle(grupo).top) + grupo.offsetHeight + 14;
    var largo = Math.max.apply(null, trozos.slice(1).map(function (t) { return t.offsetHeight; })), cabeTitulo = libre.a - libre.de - rotulo.offsetHeight >= largo;
    grupo.classList.toggle('con-titulo', cabeTitulo);
    if (cabeTitulo) libre.de += rotulo.offsetHeight;
  }
  // En móvil, la página se desliza lo justo para que el momento se lea entero; si no cabe, desde su principio.
  function acerca(ya) {
    despeja();
    var t = trozos[va], alto = fijo.getBoundingClientRect().top + baja, de = alto + rollo.offsetTop + t.offsetTop - vista[va].de, a = Math.min(de + t.offsetHeight, alto + hilo.clientHeight);
    var falta = Math.min(Math.max(0, a - libre.a), de - libre.de), borde = libre.de - 8;
    if (angosta.matches) { // que el texto del momento no quede con una línea a medias bajo los botones: o se ve, o se esconde del todo
      var texto = uno('.b-explica', pasos[va]).getBoundingClientRect(), sitio = pasos[va].getBoundingClientRect(), desde = grupo.classList.contains('con-titulo') ? texto.top : sitio.top;
      if (desde - falta < borde - 5 && texto.bottom - falta > borde) falta = Math.min(sitio.bottom - borde, Math.max(falta, de - libre.de));
    }
    falta = Math.round(falta);
    if (falta) scrollTo({ top: scrollY + falta, behavior: ya ? 'instant' : 'auto' });
  }
  // En computador, la semana empieza cuando su título llega a media ventana, y con la lista quieta cada "paso" es un momento.
  function mira(ya) {
    if (!listo()) return;
    var parte = 0, f = fijo.getBoundingClientRect();
    seVe = f.bottom > 0 && f.top < innerHeight;
    if (cabe.matches) {
      var falta = semana.getBoundingClientRect().top - innerHeight * .5;
      if (falta >= 0) { // la pregunta empieza a contar cuando el celular ya está quieto
        var bajado = Math.max(0, parseFloat(getComputedStyle(fijo).top) - columna.getBoundingClientRect().top);
        va = 0; parte = bajado / (bajado + falta || 1);
      } else {
        var anda = (queda - falta - innerHeight * .5) / paso;
        va = entre(Math.floor(anda + 1.4), 1, pasos.length - 1);
        parte = va > 1 ? anda + 1.4 - va : anda / .6;
      }
      marcaPaso(va);
    } else { // el que no cabe en el celular empieza por su principio y se recorre al bajar
      parte = (libre.de - BORDE - f.top - baja) / Math.max(1, Math.min(innerHeight * .3, vista[va].a - vista[va].de));
      grupo.classList.toggle('pega', grupo.getBoundingClientRect().top <= parseFloat(getComputedStyle(grupo).top) + .5);
    }
    lleva(vista[va].de + (vista[va].a - vista[va].de) * entre(parte, 0, 1), fin, ya === true || !mueve);
  }
  function marcaPaso(n) {
    if (n === puesto) return;
    puesto = n;
    pasos.forEach(function (p, i) { p.classList.toggle('aqui', i === n); });
    lugares.forEach(function (b, i) { b.setAttribute('aria-current', i + 1 === n); });
    grupos[1].classList.toggle('baja', grupos[0].contains(pasos[n]));
    fijo.classList.toggle('con-cielo', n > 0);
    cielos.forEach(function (c) { c.classList.toggle('va', c.dataset.cielo === pasos[n].dataset.cielo); });
    dias.forEach(function (d, i) { d.classList.toggle('va', pasos[n].dataset.dias.indexOf(i + 1) > -1); });
    reloj.textContent = pasos[n].dataset.hora;
    if (n) rotulo.textContent = uno('.b-titulo', pasos[n]).lastChild.textContent.trim();
  }
  function reparte(gira) {
    var vivo = cabe.matches, n = seVe ? va : -1;
    caja.classList.toggle('vivo', vivo);
    caja.classList.toggle('toca', !vivo);
    grupo.hidden = vivo;
    lugares.forEach(function (b) { b.hidden = !vivo; });
    trozos.forEach(function (t, i) { if (vivo || i) rollo.appendChild(t); else pasos[0].insertBefore(t, pasos[0].firstChild); });
    if (!vivo) { va = va || 1; marca(va - 1); marcaPaso(va); }
    ajusta();
    if (gira && n > 0) vuelve(n);
  }
  // Al girar una tableta con el celular a la vista, el chat se queda en su momento: la página va hasta él.
  function vuelve(n) {
    if (cabe.matches) ve(n, true); else acerca(true);
    mira(true);
  }
  function ajusta() {
    if (!listo()) return;
    ancho = innerWidth; mide(); mira(true);
  }
  if (mueve) {
    // El celular se despliega al llegar.
    caja.parentNode.classList.add('anima');
    var abre = new IntersectionObserver(function (v) { v.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('abierto'); abre.unobserve(x.target); } }); }, { threshold: .12 });
    todos('.b-despliega', caja).forEach(function (e) { abre.observe(e); });
  }
  reparte();
  cabe.addEventListener('change', reparte);
  addEventListener('scroll', mira, { passive: true });
  // En un teléfono, al esconderse la barra del navegador sólo cambia el alto: el hilo sigue su camino.
  addEventListener('resize', function () { if (cabe.matches || innerWidth !== ancho) ajusta(); });
  if (document.fonts) document.fonts.ready.then(ajusta);
})();
