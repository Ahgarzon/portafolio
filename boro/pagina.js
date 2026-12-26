import { ponBoca, ponEscena } from './boro-vivo.js';
const uno = (s, d = document) => d.querySelector(s), todos = (s, d = document) => [...d.querySelectorAll(s)];
const CARPETA = new URL('assets/', import.meta.url).href; // las copias de cada red usan estos mismos archivos
document.documentElement.classList.add('js');

// menú del celular
const menu = uno('.menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; uno('summary', menu).focus(); } });

// portada: Boro contesta en voz alta. Sólo mueve la boca, al ritmo de su voz, y se ilumina el renglón que va diciendo
const habla = ponBoca(uno('#boro-portada'), CARPETA);
const CURVA = '0003ahruj63348cccdeb8ajtul9118hpvvma99beeb79ba84000159bbaaa9633215741000000000000003cfc715gklga6118hnuvm7007hlmllh9200349ffb8789eie4002dqvvvrga85105enspe5202drp800398679itvvvl73420000000000000015bgkg842589adfea78acc73138dfedlrlbcgea96238abeig868bfgc63324889emnc7dhe71005abbcee714goicjttj7101332000000000000006nvvpf712eqpf977dje635dia546963339krqlccd610244310000005aca40008pvvvqf9778hsumb8bhf841004acdcfg913iushjqojc87agkkh910155335300000000000000016dea5448efc6148accbaabbbabb823eklg6003bgjkjfc9300019ghdbdb403ahnqjcaeiiif737chqui40017fgb3014659eb3'; // qué tanto abre la boca, cuarenta veces por segundo
const RENGLONES = [0, 2, 4.8, 7.7, 11.15]; // a los cuántos segundos empieza cada uno
const oir = uno('.oir'), parte = uno('.parte'); let voz = null;
const sigue = () => { if (voz.paused || voz.ended) return; const n = RENGLONES.filter((s) => voz.currentTime >= s).length - 1; if (parte.dataset.va !== String(n)) parte.dataset.va = n; requestAnimationFrame(sigue); };
const calla = () => { oir.setAttribute('aria-pressed', 'false'); delete parte.dataset.va; };
oir.addEventListener('click', () => {
  if (voz && !voz.paused) { voz.pause(); return; }
  if (!voz) { voz = new Audio(CARPETA + 'respuesta.mp3'); voz.addEventListener('pause', calla); voz.addEventListener('ended', calla); }
  voz.currentTime = 0;
  const tapa = uno('.barra').offsetHeight + 12 - uno('.actor').getBoundingClientRect().top; if (tapa > 0) scrollBy(0, -tapa); // que se le vea la cara mientras habla
  voz.play().then(() => { oir.setAttribute('aria-pressed', 'true'); habla(voz, CURVA); sigue(); }).catch(calla);
});

// video: nada se descarga hasta tocarlo. Los mandos son nuestros para retroceder y adelantar de a 5 segundos
const sala = uno('.pantalla'), cinta = uno('video', sala), arranca = uno('.proyecta', sala), SALTO = 5;
const icono = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`, boton = (m, n, d) => `<button type="button" data-mando="${m}" aria-label="${d}" title="${d}">${icono(n)}</button>`;
const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
cinta.controls = false;
sala.insertAdjacentHTML('beforeend', `<p class="salto" aria-hidden="true"></p><div class="mandos" role="group" aria-label="Controles del video"><input type="range" class="avance" min="0" max="61" step="0.1" value="0" aria-label="Avance del video"><div class="teclas">${boton('atras', 'atras5', 'Retroceder 5 segundos')}${boton('anda', 'pausa', 'Pausar')}${boton('adelante', 'adelante5', 'Adelantar 5 segundos')}<span class="crono">0:00</span>${boton('letras', 'letras', 'Subtítulos')}${boton('sonido', 'sonido', 'Quitar el sonido')}${boton('grande', 'grande', 'Pantalla completa')}</div></div>`);
const mando = (m) => uno(`[data-mando=${m}]`, sala), avance = uno('.avance', sala), tiempo = uno('.crono', sala), aviso = uno('.salto', sala);
let reposo = 0, toque = 0;
const cambia = (m, n, d) => { const b = mando(m); uno('use', b).setAttribute('href', '#i-' + n); b.setAttribute('aria-label', d); b.title = d; };
const esconde = () => { clearTimeout(reposo); if (!cinta.paused) sala.classList.remove('mandando'); };
const asoma = () => { sala.classList.add('mandando'); clearTimeout(reposo); reposo = setTimeout(esconde, 2600); };
const recoge = () => sala.classList.remove('andando', 'mandando');
const anda = () => { if (cinta.paused) cinta.play().catch(() => {}); else cinta.pause(); asoma(); };
const marca = () => { const d = cinta.duration || 61, t = cinta.currentTime; avance.max = d; avance.value = t; avance.style.setProperty('--va', (t / d * 100).toFixed(2) + '%'); avance.setAttribute('aria-valuetext', `${reloj(t)} de ${reloj(d)}`); tiempo.textContent = `${reloj(t)} / ${reloj(d)}`; };
const salta = (s) => {
  cinta.currentTime = Math.min((cinta.duration || 61) - .05, Math.max(0, cinta.currentTime + s)); marca(); asoma();
  aviso.textContent = `${s < 0 ? '−' : '+'}${Math.abs(s)} s`; aviso.className = 'salto ' + (s < 0 ? 'izq' : 'der'); void aviso.offsetWidth; aviso.classList.add('ya');
};
const amplia = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (sala.requestFullscreen) sala.requestFullscreen().catch(() => {}); else if (cinta.webkitEnterFullscreen) cinta.webkitEnterFullscreen(); };
const letras = () => { const p = cinta.textTracks[0]; if (!p) return; p.mode = p.mode === 'showing' ? 'hidden' : 'showing'; mando('letras').setAttribute('aria-pressed', String(p.mode === 'showing')); };
const manda = { atras: () => salta(-SALTO), adelante: () => salta(SALTO), anda, grande: amplia, letras, sonido: () => { cinta.muted = !cinta.muted; } };
arranca.addEventListener('click', () => {
  if (voz) voz.pause();
  const alto = matchMedia('(max-width:699px)').matches; // en el celular va el vertical
  if (!cinta.src) cinta.src = CARPETA + (alto ? 'presentacion-vertical.mp4' : 'presentacion.mp4');
  if (cinta.textTracks[0]) cinta.textTracks[0].mode = 'hidden'; // las palabras ya salen en el video; los subtítulos quedan en su botón
  sala.classList.add('andando'); asoma();
  cinta.play().then(() => { const f = document.activeElement; if (!f || f === document.body || sala.contains(f)) mando('anda').focus({ preventScroll: true }); }).catch(() => { if (cinta.error || cinta.networkState === 3) recoge(); });
});
uno('.teclas', sala).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { manda[b.dataset.mando](); asoma(); } });
avance.addEventListener('input', () => { cinta.currentTime = +avance.value; marca(); asoma(); });
// con el ratón, un clic para o sigue. Con el dedo, dos toques a un lado saltan 5 segundos
cinta.addEventListener('click', (e) => {
  if (e.pointerType ? e.pointerType === 'mouse' : !matchMedia('(hover:none)').matches) { anda(); return; }
  const r = cinta.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, doble = e.timeStamp - toque < 330; toque = e.timeStamp;
  if (doble && (x < .4 || x > .6)) salta(x < .5 ? -SALTO : SALTO); else if (sala.classList.contains('mandando')) esconde(); else asoma();
});
cinta.addEventListener('dblclick', (e) => { if (e.pointerType === 'mouse' || matchMedia('(hover:hover)').matches) amplia(); });
sala.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && sala.classList.contains('andando')) asoma(); });
sala.addEventListener('keydown', (e) => {
  if (!sala.classList.contains('andando') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { ArrowLeft: 'atras', ArrowRight: 'adelante', f: 'grande', m: 'sonido', c: 'letras' }[e.key] || (e.key === ' ' && e.target === avance ? 'anda' : '');
  if (k) { e.preventDefault(); manda[k](); } asoma();
});
for (const v of ['play', 'pause', 'ended']) cinta.addEventListener(v, () => { if (cinta.paused) { cambia('anda', 'corre', 'Reproducir'); clearTimeout(reposo); if (sala.classList.contains('andando')) sala.classList.add('mandando'); } else { cambia('anda', 'pausa', 'Pausar'); asoma(); } });
cinta.addEventListener('playing', asoma); // mientras carga pueden pasar varios segundos
for (const v of ['timeupdate', 'loadedmetadata', 'seeked']) cinta.addEventListener(v, marca);
cinta.addEventListener('volumechange', () => cinta.muted ? cambia('sonido', 'mudo', 'Poner el sonido') : cambia('sonido', 'sonido', 'Quitar el sonido'));
cinta.addEventListener('error', recoge);

// desde el primer movimiento las imágenes se piden con cuatro pantallas de ventaja: ninguna aparece vacía
addEventListener('scroll', () => {
  const pide = window.IntersectionObserver && new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { e.target.loading = 'eager'; pide.unobserve(e.target); } }), { rootMargin: '400% 0px' });
  if (pide) todos('img[loading=lazy]').forEach((i) => pide.observe(i));
}, { once: true, passive: true });

// la escena del cierre tiene luz y profundidad
ponEscena(uno('.cuadroFinal img'), 'tierra', CARPETA);
