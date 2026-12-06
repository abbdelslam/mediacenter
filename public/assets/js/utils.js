'use strict';

/* ============================================================
   أدوات عامة — المركز الإعلامي لمجمع البحوث الإسلامية
   ============================================================ */

const AR_LOCALE = 'ar-EG';

function uid(prefix) {
  return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function hashPassword(password) {
  const text = 'mc-media:' + String(password || '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function stripHtml(value) {
  return String(value || '').replace(/<[^>]*>/g, '').trim();
}

function clip(value, max) {
  const text = String(value || '').trim();
  return text.length > max ? text.slice(0, max).trim() + '…' : text;
}

function todayISO() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function addDaysISO(days, from) {
  const base = from ? parseISO(from) : new Date();
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, 12);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function parseISO(value) {
  if (!value) return null;
  if (value.length === 10) {
    const p = value.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function fmtDate(value, style) {
  const d = parseISO(value);
  if (!d) return '—';
  try {
    if (style === 'short') {
      return new Intl.DateTimeFormat(AR_LOCALE, { day: 'numeric', month: 'short' }).format(d);
    }
    if (style === 'compact') {
      return new Intl.DateTimeFormat(AR_LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(d);
    }
    if (style === 'dateTime') {
      return new Intl.DateTimeFormat(AR_LOCALE, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d);
    }
    return new Intl.DateTimeFormat(AR_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch (e) {
    return d.toLocaleDateString('ar');
  }
}

function fmtDateTime(value) {
  return fmtDate(value, 'dateTime');
}

function fmtNumber(value) {
  const n = Number(value) || 0;
  try { return n.toLocaleString(AR_LOCALE); } catch (e) { return String(n); }
}

function fmtPercent(value) {
  return fmtNumber(Math.round(Number(value) || 0)) + '٪';
}

function daysFromToday(value) {
  const d = parseISO(value);
  if (!d) return null;
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  return Math.round((b - a) / 86400000);
}

function dueLabel(value) {
  const diff = daysFromToday(value);
  if (diff === null) return '';
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'غداً';
  if (diff === -1) return 'متأخرة بيوم';
  if (diff < 0) return 'متأخرة ' + fmtNumber(Math.abs(diff)) + ' أيام';
  if (diff <= 7) return 'بعد ' + fmtNumber(diff) + ' أيام';
  return '';
}

function isOverdue(task) {
  return !!task && task.status !== 'done' && daysFromToday(task.dueDate) < 0;
}

function isDueSoon(task, days) {
  if (!task || task.status === 'done') return false;
  const diff = daysFromToday(task.dueDate);
  return diff >= 0 && diff <= (days == null ? 5 : days);
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function initials(name) {
  const clean = String(name || '').replace(/^(أ\.د\.|أ\.|د\.|م\.|م\.)\s*/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0].charAt(0) + ' ' + parts[1].charAt(0)).trim();
}

function avatarTone(id) {
  const tones = ['#0d5340', '#8a6a2f', '#2f5f66', '#5a4b7c', '#7a4d3b', '#3c6255', '#6b5b2e'];
  let h = 0;
  String(id || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
  return tones[h % tones.length];
}

function avatar(user, size) {
  if (!user) return '';
  return '<span class="avatar avatar-' + (size || 'md') + '" style="--av:' + avatarTone(user.id) + '" aria-hidden="true">' +
    escapeHtml(initials(user.name)) + '</span>';
}

function debounce(fn, wait) {
  let timer = null;
  return function () {
    const args = arguments, ctx = this;
    clearTimeout(timer);
    timer = setTimeout(function () { fn.apply(ctx, args); }, wait || 220);
  };
}

function isValidLink(value) {
  if (!value) return true;
  return /^(https?:\/\/|mailto:)[^\s]+$/i.test(String(value).trim());
}

function safeUrl(value) {
  const url = String(value || '').trim();
  if (!(/^https?:\/\//i.test(url) || /^mailto:/i.test(url))) return '#';
  // منع كسر الخاصية وحقن HTML
  return url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function normalizeLink(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (v.indexOf('/') > -1 || v.indexOf('.') > -1) return 'https://' + v;
  return v;
}

function formatFileLink(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch (e) {
    return 'ملف مرفق';
  }
}

function donut(percent, options) {
  const opts = options || {};
  const size = opts.size || 132;
  const stroke = opts.stroke || 11;
  const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  const color = opts.color || 'var(--emerald-600)';
  const track = opts.track || 'var(--line-soft)';
  const center = size / 2;
  return '<svg class="donut" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size +
    '" role="img" aria-label="نسبة الإنجاز ' + value + ' بالمئة">' +
    '<circle cx="' + center + '" cy="' + center + '" r="' + radius + '" fill="none" stroke="' + track +
    '" stroke-width="' + stroke + '"></circle>' +
    '<circle cx="' + center + '" cy="' + center + '" r="' + radius + '" fill="none" stroke="' + color +
    '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + circumference.toFixed(2) +
    '" stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 ' + center + ' ' + center + ')"' +
    ' style="transition:stroke-dashoffset .7s cubic-bezier(.22,.61,.36,1)"></circle>' +
    (opts.label === false ? '' :
      '<text x="50%" y="47%" text-anchor="middle" dominant-baseline="middle" class="donut-value">' + fmtNumber(value) + '٪</text>' +
      '<text x="50%" y="64%" text-anchor="middle" class="donut-caption">' + escapeHtml(opts.caption || 'الإنجاز') + '</text>') +
    '</svg>';
}

function progressBar(percent, tone, size) {
  const v = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  return '<div class="progress progress-' + (size || 'md') + ' tone-' + (tone || 'emerald') + '" role="progressbar" aria-valuenow="' + v +
    '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + v + '%"></span></div>';
}

function csvCell(value) {
  const text = String(value == null ? '' : value).replace(/"/g, '""');
  return '"' + text + '"';
}

function downloadText(filename, text, mime) {
  const blob = new Blob(['\ufeff' + text], { type: (mime || 'text/plain') + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
}

/* ============================================================
   أيقونات SVG
   ============================================================ */

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.6"/><rect x="14" y="3" width="7" height="5" rx="1.6"/><rect x="14" y="12" width="7" height="9" rx="1.6"/><rect x="3" y="16" width="7" height="5" rx="1.6"/>',
  tasks: '<path d="M9 5h11M9 12h11M9 19h11"/><path d="m3 5 1.5 1.5L7 4M3 12l1.5 1.5L7 11M3 19l1.5 1.5L7 18"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-3M12 16V8M17 16V5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16.5 9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54Z"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z"/><circle cx="12" cy="13" r="4"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-1.4 1.1-2.5 2.5-2.5H19a3 3 0 0 0 3-3A10 10 0 0 0 12 2Z"/>',
  broadcast: '<circle cx="12" cy="12" r="2.2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  mosque: '<path d="M5 21v-8a7 7 0 0 1 14 0v8"/><path d="M2 21h20"/><path d="M12 3v3"/><path d="M9.5 21v-3.5a2.5 2.5 0 0 1 5 0V21"/><path d="M7.5 12v-1.5M16.5 12v-1.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  aperture: '<circle cx="12" cy="12" r="9"/><path d="m8 3 4 7M21 8l-8 4M16 21l-4-7M3 16l8-4M12 21V12M12 3v9"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9M16 3l3 3M14 5l3 3"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="m1 1 22 22"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6Z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1.5"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><path d="M12 2v10"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01Z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.11"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'
};

function icon(name, size, extraClass) {
  const path = ICONS[name] || ICONS.info;
  const s = size || 20;
  return '<svg class="icon ' + (extraClass || '') + '" width="' + s + '" height="' + s +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true" focusable="false">' + path + '</svg>';
}

/* ============================================================
   أدوات واجهة مشتركة
   ============================================================ */

function statusBadge(status, task) {
  const meta = STATUS[status] || STATUS.new;
  let id = meta.id;
  let label = meta.label;
  if (task && isOverdue(task)) {
    id = 'overdue';
    label = STATUS.overdue.label;
  }
  return '<span class="badge badge-status status-' + id + '"><span class="dot"></span>' + escapeHtml(label) + '</span>';
}

function priorityBadge(priority) {
  const meta = PRIORITIES[priority] || PRIORITIES.normal;
  return '<span class="badge badge-priority prio-' + meta.id + '">' + escapeHtml(meta.label) + '</span>';
}

function overdueBadge(task) {
  return isOverdue(task) ? '<span class="badge badge-overdue">' + icon('alert', 13) + ' متأخرة</span>' : '';
}

function specialtyChip(user) {
  if (!user || !user.specialty || !SPECIALTIES[user.specialty]) return '';
  const sp = SPECIALTIES[user.specialty];
  return '<span class="specialty-chip">' + icon(sp.icon, 15) + ' ' + escapeHtml(sp.name) + '</span>';
}

function entityBadge(entityId) {
  const entity = ENTITIES.find(function (e) { return e.id === entityId; });
  if (!entity) return '';
  return '<span class="entity-badge tone-' + entity.tone + '">' + icon(entity.icon, 13) + ' ' + escapeHtml(entity.short || entity.name) + '</span>';
}

function emptyState(title, text, iconName) {
  return '<div class="empty-state">' +
    '<span class="empty-icon">' + icon(iconName || 'folder', 28) + '</span>' +
    '<h3>' + escapeHtml(title) + '</h3>' +
    '<p>' + escapeHtml(text || '') + '</p>' +
    '</div>';
}
