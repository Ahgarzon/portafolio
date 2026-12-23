// Lo que pasa al llegar y al salir hacia WhatsApp. No mide, no guarda y no manda nada.
// El sitio también responde sin candado: quien llegue así pasa a la dirección segura.
if (location.href.startsWith('http://angelszs.site/')) location.protocol = 'https:';
// Instagram, TikTok y Facebook le agregan un rastreador a la dirección: se quita.
else if (location.search) history.replaceState(null, '', location.origin + location.pathname + location.hash);

const donde = navigator.userAgent, meta = /Instagram|FBAN|FBAV/.test(donde), tiktok = /musical_ly|trill|Bytedance|TikTok/i.test(donde);
const ayuda = document.querySelector('.ayuda'), muestra = () => { ayuda.hidden = false; };
if (!meta && !tiktok) ayuda.querySelector('span').hidden = true; // ya está en su navegador
for (const boton of document.querySelectorAll('a[href^="https://api.whatsapp.com/send"]')) {
  // En el iPhone, Instagram no deja que la página de WhatsApp abra la aplicación sola: aquí la abre el toque.
  if (meta && /iPhone|iPad/.test(donde)) boton.href = boton.href.replace('https://api.whatsapp.com/send', 'whatsapp://send');
  boton.addEventListener('click', () => {
    history.replaceState('toco', '');
    const reloj = setTimeout(muestra, tiktok ? 400 : 2500);
    document.addEventListener('visibilitychange', () => clearTimeout(reloj), { once: true }); // se abrió
  });
}
addEventListener('pageshow', () => { if (history.state === 'toco') muestra(); }); // fue a WhatsApp y volvió
ayuda.querySelector('button').addEventListener('click', () => { ayuda.hidden = true; history.replaceState(null, ''); });
