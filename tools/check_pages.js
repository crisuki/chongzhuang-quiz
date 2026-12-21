const { launch, sleep } = require('./cdp');
const path = require('path');
const BASE = 'https://crisuki.github.io/chongzhuang-quiz/';
(async () => {
  const cdp = await launch({ port: 9347 });
  try {
    await cdp.setViewport(390, 844, true);
    await cdp.send('Page.navigate', { url: BASE });
    await sleep(3000);
    console.log('title:', await cdp.eval('document.title'));
    console.log('hero:', await cdp.eval("!!document.querySelector('.hero')"));
    console.log('hero text:', (await cdp.eval("(document.querySelector('.hero')||document.body).innerText")).slice(0, 90).replace(/\n/g, ' | '));
    console.log('sw ready:', await cdp.eval("Promise.race([navigator.serviceWorker.ready.then(r => r.active && r.active.state), new Promise(r => setTimeout(() => r('timeout'), 8000))])"));
    console.log('sw scope:', await cdp.eval("Promise.race([navigator.serviceWorker.ready.then(r => r.scope), new Promise(r => setTimeout(() => r('timeout'), 8000))])"));
    console.log('caches:', await cdp.eval("caches.keys().then(async ks => { let total=0; for (const k of ks) { total += (await (await caches.open(k)).keys()).length; } return {ks,total}; })"));
    console.log('manifest:', await cdp.eval("fetch('./manifest.webmanifest').then(r => r.json()).then(m => ({name:m.name, start:m.start_url, display:m.display}))"));
    await cdp.click('.mode-card[data-mode="seq"]');
    await sleep(300);
    console.log('practice:', await cdp.eval("location.hash + ' | ' + (document.querySelector('.q-stem')||{}).textContent"));
    await cdp.screenshot(path.join(__dirname, 'shots', 'pages-home.png'));
    // offline reload check
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await cdp.eval("location.reload()");
    await sleep(1500);
    console.log('offline loaded:', await cdp.eval("!!document.querySelector('.q-stem')"), '| stem:', await cdp.eval("(document.querySelector('.q-stem')||{}).textContent"), '| title:', await cdp.eval('document.title'), '| hash', await cdp.eval('location.hash'));
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { cdp.close(); try { cdp.proc.kill(); } catch (e) {} }
})();
