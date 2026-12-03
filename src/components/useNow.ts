import { useEffect, useState } from 'react';

/** Re-render every `ms` milliseconds (0 disables). */
export function useNow(ms: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!ms) return;
    const iv = window.setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(iv);
  }, [ms]);
  return now;
}
