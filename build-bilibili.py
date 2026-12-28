"""Package the current standalone game for Bilibili Toy. No upload or network access."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'index.html'
BUILD = ROOT / 'bilibili-build' / 'index.html'
ZIP = ROOT / 'weiba-sim-bilibili.zip'
AUDIT = ROOT / 'bilibili-build-audit.json'
ADAPTER = ROOT / 'bilibili-src'
SDK_URL = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'

SAFE_AREA = """    async function initSafeArea() {
      // CSS env() also works outside Toy. Only use explicit edge insets, never rectangle bounds.
      const toy = await weibaToyReady;
      if (typeof toy?.isSupport !== 'function') return;
      let updated = false;
      function apply(state) {
        const edges = state?.safeArea ?? state?.safeAreaInsets ?? state?.data?.safeAreaInsets;
        if (!edges) return;
        for (const side of ['top', 'right', 'bottom', 'left']) {
          const px = edges[side];
          const size = side === 'left' || side === 'right' ? innerWidth : innerHeight;
          if (Number.isFinite(px) && px >= 0 && px < size / 2) {
            document.documentElement.style.setProperty('--toy-' + side, px + 'px');
            updated = true;
          }
        }
      }
      async function use(name, invoke) {
        try {
          if (typeof toy[name] === 'function' && await toy.isSupport(name) === true) await invoke();
        } catch (_) { /* A missing or denied bridge leaves the CSS insets in place. */ }
      }
      use('onContainerChange', () => toy.onContainerChange(apply));
      use('getContainerState', async () => {
        const initial = await toy.getContainerState();
        if (!updated) apply(initial);
      });
    }

"""

def transform(html):
    def replace(old, new=''):
        nonlocal html
        if html.count(old) != 1:
            raise ValueError('Check platform adapter against the current game: ' + old[:52])
        html = html.replace(old, new, 1)

    def section(first, following, new='', limit=1800):
        # Only remove a bounded host-specific block. Fail if the template moved.
        start = html.index(first)
        end = html.index(following, start)
        if end - start > limit:
            raise ValueError('Unexpected block size: ' + first)
        replace(html[start:end], new)

    replace('<meta name="openplay-orientation" content="portrait">\n')
    section('// 抖音静态检查', 'const ASSETS = ')
    replace('  __weibaFeedReady();\n')
    section("    const appProbe = document.getElementById('app');", '    canvasPreview = typeof location')
    section('    const getDy = ', '    function vibrate(', '    const getDy = () => null;\n')
    # Keep the game's v2/v3 import, v4 local key, pause flush, and conflict UI.
    def part(name):
        return (ADAPTER / name).read_text(encoding='utf-8')

    replace('</head>', '<script>\n' + part('sdk.js') + '</script>\n</head>')
    replace('  const Platform = (() => {', part('cloud.js') + '\n  const Platform = (() => {')
    section('      let cloudReady = false,', '      function readLocal()', '      let mem = null;\n')
    replace('        mem = d;', '        mem = { ...d, toySynced: !d.localOnly };')
    replace('try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (_) {}',
            'try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(mem)); return true; } catch (_) { return false; }')
    section('      async function load() {\n        const hostDy', '    function initSafeArea() {',
            '      return toyStorage(readLocal, writeLocal);\n    })();\n\n', limit=3600)
    replace('  const localSave = Platform.storage.readLocal();',
            '  const localSave = Platform.storage.readLocal();\n'
            '  if (localSave && !localSave.toySynced) localSave.localOnly = true;')
    replace('(!localSave || localSave.localOnly) && Platform.storage.supported', 'Platform.storage.supported')
    # The game handles conflicting saves identically on both platforms.
    replace("showToast('暂时没连上云存档，进度先留在这台设备')", 'showToast(Platform.storage.status())')
    replace('      <button type="button" class="soft-btn" id="btn-hub">',
            '      <button type="button" class="soft-btn" id="btn-rank" aria-haspopup="dialog">排行榜</button>\n'
            '      <button type="button" class="soft-btn" id="btn-hub">')
    replace("    document.getElementById('app').classList.remove('cover-active');",
            "    document.getElementById('btn-rank').hidden = true;\n"
            "    document.getElementById('app').classList.remove('cover-active');")
    replace("    document.getElementById('app').classList.add('cover-active');",
            "    document.getElementById('btn-rank').hidden = false;\n"
            "    document.getElementById('app').classList.add('cover-active');")
    replace('    AudioMgr.finish();',
            "    document.getElementById('btn-rank').hidden = false;\n"
            "    Platform.storage.flush();\n    toyRank.submit(R.cups);\n    AudioMgr.finish();")
    replace('  function confirmRestart() {', part('rank.js') + '\n  function confirmRestart() {')
    replace("    mask.classList.remove('open');",
            "    if (sheetKind === 'rank') sheet.setAttribute('aria-label', '经营操作');\n"
            "    mask.classList.remove('open');")
    replace("e.target === mask && (sheetKind === 'hub' || sheetKind === 'ledger')",
            "e.target === mask && ['hub', 'ledger', 'rank'].includes(sheetKind)")
    replace('    if (!sheetKind) return null;\n    const tabs = [',
            "    if (!sheetKind) return null;\n"
            "    if (sheetKind === 'rank') return { kind: 'rank', title: '出杯排行榜' };\n"
            "    const tabs = [")
    replace('</style>', part('rank.css') + '</style>')
    section('    function deferReady() {', '    return { vibrate, copy, storage,')
    replace('initSafeArea, lifecycle, deferReady };', 'initSafeArea, lifecycle };')
    replace('在抖音小站打开「尾巴咖啡车」', '在B站打开「尾巴咖啡车」')
    section('    function initSafeArea() {', '    function lifecycle(', SAFE_AREA)
    for side in ('top', 'bottom'):
        css = f'env(safe-area-inset-{side}, 0px)'
        replace(css, f'max({css}, var(--toy-{side}, 0px))')
    replace('</style>', """  body, .sheet-mask {
    padding-left: max(env(safe-area-inset-left, 0px), var(--toy-left, 0px));
    padding-right: max(env(safe-area-inset-right, 0px), var(--toy-right, 0px));
  }
  .sheet-mask.open .sheet { max-height: min(780px, 100dvh - var(--sat)); }
  .sheet-mask.open .sheet.compact { max-height: min(92dvh, 100dvh - var(--sat)); }
</style>""")
    return html.encode('utf-8')


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    tmp = Path(f.name)
    tmp.chmod(0o644)
    tmp.replace(path)


def main():
    if sys.argv[1:] not in ([], ['--check']):
        sys.exit('Usage: python3 build-bilibili.py [--check]')
    source = SOURCE.read_bytes()
    entry = transform(source.decode('utf-8'))
    if len(sys.argv) == 1:
        buf = BytesIO()
        with ZipFile(buf, 'w') as z:
            info = ZipInfo('index.html', (2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            z.writestr(info, entry, compress_type=ZIP_DEFLATED, compresslevel=9)
        package = buf.getvalue()
    else:
        package = ZIP.read_bytes()
    with ZipFile(BytesIO(package)) as z:
        names = z.namelist()
        if names != ['index.html'] or z.testzip() is not None:
            sys.exit('ZIP must contain one intact root index.html')
        unpacked = z.read('index.html')
    html = unpacked.decode('utf-8')
    without_sdk = html.replace(SDK_URL, '')
    checks = {
        'official_toy_sdk_once': html.count(SDK_URL) == 1,
        'toy_storage_and_ranking': all(("'" + name + "'") in html for name in
            ('getCloudStorage', 'setCloudStorage', 'submitScore', 'getRankInfo', 'getRankList', 'getMyRank')),
        'no_douyin_archive': not re.search(r'\b(?:loadArchive|saveArchive)\b', html),
        'zip_is_valid': True,
        'single_root_index_html_only': names == ['index.html'],
        'entry_matches_transformed_source': unpacked == entry,
        'no_other_external_hosts': not re.search(r'(?:https?|wss?|stuns?|turns?):/{0,2}[\w.-]+(?:\.[a-z]{2,}|\:\d+)', without_sdk, re.I),
        'no_external_or_absolute_assets': not re.search(r"""(?:\b(?:src|href|action)\s*=\s*["']|url\(\s*["']?)\s*/""", html, re.I),
        'no_external_navigation': not re.search(r'<(?:a|form|iframe|base)\b|window\.open\s*\(|location\.(?:assign|replace|href)\b', html, re.I),
        'no_network_calls': not re.search(r'\b(?:fetch|XMLHttpRequest|WebSocket|RTCPeerConnection|EventSource|sendBeacon)\s*\(', html),
        'no_douyin_bootstrap_or_invitation': not re.search(r'window\.dy\b|dy\.deferFeedReady|在抖音小站|openplay-orientation', html),
        'source_unchanged_during_build': source == SOURCE.read_bytes()
    }
    if not all(checks.values()):
        sys.exit(str(checks))
    if len(sys.argv) == 1:
        write(BUILD, entry)
        write(ZIP, package)
    checks['build_contains_only_entry'] = list(BUILD.parent.iterdir()) == [BUILD]
    checks['unpacked_matches_build'] = unpacked == BUILD.read_bytes()
    checks['zip_on_disk_verified'] = package == ZIP.read_bytes()
    if not all(checks.values()):
        sys.exit(str(checks))
    report = {'checks': checks, 'members': names, 'game_source_sha256': sha256(source).hexdigest(),
              'entry_bytes': len(unpacked), 'entry_sha256': sha256(unpacked).hexdigest(),
              'zip_bytes': len(package), 'zip_sha256': sha256(package).hexdigest()}
    data = json.dumps(report, indent=2) + '\n'
    if len(sys.argv) == 1:
        write(AUDIT, data.encode('utf-8'))
    elif AUDIT.read_text() != data:
        sys.exit('Package audit is stale')
    print(data, end='')

if __name__ == '__main__':
    main()
