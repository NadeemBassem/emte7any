import { sb, S, h, tr, toast, confirmDlg, field, fmtSec, pct, q, api, log, uid, errText, asText, statusText, ic } from './core.js?v=15';
import { typeName } from './teacher.js?v=15';

const qdir = (t) => /[\u0600-\u06FF]/.test(String(t || '')) ? 'rtl' : 'ltr';

// ---------------- Exam list ----------------
export async function examList() {
  const exams = await q(sb.from('exams').select('*, exam_questions(count), exam_students(count), attempts(count)').order('created_at', { ascending: false }));
  const heads = [['Title', 'العنوان'], ['Questions', 'أسئلة'], ['Students', 'طلاب'], ['Submitted', 'سلّموا'], ['Status', 'الحالة'], ['', '']];
  return h('div', {}, h('div', { class: 'spread' }, h('h1', {}, tr('Exams', 'الامتحانات')), h('a', { class: 'btn', href: '#/t/exams/new' }, '+ ' + tr('New exam', 'امتحان جديد'))),
    !exams.length ? h('div', { class: 'card empty' }, tr('No exams yet', 'لسه مفيش امتحانات')) :
      h('div', { class: 'card tbl' }, h('table', {}, h('thead', {}, h('tr', {}, heads.map(([a, b]) => h('th', {}, tr(a, b))))),
        h('tbody', {}, exams.map((e) => h('tr', {}, h('td', {}, h('a', { href: `#/t/exams/${e.id}` }, h('b', {}, e.title))), h('td', {}, e.exam_questions[0].count), h('td', {}, e.exam_students[0].count), h('td', {}, e.attempts[0].count),
          h('td', {}, h('span', { class: 'tag ' + (e.status === 'published' ? 'g' : e.status === 'closed' ? 'gr' : 'y') }, e.status === 'published' ? tr('Published', 'منشور') : e.status === 'closed' ? tr('Closed', 'مغلق') : tr('Draft', 'مسودة'))),
          h('td', {}, h('div', { class: 'row' }, h('a', { class: 'btn sec sm', href: `#/t/exams/${e.id}` }, tr('Results', 'النتائج')), h('a', { class: 'btn ghost sm', href: `#/t/exams/${e.id}/edit` }, ic('pen')), h('button', { class: 'btn ghost sm', onclick: () => printExam(e.id) }, ic('print')),
            h('button', { class: 'btn ghost sm', onclick: async () => { if (await confirmDlg(tr('Delete exam and all its results?', 'تحذف الامتحان وكل نتائجه؟'))) { const { error } = await sb.from('exams').delete().eq('id', e.id); if (error) toast(error.message, 'bad'); else location.reload(); } } }, ic('trash'))))))))));
}

// ---------------- Exam editor ----------------
export async function examEditor(id) {
  const [units, lessons, bank, students] = await Promise.all([q(sb.from('units').select('*').order('position')), q(sb.from('lessons').select('*').order('position')), q(sb.from('questions').select('*').order('created_at', { ascending: false })), q(sb.from('profiles').select('id,full_name,username').eq('role', 'student').order('full_name'))]);
  let ex = { title: '', description: '', duration_minutes: 30, max_violations: 3, shuffle_questions: false, show_result: true, show_answers: false, start_at: null, end_at: null, status: 'draft' };
  const picked = new Map(); const assigned = new Set(); let hasAttempts = false;
  if (id) {
    ex = await q(sb.from('exams').select('*').eq('id', id).single());
    (await q(sb.from('exam_questions').select('*').eq('exam_id', id).order('position'))).forEach((r) => picked.set(r.question_id, r.points));
    (await q(sb.from('exam_students').select('student_id').eq('exam_id', id))).forEach((r) => assigned.add(r.student_id));
    const { count } = await sb.from('attempts').select('id', { count: 'exact', head: true }).eq('exam_id', id); hasAttempts = count > 0;
  }
  const loc = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
  const title = h('input', { type: 'text', value: ex.title }), desc = h('textarea', { value: ex.description || '' });
  const dur = h('input', { type: 'number', min: 1, value: ex.duration_minutes }), mv = h('input', { type: 'number', min: 0, value: ex.max_violations });
  const st = h('input', { type: 'datetime-local', value: loc(ex.start_at) }), en = h('input', { type: 'datetime-local', value: loc(ex.end_at) });
  const chk = (v, l) => { const c = h('input', { type: 'checkbox', checked: v }); return [c, h('label', { class: 'row' }, c, l)]; };
  const [shufC, shufL] = chk(ex.shuffle_questions, tr('Shuffle question order for each student', 'ترتيب الأسئلة عشوائي لكل طالب'));
  const [resC, resL] = chk(ex.show_result, tr('Show the score to the student after submitting', 'اعرض الدرجة للطالب بعد التسليم'));
  const [ansC, ansL] = chk(ex.show_answers, tr('Show correct answers to the student after submitting', 'اعرض الإجابات الصحيحة للطالب بعد التسليم'));
  const F = { unit: '', lesson: '', type: '' };
  const qlist = h('div', { style: { maxHeight: '420px', overflow: 'auto' } }); const counter = h('b', {});
  const unitSel = h('select', { onchange: (e) => { F.unit = e.target.value; F.lesson = ''; fillL(); draw(); } }, h('option', { value: '' }, tr('All units', 'كل الوحدات')), units.map((u) => h('option', { value: u.id }, u.title)));
  const lessonSel = h('select', { onchange: (e) => { F.lesson = e.target.value; draw(); } });
  const fillL = () => lessonSel.replaceChildren(h('option', { value: '' }, tr('All lessons', 'كل الدروس')), lessons.filter((l) => !F.unit || l.unit_id === F.unit).map((l) => h('option', { value: l.id }, l.title))); fillL();
  const typeSel = h('select', { onchange: (e) => { F.type = e.target.value; draw(); } }, h('option', { value: '' }, tr('All types', 'كل الأنواع')), ['mcq', 'fill', 'tf', 'essay'].map((k) => h('option', { value: k }, typeName(k))));
  const filt = () => bank.filter((x) => (!F.unit || x.unit_id === F.unit) && (!F.lesson || x.lesson_id === F.lesson) && (!F.type || x.type === F.type));
  const total = () => { let s = 0; picked.forEach((p) => (s += +p || 0)); return s; };
  const upd = () => { counter.textContent = `${picked.size} ${tr('selected', 'مختار')} · ${total()} ${tr('points', 'درجة')}`; };
  const draw = () => {
    upd(); const f = filt();
    qlist.replaceChildren(!f.length ? h('div', { class: 'empty' }, tr('No questions match', 'مفيش أسئلة مطابقة')) : f.map((x) => h('div', { class: 'q' + (picked.has(x.id) ? ' sel' : '') }, h('div', { class: 'row' },
      h('input', { type: 'checkbox', checked: picked.has(x.id), onchange: (e) => { e.target.checked ? picked.set(x.id, 1) : picked.delete(x.id); draw(); } }), h('span', { class: 'tag' }, typeName(x.type)), h('span', { class: 'grow' }, x.text.slice(0, 110)),
      picked.has(x.id) && h('input', { type: 'number', min: 0, step: 0.5, value: picked.get(x.id), style: { width: '70px' }, title: tr('Points', 'الدرجة'), onchange: (e) => { picked.set(x.id, +e.target.value); upd(); } })))));
  };
  const nAuto = h('input', { type: 'number', min: 1, value: 10, style: { width: '80px' } });
  const auto = () => { filt().filter((x) => !picked.has(x.id)).sort(() => Math.random() - 0.5).slice(0, +nAuto.value || 0).forEach((x) => picked.set(x.id, 1)); draw(); };
  draw();
  const studs = h('div', { style: { maxHeight: '260px', overflow: 'auto' } }, !students.length ? h('div', { class: 'empty' }, h('a', { href: '#/t/students' }, tr('Add students first', 'ضيف طلاب الأول'))) : students.map((s) => h('label', { class: 'row', style: { padding: '4px 0' } }, h('input', { type: 'checkbox', checked: assigned.has(s.id), onchange: (e) => { e.target.checked ? assigned.add(s.id) : assigned.delete(s.id); } }), s.full_name, h('span', { class: 'mut small' }, s.username))));
  const save = async (status) => {
    if (!title.value.trim()) return toast(tr('Exam title required', 'اكتب عنوان الامتحان'), 'bad');
    if (!picked.size) return toast(tr('Pick at least one question', 'اختار سؤال واحد على الأقل'), 'bad');
    if (status === 'published' && !assigned.size) return toast(tr('Assign at least one student', 'اختار طالب واحد على الأقل'), 'bad');
    const row = { title: title.value.trim(), description: desc.value.trim() || null, duration_minutes: +dur.value || 30, max_violations: Math.max(0, +mv.value || 0), shuffle_questions: shufC.checked, show_result: resC.checked, show_answers: ansC.checked, start_at: st.value ? new Date(st.value).toISOString() : null, end_at: en.value ? new Date(en.value).toISOString() : null, status };
    let eid = id;
    if (id) { await q(sb.from('exams').update(row).eq('id', id)); } else { eid = (await q(sb.from('exams').insert(row).select().single())).id; log('exam_created', { title: row.title }); }
    if (!hasAttempts) {
      await q(sb.from('exam_questions').delete().eq('exam_id', eid));
      await q(sb.from('exam_questions').insert([...picked].map(([qid, p], i) => ({ exam_id: eid, question_id: qid, position: i, points: p }))));
    }
    await q(sb.from('exam_students').delete().eq('exam_id', eid));
    if (assigned.size) await q(sb.from('exam_students').insert([...assigned].map((s) => ({ exam_id: eid, student_id: s }))));
    if (status === 'published') log('exam_published', { title: row.title });
    toast(tr('Saved', 'تم الحفظ'), 'ok'); location.hash = '/t/exams/' + eid;
  };
  return h('div', {}, h('h1', {}, id ? tr('Edit exam', 'تعديل الامتحان') : tr('New exam', 'امتحان جديد')),
    hasAttempts && h('div', { class: 'card', style: { background: '#fef3c7' } }, tr('Students already started this exam, so its questions cannot change.', 'فيه طلاب بدأوا الامتحان، فمينفعش تغير أسئلته.')),
    h('div', { class: 'card' }, h('div', { class: 'grid g2' }, field(tr('Title', 'العنوان'), title), field(tr('Duration (minutes)', 'المدة (بالدقايق)'), dur)), field(tr('Instructions for students', 'تعليمات للطلاب'), desc),
      h('div', { class: 'grid g3' }, field(tr('Times a student may leave the exam before it auto-submits', 'عدد مرات الخروج المسموحة قبل التسليم التلقائي'), mv), field(tr('Opens at (optional)', 'يفتح في (اختياري)'), st), field(tr('Closes at (optional)', 'يقفل في (اختياري)'), en)), shufL, h('br'), resL, h('br'), ansL),
    !hasAttempts && h('div', { class: 'card' }, h('div', { class: 'spread' }, h('h3', {}, tr('Questions', 'الأسئلة')), counter), h('div', { class: 'row', style: { marginBottom: '10px' } }, unitSel, lessonSel, typeSel,
      h('span', { class: 'grow' }), nAuto, h('button', { class: 'btn sec sm', onclick: auto }, tr('Pick random', 'اختار عشوائي')), h('button', { class: 'btn ghost sm', onclick: () => { filt().forEach((x) => picked.set(x.id, picked.get(x.id) || 1)); draw(); } }, tr('Select all shown', 'اختار الكل')), h('button', { class: 'btn ghost sm', onclick: () => { picked.clear(); draw(); } }, tr('Clear', 'مسح'))), qlist),
    h('div', { class: 'card' }, h('div', { class: 'spread' }, h('h3', {}, tr('Students', 'الطلاب')), h('button', { class: 'btn ghost sm', onclick: () => { students.forEach((s) => assigned.add(s.id)); studs.querySelectorAll('input').forEach((i) => (i.checked = true)); } }, tr('All', 'الكل'))), studs),
    h('div', { class: 'row' }, h('button', { class: 'btn ok lg', onclick: () => save('published') }, tr('Save and publish', 'احفظ وانشر')), h('button', { class: 'btn sec lg', onclick: () => save('draft') }, tr('Save as draft', 'احفظ كمسودة'))));
}

// ---------------- Print ----------------
export async function printExam(examId) {
  const ex = await q(sb.from('exams').select('*').eq('id', examId).single());
  const eqs = await q(sb.from('exam_questions').select('points,position,questions(*)').eq('exam_id', examId).order('position'));
  const root = document.getElementById('print-root'); root.replaceChildren();
  const ind = { style: { margin: '2px 18px' }, dir: 'auto' };
  const paper = (key) => h('div', {}, h('h1', { dir: 'auto' }, ex.title + (key ? tr(' (Answer key)', ' (نموذج الإجابة)') : '')), h('p', { dir: 'auto' }, tr('Name: ____________________   Date: ____________   Time: ', 'الاسم: ____________________   التاريخ: ____________   الزمن: ') + ex.duration_minutes + tr(' min', ' دقيقة')), ex.description && h('p', { dir: 'auto' }, ex.description),
    eqs.map((r, i) => { const x = r.questions || {}; const ak = x.answer || {}; const cor = Array.isArray(ak.correct) ? ak.correct : []; return h('div', { class: 'pq', dir: qdir(x.text) }, h('b', { dir: 'auto' }, `${i + 1}. ${asText(x.text)}`, ` (${r.points})`),
      x.type === 'mcq' && (Array.isArray(x.options) ? x.options : []).map((o, j) => h('div', { style: { margin: '2px 18px' }, dir: qdir(o) }, (key && cor.includes(j) ? '✔ ' : '○ ') + String.fromCharCode(65 + j) + '. ' + asText(o))),
      x.type === 'tf' && h('div', ind, key ? (String(ak.correct) === 'true' ? tr('True', 'صح') : tr('False', 'خطأ')) : tr('○ True   ○ False', '○ صح   ○ خطأ')),
      x.type === 'fill' && (key ? h('div', ind, (Array.isArray(ak.accepted) ? ak.accepted : []).map(asText).join(' / ')) : null),
      x.type === 'essay' && (key ? h('div', ind, asText(ak.model_answer)) : [h('div', { class: 'line' }), h('div', { class: 'line' }), h('div', { class: 'line' })])); }));
  root.append(paper(false)); const b = h('div', { class: 'pagebreak' }); b.append(paper(true)); root.append(b);
  setTimeout(() => window.print(), 200);
}

// ---------------- Print question bank ----------------
export function printBank(list, title) {
  const root = document.getElementById('print-root'); root.replaceChildren();
  const ind = { style: { margin: '2px 18px' }, dir: 'auto' };
  const head = (t) => h('div', {}, h('h1', { dir: 'auto' }, t), h('p', { dir: 'auto' }, tr('Questions: ', 'عدد الأسئلة: ') + list.length + '   \u00b7   ' + new Date().toLocaleDateString()));
  const paper = (key) => h('div', {}, head(title + (key ? tr(' (Answer key)', ' (نموذج الإجابة)') : '')),
    list.map((x, i) => { const ak = x.answer || {}; const cor = Array.isArray(ak.correct) ? ak.correct : []; return h('div', { class: 'pq', dir: qdir(x.text) }, h('b', { dir: 'auto' }, `${i + 1}. ${asText(x.text)}`),
      x.type === 'mcq' && (Array.isArray(x.options) ? x.options : []).map((o, j) => h('div', { style: { margin: '2px 18px' }, dir: qdir(o) }, (key && cor.includes(j) ? '\u2714 ' : '\u25cb ') + String.fromCharCode(65 + j) + '. ' + asText(o))),
      x.type === 'tf' && h('div', ind, key ? (String(ak.correct) === 'true' ? tr('True', 'صح') : tr('False', 'خطأ')) : tr('\u25cb True   \u25cb False', '\u25cb صح   \u25cb خطأ')),
      x.type === 'fill' && (key ? h('div', ind, (Array.isArray(ak.accepted) ? ak.accepted : []).map(asText).join(' / ')) : h('div', { class: 'line' })),
      x.type === 'essay' && (key ? h('div', ind, asText(ak.model_answer)) : [h('div', { class: 'line' }), h('div', { class: 'line' }), h('div', { class: 'line' })])); }));
  root.append(paper(false)); const b = h('div', { class: 'pagebreak' }); b.append(paper(true)); root.append(b);
  setTimeout(() => window.print(), 200);
}

// ---------------- Results ----------------
export async function examResults(id) {
  const ex = await q(sb.from('exams').select('*').eq('id', id).single());
  const [eqs, assigned, attempts] = await Promise.all([q(sb.from('exam_questions').select('points,position,questions(*)').eq('exam_id', id).order('position')),
    q(sb.from('exam_students').select('student_id, profiles(id,full_name,username)').eq('exam_id', id)), q(sb.from('attempts').select('*').eq('exam_id', id))]);
  const aids = attempts.map((a) => a.id);
  const answers = aids.length ? await q(sb.from('answers').select('*').in('attempt_id', aids)) : [];
  const subs = attempts.filter((a) => a.status !== 'in_progress');
  const subIds = new Set(subs.map((s) => s.id));
  const avg = subs.length ? subs.reduce((s, a) => s + pct(a.score, a.max_score), 0) / subs.length : 0;
  const pending = answers.filter((a) => !a.graded && subIds.has(a.attempt_id)).length;
  const qs = eqs.map((r) => { const an = answers.filter((a) => a.question_id === r.questions.id && subIds.has(a.attempt_id)); const gr = an.filter((a) => a.graded); const wrong = gr.filter((a) => !a.is_correct).length;
    return { q: r.questions, n: an.length, wrong, graded: gr.length, rate: pct(wrong, gr.length), avgT: an.length ? an.reduce((s, a) => s + a.time_ms, 0) / an.length : 0 }; });
  const topics = {}; qs.forEach((x) => { const t = x.q.topic || tr('General', 'عام'); const o = (topics[t] ||= { t, wrong: 0, graded: 0, time: 0, n: 0 }); o.wrong += x.wrong; o.graded += x.graded; o.time += x.avgT * x.n; o.n += x.n; });
  const tList = Object.values(topics).map((o) => ({ ...o, rate: pct(o.wrong, o.graded), avgT: o.n ? o.time / o.n : 0 })).sort((a, b) => b.rate - a.rate || b.avgT - a.avgT);
  const types = {}; qs.forEach((x) => { const o = (types[x.q.type] ||= { wrong: 0, graded: 0 }); o.wrong += x.wrong; o.graded += x.graded; });
  const bar = (p) => h('div', { class: 'bar red' }, h('i', { style: { width: p + '%' } }));
  const setStatus = (s) => async () => { await q(sb.from('exams').update({ status: s }).eq('id', id)); location.reload(); };
  const pubBtn = ex.status === 'published' ? h('button', { class: 'btn sec', onclick: setStatus('closed') }, tr('Close exam', 'اقفل الامتحان')) : h('button', { class: 'btn ok', onclick: setStatus('published') }, tr('Publish', 'انشر'));
  const csv = () => { const rows = [['Student', 'Username', 'Status', 'Score', 'Max', 'Percent', 'Violations']]; assigned.forEach((r) => { const a = attempts.find((x) => x.student_id === r.student_id); rows.push([r.profiles.full_name, r.profiles.username, a?.status || 'not_started', a?.score ?? '', a?.max_score ?? '', a && a.max_score ? pct(a.score, a.max_score) : '', a?.violations ?? '']); });
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n')], { type: 'text/csv' }); h('a', { href: URL.createObjectURL(blob), download: ex.title + '.csv' }).click(); };
  const heads = [['Student', 'الطالب'], ['Status', 'الحالة'], ['Score', 'الدرجة'], ['Time', 'الزمن'], ['Left exam', 'مرات الخروج'], ['', '']];
  const stat = (v, l) => h('div', { class: 'card stat' }, v, h('small', {}, l));
  return h('div', {},
    h('div', { class: 'spread' }, h('div', {}, h('h1', { style: { marginBottom: 0 }, dir: 'auto' }, ex.title), h('span', { class: 'tag ' + (ex.status === 'published' ? 'g' : 'y') }, statusText(ex.status))), h('div', { class: 'row' }, pubBtn, h('a', { class: 'btn ghost', href: `#/t/exams/${id}/edit` }, [ic('pen'), ' ' + tr('Edit', 'تعديل')]), h('button', { class: 'btn ghost', onclick: () => printExam(id) }, [ic('print'), ' ' + tr('Print', 'طباعة')]), h('button', { class: 'btn ghost', onclick: csv }, [ic('file'), ' CSV']))),
    h('div', { class: 'grid g4', style: { margin: '16px 0' } }, stat(assigned.length, tr('Assigned', 'مُسنَد')), stat(subs.length, tr('Submitted', 'سلّموا')), stat(Math.round(avg) + '%', tr('Average', 'المتوسط')), stat(pending, tr('Essays to grade', 'مقالي للتصحيح'))),
    h('div', { class: 'card tbl' }, h('h3', {}, tr('Students', 'الطلاب')), h('table', {}, h('thead', {}, h('tr', {}, heads.map(([a, b]) => h('th', {}, tr(a, b))))),
      h('tbody', {}, assigned.map((r) => { const a = attempts.find((x) => x.student_id === r.student_id); const tms = a ? answers.filter((z) => z.attempt_id === a.id).reduce((s, z) => s + z.time_ms, 0) : 0;
        return h('tr', {}, h('td', { dir: 'auto' }, h('b', {}, r.profiles.full_name), h('div', { class: 'small mut' }, r.profiles.username)), h('td', {}, a ? h('span', { class: 'tag ' + (a.status === 'in_progress' ? 'y' : a.status === 'auto_submitted' ? 'r' : 'g') }, a.status === 'in_progress' ? tr('In progress', 'بيحل') : a.status === 'auto_submitted' ? tr('Auto-submitted', 'تسليم تلقائي') : tr('Submitted', 'سلّم')) : h('span', { class: 'tag gr' }, tr('Not started', 'لم يبدأ'))),
          h('td', {}, a && a.status !== 'in_progress' ? `${a.score}/${a.max_score} (${pct(a.score, a.max_score)}%)` : '-'), h('td', {}, a ? fmtSec(tms) : '-'), h('td', {}, a ? a.violations : '-'),
          h('td', {}, a && h('div', { class: 'row' }, h('a', { class: 'btn sec sm', href: `#/t/exams/${id}/attempt/${a.id}` }, tr('Report', 'التقرير')), h('button', { class: 'btn ghost sm', title: tr('Allow retake', 'اسمح بمحاولة جديدة'), onclick: async () => { if (await confirmDlg(tr('Delete this attempt so the student can retake?', 'تمسح المحاولة عشان الطالب يعيد؟'))) { await q(sb.from('attempts').delete().eq('id', a.id)); location.reload(); } } }, '↺')))); })))),
    subs.length ? h('div', { class: 'grid g2' },
      h('div', { class: 'card' }, h('h3', {}, tr('Hardest topics (class)', 'أصعب الجزئيات (للفصل كله)')), tList.map((o) => h('div', { style: { marginBottom: '10px' } }, h('div', { class: 'spread' }, h('b', { dir: 'auto' }, o.t), h('span', { class: 'small mut' }, `${o.rate}% ${tr('wrong', 'غلط')} · ${fmtSec(o.avgT)}`)), bar(o.rate)))),
      h('div', { class: 'card' }, h('h3', {}, tr('Hardest question types', 'أصعب أنواع الأسئلة')), Object.entries(types).filter(([, o]) => o.graded).map(([k, o]) => h('div', { style: { marginBottom: '10px' } }, h('div', { class: 'spread' }, h('b', {}, typeName(k)), h('span', { class: 'small mut' }, `${pct(o.wrong, o.graded)}% ${tr('wrong', 'غلط')}`)), bar(pct(o.wrong, o.graded)))),
        h('h3', { style: { marginTop: '20px' } }, tr('Slowest questions', 'أكتر أسئلة أخدت وقت')), [...qs].sort((a, b) => b.avgT - a.avgT).slice(0, 4).map((x) => h('div', { class: 'small', style: { marginBottom: '6px' } }, h('b', {}, fmtSec(x.avgT)), ' · ', h('span', { dir: qdir(x.q.text) }, x.q.text.slice(0, 70))))),
      h('div', { class: 'card', style: { gridColumn: '1/-1' } }, h('h3', {}, tr('Question by question', 'سؤال بسؤال')), h('div', { class: 'tbl' }, h('table', {}, h('thead', {}, h('tr', {}, [['#', '#'], ['Question', 'السؤال'], ['Type', 'النوع'], ['Topic', 'الجزئية'], ['% wrong', '% غلط'], ['Avg time', 'متوسط الوقت']].map(([a, b]) => h('th', {}, tr(a, b))))),
        h('tbody', {}, qs.map((x, i) => h('tr', {}, h('td', {}, i + 1), h('td', { dir: qdir(x.q.text) }, x.q.text.slice(0, 90)), h('td', {}, typeName(x.q.type)), h('td', { dir: 'auto' }, x.q.topic || '-'), h('td', {}, x.graded ? x.rate + '%' : '-'), h('td', {}, fmtSec(x.avgT))))))))) : h('div', { class: 'card empty' }, tr('Reports appear once students submit.', 'التقارير بتظهر لما الطلاب يسلّموا.')));
}

// ---------------- Attempt report ----------------
export async function attemptReport(aid) {
  const a = await q(sb.from('attempts').select('*, profiles(full_name,username), exams(title,id)').eq('id', aid).single());
  const eqs = await q(sb.from('exam_questions').select('points,position,questions(*)').eq('exam_id', a.exam_id).order('position'));
  const answers = await q(sb.from('answers').select('*').eq('attempt_id', aid));
  const viol = await q(sb.from('violations').select('*').eq('attempt_id', aid).order('at'));
  const { data: others } = await sb.from('answers').select('question_id,time_ms,attempts!inner(exam_id,status)').eq('attempts.exam_id', a.exam_id).neq('attempts.status', 'in_progress');
  const avgT = {}; (others || []).forEach((o) => { (avgT[o.question_id] ||= []).push(o.time_ms); });
  const rows = eqs.map((r) => { const an = answers.find((z) => z.question_id === r.questions.id); const arr = avgT[r.questions.id] || []; const cls = arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0; return { r, x: r.questions, an, cls }; });
  const topics = {}; rows.forEach((o) => { const t = o.x.topic || tr('General', 'عام'); const z = (topics[t] ||= { t, wrong: 0, n: 0 }); if (o.an?.graded) { z.n++; if (!o.an.is_correct) z.wrong++; } });
  const weak = Object.values(topics).filter((z) => z.wrong > 0).sort((p, r2) => r2.wrong / r2.n - p.wrong / p.n);
  const types = {}; rows.forEach((o) => { if (o.an?.graded) { const z = (types[o.x.type] ||= { wrong: 0, n: 0 }); z.n++; if (!o.an.is_correct) z.wrong++; } });
  const hardTypes = Object.entries(types).filter(([, z]) => z.wrong).sort((p, r2) => r2[1].wrong / r2[1].n - p[1].wrong / p[1].n);
  const slow = rows.filter((o) => o.cls && o.an && o.an.time_ms > o.cls * 1.5 && o.an.time_ms > 20000);
  const tfT = (v) => (String(v) === 'true' ? tr('True', 'صح') : tr('False', 'خطأ'));
  const ans = (o) => { const v = o.an?.answer; if (!v) return tr('(no answer)', '(بدون إجابة)'); const opts = Array.isArray(o.x.options) ? o.x.options : []; if (o.x.type === 'mcq') return (Array.isArray(v.choice) ? v.choice : []).map((i) => asText(opts[i])).join(', '); if (o.x.type === 'tf') return tfT(v.value); return asText(v.text); };
  const key = (o) => { const ak = o.x.answer || {}; const opts = Array.isArray(o.x.options) ? o.x.options : []; return o.x.type === 'mcq' ? (Array.isArray(ak.correct) ? ak.correct : []).map((i) => asText(opts[i])).join(', ') : o.x.type === 'tf' ? tfT(ak.correct) : o.x.type === 'fill' ? (Array.isArray(ak.accepted) ? ak.accepted : []).map(asText).join(' / ') : asText(ak.model_answer); };
  const gradeBox = (o) => { const inp = h('input', { type: 'number', min: 0, max: o.r.points, step: 0.5, value: o.an.score ?? '', style: { width: '80px' } }); const fb = h('input', { type: 'text', value: o.an.feedback || '', placeholder: tr('Feedback', 'ملاحظة') });
    return h('div', { class: 'row', style: { marginTop: '8px' } }, inp, '/ ' + o.r.points, fb, h('button', { class: 'btn sm', onclick: async () => { await q(sb.rpc('teacher_grade', { p_answer: o.an.id, p_score: +inp.value, p_feedback: fb.value })); toast(tr('Saved', 'تم'), 'ok'); location.reload(); } }, tr('Grade', 'تصحيح'))); };
  const done = a.status !== 'in_progress';
  const stat = (v, l) => h('div', { class: 'card stat' }, v, h('small', {}, l));
  return h('div', {}, h('a', { href: `#/t/exams/${a.exams.id}` }, '← ' + a.exams.title),
    h('h1', { dir: 'auto' }, a.profiles.full_name), h('div', { class: 'grid g4' }, stat(done ? `${a.score}/${a.max_score}` : '-', tr('Score', 'الدرجة')), stat(done ? pct(a.score, a.max_score) + '%' : '-', tr('Percent', 'النسبة')), stat(fmtSec(answers.reduce((s, z) => s + z.time_ms, 0)), tr('Total time', 'الوقت الكلي')), stat(a.violations, tr('Times left the exam', 'مرات الخروج'))),
    h('div', { class: 'card' }, h('h3', {}, tr('Summary', 'الخلاصة')),
      weak.length ? h('p', {}, [ic('warn'), ' ' + tr('Weak topics: ', 'الجزئيات الضعيفة: ') + weak.map((z) => `${z.t} (${z.wrong}/${z.n})`).join('، ')]) : h('p', {}, [ic('check'), ' ' + tr('No weak topics detected.', 'مفيش جزئيات ضعيفة.')]),
      hardTypes.length ? h('p', {}, tr('Hardest question types for this student: ', 'أنواع الأسئلة الصعبة على الطالب: ') + hardTypes.map(([k, z]) => `${typeName(k)} (${z.wrong}/${z.n})`).join('، ')) : null,
      slow.length ? h('p', {}, [ic('clock'), ' ' + tr('Took much longer than the class on: ', 'أخد وقت أطول بكتير من الفصل في: ') + slow.map((o) => `"${o.x.text.slice(0, 40)}" (${fmtSec(o.an.time_ms)} ${tr('vs', 'مقابل')} ${fmtSec(o.cls)})`).join('، ')]) : null,
      viol.length ? h('p', {}, [ic('door'), ' ' + tr('Left exam events: ', 'خروج من الامتحان: ') + viol.map((v) => `${v.kind} ${new Date(v.at).toLocaleTimeString()}`).join(' · ')]) : null),
    rows.map((o, i) => h('div', { class: 'q', dir: qdir(o.x.text) }, h('div', { class: 'spread' }, h('div', { class: 'row' }, h('b', {}, i + 1 + '.'), h('span', { class: 'tag' }, typeName(o.x.type)), o.x.topic && h('span', { class: 'tag gr' }, o.x.topic)),
      h('div', { class: 'row' }, h('span', { class: 'small mut' }, [ic('clock'), ' ' + fmtSec(o.an?.time_ms) + (o.cls ? ` (${tr('class', 'الفصل')} ${fmtSec(o.cls)})` : '')]), o.an?.graded ? h('span', { class: 'tag ' + (o.an.is_correct ? 'g' : 'r') }, `${o.an.score}/${o.r.points}`) : h('span', { class: 'tag y' }, tr('Needs grading', 'محتاج تصحيح')))),
      h('p', { style: { fontWeight: 600 }, dir: 'auto' }, o.x.text), h('div', {}, tr('Student answer: ', 'إجابة الطالب: '), h('b', { dir: 'auto' }, ans(o))), h('div', { class: 'mut small' }, tr('Correct: ', 'الصحيح: '), h('span', { dir: 'auto' }, key(o))), o.x.type === 'essay' && o.an && done ? gradeBox(o) : null)));
}

// ---------------- Students ----------------
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const rpw = () => Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => ALPHA[b % ALPHA.length]).join('');
export async function students() {
  const list = await q(sb.from('profiles').select('id,full_name,username,created_at').eq('role', 'student').order('created_at', { ascending: false }));
  const creds = await q(sb.from('student_creds').select('student_id,password'));
  const pw = Object.fromEntries(creds.map((c) => [c.student_id, c.password]));
  const prefix = h('input', { type: 'text', placeholder: 'ahmed', value: (S.profile.full_name || 'stu').split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '') || 'stu' });
  const names = h('textarea', { placeholder: tr('One student name per line', 'اسم طالب في كل سطر'), style: { minHeight: '140px' } });
  const addBtn = h('button', { class: 'btn' }, tr('Create accounts', 'إنشاء الحسابات'));
  addBtn.addEventListener('click', async () => {
    const ns = names.value.split('\n').map((s) => s.trim()).filter(Boolean); const pre = prefix.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'stu';
    if (!ns.length) return toast(tr('Write at least one name', 'اكتب اسم واحد على الأقل'), 'bad');
    addBtn.disabled = true; let n = list.length;
    const mk = ns.map((nm) => ({ username: pre + String(++n).padStart(2, '0') + Math.floor(Math.random() * 90 + 10), password: rpw(), full_name: nm }));
    try { const r = await api('create_students', { students: mk }); const bad = r.results.filter((x) => !x.ok); log('students_added', { n: r.results.length - bad.length }); if (bad.length) toast(bad.map((b) => b.username + ': ' + errText(b.error)).join('\n'), 'bad'); else toast(tr('Created', 'تم الإنشاء'), 'ok'); location.reload(); }
    catch (e) { toast(errText(e), 'bad'); addBtn.disabled = false; }
  });
  const cards = () => { const root = document.getElementById('print-root'); root.replaceChildren(h('h1', {}, tr('Student login details', 'بيانات دخول الطلاب')), h('p', {}, location.origin + location.pathname), h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } }, list.map((s) => h('div', { class: 'pq', style: { border: '1px dashed #666', padding: '10px' } }, h('b', {}, s.full_name), h('div', {}, tr('Username: ', 'اليوزر: ') + s.username), h('div', {}, tr('Password: ', 'الباسورد: ') + (pw[s.id] || '')))))); setTimeout(() => window.print(), 200); };
  const heads = [['Name', 'الاسم'], ['Username', 'اليوزر'], ['Password', 'الباسورد'], ['', '']];
  return h('div', {}, h('div', { class: 'spread' }, h('h1', {}, tr('Students', 'الطلاب')), list.length ? h('button', { class: 'btn ghost', onclick: cards }, [ic('print'), ' ' + tr('Print login cards', 'اطبع كروت الدخول')]) : null),
    h('div', { class: 'card' }, h('h3', {}, tr('Add students', 'إضافة طلاب')), h('p', { class: 'mut small' }, tr('We create a username and password for each name. Students log in with them on the same login page.', 'بننشئ يوزر وباسورد لكل اسم. الطلاب بيدخلوا بيهم من نفس صفحة الدخول.')), h('div', { class: 'grid g2' }, field(tr('Username prefix (English letters)', 'بداية اليوزر (حروف إنجليزي)'), prefix), field(tr('Names', 'الأسماء'), names)), addBtn),
    h('div', { class: 'card tbl' }, !list.length ? h('div', { class: 'empty' }, tr('No students yet', 'لسه مفيش طلاب')) : h('table', {}, h('thead', {}, h('tr', {}, heads.map(([a, b]) => h('th', {}, tr(a, b))))),
      h('tbody', {}, list.map((s) => h('tr', {}, h('td', {}, s.full_name), h('td', {}, h('code', {}, s.username)), h('td', {}, h('code', {}, pw[s.id] || '-')),
        h('td', {}, h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: async () => { const p = rpw(); try { await api('reset_student_password', { student_id: s.id, password: p }); toast(tr('New password: ', 'الباسورد الجديد: ') + p, 'ok'); setTimeout(() => location.reload(), 2500); } catch (e) { toast(errText(e), 'bad'); } } }, tr('Reset password', 'إعادة تعيين')),
          h('button', { class: 'btn ghost sm', onclick: async () => { if (await confirmDlg(tr('Delete this student and results?', 'تحذف الطالب ونتائجه؟'))) { await api('delete_student', { student_id: s.id }); location.reload(); } } }, ic('trash'))))))))));
}

// ---------------- PDF tools ----------------
export async function pdfTools() {
  const { PDFDocument } = await import('https://esm.sh/pdf-lib@1.17.1');
  const [units, lessons] = await Promise.all([q(sb.from('units').select('*').order('position')), q(sb.from('lessons').select('*').order('position'))]);
  let src = null, total = 0, rows = [];
  const out = h('div', {}); const viewer = h('div', {});
  const file = h('input', { type: 'file', accept: 'application/pdf' });
  const destOpts = () => [h('option', { value: '' }, tr('Download only', 'تحميل فقط')), units.map((u) => [h('option', { value: 'u:' + u.id }, u.title), lessons.filter((l) => l.unit_id === u.id).map((l) => h('option', { value: 'l:' + l.id }, '   ↳ ' + l.title))])];
  const draw = () => {
    if (!src) { out.replaceChildren(); return; }
    out.replaceChildren(h('div', { class: 'card' }, h('p', {}, h('b', {}, `${total} ${tr('pages', 'صفحة')}`), h('span', { class: 'mut small' }, ' · ' + tr('Open the file below to find the page numbers', 'افتح الملف تحت عشان تعرف أرقام الصفحات'))),
      rows.map((r, i) => h('div', { class: 'row', style: { marginBottom: '8px' } }, h('input', { type: 'text', placeholder: tr('Part name', 'اسم الجزء'), value: r.name, style: { width: '200px' }, oninput: (e) => { r.name = e.target.value; } }),
        tr('from', 'من'), h('input', { type: 'number', min: 1, max: total, value: r.from, style: { width: '80px' }, oninput: (e) => { r.from = +e.target.value; } }), tr('to', 'إلى'), h('input', { type: 'number', min: 1, max: total, value: r.to, style: { width: '80px' }, oninput: (e) => { r.to = +e.target.value; } }),
        h('select', { style: { width: '220px' }, onchange: (e) => { r.dest = e.target.value; } }, destOpts()), rows.length > 1 && h('button', { class: 'btn ghost sm', onclick: () => { rows.splice(i, 1); draw(); } }, ic('x')))),
      h('div', { class: 'row' }, h('button', { class: 'btn sec', onclick: () => { const last = rows[rows.length - 1]; const n = Math.min(total, (last?.to || 0) + 1); rows.push({ name: '', from: n, to: n, dest: '' }); draw(); } }, '+ ' + tr('Add part', 'ضيف جزء')), h('button', { class: 'btn', onclick: run }, [ic('cut'), ' ' + tr('Split', 'قسّم')]))));
    out.querySelectorAll('select').forEach((s, i) => { s.value = rows[i].dest; });
  };
  async function run() {
    for (const r of rows) { if (!r.name.trim()) return toast(tr('Name every part', 'اكتب اسم لكل جزء'), 'bad'); if (!(r.from >= 1 && r.to >= r.from && r.to <= total)) return toast(tr('Bad page range in ' + r.name, 'نطاق صفحات غلط في ' + r.name), 'bad'); }
    for (const r of rows) {
      const d = await PDFDocument.create(); const idx = []; for (let i = r.from - 1; i < r.to; i++) idx.push(i);
      (await d.copyPages(src, idx)).forEach((p) => d.addPage(p)); const blob = new Blob([await d.save()], { type: 'application/pdf' }); const fname = r.name.trim() + '.pdf';
      if (r.dest) {
        const path = `${S.user.id}/${uid()}.pdf`; const { error } = await sb.storage.from('documents').upload(path, blob, { contentType: 'application/pdf' }); if (error) return toast(error.message, 'bad');
        await q(sb.from('documents').insert({ unit_id: r.dest.startsWith('u:') ? r.dest.slice(2) : null, lesson_id: r.dest.startsWith('l:') ? r.dest.slice(2) : null, name: fname, storage_path: path, size_bytes: blob.size, pages: idx.length }));
        log('doc_uploaded', { name: fname });
      } else h('a', { href: URL.createObjectURL(blob), download: fname }).click();
    }
    toast(tr('Done', 'تم'), 'ok');
  }
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return; try { src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true }); } catch { return toast(tr('Cannot read this PDF', 'مش قادر أقرأ الملف ده'), 'bad'); }
    total = src.getPageCount(); rows = [{ name: f.name.replace(/\.pdf$/i, '') + ' 1', from: 1, to: Math.min(total, 10), dest: '' }];
    viewer.replaceChildren(h('iframe', { src: URL.createObjectURL(f), style: { width: '100%', height: '560px', border: '1px solid var(--line)', borderRadius: '12px' } })); draw();
  });
  return h('div', {}, h('h1', {}, tr('PDF tools', 'أدوات PDF')), h('p', { class: 'mut' }, tr('Cut one big PDF (like a whole book) into lesson files. Everything runs in your browser. Parts can go straight into a unit or lesson.', 'قسّم ملف PDF كبير (زي كتاب كامل) لملفات دروس. كل حاجة بتحصل في متصفحك. والأجزاء ممكن تروح مباشرة لوحدة أو درس.')),
    h('div', { class: 'card' }, field(tr('Choose a PDF', 'اختار ملف PDF'), file)), out, viewer);
}
