import { sb, S, h, tr, mount, toast, confirmDlg, fmtDate, q, errText, asText, ic } from './core.js?v=14';

const NAV = () => [['/s', tr('My exams', 'امتحاناتي')]];

export async function view(hash, shell) {
  const parts = hash.split('/');
  if (parts[2] === 'exam' && parts[3]) return runExam(parts[3]);
  const exams = await q(sb.from('exams').select('id,title,description,duration_minutes,start_at,end_at,status').eq('status', 'published').order('created_at', { ascending: false }));
  const atts = await q(sb.from('attempts').select('id,exam_id,status,score,max_score'));
  const by = Object.fromEntries(atts.map((a) => [a.exam_id, a]));
  const now = Date.now();
  const card = (e) => {
    const a = by[e.id]; const early = e.start_at && now < new Date(e.start_at).getTime(); const ended = e.end_at && now > new Date(e.end_at).getTime() && !a;
    let act;
    if (a && a.status !== 'in_progress') act = h('a', { class: 'btn sec', href: `#/s/exam/${e.id}` }, tr('View result', 'شوف النتيجة'));
    else if (early) act = h('span', { class: 'tag y' }, tr('Opens ', 'يفتح ') + fmtDate(e.start_at));
    else if (ended) act = h('span', { class: 'tag r' }, tr('Ended', 'انتهى'));
    else act = h('a', { class: 'btn', href: `#/s/exam/${e.id}` }, a ? tr('Continue', 'كمّل') : tr('Start', 'ابدأ'));
    return h('div', { class: 'card spread' }, h('div', {}, h('h3', { dir: qdir(e.title), style: { margin: 0 } }, e.title), h('div', { class: 'mut small' }, `${e.duration_minutes} ${tr('min', 'دقيقة')}${e.end_at ? ' · ' + tr('closes ', 'يقفل ') + fmtDate(e.end_at) : ''}`)), act);
  };
  mount(shell(h('div', {}, h('h1', {}, tr('My exams', 'امتحاناتي')), exams.length ? exams.map(card) : h('div', { class: 'card empty' }, tr('No exams for you right now.', 'مفيش امتحانات ليك دلوقتي.'))), NAV()));
}

const qdir = (t) => /[\u0600-\u06FF]/.test(String(t || '')) ? 'rtl' : 'ltr';

function resultView(r, back) {
  const tfT = (v) => (String(v) === 'true' ? tr('True', 'صح') : tr('False', 'خطأ'));
  const showA = (x) => { const v = x.answer; if (!v) return tr('(no answer)', '(بدون إجابة)'); const opts = Array.isArray(x.options) ? x.options : []; if (x.type === 'mcq') return (Array.isArray(v.choice) ? v.choice : []).map((i) => asText(opts[i])).join(', '); if (x.type === 'tf') return tfT(v.value); return asText(v.text); };
  const showK = (x) => { const kk = x.key || {}; const opts = Array.isArray(x.options) ? x.options : []; return x.type === 'mcq' ? (Array.isArray(kk.correct) ? kk.correct : []).map((i) => asText(opts[i])).join(', ') : x.type === 'tf' ? tfT(kk.correct) : x.type === 'fill' ? (Array.isArray(kk.accepted) ? kk.accepted : []).map(asText).join(' / ') : asText(kk.model_answer); };
  return h('div', {}, h('div', { class: 'card center' }, h('h1', { dir: 'auto' }, r.title),
    r.status === 'auto_submitted' && h('p', { class: 'tag r' }, tr('The exam was submitted automatically (time ended or you left the exam too many times).', 'الامتحان اتسلّم تلقائي (الوقت خلص أو خرجت من الامتحان مرات كتير).')),
    r.show_result ? h('div', { class: 'stat', dir: 'ltr', style: { fontSize: '56px' } }, `${r.score} / ${r.max}`) : h('p', {}, tr('Your answers were submitted. Your teacher will share the result.', 'إجاباتك اتسلّمت. المدرس هيعرّفك النتيجة.')),
    r.show_result && r.pending_review && h('p', { class: 'mut' }, tr('Essay questions are still being graded; your score may increase.', 'الأسئلة المقالية لسه بتتصحح؛ درجتك ممكن تزيد.')),
    h('a', { class: 'btn', href: '#/s' }, tr('Back to my exams', 'رجوع لامتحاناتي'))),
    (r.review || []).map((x, i) => h('div', { class: 'q', dir: qdir(x.text) }, h('b', { dir: 'auto' }, `${i + 1}. ${x.text}`), h('div', {}, tr('Your answer: ', 'إجابتك: '), h('b', { dir: 'auto' }, showA(x)), ' ', x.is_correct === true ? ic('check', 'sic-g') : x.is_correct === false ? ic('x', 'sic-r') : ''), h('div', { class: 'mut small' }, tr('Correct: ', 'الصحيح: '), h('span', { dir: 'auto' }, showK(x))), x.explanation && h('div', { class: 'small', dir: 'auto' }, [ic('bulb'), ' ' + x.explanation]), x.feedback && h('div', { class: 'small', dir: 'auto' }, [ic('note'), ' ' + x.feedback]))));
}

async function runExam(examId) {
  const root = h('div', {}); mount(root);
  const showErr = (msg) => root.replaceChildren(h('div', { class: 'container page' }, h('div', { class: 'card center' }, h('p', {}, msg), h('a', { class: 'btn', href: '#/s' }, tr('Back', 'رجوع')))));
  // already submitted -> show result
  const { data: prev } = await sb.from('attempts').select('id,status').eq('exam_id', examId).maybeSingle();
  if (prev && prev.status !== 'in_progress') { const r = await q(sb.rpc('my_result', { p_attempt: prev.id })); return root.replaceChildren(h('div', { class: 'container page' }, resultView(r))); }
  const ex = await q(sb.from('exams').select('title,description,duration_minutes,max_violations').eq('id', examId).single());
  const startBtn = h('button', { class: 'btn ok lg' }, tr('Start exam (full screen)', 'ابدأ الامتحان (شاشة كاملة)'));
  root.replaceChildren(h('div', { class: 'container page' }, h('div', { class: 'card', style: { maxWidth: '640px', margin: '30px auto' } }, h('h1', { dir: qdir(ex.title) }, ex.title), ex.description && h('p', { dir: qdir(ex.description) }, ex.description),
    h('ul', {}, h('li', {}, `${tr('Time limit', 'مدة الامتحان')}: ${ex.duration_minutes} ${tr('minutes', 'دقيقة')}`), h('li', {}, tr('You have ONE attempt only.', 'معاك محاولة واحدة بس.')), h('li', {}, tr('The exam opens in full screen. Leaving it, switching tabs or closing the browser counts as a violation.', 'الامتحان بيفتح شاشة كاملة. الخروج منها أو تغيير التبويب أو قفل المتصفح بيتحسب مخالفة.')),
      h('li', {}, `${tr('Allowed violations', 'المخالفات المسموحة')}: ${ex.max_violations}. ${tr('After that the exam is submitted automatically.', 'بعدها الامتحان بيتسلّم تلقائي.')}`), h('li', {}, tr('Use the Submit button at the bottom when you finish.', 'استخدم زرار التسليم اللي تحت لما تخلص.'))),
    startBtn)));
  startBtn.onclick = async () => {
    startBtn.disabled = true;
    try { await document.documentElement.requestFullscreen?.(); } catch {}
    let d; try { d = await q(sb.rpc('start_attempt', { p_exam: examId })); } catch (e) { try { await document.exitFullscreen?.(); } catch {} const m = errText(e); return showErr(/ALREADY_SUBMITTED/.test(m) ? tr('You already took this exam.', 'انت خدت الامتحان ده قبل كده.') : /AUTO_SUBMITTED|TIME_OVER/.test(m) ? tr('This exam was submitted.', 'الامتحان اتسلّم.') : /NOT_STARTED/.test(m) ? tr('Exam has not opened yet.', 'الامتحان لسه ما فتحش.') : /EXAM_ENDED/.test(m) ? tr('Exam has ended.', 'الامتحان انتهى.') : m); }
    runner(root, d);
  };
}

function runner(root, d) {
  const qs = d.questions.slice(); if (d.shuffle) { const seed = [...d.attempt_id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); let s = seed; qs.sort(() => { s = (s * 1103515245 + 12345) >>> 0; return (s / 4294967296) - 0.5; }); }
  const ans = {}; qs.forEach((x) => { ans[x.id] = d.answers[x.id]?.answer || null; });
  const offset = new Date(d.server_now).getTime() - Date.now(); let endsAt = new Date(d.ends_at).getTime();
  let cur = 0, since = Date.now(), done = false, violations = d.violations, warnShown = false, busy = false;
  const dirty = new Set();
  const flush = async (qid, answer) => {
    const ms = Date.now() - since; since = Date.now();
    try { const r = await sb.rpc('save_answer', { p_attempt: d.attempt_id, p_question: qid, p_answer: answer, p_time_ms: ms }); if (r.data?.closed && !done) finish(); } catch {}
  };
  const saveCur = () => flush(qs[cur].id, dirty.has(qs[cur].id) ? ans[qs[cur].id] : null).then(() => dirty.delete(qs[cur]?.id));
  const timer = h('span', { class: 'timer' }); const vspan = h('span', { class: 'small mut' }, `${tr('Violations', 'مخالفات')}: ${violations}/${d.max_violations}`); const body = h('div', {}); const pal = h('div', { class: 'pal' });
  const answered = (x) => { const a = ans[x.id]; return a && ((a.choice && a.choice.length) || a.value !== undefined || (a.text && a.text.trim())); };
  const draw = () => {
    const x = qs[cur]; let inp;
    const set = (v) => { ans[x.id] = v; dirty.add(x.id); drawPal(); };
    if (x.type === 'mcq') { inp = h('div', {}, (Array.isArray(x.options) ? x.options : []).map((o, i) => { const on = ans[x.id]?.choice?.includes(i); return h('div', { class: 'opt' + (on ? ' on' : ''), dir: qdir(asText(o)), onclick: () => { set({ choice: [i] }); draw(); } }, h('span', {}, String.fromCharCode(65 + i) + '.'), h('span', {}, asText(o))); })); }
    else if (x.type === 'tf') { inp = h('div', {}, [['true', tr('True', 'صح')], ['false', tr('False', 'خطأ')]].map(([v, l]) => h('div', { class: 'opt' + (ans[x.id]?.value === v ? ' on' : ''), onclick: () => { set({ value: v }); draw(); } }, l))); }
    else { const t = x.type === 'essay' ? h('textarea', { dir: 'auto', style: { minHeight: '180px' }, value: ans[x.id]?.text || '', oninput: (e) => set({ text: e.target.value }) }) : h('input', { type: 'text', dir: 'auto', value: ans[x.id]?.text || '', oninput: (e) => set({ text: e.target.value }) }); t.setAttribute('autocomplete', 'off'); inp = t; }
    const nav = async (n) => { await saveCur(); cur = n; since = Date.now(); draw(); };
    body.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'spread' }, h('b', {}, `${tr('Question', 'سؤال')} ${cur + 1} / ${qs.length}`), h('span', { class: 'tag' }, `${x.points} ${tr('pts', 'درجة')}`)), h('p', { dir: qdir(x.text), style: { fontSize: '20px', fontWeight: 600, margin: '14px 0' } }, x.text), inp,
      h('div', { class: 'spread', style: { marginTop: '16px' } }, h('button', { class: 'btn sec', disabled: cur === 0, onclick: () => nav(cur - 1) }, tr('Previous', 'السابق')), h('button', { class: 'btn', disabled: cur === qs.length - 1, onclick: () => nav(cur + 1) }, tr('Next', 'التالي')))));
    drawPal();
  };
  const drawPal = () => pal.replaceChildren(...qs.map((x, i) => h('button', { class: (answered(x) ? 'done ' : '') + (i === cur ? 'cur' : ''), onclick: async () => { await saveCur(); cur = i; since = Date.now(); draw(); } }, i + 1)));
  const submitBtn = h('button', { class: 'btn bad lg', onclick: async () => { const un = qs.filter((x) => !answered(x)).length; if (await confirmDlg(un ? tr(`${un} question(s) unanswered. Submit now?`, `فيه ${un} سؤال من غير إجابة. تسلّم دلوقتي؟`) : tr('Submit your exam? You cannot change answers afterwards.', 'تسلّم الامتحان؟ مش هتقدر تعدّل بعد كده.'), tr('Submit', 'تسليم'))) finish(true); } }, tr('Submit exam', 'تسليم الامتحان'));
  async function finish(manual) {
    if (done || busy) return; busy = true;
    try { if (manual) await saveCur(); const r = await q(sb.rpc('submit_attempt', { p_attempt: d.attempt_id })); done = true; cleanup(); root.replaceChildren(h('div', { class: 'container page' }, resultView(r))); }
    catch { try { const r = await q(sb.rpc('my_result', { p_attempt: d.attempt_id })); if (r.status !== 'in_progress') { done = true; cleanup(); root.replaceChildren(h('div', { class: 'container page' }, resultView(r))); } else busy = false; } catch { busy = false; toast(tr('Network problem, try again', 'مشكلة في النت، جرّب تاني'), 'bad'); } }
  }
  const warn = (left) => {
    document.querySelector('.warn-ov')?.remove(); if (done) return;
    const ov = h('div', { class: 'warn-ov' }, h('div', {}, h('h1', {}, [ic('warn'), ' ' + tr('You left the exam', 'خرجت من الامتحان')]), h('p', { style: { fontSize: '20px' } }, tr(`Violations: ${violations} of ${d.max_violations} allowed. One more beyond the limit submits your exam automatically.`, `المخالفات: ${violations} من ${d.max_violations} مسموح. أي مخالفة بعد الحد هتسلّم الامتحان تلقائي.`)),
      h('button', { class: 'btn lg', onclick: async () => { try { await document.documentElement.requestFullscreen?.(); } catch {} ov.remove(); warnShown = false; since = Date.now(); } }, tr('Return to exam', 'ارجع للامتحان'))));
    document.body.append(ov); warnShown = true;
  };
  let lastV = 0;
  const violate = async (kind) => {
    if (done || Date.now() - lastV < 1500) return; lastV = Date.now();
    try { const r = await q(sb.rpc('log_violation', { p_attempt: d.attempt_id, p_kind: kind })); violations = r.violations ?? violations + 1; vspan.textContent = `${tr('Violations', 'مخالفات')}: ${violations}/${d.max_violations}`; if (r.auto_submitted) { done = false; return finish(); } warn(); } catch {}
  };
  const onFs = () => { if (!document.fullscreenElement && !done) violate('exit_fullscreen'); };
  const onVis = () => { if (document.hidden && !done) violate('tab_hidden'); };
  const onBlur = () => { if (!done && !document.hidden && document.hasFocus && !document.hasFocus()) setTimeout(() => { if (!document.hasFocus() && !done && !document.hidden) violate('window_blur'); }, 400); };
  const onUnload = (e) => { if (!done) { e.preventDefault(); e.returnValue = ''; } };
  const noCtx = (e) => e.preventDefault();
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('visibilitychange', onVis); window.addEventListener('blur', onBlur); window.addEventListener('beforeunload', onUnload);
  document.addEventListener('contextmenu', noCtx); document.addEventListener('copy', noCtx); document.addEventListener('paste', noCtx);
  const hb = setInterval(async () => { if (done) return; try { const r = await sb.rpc('heartbeat', { p_attempt: d.attempt_id }); if (r.data?.closed) finish(); else if (r.data?.ends_at) endsAt = new Date(r.data.ends_at).getTime(); } catch {} }, 10000);
  const tick = setInterval(() => { const left = Math.max(0, endsAt - (Date.now() + offset)); const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000); timer.textContent = `${m}:${String(s).padStart(2, '0')}`; timer.classList.toggle('low', left < 60000); if (left <= 0 && !done) finish(true); }, 500);
  const hashGuard = () => { if (!done) history.pushState(null, '', '#/s/exam/' + location.hash.split('/')[3]); };
  const cleanup = () => { clearInterval(hb); clearInterval(tick); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onBlur); window.removeEventListener('beforeunload', onUnload); document.removeEventListener('contextmenu', noCtx); document.removeEventListener('copy', noCtx); document.removeEventListener('paste', noCtx); document.querySelector('.warn-ov')?.remove(); try { document.fullscreenElement && document.exitFullscreen(); } catch {} };
  window.addEventListener('hashchange', function once() { window.removeEventListener('hashchange', once); if (!done) { /* left the page: counted by heartbeat gap on return */ cleanup(); } });
  root.replaceChildren(h('div', { class: 'noselect' }, h('div', { class: 'exam-top' }, h('div', { class: 'container spread' }, h('b', {}, d.title), h('div', { class: 'row' }, vspan, timer))),
    h('div', { class: 'container', style: { paddingTop: '16px' } }, h('div', { class: 'card' }, pal), body, h('div', { class: 'sticky-sub center' }, submitBtn))));
  draw();
  if (d.resumed && violations > 0) warn();
}
