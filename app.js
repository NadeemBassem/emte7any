import { sb, S, h, tr, setLang, applyLang, mount, toast, field, spinner, emailFor, errText } from './core.js';

import { SUPABASE_URL, SUPABASE_KEY, ADMIN_WHATSAPP } from './config.js';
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

function landing() {
  const f = (i, a, b, c, d) => h('div', { class: 'card feat' }, h('b', {}, i), h('h3', {}, tr(a, b)), h('p', { class: 'mut' }, tr(c, d)));
  return h('div', {},
    h('div', { class: 'hero' }, h('div', { class: 'container' },
      h('div', { class: 'row', style: { marginBottom: '30px' } }, h('div', { class: 'brand', style: { color: '#fff' } }, h('i', { style: { background: '#fff', color: '#4f46e5' } }, 'ا'), 'Emte7any'),
        h('span', { class: 'grow' }), h('button', { class: 'btn ghost sm', onclick: () => { setLang(S.lang === 'ar' ? 'en' : 'ar'); render(); } }, S.lang === 'ar' ? 'English' : 'عربي')),
      h('h1', {}, tr('Turn any PDF into a secure exam in minutes', 'حوّل أي ملف PDF لامتحان آمن في دقائق')),
      h('p', {}, tr('Upload your lesson, let AI write the question bank, send the exam to your students, and see exactly what each student struggles with.', 'ارفع الدرس، والذكاء الاصطناعي يكتب بنك الأسئلة، ابعت الامتحان لطلابك، وشوف بالظبط كل طالب بيتعثر في إيه.')),
      h('div', { class: 'row', style: { marginTop: '24px' } },
        h('a', { class: 'btn lg', href: '#/signup' }, tr('Start free as a teacher', 'ابدأ مجاناً كمدرس')),
        h('a', { class: 'btn lg ghost', href: '#/login' }, tr('Log in', 'تسجيل الدخول'))))),
    h('div', { class: 'container sect' },
      h('h2', { class: 'center' }, tr('Everything a teacher needs', 'كل اللي المدرس محتاجه')),
      h('div', { class: 'grid g3', style: { marginTop: '24px' } },
        f('🧠', 'AI question bank', 'بنك أسئلة بالذكاء الاصطناعي', 'Multiple choice, fill in the blank, true/false and essay questions from your PDF, Arabic or English, even scanned.', 'اختيار من متعدد، أكمل، صح وغلط، ومقالي من ملف الـ PDF، عربي أو إنجليزي حتى لو ممسوح ضوئياً.'),
        f('🔒', 'Secure one-attempt exams', 'امتحانات آمنة بمحاولة واحدة', 'Full-screen exam, one attempt per student checked on the server, warnings and auto-submit when a student leaves.', 'امتحان بشاشة كاملة، محاولة واحدة لكل طالب بتتأكد من السيرفر، وتحذيرات وتسليم تلقائي لو الطالب خرج.'),
        f('📊', 'Reports per student', 'تقارير لكل طالب', 'Time spent on each question, weak topics and hard question types for every student, plus a class-wide sheet.', 'الوقت اللي استغرقه في كل سؤال، الجزئيات الضعيفة ونوع الأسئلة الصعب لكل طالب، وشيت عام للفصل.'),
        f('📚', 'Units and lessons', 'وحدات ودروس', 'Organise your material as units and lessons, attach PDFs to each, and build exams from any mix.', 'نظّم المادة في وحدات ودروس، وارفع PDF لكل واحد، واعمل امتحان من أي خليط.'),
        f('✂️', 'PDF splitter', 'تقسيم الـ PDF', 'Have the whole book in one file? Cut it into lessons in a few clicks.', 'عندك الكتاب كله في ملف؟ قسّمه لدروس بكام ضغطة.'),
        f('🖨️', 'Print or send', 'اطبع أو ابعت', 'Print the exam with an answer key, or send it online with a username and password for each student.', 'اطبع الامتحان مع نموذج الإجابة، أو ابعته أونلاين بيوزر وباسورد لكل طالب.'))),
    h('div', { style: { background: '#fff' } }, h('div', { class: 'container sec steps' },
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
  return h('div', { class: 'login-box' },
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('form', { class: 'card', onsubmit: submit },
      h('h2', { class: 'center' }, mode === 'login' ? tr('Welcome back', 'أهلاً بيك') : tr('Teacher sign up', 'تسجيل مدرس جديد')),
      mode === 'signup' && field(tr('Full name', 'الاسم'), name),
      mode === 'signup' && field(tr('Phone number (WhatsApp)', 'رقم التليفون (واتساب)'), phone),
      field(mode === 'login' ? tr('Username or email', 'اسم المستخدم أو الإيميل') : tr('Email', 'الإيميل'), id),
      field(tr('Password', 'كلمة المرور'), pw), err, btn,
      h('p', { class: 'center small mut' }, mode === 'login'
        ? [tr('Teacher without an account? ', 'مدرس وملكش حساب؟ '), h('a', { href: '#/signup' }, tr('Sign up', 'سجّل'))]
        : [tr('Already registered? ', 'عندك حساب؟ '), h('a', { href: '#/login' }, tr('Log in', 'دخول'))]),
      mode === 'login' && h('p', { class: 'center small mut' }, tr('Students: use the username and password your teacher gave you.', 'الطلاب: استخدموا اليوزر والباسورد اللي المدرس إداهولكم.'))));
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
  if (!S.profile) {
    if (hash === '/login') return mount(authForm('login'));
    if (hash === '/signup') return mount(authForm('signup'));
    return mount(landing());
  }
  if (!S.profile.active) { await sb.auth.signOut(); toast(tr('Account disabled', 'الحساب متوقف'), 'bad'); S.profile = null; return mount(authForm('login')); }
  const role = S.profile.role;
  if (role === 'teacher' && !teacherOk(S.profile)) return mount(pendingScreen());
  const base = role === 'admin' ? '/a' : role === 'teacher' ? '/t' : '/s';
  if (!hash.startsWith(base)) return go(base);
  mount(shell(spinner(), []));
  const mod = await import(role === 'admin' ? './admin.js' : role === 'teacher' ? './teacher.js' : './student.js');
  try { await mod.view(hash, shell); } catch (e) { console.error(e); mount(shell(h('div', { class: 'card' }, tr('Something went wrong: ', 'حصلت مشكلة: ') + errText(e)), [])); }
}

async function boot() { await loadProfile(); const hs = location.hash; if (S.profile && (hs === '' || hs === '#/' || hs === '#/login' || hs === '#/signup')) go(S.profile.role === 'admin' ? '/a' : S.profile.role === 'teacher' ? '/t' : '/s'); render(); }
applyLang();
window.addEventListener('hashchange', render);
sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { S.profile = null; } });
boot();

export const teacherOk = (p) => p.approval === 'approved' || (p.approval === 'temp' && p.approved_until && new Date(p.approved_until) > new Date());

function pendingScreen() {
  const p = S.profile; const rejected = p.approval === 'rejected'; const expired = p.approval === 'temp';
  const msg = encodeURIComponent('Hello, I signed up on Emte7any with the email ' + (p.email || '') + '. I paid the subscription, here is my receipt.');
  const wa = 'https://wa.me/' + ADMIN_WHATSAPP + '?text=' + msg;
  return h('div', { class: 'login-box' },
    h('a', { class: 'brand', href: '#/', style: { justifyContent: 'center', marginBottom: '16px' } }, h('i', {}, 'ا'), 'Emte7any'),
    h('div', { class: 'card center' },
      h('h2', {}, rejected ? tr('Your request was declined', 'طلبك اترفض') : expired ? tr('Your trial ended', 'التجربة خلصت') : tr('Your account is waiting for activation', 'حسابك مستني التفعيل')),
      h('p', { class: 'mut' }, rejected ? tr('Contact us on WhatsApp if you think this is a mistake.', 'كلمنا على واتساب لو شايف إن ده غلط.') : tr('To activate your account, pay the subscription fee and send the payment receipt to us on WhatsApp together with your email: ', 'عشان نفعّل حسابك، ادفع قيمة الاشتراك وابعت إيصال الدفع على واتساب مع الإيميل بتاعك: ') + (p.email || '')),
      h('p', {}, h('a', { class: 'btn lg', href: wa, target: '_blank', rel: 'noopener' }, tr('Message us on WhatsApp', 'كلمنا على واتساب'))),
      h('p', { class: 'small mut' }, tr('Once we confirm your payment, press the button below.', 'أول ما نأكد الدفع، دوس الزرار ده.')),
      h('div', { class: 'row', style: { justifyContent: 'center' } },
        h('button', { class: 'btn sec', onclick: async () => { await loadProfile(); render(); } }, tr('Check my status', 'اتأكد من حالة حسابي')),
        h('button', { class: 'btn ghost', onclick: async () => { await sb.auth.signOut(); S.profile = null; location.hash = '#/'; render(); } }, tr('Log out', 'خروج')))));
}
