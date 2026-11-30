/* AgendaPro Local — almacenamiento local (localStorage) con validación estricta */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = AP.util;
  const C = g.CONFIG_NEGOCIO;
  const S = (AP.store = {});

  S.ESTADOS = ['Pendiente', 'Confirmada', 'Completada', 'Cancelada'];
  const ORIGENES = ['web', 'manual', 'whatsapp'];
  const KEY = 'agendapro:' + String(C.id || 'negocio') + ':v1';
  const PIN_KEY = KEY + ':pin';
  const SESSION_KEY = KEY + ':sesion';
  let state = { citas: [], bloqueos: [], demoSembrado: false };
  S.persistente = true;

  const num = (v, min, max, def) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };

  /* ---------- Normalizadores (se usan al cargar, importar y crear) ---------- */
  S.normCita = (r) => {
    if (!r || typeof r !== 'object') return null;
    const fecha = U.parseISO(r.fecha) ? String(r.fecha) : null;
    const hora = U.toMin(r.hora) !== null ? String(r.hora) : null;
    if (!fecha || !hora) return null;
    const servicios = (Array.isArray(r.servicios) ? r.servicios : []).slice(0, 20).map((s) => ({
      id: U.clean(s && s.id, 40),
      nombre: U.clean(s && s.nombre, 80),
      duracion: num(s && s.duracion, 5, 720, 30),
      precio: num(s && s.precio, 0, 1e6, 0)
    })).filter((s) => s.nombre);
    if (!servicios.length) return null;
    const sumDur = servicios.reduce((a, s) => a + s.duracion, 0);
    const sumPrecio = servicios.reduce((a, s) => a + s.precio, 0);
    const nombre = U.clean(r.nombre, 60);
    if (!nombre) return null;
    return {
      id: U.clean(r.id, 40) || U.uid(),
      servicios,
      fecha, hora,
      duracion: num(r.duracion, 5, 720, sumDur),
      total: num(r.total, 0, 1e7, sumPrecio),
      nombre,
      telefono: String(r.telefono == null ? '' : r.telefono).replace(/\D/g, '').slice(0, 15),
      notas: U.clean(r.notas, 300, true),
      estado: S.ESTADOS.includes(r.estado) ? r.estado : 'Pendiente',
      origen: ORIGENES.includes(r.origen) ? r.origen : 'web',
      creada: num(r.creada, 0, 8.64e15, Date.now())
    };
  };
  S.normBloqueo = (r) => {
    if (!r || typeof r !== 'object' || !U.parseISO(r.fecha)) return null;
    const completo = r.desde == null || r.desde === '';
    const desde = completo ? null : U.toMin(r.desde) !== null ? String(r.desde) : undefined;
    const hasta = completo ? null : U.toMin(r.hasta) !== null ? String(r.hasta) : undefined;
    if (desde === undefined || hasta === undefined) return null;
    if (!completo && U.toMin(hasta) <= U.toMin(desde)) return null;
    return { id: U.clean(r.id, 40) || 'BL-' + Math.random().toString(36).slice(2, 8).toUpperCase(), fecha: String(r.fecha), desde, hasta, motivo: U.clean(r.motivo, 80) };
  };

  /* ---------- Persistencia ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        state.citas = (Array.isArray(o.citas) ? o.citas : []).map(S.normCita).filter(Boolean);
        state.bloqueos = (Array.isArray(o.bloqueos) ? o.bloqueos : []).map(S.normBloqueo).filter(Boolean);
        state.demoSembrado = !!o.demoSembrado;
      }
    } catch (e) { S.persistente = false; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { S.persistente = false; return false; }
  }

  /* ---------- Citas ---------- */
  S.citas = () => state.citas.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  S.citasDelDia = (iso) => state.citas.filter((c) => c.fecha === iso);
  S.getCita = (id) => state.citas.find((c) => c.id === id) || null;
  S.addCita = (raw) => {
    const c = S.normCita(raw);
    if (!c) return null;
    if (state.citas.some((x) => x.id === c.id)) c.id = U.uid();
    state.citas.push(c); save(); return c;
  };
  S.setEstado = (id, estado) => {
    const c = S.getCita(id);
    if (!c || !S.ESTADOS.includes(estado)) return false;
    c.estado = estado; return save();
  };
  S.removeCita = (id) => { state.citas = state.citas.filter((c) => c.id !== id); save(); };

  /* ---------- Bloqueos ---------- */
  S.bloqueos = () => state.bloqueos.slice().sort((a, b) => (a.fecha + (a.desde || '')).localeCompare(b.fecha + (b.desde || '')));
  S.bloqueosDelDia = (iso) => state.bloqueos.filter((b) => b.fecha === iso);
  S.addBloqueo = (raw) => {
    const b = S.normBloqueo(raw);
    if (!b) return null;
    state.bloqueos.push(b); save(); return b;
  };
  S.removeBloqueo = (id) => { state.bloqueos = state.bloqueos.filter((b) => b.id !== id); save(); };

  /* ---------- Respaldo ---------- */
  S.exportJSON = () => JSON.stringify({
    app: 'AgendaPro Local', version: 1, negocio: C.nombre, exportado: new Date().toISOString(),
    citas: state.citas, bloqueos: state.bloqueos
  }, null, 2);
  // mode: 'merge' | 'replace'. Lanza Error con mensaje legible si el archivo no es válido.
  S.importJSON = (text, mode) => {
    if (typeof text !== 'string' || text.length > 3e6) throw new Error('El archivo es demasiado grande o inválido.');
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('El archivo no es un JSON válido.'); }
    if (!o || typeof o !== 'object' || o.app !== 'AgendaPro Local' || !Array.isArray(o.citas)) {
      throw new Error('Este archivo no parece un respaldo de AgendaPro Local.');
    }
    const citas = o.citas.map(S.normCita).filter(Boolean);
    const bloqueos = (Array.isArray(o.bloqueos) ? o.bloqueos : []).map(S.normBloqueo).filter(Boolean);
    if (mode === 'replace') { state.citas = citas; state.bloqueos = bloqueos; }
    else {
      const upsert = (list, items) => items.forEach((it) => {
        const i = list.findIndex((x) => x.id === it.id);
        if (i >= 0) list[i] = it; else list.push(it);
      });
      upsert(state.citas, citas); upsert(state.bloqueos, bloqueos);
    }
    state.demoSembrado = true; save();
    return { citas: citas.length, bloqueos: bloqueos.length };
  };
  S.reset = () => { state = { citas: [], bloqueos: [], demoSembrado: true }; save(); };

  /* ---------- PIN (control de interfaz local, no es seguridad real) ---------- */
  S.getPin = () => {
    try { const p = localStorage.getItem(PIN_KEY); if (/^\d{4,8}$/.test(p || '')) return p; } catch (e) { /* ignore */ }
    return /^\d{4,8}$/.test(String(C.pin)) ? String(C.pin) : '1234';
  };
  S.setPin = (p) => {
    if (!/^\d{4,8}$/.test(p)) return false;
    try { localStorage.setItem(PIN_KEY, p); return true; } catch (e) { return false; }
  };
  S.isUnlocked = () => { try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; } };
  S.setUnlocked = (v) => { try { v ? sessionStorage.setItem(SESSION_KEY, '1') : sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } };

  /* ---------- Datos de demostración ---------- */
  S.sembrarDemo = () => {
    const sv = (id) => C.servicios.find((s) => s.id === id) || C.servicios[0];
    const plantillas = [
      ['Carlos Mendoza', '5511223344', ['combo'], ''],
      ['Luis Hernández', '5522334455', ['fade'], 'Quiere el degradado bajo, como la vez pasada.'],
      ['Andrea Ruiz', '5533445566', ['cejas', 'facial'], ''],
      ['Jorge Castillo', '5544556677', ['corte', 'barba'], ''],
      ['Miguel Ángel Soto', '5555667788', ['barba'], 'Llega 10 min antes.'],
      ['Diego Ramírez', '5566778899', ['tinte'], ''],
      ['Fernando Vega', '5577889900', ['corte'], ''],
      ['Roberto Díaz', '5588990011', ['fade', 'cejas'], '']
    ];
    const horas = ['10:00', '11:00', '12:30', '15:30', '17:00', '18:30'];
    const base = U.today();
    let k = 0;
    for (let off = -2; off <= 7 && k < 24; off++) {
      const d = U.addDays(base, off);
      if (!C.diasLaborales.includes(d.getDay())) continue;
      const cuantas = off === 0 ? 3 : (off % 2 === 0 ? 2 : 1);
      for (let j = 0; j < cuantas; j++) {
        const t = plantillas[(k + j * 3) % plantillas.length];
        const items = t[2].map(sv);
        const hora = horas[(j * 2 + (off + 2)) % horas.length];
        const minTotal = items.reduce((a, s) => a + s.duracion, 0);
        const ocupado = U.toMin(hora) + Math.ceil(minTotal / C.duracionBloque) * C.duracionBloque;
        const finDia = U.toMin((C.horarioPorDia && C.horarioPorDia[d.getDay()] && C.horarioPorDia[d.getDay()].fin) || C.horario.fin);
        if (ocupado > finDia) continue;
        const iso = U.toISO(d);
        // Evita empalmes entre las citas de demostración
        const choca = state.citas.some((c) => c.fecha === iso && U.toMin(c.hora) < ocupado && U.toMin(hora) < U.toMin(c.hora) + Math.ceil(c.duracion / C.duracionBloque) * C.duracionBloque);
        if (choca) continue;
        const pasada = off < 0 || (off === 0 && U.toMin(hora) < new Date().getHours() * 60 + new Date().getMinutes());
        const estado = pasada ? 'Completada' : (j % 2 === 0 ? 'Confirmada' : 'Pendiente');
        state.citas.push(S.normCita({
          id: 'DEMO-' + (k + 1) + '-' + j, servicios: items, fecha: iso, hora, nombre: t[0], telefono: t[1],
          notas: t[3], estado: (off === 3 && j === 0) ? 'Cancelada' : estado, origen: j === 1 ? 'manual' : 'web'
        }));
      }
      k++;
    }
    const manana = U.addDays(base, 4);
    if (C.diasLaborales.includes(manana.getDay())) {
      state.bloqueos.push(S.normBloqueo({ fecha: U.toISO(manana), desde: '16:00', hasta: '18:00', motivo: 'Trámite personal (demo)' }));
    }
    state.demoSembrado = true;
    save();
  };

  load();
  if (C.modoDemo && !state.demoSembrado) S.sembrarDemo();
})(typeof window !== 'undefined' ? window : globalThis);
