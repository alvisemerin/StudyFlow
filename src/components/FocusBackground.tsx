import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { wallpaperMotionPaused, type FocusWallpaper } from '../lib/backgrounds';
import { cx } from '../lib/utils';
import './focus-scenes.css';

const seed = (i: number, n: number) => ((i * 37 + n * 19) % 101) / 100;
type VideoState = 'loading' | 'playing' | 'paused' | 'blocked' | 'failed';

function Branch({ side, bamboo }: { side: 'left' | 'right'; bamboo: boolean }) {
  return (
    <div className={cx('scene-branch', `scene-branch-${side}`, bamboo && 'scene-bamboo-branch')}>
      <img src="./bg/leaf-branch.png" className="scene-branch-sway w-full" alt="" />
    </div>
  );
}

function LiveVideo({ wallpaper, hidden, onState }: {
  wallpaper: FocusWallpaper;
  hidden: boolean;
  onState: (state: VideoState) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let active = true;
    if (hidden) {
      video.pause();
      onState('paused');
    } else {
      void video.play().catch((error: DOMException) => {
        // Switching scenes or pausing can interrupt a pending play request.
        if (active && error?.name !== 'AbortError') onState('blocked');
      });
    }
    return () => { active = false; video.pause(); };
  }, [hidden, onState]);

  return (
    <video
      ref={videoRef}
      className="h-full w-full object-cover"
      src={wallpaper.videoSrc}
      poster={wallpaper.src || undefined}
      data-wallpaper-id={wallpaper.id}
      muted
      loop
      playsInline
      preload="auto"
      onPlaying={() => onState('playing')}
      onPause={() => onState('paused')}
      onWaiting={() => onState(hidden ? 'paused' : 'loading')}
      onError={() => onState('failed')}
    />
  );
}

interface BackgroundProps {
  wallpaper: FocusWallpaper;
  reducedMotion: boolean;
  opacity?: number;
  onEnableMotion?: () => void;
}

/** Key the entire scene, not just the media element, so a failed or paused old
 * clip cannot hide the newly selected wallpaper for a render. */
export default function FocusBackground(props: BackgroundProps) {
  return <BackgroundScene key={`${props.wallpaper.id}:${props.wallpaper.videoSrc || ''}`} {...props} />;
}

function BackgroundScene({ wallpaper: b, reducedMotion, opacity = 1, onEnableMotion }: BackgroundProps) {
  const [videoState, setVideoState] = useState<VideoState>('loading');
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState(document.hidden);
  const [systemReducedMotion, setSystemReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncVisibility = () => setHidden(document.hidden);
    const syncPreference = () => setSystemReducedMotion(query.matches);
    document.addEventListener('visibilitychange', syncVisibility);
    query.addEventListener('change', syncPreference);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      query.removeEventListener('change', syncPreference);
    };
  }, []);

  const hasVideo = Boolean(b.videoSrc);
  const motionPreferencePaused = reducedMotion || systemReducedMotion;
  const motionPaused = wallpaperMotionPaused(reducedMotion, systemReducedMotion, hidden);
  const showVideo = hasVideo && !motionPreferencePaused && videoState !== 'failed';
  const showSceneLayers = Boolean(b.live && !hasVideo);
  const retry = () => { setVideoState('loading'); setAttempt((value) => value + 1); };
  const live = hasVideo || Boolean(b.live);
  const status = !live ? 'Still wallpaper'
    : motionPreferencePaused ? systemReducedMotion ? 'Motion paused by system · still image' : 'Motion paused · still image'
    : hasVideo ? videoState === 'failed' ? 'Video unavailable · still image'
      : hidden ? 'Video paused while hidden'
      : videoState === 'playing' ? 'Live video · playing'
      : videoState === 'blocked' ? 'Playback blocked · tap Retry'
      : videoState === 'paused' ? 'Live video · paused' : 'Loading live video…'
    : hidden ? 'Animated scene · paused while hidden' : 'Animated scene · playing';

  return (
    <>
      <div
        className={cx('focus-scenery absolute inset-0 overflow-hidden', motionPaused && 'scenery-still')}
        style={{ opacity }}
        aria-hidden="true"
        data-wallpaper-id={b.id}
        data-motion-paused={motionPaused}
      >
        {showVideo ? (
          <LiveVideo key={attempt} wallpaper={b} hidden={hidden} onState={setVideoState} />
        ) : b.src ? (
          <img src={b.src} className={cx('h-full w-full object-cover', showSceneLayers && 'scene-photo-live')} alt="" />
        ) : b.id === 'paper' ? (
          <div className="paper-bg h-full w-full" />
        ) : (
          <div className="scene-aurora-base h-full w-full" />
        )}
        {showSceneLayers && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" data-live-scene={b.live}>
            {(b.live === 'leaves' || b.live === 'bamboo') && (
              <>
                <Branch side="left" bamboo={b.live === 'bamboo'} />
                <Branch side="right" bamboo={b.live === 'bamboo'} />
                {Array.from({ length: 18 }, (_, i) => (
                  <i key={i} className={b.live === 'leaves' ? 'scene-dew' : 'scene-floating-leaf'} style={{
                    left: `${i % 2 ? 78 + seed(i, 3) * 20 : seed(i, 2) * 24}%`,
                    top: `${8 + seed(i, 4) * 25}%`,
                    animationDuration: `${b.live === 'leaves' ? 4 + seed(i, 2) * 6 : 14 + seed(i, 3) * 14}s`,
                    animationDelay: `${-i * 1.8}s`,
                  }} />
                ))}
              </>
            )}
            {b.live === 'fireflies' && Array.from({ length: 25 }, (_, i) => (
              <i key={i} className="scene-firefly" style={{
                left: `${seed(i, 1) * 100}%`, top: `${20 + seed(i, 3) * 75}%`,
                animationDuration: `${6 + seed(i, 5) * 9}s`, animationDelay: `${-i}s`,
                ['--flight-x' as string]: `${(seed(i, 1) - .5) * 160}px`,
              } as CSSProperties} />
            ))}
          </div>
        )}
        <div className={cx('absolute inset-0', b.id === 'paper' ? 'bg-black/5' : 'bg-gradient-to-b from-black/10 via-transparent to-black/20')} />
      </div>
      <div className="absolute left-14 top-3 z-20 flex max-w-[60%] items-center gap-2 rounded-lg bg-black/35 px-2.5 py-1.5 text-[10px] text-white/80 backdrop-blur-md" data-testid="wallpaper-status" role="status">
        <span className="truncate">{b.name} · {status}</span>
        {live && reducedMotion && !systemReducedMotion && onEnableMotion && (
          <button onClick={onEnableMotion} className="shrink-0 rounded bg-white/15 px-2 py-1 font-medium hover:bg-white/25">Enable motion</button>
        )}
        {hasVideo && !motionPreferencePaused && (videoState === 'failed' || videoState === 'blocked') && (
          <button onClick={retry} className="shrink-0 rounded bg-white/15 px-2 py-1 font-medium hover:bg-white/25">Retry video</button>
        )}
      </div>
    </>
  );
}
