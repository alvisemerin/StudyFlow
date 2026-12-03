#!/usr/bin/env python3
"""Optional maintenance checks for decoded wallpaper motion, not perceptual realism.
Requires numpy and opencv-python-headless. No dependency is needed by the app.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('wallpaper_renderer', ROOT / 'scripts/render-wallpaper-motion.py')
renderer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renderer)


def frame(file, second):
    video = cv2.VideoCapture(str(file))
    video.set(cv2.CAP_PROP_POS_MSEC, second * 1000)
    ok, image = video.read()
    video.release()
    assert ok, (file, second)
    return image


def mae(a, b):
    return float(np.abs(a.astype(np.float32) - b.astype(np.float32)).mean())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=Path, default=ROOT / 'assets/wallpaper-sources')
    parser.add_argument('--output', type=Path, default=ROOT / 'docs/v1.2.3/motion-test-results.json')
    args = parser.parse_args()
    results = {'scope': 'Decoded pixel motion and localization; not a photorealism certification', 'checks': []}
    for name, bounds in [
        ('rain-kissed-leaves', (260, 630, 380, 1060)),
        ('dewdrop-garden', (80, 450, 150, 760)),
        ('alpine-stillness', (330, 590, 550, 1100)),
    ]:
        a = frame(ROOT / 'public/bg' / (name + '.mp4'), 0)
        b = frame(ROOT / 'public/bg' / (name + '.mp4'), 2)
        y0, y1, x0, x1 = bounds
        change = mae(a[y0:y1, x0:x1], b[y0:y1, x0:x1])
        assert change > 0.5, (name, 'No material local pixel motion', change)
        results['checks'].append({'scene': name, 'localMeanAbsolutePixelChange': change, 'passed': True})
    for name, room in [
        ('rainy-window-retreat', (520, 700, 0, 200)),
        ('rainy-study-cabin', (520, 700, 890, 1240)),
    ]:
        source = args.input_dir / (name + '.mp4')
        output = ROOT / 'public/bg' / (name + '.mp4')
        y0, y1, x0, x1 = room
        errors = []
        for t in [0, 2, 4, 6]:
            original, rendered = frame(source, t), frame(output, t)
            errors.append(mae(original[y0:y1, x0:x1], rendered[y0:y1, x0:x1]))
        # Compression may introduce small differences, but no rain/trails or
        # geometric displacement should be composited into the indoor ROI.
        assert max(errors) < 3.0, (name, 'Interior changed materially', errors)
        results['checks'].append({'scene': name, 'indoorSourceDifferenceMax': max(errors), 'passed': True})
    name = 'stargazing'
    file = ROOT / 'public/bg/stargazing.mp4'
    base = frame(args.input_dir / 'stargazing.mp4', 0)
    locations = renderer.star_setup(base)
    images = [frame(file, t) for t in [0, 1, 2, 3, 4, 5, 6, 7]]
    ranges = []
    for x, y in locations:
        brightness = [float(im[max(0, y-1):y+2, max(0, x-1):x+2].mean()) for im in images]
        ranges.append(max(brightness) - min(brightness))
    count = sum(value > 5 for value in ranges)
    assert count >= 25, ('Insufficient independently changing star cores', count)
    foreground_change = mae(images[0][550:, :], images[3][550:, :])
    assert foreground_change < 1.5, ('Star animation moved the landscape', foreground_change)
    results['checks'].append({'scene': name, 'detectedExistingStars': len(locations),
                              'starsWithBrightnessRangeAbove5': count,
                              'foregroundMeanAbsoluteChange': foreground_change, 'passed': True})
    results['result'] = 'passed'
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(results, indent=2) + '\n')
    for check in results['checks']:
        print('PASS', check, flush=True)
    print('Saved:', args.output)


if __name__ == '__main__':
    main()
