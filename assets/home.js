// Movimiento de la portada: el avance del scroll decide la forma de los bloques, el color del campo y qué texto se ve.
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (quieto) document.documentElement.classList.remove('js');
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, k) => a + (b - a) * k;
  const lineal = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), mezC = (a, b, k) => a.map((x, i) => mez(x, b[i], k));

  const nav = $('#nav'), abrir = $('#abrir'), fijo = $('#fijo');
  const menu = v => { nav.classList.toggle('abierta', v); abrir.setAttribute('aria-expanded', v); abrir.textContent = v ? 'Cerrar' : 'Menú'; };
  abrir.addEventListener('click', () => menu(!nav.classList.contains('abierta')));
  $('#menu').addEventListener('click', () => menu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('abierta')) { menu(false); abrir.focus(); } });

  const T = { hero: $('#inicio'), dia: $('#problema'), eta: $('#etapas'), pro: $('#productos'), pasos: $('#pasos'), preg: $('#preguntas'), fin: $('#contacto') };
  const formas = $$('[data-forma]').map(el => ({ el, n: +el.dataset.forma })), enlaces = $$('#menu a').map(a => ({ a, el: $(a.getAttribute('href')) }));
  const momentos = $$('.momento'), cols = $$('.col'), N = momentos.length;
  // color del campo por sección; el del día va del amanecer a la noche
  const CAMPO = ['#35aaff', null, '#f4f4f1', '#35aaff', '#f4f4f1', '#ff5a1f'].map(c => c && lineal(c)), DIA = ['#ffc49a', '#f4f4f1', '#f4f4f1', '#ffe19a', '#ff9455', '#0b1f38'].map(lineal);
  const BRASA = lineal('#ff5a1f'), AZUL = lineal('#0a7dff'), e = { v: 0, campo: CAMPO[0], luz: BRASA, noche: 0, dia: 0, paso: 0, fin: 0 };

  const caja = new Map(); let vh = 1, tapa = false;
  function medir() { vh = innerHeight; Nucleo.medir(); for (const el of new Set([...Object.values(T), ...formas.map(x => x.el), ...enlaces.map(x => x.el)])) { const r = el.getBoundingClientRect(); caja.set(el, { y: r.top + scrollY, h: r.height }); } }
  const av = (el, y) => { const c = caja.get(el); return lim((y - c.y) / Math.max(1, c.h - vh)); };

  cols.forEach((c, i) => c.querySelector('h3 a').addEventListener('click', ev => { ev.preventDefault(); if (quieto) return; const q = caja.get(T.eta); scrollTo({ top: q.y + (q.h - vh) * (i + .5) / cols.length, behavior: 'smooth' }); }));

  function escena(y) {
    let v = 0; for (const { el, n } of formas) { const k = lim((vh * .8 - (caja.get(el).y - y)) / (vh * .75)); if (n && k > 0) v = Math.max(v, n - 1 + k); }
    e.v = v;
    const p = av(T.dia, y), q = p * N, i = Math.min(N - 1, Math.floor(q)), hoy = mezC(DIA[i], DIA[Math.min(N - 1, i + 1)], lim((q - i - .7) / .3)), a = Math.min(4, Math.floor(v)), col = n => CAMPO[n] || hoy;
    e.campo = mezC(col(a), col(a + 1), v - a); e.luz = mezC(BRASA, AZUL, lim(v - 4)); e.dia = .1 + .9 * p;
    const claro = e.campo[0] * .21 + e.campo[1] * .72 + e.campo[2] * .07; e.noche = lim(1 - claro / .2);
    if (!Nucleo.activo) document.body.style.background = `rgb(${e.campo.map(x => Math.round(255 * Math.pow(x, 1 / 2.2)))})`; // sin WebGL, solo el color
    T.dia.style.setProperty('--tx', claro < .16 ? '#fff' : '#061a2b');
    e.paso = lim((y + vh * .45 - caja.get(T.pasos).y) / caja.get(T.pasos).h) * 4;
    e.fin = lim(v - 4) * (quieto ? .5 : av(T.fin, y));
    if (!quieto) { momentos.forEach((m, n) => m.classList.toggle('ve', n === i)); const c = Math.min(cols.length - 1, Math.floor(av(T.eta, y) * cols.length)); cols.forEach((m, n) => m.classList.toggle('ve', n === c)); }

    const finPro = caja.get(T.pro).y + caja.get(T.pro).h;
    tapa = y >= caja.get(T.eta).y && y + vh <= finPro || y >= caja.get(T.preg).y && y + vh <= caja.get(T.preg).y + caja.get(T.preg).h;
    nav.classList.toggle('solida', y > 40);
    fijo.classList.toggle('ve', y > vh * .7 && y < caja.get(T.fin).y - vh * .3 && !(y > caja.get(T.eta).y - vh * .5 && y < caja.get(T.eta).y + caja.get(T.eta).h - vh * .5));
    let act = null; for (const x of enlaces) if (caja.get(x.el).y <= y + vh * .4) act = x; if (y > caja.get(T.fin).y - vh * .4) act = null;
    for (const x of enlaces) x.a.classList.toggle('activo', x === act);
  }

  medir(); let previo = -1;
  addEventListener('load', () => setTimeout(() => $$('main img').forEach(i => { i.loading = 'eager'; i.decode().catch(() => {}); }), 1500));
  if (quieto) { const una = () => { escena(scrollY); if (!tapa) Nucleo.dibujar(9, e, true); }; una(); addEventListener('scroll', () => requestAnimationFrame(una), { passive: true }); addEventListener('resize', () => { medir(); una(); }); new ResizeObserver(() => { medir(); una(); }).observe($('main')); }
  else {
    let id = 0;
    const paso = ms => { if (scrollY !== previo) escena(previo = scrollY); if (!tapa) Nucleo.dibujar(ms / 1000 - ini, e); id = requestAnimationFrame(paso); };
    const ini = performance.now() / 1000; id = requestAnimationFrame(paso);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(id); if (!document.hidden) id = requestAnimationFrame(paso); });
    addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') Nucleo.puntero(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2); }, { passive: true });
    addEventListener('resize', () => { medir(); previo = -1; }); new ResizeObserver(() => { medir(); previo = -1; }).observe($('main'));
  }
}
