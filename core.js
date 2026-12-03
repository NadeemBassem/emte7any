import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_KEY, STUDENT_DOMAIN } from './config.js';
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
export function modal(title, body, opts = {}) {
  const ov = h('div', { class: 'ov' });
  const close = () => { ov.remove(); opts.onClose && opts.onClose(); };
  const m = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') },
    h('div', { class: 'spread' }, h('h2', {}, title), h('button', { class: 'btn ghost sm', onclick: close }, '✕')), body);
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
}[e?.message || e] || (e?.message || String(e)));
const _rc = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...a) { return _rc.apply(this, a.flat(Infinity).filter((x) => x != null && x !== false)); };

export const statusText = (s) => ({ published: tr('Published', 'منشور'), draft: tr('Draft', 'مسودة'), closed: tr('Closed', 'مقفول') }[s] || s);
