import type { Settings } from './types.ts';

export interface Surroundings {
  /** SHQueryUserNotificationState result, or null if unknown. */
  notificationState: number | null;
  locked: boolean;
  idleSeconds: number;
  hidden: boolean;
}

export const IDLE_LIMIT_S = 5 * 60;

/** 1 = nobody at the desk, 2 = busy full-screen app, 3 = Direct3D full screen, 4 = presentation. */
export const isFullScreen = (state: number | null): boolean => state !== null && state >= 1 && state <= 4;

const minutes = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

export function inQuietHours(q: Settings['quiet'], now: number): boolean {
  if (!q.on || q.from === q.to) return false;
  const d = new Date(now), m = d.getHours() * 60 + d.getMinutes();
  const from = minutes(q.from), to = minutes(q.to);
  return from < to ? m >= from && m < to : m >= from || m < to;
}

export type SilenceReason = 'full-screen' | 'locked' | 'idle' | 'quiet-hours' | 'hidden' | null;

export function silenceReason(s: Surroundings, settings: Settings, now: number): SilenceReason {
  if (s.hidden) return 'hidden';
  if (s.locked) return 'locked';
  if (isFullScreen(s.notificationState)) return 'full-screen';
  if (s.idleSeconds >= IDLE_LIMIT_S) return 'idle';
  if (inQuietHours(settings.quiet, now)) return 'quiet-hours';
  return null;
}
