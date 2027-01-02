"""Keep complete, versioned local deliverables outside the source history."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil
import tempfile
import zipfile

from asset_register import ledger_bytes
from pack import check_archive, check_assets, destination, files, root


def digest(path):
    with path.open('rb') as stream:
        h = hashlib.sha256()
        for data in iter(lambda: stream.read(2**20), b''):
            h.update(data)
        return h.hexdigest()


def version():
    v = json.loads((root/'package.json').read_text('utf8'))['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z]+\.[0-9]+)?', v):
        raise ValueError('Invalid release version')
    return v


def source_id():
    # Content identifier also works in a clean source archive without .git.
    inputs = [root/p for p in ('package.json','package-lock.json','index.html',
              'vite.config.ts','tsconfig.json','design/art-manifest.json','design/sprites.json','design/costumes.json',
              '启动游戏.cmd','游玩说明.txt')]
    for name in ('src','public','scripts'):
        inputs.extend(p for p in (root/name).rglob('*') if p.is_file() and
                      '__pycache__' not in p.parts and p.suffix not in ['.log','.pyc'])
    rows = [p.relative_to(root).as_posix()+' '+digest(p) for p in sorted(inputs)]
    return hashlib.sha256(('\n'.join(rows)+'\n').encode()).hexdigest()


def inventory(paths):
    return {p.name:{'bytes':p.stat().st_size,'sha256':digest(p)} for p in paths}

def summary():
    counts={k:len(list((root/'public'/k).glob(ext))) for k,ext in
            [('art','*.webp'),('actors','*.webp'),('proofs','*.webp'),('costumes','*.webp'),('sound','*.mp3')]}
    edition=(root/'src/release.ts').read_text('utf8')
    title=re.search(r"editionName='([^']+)'",edition)[1]
    guide=(root/'游玩说明.txt').read_text('utf-8-sig').splitlines()
    if guide[1].split()!=[version(),'·',title]:
        raise ValueError('Version or name mismatch in the guide')
    lessons=(root/'src/lessons.ts').read_text('utf8')
    return {'title':title,'saveVersion':1,'tutorials':len(re.findall(r'^\s*\w+:lesson\(',lessons,re.M)),
            'media':counts,'mediaTotal':sum(counts.values())}


def verify(folder):
    entry=folder/'manifest.json'
    store=json.loads(entry.read_text('utf8'))
    if store.get('version')!=version() or store.get('inputs')!=source_id():
        raise RuntimeError('Candidate inputs differ from this checkout')
    if store.get('content')!=summary():
        raise RuntimeError('Release inventory differs')
    archive=folder/destination.name
    check_archive(archive,checkout=True,html_path=folder/files[1].name)
    check_assets(folder/files[1].name)
    with zipfile.ZipFile(archive) as contents:
        for f in files:
            if digest(folder/f.name)!=hashlib.sha256(contents.read(f.name)).hexdigest():
                raise RuntimeError('Extracted bytes differ for '+f.name)
    register=folder/'asset-register.json'
    if register.read_bytes()!=ledger_bytes(root):
        raise RuntimeError('The media ledger differs from the current inputs')
    if inventory([archive,register]+[folder/p.name for p in files])!=store['files']:
        raise RuntimeError('Manifest mismatch')
    print('Verified',version(),'source',store['inputs'],'ZIP',store['files'][archive.name]['sha256'])


def publish():
    parent=root/'releases'
    parent.mkdir(exist_ok=True)
    folder=parent/version()
    if folder.exists():
        # A released version must never silently change under an old link.
        verify(folder)
        return
    with tempfile.TemporaryDirectory(prefix='candidate-',dir=parent) as d:
        staged=Path(d)/version()
        staged.mkdir()
        paths=[Path(shutil.copyfile(p,staged/p.name)) for p in [destination,*files]]
        register=staged/'asset-register.json'
        register.write_bytes(ledger_bytes(root))
        paths.append(register)
        data={'version':version(),'content':summary(),'inputs':source_id(),'files':inventory(paths)}
        (staged/'manifest.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
        verify(staged)
        staged.rename(folder)
    print(folder)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify',type=Path,help='check a downloaded or copied candidate folder')
    args=parser.parse_args()
    if args.verify:
        verify(args.verify)
    else:
        publish()
