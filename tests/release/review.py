# Build a private, offline review copy of the checked asset ledger.
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import csv
import io
import json
import re

# The local source tree supplies previews. Never put image or sound bytes into
# the review file or transfer a review to another ledger just by file name.
def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def local_file(root, name):
    require(re.fullmatch(r'[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*\.(?:woff|webp|mp3|png)', name),
            'Invalid media path')
    file = (root / name).resolve(strict=True)
    require(file.is_relative_to(root) and file.is_file(), 'Media outside project')
    return file


def model(root, folder):
    ver = json.loads((root/'package.json').read_text('utf8'))['version']
    release = folder.parent
    manifest = json.loads((release/'manifest.json').read_text('utf8'))
    ledger = release/'asset-register.json'
    proof = digest(ledger)
    require(proof == manifest['files'][ledger.name]['sha256'], 'Ledger changed')
    data = json.loads(ledger.read_text('utf8'))
    certs = json.loads((folder/'origin-review.json').read_text('utf8'))
    require(certs['release'] == data['release'] == manifest['version'] == ver
            and certs['ledgerSHA256'] == proof, 'Different release or table')
    originals = {f['source']: f for f in certs['images']}
    worksheet = folder/'素材复核底表.csv'
    table = list(csv.reader(io.StringIO(worksheet.read_text('utf-8-sig'))))
    headers, *rows = table
    count = len(data['assets'])
    require(len(headers) == 16 and len(rows) == count == manifest['content']['mediaTotal'] + 1
            and len({row[6] for row in rows}) == count, 'Incomplete worksheet')
    grouped = defaultdict(list)
    for row, asset in zip(rows, data['assets']):
        src, dest = asset['source'], asset['runtime']
        require(len(row) == 16 and row[:5] == [ver, asset['category'], asset['edition'], src, asset['input']['sha256']]
                and row[6:9] == [dest, asset['output']['sha256'], asset['transform']]
                and row[11] == asset['evidence'] and not any(row[13:]),
                'Choose the blank table that matches the asset ledger')
        require(all(not s.startswith(('=', '+', '-', '@', '\t', '\r', '\n')) for s in row),
                'Do not include spreadsheet formulas')
        require(digest(local_file(root/'public', dest)) == row[7], 'Runtime asset changed '+dest)
        if not grouped[src]:
            require(digest(local_file(root, src)) == row[4], 'Source changed '+src)
        if src.endswith('.png'):
            image = originals[src]
            require(image['sha256'] == row[4] and image['state'] == row[9]
                    and ', '.join(image['status']['informational']) == row[10], 'Check credentials '+src)
        grouped[src].append(row)
    groups = []
    for src, items in grouped.items():
        require(all(item[3:6] == items[0][3:6] and item[9:13] == items[0][9:13] for item in items),
                'Different evidence within a source '+src)
        items.sort(key=lambda item: item[1] == 'preview')
        main = items[0]
        groups.append({'file': src, 'items': items, 'priority': main[11] in ('source-markers','sound')})
    groups.sort(key=lambda g: (not g['priority'],g['items'][0][1],g['file']))
    return dict(version=ver, ledger=proof, sheet=digest(worksheet), headers=headers, groups=groups)


def build(root, folder, dest):
    obj = model(root, folder)
    base = Path(__file__).with_name('review.html').read_text('utf8')
    require(base.count('__TABLE__') == 1, 'Missing template marker')
    # Only local assets can be selected. Separate the preview path from all
    # imported records. The saved form is only input to the page, never code.
    require(dest.parent == folder and folder == root/'releases'/obj['version']/'验收依据',
            'Keep the review file next to the release worksheet')
    payload = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    html = base.replace('__TABLE__', payload).encode('utf8')
    if not dest.exists():
        with dest.open('xb') as out:
            out.write(html)
    require(dest.read_bytes() == html, 'Review page has changed. Keep existing work and rebuild in a clean directory.')
    print(obj['version'], len(obj['groups']), 'sources,', sum(g['priority'] for g in obj['groups']),
          'priorities,', len(html), 'bytes, SHA256', digest(dest))


if __name__ == '__main__':
    cli = ArgumentParser(description='Generate the local, blank review copy')
    cli.add_argument('folder', type=Path, help='Folder with the checked original worksheet and provenance results')
    args = cli.parse_args()
    folder = args.folder.resolve()
    build(Path.cwd().resolve(), folder, folder/'素材复核.html')
