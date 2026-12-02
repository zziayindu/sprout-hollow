// Sprout Hollow — playtest driver.
// One clear job: play the real game in headless Chrome through real
// pointer and keyboard events and assert the rules hold: plant, water,
// grow overnight, harvest, buy, finish the season, restart. Run with
// the game served first: node serve.ts 8080 &  node playtest.mjs
import { spawn } from 'node:child_process';

const BASE = 'http://localhost:8081/index.html';
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
let failed = 0;
function check(name, cond, extra) {
  if (cond) { passed += 1; console.log('PASS', name); }
  else { failed += 1; console.log('FAIL', name, extra || ''); }
}

async function getJson(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch { /* chrome still starting */ }
    await sleep(250);
  }
  throw new Error('no response from ' + url);
}

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1280,720', '--remote-debugging-port=9224',
  '--user-data-dir=/tmp/sprout-hollow-playtest-profile', 'about:blank',
], { stdio: 'ignore' });

try {
  const targets = await getJson('http://127.0.0.1:9224/json/list');
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push(JSON.stringify(msg.params.args).slice(0, 300));
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
    return r.result.value;
  };
  const clickAt = async (x, y) => {
    await evalJs(`(() => {
      const c = document.getElementById('garden');
      const opts = { bubbles: true, clientX: ${x}, clientY: ${y}, pointerId: 1, isPrimary: true };
      c.dispatchEvent(new PointerEvent('pointerdown', opts));
      c.dispatchEvent(new PointerEvent('pointerup', opts));
      return true;
    })()`);
    await sleep(60);
  };
  const pressKey = async (key) => {
    await evalJs(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true }));
      return true;
    })()`);
    await sleep(60);
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE });
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    if (await evalJs('!!window.__shotReady')) break;
  }
  check('game loads and raises ready', await evalJs('!!window.__shotReady'));
  check('starts day 1 with 10 coins', await evalJs('window.__garden.state.day === 1 && window.__garden.state.coins === 10'));

  // Plot 0 centre: bed 0 at (264,70), plot 0 x ~ 264+12+~7, y 70+44+... compute from layout:
  // BED_W=(1004-16)/2=494; innerW=470; plot x offset=(470-(3*148+2*14))/2=(470-472)/2=-1 -> x=264+12-1=275, y=70+44=114, w148 h196 -> centre (349, 212).
  await clickAt(349, 212);
  check('click plants Sunpetal in plot 0', await evalJs(`window.__garden.state.plots[0].crop === 'sunpetal'`));
  check('planting spends one seed', await evalJs(`window.__garden.state.seeds.sunpetal === 2`));
  // Clicking the same plot with the seed tool does nothing (already planted).
  await clickAt(349, 212);
  check('replanting a full plot is refused', await evalJs(`window.__garden.state.plots[0].crop === 'sunpetal' && window.__garden.state.seeds.sunpetal === 2`));

  // Water with the can (key W), then end the day (Space).
  await pressKey('w');
  check('W selects the watering can', await evalJs(`window.__garden.state.tool === 'can'`));
  await clickAt(349, 212);
  check('watering marks the plot watered', await evalJs(`window.__garden.state.plots[0].watered === true`));
  await pressKey(' ');
  check('end of day advances to day 2', await evalJs(`window.__garden.state.day === 2`));
  check('watered crop grew one day', await evalJs(`window.__garden.state.plots[0].wateredDays === 1`));

  // Water again and end the day: Sunpetal (2 days) is mature now.
  await clickAt(349, 212);
  await pressKey(' ');
  check('second watered day matures Sunpetal', await evalJs(`window.__garden.state.plots[0].wateredDays === 2`));

  // Harvest with the basket (key B).
  const coinsBefore = await evalJs('window.__garden.state.coins');
  await pressKey('b');
  await clickAt(349, 212);
  const coinsAfter = await evalJs('window.__garden.state.coins');
  check('harvest earns coins and frees the plot', await evalJs(`window.__garden.state.plots[0].crop === null`) && coinsAfter > coinsBefore, `before=${coinsBefore} after=${coinsAfter}`);
  check('harvest counted in the harvest shelf', await evalJs(`window.__garden.state.harvest.sunpetal === 1`));

  // Buy a seed with the +BUY button of row 0 (x 182..234, y 134..160).
  const seedsBefore = await evalJs('window.__garden.state.seeds.sunpetal');
  await clickAt(208, 147);
  check('buy button spends coins for a seed', await evalJs(`window.__garden.state.seeds.sunpetal === ${seedsBefore + 1}`));

  // Keyboard seed select: key 3 picks Ember Pepper, plant it in plot 1.
  await pressKey('3');
  check('key 3 selects Ember Pepper', await evalJs(`window.__garden.state.selectedCrop === 'pepper'`));
  // Plot 1 centre: x = 275 + 148 + 14 = 437 + 74 = 511, y 212.
  await clickAt(511, 212);
  check('pepper planted in plot 1', await evalJs(`window.__garden.state.plots[1].crop === 'pepper'`));

  // Help overlay opens and closes.
  await pressKey('h');
  check('H opens help', await evalJs(`window.__garden.state.showHelp === true`));
  await pressKey('h');
  check('H closes help', await evalJs(`window.__garden.state.showHelp === false`));

  // Fast-forward to the end of the season with Space.
  for (let d = 0; d < 26; d++) await pressKey(' ');
  check('season ends after day 28', await evalJs(`window.__garden.state.over === true && window.__garden.state.day === 29`));
  check('stars awarded', await evalJs(`typeof window.__garden.state.stars === 'number'`));

  // Restart with R.
  await pressKey('r');
  check('R restarts a fresh garden', await evalJs(`window.__garden.state.day === 1 && window.__garden.state.over === false`));

  check('no console errors during play', consoleErrors.length === 0, consoleErrors.join(' | '));
  ws.close();
  console.log(`\nplaytest: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
} finally {
  chrome.kill();
}
