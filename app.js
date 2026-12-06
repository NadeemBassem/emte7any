import { sb, S, h, tr, setLang, applyLang, mount, toast, field, spinner, emailFor, errText, ic, api } from './core.js?v=11';

import { SUPABASE_URL, SUPABASE_KEY, ADMIN_WHATSAPP, SUB_PRICE, SUB_PRICE_OLD, SUB_OFFER, INSTAPAY_HANDLE, INSTAPAY_LINK, VFCASH_LINK, VFCASH_NAME } from './config.js?v=11';
import { QR_INSTAPAY, QR_VFCASH } from './qr.js?v=11';
const routes = {};
export function route(pattern, fn) { routes[pattern] = fn; }
export const go = (p) => { location.hash = p; };

export function shell(content, nav) {
  const role = S.profile?.role;
  return h('div', {},
    h('div', { class: 'top' }, h('div', { class: 'container' },
      h('a', { class: 'brand', href: '#/' }, h('i', {}, 'ا'), 'Emte7any'),
      h('div', { class: 'nav grow' }, (nav || []).map(([p, l]) => h('a', { href: '#' + p, class: location.hash.startsWith('#' + p) && (p !== '/t' || location.hash === '#/t') ? 'on' : (location.hash.startsWith('#' + p) && p !== '/t' ? 'on' : '') }, l))),
      h('button', { class: 'btn ghost sm', onclick: () => { setLang(S.lang === 'ar' ? 'en' : 'ar'); render(); } }, S.lang === 'ar' ? 'English' : 'عربي'),
      S.profile && h('span', { class: 'small mut' }, S.profile.full_name || S.profile.username || ''),
      S.profile && h('button', { class: 'btn sec sm', onclick: async () => { await sb.auth.signOut(); S.profile = null; S.user = null; go('/'); } }, tr('Log out', 'خروج')))),
    h('div', { class: 'page' }, h('div', { class: 'container' }, content)));
}

const BOOK_OPEN = '<svg viewBox="0 0 64 48" fill="none"><path d="M4 9C13 3 25 3 32 9c7-6 19-6 28 0v31c-9-6-21-6-28 0-7-6-19-6-28 0z" fill="currentColor"/><path d="M32 9v31" stroke="rgba(0,0,0,.18)" stroke-width="2"/><path d="M10 15c6-3 13-3 17 0M10 22c6-3 13-3 17 0M37 15c6-3 13-3 17 0M37 22c6-3 13-3 17 0" stroke="rgba(0,0,0,.15)" stroke-width="1.6" stroke-linecap="round"/></svg>';
const BOOK_CLOSED = '<svg viewBox="0 0 48 60" fill="none"><rect x="7" y="2" width="34" height="56" rx="5" fill="currentColor"/><rect x="7" y="2" width="11" height="56" rx="5" fill="rgba(0,0,0,.2)"/><rect x="23" y="14" width="12" height="4" rx="2" fill="rgba(255,255,255,.55)"/><rect x="23" y="23" width="12" height="4" rx="2" fill="rgba(255,255,255,.35)"/></svg>';
const bk = (cls, closed) => h('div', { class: 'bk ' + cls, html: closed ? BOOK_CLOSED : BOOK_OPEN });
const ICONS = {
  ai: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>', 'linear-gradient(135deg,#2563eb,#3b82f6)'],
  lock: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 2.8v5.4c0 4.4-2.9 8.4-7 9.8-4.1-1.4-7-5.4-7-9.8V5.8z"/><rect x="9.2" y="10.5" width="5.6" height="4.5" rx="1.2"/><path d="M10.4 10.5V9.2a1.6 1.6 0 0 1 3.2 0v1.3"/></svg>', 'linear-gradient(135deg,#0ea5e9,#2563eb)'],
  chart: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v15a1 1 0 0 0 1 1h15"/><path d="M8.5 16v-4.5M12.5 16V8.5M16.5 16v-3" stroke-width="2.4"/></svg>', 'linear-gradient(135deg,#10b981,#059669)'],
  layers: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3.5 12.3L12 16.5l8.5-4.2"/><path d="M3.5 16.3L12 20.5l8.5-4.2"/></svg>', 'linear-gradient(135deg,#f59e0b,#f97316)'],
  scissors: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.3 8.3L20 19M8.3 15.7L20 5"/></svg>', 'linear-gradient(135deg,#ec4899,#d946ef)'],
  send: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L10.5 13.5"/><path d="M21 3l-6.8 18-3.7-7.5L3 9.8z"/></svg>', 'linear-gradient(135deg,#14b8a6,#06b6d4)'],
};

function landing() {
  const f = (k, a, b, c, d) => h('div', { class: 'card feat' }, h('div', { class: 'ic', style: { background: ICONS[k][1] }, html: ICONS[k][0] }), h('h3', {}, tr(a, b)), h('p', { class: 'mut' }, tr(c, d)));
  return h('div', {},
    h('div', { class: 'hero' }, bk('bk1'), bk('bk2', true), bk('bk3'), bk('bk4', true), bk('bk5'), h('div', { class: 'container' },
      h('div', { class: 'row top-row', style: { marginBottom: '30px' } }, h('div', { class: 'brand' }, h('i', {}, 'ا'), 'Emte7any'),
        h('span', { class: 'grow' }), h('button', { class: 'btn ghost sm', onclick: () => { setLang(S.lang === 'ar' ? 'en' : 'ar'); render(); } }, S.lang === 'ar' ? 'English' : 'عربي')),
      h('h1', {}, tr('Turn any PDF into a secure exam in minutes', 'حوّل أي ملف PDF لامتحان آمن في دقائق')),
      h('p', {}, tr('Upload your lesson, let AI write the question bank, send the exam to your students, and see exactly what each student struggles with.', 'ارفع الدرس، والذكاء الاصطناعي يكتب بنك الأسئلة، ابعت الامتحان لطلابك، وشوف بالظبط كل طالب بيتعثر في إيه.')),
      h('div', { class: 'row', style: { marginTop: '24px' } },
        h('a', { class: 'btn lg', href: '#/signup' }, tr('Start free as a teacher', 'ابدأ مجاناً كمدرس')),
        h('a', { class: 'btn lg ghost', href: '#/login' }, tr('Log in', 'تسجيل الدخول'))))),
    h('div', { class: 'container sect' },
      h('h2', { class: 'center' }, tr('Everything a teacher needs', 'كل اللي المدرس محتاجه')),
      h('div', { class: 'grid g3', style: { marginTop: '24px' } },
        f('ai', 'AI question bank', 'بنك أسئلة بالذكاء الاصطناعي', 'Multiple choice, fill in the blank, true/false and essay questions from your PDF, Arabic or English, even scanned.', 'اختيار من متعدد، أكمل، صح وغلط، ومقالي من ملف الـ PDF، عربي أو إنجليزي حتى لو ممسوح ضوئياً.'),
        f('lock', 'Secure one-attempt exams', 'امتحانات آمنة بمحاولة واحدة', 'Full-screen exam, one attempt per student checked on the server, warnings and auto-submit when a student leaves.', 'امتحان بشاشة كاملة، محاولة واحدة لكل طالب بتتأكد من السيرفر، وتحذيرات وتسليم تلقائي لو الطالب خرج.'),
        f('chart', 'Reports per student', 'تقارير لكل طالب', 'Time spent on each question, weak topics and hard question types for every student, plus a class-wide sheet.', 'الوقت اللي استغرقه في كل سؤال، الجزئيات الضعيفة ونوع الأسئلة الصعب لكل طالب، وشيت عام للفصل.'),
        f('layers', 'Units and lessons', 'وحدات ودروس', 'Organise your material as units and lessons, attach PDFs to each, and build exams from any mix.', 'نظّم المادة في وحدات ودروس، وارفع PDF لكل واحد، واعمل امتحان من أي خليط.'),
        f('scissors', 'PDF splitter', 'تقسيم الـ PDF', 'Have the whole book in one file? Cut it into lessons in a few clicks.', 'عندك الكتاب كله في ملف؟ قسّمه لدروس بكام ضغطة.'),
        f('send', 'Print or send', 'اطبع أو ابعت', 'Print the exam with an answer key, or send it online with a username and password for each student.', 'اطبع الامتحان مع نموذج الإجابة، أو ابعته أونلاين بيوزر وباسورد لكل طالب.'))),
    h('div', { style: { background: '#fff' } }, h('div', { class: 'container sect steps' },
      h('h2', { class: 'center' }, tr('How it works', 'بتشتغل إزاي')),
      h('div', { class: 'grid g4', style: { marginTop: '28px' } },
        h('div', { class: 'card' }, h('h3', {}, tr('Upload', 'ارفع')), h('p', { class: 'mut' }, tr('Add a PDF to a unit or lesson.', 'ضيف PDF لوحدة أو درس.'))),
        h('div', { class: 'card' }, h('h3', {}, tr('Generate', 'ولّد')), h('p', { class: 'mut' }, tr('Pick question types and let AI write them. Review and edit.', 'اختار أنواع الأسئلة والـ AI يكتبها. راجع وعدّل.'))),
        h('div', { class: 'card' }, h('h3', {}, tr('Send', 'ابعت')), h('p', { class: 'mut' }, tr('Create student accounts and publish the exam.', 'اعمل حسابات للطلاب وانشر الامتحان.'))),
        h('div', { class: 'card' }, h('h3', {}, tr('Learn', 'اتعلم')), h('p', { class: 'mut' }, tr('See who struggled with what and where time went.', 'شوف مين اتعثر في إيه والوقت راح فين.'))))),
      h('div', { class: 'center' }, h('a', { class: 'btn lg', href: '#/signup' }, tr('Create your teacher account', 'اعمل حساب المدرس بتاعك')))),
    h('div', { class: 'footer' }, '© Emte7any'));
}

function authForm(mode) {
  const err = h('div', { class: 'small', style: { color: 'var(--bad)', minHeight: '20px' } });
  const id = h('input', { type: 'text', autocomplete: 'username', placeholder: mode === 'login' ? tr('Username or email', 'اسم المستخدم أو الإيميل') : 'email@example.com' });
  const pw = h('input', { type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password' });
  const name = h('input', { type: 'text' });
  const phone = h('input', { type: 'tel', placeholder: '01xxxxxxxxx', autocomplete: 'tel' });
  const btn = h('button', { class: 'btn lg', style: { width: '100%', justifyContent: 'center' } }, mode === 'login' ? tr('Log in', 'دخول') : tr('Create account', 'إنشاء الحساب'));
  const submit = async (e) => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try {
      if (mode === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email: emailFor(id.value), password: pw.value });
        if (error) throw new Error(tr('Wrong username/email or password', 'اليوزر أو الباسورد غلط'));
      } else {
        if (pw.value.length < 6) throw new Error(tr('Password must be at least 6 characters', 'الباسورد لازم 6 حروف على الأقل'));
        const rr = await fetch(SUPABASE_URL + '/functions/v1/api', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify({ action: 'register_teacher', email: id.value, password: pw.value, phone: phone.value, full_name: name.value }) });
        const rj = await rr.json().catch(() => ({ error: 'bad_response' }));
        if (!rr.ok || rj.error) throw new Error(rj.error || 'error');
        const { error } = await sb.auth.signInWithPassword({ email: id.value.trim().toLowerCase(), password: pw.value });
        if (error) throw error;
      }
      await boot();
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  };
  return h('div', { class: 'login-box' }, bk('lb1'), bk('lb2', true),
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('form', { class: 'card', onsubmit: submit },
      h('h2', { class: 'center' }, mode === 'login' ? tr('Welcome back', 'أهلاً بيك') : tr('Teacher sign up', 'تسجيل مدرس جديد')),
      mode === 'signup' && field(tr('Full name', 'الاسم'), name),
      mode === 'signup' && field(tr('Phone number (WhatsApp)', 'رقم التليفون (واتساب)'), phone),
      field(mode === 'login' ? tr('Username or email', 'اسم المستخدم أو الإيميل') : tr('Email', 'الإيميل'), id),
      field(tr('Password', 'كلمة المرور'), pw), err, btn,
      mode === 'login' && h('p', { class: 'center small' }, h('a', { href: '#/forgot' }, tr('Forgot your password?', 'نسيت كلمة المرور؟'))),
      h('p', { class: 'center small mut' }, mode === 'login'
        ? [tr('Teacher without an account? ', 'مدرس وملكش حساب؟ '), h('a', { href: '#/signup' }, tr('Sign up', 'سجّل'))]
        : [tr('Already registered? ', 'عندك حساب؟ '), h('a', { href: '#/login' }, tr('Log in', 'دخول'))]),
      mode === 'login' && h('p', { class: 'center small mut' }, tr('Students: use the username and password your teacher gave you.', 'الطلاب: استخدموا اليوزر والباسورد اللي المدرس إداهولكم.'))));
}

function forgotForm() {
  const err = h('div', { class: 'small', style: { color: 'var(--bad)', minHeight: '20px' } });
  const ok = h('div', { class: 'small', style: { color: 'var(--ok)', minHeight: '20px' } });
  const em = h('input', { type: 'email', autocomplete: 'email', placeholder: 'email@example.com' });
  const btn = h('button', { class: 'btn lg', style: { width: '100%', justifyContent: 'center' } }, tr('Send reset link', 'ابعت لينك إعادة التعيين'));
  const submit = async (e) => {
    e.preventDefault(); err.textContent = ''; ok.textContent = ''; btn.disabled = true;
    try {
      const email = em.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error(tr('Enter a valid email', 'اكتب إيميل صحيح'));
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: 'https://nadeembassem.github.io/emte7any/' });
      if (error) throw error;
      ok.textContent = tr('If this email is registered, a reset link is on its way. Check your inbox (and spam).', 'لو الإيميل ده مسجل، لينك إعادة التعيين في الطريق. بص على الإيميل (والسبام).');
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false;
  };
  return h('div', { class: 'login-box' }, bk('lb1'), bk('lb2', true),
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('form', { class: 'card', onsubmit: submit },
      h('h2', { class: 'center' }, tr('Reset your password', 'إعادة تعيين كلمة المرور')),
      h('p', { class: 'small mut center' }, tr('Enter your teacher account email and we will send you a reset link.', 'اكتب إيميل حساب المدرس وهنبعتلك لينك تعيد بيه تعيين الباسورد.')),
      field(tr('Email', 'الإيميل'), em), err, ok, btn,
      h('p', { class: 'center small mut' }, h('a', { href: '#/login' }, tr('Back to log in', 'ارجع لتسجيل الدخول')))));
}

let recovering = false;
function resetForm() {
  const err = h('div', { class: 'small', style: { color: 'var(--bad)', minHeight: '20px' } });
  const pw1 = h('input', { type: 'password', autocomplete: 'new-password' });
  const pw2 = h('input', { type: 'password', autocomplete: 'new-password' });
  const btn = h('button', { class: 'btn lg', style: { width: '100%', justifyContent: 'center' } }, tr('Set new password', 'احفظ الباسورد الجديدة'));
  const submit = async (e) => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try {
      if (pw1.value.length < 6) throw new Error(tr('Password must be at least 6 characters', 'الباسورد لازم 6 حروف على الأقل'));
      if (pw1.value !== pw2.value) throw new Error(tr('Passwords do not match', 'الباسوردين مش متطابقين'));
      const { error } = await sb.auth.updateUser({ password: pw1.value });
      if (error) throw error;
      try { await api('record_password', { password: pw1.value }); }
      catch (_) { toast(tr('Password changed, but it was not recorded for the admin. Please contact support.', 'الباسورد اتغيرت، بس متسجلتش عند الأدمن. كلم الدعم.'), 'bad'); }
      toast(tr('Password updated. Log in with your new password.', 'الباسورد اتغيرت. سجل دخول بالباسورد الجديدة.'), 'ok');
      await sb.auth.signOut(); S.profile = null; S.user = null; recovering = false; go('/login');
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  };
  return h('div', { class: 'login-box' }, bk('lb1'), bk('lb2', true),
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('form', { class: 'card', onsubmit: submit },
      h('h2', { class: 'center' }, tr('Choose a new password', 'اختار باسورد جديدة')),
      field(tr('New password', 'الباسورد الجديدة'), pw1),
      field(tr('Confirm new password', 'تأكيد الباسورد الجديدة'), pw2), err, btn));
}

export async function loadProfile() {
  const { data: { session } } = await sb.auth.getSession();
  S.user = session?.user || null;
  if (!S.user) { S.profile = null; return; }
  const { data } = await sb.from('profiles').select('*').eq('id', S.user.id).single();
  S.profile = data;
}

export async function render() {
  const hash = location.hash.replace(/^#/, '') || '/';
  if (recovering) return mount(resetForm());
  if (!S.profile) {
    if (hash === '/login') return mount(authForm('login'));
    if (hash === '/signup') return mount(authForm('signup'));
    if (hash === '/forgot') return mount(forgotForm());
    return mount(landing());
  }
  if (!S.profile.active) { await sb.auth.signOut(); toast(tr('Account disabled', 'الحساب متوقف'), 'bad'); S.profile = null; return mount(authForm('login')); }
  const role = S.profile.role;
  if (role === 'teacher' && !teacherOk(S.profile)) return mount(pendingScreen());
  const base = role === 'admin' ? '/a' : role === 'teacher' ? '/t' : '/s';
  if (!hash.startsWith(base)) return go(base);
  mount(shell(spinner(), []));
  const mod = await import(role === 'admin' ? './admin.js?v=11' : role === 'teacher' ? './teacher.js?v=11' : './student.js?v=11');
  try { await mod.view(hash, shell); } catch (e) { console.error(e); mount(shell(h('div', { class: 'card' }, tr('Something went wrong: ', 'حصلت مشكلة: ') + errText(e)), [])); }
}

async function boot() { await loadProfile(); const hs = location.hash; if (S.profile && (hs === '' || hs === '#/' || hs === '#/login' || hs === '#/signup')) go(S.profile.role === 'admin' ? '/a' : S.profile.role === 'teacher' ? '/t' : '/s'); render(); }
applyLang();
window.addEventListener('hashchange', render);
sb.auth.onAuthStateChange((ev) => {
  if (ev === 'SIGNED_OUT') { S.profile = null; }
  if (ev === 'PASSWORD_RECOVERY') { recovering = true; S.profile = null; go('/reset'); render(); }
});
boot();

export const teacherOk = (p) => p.approval === 'approved' || (p.approval === 'temp' && p.approved_until && new Date(p.approved_until) > new Date());

function pendingScreen() {
  const p = S.profile; const rejected = p.approval === 'rejected'; const expired = p.approval === 'temp';
  const msg = encodeURIComponent('Hello, I signed up on Emte7any with the email ' + (p.email || '') + '. I paid the subscription, here is my receipt.');
  const wa = 'https://wa.me/' + ADMIN_WHATSAPP + '?text=' + msg;
  const priceRow = SUB_PRICE ? h('div', { class: 'price-box' },
      SUB_PRICE_OLD ? h('span', { class: 'price-old' }, SUB_PRICE_OLD + tr(' EGP', ' جنيه')) : null,
      h('span', { class: 'price-now' }, SUB_PRICE + tr(' EGP/month', ' جنيه/شهر')),
      SUB_OFFER ? h('span', { class: 'tag g' }, tr('Limited-time offer', 'عرض لفترة محدودة')) : null) : null;
  const payCard = (title, name, link, qr) => h('div', { class: 'pay-card' },
    h('h4', {}, title), h('img', { class: 'pay-qr', src: qr, alt: title }),
    h('div', { class: 'pay-handle' }, name),
    h('a', { class: 'btn sec sm', href: link, target: '_blank', rel: 'noopener' }, tr('Open payment link', 'افتح لينك الدفع')));
  const pay = h('div', { class: 'pay-block' },
    priceRow,
    h('p', { class: 'mut' }, tr('Pay with either method, then send the receipt on WhatsApp with your email: ', 'ادفع بأي طريقة من دول، وبعدين ابعت الإيصال على واتساب مع الإيميل بتاعك: ') + (p.email || '')),
    h('div', { class: 'pay-grid' },
      payCard(tr('InstaPay', 'إنستاباي'), INSTAPAY_HANDLE, INSTAPAY_LINK, QR_INSTAPAY),
      payCard(tr('Vodafone Cash', 'فودافون كاش'), VFCASH_NAME, VFCASH_LINK, QR_VFCASH)));
  return h('div', { class: 'login-box' }, bk('lb1'), bk('lb2', true),
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('div', { class: 'card center' },
      h('h2', {}, rejected ? tr('Your request was declined', 'طلبك اترفض') : expired ? tr('Your trial ended', 'التجربة خلصت') : tr('Your account is waiting for activation', 'حسابك مستني التفعيل')),
      rejected ? h('p', { class: 'mut' }, tr('Contact us on WhatsApp if you think this is a mistake.', 'كلمنا على واتساب لو شايف إن ده غلط.')) : pay,
      h('p', {}, h('a', { class: 'btn lg', href: wa, target: '_blank', rel: 'noopener' }, tr('Message us on WhatsApp', 'كلمنا على واتساب'))),
      h('p', { class: 'small mut' }, tr('Once we confirm your payment, press the button below.', 'أول ما نأكد الدفع، دوس الزرار ده.')),
      h('div', { class: 'row', style: { justifyContent: 'center' } },
        h('button', { class: 'btn sec', onclick: async () => { await loadProfile(); render(); } }, tr('Check my status', 'اتأكد من حالة حسابي')),
        h('button', { class: 'btn ghost', onclick: async () => { await sb.auth.signOut(); S.profile = null; location.hash = '#/'; render(); } }, tr('Log out', 'خروج')))));
}
