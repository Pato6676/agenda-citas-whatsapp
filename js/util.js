/* AgendaPro Local — utilidades (fechas, formato, DOM seguro) */
(function (g) {
  'use strict';
  const AP = (g.AP = g.AP || {});
  const U = (AP.util = {});
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Fechas (siempre hora LOCAL, nunca toISOString) ---------- */
  U.toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  U.parseISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  };
  U.today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  U.addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  U.startOfWeek = (d) => U.addDays(d, -((d.getDay() + 6) % 7)); // lunes
  U.toMin = (hhmm) => {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm));
    return m ? +m[1] * 60 + +m[2] : null;
  };
  U.fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

  const fDateLong = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fDateShort = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  const fMonth = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' });
  U.fmtDateLong = (iso) => { const d = U.parseISO(iso); return d ? fDateLong.format(d) : ''; };
  U.fmtDateShort = (iso) => { const d = U.parseISO(iso); return d ? fDateShort.format(d) : ''; };
  U.fmtMonth = (d) => fMonth.format(d);
  U.fmtTime = (hhmm) => {
    const m = U.toMin(hhmm);
    if (m === null) return '';
    const h = Math.floor(m / 60);
    return `${h % 12 || 12}:${pad(m % 60)} ${h < 12 ? 'a. m.' : 'p. m.'}`;
  };
  U.fmtDuration = (min) => {
    const h = Math.floor(min / 60), m = min % 60;
    return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`;
  };
  U.fmtMoney = (n) => {
    const v = Number(n) || 0;
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN',
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2
    }).format(v);
  };

  /* ---------- Texto y teléfonos ---------- */
  U.clean = (s, max, keepNewlines) => {
    let t = String(s == null ? '' : s);
    t = keepNewlines ? t.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '') : t.replace(/[\u0000-\u001F\u007F]/g, ' ');
    t = t.replace(/[​-‏‪-‮⁦-⁩]/g, ''); // invisibles / bidi
    return t.trim().slice(0, max || 200);
  };
  // Devuelve 10 dígitos (México) o null.
  U.normPhone = (raw) => {
    let d = String(raw == null ? '' : raw).replace(/\D/g, '');
    if (d.length === 13 && d.startsWith('521')) d = d.slice(3);
    else if (d.length === 12 && d.startsWith('52')) d = d.slice(2);
    return /^\d{10}$/.test(d) ? d : null;
  };
  U.fmtPhone = (p) => (/^\d{10}$/.test(p) ? `${p.slice(0, 2)} ${p.slice(2, 6)} ${p.slice(6)}` : String(p || ''));
  U.uid = () => 'AP-' + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

  /* ---------- DOM seguro: todo texto entra como nodo de texto ---------- */
  U.h = function (tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k.startsWith('on')) continue; // nunca atributos on* como string
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k === 'value') el.value = v;
        else if (k === 'href' && !/^(https?:|tel:|mailto:|#)/i.test(String(v))) continue;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (let i = 2; i < arguments.length; i++) U.append(el, arguments[i]);
    return el;
  };
  U.append = (el, c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach((x) => U.append(el, x));
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  U.clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  /* ---------- Archivos y portapapeles ---------- */
  U.download = (filename, text, mime) => {
    const blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  };
  U.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fallback */ }
    try {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    } catch (e) { return false; }
  };
  U.toast = (msg, kind) => {
    const box = document.getElementById('toasts');
    if (!box) return;
    const t = U.h('div', { class: 'toast ' + (kind || ''), role: 'status', text: msg });
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3000);
  };
  U.openExternal = (url) => {
    // Sin la opción 'noopener' (devolvería siempre null); se desvincula manualmente.
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (e) { /* ignore */ } }
    else window.location.href = url; // popup bloqueado: abre en la misma pestaña (la cita ya quedó guardada)
  };

  /* ---------- Color ---------- */
  U.textOn = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '#111111';
    const n = parseInt(m[1], 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    return (r * 299 + gg * 587 + b * 114) / 1000 > 150 ? '#111111' : '#ffffff';
  };
})(typeof window !== 'undefined' ? window : globalThis);
