import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium, webkit } from '@playwright/test';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function serve(page) {
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }));
}

async function installWebFullscreen(page) {
  await page.addInitScript(() => {
    let current = null;
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current });
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true,
      value: async function () { current = this; document.dispatchEvent(new Event('fullscreenchange')); },
    });
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: async function () { current = null; document.dispatchEvent(new Event('fullscreenchange')); },
    });
  });
}

async function latestCanvasLabels(page) {
  return page.evaluate(() => {
    const frame = window.__fullscreenFrame;
    return window.__fullscreenTexts.filter(item => item.frame === frame).map(item => item.text);
  });
}

async function tapCanvasFullscreen(page) {
  const point = await page.evaluate(() => {
    const canvas = document.getElementById('stage-canvas');
    const frame = window.__fullscreenFrame;
    const text = window.__fullscreenTexts.filter(item => item.frame === frame && ['全屏', '进入中', '重试'].includes(item.text)).at(-1);
    if (!canvas || !text) return null;
    const box = canvas.getBoundingClientRect();
    return { x: box.left + (text.x + text.w / 2) / canvas.width * box.width, y: box.top + (text.y + text.h / 2) / canvas.height * box.height };
  });
  assert(point, 'canvas fullscreen label is missing');
  await page.touchscreen.tap(point.x, point.y);
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { args: ['--no-sandbox'] } : {});
  try {
    const web = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    await installWebFullscreen(web);
    await serve(web);
    await web.goto('http://fullscreen.invalid/', { waitUntil: 'domcontentloaded' });
    await web.locator('#btn-start').click();
    await web.locator('#fullscreen-btn:not([hidden])').waitFor({ timeout: 10_000 });
    await web.waitForTimeout(360);
    const saved = await web.evaluate(() => localStorage.getItem('weiba_coffee_sim_v4'));
    await web.locator('#fullscreen-btn').click();
    await web.waitForFunction(() => document.getElementById('fullscreen-btn')?.getAttribute('aria-label') === '退出全屏');
    assert.equal(await web.evaluate(() => Boolean(document.fullscreenElement)), true, `${engine.name()} did not enter fullscreen`);
    assert.equal(await web.evaluate(() => document.getElementById('fullscreen-label')?.textContent), '退出');
    await web.locator('#fullscreen-btn').click();
    await web.waitForFunction(() => document.getElementById('fullscreen-btn')?.getAttribute('aria-label') === '进入全屏');
    assert.equal(await web.evaluate(() => localStorage.getItem('weiba_coffee_sim_v4')), saved, `${engine.name()} changed save during web fullscreen`);
    console.log(`${engine.name()} web enter/exit and save stable`);
    await web.close();

    const canvas = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    await canvas.addInitScript(() => {
      window.__detailCalls = 0;
      window.__rejectDetail = false;
      window.__fullscreenFrame = 0;
      window.__fullscreenTexts = [];
      window.dy = {
        deferFeedReady: () => () => {},
        enterDetail: async () => { window.__detailCalls += 1; if (window.__rejectDetail) throw new Error('detail refused'); },
        onLifecycleChange: fn => { window.__life = fn; },
        watchSafeArea: fn => fn({ safeArea: { left: 0, right: 390, top: 0, bottom: 844 } }),
      };
      const proto = CanvasRenderingContext2D.prototype;
      const fillRect = proto.fillRect;
      const fillText = proto.fillText;
      proto.fillRect = function (x, y, w, h, ...args) {
        if (this.canvas?.id === 'stage-canvas' && x === 0 && y === 0) window.__fullscreenFrame += 1;
        return fillRect.call(this, x, y, w, h, ...args);
      };
      proto.fillText = function (text, x, y, ...args) {
        if (this.canvas?.id === 'stage-canvas') {
          const tr = this.getTransform();
          const width = this.measureText(String(text)).width * Math.abs(tr.a || 1);
          window.__fullscreenTexts.push({ frame: window.__fullscreenFrame, text: String(text), x: tr.a * x + tr.e - width / 2, y: tr.d * y + tr.f - Math.abs(tr.d || 1) * 7, w: width, h: Math.abs(tr.d || 1) * 14 });
          if (window.__fullscreenTexts.length > 5000) window.__fullscreenTexts.splice(0, window.__fullscreenTexts.length - 5000);
        }
        return fillText.call(this, text, x, y, ...args);
      };
    });
    await serve(canvas);
    await canvas.goto('http://fullscreen.invalid/?dycanvas=1', { waitUntil: 'domcontentloaded' });
    await canvas.waitForFunction(() => window.__weibaBridge && document.getElementById('stage-canvas'));
    await canvas.evaluate(() => window.__weibaBridge.start());
    await canvas.waitForTimeout(450);
    const canvasSaved = await canvas.evaluate(() => JSON.stringify(window.__weibaBridge.state().save));
    await canvas.evaluate(() => { window.__rejectDetail = true; });
    await tapCanvasFullscreen(canvas);
    await canvas.waitForTimeout(450);
    assert.equal(await canvas.evaluate(() => window.__detailCalls), 1, `${engine.name()} did not request detail`);
    await canvas.waitForFunction(() => window.__fullscreenTexts.filter(item => item.frame === window.__fullscreenFrame).some(item => item.text === '重试'), null, { timeout: 5_000 });
    await canvas.evaluate(() => { window.__rejectDetail = false; });
    await wait(360);
    await tapCanvasFullscreen(canvas);
    await canvas.waitForTimeout(120);
    assert.equal(await canvas.evaluate(() => window.__detailCalls), 2, `${engine.name()} did not retry detail`);
    await canvas.evaluate(() => window.__life?.({ scene: 'detail', visible: true }));
    await canvas.waitForTimeout(300);
    assert.equal((await latestCanvasLabels(canvas)).includes('全屏'), false, `${engine.name()} kept feed button in detail`);
    assert.equal(await canvas.evaluate(() => JSON.stringify(window.__weibaBridge.state().save)), canvasSaved, `${engine.name()} changed save entering detail`);
    await canvas.evaluate(() => window.__life?.({ scene: 'feed', visible: true }));
    await canvas.waitForTimeout(300);
    assert.equal((await latestCanvasLabels(canvas)).includes('全屏'), true, `${engine.name()} did not restore feed button`);
    console.log(`${engine.name()} canvas enter/retry/return and save stable`);
    await canvas.close();
  } finally {
    await browser.close();
  }
}
