/* Manara – private tutor manager. Data persists in localStorage. */
(() => {
'use strict';

/* ---------- Constants & helpers ---------- */
const SESSION_AT_LOAD = (() => { try { return JSON.parse(sessionStorage.getItem('teachhub.session')); } catch { return null; } })();
const IS_DEMO = !!(SESSION_AT_LOAD && SESSION_AT_LOAD.demo);          // signed in with the demo account
const DEMO_KEY = 'teachhub.demo.v1';
const KEY = IS_DEMO ? DEMO_KEY : 'teachhub.v4'; // v4: grade-based classes
const COLORS = ['pink', 'peach', 'lilac', 'mint', 'sky', 'lemon', 'coral', 'sage', 'mauve', 'aqua', 'sand', 'rose'];
const GRADES = [...Array.from({ length: 12 }, (_, i) => 'Grade ' + (i + 1)), 'University', 'Adults'];
const gradeBadge = g => /^Grade d+$/.test(g) ? g.split(' ')[1] : null;
const gradeIcon = g => g === 'University' ? 'bi-building' : g === 'Adults' ? 'bi-person' : 'bi-mortarboard';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const scrollTop0 = () => { window.scrollTo({ top: 0 }); document.getElementById('view')?.scrollTo({ top: 0 }); };
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayIso = () => iso(new Date());
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dowNames = st => Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(LOC, { weekday: st }));
const fmtDate = s => parse(s).toLocaleDateString(LOC, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtTime = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? I18N.am : I18N.pm}`; };
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

/* ---------- File storage (IndexedDB: PDFs & images are too big for localStorage) ---------- */
const idb = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open(IS_DEMO ? 'teachhub-files-demo' : 'teachhub-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, fn) => open().then(d => new Promise((res, rej) => { const t = d.transaction('files', mode); const rq = fn(t.objectStore('files')); t.oncomplete = () => res(rq.result); t.onerror = () => rej(t.error); }));
  return { put: (id, b) => tx('readwrite', st => st.put(b, id)), get: id => tx('readonly', st => st.get(id)), del: id => tx('readwrite', st => st.delete(id)), clear: () => tx('readwrite', st => st.clear()) };
})();

/* Heavy things load only when needed (keeps the first page load fast) */
const loadScript = src => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
let pdfJsReady = null;
function ensurePdfJs() {
  if (window.pdfjsLib) { pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER; return Promise.resolve(true); }
  return pdfJsReady || (pdfJsReady = loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(() => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER; return true; }).catch(() => { pdfJsReady = null; return false; }));
}
/* Sample lesson files: fetched the first time a lesson is opened, then cached in IndexedDB */
async function sampleBlob(fid) {
  try {
    if (fid === 'sample-science7-pdf') { const r = await fetch('assets/703020012.pdf'); return r.ok ? new Blob([await r.arrayBuffer()], { type: 'application/pdf' }) : null; }
    if (fid === 'sample-science-pdf') {
      if (!window.SAMPLE_PDF_B64) await loadScript('js/sample-pdf.js');
      const bin = atob(window.SAMPLE_PDF_B64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: 'application/pdf' });
    }
  } catch { /* offline or opened without a web server */ }
  return null;
}

/* ---------- State ---------- */
function seed() {
  const c = { math: uid(), sci: uid(), eng: uid(), pia: uid(), sc2: uid() };
  const s = [uid(), uid(), uid(), uid(), uid(), uid()];
  const st = (id, name, grade, phone, email, parent) => ({ id, name, grade, phone, email, parent, notes: '', ...(name === 'Ahmed Mahmoud' ? { username: 'ahmed', demoPw: '1234' } : {}) });
  const sess = (course, off, time, dur, status, att) => ({ id: uid(), courseId: course, date: addDays(off), time, duration: dur, location: 'Online (Zoom)', notes: '', status, attendance: att || {} });
  return {
    teacher: { name: 'Mona Adel', email: 'mona@example.com', subject: 'Math', currency: 'EGP', instapay: 'isrraa.gamal', instapayLink: 'https://ipn.eg/S/isrraa.gamal/instapay', vodafone: '' },
    courses: [
      { id: c.math, title: 'Algebra', grade: 'Grade 10', price: 400, color: 'pink', students: [s[0], s[2]] },
      { id: c.sc2, title: 'Geometry', grade: 'Grade 10', price: 450, color: 'peach', students: [s[0], s[2], s[3]] },
      { id: c.eng, title: 'Calculus', grade: 'Grade 12', price: 500, color: 'lilac', students: [s[3], s[4]] },
      { id: c.pia, title: 'Basic Math', grade: 'Grade 6', price: 300, color: 'mint', students: [s[5]] }
    ],
    students: [
      st(s[0], 'Ahmed Mahmoud', 'Grade 10', '01001234567', 'ahmed@example.com', 'Mahmoud Abdelrahman'),
      st(s[1], 'Mariam El-Sayed', 'Grade 8', '01112345678', 'mariam@example.com', 'Sayed Mostafa'),
      st(s[2], 'Youssef Ibrahim', 'Grade 11', '01223456789', 'youssef@example.com', 'Ibrahim Fathy'),
      st(s[3], 'Nourhan Ali', 'Grade 12', '01551234567', 'nourhan@example.com', 'Ali Soliman'),
      st(s[4], 'Hoda Hassan', 'Adults', '01009876543', 'hoda@example.com', ''),
      st(s[5], 'Omar Khaled', 'Grade 6', '01234567890', 'omar@example.com', 'Khaled Nabil')
    ],
    sessions: [
      sess(c.math, -35, '16:00', 60, 'done', { [s[0]]: 'p', [s[1]]: 'p', [s[2]]: 'a' }),
      sess(c.eng, -21, '10:00', 60, 'done', { [s[4]]: 'p', [s[5]]: 'p', [s[0]]: 'p' }),
      sess(c.pia, -14, '15:00', 45, 'done', { [s[1]]: 'p', [s[5]]: 'a' }),
      sess(c.math, -7, '16:00', 60, 'done', { [s[0]]: 'p', [s[1]]: 'p', [s[2]]: 'p' }),
      sess(c.eng, 0, '10:00', 60, 'scheduled'),
      sess(c.math, 0, '16:00', 60, 'scheduled'),
      sess(c.pia, 1, '15:00', 45, 'scheduled'),
      sess(c.math, 7, '16:00', 60, 'scheduled'),
      sess(c.sc2, -9, '18:00', 60, 'done', { [s[0]]: 'p', [s[2]]: 'p', [s[3]]: 'a' }),
      sess(c.sc2, 2, '18:00', 60, 'scheduled')
    ],
    materials: [
      { id: uid(), title: "Quadratic equations", courseId: c.math, updated: todayIso(), files: [], notes: "Goal: solve equations of the form ax² + bx + c = 0.\n\n1. Write the equation in standard form\n2. Try to factorise it\n3. If it does not factorise, use the formula x = (−b ± √(b² − 4ac)) / 2a\n4. Check each answer by substituting it back\n\nHomework: solve x² − 5x + 6 = 0 and 2x² + 3x − 2 = 0." },
      { id: uid(), title: "Factorising expressions", courseId: c.math, updated: todayIso(), files: [], notes: "Goal: write an algebraic expression as a product of simpler factors.\n\n1. Take out the highest common factor\n2. Look for a difference of two squares: a² − b² = (a − b)(a + b)\n3. For x² + bx + c, find two numbers that multiply to c and add to b\n\nHomework: factorise x² + 7x + 12 and 9y² − 25." },
      { id: uid(), title: "Introduction to limits", courseId: c.eng, updated: todayIso(), files: [], notes: "Goal: understand what it means for f(x) to approach a value.\n\n1. Make a table of f(x) for x getting closer to the point\n2. Approach from the left and from the right\n3. If both sides agree, that is the limit\n4. Use substitution when the function is continuous\n\nHomework: find the limit of (x² − 1)/(x − 1) as x → 1." },
      { id: uid(), title: "Derivatives: the power rule", courseId: c.eng, updated: todayIso(), files: [], notes: "Goal: differentiate polynomial functions quickly.\n\n1. The derivative measures the rate of change\n2. Power rule: d/dx xⁿ = n·xⁿ⁻¹\n3. Differentiate each term separately\n4. A constant has derivative 0\n\nHomework: differentiate 3x⁴ − 2x² + 5x − 7." },
      { id: uid(), title: "Fractions: adding and subtracting", courseId: c.pia, updated: todayIso(), files: [], notes: "Goal: add and subtract fractions with different denominators.\n\n1. Find a common denominator\n2. Rewrite each fraction with it\n3. Add or subtract the numerators\n4. Simplify the answer\n\nHomework: 1/2 + 1/3, 3/4 − 1/6 and 2/5 + 1/10." },
      { id: uid(), title: "Multiplication tables", courseId: c.pia, updated: todayIso(), files: [], notes: "Goal: remember the tables from 2 to 12 with confidence.\n\n- Practise one table a day\n- Use patterns: the 9 times table digits add up to 9\n- Double the 2 times table to get the 4 times table\n- Test yourself with a timer\n\nHomework: write the 7 and 8 times tables from memory." },
            { id: uid(), title: "Angles and triangles", courseId: c.sc2, updated: todayIso(), files: [], notes: "Goal: find unknown angles in triangles and parallel lines.\n\n1. The angles in a triangle add up to 180°\n2. Angles on a straight line add up to 180°\n3. Vertically opposite angles are equal\n4. Corresponding angles on parallel lines are equal\n\nHomework: find the missing angle in a triangle with angles 52° and 67°, and solve 3 worksheet problems." },
      { id: uid(), title: 'General Science – Standard 7', courseId: c.sc2, updated: todayIso(), allowDownload: false,
        files: [{ id: 'sample-science7-pdf', name: 'General Science - Standard 7.pdf', type: 'application/pdf', size: 10306369 }],
        notes: "Goal: study the Standard 7 General Science textbook, chapter by chapter.\n\nChapters:\n- 1. The Living World: Adaptations and Classification\n- 2. Plants: Structure and Function\n- 3. Properties of Natural Resources\n- 4. Nutrition in Living Organisms\n- 5. Food Safety\n- 6. Measurement of Physical Quantities\n- 7. Motion, Force and Work\n- 8. Static Electricity\n- 9. Heat\n- 10. Disaster Management\n- 11. Cell Structure and Micro-organisms\n- 12. Muscular and Digestive Systems\n- 13. Changes: Physical and Chemical\n- 14. Elements, Compounds and Mixtures\n- 15. Materials we Use\n- 16. Natural Resources\n- 17. Effects of Light\n- 18. Sound: Production of Sound\n- 19. Properties of a Magnetic Field\n- 20. In the World of Stars\n\nHomework: read chapter 1 and complete the Exercise on page 9." },
      { id: uid(), title: 'States of Matter', courseId: c.sc2, updated: todayIso(), allowDownload: true,
        files: [{ id: 'sample-science-pdf', name: 'States of matter - worksheet.pdf', type: 'application/pdf', size: 113195 }],
        notes: 'Goal: describe the three states of matter using the particle model.\n\n1. Look at the particle diagrams on page 2\n2. Match each state to its particle arrangement\n3. Explain melting, evaporating and condensing\n\nHomework: answer the 4 quick-check questions on page 3.' },
      { id: uid(), title: 'Solving linear equations', courseId: c.math, updated: todayIso(), files: [], notes: 'Goal: solve equations like 3x + 5 = 20.\n\n1. Move the numbers to one side\n2. Divide by the coefficient of x\n3. Check the answer by substituting\n\nHomework: exercises 1-10, page 42.' }
    ],
    reports: [],
    payments: [
      { id: uid(), studentId: s[0], amount: 400, date: addDays(-20), method: 'Cash', note: 'Math + English' },
      { id: uid(), studentId: s[3], amount: 500, date: addDays(-10), method: 'Bank transfer', note: '' },
      { id: uid(), studentId: s[1], amount: 200, date: addDays(-5), method: 'Card', note: '' }
    ]
  };
}
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
if (!db || !db.courses) { db = seed(); }
if (!db.materials) db.materials = [];
/* Add the built-in sample lessons to saved data once (only to courses with the same name; never replaces anything) */
(function addSampleLessons() {
  if (db.sampleLessonsV1 || !db.courses || !db.courses.length) return;
  const sample = seed(); let n = 0;
  sample.materials.forEach(m => {
    const sc = sample.courses.find(c => c.id === m.courseId), mine = sc && db.courses.find(c => c.title === sc.title);
    if (!mine || db.materials.some(x => x.title === m.title)) return;
    db.materials.push({ ...m, id: uid(), courseId: mine.id }); n++;
  });
  db.sampleLessonsV1 = true;
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
})();
/* One-time: the sample Geometry course (Grade 10, 450/month) used to be green; make it peach. Other courses are untouched. */
(function geometryColour() {
  if (db.geoColourV1 || !db.courses) return;
  db.courses.forEach(c => { if (c.title === 'Geometry' && c.color === 'mint' && Number(c.price) === 450) c.color = 'peach'; });
  db.geoColourV1 = true;
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
})();
(function migrateSampleNames() {
  const OLD = {
    'liam@example.com': ['Liam Carter', 'Ahmed Mahmoud', '01001234567', 'ahmed@example.com', 'Mahmoud Abdelrahman'],
    'emma@example.com': ['Emma Wilson', 'Mariam El-Sayed', '01112345678', 'mariam@example.com', 'Sayed Mostafa'],
    'noah@example.com': ['Noah Davis', 'Youssef Ibrahim', '01223456789', 'youssef@example.com', 'Ibrahim Fathy'],
    'olivia@example.com': ['Olivia Brown', 'Nourhan Ali', '01551234567', 'nourhan@example.com', 'Ali Soliman'],
    'mia@example.com': ['Mia Johnson', 'Hoda Hassan', '01009876543', 'hoda@example.com', ''],
    'lucas@example.com': ['Lucas Miller', 'Omar Khaled', '01234567890', 'omar@example.com', 'Khaled Nabil']
  };
  let changed = false;
  (db.students || []).forEach(st => { const m = OLD[st.email]; if (m && st.name === m[0] && /^555-01\d\d$/.test(st.phone || '')) { st.name = m[1]; st.phone = m[2]; st.email = m[3]; st.parent = m[4]; if (st.username === 'liam') st.username = 'ahmed'; changed = true; } });
  if (db.teacher && db.teacher.email === 'test@manara.com' && ['Annette Black', 'Mona Adel'].includes(db.teacher.name)) { db.teacher.name = 'Israa Gamal'; changed = true; }
  if (db.teacher && db.teacher.name === 'Annette Black') { db.teacher.name = 'Mona Adel'; db.teacher.email = db.teacher.email === 'annette@example.com' ? 'mona@example.com' : db.teacher.email; changed = true; }
  if (false) { db.teacher.name = 'Mona Adel'; db.teacher.email = 'mona@example.com'; changed = true; }
  if (changed) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }
})();
if (!db.reports) db.reports = [];
if (db.teacher.instapay === undefined) { db.teacher.instapay = 'isrraa.gamal'; db.teacher.instapayLink = 'https://ipn.eg/S/isrraa.gamal/instapay'; db.teacher.vodafone = db.teacher.vodafone || ''; } /* test account */
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage unavailable */ } };
save();

const ui = { sGrade: 'all', sGroup: 'all', calOpen: false, view: 'home', cat: 'All', q: '', calMonth: new Date(), selDay: todayIso(), lessonFilter: 'all', libCourse: 'all' };

/* ---------- Lookups & calculations ---------- */
const course = id => db.courses.find(c => c.id === id);
const student = id => db.students.find(s => s.id === id);
const money = n => { const num = (Math.round(n * 100) / 100).toLocaleString(LOC, { maximumFractionDigits: 2 }), cur = db.teacher.currency; if (I18N.isAr) return num + '\u00A0' + (cur === 'EGP' ? 'ج.م' : cur); return cur + (/^[A-Za-z]/.test(cur) ? '\u00A0' : '') + num; };
const avatarCls = id => 'c' + ([...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 4);
const avatar = s => `<div class="avatar ${avatarCls(s.id)}" title="${esc(s.name)}">${esc(initials(s.name))}</div>`;
const stack = ids => `<div class="stack">${ids.slice(0, 3).map(i => student(i)).filter(Boolean).map(avatar).join('')}</div>`;
function linkSummary() {
  const up = sortSessions(db.sessions.filter(x => x.status === 'scheduled' && x.date >= todayIso()));
  if (!up.length) return '<div class="link-sum">No upcoming lessons yet.</div>';
  const withL = up.filter(x => isLink(x.location));
  return '<div class="link-sum' + (withL.length === up.length ? ' ok' : '') + '"><b>' + withL.length + ' of ' + up.length + '</b> upcoming lessons have a meeting link' + (withL.length === up.length ? ' ✓' : '') + '</div>'
    + (withL.length ? '<div class="link-list">' + withL.slice(0, 8).map(x => '<div class="link-row"><span><b>' + esc(course(x.courseId)?.title || '') + '</b> · ' + fmtDate(x.date) + ' ' + fmtTime(x.time) + '</span><button type="button" class="link-btn" data-act="copy-link" data-id="' + x.id + '"><i class="bi bi-clipboard"></i> Copy link</button></div>').join('') + (withL.length > 8 ? '<div class="small text-muted mt-1">+ ' + (withL.length - 8) + ' more (open the Schedule to see them)</div>' : '') + '</div>' : '');
}
function calendarHtml() {
  const m = ui.calMonth, y = m.getFullYear(), mo = m.getMonth();
  const start = new Date(y, mo, 1 - new Date(y, mo, 1).getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const selIdx = days.findIndex(d => iso(d) === ui.selDay), todayIdx = days.findIndex(d => iso(d) === todayIso()), wkRow = Math.floor((selIdx >= 0 ? selIdx : todayIdx >= 0 ? todayIdx : 0) / 7);
  const cell = (d, i) => {
    const key = iso(d), colors = [...new Set(db.sessions.filter(x => x.date === key && x.status !== 'cancelled').map(x => course(x.courseId)?.color || 'lilac'))].slice(0, 3);
    return '<button class="cal-day ' + (Math.floor(i / 7) === wkRow ? 'wk ' : '') + (d.getMonth() !== mo ? 'out' : '') + ' ' + (key === todayIso() ? 'today' : '') + ' ' + (key === ui.selDay ? 'sel' : '') + '" data-day="' + key + '">' + d.getDate() + '<span class="dots">' + colors.map(c => '<i style="background:var(--' + c + '-d)"></i>').join('') + '</span></button>';
  };
  return '<div class="cal ' + (ui.calOpen ? '' : 'collapsed') + '"><div class="cal-head"><button class="mini" data-cal="-1" title="Previous"><i class="bi bi-chevron-left"></i></button><b>' + m.toLocaleDateString(LOC, { month: 'long', year: 'numeric' }) + '</b><button class="mini" data-cal="1" title="Next"><i class="bi bi-chevron-right"></i></button></div>'
    + '<div class="cal-grid">' + dowNames('short').map(d => '<div class="cal-dow">' + d + '</div>').join('') + days.map(cell).join('') + '</div>' + calLegend() + '<button type="button" class="cal-toggle" data-act="cal-toggle">' + (ui.calOpen ? 'Show week only' : 'Show full month') + '</button></div>';
}
const cname = c => c.title + (c.group ? ' · ' + c.group : '');
const calLegend = () => db.courses.length ? '<div class="cal-legend">' + db.courses.map(c => '<span><i style="background:var(--' + c.color + '-d)"></i>' + esc(cname(c)) + '</span>').join('') + '</div>' : '';
const newRoomLink = () => 'https://meet.jit.si/Manara-' + uid() + uid();
const isLink = v => /^https?:\/\//i.test(v || '');
const sortSessions = arr => [...arr].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
// Monthly pricing: a student is charged one monthly fee per course for every month they attended at least one lesson.
const chargeFor = (sid) => {
  const months = new Set();
  db.sessions.forEach(x => { if (x.status === 'done' && x.attendance[sid] === 'p') months.add(`${x.courseId}|${x.date.slice(0, 7)}`); });
  return [...months].reduce((sum, k) => sum + (course(k.split('|')[0])?.price || 0), 0) + (Number(student(sid)?.openingBalance) || 0);
};
const paidBy = sid => db.payments.filter(p => p.studentId === sid).reduce((a, p) => a + Number(p.amount), 0);
const balance = sid => chargeFor(sid) - paidBy(sid);
// Payment state: unpaid (nothing paid yet), partial (paid some), paid (settled), credit (overpaid), none (nothing billed yet)
function payState(sid) {
  const charged = chargeFor(sid), paid = paidBy(sid), due = charged - paid;
  if (charged < 0.005) return paid > 0.005 ? { k: 'credit', label: 'Credit ' + money(paid), due } : { k: 'none', label: 'No charges yet', due };
  if (due < -0.005) return { k: 'credit', label: 'Credit ' + money(-due), due };
  if (due <= 0.005) return { k: 'paid', label: 'Paid in full', due };
  if (paid < 0.005) return { k: 'unpaid', label: 'Unpaid · ' + money(due), due };
  return { k: 'partial', label: 'Partial · ' + money(due) + ' left', due };
}
const payBadge = sid => { const p = payState(sid); return `<span class="status ps-${p.k}">${p.label}</span>`; };
const payBar = sid => { const c = chargeFor(sid); const pct = c ? Math.min(100, paidBy(sid) / c * 100) : 0; return `<div class="pbar" title="${Math.round(pct)}% paid"><i style="width:${pct}%"></i></div>`; };
const hoursInMonth = (y, m) => db.sessions.filter(x => x.status === 'done').filter(x => { const d = parse(x.date); return d.getFullYear() === y && d.getMonth() === m; }).reduce((a, x) => a + x.duration / 60, 0);

/* ---------- UI utilities ---------- */
const modalEl = $('#appModal');
const modal = new bootstrap.Modal(modalEl);
let modalPushed = false;
modalEl.addEventListener('shown.bs.modal', () => { try { history.pushState({ m: 1 }, ''); modalPushed = true; } catch (e) { /* ignore */ } });
modalEl.addEventListener('hidden.bs.modal', () => { if (modalPushed) { modalPushed = false; if (history.state && history.state.m) history.back(); } });
window.addEventListener('popstate', () => { if (modalPushed && modalEl.classList.contains('show')) { modalPushed = false; modal.hide(); } });
const toastEl = new bootstrap.Toast($('#toast'), { delay: 2200 });
function toast(msg) { $('#toastMsg').textContent = msg; toastEl.show(); }

function fieldHtml(f) {
  const v = f.value ?? '';
  const col = f.col || 12;
  let input = '';
  const req = f.required ? 'required' : '';
  if (f.type === 'select') {
    input = `<select class="form-select" name="${f.name}" ${req}>${f.options.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea class="form-control" rows="2" name="${f.name}">${esc(v)}</textarea>`;
  } else if (f.type === 'multicheck') {
    input = f.options.length ? `<div class="checklist">${f.options.map(([val, lab]) => `<label class="check-row"><input type="checkbox" name="${f.name}" value="${esc(val)}" ${(v || []).includes(val) ? 'checked' : ''}><span class="box"><i class="bi bi-check-lg"></i></span><span class="avatar ${avatarCls(String(val))}">${esc(initials(lab))}</span><span class="cr-name">${esc(lab)}</span></label>`).join('')}</div>` : '<div class="checklist text-muted small">Add students first.</div>';
  } else if (f.type === 'color') {
    input = `<div class="swatches">${COLORS.map(c => `<input type="radio" name="${f.name}" id="sw${c}" value="${c}" ${c === v ? 'checked' : ''}><label for="sw${c}" class="bg-${c}"></label>`).join('')}</div>`;
  } else {
    input = `<input class="form-control" type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}" ${req} ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''}>`;
  }
  return `<div class="col-12 col-md-${col}"><label class="form-label">${f.label}</label>${input}</div>`;
}

/** Replaces native <select class="form-select"> with a styled dropdown (native select stays hidden as the value holder). */
function floatify(root) {
  if (!root || root.nodeType !== 1) return;
  const found = [...root.querySelectorAll('label.form-label + input.form-control, label.form-label + textarea.form-control')];
  if (root.matches && root.matches('label.form-label + input.form-control, label.form-label + textarea.form-control')) found.unshift(root);
  found.forEach(inp => {
    const lab = inp.previousElementSibling;
    if (inp.closest('.form-floating') || !lab || lab.tagName !== 'LABEL' || /^(checkbox|radio|file|hidden|range)$/.test(inp.type)) return;
    const spacing = (lab.className.match(/\bm[tb]-\d\b/g) || []).join(' ');
    const wrap = document.createElement('div');
    wrap.className = ('form-floating ' + spacing + (/^(date|time)$/.test(inp.type) ? ' is-static' : '')).trim();
    lab.parentNode.insertBefore(wrap, lab);
    wrap.appendChild(inp); wrap.appendChild(lab); lab.className = '';
    inp.setAttribute('placeholder', ' ');
    if (inp.tagName === 'TEXTAREA') inp.style.height = Math.max(96, (Number(inp.rows) || 3) * 26 + 40) + 'px';
  });
}
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(floatify))).observe(document.body, { childList: true, subtree: true });
floatify(document.body);

function enhanceSelects(root) {
  $$('select.form-select', root).forEach(sel => {
    sel.hidden = true;
    const wrap = document.createElement('div');
    wrap.className = 'cselect';
    const label = () => sel.options[sel.selectedIndex]?.textContent || '';
    const lab = sel.previousElementSibling && sel.previousElementSibling.tagName === 'LABEL' ? sel.previousElementSibling : null, labText = lab ? lab.textContent : '';
    if (lab) lab.remove();
    wrap.innerHTML = `<button type="button" class="cs-btn${lab ? '' : ' nolab'}" aria-haspopup="listbox" aria-expanded="false">${lab ? '<span class="cs-lab">' + esc(labText) + '</span>' : ''}<span class="cs-val"></span><i class="bi bi-chevron-down"></i></button><ul class="cs-menu" role="listbox"></ul>`;
    sel.after(wrap);
    const btn = $('.cs-btn', wrap), menu = $('.cs-menu', wrap);
    const sync = () => {
      $('.cs-val', btn).textContent = label();
      menu.innerHTML = [...sel.options].map((o, i) => `<li role="option" data-i="${i}" class="${i === sel.selectedIndex ? 'sel' : ''}">${esc(o.textContent)}${i === sel.selectedIndex ? '<i class="bi bi-check2"></i>' : ''}</li>`).join('');
    };
    const close = () => { wrap.classList.remove('open', 'dropup'); btn.setAttribute('aria-expanded', 'false'); };
    const open = () => {
      $$('.cselect.open').forEach(w => w.classList.remove('open', 'dropup'));
      wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      const body = wrap.closest('.modal-body').getBoundingClientRect(), b = btn.getBoundingClientRect();
      const need = Math.min(menu.scrollHeight, 220) + 12;
      wrap.classList.toggle('dropup', body.bottom - b.bottom < need && b.top - body.top > need);
      menu.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    };
    btn.onclick = () => wrap.classList.contains('open') ? close() : open();
    menu.onclick = e => {
      const li = e.target.closest('li'); if (!li) return;
      sel.selectedIndex = Number(li.dataset.i); sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync(); close(); btn.focus();
    };
    wrap.onkeydown = e => {
      if (e.key === 'Escape' && wrap.classList.contains('open')) { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = Math.min(sel.options.length - 1, Math.max(0, sel.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1)));
        sel.selectedIndex = n; sync(); if (wrap.classList.contains('open')) menu.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
      }
    };
    sync();
  });
}
document.addEventListener('click', e => { if (!e.target.closest('.cselect')) $$('.cselect.open').forEach(w => w.classList.remove('open', 'dropup')); });

/** Opens a modal form. cfg: {title, fields, submitLabel, onSubmit(data), onDelete} */
function openForm(cfg) {
  $('#modalTitle').textContent = cfg.title;
  $('#modalBody').innerHTML = `<div class="row g-3">${cfg.fields.map(fieldHtml).join('')}</div>`;
  $('#modalFooter').innerHTML = `${cfg.onDelete ? '<button type="button" class="btn-danger-soft me-auto" id="mDel"><i class="bi bi-trash"></i> Delete</button>' : ''}
    <button type="button" class="btn-pill btn-soft" data-bs-dismiss="modal">Cancel</button>
    <button type="submit" class="btn-pill">${cfg.submitLabel || 'Save'}</button>`;
  $('#modalForm').onsubmit = e => {
    e.preventDefault();
    const form = e.target; let ok = true;
    $$('[required]', form).forEach(el => { const bad = !el.value.trim(); el.classList.toggle('is-invalid', bad); if (bad) ok = false; });
    if (!ok) return;
    const data = {};
    cfg.fields.forEach(f => {
      if (f.type === 'multicheck') data[f.name] = $$(`[name="${f.name}"]:checked`, form).map(i => i.value);
      else data[f.name] = form.elements[f.name]?.value ?? '';
      if (typeof data[f.name] === 'string' && f.type !== 'textarea') data[f.name] = data[f.name].trim();
    });
    if (cfg.validate) { const msg = cfg.validate(data); if (msg) { toast(msg); return; } }
    cfg.onSubmit(data); modal.hide(); render();
  };
  if (cfg.onDelete) $('#mDel').onclick = () => { if (confirm('Delete this item? This cannot be undone.')) { cfg.onDelete(); modal.hide(); render(); toast('Deleted'); } };
  enhanceSelects($('#modalBody'));
  modal.show();
}

/* ---------- Views ---------- */
const views = {};

views.home = () => {
  const cats = ['All', ...GRADES.filter(g => db.courses.some(c => c.grade === g))];
  if (!cats.includes(ui.cat)) ui.cat = 'All';
  const list = db.courses.filter(c => ui.cat === 'All' || c.grade === ui.cat);
  const tIso = todayIso();
  const today = sortSessions(db.sessions.filter(x => x.date === tIso));
  const left = today.filter(x => x.status === 'scheduled');
  const nextOne = left[0];
  const owing = db.students.filter(st => payState(st.id).k === 'unpaid' || payState(st.id).k === 'partial');
  const owedTotal = db.students.reduce((a2, st) => a2 + Math.max(0, balance(st.id)), 0);

  /* Brief for today */
  const brief = `<div class="brief bg-peach">
    <i class="bi bi-mortarboard-fill brief-art"></i>
    <small>Brief for today</small>
    <div class="brief-main"><b class="brief-num">${today.length}</b><span>lesson${today.length === 1 ? '' : 's'} today</span></div>
    <p>${today.length ? (nextOne ? `Next: <b>${esc(course(nextOne.courseId)?.title || '')}</b> at <b>${fmtTime(nextOne.time)}</b>` : 'All of today\'s lessons are done or cancelled.') : 'Enjoy the free time!'}</p>
    <div class="brief-owe">${owing.length ? `<b>${money(owedTotal)}</b> still owed by <b>${owing.length}</b> student${owing.length === 1 ? '' : 's'}` : 'Everyone is paid up ✓'}</div>
    <div class="d-flex gap-2 flex-wrap"><button class="btn-pill btn-sm" data-view="schedule">View schedule</button>${owing.length ? '<button class="btn-pill btn-soft btn-sm" data-view="payments">Payments</button>' : ''}</div></div>`;

  /* Calendar (same component as the Schedule page) */
  const mini = calendarHtml();

  /* Today's timeline */
  const endOf = x => { const [h, m] = x.time.split(':').map(Number), t = h * 60 + m + Number(x.duration || 0); return pad(Math.floor(t / 60) % 24) + ':' + pad(t % 60); };
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const rel = x => { const [h, m] = x.time.split(':').map(Number), d = h * 60 + m - nowMin; if (d <= 0) return null; return d >= 60 ? 'in ' + Math.floor(d / 60) + ' h' + (d % 60 ? ' ' + (d % 60) + ' min' : '') : 'in ' + d + ' min'; };
  const timeline = today.length ? today.map(x => {
    const c = course(x.courseId); if (!c) return '';
    const isNext = nextOne && nextOne.id === x.id, r = x.status === 'scheduled' ? rel(x) : null, late = x.status === 'scheduled' && r === null;
    const chip = x.status === 'done' ? '<span class="pill ok"><i class="bi bi-check-lg"></i> Done</span>'
      : x.status === 'cancelled' ? '<span class="pill">Cancelled</span>'
      : late ? '<span class="pill warn">Needs attendance</span>'
      : isNext ? '<span class="pill">Next · ' + r + '</span>' : '<span class="pill">' + r + '</span>';
    const actions = x.status === 'scheduled' ? (isLink(x.location) ? '<a class="mini" href="' + esc(x.location) + '" target="_blank" rel="noopener" title="Join the meeting"><i class="bi bi-camera-video"></i></a>' : '') + '<button class="btn-pill btn-sm" data-act="attend" data-id="' + x.id + '">Attendance</button>' : '';
    return '<div class="tl2-row ' + x.status + (isNext ? ' next' : '') + '"><div class="tl2-time"><b>' + fmtTime(x.time) + '</b><small>' + fmtTime(endOf(x)) + '</small></div>'
      + '<div class="tl2-rail"><span class="tl2-dot" style="background:var(--' + c.color + '-d)"></span></div>'
      + '<div class="tl2-card bg-' + c.color + '"><div class="tl2-main"><span class="tl2-t">' + fmtTime(x.time) + ' – ' + fmtTime(endOf(x)) + '</span><b>' + esc(cname(c)) + '</b><small>' + esc(c.grade) + ' · ' + x.duration + ' min' + (x.location && !isLink(x.location) ? ' · ' + esc(x.location) : isLink(x.location) ? ' · Online' : '') + '</small>' + stack(c.students) + '</div>'
      + '<div class="tl2-side">' + chip + actions + '</div></div></div>';
  }).join('') : '<div class="empty"><i class="bi bi-cup-hot"></i>No lessons today. Enjoy the free time!</div>';

  /* This week */
  const weekEnd = addDays(7);
  const week = sortSessions(db.sessions.filter(x => x.status === 'scheduled' && x.date >= tIso && x.date <= weekEnd)).slice(0, 12);
  const weekHtml = week.length ? week.map(x => { const c = course(x.courseId); if (!c) return ''; return `<button class="wk-card bg-${c.color}" data-act="attend" data-id="${x.id}">
    <span class="pill">${x.date === tIso ? 'Today' : fmtDate(x.date)}</span><b>${esc(cname(c))}</b><small>${esc(c.grade)}</small><span class="wk-foot"><span>${fmtTime(x.time)}</span>${stack(c.students)}</span></button>`; }).join('') : '<div class="empty w-100">Nothing scheduled for the next 7 days.</div>';

  /* Insights: attendance + payments rings */
  let pres = 0, abs = 0;
  db.sessions.forEach(x => { if (x.status === 'done') Object.values(x.attendance).forEach(v => v === 'p' ? pres++ : abs++); });
  const attRate = pres + abs ? Math.round(pres / (pres + abs) * 100) : null;
  const totalCharged = db.students.reduce((a2, st) => a2 + chargeFor(st.id), 0);
  const totalPaid = db.students.reduce((a2, st) => a2 + Math.min(paidBy(st.id), chargeFor(st.id)), 0);
  const payRate = totalCharged > 0 ? Math.min(100, Math.round(totalPaid / totalCharged * 100)) : null;
  const ring = (p, label, sub, col) => `<div class="ring-card"><div class="ring ${p === null ? 'empty' : ''}" style="--p:${p ?? 0};--c:var(--${col}-d)"><b>${p === null ? '–' : p + '%'}</b></div><div><b>${label}</b><small>${sub}</small></div></div>`;

  return `
    <div class="home-head"><small>${new Date().toLocaleDateString(LOC, { weekday: 'long', month: 'long', day: 'numeric' })}</small>
      <h1 class="hero">${new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}, ${esc(db.teacher.name.split(' ')[0])}</h1></div>
    <button class="panel-link" data-act="goto-panel"><i class="bi bi-person-circle"></i> Profile &amp; recent activity <i class="bi bi-arrow-down-short"></i></button>
    <div class="home-body">
    <div class="dash-top">${brief}${mini}</div>
    <section class="hs hs-tl"><div class="section-label"><span>Today's timeline</span><button class="btn-pill btn-soft btn-sm" data-act="add-session"><i class="bi bi-plus-lg"></i> Schedule lesson</button></div>
    <div class="tl2">${timeline}</div></section>
    <section class="hs hs-week"><div class="section-label"><span>This week</span><span class="d-flex align-items-center gap-2"><span class="wk-nav"><button type="button" class="mini" data-act="wk-prev" title="Previous"><i class="bi bi-chevron-left"></i></button><button type="button" class="mini" data-act="wk-next" title="Next"><i class="bi bi-chevron-right"></i></button></span><button class="btn-pill btn-soft btn-sm" data-view="schedule">Open calendar</button></span></div>
    <div class="wk-row${week.length ? ' owl-carousel' : ''}">${weekHtml}</div></section>
    <section class="hs hs-ins"><div class="section-label"><span>Insights</span></div>
    <div class="ring-row">${ring(attRate, 'Attendance rate', attRate === null ? 'No completed lessons yet' : pres + ' present · ' + abs + ' absent', 'mint')}${ring(payRate, 'Fees collected', payRate === null ? 'Nothing has been charged yet' : money(totalPaid) + ' of ' + money(totalCharged), 'lilac')}</div>
    </section>
    <section class="hs hs-courses"><div class="section-label"><span>Your courses</span><button class="btn-pill btn-soft btn-sm" data-act="add-course"><i class="bi bi-plus-lg"></i> New course</button></div>
    <div class="chips mb-3">${cats.map(c => `<button class="chip ${ui.cat === c ? 'active' : ''}" data-cat="${esc(c)}"><span class="ci">${c === 'All' ? '<i class="bi bi-grid"></i>' : gradeBadge(c) ? `<b>${gradeBadge(c)}</b>` : `<i class="bi ${gradeIcon(c)}"></i>`}</span>${esc(c)}</button>`).join('')}</div>
    ${coursesGrid(list)}</section></div>`;
};

function coursesGrid(list) {
  if (!list.length) return '<div class="empty"><i class="bi bi-book"></i>No courses here yet.</div>';
  return `<div class="grid-cards">${list.map(c => {
    const n = db.materials.filter(m => m.courseId === c.id).length;
    return `
    <div class="ccard bg-${c.color}" role="button" tabindex="0" data-act="open-course" data-id="${c.id}" title="Open lessons, PDFs and images">
      <div class="top"><span class="cat"><span class="ico"><i class="bi ${gradeIcon(c.grade)}"></i></span>${esc(c.grade)}</span>
        <span class="d-flex align-items-center gap-2"><span class="pill">${money(c.price)}/month</span><button type="button" class="mini" data-act="edit-course" data-id="${c.id}" title="Edit course"><i class="bi bi-pencil"></i></button><button type="button" class="mini mini-del" data-act="del-course" data-id="${c.id}" title="Delete course"><i class="bi bi-trash"></i></button></span></div>
      <h3>${esc(c.title)}${c.group ? '<small class="grp">' + esc(c.group) + '</small>' : ''}</h3>
      <div class="foot"><span>${c.students.length} student${c.students.length === 1 ? '' : 's'} · ${n} lesson${n === 1 ? '' : 's'}</span>${stack(c.students)}</div>
    </div>`; }).join('')}</div>`;
}

function lessonRow(x) {
  const c = course(x.courseId); if (!c) return '';
  const names = x.status === 'done' ? `${Object.values(x.attendance).filter(v => v === 'p').length}/${c.students.length} attended` : `${c.students.length} student${c.students.length === 1 ? '' : 's'}`;
  return `<div class="lesson">
    <div class="bar" style="background:var(--${c.color}-d)"></div>
    <div class="time">${fmtTime(x.time)}<small>${x.duration} min</small></div>
    <div class="info"><b>${esc(cname(c))}</b><small>${(isLink(x.location) ? 'Online meeting' : esc(x.location || 'No location'))} · ${names} · ${fmtDate(x.date)}</small></div>
    <span class="status st-${x.status}">${x.status[0].toUpperCase() + x.status.slice(1)}</span>
    <div class="row-actions">
      ${isLink(x.location) ? `<a class="mini" href="${esc(x.location)}" target="_blank" rel="noopener" title="Join the meeting"><i class="bi bi-camera-video"></i></a>` : ''}
      ${x.status === 'scheduled' ? `<button class="mini" title="Send invite (WhatsApp / copy link)" data-act="share" data-id="${x.id}"><i class="bi bi-whatsapp"></i></button>` : ''}
      ${x.status === 'scheduled' ? `<button class="mini" title="Mark attendance & complete" data-act="attend" data-id="${x.id}"><i class="bi bi-check2-circle"></i></button>` : ''}
      <button class="mini" title="Edit" data-act="edit-session" data-id="${x.id}"><i class="bi bi-pencil"></i></button>
      <button class="mini mini-del" title="Delete lesson" data-act="del-session" data-id="${x.id}"><i class="bi bi-trash"></i></button>
    </div></div>`;
}

views.courses = () => `
  <div class="page-head"><h1 class="hero">Courses</h1><button class="btn-pill" data-act="add-course"><i class="bi bi-plus-lg"></i> New course</button></div>
  ${coursesGrid(db.courses)}`;

views.students = () => {
  const q = ui.q.toLowerCase();
  const gradesIn = GRADES.filter(g => db.students.some(s => s.grade === g));
  if (ui.sGrade !== 'all' && !gradesIn.includes(ui.sGrade)) ui.sGrade = 'all';
  if (ui.sGroup !== 'all' && !course(ui.sGroup)) ui.sGroup = 'all';
  const grp = ui.sGroup === 'all' ? null : course(ui.sGroup);
  const list = db.students.filter(s => (!q || [s.name, s.grade, s.email, s.phone, s.parent].join(' ').toLowerCase().includes(q)) && (ui.sGrade === 'all' || s.grade === ui.sGrade) && (!grp || grp.students.includes(s.id)));
  const filtered = ui.sGrade !== 'all' || ui.sGroup !== 'all';
  const fchip = (attr, val, label, n, on) => '<button type="button" class="fchip' + (on ? ' active' : '') + '" ' + attr + '="' + esc(val) + '">' + label + (n != null ? ' <i>' + n + '</i>' : '') + '</button>';
  const filters = '<div class="filter-row"><span class="filter-label">Grade</span><div class="fchips">' + fchip('data-sgrade', 'all', 'All grades', db.students.length, ui.sGrade === 'all') + gradesIn.map(g => fchip('data-sgrade', g, esc(g), db.students.filter(s => s.grade === g).length, ui.sGrade === g)).join('') + '</div></div>'
    + (db.courses.length ? '<div class="filter-row"><span class="filter-label">Group</span><div class="fchips">' + fchip('data-sgroup', 'all', 'All groups', null, ui.sGroup === 'all') + db.courses.map(c => fchip('data-sgroup', c.id, esc(cname(c)), c.students.length, ui.sGroup === c.id)).join('') + '</div></div>' : '');
  return `
  <div class="page-head"><h1 class="hero">Students</h1>
    <div class="d-flex gap-2 flex-wrap"><div class="search-wrap"><i class="bi bi-search"></i><input class="search" id="search" placeholder="Search students" value="${esc(ui.q)}"></div>
    <button class="btn-pill" data-act="add-student"><i class="bi bi-plus-lg"></i> Add student</button></div></div>
  ${filters}
  ${filtered ? `<div class="filter-result"><span>Showing <b>${list.length}</b> of <b>${db.students.length}</b> students</span><button type="button" class="link-btn" data-sgrade="all" data-sgroup="all"><i class="bi bi-x-lg"></i> Clear filters</button></div>` : ''}
  ${list.length ? `<div class="tcard"><table class="table"><thead><tr><th>Student</th><th>Grade</th><th>Courses</th><th>Contact</th><th>Balance</th><th></th></tr></thead><tbody>
  ${list.map(s => { const cs = db.courses.filter(c => c.students.includes(s.id)); const b = balance(s.id); return `<tr>
    <td><div class="d-flex align-items-center gap-2">${avatar(s)}<div><b class="fw-medium">${esc(s.name)}</b>${s.username ? ' <i class="bi bi-key-fill text-muted" title="Student login: ' + esc(s.username) + '"></i>' : ''}${s.parent ? `<div class="small text-muted">Parent: ${esc(s.parent)}</div>` : ''}</div></div></td>
    <td>${esc(s.grade)}</td>
    <td>${cs.map(c => `<span class="pill bg-${c.color} me-1">${esc(cname(c))}</span>`).join('') || '<span class="text-muted">—</span>'}</td>
    <td class="small">${esc(s.phone)}<br>${esc(s.email)}</td>
    <td>${payBadge(s.id)}</td>
    <td class="text-end"><span class="d-inline-flex gap-1"><button class="mini" title="Edit" data-act="edit-student" data-id="${s.id}"><i class="bi bi-pencil"></i></button><button class="mini mini-del" title="Delete student" data-act="del-student" data-id="${s.id}"><i class="bi bi-trash"></i></button></span></td></tr>`; }).join('')}
  </tbody></table></div>` : '<div class="empty"><i class="bi bi-people"></i>No students found.</div>'}`;
};

views.schedule = () => {
  const sel = sortSessions(db.sessions.filter(x => x.date === ui.selDay));
  const upcoming = sortSessions(db.sessions.filter(x => x.status === 'scheduled' && x.date >= todayIso())).slice(0, 6);
  return `
  <div class="page-head"><h1 class="hero">Schedule</h1><button class="btn-pill" data-act="add-session"><i class="bi bi-plus-lg"></i> Schedule lesson</button></div>
  <div class="row g-4"><div class="col-xl-6">
    ${calendarHtml()}</div>
  <div class="col-xl-6"><div class="section-label mt-0"><span>${fmtDate(ui.selDay)}</span><button class="btn-pill btn-soft btn-sm" data-act="add-session" data-date="${ui.selDay}"><i class="bi bi-plus-lg"></i> Add</button></div>
    ${sel.length ? sel.map(lessonRow).join('') : '<div class="empty"><i class="bi bi-calendar-x"></i>Nothing scheduled this day.</div>'}</div></div>
  <div class="section-label"><span>Upcoming lessons</span></div>
  ${upcoming.length ? upcoming.map(lessonRow).join('') : '<div class="empty">No upcoming lessons.</div>'}`;
};

views.payments = () => {
  const now = new Date(), ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const total = db.payments.reduce((a, p) => a + Number(p.amount), 0);
  const month = db.payments.filter(p => p.date.startsWith(ym)).reduce((a, p) => a + Number(p.amount), 0);
  const owed = db.students.reduce((a, s) => a + Math.max(0, balance(s.id)), 0);
  const cnt = k => db.students.filter(s => payState(s.id).k === k).length;
  const pays = [...db.payments].sort((a, b) => b.date.localeCompare(a.date));
  return `
  <div class="page-head"><h1 class="hero">Payments</h1><button class="btn-pill" data-act="add-payment"><i class="bi bi-plus-lg"></i> Record payment</button></div>
  <div class="stat-row">
    <div class="stat bg-mint"><small>Received this month</small><b>${money(month)}</b></div>
    <div class="stat bg-lilac"><small>Total received</small><b>${money(total)}</b></div>
    <div class="stat bg-pink"><small>Outstanding</small><b>${money(owed)}</b></div>
    <div class="stat bg-peach"><small>Students by payment status</small><div class="mini-stats">
      <div><b>${cnt('paid')}</b><span><i class="dotc" style="background:var(--mint-d)"></i>Paid</span></div>
      <div><b>${cnt('partial')}</b><span><i class="dotc" style="background:var(--peach-d)"></i>Partial</span></div>
      <div><b>${cnt('unpaid')}</b><span><i class="dotc" style="background:var(--pink-d)"></i>Unpaid</span></div></div></div></div>
  ${reportsHtml()}
  <div class="section-label"><span>Your payment accounts <small class="text-muted">(shown to your students)</small></span><button class="btn-pill btn-soft btn-sm" data-view="settings">Edit</button></div>
  ${accountTiles(db.teacher)}
  <div class="section-label"><span>Student balances <small class="text-muted">(monthly fee for each month a student attended − payments)</small></span></div>
  <div class="tcard"><table class="table"><thead><tr><th>Student</th><th>Charged</th><th>Paid</th><th>Balance</th></tr></thead><tbody>
  ${db.students.map(s => { const b = balance(s.id); return `<tr><td><div class="d-flex align-items-center gap-2">${avatar(s)}${esc(s.name)}</div></td><td>${money(chargeFor(s.id))}${s.openingBalance > 0 ? '<small class="d-block text-muted">incl. ' + money(s.openingBalance) + ' previous</small>' : ''}</td><td>${money(paidBy(s.id))}${payBar(s.id)}</td>
  <td>${payBadge(s.id)}</td></tr>`; }).join('') || '<tr><td colspan="4" class="text-muted">No students.</td></tr>'}
  </tbody></table></div>
  <div class="section-label"><span>Payment history</span></div>
  ${pays.length ? `<div class="tcard"><table class="table"><thead><tr><th>Date</th><th>Student</th><th>Method</th><th>Note</th><th>Amount</th><th></th></tr></thead><tbody>
  ${pays.map(p => `<tr><td>${fmtDate(p.date)}</td><td>${esc(student(p.studentId)?.name || 'Deleted student')}</td><td>${esc(p.method)}</td><td class="text-muted">${esc(p.note)}</td><td><b>${money(p.amount)}</b></td>
  <td class="text-end"><span class="d-inline-flex gap-1"><button class="mini" title="Edit" data-act="edit-payment" data-id="${p.id}"><i class="bi bi-pencil"></i></button><button class="mini mini-del" title="Delete payment" data-act="del-payment" data-id="${p.id}"><i class="bi bi-trash"></i></button></span></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><i class="bi bi-wallet2"></i>No payments recorded yet.</div>'}`;
};

views.library = () => {
  if (ui.libCourse !== 'all' && !course(ui.libCourse)) ui.libCourse = 'all';
  const list = db.materials.filter(m => ui.libCourse === 'all' || m.courseId === ui.libCourse).sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
  return `
  <div class="page-head"><h1 class="hero">Lessons library</h1><button class="btn-pill" data-act="add-lesson"><i class="bi bi-plus-lg"></i> New lesson</button></div>
  <div class="chips mb-3"><button class="chip ${ui.libCourse === 'all' ? 'active' : ''}" data-act="lib-filter" data-id="all"><span class="ci"><i class="bi bi-grid"></i></span>All</button>
  ${db.courses.map(c => `<button class="chip ${ui.libCourse === c.id ? 'active' : ''}" data-act="lib-filter" data-id="${c.id}"><span class="ci"><i class="bi ${gradeIcon(c.grade)}"></i></span>${esc(cname(c))} · ${esc(c.grade)}</button>`).join('')}</div>
  ${list.length ? `<div class="grid-cards">${list.map(m => { const c = course(m.courseId); const nPdf = m.files.filter(f => f.type === 'application/pdf').length, nImg = m.files.length - nPdf; return `
    <div class="ccard bg-${c?.color || 'lilac'}" role="button" tabindex="0" data-act="present" data-id="${m.id}">
      <div class="top"><span class="cat"><span class="ico"><i class="bi bi-journal-text"></i></span>${esc(c ? c.title + ' · ' + c.grade : 'No course')}</span>
        <span class="d-flex gap-1"><button class="mini" title="Edit lesson" data-act="edit-lesson" data-id="${m.id}"><i class="bi bi-pencil"></i></button>
        <button class="mini mini-del" title="Delete lesson" data-act="del-lesson" data-id="${m.id}"><i class="bi bi-trash"></i></button></span></div>
      <h3>${esc(m.title)}</h3>
      ${m.notes.trim() ? `<p class="snippet">${esc(m.notes)}</p>` : ''}
      <div class="foot"><span class="d-flex gap-2 flex-wrap">${nPdf ? `<span class="pill"><i class="bi bi-file-earmark-pdf"></i> ${nPdf}</span>` : ''}${nImg ? `<span class="pill"><i class="bi bi-image"></i> ${nImg}</span>` : ''}${m.notes.trim() ? '<span class="pill"><i class="bi bi-card-text"></i> Notes</span>' : ''}</span>
        <span class="pill play"><i class="bi bi-play-fill"></i> Open</span></div></div>`; }).join('')}</div>`
  : '<div class="empty"><i class="bi bi-folder2-open"></i>No lessons here yet. Add a lesson with notes, PDFs or images to explain from.</div>'}`;
};

views.settings = () => `
  <div class="page-head"><h1 class="hero">Settings</h1></div>
  <div class="row g-4"><div class="col-lg-6"><div class="tcard p-4">
    <h5 class="fw-medium mb-3">Profile</h5>
    <form id="profileForm" class="row g-3">
      <div class="col-12"><label class="form-label">Full name</label><input class="form-control" name="name" value="${esc(db.teacher.name)}" required></div>
      <div class="col-12"><label class="form-label">Your subject (specialty)</label><input class="form-control" name="subject" placeholder="e.g. Math, English, Physics" value="${esc(db.teacher.subject || '')}"></div>
      <div class="col-12"><label class="form-label">Your Zoom meeting link</label><input class="form-control" name="zoom" placeholder="https://zoom.us/j/1234567890" value="${esc(db.teacher.zoom || '')}"><div class="form-text">Optional. If you leave it empty, Manara creates a free private online room for every lesson (no account needed, works any time). If you fill it, that Zoom link is used instead.</div>
        <button type="button" class="btn-pill btn-soft btn-sm mt-2" data-act="make-links"><i class="bi bi-magic"></i> Create meeting links for all upcoming lessons</button>${linkSummary()}</div>
      <div class="col-12"><label class="form-label">Phone country code (for WhatsApp)</label><input class="form-control" name="cc" maxlength="4" placeholder="20" value="${esc(db.teacher.cc || '20')}"></div>
      <div class="col-12"><label class="form-label">InstaPay username</label><div class="input-group ltr"><input class="form-control" name="instapay" placeholder="username" value="${esc(db.teacher.instapay || '')}" autocomplete="off"><span class="input-group-text">@instapay</span></div></div>
      <div class="col-12"><label class="form-label">InstaPay payment link (optional)</label><input class="form-control" name="instapayLink" placeholder="https://ipn.eg/..." value="${esc(db.teacher.instapayLink || '')}"><div class="form-text">Create it in the InstaPay app (payment link), so students can open it directly. Shown to your students with your username.</div></div>
      <div class="col-12"><label class="form-label">Vodafone Cash number</label><input class="form-control" name="vodafone" type="tel" placeholder="01XXXXXXXXX" value="${esc(db.teacher.vodafone || '')}"></div>
      <div class="col-12"><label class="form-label">Email</label><input class="form-control" type="email" name="email" value="${esc(db.teacher.email)}"></div>
      <div class="col-12"><label class="form-label">Currency symbol</label><input class="form-control" name="currency" maxlength="4" value="${esc(db.teacher.currency)}"></div>
      <div class="col-12"><button class="btn-pill">Save profile</button></div></form></div>${pwCard()}${langCard()}</div>
  <div class="col-lg-6"><div class="tcard p-4">
    <h5 class="fw-medium mb-3">Your data</h5>
    <div class="data-box"><i class="bi bi-file-earmark-spreadsheet"></i><div><b>Download Excel report</b><p>A readable file you can open in Excel: students, courses, lessons, attendance and payments, each on its own sheet. Good for printing or sharing.</p>
      <button class="btn-pill" data-act="export-xls"><i class="bi bi-download"></i> Download report</button></div></div>
    <div class="data-box"><i class="bi bi-shield-check"></i><div><b>Backup &amp; restore</b><p>Everything is saved only on this computer's browser. (Backups include lessons and notes, but not the attached PDFs and images.) Save a backup file now and then, so you can bring your data back if you change computer or clear your browser.</p>
      <div class="d-flex flex-wrap gap-2"><button class="btn-pill btn-soft" data-act="export"><i class="bi bi-cloud-arrow-down"></i> Save backup file</button>
      <label class="btn-pill btn-soft mb-0" style="cursor:pointer"><i class="bi bi-cloud-arrow-up"></i> Restore from backup<input type="file" id="importFile" accept="application/json,.json" hidden></label></div></div></div>
    <div class="data-box"><i class="bi bi-exclamation-triangle"></i><div><b>Start over</b><p>Remove the sample data, or put it back.</p>
      <div class="d-flex flex-wrap gap-2"><button class="btn-pill btn-soft" data-act="reset"><i class="bi bi-arrow-counterclockwise"></i> Load sample data</button>
      <button class="btn-danger-soft" data-act="clear"><i class="bi bi-trash"></i> Delete everything</button></div></div></div></div></div></div></div>`;

/* ---------- Right panel ---------- */
function renderPanel() {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) months.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
  const data = months.map(d => {
    const segs = db.courses.map(c => ({ c, h: db.sessions.filter(x => x.status === 'done' && x.courseId === c.id && parse(x.date).getFullYear() === d.getFullYear() && parse(x.date).getMonth() === d.getMonth()).reduce((a, x) => a + x.duration / 60, 0) })).filter(s => s.h > 0);
    return { d, segs, total: segs.reduce((a, s) => a + s.h, 0) };
  });
  const max = Math.max(1, ...data.map(x => x.total));
  const cur = hoursInMonth(now.getFullYear(), now.getMonth());
  const recent = [...db.payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const owe = db.students.map(st => ({ st, due: balance(st.id), k: payState(st.id).k })).filter(o => o.due > 0.005 && (o.k === 'unpaid' || o.k === 'partial')).sort((a, b) => b.due - a.due).slice(0, 3);
  const t = db.teacher;
  $('#panel').innerHTML = `
    <div class="panel-top"></div>
    <div class="profile"><div class="avatar avatar-xl mx-auto c2">${esc(initials(t.name))}</div><h4>${esc(t.name)}</h4><small>${esc(t.subject ? t.subject + ' teacher' : 'Private tutor')}</small>${IS_DEMO ? '<div class="mt-2"><span class="pill demo-pill">Demo workspace</span></div>' : ''}</div>
    <button class="friends" data-view="students"><i class="bi bi-person-circle fs-5"></i><span><b>${db.students.length}</b> &nbsp;Students</span>${stack(db.students.map(s => s.id))}<i class="bi bi-chevron-right ms-2"></i></button>
    <div class="act"><div class="d-flex justify-content-between"><small>Teaching hours</small><small class="text-muted">Last 6 months</small></div>
      <div class="big">${Math.round(cur * 10) / 10}h <span class="pill">${cur >= 8 ? '👍 Great result!' : cur > 0 ? '💪 Keep going' : 'No lessons yet'}</span></div>
      <div class="chart">${data.map((x, i) => `<div class="col ${i === data.length - 1 ? 'cur' : ''}" title="${Math.round(x.total * 10) / 10}h"><div class="stackbar" style="height:${Math.max(4, x.total / max * 100)}%">${x.segs.map(s => `<div style="background:var(--${s.c.color}-d);flex:${s.h}" title="${esc(s.c.title)}: ${s.h}h"></div>`).join('')}</div><span>${x.d.toLocaleDateString(LOC, { month: 'short' })}</span></div>`).join('')}</div></div>
    <h6>Recent payments</h6>
    ${recent.length ? recent.map(p => { const st = student(p.studentId); return `<button class="rp-row rp-btn" data-act="edit-payment" data-id="${p.id}" title="Payment details">${st ? avatar(st) : ''}<span class="rp-name">${esc(st?.name || 'Deleted student')}<small>${fmtDate(p.date)} · ${esc(p.method)}</small></span><b>${money(p.amount)}</b></button>`; }).join('') : '<div class="rp-empty">No payments recorded yet.</div>'}
    <h6 class="mt-3">Needs attention</h6>
    ${owe.length ? owe.map(({ st, due, k }) => `<button class="rp-row rp-btn" data-act="add-payment" data-sid="${st.id}" title="Record a payment">${avatar(st)}<span class="rp-name">${esc(st.name)}<small>${k === 'partial' ? 'Partly paid' : 'Not paid yet'}</small></span><b class="rp-due">${money(due)}</b></button>`).join('') : '<div class="rp-empty">Everyone is paid up ✓</div>'}`;
  const sa = $('#sideAvatar'); sa.textContent = initials(t.name); sa.className = 'avatar avatar-lg c2';
}

/* ---------- Forms ---------- */
const courseOpts = () => db.courses.map(c => [c.id, c.title]);
const studentOpts = () => db.students.map(s => [s.id, s.name]);

function courseForm(id) {
  const c = id ? course(id) : { title: '', grade: 'Grade 10', price: 400, color: 'pink', students: [] };
  openForm({
    title: id ? 'Edit course' : 'New course',
    fields: [
      { name: 'title', label: 'Course / subject name', value: c.title, required: true },
      { name: 'group', label: 'Group name (optional, e.g. Group A)', value: c.group || '' },
      { name: 'grade', label: 'Grade', type: 'select', options: GRADES, value: c.grade, col: 6 },
      { name: 'price', label: `Price per month (${db.teacher.currency})`, type: 'number', min: 0, step: '1', value: c.price, col: 6 },
      { name: 'color', label: 'Card colour', type: 'color', value: c.color },
      { name: 'students', label: 'Enrolled students', type: 'multicheck', options: studentOpts(), value: c.students }
    ],
    onSubmit: d => { d.price = Number(d.price) || 0; if (id) Object.assign(c, d); else db.courses.push({ id: uid(), ...d }); save(); toast('Course saved'); },
    onDelete: id ? () => { db.courses = db.courses.filter(x => x.id !== id); db.sessions = db.sessions.filter(x => x.courseId !== id); db.materials.filter(m => m.courseId === id).forEach(m => m.files.forEach(f => idb.del(f.id).catch(() => {}))); db.materials = db.materials.filter(m => m.courseId !== id); save(); } : null
  });
}

function studentForm(id) {
  const s = id ? student(id) : { name: '', grade: '', phone: '', email: '', parent: '', notes: '' };
  openForm({
    title: id ? 'Edit student' : 'Add student',
    fields: [
      { name: 'name', label: 'Full name', value: s.name, required: true },
      { name: 'grade', label: 'Grade', type: 'select', options: GRADES, value: GRADES.includes(s.grade) ? s.grade : 'Grade 10', col: 6 },
      { name: 'parent', label: 'Parent / guardian', value: s.parent, col: 6 },
      { name: 'phone', label: 'Phone', type: 'tel', value: s.phone, col: 6 },
      { name: 'email', label: 'Email', type: 'email', value: s.email, col: 6 },
      { name: 'openingBalance', label: `Previous balance owed (${db.teacher.currency})`, type: 'number', min: 0, step: '1', value: s.openingBalance || '', col: 12 },
      { name: 'username', label: 'Student login username', value: s.username || '', col: 6 },
      { name: 'password', label: s.passHash ? 'New password (empty = keep)' : 'Login password', value: '', col: 6 },
      { name: 'notes', label: 'Notes', type: 'textarea', value: s.notes }
    ],
    validate: d => {
      if (d.username && db.students.some(x => x.id !== id && (x.username || '').toLowerCase() === d.username.toLowerCase())) return 'That username is already used';
      if (d.username && !s.passHash && !d.password) return 'Set a password for this login';
      if (d.password && d.password.length < 4) return 'Password must be at least 4 characters';
      return '';
    },
    onSubmit: async d => {
      const pw = d.password; delete d.password; d.openingBalance = Math.max(0, Number(d.openingBalance) || 0); let rec = s;
      if (id) Object.assign(s, d); else { rec = { id: uid(), ...d }; db.students.push(rec); }
      if (!d.username) { delete rec.passHash; delete rec.salt; }
      else if (pw) { rec.salt = newSalt(); rec.passHash = await hashPw(pw, rec.salt); }
      save(); render(); toast('Student saved');
    },
    onDelete: id ? () => {
      db.students = db.students.filter(x => x.id !== id);
      db.courses.forEach(c => c.students = c.students.filter(x => x !== id));
      db.payments = db.payments.filter(p => p.studentId !== id); save();
    } : null
  });
  const row = $('#modalBody .row'), box = document.createElement('div'); box.className = 'col-12';
  box.innerHTML = id
    ? '<div class="pay-help"><div class="ph-line"><span>Charged <b>' + money(chargeFor(id)) + '</b></span><span>Paid so far <b>' + money(paidBy(id)) + '</b></span><span>Still owed <b>' + money(Math.max(0, balance(id))) + '</b></span></div><div class="mt-2">' + payBadge(id) + '</div><div class="ph-note">Lesson fees are added automatically for every month the student attends. Record payments from the Payments page.</div></div>'
    : '<div class="pay-help"><div class="ph-note mt-0">Leave <b>Previous balance</b> empty for a new student. Fill it if they already owe money from before you started using Manara. Monthly lesson fees are added automatically after each attended month.</div></div>';
  row.insertBefore(box, row.children[6]);
}

function sessionForm(id, date) {
  if (!db.courses.length) { toast('Create a course first'); return; }
  const x = id ? db.sessions.find(s => s.id === id) : { courseId: db.courses[0].id, date: date || ui.selDay || todayIso(), time: '16:00', duration: 60, location: db.teacher.zoom || newRoomLink(), notes: '', status: 'scheduled', attendance: {} };
  openForm({
    title: id ? 'Edit lesson' : 'Schedule lesson',
    fields: [
      { name: 'courseId', label: 'Course', type: 'select', options: courseOpts(), value: x.courseId },
      { name: 'date', label: 'Date', type: 'date', value: x.date, required: true, col: 4 },
      { name: 'time', label: 'Start time', type: 'time', value: x.time, required: true, col: 4 },
      { name: 'duration', label: 'Duration (min)', type: 'number', min: 15, step: '5', value: x.duration, col: 4 },
      { name: 'location', label: 'Meeting link or place', value: x.location, col: 8 },
      { name: 'status', label: 'Status', type: 'select', options: [['scheduled', 'Scheduled'], ['done', 'Completed'], ['cancelled', 'Cancelled']], value: x.status, col: 4 },
      { name: 'notes', label: 'Lesson notes / homework', type: 'textarea', value: x.notes }
    ],
    onSubmit: d => { d.duration = Number(d.duration) || 60; if (id) Object.assign(x, d); else db.sessions.push({ id: uid(), attendance: {}, ...d }); save(); toast('Lesson saved'); },
    onDelete: id ? () => { db.sessions = db.sessions.filter(s => s.id !== id); save(); } : null
  });
  const loc = $('[name="location"]');
  const tools = document.createElement('div'); tools.className = 'form-text d-flex flex-wrap gap-2 align-items-center';
  tools.innerHTML = '<button type="button" class="link-btn" id="locNew"><i class="bi bi-magic"></i> New free online room</button>' + (db.teacher.zoom ? '<button type="button" class="link-btn" id="locZoom"><i class="bi bi-camera-video"></i> Use my Zoom link</button>' : '');
  loc.parentElement.appendChild(tools);
  $('#locNew').onclick = () => { loc.value = newRoomLink(); };
  if ($('#locZoom')) $('#locZoom').onclick = () => { loc.value = db.teacher.zoom; };
}

function attendanceForm(id) {
  const x = db.sessions.find(s => s.id === id), c = course(x.courseId);
  $('#modalTitle').textContent = `Attendance · ${c.title}`;
  $('#modalBody').innerHTML = `<p class="text-muted small">${fmtDate(x.date)} · ${fmtTime(x.time)} · ${x.duration} min. Saving marks the lesson as completed; present students are billed the course's monthly fee for this month.</p>
    ${c.students.length ? c.students.map(sid => { const s = student(sid); if (!s) return ''; const v = x.attendance[sid] || 'p'; return `<div class="att-row">${avatar(s)}<span class="name">${esc(s.name)}</span><div class="att-btns btn-group">
      <input type="radio" class="btn-check" name="att_${sid}" id="p_${sid}" value="p" ${v === 'p' ? 'checked' : ''}><label class="btn p" for="p_${sid}">Present</label>
      <input type="radio" class="btn-check" name="att_${sid}" id="a_${sid}" value="a" ${v === 'a' ? 'checked' : ''}><label class="btn a" for="a_${sid}">Absent</label></div></div>`; }).join('') : '<div class="empty">No students enrolled in this course.</div>'}
    <label class="form-label mt-3">Lesson notes / homework</label><textarea class="form-control" rows="2" name="notes">${esc(x.notes)}</textarea>`;
  $('#modalFooter').innerHTML = `<button type="button" class="btn-danger-soft me-auto" id="mCancel">Cancel lesson</button><button type="button" class="btn-pill btn-soft" data-bs-dismiss="modal">Close</button><button type="submit" class="btn-pill">Complete lesson</button>`;
  $('#modalForm').onsubmit = e => {
    e.preventDefault();
    c.students.forEach(sid => { const r = $(`[name="att_${sid}"]:checked`); if (r) x.attendance[sid] = r.value; });
    x.notes = $('[name="notes"]').value; x.status = 'done'; save(); modal.hide(); render(); toast('Lesson completed');
  };
  $('#mCancel').onclick = () => { x.status = 'cancelled'; save(); modal.hide(); render(); toast('Lesson cancelled'); };
  modal.show();
}

function paymentForm(id, preSid) {
  if (!db.students.length) { toast('Add a student first'); return; }
  const p = id ? db.payments.find(x => x.id === id) : { studentId: (preSid && student(preSid)) ? preSid : db.students[0].id, amount: '', date: todayIso(), method: 'Cash', note: '' };
  openForm({
    title: id ? 'Edit payment' : 'Record payment',
    fields: [
      { name: 'studentId', label: 'Student', type: 'select', options: studentOpts(), value: p.studentId },
      { name: 'amount', label: `Amount (${db.teacher.currency})`, type: 'number', min: 0, step: '0.5', value: p.amount, required: true, col: 6 },
      { name: 'date', label: 'Date', type: 'date', value: p.date, required: true, col: 6 },
      { name: 'method', label: 'Method', type: 'select', options: ['Cash', 'InstaPay', 'Vodafone Cash', 'Bank transfer', 'Card', 'Other'], value: p.method, col: 6 },
      { name: 'note', label: 'Note', value: p.note, col: 6 }
    ],
    onSubmit: d => { d.amount = Number(d.amount) || 0; if (id) Object.assign(p, d); else db.payments.push({ id: uid(), ...d }); save(); toast('Payment saved'); },
    onDelete: id ? () => { db.payments = db.payments.filter(x => x.id !== id); save(); } : null
  });

  /* Helper under Amount/Date: shows what the student owes, quick "full / half" buttons,
     and tells you live whether this payment will be partial or full. */
  const row = $('#modalBody .row'), sel = $('[name="studentId"]'), amt = $('[name="amount"]');
  const box = document.createElement('div'); box.className = 'col-12'; box.innerHTML = '<div class="pay-help" id="payHelp"></div>';
  row.insertBefore(box, row.children[3]);
  const round = n => Math.round(n * 100) / 100;
  const dueNow = () => { const sid = sel.value; const own = id && p.studentId === sid ? Number(p.amount) || 0 : 0; return round(chargeFor(sid) - (paidBy(sid) - own)); };
  const result = () => {
    const el = $('#payResult'), v = Number(amt.value), due = dueNow();
    if (!amt.value || !(v > 0)) { el.hidden = true; return; }
    const left = round(due - v); el.hidden = false;
    if (due <= 0) { el.className = 'ph-result ps-credit'; el.textContent = 'Nothing was owed, so this is kept as credit (' + money(v) + ').'; }
    else if (left > 0) { el.className = 'ph-result ps-partial'; el.textContent = 'Partial payment · ' + money(left) + ' will still be owed.'; }
    else if (left === 0) { el.className = 'ph-result ps-paid'; el.textContent = 'Full payment · the balance will be settled ✓'; }
    else { el.className = 'ph-result ps-credit'; el.textContent = 'Overpayment · ' + money(-left) + ' will be kept as credit.'; }
  };
  const help = () => {
    const sid = sel.value, due = dueNow(), charged = chargeFor(sid), paid = round(charged - due);
    $('#payHelp').innerHTML = '<div class="ph-line"><span>Charged <b>' + money(charged) + '</b></span><span>Paid so far <b>' + money(paid) + '</b></span><span>Still owed <b>' + money(Math.max(0, due)) + '</b></span></div>'
      + (due > 0 ? '<div class="ph-btns"><button type="button" data-f="' + due + '">Full balance · ' + money(due) + '</button><button type="button" data-f="' + round(due / 2) + '">Half · ' + money(round(due / 2)) + '</button></div>' : '<div class="ph-note">This student has nothing to pay right now.</div>')
      + '<div class="ph-result" id="payResult" hidden></div>';
    $$('#payHelp [data-f]').forEach(b => b.onclick = () => { amt.value = b.dataset.f; result(); });
    result();
  };
  sel.addEventListener('change', help); amt.addEventListener('input', result); help();
}

/* ---------- Render & events ---------- */
function render() {
  if (!session) return;
  const viewChanged = ui.view !== ui._last; ui._last = ui.view;
  if (isStudent() && !studentViews[ui.view]) ui.view = 'home';
  if (!isStudent() && !views[ui.view]) ui.view = 'home';
  if (!location.hash.startsWith('#present/') && location.hash.slice(1) !== ui.view) location.hash = ui.view;
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === ui.view));
  $$('.more-btn').forEach(b => b.classList.toggle('active', ['courses', 'settings'].includes(ui.view)));
  if (isStudent()) { $('#view').innerHTML = studentViews[ui.view](); renderStudentPanel(); $('#dueDot').hidden = true; bindPwForm(); labelTables(); scrollFx(viewChanged); return; }
  $('#view').innerHTML = views[ui.view]();
  renderPanel();
  const due = db.students.some(s => balance(s.id) > 0.005) || db.reports.some(r => r.status === 'pending');
  $('#dueDot').hidden = !due;
  if (ui.view === 'settings') { bindSettings(); bindPwForm(); }
  initCarousel();
  labelTables();
  scrollFx(viewChanged);
  const s = $('#search');
  if (s) s.oninput = e => { ui.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#search'); n.focus(); n.setSelectionRange(pos, pos); };
}

const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
modalEl.addEventListener('hidden.bs.modal', () => $('.modal-dialog', modalEl).classList.remove('modal-lg'));

function deleteLesson(id) {
  const m = db.materials.find(x => x.id === id); if (!m) return;
  if (!confirm(`Delete the lesson "${m.title}" and all its notes and files?`)) return;
  m.files.forEach(f => idb.del(f.id).catch(() => {}));
  db.materials = db.materials.filter(x => x.id !== id);
  save(); render(); toast('Lesson deleted');
}

function deleteSession(id) {
  const x = db.sessions.find(v => v.id === id); if (!x) return;
  if (!confirm('Delete this scheduled session on ' + fmtDate(x.date) + ' at ' + fmtTime(x.time) + '? This cannot be undone.')) return;
  db.sessions = db.sessions.filter(v => v.id !== id); save(); render(); toast('Deleted');
}
function deletePayment(id) {
  const p = db.payments.find(v => v.id === id); if (!p) return;
  if (!confirm('Delete this payment of ' + money(p.amount) + '? The student balance will be recalculated. This cannot be undone.')) return;
  db.payments = db.payments.filter(v => v.id !== id); save(); render(); toast('Deleted');
}

function deleteStudent(id) {
  const st = student(id); if (!st) return;
  const np = db.payments.filter(p => p.studentId === id).length;
  if (!confirm('Delete the student "' + st.name + '"' + (np ? ' and ' + np + ' recorded payment' + (np === 1 ? '' : 's') : '') + '? They are removed from all courses. This cannot be undone.')) return;
  db.students = db.students.filter(x => x.id !== id);
  db.courses.forEach(c => { c.students = c.students.filter(x => x !== id); });
  db.sessions.forEach(x => { if (x.attendance) delete x.attendance[id]; });
  db.payments = db.payments.filter(p => p.studentId !== id);
  db.reports = (db.reports || []).filter(r => r.studentId !== id);
  if (ui.sGroup !== 'all' && !course(ui.sGroup)) ui.sGroup = 'all';
  save(); render(); toast('Student deleted');
}

function deleteCourse(id) {
  const c = course(id); if (!c) return;
  const nl = db.materials.filter(m => m.courseId === id).length, ns = db.sessions.filter(x => x.courseId === id).length;
  if (!confirm('Delete the course "' + c.title + '"' + (nl || ns ? ' with its ' + (nl ? nl + ' lesson' + (nl === 1 ? '' : 's') : '') + (nl && ns ? ' and ' : '') + (ns ? ns + ' scheduled session' + (ns === 1 ? '' : 's') : '') : '') + '? Students are not deleted. This cannot be undone.')) return;
  db.materials.filter(m => m.courseId === id).forEach(m => m.files.forEach(f => idb.del(f.id).catch(() => {})));
  db.materials = db.materials.filter(m => m.courseId !== id); db.sessions = db.sessions.filter(x => x.courseId !== id); db.courses = db.courses.filter(x => x.id !== id);
  if (ui.libCourse === id) ui.libCourse = 'all';
  save(); render(); toast('Course deleted');
}

function lessonEditor(id) {
  if (!db.courses.length) { toast('Create a course first'); return; }
  const m = id ? db.materials.find(x => x.id === id) : { title: '', courseId: course(ui.libCourse) ? ui.libCourse : db.courses[0].id, notes: '', files: [] };
  let files = [...m.files]; const added = new Map(), removed = [];
  $('.modal-dialog', modalEl).classList.add('modal-lg');
  $('#modalTitle').textContent = id ? 'Edit lesson' : 'New lesson';
  $('#modalBody').innerHTML = `<div class="row g-3">
    <div class="col-md-7"><label class="form-label">Lesson title</label><input class="form-control" name="title" value="${esc(m.title)}" placeholder="e.g. Solving linear equations" required></div>
    <div class="col-md-5"><label class="form-label">Course</label><select class="form-select" name="courseId">${db.courses.map(c => `<option value="${c.id}" ${c.id === m.courseId ? 'selected' : ''}>${esc(cname(c))} · ${esc(c.grade)}</option>`).join('')}</select></div>
    <div class="col-12"><label class="form-label">Notes (what you want to explain, steps, homework)</label><textarea class="form-control" name="notes" rows="6">${esc(m.notes)}</textarea></div>
    <div class="col-12"><label class="form-label">PDFs and images</label>
      <label class="dropzone" id="dz"><i class="bi bi-cloud-arrow-up"></i><b>Click to choose files</b><span>or drag them here · PDF, JPG, PNG (up to 50 MB each)</span>
      <input type="file" id="fileIn" accept="application/pdf,image/*" multiple hidden></label>
      <div id="fileList" class="mt-2"></div></div>
    <div class="col-12"><label class="form-check"><input class="form-check-input" type="checkbox" name="allowDownload" ${m.allowDownload ? 'checked' : ''}> <span>Let students download and print these files</span></label></div></div>`;
  enhanceSelects($('#modalBody'));
  $('#modalFooter').innerHTML = `${id ? '<button type="button" class="btn-danger-soft me-auto" id="mDel"><i class="bi bi-trash"></i> Delete</button>' : ''}<button type="button" class="btn-pill btn-soft" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn-pill">Save lesson</button>`;
  const drawFiles = () => {
    $('#fileList').innerHTML = files.map(f => `<div class="file-row"><i class="bi ${f.type === 'application/pdf' ? 'bi-file-earmark-pdf' : 'bi-image'}"></i><span class="fn">${esc(f.name)}</span><small>${fmtSize(f.size)}</small><button type="button" class="mini" data-rm="${f.id}" title="Remove"><i class="bi bi-x-lg"></i></button></div>`).join('');
    $$('[data-rm]', $('#fileList')).forEach(b => b.onclick = () => { const fid = b.dataset.rm; files = files.filter(f => f.id !== fid); if (added.has(fid)) added.delete(fid); else removed.push(fid); drawFiles(); });
  };
  const addFiles = list => [...list].forEach(f => {
    if (f.type !== 'application/pdf' && !f.type.startsWith('image/')) { toast(f.name + ': only PDF and images are supported'); return; }
    if (f.size > 52428800) { toast(f.name + ' is larger than 50 MB'); return; }
    const fid = uid() + uid(); added.set(fid, f); files.push({ id: fid, name: f.name, type: f.type, size: f.size });
  });
  $('#fileIn').onchange = e => { addFiles(e.target.files); e.target.value = ''; drawFiles(); };
  const dz = $('#dz');
  ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => { addFiles(e.dataTransfer.files); drawFiles(); });
  drawFiles();
  $('#modalForm').onsubmit = async e => {
    e.preventDefault();
    const t = $('[name="title"]'); if (!t.value.trim()) { t.classList.add('is-invalid'); return; }
    try {
      for (const [fid, blob] of added) await idb.put(fid, blob);
      for (const fid of removed) await idb.del(fid);
    } catch { toast('Could not store the files in this browser'); return; }
    Object.assign(m, { title: t.value.trim(), courseId: $('[name="courseId"]').value, notes: $('[name="notes"]').value, files, updated: todayIso(), allowDownload: $('[name="allowDownload"]').checked });
    if (!id) db.materials.push({ id: uid(), ...m });
    save(); modal.hide(); render(); toast('Lesson saved');
  };
  if (id) $('#mDel').onclick = () => { if (confirm('Delete this lesson and its files?')) { m.files.forEach(f => idb.del(f.id).catch(() => {})); db.materials = db.materials.filter(x => x.id !== id); save(); modal.hide(); render(); toast('Deleted'); } };
  modal.show();
}

/* ---------- Presenter: open a lesson full-screen and explain from it ---------- */
const pr = { m: null, items: [], i: 0, urls: [], docs: [], zoom: false, z: 1, fit: 'width', io: null, pio: null, tok: 0, bt: 0, pv: null, scale: 1, raf: 0 };
const PDF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER;
const canSave = () => !isStudent() || !!pr.m?.allowDownload;

function resetPresenter() {
  pr.bt++; pr.pio?.disconnect(); pr.pio = null; pr.pv = null; pr.io?.disconnect(); pr.io = null;
  pr.urls.forEach(u => URL.revokeObjectURL(u)); pr.urls = [];
  pr.docs.forEach(d => { try { d.destroy(); } catch { /* ignore */ } }); pr.docs = [];
  pr.items = [];
}

async function present(id) {
  const m = db.materials.find(x => x.id === id); if (!m) return;
  resetPresenter(); const tok = ++pr.tok;
  pr.m = m; pr.i = 0; pr.zoom = false; pr.z = 1; pr.fit = 'width';
  const pe = $('#presenter'); pe.hidden = false; pe.classList.remove('focus'); document.documentElement.classList.add('presenting');
  $('#prEditBtn').hidden = $('#prDelBtn').hidden = isStudent();
  $('#prStage').innerHTML = '<div class="pr-msg">Loading…</div>'; $('#prList').innerHTML = '';
  if (m.notes.trim()) pr.items.push({ kind: 'notes', name: 'Notes', text: m.notes });
  for (const f of m.files) {
    let blob = null; try { blob = await idb.get(f.id); } catch { /* ignore */ }
    if (!blob && /^sample-/.test(f.id)) { blob = await sampleBlob(f.id); if (blob) idb.put(f.id, blob).catch(() => {}); }
    if (tok !== pr.tok) return;
    if (f.type === 'application/pdf') await ensurePdfJs();
    if (!blob) { pr.items.push({ kind: 'missing', name: f.name }); continue; }
    if (f.type === 'application/pdf' && window.pdfjsLib) {
      try {
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        if (tok !== pr.tok) { doc.destroy(); return; }
        pr.docs.push(doc);
        for (let n = 1; n <= doc.numPages; n++) pr.items.push({ kind: 'page', doc, num: n, name: f.name, first: n === 1, pages: doc.numPages, blob });
        continue;
      } catch { /* fall back to the browser's PDF viewer below */ }
    }
    const url = URL.createObjectURL(blob); pr.urls.push(url);
    pr.items.push({ kind: f.type === 'application/pdf' ? 'pdf' : 'img', name: f.name, url, blob });
  }
  if (tok !== pr.tok) return;
  drawList(); drawPresenter();
}

function drawList() {
  const list = $('#prList'); let html = '';
  pr.items.forEach((x, i) => {
    if (x.kind === 'page' && x.first) html += '<div class="pr-group" title="' + esc(x.name) + '"><i class="bi bi-file-earmark-pdf"></i> ' + esc(x.name) + ' · ' + x.pages + ' pages</div>';
    const thumb = x.kind === 'img' ? '<img src="' + x.url + '" alt="">'
      : x.kind === 'page' ? '<canvas class="pr-thumb" data-i="' + i + '"></canvas>'
      : '<span class="pr-ico"><i class="bi ' + (x.kind === 'pdf' ? 'bi-file-earmark-pdf' : x.kind === 'notes' ? 'bi-card-text' : 'bi-exclamation-triangle') + '"></i></span>';
    html += '<button class="pr-item" data-i="' + i + '">' + thumb + '<span class="nm">' + (x.kind === 'page' ? 'Page ' + x.num : esc(x.name)) + '</span></button>';
  });
  list.innerHTML = html;
  $$('.pr-item', list).forEach(b => b.onclick = () => goTo(Number(b.dataset.i)));
  if (window.IntersectionObserver) {
    pr.io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { pr.io.unobserve(en.target); renderThumb(en.target); } }), { root: list, rootMargin: '400px' });
    $$('canvas.pr-thumb', list).forEach(c => pr.io.observe(c));
  }
}
async function renderThumb(cv) {
  const it = pr.items[Number(cv.dataset.i)]; if (!it) return;
  try {
    const page = await it.doc.getPage(it.num), v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 160 / v0.width });
    cv.width = vp.width; cv.height = vp.height; cv.style.aspectRatio = vp.width + '/' + vp.height;
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
  } catch { /* ignore */ }
}

/* ----- toolbar (floating pill) ----- */
function pillHtml(kind) {
  const it = pr.items[pr.i], save = canSave(), full = $('#presenter').classList.contains('focus');
  const btn = (id, icon, title) => '<button type="button" id="' + id + '" title="' + title + '"><i class="bi ' + icon + '"></i></button>';
  let h = '<div class="pr-zoom">';
  if (kind === 'pdf') {
    h += btn('zOut', 'bi-dash-lg', 'Zoom out') + '<span id="zVal">' + Math.round(pr.z * 100) + '%</span>' + btn('zIn', 'bi-plus-lg', 'Zoom in') + '<span class="sep"></span>'
      + btn('zW', 'bi-arrow-left-right', 'Fit to width') + btn('zP', 'bi-file-earmark', 'Fit whole page') + '<span class="sep"></span>'
      + '<input id="pgIn" type="number" min="1" max="' + (it?.pages || 1) + '" value="' + (it?.num || 1) + '" title="Go to page"><span class="pg-of">/ ' + (it?.pages || 1) + '</span><span class="sep"></span>';
  }
  h += btn('fcBtn', full ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen', full ? 'Exit full screen (Esc)' : 'Full screen');
  if (save) h += btn('dlBtn', 'bi-download', 'Download the file') + (kind === 'pdf' ? btn('ptBtn', 'bi-printer', 'Print') : '');
  return h + '</div>';
}
function curBlobItem() { return pr.items[pr.i]; }
function downloadCurrent() {
  const it = curBlobItem(); if (!it?.blob) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(it.blob); a.download = it.name || 'file'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Downloading ' + (it.name || 'file'));
}
function printCurrent() {
  const it = curBlobItem(); if (!it?.blob) return;
  const url = URL.createObjectURL(it.blob), f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden'; f.src = url; document.body.appendChild(f);
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { toast('Could not open the print dialog'); } setTimeout(() => { f.remove(); URL.revokeObjectURL(url); }, 120000); };
}
function setFocus(on) {
  const p = $('#presenter'); p.classList.toggle('focus', on);
  if (on) p.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const b = $('#fcBtn'); if (b) { b.innerHTML = '<i class="bi ' + (on ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen') + '"></i>'; b.title = on ? 'Exit full screen (Esc)' : 'Full screen'; }
  setTimeout(relayout, 200);
}
function bindPill(kind) {
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
  on('fcBtn', () => setFocus(!$('#presenter').classList.contains('focus')));
  on('dlBtn', downloadCurrent); on('ptBtn', printCurrent);
  if (kind !== 'pdf') return;
  const setZ = z => { const n = curPageNum(); pr.z = Math.min(4, Math.max(0.4, z)); $('#zVal').textContent = Math.round(pr.z * 100) + '%'; layoutPages(); scrollToPage(n, false); };
  on('zIn', () => setZ(pr.z * 1.25)); on('zOut', () => setZ(pr.z / 1.25));
  on('zW', () => { pr.fit = 'width'; setZ(1); }); on('zP', () => { pr.fit = 'page'; setZ(1); });
  const pi = $('#pgIn');
  pi.onchange = () => { const n = Math.min(pr.pv.N, Math.max(1, Math.round(Number(pi.value) || 1))); pi.value = n; stepTo(pr.pv.first + n - 1, false); };
  pi.onkeydown = e => e.stopPropagation();
}

/* ----- continuous PDF view: all pages stacked, scroll naturally ----- */
const curPageNum = () => { const it = pr.items[pr.i]; return it?.kind === 'page' ? it.num : 1; };
async function buildPdfStage(it) {
  const st = $('#prStage'), bt = ++pr.bt, doc = it.doc;
  st.innerHTML = '<div class="pr-msg">Loading pages…</div>';
  let sizes;
  try {
    const pages = await Promise.all(Array.from({ length: doc.numPages }, (_, k) => doc.getPage(k + 1)));
    sizes = pages.map(p => { const v = p.getViewport({ scale: 1 }); return [v.width, v.height]; });
  } catch { return; }
  if (bt !== pr.bt || $('#presenter').hidden) return;
  pr.pv = { doc, sizes, first: pr.items.findIndex(x => x.doc === doc), N: doc.numPages };
  st.innerHTML = '<div class="pr-scroll" id="prScroll" tabindex="0">' + sizes.map((_, k) => '<div class="pg" data-n="' + (k + 1) + '"><canvas></canvas></div>').join('') + '</div>' + pillHtml('pdf');
  bindPill('pdf');
  const sc = $('#prScroll');
  pr.pio = new IntersectionObserver(es => es.forEach(en => {
    const el = en.target;
    if (en.isIntersecting) renderPg(el);
    else { try { el._task?.cancel(); } catch { /* ignore */ } el.firstChild.width = 0; delete el.dataset.r; }
  }), { root: sc, rootMargin: '800px 0px' });
  layoutPages();
  let y1 = 0;
  const backToNotes = () => pr.pv && pr.i === pr.pv.first && pr.items[pr.pv.first - 1] && pr.items[pr.pv.first - 1].kind === 'notes' && sc.scrollTop <= 2;
  sc.addEventListener('wheel', e => { if (e.deltaY < 0 && backToNotes()) flowTo(pr.pv.first - 1, true); }, { passive: true });
  sc.addEventListener('touchstart', e => { y1 = e.touches[0].clientY; }, { passive: true });
  sc.addEventListener('touchmove', e => { if (e.touches[0].clientY - y1 > 45 && backToNotes()) { y1 = -1e9; flowTo(pr.pv.first - 1, true); } }, { passive: true });
  sc.onscroll = () => {
    if (pr.raf) return;
    pr.raf = requestAnimationFrame(() => {
      pr.raf = 0; if (!pr.pv) return;
      const pages = $$('.pg', sc), lim = sc.scrollTop + sc.clientHeight * 0.4; let n = pages.length;
      for (let k = 0; k < pages.length; k++) if (pages[k].offsetTop + pages[k].offsetHeight > lim) { n = k + 1; break; }
      const idx = pr.pv.first + n - 1; if (idx !== pr.i) { pr.i = idx; updateChrome(); }
    });
  };
  scrollToPage(it.num, false); sc.focus({ preventScroll: true });
}
function layoutPages() {
  const sc = $('#prScroll'); if (!sc || !pr.pv) return;
  const { sizes } = pr.pv, availW = sc.clientWidth - 40, availH = sc.clientHeight - 40;
  const maxW = Math.max(...sizes.map(z => z[0])), maxH = Math.max(...sizes.map(z => z[1]));
  const base = pr.fit === 'page' ? Math.min(availW / maxW, availH / maxH) : availW / maxW;
  pr.scale = Math.max(0.05, base * pr.z);
  pr.pio.disconnect();
  $$('.pg', sc).forEach((el, k) => {
    try { el._task?.cancel(); } catch { /* ignore */ }
    el.style.width = sizes[k][0] * pr.scale + 'px'; el.style.height = sizes[k][1] * pr.scale + 'px';
    el.firstChild.width = 0; delete el.dataset.r; pr.pio.observe(el);
  });
}
async function renderPg(el) {
  if (!pr.pv || el.dataset.r) return;
  const myScale = pr.scale, n = Number(el.dataset.n), cv = el.firstChild; el.dataset.r = '1';
  try {
    const page = await pr.pv.doc.getPage(n);
    if (myScale !== pr.scale) { delete el.dataset.r; return; }
    const vp = page.getViewport({ scale: myScale * Math.min(window.devicePixelRatio || 1, 2) });
    cv.width = vp.width; cv.height = vp.height;
    el._task = page.render({ canvasContext: cv.getContext('2d'), viewport: vp });
    await el._task.promise;
  } catch { delete el.dataset.r; }
}
function scrollToPage(n, smooth) {
  const sc = $('#prScroll'), el = sc && $('.pg[data-n="' + n + '"]', sc); if (!el) return;
  sc.scrollTo({ top: el.offsetTop - 14, behavior: smooth ? 'smooth' : 'auto' });
}
function relayout() { const sc = $('#prScroll'); if (!sc || $('#presenter').hidden) return; const n = curPageNum(); layoutPages(); scrollToPage(n, false); }

/* ----- chrome + stage ----- */
function updateChrome() {
  const m = pr.m, c = course(m.courseId), it = pr.items[pr.i];
  $('#prTitle').textContent = m.title; $('#prSub').textContent = (c ? c.title + ' · ' + c.grade : '') + (it && it.kind === 'page' ? ' · ' + it.name : '');
  $('#prCount').textContent = pr.items.length ? (pr.i + 1) + ' / ' + pr.items.length : '';
  $$('.pr-item', $('#prList')).forEach(b => b.classList.toggle('active', Number(b.dataset.i) === pr.i));
  $('.pr-item.active', $('#prList'))?.scrollIntoView({ block: 'nearest' });
  const pi = $('#pgIn'); if (pi && it?.kind === 'page' && document.activeElement !== pi) pi.value = it.num;
}
/* Turns plain lesson notes into a designed slide: Goal / Homework cards, numbered steps, bullets, headings. */
function renderNotes(text, color, title) {
  const lines = String(text).replace(/\r/g, '').split('\n'), blocks = [];
  let steps = null, bullets = null;
  const flush = () => { if (steps) { blocks.push({ t: 'steps', items: steps }); steps = null; } if (bullets) { blocks.push({ t: 'bullets', items: bullets }); bullets = null; } };
  lines.forEach(raw => {
    const l = raw.trim(); let m;
    if (!l) { flush(); return; }
    if ((m = l.match(/^(goals?|objectives?|aim)\s*:\s*(.*)$/i)) || (m = l.match(/^(الهدف|الأهداف)\s*:\s*(.*)$/))) { flush(); blocks.push({ t: 'goal', text: m[2].charAt(0).toUpperCase() + m[2].slice(1) }); }
    else if ((m = l.match(/^(homework|assignment|hw|task)\s*:\s*(.*)$/i)) || (m = l.match(/^(الواجب|واجب)\s*:\s*(.*)$/))) { flush(); blocks.push({ t: 'hw', text: m[2].charAt(0).toUpperCase() + m[2].slice(1) }); }
    else if ((m = l.match(/^(\d+)[.)]\s+(.*)$/))) { if (bullets) flush(); (steps = steps || []).push({ n: m[1], text: m[2] }); }
    else if ((m = l.match(/^[-•*]\s+(.*)$/))) { if (steps) flush(); (bullets = bullets || []).push(m[1]); }
    else if (/^[^.!?؟]{2,60}:$/.test(l)) { flush(); blocks.push({ t: 'h', text: l.replace(/:$/, '') }); }
    else { flush(); blocks.push({ t: 'p', text: l }); }
  });
  flush();
  let i = 1;
  const at = () => ' style="--i:' + (i++) + '"';
  const html = blocks.map(b => {
    if (b.t === 'goal') return '<div class="nt-card goal"' + at() + '><span class="nt-ico"><i class="bi bi-bullseye"></i></span><div><small>Goal</small><p dir="auto">' + esc(b.text) + '</p></div></div>';
    if (b.t === 'hw') return '<div class="nt-card hw"' + at() + '><span class="nt-ico"><i class="bi bi-journal-check"></i></span><div><small>Homework</small><p dir="auto">' + esc(b.text) + '</p></div></div>';
    if (b.t === 'steps') return '<ol class="nt-steps"' + at() + '>' + b.items.map(x => '<li><span class="nt-num">' + esc(x.n) + '</span><p dir="auto">' + esc(x.text) + '</p></li>').join('') + '</ol>';
    if (b.t === 'bullets') return '<ul class="nt-bullets"' + at() + '>' + b.items.map(x => '<li dir="auto">' + esc(x) + '</li>').join('') + '</ul>';
    if (b.t === 'h') return '<h3 class="nt-h"' + at() + ' dir="auto">' + esc(b.text) + '</h3>';
    return '<p class="nt-p"' + at() + ' dir="auto">' + esc(b.text) + '</p>';
  }).join('');
  return '<div class="nt" style="--nc:var(--' + color + '-d);--nb:var(--' + color + ')"><div class="nt-head"><span class="nt-chip"><i class="bi bi-journal-text"></i> Lesson notes</span><h2 class="nt-title" dir="auto">' + esc(title || '') + '</h2></div>' + html + '</div>';
}

let flowLock = 0;
function flowTo(i, atEnd) {
  if (Date.now() < flowLock || i < 0 || i >= pr.items.length) return;
  flowLock = Date.now() + 700; goTo(i);
  if (atEnd) setTimeout(() => { const n = $('.pr-stage>.nt'); if (n) n.scrollTop = n.scrollHeight; }, 60);
}
function bindNotesFlow(nt) {
  let y0 = 0;
  const atBottom = () => nt.scrollTop + nt.clientHeight >= nt.scrollHeight - 3;
  nt.addEventListener('wheel', e => { if (e.deltaY > 0 && atBottom() && pr.items[pr.i + 1]) flowTo(pr.i + 1); }, { passive: true });
  nt.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  nt.addEventListener('touchmove', e => { if (y0 - e.touches[0].clientY > 45 && atBottom() && pr.items[pr.i + 1]) { y0 = 1e9; flowTo(pr.i + 1); } }, { passive: true });
}
function drawPresenter() {
  const it = pr.items[pr.i], st = $('#prStage'); updateChrome();
  if (it?.kind === 'page') {
    if (pr.pv && pr.pv.doc === it.doc && $('#prScroll')) { scrollToPage(it.num, false); return; }
    buildPdfStage(it); return;
  }
  pr.bt++; pr.pio?.disconnect(); pr.pio = null; pr.pv = null;
  if (!it) {
    st.innerHTML = '<div class="pr-msg"><i class="bi bi-folder2-open"></i>This lesson has no notes or files yet.' + (isStudent() ? '' : '<br><button class="btn-pill mt-3" id="prEdit">Add content</button>') + '</div>';
    const eb = $('#prEdit'); if (eb) eb.onclick = () => { const id = pr.m.id; closePresenter(); lessonEditor(id); };
  }
  else if (it.kind === 'notes') { st.innerHTML = renderNotes(it.text, course(pr.m.courseId)?.color || 'lilac', pr.m.title); bindNotesFlow($('.pr-stage>.nt')); }
  else if (it.kind === 'pdf') st.innerHTML = '<iframe class="pr-pdf" src="' + it.url + '#view=FitH" title="' + esc(it.name) + '"></iframe>';
  else if (it.kind === 'img') {
    st.innerHTML = '<div class="pr-img ' + (pr.zoom ? 'zoom' : '') + '"><img src="' + it.url + '" alt="' + esc(it.name) + '" title="Click to zoom"></div>' + pillHtml('img');
    $('.pr-img img', st).onclick = () => { pr.zoom = !pr.zoom; $('.pr-img', st).classList.toggle('zoom', pr.zoom); };
    bindPill('img');
  }
  else st.innerHTML = '<div class="pr-msg"><i class="bi bi-exclamation-triangle"></i>This file is no longer available on this device.<br>Edit the lesson and upload it again.</div>';
}
function stepTo(i, smooth) {
  const it = pr.items[i]; if (!it) return;
  if (it.kind === 'page' && pr.pv && pr.pv.doc === it.doc) { pr.i = i; updateChrome(); scrollToPage(it.num, smooth); return; }
  goTo(i);
}
function goTo(i) {
  if (i < 0 || i >= pr.items.length) return;
  const it = pr.items[i], same = it.kind === 'page' && pr.pv && pr.pv.doc === it.doc;
  pr.i = i; if (!same) { pr.zoom = false; pr.z = 1; pr.fit = 'width'; }
  drawPresenter();
}
function stepPresenter(d) {
  if (!pr.items.length) return;
  const t = pr.i + d, it = pr.items[pr.i];
  if (it?.kind === 'page' && t >= 0 && t < pr.items.length && pr.items[t].doc === it.doc) { stepTo(t, true); return; }
  goTo((pr.i + d + pr.items.length) % pr.items.length);
}
function requestClosePresenter() { if (pr.fromUi && history.length > 1) { pr.fromUi = false; history.back(); } else closePresenter(); }
function closePresenter() {
  if (location.hash.startsWith('#present/')) { try { history.replaceState(null, '', '#' + ui.view); } catch (e) { location.hash = ui.view; } }
  pr.fromUi = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  pr.tok++; $('#presenter').hidden = true; $('#presenter').classList.remove('focus', 'show-list'); document.documentElement.classList.remove('presenting');
  $('#prStage').innerHTML = ''; $('#prList').innerHTML = ''; resetPresenter();
}
let prResize;
const prRedraw = () => { clearTimeout(prResize); prResize = setTimeout(relayout, 150); };
window.addEventListener('resize', prRedraw);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('#presenter').classList.contains('focus')) setFocus(false); else prRedraw(); });
$('#prClose').onclick = requestClosePresenter;
$('#prThumbs').onclick = () => $('#presenter').classList.toggle('show-list');
$('#prPrev').onclick = () => stepPresenter(-1);
$('#prNext').onclick = () => stepPresenter(1);
$('#prFull').onclick = () => { const p = $('#presenter'); if (document.fullscreenElement) document.exitFullscreen(); else p.requestFullscreen?.().catch(() => toast('Full screen is not available')); };
$('#prDelBtn').onclick = () => { const id = pr.m.id; if (!confirm(`Delete the lesson "${pr.m.title}" and all its notes and files?`)) return; closePresenter(); deleteLesson2(id); };
const deleteLesson2 = id => { const m = db.materials.find(x => x.id === id); if (!m) return; m.files.forEach(f => idb.del(f.id).catch(() => {})); db.materials = db.materials.filter(x => x.id !== id); save(); render(); toast('Lesson deleted'); };
$('#prEditBtn').onclick =() => { const id = pr.m.id; closePresenter(); lessonEditor(id); };
document.addEventListener('keydown', e => {
  if ($('#presenter').hidden) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') stepPresenter(1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') stepPresenter(-1);
  else if (e.key === 'Escape') { if ($('#presenter').classList.contains('focus')) setFocus(false); else if (!document.fullscreenElement) requestClosePresenter(); }
});

/* ---------- Invite students: copy the Zoom message or send it by WhatsApp ---------- */
function waNumber(phone) {
  const cc = db.teacher.cc || '20'; let d = String(phone || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  d = d.replace(/\D/g, '');
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0')) return cc + d.slice(1);
  return d.length >= 11 ? d : cc + d;
}
function shareForm(id) {
  const x = db.sessions.find(v => v.id === id), c = course(x.courseId);
  const link = isLink(x.location) ? x.location : (db.teacher.zoom || '');
  const msgEn = name => `Hello${name ? ' ' + name : ''} 👋\nYour ${c.title} lesson is on ${fmtDate(x.date)} at ${fmtTime(x.time)} (${x.duration} min).\n${link ? 'Join the online lesson: ' + link : 'Place: ' + (x.location || 'to be confirmed')}\nSee you soon! — ${db.teacher.name}`;
  const msgAr = name => `مرحبًا${name ? ' ' + name : ''} 👋
موعد حصة ${c.title}: ${fmtDate(x.date)} الساعة ${fmtTime(x.time)} (${x.duration} دقيقة).
${link ? 'رابط الحصة أونلاين: ' + link : 'المكان: ' + (x.location || 'سيتم تحديده')}
أراك قريبًا! — ${db.teacher.name}`;
  const msg = I18N.isAr ? msgAr : msgEn;
  $('#modalTitle').textContent = 'Send lesson invite';
  $('#modalBody').innerHTML = `${link ? '' : '<div class="alert alert-warning small rounded-4 border-0">This lesson has no meeting link yet.<br>Add your Zoom link in Settings, or let Manara create a free online room for this lesson.<div><button type="button" class="btn-pill btn-sm mt-2" id="shGen"><i class="bi bi-magic"></i> Generate meeting link</button></div></div>'}
    <label class="form-label">Message</label><textarea class="form-control" id="shMsg" rows="5">${esc(msg(''))}</textarea>
    <div class="d-flex flex-wrap gap-2 mt-2"><button type="button" class="btn-pill btn-soft" id="shCopy"><i class="bi bi-clipboard"></i> Copy message</button>${link ? `<button type="button" class="btn-pill btn-soft" id="shCopyLink"><i class="bi bi-link-45deg"></i> Copy link only</button>` : ''}</div>
    <label class="form-label mt-4">Send on WhatsApp to</label>
    ${c.students.length ? c.students.map(sid => student(sid)).filter(Boolean).map(s => `<div class="att-row">${avatar(s)}<span class="name">${esc(s.name)}<small class="d-block text-muted">${esc(s.phone || 'No phone number')}</small></span>${s.phone ? `<a class="btn-pill wa-btn" data-wa="${s.id}" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i> Send</a>` : ''}</div>`).join('') : '<div class="empty">No students are enrolled in this course.</div>'}`;
  $('#modalFooter').innerHTML = '<button type="button" class="btn-pill btn-soft" data-bs-dismiss="modal">Close</button>';
  $('#modalForm').onsubmit = e => e.preventDefault();
  const copy = t => navigator.clipboard.writeText(t).then(() => toast('Copied ✓'), () => { const a = $('#shMsg'); a.select(); document.execCommand('copy'); toast('Copied ✓'); });
  $('#shCopy').onclick = () => copy($('#shMsg').value);
  if ($('#shGen')) $('#shGen').onclick = () => {
    const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lesson';
    x.location = 'https://meet.jit.si/Manara-' + slug + '-' + uid() + uid(); save(); render(); shareForm(id); toast('Meeting link created');
  };
  if (link) $('#shCopyLink').onclick = () => copy(link);
  $$('[data-wa]').forEach(a => a.addEventListener('click', () => {
    const s = student(a.dataset.wa);
    const text = $('#shMsg').value.replace(I18N.isAr ? /^مرحبًا/ : /^Hello/, (I18N.isAr ? 'مرحبًا ' : 'Hello ') + s.name.split(' ')[0]);
    a.href = `https://wa.me/${waNumber(s.phone)}?text=${encodeURIComponent(text)}`;
  }));
  modal.show();
}

/** Builds an Excel-readable workbook (SpreadsheetML) with one tidy sheet per topic. */
function exportExcel() {
  const x = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cell = (v, st) => `<Cell${st ? ` ss:StyleID="${st}"` : ''}><Data ss:Type="${typeof v === 'number' ? 'Number' : 'String'}">${x(v)}</Data></Cell>`;
  const sheet = (name, head, rows, widths) => `<Worksheet ss:Name="${name}"><Table>${widths.map(w => `<Column ss:Width="${w}"/>`).join('')}<Row>${head.map(h => cell(h, 'h')).join('')}</Row>${rows.map(r => `<Row>${r.map(v => cell(v)).join('')}</Row>`).join('')}</Table></Worksheet>`;
  const cur = db.teacher.currency;
  const names = ids => ids.map(i => student(i)?.name).filter(Boolean).join(', ');
  const stuRows = db.students.map(s => { const p = payState(s.id); return [s.name, s.grade, s.parent, s.phone, s.email, db.courses.filter(c => c.students.includes(s.id)).map(c => c.title).join(', '), chargeFor(s.id), paidBy(s.id), Math.max(0, p.due), p.k === 'paid' ? 'Paid in full' : p.k === 'partial' ? 'Partly paid' : p.k === 'unpaid' ? 'Not paid' : p.k === 'credit' ? 'Paid extra' : 'No charges yet']; });
  const courseRows = db.courses.map(c => [c.title, c.grade, c.price, c.students.length, names(c.students)]);
  const lessonRows = sortSessions(db.sessions).map(l => { const c = course(l.courseId); const att = v => Object.entries(l.attendance).filter(([, a]) => a === v).map(([id]) => student(id)?.name).filter(Boolean).join(', '); return [fmtDate(l.date), fmtTime(l.time), c?.title || '', c?.grade || '', l.duration, l.location, { scheduled: 'Scheduled', done: 'Completed', cancelled: 'Cancelled' }[l.status], att('p'), att('a'), l.notes]; });
  const payRows = [...db.payments].sort((a, b) => b.date.localeCompare(a.date)).map(p => [fmtDate(p.date), student(p.studentId)?.name || '', Number(p.amount), p.method, p.note]);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#F2E9E4" ss:Pattern="Solid"/></Style></Styles>${
    sheet('Students', ['Student', 'Grade', 'Parent', 'Phone', 'Email', 'Courses', `Total charged (${cur})`, `Total paid (${cur})`, `Still to pay (${cur})`, 'Payment status'], stuRows, [130, 70, 110, 90, 170, 220, 100, 100, 100, 100]) +
    sheet('Courses', ['Course', 'Grade', `Monthly price (${cur})`, 'Number of students', 'Students'], courseRows, [170, 70, 110, 110, 300]) +
    sheet('Lessons', ['Date', 'Time', 'Course', 'Grade', 'Minutes', 'Location', 'Status', 'Present', 'Absent', 'Notes'], lessonRows, [100, 70, 170, 70, 60, 120, 80, 220, 160, 220]) +
    sheet('Payments', ['Date', 'Student', `Amount (${cur})`, 'Method', 'Note'], payRows, [100, 140, 90, 110, 220])
  }</Workbook>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + xml], { type: 'application/vnd.ms-excel' }));
  a.download = `Manara-report-${todayIso()}.xls`; a.click(); URL.revokeObjectURL(a.href);
  toast('Report downloaded');
}

/* ---------- Scroll animations: parts fade/slide in as they enter the screen ---------- */
/* Tables become cards on phones: every cell gets a label taken from its column header */
function labelTables() {
  $$('.table').forEach(t => {
    const heads = $$('thead th', t).map(th => I18N.tr(th.textContent.trim()));
    $$('tbody tr', t).forEach(tr => [...tr.children].forEach((td, i) => td.setAttribute('data-label', heads[i] || '')));
  });
}
let fxIO = null;
const FX_SEL = '.home-head,.page-head,.brief,.cal,.section-label,.stat,.ccard,.lesson,.tl2-row,.ring-card,.tcard,.pm,.report-row,.empty,.pay-alert,.filter-row,.act,.profile,.rp-row,.hs-week .wk-row,.stackbar';
const FX_COUNT = '.brief-num,.stat b,.ring b';
function countUp(el) {
  const txt = el.dataset.final, m = txt.match(/(\d[\d,]*)(\.\d+)?/); if (!m) return;
  const target = parseFloat(m[0].replace(/,/g, '')), dec = m[2] ? m[2].length - 1 : 0, pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length), t0 = performance.now(), dur = 950;
  const fmt = v => v.toLocaleString(LOC, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? pre + fmt(target * e) + post : txt; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function ringUp(el) {
  const target = parseFloat(el.dataset.p) || 0, label = el.querySelector('b'), t0 = performance.now(), dur = 1100;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = target * e; el.style.setProperty('--p', v.toFixed(1)); if (label) label.textContent = Math.round(v) + '%'; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function scrollFx(animate) {
  if (fxIO) { fxIO.disconnect(); fxIO = null; }
  if (!animate || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pv = $('#view'); if (pv) { pv.style.animation = 'none'; void pv.offsetWidth; pv.style.animation = ''; }
  const roots = [$('#view'), $('#panel')].filter(Boolean);
  const targets = [];
  roots.forEach(r => $$(FX_SEL, r).forEach(el => {
    const idx = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty('--d', Math.min(idx, 8) * 70 + 'ms'); el.classList.add('reveal'); targets.push(el);
  }));
  roots.forEach(r => $$(FX_COUNT, r).forEach(el => { if (el.closest('.empty')) return; el.dataset.final = el.textContent; if (/\d/.test(el.textContent)) { if (el.closest('.ring')) return; el.textContent = el.textContent.replace(/\d[\d,]*(\.\d+)?/, '0'); el.dataset.fx = 'count'; targets.push(el); } }));
  roots.forEach(r => $$('.ring:not(.empty)', r).forEach(el => { el.dataset.p = el.style.getPropertyValue('--p'); el.style.setProperty('--p', 0); const b = el.querySelector('b'); if (b) b.textContent = '0%'; el.dataset.fx = 'ring'; targets.push(el); }));
  fxIO = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; fxIO.unobserve(el);
    if (el.dataset.fx === 'count') { countUp(el); return; }
    if (el.dataset.fx === 'ring') { ringUp(el); return; }
    el.classList.add('in');
    el.addEventListener('transitionend', () => { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, { once: true });
  }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  targets.forEach(el => fxIO.observe(el));
}

function initCarousel() {
  if (!window.jQuery || !jQuery.fn.owlCarousel) return;
  jQuery('.wk-row.owl-carousel').each(function () {
    const $el = jQuery(this);
    $el.owlCarousel({ autoWidth: true, margin: 12, dots: false, nav: false, loop: false, mouseDrag: true, touchDrag: true, pullDrag: true, smartSpeed: 800, slideBy: 1, rewind: true, autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoplayTimeout: 3200, autoplayHoverPause: true, rtl: I18N.isAr, onInitialized: check, onResized: check, onRefreshed: check });
    function check() { setTimeout(function () { const o = $el.find('.owl-stage'), out = $el.find('.owl-stage-outer'); $el.closest('.hs-week').toggleClass('can-scroll', o.width() > out.width() + 4); }, 60); }
  });
}
function bindSettings() {
  $('#profileForm').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    db.teacher = { ...db.teacher, name: f.name.value.trim() || db.teacher.name, subject: f.subject.value.trim(), instapay: f.instapay.value.trim().replace(/@instapay$/i, ''), instapayLink: f.instapayLink.value.trim(), vodafone: f.vodafone.value.trim(), zoom: f.zoom.value.trim(), cc: f.cc.value.replace(/\D/g, '') || '20', email: f.email.value.trim(), currency: f.currency.value.trim() || 'EGP' };
    save(); render(); toast('Profile saved');
  };
  $('#importFile').onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d.courses || !d.students || !d.sessions || !d.payments || !d.teacher) throw 0;
        d.materials = d.materials || []; d.reports = d.reports || []; db = d; idb.clear().catch(() => {}); save(); render(); toast('Backup restored (attached PDFs and images are not part of a backup)');
      } catch { toast('Invalid backup file'); }
    };
    r.readAsText(file);
  };
}

document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('click', e => {
  if (!e.target.closest('.more-menu,.more-btn')) document.body.classList.remove('more-open');
  const t = e.target.closest('[data-view],[data-cat],[data-act],[data-day],[data-cal],[data-lang],[data-sgrade],[data-sgroup]'); if (!t) return;
  const d = t.dataset;
  if (d.view || d.act === 'logout') document.body.classList.remove('more-open');
  if (d.sgrade !== undefined || d.sgroup !== undefined) { if (d.sgrade !== undefined) ui.sGrade = d.sgrade; if (d.sgroup !== undefined) ui.sGroup = d.sgroup; render(); return; }
  if (d.lang) { if (d.lang !== I18N.lang) I18N.set(d.lang); return; }
  if (!session) return;
  if (isStudent() && d.act && !['present', 'lib-filter', 'logout', 'copy-text', 'pay-fill', 'pay-report', 'more', 'open-course'].includes(d.act)) return;
  if (d.view) { ui.view = d.view; render(); scrollTop0(); return; }
  if (d.cat) { ui.cat = d.cat; render(); return; }
  if (d.day) { ui.selDay = d.day; if (ui.view === 'home') ui.view = 'schedule'; render(); return; }
  if (d.cal) { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() + Number(d.cal), 1); render(); return; }
  switch (d.act) {
    case 'add-course': courseForm(); break;
    case 'edit-course': courseForm(d.id); break;
    case 'del-course': deleteCourse(d.id); break;
    case 'del-student': deleteStudent(d.id); break;
    case 'del-session': deleteSession(d.id); break;
    case 'del-payment': deletePayment(d.id); break;
    case 'add-student': studentForm(); break;
    case 'edit-student': studentForm(d.id); break;
    case 'add-session': sessionForm(null, d.date); break;
    case 'edit-session': sessionForm(d.id); break;
    case 'attend': attendanceForm(d.id); break;
    case 'logout': logout(); break;
    case 'open-course': ui.libCourse = d.id; ui.view = 'library'; render(); scrollTop0(); break;
    case 'wk-prev': jQuery('.wk-row.owl-carousel').trigger('prev.owl.carousel', [350]); break;
    case 'wk-next': jQuery('.wk-row.owl-carousel').trigger('next.owl.carousel', [350]); break;
    case 'more': document.body.classList.toggle('more-open'); break;
    case 'cal-toggle': ui.calOpen = !ui.calOpen; render(); break;
    case 'goto-panel': $('#panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
    case 'copy-text': navigator.clipboard.writeText(d.text).then(() => toast('Copied ✓'), () => toast('Could not copy')); break;
    case 'pay-fill': { const i = $('#payAmt'); if (i) i.value = d.amt; break; }
    case 'pay-report': {
      const amt = Number($('#payAmt')?.value), m = $('input[name="payMethod"]:checked')?.value;
      if (!(amt > 0)) { toast('Enter the amount you paid'); break; }
      db.reports.push({ id: uid(), studentId: session.id, amount: amt, method: m || 'InstaPay', ref: ($('#payRef')?.value || '').trim(), date: todayIso(), status: 'pending' });
      save(); render(); toast('Sent to your teacher for confirmation'); break;
    }
    case 'report-ok': {
      const r = db.reports.find(x => x.id === d.id); if (!r) break;
      db.payments.push({ id: uid(), studentId: r.studentId, amount: r.amount, date: todayIso(), method: r.method, note: r.ref ? 'Ref ' + r.ref : 'Reported by student' });
      db.reports = db.reports.filter(x => x.id !== d.id); save(); render(); toast('Payment confirmed and recorded'); break;
    }
    case 'report-no': db.reports = db.reports.filter(x => x.id !== d.id); save(); render(); toast('Report removed'); break;
    case 'make-links': {
      let n = 0;
      db.sessions.forEach(x => { if (x.status === 'scheduled' && x.date >= todayIso() && !isLink(x.location)) { x.location = db.teacher.zoom || newRoomLink(); n++; } });
      save(); render(); toast(n ? 'Meeting links added to ' + n + ' lesson' + (n === 1 ? '' : 's') : 'All upcoming lessons already have a link'); break;
    }
    case 'copy-link': {
      const x = db.sessions.find(v => v.id === d.id); if (!x) break;
      navigator.clipboard.writeText(x.location).then(() => toast('Link copied ✓'), () => toast('Could not copy. Select the link in the lesson instead.')); break;
    }
    case 'share': shareForm(d.id); break;
    case 'add-lesson': lessonEditor(); break;
    case 'edit-lesson': lessonEditor(d.id); break;
    case 'del-lesson': deleteLesson(d.id); break;
    case 'present': pr.fromUi = true; location.hash = 'present/' + d.id; break;
    case 'lib-filter': ui.libCourse = d.id; render(); break;
    case 'add-payment': paymentForm(null, d.sid); break;
    case 'edit-payment': paymentForm(d.id); break;
    case 'export': {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
      a.download = `manara-backup-${todayIso()}.json`; a.click(); URL.revokeObjectURL(a.href); toast('Backup file saved'); break;
    }
    case 'export-xls': exportExcel(); break;
    case 'reset': if (confirm('Replace all data with the demo data?')) { { const keep = db.teacher; db = seed(); db.teacher = keep; } finalizeSeed(); idb.clear().catch(() => {}); save(); render(); toast('Sample data restored'); } break;
    case 'clear': if (confirm('Delete ALL students, courses, lessons and payments?')) { db = { teacher: db.teacher, courses: [], students: [], sessions: [], payments: [], materials: [], reports: [] }; idb.clear().catch(() => {}); save(); render(); toast('All data cleared'); } break;
  }
});

/* =====================================================================
   Login system (same-device demo): teacher + student accounts.
   Passwords are salted + hashed, but everything lives in this browser,
   so this is NOT real security. A server is needed for that.
   ===================================================================== */
let session = null;
try { session = JSON.parse(sessionStorage.getItem('teachhub.session')); } catch { session = null; }
const isStudent = () => session?.role === 'student';
const me = () => (isStudent() ? student(session.id) : null);
const newSalt = () => uid() + uid();

async function hashPw(pw, salt) {
  const text = salt + '|' + pw;
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const ch of text) h = ((h << 5) + h) ^ ch.charCodeAt(0);
  return 'f' + (h >>> 0).toString(16);
}
async function finalizeSeed() {
  let changed = false;
  for (const s of db.students) if (s.demoPw) { s.salt = newSalt(); s.passHash = await hashPw(s.demoPw, s.salt); delete s.demoPw; changed = true; }
  if (changed) save();
}

/* Built-in demo teacher login. It works on any device and opens a separate demo workspace (own sample data and files),
   so it can never open a real teacher's data. Remove this before going live. */
const DEMO_LOGIN = { email: 'test@manara.com', password: '123456' };
const DEMO_TEACHER_NAME = 'Israa Gamal', DEMO_VERSION = 7;
const auth = { role: 'teacher', mode: null, fails: 0, lockUntil: 0 };
const authSetup = () => auth.role === 'teacher' && !db.teacher.passHash && auth.mode !== 'login';
function showAuth() {
  document.body.classList.add('logged-out'); document.body.classList.remove('role-student');
  $('#auth').hidden = false; drawAuth();
}
function drawAuth() {
  const setup = authSetup();
  $$('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.role === auth.role));
  $('#authTabs').hidden = setup;
  $('#authTitle').textContent = setup ? 'Create your account' : auth.role === 'teacher' ? 'Teacher login' : 'Student login';
  $('#authSub').textContent = setup ? 'First time here. Choose a password to protect your teaching data.'
    : auth.role === 'teacher' ? 'Manage your students, lessons and payments.'
    : 'See your lessons, materials and payments. Use the username and password your teacher gave you.';
  const fld = (name, label, type, extra = '') => `<div class="mb-3"><label class="form-label">${label}</label><input class="form-control" name="${name}" type="${type}" ${extra}></div>`;
  $('#authFields').innerHTML = setup
    ? fld('name', 'Your name', 'text', 'placeholder="Full name" autocomplete="name"') + fld('email', 'Email (your login)', 'email', 'placeholder="name@example.com" autocomplete="username"') + fld('pw', 'Password (min. 6 characters)', 'password', 'autocomplete="new-password"') + fld('pw2', 'Repeat password', 'password', 'autocomplete="new-password"')
    : auth.role === 'teacher'
      ? fld('email', 'Email', 'email', 'autocomplete="username" autofocus') + fld('pw', 'Password', 'password', 'autocomplete="current-password"')
      : fld('user', 'Username', 'text', 'autocomplete="username" autocapitalize="none" autofocus') + fld('pw', 'Password', 'password', 'autocomplete="current-password"');
  $('#authFields').insertAdjacentHTML('beforeend', '<label class="form-check small mb-3"><input type="checkbox" class="form-check-input" id="showPw"> <span>Show password</span></label>');
  $('#showPw').onchange = e => $$('#authFields input[type="password"], #authFields input[data-pw]').forEach(i => { i.type = e.target.checked ? 'text' : 'password'; i.dataset.pw = '1'; });
  $('#authBtn').textContent = setup ? 'Create account' : 'Log in';
  const row = $('#authSwitchRow'), noAccount = auth.role === 'teacher' && !db.teacher.passHash;
  row.hidden = !noAccount;
  row.innerHTML = noAccount ? (setup ? '<span>Already have an account?</span> <button type="button" class="auth-link" id="authSwitch">Log in</button>' : '<span>New here?</span> <button type="button" class="auth-link" id="authSwitch">Create account</button>') : '';
  $('#authErr').hidden = true;
}
$$('#authTabs button').forEach(b => b.onclick = () => { auth.role = b.dataset.role; drawAuth(); });
$('#authSwitchRow').onclick = e => { if (e.target.closest('#authSwitch')) { auth.mode = authSetup() ? 'login' : 'register'; drawAuth(); } };

$('#authForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, err = m => { $('#authErr').textContent = m; $('#authErr').hidden = false; };
  if (Date.now() < auth.lockUntil) return err(`Too many attempts. Try again in ${Math.ceil((auth.lockUntil - Date.now()) / 1000)} seconds.`);
  const setup = authSetup();
  const pw = f.elements.pw.value;
  if (setup) {
    const email = f.elements.email.value.trim();
    if (!f.elements.name.value.trim() || !email) return err('Please enter your name and email.');
    if (pw.length < 6) return err('Password must be at least 6 characters.');
    if (pw !== f.elements.pw2.value) return err('The two passwords do not match.');
    db.teacher.name = f.elements.name.value.trim(); db.teacher.email = email;
    db.teacher.salt = newSalt(); db.teacher.passHash = await hashPw(pw, db.teacher.salt);
    save(); return signIn({ role: 'teacher' });
  }
  if (auth.role === 'teacher' && !IS_DEMO && f.elements.email.value.trim().toLowerCase() === DEMO_LOGIN.email && pw === DEMO_LOGIN.password) {
    try {
      let have = null; try { have = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch { have = null; }
      if (!have || have.demoVersion !== DEMO_VERSION) {
        const d = seed(); d.demoVersion = DEMO_VERSION; d.teacher.name = DEMO_TEACHER_NAME; d.teacher.email = DEMO_LOGIN.email;
        d.teacher.salt = newSalt(); d.teacher.passHash = await hashPw(pw, d.teacher.salt);
        localStorage.setItem(DEMO_KEY, JSON.stringify(d));
      }
      sessionStorage.setItem('teachhub.session', JSON.stringify({ role: 'teacher', demo: true }));
    } catch { return err('This browser blocks storage, so the demo workspace cannot be opened.'); }
    location.reload(); return;
  }
  if (auth.role === 'teacher' && !db.teacher.passHash) return err('No account found on this device yet. Please create one first.');
  let rec, ok = false;
  if (auth.role === 'teacher') { rec = f.elements.email.value.trim().toLowerCase() === (db.teacher.email || '').toLowerCase() ? db.teacher : null; }
  else { const u = f.elements.user.value.trim().toLowerCase(); rec = db.students.find(s => s.username && s.username.toLowerCase() === u && s.passHash); }
  if (rec) ok = (await hashPw(pw, rec.salt)) === rec.passHash;
  if (!ok) {
    if (++auth.fails >= 5) { auth.fails = 0; auth.lockUntil = Date.now() + 30000; return err('Too many attempts. Please wait 30 seconds.'); }
    return err(auth.role === 'teacher' ? 'Wrong email or password.' : 'Wrong username or password.');
  }
  auth.fails = 0;
  signIn(auth.role === 'teacher' ? { role: 'teacher' } : { role: 'student', id: rec.id });
};
function signIn(s) {
  session = s; try { sessionStorage.setItem('teachhub.session', JSON.stringify(s)); } catch { /* ignore */ }
  $('#authForm').reset(); ui.view = 'home'; enterApp();
}
function enterApp() {
  $('#auth').hidden = true; document.body.classList.remove('logged-out');
  document.body.classList.toggle('role-student', isStudent());
  render(); scrollTop0();
}
function logout() {
  if (!$('#presenter').hidden) closePresenter();
  session = null; try { sessionStorage.removeItem('teachhub.session'); } catch { /* ignore */ }
  modal.hide(); auth.role = 'teacher';
  if (IS_DEMO) { location.reload(); return; }
  showAuth();
}

/* ---------- Change password (teacher + student) ---------- */
const ipaOf = t => (t.instapay ? t.instapay.replace(/@instapay$/i, '') + '@instapay' : '');
const copyBtn = (text, label = 'Copy') => '<button type="button" class="link-btn" data-act="copy-text" data-text="' + esc(text) + '"><i class="bi bi-clipboard"></i> ' + label + '</button>';
const accountTiles = t => {
  const ipa = ipaOf(t);
  return '<div class="pm-grid">'
    + (ipa ? '<div class="pm"><div class="pm-h"><span class="pm-ico insta">IP</span><b>InstaPay</b></div><div class="pm-v">' + esc(ipa) + '</div><div class="d-flex gap-2 flex-wrap">' + copyBtn(ipa) + (t.instapayLink ? '<a class="link-btn" href="' + esc(t.instapayLink) + '" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> Open InstaPay</a>' : '') + '</div></div>' : '')
    + (t.vodafone ? '<div class="pm"><div class="pm-h"><span class="pm-ico voda">V</span><b>Vodafone Cash</b></div><div class="pm-v">' + esc(t.vodafone) + '</div><div class="d-flex gap-2 flex-wrap">' + copyBtn(t.vodafone) + '</div></div>' : '')
    + (!ipa && !t.vodafone ? '<div class="pm"><div class="pm-v text-muted">Not set yet</div></div>' : '')
    + '</div>';
};
const reportsHtml = () => {
  const rs = db.reports.filter(r => r.status === 'pending'); if (!rs.length) return '';
  return '<div class="section-label"><span>Payment reports from students</span></div><div class="tcard p-3">' + rs.map(r => { const st = student(r.studentId);
    return '<div class="report-row">' + (st ? avatar(st) : '') + '<div class="rp-name">' + esc(st?.name || '') + '<small>' + esc(r.method) + ' · ' + fmtDate(r.date) + (r.ref ? ' · Ref ' + esc(r.ref) : '') + '</small></div><b>' + money(r.amount) + '</b><button class="btn-pill btn-sm" data-act="report-ok" data-id="' + r.id + '">Confirm</button><button class="mini" title="Reject" data-act="report-no" data-id="' + r.id + '"><i class="bi bi-x-lg"></i></button></div>'; }).join('') + '</div>';
};
const langCard = () => `<div class="tcard p-4 mt-4"><h5 class="fw-medium mb-3">Language</h5><div class="lang-seg"><button type="button" class="${I18N.isAr ? '' : 'on'}" data-lang="en">English</button><button type="button" class="${I18N.isAr ? 'on' : ''}" data-lang="ar">العربية</button></div></div>`;
const pwCard = () => `<div class="tcard p-4 mt-4"><h5 class="fw-medium mb-3">Account</h5>
  <form id="pwForm" class="row g-3" autocomplete="off">
    <div class="col-12"><label class="form-label">Current password</label><input class="form-control" type="password" name="cur" autocomplete="current-password"></div>
    <div class="col-md-6"><label class="form-label">New password</label><input class="form-control" type="password" name="n1" autocomplete="new-password"></div>
    <div class="col-md-6"><label class="form-label">Repeat new password</label><input class="form-control" type="password" name="n2" autocomplete="new-password"></div>
    <div class="col-12"><button class="btn-pill w-100 justify-content-center">Change password</button></div>
  </form>
  <div class="acct-row"><div><small>Signed in as</small><b>${esc(isStudent() ? (me()?.name || '') : db.teacher.name)}</b></div><button type="button" class="btn-danger-soft" data-act="logout"><i class="bi bi-box-arrow-right"></i> Log out</button></div></div>`;
function bindPwForm() {
  const form = $('#pwForm'); if (!form) return;
  form.onsubmit = async e => {
    e.preventDefault();
    const rec = isStudent() ? me() : db.teacher, min = isStudent() ? 4 : 6;
    if ((await hashPw(form.cur.value, rec.salt)) !== rec.passHash) return toast('Current password is wrong');
    if (form.n1.value.length < min) return toast(`New password must be at least ${min} characters`);
    if (form.n1.value !== form.n2.value) return toast('The new passwords do not match');
    rec.salt = newSalt(); rec.passHash = await hashPw(form.n1.value, rec.salt); save(); form.reset(); toast('Password changed');
  };
}

/* ---------- Student portal (read-only views of the student's own data) ---------- */
const myCourses = () => db.courses.filter(c => c.students.includes(session.id));
const mySessions = () => { const ids = new Set(myCourses().map(c => c.id)); return sortSessions(db.sessions.filter(x => ids.has(x.courseId))); };
const myUpcoming = () => mySessions().filter(x => x.status === 'scheduled' && x.date >= todayIso());

function lessonRowS(x) {
  const c = course(x.courseId); if (!c) return '';
  const att = x.attendance[session.id];
  const badge = x.status === 'done' ? (att === 'a' ? '<span class="status st-cancelled">Absent</span>' : '<span class="status st-done">Attended</span>')
    : `<span class="status st-${x.status}">${x.status[0].toUpperCase() + x.status.slice(1)}</span>`;
  const where = isLink(x.location) ? 'Online (Zoom)' : (x.location || '');
  return `<div class="lesson"><div class="bar" style="background:var(--${c.color}-d)"></div>
    <div class="time">${fmtTime(x.time)}<small>${x.duration} min</small></div>
    <div class="info"><b>${esc(cname(c))}</b><small>${esc(c.grade)} · ${fmtDate(x.date)}${where ? ' · ' + esc(where) : ''}</small></div>${badge}
    ${isLink(x.location) && x.status === 'scheduled' ? `<a class="btn-pill" href="${esc(x.location)}" target="_blank" rel="noopener"><i class="bi bi-camera-video"></i> Join</a>` : ''}</div>`;
}
function materialCardS(m) {
  const c = course(m.courseId), nPdf = m.files.filter(f => f.type === 'application/pdf').length, nImg = m.files.length - nPdf;
  return `<div class="ccard bg-${c?.color || 'lilac'}" role="button" tabindex="0" data-act="present" data-id="${m.id}">
    <div class="top"><span class="cat"><span class="ico"><i class="bi bi-journal-text"></i></span>${esc(c ? c.title + ' · ' + c.grade : '')}</span></div>
    <h3>${esc(m.title)}</h3>${m.notes.trim() ? `<p class="snippet">${esc(m.notes)}</p>` : ''}
    <div class="foot"><span class="d-flex gap-2 flex-wrap">${nPdf ? `<span class="pill"><i class="bi bi-file-earmark-pdf"></i> ${nPdf}</span>` : ''}${nImg ? `<span class="pill"><i class="bi bi-image"></i> ${nImg}</span>` : ''}${m.notes.trim() ? '<span class="pill"><i class="bi bi-card-text"></i> Notes</span>' : ''}</span>
    <span class="pill play"><i class="bi bi-play-fill"></i> Open</span></div></div>`;
}
const myMaterials = () => { const ids = new Set(myCourses().map(c => c.id)); return db.materials.filter(m => ids.has(m.courseId)).sort((a, b) => (b.updated || '').localeCompare(a.updated || '')); };

const studentViews = {
  home() {
    const up = myUpcoming().slice(0, 3), cs = myCourses(), mats = myMaterials().slice(0, 3);
    const dueNow = Math.max(0, balance(session.id)), stNow = payState(session.id);
    return `<h1 class="hero">Hello, ${esc(me().name.split(' ')[0])}, welcome back</h1>
    ${dueNow > 0.005 ? `<div class="pay-alert"><i class="bi bi-exclamation-triangle-fill"></i><div><b>${stNow.k === 'partial' ? 'Part of your fees is still unpaid' : 'You have fees to pay'}</b><span>${money(dueNow)} is due. You can pay all of it or just a part.</span></div><button class="btn-pill btn-sm" data-view="payments">Pay now</button></div>` : ''}
    <div class="section-label"><span>Next lessons</span></div>
    ${up.length ? up.map(lessonRowS).join('') : '<div class="empty"><i class="bi bi-calendar-check"></i>No upcoming lessons right now.</div>'}
    <div class="section-label"><span>My courses</span></div>
    ${cs.length ? `<div class="grid-cards">${cs.map(c => { const nx = myUpcoming().find(x => x.courseId === c.id); return `<div class="ccard bg-${c.color}" role="button" tabindex="0" data-act="open-course" data-id="${c.id}"><div class="top"><span class="cat"><span class="ico"><i class="bi ${gradeIcon(c.grade)}"></i></span>${esc(c.grade)}</span></div><h3>${esc(cname(c))}</h3><div class="foot"><span>${nx ? 'Next: ' + fmtDate(nx.date) + ' · ' + fmtTime(nx.time) : 'No lesson scheduled'}</span></div></div>`; }).join('')}</div>` : '<div class="empty"><i class="bi bi-book"></i>You are not enrolled in any course yet.</div>'}
    <div class="section-label"><span>Latest lesson materials</span><button class="btn-pill btn-soft btn-sm" data-view="library">See all</button></div>
    ${mats.length ? `<div class="grid-cards">${mats.map(materialCardS).join('')}</div>` : '<div class="empty"><i class="bi bi-folder2-open"></i>Your teacher has not shared materials yet.</div>'}`;
  },
  schedule() {
    const all = mySessions(), up = myUpcoming(), past = all.filter(x => x.status !== 'scheduled' || x.date < todayIso()).reverse().slice(0, 15);
    return `<div class="page-head"><h1 class="hero">My schedule</h1></div>
    <div class="section-label mt-0"><span>Upcoming</span></div>${up.length ? up.map(lessonRowS).join('') : '<div class="empty"><i class="bi bi-calendar-x"></i>Nothing scheduled.</div>'}
    <div class="section-label"><span>Past lessons</span></div>${past.length ? past.map(lessonRowS).join('') : '<div class="empty">No past lessons yet.</div>'}`;
  },
  library() {
    const cs = myCourses(); if (ui.libCourse !== 'all' && !cs.some(c => c.id === ui.libCourse)) ui.libCourse = 'all';
    const list = myMaterials().filter(m => ui.libCourse === 'all' || m.courseId === ui.libCourse);
    return `<div class="page-head"><h1 class="hero">Lesson materials</h1></div>
    <div class="chips mb-3"><button class="chip ${ui.libCourse === 'all' ? 'active' : ''}" data-act="lib-filter" data-id="all"><span class="ci"><i class="bi bi-grid"></i></span>All</button>
    ${cs.map(c => `<button class="chip ${ui.libCourse === c.id ? 'active' : ''}" data-act="lib-filter" data-id="${c.id}"><span class="ci"><i class="bi ${gradeIcon(c.grade)}"></i></span>${esc(cname(c))}</button>`).join('')}</div>
    ${list.length ? `<div class="grid-cards">${list.map(materialCardS).join('')}</div>` : '<div class="empty"><i class="bi bi-folder2-open"></i>No materials yet.</div>'}`;
  },
  payments() {
    const id = session.id, pays = db.payments.filter(p => p.studentId === id).sort((a, b) => b.date.localeCompare(a.date)), t = db.teacher;
    const due = Math.max(0, balance(id)), reps = db.reports.filter(r => r.studentId === id).sort((a, b) => b.date.localeCompare(a.date)), st = payState(id);
    const ipa = ipaOf(t), methods = [ipa && 'InstaPay', t.vodafone && 'Vodafone Cash'].filter(Boolean), half = Math.round(due / 2 * 100) / 100;
    return '<div class="page-head"><h1 class="hero">My payments</h1></div>'
    + (due > 0.005 ? '<div class="pay-alert"><i class="bi bi-exclamation-triangle-fill"></i><div><b>' + (st.k === 'partial' ? 'Part of your fees is still unpaid' : 'You have fees to pay') + '</b><span>' + money(due) + ' is due. You can pay all of it or just a part.</span></div></div>' : '')
    + '<div class="stat-row"><div class="stat bg-lilac"><small>Total charged</small><b>' + money(chargeFor(id)) + '</b></div>'
    + '<div class="stat bg-mint"><small>Total paid</small><b>' + money(paidBy(id)) + '</b></div>'
    + '<div class="stat bg-pink"><small>Still to pay</small><b>' + money(due) + '</b><div class="mt-2">' + payBadge(id) + '</div></div></div>'
    + (due > 0.005 ? '<div class="section-label"><span>Pay now</span></div><div class="tcard p-4 pay-card">'
      + (methods.length ? '<p class="small text-muted mb-3">Send the amount to your teacher with one of these, then tap <b>I\'ve paid</b> so they can confirm it.</p>' + accountTiles(t)
        + '<label class="form-label mt-4">How much are you paying?</label><div class="ph-btns mb-2"><button type="button" data-act="pay-fill" data-amt="' + due + '">Full · ' + money(due) + '</button><button type="button" data-act="pay-fill" data-amt="' + half + '">Half · ' + money(half) + '</button></div>'
        + '<input id="payAmt" class="form-control" type="number" min="1" step="1" value="' + due + '">'
        + '<label class="form-label mt-3">I paid with</label><div class="pay-methods">' + methods.map((m, i) => '<label><input type="radio" name="payMethod" value="' + m + '"' + (i === 0 ? ' checked' : '') + '><span>' + m + '</span></label>').join('') + '</div>'
        + '<input id="payRef" class="form-control mt-3" placeholder="Transaction reference (optional)">'
        + '<button class="btn-pill w-100 justify-content-center mt-3" data-act="pay-report"><i class="bi bi-check2-circle"></i> I\'ve paid</button>'
        + '<div class="form-text">Partial payments are fine. The balance updates after your teacher confirms.</div>'
        : '<div class="empty"><i class="bi bi-wallet2"></i>Ask your teacher for their payment details.</div>') + '</div>' : '')
    + (reps.some(r => r.status === 'pending') ? '<div class="section-label"><span>Waiting for confirmation</span></div>' + reps.filter(r => r.status === 'pending').map(r => '<div class="rp-row"><span class="rp-name">' + esc(r.method) + '<small>' + fmtDate(r.date) + (r.ref ? ' · Ref ' + esc(r.ref) : '') + '</small></span><b>' + money(r.amount) + '</b><span class="status st-scheduled">Pending</span></div>').join('') : '')
    + '<div class="section-label"><span>Payment history</span></div>'
    + (pays.length ? '<div class="tcard"><table class="table"><thead><tr><th>Date</th><th>Method</th><th>Note</th><th>Amount</th></tr></thead><tbody>' + pays.map(p => '<tr><td>' + fmtDate(p.date) + '</td><td>' + esc(p.method) + '</td><td class="text-muted">' + esc(p.note) + '</td><td><b>' + money(p.amount) + '</b></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty"><i class="bi bi-wallet2"></i>No payments recorded yet.</div>');
  },
  settings() {
    return `<div class="page-head"><h1 class="hero">Settings</h1></div><div class="row"><div class="col-lg-6">${pwCard()}${langCard()}</div></div>`;
  }
};

function renderStudentPanel() {
  const s = me(), up = myUpcoming().slice(0, 3), b = balance(s.id);
  const attended = db.sessions.filter(x => x.status === 'done' && x.attendance[s.id] === 'p').length;
  $('#panel').innerHTML = `
    <div class="panel-top"><span></span><button class="icon-btn" data-act="logout" title="Log out"><i class="bi bi-box-arrow-right"></i></button></div>
    <div class="profile"><div class="avatar avatar-xl mx-auto ${avatarCls(s.id)}">${esc(initials(s.name))}</div><h4>${esc(s.name)}</h4><small>${esc(s.grade || 'Student')}</small></div>
    <div class="mini-stats mb-3"><div><b>${attended}</b><span>Attended</span></div><div><b>${myCourses().length}</b><span>Courses</span></div><div><b>${myUpcoming().length}</b><span>Upcoming</span></div></div>
    <button class="friends mb-4" data-view="payments"><i class="bi bi-wallet2 fs-5"></i><span>${b > 0.005 ? 'To pay: <b>' + money(b) + '</b>' : 'Payments up to date'}</span><i class="bi bi-chevron-right ms-auto"></i></button>
    <h6>Up next</h6>
    ${up.length ? up.map(x => { const c = course(x.courseId); return `<div class="up bg-${c.color}"><span>${esc(c.grade)} · ${fmtDate(x.date)}</span><b>${esc(cname(c))}</b><span>${fmtTime(x.time)} · ${x.duration} min</span></div>`; }).join('') : '<div class="empty py-4">Nothing coming up.</div>'}`;
  const sa = $('#sideAvatar'); sa.textContent = initials(s.name); sa.className = 'avatar avatar-lg ' + avatarCls(s.id);
}

/* ---------- Boot ---------- */
(async () => {
  await finalizeSeed();
  if (isStudent() && !(me() && me().passHash)) session = null;
  if (session?.role === 'teacher' && !db.teacher.passHash) session = null;
  const fromHash = location.hash.slice(1), openId = fromHash.startsWith('present/') ? fromHash.slice(8) : null; if (fromHash) ui.view = openId ? 'library' : fromHash;
  window.addEventListener('hashchange', () => {
    if (!session) return;
    const h = location.hash.slice(1);
    if (h.startsWith('present/')) { const id = h.slice(8); if ($('#presenter').hidden || !pr.m || pr.m.id !== id) present(id); return; }
    if (!$('#presenter').hidden) closePresenter();
    if (h && h !== ui.view) { ui.view = h; render(); scrollTop0(); }
  });
  if (session) { enterApp(); if (openId) { if (db.materials.some(m => m.id === openId)) present(openId); else { try { history.replaceState(null, '', '#library'); } catch (e) { /* ignore */ } } } } else showAuth();
})();

})();
