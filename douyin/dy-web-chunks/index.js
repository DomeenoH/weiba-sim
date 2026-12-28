(function (tt, dy) {
if (!dy) throw new Error('[dy] 请通过互动内容入口加载此模块');
return function () {
var __douyinInteractBridgeEnv = require("../dy-web-env.js").env;
(function (__douyinInteractBridgeWin, __douyinInteractBridgeLoadDetail) {
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// stdin.js
var import_chunk_WIYMOAJ7 = require("./chunk-WIYMOAJ7.js");
function createScene() {
  return {
    draw(ctx, st, media, font, layout) {
      return (0, import_chunk_WIYMOAJ7.drawCover)(ctx, st, media, font, layout);
    }
  };
}
var ready = __douyinInteractBridgeWin.dy.deferFeedReady();
__douyinInteractBridgeWin.window.__weibaFeedReady = ready;
var qs = (() => {
  try {
    return new __douyinInteractBridgeWin.URLSearchParams(__douyinInteractBridgeWin.window.location.search || "");
  } catch (_) {
    return null;
  }
})();
var forceCanvas = Boolean(qs && qs.get("forceCanvas") === "1");
var appEl = __douyinInteractBridgeWin.document.getElementById("app");
var useDom = Boolean(qs && qs.get("dom") === "1");
if (useDom && !forceCanvas) {
  (0, __douyinInteractBridgeWin.requestAnimationFrame)(() => ready());
} else {
  let resize = function() {
    view.dpr = Math.min(__douyinInteractBridgeWin.window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round((__douyinInteractBridgeWin.window.innerWidth || 390) * view.dpr));
    canvas.height = Math.max(1, Math.round((__douyinInteractBridgeWin.window.innerHeight || 844) * view.dpr));
    view.scale = Math.min(canvas.width / import_chunk_WIYMOAJ7.W, canvas.height / import_chunk_WIYMOAJ7.H);
    view.ox = (canvas.width - import_chunk_WIYMOAJ7.W * view.scale) / 2;
    view.oy = (canvas.height - import_chunk_WIYMOAJ7.H * view.scale) / 2;
  }, toDesignPt = function(lx, ly) {
    return {
      x: (lx * view.dpr - view.ox) / view.scale,
      y: (ly * view.dpr - view.oy) / view.scale
    };
  }, computeLayout = function(curScene) {
    const isFeed = curScene !== "detail";
    const safe = isFeed ? { left: 22, top: 226, right: import_chunk_WIYMOAJ7.W - 124, bottom: import_chunk_WIYMOAJ7.H - 224 } : { left: 28, top: 152, right: import_chunk_WIYMOAJ7.W - 28, bottom: import_chunk_WIYMOAJ7.H - 36 };
    if (safeSnap && safeSnap.safeArea) {
      const sa = safeSnap.safeArea;
      const p1 = toDesignPt(sa.left || 0, sa.top || 0);
      const p2 = toDesignPt(sa.right || __douyinInteractBridgeWin.window.innerWidth || 390, sa.bottom || __douyinInteractBridgeWin.window.innerHeight || 844);
      safe.left = Math.max(safe.left, Math.round(p1.x));
      safe.top = Math.max(isFeed ? 200 : 140, Math.round(p1.y));
      safe.right = Math.min(import_chunk_WIYMOAJ7.W - 22, Math.round(p2.x));
      safe.bottom = Math.min(import_chunk_WIYMOAJ7.H - 24, Math.round(p2.y));
    }
    if (isFeed && safeSnap && Array.isArray(safeSnap.avoidAreas)) {
      const midX = import_chunk_WIYMOAJ7.W * 0.5;
      safeSnap.avoidAreas.forEach((a) => {
        if (!a) return;
        const p1 = toDesignPt(a.left || 0, a.top || 0);
        const p2 = toDesignPt(a.right || 0, a.bottom || 0);
        if (p1.x > midX && p2.y - p1.y > 120) {
          safe.right = Math.min(safe.right, Math.round(p1.x) - 10);
        }
      });
    }
    const bleed = {
      left: Math.floor(-view.ox / view.scale) - 2,
      top: Math.floor(-view.oy / view.scale) - 2,
      right: Math.ceil((canvas.width - view.ox) / view.scale) + 2,
      bottom: Math.ceil((canvas.height - view.oy) / view.scale) + 2
    };
    return { safe, bleed, scene: curScene };
  }, loadImg = function(src) {
    if (!src) return null;
    const im = new __douyinInteractBridgeWin.Image();
    im.src = src;
    return im;
  }, ensureMedia = function() {
    const b = bridge();
    if (!mediaCache && b && b.assets) {
      const a = b.assets;
      const avatars = {};
      const packs = a.avatarPacks || {};
      Object.keys(packs).forEach((k) => {
        const pk = packs[k];
        if (!pk || !pk.layers) return;
        avatars[k] = {
          layers: ["back", "face", "eyes", "hair"].filter((ln) => pk.layers[ln]).map((ln) => loadImg(pk.layers[ln]))
        };
      });
      mediaCache = {
        stage_prep: loadImg(a.stage_prep),
        stage_open: loadImg(a.stage_open),
        stage_tavern: loadImg(a.stage_tavern),
        sticker_think: loadImg(a.sticker_think),
        avatars
      };
    }
    return mediaCache;
  }, draw = function() {
    const b = bridge();
    const st = b ? b.state() : { view: "cover", save: {} };
    st.sheetPage = sheetPage;
    const layout = computeLayout(scene);
    ctx.save();
    ctx.fillStyle = scene === "feed" ? "#FCF6EC" : "#FCF8F2";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    if (scene === "detail" && detailScene) {
      hits = detailScene.draw(ctx, st, ensureMedia(), font, layout);
    } else {
      hits = feedScene.draw(ctx, st, ensureMedia(), font, layout);
    }
    ctx.restore();
    (0, __douyinInteractBridgeWin.requestAnimationFrame)(draw);
  }, onTap = function(clientX, clientY) {
    const now = Date.now();
    if (now - lastTapAt < 220) return;
    lastTapAt = now;
    const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
    const px = r.width > 0 ? (clientX - r.left) / r.width * canvas.width : clientX;
    const py = r.height > 0 ? (clientY - r.top) / r.height * canvas.height : clientY;
    const x = (px - view.ox) / view.scale;
    const y = (py - view.oy) / view.scale;
    const hit = [...hits].reverse().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (!hit) return;
    const b = bridge();
    if (hit.id === "enter") {
      if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && __douyinInteractBridgeWin.dy.enterDetail) {
        Promise.resolve(__douyinInteractBridgeWin.dy.enterDetail()).catch(() => {
        });
      }
      scene = "detail";
      if (b && !startedInDetail) {
        startedInDetail = true;
        b.start();
      }
    } else if (!b) {
      return;
    } else if (hit.id === "hub") {
      sheetPage = 0;
      if (scene === "feed") {
        if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && __douyinInteractBridgeWin.dy.enterDetail) Promise.resolve(__douyinInteractBridgeWin.dy.enterDetail()).catch(() => {
        });
        scene = "detail";
      }
      b.hub();
    } else if (hit.id === "ledger") {
      sheetPage = 0;
      b.ledger();
    } else if (hit.id === "mute") {
      b.mute();
    } else if (hit.id === "poke") {
      if (typeof b.pokeCompanion === "function") b.pokeCompanion();
    } else if (hit.id.startsWith("skill:")) {
      if (typeof b.castSkill === "function") b.castSkill(hit.id.slice(6));
    } else if (hit.id.startsWith("tab:")) {
      sheetPage = 0;
      b.hub(hit.id.slice(4));
    } else if (hit.id.startsWith("act:")) {
      b.action(hit.id.slice(4));
    } else if (hit.id === "page:prev") {
      sheetPage = Math.max(0, sheetPage - 1);
    } else if (hit.id === "page:next") {
      sheetPage += 1;
    } else if (hit.id === "closeSheet") {
      sheetPage = 0;
      b.closeSheet();
    } else if (hit.id === "next") {
      b.next();
    } else if (hit.id === "replay") {
      startedInDetail = false;
      b.replay();
      scene = "feed";
    } else if (hit.id.startsWith("choose:")) {
      b.choose(Number(hit.id.slice(7)));
    }
  };
  __douyinInteractBridgeWin.window.__weibaUseExternalCanvas = true;
  if (appEl && appEl.style) appEl.style.display = "none";
  const feedScene = createScene();
  let detailScene = null;
  let scene = qs && qs.get("scene") === "detail" ? "detail" : "feed";
  let font = "sans-serif";
  let safeSnap = null;
  let mediaCache = null;
  let hits = [];
  let sheetPage = 0;
  let startedInDetail = false;
  let lastTapAt = 0;
  try {
    const fam = typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && __douyinInteractBridgeWin.dy.loadFont ? __douyinInteractBridgeWin.dy.loadFont("fonts/NotoSansSC-Subset.ttf") : null;
    if (fam) font = fam;
  } catch (_) {
  }
  const existingCanvas = __douyinInteractBridgeWin.document.getElementById("stage-canvas");
  const canvas = existingCanvas || __douyinInteractBridgeWin.document.createElement("canvas");
  try {
    if (canvas.parentNode !== __douyinInteractBridgeWin.document.body) __douyinInteractBridgeWin.document.body.appendChild(canvas);
  } catch (_) {
  }
  if (canvas.style) {
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;display:block;z-index:9999;";
  }
  const ctx = canvas.getContext("2d");
  const view = { dpr: 1, scale: 1, ox: 0, oy: 0 };
  resize();
  __douyinInteractBridgeWin.window.addEventListener("resize", resize);
  if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && typeof __douyinInteractBridgeWin.dy.watchSafeArea === "function") {
    try {
      __douyinInteractBridgeWin.dy.watchSafeArea((snap) => {
        safeSnap = snap || null;
        resize();
      });
    } catch (_) {
    }
  } else if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && typeof __douyinInteractBridgeWin.dy.getSafeArea === "function") {
    try {
      safeSnap = __douyinInteractBridgeWin.dy.getSafeArea() || null;
    } catch (_) {
    }
  }
  const bridge = () => __douyinInteractBridgeWin.window.__weibaBridge || null;
  (0, __douyinInteractBridgeWin.requestAnimationFrame)(() => {
    draw();
    ready();
  });
  __douyinInteractBridgeLoadDetail(function() {
    return Promise.resolve().then(() => __toESM(require("../detail/dy-web-chunks/detail-MOHUZO44.js")));
  }).then((m) => {
    detailScene = m.createScene();
    if (scene === "detail") {
      const b = bridge();
      if (b && !startedInDetail && b.state().view === "cover") {
        startedInDetail = true;
        b.start();
      }
    }
  }).catch(() => {
  });
  if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && typeof __douyinInteractBridgeWin.dy.onLifecycleChange === "function") {
    __douyinInteractBridgeWin.dy.onLifecycleChange((s) => {
      if (!s) return;
      if (s.scene === "detail") {
        scene = "detail";
        const b = bridge();
        if (b && !startedInDetail && b.state().view === "cover") {
          startedInDetail = true;
          b.start();
        }
      } else if (s.scene === "feed") {
        scene = "feed";
      }
    });
  }
  canvas.addEventListener("pointerdown", (e) => onTap(e.clientX, e.clientY));
  if (typeof __douyinInteractBridgeWin.dy !== "undefined" && __douyinInteractBridgeWin.dy && typeof __douyinInteractBridgeWin.dy.onTouchStart === "function") {
    try {
      __douyinInteractBridgeWin.dy.onTouchStart((e) => {
        const t = e && e.touches && e.touches[0];
        if (t) onTap(t.clientX, t.clientY);
      });
    } catch (_) {
    }
  }
}

}).call(this, __douyinInteractBridgeEnv.win, __douyinInteractBridgeEnv.loadDetail);

};
})(void 0, (typeof GameGlobal !== 'undefined' && GameGlobal || globalThis).dy).call(this);
