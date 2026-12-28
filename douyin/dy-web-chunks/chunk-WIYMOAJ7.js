(function (tt, dy) {
if (!dy) throw new Error('[dy] 请通过互动内容入口加载此模块');
return function () {
var __douyinInteractBridgeEnv = require("../dy-web-env.js").env;
(function (__douyinInteractBridgeWin, __douyinInteractBridgeLoadDetail) {
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// chunk-WIYMOAJ7.js
var chunk_WIYMOAJ7_exports = {};
__export(chunk_WIYMOAJ7_exports, {
  H: () => H,
  W: () => W,
  drawCover: () => drawCover,
  drawPlay: () => drawPlay,
  drawSummary: () => drawSummary
});
module.exports = __toCommonJS(chunk_WIYMOAJ7_exports);
var W = 720;
var H = 1560;
var BG = "#FCF8F2";
var PAPER = "#FCF6EC";
var INK = "#38271B";
var MUTED = "#826B59";
var FAINT = "#A6917F";
var ORANGE = "#EE7E28";
var CARD = "#FFFFFF";
var LINE = "#E8DAC8";
var SOFT = "#F3EAE0";
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function measureLines(ctx, text, maxW, maxLines) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s) return [];
  const lines = [];
  let line = "";
  for (const ch of s) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      lines.push(line);
      if (lines.length >= maxLines) return lines;
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}
function drawWrapped(ctx, text, x, y, maxW, lineH, maxLines, align = "left") {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  const lines = measureLines(ctx, text, maxW, maxLines);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x, y + idx * lineH);
  });
  ctx.restore();
  return y + lines.length * lineH;
}
function drawButton(ctx, hits, id, x, y, w, h, label, primary, font, fontSize = 30) {
  ctx.save();
  ctx.fillStyle = primary ? ORANGE : CARD;
  rr(ctx, x, y, w, h, Math.min(26, h / 2));
  ctx.fill();
  if (!primary) {
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = primary ? "#FFFFFF" : INK;
  ctx.font = `800 ${fontSize}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (id) hits.push({ id, x, y, w, h });
}
function drawSoftPill(ctx, hits, id, x, y, w, h, label, font, badgeText = "") {
  ctx.save();
  ctx.fillStyle = SOFT;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 24px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (badgeText) {
    ctx.textAlign = "left";
    ctx.fillText(label, x + 16, y + h / 2 + 1);
    const bw = Math.max(32, ctx.measureText(badgeText).width + 18);
    const bx = x + w - bw - 8;
    const by = y + (h - 30) / 2;
    ctx.fillStyle = ORANGE;
    rr(ctx, bx, by, bw, 30, 15);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 18px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(badgeText, bx + bw / 2, by + 16);
  } else {
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
  if (id) hits.push({ id, x, y, w, h });
}
function drawCoverImage(ctx, img, x, y, w, h, alignY = 0.5, borderRadius = 0, borderColor = null) {
  if (!img || !img.complete || !(img.naturalWidth || img.width)) {
    ctx.save();
    ctx.fillStyle = "#D8EEF6";
    if (borderRadius > 0) {
      rr(ctx, x, y, w, h, borderRadius);
      ctx.fill();
    } else ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const targetRatio = w / h;
  const imgRatio = iw / ih;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) * alignY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  if (borderRadius > 0) {
    ctx.save();
    ctx.strokeStyle = borderColor || "#E5D4BE";
    ctx.lineWidth = 4;
    rr(ctx, x + 1, y + 1, w - 2, h - 2, borderRadius);
    ctx.stroke();
    ctx.restore();
  }
}
function drawBotAvatarCircle(ctx, media, comp, cx, cy, radius, liveCanvas = null) {
  const now = (typeof __douyinInteractBridgeWin.performance !== "undefined" ? __douyinInteractBridgeWin.performance.now() : Date.now()) / 1e3;
  const packKey = comp && comp.pack || "weiba";
  const bg = comp && comp.cfg && comp.cfg.bg || "#F5EDE0";
  const mood = comp && comp.mood || "nod";
  const pack = media && media.avatars ? media.avatars[packKey] || media.avatars.weiba : null;
  let offX = 0, offY = 0, rot = 0;
  if (mood === "happy") {
    rot = Math.sin(now * 3.8) * 0.085;
    offY = -Math.abs(Math.sin(now * 3.8)) * 5;
  } else if (mood === "shake") {
    offX = Math.sin(now * 6.8) * 4;
    rot = Math.sin(now * 6.8) * -0.04;
  } else if (mood === "ready") {
    rot = Math.sin(now * 3) * 0.05;
    offY = -Math.max(0, Math.sin(now * 5.6)) * 3;
  } else if (mood === "tired") {
    offY = 2.5 + Math.sin(now * 0.9) * 1.5;
    rot = 0.035;
  } else {
    offY = Math.sin(now * 2.2) * 2;
  }
  ctx.save();
  ctx.fillStyle = "rgba(56,39,27,0.12)";
  ctx.beginPath();
  ctx.arc(cx, cy + 5, radius + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFDF8";
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx + offX, cy + offY);
  if (rot) ctx.rotate(rot);
  if (liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
    const size = radius * 1.88;
    ctx.drawImage(liveCanvas, -size / 2, -size / 2, size, size);
  } else if (pack && pack.layers && pack.layers.length) {
    const swayX = Math.sin(now * (mood === "shake" ? 6.8 : 2.4)) * radius * (mood === "shake" ? 0.09 : 0.05);
    const bobY = Math.sin(now * 3.1) * radius * 0.025;
    const size = radius * 1.92;
    const depths = [0.25, 0.55, 0.82, 1];
    pack.layers.forEach((im, idx) => {
      if (!im || !im.complete || !(im.naturalWidth || im.width)) return;
      const d = depths[idx] || 1;
      ctx.drawImage(im, -size / 2 + swayX * d, -size / 2 + radius * 0.04 + bobY * d, size, size);
    });
  }
  ctx.restore();
  ctx.strokeStyle = "#FFFDF8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function drawCuePill(ctx, cue, rightX, cy, font) {
  const isUp = cue.dir === "up";
  const isDown = cue.dir === "down";
  const isMystery = cue.dir === "mystery";
  const bg = isUp ? "#E7F6EE" : isDown ? "#FDECE9" : isMystery ? "#F1EAE0" : "#FFF2D4";
  const fg = isUp ? "#1E6B40" : isDown ? "#B43726" : isMystery ? "#7A6555" : "#965608";
  ctx.save();
  ctx.font = `800 20px ${font}`;
  const tw = ctx.measureText(cue.label).width;
  const h = 36;
  const w = Math.ceil(tw + 40);
  const x = rightX - w;
  const y = cy - h / 2;
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const ix = x + 17;
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.beginPath();
  if (isUp) {
    ctx.moveTo(ix, cy - 5);
    ctx.lineTo(ix - 5.5, cy + 4.5);
    ctx.lineTo(ix + 5.5, cy + 4.5);
    ctx.closePath();
    ctx.fill();
  } else if (isDown) {
    ctx.moveTo(ix, cy + 5);
    ctx.lineTo(ix - 5.5, cy - 4.5);
    ctx.lineTo(ix + 5.5, cy - 4.5);
    ctx.closePath();
    ctx.fill();
  } else if (isMystery) {
    ctx.lineWidth = 2.4;
    ctx.arc(ix, cy, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.arc(ix, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(cue.label, x + 28, cy + 1);
  ctx.restore();
  return w;
}
function drawStickerText(ctx, text, x, y, fontSize, fill, stroke, strokeW, font, angleDeg = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (angleDeg) ctx.rotate(angleDeg * Math.PI / 180);
  ctx.font = `900 ${fontSize}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.strokeStyle = "rgba(56,39,27,0.14)";
  ctx.lineWidth = strokeW + 2;
  ctx.strokeText(text, 0, 5);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
function drawCover(ctx, st, media, font, layout) {
  const hits = [];
  const bleed = layout && layout.bleed || { left: 0, top: 0, right: W, bottom: H };
  const fullL = Math.min(0, bleed.left);
  const fullT = Math.min(0, bleed.top);
  const fullR = Math.max(W, bleed.right);
  const fullB = Math.max(H, bleed.bottom);
  const fullW = fullR - fullL;
  const fullH = fullB - fullT;
  const safe = layout && layout.safe || { left: 22, top: 220, right: 594, bottom: 1320 };
  const safeLeft = Math.max(20, safe.left);
  const safeRight = Math.min(W - 122, safe.right);
  const safeTop = Math.max(210, safe.top);
  const safeBottom = Math.min(H - 220, safe.bottom);
  const safeW = Math.max(360, safeRight - safeLeft);
  const cx = safeLeft + safeW / 2;
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fillRect(fullL, fullT, fullW, fullH);
  const skyBottom = Math.round(safeTop + 425);
  const skyGrad = ctx.createLinearGradient(0, fullT, 0, skyBottom);
  skyGrad.addColorStop(0, "#CBE6F0");
  skyGrad.addColorStop(0.55, "#D8EEF5");
  skyGrad.addColorStop(1, "#DCEFF6");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(fullL, fullT, fullW, skyBottom - fullT);
  const stageImg = media && (media.stage_open || media.stage_tavern);
  if (stageImg && stageImg.complete && (stageImg.naturalWidth || stageImg.width)) {
    const imgY = safeTop - 16;
    const imgH = skyBottom - imgY + 12;
    drawCoverImage(ctx, stageImg, fullL, imgY, fullW, imgH, 0.42, 0);
    ctx.save();
    const fadeTop = ctx.createLinearGradient(0, imgY, 0, imgY + 64);
    fadeTop.addColorStop(0, "#D4ECF4");
    fadeTop.addColorStop(1, "rgba(212,236,244,0)");
    ctx.fillStyle = fadeTop;
    ctx.fillRect(fullL, imgY, fullW, 64);
    ctx.restore();
  }
  const tearY = skyBottom - 10;
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = "rgba(132,92,52,0.10)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fullL, tearY + 14);
  const steps = 22;
  for (let i = 1; i <= steps; i++) {
    const px = fullL + fullW / steps * i;
    const py = tearY + (i % 2 === 0 ? 15 : 2) + Math.sin(i * 1.9) * 3;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(fullR, fullB);
  ctx.lineTo(fullL, fullB);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const titleScale = Math.min(1, safeW / 540);
  const t1Y = tearY + 16;
  const t2Y = t1Y + Math.round(82 * titleScale);
  drawStickerText(ctx, "\u5C3E\u5DF4\u5496\u5561\u2026\u2026", cx, t1Y, Math.round(70 * titleScale), "#362216", "#FFFFFF", Math.round(16 * titleScale), font);
  drawStickerText(ctx, "\u6211\u6765\u7ECF\u8425\u5417\uFF01", cx, t2Y, Math.round(74 * titleScale), "#E86D26", "#FFFFFF", Math.round(16 * titleScale), font);
  drawStickerText(ctx, "44\u5468\u522B\u5012\u95ED\uFF01", cx + Math.round(126 * titleScale), t2Y + Math.round(62 * titleScale), Math.round(35 * titleScale), "#FFE066", "#38271B", Math.round(9 * titleScale), font, -5);
  const sv = st.save || {};
  const ctaLabel = sv.hasActiveRun ? "\u7EE7\u7EED\u7ECF\u8425" : "\u5F00\u59CB\u7ECF\u8425";
  const btnW = Math.min(392, safeW - 24);
  const btnH = 104;
  const btnX = cx - btnW / 2;
  const btnY = t2Y + Math.round(118 * titleScale);
  ctx.save();
  ctx.fillStyle = "rgba(188,87,15,0.18)";
  rr(ctx, btnX, btnY + 8, btnW, btnH, btnH / 2);
  ctx.fill();
  ctx.fillStyle = "#E7D8C5";
  rr(ctx, btnX, btnY + 4, btnW, btnH, btnH / 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  rr(ctx, btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fill();
  ctx.restore();
  const pad = 9;
  const inGrad = ctx.createLinearGradient(0, btnY + pad, 0, btnY + btnH - pad);
  inGrad.addColorStop(0, "#F3843E");
  inGrad.addColorStop(1, "#DF6520");
  ctx.save();
  ctx.fillStyle = inGrad;
  rr(ctx, btnX + pad, btnY + pad, btnW - pad * 2, btnH - pad * 2, (btnH - pad * 2) / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 38px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ctaLabel, cx, btnY + btnH / 2 + 2);
  ctx.restore();
  hits.push({ id: "enter", x: btnX, y: btnY, w: btnW, h: btnH });
  const sticker = media && media.sticker_think;
  const availStickerTop = btnY + btnH + 20;
  const availStickerH = Math.max(160, safeBottom - availStickerTop);
  if (sticker && sticker.complete && (sticker.naturalWidth || sticker.width)) {
    const sw = sticker.naturalWidth || sticker.width;
    const sh = sticker.naturalHeight || sticker.height;
    const maxSH = Math.min(360, availStickerH);
    const maxSW = Math.min(320, safeW - 40);
    const sc = Math.min(maxSW / sw, maxSH / sh);
    const dw = sw * sc;
    const dh = sh * sc;
    const dx = cx - dw / 2;
    const dy = availStickerTop + Math.max(0, (availStickerH - dh) * 0.45);
    ctx.save();
    ctx.fillStyle = "rgba(56,39,27,0.10)";
    ctx.beginPath();
    ctx.ellipse(cx, dy + dh - 6, dw * 0.36, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sticker, dx, dy, dw, dh);
    ctx.restore();
  }
  ctx.restore();
  if (st.sheetOpen) drawSheet(ctx, st, font, hits, layout);
  return hits;
}
function drawPlay(ctx, st, media, font, layout) {
  var _a, _b, _c, _d;
  const hits = [];
  const safe = layout && layout.safe || { left: 26, top: 148, right: W - 26, bottom: H - 36 };
  const padX = Math.max(28, safe.left);
  const rightX = Math.min(W - 28, safe.right);
  const contentW = rightX - padX;
  const topY = Math.max(148, safe.top + 8);
  const bottomY = Math.min(H - 32, safe.bottom);
  ctx.save();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  const topH = 56;
  ctx.save();
  ctx.fillStyle = "#FFE596";
  const dateTxt = st.date || "\u5C3E\u5DF4\u5496\u5561\u8F66";
  ctx.font = `800 24px ${font}`;
  const dateW = Math.min(276, Math.max(180, ctx.measureText(dateTxt).width + 38));
  rr(ctx, padX, topY, dateW, topH, topH / 2);
  ctx.fill();
  ctx.fillStyle = "#6E4706";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(dateTxt, padX + dateW / 2, topY + topH / 2 + 1);
  ctx.restore();
  const muteW = 56;
  const ledgerW = 92;
  const badge = st.hubBadge || "";
  const hubW = badge ? Math.min(182, 114 + badge.length * 14) : 96;
  const muteX = rightX - muteW;
  const ledgerX = muteX - 10 - ledgerW;
  const hubX = ledgerX - 10 - hubW;
  drawSoftPill(ctx, hits, "hub", hubX, topY, hubW, topH, "\u5E97\u52A1", font, badge);
  drawSoftPill(ctx, hits, "ledger", ledgerX, topY, ledgerW, topH, "\u8D26\u672C", font);
  drawSoftPill(ctx, hits, "mute", muteX, topY, muteW, topH, st.muted ? "\u9759" : "\u97F3", font);
  let curY = topY + topH + 16;
  ctx.save();
  ctx.font = `800 22px ${font}`;
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(st.phase || "\u95ED\u95E8\u7B79\u5907", padX + 2, curY + 18);
  ctx.fillStyle = MUTED;
  ctx.textAlign = "right";
  ctx.fillText(`W${st.weekNum || 1} / ${st.weekTotal || 44}`, rightX - 2, curY + 18);
  ctx.restore();
  const trackY = curY + 30;
  const pct = Math.max(0, Math.min(1, ((st.weekNum || 1) - 1) / Math.max(1, (st.weekTotal || 44) - 1)));
  ctx.save();
  ctx.fillStyle = "#EFE4D6";
  rr(ctx, padX, trackY, contentW, 12, 6);
  ctx.fill();
  ctx.fillStyle = st.scene === "prep" ? "#E29B27" : ORANGE;
  rr(ctx, padX, trackY, Math.max(14, contentW * pct), 12, 6);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = st.scene === "prep" ? "#E29B27" : ORANGE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(padX + contentW * pct, trackY + 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const stageY = trackY + 24;
  const stageH = Math.round(contentW * 9 / 16);
  const stageKey = st.scene === "prep" ? "stage_prep" : st.scene === "tavern" ? "stage_tavern" : "stage_open";
  const stageImg = media && (media[stageKey] || media.stage_open);
  drawCoverImage(ctx, stageImg, padX, stageY, contentW, stageH, 0.5, 22, "#E5D4BE");
  const envY = stageY + stageH + 30;
  ctx.save();
  ctx.font = `700 22px ${font}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(st.weather || "\u51AC\u5929\u7B79\u5907", padX + 4, envY);
  ctx.font = `600 21px ${font}`;
  ctx.fillStyle = FAINT;
  ctx.textAlign = "right";
  ctx.fillText(st.cost || "", rightX - 4, envY);
  ctx.restore();
  const statsH = 114;
  const statsY = bottomY - statsH;
  const m = st.metrics || {};
  ctx.save();
  ctx.fillStyle = CARD;
  rr(ctx, padX, statsY, contentW, statsH, 24);
  ctx.fill();
  ctx.strokeStyle = "#EFE3D4";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const cols = [
    ["\u73B0\u91D1\u6D41", (m.cash < 0 ? "-\xA5" : "\xA5") + Math.abs(m.cash || 0).toLocaleString("en-US"), (m.cash || 0) <= 650],
    ["\u53E3\u7891", String((_a = m.rep) != null ? _a : 44), ((_b = m.rep) != null ? _b : 44) <= 32],
    ["\u7CBE\u529B", String((_c = m.energy) != null ? _c : 88), ((_d = m.energy) != null ? _d : 88) <= 28],
    ["\u603B\u676F\u6570", String((m.cups || 0).toLocaleString("en-US")), false]
  ];
  const colW = contentW / 4;
  cols.forEach((c, i) => {
    const cx = padX + i * colW + colW / 2;
    if (i > 0) {
      ctx.fillStyle = "#F1E6D8";
      ctx.fillRect(padX + i * colW, statsY + 22, 2, statsH - 44);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = MUTED;
    ctx.font = `600 21px ${font}`;
    ctx.fillText(c[0], cx, statsY + 42);
    ctx.fillStyle = c[2] ? "#D95342" : INK;
    ctx.font = `800 32px ${font}`;
    ctx.fillText(c[1], cx, statsY + 88);
  });
  ctx.restore();
  const midTop = envY + 28;
  const midBottom = statsY - 22;
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = `900 34px ${font}`;
  let y = drawWrapped(ctx, st.title || "", padX + 4, midTop + 26, contentW - 8, 44, 2, "left");
  ctx.fillStyle = "#503D2F";
  ctx.font = `500 26px ${font}`;
  y = drawWrapped(ctx, st.body || "", padX + 4, y + 10, contentW - 8, 38, st.waitingNext ? 3 : 4, "left");
  ctx.restore();
  if (st.waitingNext && st.receipt) {
    const rc = st.receipt;
    const pills = [];
    if (!rc.isPrep) pills.push({ t: `+${rc.finalCups} \u676F`, bg: SOFT, fg: INK });
    pills.push({
      t: `\u73B0\u91D1 ${rc.netCash >= 0 ? "+\xA5" : "-\xA5"}${Math.abs(rc.netCash)}`,
      bg: rc.netCash >= 0 ? "#E8F6EE" : "#FDECEA",
      fg: rc.netCash >= 0 ? "#216E43" : "#B53827"
    });
    if (rc.dRep) pills.push({ t: `\u53E3\u7891 ${rc.dRep > 0 ? "+" : ""}${rc.dRep}`, bg: rc.dRep > 0 ? "#E8F6EE" : "#FDECEA", fg: rc.dRep > 0 ? "#216E43" : "#B53827" });
    if (rc.dEnergy) pills.push({ t: `\u7CBE\u529B ${rc.dEnergy > 0 ? "+" : ""}${rc.dEnergy}`, bg: rc.dEnergy > 0 ? "#E8F6EE" : "#FDECEA", fg: rc.dEnergy > 0 ? "#216E43" : "#B53827" });
    let px = padX + 4;
    const py = y + 4;
    ctx.save();
    ctx.font = `800 22px ${font}`;
    pills.forEach((p) => {
      const pw = ctx.measureText(p.t).width + 26;
      if (px + pw > rightX) return;
      ctx.fillStyle = p.bg;
      rr(ctx, px, py, pw, 40, 20);
      ctx.fill();
      ctx.fillStyle = p.fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.t, px + pw / 2, py + 21);
      px += pw + 10;
    });
    ctx.restore();
    y = py + 52;
  }
  const comp = st.companion || {};
  const hasSkill = Boolean(comp.readySkill && !st.waitingNext);
  const compH = 104;
  const compY = Math.min(y + 10, midBottom - (st.waitingNext ? 114 : 250) - compH);
  const avR = 48;
  const avCx = padX + avR + 2;
  const avCy = compY + compH / 2;
  drawBotAvatarCircle(ctx, media, comp, avCx, avCy, avR, st.companionCanvas || null);
  hits.push({ id: "poke", x: padX, y: compY, w: avR * 2 + 8, h: compH });
  const bubX = padX + avR * 2 + 22;
  const bubW = rightX - bubX;
  ctx.save();
  ctx.fillStyle = hasSkill ? "#FFFDF6" : CARD;
  rr(ctx, bubX, compY + 4, bubW, compH - 8, 22);
  ctx.fill();
  ctx.strokeStyle = hasSkill ? "#E7BF69" : "#EAE0D2";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bubX + 1, avCy - 10);
  ctx.lineTo(bubX - 10, avCy);
  ctx.lineTo(bubX + 1, avCy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  let textMaxW = bubW - 36;
  if (hasSkill) {
    const skLabel = `\u653E${comp.readySkill.name}`;
    ctx.save();
    ctx.font = `800 22px ${font}`;
    const skW = Math.min(184, Math.max(116, ctx.measureText(skLabel).width + 32));
    const skH = 56;
    const skX = bubX + bubW - skW - 14;
    const skY = compY + (compH - skH) / 2;
    const skGrad = ctx.createLinearGradient(0, skY, 0, skY + skH);
    skGrad.addColorStop(0, "#FFE8A3");
    skGrad.addColorStop(1, "#F7C95C");
    ctx.fillStyle = skGrad;
    rr(ctx, skX, skY, skW, skH, 16);
    ctx.fill();
    ctx.strokeStyle = "#DFB04B";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#5C3604";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(skLabel, skX + skW / 2, skY + skH / 2 + 1);
    ctx.restore();
    hits.push({ id: "skill:" + comp.readySkill.charId, x: skX, y: skY, w: skW, h: skH });
    textMaxW = skX - bubX - 28;
  }
  ctx.save();
  ctx.fillStyle = "#BC570F";
  ctx.font = `800 20px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(comp.name || st.companionWho || "\u5C3E\u5DF4", bubX + 18, compY + 34);
  ctx.fillStyle = INK;
  ctx.font = `600 23px ${font}`;
  drawWrapped(ctx, comp.line || st.companionLine || "", bubX + 18, compY + 66, textMaxW, 28, 2, "left");
  ctx.restore();
  const btnAreaTop = compY + compH + 16;
  const btnAreaH = Math.max(100, midBottom - btnAreaTop);
  if (st.waitingNext) {
    const nh = Math.min(96, btnAreaH);
    const ny = btnAreaTop + Math.max(0, Math.min(20, (btnAreaH - nh) / 2));
    const isLast = (st.weekNum || 1) >= (st.weekTotal || 44);
    drawButton(ctx, hits, "next", padX, ny, contentW, nh, isLast ? "\u6253\u5370 2026 \u7ECF\u8425\u5E74\u9274" : "\u8FDB\u5165\u4E0B\u4E00\u5468", true, font, 32);
  } else {
    const opts = (st.options || []).slice(0, 3);
    const n = opts.length;
    if (n > 0) {
      const gap = n >= 3 ? 12 : 16;
      const optH = Math.max(84, Math.min(118, Math.floor((btnAreaH - gap * (n - 1)) / n)));
      opts.forEach((opt, i) => {
        const by = btnAreaTop + i * (optH + gap);
        ctx.save();
        ctx.fillStyle = opt.isChar ? "#FFFDF5" : CARD;
        rr(ctx, padX, by, contentW, optH, 24);
        ctx.fill();
        ctx.strokeStyle = opt.isChar ? "#E5B976" : LINE;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        const cues = Array.isArray(opt.cues) ? opt.cues.slice(0, 2) : [];
        let maxCueW = 0;
        if (cues.length === 1) {
          maxCueW = drawCuePill(ctx, cues[0], rightX - 18, by + optH / 2, font);
        } else if (cues.length >= 2) {
          const w1 = drawCuePill(ctx, cues[0], rightX - 18, by + optH * 0.31, font);
          const w2 = drawCuePill(ctx, cues[1], rightX - 18, by + optH * 0.69, font);
          maxCueW = Math.max(w1, w2);
        }
        const txtW = contentW - maxCueW - 58;
        ctx.fillStyle = INK;
        ctx.font = `800 ${optH < 96 ? 25 : 27}px ${font}`;
        const lines = measureLines(ctx, opt.text, txtW, 2);
        const lineH = 34;
        const startY = by + optH / 2 - (lines.length - 1) * lineH / 2 + 9;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        lines.forEach((ln, li) => ctx.fillText(ln, padX + 24, startY + li * lineH));
        ctx.restore();
        hits.push({ id: "choose:" + i, x: padX, y: by, w: contentW, h: optH });
      });
    }
  }
  if (st.toast && !st.sheetOpen) {
    ctx.save();
    ctx.fillStyle = "rgba(56,39,27,0.90)";
    rr(ctx, padX + 36, statsY - 76, contentW - 72, 58, 29);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 23px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(st.toast.slice(0, 26), padX + contentW / 2, statsY - 46);
    ctx.restore();
  }
  ctx.restore();
  if (st.sheetOpen) drawSheet(ctx, st, font, hits, layout);
  return hits;
}
function drawSheet(ctx, st, font, hits, layout) {
  const safe = layout && layout.safe || { left: 24, top: 150, right: W - 24, bottom: H - 36 };
  const sheet = st.sheet;
  const sx = 24;
  const sw = W - 48;
  const sy = Math.max(150, safe.top);
  const sh = Math.min(H - sy - 24, Math.max(960, safe.bottom - sy));
  ctx.save();
  ctx.fillStyle = "rgba(56,39,27,0.48)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#FFFDF9";
  rr(ctx, sx, sy, sw, sh, 32);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `900 36px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(sheet && sheet.title || "\u5E97\u52A1\u914D\u7F6E", sx + 30, sy + 64);
  drawButton(ctx, hits, "closeSheet", sx + sw - 134, sy + 24, 108, 56, "\u5173\u95ED", false, font, 24);
  if (!sheet) {
    ctx.fillStyle = INK;
    ctx.font = `400 26px ${font}`;
    drawWrapped(ctx, st.sheetText, sx + 30, sy + 120, sw - 60, 40, 18, "left");
    ctx.restore();
    return;
  }
  let y = sy + 96;
  if (sheet.tabs && sheet.tabs.length) {
    const innerW = sw - 60;
    const tw = innerW / sheet.tabs.length;
    sheet.tabs.forEach((t, i) => {
      const tx = sx + 30 + i * tw;
      ctx.save();
      ctx.fillStyle = t.active ? ORANGE : SOFT;
      rr(ctx, tx + 3, y, tw - 6, 54, 18);
      ctx.fill();
      ctx.fillStyle = t.active ? "#FFFFFF" : INK;
      ctx.font = `800 23px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, tx + tw / 2, y + 28);
      ctx.restore();
      hits.push({ id: "tab:" + t.id, x: tx + 3, y, w: tw - 6, h: 54 });
    });
    y += 72;
  }
  if (sheet.header) {
    ctx.fillStyle = MUTED;
    ctx.font = `600 23px ${font}`;
    y = drawWrapped(ctx, sheet.header, sx + 30, y + 22, sw - 60, 32, 3, "left") + 12;
  }
  const rows = sheet.rows || [];
  const footerH = rows.length > 6 ? 88 : 20;
  const listH = Math.max(200, sy + sh - footerH - y);
  const rh = 104;
  const gap = 12;
  const perPage = Math.max(1, Math.floor((listH + gap) / (rh + gap)));
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(0, st.sheetPage || 0), pages - 1);
  const pageRows = rows.slice(page * perPage, page * perPage + perPage);
  pageRows.forEach((row) => {
    ctx.save();
    ctx.fillStyle = row.disabled ? "#FAF4EA" : CARD;
    rr(ctx, sx + 30, y, sw - 60, rh, 20);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    const textW = row.actionLabel ? sw - 260 : sw - 100;
    ctx.fillStyle = INK;
    ctx.font = `800 27px ${font}`;
    drawWrapped(ctx, row.label, sx + 50, y + 40, textW, 34, 1, "left");
    if (row.sub) {
      ctx.fillStyle = MUTED;
      ctx.font = `500 22px ${font}`;
      drawWrapped(ctx, row.sub, sx + 50, y + 78, textW, 28, 1, "left");
    }
    if (row.actionLabel) {
      const bw = 152, bx = sx + sw - 30 - bw - 14, by = y + (rh - 58) / 2;
      ctx.fillStyle = row.disabled ? "#EDE3D3" : row.primary ? ORANGE : "#FFF1DE";
      rr(ctx, bx, by, bw, 58, 18);
      ctx.fill();
      if (!row.disabled && !row.primary) {
        ctx.strokeStyle = "#F0C48F";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = row.disabled ? MUTED : row.primary ? "#FFFFFF" : "#A74B12";
      ctx.font = `800 24px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(row.actionLabel, bx + bw / 2, by + 30);
      if (!row.disabled && row.id) hits.push({ id: "act:" + row.id, x: bx, y: by, w: bw, h: 58 });
    }
    ctx.restore();
    y += rh + gap;
  });
  if (pages > 1) {
    const py = sy + sh - 78;
    drawButton(ctx, hits, "page:prev", sx + 30, py, 168, 60, "\u4E0A\u4E00\u9875", false, font, 24);
    ctx.save();
    ctx.fillStyle = MUTED;
    ctx.font = `700 25px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${page + 1} / ${pages}`, W / 2, py + 30);
    ctx.restore();
    drawButton(ctx, hits, "page:next", sx + sw - 198, py, 168, 60, "\u4E0B\u4E00\u9875", false, font, 24);
  }
  ctx.restore();
}
function drawSummary(ctx, st, media, font, layout) {
  const hits = [];
  const safe = layout && layout.safe || { left: 28, top: 150, right: W - 28, bottom: H - 40 };
  const padX = Math.max(28, safe.left);
  const contentW = Math.min(W - 28, safe.right) - padX;
  const topY = Math.max(150, safe.top + 8);
  const bottomY = Math.min(H - 36, safe.bottom);
  ctx.save();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  const stageH = Math.round(contentW * 9 / 16);
  drawCoverImage(ctx, media && (media.stage_tavern || media.stage_open), padX, topY, contentW, stageH, 0.5, 22, "#E5D4BE");
  let y = topY + stageH + 86;
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 76px ${font}`;
  ctx.fillText(st.summary && st.summary.cups ? st.summary.cups + " \u676F" : "0 \u676F", W / 2, y);
  y += 66;
  ctx.font = `900 40px ${font}`;
  ctx.fillText(st.summary && st.summary.role || "", W / 2, y);
  y += 48;
  ctx.fillStyle = MUTED;
  ctx.font = `500 27px ${font}`;
  y = drawWrapped(ctx, st.summary && st.summary.sub || "", W / 2, y, contentW - 40, 38, 3, "center");
  ctx.fillStyle = "#503D2F";
  ctx.font = `500 26px ${font}`;
  drawWrapped(ctx, st.summary && st.summary.copy || "", padX + 16, y + 36, contentW - 32, 38, 6, "left");
  drawButton(ctx, hits, "replay", padX, bottomY - 104, contentW, 96, "\u5F00\u542F\u65B0\u7684\u4E00\u5E74", true, font, 32);
  ctx.restore();
  return hits;
}

}).call(this, __douyinInteractBridgeEnv.win, __douyinInteractBridgeEnv.loadDetail);

};
})(void 0, (typeof GameGlobal !== 'undefined' && GameGlobal || globalThis).dy).call(this);
