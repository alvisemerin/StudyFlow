export type SceneEffect = 'leaves' | 'bamboo' | 'rain' | 'fireflies' | 'ocean' | 'stars' | 'aurora';
export type WallpaperQuality = '4K' | '2.8K' | '1080p' | '720p' | 'SD';

export interface FocusWallpaper {
  id: string;
  name: string;
  src: string;
  live?: SceneEffect;
  videoSrc?: string;
  quality?: WallpaperQuality;
  description?: string;
}

/** Saved IDs are retained even where the old name included a quality suffix.
 * Video quality is measured from the clip, never inferred from an ID or poster. */
export const BACKGROUNDS: FocusWallpaper[] = [
  { id: 'dew-4k', name: 'Living Dew Forest', src: './bg/dew-real.jpg', videoSrc: './bg/dew-live.mp4', quality: '1080p', description: 'Original fern video with a falling droplet · offline 1080p video' },
  { id: 'rain-kissed-live', name: 'Rain-kissed Leaves · Live', src: './bg/rain-kissed-leaves.jpg', videoSrc: './bg/rain-kissed-leaves.mp4', quality: '720p', description: 'Hybrid animated leaf scene with sliding dew, local breeze motion and fine rain · offline 720p, not captured footage' },
  { id: 'dew-photo-4k', name: 'Rain-kissed Leaves · 4K+ Still', src: './bg/leaf-native.jpg', quality: '4K', description: 'Native 6240 × 4160 photograph by Mathias Reding / Pexels · still image, no upscaling' },
  { id: 'alpine-4k', name: 'Alpine Stillness', src: './bg/alpine-stillness.jpg', videoSrc: './bg/alpine-stillness.mp4', quality: '720p', description: 'Hybrid animated alpine water with moving reflections and a timed droplet-impact ripple · offline 720p, not captured footage' },
  { id: 'cabin-4k', name: 'Rainy Window Retreat', src: './bg/rainy-window-retreat.jpg', videoSrc: './bg/rainy-window-retreat.mp4', quality: '720p', description: 'Hybrid animated window with exterior-only rain, pane trails and local tree sway · offline 720p, not captured footage' },
  { id: 'dewdrop', name: 'Dewdrop Garden', src: './bg/dewdrop-garden.jpg', videoSrc: './bg/dewdrop-garden.mp4', quality: '720p', description: 'Independent hybrid fern garden with flexible-frond motion and a falling dewdrop · offline 720p' },
  { id: 'bamboo-live', name: 'Bamboo Breeze', src: './bg/bamboo.jpg', live: 'bamboo', description: 'Original procedural animation with gentle branches and floating leaves · not video footage' },
  { id: 'cabin-live', name: 'Rainy Study Cabin', src: './bg/rainy-study-cabin.jpg', videoSrc: './bg/rainy-study-cabin.mp4', quality: '720p', description: 'Independent hybrid cabin with window-masked rain, pane trails and outdoor branch motion · offline 720p' },
  { id: 'fireflies', name: 'Forest Fireflies', src: './bg/forest-fireflies.jpg', videoSrc: './bg/forest-fireflies.mp4', quality: '720p', description: 'Silent generated video of softly glowing fireflies drifting through a forest · offline 720p video' },
  { id: 'tide', name: 'Moonlit Tides', src: './bg/moonlit-tides.jpg', videoSrc: './bg/moonlit-tides.mp4', quality: '1080p', description: 'Original video of moving moonlit coastal waves · offline 1080p video' },
  { id: 'stargaze', name: 'Stargazing', src: './bg/stargazing.jpg', videoSrc: './bg/stargazing.mp4', quality: '720p', description: 'Hybrid animated sky with soft independent twinkling at existing star positions · offline 720p, no abrupt single-star flash' },
  { id: 'aurora', name: 'Northern Lights', src: './bg/northern-lights.jpg', videoSrc: './bg/northern-lights.mp4', quality: '1080p', description: 'Original video of flowing aurora curtains · offline 1080p video' },
  { id: 'fern', name: 'Fern', src: './bg/fern.jpg' },
  { id: 'forest', name: 'Misty Forest', src: './bg/forest.jpg' },
  { id: 'lake', name: 'Mountain Lake', src: './bg/lake.jpg' },
  { id: 'rain', name: 'Rainy Window', src: './bg/rain.jpg' },
  { id: 'night', name: 'Starry Night', src: './bg/night.jpg' },
  { id: 'bamboo', name: 'Bamboo Grove', src: './bg/bamboo.jpg' },
  { id: 'cabin', name: 'Cozy Cabin', src: './bg/cabin.jpg' },
  { id: 'coast', name: 'Quiet Coast', src: './bg/coast.jpg' },
  { id: 'paper', name: 'Classic Paper', src: '' },
];

export function wallpaperMotionPaused(reducedMotion: boolean, systemReducedMotion: boolean, hidden: boolean) {
  return reducedMotion || systemReducedMotion || hidden;
}
