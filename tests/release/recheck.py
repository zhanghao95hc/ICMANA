# Test only the release verifier. No browser, user profile, or player data.
import argparse
from contextlib import contextmanager
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

import evidence

@contextmanager
def variant(path):
    original = path.read_bytes()
    try:
        yield
    finally:
        path.write_bytes(original)


def exercise(copy, report):
    ver, measures, hashes = report['version'], report['timings'], report['builds']
    data, extras = copy / 'data', copy / 'extras'
    folder = data / 'full'
    first = folder / 'chrome-file'
    summary = first / 'summary.json'
    screen = first / 'wayfinding/wayfinding.json'
    probe = measures['chrome']['file']
    matrix = lambda: evidence.matrices(folder, ver, hashes)
    layout = lambda: evidence.controls(folder, ver, measures)
    extra = lambda: evidence.focused(extras, ver, hashes, measures)
    timing = lambda: evidence.timing(data/'performance', data/'resume', ver, 'chrome', 'file')
    soak = lambda: evidence.endurance(data/'chrome-2h', 'chrome', hashes['file']['offline'],
                                      probe['browser'], probe['bytes'])
    journey = lambda: evidence.founders(folder, ver, measures)
    negative = []

    def accept():
        assert matrix() == report['passedLogSha256'] and layout() == report['controls']
        assert extra() == report['supplemental'] and timing() == probe
        assert soak() == report['soaks']['chrome'] and journey() == report['journeys']

    def reject(name, action):
        try:
            action()
        except (ValueError, FileNotFoundError, KeyError) as error:
            negative.append([name, type(error).__name__])
            return
        raise AssertionError('Unexpected acceptance ' + name)

    def check(name, path, change, action):
        with variant(path):
            obj = evidence.read(path)
            change(obj)
            path.write_text(json.dumps(obj, ensure_ascii=False), encoding='utf8')
            reject(name, action)

    accept()
    check('wrong candidate', summary, lambda m: m.update(version='3.12.0'), matrix)
    check('wrong file', summary, lambda m: m['files'].update(offline='0'*64), matrix)
    check('unfinished matrix', summary, lambda m: m.update(completed=False), matrix)
    check('failed case', summary, lambda m: m['checks'][0].update(ok=False), matrix)
    check('repeated case', summary, lambda m: m['checks'].__setitem__(0, m['checks'][1]), matrix)
    check('missing browser', summary, lambda m: m.update(channel='msedge'), matrix)
    log = first/'trial/test.log'
    with variant(log):
        log.write_text('')
        reject('empty log', matrix)
        log.unlink()
        reject('missing log', matrix)
    check('missing view', screen, lambda m: m['samples']['islands'].pop(), layout)
    check('clipped button', screen, lambda m: m['samples']['islands'][0].update(remaining=-3), layout)
    check('wrong price', screen, lambda m: m['samples']['quotes'][0].update(blocked=''), layout)
    check('shifted chart', screen, lambda m: m['samples']['ledger'][0].update(drift=3), layout)
    check('missing invite', screen, lambda m: m['samples']['invite'][0].update(choices=5), layout)
    check('missing actions', data/'performance/chrome-file.json', lambda m: m['cycles'].pop(), timing)
    check('different median', data/'performance/chrome-file.json', lambda m: m['warm'].update(median=1000000), timing)
    check('missing restart', data/'resume'/('resume-'+ver+'-chrome-file.json'), lambda m: m['runs'].pop(), timing)
    proof = data/'chrome-2h/summary.json'
    check('early termination', proof, lambda m: m.update(completed=m['started']), soak)
    check('unexpected network', proof, lambda m: m.update(network=1), soak)
    check('failed restoration', proof, lambda m: m.update(restored=False), soak)
    check('duplicate window', proof, lambda m: m['retained'].update(documents=2), soak)
    rows = data/'chrome-2h/soak.jsonl'
    with variant(rows):
        lines = rows.read_text('utf8').splitlines()
        lines[5] = lines[4]
        rows.write_text('\n'.join(lines)+'\n', encoding='utf8')
        reject('reordered cycles', soak)
    check('resume mismatch', extras/'chrome-file/restart-chrome-file.json', lambda m: m.update(restored=False), extra)
    check('negative charge', extras/'chrome-file/shortfall.json', lambda m: m.update(after=58), extra)
    company = first/'founders/company.json'
    check('incomplete handover', company, lambda m: m.update(transfer=False), journey)
    check('lost week', company, lambda m: m.update(reportCount=31), journey)
    check('missed shipment', company, lambda m: m['order'].update(sent=0), journey)
    check('wrong sample', company, lambda m: m['chip'].update(lot=0), journey)
    check('receipt off-screen', company, lambda m: m['letter36'].update(top=-212.2), journey)
    check('stale scroll', company, lambda m: m['letter40'].update(scroll=345), journey)
    accept()
    return negative


def main():
    if not __debug__:
        raise RuntimeError('Use a Python interpreter with assertions enabled')
    parser = argparse.ArgumentParser(description='Check this candidate and test the verifier on 29 damaged copies')
    parser.add_argument('--save', action='store_true', help='Add the rejection list if absent. Never overwrite.')
    args = parser.parse_args()
    version = evidence.read(evidence.ROOT/'package.json')['version']
    root = evidence.ROOT/'releases'/version/'验收依据'
    source = root/'回归汇总.json'
    report = evidence.read(source)
    with TemporaryDirectory(prefix='silicon-audit-') as tmp:
        scratch = Path(tmp)
        data, extras = scratch/'data', scratch/'extras'
        shutil.copytree(root/'复测数据', data)
        shutil.copytree(root/'专项回归', extras)
        output = scratch/'recalculated.json'
        subprocess.run([sys.executable, '-B', evidence.__file__, '--matrix', data/'full',
                        '--timing', data/'performance', '--resume', data/'resume',
                        '--chrome', data/'chrome-2h', '--edge', data/'edge-2h',
                        '--extra', extras, '--out', output], check=True)
        assert output.read_bytes() == source.read_bytes()
        cases = exercise(scratch, report)
    assert len(cases) == len(set(name for name, _ in cases)) == 29
    raw = json.dumps({'version': version, 'summarySHA256': evidence.digest(source),
                      'rejections': cases}, indent=2) + '\n'
    target = root/'验收汇总反向检查.json'
    if args.save and not target.exists():
        with target.open('xb') as fp:
            fp.write(raw.encode('utf8'))
    if target.exists():
        assert target.read_bytes() == raw.encode('utf8')
    print(version, len(cases), 'invalid report changes rejected, clean copies accepted')


if __name__ == '__main__':
    main()
