/* AgendaPro Local — motor de disponibilidad (horarios, empalmes, bloqueos) */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = AP.util;
  const C = g.CONFIG_NEGOCIO;
  const A = (AP.agenda = {});
  const B = Math.max(5, Number(C.duracionBloque) || 30);

  A.bloque = B;
  A.servicios = () => C.servicios;
  A.servicio = (id) => C.servicios.find((s) => s.id === id) || null;
  A.totales = (ids) => {
    const items = ids.map(A.servicio).filter(Boolean);
    return { items, minutos: items.reduce((a, s) => a + s.duracion, 0), total: items.reduce((a, s) => a + s.precio, 0) };
  };
  // Tiempo que realmente ocupa en agenda: se redondea hacia arriba al bloque.
  A.ocupa = (min) => Math.max(B, Math.ceil(min / B) * B);

  /* Horario de un día: { ini, fin, des:[a,b]|null } en minutos, o null si cierra. */
  A.horarioDe = (date) => {
    if (!C.diasLaborales.includes(date.getDay())) return null;
    if ((C.diasFestivos || []).includes(U.toISO(date))) return null;
    const h = Object.assign({}, C.horario, (C.horarioPorDia || {})[date.getDay()]);
    const ini = U.toMin(h.inicio), fin = U.toMin(h.fin);
    if (ini === null || fin === null || fin <= ini) return null;
    let des = null;
    if (h.descanso) {
      const a = U.toMin(h.descanso.inicio), b = U.toMin(h.descanso.fin);
      if (a !== null && b !== null && b > a) des = [a, b];
    }
    return { ini, fin, des };
  };

  const solapa = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

  /* Lista de horarios para un día y una duración.
     Devuelve [{ hora:'HH:MM', libre:boolean, motivo?:'ocupado' }]. Omite los que no caben,
     caen en descanso o ya pasaron. Si el día está cerrado/bloqueado completo → []. */
  A.horarios = (iso, duracion, opts) => {
    opts = opts || {};
    const date = U.parseISO(iso);
    if (!date) return [];
    const hoy = U.today();
    if (date < hoy) return [];
    if (!opts.admin && date > U.addDays(hoy, Number(C.diasMaximosAdelante) || 30)) return [];
    const hr = A.horarioDe(date);
    if (!hr) return [];
    const bloqueos = AP.store.bloqueosDelDia(iso);
    if (bloqueos.some((b) => b.desde === null)) return [];
    const ocupa = A.ocupa(duracion || B);
    const ahora = new Date();
    const esHoy = iso === U.toISO(ahora);
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes() + (opts.admin ? 0 : Number(C.anticipacionMinutos) || 0);
    const ocupados = AP.store.citasDelDia(iso)
      .filter((c) => c.estado !== 'Cancelada' && c.id !== opts.ignorarId)
      .map((c) => [U.toMin(c.hora), U.toMin(c.hora) + A.ocupa(c.duracion)]);
    const rangos = bloqueos.map((b) => [U.toMin(b.desde), U.toMin(b.hasta)]);
    const out = [];
    for (let t = hr.ini; t + B <= hr.fin; t += B) {
      if (t + ocupa > hr.fin) continue;
      if (hr.des && solapa(t, t + ocupa, hr.des[0], hr.des[1])) continue;
      if (esHoy && t < minAhora) continue;
      if (rangos.some((r) => solapa(t, t + ocupa, r[0], r[1]))) continue;
      const libre = !ocupados.some((r) => solapa(t, t + ocupa, r[0], r[1]));
      out.push(libre ? { hora: U.fromMin(t), libre: true } : { hora: U.fromMin(t), libre: false, motivo: 'ocupado' });
    }
    return out;
  };
  A.estaLibre = (iso, hora, duracion, opts) => A.horarios(iso, duracion, opts).some((s) => s.hora === hora && s.libre);

  /* Estado de un día para el calendario. */
  A.estadoDia = (iso, duracion) => {
    const date = U.parseISO(iso);
    const hoy = U.today();
    if (!date || date < hoy) return 'pasado';
    if (date > U.addDays(hoy, Number(C.diasMaximosAdelante) || 30)) return 'lejos';
    if (!A.horarioDe(date)) return 'cerrado';
    const hs = A.horarios(iso, duracion);
    if (!hs.length) return AP.store.bloqueosDelDia(iso).some((b) => b.desde === null) ? 'cerrado' : 'lleno';
    return hs.some((s) => s.libre) ? 'disponible' : 'lleno';
  };

  /* Citas activas que chocan con un rango de bloqueo (para avisar al dueño). */
  A.citasEnRango = (iso, desde, hasta) =>
    AP.store.citasDelDia(iso).filter((c) => {
      if (c.estado === 'Cancelada') return false;
      if (desde === null) return true;
      const a = U.toMin(c.hora);
      return solapa(a, a + A.ocupa(c.duracion), U.toMin(desde), U.toMin(hasta));
    });

  /* Semana (lunes–domingo) de una fecha como [isoInicio, isoFin]. */
  A.semana = (date) => { const i = U.startOfWeek(date); return [U.toISO(i), U.toISO(U.addDays(i, 6))]; };
})(typeof window !== 'undefined' ? window : globalThis);
