# Assemble only blank evaluation aids and newly simulated stage positions.
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

here = Path(__file__).resolve().parent
root = here.parents[1]
version = json.loads((root/'package.json').read_text('utf-8'))['version']
base = root/'releases'/version
manifest = json.loads((base/'manifest.json').read_text(encoding='utf-8'))
if manifest['version'] != version:
    raise ValueError('Mismatched release')
game = '心动阈值-离线便携版.zip'
game_hash = sha256((base/game).read_bytes()).hexdigest()
if game_hash != manifest['files'][game]['sha256']:
    raise ValueError('Mismatched game package')
out = base/'宣传与试玩'
kit = out/'封闭试玩主持资料'
archive = out/'心动阈值-封闭试玩主持资料.zip'
entries = {}
for name in ['先读我·主持说明.txt', '交给试玩者.txt', '设备检查.txt', '主持记录.html']:
    src = here/'study-kit'/name
    data = src.read_text('utf-8-sig').replace('\r\n', '\n')
    if name.endswith('html') and version not in data:
        raise ValueError('Review host sheets and labels for this build')
    entries[name] = data.encode('utf-8' if name.endswith('html') else 'utf-8-sig')
with TemporaryDirectory() as stage:
    subprocess.run(['node', '--experimental-strip-types', str(here/'study.mjs'), stage], cwd=root, check=True)
    for i in range(2,7):
        name = '独立样本/%02d.json' % i
        entries[name] = (Path(stage)/name).read_bytes()
hashes = {f:sha256(data).hexdigest() for f,data in entries.items()}
notes = f'观察册适配 {version}，游戏包另备。\n{game_hash}  {game}\n\n主持资料\n'
entries['文件校验.txt'] = (notes+''.join(f'{h}  {f}\n' for f,h in hashes.items())).encode('utf-8-sig')
for name,data in entries.items():
    path = kit/name
    if path.exists() and path.read_bytes() != data:
        raise ValueError(f'Review local differences first: {name}')
for name,data in entries.items():
    path = kit/name
    path.parent.mkdir(exist_ok=True, parents=True)
    if not path.exists():
        with path.open('xb') as f:
            f.write(data)
if not archive.exists():
    with ZipFile(archive, 'x', compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name,data in entries.items():
            z.writestr(kit.name+'/'+name, data)
with ZipFile(archive) as z:
    if len(z.namelist()) != len(entries) or z.testzip() is not None:
        raise ValueError('Damaged or unexpected package contents')
    for name,data in entries.items():
        if z.read(kit.name+'/'+name) != data:
            raise ValueError('Unexpected file '+name)
print(archive.name, len(entries), 'entries, SHA256', sha256(archive.read_bytes()).hexdigest())
