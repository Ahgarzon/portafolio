// El ejemplo paso a paso y la ayuda si WhatsApp no se abre. No mide, no guarda y no manda nada.
(() => {
  // El sitio también responde sin candado: quien llegue así pasa a la dirección segura.
  if (location.href.startsWith('http://angelszs.site/')) { location.protocol = 'https:'; return; }
  const raiz = document.documentElement, $ = (s) => document.querySelector(s);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const mueve = !matchMedia('(prefers-reduced-motion: reduce)').matches && !performance.getEntriesByType('paint').length;
  if (mueve) raiz.classList.add('vivo'); // antes de pintar: los pasos empiezan apagados

  async function entrega() {
    if (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
    await espera(500);
    for (const paso of document.querySelectorAll('.paso')) {
      paso.classList.add('ya');
      for (const abre of [1, 0, 1, 0]) { $('.boca').style.opacity = abre && $('.figura img').naturalWidth ? 1 : 0; await espera(110); }
      await espera(560);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (innerHeight && $('.boton').getBoundingClientRect().bottom > innerHeight) raiz.classList.add('apretado'); // letra grande: el botón va antes del ejemplo
    if (mueve) entrega().catch(() => raiz.classList.remove('vivo'));
    // Instagram y TikTok le agregan un rastreador a la dirección: se quita.
    if (location.search) history.replaceState(null, '', location.origin + location.pathname);
    whatsapp($('.boton'));
  });

  // Dentro de Instagram y TikTok el salto a WhatsApp puede fallar: quien sigue aquí ve qué hacer.
  function whatsapp(boton) {
    const donde = navigator.userAgent, ayuda = () => { $('.ayuda').hidden = false; };
    const muestra = () => { ayuda(); $('.ayuda').scrollIntoView({ block: 'nearest' }); };
    // En el iPhone, Instagram no deja que la página de WhatsApp abra la aplicación sola: aquí la abre el toque.
    if (/iPhone|iPad/.test(donde) && /Instagram|FBAN|FBAV/.test(donde)) boton.href = boton.href.replace('https://api.whatsapp.com/send', 'whatsapp://send');
    if (!/Instagram|FBAN|FBAV|musical_ly|trill|Bytedance|TikTok/i.test(donde)) $('.ayuda span').hidden = true; // ya está en su navegador
    if (/musical_ly|trill|Bytedance|TikTok/i.test(donde)) ayuda();
    boton.addEventListener('click', () => {
      history.replaceState('toco', '');
      const reloj = setTimeout(muestra, 2500);
      document.addEventListener('visibilitychange', () => clearTimeout(reloj), { once: true }); // se abrió
    });
    addEventListener('pageshow', () => { if (history.state === 'toco') muestra(); }); // fue a la página de WhatsApp y volvió
  }
})();
