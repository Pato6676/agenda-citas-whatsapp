/* AgendaPro Local — Panel del Negocio (acceso por PIN de interfaz local) */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = AP.util, A = AP.agenda, S = AP.store, M = AP.msg;
  const C = g.CONFIG_NEGOCIO;
  const h = U.h;
  const Ad = (AP.admin = {});
  let root;
  const vista = { rango: 'hoy', estado: 'Todas' };
  let intentos = 0, bloqueadoHasta = 0;
  let instalar = null; // evento beforeinstallprompt

  Ad.init = (el) => { root = el; render(); };
  Ad.setInstallPrompt = (ev) => { instalar = ev; if (root && S.isUnlocked()) render(); };
  Ad.refresh = () => render();

  /* ---------- Acceso ---------- */
  function gate() {
    const msg = h('p', { class: 'err', role: 'alert' });
    const pin = h('input', { id: 'pin', type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: 8, placeholder: 'PIN', 'aria-label': 'PIN del negocio' });
    const entrar = (ev) => {
      ev.preventDefault();
      const ahora = Date.now();
      if (ahora < bloqueadoHasta) { msg.textContent = `Demasiados intentos. Espera ${Math.ceil((bloqueadoHasta - ahora) / 1000)} s.`; return; }
      if (pin.value === S.getPin()) { intentos = 0; S.setUnlocked(true); render(); return; }
      intentos++; pin.value = '';
      if (intentos >= 5) { bloqueadoHasta = ahora + 30000; intentos = 0; msg.textContent = 'Demasiados intentos. Espera 30 s.'; }
      else msg.textContent = 'PIN incorrecto.';
    };
    return h('div', { class: 'gate card' },
      h('div', { class: 'lock', 'aria-hidden': 'true', text: '🔒' }),
      h('h2', { class: 'h2', text: 'Panel del Negocio' }),
      h('p', { class: 'muted', text: 'Acceso para el dueño o personal del negocio.' }),
      h('form', { onsubmit: entrar, class: 'form' }, pin, msg, h('button', { class: 'btn primary', type: 'submit', text: 'Entrar' })),
      C.modoDemo ? h('p', { class: 'hint', text: `Modo demo — el PIN es ${S.getPin()}.` }) : null,
      h('p', { class: 'hint', text: 'Aviso: el PIN es solo un control de interfaz local para evitar clics accidentales. No es seguridad real: los datos viven en este dispositivo.' }));
  }

  /* ---------- Cálculos ---------- */
  const activa = (c) => c.estado !== 'Cancelada';
  function resumen(desde, hasta) {
    const l = S.citas().filter((c) => c.fecha >= desde && c.fecha <= hasta && activa(c));
    return { n: l.length, ingresos: l.reduce((a, c) => a + c.total, 0), pend: l.filter((c) => c.estado === 'Pendiente').length };
  }
  function filtradas() {
    const hoy = U.toISO(U.today());
    const [sIni, sFin] = A.semana(U.today());
    let l = S.citas();
    if (vista.rango === 'hoy') l = l.filter((c) => c.fecha === hoy);
    else if (vista.rango === 'semana') l = l.filter((c) => c.fecha >= sIni && c.fecha <= sFin);
    else if (vista.rango === 'proximas') l = l.filter((c) => c.fecha >= hoy && c.estado !== 'Cancelada' && c.estado !== 'Completada');
    else l = l.reverse();
    if (vista.estado !== 'Todas') l = l.filter((c) => c.estado === vista.estado);
    return l;
  }

  /* ---------- Piezas de UI ---------- */
  function metrica(titulo, r, sub) {
    return h('div', { class: 'metric card' }, h('span', { class: 'm-title', text: titulo }),
      h('strong', { class: 'm-big', text: String(r.n) }), h('span', { class: 'm-sub', text: r.n === 1 ? 'cita' : 'citas' }),
      h('span', { class: 'm-money', text: U.fmtMoney(r.ingresos) }), h('span', { class: 'm-sub', text: sub }));
  }
  function segmentado(opciones, actual, onSel, etiqueta) {
    return h('div', { class: 'seg', role: 'group', 'aria-label': etiqueta }, opciones.map(([val, txt]) =>
      h('button', { type: 'button', class: 'seg-btn' + (val === actual ? ' on' : ''), 'aria-pressed': val === actual ? 'true' : 'false', onclick: () => onSel(val), text: txt })));
  }

  function tarjetaCita(c) {
    const cambiar = (e) => { S.setEstado(c.id, e); render(); };
    const wa = M.waCliente(c.telefono, M.recordatorio(c));
    return h('article', { class: 'card cita estado-' + c.estado.toLowerCase() },
      h('div', { class: 'cita-top' },
        h('div', { class: 'cita-time' }, h('strong', { text: U.fmtTime(c.hora) }), h('span', { class: 'muted small', text: U.fmtDuration(c.duracion) })),
        h('div', { class: 'cita-main' },
          h('strong', { class: 'cita-name', text: c.nombre }),
          h('span', { class: 'muted', text: c.servicios.map((s) => s.nombre).join(' + ') }),
          c.notas ? h('span', { class: 'note', text: '📝 ' + c.notas }) : null),
        h('div', { class: 'cita-side' }, h('strong', { text: U.fmtMoney(c.total) }),
          c.origen !== 'web' ? h('span', { class: 'chip', text: c.origen === 'manual' ? 'Manual' : 'WhatsApp' }) : null)),
      h('div', { class: 'estados', role: 'group', 'aria-label': 'Cambiar estado' }, S.ESTADOS.map((e) =>
        h('button', { type: 'button', class: 'est est-' + e.toLowerCase() + (c.estado === e ? ' on' : ''), 'aria-pressed': c.estado === e ? 'true' : 'false', onclick: () => c.estado !== e && cambiar(e), text: e }))),
      h('div', { class: 'cita-actions' },
        wa ? h('a', { class: 'btn sm wa', href: wa, target: '_blank', rel: 'noopener', text: '💬 Recordatorio' }) : h('span', { class: 'muted small', text: 'Sin teléfono' }),
        c.telefono ? h('a', { class: 'btn sm', href: 'tel:' + c.telefono.replace(/\D/g, ''), text: '📞 Llamar' }) : null,
        h('button', { class: 'btn sm ghost danger', type: 'button', onclick: () => { if (confirm(`¿Eliminar la cita de ${c.nombre}? Esta acción no se puede deshacer.`)) { S.removeCita(c.id); render(); } }, text: 'Eliminar' })));
  }

  function listaCitas() {
    const l = filtradas();
    if (!l.length) return h('div', { class: 'empty card' }, h('p', { class: 'muted', text: 'No hay citas con este filtro.' }));
    const nodos = [];
    let ult = null;
    l.forEach((c) => {
      if (c.fecha !== ult) { ult = c.fecha; nodos.push(h('h3', { class: 'day-title', text: U.fmtDateLong(c.fecha) })); }
      nodos.push(tarjetaCita(c));
    });
    return h('div', { class: 'citas' }, nodos);
  }

  function listaBloqueos() {
    const hoy = U.toISO(U.today());
    const l = S.bloqueos().filter((b) => b.fecha >= hoy);
    return h('section', { class: 'block' }, h('h3', { class: 'h3', text: 'Bloqueos próximos' }),
      l.length ? h('ul', { class: 'blocks' }, l.map((b) => h('li', { class: 'card row-between' },
        h('span', null, h('strong', { text: U.fmtDateShort(b.fecha) }), ' · ', b.desde === null ? 'Día completo' : `${U.fmtTime(b.desde)} – ${U.fmtTime(b.hasta)}`, b.motivo ? ' · ' + b.motivo : ''),
        h('button', { class: 'btn sm ghost danger', type: 'button', onclick: () => { S.removeBloqueo(b.id); render(); }, text: 'Quitar' }))))
        : h('p', { class: 'muted', text: 'Sin bloqueos. Úsalos para vacaciones, comidas o imprevistos.' }));
  }

  /* ---------- Diálogos ---------- */
  function dialogo(titulo, contenido, id) {
    const d = h('dialog', { class: 'dlg', id, 'aria-label': titulo });
    d.appendChild(h('div', { class: 'dlg-in' },
      h('div', { class: 'row-between' }, h('h3', { class: 'h3', text: titulo }), h('button', { class: 'btn sm ghost', type: 'button', 'aria-label': 'Cerrar', onclick: () => d.close(), text: '✕' })), contenido));
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    return d;
  }
  const abrir = (d) => { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); };
  const cerrar = (d) => { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); };

  function opcionesHora(select, iso, minutos, ignorar) {
    U.clear(select);
    const libres = iso ? A.horarios(iso, minutos, { admin: true, ignorarId: ignorar }).filter((s) => s.libre) : [];
    if (!libres.length) select.appendChild(h('option', { value: '', text: iso ? 'Sin horarios libres' : 'Elige una fecha' }));
    libres.forEach((s) => select.appendChild(h('option', { value: s.hora, text: U.fmtTime(s.hora) })));
  }

  function dlgNuevaCita() {
    const sel = new Set();
    const fecha = h('input', { id: 'nc-fecha', type: 'date', min: U.toISO(U.today()), value: U.toISO(U.today()) });
    const hora = h('select', { id: 'nc-hora' });
    const nombre = h('input', { id: 'nc-nombre', type: 'text', maxlength: 60, placeholder: 'Nombre del cliente' });
    const tel = h('input', { id: 'nc-tel', type: 'tel', inputmode: 'numeric', maxlength: 16, placeholder: '10 dígitos (opcional)' });
    const notas = h('textarea', { id: 'nc-notas', rows: 2, maxlength: 200, placeholder: 'Notas (opcional)' });
    const estado = h('select', { id: 'nc-estado' }, S.ESTADOS.slice(0, 3).map((e) => h('option', { value: e, text: e, selected: e === 'Confirmada' ? true : null })));
    const err = h('p', { class: 'err', role: 'alert' });
    const total = h('p', { class: 'muted' });
    const refrescar = () => {
      const t = A.totales(Array.from(sel));
      total.textContent = t.items.length ? `${U.fmtDuration(t.minutos)} · ${U.fmtMoney(t.total)}` : 'Elige al menos un servicio';
      opcionesHora(hora, fecha.value, t.minutos || A.bloque);
    };
    const checks = h('div', { class: 'checks' }, A.servicios().map((s) => {
      const cb = h('input', { type: 'checkbox', onchange: () => { cb.checked ? sel.add(s.id) : sel.delete(s.id); refrescar(); } });
      return h('label', { class: 'check' }, cb, h('span', { text: `${s.nombre} · ${U.fmtDuration(s.duracion)} · ${U.fmtMoney(s.precio)}` }));
    }));
    fecha.addEventListener('change', refrescar);
    const form = h('form', { class: 'form', onsubmit: (ev) => {
      ev.preventDefault();
      const t = A.totales(Array.from(sel));
      const n = U.clean(nombre.value, 60);
      const tn = tel.value.trim() ? U.normPhone(tel.value) : '';
      if (!t.items.length) { err.textContent = 'Elige al menos un servicio.'; return; }
      if (n.length < 2) { err.textContent = 'Escribe el nombre del cliente.'; return; }
      if (tn === null) { err.textContent = 'El teléfono debe tener 10 dígitos o dejarse vacío.'; return; }
      if (!hora.value || !A.estaLibre(fecha.value, hora.value, t.minutos, { admin: true })) { err.textContent = 'Elige un horario libre.'; return; }
      const c = S.addCita({ servicios: t.items, fecha: fecha.value, hora: hora.value, duracion: t.minutos, total: t.total, nombre: n, telefono: tn, notas: notas.value, estado: estado.value, origen: 'manual' });
      if (!c) { err.textContent = 'No se pudo guardar la cita.'; return; }
      U.toast('Cita agregada', 'ok'); cerrar(d); render();
    } },
      h('div', { class: 'field' }, h('label', { text: 'Servicios' }), checks, total),
      h('div', { class: 'grid2' }, h('div', { class: 'field' }, h('label', { for: 'nc-fecha', text: 'Fecha' }), fecha), h('div', { class: 'field' }, h('label', { for: 'nc-hora', text: 'Hora' }), hora)),
      h('div', { class: 'field' }, h('label', { for: 'nc-nombre', text: 'Cliente' }), nombre),
      h('div', { class: 'field' }, h('label', { for: 'nc-tel', text: 'Teléfono' }), tel),
      h('div', { class: 'field' }, h('label', { for: 'nc-estado', text: 'Estado' }), estado),
      h('div', { class: 'field' }, h('label', { for: 'nc-notas', text: 'Notas' }), notas),
      err, h('button', { class: 'btn primary', type: 'submit', text: 'Guardar cita' }));
    const d = dialogo('Nueva cita manual', form, 'dlg-cita');
    refrescar();
    return d;
  }

  function dlgBloqueo() {
    const fecha = h('input', { id: 'bl-fecha', type: 'date', min: U.toISO(U.today()), value: U.toISO(U.today()) });
    const tipo = h('select', { id: 'bl-tipo' }, h('option', { value: 'dia', text: 'Día completo' }), h('option', { value: 'rango', text: 'Rango de horas' }));
    const horasOpc = () => { const o = []; for (let t = 0; t <= 24 * 60; t += A.bloque) { if (t < 1440) o.push(U.fromMin(t)); } return o; };
    const mk = (id, def) => h('select', { id }, horasOpc().map((x) => h('option', { value: x, text: U.fmtTime(x), selected: x === def ? true : null })));
    const desde = mk('bl-desde', '10:00'), hasta = mk('bl-hasta', '12:00');
    const rango = h('div', { class: 'grid2', hidden: '' }, h('div', { class: 'field' }, h('label', { for: 'bl-desde', text: 'Desde' }), desde), h('div', { class: 'field' }, h('label', { for: 'bl-hasta', text: 'Hasta' }), hasta));
    tipo.addEventListener('change', () => { rango.hidden = tipo.value !== 'rango'; });
    const motivo = h('input', { id: 'bl-motivo', type: 'text', maxlength: 80, placeholder: 'Ej. Vacaciones, comida, trámite' });
    const err = h('p', { class: 'err', role: 'alert' });
    const form = h('form', { class: 'form', onsubmit: (ev) => {
      ev.preventDefault();
      if (!U.parseISO(fecha.value)) { err.textContent = 'Elige una fecha.'; return; }
      const completo = tipo.value === 'dia';
      if (!completo && U.toMin(hasta.value) <= U.toMin(desde.value)) { err.textContent = 'La hora final debe ser mayor a la inicial.'; return; }
      const choques = A.citasEnRango(fecha.value, completo ? null : desde.value, completo ? null : hasta.value);
      if (choques.length && !confirm(`Hay ${choques.length} cita(s) activa(s) en ese horario. El bloqueo no las cancela. ¿Continuar?`)) return;
      S.addBloqueo({ fecha: fecha.value, desde: completo ? null : desde.value, hasta: completo ? null : hasta.value, motivo: motivo.value });
      U.toast('Horario bloqueado', 'ok'); cerrar(d); render();
    } },
      h('div', { class: 'field' }, h('label', { for: 'bl-fecha', text: 'Fecha' }), fecha),
      h('div', { class: 'field' }, h('label', { for: 'bl-tipo', text: 'Tipo' }), tipo), rango,
      h('div', { class: 'field' }, h('label', { for: 'bl-motivo', text: 'Motivo (opcional)' }), motivo),
      err, h('button', { class: 'btn primary', type: 'submit', text: 'Bloquear' }));
    const d = dialogo('Bloquear horario o día', form, 'dlg-bloqueo');
    return d;
  }

  function dlgPegar() {
    const ta = h('textarea', { id: 'pg-txt', rows: 6, placeholder: 'Pega aquí el mensaje que te llegó por WhatsApp (debe incluir la línea "Código de registro").' });
    const err = h('p', { class: 'err', role: 'alert' });
    const form = h('form', { class: 'form', onsubmit: (ev) => {
      ev.preventDefault();
      const raw = M.decodificar(ta.value);
      const c = raw && S.normCita(raw);
      if (!c) { err.textContent = 'No encontré un código de registro válido en el texto.'; return; }
      if (S.getCita(c.id)) { err.textContent = 'Esa cita ya está registrada (folio ' + c.id + ').'; return; }
      const dur = c.servicios.reduce((a, s) => a + s.duracion, 0);
      c.duracion = dur; c.total = c.servicios.reduce((a, s) => a + s.precio, 0);
      if (!A.estaLibre(c.fecha, c.hora, dur, { admin: true }) && !confirm(`El horario ${U.fmtDateShort(c.fecha)} ${U.fmtTime(c.hora)} ya no está libre (ocupado, bloqueado o fuera de horario). ¿Registrar de todos modos?`)) return;
      S.addCita(c); U.toast('Cita registrada: ' + c.nombre, 'ok'); cerrar(d); render();
    } }, h('div', { class: 'field' }, h('label', { for: 'pg-txt', text: 'Mensaje de WhatsApp' }), ta), err, h('button', { class: 'btn primary', type: 'submit', text: 'Registrar cita' }));
    const d = dialogo('Registrar solicitud de WhatsApp', form, 'dlg-pegar');
    return d;
  }

  function dlgPin() {
    const a = h('input', { id: 'pn-a', type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: 'Nuevo PIN (4–8 dígitos)' });
    const b = h('input', { id: 'pn-b', type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: 'Repite el PIN' });
    const err = h('p', { class: 'err', role: 'alert' });
    const form = h('form', { class: 'form', onsubmit: (ev) => {
      ev.preventDefault();
      if (!/^\d{4,8}$/.test(a.value)) { err.textContent = 'El PIN debe tener de 4 a 8 dígitos.'; return; }
      if (a.value !== b.value) { err.textContent = 'Los PIN no coinciden.'; return; }
      if (!S.setPin(a.value)) { err.textContent = 'No se pudo guardar el PIN en este navegador.'; return; }
      U.toast('PIN actualizado', 'ok'); cerrar(d);
    } }, a, b, err, h('button', { class: 'btn primary', type: 'submit', text: 'Guardar PIN' }));
    const d = dialogo('Cambiar PIN', form, 'dlg-pin');
    return d;
  }

  /* ---------- Respaldo ---------- */
  function respaldo() {
    const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: '', id: 'imp-file' });
    let modo = 'merge';
    file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      if (!f) return;
      if (f.size > 3e6) { U.toast('Archivo demasiado grande', 'error'); file.value = ''; return; }
      const rd = new FileReader();
      rd.onload = () => {
        try {
          if (modo === 'replace' && !confirm('Esto reemplazará TODAS las citas y bloqueos actuales. ¿Continuar?')) return;
          const r = S.importJSON(String(rd.result), modo);
          U.toast(`Importado: ${r.citas} citas, ${r.bloqueos} bloqueos`, 'ok'); render();
        } catch (e) { U.toast(e.message, 'error'); }
        file.value = '';
      };
      rd.readAsText(f);
    });
    const importar = (m) => { modo = m; file.click(); };
    return h('section', { class: 'block' }, h('h3', { class: 'h3', text: 'Respaldo y ajustes' }),
      h('p', { class: 'muted small', text: 'Tus datos viven solo en este dispositivo. Descarga un respaldo con frecuencia, o para pasar tu agenda a otro teléfono.' }),
      h('div', { class: 'stack' },
        h('button', { class: 'btn', type: 'button', onclick: () => U.download(`agendapro-respaldo-${U.toISO(new Date())}.json`, S.exportJSON(), 'application/json'), text: '⬇ Exportar respaldo (JSON)' }),
        h('button', { class: 'btn', type: 'button', onclick: () => importar('merge'), text: '⬆ Importar y combinar' }),
        h('button', { class: 'btn', type: 'button', onclick: () => importar('replace'), text: '⬆ Importar y reemplazar todo' }),
        h('button', { class: 'btn', type: 'button', onclick: () => abrir(document.getElementById('dlg-pin')), text: '🔑 Cambiar PIN' }),
        instalar ? h('button', { class: 'btn', type: 'button', onclick: async () => { instalar.prompt(); try { await instalar.userChoice; } catch (e) { /* ignore */ } instalar = null; render(); }, text: '📲 Instalar como app' }) : null,
        h('button', { class: 'btn ghost danger', type: 'button', onclick: () => { if (confirm('¿Borrar TODAS las citas y bloqueos de este dispositivo? Descarga un respaldo antes.')) { S.reset(); render(); U.toast('Agenda vaciada', 'ok'); } }, text: 'Vaciar agenda' })),
      file);
  }

  /* ---------- Render principal ---------- */
  function render() {
    U.clear(root);
    if (!S.isUnlocked()) { root.appendChild(gate()); return; }
    const hoy = U.today();
    const [sIni, sFin] = A.semana(hoy);
    const iso = U.toISO(hoy);
    root.appendChild(h('div', { class: 'panel' },
      h('div', { class: 'row-between' }, h('h2', { class: 'h2', text: 'Panel del Negocio' }),
        h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { S.setUnlocked(false); render(); }, text: '🔒 Bloquear' })),
      h('div', { class: 'metrics' }, metrica('Hoy', resumen(iso, iso), 'ingresos estimados'), metrica('Esta semana', resumen(sIni, sFin), 'ingresos estimados')),
      h('div', { class: 'quick' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => abrir(document.getElementById('dlg-cita')), text: '＋ Nueva cita' }),
        h('button', { class: 'btn', type: 'button', onclick: () => abrir(document.getElementById('dlg-bloqueo')), text: '⛔ Bloquear' }),
        h('button', { class: 'btn', type: 'button', onclick: () => abrir(document.getElementById('dlg-pegar')), text: '📥 Pegar de WhatsApp' })),
      segmentado([['hoy', 'Hoy'], ['semana', 'Semana'], ['proximas', 'Próximas'], ['todas', 'Historial']], vista.rango, (v) => { vista.rango = v; render(); }, 'Rango de fechas'),
      segmentado([['Todas', 'Todas']].concat(S.ESTADOS.map((e) => [e, e])), vista.estado, (v) => { vista.estado = v; render(); }, 'Estado'),
      listaCitas(), listaBloqueos(), respaldo(),
      dlgNuevaCita(), dlgBloqueo(), dlgPegar(), dlgPin()));
  }
})(typeof window !== 'undefined' ? window : globalThis);
