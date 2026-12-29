import { app, protocol, session } from 'electron';
import * as path from 'node:path';
import { readFile } from 'node:fs/promises';

export const ORIGIN = 'tokka://app';
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** Must run before app is ready. */
export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: 'tokka', privileges: { standard: true, secure: true } }]);
}

/** Pages come only from our own folder. They cannot reach the network, open windows or go elsewhere. */
export function lockDown(rendererDir: string): void {
  protocol.handle('tokka', async (req) => {
    const file = path.normalize(path.join(rendererDir, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(rendererDir + path.sep)) return new Response('no', { status: 403 });
    // Plain file reads: streaming through net.fetch now and then failed with ERR_UNEXPECTED and left a blank window.
    const body = await readFile(file).catch(() => null);
    if (!body) return new Response('not found', { status: 404 });
    return new Response(new Uint8Array(body), {
      headers: {
        'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
        'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff',
      },
    });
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
    let tries = 0;
    wc.on('did-fail-load', (_ev, code, text, url, main) => {
      if (!main || code === -3 || ++tries > 3) return;
      console.warn(`Could not load ${url}: ${text}. Trying again.`);
      setTimeout(() => { if (!wc.isDestroyed()) void wc.loadURL(url); }, 300);
    });
    wc.on('will-attach-webview', (e) => e.preventDefault());
  });
}
