import { sb, S, h, tr, mount, toast, confirmDlg, fmtDate, q, api, errText } from './core.js';

const NAV = () => [['/a', tr('Overview', 'نظرة عامة')], ['/a/exams', tr('All exams', 'كل الامتحانات')], ['/a/activity', tr('Activity', 'النشاط')]];
import { actionText } from './teacher.js';

export async function view(hash, shell) {
  const page = (c) => { if (location.hash.replace(/^#/, '') !== hash) return; mount(shell(c, NAV())); };
  const sec = hash.split('/')[2];
  if (sec === 'exams') return page(await allExams());
  if (sec === 'activity') return page(await activity());
  return page(await overview());
}

async function overview() {
  const o = await q(sb.rpc('admin_overview'));
  const stat = (n, l) => h('div', { class: 'card stat' }, n, h('small', {}, l));
  const T = o.totals;
  const heads = [['Teacher', 'المدرس'], ['Exams', 'امتحانات'], ['Published', 'منشور'], ['Units', 'وحدات'], ['Lessons', 'دروس'], ['Questions', 'أسئلة'], ['Students', 'طلاب'], ['Attempts', 'محاولات'], ['AI Qs', 'أسئلة AI'], ['Active', 'نشط'], ['', '']];
  return h('div', {}, h('h1', {}, tr('Admin overview', 'لوحة الأدمن')),
    h('div', { class: 'grid g4' }, stat(T.teachers, tr('Teachers', 'مدرسين')), stat(T.students, tr('Students', 'طلاب')), stat(T.exams, tr('Exams', 'امتحانات')), stat(T.attempts, tr('Attempts', 'محاولات')), stat(T.questions, tr('Questions', 'أسئلة')), stat(T.ai_questions, tr('AI questions generated', 'أسئلة AI'))),
    h('div', { class: 'card tbl', style: { marginTop: '16px' } }, h('h3', {}, tr('Teachers', 'المدرسين')), !o.teachers.length ? h('div', { class: 'empty' }, tr('No teachers yet', 'لسه مفيش مدرسين')) :
      h('table', {}, h('thead', {}, h('tr', {}, heads.map(([a, b]) => h('th', {}, tr(a, b))))), h('tbody', {}, o.teachers.map((t) => h('tr', {}, h('td', {}, h('b', {}, t.name || '-'), h('div', { class: 'small mut' }, t.email)), h('td', {}, h('b', {}, t.exams)), h('td', {}, t.published), h('td', {}, t.units), h('td', {}, t.lessons), h('td', {}, t.questions), h('td', {}, t.students), h('td', {}, t.attempts), h('td', {}, t.ai_questions),
        h('td', {}, h('input', { type: 'checkbox', checked: t.active, onchange: async (e) => { const { error } = await sb.from('profiles').update({ active: e.target.checked }).eq('id', t.id); if (error) { toast(error.message, 'bad'); e.target.checked = !e.target.checked; } else toast(tr('Updated', 'تم'), 'ok'); } })),
        h('td', {}, h('button', { class: 'btn ghost sm', onclick: async () => { if (await confirmDlg(tr('Delete this teacher with ALL their data (students, exams, results)?', 'تحذف المدرس ده بكل بياناته (طلاب وامتحانات ونتائج)؟'))) { try { await api('delete_teacher', { teacher_id: t.id }); location.reload(); } catch (e) { toast(errText(e), 'bad'); } } } }, '🗑'))))))));
}

async function allExams() {
  const ex = await q(sb.from('exams').select('id,title,status,duration_minutes,created_at,teacher_id, profiles!exams_teacher_id_fkey(full_name,email), exam_questions(count), attempts(count)').order('created_at', { ascending: false }));
  return h('div', {}, h('h1', {}, tr('All exams', 'كل الامتحانات')), h('div', { class: 'card tbl' }, h('table', {}, h('thead', {}, h('tr', {}, [['Exam', 'الامتحان'], ['Teacher', 'المدرس'], ['Status', 'الحالة'], ['Questions', 'أسئلة'], ['Attempts', 'محاولات'], ['Created', 'اتعمل']].map(([a, b]) => h('th', {}, tr(a, b))))),
    h('tbody', {}, ex.map((e) => h('tr', {}, h('td', {}, h('b', {}, e.title)), h('td', {}, e.profiles?.full_name || e.profiles?.email || '-'), h('td', {}, h('span', { class: 'tag ' + (e.status === 'published' ? 'g' : 'y') }, e.status)), h('td', {}, e.exam_questions[0].count), h('td', {}, e.attempts[0].count), h('td', { class: 'small mut' }, fmtDate(e.created_at))))))));
}

async function activity() {
  const a = await q(sb.from('activity_log').select('*').order('at', { ascending: false }).limit(100));
  const ps = await q(sb.from('profiles').select('id,full_name,email')); const pm = Object.fromEntries(ps.map((p) => [p.id, p]));
  return h('div', {}, h('h1', {}, tr('Activity', 'النشاط')), h('div', { class: 'card tbl' }, h('table', {}, a.map((r) => h('tr', {}, h('td', {}, pm[r.teacher_id]?.full_name || pm[r.teacher_id]?.email || '-'), h('td', {}, actionText(r)), h('td', { class: 'small mut' }, fmtDate(r.at)))))));
}
