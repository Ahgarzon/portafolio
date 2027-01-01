// ZOSA. Sin esto la página se lee completa; esto sólo agrega comodidades.
(function () {
  'use strict';
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  function todos(sel, base) { return Array.prototype.slice.call((base || document).querySelectorAll(sel)); }

  // Origen: si el enlace trae etiqueta, el mensaje de WhatsApp dice de dónde viene la persona. La cita también.
  // El enlace va así: /zosa/zosasell/?utm_source=instagram&utm_campaign=tiendas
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

  // En el Inicio, la barra de WhatsApp espera a que el botón principal ya no se vea.
  var arriba = document.querySelector('.titular .boton');
  if (arriba && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (v) {
      document.documentElement.classList.toggle('wa-espera', v[v.length - 1].isIntersecting);
    }, { rootMargin: '-64px 0px 0px' }).observe(arriba);
  }

  // Menú del celular: se cierra al elegir una parte, con Escape o cuando el foco pasa a otro sitio de la página.
  todos('.menu-celular').forEach(function (menu) {
    todos('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.open = false; }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    // Safari no da el foco a un enlace al tocarlo: ahí no hay destino, y el menú espera a que el toque funcione.
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
  });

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

  // Formulario de «A la medida»: junta las respuestas y abre WhatsApp con el mensaje escrito.
  // No llama a ningún servidor ni guarda nada. El origen ya viene puesto en el enlace (arriba).
  var formulario = document.getElementById('formulario');
  if (formulario) {
    var ficha = formulario.querySelector('form'), campos = todos('textarea', ficha);
    var salida = ficha.querySelector('.formulario-hecho a'), hecho = ficha.querySelector('.formulario-hecho span'), saludo = salida.href;
    var avisar = function (c, falta) {
      if (!c.required) return;
      if (falta) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
      document.getElementById(c.getAttribute('aria-describedby')).textContent = falta ? ficha.dataset.falta : '';
    };
    campos.forEach(function (c) {
      c.addEventListener('input', function () { if (c.value.trim()) avisar(c, false); hecho.hidden = salida.hidden = true; });
    });
    ficha.addEventListener('submit', function (e) {
      e.preventDefault();
      var vacios = campos.filter(function (c) { var falta = c.required && !c.value.trim(); avisar(c, falta); return falta; });
      if (vacios.length) { vacios[0].focus(); return; }
      salida.href = saludo + encodeURIComponent(campos.map(function (c) {
        // Un emoji cortado por el límite de letras no se puede poner en un enlace.
        var v = c.value.trim().replace(/[\ud800-\udbff](?![\udc00-\udfff])/g, '');
        return v ? '\n\n*' + c.dataset.rotulo + ':* ' + v : '';
      }).join(''));
      hecho.hidden = salida.hidden = false;
      salida.click();
    });
    formulario.hidden = false;
    if (location.hash === '#formulario') formulario.scrollIntoView();
  }
})();
