// La portada del Inicio, en movimiento: el señor camina, las luces del camino vienen hacia atrás y la meta late al fondo.
// La imagen fija carga primero y se queda debajo. Esto llega cuando la página ya está lista; si algo falla, no se nota.
// Arranca sola, también con «reducir movimiento». Con ahorro de datos se queda la imagen fija y no se descarga nada.
(function () {
  'use strict';
  var caja = document.querySelector('.portada-viva'), dibujo = caja && caja.querySelector('picture');
  if (!dibujo || !window.fetch || !window.ResizeObserver) return;
  var CICLO = 1.2;   // segundos en dar dos pasos
  var CADA = 3;      // de luz a luz, lo que se avanza en tres ciclos
  var movil = matchMedia('(max-width: 899.9px)'), red = navigator.connection || {};
  var turno = 0, escena = null, visible = true, cuadro = 0, pausa = 0, antes = 0, tiempo = 0, marcha = 0;

  function crear(tipo, clase, padre) { var e = document.createElement(tipo); e.className = clase; padre.appendChild(e); return e; }
  function imagen(ruta) { var i = new Image(); i.alt = ''; i.src = ruta; return i.decode().then(function () { return i; }); }

  function cargar() {
    var mio = ++turno;
    quitar();
    if (red.saveData) return;
    var ruta = caja.dataset.piezas + (movil.matches ? 'movil' : 'pc');
    Promise.all([fetch(ruta + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }), imagen(ruta + '-fondo.webp'), imagen(ruta + '-paso.webp')])
      .then(function (p) { if (mio === turno) montar(p[0], p[1], p[2]); }).catch(function () { /* se queda la imagen fija */ });
  }
  function quitar() {
    parar();
    if (escena) escena.capa.remove();
    escena = null;
  }

  // De abajo arriba: el fondo sin el señor, las luces, la estrella y el señor. Va dentro de <picture>, debajo de los velos.
  function montar(datos, fondo, paso) {
    var capa = crear('div', 'viva-capa', dibujo);
    fondo.className = 'viva-fondo'; capa.appendChild(fondo);
    var sombra = crear('canvas', 'viva-sombra', capa), luces = crear('canvas', 'viva-luces', capa), estrella = crear('div', 'viva-estrella', capa), senor = crear('canvas', 'viva-senor', capa);
    crear('i', '', estrella);
    // Entre luz y luz, el camino se atenúa un poco: una línea por grosor. No cambia, así que va en su lienzo y se pinta una vez.
    var sombras = {};
    datos.bordes.forEach(function (b) {
      for (var i = 1; i < b.length; i++) {
        var k = Math.round(Math.log2(b[i][3] / 0.75) * 2), s = sombras[k] = sombras[k] || { grosor: b[i][3], linea: new Path2D() };
        s.linea.moveTo(b[i - 1][0], b[i - 1][1]); s.linea.lineTo(b[i][0], b[i][1]);
      }
    });
    escena = { datos: datos, capa: capa, fondo: fondo, paso: paso, hechos: [], sombra: sombra, luces: luces, estrella: estrella, senor: senor, sombras: Object.values(sombras) };
    tiempo = marcha = 0;
    medir();
    requestAnimationFrame(function () { capa.classList.add('lista'); });
    seguir();
  }

  // Coloca todo donde la imagen fija lo tiene: la imagen cubre la pantalla, centrada y apoyada abajo.
  function medir() {
    if (!escena) return;
    var d = escena.datos, W = dibujo.clientWidth, H = dibujo.clientHeight, e = Math.max(W / d.ancho, H / d.alto), ox = (W - d.ancho * e) / 2, oy = H - d.alto * e, dpr = window.devicePixelRatio || 1;
    function lienzo(c, x0, y0, x1, y1, densidad) { // en píxeles enteros, y se dibuja con las medidas de la imagen
      x0 = Math.max(0, Math.floor(ox + x0 * e)); y0 = Math.max(0, Math.floor(oy + y0 * e)); x1 = Math.min(W, Math.ceil(ox + x1 * e)); y1 = Math.min(H, Math.ceil(oy + y1 * e));
      c.width = Math.max(1, Math.round((x1 - x0) * densidad)); c.height = Math.max(1, Math.round((y1 - y0) * densidad));
      c.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + (x1 - x0) + 'px;height:' + (y1 - y0) + 'px';
      var p = c.getContext('2d'); p.setTransform(e * densidad, 0, 0, e * densidad, (ox - x0) * densidad, (oy - y0) * densidad); p.imageSmoothingQuality = 'high';
    }
    var f = d.fondo, s = d.persona, x0 = 1e9, y0 = 1e9, x1 = 0;
    d.bordes.forEach(function (b) { b.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); }); });
    escena.fondo.style.cssText = 'left:' + (ox + f[0] * e) + 'px;top:' + (oy + f[1] * e) + 'px;width:' + f[2] * e + 'px;height:' + f[3] * e + 'px';
    [escena.sombra, escena.luces].forEach(function (c) { lienzo(c, x0 - 20, y0 - 8, x1 + 20, d.alto, Math.min(dpr, 1.5)); });
    var o = escena.sombra.getContext('2d'); o.strokeStyle = 'rgba(44,24,14,.34)';
    escena.sombras.forEach(function (s) { o.lineWidth = s.grosor * 2.2; o.stroke(s.linea); });
    lienzo(escena.senor, s[0], s[1], s[0] + s[2], s[1] + s[3], Math.min(dpr, 2));
    escena.hechos = []; // los cuadros del paso, a esta medida
    escena.estrella.style.cssText = 'left:' + (ox + d.estrella[0] * e) + 'px;top:' + (oy + d.estrella[1] * e) + 'px';
    pintar();
  }

  // Traza el camino entre dos distancias, con los extremos exactos: la luz se desliza, no salta de punto en punto.
  function tramo(p, b, desde, hasta) {
    var i = 1, q = function (i, s) { var u = b[i - 1], v = b[i], k = (s - u[2]) / (v[2] - u[2]); return [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]; }, x;
    while (i < b.length - 1 && b[i][2] < desde) i++;
    p.beginPath(); x = q(i, desde); p.moveTo(x[0], x[1]);
    while (i < b.length - 1 && b[i][2] < hasta) { p.lineTo(b[i][0], b[i][1]); i++; }
    x = q(i, hasta); p.lineTo(x[0], x[1]);
    return b[i][3];
  }
  // Cada luz son capas, de la cola entera y dorada a la cabeza corta y casi blanca: [parte de la cola, grosor, color].
  var CAPAS = [[0.30, 8, 'rgba(255,150,48,.10)'], [0.16, 5, 'rgba(255,176,80,.16)'], [1, 1.5, 'rgba(255,190,92,.34)'], [0.72, 1.7, 'rgba(255,202,112,.36)'], [0.46, 1.9, 'rgba(255,218,146,.42)'], [0.26, 2, 'rgba(255,230,178,.46)'], [0.13, 2.1, 'rgba(255,240,206,.46)'], [0.05, 2.1, 'rgba(255,250,234,.5)']];

  function pintar() {
    var d = escena.datos, p = escena.luces.getContext('2d'), entre = d.ciclo * CADA, cola = entre * 0.62;
    p.save(); p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, escena.luces.width, escena.luces.height); p.restore();
    p.lineCap = p.lineJoin = 'round';
    d.bordes.forEach(function (b) {
      var cerca = b[0][2], lejos = b[b.length - 1][2];
      // El suelo se mueve lo mismo que retrocede el pie apoyado: a la altura del señor, la luz va a su paso.
      for (var s = cerca - cola + entre - ((tiempo * d.ciclo + cerca - cola) % entre + entre) % entre; s < lejos; s += entre) {
        p.globalAlpha = Math.min(1, (lejos - s) / 1.2); // nace apagada, junto a la ciudad
        for (var n = 0; n < CAPAS.length; n++) {
          var hasta = Math.min(lejos, s + cola * CAPAS[n][0]), desde = Math.max(cerca, s);
          if (hasta <= desde || (n % 2 && s > 5)) continue; // lejos mide un píxel: con la mitad de las capas basta
          p.strokeStyle = CAPAS[n][2];
          p.lineWidth = tramo(p, b, desde, hasta) * CAPAS[n][1];
          p.stroke();
        }
      }
    });
    p.globalAlpha = 1;
    // El señor. Cada cuadro se ajusta a la medida de la pantalla la primera vez; después solo se copia.
    var i = Math.floor(tiempo * d.cuadros + 0.001) % d.cuadros, q = escena.senor.getContext('2d'), hecho = escena.hechos[i];
    if (!hecho) {
      var s = d.persona, r;
      hecho = escena.hechos[i] = document.createElement('canvas'); hecho.width = escena.senor.width; hecho.height = escena.senor.height;
      r = hecho.getContext('2d'); r.setTransform(q.getTransform()); r.imageSmoothingQuality = 'high';
      r.drawImage(escena.paso, (i % d.columnas) * s[2], Math.floor(i / d.columnas) * s[3], s[2], s[3], s[0], s[1], s[2], s[3]);
    }
    q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(hecho, 0, 0); q.restore();
  }

  function andar(t) {
    var dt = Math.min(0.1, (t - antes) / 1000);
    antes = t;
    marcha = Math.min(1, marcha + dt / 0.9); // arranca poco a poco
    tiempo += dt * marcha / CICLO;
    pintar();
    pausa = setTimeout(pedir, 24); // 30 por segundo: los fotogramas de en medio ni se piden
  }
  function pedir() { cuadro = requestAnimationFrame(andar); }
  function parar() { cancelAnimationFrame(cuadro); clearTimeout(pausa); cuadro = pausa = 0; }
  // Se para con la pestaña oculta o la portada fuera de la vista.
  function seguir() {
    if (!escena) return;
    var va = visible && !document.hidden;
    escena.capa.classList.toggle('parada', !va);
    parar();
    if (va) { antes = performance.now(); pedir(); }
  }

  document.addEventListener('visibilitychange', seguir);
  new IntersectionObserver(function (v) { visible = v[v.length - 1].isIntersecting; seguir(); }).observe(dibujo);
  new ResizeObserver(medir).observe(dibujo);
  movil.addEventListener('change', cargar);
  function empezar() { (window.requestIdleCallback || setTimeout)(cargar); }
  if (document.readyState === 'complete') empezar(); else addEventListener('load', empezar);
})();
