#!/usr/bin/env python3
"""Build a clean StudyFlow source ZIP. No dependencies or compiled binaries included."""
import argparse
import json
import os
from pathlib import Path
import zipfile

EXCLUDED_DIRS = {'node_modules', 'release', 'dist', 'generated', '.git', '__pycache__', '.cache', '.venv', 'venv'}
PACKAGE_MEDIA = {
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


def include(relative: Path) -> bool:
    if any(part in EXCLUDED_DIRS for part in relative.parts):
        return False
    if relative.parts[:2] == ('docs', 'references'):
        return False
    name = relative.name
    return not (name.startswith('.env') or name.startswith('video_') or name.endswith(('.log', '.pyc', '.pem', '.p12', '.pfx', '.key')) or name in {'.DS_Store', 'Thumbs.db'})


def check_media(root: Path):
    destination = root / 'public/bg'
    videos = {path.name for path in destination.glob('*.mp4')}
    assert videos == set(PACKAGE_MEDIA), f'Expected all ten source videos, found {sorted(videos)}'
    for video, poster in PACKAGE_MEDIA.items():
        assert (destination / video).is_file() and (destination / video).stat().st_size > 0, video
        assert (destination / poster).is_file() and (destination / poster).stat().st_size > 0, poster
    for video, poster in REQUIRED_NEW_PAIRS.items():
        assert (destination / video).is_file() and (destination / poster).is_file(), f'{video}/{poster}'


def main():
    root = Path(__file__).resolve().parents[1]
    package = json.loads((root / 'package.json').read_text())
    version = package['version']
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', type=Path, help='Destination .zip outside the source folder; defaults to a versioned sibling archive')
    args = parser.parse_args()
    output = (args.output or (root.parent / f"{package['productName']}-{version}-source.zip")).expanduser().resolve()
    if output.is_relative_to(root):
        parser.error('Place the source archive outside the project directory.')
    check_media(root)
    output.parent.mkdir(parents=True, exist_ok=True)
    files = []
    for directory, directories, names in os.walk(root):
        directories[:] = [name for name in directories if include((Path(directory) / name).relative_to(root)) and not (Path(directory) / name).is_symlink()]
        for name in names:
            file = Path(directory) / name
            if file.is_file() and not file.is_symlink() and include(file.relative_to(root)):
                files.append(file)
    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(files):
            archive.write(file, Path('studyflow') / file.relative_to(root))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
        names = set(archive.namelist())
        required = ['README.md', 'START-HERE.md', 'package-lock.json', 'scripts/start-desktop.cjs', 'studyflow.sh', 'studyflow.bat', 'studyflow.command', 'src/components/TagColors.tsx', 'src/lib/reset.ts', 'tests/launcher.test.cjs']
        for file in required:
            assert 'studyflow/' + file in names, file
        for video, poster in PACKAGE_MEDIA.items():
            assert 'studyflow/public/bg/' + video in names, video
            assert 'studyflow/public/bg/' + poster in names, poster
        for video, poster in REQUIRED_NEW_PAIRS.items():
            assert 'studyflow/public/bg/' + video in names and 'studyflow/public/bg/' + poster in names, f'{video}/{poster}'
    print(f'Created {output}: {len(files)} files, {output.stat().st_size:,} bytes; CRC, versioned name, media, and required files verified.')


if __name__ == '__main__':
    main()
