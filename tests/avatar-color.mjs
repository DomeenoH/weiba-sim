import { chromium, webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Exercise the game's renderer at fixed angles without adding a production debug API.
const html = readFileSync('index.html', 'utf8').replace(
  'return { mount, ensurePack,', 'return { getVariant, drawFrame, mount, ensurePack,'
);

function emulateByteCanvas() {
  const proto = CanvasRenderingContext2D.prototype;
  const read = proto.getImageData;
  const write = proto.putImageData;
  proto.getImageData = function (...args) {
    const image = read.apply(this, args);
    const { buffer, byteOffset, byteLength } = image.data;
    // The native ImageData still owns these bytes. Ordinary byte stores wrap at 256.
    const bytes = new Uint8Array(buffer, byteOffset, byteLength);
    return { data: bytes, width: image.width, height: image.height, nativeImage: image };
  };
  proto.putImageData = function (image, ...args) {
    return write.call(this, image.nativeImage || image, ...args);
  };
}

async function sampleFrames() {
  const engine = window.__weibaBridge.avatar;
  const people = [
    { id: 'weiba', avatarPack: 'weiba', avatarCfg: { raw: true } },
    ...WEIBA_DATA.SPECIAL_CHARS, ...WEIBA_DATA.CAMEO_GUESTS
  ];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 112;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const hashes = {};
  let artifacts = 0;
  for (const { id, avatarPack, avatarCfg } of people) {
    const v = engine.getVariant(avatarPack, avatarCfg);
    for (const yaw of [-24, 0, 24]) {
      for (const pitch of [-18, 0, 14]) {
        engine.drawFrame(canvas, v, { yaw, pitch, clipActive: true, scene: 'workshop' });
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        // A saturated blue spike excludes the intentional blue fur, irises and scenery.
        for (let i = 0; i < data.length; i += 4) {
          if (data[i+2] - Math.max(data[i], data[i+1]) > 140) artifacts++;
        }
        const hash = await crypto.subtle.digest('SHA-256', data);
        hashes[[id, yaw, pitch].join('/')] = new Uint8Array(hash).join(',');
      }
    }
  }
  return { hashes, artifacts, people: people.length };
}

const failures = [];
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { args: ['--no-sandbox'] } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.route('**/*', route => route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort());
    async function render() {
      await page.goto('https://avatar-color.invalid/');
      await page.waitForFunction(() => {
        const bridge = window.__weibaBridge;
        return bridge && Object.keys(bridge.assets.avatarPacks).every(id => bridge.avatar.ensurePack(id));
      }, null, { timeout: 8000 });
      return page.evaluate(sampleFrames);
    }
    const standard = await render();
    await page.addInitScript(emulateByteCanvas);
    const mobile = await render();
    const frames = Object.keys(standard.hashes);
    const changed = frames.filter(key => standard.hashes[key] !== mobile.hashes[key]);
    console.log(engine.name(), { people: standard.people, frames: frames.length,
      different: changed.length, standardBlue: standard.artifacts, byteBlue: mobile.artifacts });
    if (changed.length || mobile.artifacts || standard.artifacts) {
      failures.push({ browser: engine.name(), firstDifferences: changed.slice(0, 3) });
    }
  } finally {
    await browser.close();
  }
}
assert.deepEqual(failures, []);
