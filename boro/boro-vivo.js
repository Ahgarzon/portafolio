// Boro vivo en la página: respira, parpadea, te sigue con la mirada, saluda, mueve los brazos y habla. Es la misma figura del video.
// ponBoro(sitio, carpeta) para el Boro de frente · ponEscena(imagen, pose, carpeta) para las escenas grandes.
// Si el equipo no puede, o la persona pide poco movimiento, queda la imagen de siempre.
import { Motor, junta, mueve, gira, crece } from './boro-motor.js';
const S = Math.sin, G = Math.PI / 180, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (x) => x * x * (3 - 2 * x), paso = (a, b, t) => lim((t - a) / (b - a)), mix = (a, b, x) => a + (b - a) * x;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
// dónde quedan su cabeza, su cuello, sus ojos, sus orejas y su pecho en cada imagen
const POSE = {
  frente: { w: 1024, h: 1536, cab: [518, 215, 250, 200], piv: [518, 392], ojos: [[446, 157, 22, 20], [599, 157, 22, 20]], ore: [[356, 128, 46, 54], [680, 128, 46, 54]], pecho: [518, 620, 330, 290] },
  ideas: { w: 1122, h: 1402, cab: [400, 530, 140, 115], piv: [440, 636], ojos: [[389, 513, 15, 13], [476, 503, 12, 12]], ore: [[293, 500, 32, 34], [500, 468, 22, 24]], pecho: [420, 740, 200, 170], mano: [[640, 830, 170, 110], [530, 800]], cola: [[110, 1030, 170, 140], [240, 1030]] },
  noche: { w: 1122, h: 1402, cab: [470, 590, 170, 145], piv: [500, 712], ojos: [[487, 561, 17, 15], [580, 574, 13, 13]], ore: [[363, 512, 40, 40], [596, 530, 26, 28]], pecho: [500, 800, 200, 170], cola: [[110, 930, 130, 110], [230, 950]] },
  tierra: { w: 1122, h: 1402, cab: [570, 420, 215, 175], piv: [592, 565], ojos: [[562, 364, 21, 18], [694, 380, 17, 17]], ore: [[430, 342, 46, 50], [745, 345, 32, 38]], pecho: [620, 760, 300, 270], cola: [[130, 1230, 260, 240], [330, 1250]] },
};
const parpadeo = (t) => { let c = 0; for (const m of [1.9, 4.6, 4.95]) { const d = t % 6.7 - m; if (d > 0 && d < .28) c = d < .09 ? d / .09 : 1 - (d - .09) / .19; } return suave(lim(c)); };
function figura(n, t, m, o) {
  const b = POSE[n], u = b.cab[2] / 215, r = S(t * 2.1), h = o.boca || 0, [cx, cy, rx, ry] = b.cab;
  const asas = [{ z: b.pecho, d: [2.6 * S(t * .95 + .6) * u, -2.4 * u * r], a: .6 * S(t * .95) * G, e: 1 + .012 * r }];
  if (b.mano) asas.push({ z: b.mano[0], p: b.mano[1], a: (mix(24, -7, o.llega ?? 1) + 4 * S(t * 1.7)) * G });
  if (b.cola) asas.push({ z: b.cola[0], p: b.cola[1], a: 7 * S(t * 1.6) * G });
  asas.push({ z: [cx, cy, rx * 1.62, ry * 1.62], p: b.piv, d: [5 * S(t * 1.1) * u, (-3.2 * r + 2.6 * S(t * 1.9 + 1) - 7 * h + (o.y || 0)) * u], a: ((o.g || 0) + 1.8 * S(t * .97 + 2) + 2.4 * h * S(t * 4.1)) * G });
  b.ore.forEach(([x, y, a, c], i) => asas.push({ z: [x, y, a * 1.5, c * 1.5], p: [x, y + c], a: 3.6 * Math.pow(Math.max(0, S(t * 1.5 + i * 2.1)), 14) * (i ? 1 : -1) * G }));
  const p = parpadeo(t), ola = t * .16 % 1;
  return { t: n, rel: n + '-r', m, cab: b.cab, ojos: b.ojos, asas, parpado: [p, p], giroC: [((o.cx || 0) + 9 * S(t * .85 + 1)) * u, ((o.cy || 0) + 4 * S(t * 1.3) - 8 * h) * u],
    luz: [mix(-1, 1, (S(t * .55) + 1) / 2), -.6, .5], borde: [.06, .2, .36], pulso: .16 + .08 * S(t * 2.7), halo: 1, nitidez: .4, alfa: o.alfa ?? 1, onda: [.35, .94, mix(-300, b.h + 700, ola), 130] };
}
const CODO = { izq: [196, 672], der: [840, 672] }, EJE = { izq: Math.atan2(292, -118), der: Math.atan2(292, 118) };
function deFrente(t, m, o) {
  const cuerpo = Object.assign(figura('frente', t, m, o), { t2: 'frente-b', b2: [370, 206, 296, 184], boca: o.boca || 0, caida: 16, bocaZ: [518, 296, 128, 74] });
  // los codos siguen al pecho
  const lleva = (p) => { let x = 0, y = 0; for (const a of cuerpo.asas) { const w = 1 - suave(paso(.38, 1, Math.hypot((p[0] - a.z[0]) / a.z[2], (p[1] - a.z[1]) / a.z[3]))); if (w <= 0) continue; const q = a.p || a.z, c = Math.cos(a.a || 0), s = S(a.a || 0), e = a.e || 1, dx = (p[0] - q[0]) * e, dy = (p[1] - q[1]) * e, v = a.d || [0, 0]; x += (q[0] + v[0] + c * dx - s * dy - p[0]) * w; y += (q[1] + v[1] + s * dx + c * dy - p[1]) * w; } return [p[0] + x, p[1] + y]; };
  const brazo = (l, ang, e) => { const c = CODO[l], f = EJE[l], q = lleva(c), vira = Math.cos(Math.PI * lim((Math.abs(ang) - 40) / 60)); return { ...cuerpo, t: 'frente-' + l, t2: null, boca: 0, rel: null, asas: [], ojos: [], giroC: [0, 0], caja: [m[0] * q[0] + m[4], m[3] * q[1] + m[5], m[0] * 430], m: junta(m, mueve(...q), gira(ang * G), gira(f), crece(e, e * vira), gira(-f), mueve(-c[0], -c[1])) }; };
  return [cuerpo, brazo('izq', o.bi, o.ei), brazo('der', o.bd, o.ed)];
}

let M = null, apagado = false, densidad = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.5); const vivos = [], pedidas = {};
const motor = () => { if (M || apagado) return M; try { M = new Motor(); M.c.addEventListener('webglcontextlost', apaga); } catch { apagado = true; } return M; };
const pide = (n, url, w, h) => pedidas[n] ||= M.carga(n, url, w, h);
function apaga() { apagado = true; for (const v of vivos) { v.lienzo?.remove(); v.sitio.classList.remove('vivo'); v.puesto = false; } }

// un solo reloj para todos: unas treinta veces por segundo, y sólo lo que está a la vista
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

// prende una figura cuando está por llegar a la pantalla; hasta el primer cuadro se ve la imagen fija
function cuida(v, marco) {
  vivos.push(v); v.lista = new Promise((bien) => { v.bien = bien; });
  if (quieto.matches || !window.IntersectionObserver) return v;
  const carga = async () => {
    if (!motor()) return; try { await v.carga(); } catch { return; } if (apagado) return;
    v.lienzo = document.createElement('canvas'); v.lienzo.className = v.clase; v.lienzo.setAttribute('aria-hidden', 'true'); v.x = v.lienzo.getContext('2d'); v.cuelga(v.lienzo); v.puesto = true; v.dibuja((performance.now() - inicio) / 1000); v.sitio.classList.add('vivo'); v.bien(); despierta();
  };
  const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cerca.disconnect(); carga(); } }, { rootMargin: '120% 0px' }); cerca.observe(marco);
  new IntersectionObserver(([e]) => { v.visto = e.isIntersecting; despierta(); }, { rootMargin: '40px' }).observe(marco);
  return v;
}
function medida(v, w, h) { const W = Math.max(1, Math.round(w * densidad)), H = Math.max(1, Math.round(h * densidad)); if (v.lienzo.width !== W || v.lienzo.height !== H) { v.lienzo.width = W; v.lienzo.height = H; } M.prepara(W, H); return W / w; }

export function ponBoro(sitio, carpeta = 'assets/') {
  const marco = sitio.parentElement; let abre = 0, sonido = null, curva = '', saludo = -9, labor = 0, ocupado = false, gesto = 0, bi = 0, bd = 0;
  const ahora = () => (performance.now() - inicio) / 1000;
  const v = cuida({ sitio, clase: 'boro-lienzo', cuelga: (c) => marco.append(c),
    carga: () => Promise.all([pide('frente', carpeta + 'vivo-frente.webp', 1024, 1536), pide('frente-izq', carpeta + 'vivo-frente-izq.webp', 1024, 1536), pide('frente-der', carpeta + 'vivo-frente-der.webp', 1024, 1536), pide('frente-r', carpeta + 'vivo-frente-r.webp', 1024, 1536), pide('frente-b', carpeta + 'vivo-frente-b.webp', 296, 184)]),
    dibuja(t) {
      const a = marco.getBoundingClientRect(), b = sitio.getBoundingClientRect(); if (!a.width || !b.width) return;
      if (sonido) { const k = sonido.currentTime / .05, i = Math.floor(k), q = mix(+curva[i] || 0, +curva[i + 1] || 0, k - i) / 9; abre += (lim(q * 1.15) - abre) * .7; if (sonido.paused || sonido.ended) sonido = null; } else abre *= .6;
      gesto += ((sonido ? 1 : 0) - gesto) * .09; labor += ((ocupado ? 1 : 0) - labor) * .12;
      const g = t - saludo, ola = suave(paso(0, .35, g)) * (1 - suave(paso(1.5, 2, g))), sube = Math.max(ola, 0);
      // al saludar levanta un brazo; al hablar abre los dos y los mueve con lo que dice
      const qi = 148 * sube + S(t * 13) * 10 * sube + gesto * (1 - sube) * (96 + 16 * S(t * 2.3) + 12 * abre) + 5 * S(t * 1.4) + labor * (26 + 9 * S(t * 7)), qd = -gesto * (100 + 14 * S(t * 2.6 + 1.2) + 12 * abre) - 5 * S(t * 1.4 + 1) - labor * (26 + 9 * S(t * 7 + 1.7));
      bi += (qi - bi) * .34; bd += (qd - bd) * .34;
      const e = medida(v, a.width, a.height), z = b.width / 1024 * e, m = [z, 0, 0, z, (b.left - a.left) * e, (b.top - a.top) * e];
      deFrente(t, m, { boca: abre, cx: mira[0] * 38 + gesto * 12 * S(t * 1.5), cy: mira[1] * 12 + labor * 20, g: -4 * ola + 3 * gesto * S(t * 1.9) + mira[0] * 2, y: labor * 8, bi, bd, ei: 1 + .14 * Math.max(sube, gesto), ed: 1 + .14 * gesto }).forEach((k) => M.pieza(k)); M.copia(v.x);
    } }, marco);
  return { lista: v.lista, saluda() { saludo = ahora(); }, trabaja(si) { ocupado = si; }, habla(audio, c) { sonido = audio; curva = c; despierta(); } };
}

// imagen: la foto fija de la escena. En pantallas anchas el cierre usa un planeta más largo.
export function ponEscena(img, pose, carpeta = 'assets/') {
  const marco = img.closest('picture') || img, padre = marco.parentElement; let llega = 0, ancha = false; const P = POSE[pose];
  const v = cuida({ sitio: padre, clase: img.className + ' lienzo', cuelga: (c) => marco.after(c),
    carga: () => {
      ancha = /-ancha/.test(img.currentSrc); const chica = !ancha && img.getBoundingClientRect().width * densidad < 860 ? '-c' : '', a = carpeta + 'vivo-' + pose;
      return Promise.all([pide(pose, a + chica + '.webp', P.w, P.h), pide(pose + '-r', a + '-r.webp', P.w, P.h), ancha ? pide(pose + '-f', a + '-ancha.webp', 1800, 1100) : pide(pose + '-f', a + '-f' + chica + '.webp', P.w, P.h)]);
    },
    dibuja(t) {
      const a = img.getBoundingClientRect(); if (!a.width) return; const w = img.offsetWidth, h = img.offsetHeight, e = medida(v, w, h), [px, py] = getComputedStyle(img).objectPosition.split(' ').map((x) => parseFloat(x) / 100);
      const T = M.t[pose + '-f'], k = Math.max(w / T.w, h / T.h) * 1.03, x = (w - T.w * k) * px, y = (h - T.h * k) * py, baja = lim((a.top + a.height / 2) / innerHeight * 2 - 1, -1.2, 1.2);
      llega += (1 - llega) * .035; // el fondo y Boro se mueven distinto: se ve la distancia entre los dos
      const F = junta(crece(e), mueve(x - mira[0] * 9, y + baja * 16), crece(k)), B = junta(crece(e), mueve(x + mira[0] * 7, y - baja * 10), crece(k), ancha ? [.78463, 0, 0, .78463, 919.83, 0] : [1, 0, 0, 1, 0, 0]);
      M.pieza({ t: pose + '-f', m: F, espejo: true, nitidez: .15 }); M.pieza(figura(pose, t, B, { cx: mira[0] * 40, cy: mira[1] * 14 - baja * 6, g: mira[0] * 2.4, llega: suave(llega) })); M.copia(v.x);
    } }, img);
  return v;
}
