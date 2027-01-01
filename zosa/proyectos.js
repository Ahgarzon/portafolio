// Proyectos: la ficha se elige sin JavaScript; esto añade las flechas, el dedo y los filtros del muro.
(() => {
  const album = document.querySelector('.pa');
  if (!album) return;
  const tira = album.querySelector('.pa-tira'), ficha = album.querySelector('.pa-esc'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const opciones = [...tira.querySelectorAll('input')], flechas = [...album.querySelectorAll('.pa-flecha')];
  const como = () => (quieto.matches ? 'instant' : 'smooth');
  // Efectos: con ratón los hace el CSS; en el celular, la imagen se asienta al llegar a la ficha.
  if (!quieto.matches) {
    album.classList.add('pa-viva');
    if (matchMedia('(hover: none)').matches) {
      const llega = new IntersectionObserver(([v]) => {
        if (!v.isIntersecting) return;
        album.classList.add('pa-llega');
        llega.disconnect();
      }, { threshold: 0.4 });
      llega.observe(ficha);
    }
  }
  const elegida = () => opciones.findIndex((o) => o.checked);
  const marca = () => flechas.forEach((f) => f.setAttribute('aria-disabled', !opciones[elegida() + Number(f.dataset.paso)]));
  const centra = (opcion) => {
    const m = opcion.closest('.pa-mini'), ultima = opcion === opciones[opciones.length - 1]; // en la última, hasta el final: que se vea «Ver todos»
    tira.scrollTo({ left: ultima ? tira.scrollWidth : m.offsetLeft - (tira.clientWidth - m.offsetWidth) / 2, behavior: como() });
    marca();
  };
  const elige = (i) => {
    if (!opciones[i]) return;
    opciones[i].checked = true;
    centra(opciones[i]);
  };
  tira.addEventListener('change', (e) => centra(e.target));
  flechas.forEach((f) => f.addEventListener('click', () => elige(elegida() + Number(f.dataset.paso))));
  // Con el dedo sobre la ficha: de lado cambia de proyecto; de arriba abajo, la página sigue bajando.
  let desde = null;
  ficha.addEventListener('pointerdown', (e) => { desde = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
  ficha.addEventListener('pointerup', (e) => {
    if (!desde) return;
    const x = e.clientX - desde[0], y = e.clientY - desde[1];
    desde = null;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) elige(elegida() + (x < 0 ? 1 : -1));
  });
  album.querySelectorAll('.pa-sig').forEach((sigue) => sigue.addEventListener('click', (e) => {
    e.preventDefault(); // sin esto, el navegador puede saltar hasta las miniaturas
    elige(opciones.indexOf(document.getElementById(sigue.htmlFor)));
    if (ficha.getBoundingClientRect().top < parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) ficha.scrollIntoView({ behavior: como() });
  }));
  addEventListener('pageshow', () => centra(opciones[elegida()])); // al volver atrás, el navegador recuerda la elegida

  const filtros = [...document.querySelectorAll('.pm-filtros button')], piezas = [...document.querySelectorAll('.pm li[data-tipo]')];
  filtros.forEach((boton) => boton.addEventListener('click', () => {
    filtros.forEach((b) => b.setAttribute('aria-pressed', b === boton));
    piezas.forEach((p) => { p.hidden = !!boton.dataset.ver && p.dataset.tipo !== boton.dataset.ver; });
    document.querySelectorAll('.pm ul').forEach((u) => { u.hidden = !u.querySelector('li:not([hidden])'); });
  }));
})();
