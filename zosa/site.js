// ZOSA. Sin esto la página se lee completa; esto sólo agrega comodidades.
(function () {
  'use strict';
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  function todos(sel, base) { return Array.prototype.slice.call((base || document).querySelectorAll(sel)); }

  // Pauta: a quien llega por un anuncio, el mensaje de WhatsApp le dice de dónde viene. La cita también.
  // El enlace del anuncio va así: /zosa/zosasell/?utm_source=instagram&utm_campaign=tiendas
  // La persona lee esa etiqueta en su propio mensaje: que sea corta y se entienda.
  var REDES = { ig: 'Instagram', instagram: 'Instagram', fb: 'Facebook', facebook: 'Facebook', tiktok: 'TikTok', google: 'Google' };
  var DATOS = ['utm_source', 'utm_campaign', 'utm_content'], viene = [];
  var limpio = function (v) {
    if (!v || v.indexOf('{') > -1) return ''; // un comodín que la red no cambió
    return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30).replace(/^-|-$/g, '');
  };
  try {
    var q = new URLSearchParams(location.search);
    viene = DATOS.map(function (k) { return limpio(q.get(k)); });
    if (viene.join('')) sessionStorage.setItem('zosa-viene', viene.join('|'));
    else viene = (sessionStorage.getItem('zosa-viene') || '').split('|');
  } catch (e) { /* sin memoria del navegador, sirve sólo en esta página */ }
  // Si el enlace llegó sin etiqueta, al menos se sabe desde qué app lo abrieron.
  if (!viene.join('')) viene = [/Instagram/.test(navigator.userAgent) ? 'instagram' : /FBA[NV]/.test(navigator.userAgent) ? 'facebook' : ''];
  if (viene.join('')) {
    var cual = viene.slice(1).filter(Boolean).join(' ');
    var vi = 'los vi en ' + (REDES[viene[0]] || viene[0] || 'un anuncio') + (cual ? ' (' + cual + ')' : '') + '. ';
    // Va después del saludo y no al final: varios mensajes terminan en blanco para que la persona escriba.
    todos('a[href^="https://api.whatsapp.com/"]').forEach(function (a) {
      var p = a.href.split('&text=');
      a.href = p[0] + '&text=' + encodeURIComponent(decodeURIComponent(p[1]).replace(/^Hola ZOSA, (.)/, function (x, letra) { return 'Hola ZOSA, ' + vi + letra.toUpperCase(); }));
    });
    // La agenda guarda la etiqueta en la cita. Sólo la ve quien la recibe.
    var etiqueta = DATOS.map(function (k, i) { return viene[i] ? k + '=' + viene[i] : ''; }).filter(Boolean).join('&');
    todos('a[href^="https://cal.com/"]').forEach(function (a) { a.href += '?' + etiqueta; });
  }

  // El botón de la cabecera se enciende cuando el botón principal ya no se ve.
  var arriba = document.querySelector('.titular .boton, .p-portada .boton'), fijo = document.querySelector('.cabecera-wa');
  if (arriba && fijo && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (v) { fijo.classList.toggle('encendido', !v[0].isIntersecting); }, { rootMargin: '-64px 0px 0px' }).observe(arriba);
  }

  // Menú del celular: se cierra al elegir una parte o con Escape.
  todos('.menu-celular').forEach(function (menu) {
    todos('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.open = false; }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  });

  // Portada: la frase que se toca abre su sistema. En celular también se desliza.
  var escenario = document.getElementById('escenario');
  if (escenario) {
    var tira = document.getElementById('escenas'), escenas = todos('.escena', tira), frases = todos('#dichos a');
    var ancha = window.matchMedia('(min-width: 700px)'), activa = 0, destino = -1;

    var encender = function (i) {
      activa = i;
      escenario.style.setProperty('--i', i);
      frases.forEach(function (a, n) { if (n === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      escenas.forEach(function (e, n) { e.classList.toggle('viva', n === i); });
      if (audio && !audio.paused) audio.pause();
    };
    var ir = function (i, suave) {
      encender(i);
      if (ancha.matches) return;
      destino = i;
      tira.scrollTo({ left: tira.clientWidth * i, behavior: suave && !quieto.matches ? 'smooth' : 'auto' });
      // Si el sistema quedó muy abajo, sube la lista para que se vea.
      if (suave && escenario.getBoundingClientRect().top > 120) escenario.scrollIntoView({ block: 'start', behavior: quieto.matches ? 'auto' : 'smooth' });
    };

    escenario.classList.add('con-js');
    frases.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); ir(i, true); }); });
    tira.addEventListener('touchstart', function () { destino = -1; }, { passive: true });
    tira.addEventListener('scroll', function () {
      if (ancha.matches) return;
      var i = Math.round(tira.scrollLeft / tira.clientWidth);
      if (destino === i) destino = -1;
      if (destino < 0 && i !== activa) encender(i);
    }, { passive: true });
    window.addEventListener('resize', function () { if (!ancha.matches) tira.scrollLeft = tira.clientWidth * activa; });
    // El enlace de un anuncio abre su frase: /zosa/?escena=telefono. En celular sube la lista, para que se vea cuál es;
    // en computador todo cabe junto al titular. También sirve /zosa/#telefono, que baja hasta el sistema.
    var pedida = ''; try { pedida = new URLSearchParams(location.search).get('escena') || ''; } catch (e) { /* abre la primera */ }
    escenas.forEach(function (e, i) {
      if ('#' + e.id !== location.hash && e.id !== pedida) return;
      ir(i, false);
      if (e.id === pedida && !ancha.matches) escenario.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  // La llamada: el texto sigue al audio.
  var audio = document.getElementById('audio'), oir = document.getElementById('oir');
  if (audio && oir) {
    var rotulo = oir.querySelector('.oir-texto'), nota = document.getElementById('oir-nota');
    var lineas = todos('.voz [data-t]'), escuchar = rotulo.textContent;
    var marcar = function (cual) { lineas.forEach(function (p, i) { p.classList.toggle('ahora', i === cual); }); };
    var parar = function () { rotulo.textContent = escuchar; marcar(-1); };

    oir.addEventListener('click', function () {
      if (!audio.paused) { audio.pause(); return; }
      rotulo.textContent = 'Cargando…'; nota.textContent = '';
      audio.play().then(function () { rotulo.textContent = 'Pausar'; })
        .catch(function (e) {
          if (e && e.name === 'AbortError') return; // la pausaron antes de que cargara
          parar();
          nota.textContent = 'El audio no cargó. Aquí mismo puedes leer lo que se dice en la llamada.';
        });
    });
    audio.addEventListener('pause', parar);
    audio.addEventListener('ended', function () { audio.currentTime = 0; oir.style.setProperty('--va', '0%'); });
    audio.addEventListener('timeupdate', function () {
      if (audio.duration) oir.style.setProperty('--va', (audio.currentTime / audio.duration * 100).toFixed(1) + '%');
      if (audio.paused) return;
      var cual = 0;
      lineas.forEach(function (p, i) { if (audio.currentTime >= Number(p.dataset.t)) cual = i; });
      marcar(cual);
    });
  }

  // A la medida: en celular empieza abierta la primera respuesta; en computador, todas.
  var dichos = todos('#frases details'), angosto = window.matchMedia('(max-width: 699px)');
  if (dichos.length) {
    var plegar = function () {
      dichos.forEach(function (d, i) {
        d.open = !angosto.matches || i === 0;
        // En computador no se pliegan: el teclado pasa directo al enlace de cada respuesta.
        d.querySelector('summary').tabIndex = angosto.matches ? 0 : -1;
      });
    };
    plegar();
    if (angosto.addEventListener) angosto.addEventListener('change', plegar);
  }

  // Cierre: la hora de quien está mirando.
  var reloj = document.getElementById('reloj');
  if (reloj) {
    var dar = function () {
      var f = new Date(), h = f.getHours(), m = f.getMinutes();
      reloj.querySelector('b').textContent = (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m;
      reloj.querySelector('span').textContent = h < 12 ? 'a. m.' : 'p. m.';
    };
    dar();
    reloj.hidden = false;
    setInterval(dar, 5000);
  }
})();
