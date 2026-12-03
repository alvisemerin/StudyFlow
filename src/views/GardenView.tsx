import { useMemo, useState } from 'react';
import { Archive, Droplets, Info, Lock, Map as MapIcon, MousePointer2, Package, ShoppingBag, Sprout, ZoomIn, ZoomOut } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { GARDEN_CATALOG, MAX_LAND, currentSeason, dropsForSession, gardenSize, landPrice, levelInfo } from '../lib/gamification';
import { cx } from '../lib/utils';
import GardenSprite from '../components/GardenSprite';
import './garden.css';

const WORLD_IMAGE = './garden/world.jpg';
const FLAT_ITEMS = new Set(['path', 'plank']);

type GardenSceneProps = {
  tile?: number;
  interactive?: boolean;
  placing?: string | null;
  onTile?: (x: number, y: number) => void;
  selectedId?: string | null;
  onItem?: (id: string) => void;
  compact?: boolean;
};

function isoCenter(x: number, y: number, rows: number, tile: number) {
  return {
    x: (x - y + rows) * tile,
    y: ((x + y + 1) * tile) / 2,
  };
}

export function GardenScene({ tile = 56, interactive = true, placing, onTile, selectedId, onItem, compact = tile <= 32 }: GardenSceneProps) {
  const { garden, sessions, settings } = useApp();
  const season = currentSeason(settings.season);
  const { cols, rows } = gardenSize(garden.land);
  const pomos = sessions.filter((s) => s.status === 'completed').length;
  const items = garden.items
    .filter((i) => i.x >= 0 && i.y >= 0 && i.x < cols && i.y < rows)
    .sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.y - b.y || a.x - b.x);
  const occupied = useMemo(() => new Set(items.map((item) => `${item.x}-${item.y}`)), [items]);
  const hasPlacement = interactive && Boolean(placing || selectedId);
  const [hover, setHover] = useState<[number, number] | null>(null);

  const boardWidth = (cols + rows) * tile;
  const boardHeight = ((cols + rows + 1) * tile) / 2;
  const edge = Math.max(24, Math.round(tile * 0.8));
  const topPad = Math.max(80, Math.round(tile * 1.75));
  const sceneWidth = boardWidth + edge * 2;
  const sceneHeight = boardHeight + topPad + edge;
  const boardLeft = edge;
  const boardTop = topPad;

  const handleTileKey = (event: React.KeyboardEvent, x: number, y: number) => {
    if (!interactive || event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!occupied.has(`${x}-${y}`)) onTile?.(x, y);
  };

  return (
    <div
      className={cx('garden-scene', compact && 'is-compact', `season-${season}`)}
      style={{ width: sceneWidth, height: sceneHeight }}
      data-cols={cols}
      data-rows={rows}
    >
      <div className="garden-world" style={{ backgroundImage: `url(${WORLD_IMAGE})` }} aria-hidden="true" />
      <div className="garden-world-shade" aria-hidden="true" />
      <div
        className={cx('garden-board', `season-${season}`, interactive && 'is-interactive', hasPlacement && 'has-placement')}
        style={{ left: boardLeft, top: boardTop, width: boardWidth, height: boardHeight }}
        onClick={(event) => event.stopPropagation()}
        aria-label={`Garden plot, ${cols} columns by ${rows} rows`}
      >
        <div className="garden-ground">
          {Array.from({ length: rows }).map((_, y) =>
            Array.from({ length: cols }).map((__, x) => {
              const point = isoCenter(x, y, rows, tile);
              const isOccupied = occupied.has(`${x}-${y}`);
              const isHovered = hover?.[0] === x && hover?.[1] === y;
              return (
                <div
                  key={`${x}-${y}`}
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : -1}
                  aria-label={`Garden tile column ${x + 1}, row ${y + 1}${isOccupied ? ', occupied' : ', available'}`}
                  aria-disabled={isOccupied || undefined}
                  className={cx('garden-tile', isOccupied && 'is-occupied', isHovered && 'is-hovered')}
                  style={{ left: point.x - tile, top: point.y - tile / 2, width: tile * 2, height: tile }}
                  onMouseEnter={() => interactive && setHover([x, y])}
                  onMouseLeave={() => setHover(null)}
                  onKeyDown={(event) => handleTileKey(event, x, y)}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (interactive && !isOccupied) onTile?.(x, y);
                  }}
                />
              );
            }),
          )}
        </div>

        {items.map((item) => {
          const cat = GARDEN_CATALOG.find((entry) => entry.type === item.type);
          const since = pomos - item.placedAtPomos;
          const stage = cat?.grows ? (since >= 6 ? 2 : since >= 2 ? 1 : 0) : 2;
          const growth = cat?.grows
            ? ` (${['sapling', 'growing', 'grown'][stage]}${stage < 2 ? ` · ${(stage === 0 ? 2 : 6) - since} more Pomodoro${(stage === 0 ? 2 : 6) - since > 1 ? 's' : ''} to grow` : ''})`
            : '';
          const point = isoCenter(item.x, item.y, rows, tile);
          const itemLabel = `${cat?.name || item.type}${growth}, column ${item.x + 1}, row ${item.y + 1}`;
          const className = cx(
            'garden-item',
            FLAT_ITEMS.has(item.type) && 'is-flat',
            interactive && 'is-interactive',
            selectedId === item.id && 'is-selected',
            !settings.reducedMotion && ['tree', 'pine', 'cherry'].includes(item.type) && 'animate-sway',
          );
          const itemStyle = {
            left: point.x,
            top: point.y,
            width: tile * (FLAT_ITEMS.has(item.type) ? 1.45 : 1.8),
            height: tile * (FLAT_ITEMS.has(item.type) ? 1.15 : 1.9),
            zIndex: 10 + item.x + item.y,
          } as React.CSSProperties;
          const content = <GardenSprite type={item.type} stage={stage} season={season} />;
          return interactive ? (
            <button
              key={item.id}
              type="button"
              className={className}
              style={itemStyle}
              aria-label={itemLabel}
              title={itemLabel}
              onClick={(event) => {
                event.stopPropagation();
                onItem?.(item.id);
              }}
            >
              {content}
            </button>
          ) : (
            <div key={item.id} className={className} style={itemStyle} aria-label={itemLabel} title={itemLabel}>
              {content}
            </div>
          );
        })}

        {interactive && garden.items.length === 0 && !placing && (
          <div className="garden-empty-hint" aria-hidden="true">
            <div>Choose a plant or decoration, then select a meadow tile.</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CreditCard({ label, value, copy, balance = false, icon }: { label: string; value: number; copy: string; balance?: boolean; icon: React.ReactNode }) {
  return (
    <div className={cx('garden-credit-card', balance && 'is-balance')}>
      <span className="garden-credit-label">{icon}{label}</span>
      <strong className="garden-credit-value">{value}</strong>
      <span className="garden-credit-copy">{copy}</span>
    </div>
  );
}

export default function GardenView() {
  const app = useApp();
  const { toast } = useUI();
  const [tab, setTab] = useState<'shop' | 'inventory'>('inventory');
  const [placing, setPlacing] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const lvl = levelInfo(app.xp);
  const { garden } = app;
  const season = currentSeason(app.settings.season);
  const inv = Object.entries(garden.inventory).filter(([, n]) => n > 0);
  const size = gardenSize(garden.land);
  const baseTile = useMemo(() => Math.max(40, Math.min(64, Math.floor(Math.min(720 / size.cols, 480 / size.rows)))), [size.cols, size.rows]);
  const tile = Math.round(baseTile * zoom);
  const focusDrops = app.sessions.reduce((total, session) => total + (session.kind === 'manual' ? 0 : dropsForSession(session.focusMin)), 0);
  const spentDrops = Math.max(0, garden.totalDrops - garden.drops);

  const onTile = (x: number, y: number) => {
    if (selected) {
      app.moveItem(selected, x, y);
      setSelected(null);
      return;
    }
    if (placing && app.placeItem(placing, x, y)) {
      if (!useApp.getState().garden.inventory[placing]) setPlacing(null);
    }
  };
  const selItem = garden.items.find((item) => item.id === selected);

  return (
    <div className="garden-page flex h-full flex-col">
      <header className="drag garden-toolbar flex shrink-0 items-center gap-4 px-6">
        <h1 className="text-[19px] font-semibold">Garden</h1>
        <span className="chip bg-sky-500/10 py-1 text-[12px] text-sky-600 dark:text-sky-300"><Droplets size={13} /> {garden.drops} water drops</span>
        <span className="chip bg-brand/10 py-1 text-[12px] text-brand"><Sprout size={13} /> Lv {lvl.level} {lvl.rank}</span>
        <span className="chip bg-black/5 py-1 text-[12px] capitalize muted dark:bg-white/10">{season}</span>
        <div className="flex-1" />
        <div className="garden-zoom-controls no-drag" aria-label="Garden zoom">
          <button type="button" className="btn-soft" aria-label="Zoom out" disabled={zoom <= 0.85} onClick={() => setZoom((value) => Math.max(0.85, +(value - 0.05).toFixed(2)))}><ZoomOut size={14} /></button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" className="btn-soft" aria-label="Zoom in" disabled={zoom >= 1.15} onClick={() => setZoom((value) => Math.min(1.15, +(value + 0.05).toFixed(2)))}><ZoomIn size={14} /></button>
        </div>
        <select value={app.settings.season} onChange={(event) => app.updateSettings({ season: event.target.value as any })} className="no-drag btn-soft h-8 px-2 text-[12px] outline-none">
          {['auto', 'spring', 'summer', 'monsoon', 'autumn', 'winter'].map((s) => <option key={s} value={s}>{s === 'auto' ? 'Season: auto' : s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </header>

      <div className="garden-layout flex-1 gap-5 overflow-hidden px-6 pb-24">
        <section className="garden-workspace">
          <div className="garden-canvas-card card flex flex-1 items-center justify-center p-0">
            <div className="garden-scene-scroll">
              <GardenScene tile={tile} placing={placing} onTile={onTile} selectedId={selected} onItem={(id) => { setPlacing(null); setSelected(id === selected ? null : id); }} />
            </div>
          </div>
          <div className="mt-3 flex min-h-8 items-center gap-3 px-1 text-[12px] muted">
            {placing ? (
              <><MousePointer2 size={14} className="text-accent" /> Placing <b className="text-black/80 dark:text-white/80">{GARDEN_CATALOG.find((c) => c.type === placing)?.name}</b>. Click any empty tile. <button className="btn-soft h-7" onClick={() => setPlacing(null)}>Done</button></>
            ) : selItem ? (
              <><MousePointer2 size={14} className="text-accent" /> Click an empty tile to move it, or <button className="btn-soft h-7" onClick={() => { app.storeItem(selItem.id); setSelected(null); }}><Archive size={13} /> Put back in inventory</button></>
            ) : (
              <><Info size={14} /> Earn 1 water drop for every ~25 minutes of focus. Trees grow as you complete more Pomodoros after planting them.</>
            )}
          </div>
        </section>

        <aside className="garden-sidebar card flex flex-col overflow-hidden">
          <div className="garden-credit-grid">
            <CreditCard label="Balance" value={garden.drops} copy="ready to spend" balance icon={<Droplets size={13} />} />
            <CreditCard label="Lifetime earned" value={garden.totalDrops} copy="includes 10 starter drops" icon={<Sprout size={13} />} />
            <CreditCard label="Focus-earned" value={focusDrops} copy="from recorded sessions" icon={<Droplets size={13} />} />
            <CreditCard label="Spent" value={spentDrops} copy="plants, décor & land" icon={<Archive size={13} />} />
          </div>
          <div className="garden-sidebar-tabs flex gap-1 border-b border-black/5 p-2 dark:border-white/10">
            <button className={cx('btn flex-1', tab === 'inventory' ? 'bg-black/[0.06] dark:bg-white/10' : 'btn-ghost')} onClick={() => setTab('inventory')}><Package size={14} /> Inventory</button>
            <button className={cx('btn flex-1', tab === 'shop' ? 'bg-black/[0.06] dark:bg-white/10' : 'btn-ghost')} onClick={() => setTab('shop')}><ShoppingBag size={14} /> Shop</button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {tab === 'inventory' ? (
              inv.length === 0 ? (
                <div className="py-10 text-center text-[12.5px] muted">Your inventory is empty.<br />Visit the shop to buy plants and decorations.</div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {inv.map(([type, n]) => {
                    const c = GARDEN_CATALOG.find((x) => x.type === type);
                    return (
                      <button key={type} onClick={() => { setSelected(null); setPlacing(placing === type ? null : type); }} className={cx('relative flex flex-col items-center rounded-xl border p-2 transition', placing === type ? 'border-accent bg-accent/5' : 'border-black/[0.06] hover:border-black/15 dark:border-white/10')}>
                        <div className="h-12 w-12 overflow-visible pt-1"><GardenSprite type={type} season={season} /></div>
                        <div className="mt-1 truncate text-[11px] font-medium">{c?.name}</div>
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-black/70 px-1.5 text-[10px] font-semibold text-white">{n}</span>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="space-y-1.5">
                <div className="mb-2 rounded-xl bg-gradient-to-r from-amber-100 to-lime-100 p-3 text-black/80 dark:from-amber-900/30 dark:to-lime-900/30 dark:text-white/80">
                  <div className="flex items-center gap-2 text-[13px] font-semibold"><MapIcon size={15} /> Expand your land</div>
                  <div className="mt-0.5 text-[11.5px] opacity-70">Current plot {size.cols}×{size.rows}. Each expansion adds a row and a column.</div>
                  <button className="btn-primary mt-2 h-7 w-full" disabled={garden.land >= MAX_LAND || garden.drops < landPrice(garden.land)} onClick={() => { if (app.buyLand()) toast({ text: 'Land expanded!', sub: 'More room for your garden', tone: 'badge' }); }}>
                    {garden.land >= MAX_LAND ? 'Maximum size reached' : <><Droplets size={12} /> {landPrice(garden.land)} · Buy land</>}
                  </button>
                </div>
                {GARDEN_CATALOG.map((c) => {
                  const locked = lvl.level < c.level;
                  const afford = garden.drops >= c.price;
                  return (
                    <div key={c.type} className={cx('flex items-center gap-3 rounded-xl border border-black/[0.05] p-2 dark:border-white/[0.07]', locked && 'opacity-55')}>
                      <div className="h-11 w-11 shrink-0 rounded-lg bg-black/[0.03] p-1 dark:bg-white/5"><GardenSprite type={c.type} season={season} /></div>
                      <div className="min-w-0 flex-1"><div className="text-[12.5px] font-medium">{c.name}</div><div className="truncate text-[11px] muted">{c.desc}</div></div>
                      {locked ? (
                        <span className="chip bg-black/5 text-[10.5px] muted dark:bg-white/10"><Lock size={10} /> Lv {c.level}</span>
                      ) : (
                        <button className={cx('btn h-7 px-2 text-[11.5px]', afford ? 'bg-sky-500 text-white hover:bg-sky-600' : 'bg-black/5 text-black/35 dark:bg-white/10 dark:text-white/35')} disabled={!afford} onClick={() => { if (app.buyItem(c.type)) toast({ text: `Bought ${c.name}`, sub: 'Added to your inventory', tone: 'xp' }); }}>
                          <Droplets size={11} /> {c.price}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="garden-sidebar-footer border-t border-black/5 px-3 py-2.5 text-[11px] dark:border-white/10">
            Lifetime total includes the 10-drop starter bonus plus drops awarded by the current session rules. Items planted: {garden.items.length}.
          </div>
        </aside>
      </div>
    </div>
  );
}
