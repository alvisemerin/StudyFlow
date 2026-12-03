#!/usr/bin/env python3
"""Integrate generated wallpaper MP4s without modifying uploaded originals.

Usage: python3 scripts/refresh-wallpaper-assets.py /absolute/path/to/raw \
         --backup-dir /absolute/path/to/previous-media
FFmpeg/ffprobe are needed only for media maintenance, not to run StudyFlow.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
NAMES = (
    'rain-kissed-leaves', 'alpine-stillness', 'stargazing',
    'rainy-window-retreat', 'dewdrop-garden', 'rainy-study-cabin',
    'forest-fireflies',
)


def probe(path):
    return json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format',
        '-of', 'json', str(path),
    ], text=True))


def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw_dir', type=Path)
    parser.add_argument('--backup-dir', type=Path, required=True)
    args = parser.parse_args()
    destination = ROOT / 'public/bg'
    args.backup_dir.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        source = args.raw_dir / (name + '.mp4')
        assert source.is_file() and source.stat().st_size > 0, source
        streams = probe(source)['streams']
        video = next(s for s in streams if s['codec_type'] == 'video')
        assert video['codec_name'] == 'h264', (source, video['codec_name'])
        assert video['pix_fmt'] == 'yuv420p', (source, video['pix_fmt'])
        assert video['width'] * 9 == video['height'] * 16, source
    records = []
    for name in NAMES:
        source = args.raw_dir / (name + '.mp4')
        target = destination / (name + '.mp4')
        poster = destination / (name + '.jpg')
        for existing in (target, poster):
            backup = args.backup_dir / existing.name
            if existing.exists() and not backup.exists():
                shutil.copy2(existing, backup)
        subprocess.run([
            'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
            '-i', str(source), '-map', '0:v:0', '-c:v', 'copy',
            '-an', '-movflags', '+faststart', str(target),
        ], check=True)
        subprocess.run([
            'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
            '-i', str(target), '-frames:v', '1', '-q:v', '2', str(poster),
        ], check=True)
        metadata = probe(target)
        video = next(s for s in metadata['streams'] if s['codec_type'] == 'video')
        hybrid = name != 'forest-fireflies'
        records.append({
            'file': str(target.relative_to(ROOT)),
            'poster': str(poster.relative_to(ROOT)),
            'source': ('Seedance 2.5 source with controlled scene-masked animation'
                       if hybrid else 'Generated with Seedance 2.5'),
            'model': 'seedance-2-5',
            'hybridAnimation': hybrid,
            'generatedOriginalSha256': checksum(source),
            'bundledSha256': checksum(target),
            'processing': ('Hybrid motion is baked into the source video; silent '
                           'video-only faststart remux; no upscale or runtime overlay'
                           if hybrid else 'Silent faststart remux; no upscale'),
            'width': video['width'], 'height': video['height'],
            'fps': video['avg_frame_rate'],
            'durationSeconds': float(metadata['format']['duration']),
            'audioStreams': sum(s['codec_type'] == 'audio' for s in metadata['streams']),
        })
        print('Integrated', name, video['width'], 'x', video['height'], flush=True)
    output = ROOT / 'docs/v1.2.3/generated-media.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({'generatedClips': records}, indent=2) + '\n')
    print('Saved provenance:', output, flush=True)


if __name__ == '__main__':
    main()
