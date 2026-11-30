/* AgendaPro Local — mensajes de WhatsApp, comprobante, código de importación y .ics */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = AP.util;
  const C = g.CONFIG_NEGOCIO;
  const M = (AP.msg = {});

  const lista = (c) => c.servicios.map((s) => s.nombre).join(' + ');
  const moneda = () => C.moneda || 'MXN';

  /* ---------- Código compacto (base64url) para registrar la cita en el panel ---------- */
  const b64 = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const unb64 = (s) => {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  };
  M.codigo = (c) => 'AP1:' + b64(JSON.stringify({
    i: c.id, s: c.servicios.map((x) => x.id), f: c.fecha, h: c.hora, n: c.nombre, t: c.telefono, o: c.notas
  }));
  // Busca un código AP1:… dentro de un texto pegado y devuelve una cita lista para normalizar (o null).
  M.decodificar = (texto) => {
    const m = /AP1:([A-Za-z0-9_-]{10,2000})/.exec(String(texto || ''));
    if (!m) return null;
    try {
      const o = JSON.parse(unb64(m[1]));
      const items = (Array.isArray(o.s) ? o.s : []).map(AP.agenda.servicio).filter(Boolean);
      if (!items.length) return null;
      return {
        id: o.i, servicios: items, fecha: o.f, hora: o.h, nombre: o.n, telefono: o.t, notas: o.o,
        estado: 'Pendiente', origen: 'whatsapp'
      };
    } catch (e) { return null; }
  };

  /* ---------- Textos ---------- */
  M.solicitud = (c) => {
    const l = [
      `*Solicitud de cita — ${C.nombre}*`,
      '',
      `👤 *Cliente:* ${c.nombre}`,
      `📱 *Teléfono:* ${U.fmtPhone(c.telefono)}`,
      `🧾 *Servicio(s):* ${lista(c)}`,
      `📅 *Fecha:* ${U.fmtDateLong(c.fecha)}`,
      `🕒 *Hora:* ${U.fmtTime(c.hora)} (duración aprox. ${U.fmtDuration(c.duracion)})`,
      `💵 *Total estimado:* ${U.fmtMoney(c.total)} ${moneda()}`
    ];
    if (c.notas) l.push(`📝 *Notas:* ${c.notas}`);
    l.push(`🔖 *Folio:* ${c.id}`, '', 'Hola, quisiera confirmar esta cita. ¡Gracias!');
    if (C.incluirCodigoEnMensaje) l.push('', `_Código de registro:_ ${M.codigo(c)}`);
    return l.join('\n');
  };

  M.comprobante = (c) => [
    `COMPROBANTE DE CITA — ${C.nombre} (${C.giro})`,
    '------------------------------------------',
    `Folio: ${c.id}`,
    `Cliente: ${c.nombre}`,
    `Teléfono: ${U.fmtPhone(c.telefono)}`,
    `Servicio(s): ${lista(c)}`,
    `Fecha: ${U.fmtDateLong(c.fecha)}`,
    `Hora: ${U.fmtTime(c.hora)}`,
    `Duración aprox.: ${U.fmtDuration(c.duracion)}`,
    `Total estimado: ${U.fmtMoney(c.total)} ${moneda()}`,
    c.notas ? `Notas: ${c.notas}` : null,
    '',
    `Dirección: ${C.direccion}`,
    'La cita queda sujeta a confirmación del negocio por WhatsApp.'
  ].filter((x) => x !== null).join('\n');

  M.recordatorio = (c) => [
    `Hola ${c.nombre.split(' ')[0]} 👋, te escribimos de *${C.nombre}*.`,
    `Te recordamos tu cita de *${lista(c)}* el *${U.fmtDateLong(c.fecha)}* a las *${U.fmtTime(c.hora)}*.`,
    `📍 ${C.direccion}`,
    'Responde a este mensaje para confirmar o si necesitas reprogramar. ¡Te esperamos!'
  ].join('\n');

  /* ---------- Enlaces ---------- */
  M.waNegocio = (texto) => `https://wa.me/${String(C.whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
  M.waCliente = (tel, texto) => {
    const d = U.normPhone(tel);
    if (!d) return null;
    return `https://wa.me/${String(C.codigoPais || '52').replace(/\D/g, '')}${d}?text=${encodeURIComponent(texto)}`;
  };

  /* ---------- Calendario (.ics, hora local flotante) ---------- */
  M.ics = (c) => {
    const p2 = (n) => String(n).padStart(2, '0');
    const dt = (iso, min) => iso.replace(/-/g, '') + 'T' + p2(Math.floor(min / 60)) + p2(min % 60) + '00';
    const esc = (s) => String(s).replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    const ini = U.toMin(c.hora);
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AgendaPro Local//ES', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${c.id}@agendapro.local`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
      `DTSTART:${dt(c.fecha, ini)}`,
      `DTEND:${dt(c.fecha, ini + c.duracion)}`,
      `SUMMARY:${esc(lista(c) + ' — ' + C.nombre)}`,
      `LOCATION:${esc(C.direccion)}`,
      `DESCRIPTION:${esc('Folio ' + c.id + ' · Total ' + U.fmtMoney(c.total))}`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
