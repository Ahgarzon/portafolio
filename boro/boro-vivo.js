// Boro por capas: respira, parpadea, mira, saluda, trabaja y mueve la boca con su voz. Sólo mueve «transform» y «opacity».
// const boro = ponBoro(document.querySelector('.boro'));  boro.saluda() (gesto corto) · boro.trabaja(true|false) · boro.mira(-1…1) · boro.habla(audio, curva)
const CAPAS = { tronco: [0, 21, 1023, 1515], izq: [15, 603, 226, 405], der: [784, 603, 223, 407], cabeza: [264, 49, 493, 391], boca: [415, 282, 213, 118], dientes: [477, 268, 87, 67], ojos: [415, 131, 213, 55] };
const GIRO = { izq: [180, 652], der: [844, 652], cabeza: [518, 414], boca: [521, 282] }, CARA = ['boca', 'dientes', 'ojos'];
export function ponBoro(sitio, carpeta = 'assets/') {
  const capa = {}, quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const cara = document.createElement('span'); cara.className = 'boro-cara';
  const pon = (n, padre, [x, y, w, h], [px, py, pw, ph]) => {
    const i = new Image(); i.src = `${carpeta}boro-${n}.webp`; i.alt = ''; i.decoding = 'async'; i.draggable = false; i.className = 'boro-capa';
    Object.assign(i.style, { left: (x - px) / pw * 100 + '%', top: (y - py) / ph * 100 + '%', width: w / pw * 100 + '%', height: h / ph * 100 + '%' });
    if (GIRO[n]) i.style.transformOrigin = `${(GIRO[n][0] - x) / w * 100}% ${(GIRO[n][1] - y) / h * 100}%`;
    capa[n] = i; padre.append(i); return i;
  };
  const todo = [0, 0, 1024, 1536], fijo = document.createElement('span'); fijo.className = 'boro-capas';
  pon('tronco', fijo, CAPAS.tronco, todo);
  pon('izq', fijo, CAPAS.izq, todo); pon('der', fijo, CAPAS.der, todo);
  const [hx, hy, hw, hh] = CAPAS.cabeza; Object.assign(cara.style, { left: hx / 10.24 + '%', top: hy / 15.36 + '%', width: hw / 10.24 + '%', height: hh / 15.36 + '%', transformOrigin: `${(518 - hx) / hw * 100}% ${(414 - hy) / hh * 100}%` });
  fijo.append(cara); pon('cabeza', cara, CAPAS.cabeza, CAPAS.cabeza); for (const n of CARA) pon(n, cara, CAPAS[n], CAPAS.cabeza);
  capa.ojos.style.opacity = capa.boca.style.opacity = capa.dientes.style.opacity = 0;

  let visto = true, vive = false, t0 = 0, saludo = -9, labor = false, giro = 0, meta = 0, abre = 0, sonido = null, curva = '';
  function pinta(t, { boca = 0, gesto = 9, trabaja = false, gaze = 0, calma = false } = {}) {
    const g = Math.min(1, Math.max(0, gesto / 1.5)), ola = g < 1 ? Math.sin(Math.PI * g) ** 1.4 : 0;
    const aire = calma ? 0 : Math.sin(t * 1.6) * 1.3, der = ola * -8 + (trabaja ? -5 - Math.sin(t * 6.3) * 1.6 : calma ? 0 : Math.sin(t * .7) * .65);
    const izq = ola * 8 + (trabaja ? 5 + Math.sin(t * 6.3 + 1.7) * 1.6 : calma ? 0 : -Math.sin(t * .7) * .65);
    const cabeza = gaze * 2.4 + (calma ? 0 : Math.sin(t * .45) * .5) - ola * 3.5, ciclo = t % 5.3;
    const ojo = !calma && ciclo > 4.95 && ciclo < 5.15 ? Math.sin((ciclo - 4.95) / .2 * Math.PI) : 0;
    cara.style.transform = `translateY(${(aire / hh * 100).toFixed(3)}%) rotate(${cabeza.toFixed(3)}deg)`;
    capa.izq.style.transform = `rotate(${izq.toFixed(2)}deg)`; capa.der.style.transform = `rotate(${der.toFixed(2)}deg)`;
    capa.ojos.style.opacity = ojo > .35 ? 1 : 0;
    const b = Math.min(1, Math.max(0, boca)); capa.boca.style.opacity = b > .035 ? Math.min(1, b * 6) : 0; capa.dientes.style.opacity = capa.boca.style.opacity;
    capa.boca.style.transform = `scaleY(${(.72 + .28 * b ** .65).toFixed(3)})`;
  }
  function paso(ms) {
    if (!vive) return; const t = (ms - t0) / 1000;
    if (sonido) { const k = Math.floor(sonido.currentTime / .05), v = (curva[k] || 0) / 9; abre += (v - abre) * .55; if (sonido.paused || sonido.ended) { sonido = null; } } else abre *= .6;
    giro += (meta - giro) * .08; pinta(t, { boca: abre, gesto: t - saludo, trabaja: labor, gaze: giro }); requestAnimationFrame(paso);
  }
  const ajusta = () => { const debe = visto && !document.hidden && (!quieto.matches || !!sonido); if (debe && !vive) { vive = true; requestAnimationFrame((ms) => { if (!t0) t0 = ms; paso(ms); }); } else if (!debe) { vive = false; pinta(0, { calma: true }); } };
  if (window.IntersectionObserver) new IntersectionObserver(([e]) => { visto = e.isIntersecting; ajusta(); }, { rootMargin: '80px' }).observe(sitio);
  document.addEventListener('visibilitychange', ajusta); quieto.addEventListener?.('change', ajusta);
  const lista = Promise.all(Object.values(capa).map((i) => i.decode ? i.decode().catch(() => {}) : 0)).then(() => { if (capa.tronco.naturalWidth && capa.cabeza.naturalWidth) { sitio.append(fijo); sitio.classList.add('vivo'); ajusta(); } });
  return { lista, pinta, saluda() { saludo = (performance.now() - t0) / 1000; }, trabaja(si) { labor = si; }, mira(x) { meta = Math.max(-1, Math.min(1, x)); }, habla(audio, c) { sonido = audio; curva = c; ajusta(); audio.addEventListener('ended', () => setTimeout(ajusta, 300), { once: true }); } };
}
