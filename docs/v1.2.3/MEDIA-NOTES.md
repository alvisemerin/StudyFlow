# StudyFlow 1.2.3 media notes

## Catalog and implementation

The catalog retains **21 stable saved IDs**: **10 video entries using 10 distinct MP4s**, **one procedural Bamboo Breeze scene**, and **10 still choices**. Dewdrop Garden, Rainy Study Cabin and Forest Fireflies now use independent videos; their old IDs and saved selections remain valid.

Six refreshed scenes use **hybrid animation**: approved AI-source imagery plus reproducible, soft scene-masked movement composited into the local MP4. Forest Fireflies is the successfully delivered independent AI-generated video. The first generated/revised attempts did not meet every motion criterion, so they were not simply described as complete. No further paid generation is needed by the motion-rendering script, and the cancelled extra garden/cabin revisions were not restarted.

These clips are **not captured nature footage, true 4K or a guarantee of perfect perceptual naturalness**. Local leaf/tree deformation and water refraction are artistic approximations. Fine effects can remain subtle; short loop restarts may be visible. There is no runtime rain/wave/star particle layer over the video.

## Video bindings

| Saved ID | Scene | MP4 / matching JPG | Quality | Implemented movement |
| --- | --- | --- | --- | --- |
| `dew-4k` | Living Dew Forest | `dew-live.mp4` / `dew-real.jpg` | Retained 1080p | Existing dew clip |
| `rain-kissed-live` | Rain-kissed Leaves · Live | `rain-kissed-leaves` | 720p hybrid | Local slow leaf sway, fine rain, separate sliding/falling bead; stable source frame avoids the generated melting-tip artifact |
| `alpine-4k` | Alpine Stillness | `alpine-stillness` | 720p hybrid | Continuous water-region reflection/refraction motion; falling droplet, modeled 1.9-second impact and fading ripple response |
| `cabin-4k` | Rainy Window Retreat | `rainy-window-retreat` | 720p hybrid | Window-masked rain and pane trails, local outside tree sway; no composited rain in the dry room |
| `dewdrop` | Dewdrop Garden | `dewdrop-garden` | 720p hybrid | Independent fern garden, flexible-frond movement and generated falling dew |
| `cabin-live` | Rainy Study Cabin | `rainy-study-cabin` | 720p hybrid | Independent cabin, window/opening-masked rain and pane trails, local exterior branch motion; dry stationary furniture |
| `fireflies` | Forest Fireflies | `forest-fireflies` | 720p AI video | Independent slow insect flight and asynchronous glow, with no extra particle layer |
| `tide` | Moonlit Tides | `moonlit-tides` | Retained 1080p | Existing visibly moving coastal waves |
| `stargaze` | Stargazing | `stargazing` | 720p hybrid | Soft independent brightness changes at 160 detected existing star positions; stable landscape, no retained single-star flash |
| `aurora` | Northern Lights | `northern-lights` | Retained 1080p | Existing flowing/blending aurora |

Where a table cell gives a stem, the files are `public/bg/<stem>.mp4` and `public/bg/<stem>.jpg`. All are silent H.264/yuv420p. The six controlled renders are 1280 × 720, 24 fps and 8.0 seconds. Forest Fireflies is 1280 × 720, 24 fps and approximately 8.04 seconds. Exact sizes, durations, hashes and full-decode evidence are in [media-manifest.json](media-manifest.json).

`bamboo-live` remains procedural CSS animation. The still set retains the native **6240 × 4160** Mathias Reding/Pexels leaf photograph as `dew-photo-4k`, plus fern, forest, lake, rain, night, bamboo, cabin, coast and paper. A legacy ID containing `4k` is never used to infer current video resolution.

## Playback and accessibility

The player retains keyed scene state, loading/playing/paused/blocked/unavailable status, matching still fallback and Retry video. App Pause live animations, Settings Reduce motion and OS reduced-motion use the poster. OS reduced-motion takes priority; Enable motion does not override it. Hidden windows pause playback, and closing Focus unmounts the scene. The study timer Pause button does not change the wallpaper preference. A static contrast shade remains behind the clock.

## Sources, reproducibility and boundaries

Approved pre-composite inputs are included under `assets/wallpaper-sources/`; controlled rendering, integration and optional decoded-motion tests are in `scripts/`. See [MOTION-RENDERING.md](MOTION-RENDERING.md). Python/OpenCV/FFmpeg are **maintenance tools only**, not additional student launch commands.

Decoded motion checks establish actual encoded pixel/brightness changes and protect indoor regions; they do not certify that animation is indistinguishable from physical photography. The final validation record separates functional playback, measured motion and perceptual quality. Code signing/native Windows/macOS runtime remain separate release concerns.

The source code's MIT license does not relicense separately sourced photographs or music. The native leaf photograph's source/license and bundled music credits remain in [MEDIA-SOURCES.md](../../MEDIA-SOURCES.md) and `public/music/ATTRIBUTION.md`. Uploaded originals were not overwritten. No film soundtrack, Township artwork, website publication or cloud activation is added.
