import { useEffect, useState } from 'react';

/** Format seconds as m:ss or h:mm:ss for mission / leaderboard display. */
export function formatMissionTime(totalSec: number | null | undefined): string {
  if (totalSec == null || !Number.isFinite(totalSec)) return '—';
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Live mission clock from session start; freezes when the trail is complete. */
export function useMissionElapsed(
  startedAt: string | null | undefined,
  done: boolean,
  elapsedSec: number | null | undefined
): number | null {
  const [, tick] = useState(0);

  useEffect(() => {
    if (!startedAt || done) return;
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [startedAt, done]);

  if (done && elapsedSec != null) return elapsedSec;
  if (!startedAt) return elapsedSec ?? null;
  return Math.max(1, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
}
