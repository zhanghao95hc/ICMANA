# Optional QA using c2pa-python and the public C2PA trust lists.
# Neither the SDK nor the trust stores are part of the runtime.
from argparse import ArgumentParser
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import c2pa


root = Path(__file__).resolve().parents[2]
version = json.loads((root/'package.json').read_text('utf8'))['version']
url = 'https://raw.githubusercontent.com/c2pa-org/conformance-public/refs/heads/main/trust-list/'
lists = {'manifest': 'C2PA-TRUST-LIST.pem', 'tsa': 'C2PA-TSA-TRUST-LIST.pem'}


def digest(p):
    return sha256(p.read_bytes()).hexdigest()


def read_source(entry, context):
    path = root/entry['source']
    if not path.resolve().is_relative_to((root/'art-source').resolve()) or digest(path) != entry['input']['sha256']:
        raise ValueError('Source does not match the release ledger')
    with c2pa.Reader(path, context=context) as reader:
        manifest = reader.get_active_manifest()
        status = reader.get_validation_results()['activeManifest']
        # Keep only known labels and validation codes. Never store private
        # identifiers, raw metadata, certificate serials or thumbnails.
        actions = [act for part in manifest.get('assertions', []) if part['label'].startswith('c2pa.actions')
                   for act in part['data']['actions'] if act.get('action') == 'c2pa.created']
        agent = actions[0].get('softwareAgent') if actions else None
        model = isinstance(agent, dict) and agent.get('name') == 'ChatGPT' and agent.get('version') == 'gpt-image'
        trained = any(act.get('digitalSourceType', '').endswith('/trainedAlgorithmicMedia') for act in actions)
        reported = manifest.get('signature_info', {})
        match = reported.get('common_name') == 'OpenAI Media Service' and reported.get('issuer') == 'OpenAI OpCo, LLC'
        result = {kind: sorted({item['code'] for item in events}) for kind, events in status.items()}
        return {'source': entry['source'], 'sha256': entry['input']['sha256'], 'category': entry['category'],
                'ledger': entry['evidence'], 'embedded': reader.is_embedded(),
                'state': reader.get_validation_state(), 'status': result, 'openaiService': match,
                'chatgptImage': model, 'trainedAlgorithmicMedia': trained}


def audit(directory, out):
    ledger = root/'releases'/version/'asset-register.json'
    raw = json.loads(ledger.read_text('utf8'))
    if raw['release'] != version:
        raise ValueError('Review the intended candidate')
    trust = [{'trust_kind': k, 'trust_uri': url+f, 'trust_anchors': (directory/f).read_text('utf8')}
             for k, f in lists.items()]
    settings = {'trust': {'anchors': trust}, 'core': {'allowed_network_hosts': []},
                'verify': {'verify_trust': True, 'verify_timestamp_trust': True, 'verify_after_reading': True,
                           'ocsp_fetch': False, 'remote_manifest_fetch': False}}
    assets = [r for r in raw['assets'] if r['source'].endswith('.png') and r['category'] != 'preview']
    if not assets or len({r['source'] for r in assets}) != len(assets):
        raise ValueError('Empty list or duplicate sources')
    with c2pa.Context.from_dict(settings) as ctx:
        rows = [read_source(entry, ctx) for entry in assets]
    required = {'signingCredential.trusted', 'claimSignature.validated', 'assertion.dataHash.match'}

    def accepted(row):
        return (row['embedded'] and row['state'] == 'Trusted' and not row['status']['failure']
                and required.issubset(row['status']['success']) and row['openaiService']
                and row['chatgptImage'] and row['trainedAlgorithmicMedia'])

    summary = {'files': len(rows), 'states': Counter(r['state'] for r in rows),
               'categories': Counter(r['category'] for r in rows),
               'match': sum(accepted(r) for r in rows),
               'informational': Counter(s for r in rows for s in r['status']['informational']),
               'failures': Counter(s for r in rows for s in r['status']['failure'])}
    report = {'release': version, 'ledgerSHA256': digest(ledger), 'library': c2pa.__version__,
              'lists': {f: digest(directory/f) for f in lists.values()},
              'scope': 'Only original PNGs. Offline validation. Review informational results separately. No rights determination.',
              'summary': summary, 'images': rows}
    out.mkdir(parents=True, exist_ok=True)
    (out/'origin-review.json').write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n', encoding='utf8')
    print(json.dumps(summary, ensure_ascii=False))
    if summary['match'] != len(rows):
        raise SystemExit('See origin-review.json for exceptions')


if __name__ == '__main__':
    parser = ArgumentParser(description='Validate original PNG credentials for this release')
    parser.add_argument('lists', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    audit(args.lists, args.out)
