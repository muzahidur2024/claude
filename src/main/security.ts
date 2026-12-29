import { app, net, protocol, session } from 'electron';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ORIGIN = 'tokka://app';
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** Must run before app is ready. */
export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: 'tokka', privileges: { standard: true, secure: true } }]);
}

/** Pages come only from our own folder. They cannot reach the network, open windows or go elsewhere. */
export function lockDown(rendererDir: string): void {
  protocol.handle('tokka', async (req) => {
    const file = path.normalize(path.join(rendererDir, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(rendererDir + path.sep)) return new Response('no', { status: 403 });
    const res = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(res.headers);
    headers.set('Content-Security-Policy', CSP);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(res.body, { status: res.status, headers });
  });
  const s = session.defaultSession;
  // Otherwise Chromium downloads spelling dictionaries by itself.
  s.setSpellCheckerLanguages([]);
  s.setSpellCheckerEnabled(false);
  s.setPermissionRequestHandler((_wc, _p, done) => done(false));
  s.setPermissionCheckHandler(() => false);
  app.on('web-contents-created', (_e, wc) => {
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    wc.on('will-navigate', (e) => e.preventDefault());
    wc.on('will-attach-webview', (e) => e.preventDefault());
  });
}
