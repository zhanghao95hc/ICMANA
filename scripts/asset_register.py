"""Source-to-runtime inventory. Only file identities and project documentation,
never raw image metadata, private links, local paths or player information.
"""
from collections import Counter
from hashlib import sha256
import json


def fingerprint(file):
    return {'sha256': sha256(file.read_bytes()).hexdigest(), 'bytes': file.stat().st_size}


def asset_ledger(root):
    rows = []
    counts = Counter()

    def add(group, runtime, origin, transform, evidence, edition='both', original_hash=None):
        media = root / 'public' / runtime
        source = root / origin
        if not source.is_file() or not media.is_file():
            raise FileNotFoundError(runtime)
        facts = fingerprint(source)
        if original_hash and facts['sha256'] != original_hash:
            raise ValueError('Source mismatch ' + origin)
        item = {'category': group, 'edition': edition, 'source': origin,
                'input': facts, 'transform': transform, 'evidence': evidence,
                'runtime': runtime, 'output': fingerprint(media)}
        if source.suffix == '.png':
            data = source.read_bytes()
            item['markerStrings'] = [m for m in ('OpenAI', 'ChatGPT', 'c2pa') if m.encode() in data]
        rows.append(item)
        counts[group] += 1

    categories = {
        'family': ('portrait', 'family', 'web-project'),
        'cast': ('portrait', 'original', 'web-project'),
        'seasons': ('season', 'original', 'web-project'),
        'title.png': ('logotype', 'both', 'web-project'),
        'world': ('background', 'both', 'source-markers')
    }
    for entry in json.loads((root / 'design/art-manifest.json').read_text('utf8')):
        src, key = entry['original'], entry['id']
        group, mode, ref = categories[src.split('/')[1]]
        if group == 'background':
            if key in ('office', 'night', 'city', 'chip'):
                ref = 'imagegen'
            elif key in ('bell', 'campus', 'prototype', 'beacon', 'homeward', 'marsh', 'shoals',
                         'squall', 'crossing', 'exhibit', 'firstlight', 'lanterns',
                         'relay', 'noodles', 'rooftop', 'firstboat'):
                ref = 'web-project'
        for folder in (['art', 'proofs'] if entry.get('proof') else ['art']):
            add(group if folder == 'art' else 'preview', folder + '/' + key + '.webp',
                src, 'scripts/art.mjs', ref, mode, entry['sha256'])

    for entry in json.loads((root / 'design/sprites.json').read_text('utf8')):
        add('actor', 'actors/' + entry['id'] + '.webp', entry['source'], 'scripts/sprites.mjs',
            'web-project', original_hash=entry['sha256'])
    for entry in json.loads((root / 'design/costumes.json').read_text('utf8')):
        add('costume', 'costumes/' + entry['id'] + '.webp', entry['source'], 'scripts/costumes.mjs',
            'web-project', entry['edition'], entry['sha256'])
    for song in ('studio', 'tide'):
        path = 'sound/' + song + '.mp3'
        add('music', path, 'public/' + path, 'retained-loop', 'sound')
    add('font', 'silicon.woff', 'public/silicon.woff', 'scripts/font.py', 'ofl')
    # The site and ZIP share these exact bytes. Newly added files must
    # enter the ledger explicitly, even if unused by the current scenes.
    actual = {p.relative_to(root / 'public').as_posix() for p in (root / 'public').rglob('*') if p.is_file()}
    paths = {row['runtime'] for row in rows}
    if len(paths) != len(rows) or paths | {'OFL.txt'} != actual:
        raise ValueError('Unaccounted asset or duplicate key ' + repr(sorted(actual ^ (paths | {'OFL.txt'}))))
    looks = [row for row in rows if row['category'] == 'costume']
    base = {r['runtime'] for r in looks if r['edition'] == 'original'}
    family = {r['runtime'].replace('costumes/family-', 'costumes/') for r in looks if r['edition'] == 'family'}
    if len(looks) != 40 or len(base) != 20 or family != base:
        raise ValueError('Unpaired story costume')
    portraits = {row['runtime'] for row in rows if row['category'] == 'portrait'}
    family = {p.replace('art/family-', 'art/') for p in portraits if p.startswith('art/family-')}
    if family != {p for p in portraits if not p.startswith('art/family-')}:
        raise ValueError('Unpaired portrait')
    lock = json.loads((root / 'package-lock.json').read_text('utf8'))['packages']
    code = {name: {key: lock['node_modules/' + name][key] for key in ('version', 'license')}
            for name in ('react', 'react-dom', 'scheduler', 'lucide-react')}
    return {
        'format': 1,
        'release': lock['']['version'],
        'scope': 'Internal review. Provenance and file identity only. No clearance or platform approval implied.',
        'editions': 'Switchable in the same binary. Original-only files are present even when hidden.',
        'evidence': {
            'web-project': '设计与素材.md · 网页版 ChatGPT 单人游戏项目',
            'imagegen': '设计与素材.md · 无人场景提示.json · 内置 ImageGen',
            'source-markers': '设计与素材.md · 原图可追溯。只列 PNG 中匹配的来源字样，逐图生成记录待核。',
            'sound': '设计与素材.md · Sound 生成，保留片段剪接循环。使用范围待核。',
            'ofl': 'Noto Serif SC · public/OFL.txt · scripts/font.py · 游戏内嵌字体子集'
        },
        'runtimeAI': False,
        'summary': dict(sorted(counts.items())),
        'coded': {
            'sound': {'implementation': 'src/foley.ts', 'hash': fingerprint(root / 'src/foley.ts'),
                      'sources': ['plan', 'undo', 'paid', 'post', 'tape', 'bye', 'room']},
            'art': 'Canvas, SVG, CSS · src/officeSignals.ts, src/ParkView.tsx, src/TrialArt.tsx, src/cityscape.ts',
            'coach': 'Local rules · src/coach.ts, src/lessons.ts'
        },
        'notice': 'THIRD-PARTY.txt',
        'fontNotice': fingerprint(root / 'public/OFL.txt'),
        'dependencies': code,
        'assets': rows
    }


def ledger_bytes(root):
    return (json.dumps(asset_ledger(root), indent=2, ensure_ascii=False) + '\n').encode('utf8')
