from pathlib import Path
import json, shutil
root = Path(__file__).resolve().parents[1]
files = json.loads((root / 'deploy/allowlist.json').read_text())
out = root / 'dist'
expected = set(files) | {'_headers'}
if out.exists():
    unexpected = {str(p.relative_to(out)) for p in out.rglob('*') if p.is_file()} - expected
    if unexpected:
        raise SystemExit('Unexpected dist files; inspect manually before proceeding')
for rel in files:
    target = out / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(root / rel, target)
shutil.copy2(root / 'deploy/_headers', out / '_headers')
print(f'Prepared {len(files)} runtime files + headers; no deployment performed')
