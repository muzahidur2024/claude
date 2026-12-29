// Starts and quits the app 40 times, without any test tool attached. Every process must end, with its data saved.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const exe = process.env.TOKKA_EXE;
let left = 40, slowest = 0; const bad = [];
const one = () => new Promise((done) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'tokka-quit-')), t = Date.now();
  const p = spawn(exe, ['--tokka-test', '--tokka-quit', `--tokka-data=${dir}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], { stdio: 'ignore' });
  const stuck = setTimeout(() => { bad.push('still running after 15 s'); p.kill('SIGKILL'); }, 15_000);
  p.on('exit', () => {
    clearTimeout(stuck);
    const ms = Date.now() - t;
    slowest = Math.max(slowest, ms);
    if (ms < 1400) bad.push(`ended early after ${ms} ms`);
    if (!existsSync(path.join(dir, 'tokka.json'))) bad.push('no data file');
    done();
  });
});
await Promise.all([1, 2, 3, 4].map(async () => { while (left-- > 0) await one(); }));
console.log(`quits: 40, slowest ${slowest} ms with the 1.5 s wait, problems: ${bad.length ? bad.join('; ') : 'none'}`);
process.exit(bad.length ? 1 : 0);
