import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, Disc3, FolderOpen, Music2, Pause, Play, Repeat, SkipBack, SkipForward, Trash2, Upload, Volume2,
} from 'lucide-react';
import { allMusicTracks, BUILT_IN_TRACKS, MUSIC_PLAYLISTS, tracksForPlaylist, useMusic, type MusicPlaylist, type MusicTrack } from '../lib/music';
import { useUI } from '../store/ui';
import { cx } from '../lib/utils';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export default function MusicLibrary() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [playlist, setPlaylist] = useState<MusicPlaylist>('lofi');
  const importedTracks = useMusic((state) => state.importedTracks);
  const currentTrackId = useMusic((state) => state.currentTrackId);
  const isPlaying = useMusic((state) => state.isPlaying);
  const loop = useMusic((state) => state.loop);
  const musicVolume = useMusic((state) => state.musicVolume);
  const currentTime = useMusic((state) => state.currentTime);
  const duration = useMusic((state) => state.duration);
  const error = useMusic((state) => state.error);
  const currentTrack = useMemo(() => allMusicTracks(importedTracks).find((track) => track.id === currentTrackId), [currentTrackId, importedTracks]);
  const visibleTracks = useMemo(() => tracksForPlaylist(playlist, importedTracks), [playlist, importedTracks]);
  const setCurrentTrack = useMusic((state) => state.setCurrentTrack);
  const setIsPlaying = useMusic((state) => state.setIsPlaying);
  const setLoop = useMusic((state) => state.setLoop);
  const setMusicVolume = useMusic((state) => state.setMusicVolume);
  const requestSeek = useMusic((state) => state.requestSeek);
  const setError = useMusic((state) => state.setError);
  const importFiles = useMusic((state) => state.importFiles);
  const removeImportedTrack = useMusic((state) => state.removeImportedTrack);
  const soundPlaying = useUI((state) => state.soundPlaying);
  const setSoundPlaying = useUI((state) => state.setSoundPlaying);
  const toast = useUI((state) => state.toast);

  const playTrack = (track: MusicTrack) => {
    if (track.id === currentTrackId) {
      const nextPlaying = !isPlaying || !soundPlaying;
      setIsPlaying(nextPlaying);
      setSoundPlaying(nextPlaying);
      return;
    }
    setCurrentTrack(track.id);
    setIsPlaying(true);
    setSoundPlaying(true);
  };

  const moveTrack = (direction: -1 | 1) => {
    const tracks = visibleTracks.length ? visibleTracks : allMusicTracks(importedTracks);
    if (!tracks.length) return;
    const index = tracks.findIndex((track) => track.id === currentTrackId);
    const next = tracks[(index + direction + tracks.length) % tracks.length] || tracks[0];
    setCurrentTrack(next.id);
    setIsPlaying(true);
    setSoundPlaying(true);
  };

  const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (!files?.length) return;
    setError(null);
    const result = await importFiles(files);
    if (result.added) {
      setPlaylist('my');
      toast({ text: `${result.added} track${result.added === 1 ? '' : 's'} added`, sub: 'Saved locally in your StudyFlow library', tone: 'info' });
    }
    if (result.errors.length) toast({ text: 'Some files were skipped', sub: result.errors[0], tone: 'warn' });
  };

  const onRemove = async (track: MusicTrack) => {
    const wasCurrent = track.id === currentTrackId;
    await removeImportedTrack(track.id);
    if (wasCurrent) setSoundPlaying(false);
  };

  return (
    <div className="space-y-3">
      <div className="seg w-fit">
        {MUSIC_PLAYLISTS.map((item) => (
          <button key={item.id} data-on={playlist === item.id} onClick={() => setPlaylist(item.id)}>{item.label}</button>
        ))}
      </div>

      <div className="space-y-1">
        {visibleTracks.length ? visibleTracks.map((track) => {
          const selected = track.id === currentTrackId;
          const playing = selected && isPlaying && soundPlaying;
          return (
            <div key={track.id} className={cx('group flex items-center gap-2 rounded-xl border px-2.5 py-2 transition', selected ? 'border-accent/30 bg-accent/[0.07]' : 'border-transparent hover:border-black/[0.07] hover:bg-black/[0.025] dark:hover:border-white/10 dark:hover:bg-white/[0.03]')}>
              <button
                aria-label={`${playing ? 'Pause' : 'Play'} ${track.title}`}
                title={playing ? 'Pause' : 'Play'}
                onClick={() => playTrack(track)}
                className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', selected ? 'bg-accent text-white' : 'bg-black/[0.05] text-black/50 hover:text-black/80 dark:bg-white/[0.08] dark:text-white/50 dark:hover:text-white')}
              >
                {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className={cx('truncate text-[12.5px]', selected && 'font-semibold')}>{track.title}</div>
                <div className="truncate text-[10.5px] text-black/45 dark:text-white/40">{track.subtitle}</div>
              </div>
              {track.source === 'imported' && (
                <button aria-label={`Remove ${track.title}`} title="Remove from My tracks" onClick={() => void onRemove(track)} className="icon-btn h-7 w-7 opacity-0 group-hover:opacity-100"><Trash2 size={13} /></button>
              )}
            </div>
          );
        }) : (
          <div className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center dark:border-white/10">
            <Music2 size={19} className="mx-auto mb-1.5 opacity-35" />
            <div className="text-[12px] font-medium">{playlist === 'my' ? 'Your tracks will appear here' : 'No tracks in this playlist yet'}</div>
            <div className="mt-1 text-[11px] text-black/45 dark:text-white/40">Import audio you legally own to listen offline.</div>
          </div>
        )}
      </div>

      <input ref={inputRef} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.oga,.flac,.aac,.webm" multiple className="hidden" onChange={onImport} />
      <button className="btn-soft w-full" onClick={() => inputRef.current?.click()}><Upload size={13} /> Import local audio</button>
      <div className="flex items-start gap-2 rounded-lg bg-black/[0.035] px-3 py-2 text-[10.5px] leading-relaxed text-black/50 dark:bg-white/[0.05] dark:text-white/45">
        <FolderOpen size={13} className="mt-0.5 shrink-0 opacity-70" />
        <span>Import multiple files you legally own. This app does not download or redistribute copyrighted soundtracks (including Interstellar); use your own licensed copies.</span>
      </div>

      {currentTrack && (
        <div className="rounded-xl border border-black/[0.07] p-3 dark:border-white/10">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent"><Disc3 size={14} /></div>
            <div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold">{currentTrack.title}</div><div className="truncate text-[10px] text-black/45 dark:text-white/40">{currentTrack.subtitle}</div></div>
          </div>
          <input aria-label="Music progress" type="range" min={0} max={Math.max(duration, 0.01)} step={0.01} value={Math.min(currentTime, duration || currentTime)} onChange={(event) => requestSeek(Number(event.target.value))} className="w-full" />
          <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-black/45 dark:text-white/40"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div>
          <div className="mt-2 flex items-center justify-center gap-1">
            <button aria-label="Previous track" title="Previous track" className="icon-btn" onClick={() => moveTrack(-1)}><SkipBack size={15} fill="currentColor" /></button>
            <button aria-label={isPlaying && soundPlaying ? 'Pause music' : 'Play music'} title={isPlaying && soundPlaying ? 'Pause music' : 'Play music'} className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white shadow-sm" onClick={() => playTrack(currentTrack)}>{isPlaying && soundPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}</button>
            <button aria-label="Next track" title="Next track" className="icon-btn" onClick={() => moveTrack(1)}><SkipForward size={15} fill="currentColor" /></button>
            <button aria-label={loop ? 'Disable loop' : 'Enable loop'} title={loop ? 'Loop on' : 'Loop off'} data-on={loop} className={cx('icon-btn ml-2', loop && 'bg-accent/10 text-accent')} onClick={() => setLoop(!loop)}><Repeat size={15} /></button>
          </div>
          <div className="mt-2 flex items-center gap-2"><Volume2 size={13} className="shrink-0 opacity-50" /><input aria-label="Music volume" type="range" min={0} max={1} step={0.01} value={musicVolume} onChange={(event) => setMusicVolume(Number(event.target.value))} className="w-full" /><span className="w-7 text-right text-[10px] tabular-nums opacity-50">{Math.round(musicVolume * 100)}</span></div>
        </div>
      )}

      {(error || importedTracks.length === 0) && (
        <div className="flex items-start gap-2 text-[10.5px] leading-relaxed text-black/45 dark:text-white/40">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          <span>{error || 'StudyFlow originals and CC0 lo-fi are included. Add your own licensed music from My tracks.'}</span>
        </div>
      )}
      <div className="text-[10px] text-black/35 dark:text-white/30">Bundled tracks: {BUILT_IN_TRACKS.length} · Imported files stay on this device.</div>
    </div>
  );
}
