import { useEffect, useRef } from 'react';
import { getImportedAudioBlob, allMusicTracks, BUILT_IN_TRACKS, useMusic } from '../lib/music';
import { useApp } from '../store/app';
import { useTimer } from '../store/timer';
import { useUI } from '../store/ui';

function playbackMessage(error: unknown) {
  if (error instanceof DOMException && error.name === 'NotAllowedError') return 'Playback needs a click in the app window.';
  if (error instanceof Error && error.message) return error.message;
  return 'This track could not be played.';
}

/** Mount once near the root. The audio element intentionally outlives SoundMixer. */
export default function MusicEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const errorToastRef = useRef('');
  const currentTrackId = useMusic((state) => state.currentTrackId);
  const importedTracks = useMusic((state) => state.importedTracks);
  const isPlaying = useMusic((state) => state.isPlaying);
  const loop = useMusic((state) => state.loop);
  const musicVolume = useMusic((state) => state.musicVolume);
  const seekRequest = useMusic((state) => state.seekRequest);
  const masterVolume = useApp((state) => state.settings.masterVolume);
  const onlyFocus = useApp((state) => state.settings.soundsOnlyDuringFocus);
  const soundPlaying = useUI((state) => state.soundPlaying);
  const phase = useTimer((state) => state.phase);
  const timerStatus = useTimer((state) => state.status);

  const active = soundPlaying && isPlaying && (!onlyFocus || (phase === 'focus' && timerStatus === 'running'));
  const currentTrack = BUILT_IN_TRACKS.find((track) => track.id === currentTrackId) || importedTracks.find((track) => track.id === currentTrackId);

  const showError = (message: string) => {
    useMusic.getState().setError(message);
    if (errorToastRef.current !== message) {
      errorToastRef.current = message;
      useUI.getState().toast({ text: 'Music playback error', sub: message, tone: 'warn' });
    }
  };

  const play = (audio: HTMLAudioElement) => {
    if (!audio.src) return;
    const request = audio.play();
    if (request) request.catch((error) => {
      if ((error as { name?: string })?.name === 'AbortError') return;
      showError(playbackMessage(error));
      useMusic.getState().setIsPlaying(false);
    });
  };

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;
    const onTime = () => useMusic.getState().setCurrentTime(audio.currentTime || 0);
    const onMetadata = () => useMusic.getState().setDuration(audio.duration || 0);
    const onError = () => {
      if (audio.src) showError('The audio file is missing, unreadable, or unsupported.');
    };
    const onEnded = () => {
      const state = useMusic.getState();
      if (state.loop) return;
      const tracks = allMusicTracks(state.importedTracks);
      const index = tracks.findIndex((track) => track.id === state.currentTrackId);
      const next = index >= 0 ? tracks[index + 1] : undefined;
      if (next) {
        state.setCurrentTrack(next.id);
        state.setIsPlaying(true);
      } else {
        state.setIsPlaying(false);
        state.setCurrentTime(0);
      }
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMetadata);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMetadata);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const track = currentTrack;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    useMusic.getState().setCurrentTime(0);
    useMusic.getState().setDuration(0);
    if (!track) return () => undefined;

    const load = async () => {
      try {
        let source = track.src;
        if (track.source === 'imported' && track.fileId) {
          const blob = await getImportedAudioBlob(track.fileId);
          if (!blob) throw new Error('The saved file is no longer available. Remove it and import it again.');
          objectUrl = URL.createObjectURL(blob);
          source = objectUrl;
        }
        if (cancelled || !source) return;
        audio.src = source;
        audio.load();
        const state = useMusic.getState();
        const ui = useUI.getState();
        const shouldPlay = state.isPlaying && ui.soundPlaying && (!useApp.getState().settings.soundsOnlyDuringFocus || (useTimer.getState().phase === 'focus' && useTimer.getState().status === 'running'));
        if (shouldPlay) play(audio);
      } catch (error) {
        if (!cancelled) {
          showError(error instanceof Error ? error.message : 'This track could not be loaded.');
          useMusic.getState().setIsPlaying(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
      audio.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentTrackId, currentTrack?.src, currentTrack?.fileId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = loop;
  }, [loop]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.min(1, Math.max(0, masterVolume * musicVolume));
  }, [masterVolume, musicVolume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrackId) return;
    if (active) play(audio);
    else audio.pause();
  }, [active, currentTrackId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekRequest === null || !Number.isFinite(seekRequest)) return;
    try {
      audio.currentTime = Math.min(Math.max(0, seekRequest), audio.duration || seekRequest);
      useMusic.getState().setCurrentTime(audio.currentTime);
    } catch (error) {
      showError(playbackMessage(error));
    } finally {
      useMusic.getState().clearSeekRequest();
    }
  }, [seekRequest]);

  return null;
}
