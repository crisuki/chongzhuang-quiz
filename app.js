/* 刷题 — 单页离线刷题应用（无依赖，按题库配置复用） */
(function () {
  'use strict';

  var BANK = window.QUESTION_BANK;
  var META = BANK.meta || {};
  var QS = BANK.questions;
  var QMAP = {};
  QS.forEach(function (q) { QMAP[q.id] = q; });
  var EXAM = META.exam;
  var BANK_ID = META.id || 'default';
  var STORAGE_KEY = META.storageKey || ('quiz-v1:' + BANK_ID);
  var BANK_TITLE = META.title || '刷题';
  var BANK_SUBTITLE = META.subtitle || '';
  var BANK_BRAND = META.brand || BANK_TITLE.charAt(0) || '题';
  var TYPE_LABEL = { judge: '判断题', single: '单选题', multi: '多选题' };
  var TYPE_SHORT = { judge: '判断', single: '单选', multi: '多选' };
  var MODE_TITLES = {
    seq: '顺序练习', random: '随机练习', priority: '智能练习',
    judge: '判断题专练', single: '单选题专练', multi: '多选题专练',
    wrong: '错题重练', fav: '收藏重练', round: '本轮错题'
  };

  /* ---------------- 图标 ---------------- */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="m4 4 5 5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="2.5"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
    xcircle: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    star: '<path d="m12 2.6 2.9 5.9 6.5 1-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.2 1.1-6.5L2.6 9.5l6.5-1z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17V5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".9" fill="currentColor" stroke="none"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    award: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12-1.5 9 5-3 5 3-1.5-9"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    play: '<path d="m8 5 11 7-11 7z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2.5"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6M9 18h4"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- 小工具 ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function fmtClock(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }
  function fmtDateTime(ts) {
    var d = new Date(ts);
    var y = d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '年' : '';
    return y + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------------- 状态 ---------------- */
  function freshState() {
    return {
      v: 1,
      progress: {},
      daily: {},
      stats: { answered: 0, correct: 0 },
      exams: [],
      settings: { shuffleOptions: true, largeText: false },
      session: null,
      exam: null,
      lastExam: null,
      summary: null,
      browseIndex: 0
    };
  }
  function normalizeState(s) {
    var base = freshState();
    var out = Object.assign(base, s || {});
    out.settings = Object.assign({}, base.settings, s && s.settings ? s.settings : {});
    out.stats = Object.assign({}, base.stats, s && s.stats ? s.stats : {});
    if (!out.progress || typeof out.progress !== 'object') out.progress = {};
    if (!out.daily || typeof out.daily !== 'object') out.daily = {};
    if (!Array.isArray(out.exams)) out.exams = [];
    if (!out.session || !Array.isArray(out.session.ids)) out.session = null;
    if (!out.exam || !Array.isArray(out.exam.ids)) out.exam = null;
    Object.keys(out.progress).forEach(function (id) {
      var r = out.progress[id] || {};
      out.progress[id] = Object.assign({ attempts: 0, correct: 0, wrong: 0, streak: 0, inWrong: false, fav: false, lastAt: 0, lastResult: null }, r);
    });
    return out;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      return normalizeState(JSON.parse(raw));
    } catch (e) { return freshState(); }
  }
  var state = loadState();
  var storageWarned = false;
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) {
      if (!storageWarned) { storageWarned = true; toast('浏览器存储不可用，本次记录可能无法保存'); }
    }
  }
  function ensureRec(id) {
    var r = state.progress[id];
    if (!r) {
      r = state.progress[id] = { attempts: 0, correct: 0, wrong: 0, streak: 0, inWrong: false, fav: false, lastAt: 0, lastResult: null };
    }
    return r;
  }
  function recordAnswer(id, correct) {
    var r = ensureRec(id);
    r.attempts += 1;
    r.lastAt = Date.now();
    r.lastResult = correct ? 'correct' : 'wrong';
    if (correct) {
      r.correct += 1;
      r.streak += 1;
      state.stats.correct += 1;
      if (r.streak >= 2) r.inWrong = false;
    } else {
      r.wrong += 1;
      r.streak = 0;
      r.inWrong = true;
    }
    state.stats.answered += 1;
    var k = todayKey();
    var d = state.daily[k] || (state.daily[k] = { answered: 0, correct: 0 });
    d.answered += 1;
    if (correct) d.correct += 1;
    saveState();
  }
  function getOverview() {
    var o = {
      total: QS.length, mastered: 0, learning: 0, untouched: 0, wrong: 0, fav: 0,
      answered: state.stats.answered, correct: state.stats.correct,
      accuracy: state.stats.answered ? Math.round(state.stats.correct / state.stats.answered * 100) : null,
      today: (state.daily[todayKey()] || {}).answered || 0,
      byType: {}
    };
    ['judge', 'single', 'multi'].forEach(function (t) {
      o.byType[t] = { total: 0, mastered: 0, learning: 0, untouched: 0, attempts: 0, correct: 0, accuracy: null };
    });
    QS.forEach(function (q) {
      var r = state.progress[q.id];
      var bt = o.byType[q.type];
      bt.total += 1;
      if (!r || !r.attempts) { o.untouched += 1; bt.untouched += 1; }
      else if (r.streak >= 2) { o.mastered += 1; bt.mastered += 1; }
      else { o.learning += 1; bt.learning += 1; }
      if (r) {
        bt.attempts += r.attempts || 0;
        bt.correct += r.correct || 0;
        if (r.inWrong) o.wrong += 1;
        if (r.fav) o.fav += 1;
      }
    });
    Object.keys(o.byType).forEach(function (t) {
      var bt = o.byType[t];
      bt.accuracy = bt.attempts ? Math.round(bt.correct / bt.attempts * 100) : null;
    });
    return o;
  }

  /* ---------------- 界面状态与覆盖层 ---------------- */
  var appEl = document.getElementById('app');
  var tabbarEl = document.getElementById('tabbar');
  var sheetRoot = document.getElementById('sheet-root');
  var modalRoot = document.getElementById('modal-root');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  var ui = { sheet: null, confirm: null, resultFilter: 'wrong', wrongFilter: 'all', favFilter: 'all', examTimer: null, lastPath: null };

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function syncOverlayLock() {
    document.body.classList.toggle('overlay-open', !!(ui.sheet || ui.confirm));
  }
  function closeSheet() {
    ui.sheet = null;
    sheetRoot.innerHTML = '';
    syncOverlayLock();
  }
  function closeConfirm() {
    ui.confirm = null;
    modalRoot.innerHTML = '';
    syncOverlayLock();
  }
  function openConfirm(cfg) {
    ui.confirm = cfg;
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="modal-cancel"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><h3 id="modal-title">' + esc(cfg.title || '确认') + '</h3><p>' + esc(cfg.message || '') + '</p><div class="modal-actions"><button class="btn secondary" data-action="confirm-cancel">' + esc(cfg.cancelText || '取消') + '</button><button class="btn ' + (cfg.danger ? 'danger' : 'primary') + '" data-action="confirm-ok">' + esc(cfg.confirmText || '确定') + '</button></div></div></div>';
    syncOverlayLock();
    setTimeout(function () {
      var b = modalRoot.querySelector('[data-action="confirm-ok"]');
      if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
    }, 30);
  }
  function confirmOk() {
    var c = ui.confirm;
    if (!c) return;
    closeConfirm();
    if (typeof c.onConfirm === 'function') c.onConfirm();
  }
  function applySettings() {
    document.documentElement.classList.toggle('large-text', !!state.settings.largeText);
  }

  /* ---------------- 题卡小零件 ---------------- */
  function typeBadge(t) { return '<span class="badge ' + t + '">' + TYPE_LABEL[t] + '</span>'; }
  function favBtn(id, on) {
    return '<button class="fav-btn' + (on ? ' on' : '') + '" data-action="toggle-fav" data-id="' + id + '" aria-label="' + (on ? '取消收藏' : '收藏本题') + '" aria-pressed="' + !!on + '">' + icon('star') + '</button>';
  }
  function noteBox(q) {
    if (!q.note) return '';
    return '<div class="q-note">' + icon('alert') + '<div><b>备注</b>　' + esc(q.note) + '</div></div>';
  }
  function stemHtml(text) {
    // Keep the exam-style blank “（ ）” on one line so it never splits across lines.
    return esc(text).replace(/（\s*）/g, '<span class="blank">（　）</span>');
  }
  function correctLetters(q, order) {
    if (q.type === 'judge') return q.answer ? '正确' : '错误';
    var origs = q.type === 'single' ? [q.answer] : q.answer;
    var pos = [];
    origs.forEach(function (o) { var p = order.indexOf(o); if (p >= 0) pos.push(p); });
    pos.sort(function (a, b) { return a - b; });
    return pos.map(function (p) { return 'ABCD'[p]; }).join('');
  }
  function selectedLetters(q, order, selected) {
    if (q.type === 'judge') return selected ? '正确' : '错误';
    var origs = q.type === 'single' ? [selected] : (selected || []);
    var pos = [];
    origs.forEach(function (o) { var p = order.indexOf(o); if (p >= 0) pos.push(p); });
    pos.sort(function (a, b) { return a - b; });
    return pos.map(function (p) { return 'ABCD'[p]; }).join('');
  }
  function staticAnswerHtml(q) {
    if (q.type === 'judge') {
      var j = '';
      [true, false].forEach(function (val) {
        j += '<div class="judge-btn static ' + (val === q.answer ? 'correct' : 'dim') + '"><span class="judge-mark">' + (val ? '✓' : '✗') + '</span><span>' + (val ? '正确' : '错误') + '</span></div>';
      });
      return '<div class="judge-row">' + j + '</div>';
    }
    var correctSet = q.type === 'single' ? [q.answer] : q.answer;
    return '<div class="options">' + q.options.map(function (text, orig) {
      var isCorrect = correctSet.indexOf(orig) !== -1;
      return '<div class="option static ' + (isCorrect ? 'correct' : 'dim') + '"><span class="opt-letter">' + 'ABCD'[orig] + '</span><span class="opt-text">' + esc(text) + '</span>' + (isCorrect ? '<span class="opt-mark">' + icon('check') + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  /* ---------------- 练习会话 ---------------- */
  function makeOrder() {
    var base = [0, 1, 2, 3];
    return state.settings.shuffleOptions ? shuffle(base) : base;
  }
  function createSession(mode, ids, title) {
    var s = {
      mode: mode, title: title || MODE_TITLES[mode] || '练习', ids: ids.slice(),
      index: 0, orders: {}, drafts: {}, answered: {}, startedAt: Date.now()
    };
    s.ids.forEach(function (id) {
      var q = QMAP[id];
      if (q && q.type !== 'judge') s.orders[id] = makeOrder();
    });
    return s;
  }
  function buildPracticeIds(mode, opts) {
    if (mode === 'seq') return QS.map(function (q) { return q.id; });
    if (mode === 'random') return shuffle(QS.map(function (q) { return q.id; }));
    if (mode === 'priority') {
      var un = [], done = [];
      QS.forEach(function (q) {
        var r = state.progress[q.id];
        if (r && r.streak >= 2) done.push(q.id); else un.push(q.id);
      });
      return shuffle(un).concat(shuffle(done));
    }
    if (mode === 'judge' || mode === 'single' || mode === 'multi') {
      return QS.filter(function (q) { return q.type === mode; }).map(function (q) { return q.id; });
    }
    if (mode === 'wrong') {
      return QS.filter(function (q) { var r = state.progress[q.id]; return r && r.inWrong; }).map(function (q) { return q.id; });
    }
    if (mode === 'fav') {
      return QS.filter(function (q) { var r = state.progress[q.id]; return r && r.fav; }).map(function (q) { return q.id; });
    }
    if (mode === 'round') return opts && opts.ids ? opts.ids.slice() : [];
    return [];
  }
  function doStartPractice(mode, opts) {
    opts = opts || {};
    var ids = opts.ids || buildPracticeIds(mode, opts);
    if (!ids.length) {
      toast(mode === 'wrong' ? '错题本是空的，先去练几题吧' : mode === 'fav' ? '还没有收藏的题' : '暂时没有可练的题');
      return;
    }
    state.session = createSession(mode, ids, opts.title);
    state.summary = null;
    saveState();
    go('/practice');
  }
  function requestPractice(mode, opts) {
    if (state.session && Object.keys(state.session.answered).length > 0) {
      openConfirm({
        title: '重新开始一轮？',
        message: '还有一轮练习没做完。重新开始会放弃当前这一轮的进度（已经答过的题仍会保留记录）。',
        confirmText: '重新开始', cancelText: '继续原来那轮',
        onConfirm: function () { doStartPractice(mode, opts); }
      });
      return;
    }
    doStartPractice(mode, opts);
  }
  function finishPractice() {
    var s = state.session;
    if (!s) return;
    var correct = 0, wrongIds = [];
    s.ids.forEach(function (id) {
      var a = s.answered[id];
      if (!a) return;
      if (a.correct) correct += 1; else wrongIds.push(id);
    });
    state.summary = {
      mode: s.mode, title: s.title, total: s.ids.length, answered: Object.keys(s.answered).length,
      correct: correct, wrongIds: wrongIds,
      duration: Math.max(1, Math.round((Date.now() - s.startedAt) / 1000)), date: Date.now()
    };
    state.session = null;
    saveState();
    go('/summary');
  }

  /* ---------------- 模拟测验 ---------------- */
  function countExamAnswered(e) {
    var n = 0;
    e.ids.forEach(function (id) { if (Object.prototype.hasOwnProperty.call(e.answers, id)) n += 1; });
    return n;
  }
  function startExam() {
    var ids = [];
    EXAM.sections.forEach(function (sec) {
      var pool = QS.filter(function (q) { return q.type === sec.type; }).map(function (q) { return q.id; });
      ids = ids.concat(shuffle(pool).slice(0, sec.count));
    });
    var e = { ids: ids, index: 0, orders: {}, answers: {}, flags: {}, startedAt: Date.now() };
    ids.forEach(function (id) {
      var q = QMAP[id];
      if (q.type !== 'judge') e.orders[id] = makeOrder();
    });
    state.exam = e;
    saveState();
    go('/exam');
  }
  function submitExam() {
    var e = state.exam;
    if (!e) return;
    var detail = [], score = 0, correctCount = 0;
    e.ids.forEach(function (id) {
      var q = QMAP[id];
      var order = e.orders[id] || [0, 1, 2, 3];
      var has = Object.prototype.hasOwnProperty.call(e.answers, id);
      var selected = null, correct = false;
      if (q.type === 'judge') {
        if (has) selected = e.answers[id];
        correct = has && selected === q.answer;
      } else if (q.type === 'single') {
        if (has) selected = e.answers[id];
        correct = has && selected === q.answer;
      } else {
        var arr = has ? e.answers[id].slice().sort(function (a, b) { return a - b; }) : [];
        selected = arr;
        correct = has && arr.length === q.answer.length && q.answer.every(function (a) { return arr.indexOf(a) !== -1; });
      }
      var sec = null;
      EXAM.sections.forEach(function (x) { if (x.type === q.type) sec = x; });
      var each = sec ? sec.each : 0;
      if (correct) { score += each; correctCount += 1; }
      detail.push({ id: id, correct: correct, selected: selected, order: order, points: correct ? each : 0 });
      recordAnswer(id, correct);
    });
    var duration = Math.max(1, Math.round((Date.now() - e.startedAt) / 1000));
    var pass = score >= EXAM.pass;
    var result = {
      date: Date.now(), score: score, pass: pass, correctCount: correctCount,
      total: e.ids.length, duration: duration, details: detail
    };
    state.exams.unshift({ date: result.date, score: score, pass: pass, correctCount: correctCount, total: e.ids.length, duration: duration });
    if (state.exams.length > 30) state.exams.length = 30;
    state.lastExam = result;
    state.exam = null;
    ui.resultFilter = 'wrong';
    saveState();
    go('/exam-result');
  }
  function clearAllData() {
    var keep = state.settings;
    state = freshState();
    state.settings = keep;
    saveState();
    closeSheet();
    closeConfirm();
    toast('练习记录已清除');
    go('/home');
  }

  /* ---------------- 答题卡 ---------------- */
  function openPracticeSheet() {
    if (!state.session) return;
    if (toastEl) toastEl.classList.remove('show');
    ui.sheet = 'practice';
    renderSheet();
    syncOverlayLock();
  }
  function openExamSheet() {
    if (!state.exam) return;
    ui.sheet = 'exam';
    renderSheet();
    syncOverlayLock();
  }
  function renderSheet() {
    if (ui.sheet === 'practice') {
      var s = state.session;
      if (!s) { closeSheet(); return; }
      var answered = Object.keys(s.answered).length;
      var cells = s.ids.map(function (id, i) {
        var a = s.answered[id];
        var cls = 'sheet-cell';
        if (a) cls += a.correct ? ' ok' : ' bad';
        if (i === s.index) cls += ' current';
        return '<button class="' + cls + '" data-action="sheet-jump" data-index="' + i + '" aria-label="第 ' + (i + 1) + ' 题' + (a ? (a.correct ? '，答对' : '，答错') : '，未答') + '">' + (i + 1) + '</button>';
      }).join('');
      var foot = answered === s.ids.length
        ? '<button class="btn primary" data-action="finish-practice">完成本轮</button>'
        : '<button class="btn secondary" data-action="close-sheet">继续答题</button>';
      sheetRoot.innerHTML = '<div class="sheet-backdrop" data-action="sheet-backdrop"><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-head"><div><h2 id="sheet-title">答题卡</h2><div class="sheet-sub">' + esc(s.title) + ' · 已答 ' + answered + ' / ' + s.ids.length + '</div></div><button class="sheet-close" data-action="close-sheet" aria-label="关闭答题卡">' + icon('x') + '</button></div><div class="sheet-legend"><span><i class="legend-dot current"></i>当前</span><span><i class="legend-dot ok"></i>答对</span><span><i class="legend-dot bad"></i>答错</span><span><i class="legend-dot"></i>未答</span></div><div class="sheet-scroll"><div class="sheet-grid">' + cells + '</div></div><div class="sheet-foot"><span class="sheet-count">点题号直接跳题</span>' + foot + '</div></section></div>';
    } else if (ui.sheet === 'exam') {
      var e = state.exam;
      if (!e) { closeSheet(); return; }
      var done = countExamAnswered(e);
      var cells2 = e.ids.map(function (id, i) {
        var cls = 'sheet-cell';
        if (Object.prototype.hasOwnProperty.call(e.answers, id)) cls += ' answered';
        if (e.flags[id]) cls += ' flagged';
        if (i === e.index) cls += ' current';
        return '<button class="' + cls + '" data-action="sheet-jump" data-index="' + i + '" aria-label="第 ' + (i + 1) + ' 题' + (Object.prototype.hasOwnProperty.call(e.answers, id) ? '，已答' : '，未答') + (e.flags[id] ? '，已标记' : '') + '">' + (i + 1) + '</button>';
      }).join('');
      sheetRoot.innerHTML = '<div class="sheet-backdrop" data-action="sheet-backdrop"><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-head"><div><h2 id="sheet-title">答题卡</h2><div class="sheet-sub">模拟测验 · 已答 ' + done + ' / ' + e.ids.length + '</div></div><button class="sheet-close" data-action="close-sheet" aria-label="关闭答题卡">' + icon('x') + '</button></div><div class="sheet-legend"><span><i class="legend-dot current"></i>当前</span><span><i class="legend-dot answered"></i>已答</span><span><i class="legend-dot"></i>未答</span><span><i class="legend-dot flag"></i>已标记</span></div><div class="sheet-scroll"><div class="sheet-grid">' + cells2 + '</div></div><div class="sheet-foot"><span class="sheet-count">已答 ' + done + ' / ' + e.ids.length + '</span><button class="btn secondary" data-action="close-sheet">继续答题</button><button class="btn primary" data-action="exam-submit-request">交卷</button></div></section></div>';
    }
    // Bring the current question's cell into view inside the scrollable grid.
    var curCell = sheetRoot.querySelector('.sheet-cell.current');
    var scrollBox = sheetRoot.querySelector('.sheet-scroll');
    if (curCell && scrollBox) {
      var boxRect = scrollBox.getBoundingClientRect();
      var cellRect = curCell.getBoundingClientRect();
      scrollBox.scrollTop += cellRect.top - boxRect.top - (boxRect.height - cellRect.height) / 2;
    }
  }

  /* ---------------- 首页 ---------------- */
  function viewHome() {
    var o = getOverview();
    var pct = o.total ? Math.round(o.mastered / o.total * 100) : 0;
    var accText = o.accuracy === null ? '—' : o.accuracy + '%';
    var chips = '<span class="hero-chip">' + icon('check') + '今日已练 ' + o.today + ' 题</span>';
    if (o.wrong > 0) chips += '<span class="hero-chip">' + icon('xcircle') + '错题 ' + o.wrong + ' 题</span>';

    var resume = '';
    if (state.exam) {
      var e = state.exam;
      resume += '<button class="resume-card exam" data-action="go" data-path="/exam"><span class="resume-ico">' + icon('clipboard') + '</span><span class="resume-copy"><b>模拟测验进行中</b><small>第 ' + (e.index + 1) + ' / ' + e.ids.length + ' 题 · 已答 ' + countExamAnswered(e) + ' 题</small></span><span class="chev">' + icon('chevron') + '</span></button>';
    }
    if (state.session) {
      var s = state.session;
      resume += '<button class="resume-card" data-action="go" data-path="/practice"><span class="resume-ico">' + icon('play') + '</span><span class="resume-copy"><b>继续' + esc(s.title) + '</b><small>第 ' + (s.index + 1) + ' / ' + s.ids.length + ' 题 · 已答 ' + Object.keys(s.answered).length + ' 题</small></span><span class="chev">' + icon('chevron') + '</span></button>';
    }

    var modes = [
      { mode: 'seq', icon: 'book', title: '顺序练习', sub: o.total + ' 题按顺序过', tone: '' },
      { mode: 'random', icon: 'shuffle', title: '随机练习', sub: '打乱顺序，混合出题', tone: 'tone-blue' },
      { mode: 'priority', icon: 'target', title: '智能练习', sub: '优先出没掌握的题', tone: 'tone-violet' },
      { mode: 'browse', icon: 'cards', title: '背题模式', sub: '直接看题和答案', tone: 'tone-amber' },
      { mode: 'wrong', icon: 'xcircle', title: '错题重练', sub: o.wrong ? o.wrong + ' 题待订正' : '暂无错题', tone: 'tone-red', disabled: !o.wrong },
      { mode: 'fav', icon: 'star', title: '收藏重练', sub: o.fav ? o.fav + ' 题已收藏' : '还没有收藏', tone: 'tone-gold', disabled: !o.fav }
    ];
    var modeCards = modes.map(function (m) {
      var attrs = m.mode === 'browse'
        ? 'data-action="go" data-path="/browse"'
        : 'data-action="practice-start" data-mode="' + m.mode + '"';
      return '<button class="mode-card" ' + attrs + (m.disabled ? ' disabled' : '') + '><span class="mode-ico ' + m.tone + '">' + icon(m.icon) + '</span><span class="mode-title">' + m.title + '</span><span class="mode-sub">' + m.sub + '</span></button>';
    }).join('');

    var typeMeta = [
      { type: 'judge', short: '判', label: '判断题' },
      { type: 'single', short: '单', label: '单选题' },
      { type: 'multi', short: '多', label: '多选题' }
    ];
    var typeCards = typeMeta.map(function (t) {
      var bt = o.byType[t.type];
      return '<button class="type-card" data-action="practice-start" data-mode="' + t.type + '"><span class="type-ico ' + t.type + '">' + t.short + '</span><span><b>' + t.label + '</b><small>' + bt.total + ' 题' + (bt.mastered ? ' · 掌握 ' + bt.mastered : '') + '</small></span></button>';
    }).join('');

    var last = state.lastExam;
    var examSummary = EXAM.sections.map(function (sec) {
      return (TYPE_SHORT[sec.type] || sec.type) + ' ' + sec.count;
    }).join(' · ') + '，满分 ' + EXAM.full;
    var examSub = last
      ? '上次 ' + last.score + ' 分 · ' + (last.pass ? '合格' : '未合格') + ' · 点击再测一次'
      : examSummary;
    var examBanner = '<button class="exam-banner" data-action="go" data-path="/exam-intro"><span class="exam-ico">' + icon('clipboard') + '</span><span class="exam-copy"><span class="exam-title">模拟测验 <span class="exam-pill">' + EXAM.total + ' 题 · ' + EXAM.pass + ' 分合格</span></span><span class="exam-sub">' + examSub + '</span></span><span class="chev">' + icon('chevron') + '</span></button>';

    var html = '<header class="hero">' +
      '<div class="hero-bar"><div class="brand"><div class="brand-icon">' + esc(BANK_BRAND) + '</div><div class="brand-text"><h1>' + esc(BANK_TITLE) + '</h1><p>' + esc(BANK_SUBTITLE) + '</p></div></div><button class="icon-btn" data-action="go" data-path="/settings" aria-label="设置">' + icon('settings') + '</button></div>' +
      '<div class="hero-stats"><div class="ring" style="--p:' + pct + '"><b>' + pct + '<small>%</small></b></div><div class="hero-copy"><div class="hero-kicker">已掌握</div><div class="hero-number">' + o.mastered + '<span>/ ' + o.total + ' 题</span></div><div class="hero-sub">已练 ' + (o.total - o.untouched) + ' 题 · 正确率 ' + accText + '</div></div></div>' +
      '<div class="hero-chips">' + chips + '</div></header>' +
      '<main class="home-body">' + resume +
      '<div class="section-head"><h2>练习方式</h2><small>共 ' + o.total + ' 题</small></div><div class="mode-grid">' + modeCards + '</div>' +
      '<div class="section-head"><h2>按题型练</h2><small>单独攻克一类</small></div><div class="type-grid">' + typeCards + '</div>' +
      '<div class="section-head"><h2>模拟测验</h2><small>' + EXAM.total + ' 题 · ' + EXAM.full + ' 分</small></div>' + examBanner +
      '<div class="home-foot">题库 v' + BANK.meta.version + ' · 更新 ' + BANK.meta.updated + '<br>记录只保存在这台手机里</div></main>';
    return { html: html, tab: 'home' };
  }

  /* ---------------- 练习 ---------------- */
  function viewPractice() {
    var s = state.session;
    var total = s.ids.length;
    var idx = Math.min(Math.max(s.index || 0, 0), total - 1);
    s.index = idx;
    var q = QMAP[s.ids[idx]];
    var a = s.answered[q.id];
    var order = s.orders[q.id] || [0, 1, 2, 3];
    var rec = state.progress[q.id];
    var fav = !!(rec && rec.fav);
    var answeredCount = Object.keys(s.answered).length;
    var pct = total ? Math.round((idx + 1) / total * 100) : 0;
    var body = '';

    if (q.type === 'judge') {
      var selJ = a ? a.selected : null;
      var jb = function (val, label, mark) {
        var cls = 'judge-btn';
        if (a) {
          if (val === q.answer) cls += ' correct';
          else if (!a.revealed && val === selJ) cls += ' wrong';
          else cls += ' dim';
        }
        return '<button class="' + cls + '" data-action="answer-judge" data-value="' + val + '"' + (a ? ' disabled' : '') + ' aria-pressed="' + (a ? String(val === selJ) : 'false') + '"><span class="judge-mark">' + mark + '</span><span>' + label + '</span></button>';
      };
      body = '<div class="judge-row">' + jb(true, '正确', '✓') + jb(false, '错误', '✗') + '</div>';
    } else if (q.type === 'single') {
      var selS = a ? a.selected : null;
      body = '<div class="options">' + order.map(function (orig, pos) {
        var cls = 'option';
        if (a) {
          if (orig === q.answer) cls += ' correct';
          else if (!a.revealed && orig === selS) cls += ' wrong';
          else cls += ' dim';
        }
        var mark = '';
        if (a) {
          if (orig === q.answer) mark = '<span class="opt-mark">' + icon('check') + '</span>';
          else if (!a.revealed && orig === selS) mark = '<span class="opt-mark">' + icon('x') + '</span>';
        }
        return '<button class="' + cls + '" data-action="answer-single" data-orig="' + orig + '"' + (a ? ' disabled' : '') + ' aria-pressed="' + (a ? String(orig === selS) : 'false') + '"><span class="opt-letter">' + 'ABCD'[pos] + '</span><span class="opt-text">' + esc(q.options[orig]) + '</span>' + mark + '</button>';
      }).join('') + '</div>';
    } else {
      var draft = s.drafts[q.id] || [];
      var selSet = a ? (a.selected || []) : draft;
      body = '<div class="options">' + order.map(function (orig, pos) {
        var cls = 'option';
        var isSel = selSet.indexOf(orig) !== -1;
        if (a) {
          if (q.answer.indexOf(orig) !== -1) cls += ' correct';
          else if (isSel) cls += ' wrong';
          else cls += ' dim';
        } else if (isSel) {
          cls += ' selected';
        }
        var mark = '';
        if (a) {
          if (q.answer.indexOf(orig) !== -1) mark = '<span class="opt-mark">' + icon('check') + '</span>';
          else if (isSel) mark = '<span class="opt-mark">' + icon('x') + '</span>';
        } else if (isSel) {
          mark = '<span class="opt-mark">' + icon('check') + '</span>';
        }
        return '<button class="' + cls + '" ' + (a ? '' : 'data-action="toggle-multi" ') + 'data-orig="' + orig + '"' + (a ? ' disabled' : '') + ' aria-pressed="' + isSel + '"><span class="opt-letter">' + 'ABCD'[pos] + '</span><span class="opt-text">' + esc(q.options[orig]) + '</span>' + mark + '</button>';
      }).join('') + '</div>' +
        (a ? '' : '<button class="btn primary block lg multi-submit" data-action="submit-multi"' + (draft.length ? '' : ' disabled') + '>提交答案</button><div class="multi-hint">多选题：全部选对才算对</div>');
    }

    var footer = '';
    if (a) {
      var ok = a.correct;
      var title = ok ? '回答正确' : (a.revealed ? '本题已看答案' : '回答错误');
      var your = (!ok && !a.revealed) ? '<span class="your">你的答案：' + selectedLetters(q, order, a.selected) + '</span>' : '';
      var sub = '';
      if (ok) {
        var r = state.progress[q.id];
        var st = r ? r.streak : 0;
        if (st >= 2) sub = '连续答对 2 次，已掌握。';
        else sub = '连续答对 ' + st + ' 次，再答对 ' + (2 - st) + ' 次算掌握。';
      } else {
        sub = a.revealed ? '已记入错题本。' : '已记入错题本，连续答对 2 次会自动移出。';
      }
      footer = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '" role="status"><div class="feedback-head"><span class="fb-ico">' + icon(ok ? 'check' : 'x') + '</span><span>' + title + '</span></div><div class="feedback-line">正确答案：<b>' + correctLetters(q, order) + '</b>' + your + '</div><div class="feedback-sub">' + sub + '</div></div>' +
        '<button class="btn primary block lg" data-action="next">' + (answeredCount === total || idx === total - 1 ? '完成本轮' : '下一题') + ' ' + icon('chevron') + '</button>';
    } else {
      footer = '<div class="pre-actions"><button class="reveal-btn" data-action="reveal">' + icon('eye') + '不会，看答案 <span>（记入错题本）</span></button></div>';
    }

    var head = '<header class="focus-head"><div class="focus-top"><button class="icon-btn" data-action="go" data-path="/home" aria-label="返回首页">' + icon('arrowLeft') + '</button><div class="focus-title">' + esc(s.title) + '</div><button class="icon-btn" data-action="open-sheet" aria-label="答题卡">' + icon('grid') + '</button></div><div class="focus-progress"><div class="bar"><span style="width:' + pct + '%"></span></div><div class="focus-meta"><span>第 ' + (idx + 1) + ' / ' + total + ' 题</span><span>已答 ' + answeredCount + ' / ' + total + '</span></div></div></header>';
    var card = '<article class="q-card"><div class="q-meta">' + typeBadge(q.type) + '<span class="q-no">题库第 ' + q.no + ' 题</span>' + (q.origNo != null && q.origNo !== q.no ? '<span class="orig-no">原卷 ' + q.origNo + '</span>' : '') + '<div class="q-meta-right">' + favBtn(q.id, fav) + '</div></div><h2 class="q-stem">' + stemHtml(q.stem) + '</h2>' + noteBox(q) + body + footer + '</article>';
    return { html: head + '<main class="focus-body">' + card + '</main>', tab: null };
  }

  /* ---------------- 背题模式 ---------------- */
  function viewBrowse() {
    var total = QS.length;
    var idx = Math.min(Math.max(state.browseIndex || 0, 0), total - 1);
    state.browseIndex = idx;
    var q = QS[idx];
    var rec = state.progress[q.id];
    var fav = !!(rec && rec.fav);
    var pct = Math.round((idx + 1) / total * 100);
    var head = '<header class="focus-head"><div class="focus-top"><button class="icon-btn" data-action="go" data-path="/home" aria-label="返回首页">' + icon('arrowLeft') + '</button><div class="focus-title">背题模式</div><button class="icon-btn" data-action="browse-reset" aria-label="从头开始">' + icon('refresh') + '</button></div><div class="focus-progress"><div class="bar"><span style="width:' + pct + '%"></span></div><div class="focus-meta"><span>第 ' + (idx + 1) + ' / ' + total + ' 题</span><span>不计入练习记录</span></div></div></header>';
    var card = '<article class="q-card"><div class="q-meta">' + typeBadge(q.type) + '<span class="q-no">题库第 ' + q.no + ' 题</span>' + (q.origNo != null && q.origNo !== q.no ? '<span class="orig-no">原卷 ' + q.origNo + '</span>' : '') + '<div class="q-meta-right">' + favBtn(q.id, fav) + '</div></div><h2 class="q-stem">' + stemHtml(q.stem) + '</h2>' + noteBox(q) + staticAnswerHtml(q) + '<div class="review-answer">正确答案：<b>' + correctLetters(q, [0, 1, 2, 3]) + '</b></div></article>';
    var nav = '<div class="exam-nav"><button class="btn secondary" data-action="browse-prev"' + (idx === 0 ? ' disabled' : '') + '>' + icon('arrowLeft') + '上一题</button><button class="btn primary" data-action="browse-next">' + (idx === total - 1 ? '完成背题' : '下一题') + (idx === total - 1 ? '' : icon('chevron')) + '</button></div>';
    return { html: head + '<main class="focus-body">' + card + nav + '</main>', tab: null };
  }

  /* ---------------- 本轮小结 ---------------- */
  function viewSummary() {
    var s = state.summary;
    var total = s.total || 0;
    var answered = s.answered || 0;
    var wrong = s.wrongIds.length;
    var acc = answered ? Math.round(s.correct / answered * 100) : 0;
    var perfect = wrong === 0 && answered === total;
    var primary = '';
    if (wrong > 0) primary = '<button class="btn primary block lg" data-action="summary-retry">重练本轮错题（' + wrong + ' 题）</button>';
    else if (s.mode !== 'round') primary = '<button class="btn primary block lg" data-action="summary-again">再来一轮</button>';
    var html = '<main class="summary-page"><div class="summary-ico' + (perfect ? ' perfect' : '') + '">' + icon(perfect ? 'award' : 'check') + '</div><h1>' + (perfect ? '本轮全对' : '本轮完成') + '</h1><p class="summary-sub">' + esc(s.title) + ' · ' + total + ' 题</p><div class="summary-stats"><div class="summary-stat"><small>答对</small><b>' + s.correct + '</b></div><div class="summary-stat"><small>答错</small><b>' + wrong + '</b></div><div class="summary-stat"><small>正确率</small><b>' + acc + '%</b></div><div class="summary-stat"><small>用时</small><b>' + fmtClock(s.duration * 1000) + '</b></div></div><p class="summary-note">' + (wrong ? '答错的题已经放进错题本，连续答对 2 次会自动移出。' : (perfect ? '这一轮没有错题。' : '这一轮结束了。')) + '</p><div class="summary-actions">' + primary + '<button class="btn secondary block lg" data-action="go" data-path="/home">返回首页</button></div></main>';
    return { html: html, tab: null };
  }

  /* ---------------- 错题本 / 收藏夹 ---------------- */
  function reviewItemHtml(q, isWrong) {
    var r = state.progress[q.id] || {};
    var fav = !!r.fav;
    var sub = isWrong
      ? '错 ' + (r.wrong || 0) + ' 次'
      : (r.streak >= 2 ? '已掌握' : (r.attempts ? '已练 ' + r.attempts + ' 次' : '未练'));
    return '<details class="review-item"><summary><div class="review-summary-top">' + typeBadge(q.type) + '<span class="review-sub">' + sub + '</span><span class="review-chev">' + icon('chevron') + '</span></div><span class="review-stem">' + stemHtml(q.stem) + '</span></summary><div class="review-body">' + noteBox(q) + staticAnswerHtml(q) + '<div class="review-answer">正确答案：<b>' + correctLetters(q, [0, 1, 2, 3]) + '</b></div><div class="review-actions"><button class="mini-btn' + (fav ? ' on' : '') + '" data-action="toggle-fav" data-id="' + q.id + '">' + (fav ? '已收藏' : '收藏') + '</button><button class="mini-btn danger" data-action="' + (isWrong ? 'remove-wrong' : 'remove-fav') + '" data-id="' + q.id + '">' + (isWrong ? '移出错题本' : '取消收藏') + '</button></div></div></details>';
  }
  function viewReviewList(kind) {
    var isWrong = kind === 'wrong';
    var all = QS.filter(function (q) { var r = state.progress[q.id]; return r && (isWrong ? r.inWrong : r.fav); });
    var filter = isWrong ? ui.wrongFilter : ui.favFilter;
    var counts = { all: all.length, judge: 0, single: 0, multi: 0 };
    all.forEach(function (q) { counts[q.type] += 1; });
    var items = filter === 'all' ? all : all.filter(function (q) { return q.type === filter; });
    var title = isWrong ? '错题本' : '收藏夹';
    var subtitle = isWrong ? '答错的题自动进来，连续答对 2 次自动移出。' : '练题时点右上角的星星，就能把题收在这里。';
    var html = '<header class="page-head"><h1>' + title + '</h1><p>' + subtitle + '</p></header><main class="page-body">';
    if (!all.length) {
      html += '<div class="empty"><div class="empty-ico">' + icon(isWrong ? 'xcircle' : 'star') + '</div><b>' + (isWrong ? '错题本是空的' : '还没有收藏的题') + '</b><p>' + (isWrong ? '去练几题，答错的会自动收进来。' : '练题时点右上角的星星，就能把题收在这里。') + '</p><button class="btn primary" data-action="go" data-path="/home">去练题</button></div></main>';
      return { html: html, tab: isWrong ? 'wrong' : 'favorites' };
    }
    html += '<div class="review-action"><button class="btn primary block lg" data-action="practice-start" data-mode="' + (isWrong ? 'wrong' : 'fav') + '">开始重练（' + all.length + ' 题）</button></div>';
    html += '<div class="filter-row">' + [['all', '全部'], ['judge', '判断'], ['single', '单选'], ['multi', '多选']].map(function (it) {
      return '<button class="filter-chip' + (filter === it[0] ? ' active' : '') + '" data-action="set-filter" data-scope="' + kind + '" data-value="' + it[0] + '">' + it[1] + ' ' + counts[it[0]] + '</button>';
    }).join('') + '</div>';
    if (!items.length) html += '<div class="card"><div class="empty-line">这个题型下没有题目</div></div>';
    html += '<div class="review-list">' + items.map(function (q) { return reviewItemHtml(q, isWrong); }).join('') + '</div></main>';
    return { html: html, tab: isWrong ? 'wrong' : 'favorites' };
  }

  /* ---------------- 统计 ---------------- */
  function last7Days() {
    var arr = [];
    var now = new Date();
    now.setHours(12, 0, 0, 0);
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getTime());
      d.setDate(now.getDate() - i);
      var rec = state.daily[dateKey(d)] || { answered: 0 };
      arr.push({ label: i === 0 ? '今天' : '周' + '日一二三四五六'[d.getDay()], count: rec.answered || 0, isToday: i === 0 });
    }
    return arr;
  }
  function viewStats() {
    var o = getOverview();
    var accText = o.accuracy === null ? '—' : o.accuracy + '%';
    var week = last7Days();
    var max = 1;
    week.forEach(function (d) { if (d.count > max) max = d.count; });
    var weekTotal = 0;
    week.forEach(function (d) { weekTotal += d.count; });
    var bars = week.map(function (d) {
      var h = d.count ? Math.max(6, Math.round(d.count / max * 100)) : 0;
      return '<div class="week-col' + (d.isToday ? ' today' : '') + '"><span class="week-count">' + (d.count || '') + '</span><div class="week-bar-wrap"><div class="week-bar" style="height:' + h + '%"></div></div><span class="week-day">' + d.label + '</span></div>';
    }).join('');
    var typeRows = [['judge', '判断题'], ['single', '单选题'], ['multi', '多选题']].map(function (t) {
      var bt = o.byType[t[0]];
      var pct = bt.total ? Math.round(bt.mastered / bt.total * 100) : 0;
      return '<div class="type-stat-row"><div class="type-stat-head">' + typeBadge(t[0]) + '<span class="mastered-num">已掌握 ' + bt.mastered + ' / ' + bt.total + '</span><span class="acc">正确率 ' + (bt.accuracy === null ? '—' : bt.accuracy + '%') + '</span></div><div class="type-stat-bar"><span style="width:' + pct + '%"></span></div></div>';
    }).join('');
    var hist = state.exams.slice(0, 6).map(function (e) {
      return '<div class="exam-hist-row"><span class="exam-hist-date">' + fmtDateTime(e.date) + '</span><span class="exam-hist-score">' + e.score + ' 分</span><span class="pill ' + (e.pass ? 'pass' : 'fail') + '">' + (e.pass ? '合格' : '未合格') + '</span></div>';
    }).join('');
    var html = '<header class="page-head"><h1>学习统计</h1><p>练了多少、掌握了多少，一眼看清楚。</p></header><main class="page-body">' +
      '<div class="stats-grid"><div class="stat-card"><small>累计答题</small><b>' + o.answered + '</b><span>次</span></div><div class="stat-card"><small>总正确率</small><b>' + accText + '</b></div><div class="stat-card"><small>已练题目</small><b>' + (o.total - o.untouched) + '</b><span>/ ' + o.total + '</span></div><div class="stat-card"><small>已掌握</small><b>' + o.mastered + '</b><span>/ ' + o.total + '</span></div></div>' +
      '<section class="card section-card"><h2>掌握进度</h2><div class="stack-bar">' + (o.mastered ? '<span class="stack-seg mastered" style="flex:' + o.mastered + '"></span>' : '') + (o.learning ? '<span class="stack-seg learning" style="flex:' + o.learning + '"></span>' : '') + (o.untouched ? '<span class="stack-seg" style="flex:' + o.untouched + ';background:#e8efec"></span>' : '') + '</div><div class="progress-legend"><span class="legend-item"><i class="swatch mastered"></i>已掌握 ' + o.mastered + '</span><span class="legend-item"><i class="swatch learning"></i>练过 ' + o.learning + '</span><span class="legend-item"><i class="swatch untouched"></i>未练 ' + o.untouched + '</span></div></section>' +
      '<section class="card section-card"><h2>各题型</h2>' + typeRows + '</section>' +
      '<section class="card section-card"><h2>近 7 天 <small>共答 ' + weekTotal + ' 题</small></h2><div class="week-chart">' + bars + '</div></section>' +
      '<section class="card section-card"><h2>模拟测验记录</h2>' + (hist || '<div class="empty-line">还没有测验记录，去试一次模拟测验吧。</div>') + '</section></main>';
    return { html: html, tab: 'stats' };
  }

  /* ---------------- 设置 ---------------- */
  function viewSettings() {
    var s = state.settings;
    function sw(key, on, label) {
      return '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '" aria-label="' + label + '" data-action="setting-toggle" data-key="' + key + '"><span></span></button>';
    }
    var html = '<header class="page-head with-back"><button class="icon-btn" data-action="go" data-path="/home" aria-label="返回首页">' + icon('arrowLeft') + '</button><h1>设置</h1></header><main class="page-body">' +
      '<section class="card settings-card"><div class="setting-row"><div class="setting-text"><b>选项乱序</b><p>单选、多选题的选项随机排列，避免靠位置记答案。下次开始练习或测验时生效。</p></div>' + sw('shuffleOptions', s.shuffleOptions, '选项乱序') + '</div><div class="setting-row"><div class="setting-text"><b>大字模式</b><p>题干、选项和反馈的字号加大，看着更省力。</p></div>' + sw('largeText', s.largeText, '大字模式') + '</div></section>' +
      '<section class="card install-card"><h2>装到手机桌面</h2><p><b>iPhone：</b>用 Safari 打开本页，点底部的“分享”，选“添加到主屏幕”。</p><p><b>安卓：</b>用 Chrome 打开，点右上角菜单，选“安装应用”或“添加到主屏幕”。</p><p>装好后有独立图标，打开全屏，断网也能用。在微信里也能直接刷，但要装到桌面得换系统浏览器打开。</p></section>' +
      '<section class="card danger-card"><button class="danger-row" data-action="clear-data">' + icon('trash') + '<span><b>清除练习记录</b><small>进度、错题本、收藏和测验成绩都会清空</small></span></button></section>' +
      '<div class="info-note">' + icon('info') + '<div>所有记录只保存在这台手机的浏览器里，不会上传。换手机、换浏览器或清除浏览器数据后记录会丢失。</div></div>' +
      '<div class="about-box"><b>' + esc(BANK_TITLE) + '</b> v' + BANK.meta.version + '<br>题库 ' + BANK.meta.counts.total + ' 题 · 更新 ' + BANK.meta.updated + '<br>题目来源：' + esc(BANK.meta.source || '未注明') + '</div></main>';
    return { html: html, tab: null };
  }

  /* ---------------- 模拟测验入口 ---------------- */
  function viewExamIntro() {
    var rows = EXAM.sections.map(function (sec) {
      return '<div class="exam-rule-row">' + typeBadge(sec.type) + '<span class="exam-rule-count">' + sec.count + ' 题 × ' + sec.each + ' 分</span><span class="exam-rule-score">' + (sec.count * sec.each) + ' 分</span></div>';
    }).join('');
    var e = state.exam, last = state.lastExam;
    var active = '';
    if (e) {
      active = '<div class="card exam-active-card"><b>有一场模拟测验还没交卷</b><p>已答 ' + countExamAnswered(e) + ' / ' + e.ids.length + ' 题 · 当前第 ' + (e.index + 1) + ' 题</p><div class="btn-row"><button class="btn primary" data-action="go" data-path="/exam">继续考试</button><button class="btn secondary" data-action="exam-restart">重新开始</button></div></div>';
    }
    var lastCard = '';
    if (last) lastCard = '<div class="card exam-last-card"><div class="last-copy"><b>上次成绩：' + last.score + ' 分 · ' + (last.pass ? '合格' : '未合格') + '</b>' + fmtDateTime(last.date) + ' · 答对 ' + last.correctCount + ' / ' + last.total + ' 题</div><button class="link-btn" data-action="go" data-path="/exam-result">查看试卷</button></div>';
    var start = e ? '' : '<div class="exam-start-wrap"><button class="btn primary block lg" data-action="start-exam">开始考试</button></div>';
    var html = '<header class="focus-head"><div class="focus-top"><button class="icon-btn" data-action="go" data-path="/home" aria-label="返回首页">' + icon('arrowLeft') + '</button><div class="focus-title">模拟测验</div><span style="width:40px"></span></div></header><main class="focus-body">' +
      '<section class="card exam-intro-card"><div class="exam-big-ico">' + icon('clipboard') + '</div><h2>模拟测验</h2><p class="exam-intro-sub">' + EXAM.total + ' 题 · 满分 ' + EXAM.full + ' 分 · ' + EXAM.pass + ' 分合格</p><div class="exam-rule-table">' + rows + '<div class="exam-rule-row total"><span>合计</span><span class="exam-rule-count">' + EXAM.total + ' 题</span><span class="exam-rule-score">' + EXAM.full + ' 分</span></div></div><p class="exam-rules-note"><b>计分：</b>多选题全部选对才得分，少选、多选、错选都不得分。答对得分，答错或不答不得分。<br><b>规则：</b>不限时，交卷后统一判分；每次从题库随机抽题。错题和不答的题都会进入错题本。</p></section>' +
      start + active + lastCard + '</main>';
    return { html: html, tab: null };
  }

  /* ---------------- 考试进行中 ---------------- */
  function viewExam() {
    var e = state.exam;
    var total = e.ids.length;
    var idx = Math.min(Math.max(e.index || 0, 0), total - 1);
    e.index = idx;
    var q = QMAP[e.ids[idx]];
    var order = e.orders[q.id] || [0, 1, 2, 3];
    var has = Object.prototype.hasOwnProperty.call(e.answers, q.id);
    var val = has ? e.answers[q.id] : null;
    var flagged = !!e.flags[q.id];
    var answeredCount = countExamAnswered(e);
    var pct = Math.round((idx + 1) / total * 100);
    var body = '';
    if (q.type === 'judge') {
      var jb = function (v, label, mark) {
        var sel = has && val === v;
        return '<button class="judge-btn' + (sel ? ' selected' : '') + '" data-action="exam-select-judge" data-value="' + v + '" aria-pressed="' + sel + '"><span class="judge-mark">' + mark + '</span><span>' + label + '</span></button>';
      };
      body = '<div class="judge-row">' + jb(true, '正确', '✓') + jb(false, '错误', '✗') + '</div>';
    } else if (q.type === 'single') {
      body = '<div class="options">' + order.map(function (orig, pos) {
        var sel = has && val === orig;
        return '<button class="option' + (sel ? ' selected' : '') + '" data-action="exam-select-single" data-orig="' + orig + '" aria-pressed="' + sel + '"><span class="opt-letter">' + 'ABCD'[pos] + '</span><span class="opt-text">' + esc(q.options[orig]) + '</span>' + (sel ? '<span class="opt-mark">' + icon('check') + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    } else {
      var arr = has && Array.isArray(val) ? val : [];
      body = '<div class="options">' + order.map(function (orig, pos) {
        var sel = arr.indexOf(orig) !== -1;
        return '<button class="option' + (sel ? ' selected' : '') + '" data-action="exam-select-multi" data-orig="' + orig + '" aria-pressed="' + sel + '"><span class="opt-letter">' + 'ABCD'[pos] + '</span><span class="opt-text">' + esc(q.options[orig]) + '</span>' + (sel ? '<span class="opt-mark">' + icon('check') + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }
    var head = '<header class="focus-head"><div class="focus-top"><button class="icon-btn" data-action="go" data-path="/home" aria-label="返回首页">' + icon('arrowLeft') + '</button><div class="focus-title">模拟测验</div><button class="icon-btn" data-action="exam-sheet-open" aria-label="答题卡">' + icon('grid') + '</button></div><div class="focus-progress"><div class="bar"><span style="width:' + pct + '%"></span></div><div class="focus-meta"><span>第 ' + (idx + 1) + ' / ' + total + ' 题</span><span>已答 ' + answeredCount + ' / ' + total + ' · <span class="exam-clock" id="exam-clock">用时 00:00</span></span></div></div></header>';
    var card = '<article class="q-card"><div class="q-meta">' + typeBadge(q.type) + '<span class="q-no">题库第 ' + q.no + ' 题</span>' + (q.origNo != null && q.origNo !== q.no ? '<span class="orig-no">原卷 ' + q.origNo + '</span>' : '') + '<div class="q-meta-right"><button class="mark-btn' + (flagged ? ' on' : '') + '" data-action="exam-flag" aria-pressed="' + flagged + '">' + icon('flag') + (flagged ? '已标记' : '标记') + '</button></div></div><h2 class="q-stem">' + stemHtml(q.stem) + '</h2>' + noteBox(q) + body + '</article>';
    var nav = '<div class="exam-nav"><button class="btn secondary" data-action="exam-prev"' + (idx === 0 ? ' disabled' : '') + '>' + icon('arrowLeft') + '上一题</button><button class="btn primary" data-action="exam-next">' + (idx === total - 1 ? '答题卡 / 交卷' : '下一题') + (idx === total - 1 ? '' : icon('chevron')) + '</button></div><p class="exam-tip">答案可以随时修改；点右上角答题卡可以跳题或交卷。</p>';
    return { html: head + '<main class="focus-body">' + card + nav + '</main>', tab: null };
  }

  /* ---------------- 测验结果 ---------------- */
  function examReviewItemHtml(d, no) {
    var q = QMAP[d.id];
    var order = d.order || [0, 1, 2, 3];
    var has;
    if (q.type === 'judge' || q.type === 'single') has = d.selected !== null && d.selected !== undefined;
    else has = Array.isArray(d.selected) && d.selected.length > 0;
    var yourText = has
      ? (q.type === 'judge' ? (d.selected ? '正确' : '错误') : selectedLetters(q, order, d.selected))
      : '未作答';
    var correctText = correctLetters(q, order);
    var optsHtml;
    if (q.type === 'judge') {
      optsHtml = '<div class="judge-row">' + [true, false].map(function (v) {
        var cls = 'judge-btn static';
        if (v === q.answer) cls += ' correct';
        else if (has && v === d.selected) cls += ' wrong';
        else cls += ' dim';
        return '<div class="' + cls + '"><span class="judge-mark">' + (v ? '✓' : '✗') + '</span><span>' + (v ? '正确' : '错误') + '</span></div>';
      }).join('') + '</div>';
    } else {
      var correctSet = q.type === 'single' ? [q.answer] : q.answer;
      var selArr = has ? (q.type === 'single' ? [d.selected] : d.selected) : [];
      optsHtml = '<div class="options">' + order.map(function (orig, pos) {
        var isCorrect = correctSet.indexOf(orig) !== -1;
        var isSelected = selArr.indexOf(orig) !== -1;
        var cls = 'option static';
        if (isCorrect) cls += ' correct';
        else if (isSelected) cls += ' wrong';
        else cls += ' dim';
        var mark = isCorrect ? icon('check') : (isSelected ? icon('x') : '');
        return '<div class="' + cls + '"><span class="opt-letter">' + 'ABCD'[pos] + '</span><span class="opt-text">' + esc(q.options[orig]) + '</span>' + (mark ? '<span class="opt-mark">' + mark + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    return '<details class="review-item result-review-item"><summary><div class="review-summary-top"><span class="review-no">第 ' + no + ' 题</span>' + typeBadge(q.type) + '<span class="result-mark ' + (d.correct ? 'ok' : 'bad') + '">' + icon(d.correct ? 'check' : 'x') + '</span><span class="review-chev">' + icon('chevron') + '</span></div><span class="review-stem">' + stemHtml(q.stem) + '</span></summary><div class="review-body">' + noteBox(q) + optsHtml + '<div class="result-answer-line">你的答案：<span class="' + (d.correct ? 'right-ans' : 'wrong-ans') + '">' + yourText + '</span>　正确答案：<span class="right-ans">' + correctText + '</span></div></div></details>';
  }
  function viewExamResult() {
    var r = state.lastExam;
    var wrongCount = 0;
    r.details.forEach(function (d) { if (!d.correct) wrongCount += 1; });
    var sections = EXAM.sections.map(function (sec) {
      var got = 0, correct = 0;
      r.details.forEach(function (d) {
        if (QMAP[d.id].type === sec.type) {
          got += d.points;
          if (d.correct) correct += 1;
        }
      });
      return { type: sec.type, count: sec.count, each: sec.each, correct: correct, got: got, full: sec.count * sec.each };
    });
    var sectionRows = sections.map(function (s) {
      var pct = s.full ? Math.round(s.got / s.full * 100) : 0;
      return '<div class="result-section-row"><div class="result-section-top">' + typeBadge(s.type) + '<span>答对 ' + s.correct + ' / ' + s.count + '</span><span class="got">' + s.got + ' 分</span><span class="full">/ ' + s.full + '</span></div><div class="result-section-bar"><span style="width:' + pct + '%"></span></div></div>';
    }).join('');
    var filter = ui.resultFilter;
    if (filter === 'wrong' && wrongCount === 0) filter = 'all';
    var allItems = r.details.map(function (d, i) { return { d: d, no: i + 1 }; });
    var shown = filter === 'wrong' ? allItems.filter(function (x) { return !x.d.correct; }) : allItems;
    var items = shown.map(function (x) { return examReviewItemHtml(x.d, x.no); }).join('');
    var html = '<div class="result-hero ' + (r.pass ? 'pass' : 'fail') + '"><div class="score-ring" style="--p:' + r.score + '"><b>' + r.score + '<small>分</small></b></div><div class="result-status ' + (r.pass ? 'pass' : 'fail') + '">' + icon(r.pass ? 'award' : 'alert') + (r.pass ? '合格' : '未合格') + '</div><div class="result-sub">满分 ' + EXAM.full + ' 分 · 合格线 ' + EXAM.pass + ' 分</div></div>' +
      '<main class="result-body"><div class="result-stats"><div class="result-stat"><small>答对</small><b>' + r.correctCount + ' / ' + r.total + '</b></div><div class="result-stat"><small>用时</small><b>' + fmtClock(r.duration * 1000) + '</b></div><div class="result-stat"><small>错题</small><b>' + wrongCount + ' 题</b></div></div>' +
      '<section class="card section-card"><h2>分题型得分</h2>' + sectionRows + '</section>' +
      '<div class="result-review-head"><h2>试卷回顾</h2><div class="result-filter"><button class="filter-chip' + (filter === 'wrong' ? ' active' : '') + '" data-action="result-filter" data-value="wrong"' + (wrongCount === 0 ? ' disabled' : '') + '>只看错题 ' + wrongCount + '</button><button class="filter-chip' + (filter === 'all' ? ' active' : '') + '" data-action="result-filter" data-value="all">全部 ' + r.total + '</button></div></div>' +
      '<div class="review-list">' + (items || '<div class="card"><div class="empty-line">没有错题，全部答对了。</div></div>') + '</div>' +
      '<div class="result-actions"><button class="btn primary block lg" data-action="exam-retake">再考一次</button><button class="btn secondary block lg" data-action="go" data-path="/home">返回首页</button></div></main>';
    return { html: html, tab: null };
  }

  /* ---------------- 路由与渲染 ---------------- */
  function currentPath() {
    var h = location.hash.replace(/^#/, '');
    if (!h) h = '/home';
    if (h.charAt(0) !== '/') h = '/' + h;
    return h;
  }
  function go(path) {
    if (currentPath() === path) { render(); window.scrollTo(0, 0); }
    else location.hash = '#' + path;
  }
  function renderTabbar(active) {
    var o = getOverview();
    var items = [
      { tab: 'home', path: '/home', icon: 'home', label: '首页' },
      { tab: 'wrong', path: '/wrong', icon: 'xcircle', label: '错题本', badge: o.wrong },
      { tab: 'favorites', path: '/favorites', icon: 'star', label: '收藏', badge: o.fav },
      { tab: 'stats', path: '/stats', icon: 'chart', label: '统计' }
    ];
    tabbarEl.hidden = !active;
    if (!active) { tabbarEl.innerHTML = ''; return; }
    tabbarEl.innerHTML = items.map(function (it) {
      var b = it.badge ? '<span class="tab-badge">' + (it.badge > 99 ? '99+' : it.badge) + '</span>' : '';
      return '<button class="tab' + (active === it.tab ? ' active' : '') + '" data-action="go" data-path="' + it.path + '" aria-label="' + it.label + (it.badge ? '，' + it.badge + ' 题' : '') + '"' + (active === it.tab ? ' aria-current="page"' : '') + '>' + icon(it.icon) + '<span>' + it.label + '</span>' + b + '</button>';
    }).join('');
  }
  function stopExamClock() {
    if (ui.examTimer) { clearInterval(ui.examTimer); ui.examTimer = null; }
  }
  function startExamClock() {
    stopExamClock();
    var update = function () {
      var el = document.getElementById('exam-clock');
      if (el && state.exam) el.textContent = '用时 ' + fmtClock(Date.now() - state.exam.startedAt);
    };
    update();
    ui.examTimer = setInterval(update, 1000);
  }
  function render() {
    var path = currentPath();
    if (path === '/practice' && !state.session) { location.replace('#/home'); return; }
    if (path === '/summary' && !state.summary) { location.replace('#/home'); return; }
    if (path === '/exam' && !state.exam) { location.replace('#/exam-intro'); return; }
    if (path === '/exam-result' && !state.lastExam) { location.replace('#/home'); return; }
    var routeChanged = ui.lastPath !== path;
    if (routeChanged) { closeSheet(); closeConfirm(); }
    ui.lastPath = path;
    stopExamClock();
    applySettings();
    var out;
    switch (path) {
      case '/home': out = viewHome(); break;
      case '/practice': out = viewPractice(); break;
      case '/browse': out = viewBrowse(); break;
      case '/summary': out = viewSummary(); break;
      case '/wrong': out = viewReviewList('wrong'); break;
      case '/favorites': out = viewReviewList('fav'); break;
      case '/stats': out = viewStats(); break;
      case '/settings': out = viewSettings(); break;
      case '/exam-intro': out = viewExamIntro(); break;
      case '/exam': out = viewExam(); break;
      case '/exam-result': out = viewExamResult(); break;
      default: location.replace('#/home'); return;
    }
    appEl.innerHTML = out.html;
    renderTabbar(out.tab || null);
    document.body.classList.toggle('with-nav', !!out.tab);
    if (routeChanged) window.scrollTo(0, 0);
    if (path === '/exam') startExamClock();
  }
  function rerenderKeepScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    render();
    window.scrollTo(0, y);
  }
  function scrollToFeedback() {
    requestAnimationFrame(function () {
      var el = document.querySelector('.feedback');
      if (!el) return;
      try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      catch (e) { el.scrollIntoView(false); }
    });
  }

  /* ---------------- 交互 ---------------- */
  function currentQuestion() {
    var s = state.session;
    if (!s) return null;
    return QMAP[s.ids[s.index]];
  }
  function handleAction(action, el, e) {
    switch (action) {
      case 'go': {
        var path = el.dataset.path;
        if (path) go(path);
        break;
      }
      case 'practice-start':
        requestPractice(el.dataset.mode);
        break;

      case 'answer-judge': {
        var s = state.session;
        if (!s) return;
        var q = currentQuestion();
        if (!q || s.answered[q.id]) return;
        var val = el.dataset.value === 'true';
        var correct = val === q.answer;
        s.answered[q.id] = { selected: val, correct: correct, revealed: false };
        recordAnswer(q.id, correct);
        render();
        scrollToFeedback();
        break;
      }
      case 'answer-single': {
        var s1 = state.session;
        if (!s1) return;
        var q1 = currentQuestion();
        if (!q1 || s1.answered[q1.id]) return;
        var orig = Number(el.dataset.orig);
        var ok1 = orig === q1.answer;
        s1.answered[q1.id] = { selected: orig, correct: ok1, revealed: false };
        recordAnswer(q1.id, ok1);
        render();
        scrollToFeedback();
        break;
      }
      case 'toggle-multi': {
        var s2 = state.session;
        if (!s2) return;
        var q2 = currentQuestion();
        if (!q2 || s2.answered[q2.id]) return;
        var orig2 = Number(el.dataset.orig);
        var draft = s2.drafts[q2.id] || [];
        var at = draft.indexOf(orig2);
        if (at === -1) draft.push(orig2); else draft.splice(at, 1);
        draft.sort(function (a, b) { return a - b; });
        s2.drafts[q2.id] = draft;
        saveState();
        rerenderKeepScroll();
        break;
      }
      case 'submit-multi': {
        var s3 = state.session;
        if (!s3) return;
        var q3 = currentQuestion();
        if (!q3 || s3.answered[q3.id]) return;
        var draft3 = (s3.drafts[q3.id] || []).slice().sort(function (a, b) { return a - b; });
        if (!draft3.length) return;
        var ok3 = draft3.length === q3.answer.length && q3.answer.every(function (a) { return draft3.indexOf(a) !== -1; });
        s3.answered[q3.id] = { selected: draft3, correct: ok3, revealed: false };
        delete s3.drafts[q3.id];
        recordAnswer(q3.id, ok3);
        render();
        scrollToFeedback();
        break;
      }
      case 'reveal': {
        var s4 = state.session;
        if (!s4) return;
        var q4 = currentQuestion();
        if (!q4 || s4.answered[q4.id]) return;
        s4.answered[q4.id] = { selected: q4.type === 'judge' ? null : (q4.type === 'single' ? null : []), correct: false, revealed: true };
        recordAnswer(q4.id, false);
        render();
        scrollToFeedback();
        break;
      }
      case 'next': {
        var s5 = state.session;
        if (!s5) return;
        var q5 = currentQuestion();
        if (!q5 || !s5.answered[q5.id]) return;
        var left = s5.ids.filter(function (id) { return !s5.answered[id]; }).length;
        if (left === 0) {
          finishPractice();
        } else if (s5.index >= s5.ids.length - 1) {
          toast('还有 ' + left + ' 题没做，可以在答题卡里补上');
          openPracticeSheet();
        } else {
          s5.index += 1;
          saveState();
          render();
          window.scrollTo(0, 0);
        }
        break;
      }
      case 'open-sheet':
        openPracticeSheet();
        break;
      case 'exam-sheet-open':
        openExamSheet();
        break;
      case 'close-sheet':
        closeSheet();
        break;
      case 'sheet-backdrop':
        if (e.target === el) closeSheet();
        break;
      case 'modal-cancel':
        if (e.target === el) closeConfirm();
        break;
      case 'confirm-ok':
        confirmOk();
        break;
      case 'confirm-cancel':
        closeConfirm();
        break;
      case 'sheet-jump': {
        var i = Number(el.dataset.index);
        if (ui.sheet === 'practice' && state.session) {
          state.session.index = i;
          saveState();
          closeSheet();
          render();
          window.scrollTo(0, 0);
        } else if (ui.sheet === 'exam' && state.exam) {
          state.exam.index = i;
          saveState();
          closeSheet();
          render();
          window.scrollTo(0, 0);
        }
        break;
      }
      case 'finish-practice': {
        var s6 = state.session;
        if (!s6) return;
        if (Object.keys(s6.answered).length < s6.ids.length) { toast('还有题没做完'); return; }
        closeSheet();
        finishPractice();
        break;
      }
      case 'toggle-fav': {
        var id = el.dataset.id;
        if (!id) return;
        var rec = ensureRec(id);
        rec.fav = !rec.fav;
        saveState();
        var on = rec.fav;
        toast(on ? '已收藏' : '已取消收藏');
        if (currentPath() === '/wrong') {
          el.classList.toggle('on', on);
          el.textContent = on ? '已收藏' : '收藏';
          renderTabbar('wrong');
        } else if (currentPath() === '/favorites') {
          render();
        } else {
          rerenderKeepScroll();
        }
        break;
      }
      case 'remove-wrong': {
        var rid = el.dataset.id;
        if (!rid) return;
        ensureRec(rid).inWrong = false;
        saveState();
        render();
        toast('已移出错题本');
        break;
      }
      case 'remove-fav': {
        var fid = el.dataset.id;
        if (!fid) return;
        ensureRec(fid).fav = false;
        saveState();
        render();
        toast('已取消收藏');
        break;
      }
      case 'set-filter': {
        var scope = el.dataset.scope;
        var value = el.dataset.value;
        if (scope === 'wrong') ui.wrongFilter = value;
        else ui.favFilter = value;
        render();
        break;
      }
      case 'summary-retry': {
        var sm = state.summary;
        if (!sm || !sm.wrongIds.length) return;
        doStartPractice('round', { ids: sm.wrongIds.slice(), title: '本轮错题' });
        break;
      }
      case 'summary-again': {
        var sm2 = state.summary;
        if (!sm2) return;
        doStartPractice(sm2.mode);
        break;
      }
      case 'setting-toggle': {
        var key = el.dataset.key;
        if (!key || !(key in state.settings)) return;
        state.settings[key] = !state.settings[key];
        saveState();
        applySettings();
        render();
        if (key === 'shuffleOptions') toast(state.settings.shuffleOptions ? '选项乱序已开启，下次开始生效' : '选项乱序已关闭，下次开始生效');
        else toast(state.settings.largeText ? '大字模式已开启' : '大字模式已关闭');
        break;
      }
      case 'clear-data': {
        openConfirm({
          title: '清除全部练习记录？',
          message: '错题本、收藏、练习进度、统计和模拟测验成绩都会被清空，不能恢复。题库不受影响。',
          confirmText: '清除记录', cancelText: '取消', danger: true,
          onConfirm: clearAllData
        });
        break;
      }
      case 'browse-prev': {
        if (state.browseIndex > 0) { state.browseIndex -= 1; saveState(); render(); window.scrollTo(0, 0); }
        break;
      }
      case 'browse-next': {
        if (state.browseIndex >= QS.length - 1) { state.browseIndex = 0; saveState(); toast('已经看完全部题目'); go('/home'); }
        else { state.browseIndex += 1; saveState(); render(); window.scrollTo(0, 0); }
        break;
      }
      case 'browse-reset': {
        state.browseIndex = 0; saveState(); render(); window.scrollTo(0, 0); toast('已回到第 1 题');
        break;
      }
      case 'start-exam':
        startExam();
        break;
      case 'exam-restart': {
        openConfirm({
          title: '重新开始考试？',
          message: '当前这场还没交卷，重新开始会丢掉这一场的作答。',
          confirmText: '重新开始', cancelText: '继续这场',
          onConfirm: startExam
        });
        break;
      }
      case 'exam-flag': {
        var e0 = state.exam;
        if (!e0) return;
        var qid0 = e0.ids[e0.index];
        e0.flags[qid0] = !e0.flags[qid0];
        saveState();
        rerenderKeepScroll();
        break;
      }
      case 'exam-select-judge': {
        var e1 = state.exam;
        if (!e1) return;
        var qid1 = e1.ids[e1.index];
        e1.answers[qid1] = el.dataset.value === 'true';
        saveState();
        rerenderKeepScroll();
        break;
      }
      case 'exam-select-single': {
        var e2 = state.exam;
        if (!e2) return;
        var qid2 = e2.ids[e2.index];
        e2.answers[qid2] = Number(el.dataset.orig);
        saveState();
        rerenderKeepScroll();
        break;
      }
      case 'exam-select-multi': {
        var e3 = state.exam;
        if (!e3) return;
        var qid3 = e3.ids[e3.index];
        var arr3 = Array.isArray(e3.answers[qid3]) ? e3.answers[qid3].slice() : [];
        var orig3 = Number(el.dataset.orig);
        var at3 = arr3.indexOf(orig3);
        if (at3 === -1) arr3.push(orig3); else arr3.splice(at3, 1);
        if (arr3.length) e3.answers[qid3] = arr3; else delete e3.answers[qid3];
        saveState();
        rerenderKeepScroll();
        break;
      }
      case 'exam-prev': {
        var e4 = state.exam;
        if (e4 && e4.index > 0) { e4.index -= 1; saveState(); render(); window.scrollTo(0, 0); }
        break;
      }
      case 'exam-next': {
        var e5 = state.exam;
        if (!e5) return;
        if (e5.index < e5.ids.length - 1) { e5.index += 1; saveState(); render(); window.scrollTo(0, 0); }
        else openExamSheet();
        break;
      }
      case 'exam-submit-request': {
        closeSheet();
        var e6 = state.exam;
        if (!e6) return;
        var unanswered = e6.ids.length - countExamAnswered(e6);
        if (unanswered > 0) {
          openConfirm({
            title: '还有 ' + unanswered + ' 题没答',
            message: '未作答的题按答错计分，也会加入错题本。确定现在交卷吗？',
            confirmText: '确定交卷', cancelText: '回去检查',
            onConfirm: submitExam
          });
        } else {
          openConfirm({
            title: '确定交卷吗？',
            message: '交卷后不能修改答案，会立刻出成绩。',
            confirmText: '交卷', cancelText: '再检查一下',
            onConfirm: submitExam
          });
        }
        break;
      }
      case 'exam-retake':
        startExam();
        break;
      case 'result-filter': {
        ui.resultFilter = el.dataset.value || 'all';
        rerenderKeepScroll();
        break;
      }
      default:
        break;
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    if (el.disabled) return;
    handleAction(el.dataset.action, el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (ui.confirm) closeConfirm();
    else if (ui.sheet) closeSheet();
  });
  window.addEventListener('hashchange', render);

  /* ---------------- 启动 ---------------- */
  document.title = BANK_TITLE;
  applySettings();
  render();
  saveState();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    var hadController = !!navigator.serviceWorker.controller;
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
