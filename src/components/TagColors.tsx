import { useMemo } from 'react';
import { Palette, RotateCcw, Tag } from 'lucide-react';
import { useApp } from '../store/app';
import { cx } from '../lib/utils';
import {
  DEFAULT_TAG_COLOR,
  TAG_COLOR_PALETTE,
  canonicalTagName,
  getTagColor,
  safeTagColor,
  sanitizeTagColors,
} from '../lib/tags';

/**
 * Settings editor for the optional Settings.tagColors map.
 * Insert this component in the Appearance/settings category; it owns persistence.
 */
export default function TagColors() {
  const { tasks, settings, updateSettings } = useApp();
  const tags = useMemo(() => {
    const names = new Map<string, string>();
    tasks.forEach((task) => task.tags.forEach((tag) => {
      const key = canonicalTagName(tag);
      if (key && !names.has(key)) names.set(key, key);
    }));
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  const colors = sanitizeTagColors(settings.tagColors);
  const setColor = (tag: string, color?: string) => {
    const next = { ...colors };
    const key = canonicalTagName(tag);
    const safe = safeTagColor(color);
    if (safe) next[key] = safe;
    else delete next[key];
    updateSettings({ tagColors: next });
  };
  const clearAll = () => updateSettings({ tagColors: {} });

  return (
    <section className="card p-5" aria-labelledby="tag-colours-heading">
      <div className="mb-1 flex items-center gap-2 text-[14px] font-semibold"><Palette size={16} className="text-accent" /> <span id="tag-colours-heading">Tag colours</span></div>
      <p className="mb-3 text-[11.5px] leading-relaxed muted">Choose a colour for each tag. Colours are saved by tag name and appear on task chips and the sidebar.</p>
      {tags.length === 0 ? (
        <div className="flex items-center gap-2 py-3 text-[12px] muted"><Tag size={14} /> Add a tag to a task to customise its colour.</div>
      ) : (
        <div className="divide-y divide-black/5 dark:divide-white/10">
          {tags.map((tag) => {
            const current = getTagColor(tag, colors);
            return (
              <div key={tag} className="flex items-center gap-3 py-2.5">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: current || DEFAULT_TAG_COLOR }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-[13px]">#{tag}</span>
                <div className="flex items-center gap-1.5" role="group" aria-label={`Colour for #${tag}`}>
                  {TAG_COLOR_PALETTE.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={`${swatch.name} (${swatch.value})`}
                      aria-label={`Set #${tag} to ${swatch.name}`}
                      aria-pressed={current === swatch.value}
                      onClick={() => setColor(tag, swatch.value)}
                      className={cx('h-5 w-5 rounded-full border border-black/15 transition hover:scale-110 dark:border-white/20', current === swatch.value && 'ring-2 ring-accent ring-offset-1 ring-offset-white dark:ring-offset-[#1d1f22]')}
                      style={{ backgroundColor: swatch.value }}
                    />
                  ))}
                  <label className="relative ml-1 h-6 w-6 cursor-pointer overflow-hidden rounded-md border border-black/15 bg-black/[0.04] p-0.5 dark:border-white/20 dark:bg-white/[0.06]" title={`Choose a custom colour for #${tag}`}>
                    <span className="sr-only">Choose a custom colour for #{tag}</span>
                    <input
                      type="color"
                      aria-label={`Choose a custom colour for #${tag}`}
                      value={current || DEFAULT_TAG_COLOR}
                      onChange={(event) => setColor(tag, event.target.value)}
                      className="absolute -inset-1 h-8 w-8 cursor-pointer opacity-0"
                    />
                    <span className="block h-full w-full rounded-sm" style={{ backgroundColor: current || DEFAULT_TAG_COLOR }} aria-hidden="true" />
                  </label>
                  <button
                    type="button"
                    title={`Use default colour for #${tag}`}
                    aria-label={`Reset #${tag} to the default colour`}
                    onClick={() => setColor(tag)}
                    disabled={!current}
                    className="icon-btn h-6 w-6 disabled:opacity-30"
                  ><RotateCcw size={12} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {Object.keys(colors).length > 0 && <button type="button" className="btn-ghost mt-3 h-7 px-2 text-[11.5px]" onClick={clearAll}><RotateCcw size={12} /> Reset all to default</button>}
    </section>
  );
}
