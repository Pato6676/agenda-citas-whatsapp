/* AgendaPro Local — flujo de reserva del cliente en 4 pasos */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = AP.util, A = AP.agenda, S = AP.store, M = AP.msg;
  const C = g.CONFIG_NEGOCIO;
  const h = U.h;
  const Bk = (AP.booking = {});
  const PASOS = ['Servicios', 'Fecha y hora', 'Tus datos', 'Confirmar'];
  const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  let root;
  let st;

  function nuevoEstado() {
    const hoy = U.today();
    return {
      paso: 1, servicios: [], fecha: null, hora: null,
      mes: new Date(hoy.getFullYear(), hoy.getMonth(), 1),
      cliente: { nombre: '', telefono: '', notas: '' }, errores: {}, cita: null, enviando: false
    };
  }
  const tot = () => A.totales(st.servicios);

  Bk.init = (el) => { root = el; st = nuevoEstado(); render(); };
  Bk.reiniciar = () => { st = nuevoEstado(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // Al entrar al calendario, muestra el mes del primer día con horarios libres.
  function mesInicial() {
    const hoy = U.today();
    const max = Number(C.diasMaximosAdelante) || 30;
    for (let i = 0; i <= max; i++) {
      const d = U.addDays(hoy, i);
      if (A.estadoDia(U.toISO(d), tot().minutos) === 'disponible') { st.mes = new Date(d.getFullYear(), d.getMonth(), 1); return; }
    }
  }
  function irA(p) {
    if (p === 2 && !st.fecha) mesInicial();
    st.paso = p; render(); window.scrollTo({ top: 0 });
  }

  /* ---------- Componentes ---------- */
  function stepper() {
    return h('ol', { class: 'stepper', 'aria-label': 'Progreso de la reserva' },
      PASOS.map((n, i) => h('li', {
        class: 'step' + (st.paso === i + 1 ? ' on' : '') + (st.paso > i + 1 ? ' done' : ''),
        'aria-current': st.paso === i + 1 ? 'step' : null
      }, h('span', { class: 'dot', text: st.paso > i + 1 ? '✓' : String(i + 1) }), h('span', { class: 'lbl', text: n }))));
  }

  function barra(textoBoton, onNext, habilitado, onBack) {
    const t = tot();
    return h('div', { class: 'bar' },
      h('div', { class: 'bar-in' },
        onBack ? h('button', { class: 'btn ghost', type: 'button', onclick: onBack, 'aria-label': 'Paso anterior', text: '←' }) : null,
        h('div', { class: 'bar-sum' },
          h('strong', { text: U.fmtMoney(t.total) }),
          h('span', { text: t.items.length ? `${t.items.length} servicio${t.items.length > 1 ? 's' : ''} · ${U.fmtDuration(t.minutos)}` : 'Elige un servicio' })),
        h('button', { class: 'btn primary', type: 'button', disabled: habilitado ? null : true, onclick: onNext, text: textoBoton })));
  }

  /* ---------- Paso 1: servicios ---------- */
  function paso1() {
    const grid = h('div', { class: 'cards' }, A.servicios().map((s) => {
      const on = st.servicios.includes(s.id);
      return h('button', {
        class: 'card service' + (on ? ' selected' : ''), type: 'button', role: 'checkbox', 'aria-checked': on ? 'true' : 'false',
        onclick: () => {
          st.servicios = on ? st.servicios.filter((x) => x !== s.id) : st.servicios.concat(s.id);
          st.hora = null; // la duración cambió
          render();
        }
      },
        h('span', { class: 'check', 'aria-hidden': 'true', text: on ? '✓' : '+' }),
        h('span', { class: 's-name', text: s.nombre }),
        s.descripcion ? h('span', { class: 's-desc', text: s.descripcion }) : null,
        h('span', { class: 's-meta' }, h('span', { class: 'chip', text: '⏱ ' + U.fmtDuration(s.duracion) }), h('span', { class: 's-price', text: U.fmtMoney(s.precio) })));
    }));
    return [h('h2', { class: 'h2', text: '¿Qué servicio necesitas?' }), h('p', { class: 'muted', text: 'Puedes elegir uno o varios; calculamos tiempo y total.' }), grid,
      barra('Continuar', () => irA(2), st.servicios.length > 0)];
  }

  /* ---------- Paso 2: fecha y hora ---------- */
  function calendario() {
    const dur = tot().minutos;
    const y = st.mes.getFullYear(), m = st.mes.getMonth();
    const hoy = U.today();
    const primerDiaSemana = (new Date(y, m, 1).getDay() + 6) % 7;
    const diasMes = new Date(y, m + 1, 0).getDate();
    const celdas = [];
    for (let i = 0; i < primerDiaSemana; i++) celdas.push(h('span', { class: 'day empty', 'aria-hidden': 'true' }));
    for (let d = 1; d <= diasMes; d++) {
      const iso = U.toISO(new Date(y, m, d));
      const estado = A.estadoDia(iso, dur);
      const ok = estado === 'disponible';
      celdas.push(h('button', {
        type: 'button', class: 'day ' + estado + (st.fecha === iso ? ' selected' : '') + (iso === U.toISO(hoy) ? ' today' : ''),
        disabled: ok ? null : true, 'aria-pressed': st.fecha === iso ? 'true' : 'false',
        'aria-label': U.fmtDateLong(iso) + (ok ? '' : estado === 'lleno' ? ', sin horarios' : ', no disponible'),
        onclick: () => { st.fecha = iso; st.hora = null; render(); }
      }, String(d)));
    }
    const prevOk = new Date(y, m - 1, 1) >= new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const limite = U.addDays(hoy, Number(C.diasMaximosAdelante) || 30);
    const nextOk = new Date(y, m + 1, 1) <= limite;
    const cambiarMes = (n) => { st.mes = new Date(y, m + n, 1); render(); };
    return h('div', { class: 'cal' },
      h('div', { class: 'cal-head' },
        h('button', { class: 'btn ghost sm', type: 'button', disabled: prevOk ? null : true, onclick: () => cambiarMes(-1), 'aria-label': 'Mes anterior', text: '‹' }),
        h('strong', { class: 'cal-title', text: U.fmtMonth(st.mes) }),
        h('button', { class: 'btn ghost sm', type: 'button', disabled: nextOk ? null : true, onclick: () => cambiarMes(1), 'aria-label': 'Mes siguiente', text: '›' })),
      h('div', { class: 'cal-grid cal-dow', 'aria-hidden': 'true' }, DIAS.map((d) => h('span', { text: d }))),
      h('div', { class: 'cal-grid' }, celdas),
      h('p', { class: 'legend muted' }, h('span', { class: 'lg ok' }), 'Disponible ', h('span', { class: 'lg off' }), 'No disponible'));
  }

  function horarios() {
    if (!st.fecha) return h('p', { class: 'muted center', text: 'Elige un día para ver los horarios.' });
    const hs = A.horarios(st.fecha, tot().minutos);
    const grupos = [['Mañana', (x) => U.toMin(x) < 720], ['Tarde', (x) => U.toMin(x) >= 720 && U.toMin(x) < 1080], ['Noche', (x) => U.toMin(x) >= 1080]];
    const nodos = [h('h3', { class: 'h3', text: U.fmtDateLong(st.fecha) })];
    grupos.forEach(([nombre, f]) => {
      const lst = hs.filter((s) => f(s.hora));
      if (!lst.length) return;
      nodos.push(h('div', { class: 'slot-group' }, h('span', { class: 'slot-label', text: nombre }),
        h('div', { class: 'slots' }, lst.map((s) => h('button', {
          type: 'button', class: 'slot' + (st.hora === s.hora ? ' selected' : '') + (s.libre ? '' : ' busy'),
          disabled: s.libre ? null : true, 'aria-pressed': st.hora === s.hora ? 'true' : 'false',
          'aria-label': U.fmtTime(s.hora) + (s.libre ? '' : ' ocupado'),
          onclick: () => { st.hora = s.hora; render(); }
        }, U.fmtTime(s.hora))))));
    });
    return h('div', null, nodos);
  }

  function paso2() {
    const ok = !!(st.fecha && st.hora && A.estaLibre(st.fecha, st.hora, tot().minutos));
    return [h('h2', { class: 'h2', text: 'Elige día y horario' }),
      h('p', { class: 'muted', text: `Duración estimada: ${U.fmtDuration(tot().minutos)}. Los días y horas bloqueados no se pueden elegir.` }),
      calendario(), horarios(),
      barra('Continuar', () => irA(3), ok, () => irA(1))];
  }

  /* ---------- Paso 3: datos ---------- */
  function validar(c) {
    const e = {};
    const nombre = U.clean(c.nombre, 60);
    if (nombre.length < 2) e.nombre = 'Escribe tu nombre (mínimo 2 letras).';
    else if (!/[\p{L}]/u.test(nombre)) e.nombre = 'El nombre debe contener letras.';
    if (!U.normPhone(c.telefono)) e.telefono = 'Escribe un teléfono de 10 dígitos.';
    if (String(c.notas || '').length > 200) e.notas = 'Máximo 200 caracteres.';
    return e;
  }

  function campo(id, label, ctrl, error, ayuda) {
    return h('div', { class: 'field' + (error ? ' invalid' : '') },
      h('label', { for: id, text: label }), ctrl,
      error ? h('p', { class: 'err', id: id + '-err', role: 'alert', text: error }) : (ayuda ? h('p', { class: 'hint', text: ayuda }) : null));
  }

  function paso3() {
    const e = st.errores;
    const inNombre = h('input', {
      id: 'f-nombre', type: 'text', autocomplete: 'name', maxlength: 60, value: st.cliente.nombre, placeholder: 'Ej. Juan Pérez',
      'aria-invalid': e.nombre ? 'true' : null, 'aria-describedby': e.nombre ? 'f-nombre-err' : null,
      oninput: (ev) => { st.cliente.nombre = ev.target.value; }
    });
    const inTel = h('input', {
      id: 'f-tel', type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', maxlength: 16, value: st.cliente.telefono, placeholder: '55 1234 5678',
      'aria-invalid': e.telefono ? 'true' : null, 'aria-describedby': e.telefono ? 'f-tel-err' : null,
      oninput: (ev) => { st.cliente.telefono = ev.target.value; }
    });
    const inNotas = h('textarea', {
      id: 'f-notas', rows: 3, maxlength: 200, placeholder: 'Alguna indicación para tu cita (opcional)', value: st.cliente.notas,
      oninput: (ev) => { st.cliente.notas = ev.target.value; }
    });
    const siguiente = () => {
      st.errores = validar(st.cliente);
      if (Object.keys(st.errores).length) { render(); const f = root.querySelector('.invalid input, .invalid textarea'); if (f) f.focus(); return; }
      st.cliente.nombre = U.clean(st.cliente.nombre, 60);
      st.cliente.telefono = U.normPhone(st.cliente.telefono);
      st.cliente.notas = U.clean(st.cliente.notas, 200, true);
      irA(4);
    };
    const form = h('form', { class: 'form', novalidate: '', onsubmit: (ev) => { ev.preventDefault(); siguiente(); } },
      campo('f-nombre', 'Nombre completo', inNombre, e.nombre),
      campo('f-tel', 'Teléfono (WhatsApp)', inTel, e.telefono, 'Solo se usa para confirmar tu cita.'),
      campo('f-notas', 'Notas (opcional)', inNotas, e.notas));
    return [h('h2', { class: 'h2', text: 'Tus datos' }), form, barra('Revisar', siguiente, true, () => irA(2))];
  }

  /* ---------- Paso 4: resumen y confirmación ---------- */
  function filaResumen(k, v) { return h('div', { class: 'row' }, h('dt', { text: k }), h('dd', { text: v })); }

  function paso4() {
    const t = tot();
    const c = st.cliente;
    const lista = h('ul', { class: 'sum-services' }, t.items.map((s) => h('li', null, h('span', { text: s.nombre }), h('span', { text: U.fmtMoney(s.precio) }))));
    const res = h('div', { class: 'card summary' },
      lista,
      h('dl', { class: 'dl' },
        filaResumen('Fecha', U.fmtDateLong(st.fecha)),
        filaResumen('Hora', U.fmtTime(st.hora)),
        filaResumen('Duración', U.fmtDuration(t.minutos)),
        filaResumen('Cliente', c.nombre),
        filaResumen('Teléfono', U.fmtPhone(c.telefono)),
        c.notas ? filaResumen('Notas', c.notas) : null),
      h('div', { class: 'total' }, h('span', { text: 'Total estimado' }), h('strong', { text: U.fmtMoney(t.total) + ' ' + (C.moneda || 'MXN') })));
    const confirmar = () => {
      if (st.enviando) return;
      if (!A.estaLibre(st.fecha, st.hora, t.minutos)) {
        U.toast('Ese horario acaba de ocuparse. Elige otro.', 'error');
        st.hora = null; irA(2); return;
      }
      st.enviando = true;
      const cita = S.addCita({
        servicios: t.items, fecha: st.fecha, hora: st.hora, duracion: t.minutos, total: t.total,
        nombre: c.nombre, telefono: c.telefono, notas: c.notas, estado: 'Pendiente', origen: 'web'
      });
      st.enviando = false;
      if (!cita) { U.toast('No se pudo guardar la cita. Revisa tus datos.', 'error'); return; }
      st.cita = cita; st.paso = 5; render(); window.scrollTo({ top: 0 });
      U.openExternal(M.waNegocio(M.solicitud(cita)));
    };
    return [h('h2', { class: 'h2', text: 'Revisa y confirma' }), res,
      h('p', { class: 'muted small', text: 'Al confirmar se guarda tu cita y se abrirá WhatsApp con el mensaje listo para enviar al negocio. Tu cita queda pendiente hasta que el negocio la confirme.' }),
      !S.persistente ? h('p', { class: 'warn small', text: 'Tu navegador no permite guardar datos localmente; usa el comprobante.' }) : null,
      h('div', { class: 'bar' }, h('div', { class: 'bar-in' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => irA(3), 'aria-label': 'Paso anterior', text: '←' }),
        h('button', { class: 'btn wa grow', type: 'button', onclick: confirmar }, h('span', { 'aria-hidden': 'true', text: '💬 ' }), 'Confirmar por WhatsApp')))];
  }

  /* ---------- Éxito ---------- */
  function exito() {
    const c = st.cita;
    const comp = M.comprobante(c);
    return [
      h('div', { class: 'success' },
        h('div', { class: 'ok-badge', 'aria-hidden': 'true', text: '✓' }),
        h('h2', { class: 'h2', text: '¡Cita registrada!' }),
        h('p', { class: 'muted', text: 'Se abrió WhatsApp con tu solicitud. Si no se abrió o no la enviaste, usa el botón de abajo: tu cita solo queda confirmada cuando el negocio te responda.' })),
      h('pre', { class: 'ticket', text: comp }),
      h('div', { class: 'stack' },
        h('a', { class: 'btn wa', href: M.waNegocio(M.solicitud(c)), target: '_blank', rel: 'noopener' }, '💬 Abrir WhatsApp de nuevo'),
        h('button', { class: 'btn', type: 'button', onclick: async () => U.toast((await U.copy(comp)) ? 'Comprobante copiado' : 'No se pudo copiar', 'ok'), text: '📋 Copiar comprobante' }),
        h('button', { class: 'btn', type: 'button', onclick: () => U.download(`cita-${c.id}.txt`, comp, 'text/plain'), text: '⬇ Descargar resumen' }),
        h('button', { class: 'btn', type: 'button', onclick: () => U.download(`cita-${c.id}.ics`, M.ics(c), 'text/calendar'), text: '📅 Añadir a mi calendario' }),
        h('button', { class: 'btn ghost', type: 'button', onclick: Bk.reiniciar, text: 'Agendar otra cita' }))
    ];
  }

  function render() {
    U.clear(root);
    const cuerpo = st.paso === 1 ? paso1() : st.paso === 2 ? paso2() : st.paso === 3 ? paso3() : st.paso === 4 ? paso4() : exito();
    root.appendChild(h('div', { class: 'flow' }, st.paso <= 4 ? stepper() : null, cuerpo));
  }
})(typeof window !== 'undefined' ? window : globalThis);
