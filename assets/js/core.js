/* ============================================================
   LPF MANAGER 2027 RENEWED — NÚCLEO
   Utilidades, iconografía, estado persistente y componentes.
   Sin dependencias. Ejecutable en local (file://).
   ============================================================ */
(function () {
  "use strict";

  var LPFM = window.LPFM = window.LPFM || {};

  LPFM.VERSION = "1.0.0";
  LPFM.BUILD = "2026.12.14";
  LPFM.PHASE = 1;
  LPFM.APP_NAME = "LPF Manager 2027 Renewed";
  LPFM.STORAGE_KEY = "lpfm2027renewed.ui.v1";
  LPFM.actions = LPFM.actions || {};
  LPFM.tabState = LPFM.tabState || {};
  LPFM.filters = LPFM.filters || {};
  LPFM.dirty = false;
  LPFM.lastSaved = 0;
  LPFM.storageOK = true;

  /* ============================================================
     UTILIDADES BÁSICAS
     ============================================================ */
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }
  function debounce(fn, ms) {
    var timer;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  }
  function deepMerge(base, patch) {
    if (Array.isArray(base)) return Array.isArray(patch) ? patch : base;
    if (base && typeof base === "object" && patch && typeof patch === "object") {
      var out = {};
      var key;
      for (key in base) if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key];
      for (key in patch) if (Object.prototype.hasOwnProperty.call(patch, key)) out[key] = deepMerge(base[key], patch[key]);
      return out;
    }
    return patch === undefined ? base : patch;
  }

  /* ---------- Fechas (sin dependencias, hora local) ---------- */
  function dateParts(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function parseISO(iso) {
    var p = dateParts(iso);
    return p ? new Date(p.y, p.m - 1, p.d) : null;
  }
  function toISO(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
  }
  function todayISO() { return toISO(new Date()); }
  function offsetISO(days, base) {
    var d = base ? parseISO(base) : new Date();
    d.setDate(d.getDate() + days);
    return toISO(d);
  }
  function addDays(iso, days) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + days);
    return toISO(d);
  }
  function sameDay(a, b) { return String(a) === String(b); }
  function daysBetween(a, b) {
    var da = parseISO(a), db = parseISO(b);
    return Math.round((db - da) / 86400000);
  }
  var MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DOW = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
  var DOW_LONG = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
  function fmtDate(iso, style) {
    var p = dateParts(iso);
    if (!p) return "—";
    if (style === "long") return p.d + " de " + MONTHS[p.m - 1] + " de " + p.y;
    if (style === "month") return MONTHS[p.m - 1] + " " + p.y;
    if (style === "weekday") {
      var d = parseISO(iso);
      return DOW_LONG[(d.getDay() + 6) % 7] + " " + p.d + " " + MONTHS_SHORT[p.m - 1];
    }
    return p.d + " " + MONTHS_SHORT[p.m - 1] + " " + p.y;
  }
  function fmtRelative(iso) {
    if (!iso) return "";
    var diff = daysBetween(todayISO(), iso);
    if (diff === 0) return "Hoy";
    if (diff === 1) return "Mañana";
    if (diff === -1) return "Ayer";
    if (diff > 1 && diff < 7) return "En " + diff + " días";
    if (diff < -1 && diff > -7) return "Hace " + Math.abs(diff) + " días";
    return fmtDate(iso);
  }
  function monthMatrix(year, month) {
    var first = new Date(year, month, 1);
    var startCol = (first.getDay() + 6) % 7;
    var start = new Date(year, month, 1 - startCol);
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({ iso: toISO(d), day: d.getDate(), month: d.getMonth(), year: d.getFullYear(), outside: d.getMonth() !== month });
    }
    return cells;
  }
  function minuteOfDay() {
    var n = new Date();
    return pad2(n.getHours()) + ":" + pad2(n.getMinutes());
  }
  function friendlyStamp(ms) {
    var d = new Date(ms || Date.now());
    return d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  LPFM.u = {
    esc: esc, $: $, $$: $$, pad2: pad2, clamp: clamp, uid: uid, debounce: debounce,
    deepMerge: deepMerge, parseISO: parseISO, toISO: toISO, todayISO: todayISO,
    offsetISO: offsetISO, addDays: addDays, sameDay: sameDay, daysBetween: daysBetween,
    fmtDate: fmtDate, fmtRelative: fmtRelative, monthMatrix: monthMatrix,
    minuteOfDay: minuteOfDay, friendlyStamp: friendlyStamp,
    MONTHS: MONTHS, MONTHS_SHORT: MONTHS_SHORT, DOW: DOW, DOW_LONG: DOW_LONG
  };

  /* ============================================================
     ICONOGRAFÍA (SVG en línea, trazo uniforme)
     ============================================================ */
  var ICONS = {
    home: '<path d="M3 10.4 12 3l9 7.4"/><path d="M5.2 9.3V21h13.6V9.3"/><path d="M9.5 21v-6.2h5V21"/>',
    grid: '<rect x="3.2" y="3.2" width="7.2" height="7.2" rx="1"/><rect x="13.6" y="3.2" width="7.2" height="7.2" rx="1"/><rect x="3.2" y="13.6" width="7.2" height="7.2" rx="1"/><rect x="13.6" y="13.6" width="7.2" height="7.2" rx="1"/>',
    inbox: '<path d="M3.5 4.5h17v15h-17z"/><path d="M3.5 14h4.4l1.5 2.2h5.2l1.5-2.2h4.4"/>',
    news: '<path d="M4 4h13.2v16H4z"/><path d="M17.2 8H21v12H4"/><path d="M7 8h7.2M7 11.2h7.2M7 14.4h4.4"/>',
    calendar: '<rect x="3.2" y="5" width="17.6" height="16" rx="2"/><path d="M8 2.8v4.4M16 2.8v4.4M3.2 10h17.6"/><path d="M7.4 14h.01M12 14h.01M16.6 14h.01M7.4 17.6h.01M12 17.6h.01"/>',
    tasks: '<path d="M9.2 5.4h10.6M9.2 12h10.6M9.2 18.6h10.6"/><path d="m2.8 5.2 1.4 1.4 2.4-2.6"/><path d="m2.8 11.8 1.4 1.4 2.4-2.6"/><path d="m2.8 18.4 1.4 1.4 2.4-2.6"/>',
    activity: '<path d="M2.8 12h3.7l2.8 7.4L14 4.6l2.5 7.4h4.7"/>',
    users: '<path d="M15.8 20v-1.5a3.6 3.6 0 0 0-3.6-3.6H7.2a3.6 3.6 0 0 0-3.6 3.6V20"/><circle cx="9.7" cy="7.2" r="3.6"/><path d="M20.4 20v-1.5a3.6 3.6 0 0 0-2.7-3.5"/><path d="M15.9 3.8a3.6 3.6 0 0 1 0 6.9"/>',
    user: '<circle cx="12" cy="7.6" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    pitch: '<rect x="2.8" y="3.4" width="18.4" height="17.2" rx="1"/><path d="M2.8 12h18.4"/><circle cx="12" cy="12" r="3.4"/><path d="M2.8 7.6h3.4v8.8H2.8M21.2 7.6h-3.4v8.8h3.4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.4 20.4-4-4"/>',
    binoculars: '<circle cx="6.4" cy="15.6" r="3.6"/><circle cx="17.6" cy="15.6" r="3.6"/><path d="M10 15.6h4M8.3 12.3 10 5.2h4l1.7 7.1"/><path d="M6.4 12V8.4h2M17.6 12V8.4h-2"/>',
    dumbbell: '<path d="M7 7.8v8.4M3.4 9.4v5.2M17 7.8v8.4M20.6 9.4v5.2M7 12h10"/>',
    shield: '<path d="M12 2.8 20 6v6.1c0 5-3.4 8.3-8 10.1-4.6-1.8-8-5.1-8-10.1V6z"/><path d="m8.8 12 2.2 2.2 4.4-4.6"/>',
    trophy: '<path d="M8 3.8h8v5.4a4 4 0 0 1-8 0z"/><path d="M8 5.2H4.8v1.9a3.2 3.2 0 0 0 3.2 3.2M16 5.2h3.2v1.9a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2v3.6M9.2 21h5.6M10 17h4l.8 4H9.2z"/>',
    settings: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.6v2.9M12 18.5v2.9M2.6 12h2.9M18.5 12h2.9M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h7M15 18h5"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    bell: '<path d="M6 9.4a6 6 0 0 1 12 0c0 4.8 2 6.1 2 6.1H4s2-1.3 2-6.1"/><path d="M9.8 19.4h4.4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.3.7c0 1.8-2.7 2.1-2.7 3.8"/><path d="M12 17.2h.01"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 4.7 4.7L19.5 6.9"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12.2 2.5 2.5 5.1-5.4"/>',
    alert: '<path d="M12 3.2 22 20.4H2z"/><path d="M12 9v4.6M12 17.2h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 10.4v5.4M12 7.6h.01"/>',
    lock: '<rect x="4.6" y="10.2" width="14.8" height="10.4" rx="1.6"/><path d="M8 10.2V7.4a4 4 0 0 1 8 0v2.8"/>',
    unlock: '<rect x="4.6" y="10.2" width="14.8" height="10.4" rx="1.6"/><path d="M8 10.2V7.4a4 4 0 0 1 7.6-1.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    filter: '<path d="M3.4 5.2h17.2l-6.7 7.7v5.9l-3.8 1.9v-7.8z"/>',
    sort: '<path d="M8 5v14M4.6 15.4 8 19l3.4-3.6M16 19V5M12.6 8.6 16 5l3.4 3.6"/>',
    star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
    trash: '<path d="M3.8 6.2h16.4M8.4 6.2V4.4h7.2v1.8M18.4 6.2l-.9 14.2H6.5L5.6 6.2M9.8 10v6.6M14.2 10v6.6"/>',
    edit: '<path d="M4 20h4.4L20 8.4 15.6 4 4 15.6z"/><path d="m13.4 6.2 4.4 4.4"/>',
    copy: '<rect x="8.4" y="8.4" width="12" height="12" rx="1.6"/><path d="M15.6 8.4V4.4H4.4v11.2h4"/>',
    database: '<ellipse cx="12" cy="5.6" rx="8" ry="3"/><path d="M4 5.6v12.8c0 1.7 3.6 3 8 3s8-1.3 8-3V5.6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    keyboard: '<rect x="2.8" y="6" width="18.4" height="12" rx="1.6"/><path d="M6.4 9.6h.01M9.6 9.6h.01M12.8 9.6h.01M16 9.6h.01M6.4 12.8h.01M9.6 12.8h.01M12.8 12.8h.01M16 12.8h.01M8 15.4h8"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1 2.2-2.1 0-1.7-1.6-1.9-1.6-3.3 0-1 .8-1.8 2-1.8h1.7A4.7 4.7 0 0 0 21 9.1C21 5.4 17 3 12 3z"/><circle cx="7.6" cy="10.2" r="1.1"/><circle cx="10.6" cy="6.9" r="1.1"/><circle cx="15" cy="7.4" r="1.1"/>',
    eye: '<path d="M2.4 12s3.5-6.4 9.6-6.4S21.6 12 21.6 12s-3.5 6.4-9.6 6.4S2.4 12 2.4 12z"/><circle cx="12" cy="12" r="2.9"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.8A9.7 9.7 0 0 1 12 5.6c6.1 0 9.6 6.4 9.6 6.4a17 17 0 0 1-3 3.7M6.4 6.8A17.5 17.5 0 0 0 2.4 12s3.5 6.4 9.6 6.4a9.3 9.3 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    accessibility: '<circle cx="12" cy="4.2" r="1.8"/><path d="M4.8 8.4h14.4M12 8.4v5.2M12 13.6 8.4 21M12 13.6 15.6 21"/>',
    export: '<path d="M12 15.6V3.6M7.8 7.8 12 3.6l4.2 4.2"/><path d="M4.4 14.4v5.2h15.2v-5.2"/>',
    import: '<path d="M12 3.6v12M7.8 11.4 12 15.6l4.2-4.2"/><path d="M4.4 14.4v5.2h15.2v-5.2"/>',
    refresh: '<path d="M20.4 11.2a8.4 8.4 0 1 0-.4 3.4"/><path d="M20.8 4.8v6.2h-6.2"/>',
    play: '<path d="M7.4 4.6v14.8L20 12z"/>',
    arrowRight: '<path d="M4 12h15.4M13.8 6.4 19.4 12l-5.6 5.6"/>',
    arrowLeft: '<path d="M20 12H4.6M10.2 6.4 4.6 12l5.6 5.6"/>',
    chevronDown: '<path d="m6 9.4 6 6 6-6"/>',
    chevronUp: '<path d="m6 14.6 6-6 6 6"/>',
    chevronLeft: '<path d="M14.6 6 8.6 12l6 6"/>',
    chevronRight: '<path d="M9.4 6l6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.6 2.2"/>',
    pin: '<path d="M12 21s7-6.3 7-11.2A7 7 0 0 0 5 9.8C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.6" r="2.4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1.6"/><path d="m3.6 6.4 8.4 6.6 8.4-6.6"/>',
    mailOpen: '<path d="M3.4 9.4 12 3.4l8.6 6v10.2H3.4z"/><path d="m3.4 9.4 8.6 6 8.6-6"/>',
    file: '<path d="M6 2.8h8l4 4V21H6z"/><path d="M14 2.8v4.4h4M9 12h6M9 15.4h6M9 8.6h2.4"/>',
    link: '<path d="M9.8 14.2a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3"/><path d="M14.2 9.8a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3"/>',
    external: '<path d="M13.6 4h6.4v6.4M20 4l-9.4 9.4"/><path d="M18 14.2v5.4H4.4V6h5.4"/>',
    save: '<path d="M4.4 3.6h12.8l2.4 2.4v14.4H4.4z"/><path d="M7.8 3.6v5.2h7.4V3.6M7.8 20.4v-6.2h8.4v6.2"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    briefcase: '<rect x="3" y="7.6" width="18" height="12.8" rx="1.6"/><path d="M8.6 7.6V5.4h6.8v2.2M3 12.4h18"/>',
    coins: '<ellipse cx="9" cy="5.6" rx="5.6" ry="2.4"/><path d="M3.4 5.6v4c0 1.3 2.5 2.4 5.6 2.4s5.6-1.1 5.6-2.4v-4"/><path d="M9 12c0 1.3 2.5 2.4 5.6 2.4s5.6-1.1 5.6-2.4V8"/><ellipse cx="14.6" cy="8" rx="5.6" ry="2.4"/><path d="M3.4 9.6v4c0 1.3 2.5 2.4 5.6 2.4M14.6 14.4c0 1.3 2.5 2.4 5.6 2.4"/>',
    chart: '<path d="M4 3.6v16.8h16.4"/><path d="M7.6 16.4v-4.8M11.8 16.4V8.2M16 16.4v-6.8M20.2 16.4V6.4"/>',
    flag: '<path d="M5.4 21V3.4M5.4 4.2h13.2l-3 4.2 3 4.2H5.4"/>',
    wrench: '<path d="M20.2 6.4a5 5 0 0 1-6.6 6.6L7 19.6a2.4 2.4 0 1 1-3.4-3.4l6.6-6.6a5 5 0 0 1 6.6-6.6l-3 3 3.4 3.4z"/>',
    building: '<path d="M4 21V4.4h10.4V21M14.4 9.4H20V21M7.4 8h3.4M7.4 11.6h3.4M7.4 15.2h3.4M17 12.8h.01M17 16.4h.01"/><path d="M2.4 21h19.2"/>',
    heart: '<path d="M20.4 5.6a5 5 0 0 0-7.1 0L12 6.9l-1.3-1.3a5 5 0 1 0-7.1 7.1L12 21l8.4-8.3a5 5 0 0 0 0-7.1z"/>',
    archive: '<rect x="3" y="4" width="18" height="4.4" rx="1"/><path d="M4.6 8.4V20h14.8V8.4M9.4 12.4h5.2"/>',
    reply: '<path d="M9.4 6.4 3.4 12l6 5.6"/><path d="M3.4 12h9.4a7.4 7.4 0 0 1 7.4 7.4v1"/>',
    forward: '<path d="M14.6 6.4 20.6 12l-6 5.6"/><path d="M20.6 12h-9.4A7.4 7.4 0 0 0 3.8 19.4v1"/>',
    monitor: '<rect x="3" y="4.4" width="18" height="12.4" rx="1.6"/><path d="M8.4 20.4h7.2M12 16.8v3.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7"/>',
    xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    layers: '<path d="m12 3 9 4.6-9 4.6-9-4.6z"/><path d="m3 12 9 4.6 9-4.6M3 16.4 12 21l9-4.6"/>',
    clipboard: '<rect x="5.4" y="4.4" width="13.2" height="17" rx="1.4"/><path d="M9 4.4V3h6v1.4M8.8 9h6.4M8.8 12.6h6.4M8.8 16.2h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    book: '<path d="M4 4.4h6a2.6 2.6 0 0 1 2 2.6V21a2.2 2.2 0 0 0-2-2H4z"/><path d="M20 4.4h-6a2.6 2.6 0 0 0-2 2.6V21a2.2 2.2 0 0 1 2-2h6z"/>',
    type: '<path d="M5 6.4V4.4h14v2M12 4.4V20M8.6 20h6.8"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
    sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.6 16.4l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    route: '<circle cx="6" cy="19" r="2.4"/><circle cx="18" cy="5" r="2.4"/><path d="M8.4 19h5.2a4.4 4.4 0 0 0 0-8.8H10a4.2 4.2 0 0 1 0-8.4"/>',
    calendarPlus: '<rect x="3.2" y="5" width="17.6" height="16" rx="2"/><path d="M8 2.8v4.4M16 2.8v4.4M3.2 10h17.6M12 13v5M9.5 15.5h5"/>',
    printer: '<path d="M6.4 8V3.4h11.2V8"/><rect x="3" y="8" width="18" height="7.6" rx="1.4"/><path d="M6.4 13h11.2v7.6H6.4z"/>',
    share: '<circle cx="18" cy="5.4" r="2.4"/><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="18.6" r="2.4"/><path d="m8.2 10.9 7.6-4.2M8.2 13.1l7.6 4.2"/>',
    bookmark: '<path d="M6 3.4h12v17.2L12 16.4l-6 4.2z"/>',
    circle: '<circle cx="12" cy="12" r="8.4"/>',
    dot: '<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>',
    square: '<rect x="4.4" y="4.4" width="15.2" height="15.2" rx="1.4"/>',
    arrowUpRight: '<path d="M7 17 17 7M8.4 7H17v8.6"/>',
    sunMedium: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12h2.2M19 12h2.2M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>'
  };

  function icon(name, cls) {
    var body = ICONS[name] || ICONS.circle;
    return '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
  }
  LPFM.icon = icon;
  LPFM.ICONS = ICONS;

  /* ============================================================
     FASES DEL PROYECTO
     ============================================================ */
  LPFM.phases = {
    1: { name: "Interfaz y menú", short: "Fase 1", desc: "Shell, navegación, vistas y componentes visuales.", state: "En desarrollo" },
    2: { name: "Datos y plantillas", short: "Fase 2", desc: "Modelo de datos local, plantillas y configuradores.", state: "Planificada" },
    3: { name: "Simulación", short: "Fase 3", desc: "Motor de simulación y avance de calendario.", state: "Planificada" },
    4: { name: "Mercado y competición", short: "Fase 4", desc: "Mercado de pases, competiciones y estadísticas.", state: "Planificada" },
    5: { name: "Pulido y equilibrio", short: "Fase 5", desc: "Balance, rendimiento y contenido ampliado.", state: "Planificada" }
  };

  /* ============================================================
     ESTADO POR DEFECTO
     ============================================================ */
  function seedState() {
    var t = todayISO();
    return {
      version: 1,
      settings: {
        accent: "celeste",
        density: "compact",
        contrast: "normal",
        motion: "full",
        fontScale: "normal",
        confirmLeave: true,
        showPhaseBadges: true,
        showTooltips: true,
        startRoute: "portal/panel",
        userName: "Héctor Malbrán",
        userRole: "Entrenador",
        userInitials: "HM",
        autosave: true,
        clock24: true
      },
      ui: {
        inboxRead: ["m_seed_7", "m_seed_8"],
        starredMail: ["m_seed_2"],
        archivedMail: ["m_seed_8"],
        newsRead: ["n_seed_1"],
        starredNews: ["n_seed_3"],
        notifRead: ["nt_seed_4"],
        formation: "4-3-3",
        mentality: "Equilibrado",
        tacticName: "Base 4-3-3",
        training: {},
        club: {
          name: "Club Atlético Meridiano",
          short: "MER",
          nickname: "Los del Parque",
          city: "Meridiano",
          stadium: "Estadio del Parque",
          founded: "1947",
          primary: "#64b5e6",
          secondary: "#d7b26a",
          motto: "Identidad de demostración para la Fase 1"
        },
        notes: [
          { id: "note_seed_1", title: "Criterios de la Fase 1", body: "La interfaz debe ser navegable de punta a punta, sin exponer jugadores, partidos ni datos deportivos reales.", tag: "Producto", updated: t },
          { id: "note_seed_2", title: "Próxima revisión visual", body: "Revisar densidad de tablas y jerarquía del encabezado contextual a 1920×1080 con zoom al 90%.", tag: "Diseño", updated: offsetISO(-2) },
          { id: "note_seed_3", title: "Pendientes de accesibilidad", body: "Verificar foco visible, contraste alto y navegación completa por teclado antes de cerrar la fase.", tag: "QA", updated: offsetISO(-4) }
        ],
        tasks: [
          { id: "task_seed_1", title: "Revisar navegación principal", detail: "Confirmar que las ocho categorías y todas sus subsecciones abren sin errores.", status: "progress", priority: "alta", due: offsetISO(2), owner: "Diseño" },
          { id: "task_seed_2", title: "Probar buscador global", detail: "Validar coincidencias, navegación con teclado y rutas sin resultados.", status: "progress", priority: "alta", due: offsetISO(3), owner: "Frontend" },
          { id: "task_seed_3", title: "Revisar estados vacíos", detail: "Cada módulo debe explicar con honestidad qué falta y en qué fase llega.", status: "review", priority: "media", due: offsetISO(5), owner: "Producto" },
          { id: "task_seed_4", title: "Checklist de 1920×1080", detail: "Sin desbordes horizontales ni elementos fuera de pantalla al 90% de zoom.", status: "backlog", priority: "media", due: offsetISO(8), owner: "QA" },
          { id: "task_seed_5", title: "Exportar configuración", detail: "Verificar descarga y reimportación del archivo JSON local.", status: "backlog", priority: "baja", due: offsetISO(10), owner: "Frontend" },
          { id: "task_seed_6", title: "Documentar atajos", detail: "Sincronizar la pantalla de atajos con los manejadores reales del teclado.", status: "done", priority: "baja", due: offsetISO(-1), owner: "Docs" }
        ],
        calEvents: [
          { id: "cal_seed_1", date: t, title: "Revisión de interfaz Fase 1", type: "milestone", note: "Recorrido completo de navegación y estados." },
          { id: "cal_seed_2", date: offsetISO(3), title: "Congelamiento de estilos", type: "qa", note: "No se aceptan cambios visuales sin revisión." },
          { id: "cal_seed_3", date: offsetISO(7), title: "Pruebas en 1920×1080", type: "qa", note: "Zoom 90%, sin desbordes ni scroll global." },
          { id: "cal_seed_4", date: offsetISO(12), title: "Cierre de Fase 1", type: "phase", note: "Entrega del menú completo y documentación." },
          { id: "cal_seed_5", date: offsetISO(18), title: "Inicio de Fase 2", type: "release", note: "Modelo de datos y configuradores." },
          { id: "cal_seed_6", date: offsetISO(-4), title: "Kickoff del proyecto", type: "reminder", note: "Definición de alcance y identidad Renewed." }
        ],
        lists: [
          { id: "list_seed_1", name: "Revisión de interfaz", desc: "Puntos de control visual antes de cerrar la fase.", color: "#64b5e6", count: 0, updated: offsetISO(-1) },
          { id: "list_seed_2", name: "Ideas para Fase 2", desc: "Conceptos de datos que no se implementan todavía.", color: "#d7b26a", count: 0, updated: offsetISO(-3) }
        ],
        activity: [
          { id: "act_seed_1", icon: "checkCircle", type: "ok", title: "Sistema de diseño aplicado", detail: "Tokens, componentes y densidades listos.", time: offsetISO(0) },
          { id: "act_seed_2", icon: "pitch", type: "info", title: "Pizarra táctica preparada", detail: "Vista de formación sin jugadores reales.", time: offsetISO(-1) },
          { id: "act_seed_3", icon: "shield", type: "info", title: "Alcance de Fase 1 verificado", detail: "Sin plantillas, partidos ni mercado funcional.", time: offsetISO(-2) }
        ],
        savedSearches: []
      },
      meta: {
        createdAt: Date.now(),
        lastVisit: Date.now(),
        visits: 1,
        lastRoute: "portal/panel"
      }
    };
  }

  var DEFAULT_STATE = seedState();

  LPFM.seed = {
    inbox: [
      {
        id: "m_seed_1", from: "Dirección del proyecto", role: "Coordinación", date: offsetISO(0), time: "09:12",
        subject: "Bienvenido a la Fase 1 de Renewed",
        preview: "El objetivo de esta entrega es la interfaz completa: navegación, vistas, modales y estados.",
        tag: "Proyecto", unread: true,
        body: "<p>La <b>Fase 1</b> de LPF Manager 2027 Renewed se concentra exclusivamente en la interfaz y los menús. No hay jugadores, plantillas, partidos ni mercado de pases funcionando.</p><p>Todo lo que veas está construido con HTML, CSS y JavaScript locales. Podés recorrer las ocho categorías, abrir cada subsección y comprobar que cada pantalla tiene su propio encabezado, barra de herramientas, acciones y estados vacíos honestos.</p><h4>Qué revisar</h4><ul><li>Navegación completa entre categorías y subsecciones.</li><li>Buscador global con teclado y rutas.</li><li>Modales, notificaciones internas y menús desplegables.</li><li>Ausencia total de datos deportivos reales.</li></ul><p>Las funciones de simulación y competición están marcadas con su fase correspondiente y explican cuándo estarán disponibles.</p>"
      },
      {
        id: "m_seed_2", from: "Equipo de diseño", role: "Diseño de producto", date: offsetISO(0), time: "08:40",
        subject: "Identidad Renewed: grafito, celeste y oro",
        preview: "La paleta se aparta por completo de la referencia. Revisá densidades y contraste.",
        tag: "Diseño", unread: true,
        body: "<p>La identidad <b>Renewed</b> usa superficies de grafito profundo, un acento celeste y un secundario dorado. La acción principal se reserva al verde.</p><p>El sistema incluye cuatro acentos, tres densidades, escala de texto ampliada, alto contraste y movimiento reducido. Todo se guarda en el navegador y se puede restaurar desde Sistema → Datos.</p><p>Si encontrás una pantalla con demasiada altura o columnas que se salen del ancho, anotalo en el centro de tareas.</p>"
      },
      {
        id: "m_seed_3", from: "QA de interfaz", role: "Control de calidad", date: offsetISO(-1), time: "17:25",
        subject: "Checklist de navegación y estados activos",
        preview: "Confirmar subrayados, pestañas, menús y ausencia de alert/confirm/prompt nativos.",
        tag: "QA", unread: true,
        body: "<p>Checklist para la revisión de esta semana:</p><ul><li>Las ocho categorías deben mostrar su subsección activa.</li><li>Las pestañas del encabezado deben cambiar el contenido sin recargar la página.</li><li>Los menús deben cerrarse con Escape y clic externo.</li><li>Ningún flujo debe usar <b>alert</b>, <b>confirm</b> ni <b>prompt</b> del navegador.</li><li>El buscador debe abrirse con la barra inclinada y navegarse con flechas.</li></ul><p>Los avisos de fase deben ser modales internos, no ventanas del sistema.</p>"
      },
      {
        id: "m_seed_4", from: "Documentación", role: "Equipo técnico", date: offsetISO(-2), time: "11:05",
        subject: "Cómo abrir el proyecto y dónde se guardan los datos",
        preview: "El archivo principal funciona con doble clic. La configuración vive en localStorage.",
        tag: "Soporte", unread: true,
        body: "<p>Abrí <b>LPF_MANAGER_2027_RENEWED_MENU.html</b> con doble clic. No hace falta servidor ni conexión.</p><p>La configuración de interfaz, las tareas, las notas, el calendario y la identidad del club se guardan en <b>localStorage</b> bajo la clave <b>lpfm2027renewed.ui.v1</b>. Si el navegador bloquea el almacenamiento en archivos locales, la aplicación sigue funcionando en memoria y lo informa en Sistema → Datos.</p><p>Podés exportar un JSON y volver a importarlo desde la misma pantalla.</p>"
      },
      {
        id: "m_seed_5", from: "Dirección del proyecto", role: "Coordinación", date: offsetISO(-3), time: "16:18",
        subject: "Alcance cerrado: nada de jugadores ni partidos",
        preview: "Toda tabla deportiva debe quedar como armazón visual con un mensaje de fase.",
        tag: "Proyecto", unread: false,
        body: "<p>Recordatorio de alcance: en esta fase <b>no</b> se implementan jugadores, equipos reales, plantillas, estadísticas, mercado de pases, partidos, simulador ni motor de partido.</p><p>Las pantallas de esas áreas pueden mostrar estructura, columnas y acciones, pero nunca datos inventados que parezcan reales. El estado vacío debe decir con claridad qué falta y en qué fase llega.</p><p>La identidad del club es un marcador de posición editable, no un equipo participante.</p>"
      },
      {
        id: "m_seed_6", from: "Equipo de diseño", role: "Diseño de producto", date: offsetISO(-4), time: "10:32",
        subject: "Densidad compacta aprobada para 1920×1080",
        preview: "La densidad compacta es la predeterminada. Estándar y amplia quedan como opciones.",
        tag: "Diseño", unread: false,
        body: "<p>Con el navegador al 90% de zoom y una ventana de 1920×1080, la densidad compacta permite ver el encabezado, la barra de herramientas y el contenido principal sin scroll global.</p><p>El scroll queda restringido a los paneles internos. Si una tabla necesita más filas, su contenedor scrollea; el shell no.</p>"
      },
      {
        id: "m_seed_7", from: "Soporte interno", role: "Asistencia", date: offsetISO(-5), time: "14:50",
        subject: "Atajos disponibles en esta entrega",
        preview: "Barra para buscar, F1 para ayuda, Mayús+N para notificaciones y Escape para cerrar.",
        tag: "Soporte", unread: false,
        body: "<p>Atajos activos:</p><ul><li><b>/</b> o <b>Ctrl+K</b>: buscador global.</li><li><b>F1</b>: ayuda y atajos.</li><li><b>Mayús+N</b>: centro de notificaciones.</li><li><b>Escape</b>: cierra la capa superior.</li><li><b>Alt+1…8</b>: salta a cada categoría principal.</li></ul><p>La lista completa está en Sistema → Atajos.</p>"
      },
      {
        id: "m_seed_8", from: "Registro del proyecto", role: "Historial", date: offsetISO(-8), time: "09:00",
        subject: "Actas anteriores archivadas",
        preview: "Los mensajes cerrados se conservan en el archivo local de la bandeja.",
        tag: "Archivo", unread: false,
        body: "<p>Este mensaje está archivado. La bandeja conserva el historial local y permite restaurar elementos desde el filtro <b>Archivados</b>.</p>"
      }
    ],
    news: [
      {
        id: "n_seed_1", category: "Proyecto", date: offsetISO(0), author: "Mesa de producto", read: 4,
        title: "Renewed arranca con una interfaz completa y sin datos deportivos",
        excerpt: "La Fase 1 entrega navegación, vistas y componentes. El simulador y las plantillas quedan para etapas posteriores.",
        body: "<p>LPF Manager 2027 Renewed inicia con una decisión de alcance clara: <b>primero la interfaz</b>. Esta entrega permite recorrer todas las categorías y subsecciones, probar la navegación y evaluar la densidad visual sin exponer jugadores, partidos ni estadísticas.</p><p>El objetivo es que la estructura esté terminada antes de incorporar cualquier modelo de datos deportivo. Así se evita construir pantallas sobre supuestos que después cambian.</p><h3>Qué incluye</h3><ul><li>Ocho categorías principales y 52 subsecciones.</li><li>Encabezado contextual con pestañas y acciones propias.</li><li>Buscador global, notificaciones, modales y menús internos.</li><li>Estados vacíos honestos con la fase en la que llega cada módulo.</li></ul><p>La acción <b>Continuar</b> no simula nada: abre un aviso que explica que el avance de calendario pertenece a la Fase 3.</p>"
      },
      {
        id: "n_seed_2", category: "Diseño", date: offsetISO(-1), author: "Estudio Renewed", read: 6,
        title: "Una identidad propia: grafito, celeste y oro",
        excerpt: "El nuevo sistema visual se apoya en superficies densas, bordes finos y acentos medidos.",
        body: "<p>La identidad Renewed no reutiliza la paleta ni los componentes del proyecto anterior. Las superficies parten de un grafito profundo, el acento principal es celeste y el dorado se reserva para logros y jerarquías secundarias.</p><p>El verde queda exclusivamente para la acción principal de avance, de modo que el usuario identifique rápido el único botón crítico de la barra superior.</p><h3>Decisiones visibles</h3><ul><li>Radios de 3 píxeles y tablas de 23 a 27 píxeles de alto.</li><li>Tipografía Segoe UI y cifras en Consolas o Cascadia Mono.</li><li>Encabezados en mayúsculas pequeñas con seguimiento amplio.</li><li>Cuatro acentos, tres densidades y modo de alto contraste.</li></ul>"
      },
      {
        id: "n_seed_3", category: "Producto", date: offsetISO(-2), author: "Mesa de producto", read: 5,
        title: "Por qué los módulos deportivos muestran estados vacíos",
        excerpt: "Cada pantalla bloqueada explica qué falta y en qué fase llega. No hay cifras ni nombres inventados.",
        body: "<p>Un armazón visual con datos falsos confunde más de lo que ayuda. Por eso las áreas de plantel, tácticas, reclutamiento, entrenamiento y competiciones muestran su estructura, sus filtros y sus acciones, pero no inventan jugadores ni resultados.</p><p>Cada vista bloqueada incluye una ficha de fase, una tabla con columnas reales y un estado vacío que explica el alcance pendiente.</p><p>Las únicas acciones habilitadas son las de interfaz: cambiar pestañas, abrir avisos de fase, navegar a la hoja de ruta o registrar una nota.</p>"
      },
      {
        id: "n_seed_4", category: "Accesibilidad", date: offsetISO(-3), author: "QA de interfaz", read: 3,
        title: "Foco visible, teclado y contraste alto desde el primer día",
        excerpt: "La interfaz se puede recorrer con teclado y ofrece una escala de texto ampliada.",
        body: "<p>La revisión de accesibilidad forma parte de la Fase 1. El foco visible se dibuja con un contorno celeste de dos píxeles y los controles principales tienen nombres accesibles.</p><p>En Sistema → Accesibilidad se puede activar el alto contraste, ampliar la escala de texto y reducir el movimiento. Las preferencias se guardan junto con el resto de la configuración.</p><h3>Pendiente de validar</h3><ul><li>Recorrido completo con Tab en cada subsección.</li><li>Cierre de modales con Escape y retorno del foco.</li><li>Lectura de las tablas vacías sin ruido innecesario.</li></ul>"
      },
      {
        id: "n_seed_5", category: "Técnico", date: offsetISO(-4), author: "Equipo técnico", read: 4,
        title: "Cero dependencias: HTML, CSS y JavaScript local",
        excerpt: "El proyecto se abre con doble clic y no requiere servidor, paquetes ni conexión.",
        body: "<p>Renewed se ejecuta con archivos locales. No hay frameworks, fuentes externas, CDN ni llamadas de red. Los scripts se cargan en orden clásico para que el navegador no bloquee módulos al abrir un archivo <b>file://</b>.</p><p>El estado se guarda en localStorage con manejo de errores. Si el navegador restringe el almacenamiento, la sesión continúa en memoria y la pantalla de datos lo informa.</p>"
      },
      {
        id: "n_seed_6", category: "Roadmap", date: offsetISO(-6), author: "Dirección del proyecto", read: 7,
        title: "Las cinco fases previstas para 2027",
        excerpt: "Interfaz, datos, simulación, competición y equilibrio. Cada fase tiene su propia marca visual.",
        body: "<p>El proyecto se organiza en cinco fases. La Fase 1 cubre interfaz y menú. La Fase 2 incorpora el modelo de datos local y los configuradores. La Fase 3 habilita la simulación y el avance de calendario. La Fase 4 suma mercado y competiciones. La Fase 5 se dedica al equilibrio y al contenido ampliado.</p><p>Las insignias de fase en cada pantalla indican a qué etapa pertenece la funcionalidad que falta. La hoja de ruta completa está disponible en Sistema → Acerca del proyecto.</p>"
      }
    ],
    notifications: [
      { id: "nt_seed_1", title: "Fase 1 disponible para recorrer", desc: "Las 52 subsecciones están habilitadas como interfaz.", time: "hace 12 min", icon: "sparkles", type: "accent", route: "portal/panel", unread: true },
      { id: "nt_seed_2", title: "Tareas de interfaz en curso", desc: "Hay 2 tareas en progreso y 1 en revisión.", time: "hace 38 min", icon: "tasks", type: "warn", route: "portal/tareas", unread: true },
      { id: "nt_seed_3", title: "Revisión de accesibilidad programada", desc: "Contraste, foco y teclado antes del cierre.", time: "hace 2 h", icon: "accessibility", type: "info", route: "sistema/accesibilidad", unread: true },
      { id: "nt_seed_4", title: "Configuración guardada en el navegador", desc: "Podés exportarla desde Sistema → Datos.", time: "ayer", icon: "database", type: "ok", route: "sistema/datos", unread: false }
    ],
    moduleTiles: {}
  };

  LPFM.DEFAULT_STATE = DEFAULT_STATE;

  /* ============================================================
     PERSISTENCIA
     ============================================================ */
  var memoryState = null;

  function storageAvailable() {
    try {
      var k = "__lpfm_probe__";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadState() {
    var saved = null;
    LPFM.storageOK = storageAvailable();
    if (LPFM.storageOK) {
      try {
        var raw = window.localStorage.getItem(LPFM.STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch (e) {
        saved = null;
      }
    }
    var base = LPFM.seed ? seedState() : DEFAULT_STATE;
    var next = saved ? deepMerge(base, saved) : base;
    next.meta = next.meta || {};
    next.meta.visits = (saved && saved.meta && saved.meta.visits ? saved.meta.visits : 0) + 1;
    next.meta.lastVisit = Date.now();
    if (!next.meta.createdAt) next.meta.createdAt = Date.now();
    LPFM.state = next;
    return next;
  }

  function saveState(silent) {
    LPFM.lastSaved = Date.now();
    LPFM.dirty = false;
    if (!LPFM.storageOK) {
      memoryState = LPFM.state;
      return false;
    }
    try {
      window.localStorage.setItem(LPFM.STORAGE_KEY, JSON.stringify(LPFM.state));
      return true;
    } catch (e) {
      LPFM.storageOK = false;
      memoryState = LPFM.state;
      if (!silent && LPFM.toast) LPFM.toast("No se pudo guardar", "El navegador bloqueó el almacenamiento local.", "warn");
      return false;
    }
  }

  function markDirty(saveNow) {
    LPFM.dirty = true;
    if (saveNow !== false) saveState(true);
    if (LPFM.syncStatusBar) LPFM.syncStatusBar();
  }

  function resetState() {
    LPFM.state = seedState();
    LPFM.state.meta.visits = 1;
    saveState(true);
    applySettings();
    if (LPFM.syncStatusBar) LPFM.syncStatusBar();
  }

  function applySettings() {
    var s = LPFM.state.settings;
    var root = document.documentElement;
    root.setAttribute("data-accent", s.accent || "celeste");
    root.setAttribute("data-density", s.density || "compact");
    root.setAttribute("data-contrast", s.contrast || "normal");
    root.setAttribute("data-motion", s.motion || "full");
    root.setAttribute("data-font-scale", s.fontScale || "normal");
    root.setAttribute("data-tooltips", s.showTooltips === false ? "off" : "on");
    root.setAttribute("data-phase-badges", s.showPhaseBadges === false ? "off" : "on");
  }

  LPFM.store = {
    load: loadState,
    save: saveState,
    markDirty: markDirty,
    reset: resetState,
    apply: applySettings,
    seed: seedState,
    available: function () { return LPFM.storageOK; },
    estimateSize: function () {
      try { return new Blob([JSON.stringify(LPFM.state)]).size; } catch (e) { return 0; }
    }
  };

  /* ============================================================
     ACTIVIDAD
     ============================================================ */
  function logActivity(title, detail, iconName, type) {
    var list = LPFM.state.ui.activity;
    list.unshift({
      id: uid("act"),
      icon: iconName || "info",
      type: type || "info",
      title: title,
      detail: detail || "",
      time: todayISO()
    });
    if (list.length > 60) list.length = 60;
    markDirty(true);
  }
  LPFM.logActivity = logActivity;

  /* ============================================================
     NOTIFICACIONES EMERGENTES (TOAST)
     ============================================================ */
  function toast(title, desc, type, duration) {
    var host = document.getElementById("toast-host");
    if (!host) return;
    type = type || "info";
    var icons = { info: "info", ok: "checkCircle", warn: "alert", bad: "xCircle" };
    var el = document.createElement("div");
    el.className = "toast " + type;
    el.setAttribute("role", "status");
    el.innerHTML =
      '<span class="t-ico">' + icon(icons[type] || "info") + "</span>" +
      '<span class="t-body"><span class="t-title">' + esc(title) + "</span>" +
      (desc ? '<span class="t-desc">' + esc(desc) + "</span>" : "") + "</span>" +
      '<button class="t-close" type="button" aria-label="Cerrar aviso">' + icon("close") + "</button>";
    var remove = function () {
      if (!el.parentNode) return;
      el.classList.add("is-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 170);
    };
    el.querySelector(".t-close").addEventListener("click", remove);
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.firstChild);
    var ms = typeof duration === "number" ? duration : 3600;
    if (ms > 0) setTimeout(remove, ms);
  }

  /* ============================================================
     MODALES
     ============================================================ */
  var modalStack = [];
  var lastFocused = null;

  function openModal(opts) {
    opts = opts || {};
    var root = document.getElementById("modal-root");
    if (!root) return null;
    if (!modalStack.length) lastFocused = document.activeElement;
    var id = uid("modal");
    var layer = document.createElement("div");
    layer.className = "modal-layer";
    layer.setAttribute("data-modal-layer", id);
    var dismissible = opts.dismissible !== false;
    var iconHtml = opts.icon ? '<span class="mh-icon' + (opts.iconTone ? " " + opts.iconTone : "") + '">' + icon(opts.icon) + "</span>" : "";
    var headHtml = opts.bare ? "" :
      '<div class="modal-head">' + iconHtml +
      '<div class="mh-body">' +
      (opts.eyebrow ? '<span class="modal-eyebrow">' + esc(opts.eyebrow) + "</span>" : "") +
      '<h2 class="modal-title" id="' + id + '_title">' + esc(opts.title || "") + "</h2>" +
      (opts.sub ? '<span class="modal-sub">' + esc(opts.sub) + "</span>" : "") +
      "</div>" +
      (dismissible ? '<button class="modal-close" type="button" data-close-modal aria-label="Cerrar ventana">' + icon("close") + "</button>" : "") +
      "</div>";
    var footHtml = opts.foot ? '<div class="modal-foot">' + opts.foot + "</div>" : "";
    layer.innerHTML =
      '<div class="modal ' + (opts.size ? "is-" + opts.size : "") + " " + (opts.cls || "") + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '_title">' +
      headHtml +
      '<div class="modal-body ' + (opts.bodyCls || "") + '" data-modal-body>' + (opts.body || "") + "</div>" +
      footHtml +
      "</div>";
    root.appendChild(layer);

    var entry = {
      id: id,
      layer: layer,
      dismissible: dismissible,
      onClose: opts.onClose || null
    };
    modalStack.push(entry);

    layer.addEventListener("mousedown", function (ev) {
      if (ev.target === layer && dismissible) closeModal(id);
    });
    layer.addEventListener("click", function (ev) {
      var closer = ev.target.closest ? ev.target.closest("[data-close-modal]") : null;
      if (closer && dismissible) closeModal(id);
    });

    var api = {
      id: id,
      el: layer.querySelector(".modal"),
      body: layer.querySelector("[data-modal-body]"),
      close: function () { closeModal(id); },
      setBody: function (html) { var b = layer.querySelector("[data-modal-body]"); if (b) b.innerHTML = html; },
      setFoot: function (html) {
        var f = layer.querySelector(".modal-foot");
        if (!f) { f = document.createElement("div"); f.className = "modal-foot"; layer.querySelector(".modal").appendChild(f); }
        f.innerHTML = html || "";
      }
    };

    if (typeof opts.onMount === "function") opts.onMount(api);

    setTimeout(function () {
      var modalEl = layer.querySelector(".modal");
      if (!modalEl || !modalEl.isConnected) return;
      var autofocus = modalEl.querySelector("[autofocus]");
      var target = autofocus || modalEl.querySelector(".modal-body input:not([type=hidden]), .modal-body select, .modal-body textarea") || modalEl.querySelector(".modal-foot .btn.is-primary") || modalEl.querySelector(".modal-close") || modalEl;
      try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) { /* noop */ } }
    }, 30);
    return api;
  }

  function closeModal(id) {
    var idx = -1;
    if (id) {
      for (var i = 0; i < modalStack.length; i++) if (modalStack[i].id === id) idx = i;
    } else {
      idx = modalStack.length - 1;
    }
    if (idx < 0) return false;
    var entry = modalStack[idx];
    modalStack.splice(idx, 1);
    if (entry.layer && entry.layer.parentNode) entry.layer.parentNode.removeChild(entry.layer);
    if (typeof entry.onClose === "function") { try { entry.onClose(); } catch (e) { /* noop */ } }
    if (!modalStack.length && lastFocused && lastFocused.isConnected) {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      lastFocused = null;
    } else if (modalStack.length) {
      var top = modalStack[modalStack.length - 1];
      var f = top.layer.querySelector(".modal-body input, .modal-foot .btn.is-primary, .modal-close");
      if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    return true;
  }

  function closeAllModals() {
    while (modalStack.length) {
      var entry = modalStack.pop();
      if (entry.layer && entry.layer.parentNode) entry.layer.parentNode.removeChild(entry.layer);
      if (typeof entry.onClose === "function") { try { entry.onClose(); } catch (e) { /* noop */ } }
    }
  }

  function topModal() { return modalStack.length ? modalStack[modalStack.length - 1] : null; }

  function confirmDialog(opts) {
    opts = opts || {};
    // Si el usuario desactivó las confirmaciones internas, la acción se
    // ejecuta directamente sin abrir el diálogo.
    if (LPFM.state && LPFM.state.settings && LPFM.state.settings.confirmLeave === false) {
      if (typeof opts.onConfirm === "function") {
        try { opts.onConfirm(); } catch (e) {
          if (window.console && console.error) console.error("[LPFM] Acción confirmada falló:", e);
          if (LPFM.toast) LPFM.toast("No se pudo completar la acción", "Revisá la consola del navegador para más detalle.", "bad");
        }
      }
      return null;
    }
    var tone = opts.tone || "accent";
    var iconCls = tone === "bad" ? "is-bad" : tone === "warn" ? "is-warn" : "";
    var iconName = opts.icon || (tone === "bad" ? "alert" : tone === "warn" ? "alert" : "help");
    var body =
      '<div class="modal-icon-big ' + iconCls + '">' + icon(iconName) + "</div>" +
      '<div class="modal-copy text-center">' + (opts.html || "<p>" + esc(opts.message || "") + "</p>") + "</div>";
    var foot =
      '<span class="foot-note">' + esc(opts.note || "Podés cancelar sin cambios.") + "</span><span class=\"spacer\"></span>" +
      '<button class="btn" type="button" data-close-modal>' + esc(opts.cancelLabel || "Cancelar") + "</button>" +
      '<button class="btn ' + (tone === "bad" ? "is-danger" : tone === "warn" ? "" : "is-primary") + '" type="button" data-confirm>' + esc(opts.confirmLabel || "Confirmar") + "</button>";
    return openModal({
      title: opts.title || "Confirmar acción",
      eyebrow: opts.eyebrow || "Confirmación",
      icon: iconName,
      size: "sm",
      body: body,
      foot: foot,
      onMount: function (api) {
        var btn = api.el.querySelector("[data-confirm]");
        if (btn) btn.addEventListener("click", function () {
          api.close();
          if (typeof opts.onConfirm === "function") opts.onConfirm();
        });
      }
    });
  }

  var PHASE_COPY = {
    2: "En la Fase 2 se incorpora el modelo de datos local, los configuradores y la carga de información. Todavía no hay datos reales que mostrar.",
    3: "En la Fase 3 se habilita el motor de simulación y el avance del calendario. Esta entrega no simula partidos, días ni temporadas.",
    4: "En la Fase 4 llegan el mercado de pases, las competiciones y las estadísticas. Por ahora sólo existe la estructura visual.",
    5: "En la Fase 5 se trabaja el equilibrio, el rendimiento y el contenido ampliado. La funcionalidad todavía no está disponible."
  };

  function phaseNotice(feature, phase, detail) {
    phase = parseInt(phase, 10) || 3;
    var info = LPFM.phases[phase] || LPFM.phases[3];
    var body =
      '<div class="modal-icon-big is-warn">' + icon("lock") + "</div>" +
      '<div class="modal-copy">' +
      "<p><b>" + esc(feature) + "</b> no está disponible en la Fase 1. " + esc(detail || PHASE_COPY[phase] || PHASE_COPY[3]) + "</p>" +
      "<h4>Qué significa esta fase</h4>" +
      '<div class="callout"><span>' + icon("layers") + "</span><div><b>" + esc(info.short + " · " + info.name) + ".</b> " + esc(info.desc) + " Estado: " + esc(info.state.toLowerCase()) + ".</div></div>" +
      "<h4>Mientras tanto</h4>" +
      "<ul><li>Podés recorrer la pantalla, sus pestañas y su estado vacío.</li><li>El armazón visual y la navegación ya están disponibles.</li><li>No se muestran datos inventados de jugadores, partidos ni estadísticas.</li></ul>" +
      "</div>";
    var foot =
      '<span class="foot-note">Fase 1 · Interfaz y menú</span><span class="spacer"></span>' +
      '<button class="btn" type="button" data-goto-roadmap>' + icon("route") + " Ver hoja de ruta</button>" +
      '<button class="btn is-primary" type="button" data-close-modal>Entendido</button>';
    return openModal({
      title: feature,
      eyebrow: "No disponible todavía · Fase " + phase,
      icon: "lock",
      size: "md",
      body: body,
      foot: foot,
      onMount: function (api) {
        var rm = api.el.querySelector("[data-goto-roadmap]");
        if (rm) rm.addEventListener("click", function () {
          api.close();
          if (LPFM.navigate) LPFM.navigate("sistema/acerca");
        });
      }
    });
  }

  /* ============================================================
     MENÚS DESPLEGABLES Y CONTEXTUALES
     ============================================================ */
  var openFloating = [];

  function closeFloating() {
    openFloating.forEach(function (m) {
      if (m.el && m.el.parentNode) m.el.parentNode.removeChild(m.el);
    });
    openFloating = [];
    $$(".is-open[data-menu-trigger]").forEach(function (b) {
      b.classList.remove("is-open");
      b.setAttribute("aria-expanded", "false");
    });
  }

  function buildMenuItems(items) {
    return items.map(function (it) {
      if (it.sep) return '<div class="menu-sep"></div>';
      if (it.heading) return '<div class="menu-label">' + esc(it.heading) + "</div>";
      if (it.html) return it.html;
      return '<button class="menu-item' + (it.danger ? " is-danger" : "") + '" type="button" data-menu-act="' + esc(it.act || "") + '" data-menu-arg="' + esc(it.arg == null ? "" : it.arg) + '"' + (it.disabled ? " disabled" : "") + ">" +
        (it.icon ? icon(it.icon) : "") + "<span>" + esc(it.label) + "</span>" +
        (it.hint ? '<span class="menu-hint">' + esc(it.hint) + "</span>" : "") + "</button>";
    }).join("");
  }

  function positionFloating(el, x, y) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var r = el.getBoundingClientRect();
    var left = x, top = y;
    if (left + r.width > vw - 8) left = Math.max(8, vw - r.width - 8);
    if (top + r.height > vh - 8) top = Math.max(8, y - r.height);
    el.style.left = left + "px";
    el.style.top = top + "px";
  }

  function openFloatingMenu(opts) {
    closeFloating();
    var el = document.createElement("div");
    el.className = opts.ctx ? "ctx-menu" : "menu";
    el.setAttribute("role", "menu");
    var head = "";
    if (opts.head) {
      head = opts.ctx ?
        '<div class="ctx-head"><b>' + esc(opts.head.title) + "</b><span>" + esc(opts.head.sub || "") + "</span></div>" :
        '<div class="menu-head"><span class="avatar">' + esc(opts.head.initials || "") + '</span><span class="mh-body"><b>' + esc(opts.head.title) + "</b><span>" + esc(opts.head.sub || "") + "</span></span></div>";
    }
    el.innerHTML = head + buildMenuItems(opts.items || []);
    document.body.appendChild(el);
    if (opts.ctx) {
      positionFloating(el, opts.x, opts.y);
    } else {
      var r = opts.anchor.getBoundingClientRect();
      var left = opts.align === "right" ? r.right - el.offsetWidth : r.left;
      var top = r.bottom + 5;
      positionFloating(el, left, top);
    }
    el.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-menu-act]");
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute("data-menu-act");
      var arg = btn.getAttribute("data-menu-arg");
      closeFloating();
      if (act && LPFM.dispatch) LPFM.dispatch(act, arg, btn);
    });
    openFloating.push({ el: el });
    if (opts.anchor) {
      opts.anchor.classList.add("is-open");
      opts.anchor.setAttribute("aria-expanded", "true");
    }
    return el;
  }

  function menuFromAnchor(anchor, opts) {
    if (anchor.classList.contains("is-open")) { closeFloating(); return; }
    openFloatingMenu({
      anchor: anchor, items: opts.items, head: opts.head, align: opts.align || "left"
    });
  }

  function contextMenu(x, y, opts) {
    openFloatingMenu({ ctx: true, x: x, y: y, items: opts.items, head: opts.head });
  }

  LPFM.toast = toast;
  LPFM.modal = {
    open: openModal, close: closeModal, closeAll: closeAllModals, top: topModal,
    confirm: confirmDialog, phase: phaseNotice, count: function () { return modalStack.length; }
  };
  LPFM.menu = {
    fromAnchor: menuFromAnchor, open: openFloatingMenu, context: contextMenu,
    close: closeFloating, isOpen: function () { return openFloating.length > 0; }
  };

  /* ============================================================
     CONSTRUCTORES DE INTERFAZ REUTILIZABLES
     ============================================================ */
  function phaseBadge(phase, longLabel) {
    phase = parseInt(phase, 10) || 1;
    return '<span class="phase-badge phase-' + phase + '">' + icon(phase === 1 ? "checkCircle" : "lock") + (longLabel ? "Fase " + phase : "F" + phase) + "</span>";
  }

  function panel(opts) {
    opts = opts || {};
    var head = "";
    if (opts.title || opts.actions) {
      head = '<div class="panel-head">' +
        (opts.icon ? '<span class="ph-icon">' + icon(opts.icon) + "</span>" : "") +
        (opts.title ? '<span class="panel-title">' + esc(opts.title) + "</span>" : "") +
        (opts.sub ? '<span class="panel-sub">' + esc(opts.sub) + "</span>" : "") +
        '<span class="spacer"></span>' +
        (opts.actions ? '<span class="panel-actions">' + opts.actions + "</span>" : "") +
        "</div>";
    }
    return '<section class="panel ' + (opts.cls || "") + '">' + head +
      '<div class="panel-body ' + (opts.bodyCls || "") + '">' + (opts.body || "") + "</div>" +
      (opts.foot ? '<div class="panel-foot">' + opts.foot + "</div>" : "") +
      "</section>";
  }

  function emptyState(opts) {
    opts = opts || {};
    return '<div class="empty ' + (opts.cls || "") + '">' +
      '<span class="empty-icon">' + icon(opts.icon || "lock") + "</span>" +
      '<span class="empty-title">' + esc(opts.title || "Sin contenido") + "</span>" +
      '<span class="empty-desc">' + (opts.descHtml || esc(opts.desc || "")) + "</span>" +
      (opts.meta ? '<span class="empty-meta">' + opts.meta + "</span>" : "") +
      (opts.actions ? '<span class="empty-actions">' + opts.actions + "</span>" : "") +
      "</div>";
  }

  function kpi(opts) {
    return '<div class="kpi ' + (opts.tone ? "is-" + opts.tone : "") + '">' +
      (opts.icon ? '<span class="kpi-icon">' + icon(opts.icon) + "</span>" : "") +
      '<span class="kpi-label">' + esc(opts.label) + "</span>" +
      '<span class="kpi-value">' + esc(opts.value) + (opts.unit ? ' <span class="unit">' + esc(opts.unit) + "</span>" : "") + "</span>" +
      (opts.sub ? '<span class="kpi-sub">' + (opts.subHtml || esc(opts.sub)) + "</span>" : "") +
      "</div>";
  }

  function callout(html, tone, iconName) {
    return '<div class="callout ' + (tone ? "is-" + tone : "") + '">' + icon(iconName || (tone === "warn" ? "alert" : tone === "ok" ? "checkCircle" : tone === "bad" ? "xCircle" : "info")) + "<div>" + html + "</div></div>";
  }

  function tableHtml(cols, rowsHtml, opts) {
    opts = opts || {};
    var head = cols.map(function (c) {
      return '<th class="' + (c.cls || "") + '"' + (c.width ? ' style="width:' + c.width + '"' : "") + ">" + esc(c.label) + "</th>";
    }).join("");
    return '<div class="table-wrap ' + (opts.cls || "") + '"><table class="data-table ' + (opts.tableCls || "") + '"><thead><tr>' + head + "</tr></thead><tbody>" + rowsHtml + "</tbody></table></div>";
  }

  function emptyRow(colspan, opts) {
    return '<tr class="empty-row"><td colspan="' + colspan + '">' + emptyState(opts) + "</td></tr>";
  }

  function progressBar(label, pct, tone, valText) {
    pct = clamp(Number(pct) || 0, 0, 100);
    return '<div class="progress ' + (tone ? "is-" + tone : "") + '">' +
      (label != null ? '<span class="label">' + esc(label) + "</span>" : "") +
      '<span class="track"><span style="width:' + pct + '%"></span></span>' +
      '<span class="val">' + esc(valText != null ? valText : pct + "%") + "</span></div>";
  }

  LPFM.ui = {
    phaseBadge: phaseBadge, panel: panel, empty: emptyState, kpi: kpi, callout: callout,
    table: tableHtml, emptyRow: emptyRow, progress: progressBar
  };

  /* ============================================================
     DATOS DERIVADOS
     ============================================================ */
  function inboxAll() {
    return LPFM.seed.inbox.map(function (m) {
      var copy = {};
      for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) copy[k] = m[k];
      copy.unread = LPFM.state.ui.inboxRead.indexOf(m.id) === -1;
      copy.starred = LPFM.state.ui.starredMail.indexOf(m.id) !== -1;
      copy.archived = LPFM.state.ui.archivedMail.indexOf(m.id) !== -1;
      return copy;
    });
  }
  function inboxUnread() {
    return inboxAll().filter(function (m) { return m.unread && !m.archived; }).length;
  }
  function newsAll() {
    return LPFM.seed.news.map(function (n) {
      var copy = {};
      for (var k in n) if (Object.prototype.hasOwnProperty.call(n, k)) copy[k] = n[k];
      copy.read = LPFM.state.ui.newsRead.indexOf(n.id) !== -1;
      copy.starred = LPFM.state.ui.starredNews.indexOf(n.id) !== -1;
      return copy;
    });
  }
  function notificationsAll() {
    return LPFM.seed.notifications.map(function (n) {
      var copy = {};
      for (var k in n) if (Object.prototype.hasOwnProperty.call(n, k)) copy[k] = n[k];
      copy.unread = LPFM.state.ui.notifRead.indexOf(n.id) === -1;
      return copy;
    });
  }
  function notifUnread() {
    return notificationsAll().filter(function (n) { return n.unread; }).length;
  }
  function taskCounts() {
    var out = { backlog: 0, progress: 0, review: 0, done: 0, total: 0 };
    LPFM.state.ui.tasks.forEach(function (t) {
      if (out[t.status] == null) out[t.status] = 0;
      out[t.status]++;
      out.total++;
    });
    return out;
  }
  function upcomingEvents(limit) {
    var today = todayISO();
    return LPFM.state.ui.calEvents
      .filter(function (e) { return e.date >= today; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
      .slice(0, limit || 5);
  }
  function nextEvent() {
    return upcomingEvents(1)[0] || null;
  }
  function initials(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (p) { return p.charAt(0).toUpperCase(); })
      .join("");
  }
  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  LPFM.data = {
    inbox: inboxAll, inboxUnread: inboxUnread,
    news: newsAll, notifications: notificationsAll, notifUnread: notifUnread,
    taskCounts: taskCounts, upcomingEvents: upcomingEvents, nextEvent: nextEvent,
    initials: initials, formatBytes: formatBytes
  };

  /* ============================================================
     ACCIONES Y NAVEGACIÓN BASE
     ============================================================ */
  function navigate(route) {
    if (!route) return;
    var target = "#/" + String(route).replace(/^#?\/?/, "");
    if (window.location.hash === target) {
      if (LPFM.renderRoute) LPFM.renderRoute(route);
    } else {
      window.location.hash = target;
    }
  }

  function dispatch(act, arg, el) {
    if (!act) return;
    var fn = LPFM.actions[act];
    if (typeof fn === "function") {
      try { fn(arg, el); } catch (err) {
        if (window.console && console.error) console.error("[LPFM] Acción falló:", act, err);
        toast("No se pudo completar la acción", "Revisá la consola del navegador para más detalle.", "bad");
      }
    } else if (window.console && console.warn) {
      console.warn("[LPFM] Acción no registrada:", act);
    }
  }

  LPFM.navigate = navigate;
  LPFM.dispatch = dispatch;

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast("Copiado", "El contenido quedó en el portapapeles.", "ok");
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast("Copiado", "El contenido quedó en el portapapeles.", "ok");
    } catch (e) {
      toast("No se pudo copiar", "Seleccioná el texto y copialo manualmente.", "warn");
    }
  }
  function downloadFile(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (e) {
      toast("No se pudo descargar", "El navegador bloqueó la descarga del archivo.", "bad");
      return false;
    }
  }
  LPFM.copyText = copyText;
  LPFM.download = downloadFile;
})();
