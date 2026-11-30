/* AgendaPro Local — arranque: tema, cabecera, rutas, PWA */
(function (g) {
  'use strict';
  const AP = g.AP, U = AP.util, S = AP.store;
  const C = g.CONFIG_NEGOCIO;
  const $ = (id) => document.getElementById(id);

  function aplicarTema() {
    const t = C.tema || {};
    const r = document.documentElement;
    r.dataset.tema = t.modo === 'claro' ? 'claro' : 'oscuro';
    const primario = /^#[0-9a-f]{6}$/i.test(t.primario) ? t.primario : '#d4a24c';
    const acento = /^#[0-9a-f]{6}$/i.test(t.acento) ? t.acento : primario;
    r.style.setProperty('--primary', primario);
    r.style.setProperty('--on-primary', U.textOn(primario));
    r.style.setProperty('--accent', acento);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.modo === 'claro' ? '#ffffff' : '#121212');
  }

  function cabecera() {
    document.title = `${C.nombre} · Reserva tu cita`;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', `${C.nombre} — ${C.giro}. ${C.eslogan || ''} Reserva tu cita y confirma por WhatsApp.`);
    const marca = $('brand-mark');
    if (C.logoUrl && /^(https?:\/\/|[\w./-]+$)/.test(C.logoUrl)) {
      marca.appendChild(U.h('img', { src: C.logoUrl, alt: '' }));
    } else {
      marca.textContent = String(C.monograma || C.nombre.slice(0, 2)).slice(0, 3).toUpperCase();
    }
    $('brand-name').textContent = C.nombre;
    $('brand-sub').textContent = C.giro;
    $('hero-title').textContent = C.nombre;
    $('hero-text').textContent = C.eslogan || '';
    $('hero-chips').appendChild(U.h('span', { class: 'chip', text: '📍 ' + C.direccion }));
    const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const laborales = C.diasLaborales.map((d) => dias[d]).join(', ');
    $('hero-chips').appendChild(U.h('span', { class: 'chip', text: `🕒 ${laborales} · ${U.fmtTime(C.horario.inicio)} – ${U.fmtTime(C.horario.fin)}` }));
    if (C.modoDemo) $('demo-banner').hidden = false;

    const f = $('foot');
    f.appendChild(U.h('strong', { text: C.nombre }));
    f.appendChild(U.h('span', { text: C.direccion }));
    const links = U.h('span', { class: 'foot-links' });
    if (C.mapsUrl) links.appendChild(U.h('a', { href: C.mapsUrl, target: '_blank', rel: 'noopener', text: 'Cómo llegar' }));
    links.appendChild(U.h('a', { href: AP.msg.waNegocio(`Hola ${C.nombre}, tengo una consulta.`), target: '_blank', rel: 'noopener', text: 'WhatsApp' }));
    if (C.instagram) links.appendChild(U.h('a', { href: C.instagram, target: '_blank', rel: 'noopener', text: 'Instagram' }));
    f.appendChild(links);
  }

  function rutas() {
    const mostrar = () => {
      const panel = location.hash === '#panel';
      $('vista-reservar').hidden = panel;
      $('vista-panel').hidden = !panel;
      document.querySelectorAll('[data-tab]').forEach((b) => {
        const on = (b.dataset.tab === 'panel') === panel;
        b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      $('hero').hidden = panel;
      if (panel) AP.admin.refresh();
      window.scrollTo({ top: 0 });
    };
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { location.hash = b.dataset.tab === 'panel' ? '#panel' : '#reservar'; }));
    window.addEventListener('hashchange', mostrar);
    mostrar();
  }

  function pwa() {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); AP.admin.setInstallPrompt(e); });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* sin SW: la app sigue funcionando */ }));
    }
  }

  aplicarTema();
  cabecera();
  AP.booking.init($('booking'));
  AP.admin.init($('admin'));
  rutas();
  pwa();
})(window);
