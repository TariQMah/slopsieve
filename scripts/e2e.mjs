import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const extensionPath = path.join(root, 'dist', 'chrome');
const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'slopsieve-e2e-'));
const fixture = await readFile(path.join(root, 'tests', 'fixtures', 'google-search.html'), 'utf8');
const screenshotDir = path.join(root, 'store', 'screenshots');
const port = 9300 + Math.floor(Math.random() * 500);
await mkdir(screenshotDir, { recursive: true });

const chromePath = process.env.E2E_CHROME || chromium.executablePath();
const chrome = spawn(
  chromePath,
  [
    `--user-data-dir=${userDataDir}`,
    `--load-extension=${extensionPath}`,
    `--remote-debugging-port=${port}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--lang=en-US',
    '--accept-lang=en-US',
    '--window-size=1300,860',
    ...(process.env.E2E_HEADLESS === '1' ? ['--headless=new'] : []),
    ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function cdpJson(pathname) {
  const response = await fetch(`http://127.0.0.1:${port}${pathname}`);
  if (!response.ok) throw new Error(`CDP HTTP ${response.status}`);
  return response.json();
}

async function evalInWorker(wsUrl, expression) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error('worker evaluation timed out'));
    }, 5000);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    };
    ws.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id === 1) {
        clearTimeout(timer);
        ws.close();
        resolve(message.result?.result?.value);
      }
    };
    ws.onerror = () => {
      clearTimeout(timer);
      reject(new Error('worker socket error'));
    };
  });
}

let browser;
try {
  let extensionId;
  for (let attempt = 0; attempt < 20 && !extensionId; attempt++) {
    try {
      const targets = await cdpJson('/json/list');
      for (const target of targets.filter((t) => t.type === 'service_worker')) {
        const id = await evalInWorker(
          target.webSocketDebuggerUrl,
          'chrome.runtime.getManifest().options_ui && chrome.runtime.getManifest().options_ui.page === "options.html" ? chrome.runtime.id : ""',
        ).catch(() => '');
        if (id) {
          extensionId = id;
          break;
        }
      }
    } catch {
      // Chrome still starting
    }
    if (!extensionId) await new Promise((resolve) => setTimeout(resolve, 300));
  }
  if (!extensionId) throw new Error('SlopSieve service worker did not load');
  console.log('extension id:', extensionId);

  browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const context = browser.contexts()[0];

  await context.route('https://www.google.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixture }),
  );

  const page = await context.newPage();
  await page.goto('https://www.google.com/search?q=linux+firewall', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#slopsieve-toast-host', { timeout: 15_000 });
  await page.waitForTimeout(500);

  const hidden = await page.locator('.MjjYud.slopsieve-hidden').count();
  const visibleLegit = await page.locator('.g.legit').count();
  const toastText = await page
    .locator('#slopsieve-toast-host')
    .evaluate((host) => host.shadowRoot?.querySelector('.text')?.textContent || '');
  const aiHidden = await page.locator('.ai').evaluate((el) => {
    const block = el.closest('.MjjYud');
    return block ? block.classList.contains('slopsieve-hidden') : false;
  });
  console.log(
    'hidden blocks:',
    hidden,
    '| legit remaining:',
    visibleLegit,
    '| AI overview hidden:',
    aiHidden,
    '| toast:',
    toastText,
  );

  if (hidden < 3) throw new Error(`Expected at least 3 hidden blocks, got ${hidden}`);
  if (!aiHidden) throw new Error('AI overview block was not hidden');
  if (visibleLegit !== 2) throw new Error('Legitimate results should remain visible');

  const clickToggle = async () => {
    await page.locator('#slopsieve-toast-host').evaluate((host) => {
      host.shadowRoot?.querySelector('.show')?.click();
    });
    await page.waitForTimeout(250);
  };
  await clickToggle();
  if ((await page.locator('.MjjYud.slopsieve-hidden').count()) !== 0) {
    throw new Error('Show did not reveal hidden results');
  }
  await clickToggle();
  if ((await page.locator('.MjjYud.slopsieve-hidden').count()) < 3) {
    throw new Error('Hide again did not re-hide results');
  }
  await page.screenshot({ path: path.join(screenshotDir, '01-search.png'), type: 'png' });

  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`, { waitUntil: 'domcontentloaded' });
  await options.waitForSelector('#panel-general .setting-row', { timeout: 15_000 });
  await options.waitForTimeout(1200);
  await options.screenshot({ path: path.join(screenshotDir, '02-options.png'), type: 'png' });
  await options.click('#tab-lists');
  await options.waitForSelector('#listCards .list-card', { timeout: 15_000 });
  await options.waitForTimeout(800);
  await options.screenshot({ path: path.join(screenshotDir, '05-lists.png'), type: 'png' });

  const welcome = await context.newPage();
  await welcome.goto(`chrome-extension://${extensionId}/welcome.html`, { waitUntil: 'domcontentloaded' });
  await welcome.waitForSelector('.welcome-shell');
  await welcome.waitForTimeout(800);
  await welcome.screenshot({ path: path.join(screenshotDir, '03-welcome.png'), type: 'png' });

  const popup = await context.newPage();
  await popup.setViewportSize({ width: 372, height: 600 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: 'domcontentloaded' });
  await popup.waitForTimeout(1200);
  await popup.screenshot({ path: path.join(screenshotDir, '04-popup.png'), type: 'png' });

  console.log('E2E OK. Screenshots written to store/screenshots/');
} finally {
  await browser?.close().catch(() => {});
  chrome.kill();
  await new Promise((resolve) => setTimeout(resolve, 600));
  await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
}
