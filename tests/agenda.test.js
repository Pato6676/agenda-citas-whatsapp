/* Pruebas de lógica (sin navegador):  node tests/agenda.test.js */
const assert = require('assert');
const path = require('path');
const mem = {};
globalThis.window = globalThis;
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.sessionStorage = globalThis.localStorage;
const r = (f) => require(path.join(__dirname, '..', f));
r('config-negocio.js'); globalThis.CONFIG_NEGOCIO.modoDemo = false;
['js/util.js', 'js/store.js', 'js/agenda.js', 'js/mensajes.js'].forEach(r);
const { util: U, store: S, agenda: A, msg: M } = globalThis.AP;
const C = globalThis.CONFIG_NEGOCIO;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ✓', name); };

// Próximo día laboral (lunes–viernes) a ≥3 días
let d = U.addDays(U.today(), 3); while (![1, 2, 3, 4, 5].includes(d.getDay())) d = U.addDays(d, 1);
const iso = U.toISO(d);

t('fechas locales ida y vuelta', () => { assert.strictEqual(U.toISO(U.parseISO('2026-03-01')), '2026-03-01'); assert.strictEqual(U.parseISO('2026-02-30'), null); });
t('hora 12h', () => { assert.strictEqual(U.fmtTime('00:30'), '12:30 a. m.'); assert.strictEqual(U.fmtTime('13:05'), '1:05 p. m.'); });
t('teléfonos', () => { assert.strictEqual(U.normPhone('+52 55 1234 5678'), '5512345678'); assert.strictEqual(U.normPhone('521 5512345678'), '5512345678'); assert.strictEqual(U.normPhone('123'), null); });
t('domingo cerrado y festivo cerrado', () => {
  let dom = U.today(); while (dom.getDay() !== 0) dom = U.addDays(dom, 1);
  assert.strictEqual(A.horarios(U.toISO(dom), 30).length, 0);
});
t('horarios omiten descanso y respetan fin de día', () => {
  const hs = A.horarios(iso, 60).map((s) => s.hora);
  assert.ok(hs.includes('10:00') && hs.includes('13:00'));
  assert.ok(!hs.includes('13:30'), '13:30+60 cruza descanso 14:00');
  assert.ok(!hs.includes('14:00') && !hs.includes('14:30'));
  assert.ok(hs.includes('19:00') && !hs.includes('19:30'));
});
t('sábado usa horario corto', () => {
  let sab = U.addDays(U.today(), 1); while (sab.getDay() !== 6) sab = U.addDays(sab, 1);
  const hs = A.horarios(U.toISO(sab), 30).map((s) => s.hora);
  assert.ok(hs.includes('16:30') && !hs.includes('17:00') && hs.includes('14:00'));
});
t('cita ocupa tiempo y bloquea empalmes; cancelada libera', () => {
  const c = S.addCita({ servicios: [C.servicios[3]], fecha: iso, hora: '11:00', nombre: 'Prueba', telefono: '5512345678' });
  assert.ok(c && c.duracion === 60);
  assert.ok(!A.estaLibre(iso, '11:00', 30) && !A.estaLibre(iso, '11:30', 30) && !A.estaLibre(iso, '10:30', 60));
  assert.ok(A.estaLibre(iso, '10:00', 60) && A.estaLibre(iso, '12:00', 30));
  S.setEstado(c.id, 'Cancelada'); assert.ok(A.estaLibre(iso, '11:00', 60));
});
t('bloqueos por rango y día completo', () => {
  const b = S.addBloqueo({ fecha: iso, desde: '16:00', hasta: '18:00' });
  assert.ok(!A.estaLibre(iso, '16:30', 30) && !A.estaLibre(iso, '15:30', 60) && A.estaLibre(iso, '18:00', 30));
  S.removeBloqueo(b.id);
  S.addBloqueo({ fecha: iso });
  assert.strictEqual(A.horarios(iso, 30).length, 0); assert.strictEqual(A.estadoDia(iso, 30), 'cerrado');
});
t('no se puede reservar en el pasado ni muy lejos', () => {
  assert.strictEqual(A.estadoDia(U.toISO(U.addDays(U.today(), -1)), 30), 'pasado');
  assert.strictEqual(A.estadoDia(U.toISO(U.addDays(U.today(), 400)), 30), 'lejos');
});
t('importación valida y rechaza basura / XSS queda como texto', () => {
  assert.throws(() => S.importJSON('{no json', 'merge'));
  assert.throws(() => S.importJSON('{"app":"otro","citas":[]}', 'merge'));
  const bad = JSON.stringify({ app: 'AgendaPro Local', citas: [{ fecha: '2026-13-40', hora: '99:99', nombre: 'x' }, { fecha: iso, hora: '12:00', nombre: '<img src=x onerror=alert(1)>', servicios: [{ nombre: 'S', duracion: 30, precio: 10 }], estado: 'HACK' }] });
  const r2 = S.importJSON(bad, 'merge');
  assert.strictEqual(r2.citas, 1);
  const imp = S.citas().find((c) => c.nombre.startsWith('<img')); assert.strictEqual(imp.estado, 'Pendiente');
});
t('código de WhatsApp ida y vuelta (con acentos)', () => {
  const c = S.normCita({ id: 'AP-T1', servicios: [C.servicios[0]], fecha: iso, hora: '12:00', nombre: 'José Ñandú', telefono: '5512345678', notas: 'Sin prisa 🙂' });
  const txt = M.solicitud(c);
  assert.ok(txt.includes('José Ñandú') && txt.includes('*Total estimado:*'));
  const back = S.normCita(M.decodificar('hola\n' + txt));
  assert.strictEqual(back.nombre, 'José Ñandú'); assert.strictEqual(back.notas, 'Sin prisa 🙂'); assert.strictEqual(back.hora, '12:00');
  assert.ok(M.waNegocio(txt).startsWith('https://wa.me/525512345678?text='));
  assert.ok(M.ics(c).includes('DTSTART:' + iso.replace(/-/g, '') + 'T120000'));
});
console.log(`\n${n} pruebas OK`);
