"""Assemble a public demo from the built game and checked-in launch materials."""

from pathlib import Path
import json
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
MEDIA = ('valley.jpg', 'arch.jpg', 'ridge.jpg', 'chapter-one.webm',
         'chapter-one.ar.vtt', 'chapter-one.en.vtt')


def build(destination):
    source = ROOT / 'dist'
    landing = ROOT / 'site'
    for path in (source / 'index.html', source / 'THIRD_PARTY_NOTICES.txt',
                 landing / 'index.html', *(landing / 'media' / name for name in MEDIA)):
        if not path.is_file():
            raise SystemExit(f'Missing release input: {path.relative_to(ROOT)}')
    version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8-sig'))['version']
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()

    destination.mkdir(parents=True, exist_ok=False)
    (destination / 'media').mkdir()
    (destination / 'index.html').write_text((landing / 'index.html').read_text(encoding='utf-8')
                                            .replace('__DEMO_VERSION__', version), encoding='utf-8')
    for name in ('landing.css', 'landing.js'):
        shutil.copy2(landing / name, destination / name)
    for name in MEDIA:
        shutil.copy2(landing / 'media' / name, destination / 'media' / name)
    shutil.copytree(source, destination / 'play')
    (destination / 'version.json').write_text(json.dumps({'version': version, 'commit': commit}) + '\n', encoding='utf-8')
    print(destination)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Provide a new output directory for the public demo.')
    build(Path(sys.argv[1]).resolve())
