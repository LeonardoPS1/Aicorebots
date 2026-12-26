// Páginas de producto: menú, escenas "Hoy / Con el producto" y las piezas que se pueden usar.
{
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const nav = $('#nav'), abrir = $('#abrir');
  const menu = v => { nav.classList.toggle('abierta', v); abrir.setAttribute('aria-expanded', v); abrir.textContent = v ? 'Cerrar' : 'Menú'; };
  abrir.addEventListener('click', () => menu(!nav.classList.contains('abierta')));
  $('#menu').addEventListener('click', () => menu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('abierta')) { menu(false); abrir.focus(); } });

  // cada escena parte en "Hoy" y pasa sola a la solución la primera vez que se ve completa
  $$('.cambio').forEach(c => {
    const b = $$('.llave button', c); if (!b.length) return; let reloj;
    const pon = v => { clearTimeout(reloj); c.classList.toggle('listo', v); b.forEach((x, i) => x.setAttribute('aria-pressed', !!i === v)); };
    let tocado = false; b.forEach((x, i) => x.addEventListener('click', () => { tocado = true; pon(!!i); }));
    pon(quieto); if (quieto) return;
    const io = new IntersectionObserver(([e]) => { clearTimeout(reloj); if (tocado) return io.disconnect(); if (e.isIntersecting) reloj = setTimeout(() => { io.disconnect(); if (!tocado) pon(true); }, 1900); }, { threshold: .7 });
    io.observe(c);
  });

  // firmar, aprobar, confirmar: el botón muestra qué pasa después
  $$('[data-hecho]').forEach(b => b.addEventListener('click', () => { b.textContent = b.dataset.hecho; b.disabled = true; const n = b.dataset.luego && $('#' + b.dataset.luego); if (n) n.hidden = false; }));

  $$('.interr').forEach(b => b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); $('#' + b.dataset.para).hidden = !v; }));

  $$('[data-copia]').forEach(b => b.addEventListener('click', async () => {
    const t = $('#' + b.dataset.copia); let ok = true;
    try { await navigator.clipboard.writeText(t.textContent); } catch (e) { const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok = false; try { ok = document.execCommand('copy'); } catch (e) {} }
    b.textContent = ok ? 'Copiado' : 'Seleccionado: cópialo';
  }));

  $$('.viva').forEach(v => { const b = $$('li button', v), p = $$('[data-charla]', v); b.forEach((x, i) => x.addEventListener('click', () => { b.forEach((y, j) => y.setAttribute('aria-pressed', i === j)); p.forEach((y, j) => { y.hidden = i !== j; }); })); });
}
