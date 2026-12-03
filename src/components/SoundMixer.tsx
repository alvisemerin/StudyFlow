import { useState } from 'react';
import { CloudRain, CloudLightning, Trees, Bird, Waves, Wind, Moon, Flame, Coffee, Library, Keyboard, AudioLines, Radio, Music2, Brain, Play, Pause, X, Save, Volume2, Trash2 } from 'lucide-react';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { SOUNDS } from '../lib/audio';
import { cx } from '../lib/utils';
import { Toggle } from './ui';
import MusicLibrary from './MusicLibrary';

const ICONS: Record<string, any> = {
  rain: CloudRain, thunder: CloudLightning, forest: Trees, birds: Bird, ocean: Waves, wind: Wind, crickets: Moon,
  fire: Flame, cafe: Coffee, library: Library, keyboard: Keyboard, white: AudioLines, pink: Radio, brown: AudioLines, lofi: Music2, binaural: Brain,
};

type MixerTab = 'ambient' | 'music';

export default function SoundMixer() {
  const { soundOpen, setSoundOpen, soundPlaying, setSoundPlaying, focusOpen } = useUI();
  const { settings, updateSettings } = useApp();
  const [presetName, setPresetName] = useState('');
  const [tab, setTab] = useState<MixerTab>('ambient');
  if (!soundOpen) return null;
  const mix = settings.mix;
  const setVol = (id: string, v: number) => {
    const next = { ...mix, [id]: v };
    if (v <= 0) delete next[id];
    updateSettings({ mix: next });
    if (v > 0 && !soundPlaying) setSoundPlaying(true);
  };
  const active = Object.keys(mix).filter((k) => mix[k] > 0).length;
  const groups = ['Nature', 'Places', 'Noise', 'Focus'] as const;
  const dark = focusOpen;

  return (
    <div className="fixed inset-0 z-[90]" onMouseDown={() => setSoundOpen(false)}>
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className={cx('absolute bottom-20 left-1/2 flex max-h-[78vh] w-[560px] -translate-x-1/2 flex-col overflow-hidden rounded-2xl shadow-2xl animate-pop',
          dark ? 'dark bg-[#1b1c1f]/95 text-white ring-1 ring-white/10 backdrop-blur-xl' : 'bg-white ring-1 ring-black/5 dark:bg-[#1d1f22] dark:ring-white/10')}
      >
        <div className="flex items-center gap-3 border-b border-black/5 px-5 py-3.5 dark:border-white/10" style={dark ? { borderColor: 'rgba(255,255,255,.08)' } : {}}>
          <button onClick={() => setSoundPlaying(!soundPlaying)} className={cx('flex h-9 w-9 items-center justify-center rounded-full transition', soundPlaying ? 'bg-accent text-white' : dark ? 'bg-white/10' : 'bg-black/5 dark:bg-white/10')} title="Play / pause (M)">
            {soundPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold">{tab === 'ambient' ? 'Ambient Sound Mixer' : 'Music Library'}</div>
            <div className={cx('truncate text-[11.5px]', dark ? 'text-white/50' : 'muted')}>
              {tab === 'ambient' ? (active ? `${active} sound${active > 1 ? 's' : ''} in your mix` : 'Pick sounds to blend') : 'Lo-fi and space ambient · offline playback'} · {soundPlaying ? 'on' : 'off'}
            </div>
          </div>
          <Volume2 size={15} className="opacity-50" />
          <input aria-label="Master volume" type="range" min={0} max={1} step={0.01} value={settings.masterVolume} onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })} className="w-24" />
          <button className={cx('icon-btn', dark && 'text-white/60 hover:bg-white/10 hover:text-white')} onClick={() => setSoundOpen(false)}><X size={16} /></button>
        </div>

        <div className="border-b border-black/5 px-5 pt-3 dark:border-white/10" style={dark ? { borderColor: 'rgba(255,255,255,.08)' } : {}}>
          <div className="seg w-fit">
            <button data-on={tab === 'ambient'} onClick={() => setTab('ambient')}>Ambient</button>
            <button data-on={tab === 'music'} onClick={() => setTab('music')}>Music</button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-3">
          {tab === 'music' ? <MusicLibrary /> : (
            <>
              <div className={cx('label mb-1.5', dark && '!text-white/40')}>Presets</div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {settings.soundPresets.map((p, i) => (
                  <span key={p.name + i} className={cx('group chip cursor-pointer border py-1 pl-2.5 pr-1.5', dark ? 'border-white/15 text-white/80 hover:bg-white/10' : 'border-black/10 text-black/65 hover:bg-black/5 dark:border-white/10 dark:text-white/65')}
                    onClick={() => { updateSettings({ mix: { ...p.mix } }); setSoundPlaying(true); }}>
                    {p.name}
                    <button className="hidden opacity-50 hover:opacity-100 group-hover:inline" onClick={(e) => { e.stopPropagation(); updateSettings({ soundPresets: settings.soundPresets.filter((_, j) => j !== i) }); }}><Trash2 size={10} /></button>
                  </span>
                ))}
              </div>

              {groups.map((g) => (
                <div key={g} className="mb-3">
                  <div className={cx('label mb-1.5', dark && '!text-white/40')}>{g}</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    {SOUNDS.filter((s) => s.group === g).map((s) => {
                      const Icon = ICONS[s.id] || AudioLines;
                      const v = mix[s.id] || 0;
                      return (
                        <div key={s.id} className="flex items-center gap-2.5 py-1">
                          <button onClick={() => setVol(s.id, v > 0 ? 0 : 0.5)}
                            className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition', v > 0 ? 'bg-accent/15 text-accent' : dark ? 'bg-white/5 text-white/45 hover:text-white/80' : 'bg-black/[0.04] text-black/40 hover:text-black/70 dark:bg-white/5 dark:text-white/40')}>
                            <Icon size={15} />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className={cx('truncate text-[12px]', v > 0 ? 'font-medium' : dark ? 'text-white/60' : 'text-black/60 dark:text-white/60')}>{s.name}</div>
                            <input type="range" min={0} max={1} step={0.01} value={v} onChange={(e) => setVol(s.id, Number(e.target.value))} className="w-full" />
                          </div>
                          <span className="w-7 text-right text-[10.5px] tabular-nums opacity-50">{Math.round(v * 100)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className={cx('rounded-lg px-3 py-2 text-[11px]', dark ? 'bg-white/5 text-white/45' : 'bg-black/[0.03] text-black/45 dark:bg-white/5 dark:text-white/45')}>
                Binaural tones work best with headphones. Effects on focus vary from person to person, so treat them as a background texture, not a guaranteed boost.
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-black/5 px-5 py-3 dark:border-white/10" style={dark ? { borderColor: 'rgba(255,255,255,.08)' } : {}}>
          <label className={cx('flex flex-1 items-center gap-2 text-[12px]', dark ? 'text-white/60' : 'muted')}>
            <Toggle on={settings.soundsOnlyDuringFocus} onChange={(v) => updateSettings({ soundsOnlyDuringFocus: v })} /> Play only while focusing
          </label>
          {tab === 'ambient' && <>
            <input value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="Preset name" className={cx('input h-8 w-36 py-1', dark && '!border-white/10 !bg-white/5 !text-white')} />
            <button className="btn-soft h-8" disabled={!presetName.trim() || !active}
              onClick={() => { updateSettings({ soundPresets: [...settings.soundPresets, { name: presetName.trim(), mix: { ...mix } }] }); setPresetName(''); }}>
              <Save size={13} /> Save
            </button>
            <button className="btn-ghost h-8" onClick={() => updateSettings({ mix: {} })}>Clear</button>
          </>}
        </div>
      </div>
    </div>
  );
}
