// Movimiento de la portada: cada sección se fija y avanza con el scroll.
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (quieto) document.documentElement.classList.remove('js');
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const tramo = (p, a, b) => { const k = lim((p - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mez = (a, b, k) => a + (b - a) * k;

  const nav = $('#nav'), abrir = $('#abrir'), fijo = $('#fijo'), riel = $('#riel');
  const menu = v => { nav.classList.toggle('abierta', v); abrir.setAttribute('aria-expanded', v); abrir.textContent = v ? 'Cerrar' : 'Menú'; };
  abrir.addEventListener('click', () => menu(!nav.classList.contains('abierta')));
  $('#menu').addEventListener('click', () => menu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('abierta')) { menu(false); abrir.focus(); } });

  const T = { hero: $('#inicio'), prob: $('#problema'), sis: $('#sistema'), pro: $('#productos'), inf: $('#infraestructura'), met: $('#pasos'), fin: $('#contacto') };
  const formas = $$('[data-forma]').map(el => ({ el, n: +el.dataset.forma })), enlaces = $$('#menu a').map(a => ({ a, el: $(a.getAttribute('href')) }));
  const penas = $$('.pena'), sueltos = $$('.suelto'), estaciones = $$('.estacion').map(e => ({ e, o: e.querySelector('.obra').firstElementChild })), paneles = $$('.panel').map(e => ({ e, o: e.querySelector('.obra').firstElementChild })), indice = $$('#indice a'), lista = $$('.lista div'), hitos = $$('#pasos li'), texto = $('.hero .texto');
  const N = penas.length, G = 1500, CLAROS = ['#13231f', '#04140f', '#f3efe6', '#ffffff', '#15171c'];
  const caja = new Map(); let vh = 1, vw = 1, chico = false, largo = 0;
  function medir() {
    vh = innerHeight; vw = document.documentElement.clientWidth; chico = vw <= 820; largo = riel.scrollWidth - vw; Campo.medir();
    for (const el of new Set([...Object.values(T), ...formas.map(x => x.el), ...enlaces.map(x => x.el)])) { const r = el.getBoundingClientRect(); caja.set(el, { y: r.top + scrollY, h: r.height }); }
    for (const s of estaciones) { s.x = s.e.offsetLeft + s.e.offsetWidth / 2; }
  }
  const av = (el, y) => { const c = caja.get(el); return lim((y - c.y) / Math.max(1, c.h - vh)); };
  const cerca = (el, y) => { const c = caja.get(el); return y + vh * 1.2 > c.y && y < c.y + c.h + vh * .2; };

  // los enlaces a un producto llevan al punto del recorrido donde ese producto está completo
  const irPanel = (i, suave) => { const c = caja.get(T.pro); scrollTo({ top: c.y + (c.h - vh) * (i ? i * .2 + .1 : .02), behavior: suave ? 'smooth' : 'instant' }); };
  if (!quieto) indice.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); irPanel(i, true); }));

  // bloques de texto que van sobre los efectos: ahí la escena se apaga
  const textos = $$('.hero h1,.hero .bajada,#problema h2,.pena,.abre h2,.abre .bajada,.estacion .texto,#infraestructura .texto,.fija,#pasos,.preguntas,.cierre h2,.cierre .bajada,.cierre .correo').map(el => ({ el, v: 0, hero: el.closest('.hero') }));
  // ancho real de las líneas, para no apagar más escena de la necesaria
  function ajustar() {
    for (const t of textos) {
      const g = document.createRange(), x = t.el.getBoundingClientRect(); g.selectNodeContents(t.el);
      const q = [], w = document.createTreeWalker(t.el, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.trim()) { g.selectNodeContents(w.currentNode); q.push(...g.getClientRects()); }
      const W = x.width || 1; t.a = q.length ? (Math.min(...q.map(e => e.left)) - x.left) / W : 0; t.b = q.length ? (Math.max(...q.map(e => e.right)) - x.left) / W : 1;
    }
  }
  ajustar(); document.fonts.ready.then(ajustar); addEventListener('resize', ajustar);
  function despejar(directo) {
    const l = [];
    for (const t of textos) {
      const r = t.el.getBoundingClientRect(); let v = r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw ? 1 : 0;
      if (v && !quieto) { if (t.hero) v = +(texto.style.opacity || 1); else if (t.el.className === 'pena') v = t.el.style.visibility === 'visible' ? lim(+t.el.style.opacity) : 0; }
      t.v = directo ? v : t.v + (v - t.v) * .14; if (t.v > .01) l.push({ r: { left: r.left + r.width * t.a, right: r.left + r.width * t.b, width: r.width * (t.b - t.a), top: r.top, bottom: r.bottom, height: r.height }, v: t.v });
    }
    Campo.zonas(l.sort((a, b) => b.v - a.v));
  }

  function escena(y) {
    let v = 0;
    for (const { el, n } of formas) { const k = lim((vh * .85 - (caja.get(el).y - y)) / (vh * .8)); if (n && k > 0) v = Math.max(v, n - 1 + k); }
    Campo.objetivo(v); Campo.camara(tramo(av(T.hero, y), .12, 1));
    const cp = caja.get(T.pro), tapa = !quieto && y > cp.y - vh * .1 && y < cp.y + cp.h - vh * .1;
    nav.classList.toggle('solida', quieto || y > cp.y - 64 && y < cp.y + cp.h - 64);
    Campo.pausa(tapa && y > cp.y && y < cp.y + cp.h - vh);
    fijo.classList.toggle('ve', y > vh * .6 && y < caja.get(T.fin).y - vh * .3 && !(tapa));
    let act = null; for (const e of enlaces) if (caja.get(e.el).y <= y + vh * .4) act = e;
    if (y > caja.get(T.fin).y - vh * .4) act = null;
    for (const e of enlaces) e.a.classList.toggle('activo', e === act);
    if (quieto) return;

    if (cerca(T.hero, y)) {
      const p = av(T.hero, y), s = texto.style; s.opacity = 1 - tramo(p, .2, .6); s.transform = `translateY(${-120 * tramo(p, 0, .7)}px)`; s.visibility = p > .62 ? 'hidden' : '';
    }
    if (cerca(T.prob, y)) { // la cámara se detiene en cada problema y sigue de largo
      const c = caja.get(T.prob), q = av(T.prob, y) * N; let cam = -G * (1 - tramo((y - c.y + vh * .5) / vh, 0, .7));
      for (let i = 1; i < N; i++) cam += G * tramo(q, i - .24, i + .24);
      cam += 40 * q % 1 + 700 * tramo(q, N - .3, N);
      Campo.viaje(cam / 420);
      penas.forEach((e, i) => {
        const z = cam - i * G + (q - i - .5) * 50, o = tramo(z, -1250, -420) * (1 - tramo(z, 90, 460)), s = e.style;
        s.visibility = o > .004 ? 'visible' : 'hidden'; if (o <= .004) return;
        s.opacity = o.toFixed(3); s.transform = `translate(-50%,-50%) translate3d(${chico ? 0 : (i % 2 ? 1 : -1) * Math.min(70, vw * .04)}px,0,${z.toFixed(1)}px)`;
      });
      sueltos.forEach((e, i) => {
        const z = cam - (i * .56 + .3) * G, o = tramo(z, -1500, -650) * (1 - tramo(z, 300, 620)), s = e.style, l = i % 2 ? 1 : -1, a = i % 4 === 1 ? -1 : 1;
        s.visibility = o > .004 ? 'visible' : 'hidden'; if (o <= .004) return;
        s.opacity = o.toFixed(3); s.transform = `translate(-50%,-50%) translate3d(${l * vw * (chico ? .3 : .4 + i % 3 * .05)}px,${a * vh * (.44 + i % 3 * .05)}px,${z.toFixed(1)}px) rotateY(${-l * 14}deg)`;
      });
    }
    if (cerca(T.sis, y)) {
      const x = largo * lim(av(T.sis, y) * 1.06 - .03); riel.style.transform = `translate3d(${-x}px,0,0)`;
      for (const { x: c, o } of estaciones) { const d = lim((c - x - vw / 2) / vw, -1.2, 1.2); o.style.transform = `translate3d(${d * (chico ? 30 : 110)}px,0,0) rotateY(${d * -32}deg) rotateX(${Math.abs(d) * 6}deg)`; }
    }
    if (cerca(T.pro, y)) { // cada producto sube y cubre al anterior
      const p = av(T.pro, y), k = paneles.map((_, i) => i ? tramo(p, i * .2 - .03, i * .2 + .07) : 1), n = k.filter(x => x > .55).length - 1;
      paneles.forEach(({ e, o }, i) => {
        const x = k[i], tapado = k[i + 1] || 0, d = lim(p * 5 - i, 0, 1);
        e.style.visibility = x <= 0 || tapado >= 1 ? 'hidden' : '';
        e.style.transform = `translate3d(0,${(1 - x) * 100}%,0) scale(${1 - tapado * .06})`;
        e.style.clipPath = x < 1 ? `inset(0 round ${(1 - x) * 48}px ${(1 - x) * 48}px 0 0)` : '';
        const en = i ? x : tramo((y - cp.y + vh) / vh, 0, 1), lado = i === 0 || i === 3;
        o.style.transform = `translate3d(${lado ? (1 - en) * 80 : 0}px,${(1 - en) * 160 - d * 24}px,0) rotateX(${(1 - en) * 32}deg) rotateY(${lado ? mez(-16, -5, d) : mez(-8, 6, d)}deg)`;
        o.style.setProperty('--g', mez(.3, 1.08, en * mez(.8, 1, d)).toFixed(3)); o.style.setProperty('--d', mez(-1, .6, d).toFixed(3));
      });
      $('#indice').style.setProperty('--ci', CLAROS[n]); $('#indice').style.opacity = Math.min(...k.map((x, i) => i ? lim(1 - 5 * x * (1 - x)) : 1)); indice.forEach((a, i) => a.classList.toggle('activo', i === n));
    }
    if (cerca(T.inf, y)) { const p = av(T.inf, y); lista.forEach((e, i) => e.style.setProperty('--o', tramo(p, i * .16 - .1, i * .16 + .12).toFixed(3))); }
    if (cerca(T.met, y)) { const c = caja.get(T.met), p = lim((y + vh * .62 - c.y) / c.h); T.met.style.setProperty('--p', p.toFixed(3)); hitos.forEach(e => e.classList.toggle('ve', e.offsetTop <= p * c.h)); }
  }

  medir();
  const pedir = el => el.querySelectorAll('img').forEach(i => { if (i._p) return; i._p = 1; i.loading = 'eager'; i.decode().catch(() => {}); });
  addEventListener('load', () => setTimeout(() => pedir(document), 1500));
  if (!quieto && /^#p-/.test(location.hash)) irPanel(Math.max(0, paneles.findIndex(x => '#' + x.e.id === location.hash)));
  let previo = -1;
  if (quieto) { const una = () => { escena(scrollY); despejar(true); Campo.dibujar(2, true); }; una(); addEventListener('scroll', () => requestAnimationFrame(una), { passive: true }); addEventListener('resize', () => { medir(); una(); }); }
  else {
    let id = 0;
    const paso = ms => { if (scrollY !== previo) { previo = scrollY; escena(previo); } despejar(); Campo.dibujar(ms / 1000); id = requestAnimationFrame(paso); };
    id = requestAnimationFrame(paso);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(id); if (!document.hidden) id = requestAnimationFrame(paso); });
    addEventListener('resize', () => { medir(); previo = -1; });
  }
  new ResizeObserver(() => { medir(); previo = -1; }).observe($('main'));
}
