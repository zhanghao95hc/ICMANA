'''Make a private offline handoff for the baseline, retest, and device checks.'''
import json
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED
import argparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PORTABLE = '心动阈值-离线便携版.zip'
STUDY = '心动阈值-封闭试玩主持资料.zip'
INDEX = '主持人先看.html'
FILE = '心动阈值-双版本内测与验机.zip'
HISTORY = '3.12.1'
ORIGINAL = '7c823e9305da6045a1bfadeaf96f471b392b605aac4726e08f534236dec4e41c'
SHEETS = '封闭试玩主持资料/'
DOCS = {'先读我·主持说明.txt', '交给试玩者.txt', '设备检查.txt', '主持记录.html', '文件校验.txt'}
DOCS.update('独立样本/%02d.json' % i for i in range(2, 7))

def digest(data):
    return sha256(data).hexdigest()

def insist(condition, message):
    if not condition:
        raise ValueError(message)

def bundle(source, output):
    version = json.loads((ROOT / 'package.json').read_text(encoding='utf8'))['version']
    data, versions = {}, {}
    for label, v in [('首周基线', HISTORY), ('复测与验机', version)]:
        base = source / v
        release = json.loads((base / 'manifest.json').read_text(encoding='utf8'))
        expected = release['files'][PORTABLE]
        raw = (base / PORTABLE).read_bytes()
        insist(release['version'] == v and expected == {'bytes':len(raw), 'sha256':digest(raw)}, '便携包与这个版本不符')
        if v == HISTORY:
            insist(expected['sha256'] == ORIGINAL, '请保留基线版第一次打包的 ZIP')
        with ZipFile(BytesIO(raw)) as package:
            names = {'心动阈值.html','启动游戏.cmd','游玩说明.txt','THIRD-PARTY.txt'}
            insist(len(package.infolist()) == 4 and set(package.namelist()) == names, '游戏包内容不符')
            for key in names:
                insist(digest(package.read(key)) == release['files'][key]['sha256'], key)
        filename = f'{label} {v}/{PORTABLE}'
        data[filename] = raw
        versions[v] = {'path':filename, **expected}
    field = source / version / '宣传与试玩'
    with ZipFile(field / STUDY) as archive:
        required = {SHEETS + name for name in DOCS}
        insist(len(archive.infolist()) == len(required) and set(archive.namelist()) == required, '主持资料内容不符')
        for key in sorted(required):
            data[key] = archive.read(key)
        rows = data[SHEETS + '文件校验.txt'].decode('utf-8-sig').splitlines()
        insist(versions[version]['sha256'] + '  ' + PORTABLE in rows, '主持资料与候选包不一致')
        for name in sorted(DOCS - {'文件校验.txt'}):
            insist(digest(data[SHEETS + name]) + '  ' + name in rows, name)
        for name in sorted(DOCS - {'文件校验.txt'}):
            if '/' not in name:
                file = HERE / 'study-kit' / name
                raw = file.read_text(encoding='utf-8-sig').replace('\r\n', '\n')
                insist((version in raw or name == '交给试玩者.txt') and raw == data[SHEETS + name].decode('utf-8-sig'), '请核对空白表格 ' + name)
    page = (HERE / 'fieldkit.html').read_text(encoding='utf-8-sig')
    page = page.replace('@@VERSION@@', version).replace('@@DIGEST@@', versions[version]['sha256'])
    data[INDEX] = page.replace('@@PACKAGES@@', json.dumps(versions, ensure_ascii=False)).encode('utf8')
    insist(b'@@' not in data[INDEX], '主持人入口未生成完整')
    out = output or field / FILE
    def verify(path):
        with ZipFile(path) as archive:
            insist(len(data) == len(archive.infolist()) and set(data) == set(archive.namelist()), '内测包文件不符')
            for key, content in data.items():
                insist(archive.read(key) == content, '已有文件与待生成结果不同 ' + key)
    if not out.exists():
        out.parent.mkdir(parents=True, exist_ok=True)
        with ZipFile(out, 'x') as archive:
            for key, content in data.items():
                info = ZipInfo(key, (2026, 1, 1, 0, 0, 0))
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, content, compress_type=ZIP_STORED if key.endswith('.zip') else ZIP_DEFLATED)
    verify(out)
    print(version, len(data), 'files', out.stat().st_size, 'bytes', digest(out.read_bytes()))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--releases', type=Path, default=ROOT/'releases')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    bundle(args.releases, args.out)
