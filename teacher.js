import { sb, S, h, tr, mount, toast, modal, confirmDlg, spinner, field, fmtDate, q, api, log, uid, errText, asText, ic } from './core.js?v=11';
import * as T2 from './teacher2.js?v=11';

export const TYPES = { mcq: ['Multiple choice', 'اختيار من متعدد'], fill: ['Fill in the blank', 'أكمل'], tf: ['True / False', 'صح وخطأ'], essay: ['Essay', 'مقالي'] };
export const typeName = (t) => tr(...TYPES[t]);
const NAV = () => [['/t', tr('Home', 'الرئيسية')], ['/t/library', tr('Library', 'المحتوى')], ['/t/bank', tr('Question bank', 'بنك الأسئلة')], ['/t/exams', tr('Exams', 'الامتحانات')], ['/t/students', tr('Students', 'الطلاب')], ['/t/pdf', tr('PDF tools', 'أدوات PDF')]];

export async function view(hash, shell) {
  const page = (c) => { if (location.hash.replace(/^#/, '') !== hash) return; mount(shell(c, NAV())); };
  const [, , sec, id, sub] = hash.split('/');
  if (!sec) return page(await dashboard());
  if (sec === 'library') return page(await library());
  if (sec === 'bank') return page(await bank());
  if (sec === 'exams') {
    if (id === 'new') return page(await T2.examEditor(null));
    if (id && sub === 'edit') return page(await T2.examEditor(id));
    if (id && sub === 'attempt') return page(await T2.attemptReport(hash.split('/')[5]));
    if (id) return page(await T2.examResults(id));
    return page(await T2.examList());
  }
  if (sec === 'students') return page(await T2.students());
  if (sec === 'pdf') return page(await T2.pdfTools());
  location.hash = '/t';
}

async function dashboard() {
  const cnt = async (t, f) => { let r = sb.from(t).select('id', { count: 'exact', head: true }); if (f) r = f(r); const { count } = await r; return count || 0; };
  const [u, l, qn, ex, st] = await Promise.all([cnt('units'), cnt('lessons'), cnt('questions'), cnt('exams'), cnt('profiles', (r) => r.eq('role', 'student'))]);
  const { data: acts } = await sb.from('activity_log').select('*').order('at', { ascending: false }).limit(15);
  const stat = (n, l, href, icn, grad) => h('a', { class: 'card stat', href }, h('span', { class: 'ic2', style: { background: grad } }, ic(icn)), h('div', {}, n, h('small', {}, l)));
  return h('div', { class: 'page-in' },
    h('h1', {}, tr('Welcome, ', 'أهلاً، ') + (S.profile.full_name || '')),
    h('div', { class: 'grid g4 stagger' }, stat(u, tr('Units', 'وحدات'), '#/t/library', 'folder', 'linear-gradient(135deg,#2563eb,#3b82f6)'), stat(l, tr('Lessons', 'دروس'), '#/t/library', 'file', 'linear-gradient(135deg,#0ea5e9,#2563eb)'), stat(qn, tr('Questions', 'أسئلة'), '#/t/bank', 'bulb', 'linear-gradient(135deg,#f59e0b,#f97316)'), stat(ex, tr('Exams', 'امتحانات'), '#/t/exams', 'note', 'linear-gradient(135deg,#10b981,#0ea5e9)'), stat(st, tr('Students', 'طلاب'), '#/t/students', 'spark', 'linear-gradient(135deg,#8b5cf6,#ec4899)')),
    h('div', { class: 'card' }, h('h3', {}, tr('Get started', 'ابدأ من هنا')),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/t/library' }, '1. ' + tr('Add a unit and upload a PDF', 'ضيف وحدة وارفع PDF')),
        h('a', { class: 'btn sec', href: '#/t/students' }, '2. ' + tr('Add students', 'ضيف طلاب')), h('a', { class: 'btn sec', href: '#/t/exams/new' }, '3. ' + tr('Create an exam', 'اعمل امتحان')))),
    h('div', { class: 'card' }, h('h3', {}, tr('History', 'السجل')),
      !(acts || []).length ? h('div', { class: 'empty' }, tr('No activity yet', 'لسه مفيش نشاط')) :
        h('table', {}, (acts || []).map((a) => h('tr', {}, h('td', {}, actionText(a)), h('td', { class: 'mut small' }, fmtDate(a.at)))))));
}
export function actionText(a) {
  const d = a.detail || {};
  const m = {
    unit_created: [`Created unit "${d.title}"`, `أنشأ وحدة "${d.title}"`], lesson_created: [`Created lesson "${d.title}"`, `أنشأ درس "${d.title}"`],
    doc_uploaded: [`Uploaded "${d.name}"`, `رفع ملف "${d.name}"`], ai_generated: [`Generated ${d.n} questions`, `ولّد ${d.n} سؤال`],
    exam_created: [`Created exam "${d.title}"`, `أنشأ امتحان "${d.title}"`], exam_published: [`Published exam "${d.title}"`, `نشر امتحان "${d.title}"`],
    students_added: [`Added ${d.n} students`, `ضاف ${d.n} طالب`],
  }[a.action];
  return m ? tr(...m) : a.action;
}

// ---------------- Library ----------------
async function library() {
  const [units, lessons, docs] = await Promise.all([q(sb.from('units').select('*').order('position').order('created_at')), q(sb.from('lessons').select('*').order('position').order('created_at')), q(sb.from('documents').select('*').order('created_at'))]);
  const root = h('div', {});
  const reload = async () => { const n = await library(); root.replaceWith(n); };
  const askName = (title, cur) => new Promise((res) => {
    const inp = h('input', { type: 'text', value: cur || '' });
    const d = modal(title, h('div', {}, inp, h('div', { class: 'row', style: { marginTop: '12px' } }, h('button', { class: 'btn', onclick: () => { if (inp.value.trim()) { res(inp.value.trim()); d.close(); } } }, tr('Save', 'حفظ')))), { onClose: () => res(null) });
    setTimeout(() => inp.focus(), 50); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { if (inp.value.trim()) { res(inp.value.trim()); d.close(); } } });
  });
  const move = async (list, item, dir) => {
    const i = list.findIndex((x) => x.id === item.id), j = i + dir; if (j < 0 || j >= list.length) return;
    const a = list[i], b = list[j]; const tbl = a.unit_id !== undefined ? 'lessons' : 'units';
    const pa = list.indexOf(a), pb = list.indexOf(b);
    await q(sb.from(tbl).update({ position: pb }).eq('id', a.id)); await q(sb.from(tbl).update({ position: pa }).eq('id', b.id)); reload();
  };
  const upload = (scope) => {
    const inp = h('input', { type: 'file', accept: 'application/pdf', style: { display: 'none' } });
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      if (f.size > 25 * 1024 * 1024) return toast(tr('File over 25MB. Use PDF tools to split it.', 'الملف أكبر من 25 ميجا. قسّمه بأداة PDF.'), 'bad');
      toast(tr('Uploading...', 'جاري الرفع...'));
      try {
        let pages = null; try { const { PDFDocument } = await import('https://esm.sh/pdf-lib@1.17.1'); pages = (await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true })).getPageCount(); } catch {}
        const path = `${S.user.id}/${uid()}.pdf`;
        const { error } = await sb.storage.from('documents').upload(path, f, { contentType: 'application/pdf' });
        if (error) throw error;
        await q(sb.from('documents').insert({ unit_id: scope.unit_id || null, lesson_id: scope.lesson_id || null, name: f.name, storage_path: path, size_bytes: f.size, pages }));
        log('doc_uploaded', { name: f.name }); toast(tr('Uploaded', 'تم الرفع'), 'ok'); reload();
      } catch (e) { toast(e.message, 'bad'); }
    });
    return h('span', {}, inp, h('button', { class: 'btn sec sm', onclick: () => inp.click() }, [ic('upload'), ' ' + tr('Upload PDF', 'ارفع PDF')]));
  };
  const docChip = (d) => h('span', { class: 'doc' }, [ic('file'), ' ' + d.name + (d.pages ? ` (${d.pages})` : '')],
    h('button', { class: 'btn sm', style: { padding: '1px 8px' }, onclick: () => generateModal(d, units, lessons) }, [ic('spark'), ' ' + tr('Generate questions', 'ولّد أسئلة')]),
    h('button', { class: 'btn ghost sm', style: { padding: '1px 8px' }, onclick: async () => { const { data } = await sb.storage.from('documents').createSignedUrl(d.storage_path, 300); window.open(data.signedUrl, '_blank'); } }, tr('Open', 'فتح')),
    h('button', { class: 'btn ghost sm', style: { padding: '1px 8px' }, onclick: async () => { if (await confirmDlg(tr('Delete this file?', 'تحذف الملف؟'))) { await sb.storage.from('documents').remove([d.storage_path]); await q(sb.from('documents').delete().eq('id', d.id)); reload(); } } }, ic('x')));
  root.append(h('div', { class: 'spread' }, h('h1', {}, tr('Library', 'المحتوى')), h('button', { class: 'btn', onclick: async () => { const n = await askName(tr('New unit', 'وحدة جديدة')); if (n) { await q(sb.from('units').insert({ title: n, position: units.length })); log('unit_created', { title: n }); reload(); } } }, '+ ' + tr('Add unit', 'إضافة وحدة'))));
  if (!units.length) root.append(h('div', { class: 'card empty' }, tr('Start by adding your first unit (Unit 1, Unit 2...). Lessons go inside each unit.', 'ابدأ بإضافة أول وحدة (الوحدة الأولى، الثانية...). والدروس بتتضاف جواها.')));
  units.forEach((u, ui) => {
    const ls = lessons.filter((l) => l.unit_id === u.id);
    root.append(h('div', { class: 'unit' },
      h('div', { class: 'uh' }, h('b', { style: { fontSize: '18px' } }, `${ui + 1}. ${u.title}`), h('span', { class: 'tag' }, `${ls.length} ${tr('lessons', 'دروس')}`), h('span', { class: 'grow' }),
        upload({ unit_id: u.id }),
        h('button', { class: 'btn sm', onclick: async () => { const n = await askName(tr('New lesson', 'درس جديد')); if (n) { await q(sb.from('lessons').insert({ unit_id: u.id, title: n, position: ls.length })); log('lesson_created', { title: n }); reload(); } } }, '+ ' + tr('Lesson', 'درس')),
        h('button', { class: 'btn ghost sm', onclick: async () => { const uq = await q(sb.from('questions').select('*').eq('unit_id', u.id).order('created_at')); if (!uq.length) return toast(tr('No questions in this unit yet', 'مفيش أسئلة في الوحدة دي لسه'), 'bad'); T2.printBank(uq, `${ui + 1}. ${u.title}`); } }, [ic('print'), ' ' + tr('Print bank', 'اطبع البنك')]),
        h('button', { class: 'btn ghost sm', onclick: () => move(units, u, -1) }, '↑'), h('button', { class: 'btn ghost sm', onclick: () => move(units, u, 1) }, '↓'),
        h('button', { class: 'btn ghost sm', onclick: async () => { const n = await askName(tr('Rename unit', 'تعديل اسم الوحدة'), u.title); if (n) { await q(sb.from('units').update({ title: n }).eq('id', u.id)); reload(); } } }, ic('pen')),
        h('button', { class: 'btn ghost sm', onclick: async () => { if (await confirmDlg(tr('Delete this unit with its lessons and files? Questions stay in the bank.', 'تحذف الوحدة بدروسها وملفاتها؟ الأسئلة هتفضل في البنك.'))) { const ds = docs.filter((d) => d.unit_id === u.id || ls.some((l) => l.id === d.lesson_id)); if (ds.length) await sb.storage.from('documents').remove(ds.map((d) => d.storage_path)); await q(sb.from('units').delete().eq('id', u.id)); reload(); } } }, ic('trash'))),
      h('div', { class: 'lessons' },
        docs.filter((d) => d.unit_id === u.id).length ? h('div', { class: 'row', style: { padding: '8px 0' } }, h('span', { class: 'mut small' }, tr('Unit files:', 'ملفات الوحدة:')), docs.filter((d) => d.unit_id === u.id).map(docChip)) : null,
        !ls.length ? h('div', { class: 'mut small', style: { padding: '8px 0' } }, tr('No lessons yet', 'مفيش دروس لسه')) : null,
        ls.map((l, li) => h('div', { class: 'lesson' }, h('b', {}, `${ui + 1}.${li + 1} ${l.title}`), docs.filter((d) => d.lesson_id === l.id).map(docChip), h('span', { class: 'grow' }), upload({ lesson_id: l.id }),
          h('button', { class: 'btn ghost sm', onclick: async () => { const lq = await q(sb.from('questions').select('*').eq('lesson_id', l.id).order('created_at')); if (!lq.length) return toast(tr('No questions in this lesson yet', 'مفيش أسئلة في الدرس ده لسه'), 'bad'); T2.printBank(lq, `${ui + 1}.${li + 1} ${l.title}`); } }, ic('print')),
          h('button', { class: 'btn ghost sm', onclick: () => move(ls, l, -1) }, '↑'), h('button', { class: 'btn ghost sm', onclick: () => move(ls, l, 1) }, '↓'),
          h('button', { class: 'btn ghost sm', onclick: async () => { const n = await askName(tr('Rename lesson', 'تعديل اسم الدرس'), l.title); if (n) { await q(sb.from('lessons').update({ title: n }).eq('id', l.id)); reload(); } } }, ic('pen')),
          h('button', { class: 'btn ghost sm', onclick: async () => { if (await confirmDlg(tr('Delete this lesson and its files?', 'تحذف الدرس وملفاته؟'))) { const ds = docs.filter((d) => d.lesson_id === l.id); if (ds.length) await sb.storage.from('documents').remove(ds.map((d) => d.storage_path)); await q(sb.from('lessons').delete().eq('id', l.id)); reload(); } } }, ic('trash')))))));
  });
  return root;
}

// ---------------- AI generation ----------------
function generateModal(doc, units, lessons) {
  const cnt = { mcq: 5, fill: 3, tf: 3, essay: 1 }; const on = { mcq: true, fill: true, tf: true, essay: false };
  const num = {}; const chk = {};
  const rows = Object.keys(TYPES).map((k) => {
    chk[k] = h('input', { type: 'checkbox', checked: on[k] }); num[k] = h('input', { type: 'number', min: 1, max: 20, value: cnt[k], style: { width: '80px' } });
    return h('div', { class: 'row', style: { marginBottom: '6px' } }, h('label', { class: 'row', style: { width: '210px' } }, chk[k], typeName(k)), num[k]);
  });
  const diff = h('select', {}, [['mixed', 'Mixed', 'متنوع'], ['easy', 'Easy', 'سهل'], ['medium', 'Medium', 'متوسط'], ['hard', 'Hard', 'صعب']].map(([v, a, b]) => h('option', { value: v }, tr(a, b))));
  const lang = h('select', {}, [['auto', 'Same as the file', 'نفس لغة الملف'], ['ar', 'Arabic', 'عربي'], ['en', 'English', 'إنجليزي']].map(([v, a, b]) => h('option', { value: v }, tr(a, b))));
  const pf = h('input', { type: 'number', min: 1, placeholder: tr('from page', 'من صفحة') }), pt = h('input', { type: 'number', min: 1, placeholder: tr('to page', 'إلى صفحة') });
  const out = h('div', {});
  const go = h('button', { class: 'btn' }, [ic('spark'), ' ' + tr('Generate', 'ولّد الأسئلة')]);
  const body = h('div', {}, h('p', { class: 'mut' }, doc.name + (doc.pages ? ` · ${doc.pages} ${tr('pages', 'صفحة')}` : '')), rows,
    h('div', { class: 'grid g3' }, field(tr('Difficulty', 'الصعوبة'), diff), field(tr('Language', 'اللغة'), lang), h('div', {}, field(tr('Page range (optional)', 'نطاق الصفحات (اختياري)'), h('div', { class: 'row' }, pf, pt)))),
    h('p', { class: 'small mut' }, tr('Tip: for long books, generate a few pages at a time for better questions.', 'نصيحة: للكتب الطويلة ولّد كام صفحة كل مرة عشان الأسئلة تبقى أدق.')), go, out);
  const d = modal(tr('Generate questions with AI', 'توليد أسئلة بالذكاء الاصطناعي'), body, { wide: true, sticky: true });
  go.addEventListener('click', async () => {
    const counts = {}; for (const k in TYPES) if (chk[k].checked) counts[k] = +num[k].value || 0;
    if (!Object.values(counts).some((x) => x > 0)) return toast(tr('Pick at least one type', 'اختار نوع واحد على الأقل'), 'bad');
    go.disabled = true; out.replaceChildren(h('div', { class: 'center', style: { padding: '20px' } }, h('span', { class: 'spin' }), h('p', { class: 'mut' }, tr('Reading the file and writing questions... this can take up to a minute', 'بيقرأ الملف ويكتب الأسئلة... ممكن ياخد لحد دقيقة'))));
    try {
      const r = await api('generate_questions', { document_id: doc.id, counts, difficulty: diff.value, language: lang.value, page_from: pf.value, page_to: pt.value });
      showPreview(r.questions);
    } catch (e) { out.replaceChildren(h('p', { style: { color: 'var(--bad)' } }, errText(e))); }
    go.disabled = false;
  });
  function showPreview(list) {
    const sel = list.map(() => true);
    const save = h('button', { class: 'btn ok' }, tr('Save selected to question bank', 'احفظ المختار في بنك الأسئلة'));
    save.addEventListener('click', async () => {
      const rowsToSave = list.filter((_, i) => sel[i]).map((x) => ({ type: x.type, text: x.text, options: x.options, answer: x.answer, explanation: x.explanation, topic: x.topic, difficulty: x.difficulty, status: 'approved', unit_id: doc.unit_id || lessons.find((l) => l.id === doc.lesson_id)?.unit_id || null, lesson_id: doc.lesson_id || null, document_id: doc.id }));
      if (!rowsToSave.length) return;
      await q(sb.from('questions').insert(rowsToSave)); log('ai_generated', { n: rowsToSave.length }); toast(tr('Saved ' + rowsToSave.length + ' questions', 'تم حفظ ' + rowsToSave.length + ' سؤال'), 'ok'); d.close();
    });
    out.replaceChildren(h('h3', {}, tr(`${list.length} questions. Review before saving`, `${list.length} سؤال. راجعهم قبل الحفظ`)), list.map((x, i) => {
      const card = h('div', { class: 'q sel' }, h('div', { class: 'spread' }, h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { sel[i] = e.target.checked; card.classList.toggle('sel', sel[i]); } }), h('span', { class: 'tag' }, typeName(x.type)), x.topic && h('span', { class: 'tag gr' }, x.topic)),
        h('button', { class: 'btn ghost sm', onclick: () => questionEditor(x, (nx) => { Object.assign(x, nx); showPreview(list); }, true) }, [ic('pen'), ' ' + tr('Edit', 'تعديل')])), renderQ(x));
      return card;
    }), h('div', { class: 'row' }, save));
  }
}

export function renderQ(x) {
  const k = x.answer || {};
  const cor = Array.isArray(k.correct) ? k.correct : [];
  return h('div', {}, h('p', { dir: 'auto', style: { fontWeight: 600, margin: '8px 0' } }, asText(x.text)),
    x.type === 'mcq' && (Array.isArray(x.options) ? x.options : []).map((o, i) => h('div', { class: 'opt' + (cor.includes(i) ? ' good' : '') }, String.fromCharCode(65 + i) + '. ' + asText(o))),
    x.type === 'tf' && h('div', { class: 'mut' }, tr('Answer: ', 'الإجابة: ') + (String(k.correct) === 'true' ? tr('True', 'صح') : tr('False', 'خطأ'))),
    x.type === 'fill' && h('div', { class: 'mut' }, tr('Accepted: ', 'المقبول: ') + (Array.isArray(k.accepted) ? k.accepted : []).map(asText).join(' / ')),
    x.type === 'essay' && h('div', { class: 'mut small' }, tr('Model answer: ', 'إجابة نموذجية: ') + (asText(k.model_answer) || '-')),
    x.explanation && h('div', { class: 'small mut' }, [ic('bulb'), ' ' + asText(x.explanation)]));
}

// question editor (add / edit). onSave(newFields)
export function questionEditor(x, onSave, localOnly, units = [], lessons = []) {
  const cur = JSON.parse(JSON.stringify(x || { type: 'mcq', text: '', options: ['', '', '', ''], answer: { correct: [0] }, difficulty: 'medium' }));
  const typeSel = h('select', {}, Object.keys(TYPES).map((k) => h('option', { value: k, selected: k === cur.type }, typeName(k))));
  const text = h('textarea', { value: asText(cur.text) });
  const topic = h('input', { type: 'text', value: cur.topic || '' });
  const expl = h('input', { type: 'text', value: cur.explanation || '' });
  const diff = h('select', {}, ['easy', 'medium', 'hard'].map((v) => h('option', { value: v, selected: v === cur.difficulty }, v)));
  const box = h('div', {});
  let opts = (Array.isArray(cur.options) && cur.options.length ? cur.options : ['', '', '', '']).map(asText).slice(), correct = new Set(Array.isArray(cur.answer?.correct) ? cur.answer.correct : []);
  let tfv = String(cur.answer?.correct) === 'true' ? 'true' : 'false';
  const fillIn = h('input', { type: 'text', value: (cur.answer?.accepted || []).join(' | '), placeholder: tr('Accepted answers, separated by |', 'الإجابات المقبولة، افصل بينهم بـ |') });
  const model = h('textarea', { value: cur.answer?.model_answer || '' });
  const unitSel = h('select', {}, h('option', { value: '' }, '-'), units.map((u) => h('option', { value: u.id, selected: u.id === cur.unit_id }, u.title)));
  const lessonSel = h('select', {});
  const fillLessons = () => { lessonSel.replaceChildren(h('option', { value: '' }, '-'), lessons.filter((l) => l.unit_id === unitSel.value).map((l) => h('option', { value: l.id, selected: l.id === cur.lesson_id }, l.title))); };
  unitSel.addEventListener('change', () => { cur.lesson_id = null; fillLessons(); }); fillLessons();
  function drawBox() {
    const t = typeSel.value; box.replaceChildren();
    if (t === 'mcq') {
      box.append(h('p', { class: 'small mut' }, tr('Tick the correct option(s)', 'علّم على الإجابة الصحيحة')));
      opts.forEach((o, i) => box.append(h('div', { class: 'row', style: { marginBottom: '6px' } }, h('input', { type: 'checkbox', checked: correct.has(i), onchange: (e) => { e.target.checked ? correct.add(i) : correct.delete(i); } }), h('input', { type: 'text', value: o, class: 'grow', oninput: (e) => { opts[i] = e.target.value; } }), opts.length > 2 && h('button', { class: 'btn ghost sm', onclick: () => { opts.splice(i, 1); correct = new Set([...correct].filter((c) => c !== i).map((c) => (c > i ? c - 1 : c))); drawBox(); } }, ic('x')))));
      if (opts.length < 6) box.append(h('button', { class: 'btn sec sm', onclick: () => { opts.push(''); drawBox(); } }, '+ ' + tr('Option', 'اختيار')));
    } else if (t === 'tf') box.append(h('div', { class: 'row' }, ['true', 'false'].map((v) => h('label', { class: 'row' }, h('input', { type: 'radio', name: 'tfv', checked: tfv === v, onchange: () => { tfv = v; } }), v === 'true' ? tr('True', 'صح') : tr('False', 'خطأ')))));
    else if (t === 'fill') box.append(h('p', { class: 'small mut' }, tr('Write the blank as _____ in the question', 'اكتب الفراغ _____ في السؤال')), fillIn);
    else box.append(field(tr('Model answer (for your grading)', 'الإجابة النموذجية (لتصحيحك)'), model));
  }
  typeSel.addEventListener('change', drawBox); drawBox();
  const save = h('button', { class: 'btn' }, tr('Save', 'حفظ'));
  save.addEventListener('click', async () => {
    const t = typeSel.value; const out = { type: t, text: text.value.trim(), topic: topic.value.trim() || null, explanation: expl.value.trim() || null, difficulty: diff.value, options: null, answer: {} };
    if (!out.text) return toast(tr('Write the question', 'اكتب السؤال'), 'bad');
    if (t === 'mcq') { const o = opts.map((s) => s.trim()); if (o.some((s) => !s)) return toast(tr('Fill all options', 'املا كل الاختيارات'), 'bad'); if (!correct.size) return toast(tr('Pick the correct option', 'حدد الإجابة الصحيحة'), 'bad'); out.options = o; out.answer = { correct: [...correct].sort() }; }
    else if (t === 'tf') out.answer = { correct: tfv };
    else if (t === 'fill') { const a = fillIn.value.split('|').map((s) => s.trim()).filter(Boolean); if (!a.length) return toast(tr('Add accepted answers', 'ضيف الإجابات المقبولة'), 'bad'); out.answer = { accepted: a }; }
    else out.answer = { model_answer: model.value.trim() };
    if (!localOnly) { out.unit_id = unitSel.value || null; out.lesson_id = lessonSel.value || null; }
    d.close(); onSave(out);
  });
  const d = modal(x ? tr('Edit question', 'تعديل السؤال') : tr('New question', 'سؤال جديد'), h('div', {}, field(tr('Type', 'النوع'), typeSel), field(tr('Question', 'السؤال'), text), box,
    h('div', { class: 'grid g2', style: { marginTop: '12px' } }, field(tr('Topic', 'الجزئية / الموضوع'), topic), field(tr('Difficulty', 'الصعوبة'), diff)), field(tr('Explanation (optional)', 'شرح (اختياري)'), expl),
    !localOnly && h('div', { class: 'grid g2' }, field(tr('Unit', 'الوحدة'), unitSel), field(tr('Lesson', 'الدرس'), lessonSel)), save), { wide: true, sticky: true });
}

// ---------------- Bank ----------------
async function bank() {
  const [units, lessons, qs] = await Promise.all([q(sb.from('units').select('*').order('position')), q(sb.from('lessons').select('*').order('position')), q(sb.from('questions').select('*').order('created_at', { ascending: false }))]);
  const F = { unit: '', lesson: '', type: '', text: '' };
  const list = h('div', {});
  const unitSel = h('select', { onchange: (e) => { F.unit = e.target.value; F.lesson = ''; fillL(); draw(); } }, h('option', { value: '' }, tr('All units', 'كل الوحدات')), units.map((u) => h('option', { value: u.id }, u.title)));
  const lessonSel = h('select', { onchange: (e) => { F.lesson = e.target.value; draw(); } });
  const fillL = () => lessonSel.replaceChildren(h('option', { value: '' }, tr('All lessons', 'كل الدروس')), lessons.filter((l) => !F.unit || l.unit_id === F.unit).map((l) => h('option', { value: l.id }, l.title)));
  fillL();
  const typeSel = h('select', { onchange: (e) => { F.type = e.target.value; draw(); } }, h('option', { value: '' }, tr('All types', 'كل الأنواع')), Object.keys(TYPES).map((k) => h('option', { value: k }, typeName(k))));
  const search = h('input', { type: 'text', placeholder: tr('Search...', 'بحث...'), oninput: (e) => { F.text = e.target.value; draw(); } });
  const filtered = () => qs.filter((x) => (!F.unit || x.unit_id === F.unit) && (!F.lesson || x.lesson_id === F.lesson) && (!F.type || x.type === F.type) && (!F.text || x.text.includes(F.text) || (x.topic || '').includes(F.text)));
  const draw = () => {
    const f = filtered();
    list.replaceChildren(h('p', { class: 'mut' }, `${f.length} ${tr('questions', 'سؤال')}`), !f.length ? h('div', { class: 'card empty' }, tr('No questions. Generate from a PDF in Library or add one manually.', 'مفيش أسئلة. ولّد من PDF في المحتوى أو ضيف سؤال يدوي.')) : f.map((x) => h('div', { class: 'q' },
      h('div', { class: 'spread' }, h('div', { class: 'row' }, h('span', { class: 'tag' }, typeName(x.type)), x.topic && h('span', { class: 'tag gr' }, x.topic), h('span', { class: 'tag y' }, x.difficulty), x.lesson_id && h('span', { class: 'small mut' }, lessons.find((l) => l.id === x.lesson_id)?.title)),
        h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: () => questionEditor(x, async (nx) => { await q(sb.from('questions').update(nx).eq('id', x.id)); Object.assign(x, nx); draw(); }, false, units, lessons) }, ic('pen')),
          h('button', { class: 'btn ghost sm', onclick: async () => { if (!(await confirmDlg(tr('Delete this question?', 'تحذف السؤال؟')))) return; const { error } = await sb.from('questions').delete().eq('id', x.id); if (error) return toast(tr('This question is used in an exam and cannot be deleted.', 'السؤال ده مستخدم في امتحان ومينفعش يتمسح.'), 'bad'); qs.splice(qs.indexOf(x), 1); draw(); } }, ic('trash')))), renderQ(x))));
  };
  draw();
  const bankTitle = () => {
    const u = units.find((x) => x.id === F.unit); const l = lessons.find((x) => x.id === F.lesson);
    return tr('Question bank', 'بنك الأسئلة') + (u ? ' \u2014 ' + u.title : '') + (l ? ' - ' + l.title : '') + (F.type ? ' (' + typeName(F.type) + ')' : '');
  };
  const printNow = () => { const f = filtered(); if (!f.length) return toast(tr('No questions to print', 'مفيش أسئلة تتطبع'), 'bad'); T2.printBank(f, bankTitle()); };
  return h('div', {}, h('div', { class: 'spread' }, h('h1', {}, tr('Question bank', 'بنك الأسئلة')), h('div', { class: 'row' },
    h('button', { class: 'btn ghost', onclick: printNow }, [ic('print'), ' ' + tr('Print these questions', 'اطبع الأسئلة دي')]),
    h('button', { class: 'btn', onclick: () => questionEditor(null, async (nx) => { await q(sb.from('questions').insert({ ...nx, status: 'approved' })); location.reload(); }, false, units, lessons) }, '+ ' + tr('Add question', 'سؤال جديد')))),
    h('div', { class: 'card row' }, unitSel, lessonSel, typeSel, search), list);
}
