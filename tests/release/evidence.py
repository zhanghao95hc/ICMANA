# Verify complete release-test directories without distributing logs, game state, or private paths.
# This is a summary of measured runs. It cannot approve a public release or replace human play.
from argparse import ArgumentParser
from collections import Counter
from datetime import datetime
from hashlib import sha256
import json
from math import ceil, isfinite
from pathlib import Path
import re
from statistics import median

ROOT = Path(__file__).resolve().parents[2]
CHANNELS = ('chrome', 'msedge')
MODES = ('web', 'file')
TASKS = set('''wayfinding founders concurrent order background readback port compact cash routes trial trialOuter
desk friday letter story migration quota from310 from39 stress save basic ui wardrobe
foundry office company outer lights night lean'''.split())
ACTIONS = 'company market city city desks furniture undo manual wardrobe next next next'.split()
SCENARIOS = ('immediate', 'settled', 'reduced')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(file):
    return json.loads(file.read_text(encoding='utf-8'))


def digest(file):
    h = sha256()
    with file.open('rb') as stream:
        for block in iter(lambda: stream.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def production(dist=ROOT / 'dist'):
    base = dist / 'index.html'
    text = base.read_text(encoding='utf-8')
    files = {'document': digest(base)}
    for key, pattern in (
        ('script', r'<script\b[^>]*\bsrc="([^"]+)"[^>]*></script>'),
        ('styles', r'<link rel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>'),
    ):
        paths = re.findall(pattern, text)
        require(len(paths) == 1, f'Expected one production {key}')
        item = (dist / paths[0]).resolve()
        require(dist.resolve() in item.parents, f'Unexpected {key} location')
        files[key] = digest(item)
    return files


def matrices(root, version, hashes):
    rows = {}
    for file in root.glob('*/summary.json'):
        doc = read(file)
        tag = doc['channel'], doc['family']
        require(tag[0] in CHANNELS and tag[1] in MODES and tag not in rows, f'Unexpected or duplicate target {tag}')
        require(doc['completed'] is True and doc['version'] == version, f'Incomplete or wrong version {tag}')
        require(doc['files'] == hashes[tag[1]], f'Wrong build {tag}')
        names = [step['name'] for step in doc['checks']]
        require(len(names) == doc['expected'] == len(TASKS) and set(names) == TASKS, f'Wrong matrix {tag}')
        steps = {}
        for step in doc['checks']:
            name = step['name']
            log = file.parent / name / 'test.log'
            require(step['ok'] is True and log.stat().st_size > 0, f'Failed or empty {tag} {name}')
            steps[name] = digest(log)
        rows[tag] = steps
    require(len(rows) == 4, 'A complete candidate needs all four browser / build combinations')
    return {'-'.join(tag): rows[tag] for tag in sorted(rows)}


def controls(root, version, measures):
    """Check both type sizes, no missing screens or duplicate records."""
    office = {(1366, 768), (1280, 720), (1024, 576), (844, 390),
              (568, 320), (390, 844), (320, 568)}
    chart = office | {(1920, 1080), (1600, 900), (1536, 864), (1440, 810),
                      (1280, 800), (1152, 648), (1024, 768), (1024, 600),
                      (960, 540), (768, 1024), (360, 640)}
    layouts = {'islands': chart, 'quotes': office, 'ledger': office, 'invite': office}
    items = {}
    for file in root.glob('*/summary.json'):
        batch = read(file)
        channel, mode = batch['channel'], batch['family']
        tag = channel + '-' + mode
        source = file.parent / 'wayfinding' / 'wayfinding.json'
        doc = read(source)
        require(tag not in items and doc['offline'] is (mode == 'file') and
                (doc['version'], doc['channel'], doc['browser']) ==
                (version, channel, measures[channel][mode]['browser']), f'UI target mismatch {tag}')
        samples = doc['samples']
        require(set(samples) == set(layouts), f'UI sections missing {tag}')
        for case, sizes in layouts.items():
            expected = {(w, h, large) for w, h in sizes for large in (True, False)}
            seen = {(r['width'], r['height'], r['large']) for r in samples[case] if type(r['large']) is bool}
            require(len(samples[case]) == len(expected) and seen == expected, f'UI view missing {tag} {case}')
        desktop = [r for r in samples['islands'] if r['width'] > 900]
        drift = [r['drift'] for r in samples['ledger']]
        require(numbers(drift) and max(drift) <= 2 and
                all(r['choices'] == 6 for r in samples['invite']) and
                all(r['blocked'] == '还缺 4 批库存' for r in samples['quotes']) and
                all(min(r['remaining'], r['controls']) >= 4 for r in desktop),
                f'Unverified screen or movement {tag}')
        items[tag] = {'screens': {k: len(rows) for k, rows in samples.items()},
                      'minDesktopStationGapPx': min(r['remaining'] for r in desktop),
                      'minDesktopControlsGapPx': min(r['controls'] for r in desktop),
                      'maxLedgerShiftPx': max(drift), 'sourceSha256': digest(source)}
    require(len(items) == 4, 'Missing UI batch')
    return dict(sorted(items.items()))


def founders(root, version, measures):
    # An uninterrupted journey from an empty trial, including real
    # confirmation dialogs. Where the receipt was initially visible matters.
    campaigns = {}
    for batch in root.glob('*/summary.json'):
        info = read(batch)
        ch, mode = info['channel'], info['family']
        tag = ch + '-' + mode
        source = batch.parent / 'founders' / 'company.json'
        report = read(source)
        require(tag not in campaigns and report['offline'] is (mode == 'file') and
                (report['version'], report['channel'], report['browser']) ==
                (version, ch, measures[ch][mode]['browser']), f'Wrong journey {tag}')
        require(report['transfer'] is True and report['restored'] is True and
                report['reportCount'] == 32 and report['end'] == 41, f'Campaign stopped early {tag}')
        order, chip = report['order'], report['chip']
        require(order['promised'] == order['sent'] > order['ready'] >= 0 and order['fine'] == 0,
                f'Unresolved contract {tag}')
        require(9 <= report['sample'] <= 11 and chip['week'] == report['sample'] - 1 and chip['lot'] > 0,
                f'Missing engineering sample {tag}')
        for key in ('letter36', 'letter40'):
            r = report[key]
            require(r['scroll'] == 0 and 0 <= r['start'] <= r['top'] < r['bottom'] <= r['end'] <= 768,
                    f'Off-screen receipt {key} {tag}')
        campaigns[tag] = {'sample': report['sample'], 'shipments': order['sent'],
                          'week': report['end'], 'sourceSha256': digest(source)}
    require(len(campaigns) == 4, 'Missing company history')
    return dict(sorted(campaigns.items()))


def numbers(values):
    return bool(values) and all(type(x) in (int, float) and isfinite(x) and x >= 0 for x in values)


def stats(values):
    require(numbers(values), 'Missing or invalid numeric measurement')
    seq = sorted(values)
    return {'n': len(seq), 'median': seq[ceil(len(seq) / 2) - 1],
            'p95': seq[ceil(len(seq) * .95) - 1], 'max': seq[-1]}


def timing(folder, resume, version, channel, mode):
    data = read(folder / f'{channel}-{mode}.json')
    cold = read(resume / f'resume-{version}-{channel}-{mode}.json')
    for doc in (data, cold):
        require((doc['version'], doc['channel'], doc['mode']) == (version, channel, mode), 'Timing target mismatch')
    require(data['browser'] == cold['browser'] and re.fullmatch(r'\d+(\.\d+){3}', data['browser']), 'Browser mismatch')
    starts, rounds, cycles = data['starts'], data['rounds'], data['cycles']
    require(len(starts) >= 7 and starts[0] == data['first'] and rounds >= 20, 'Insufficient startup or interaction runs')
    require([v['action'] for v in cycles] == ACTIONS * rounds, 'Missing or reordered interactions')
    observed = {'startup': stats(starts), 'warm': stats(starts[1:]),
                'interaction': stats([row['ms'] for row in cycles]),
                'verify': stats([row['disk'] for row in cycles if row['action'] == 'manual'])}
    require(all(v == data[k] for k, v in observed.items()), 'Timing summary diverges from samples')
    runs = cold['runs']
    seen = Counter((run['scenario'], run['round']) for run in runs)
    count = len(runs) // len(SCENARIOS)
    require(count >= 3 and seen == Counter((s, r) for s in SCENARIOS for r in range(count)), 'Incomplete resume matrix')
    summary = {}
    for s in SCENARIOS:
        values = [row for row in runs if row['scenario'] == s]
        require(all(row['second']['total'] > row['first']['total'] > 0 for row in values), 'Bad resume order')
        summary[s] = {k: stats([row['first'][k] for row in values]) for k in ('delivered', 'mounted', 'elapsed', 'total')}
        summary[s]['repeat'] = stats([row['second']['elapsed'] for row in values])
    return dict(observed, browser=data['browser'], bytes=data['bytes'], first=starts[0],
                warmMedianMs=median(starts[1:]), resume=summary)


def endurance(folder, channel, expected_hash, browser, profile_bytes):
    setup, doc = read(folder / 'setup.json'), read(folder / 'summary.json')
    rows = [json.loads(line) for line in (folder / 'soak.jsonl').read_text(encoding='utf-8').splitlines()]
    require(all(doc[k] == v for k, v in setup.items()), 'Soak configuration changed')
    require((doc['channel'], doc['version'], doc['hash'], doc['profileBytes']) ==
            (channel, browser, expected_hash, profile_bytes), f'Wrong soak build or browser {channel}')
    require(doc['rate'] == (1 if channel == 'chrome' else 4) and
            doc['settings'] == ([] if channel == 'chrome' else ['--disable-gpu']), 'Wrong CPU / GPU profile')
    elapsed = lambda key: datetime.fromisoformat(doc[key].replace('Z', '+00:00'))
    require((elapsed('completed') - elapsed('started')).total_seconds() >= 7200 and
            doc['minutes'] >= 120 and rows[-1]['ms'] >= 7200000, 'Short soak')
    require(doc['network'] == 0 and doc['restored'] is True, 'Offline restoration not verified')
    require(doc['cycles'] == len(rows) >= 90 and doc['first'] == rows[0] and doc['last'] == rows[-1], 'Missing soak samples')
    prev = 0
    for i, row in enumerate(rows, 1):
        require(row['n'] == i and prev < row['ms'] <= prev + 2 * doc['periodMs'], 'Gap in soak samples')
        prev = row['ms']
    keep = doc['retained']
    require(keep['documents'] == keep['frames'] == 1 and
            all(row['liveNodes'] == keep['liveNodes'] for row in rows), 'Unexpected retained document or live DOM')
    usage = {}
    for name in ('browserPrivateMiB', 'jsMiB', 'buffersMiB', 'cycleMs'):
        values = [row[name] for row in rows]
        require(numbers(values) and min(values) > 0, f'Missing soak values {name}')
        usage[name] = {'first': values[0], 'last': values[-1], 'peak': max(values),
                       'halfHourMedians': [round(median(row[name] for row in rows if
                                             min(row['ms'] // 1800000, 3) == q), 2) for q in range(4)]}
        if name in keep:
            usage[name]['afterGC'] = keep[name]
    return {'cycles': len(rows), 'ms': prev, 'rate': doc['rate'], 'settings': doc['settings'],
            'restored': True, 'network': 0, 'usage': usage, 'liveNodes': keep['liveNodes'],
            'sourceSha256': digest(folder / 'soak.jsonl')}


def focused(root, version, hashes, measures):
    # These probes run outside the main batches. Keep their counts separate.
    runs = {}
    for channel in CHANNELS:
        for mode in MODES:
            tag = channel + '-' + mode
            folder = root / tag
            build = measures[channel][mode]['browser']
            offline = mode == 'file'
            resume = read(folder / f'restart-{tag}.json')
            audio = read(folder / f'visibility-{tag}.json')
            cash = read(folder / 'shortfall.json')
            require(all(doc['version'] == version and doc['channel'] == channel for doc in (resume, audio, cash)),
                    f'Wrong supplementary build {tag}')
            require(resume['medium'] == mode and audio['offline'] is offline and cash['offline'] is offline,
                    f'Wrong supplementary medium {tag}')
            require(resume['browser'] == cash['browser'] == build and
                    audio['build'] == ('Chrome/' if channel == 'chrome' else 'Edg/') + build,
                    f'Unexpected browser version {tag}')
            if offline:
                require(resume['htmlSha256'] == audio['htmlSha256'] == hashes['file']['offline'],
                        f'Unexpected supplementary HTML {tag}')
            require(isinstance(resume['sharedPath'], bool) if offline else resume['sharedPath'] is None,
                    f'Wrong alternate path observation {tag}')
            require((resume['launches'], resume['week'], resume['trial'], resume['manual'], resume['balanceDelta']) ==
                    (6, 23, 9, 6, -48) and resume['staleTab'] == 'blocked' and resume['afterResume'] is True and
                    resume['restored'] is True, f'Restart checks not completed {tag}')
            require((audio['tabs'], audio['freezeResume'], audio['starts'], audio['stops'], audio['trustedEvents']) ==
                    (7, 4, 8, 7, 22) and all(audio[k] is True for k in ('unchanged', 'singleLoop', 'peerWriteProtected')),
                    f'Native visibility checks not completed {tag}')
            require((cash['week6'], cash['missing'], cash['week7'], cash['after'], cash['spent']) ==
                    (22, 14, 130, 94, 1) and all(cash[k] is True for k in ('week6Blocked', 'cancelled', 'reloaded')),
                    f'Project cash checks not completed {tag}')
            runs[tag] = {'launches': resume['launches'], 'sameStorageAtOtherFile': resume['sharedPath'],
                         'trustedLifecycleEvents': audio['trustedEvents'], 'freezeResume': audio['freezeResume'],
                         'projectShortfall': cash['missing'], 'projectDeduction': cash['week7'] - cash['after']}
    return runs


def main():
    cli = ArgumentParser(description='Audit production matrix, timing, cold resume and two offline soak records')
    for flag in ('matrix', 'timing', 'resume', 'chrome', 'edge', 'out'):
        cli.add_argument('--' + flag, type=Path, required=True)
    cli.add_argument('--extra', type=Path, help='Also require restart, visibility and project tests for all four targets')
    args = cli.parse_args()
    version = read(ROOT / 'package.json')['version']
    release = ROOT / 'releases' / version
    manifest = read(release / 'manifest.json')
    require(manifest['version'] == version, 'Manifest version mismatch')
    for name, item in manifest['files'].items():
        require(Path(name).name == name and digest(release / name) == item['sha256'], f'Wrong candidate attachment {name}')
    offline = manifest['files']['心动阈值.html']['sha256']
    hashes = {'file': {'offline': offline}, 'web': production()}
    matrix = matrices(args.matrix, version, hashes)
    measures = {}
    soaks = {}
    for channel in CHANNELS:
        pair = {m: timing(args.timing, args.resume, version, channel, m) for m in MODES}
        require(pair['web']['browser'] == pair['file']['browser'], 'Web and offline browsers differ')
        measures[channel] = pair
        folder = args.chrome if channel == 'chrome' else args.edge
        soaks[channel] = endurance(folder, channel, offline, pair['file']['browser'], pair['file']['bytes'])
    require(len({item['bytes'] for pair in measures.values() for item in pair.values()}) == 1, 'Mixed profile sizes')
    result = {'version': version, 'manifestSha256': digest(release / 'manifest.json'), 'builds': hashes,
              'controls': controls(args.matrix, version, measures),
              'journeys': founders(args.matrix, version, measures),
              'checks': sum(map(len, matrix.values())), 'passedLogSha256': matrix, 'timings': measures,
              'soaks': soaks, 'scope': 'Automated checks on a single host. Human and target-device review remain open.'}
    if args.extra:
        result['supplemental'] = focused(args.extra, version, hashes, measures)
    require(args.out.suffix == '.json', 'Choose a new JSON report path')
    args.out.parent.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + '\n'
    if args.out.exists():
        require(args.out.read_text(encoding='utf-8') == encoded, 'Keep earlier evidence. Choose a new --out path')
    else:
        with args.out.open('x', encoding='utf-8', newline='\n') as f:
            f.write(encoded)
    print(version, result['checks'], 'passed checks. Soak cycles', [s['cycles'] for s in soaks.values()])


if __name__ == '__main__':
    main()
