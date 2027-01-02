"""Build the portable game, or verify a checkout without building it again."""
from argparse import ArgumentParser
from base64 import b64decode, b64encode
from hashlib import sha256
import json
from pathlib import Path
import re
import time
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

root = Path(__file__).resolve().parents[1]
files = [root / name for name in (
    "启动游戏.cmd", "心动阈值.html", "游玩说明.txt", "dist/THIRD-PARTY.txt"
)]
destination = root / "心动阈值-离线便携版.zip"


def check_archive(path, checkout=False, html_path=None):
    with ZipFile(path) as archive:
        if archive.namelist() != [p.name for p in files] or archive.testzip():
            raise RuntimeError("Package integrity check failed")
        for src in files:
            if checkout and src.name == "THIRD-PARTY.txt":
                # A fresh clone has no dist directory. The same license block
                # ships as a comment inside the self-contained HTML.
                legal = archive.read(src.name).replace(b"--", b"- -")
                if not legal or b"<!--\n" + legal + b"\n-->" not in (html_path or files[1]).read_bytes():
                    raise RuntimeError("Embedded third-party notices differ")
            elif src == files[1] and html_path is not None:
                if archive.read(src.name) != html_path.read_bytes():
                    raise RuntimeError("HTML differs from the candidate ZIP")
            elif archive.read(src.name) != src.read_bytes():
                raise RuntimeError(f"Byte mismatch for {src.name}")


def check_assets(html_path=None):
    html = (html_path or files[1]).read_bytes()
    version = json.loads((root / "package.json").read_text("utf8"))["version"].encode()
    if version not in html or version not in files[2].read_bytes():
        raise RuntimeError("Edition differs from package.json")
    if not files[2].read_bytes().startswith(b"\xef\xbb\xbf") or b"\r\n" not in files[0].read_bytes():
        raise RuntimeError("Check the guide encoding and Windows launcher line endings")
    if b64encode((root / "public/silicon.woff").read_bytes()) not in html:
        raise RuntimeError("Embedded font differs")
    expected = set()
    for manifest, folder in (("art-manifest", "art"), ("sprites", "actors"), ("costumes", "costumes")):
        entries = json.loads((root / f"design/{manifest}.json").read_text("utf8"))
        for entry in entries:
            original = root / (entry.get("original") or entry["source"])
            if sha256(original.read_bytes()).hexdigest() != entry["sha256"]:
                raise RuntimeError(f"Source differs from {manifest}: {original.name}")
            key = f"{folder}/{entry['id']}.webp"
            size = (root / "public" / key).stat().st_size
            if key in expected or size != (entry.get("webp") or entry["bytes"]):
                raise RuntimeError(f"Check asset ID or size: {key}")
            if folder == "costumes" and sha256((root / "public" / key).read_bytes()).hexdigest() != entry["outputSha256"]:
                raise RuntimeError(f"Story portrait differs: {key}")
            expected.add(key)
            if entry.get("proof"):
                proof = f"proofs/{entry['id']}.webp"
                if proof in expected or (root / "public" / proof).stat().st_size != entry["proof"]:
                    raise RuntimeError(f"Check wardrobe preview: {proof}")
                expected.add(proof)
    expected.update(("sound/tide.mp3", "sound/studio.mp3"))
    # JSON emitted by scripts/offline.mjs. Compare one entry at a time to
    # avoid constructing a second copy of the full decoded asset collection.
    assets = rb'"((?:art|proofs|actors|costumes|sound)/[\w.-]+)":\["(image/webp|audio/mpeg)","([A-Za-z0-9+/=]+)"\]'
    count = 0
    for match in re.finditer(assets, html):
        key = match[1].decode("ascii")
        if key not in expected:
            raise RuntimeError(f"Unknown or duplicate embedded asset: {key}")
        expected.remove(key)
        mime = b"image/webp" if key.endswith(".webp") else b"audio/mpeg"
        if match[2] != mime or b64decode(match[3], validate=True) != (root / "public" / key).read_bytes():
            raise RuntimeError(f"Embedded file differs: {key}")
        count += 1
    if expected:
        raise RuntimeError(f"Missing embedded assets: {sorted(expected)[:4]}")
    print("Verified", count, "media files, font, sources, notices and portable package")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Read-only audit, no dist or npm install needed")
    if parser.parse_args().check:
        check_archive(destination, checkout=True)
        check_assets()
    else:
        staging = destination.with_suffix(".tmp.zip")
        for f in files:
            if not f.is_file() or not f.stat().st_size:
                raise RuntimeError(f"Build the game before packaging. Missing {f.name}")
        with ZipFile(staging, "w", compression=ZIP_DEFLATED, compresslevel=7) as archive:
            for path in files:
                # Deterministic metadata makes a clean rebuild comparable
                # byte for byte, even if the local clock or timezone differs.
                entry = ZipInfo(path.name)
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=7)
        check_archive(staging)
        # Defender and Explorer can briefly hold a completed ZIP open.
        # Publish only the verified temporary file and keep the prior
        # archive intact if the handle does not become available.
        for attempt in range(9):
            try:
                staging.replace(destination)
                break
            except PermissionError:
                if attempt == 8:
                    raise
                time.sleep(0.25 * (attempt + 1))
    print(destination.name, destination.stat().st_size, "bytes")
    print("SHA256", sha256(destination.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
