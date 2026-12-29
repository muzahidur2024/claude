import type { Data, Licence, Mood, Outfit, Settings } from './types.ts';

export const DAY = 86_400_000;
export const TRIAL_DAYS = 7;
export const RECHECK_DAYS = 14;
export const GRACE_DAYS = 30;
const VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';

export interface Plan { kind: 'trial' | 'free' | 'paid'; daysLeft: number }

export function planFor(d: Data, now: number): Plan {
  const t = Math.max(now, d.lastSeen);
  if (d.licence && !graceOver(d.licence, now)) return { kind: 'paid', daysLeft: 0 };
  const left = d.trialStart + TRIAL_DAYS * DAY - t;
  return left > 0 ? { kind: 'trial', daysLeft: Math.ceil(left / DAY) } : { kind: 'free', daysLeft: 0 };
}

export const graceOver = (l: Licence, now: number): boolean =>
  l.offlineSince !== undefined && now - l.offlineSince >= GRACE_DAYS * DAY;
export const needsRecheck = (l: Licence, now: number): boolean => now - l.checkedAt >= RECHECK_DAYS * DAY;

export const moodFor = (s: Settings, p: Plan): Mood => (p.kind === 'free' ? 'gentle' : s.mood);
export const outfitFor = (s: Settings, p: Plan): Outfit => (p.kind === 'free' ? 'none' : s.outfit);

export type CheckResult = 'valid' | 'invalid' | 'refunded' | 'offline';
export type Post = (url: string, body: URLSearchParams) => Promise<{ status: number; json: unknown }>;

export async function checkLicence(post: Post, productId: string, key: string, recheck: boolean): Promise<CheckResult> {
  const body = new URLSearchParams({ product_id: productId, license_key: key });
  if (recheck) body.set('increment_uses_count', 'false');
  let res: { status: number; json: unknown };
  try { res = await post(VERIFY_URL, body); } catch { return 'offline'; }
  if (res.status >= 500 || res.status === 429 || res.status === 408) return 'offline';
  const j = res.json as { success?: unknown; purchase?: Record<string, unknown> } | null;
  if (!j || typeof j !== 'object' || typeof j.success !== 'boolean') return 'offline';
  if (!j.success || !j.purchase) return 'invalid';
  if (j.purchase.refunded === true || j.purchase.chargebacked === true) return 'refunded';
  return 'valid';
}

/** Store the outcome of a check. A clear "no" removes the licence; no connection starts the grace period. */
export function applyCheck(d: Data, key: string, result: CheckResult, now: number): void {
  if (result === 'valid') d.licence = { key, checkedAt: now };
  else if (result !== 'offline') delete d.licence;
  else if (d.licence && d.licence.offlineSince === undefined) d.licence.offlineSince = now;
}
