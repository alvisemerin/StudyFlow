# StudyFlow 1.2.3 validation

Validation uses disposable Linux profiles, never the user's saved study data. This release implements hybrid motion corrections; it is **not** a claim that every scene is indistinguishable from captured nature footage.

## Source and real desktop checks — passed

The final TypeScript check, Vite production build and **30/30 Node regressions** passed. The final Electron run tested Settings 45→15 and confirmed 15:00 in idle Focus; the visible direct duration card, custom 20-minute input, invalid 0 rejection, paused-duration preservation and next-session duration passed. Independent tag colours survived reopening. XP-only reset preserved tasks/garden/settings; full reset required typed RESET, created automatic backups and restored a clean 25-minute Pomodoro. Reset entry points remain only in Settings, and active/paused sessions block destructive confirmation. No renderer errors were recorded.

All **10** video selections loaded and advanced: Living Dew Forest, Rain-kissed Leaves, Alpine Stillness, Rainy Window Retreat, Dewdrop Garden, Rainy Study Cabin, Forest Fireflies, Moonlit Tides, Stargazing and Northern Lights. Native repeat restart, OS/app reduced-motion poster, Enable motion and simulated media-error Retry passed. The remaining procedural Bamboo Breeze animation and motion pause passed. A simulated error exercises event handling; it is not a claim that a real corrupt file was recovered.

The app/package identity and study-data storage keys remain unchanged; only the visible release version is 1.2.3. Updating does not trigger any reset.

## Media integrity — passed

All ten MP4s fully decoded as silent H.264/yuv420p with matching posters. Six controlled hybrid renders are native 1280×720, 24 fps and 8.0 seconds. The independent Forest Fireflies AI clip is native 1280×720, 24 fps and approximately 8.04 seconds. The three retained 1080p clips are unchanged. Decoded hashes of the seven bundled refreshed clips match their selected final source files after faststart remuxing; no picture upscale occurred. See [media-manifest.json](media-manifest.json) and [generated-media.json](generated-media.json).

## Controlled motion checks — passed, limited scope

The original replacement generations and focused AI revisions did not reliably meet the requested movement. Six scenes therefore received explicit scene-masked motion baked into the MP4s. The cancelled extra garden/cabin AI revisions were not restarted. The maintenance renderer calls no generation service.

Decoded-output tests passed for leaf, fern and water-region pixel changes. At 160 detected existing star positions, each tested core's brightness range exceeded five 8-bit levels across sampled decoded frames; landscape mean absolute change was approximately 0.02 levels. Indoor comparison regions in both window/cabin clips differed from the pre-composite input by less than three levels on average, consistent with recompression, rather than added indoor rain or displacement. The renderer explicitly clips all rain/trail effects to the window/opening mask. These checks are in [motion-test-results.json](motion-test-results.json).

The leaf render was corrected after a review identified a generated melting-tip artifact: the final render uses a stable leaf-source frame, local sway and a separate moving bead. Alpine water uses continuous region-local refraction; a modeled falling droplet impacts at 1.9 seconds, followed by ripple refraction and low-amplitude lighting response. The independent firefly clip's drifting insects and asynchronous glow were confirmed by temporal visual review.

**Perceptual boundary:** coarse AI visual reviews did not consistently resolve subtle star/water motion and flagged synthetic-looking deformation in an earlier leaf render. Numeric pixel change does not establish naturalness, physical accuracy or complete visual fulfillment. The final leaf correction removes that animated source deformation, but six scenes remain hybrid artistic approximations. They are not certified as perfectly realistic rain, fluid simulation, photographic foliage motion or seamless loops. Review the playable clips if those aesthetic criteria are essential. See [MOTION-RENDERING.md](MOTION-RENDERING.md).

## Package verification

All five 1.2.3 desktop targets built successfully from the stable final renderer. The release checker passed Debian version/amd64 metadata, AppImage ELF header, Windows x64 PE architecture, and both macOS ZIP CRC/plist/Mach-O checks. It read real ASAR entries in all four unpacked platform payloads, confirmed embedded 1.2.3, and compared all ten video and poster byte hashes with the final source. Every comparison passed; URL strings alone were not treated as asset evidence.

The packaged Linux AppImage opened using extraction-and-run in a disposable profile, confirmed the desktop bridge and 419 rendered nodes, wrote `appimage-smoke.png` and quit. This sandbox smoke used `--no-sandbox --disable-gpu`; it does not certify all Linux FUSE/AppArmor/sandbox policies. Windows/macOS runtime remains untested, and their unsigned cross-builds are not a substitute for native testing.

## Existing launcher evidence and remaining native checks

The normal launcher's dependency/build/open workflow remains covered by Node regressions; the previous 1.2.2 clean-folder Linux first-run installed and opened using only `bash studyflow.sh`, and no separate server is introduced here. This is not a new fresh-machine offline-install claim; source first setup requires Node/npm and internet. Packaged apps need neither Node nor a server.

Native Windows/macOS launch, tray, upgrade, playback and reset tests remain outstanding, as do signing and macOS notarization. Linux sandbox/FUSE/AppArmor policies vary by distribution; a sandbox smoke test does not certify all Linux systems. No website/cloud portal was created, published, activated or reverified.
