"""Build locally. Never upload, publish, or read a platform login."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"
SHELL = ROOT / "douyin"
CLI = "douyin-interact-bridge-cli"


def write_zip(path, files):
    with ZipFile(path, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, content in files.items():
            archive.writestr(name, content)
    with ZipFile(path) as archive:
        if archive.testzip() or archive.namelist() != list(files):
            raise ValueError("Invalid ZIP: " + path.name)
        for name, data in files.items():
            if archive.read(name) != data:
                raise ValueError("ZIP entry mismatch: " + name)


def douyin(work):
    # Feed and detail depend on additional shell files absent from a bare H5 export.
    bare = work / "bare.zip"
    subprocess.run([CLI, "pack", str(work / "source"), "--out", str(bare)], check=True)
    with ZipFile(bare) as archive:
        if archive.testzip():
            raise ValueError("Bad CLI archive")
        meta = json.loads(archive.read("dy-build-meta.json"))
        if (meta["cli_version"], meta["sdk_version"]) != ("1.3.1", "3.0.0"):
            raise ValueError("Review shell compatibility before changing the CLI or SDK.")
        project = json.loads(archive.read("project.config.json"))
        project["xBusinessConfig"] = {"customDetailEntryButton": {"enabled": True}}
        files = {name: archive.read(name) for name in
                 ("game.js", "dy-web-game.js", "dy-web-env.js", "dy-build-meta.json")}
    files["project.config.json"] = (json.dumps(project, ensure_ascii=False, indent=2) + "\n").encode()
    files["game.json"] = (SHELL / "game.json").read_bytes()
    for directory, members in (
        ("detail", ["game.js"]),
        ("dy-web-chunks", ["index.js", "chunk-WIYMOAJ7.js"]),
        ("fonts", ["OFL-NotoSansSC.txt", "NotoSansSC-Subset.ttf"]),
    ):
        files[directory + "/"] = b""
        for member in members:
            key = directory + "/" + member
            files[key] = (SHELL / key).read_bytes()
    path = work / "weiba-sim-douyin.zip"
    write_zip(path, files)
    subprocess.run([CLI, "check", str(path)], check=True)
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?", default="all", choices=["all", "web", "douyin", "toy"])
    target = parser.parse_args().target
    html = SOURCE.read_bytes()
    scripts = re.findall(rb"<script(?:\s[^>]*)?>(.*?)</script>", html, re.S)
    if len(scripts) != 3:
        raise ValueError("Expected the three inline game scripts")
    for script in scripts:
        subprocess.run(["node", "--check"], input=script, check=True)

    with TemporaryDirectory(dir=ROOT) as tmp:
        work = Path(tmp)
        (work / "source").mkdir()
        (work / "source/index.html").write_bytes(html)
        outputs = []
        if target in ("all", "web"):
            path = work / "weiba-sim-doubridge.zip"
            write_zip(path, {"index.html": html})
            outputs.append(path)
        if target in ("all", "douyin"):
            outputs.append(douyin(work))
        if target in ("all", "toy"):
            for flags in ([], ["--check"]):
                subprocess.run([sys.executable, str(ROOT / "build-bilibili.py"), *flags], check=True)
        if html != SOURCE.read_bytes():
            raise RuntimeError("Game changed while building. Rebuild from a stable source.")
        for path in outputs:
            path.replace(ROOT / path.name)
            print("Verified", path.name)


if __name__ == "__main__":
    main()
