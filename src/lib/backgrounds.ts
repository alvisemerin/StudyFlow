export type SceneEffect = 'leaves' | 'bamboo' | 'rain' | 'fireflies' | 'ocean' | 'stars' | 'aurora';
export interface FocusWallpaper { id: string; name: string; src: string; live?: SceneEffect; description?: string }

export const BACKGROUNDS: FocusWallpaper[] = [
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
