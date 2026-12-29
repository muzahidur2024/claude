import { createRequire } from 'node:module';

/** Asks Windows whether a full-screen app or presentation is running. Null when it cannot tell. */
let query: ((out: number[]) => number) | null = null;
let failure = process.platform === 'win32' ? '' : 'not Windows';

if (process.platform === 'win32') {
  try {
    // Loaded here, so that a broken library costs only this feature, never the whole app.
    const koffi = createRequire(__filename)('koffi') as typeof import('koffi');
    query = koffi.load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)') as unknown as typeof query;
  } catch (e) { failure = String(e); }
}

export function notificationState(): number | null {
  if (!query) return null;
  try {
    const out = [0];
    return query(out) === 0 ? out[0]! : null;
  } catch (e) { failure = String(e); query = null; return null; }
}
export const fullscreenProblem = (): string => failure;
