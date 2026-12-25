// Boro en la página. De frente es una sola imagen que habla sólo con la boca, igual que en su aplicación.
// En las escenas grandes tampoco se mueve él: cambian la luz que le da, el brillo de su armadura y la distancia con el fondo.
// Si el equipo no puede, o la persona pide poco movimiento, queda la imagen de siempre.
const S = Math.sin, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// boca.webp trae sus posiciones, de cerrada a abierta, una debajo de otra. Sólo tapa lo que cambia: el hocico y los dientes nunca se mueven.
const POSICIONES = 14;
export function ponBoca(sitio, carpeta = 'assets/') {
  const lienzo = document.createElement('canvas'), x = lienzo.getContext('2d'), tira = new Image(); let audio = null, curva = '', abre = 0, t = 0, antes = 0, anda = false;
  lienzo.className = 'boca'; lienzo.setAttribute('aria-hidden', 'true');
  tira.onload = () => { lienzo.width = tira.naturalWidth; lienzo.height = tira.naturalHeight / POSICIONES; sitio.append(lienzo); empieza(); };
  const carga = () => { if (!quieto.matches && !tira.src) tira.src = carpeta + 'boca.webp'; };
  if (document.readyState === 'complete') carga(); else addEventListener('load', carga, { once: true });
  const pinta = (k, fuerza) => { if (k < 1 || k >= POSICIONES || fuerza <= 0) return; const { width: w, height: h } = lienzo; x.globalAlpha = fuerza; x.drawImage(tira, 0, k * h, w, h, 0, 0, w, h); };
  const punto = (i) => parseInt(curva[i] || '0', 36) / 35; // qué tanto abre, cuarenta veces por segundo
  function cuadro(ms) {
    const suena = audio && !audio.paused && !audio.ended && audio.readyState > 2; let meta = 0;
    if (suena) {
      // el tiempo del audio llega a saltos en algunos equipos: se sigue con el reloj y se corrige de a poco
      const real = audio.currentTime; t += Math.min((ms - antes) / 1000, .1); t = Math.abs(real - t) > .09 ? real : t + (real - t) * .12;
      const k = t * 40, i = Math.floor(k); meta = mix(punto(i), punto(i + 1), k - i);
    }
    antes = ms; abre += (meta - abre) * (suena ? .75 : .4); x.clearRect(0, 0, lienzo.width, lienzo.height);
    if (abre > .01) { const n = abre * (POSICIONES - 1), k = Math.floor(n); pinta(k, 1); pinta(k + 1, n - k); }
    if (audio && !audio.ended && !audio.paused || abre > .01) requestAnimationFrame(cuadro); else { anda = false; abre = 0; }
  }
  const empieza = () => { if (anda || !audio || !tira.naturalWidth) return; anda = true; antes = performance.now(); t = audio.currentTime; requestAnimationFrame(cuadro); };
  return (sonido, c) => { audio = sonido; curva = c; carga(); empieza(); };
}

// las medidas de cada imagen de las escenas
const ESCENA = { ideas: [1122, 1402], noche: [1122, 1402], tierra: [1122, 1402] };
let M = null, motor = null, apagado = false, densidad = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.5); const vivos = [], pedidas = {};
const prende = () => motor ||= import('./boro-motor.js').then((m) => { M = new m.Motor(); M.c.addEventListener('webglcontextlost', apaga); }).catch(() => { apagado = true; });
const pide = (n, url, w, h) => pedidas[n] ||= M.carga(n, url, w, h);
function apaga() { apagado = true; for (const v of vivos) { v.lienzo?.remove(); v.padre.classList.remove('vivo'); v.puesto = false; } }

// un solo reloj para todas: unas treinta veces por segundo, y sólo lo que está a la vista
let anda = false, antes = 0, cuenta = 0, suma = 0; const inicio = performance.now(), mira = [0, 0, 0, 0];
addEventListener('pointermove', (e) => { mira[2] = e.clientX / innerWidth * 2 - 1; mira[3] = e.clientY / innerHeight * 2 - 1; }, { passive: true });
function reloj(ms) {
  const ver = vivos.filter((v) => v.puesto && v.visto); if (apagado || document.hidden || !ver.length) { anda = false; antes = 0; return; }
  requestAnimationFrame(reloj); const d = ms - antes; if (antes && d < 30) return;
  if (antes && d < 1500 && ++cuenta) { suma += d; if (cuenta === 18) { const media = suma / cuenta; cuenta = suma = 0; if (media > 85) { if (densidad > .8) densidad *= .7; else return apaga(); } } }
  antes = ms; mira[0] += (mira[2] - mira[0]) * .09; mira[1] += (mira[3] - mira[1]) * .09;
  for (const v of ver) v.dibuja((ms - inicio) / 1000);
}
const despierta = () => { if (!anda && !apagado && !document.hidden && vivos.some((v) => v.puesto && v.visto)) { anda = true; antes = 0; requestAnimationFrame(reloj); } };
document.addEventListener('visibilitychange', despierta);

// img: la foto fija de la escena. En pantallas anchas el cierre usa un planeta más largo.
export function ponEscena(img, pose, carpeta = 'assets/') {
  if (quieto.matches || !window.IntersectionObserver) return;
  const marco = img.closest('picture') || img, padre = marco.parentElement, [W, H] = ESCENA[pose], v = { padre }; let ancha = false; vivos.push(v);
  v.dibuja = (t) => {
    const a = img.getBoundingClientRect(); if (!a.width) return; const w = img.offsetWidth, h = img.offsetHeight, LW = Math.max(1, Math.round(w * densidad)), LH = Math.max(1, Math.round(h * densidad)), e = LW / w;
    if (v.lienzo.width !== LW || v.lienzo.height !== LH) { v.lienzo.width = LW; v.lienzo.height = LH; } M.prepara(LW, LH);
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((x) => parseFloat(x) / 100), F = M.t[pose + '-f'], k = Math.max(w / F.w, h / F.h) * 1.03, x = (w - F.w * k) * px, y = (h - F.h * k) * py, baja = lim((a.top + a.height / 2) / innerHeight * 2 - 1, -1.2, 1.2);
    // el fondo y Boro se corren distinto: se ve la distancia entre los dos. m: aumento, y dónde queda la esquina
    const z = ancha ? k * .78463 : k, corre = ancha ? 919.83 * k : 0;
    M.pieza({ t: pose + '-f', m: [k * e, (x - mira[0] * 9) * e, (y + baja * 16) * e], espejo: true, nitidez: .15 });
    M.pieza({ t: pose, rel: pose + '-r', m: [z * e, (x + corre + mira[0] * 7) * e, (y - baja * 10) * e], luz: [mix(-1, 1, (S(t * .55) + 1) / 2), -.6, .5], borde: [.06, .2, .36], pulso: .16 + .08 * S(t * 2.7), halo: 1, nitidez: .4, onda: [.35, .94, mix(-300, H + 700, t * .16 % 1), 130] });
    M.copia(v.x);
  };
  const carga = async () => {
    await prende(); if (apagado) return;
    ancha = /-ancha/.test(img.currentSrc); const chica = !ancha && img.getBoundingClientRect().width * densidad < 860 ? '-c' : '', a = carpeta + 'vivo-' + pose;
    try { await Promise.all([pide(pose, a + chica + '.webp', W, H), pide(pose + '-r', a + '-r.webp', W, H), ancha ? pide(pose + '-f', a + '-ancha.webp', 1800, 1100) : pide(pose + '-f', a + '-f' + chica + '.webp', W, H)]); } catch { return; }
    if (apagado) return;
    // hasta el primer cuadro se ve la imagen fija
    v.lienzo = document.createElement('canvas'); v.lienzo.className = img.className + ' lienzo'; v.lienzo.setAttribute('aria-hidden', 'true'); v.x = v.lienzo.getContext('2d'); marco.after(v.lienzo); v.puesto = true; v.dibuja((performance.now() - inicio) / 1000); padre.classList.add('vivo'); despierta();
  };
  const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cerca.disconnect(); carga(); } }, { rootMargin: '120% 0px' }); cerca.observe(marco);
  new IntersectionObserver(([e]) => { v.visto = e.isIntersecting; despierta(); }, { rootMargin: '40px' }).observe(marco);
}
