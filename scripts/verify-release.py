#!/usr/bin/env python3
"""Check built StudyFlow release files; this is not a native OS runtime test."""
from pathlib import Path
import json
import os
import plistlib
import struct
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = json.loads((ROOT / 'package.json').read_text())
VERSION = PACKAGE['version']
PRODUCT_NAME = PACKAGE['productName']
RELEASE = Path(os.environ.get('RELEASE_DIR', ROOT / 'release'))

MEDIA = {
    'dew-live.mp4': 'dew-real.jpg',
    'rain-kissed-leaves.mp4': 'rain-kissed-leaves.jpg',
    'alpine-stillness.mp4': 'alpine-stillness.jpg',
    'rainy-window-retreat.mp4': 'rainy-window-retreat.jpg',
    'stargazing.mp4': 'stargazing.jpg',
    'dewdrop-garden.mp4': 'dewdrop-garden.jpg',
    'rainy-study-cabin.mp4': 'rainy-study-cabin.jpg',
    'forest-fireflies.mp4': 'forest-fireflies.jpg',
    'moonlit-tides.mp4': 'moonlit-tides.jpg',
    'northern-lights.mp4': 'northern-lights.jpg',
}
REQUIRED_NEW_PAIRS = {
    'dewdrop-garden.mp4': 'dewdrop-garden.jpg',
    'rainy-study-cabin.mp4': 'rainy-study-cabin.jpg',
    'forest-fireflies.mp4': 'forest-fireflies.jpg',
}


def check_source_media():
    source = ROOT / 'public/bg'
    videos = {path.name for path in source.glob('*.mp4')}
    assert videos == set(MEDIA), f'Expected all ten source videos, found {sorted(videos)}'
    for video, poster in MEDIA.items():
        assert (source / video).is_file() and (source / video).stat().st_size > 0, video
        assert (source / poster).is_file() and (source / poster).stat().st_size > 0, poster
    print('PASS source media: ten videos and ten poster fallbacks present')


def check_asar_media(asar):
    # Read real archive entries rather than searching compiled JavaScript text
    # for filenames: a URL string alone does not prove an asset was packaged.
    script = r'''
const asar = require('@electron/asar');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const archive = process.argv[1], expectedVersion = process.argv[2];
const root = process.argv[3], media = JSON.parse(process.argv[4]);
const pkg = JSON.parse(asar.extractFile(archive, 'package.json').toString());
if (pkg.version !== expectedVersion) throw new Error('Wrong embedded app version');
const names = asar.listPackage(archive).filter(n => /^\/dist\/bg\/[^/]+\.mp4$/.test(n));
if (names.length !== Object.keys(media).length) throw new Error('Wrong embedded video count');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
for (const [video, poster] of Object.entries(media)) {
  for (const filename of [video, poster]) {
    const packaged = asar.extractFile(archive, 'dist/bg/' + filename);
    const source = fs.readFileSync(path.join(root, 'public/bg', filename));
    if (hash(packaged) !== hash(source)) throw new Error('Packaged asset differs: ' + filename);
  }
}
console.log('Verified embedded ' + pkg.version + ', ten videos and matching poster bytes');
'''
    subprocess.run([
        'node', '-e', script, str(asar), VERSION, str(ROOT), json.dumps(MEDIA),
    ], cwd=ROOT, check=True)
    print(f'PASS {asar.parent.parent.name} ASAR version and all media hashes')


def main():
    check_source_media()
    deb = RELEASE / f'{PRODUCT_NAME}-{VERSION}-linux-amd64.deb'
    metadata = subprocess.check_output(['dpkg-deb', '-f', str(deb), 'Version', 'Architecture'], text=True)
    assert f'Version: {VERSION}' in metadata and 'Architecture: amd64' in metadata, metadata
    print('PASS Debian version and amd64 metadata')
    appimage = RELEASE / f'{PRODUCT_NAME}-{VERSION}-linux-x86_64.AppImage'
    with appimage.open('rb') as file:
        assert file.read(4) == b'\x7fELF'
    print('PASS AppImage ELF format')
    installer = RELEASE / f'{PRODUCT_NAME}-Setup-{VERSION}-win-x64.exe'
    with installer.open('rb') as file:
        assert file.read(2) == b'MZ'
    executable = RELEASE / 'win-unpacked' / f'{PRODUCT_NAME}.exe'
    with executable.open('rb') as file:
        assert file.read(2) == b'MZ'
        file.seek(0x3c)
        offset = struct.unpack('<I', file.read(4))[0]
        file.seek(offset)
        assert file.read(4) == b'PE\x00\x00'
        assert struct.unpack('<H', file.read(2))[0] == 0x8664
    print('PASS Windows installer header and x64 payload executable')
    for arch, cpu in [('x64', 0x01000007), ('arm64', 0x0100000C)]:
        file = RELEASE / f'{PRODUCT_NAME}-{VERSION}-mac-{arch}.zip'
        with zipfile.ZipFile(file) as archive:
            assert archive.testzip() is None
            app_root = f'{PRODUCT_NAME}.app/Contents/'
            info = plistlib.loads(archive.read(app_root + 'Info.plist'))
            assert info['CFBundleShortVersionString'] == VERSION
            binary = archive.read(app_root + 'MacOS/' + info['CFBundleExecutable'])
            assert binary[:4] == b'\xcf\xfa\xed\xfe'
            assert struct.unpack('<I', binary[4:8])[0] == cpu
        print(f'PASS macOS {arch} ZIP CRC, Info.plist version and Mach-O architecture')
    payloads = [
        RELEASE / 'linux-unpacked/resources/app.asar',
        RELEASE / 'win-unpacked/resources/app.asar',
        RELEASE / f'mac/{PRODUCT_NAME}.app/Contents/Resources/app.asar',
        RELEASE / f'mac-arm64/{PRODUCT_NAME}.app/Contents/Resources/app.asar',
    ]
    for payload in payloads:
        check_asar_media(payload)
    print('All static artifact, source-media, and bundled-media checks passed. Native runtime testing remains outstanding.')


if __name__ == '__main__':
    main()
