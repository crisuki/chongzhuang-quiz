/* Verify that a second bank created by tools/add_bank.py is fully isolated. */
const { launch, sleep } = require('./cdp');
const BASE = 'http://127.0.0.1:8765';
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error('ASSERT FAILED: ' + msg); passed += 1; console.log('  ok - ' + msg); }
async function waitFor(cdp, expr, timeout = 9000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await cdp.eval(expr)) return true; } catch (e) {}
    await sleep(80);
  }
  throw new Error('waitFor timeout: ' + expr);
}
async function click(cdp, sel) {
  const r = await cdp.eval(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
  if (!r) throw new Error('click target missing: ' + sel);
  await sleep(60);
}
(async () => {
  const cdp = await launch({ port: 9349 });
  try {
    await cdp.setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: BASE + '/index.html#/home' });
    await sleep(1600);
    await waitFor(cdp, "!!document.querySelector('.hero')");
    ok((await cdp.eval('document.title')) === '充装刷题', 'root bank title is 充装刷题');
    await waitFor(cdp, "!!navigator.serviceWorker.controller");
    ok((await cdp.eval('navigator.serviceWorker.controller.scriptURL')).indexOf('/exams/') === -1, 'root bank controlled by root SW');

    // Make one root-bank answer so we can prove it stays untouched.
    await click(cdp, '.mode-card[data-mode="seq"]');
    await sleep(200);
    await click(cdp, '[data-action="answer-judge"][data-value="true"]');
    await sleep(120);
    ok((await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')).stats.answered")) === 1, 'root bank has 1 answer recorded');

    // Open the scaffolded demo bank.
    await cdp.send('Page.navigate', { url: BASE + '/exams/demo-bank/index.html#/home' });
    await sleep(2000);
    await waitFor(cdp, "document.title === '演示题库' && !!document.querySelector('.hero')");
    await waitFor(cdp, "navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.indexOf('/exams/demo-bank/') !== -1", 12000);
    ok((await cdp.eval("document.querySelector('.brand-text h1').textContent")) === '演示题库', 'demo bank title shown');
    ok((await cdp.eval("document.querySelector('.brand-icon').textContent")) === '演', 'demo bank brand icon is 演');
    let text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.indexOf('3 题 · 4 分合格') !== -1, 'demo bank exam pill uses its own exam config');
    ok(text.indexOf('判断 1 · 单选 1 · 多选 1，满分 6') !== -1, 'demo bank exam summary is dynamic');
    const demoManifest = await cdp.eval("fetch('./manifest.webmanifest').then(r => r.json()).then(m => ({name:m.name, start:m.start_url, scope:m.scope}))");
    console.log('  demo manifest:', JSON.stringify(demoManifest));
    ok(demoManifest.name === '演示题库' && demoManifest.start === './index.html#/home', 'demo bank manifest is independent');

    const regs = await cdp.eval("navigator.serviceWorker.getRegistrations().then(rs => rs.map(r => r.scope))");
    ok(regs.some(s => s === BASE + '/'), 'root SW registration exists');
    ok(regs.some(s => s === BASE + '/exams/demo-bank/'), 'demo SW registration exists');

    const cachesInfo = await cdp.eval("caches.keys().then(async ks => { const out = {}; for (const k of ks) { const reqs = await (await caches.open(k)).keys(); out[k] = reqs.map(r => new URL(r.url).pathname); } return out; })");
    const cacheKeys = Object.keys(cachesInfo);
    const rootCache = cacheKeys.find(k => k.indexOf('quiz-cache-root-') === 0);
    const demoCache = cacheKeys.find(k => k.indexOf('exams-demo-bank') !== -1);
    ok(!!rootCache && !!demoCache && rootCache !== demoCache, 'root and demo use different cache buckets');
    ok(cachesInfo[rootCache].every(p => p.indexOf('/exams/') === -1), 'root SW cache does not contain demo bank assets');
    ok(cachesInfo[demoCache].some(p => p.indexOf('/exams/demo-bank/index.html') !== -1), 'demo cache contains its own shell');

    const lsKeys = await cdp.eval('Object.keys(localStorage).sort()');
    ok(lsKeys.indexOf('chongzhuang-quiz-v1') !== -1 && lsKeys.indexOf('quiz-v1:demo-bank') !== -1, 'both banks have their own localStorage keys');
    ok((await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')).stats.answered")) === 1, 'root bank record untouched after demo opened');
    ok((await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank')).stats.answered")) === 0, 'demo bank starts with a clean record');

    // Practice inside demo bank.
    await click(cdp, '.mode-card[data-mode="seq"]');
    await sleep(220);
    ok((await cdp.eval("location.hash")) === '#/practice', 'demo bank practice opens');
    const demoBank = await cdp.eval("window.QUESTION_BANK.questions.map(q => ({id:q.id, type:q.type, answer:q.answer}))");
    ok(demoBank.length === 6 && demoBank[0].id.indexOf('demo-bank-') === 0, 'demo question ids are prefixed');
    await click(cdp, '[data-action="answer-judge"][data-value="true"]');
    await sleep(120);
    const demoState1 = await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank'))");
    ok(demoState1.stats.answered === 1 && demoState1.progress['demo-bank-J1'].attempts === 1, 'demo answer saved under demo key');
    const rootState1 = await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1'))");
    ok(rootState1.stats.answered === 1 && !rootState1.progress['demo-bank-J1'], 'demo answer did not leak into root record');

    // Exam inside demo bank: 3 questions, full 6, pass 4.
    await cdp.eval("location.hash = '#/home'");
    await sleep(200);
    await click(cdp, '.exam-banner');
    await sleep(200);
    text = await cdp.eval("document.querySelector('#app').innerText");
    ok(text.indexOf('3 题 · 满分 6 分 · 4 分合格') !== -1, 'demo exam intro shows its own rules');
    await click(cdp, '[data-action="start-exam"]');
    await sleep(250);
    let demoState2 = await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank'))");
    ok(demoState2.exam && demoState2.exam.ids.length === 3, 'demo exam has 3 questions');
    for (let i = 0; i < 3; i++) {
      const st = await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank'))");
      const qid = st.exam.ids[st.exam.index];
      const q = demoBank.find(x => x.id === qid);
      if (q.type === 'judge') {
        await click(cdp, `[data-action="exam-select-judge"][data-value="${q.answer}"]`);
      } else if (q.type === 'single') {
        await click(cdp, `[data-action="exam-select-single"][data-orig="${q.answer}"]`);
      } else {
        for (const orig of q.answer) await click(cdp, `[data-action="exam-select-multi"][data-orig="${orig}"]`);
      }
      if (i < 2) await click(cdp, '[data-action="exam-next"]');
    }
    await click(cdp, '[data-action="exam-next"]');
    await waitFor(cdp, "!!document.querySelector('.sheet')");
    await click(cdp, '[data-action="exam-submit-request"]');
    await waitFor(cdp, "!!document.querySelector('.modal')");
    await click(cdp, '[data-action="confirm-ok"]');
    await waitFor(cdp, "location.hash === '#/exam-result'");
    await sleep(200);
    demoState2 = await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank'))");
    ok(demoState2.lastExam.score === 6 && demoState2.lastExam.pass === true, 'demo exam scores 6 / 6 and passes');
    ok((await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')).exams.length")) === 0, 'demo exam history did not leak into root record');

    // Back to root: old bank still intact and controlled by its own SW.
    await cdp.send('Page.navigate', { url: BASE + '/index.html#/home' });
    await sleep(1600);
    await waitFor(cdp, "!!document.querySelector('.hero')");
    ok((await cdp.eval('document.title')) === '充装刷题', 'root bank still opens normally');
    await waitFor(cdp, "!!navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.indexOf('/exams/') === -1");
    const rootState2 = await cdp.eval("JSON.parse(localStorage.getItem('chongzhuang-quiz-v1'))");
    ok(rootState2.stats.answered === 1 && rootState2.exams.length === 0, 'root bank record unchanged after demo exam');
    ok((await cdp.eval("JSON.parse(localStorage.getItem('quiz-v1:demo-bank')).stats.answered")) === 4, 'demo bank record remains separate (4 answers)');

    // Offline reload of the demo bank works with its own SW.
    await cdp.send('Page.navigate', { url: BASE + '/exams/demo-bank/index.html#/home' });
    await sleep(1500);
    await waitFor(cdp, "navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.indexOf('/exams/demo-bank/') !== -1");
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await cdp.eval('location.reload()');
    await sleep(1200);
    ok((await cdp.eval("!!document.querySelector('.hero') && document.title === '演示题库'")), 'demo bank loads offline from its own cache');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    console.log('\nMULTIBANK TESTS PASSED. assertions:', passed);
  } catch (e) {
    console.error('\nTEST FAILURE:', e && e.stack || e);
    try { await cdp.screenshot(require('path').join(__dirname, 'multibank-failure.png')); } catch (_) {}
    process.exitCode = 1;
  } finally {
    cdp.close(); try { cdp.proc.kill(); } catch (e) {}
  }
})();
