import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_KEY, STUDENT_DOMAIN } from './config.js?v=11';
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
export const S = { user: null, profile: null, lang: localStorage.getItem('lang') || 'ar' };

export const tr = (en, ar) => (S.lang === 'ar' ? ar : en);
export function setLang(l) { S.lang = l; localStorage.setItem('lang', l); applyLang(); }
export function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
}

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c.nodeType ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export function mount(node) { const a = $('#app'); a.replaceChildren(node); window.scrollTo(0, 0); }

export function toast(msg, kind = '') {
  const t = h('div', { class: 'toast ' + kind }, msg);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 4200);
}

// ---- shared inline SVG icon set (replaces emojis) ----
const SVGS = {
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4.2 12.6c.7.6 1.2 1.5 1.2 2.4h6c0-.9.5-1.8 1.2-2.4A7 7 0 0 0 12 2z"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  cut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',
};
export const ic = (name, cls) => h('span', { class: 'sic ' + (cls || ''), html: SVGS[name] || '' });

export function modal(title, body, opts = {}) {
  const ov = h('div', { class: 'ov' });
  const close = () => { ov.remove(); opts.onClose && opts.onClose(); };
  const m = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') },
    h('div', { class: 'spread' }, h('h2', {}, title), h('button', { class: 'btn ghost sm', onclick: close }, ic('x'))), body);
  ov.append(m);
  ov.addEventListener('mousedown', (e) => { if (e.target === ov && !opts.sticky) close(); });
  document.body.append(ov);
  return { close, el: m };
}
export function confirmDlg(msg, okText) {
  return new Promise((res) => {
    const d = modal(tr('Confirm', 'تأكيد'), h('div', {},
      h('p', {}, msg),
      h('div', { class: 'row' },
        h('button', { class: 'btn bad', onclick: () => { res(true); d.close(); } }, okText || tr('Yes', 'نعم')),
        h('button', { class: 'btn ghost', onclick: () => { res(false); d.close(); } }, tr('Cancel', 'إلغاء')))), { onClose: () => res(false) });
  });
}
export const spinner = () => h('div', { class: 'center', style: { padding: '40px' } }, h('span', { class: 'spin' }));
export function field(label, input) { return h('label', { class: 'f' }, h('span', {}, label), input); }
export const fmtDate = (d) => d ? new Date(d).toLocaleString(S.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
export const fmtSec = (ms) => { const s = Math.round((ms || 0) / 1000); return s >= 60 ? Math.floor(s / 60) + tr('m ', 'د ') + (s % 60) + tr('s', 'ث') : s + tr('s', 'ث'); };
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const uid = () => crypto.randomUUID();

export async function api(action, body = {}) {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(SUPABASE_URL + '/functions/v1/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + (session?.access_token || '') },
    body: JSON.stringify({ action, ...body }),
  });
  const j = await r.json().catch(() => ({ error: 'bad_response' }));
  if (!r.ok || j.error) throw new Error(j.error || 'error');
  return j;
}
export async function q(promise) {
  const { data, error } = await promise;
  if (error) { toast(error.message, 'bad'); throw error; }
  return data;
}
export async function log(action, detail) { try { await sb.from('activity_log').insert({ action, detail }); } catch {} }
export const emailFor = (id) => (id.includes('@') ? id.trim() : id.trim().toLowerCase() + '@' + STUDENT_DOMAIN);
export const asText = (v) => (v == null ? '' : typeof v === 'object' ? (v.text ?? v.label ?? v.value ?? v.title ?? '') : String(v));
const _genericErr = () => tr('Something went wrong. Try again.', 'حصلت مشكلة. جرب تاني.');
const _errKey = (e) => { const k = e && typeof e === 'object' ? (e.message ?? e) : e; return typeof k === 'string' ? k : ''; };
export const errText = (e) => ({
  quota: tr('AI free limit reached. Try again in a minute.', 'وصلنا لحد الاستخدام المجاني للـ AI. جرب بعد دقيقة.'),
  pdf_too_large: tr('PDF is too large. Use the PDF tool to split it.', 'الملف كبير. قسّمه بأداة تقسيم PDF.'),
  no_gemini_key: tr('AI is not configured yet.', 'الذكاء الاصطناعي لسه متفعلش.'),
  bad_model_output: tr('AI returned a bad answer. Try again.', 'الـ AI رجّع رد غير صالح. جرب تاني.'),
  gemini_error: tr('The AI service had a problem. Try again in a minute.', 'خدمة الـ AI فيها مشكلة. جرب تاني بعد دقيقة.'),
  username_taken: tr('Username already taken', 'اسم المستخدم مستخدم'),
  bad_username: tr('Username: 3-30 letters/digits', 'اسم المستخدم: 3-30 حرف أو رقم'),
  short_password: tr('Password too short (6+)', 'الباسورد قصير (6+)'),
  bad_email: tr('Enter a valid email', 'اكتب إيميل صحيح'),
  bad_phone: tr('Enter a valid phone number', 'اكتب رقم تليفون صحيح'),
  email_taken: tr('This email is already registered', 'الإيميل ده مسجل قبل كده'),
  register_failed: tr('Could not create the account. Try again.', 'معرفناش نعمل الحساب. جرب تاني.'),
  not_approved: tr('Your account is not activated yet', 'حسابك لسه متفعلش'),
  bad_counts: tr('Pick at least one question type with a count.', 'اختار نوع سؤال واحد على الأقل بعدد.'),
  no_source: tr('Choose a file or paste text first.', 'اختار ملف أو الصق نص الأول.'),
  doc_not_found: tr('This file was not found. Upload it again.', 'الملف مش موجود. ارفعه تاني.'),
  download_failed: tr('Could not read the file. Upload it again.', 'معرفناش نقرأ الملف. ارفعه تاني.'),
  empty_result: tr('The AI could not write questions from this material. Try other pages.', 'الـ AI معرفش يكتب أسئلة من المادة دي. جرب صفحات تانية.'),
  bad_response: tr('Bad response from the server. Try again.', 'رد غير صالح من السيرفر. جرب تاني.'),
  server_error: tr('The server had a problem. Try again.', 'السيرفر فيه مشكلة. جرب تاني.'),
  inactive: tr('This account is deactivated.', 'الحساب ده موقوف.'),
  unauthorized: tr('Please log in again.', 'سجل دخول تاني.'),
  forbidden: tr('You are not allowed to do this.', 'مش مسموحلك تعمل ده.'),
  not_found: tr('Not found.', 'مش موجود.'),
  bad_action: tr('Something went wrong. Try again.', 'حصلت مشكلة. جرب تاني.'),
}[_errKey(e)] || (/^[a-z0-9_]{1,40}$/.test(_errKey(e)) || !_errKey(e) || _errKey(e).includes('[object ') ? _genericErr() : _errKey(e)));
const _rc = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...a) { return _rc.apply(this, a.flat(Infinity).filter((x) => x != null && x !== false)); };

export const statusText = (s) => ({ published: tr('Published', 'منشور'), draft: tr('Draft', 'مسودة'), closed: tr('Closed', 'مقفول') }[s] || s);
