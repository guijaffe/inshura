"""Run from cron outside public_html. Publish only validated static files."""
import fcntl
import hashlib
import io
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

BASE = 'https://guijaffe.github.io/inshura/'
ROOT = Path(__file__).resolve().parent
SITE = ROOT / 'public_html'
LIMIT = 64 * 1024 * 1024
STATIC = re.compile(r'(?:(?:assets|images)/)*[\w-]+(?:/[\w-]+)*\.(?:html|css|js|mp4|webp|svg|png|jpe?g|xml|txt|woff2?|ico|json)')


def fetch(name, limit):
    with urlopen(BASE + name, timeout=30) as response:
        if response.geturl() != BASE + name:
            raise ValueError('Unexpected redirect')
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError('Download too large')
        return data


def publish():
    digest = fetch('release.txt', 128).decode('ascii').strip()
    if not re.fullmatch('[a-f0-9]{64}', digest):
        raise ValueError('Invalid release ID')
    marker = SITE / 'release.txt'
    if marker.is_file() and marker.read_text().strip() == digest:
        return
    data = fetch(digest + '.zip', LIMIT)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Checksum mismatch')
    with TemporaryDirectory(dir=str(ROOT)) as tmp, ZipFile(io.BytesIO(data)) as archive:
        files = [entry for entry in archive.infolist() if not entry.is_dir()]
        if sum(f.file_size for f in files) > LIMIT:
            raise ValueError('Release too large')
        stage = Path(tmp)
        paths = []
        for entry in files:
            name = entry.filename
            if name == '_headers':
                continue
            if not STATIC.fullmatch(name) or name == 'release.txt':
                raise ValueError('Unexpected file: ' + name)
            target = SITE / name
            if target.parent.resolve() != target.parent:
                raise ValueError('Unexpected symlink')
            source = stage / name
            source.parent.mkdir(parents=True, exist_ok=True)
            source.write_bytes(archive.read(entry))
            paths.append(name)
        if 'index.html' not in paths:
            raise ValueError('Missing homepage')
        # Retain old hashed assets for visitors still using the previous HTML.
        for name in sorted(paths, key=lambda p: p == 'index.html'):
            target = SITE / name
            target.parent.mkdir(parents=True, exist_ok=True)
            os.replace(str(stage / name), str(target))
        (stage / 'release.txt').write_text(digest + '\n')
        os.replace(str(stage / 'release.txt'), str(marker))


if __name__ == '__main__':
    os.umask(0o022)
    with (ROOT / 'sync.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        publish()
