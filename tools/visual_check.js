/* Visual snapshots + layout overflow audit at narrow mobile widths. */
const { launch, sleep } = require('./cdp');
const path = require('path');
const BASE = 'http://127.0.0.1:8765/index.html';

async function click(cdp, sel) {
  const ok = await cdp.eval(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
  if (!ok) throw new Error('missing ' + sel);
  await sleep(60);
}
async function audit(cdp, label) {
  const r = await cdp.eval(`(() => {
    const vw = document.documentElement.clientWidth;
    const bad = [];
    document.querySelectorAll('#app *, #tabbar *, .sheet *, .modal *').forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && (rect.right > vw + 1 || rect.left < -1)) {
        const cls = typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '';
        bad.push({ tag: el.tagName, cls: cls.slice(0, 40), text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 30), left: Math.round(rect.left), right: Math.round(rect.right) });
      }
    });
    return { vw, sw: document.documentElement.scrollWidth, bad: bad.slice(0, 12) };
  })()`);
  const ok = r.sw <= r.vw && r.bad.length === 0;
  console.log((ok ? '  layout ok  ' : '  LAYOUT BAD ') + label + ' vw=' + r.vw + ' scrollWidth=' + r.sw + (r.bad.length ? ' ' + JSON.stringify(r.bad) : ''));
  return ok;
}

(async () => {
  const cdp = await launch({ port: 9341 });
  const shot = name => cdp.screenshot(path.join(__dirname, 'shots', name));
  let allOk = true;
  try {
    await cdp.setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: BASE + '#/home' });
    await sleep(1000);
    await cdp.eval("localStorage.clear(); location.reload();");
    await sleep(800);
    allOk = (await audit(cdp, 'home 390')) && allOk;
    await shot('final-home.png');

    await click(cdp, '.mode-card[data-mode="seq"]');
    await sleep(200);
    allOk = (await audit(cdp, 'practice J01 390')) && allOk;
    await shot('final-practice-judge.png');
    await click(cdp, '[data-action="answer-judge"][data-value="true"]');
    await sleep(200);
    allOk = (await audit(cdp, 'practice J01 feedback 390')) && allOk;
    await shot('final-practice-feedback.png');

    // open the answer card at J01, let the slide-up animation finish, then snapshot
    await click(cdp, '[data-action="open-sheet"]');
    await sleep(420);
    allOk = (await audit(cdp, 'answer card 390')) && allOk;
    await shot('final-answer-card.png');
    await click(cdp, '.sheet-cell[data-index="44"]');
    await sleep(300);
    allOk = (await audit(cdp, 'practice S01 390')) && allOk;
    await shot('final-practice-single.png');
    await click(cdp, '[data-action="answer-single"][data-orig="1"]');
    await sleep(200);
    await shot('final-practice-single-feedback.png');

    // jump to multi question M01 to check the blank doesn't split lines
    await click(cdp, '[data-action="open-sheet"]');
    await sleep(350);
    await click(cdp, '.sheet-cell[data-index="95"]');
    await sleep(300);
    allOk = (await audit(cdp, 'practice M01 390')) && allOk;
    await shot('final-practice-multi.png');

    // settings + exam intro + stats + wrongbook (empty state)
    await cdp.eval("location.hash = '#/settings'"); await sleep(250);
    allOk = (await audit(cdp, 'settings 390')) && allOk;
    await shot('final-settings.png');
    await cdp.eval("location.hash = '#/exam-intro'"); await sleep(250);
    allOk = (await audit(cdp, 'exam intro 390')) && allOk;
    await shot('final-exam-intro.png');
    await cdp.eval("location.hash = '#/stats'"); await sleep(250);
    allOk = (await audit(cdp, 'stats 390')) && allOk;
    await cdp.eval("location.hash = '#/wrong'"); await sleep(250);
    allOk = (await audit(cdp, 'wrongbook empty 390')) && allOk;

    // ---- 360px wide, large text mode ----
    await cdp.setViewport(360, 800, true);
    await cdp.eval("location.hash = '#/home'; location.reload();");
    await sleep(700);
    allOk = (await audit(cdp, 'home 360')) && allOk;
    await cdp.eval("(() => { const s = JSON.parse(localStorage.getItem('chongzhuang-quiz-v1')); s.settings.largeText = true; s.session = null; localStorage.setItem('chongzhuang-quiz-v1', JSON.stringify(s)); location.reload(); })()");
    await sleep(700);
    allOk = (await audit(cdp, 'home 360 large-text')) && allOk;
    await click(cdp, '.mode-card[data-mode="seq"]');
    await sleep(250);
    allOk = (await audit(cdp, 'practice J01 360 large-text')) && allOk;
    await click(cdp, '[data-action="open-sheet"]');
    await sleep(300);
    await click(cdp, '.sheet-cell[data-index="95"]');
    await sleep(250);
    allOk = (await audit(cdp, 'practice M01 360 large-text')) && allOk;
    await shot('final-large-text-multi-360.png');
    await cdp.eval("location.hash = '#/settings'"); await sleep(250);
    allOk = (await audit(cdp, 'settings 360 large-text')) && allOk;

    console.log(allOk ? '\nLAYOUT AUDIT PASSED' : '\nLAYOUT AUDIT FOUND ISSUES');
    if (!allOk) process.exitCode = 1;
  } catch (e) {
    console.error(e);
    try { await cdp.screenshot(path.join(__dirname, 'shots', 'layout-failure.png')); } catch (_) {}
    process.exitCode = 1;
  } finally {
    cdp.close();
    try { cdp.proc.kill(); } catch (e) {}
  }
})();
