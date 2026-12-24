"""Pack only offline play files, leaving source chats and local saves out."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
files = [root / name for name in (
    "启动游戏.cmd", "心动阈值.html", "游玩说明.txt", "dist/THIRD-PARTY.txt"
)]
destination = root / "心动阈值-离线便携版.zip"
staging = destination.with_suffix(".tmp.zip")
for f in files:
    if not f.is_file() or not f.stat().st_size:
        raise RuntimeError(f"Build the game before packaging. Missing {f.name}")

with ZipFile(staging, "w", compression=ZIP_DEFLATED, compresslevel=7) as archive:
    for path in files:
        archive.write(path, path.name)

with ZipFile(staging) as archive:
    if archive.testzip() or archive.namelist() != [p.name for p in files]:
        raise RuntimeError("Package integrity check failed")
    for path in files:
        if archive.read(path.name) != path.read_bytes():
            raise RuntimeError(f"Byte mismatch for {path.name}")

staging.replace(destination)
print(destination.name, destination.stat().st_size, "bytes")
print("SHA256", sha256(destination.read_bytes()).hexdigest())
