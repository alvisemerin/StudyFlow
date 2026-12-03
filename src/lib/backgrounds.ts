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

export const BACKGROUNDS: FocusWallpaper[] = [
  { id: 'dew-4k', name: 'Living Dew Forest', src: './bg/dew-real.jpg', videoSrc: './bg/dew-live.mp4', quality: '1080p', description: 'Photorealistic fern scene with a falling droplet · 1080p video, 2816 × 1584 poster' },
  { id: 'dew-photo-4k', name: 'Rain-kissed Leaves · 4K+', src: './bg/leaf-native.jpg', quality: '4K', description: 'Native 6240 × 4160 photograph by Mathias Reding / Pexels · static, no upscaling' },
  { id: 'alpine-4k', name: 'Alpine Stillness', src: './bg/alpine-real.jpg', live: 'ocean', quality: '2.8K', description: 'Photorealistic 2816 × 1584 scene with a gentle photographic drift' },
  { id: 'cabin-4k', name: 'Rainy Window Retreat', src: './bg/cabin-real.jpg', live: 'rain', quality: '2.8K', description: 'Photorealistic 2816 × 1584 cabin scene with layered rain animation' },
  { id: 'dewdrop', name: 'Dewdrop Garden', src: './bg/fern.jpg', live: 'leaves', description: 'Swaying leaves and falling dew' },
  { id: 'bamboo-live', name: 'Bamboo Breeze', src: './bg/bamboo.jpg', live: 'bamboo', description: 'Gentle branches, floating leaves' },
  { id: 'cabin-live', name: 'Rainy Study Cabin', src: './bg/cabin.jpg', live: 'rain', description: 'Soft rain beyond a warm window' },
  { id: 'fireflies', name: 'Forest Fireflies', src: './bg/forest.jpg', live: 'fireflies', description: 'Quiet drifting lights in the forest' },
  { id: 'tide', name: 'Moonlit Tides', src: './bg/coast.jpg', live: 'ocean', description: 'Shimmering water and gentle waves' },
  { id: 'stargaze', name: 'Stargazing', src: './bg/night.jpg', live: 'stars', description: 'Twinkling stars, an occasional meteor' },
  { id: 'aurora', name: 'Northern Lights', src: '', live: 'aurora', description: 'Slow ribbons of moving light' },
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
