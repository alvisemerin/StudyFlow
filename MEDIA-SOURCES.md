# StudyFlow 1.2.3 media sources

## Wallpapers

StudyFlow is an offline desktop app. Wallpaper media is bundled under `public/bg/` so packaged Electron builds can play it without an account, server or network request. Supplied originals are retained in the project; the source code's MIT license does not relicence the media.

The active 1.2.3 catalog has **21 choices**: **10 video entries backed by 10 distinct clips**, **1 procedural Bamboo scene**, and **10 still choices**. Saved wallpaper IDs remain stable, but Dewdrop Garden, Rainy Study Cabin and Forest Fireflies have their own final clips; no aliases or reused clips are claimed. The final bindings and implementation notes are recorded in [docs/v1.2.3/MEDIA-NOTES.md](docs/v1.2.3/MEDIA-NOTES.md).

Six refreshed clips are final **hybrid** silent MP4s: approved AI-source imagery combined with controlled, scene-masked rain, water, star and foliage animation baked by `scripts/render-wallpaper-motion.py`. Rain-kissed Leaves, Alpine Stillness, Stargazing, Rainy Window Retreat, Dewdrop Garden and Rainy Study Cabin are each native 1280 × 720 (720p), 24 fps and 8.0 seconds. Forest Fireflies is a delivered independent AI silent video at 1280 × 720, 24 fps and approximately 8.041667 seconds, with no additional particle layer. The retained `dew-live`, `moonlit-tides` and `northern-lights` clips remain original silent 1920 × 1080 (1080p) videos. None is true 4K video or a 4K upscale. Native looping is used; an invisible loop seam is not guaranteed. No further AI generation is part of the final media path, and these clips are not captured nature footage or a guarantee of perfect perceptual naturalness.

The runtime adds no CSS rain, wave, star or firefly animation or particle layer over video. The six hybrid clips contain their controlled movement in the encoded MP4s; Fireflies contains its verified independent AI motion. While a video is loading, playing, paused or unavailable, the UI reports that status. Pausing or enabling the operating system's reduced-motion preference uses the still poster. Playback pauses when the app window is hidden and stops when the Focus view closes. The study timer's Pause button is independent.

One choice remains honestly labelled as procedural CSS animation: `bamboo-live` (Bamboo Breeze). The six hybrid video entries use baked programmatic compositing, not runtime CSS overlays. Forest Fireflies is an independent video entry with no additional particle overlay. The 10 still choices include the native high-resolution photograph below and the existing still image set.

## 1.2.3 clip and poster pairs

| Clip | Matching poster | Intended catalog use |
| --- | --- | --- |
| `public/bg/alpine-stillness.mp4` | `public/bg/alpine-stillness.jpg` | `alpine-4k` · new 720p |
| `public/bg/dew-live.mp4` | `public/bg/dew-real.jpg` | `dew-4k` · retained 1080p |
| `public/bg/dewdrop-garden.mp4` | `public/bg/dewdrop-garden.jpg` | `dewdrop` · new 720p |
| `public/bg/forest-fireflies.mp4` | `public/bg/forest-fireflies.jpg` | `fireflies` · independent AI 720p, delivered |
| `public/bg/moonlit-tides.mp4` | `public/bg/moonlit-tides.jpg` | `tide` · retained 1080p |
| `public/bg/northern-lights.mp4` | `public/bg/northern-lights.jpg` | `aurora` · retained 1080p |
| `public/bg/rain-kissed-leaves.mp4` | `public/bg/rain-kissed-leaves.jpg` | `rain-kissed-live` · new 720p |
| `public/bg/rainy-study-cabin.mp4` | `public/bg/rainy-study-cabin.jpg` | `cabin-live` · new 720p |
| `public/bg/rainy-window-retreat.mp4` | `public/bg/rainy-window-retreat.jpg` | `cabin-4k` · new 720p |
| `public/bg/stargazing.mp4` | `public/bg/stargazing.jpg` | `stargaze` · new 720p |

The retained `public/bg/dew-live.mp4` is bound only to `dew-4k`; `dewdrop` uses its independent `dewdrop-garden.mp4`. `dew-real.jpg` remains the Living Dew Forest poster/image fallback. The `dew-photo-4k` entry remains a separate static photograph, not a video.

The final ten video entries are therefore `dew-4k`, `rain-kissed-live`, `alpine-4k`, `cabin-4k`, `dewdrop`, `cabin-live`, `fireflies`, `tide`, `stargaze` and `aurora`. The only runtime-procedural scene is `bamboo-live`; six video entries contain baked controlled compositing, and the remaining ten choices are stills. The local implementation checks confirmed the count and video decoding/motion behavior; package release completion remains separate from those checks.

## Native high-resolution photograph

`dew-photo-4k` / “Rain-kissed Leaves · 4K+” is a native **6240 × 4160** photograph by Mathias Reding, originally photographed with a Fujifilm X-T4. It is a still image, not an AI upscale. The source composition and dimensions are preserved; the focus view uses cover framing to fit each screen.

Source: https://www.pexels.com/photo/closeup-of-green-leaves-in-dew-9608668/  
Original download: https://images.pexels.com/photos/9608668/pexels-photo-9608668.jpeg?cs=srgb&dl=pexels-matreding-9608668.jpg&fm=jpg

The [Pexels license](https://www.pexels.com/license/) permits use in apps and modification, with attribution appreciated but not required. This photograph is included as a background inside a study application, not redistributed as a stock-photo or wallpaper platform, and no endorsement is implied. The app and source notices credit the photographer. The photograph is not covered by the source code's MIT license.

## Earlier generated art and procedural scenes

The original generated stills remain part of the offline catalog: alpine/cabin stills, fern, forest, lake, rain, night, bamboo, cabin, coast and paper backgrounds. The one procedural live scene is Bamboo Breeze; video scenes, including the delivered Forest Fireflies clip, do not use CSS particle overlays. These assets are not streaming media and do not represent captured nature footage.

The garden backdrop and transparent sprite atlas are original generated art. No Township assets, logos, buildings or screenshots are rendered in StudyFlow. Official design references are recorded in `docs/v1.2/DESIGN-SOURCES.md`.

## Bundled music

Three original AI-generated instrumentals were created for this release: Rainy Notes, Midnight Library and Orbital Drift, each approximately 150 seconds. They do not reproduce or claim to be any film soundtrack.

Three downloaded CC0 tracks are also included: Countryside and Rainy Forest by TAD, and Chill Lofi by omfgdude. Exact source pages, original download URLs and the CC0 license are recorded in [public/music/ATTRIBUTION.md](public/music/ATTRIBUTION.md), which is copied into the built app with the audio files.

Verified license pages:

- https://opengameart.org/content/lofi-compilation
- https://opengameart.org/content/chill-lofi-inspired
- https://creativecommons.org/publicdomain/zero/1.0/

The Holizna Lo-Fi and Chill collection was researched but is **not** bundled; its large archive was not used. Do not attribute the actual bundled CC0 files to Holizna.

## Personal soundtrack imports

StudyFlow can import audio files a user legally owns into local IndexedDB storage. No Interstellar soundtrack is bundled or downloaded. Imported audio remains on that computer and is not part of task JSON backups. Keep original files and reimport them on another device. Film soundtrack redistribution requires the appropriate rights.
