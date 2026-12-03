import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { FocusWallpaper } from '../lib/backgrounds';
import { cx } from '../lib/utils';
import './focus-scenes.css';

const seed = (i: number, n: number) => ((i * 37 + n * 19) % 101) / 100;

function Branch({ side, bamboo }: { side: 'left' | 'right'; bamboo: boolean }) {
  return (
    <div className={cx('scene-branch', `scene-branch-${side}`, bamboo && 'scene-bamboo-branch')}>
      <img src="./bg/leaf-branch.png" className="scene-branch-sway w-full" alt="" />
    </div>
  );
}

export default function FocusBackground({ wallpaper: b, reducedMotion, opacity = 1 }: { wallpaper: FocusWallpaper; reducedMotion: boolean; opacity?: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const hasVideo = Boolean(b.videoSrc);
  const showVideo = hasVideo && !reducedMotion && !videoFailed;
  const showSceneLayers = Boolean(b.live && !hasVideo);

  useEffect(() => {
    setVideoFailed(false);
  }, [b.id, b.videoSrc]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasVideo) return;

    const syncPlayback = () => {
      if (reducedMotion || document.hidden) {
        video.pause();
        return;
      }
      void video.play().catch(() => {
        // Autoplay can be rejected by the host; leave the poster/video frame visible.
      });
    };

    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
      video.pause();
    };
  }, [b.id, b.videoSrc, hasVideo, reducedMotion]);

  return (
    <div className={cx('focus-scenery absolute inset-0 overflow-hidden', reducedMotion && 'scenery-still')} style={{ opacity }} aria-hidden="true">
      {showVideo ? (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src={b.videoSrc}
          poster={b.src || undefined}
          muted
          loop
          playsInline
          autoPlay
          onError={() => setVideoFailed(true)}
          onCanPlay={() => { void videoRef.current?.play().catch(() => undefined); }}
        />
      ) : b.src ? (
        <img src={b.src} className={cx('h-full w-full object-cover', b.live && 'scene-photo-live')} alt="" />
      ) : b.id === 'paper' ? (
        <div className="paper-bg h-full w-full" />
      ) : (
        <div className="scene-aurora-base h-full w-full" />
      )}
      {showSceneLayers && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" data-live-scene={b.live}>
          {(b.live === 'leaves' || b.live === 'bamboo') && <>
            <Branch side="left" bamboo={b.live === 'bamboo'} /><Branch side="right" bamboo={b.live === 'bamboo'} />
            {Array.from({ length: 18 }, (_, i) => <i key={i} className={b.live === 'leaves' ? 'scene-dew' : 'scene-floating-leaf'} style={{ left: `${i % 2 ? 78 + seed(i, 3) * 20 : seed(i, 2) * 24}%`, top: `${8 + seed(i, 4) * 25}%`, animationDuration: `${b.live === 'leaves' ? 4 + seed(i, 2) * 6 : 14 + seed(i, 3) * 14}s`, animationDelay: `${-i * 1.8}s` }} />)}
          </>}
          {b.live === 'rain' && Array.from({ length: 58 }, (_, i) => <i className="scene-rain" key={i} style={{ left: `${seed(i, 2) * 100}%`, height: `${12 + seed(i, 1) * 30}px`, animationDuration: `${1.3 + seed(i, 3) * 1.8}s`, animationDelay: `${-seed(i, 5) * 5}s`, opacity: 0.1 + seed(i, 1) * 0.4 }} />)}
          {b.live === 'fireflies' && Array.from({ length: 25 }, (_, i) => <i key={i} className="scene-firefly" style={{ left: `${seed(i, 1) * 100}%`, top: `${20 + seed(i, 3) * 75}%`, animationDuration: `${6 + seed(i, 5) * 9}s`, animationDelay: `${-i}s`, ['--flight-x' as string]: `${(seed(i, 1) - .5) * 160}px` } as CSSProperties} />)}
          {b.live === 'ocean' && b.id !== 'alpine-4k' && <div className="scene-water">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ top: `${i * 10}%`, width: `${35 + seed(i, 1) * 45}%`, left: `${seed(i, 3) * 40}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${7 + seed(i, 2) * 6}s` }} />)}</div>}
          {(b.live === 'stars' || b.live === 'aurora') && <>
            {Array.from({ length: 55 }, (_, i) => <i className="scene-star" key={i} style={{ left: `${seed(i, 4) * 100}%`, top: `${seed(i, 9) * 65}%`, width: `${1 + seed(i, 1) * 2}px`, height: `${1 + seed(i, 1) * 2}px`, animationDelay: `${-i * .3}s`, animationDuration: `${3 + seed(i, 2) * 6}s` }} />)}
            <i className="scene-meteor" />
          </>}
          {b.live === 'aurora' && <><div className="scene-aurora-ribbon" /><div className="scene-aurora-ribbon scene-aurora-second" /></>}
        </div>
      )}
      <div className={cx('absolute inset-0', b.id === 'paper' ? 'bg-black/5' : 'bg-gradient-to-b from-black/10 via-transparent to-black/20')} />
    </div>
  );
}
