import type { CSSProperties } from 'react';

type Season = 'spring' | 'summer' | 'monsoon' | 'autumn' | 'winter';

/**
 * The supplied atlas is a transparent 4 × 4 sheet. Keep this table intentionally
 * boring and explicit: it is the single place to adjust a sprite if the art
 * direction changes while retaining the catalog type names used by the store.
 */
export const GARDEN_ATLAS = './garden/atlas.png';
export const GARDEN_SPRITES: Record<string, { col: number; row: number }> = {
  tree: { col: 0, row: 0 },
  pine: { col: 1, row: 0 },
  cherry: { col: 2, row: 0 },
  bush: { col: 3, row: 0 },
  flower: { col: 0, row: 1 },
  tulip: { col: 1, row: 1 },
  house: { col: 2, row: 1 },
  tower: { col: 3, row: 1 },
  bench: { col: 0, row: 2 },
  lantern: { col: 1, row: 2 },
  pond: { col: 2, row: 2 },
  fountain: { col: 3, row: 2 },
  path: { col: 0, row: 3 },
  plank: { col: 1, row: 3 },
  fence: { col: 2, row: 3 },
  sapling: { col: 3, row: 3 },
};

function stageScale(stage: number, type: string) {
  if (!['tree', 'pine', 'cherry'].includes(type)) return 1;
  return stage <= 0 ? 0.56 : stage === 1 ? 0.78 : 1;
}

export default function GardenSprite({
  type,
  stage = 2,
  season: _season = 'spring',
  className = '',
}: {
  type: string;
  stage?: number;
  season?: Season;
  className?: string;
}) {
  const sprite = GARDEN_SPRITES[type] || GARDEN_SPRITES.sapling;
  const scale = stageScale(stage, type);
  const style: CSSProperties = {
    backgroundImage: `url(${GARDEN_ATLAS})`,
    '--garden-sprite-x': `${sprite.col * 33.333333}%`,
    '--garden-sprite-y': `${sprite.row * 33.333333}%`,
    '--garden-sprite-scale': scale,
  } as CSSProperties;

  return (
    <span
      className={`garden-sprite garden-sprite-${type} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}
