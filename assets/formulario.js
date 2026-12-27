// Formulario de contacto: envía la consulta al CRM de Aicore.
(() => {
  const CRM = 'https://crm.aicorebots.com/api/formularios';
  // La campaña llega en la dirección de la primera página. Se recuerda solo mientras dure la visita.
  let campana = {};
  try {
    campana = JSON.parse(sessionStorage.getItem('campana') || '{}');
    const q = new URLSearchParams(location.search), de = k => (q.get(k) || '').slice(0, 100);
    if (de('utm_source') || de('utm_campaign')) {
      campana = { utmSource: de('utm_source'), utmMedium: de('utm_medium'), utmCampaign: de('utm_campaign') };
      sessionStorage.setItem('campana', JSON.stringify(campana));
    }
  } catch {}

  const form = document.querySelector('#formulario form');
  if (!form) return;
  const boton = form.querySelector('button'), aviso = form.querySelector('[role=status]'), texto = boton.textContent;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (boton.disabled) return;
    boton.disabled = true; boton.textContent = 'Enviando…'; aviso.textContent = '';
    const datos = Object.fromEntries(new FormData(form));
    try {
      const r = await fetch(CRM, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ ...datos, ...campana, consent: form.elements.consent.checked }),
      });
      if (r.ok) {
        form.reset();
        aviso.textContent = 'Recibimos tus datos. Te escribiremos por WhatsApp.';
      } else {
        aviso.textContent = (await r.json().catch(() => ({}))).error || 'No pudimos enviar tus datos. Escríbenos por WhatsApp.';
      }
    } catch {
      aviso.textContent = 'No pudimos enviar tus datos. Revisa tu conexión o escríbenos por WhatsApp.';
    }
    boton.disabled = false; boton.textContent = texto;
  });
})();
