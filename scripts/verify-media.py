#!/usr/bin/env python3
"""Verify wallpaper clip metadata, full decoding, and optional generated originals."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = json.loads((ROOT / 'package.json').read_text())
VERSION = PACKAGE['version']

# Three retained 1080p clips are not upload fixtures for this refresh. The other
# seven are the generated 720p clips expected from the 1.2.3 media refresh.
CLIPS = {
    'dew-live.mp4': (1920, 1080, False, 'dew-real.jpg'),
    'rain-kissed-leaves.mp4': (1280, 720, True, 'rain-kissed-leaves.jpg'),
    'alpine-stillness.mp4': (1280, 720, True, 'alpine-stillness.jpg'),
    'rainy-window-retreat.mp4': (1280, 720, True, 'rainy-window-retreat.jpg'),
    'stargazing.mp4': (1280, 720, True, 'stargazing.jpg'),
    'dewdrop-garden.mp4': (1280, 720, True, 'dewdrop-garden.jpg'),
    'rainy-study-cabin.mp4': (1280, 720, True, 'rainy-study-cabin.jpg'),
    'forest-fireflies.mp4': (1280, 720, True, 'forest-fireflies.jpg'),
    'moonlit-tides.mp4': (1920, 1080, False, 'moonlit-tides.jpg'),
    'northern-lights.mp4': (1920, 1080, False, 'northern-lights.jpg'),
}
GENERATED = {name for name, (_, _, generated, _) in CLIPS.items() if generated}


def probe(file):
    return json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(file),
    ], text=True))


def frame_digest(file):
    # Decode the complete video stream so container metadata/remux differences
    # do not obscure whether uploaded picture frames were preserved.
    data = subprocess.check_output([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(file),
        '-map', '0:v:0', '-f', 'hash', '-hash', 'sha256', '-',
    ], text=True)
    return data.strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--originals', type=Path, help='Optional folder holding generated source clips')
    parser.add_argument('--output', type=Path, default=ROOT / f'docs/v{VERSION}/media-manifest.json')
    args = parser.parse_args()
    destination = ROOT / 'public/bg'
    files = sorted(destination.glob('*.mp4'))
    assert {file.name for file in files} == set(CLIPS), 'Bundled videos must be exactly the ten catalog clips'
    clips = []
    for file in files:
        expected_width, expected_height, generated, poster_name = CLIPS[file.name]
        metadata = probe(file)
        video = next(stream for stream in metadata['streams'] if stream['codec_type'] == 'video')
        assert video['codec_name'] == 'h264', file
        assert (video['width'], video['height']) == (expected_width, expected_height), file
        assert video['pix_fmt'] == 'yuv420p', file
        assert float(metadata['format']['duration']) > 0, file
        assert not any(stream['codec_type'] == 'audio' for stream in metadata['streams']), file
        poster = destination / poster_name
        assert poster.is_file() and poster.stat().st_size > 0, poster
        digest = frame_digest(file)
        # Only compare files that are explicitly generated fixtures and are
        # present in the optional source folder. Retained clips need no upload.
        original = args.originals / file.name if args.originals and file.name in GENERATED else None
        same = None
        if original and original.exists():
            same = digest == frame_digest(original)
            assert same, f'Generated picture frames changed: {file.name}'
        clips.append({
            'file': str(file.relative_to(ROOT)),
            'poster': str(poster.relative_to(ROOT)),
            'generated': generated,
            'codec': video['codec_name'], 'width': video['width'], 'height': video['height'],
            'pixelFormat': video['pix_fmt'], 'fps': video['avg_frame_rate'],
            'durationSeconds': float(metadata['format']['duration']),
            'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
            'decodedFrameHash': digest, 'matchesGeneratedSourceFrames': same,
            'audioStreams': sum(stream['codec_type'] == 'audio' for stream in metadata['streams']),
        })
        print(f'PASS {file.name}: complete decode, {video["width"]}x{video["height"]}, {video["codec_name"]}', flush=True)
    assert len(clips) == 10, f'Expected 10 distinct bundled videos, found {len(clips)}'
    assert sum(clip['generated'] for clip in clips) == 7
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({'version': VERSION, 'clips': clips, 'loop': 'native repeat; seam may remain visible'}, indent=2) + '\n')
    print(f'Saved measured manifest: {args.output}', flush=True)


if __name__ == '__main__':
    main()
