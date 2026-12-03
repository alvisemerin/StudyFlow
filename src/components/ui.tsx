import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import { cx } from '../lib/utils';

export function Tomato({ size = 12, filled = true, color = 'rgb(var(--accent))', className = '' }: { size?: number; filled?: boolean; color?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="13.5" r="8.5" fill={filled ? color : 'none'} stroke={color} strokeWidth={filled ? 0 : 2} opacity={filled ? 1 : 0.45} />
      <path d="M12 5.2c-1.2-1.6-3-2.2-4.6-1.8 1 .9 1.9 1.6 3.2 2.1M12 5.2c1.2-1.6 3-2.2 4.6-1.8-1 .9-1.9 1.6-3.2 2.1M12 5.2V2.6" stroke="#3BA55C" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity={filled ? 1 : 0.6} />
    </svg>
  );
}

export function PomoDots({ est, done, size = 10, max = 8 }: { est: number; done: number; size?: number; max?: number }) {
  const total = Math.max(est, done);
  const shown = Math.min(total, max);
  return (
    <span className="inline-flex items-center gap-[3px]">
      {Array.from({ length: shown }).map((_, i) => (
        <Tomato key={i} size={size} filled={i < done} color={i >= est ? '#E8A23A' : undefined} />
      ))}
      {total > max && <span className="text-[10px] text-black/40 dark:text-white/40">+{total - max}</span>}
    </span>
  );
}

export function Modal({ open, onClose, children, width = 460, className = '', dark = false }: { open: boolean; onClose: () => void; children: ReactNode; width?: number; className?: string; dark?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-6 backdrop-blur-[2px] animate-fade" onMouseDown={onClose}>
      <div
        className={cx('relative max-h-full overflow-y-auto rounded-2xl p-6 shadow-2xl animate-pop', dark ? 'bg-[#1d1f22] text-white' : 'bg-white dark:bg-[#1d1f22]', className)}
        style={{ width }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="icon-btn absolute right-3 top-3" onClick={onClose}><X size={16} /></button>
        {children}
      </div>
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" className="toggle" data-on={on} onClick={() => onChange(!on)} />;
}

export function BigStat({ value, unit, label, color }: { value: ReactNode; unit?: string; label: string; color?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-1 text-center">
      <div className="text-[26px] font-semibold leading-none tabular-nums" style={{ color: color || 'rgb(var(--accent))' }}>
        {value}
        {unit && <span className="ml-0.5 text-[12px] font-medium">{unit}</span>}
      </div>
      <div className="mt-1.5 text-[11px] text-black/45 dark:text-white/40">{label}</div>
    </div>
  );
}

export function HM({ min, color }: { min: number; color?: string }) {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return (
    <span style={{ color }}>
      {h > 0 && (<>{h}<span className="mx-[1px] text-[0.5em] font-medium">h</span></>)}
      {r}<span className="ml-[1px] text-[0.5em] font-medium">m</span>
    </span>
  );
}

export function Ring({ value, size = 64, stroke = 6, color = 'rgb(var(--accent))', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeWidth={stroke} fill="none" className="text-black/[0.07] dark:text-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset .5s' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function Empty({ icon: Icon, title, sub, children }: { icon: any; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand"><Icon size={26} /></div>
      <div className="text-[14px] font-semibold">{title}</div>
      {sub && <div className="mt-1 max-w-sm text-[12.5px] muted">{sub}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
