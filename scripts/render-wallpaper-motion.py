#!/usr/bin/env python3
"""Render explicit, scene-masked hybrid wallpaper animation.

Maintenance only: Python 3, numpy, opencv-python-headless and FFmpeg.
This renderer combines approved AI footage with reproducible synthetic motion;
it does NOT produce or claim captured nature footage or an AI-only video.

Example:
  python3 scripts/render-wallpaper-motion.py --input-dir /path/to/selected \
    --output-dir /path/to/hybrid --scene stargazing

Source MP4s are not overwritten. All output is silent H.264 720p, 24 fps.
"""
import argparse
import json
import math
from pathlib import Path
import subprocess
import cv2
import numpy as np

W, H, FPS, SECONDS = 1280, 720, 24, 8
Y, X = np.mgrid[:H, :W].astype(np.float32)
TAU = 2 * math.pi
SCENES = ['rain-kissed-leaves', 'alpine-stillness', 'stargazing',
          'rainy-window-retreat', 'dewdrop-garden', 'rainy-study-cabin']


def smoothstep(a, b, values):
    u = np.clip((values - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def gaussian(cx, cy, sx, sy):
    return np.exp(-0.5 * (((X - cx) / sx) ** 2 + ((Y - cy) / sy) ** 2)).astype(np.float32)


def polygon(points, feather=5):
    mask = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mask, [np.array(points, np.int32)], 255)
    if feather:
        distance = cv2.distanceTransform(mask, cv2.DIST_L2, 3)
        return np.clip(distance / feather, 0, 1).astype(np.float32)
    return mask.astype(np.float32) / 255


def remap(frame, dx, dy):
    return cv2.remap(frame, (X + dx).astype(np.float32),
                     (Y + dy).astype(np.float32), cv2.INTER_CUBIC,
                     borderMode=cv2.BORDER_REFLECT_101)


def read_frames(file):
    cap = cv2.VideoCapture(str(file))
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame.shape[:2] != (H, W):
            raise ValueError(f'Expected native 1280x720, not an upscale: {file}')
        frames.append(frame)
    cap.release()
    if not frames:
        raise ValueError(f'Cannot decode {file}')
    return frames


class Rain:
    def __init__(self, seed, count=155):
        rng = np.random.default_rng(seed)
        self.x = rng.uniform(-30, W + 30, count)
        self.y = rng.uniform(-80, H + 80, count)
        self.speed = rng.uniform(185, 480, count)
        self.length = rng.uniform(7, 20, count)
        self.tone = rng.integers(30, 82, count)
        self.drift = rng.uniform(-16, -5, count)

    def apply(self, frame, t, mask, strength=0.7):
        layer = np.zeros((H, W), np.uint8)
        for x0, y0, speed, length, tone, drift in zip(
                self.x, self.y, self.speed, self.length, self.tone, self.drift):
            x = (x0 + drift * t) % (W + 30) - 15
            y = (y0 + speed * t) % (H + 100) - 50
            cv2.line(layer, (round(x), round(y)),
                     (round(x + drift * length / speed), round(y + length)),
                     int(tone), 1, cv2.LINE_AA)
        layer = cv2.GaussianBlur(layer, (3, 3), 0.45)
        alpha = (layer.astype(np.float32) / 255 * mask * strength)[..., None]
        cool_light = np.array([180, 185, 181], np.float32)
        return frame.astype(np.float32) * (1 - alpha) + cool_light * alpha


def pane_drops(frame, t, mask, seed):
    """Small refractive beads and trails strictly clipped to the glass polygon."""
    rng = np.random.default_rng(seed)
    trail = np.zeros((H, W), np.float32)
    bead = np.zeros((H, W), np.float32)
    for _ in range(19):
        x = rng.uniform(70, W - 70)
        start = rng.uniform(-H, H)
        speed = rng.uniform(18, 61)
        y = (start + speed * t) % (H + 120) - 50
        if 3 < x < W - 3 and 3 < y < H - 3:
            radius = int(rng.integers(1, 3))
            cv2.line(trail, (round(x), round(y - 26)), (round(x), round(y)),
                     0.18, 1, cv2.LINE_AA)
            cv2.ellipse(bead, (round(x), round(y)), (radius, radius + 2),
                        0, 0, 360, 0.6, -1, cv2.LINE_AA)
    effect = (cv2.GaussianBlur(trail + bead, (3, 3), 0.6) * mask)[..., None]
    return frame * (1 - effect * 0.12) + effect * np.array([38, 39, 37], np.float32)


def foliage(frame, t, scene):
    if scene == 'rain-kissed-leaves':
        # Different fronds flex at different phases, not whole-frame drift.
        fields = [(680, 340, 160, 145, 6.5, 0),
                  (800, 535, 170, 150, 7.5, 1.2),
                  (1000, 375, 150, 135, 5.5, 2.1),
                  (400, 470, 170, 190, 4.5, 3.2)]
        dx = np.zeros((H, W), np.float32)
        dy = np.zeros((H, W), np.float32)
        for cx, cy, sx, sy, amount, phase in fields:
            m = gaussian(cx, cy, sx, sy)
            dx += amount * math.sin(TAU * t / 8 + phase) * m
            dy += amount * 0.36 * math.sin(TAU * t / 8 + phase + 0.6) * m
        moved = remap(frame, dx, dy)
        # Most rain is behind the primary leaf cluster, with a few fine
        # foreground streaks; it never appears as a uniform screen overlay.
        mask = np.clip(1 - 0.65 * gaussian(755, 430, 280, 250), 0.2, 1)
        result = Rain(18).apply(moved, t, mask, 0.9)
        # The generated source's leaf tip stretched with its moving bead.
        # Use a stable source frame and animate a separate small water bead,
        # so the solid leaf never melts or stretches into the droplet.
        if 1.0 <= t < 5.15:
            if t < 4.6:
                u = (t - 1.0) / 3.6
                bx, by = 690 - 170 * u, 407 + 69 * u
            else:
                u = (t - 4.6) / 0.55
                bx, by = 520, 476 + 240 * u * u
            ix, iy = int(np.clip(bx, 0, W-1)), int(np.clip(by, 0, H-1))
            bx, by = bx - float(dx[iy, ix]), by - float(dy[iy, ix])
            layer = result.copy()
            cv2.ellipse(layer, (round(bx), round(by)), (3, 4), 0, 0, 360,
                        (125, 151, 135), -1, cv2.LINE_AA)
            cv2.ellipse(layer, (round(bx)-1, round(by)-1), (1, 2),
                        0, 0, 360, (216, 230, 218), -1, cv2.LINE_AA)
            result = cv2.addWeighted(result, 0.45, layer, 0.55, 0)
        return result
    # Curve-following frond displacement, fading out before the moss/ground.
    m = polygon([(0, 0), (660, 0), (800, 365), (745, 465),
                 (100, 465), (0, 420)], 65)
    flex = np.clip((X - 50) / 700, 0, 1)
    dx = 6.0 * math.sin(TAU * t / 8) * m * flex
    dy = (7.0 * math.sin(TAU * t / 8 + 0.5)
          + 1.5 * np.sin(X / 75 + TAU * t / 4)) * m * flex
    return remap(frame, dx, dy).astype(np.float32)


def window(frame, t, scene):
    if scene == 'rainy-window-retreat':
        glass = polygon([(241, 0), (1195, 0), (1195, 624), (241, 481)], 10)
        trees = (gaussian(1020, 190, 145, 210)
                 + 0.7 * gaussian(405, 130, 180, 220))
        seed = 91
    else:
        glass = polygon([(182, 1), (698, 49), (698, 583), (182, 646)], 10)
        trees = gaussian(421, 166, 255, 245)
        seed = 92
    # Treetop sway decreases toward rooted trunks and ground.
    root_fade = 1 - smoothstep(300, 505, Y)
    displacement = 7.2 * math.sin(TAU * t / 8) + 2.3 * math.sin(TAU * t / 4)
    dx = displacement * np.minimum(trees, 1) * glass * root_fade
    dy = 1.7 * np.sin(X / 120 + TAU * t / 8) * trees * glass * root_fade
    moved = remap(frame, dx, dy).astype(np.float32)
    rain = Rain(seed, 170).apply(moved, t, glass, 1.0)
    result = pane_drops(rain, t, glass, seed + 100)
    if scene == 'rainy-study-cabin':
        # Faint glass tint/reflection signals a separating pane; no rain is
        # drawn on the book, room, frame or open exterior wooden shutter.
        reflection = gaussian(530, 220, 60, 380) * glass * 0.017
        result = result * (1 - reflection[..., None]) + np.array(
            [130, 139, 142], np.float32) * reflection[..., None]
    # Enforce exact room preservation at mask=0, including after compositing.
    return np.where(glass[..., None] > 0, result, frame)


def star_setup(base):
    gray = cv2.cvtColor(base, cv2.COLOR_BGR2GRAY).astype(np.float32)
    local = gray - cv2.GaussianBlur(gray, (13, 13), 2)
    peaks = (local == cv2.dilate(local, np.ones((7, 7), np.uint8)))
    eligible = peaks & (local > 22) & (gray > 85) & (Y < 450)
    ys, xs = np.where(eligible)
    order = np.argsort(local[ys, xs])[::-1]
    stars = []
    for i in order:
        x, y = int(xs[i]), int(ys[i])
        if all((x - a) ** 2 + (y - b) ** 2 > 70 for a, b in stars):
            stars.append((x, y))
        if len(stars) >= 160:
            break
    if len(stars) < 25:
        raise ValueError('Insufficient existing stars detected for native-point twinkle')
    return stars


def stars(base, t, locations):
    result = base.astype(np.float32).copy()
    for i, (x, y) in enumerate(locations):
        phase = i * 2.399963229728653
        # Integer cycles over 8 seconds make endpoint brightness continuous.
        cycle = 1 + i % 3
        amplitude = 0.37 + (i % 5) * 0.035
        value = amplitude * math.sin(TAU * cycle * t / 8 + phase)
        x0, x1 = max(0, x - 5), min(W, x + 6)
        y0, y1 = max(0, y - 5), min(H, y + 6)
        gy, gx = np.mgrid[y0:y1, x0:x1]
        weight = np.exp(-((gx - x) ** 2 + (gy - y) ** 2) / 5)[..., None]
        patch = base[y0:y1, x0:x1].astype(np.float32)
        result[y0:y1, x0:x1] += patch * weight * value
    return result


def water_setup(base):
    # Remove only the fixed hanging bead from the source first frame. The twig
    # itself remains; the renderer provides one causal drop/impact event.
    mask = np.zeros((H, W), np.uint8)
    cv2.ellipse(mask, (490, 245), (25, 17), 0, 0, 360, 255, -1)
    return cv2.inpaint(base, mask, 4, cv2.INPAINT_TELEA)


def water(base, t):
    water_mask = smoothstep(278, 333, Y) * (1 - smoothstep(620, 699, Y))
    perspective = smoothstep(278, 650, Y)
    dx = water_mask * (1.8 + 2.8 * perspective) * np.sin(
        Y / (10 + 18 * perspective) + X / 155 + TAU * t / 4)
    dy = water_mask * (0.8 + 2.7 * perspective) * np.sin(
        Y / 19 + X / 195 - TAU * t / 8)
    impact_x, impact_y = 494, 465
    event = t - 1.9
    radius = np.sqrt((X - impact_x) ** 2 + ((Y - impact_y) / 0.42) ** 2)
    if event >= 0:
        front = 88 * event
        envelope = np.exp(-((radius - front) / 45) ** 2) * math.exp(-event / 2.0)
        ripple = np.sin((radius - front) / 5.5) * envelope * 4.0
        dx += ripple * (X - impact_x) / np.maximum(radius, 1) * water_mask
        dy += ripple * (Y - impact_y) / np.maximum(radius, 1) * water_mask * 0.65
    frame = remap(base, dx, dy).astype(np.float32)
    if event >= 0:
        # Soft alternating normal-light response, not bright drawn rings.
        lighting = np.cos((radius - front) / 5.5) * envelope * 0.075 * water_mask
        frame *= 1 + lighting[..., None]
    if -0.65 <= event < 0:
        progress = (event + 0.65) / 0.65
        drop_y = 240 + (impact_y - 240) * progress ** 2
        layer = frame.copy()
        cv2.ellipse(layer, (impact_x, round(drop_y)), (3, 5), 0, 0, 360,
                    (205, 211, 210), -1, cv2.LINE_AA)
        cv2.ellipse(layer, (impact_x - 1, round(drop_y) - 1), (1, 2),
                    0, 0, 360, (246, 249, 249), -1, cv2.LINE_AA)
        frame = cv2.addWeighted(frame, 0.35, layer, 0.65, 0)
    if 0 <= event < 0.24:
        height = 14 * math.sin(math.pi * event / 0.24)
        splash = frame.copy()
        cv2.line(splash, (impact_x, impact_y),
                 (impact_x, round(impact_y - height)), (195, 201, 200),
                 2, cv2.LINE_AA)
        frame = cv2.addWeighted(frame, 0.45, splash, 0.55, 0)
    return frame


def render(scene, args):
    inputs = read_frames(args.input_dir / f'{scene}.mp4')
    base = inputs[0]
    locations = star_setup(base) if scene == 'stargazing' else None
    if scene == 'alpine-stillness':
        base = water_setup(base)
    out = args.output_dir / f'{scene}.mp4'
    args.output_dir.mkdir(parents=True, exist_ok=True)
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo',
           '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '19',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    process = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for i in range(FPS * SECONDS):
            t = i / FPS
            source = inputs[min(i, len(inputs) - 1)]
            if scene == 'rain-kissed-leaves':
                source = base
            if scene in ['rain-kissed-leaves', 'dewdrop-garden']:
                result = foliage(source, t, scene)
            elif scene in ['rainy-window-retreat', 'rainy-study-cabin']:
                result = window(source, t, scene)
            elif scene == 'stargazing':
                result = stars(base, t, locations)
            else:
                result = water(base, t)
            process.stdin.write(np.clip(result, 0, 255).astype(np.uint8).tobytes())
            if i % (FPS * 2) == 0:
                print(f'{scene}: rendered {i // FPS}/{SECONDS}s', flush=True)
        process.stdin.close()
        if process.wait() != 0:
            raise RuntimeError(f'FFmpeg failed for {scene}')
    except BaseException:
        process.kill()
        raise
    entry = {'scene': scene, 'hybrid': True, 'width': W, 'height': H,
             'fps': FPS, 'durationSeconds': SECONDS,
             'effects': 'Scene-masked reproducible motion composited over AI source',
             'input': str(args.input_dir / f'{scene}.mp4'), 'output': str(out)}
    if locations:
        entry['twinklingExistingStars'] = len(locations)
        entry['starPositions'] = locations
    (args.output_dir / f'{scene}.json').write_text(json.dumps(entry, indent=2) + '\n')
    print('DONE', out, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=Path, required=True)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--scene', choices=SCENES, required=True)
    args = parser.parse_args()
    cv2.setNumThreads(2)
    render(args.scene, args)


if __name__ == '__main__':
    main()
