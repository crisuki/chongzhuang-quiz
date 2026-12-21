/* End-to-end tests for 充装刷题 using headless Chrome + CDP. */
const { launch, sleep } = require('./cdp');
const path = require('path');
const fs = require('fs');
const BANK = require('./questions_final.json');
const QMAP = {};
BANK.questions.forEach(q => { QMAP[q.id] = q; });

const BASE = 'http://127.0.0.1:8765/index.html';
let passed = 0;
function ok(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
  passed += 1;
  console.log('  ok - ' + msg);
}
function section(name) { console.log('\n== ' + name + ' =='); }

async function getState(cdp) {
  return await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1'))");
}
async function evalClick(cdp, selector) {
  const res = await cdp.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
  if (!res) throw new Error('click target not found: ' + selector);
  await sleep(35);
}
async function waitFor(cdp, expr, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await cdp.eval(expr)) return true; } catch (e) {}
    await sleep(80);
  }
  throw new Error('waitFor timeout: ' + expr);
}
async function reset(cdp) {
  await cdp.eval("localStorage.clear(); sessionStorage.clear(); location.hash = '#/home'; location.reload();");
  await sleep(800);
  await waitFor(cdp, "!!document.querySelector('.hero')");
}
async function home(cdp) {
  await cdp.eval("location.hash = '#/home'");
  await sleep(150);
  await waitFor(cdp, "!!document.querySelector('.hero')");
}
async function answerCurrentPractice(cdp, correct) {
  const st = await getState(cdp);
  ok(!!st.session, 'practice session exists');
  const q = QMAP[st.session.ids[st.session.index]];
  if (q.type === 'judge') {
    const val = correct ? q.answer : !q.answer;
    await evalClick(cdp, `[data-action="answer-judge"][data-value="${val}"]`);
  } else if (q.type === 'single') {
    const orig = correct ? q.answer : (q.answer + 1) % 4;
    await evalClick(cdp, `[data-action="answer-single"][data-orig="${orig}"]`);
  } else {
    const chosen = correct ? q.answer.slice() : [q.answer[0]];
    for (const orig of chosen) await evalClick(cdp, `[data-action="toggle-multi"][data-orig="${orig}"]`);
    await evalClick(cdp, '[data-action="submit-multi"]');
  }
  const st2 = await getState(cdp);
  const a = st2.session.answered[q.id];
  ok(a && a.correct === correct, `${q.id} recorded correct=${correct}`);
  return q;
}
async function examAnswerCurrent(cdp, how) {
  // how: 'correct' | 'partial-multi'
  const st = await getState(cdp);
  const e = st.exam;
  const q = QMAP[e.ids[e.index]];
  const has = Object.prototype.hasOwnProperty.call(e.answers, q.id);
  if (has) return q;
  if (q.type === 'judge') {
    await evalClick(cdp, `[data-action="exam-select-judge"][data-value="${q.answer}"]`);
  } else if (q.type === 'single') {
    await evalClick(cdp, `[data-action="exam-select-single"][data-orig="${q.answer}"]`);
  } else {
    const chosen = how === 'partial-multi' ? [q.answer[0]] : q.answer.slice();
    for (const orig of chosen) await evalClick(cdp, `[data-action="exam-select-multi"][data-orig="${orig}"]`);
  }
  return q;
}

(async () => {
  const cdp = await launch({ port: 9340 });
  const shot = (name) => cdp.screenshot(path.join(__dirname, 'shots', name));
  try {
    await cdp.setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: BASE + '#/home' });
    await sleep(1200);

    /* ============ A. 练习基础 ============ */
    section('A. 首页 / 顺序练习 / 答题卡 / 错题本 / 收藏 / 掌握度');
    await reset(cdp);
    let st = await getState(cdp);
    ok(!!st && st.stats.answered === 0, 'fresh state after reset');
    let text = await cdp.eval("document.querySelector('.hero').innerText");
    ok(text.includes('充装刷题') && text.includes('0/ 117') || text.includes('0 / 117'), 'home hero shows 0 / 117');
    ok((await cdp.eval("document.querySelectorAll('.mode-card').length")) === 6, 'home shows 6 practice modes');
    ok((await cdp.eval("document.querySelectorAll('.type-card').length")) === 3, 'home shows 3 type cards');
    ok((await cdp.eval("document.querySelector('.tabbar').innerText")).includes('错题本'), 'bottom tabbar rendered');

    await evalClick(cdp, '.mode-card[data-mode="seq"]');
    await waitFor(cdp, "location.hash === '#/practice'");
    st = await getState(cdp);
    ok(st.session.mode === 'seq' && st.session.ids.length === 117 && st.session.index === 0, 'sequence session: 117 questions at index 0');
    ok((await cdp.eval("document.querySelector('.q-stem').textContent")) === QMAP.J01.stem, 'first question is J01');
    await shot('test-a-01-practice.png');

    // J01: answer wrong on purpose
    await evalClick(cdp, '[data-action="answer-judge"][data-value="false"]');
    let fb = await cdp.eval("document.querySelector('.feedback').innerText");
    ok(fb.includes('回答错误') && fb.includes('正确答案：正确'), 'wrong judge answer shows feedback with correct answer');
    st = await getState(cdp);
    ok(st.progress.J01.attempts === 1 && st.progress.J01.wrong === 1 && st.progress.J01.inWrong === true && st.progress.J01.streak === 0, 'J01 recorded wrong and added to wrong book');
    ok((await cdp.eval("document.querySelectorAll('.judge-btn.correct').length")) === 1 && (await cdp.eval("document.querySelectorAll('.judge-btn.wrong').length")) === 1, 'judge buttons coloured correct/wrong');

    // favorite J01
    await evalClick(cdp, '.fav-btn');
    st = await getState(cdp);
    ok(st.progress.J01.fav === true, 'J01 favorited');
    ok((await cdp.eval("document.querySelector('.fav-btn').classList.contains('on')")) === true, 'star button shows on state');

    await evalClick(cdp, '[data-action="next"]');
    st = await getState(cdp);
    ok(st.session.index === 1 && (await cdp.eval("document.querySelector('.q-stem').textContent")) === QMAP.J02.stem, 'next goes to J02');
    await answerCurrentPractice(cdp, true);
    fb = await cdp.eval("document.querySelector('.feedback').innerText");
    ok(fb.includes('回答正确') && fb.includes('连续答对 1 次'), 'correct judge feedback shows streak hint');
    await evalClick(cdp, '[data-action="next"]');
    st = await getState(cdp);
    ok(st.session.index === 2, 'next goes to J03');

    // answer card
    await evalClick(cdp, '[data-action="open-sheet"]');
    ok((await cdp.eval("document.querySelectorAll('.sheet-cell').length")) === 117, 'answer card has 117 cells');
    ok((await cdp.eval("document.querySelector('.sheet-cell[data-index=\"0\"]').classList.contains('bad')")) === true, 'answer card marks J01 as wrong');
    ok((await cdp.eval("document.querySelector('.sheet-cell[data-index=\"1\"]').classList.contains('ok')")) === true, 'answer card marks J02 as correct');
    ok((await cdp.eval("document.querySelector('.sheet-cell[data-index=\"2\"]').classList.contains('current')")) === true, 'answer card marks current question');
    await shot('test-a-02-answer-card.png');
    await evalClick(cdp, '.sheet-cell[data-index="44"]');
    await waitFor(cdp, "!document.querySelector('.sheet')");
    st = await getState(cdp);
    ok(st.session.index === 44 && st.session.ids[44] === 'S01', 'answer card jumps to S01');
    ok((await cdp.eval("document.querySelectorAll('.option').length")) === 4, 'single choice renders 4 options');
    const orderS01 = st.session.orders.S01;
    ok(orderS01 && orderS01.slice().sort().join('') === '0123', 'S01 option order is a permutation of 0..3');
    await shot('test-a-03-single.png');
    // answer S01 correctly via shuffled mapping
    await evalClick(cdp, `[data-action="answer-single"][data-orig="${QMAP.S01.answer}"]`);
    st = await getState(cdp);
    ok(st.session.answered.S01.correct === true, 'S01 answered correctly via original option index');
    fb = await cdp.eval("document.querySelector('.feedback').innerText");
    const expLetters = ['A', 'B', 'C', 'D'][orderS01.indexOf(QMAP.S01.answer)];
    ok(fb.includes('正确答案：' + expLetters), 'feedback shows shuffled correct letter ' + expLetters);
    await shot('test-a-04-single-feedback.png');
    await evalClick(cdp, '[data-action="next"]');
    await answerCurrentPractice(cdp, true); // S02
    await evalClick(cdp, '[data-action="next"]'); // S03
    st = await getState(cdp);
    ok(st.session.ids[st.session.index] === 'S03', 'moved to S03');

    // jump to M01
    await evalClick(cdp, '[data-action="open-sheet"]');
    await evalClick(cdp, '.sheet-cell[data-index="95"]');
    await waitFor(cdp, "!document.querySelector('.sheet')");
    st = await getState(cdp);
    ok(st.session.ids[st.session.index] === 'M01', 'answer card jumps to M01');
    ok((await cdp.eval("document.querySelectorAll('.option').length")) === 4, 'multi choice renders 4 options');
    await shot('test-a-05-multi.png');
    // partial selection then select all
    await evalClick(cdp, '[data-action="toggle-multi"][data-orig="0"]');
    st = await getState(cdp);
    ok(st.session.drafts.M01.length === 1, 'multi draft persisted');
    ok((await cdp.eval("document.querySelector('.multi-submit').disabled")) === false, 'multi submit enabled after selection');
    await evalClick(cdp, '[data-action="toggle-multi"][data-orig="1"]');
    await evalClick(cdp, '[data-action="toggle-multi"][data-orig="2"]');
    await evalClick(cdp, '[data-action="toggle-multi"][data-orig="3"]');
    await evalClick(cdp, '[data-action="submit-multi"]');
    st = await getState(cdp);
    ok(st.session.answered.M01.correct === true, 'M01 answered correctly after selecting all four');
    await shot('test-a-06-multi-feedback.png');
    await evalClick(cdp, '[data-action="next"]');
    // M02 reveal
    st = await getState(cdp);
    ok(st.session.ids[st.session.index] === 'M02', 'next goes to M02');
    await evalClick(cdp, '[data-action="reveal"]');
    st = await getState(cdp);
    ok(st.session.answered.M02.revealed === true && st.session.answered.M02.correct === false, 'reveal marks M02 wrong and revealed');
    ok(st.progress.M02.inWrong === true, 'revealed M02 goes into wrong book');
    ok((await cdp.eval("document.querySelectorAll('.option.correct').length")) === 4, 'reveal highlights all 4 correct options');
    await shot('test-a-07-reveal.png');
    await evalClick(cdp, '[data-action="next"]');
    st = await getState(cdp);
    ok(st.session.ids[st.session.index] === 'M03' && st.session.index === 97, 'advanced to M03 at index 97');

    // home overview
    await evalClick(cdp, '.focus-top [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");
    await sleep(100);
    text = await cdp.eval("document.querySelector('.hero').innerText");
    ok(text.includes('已练 6 题') && text.includes('正确率 67%'), 'home overview shows 6 practiced and 67% accuracy');
    ok((await cdp.eval("document.querySelector('.resume-card') && document.querySelector('.resume-card').innerText")).includes('继续顺序练习'), 'home shows continue card');
    await shot('test-a-08-home-progress.png');

    // wrong book
    await evalClick(cdp, '.tabbar [data-path="/wrong"]');
    await waitFor(cdp, "location.hash === '#/wrong'");
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.includes('错题本') && text.includes('开始重练（2 题）'), 'wrong book lists 2 questions');
    ok((await cdp.eval("document.querySelectorAll('.review-item').length")) === 2, 'wrong book renders 2 review items');
    ok((await cdp.eval("document.querySelector('.review-item .review-stem').textContent")).includes('静电接地'), 'wrong book first item is J01');
    await evalClick(cdp, '.filter-chip[data-scope="wrong"][data-value="judge"]');
    ok((await cdp.eval("document.querySelectorAll('.review-item').length")) === 1, 'wrong book type filter works');
    await evalClick(cdp, '.filter-chip[data-scope="wrong"][data-value="all"]');
    await shot('test-a-09-wrongbook.png');
    // favorites
    await evalClick(cdp, '.tabbar [data-path="/favorites"]');
    await waitFor(cdp, "location.hash === '#/favorites'");
    ok((await cdp.eval("document.querySelectorAll('.review-item').length")) === 1, 'favorites lists 1 question');
    ok((await cdp.eval("document.querySelector('.review-stem').textContent")).includes('静电接地'), 'favorite is J01');
    await shot('test-a-10-favorites.png');

    // wrong re-practice -> mastery after two correct rounds
    await evalClick(cdp, '.tabbar [data-path="/wrong"]');
    await waitFor(cdp, "location.hash === '#/wrong'");
    await evalClick(cdp, '.review-action [data-action="practice-start"]');
    await sleep(80);
    ok((await cdp.eval("!!document.querySelector('.modal')")), 'starting another round asks to abandon the paused sequence session');
    await evalClick(cdp, '[data-action="confirm-ok"]');
    await waitFor(cdp, "location.hash === '#/practice'");
    st = await getState(cdp);
    ok(st.session.mode === 'wrong' && st.session.ids.length === 2 && st.session.ids[0] === 'J01' && st.session.ids[1] === 'M02', 'wrong practice session has J01 and M02');
    await answerCurrentPractice(cdp, true);
    await evalClick(cdp, '[data-action="next"]');
    await answerCurrentPractice(cdp, true);
    st = await getState(cdp);
    ok(st.progress.J01.streak === 1 && st.progress.J01.inWrong === true, 'J01 streak 1, still in wrong book');
    await evalClick(cdp, '[data-action="next"]');
    await waitFor(cdp, "location.hash === '#/summary'");
    text = await cdp.eval("document.querySelector('.summary-page').innerText");
    ok(text.includes('本轮全对') && text.includes('再来一轮'), 'round summary shows all correct with retry button');
    await evalClick(cdp, '[data-action="summary-again"]');
    await waitFor(cdp, "location.hash === '#/practice'");
    await answerCurrentPractice(cdp, true);
    await evalClick(cdp, '[data-action="next"]');
    await answerCurrentPractice(cdp, true);
    await evalClick(cdp, '[data-action="next"]');
    await waitFor(cdp, "location.hash === '#/summary'");
    st = await getState(cdp);
    ok(st.progress.J01.streak === 2 && st.progress.J01.inWrong === false && st.progress.M02.streak === 2 && st.progress.M02.inWrong === false, 'after second correct round both leave wrong book');
    await evalClick(cdp, '.summary-actions [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");
    text = await cdp.eval("document.querySelector('.hero').innerText");
    ok(text.includes('已掌握') && /已掌握[\s\S]*2\s*\/\s*117/.test(text), 'home shows 2 mastered');
    await evalClick(cdp, '.tabbar [data-path="/wrong"]');
    await waitFor(cdp, "location.hash === '#/wrong'");
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.includes('错题本是空的'), 'wrong book empty after mastery');
    await evalClick(cdp, '.tabbar [data-path="/stats"]');
    await waitFor(cdp, "location.hash === '#/stats'");
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.includes('累计答题') && /已掌握\s*2\s*\/\s*117/.test(text), 'stats shows mastered 2 / 117');
    await shot('test-a-11-stats.png');

    /* ============ B. 117 题全对一轮 ============ */
    section('B. 顺序练习 117 题全部答对');
    await reset(cdp);
    await evalClick(cdp, '.mode-card[data-mode="seq"]');
    await waitFor(cdp, "location.hash === '#/practice'");
    for (let i = 0; i < 117; i++) {
      const s0 = await getState(cdp);
      ok(s0.session.index === i, `sequence at index ${i}`);
      await answerCurrentPractice(cdp, true);
      if (i < 116) {
        await evalClick(cdp, '[data-action="next"]');
      } else {
        await evalClick(cdp, '[data-action="next"]');
        await waitFor(cdp, "location.hash === '#/summary'", 8000);
      }
    }
    st = await getState(cdp);
    ok(st.summary && st.summary.correct === 117 && st.summary.total === 117 && st.summary.wrongIds.length === 0, 'summary: 117/117 correct');
    ok(st.session === null, 'session cleared after summary');
    ok(st.stats.answered === 117 && st.stats.correct === 117, 'stats 117/117');
    text = await cdp.eval("document.querySelector('.summary-page').innerText");
    ok(text.includes('本轮全对') && text.includes('100%'), 'summary page shows 本轮全对 100%');
    await shot('test-b-01-summary.png');
    const allCorrectCount = await cdp.eval("Object.keys(JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')).progress).filter(k => JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')).progress[k].streak === 1).length");
    ok(allCorrectCount === 117, 'all 117 questions have streak 1');
    await evalClick(cdp, '.summary-actions [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");

    /* ============ C. 模拟测验 ============ */
    section('C1. 模拟测验：全对 100 分');
    await reset(cdp);
    await evalClick(cdp, '.exam-banner');
    await waitFor(cdp, "location.hash === '#/exam-intro'");
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.includes('50 题 · 满分 100 分 · 80 分合格'), 'exam intro shows 50 questions / 100 full / pass 80');
    ok(text.includes('20 题 × 1 分') && text.includes('20 题 × 2 分') && text.includes('10 题 × 4 分'), 'exam intro shows per-type scoring');
    await shot('test-c-01-exam-intro.png');
    await evalClick(cdp, '[data-action="start-exam"]');
    await waitFor(cdp, "location.hash === '#/exam'");
    st = await getState(cdp);
    ok(st.exam.ids.length === 50, 'exam has 50 questions');
    let counts = { judge: 0, single: 0, multi: 0 };
    st.exam.ids.forEach(id => { counts[QMAP[id].type] += 1; });
    ok(counts.judge === 20 && counts.single === 20 && counts.multi === 10, 'exam type counts 20/20/10');
    ok(new Set(st.exam.ids).size === 50, 'exam questions are unique');
    ok(!!(await cdp.eval("document.getElementById('exam-clock')")), 'exam clock rendered');
    await shot('test-c-02-exam.png');
    // answer first question, reload, verify resume
    await examAnswerCurrent(cdp, 'correct');
    st = await getState(cdp);
    const firstExamId = st.exam.ids[0];
    ok(Object.prototype.hasOwnProperty.call(st.exam.answers, firstExamId), 'first exam answer saved');
    await cdp.eval('location.reload()');
    await sleep(900);
    await waitFor(cdp, "!!document.querySelector('.q-stem')");
    st = await getState(cdp);
    ok(st.exam && st.exam.index === 0 && Object.prototype.hasOwnProperty.call(st.exam.answers, firstExamId), 'exam resumed after reload');
    ok((await cdp.eval("document.querySelectorAll('.option.selected, .judge-btn.selected').length")) === 1, 'selected answer restored after reload');
    // answer remaining 49
    for (let i = 0; i < 50; i++) {
      st = await getState(cdp);
      ok(st.exam.index === i, `exam at index ${i}`);
      await examAnswerCurrent(cdp, 'correct');
      if (i < 49) await evalClick(cdp, '[data-action="exam-next"]');
    }
    await evalClick(cdp, '[data-action="exam-next"]'); // opens sheet at last question
    await waitFor(cdp, "!!document.querySelector('.sheet')");
    ok((await cdp.eval("document.querySelectorAll('.sheet-cell').length")) === 50, 'exam answer card has 50 cells');
    ok((await cdp.eval("document.querySelectorAll('.sheet-cell.answered').length")) === 50, 'exam answer card shows all 50 answered');
    await shot('test-c-03-exam-sheet.png');
    await evalClick(cdp, '[data-action="exam-submit-request"]');
    await waitFor(cdp, "!!document.querySelector('.modal')");
    ok((await cdp.eval("document.querySelector('.modal').innerText")).includes('确定交卷吗'), 'submit confirmation shown');
    await evalClick(cdp, '[data-action="confirm-ok"]');
    await waitFor(cdp, "location.hash === '#/exam-result'");
    await waitFor(cdp, "!!document.querySelector('.result-hero')");
    st = await getState(cdp);
    ok(st.exam === null, 'active exam cleared after submit');
    ok(st.lastExam.score === 100 && st.lastExam.pass === true && st.lastExam.correctCount === 50, 'lastExam: score 100, pass, 50 correct');
    ok(st.exams.length === 1 && st.exams[0].score === 100, 'exam history recorded');
    ok(st.stats.answered === 50 && st.stats.correct === 50, 'exam stats recorded');
    let inWrong = 0; Object.keys(st.progress).forEach(k => { if (st.progress[k].inWrong) inWrong += 1; });
    ok(inWrong === 0, 'no wrong questions after perfect exam');
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.includes('100') && text.includes('合格'), 'result page shows 100 and 合格');
    ok((await cdp.eval("document.querySelector('.result-stat b').textContent")) === '50 / 50', 'result page shows 答对 50 / 50');
    ok((await cdp.eval("document.querySelectorAll('.result-review-item').length")) === 50, 'result page lists all 50 questions');
    ok((await cdp.eval("document.querySelectorAll('.result-section-row').length")) === 3, 'result page shows 3 section rows');
    await shot('test-c-04-result-100.png');

    section('C2. 模拟测验：未答 + 多选部分正确 = 不得分');
    await evalClick(cdp, '[data-action="exam-retake"]');
    await waitFor(cdp, "location.hash === '#/exam'");
    st = await getState(cdp);
    ok(st.exam && st.exam.ids.length === 50, 'exam retake creates a new exam');
    // 0..18 judge correct, 19 judge left unanswered, 20..39 single correct, 40..49 multi partial
    for (let i = 0; i < 50; i++) {
      st = await getState(cdp);
      ok(st.exam.index === i, `retake exam at index ${i}`);
      if (i === 19) {
        // leave unanswered
      } else if (i >= 40) {
        await examAnswerCurrent(cdp, 'partial-multi');
      } else {
        await examAnswerCurrent(cdp, 'correct');
      }
      if (i < 49) await evalClick(cdp, '[data-action="exam-next"]');
    }
    await evalClick(cdp, '[data-action="exam-next"]');
    await waitFor(cdp, "!!document.querySelector('.sheet')");
    ok((await cdp.eval("document.querySelectorAll('.sheet-cell.answered').length")) === 49, '49 of 50 answered');
    await evalClick(cdp, '[data-action="exam-submit-request"]');
    await waitFor(cdp, "!!document.querySelector('.modal')");
    text = await cdp.eval("document.querySelector('.modal').innerText");
    ok(text.includes('还有 1 题没答'), 'unanswered warning shows 1 question');
    await evalClick(cdp, '[data-action="confirm-ok"]');
    await waitFor(cdp, "location.hash === '#/exam-result'");
    await waitFor(cdp, "!!document.querySelector('.result-hero')");
    st = await getState(cdp);
    ok(st.lastExam.score === 59, 'score is 59 (19 judge + 40 single, partial multi gets 0)');
    ok(st.lastExam.pass === false && st.lastExam.correctCount === 39, 'exam is 未合格 with 39 correct');
    ok(st.exams.length === 2 && st.exams[0].score === 59, 'second exam saved in history');
    let wrongDetails = st.lastExam.details.filter(d => !d.correct).length;
    ok(wrongDetails === 11, '11 wrong details (1 unanswered judge + 10 partial multi)');
    let multiDetails = st.lastExam.details.filter(d => QMAP[d.id].type === 'multi');
    ok(multiDetails.every(d => d.correct === false && d.points === 0), 'all partial multi answers score 0');
    let inWrong2 = 0; Object.keys(st.progress).forEach(k => { if (st.progress[k].inWrong) inWrong2 += 1; });
    ok(inWrong2 === 11, '11 exam mistakes added to wrong book');
    text = await cdp.eval("document.querySelector('.result-hero').innerText");
    ok(text.includes('59') && text.includes('未合格'), 'result page shows 59 未合格');
    await sleep(150);
    ok((await cdp.eval("document.querySelectorAll('.result-review-item').length")) === 11, 'result defaults to wrong-only list (11)');
    await shot('test-c-05-result-59.png');
    await evalClick(cdp, '[data-action="result-filter"][data-value="all"]');
    ok((await cdp.eval("document.querySelectorAll('.result-review-item').length")) === 50, 'result filter shows all 50');
    await evalClick(cdp, '[data-action="result-filter"][data-value="wrong"]');
    ok((await cdp.eval("document.querySelectorAll('.result-review-item').length")) === 11, 'result filter back to wrong 11');

    /* ============ D. 设置 / 背题 / 清除 ============ */
    section('D. 设置 / 背题模式 / 清除记录');
    await reset(cdp);
    await evalClick(cdp, '.hero [data-path="/settings"]');
    await waitFor(cdp, "location.hash === '#/settings'");
    ok((await cdp.eval("document.querySelector('.switch[data-key=\"shuffleOptions\"]').getAttribute('aria-checked')")) === 'true', 'shuffle default on');
    await evalClick(cdp, '.switch[data-key="largeText"]');
    ok((await cdp.eval("document.documentElement.classList.contains('large-text')")) === true, 'large text toggled on');
    st = await getState(cdp);
    ok(st.settings.largeText === true, 'large text persisted');
    await evalClick(cdp, '.switch[data-key="largeText"]');
    ok((await cdp.eval("document.documentElement.classList.contains('large-text')")) === false, 'large text toggled off');
    await evalClick(cdp, '.switch[data-key="shuffleOptions"]');
    st = await getState(cdp);
    ok(st.settings.shuffleOptions === false, 'shuffle toggled off');
    await shot('test-d-01-settings.png');
    await evalClick(cdp, '.page-head [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");
    await evalClick(cdp, '.mode-card[data-mode="seq"]');
    await waitFor(cdp, "location.hash === '#/practice'");
    st = await getState(cdp);
    ok(st.session.orders.J01 === undefined, 'judge has no option order');
    ok(st.session.orders.S01.join('') === '0123' && st.session.orders.M01.join('') === '0123', 'shuffle off gives identity option order');
    await evalClick(cdp, '.focus-top [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");
    // browse mode
    await evalClick(cdp, '.mode-card[data-path="/browse"]');
    await waitFor(cdp, "location.hash === '#/browse'");
    ok((await cdp.eval("document.querySelector('.q-stem').textContent")) === QMAP.J01.stem, 'browse starts at J01');
    ok((await cdp.eval("document.querySelectorAll('.judge-btn.correct').length")) === 1, 'browse shows highlighted answer');
    st = await getState(cdp);
    ok(!st.progress.J01, 'browse does not record attempts');
    await evalClick(cdp, '[data-action="browse-next"]');
    st = await getState(cdp);
    ok(st.browseIndex === 1 && (await cdp.eval("document.querySelector('.q-stem').textContent")) === QMAP.J02.stem, 'browse next works and persists index');
    await evalClick(cdp, '.fav-btn');
    st = await getState(cdp);
    ok(st.progress.J02.fav === true && st.progress.J02.attempts === 0, 'favorite from browse works without attempts');
    await shot('test-d-02-browse.png');
    await evalClick(cdp, '[data-action="browse-reset"]');
    st = await getState(cdp);
    ok(st.browseIndex === 0, 'browse reset returns to first question');
    await evalClick(cdp, '.focus-top [data-path="/home"]');
    await waitFor(cdp, "location.hash === '#/home'");
    // clear data with cancel then confirm
    await evalClick(cdp, '.hero [data-path="/settings"]');
    await waitFor(cdp, "location.hash === '#/settings'");
    await evalClick(cdp, '[data-action="clear-data"]');
    await waitFor(cdp, "!!document.querySelector('.modal')");
    await evalClick(cdp, '[data-action="confirm-cancel"]');
    await waitFor(cdp, "!document.querySelector('.modal')");
    st = await getState(cdp);
    ok(st.progress.J02 && st.progress.J02.fav === true, 'cancel clear keeps data');
    await evalClick(cdp, '[data-action="clear-data"]');
    await waitFor(cdp, "!!document.querySelector('.modal')");
    await evalClick(cdp, '[data-action="confirm-ok"]');
    await waitFor(cdp, "location.hash === '#/home'");
    st = await getState(cdp);
    ok(Object.keys(st.progress).length === 0 && st.stats.answered === 0 && st.session === null && st.exams.length === 0 && st.lastExam === null, 'confirm clear wipes practice data');
    ok(st.settings.shuffleOptions === false, 'clear keeps settings');
    text = await cdp.eval("document.querySelector('.hero').innerText");
    ok(text.includes('0/ 117') || text.includes('0 / 117'), 'home back to zero after clear');

    /* ============ E. PWA / 离线 ============ */
    section('E. PWA manifest / Service Worker / 离线');
    const manifest = await cdp.eval("fetch('./manifest.webmanifest').then(r => r.json()).then(m => ({name: m.name, display: m.display, icons: m.icons.length}))");
    ok(manifest.name === '充装刷题' && manifest.display === 'standalone' && manifest.icons >= 2, 'manifest readable with icons');
    const swReady = await cdp.eval("navigator.serviceWorker.ready.then(r => !!r.active)");
    ok(swReady === true, 'service worker active');
    await waitFor(cdp, "!!navigator.serviceWorker.controller", 6000);
    const cacheInfo = await cdp.eval("caches.keys().then(async ks => { const c = await caches.open(ks[0]); const reqs = await c.keys(); return {keys: ks, count: reqs.length}; })");
    ok(cacheInfo.keys.some(k => k.indexOf('quiz-cache-root-') === 0), 'cache bucket exists');
    ok(cacheInfo.count >= 10, 'cache has app shell assets: ' + cacheInfo.count);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await cdp.eval("location.hash = '#/home'; location.reload();");
    await sleep(1200);
    const offlineLoaded = await cdp.eval("!!document.querySelector('.hero') && document.querySelector('.hero').innerText.includes('充装刷题')");
    ok(offlineLoaded, 'page loads offline from service worker cache');
    const offlineNav = await cdp.eval("location.hash = '#/wrong'; new Promise(r => setTimeout(() => r(!!document.querySelector('.page-head') && document.querySelector('.page-head').innerText.includes('错题本')), 300))");
    ok(offlineNav === true, 'in-app navigation works offline');
    await cdp.screenshot(path.join(__dirname, 'shots', 'test-e-offline.png'));
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    console.log('\nALL TESTS PASSED. assertions:', passed);
  } catch (err) {
    console.error('\nTEST FAILURE:', err && err.stack || err);
    try { await cdp.screenshot(path.join(__dirname, 'shots', 'test-failure.png')); } catch (e) {}
    process.exitCode = 1;
  } finally {
    cdp.close();
    try { cdp.proc.kill(); } catch (e) {}
  }
})();
