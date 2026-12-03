import { Award, Droplets, Info, AlertTriangle } from 'lucide-react';
import { useUI } from '../store/ui';

export default function Toasts() {
  const { toasts, dismiss } = useUI();
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[320px] flex-col gap-2">
      {toasts.map((t) => {
        const Icon = t.tone === 'badge' ? Award : t.tone === 'xp' ? Droplets : t.tone === 'warn' ? AlertTriangle : Info;
        const color = t.tone === 'badge' ? '#E8A23A' : t.tone === 'xp' ? '#22A06B' : t.tone === 'warn' ? '#E8A23A' : '#2F8FE0';
        return (
          <div key={t.id} onClick={() => dismiss(t.id)} className="card pointer-events-auto flex cursor-pointer items-start gap-3 p-3 animate-slideUp">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: color + '1a', color }}><Icon size={16} /></div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold">{t.text}</div>
              {t.sub && <div className="mt-0.5 text-[12px] muted">{t.sub}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
