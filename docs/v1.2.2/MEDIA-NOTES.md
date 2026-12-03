# StudyFlow 1.2.2 media notes

## Scope and catalog

The Focus wallpaper catalog contains **21 choices**: **9 video entries using 7 distinct clips**, **2 CSS-animated choices**, and **10 still choices**. Several legacy IDs intentionally reuse a working clip so existing selections remain meaningful.

The six newly supplied videos are local, silent, photorealistic AI-generated clips. They are not captured nature footage, not streamed, and not true 4K video. `public/bg/` contains faststart, video-only remuxed copies; decoded frame hashes confirm the uploaded picture frames were preserved. Uploaded originals were not overwritten. The bundled copies are included in source and packaged releases.

## Measured video assets

All six supplied clips are H.264 `yuv420p`, **1920 × 1080**, **24 fps**, **8.041667 seconds**, with silent video-only streams. Matching JPG posters were extracted from the clips without changing aspect ratio. The measured metadata, hashes and full-decode results are recorded in [media-manifest.json](media-manifest.json).

| MP4 | Poster JPG |
| --- | --- |
| `public/bg/alpine-stillness.mp4` | `public/bg/alpine-stillness.jpg` |
| `public/bg/moonlit-tides.mp4` | `public/bg/moonlit-tides.jpg` |
| `public/bg/northern-lights.mp4` | `public/bg/northern-lights.jpg` |
| `public/bg/rain-kissed-leaves.mp4` | `public/bg/rain-kissed-leaves.jpg` |
| `public/bg/rainy-window-retreat.mp4` | `public/bg/rainy-window-retreat.jpg` |
| `public/bg/stargazing.mp4` | `public/bg/stargazing.jpg` |

The preexisting `public/bg/dew-live.mp4` remains in the release. Its earlier notes describe it as an original silent Full HD dew video with a potentially visible droplet reset at the loop boundary.

## Catalog bindings

| Saved ID | Display name | Video | Poster/fallback |
| --- | --- | --- | --- |
| `dew-4k` | Living Dew Forest | `dew-live.mp4` | `dew-real.jpg` |
| `rain-kissed-live` | Rain-kissed Leaves · Live | `rain-kissed-leaves.mp4` | `rain-kissed-leaves.jpg` |
| `alpine-4k` | Alpine Stillness | `alpine-stillness.mp4` | `alpine-stillness.jpg` |
| `cabin-4k` | Rainy Window Retreat | `rainy-window-retreat.mp4` | `rainy-window-retreat.jpg` |
| `dewdrop` | Dewdrop Garden | `dew-live.mp4` | `dew-real.jpg` |
| `cabin-live` | Rainy Study Cabin | `rainy-window-retreat.mp4` | `rainy-window-retreat.jpg` |
| `tide` | Moonlit Tides | `moonlit-tides.mp4` | `moonlit-tides.jpg` |
| `stargaze` | Stargazing | `stargazing.mp4` | `stargazing.jpg` |
| `aurora` | Northern Lights | `northern-lights.mp4` | `northern-lights.jpg` |

`dewdrop` and `cabin-live` deliberately reuse clips; no new independent footage is claimed for those legacy choices. Bamboo Breeze (`bamboo-live`) and Forest Fireflies (`fireflies`) retain original procedural CSS animation, clearly labelled **Animated**, not **Video**. The ten still choices include the native 4K+ leaf photograph and the existing fern, forest, lake, rain, night, bamboo, cabin, coast and paper stills.

## Playback and accessibility

Video scenes have no artificial rain, waves, stars or procedural motion layered over the supplied footage. A static contrast gradient remains for clock readability. The UI reports loading, playing, paused, blocked or unavailable state; a media error falls back to the matching JPG and offers **Retry video**. Keyed scene state prevents an old clip's failure from hiding a newly selected scene.

Select **Pause live animations** in the Background picker or **Reduce motion** in Settings to use the still poster. This is independent of the study timer's Pause button: pausing a study session does not change the wallpaper preference. An operating-system reduced-motion preference also uses posters and takes priority over the app's Enable motion button. Video pauses when the app window is hidden and stops when Focus is unmounted; procedural animations pause when hidden as well.

Videos use native repeat playback. These short clips are **not promised to loop invisibly or seamlessly**; a visible restart is possible. No 4K video, streaming service, account or new website is required or claimed.

## Quality and licensing

The original `dew-photo-4k` remains a separate native **6240 × 4160** Mathias Reding/Pexels still photograph, not a video or AI upscale. Old saved IDs containing `4k` remain for compatibility; quality badges describe the actual current media, not those IDs.

The Pexels photograph's source and licence remain:

- https://www.pexels.com/photo/closeup-of-green-leaves-in-dew-9608668/
- https://www.pexels.com/license/

The supplied AI-generated clips have no external source-page claim in this repository. Source code is MIT under `LICENSE`; that does not automatically relicense separately sourced music or photographs. See [MEDIA-SOURCES.md](../../MEDIA-SOURCES.md) and the bundled music attribution. No Interstellar soundtrack or Township artwork is distributed.
