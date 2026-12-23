import { ponBoro } from './boro-vivo.js';
const uno = (s, d = document) => d.querySelector(s), todos = (s, d = document) => [...d.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const CARPETA = new URL('assets/', import.meta.url).href; // las copias de cada red usan estos mismos archivos
document.documentElement.classList.add('js');

// menú del celular
const menu = uno('.menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; uno('summary', menu).focus(); } });

// portada: Boro vivo y su voz
const portada = ponBoro(uno('#boro-portada'), CARPETA);
portada.lista.then(() => setTimeout(() => portada.saluda(), 700));
uno('.portada').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') portada.mira(e.clientX / innerWidth * 2 - 1.3); });
const CURVA = '000000000004997441100127963498442100000048722321088617757651655314763199315516414853110000000198843996998582186387642100297386541158863100006752484436885557211764100000000199728766117767316224513862155795642374596641009622551076221211000000000000';
const oir = uno('.oir'); let voz = null;
const calla = () => oir.setAttribute('aria-pressed', 'false');
oir.addEventListener('click', () => {
  if (voz && !voz.paused) { voz.pause(); return; }
  if (!voz) { voz = new Audio(CARPETA + 'hola.mp3'); voz.addEventListener('pause', calla); voz.addEventListener('ended', calla); }
  voz.currentTime = 0;
  voz.play().then(() => { oir.setAttribute('aria-pressed', 'true'); portada.habla(voz, CURVA); }).catch(calla);
});

// video: nada se descarga hasta tocarlo
const sala = uno('.pantalla'), cinta = uno('video', sala), arranca = uno('.proyecta', sala);
cinta.controls = false;
const recoge = () => { sala.classList.remove('andando'); cinta.controls = false; };
arranca.addEventListener('click', () => {
  if (voz) voz.pause();
  const alto = matchMedia('(max-width:699px)').matches; // en el celular va el vertical, que ya trae los subtítulos
  if (!cinta.src) cinta.src = CARPETA + (alto ? 'boro-vertical.mp4' : 'boro.mp4');
  sala.classList.add('andando'); cinta.controls = true;
  if (cinta.textTracks[0]) cinta.textTracks[0].mode = cinta.src.includes('vertical') ? 'hidden' : 'showing';
  cinta.play().then(() => cinta.focus()).catch(() => { if (cinta.error || cinta.networkState === 3) recoge(); });
});
cinta.addEventListener('error', recoge);

// ¿Qué le pedirías primero?
let boro2 = null, relojes = [];
const sitio2 = uno('#boro-escena');
const llama = () => { if (!boro2) boro2 = ponBoro(sitio2, CARPETA); };
if (window.IntersectionObserver) { const v = new IntersectionObserver(([e]) => { if (e.isIntersecting) { llama(); v.disconnect(); } }, { rootMargin: '500px' }); v.observe(sitio2); } else llama();
const botones = todos('.frases button'), escenas = todos('.escena');
// desde el primer movimiento las imágenes se piden con cuatro pantallas de ventaja: ninguna escena aparece vacía
addEventListener('scroll', () => {
  const pide = window.IntersectionObserver && new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { e.target.loading = 'eager'; pide.unobserve(e.target); } }), { rootMargin: '400% 0px' });
  if (pide) todos('img[loading=lazy]').forEach((i) => pide.observe(i));
}, { once: true, passive: true });
function muestra(id) {
  relojes.forEach(clearTimeout); relojes = []; llama();
  botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.escena === id)));
  escenas.forEach((s) => s.classList.toggle('activa', s.id === id));
  const pasos = todos('.paso', uno('#' + id));
  todos('.paso.falta').forEach((p) => p.classList.remove('falta'));
  if (quieto.matches) return;
  pasos.forEach((p, k) => { if (k) p.classList.add('falta'); });
  boro2.trabaja(true);
  let t = 0;
  pasos.forEach((p, k) => { if (!k) return; t += k === 1 ? 750 : 480; relojes.push(setTimeout(() => p.classList.remove('falta'), t)); });
  relojes.push(setTimeout(() => { boro2.trabaja(false); boro2.saluda(); }, t + 200));
}
const toma = uno('.toma'), otra = uno('.otra');
const sigue = () => botones[(botones.findIndex((b) => b.getAttribute('aria-pressed') === 'true') + 1) % botones.length];
function elige(b) {
  muestra(b.dataset.escena);
  uno('b', otra).textContent = sigue().textContent.trim();
  // en el celular el ejemplo queda debajo de las frases: se lleva la vista hasta él
  if (toma.getBoundingClientRect().top > innerHeight * .4 || toma.getBoundingClientRect().top < 0) toma.scrollIntoView({ block: 'start', behavior: quieto.matches ? 'auto' : 'smooth' });
}
botones.forEach((b) => b.addEventListener('click', () => elige(b)));
otra.hidden = false; otra.addEventListener('click', () => elige(sigue()));

// el momento grande: amanece al llegar al cierre
const cierre = uno('.cierre');
if (window.IntersectionObserver && !quieto.matches) {
  cierre.classList.add('espera');
  const alba = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cierre.classList.remove('espera'); alba.disconnect(); } }, { threshold: 0.35 });
  alba.observe(uno('.cuadroFinal'));
}
