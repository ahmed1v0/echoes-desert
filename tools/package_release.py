"""Package the committed source and a freshly built dist directory."""

from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'dist'


def package():
    if not (SOURCE / 'index.html').is_file():
        raise SystemExit('Run npm run build before creating the release archive.')
    if not (SOURCE / 'THIRD_PARTY_NOTICES.txt').is_file():
        raise SystemExit('The production build is missing the runtime license notice.')
    if subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT).strip():
        raise SystemExit('Commit the source before creating the release archive.')

    version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8-sig'))['version']
    tag = 'echoes-of-the-desert-v' + version
    release = ROOT / 'release'
    release.mkdir(exist_ok=True)
    path = release / f'{tag}.zip'
    revision = subprocess.check_output(['git', 'archive', '--format=zip', 'HEAD'], cwd=ROOT)
    with ZipFile(BytesIO(revision)) as source, ZipFile(path, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        for member in source.infolist():
            if not member.is_dir():
                archive.writestr(f'{tag}/{member.filename}', source.read(member))
        for member in sorted(SOURCE.rglob('*')):
            if member.is_file():
                archive.write(member, f'{tag}/{member.relative_to(ROOT).as_posix()}')

    digest = sha256(path.read_bytes()).hexdigest()
    path.with_suffix('.sha256').write_text(f'{digest}  {path.name}\n', encoding='ascii')
    print(f'{path} ({path.stat().st_size:,} bytes)')
    print(f'SHA-256 {digest}')


if __name__ == '__main__':
    package()
