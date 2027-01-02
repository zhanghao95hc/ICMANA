# Prepare a blank review worksheet without changing the archived release ledger.
from collections import Counter
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
from argparse import ArgumentParser
import io
import json
import csv

root = Path(__file__).resolve().parents[2]


def git(*args):
    return check_output(['git', '-c', 'core.quotepath=false', *args], cwd=root)


def check(file, proof):
    if proof['bytes'] != file.stat().st_size or sha256(file.read_bytes()).hexdigest() != proof['sha256']:
        raise ValueError('Asset mismatch '+file.name)


def prepare(out):
    version = json.loads((root/'package.json').read_text('utf8'))['version']
    release = root/'releases'/version
    manifest = json.loads((release/'manifest.json').read_text('utf8'))
    ledger = release/'asset-register.json'
    check(ledger, manifest['files'][ledger.name])
    data = json.loads(ledger.read_text('utf8'))
    certs = json.loads((out/'origin-review.json').read_text('utf8'))
    if data['release'] != version or certs['ledgerSHA256'] != manifest['files'][ledger.name]['sha256']:
        raise ValueError('Different version of the asset ledger')
    proofs = {p['source']:p for p in certs['images']}
    commits = {}
    history = git('log', '--format=@%H', '--name-only', '--', 'art-source/', 'public/sound/').decode('utf8')
    for entry in history.splitlines():
        if entry.startswith('@'):
            commit = entry[1:]
        elif entry:
            commits.setdefault(entry, commit)
    # Verify each original against its bytes in the referenced Git commit.
    checked = set()
    rows = []
    actions = {
        'source-markers':'补生成会话与所属项目，复核使用范围',
        'web-project':'核对单人游戏项目记录、参考授权和使用范围',
        'imagegen':'核对场景创作记录、提示和使用范围',
        'sound':'核对原录音生成记录、剪接、游戏及预告用途',
        'ofl':'核对字体子集处理、保留名称与随包声明',
    }
    for r in data['assets']:
        src = r['source']
        check(root/'public'/r['runtime'], r['output'])
        if src not in checked:
            check(root/src, r['input'])
            if r['category'] != 'font':
                if sha256(git('show', commits[src]+':'+src)).hexdigest() != r['input']['sha256']:
                    raise ValueError('Uncommitted original '+src)
            checked.add(src)
        proof = proofs.get(src)
        if src.endswith('.png') and (not proof or proof['sha256'] != r['input']['sha256']):
            raise ValueError('Check source proof '+src)
        cues = ', '.join(proof['status']['informational']) if proof else ''
        row = [version, r['category'], r['edition'], src, r['input']['sha256'],
               commits.get(src,'见本轮输入清单'), r['runtime'], r['output']['sha256'], r['transform'],
               proof['state'] if proof else '不适用', cues, r['evidence'], actions[r['evidence']], '', '', '']
        if any(s.startswith(('=', '+', '-', '@', '\t', '\r', '\n')) for s in row):
            raise ValueError('Unexpected spreadsheet formula')
        rows.append(row)
    if len(rows) != manifest['content']['mediaTotal']+1 or len({row[6] for row in rows}) != len(rows):
        raise ValueError('Incomplete worksheet or duplicate asset')
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(['候选版','类别','人物设置','来源文件','输入 SHA256','来源最近一次入库提交','成品位置','成品 SHA256','处理','原图声明','另查','台账依据','核对事项','授权范围及依据编号','审核结果','复核日期'])
    writer.writerows(rows)
    raw = buf.getvalue().encode('utf-8-sig')
    dest = out/'素材复核底表.csv'
    if dest.exists() and dest.read_bytes()!=raw:
        raise ValueError('Use a fresh review folder to protect existing reviewer entries')
    if not dest.exists():
        with dest.open('xb') as stream:
            stream.write(raw)
    relevant = sorted(p for p in checked if p in commits)
    print('release', version, 'rows', len(rows), 'committed originals and audio', len(relevant))
    print('distinct source references', dict(Counter(commits[p][:8] for p in relevant)))
    print('worksheet', sha256(raw).hexdigest())


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('out', type=Path, help='Review folder containing origin-review.json')
    prepare(parser.parse_args().out)
