# Reproducing the wallpaper motion

These commands are for asset maintainers only. **Students do not need Python, FFmpeg, OpenCV or any of these commands to launch StudyFlow.** The final MP4s are already bundled under `public/bg/`; normal source launch remains `bash studyflow.sh` / `studyflow.bat` / `npm start`, and installed packages need no Node/server.

## Why hybrid animation

The first generated replacement clips and a focused AI revision still missed several requested actions. Repeating generation was stopped. Six scenes therefore use controlled, scene-masked animation baked into their MP4s. Forest Fireflies is the successfully delivered independent AI video. Nothing in the runtime adds synthetic rain/waves/stars over those videos; the motion is part of the local encoded asset. This is **hybrid animated wallpaper**, not captured nature footage or a claim of perfect physical realism.

Approved pre-composite inputs are included in `assets/wallpaper-sources/`. The renderer is `scripts/render-wallpaper-motion.py`; it uses a fixed random seed, time-driven effects and local masks. It does not download anything or call a generation API. It does not upscale the 1280 × 720 inputs.

## Optional maintenance environment

Create your own Python virtual environment and install `numpy` and `opencv-python-headless`. FFmpeg/ffprobe must also be installed. Then, from the source root, run the following for each scene you need to regenerate:

```bash
python scripts/render-wallpaper-motion.py \
  --input-dir assets/wallpaper-sources \
  --output-dir /your/output/wallpaper-motion \
  --scene rain-kissed-leaves
```

Other supported scenes are `alpine-stillness`, `stargazing`, `rainy-window-retreat`, `dewdrop-garden` and `rainy-study-cabin`. Copy the unchanged `forest-fireflies.mp4` from the input folder into the output folder, then integrate all seven clips with:

```bash
python scripts/refresh-wallpaper-assets.py /your/output/wallpaper-motion \
  --backup-dir /your/backup/previous-wallpapers
python scripts/verify-media.py --originals /your/output/wallpaper-motion
python scripts/test-wallpaper-motion.py
npm run typecheck
npm test
npm run build
```

Do not rebuild the renderer while desktop packages are being created. Run the optional Electron reproduction script only in a disposable profile; it performs actual reset operations in that temporary profile.

## Effect boundaries

- Leaves and fern fronds move through low-amplitude local pixel deformation, not whole-frame camera drift. The leaf scene uses a stable source frame plus a separate moving bead to avoid the generated tip-melting artifact.
- Window effects are clipped to an explicit glass/opening polygon. Room furniture receives no added rain, trails or geometry deformation. The cabin uses a subtle glass treatment in the opening; its visible outer wooden shutter remains part of the composition.
- Alpine motion uses water-region refraction and a timed falling droplet. The modeled impact is at 1.9 seconds and produces fading elliptical ripple refraction and a low-amplitude lighting response. This is not a fluid simulation or captured wave motion.
- Stargazing detects existing bright star positions and smoothly modulates their brightness at independent phases. It uses a stable source frame rather than retaining the generated single-star flashing artifact. No new cross-shaped sparkles or whole-sky flashes are drawn.
- Forest Fireflies retains the generated slow insect flight and asynchronous glow, without an additional particle layer.

Decoded pixel-change tests can establish that the encoded output changes and that effects remain localized. They **do not certify perceived naturalness**. The supplied clips remain short loops and can have visible loop boundaries. Tune these source-controlled effects or replace them with suitable captured footage if distribution requires a more physically faithful result.
