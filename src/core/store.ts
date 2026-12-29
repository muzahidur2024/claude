import * as fs from 'node:fs';
import * as path from 'node:path';
import { freshData, parseData } from './data.ts';
import type { Data } from './types.ts';

/** One JSON file. Writes go to a temp file first; the last good file is kept as .bak. */
export class Store {
  readonly file: string;
  readonly backup: string;
  loadedFrom: 'file' | 'backup' | 'fresh' = 'fresh';

  constructor(dir: string) {
    fs.mkdirSync(dir, { recursive: true });
    this.file = path.join(dir, 'tokka.json');
    this.backup = `${this.file}.bak`;
  }

  private read(file: string, now: number): Data | null {
    try { return parseData(JSON.parse(fs.readFileSync(file, 'utf8')), now); } catch { return null; }
  }

  load(now: number): Data {
    const main = this.read(this.file, now);
    if (main) { this.loadedFrom = 'file'; return main; }
    if (fs.existsSync(this.file)) {
      // Keep the broken file for rescue instead of overwriting it.
      try { fs.renameSync(this.file, `${this.file}.broken`); } catch { /* best effort */ }
    }
    const old = this.read(this.backup, now);
    if (old) { this.loadedFrom = 'backup'; return old; }
    this.loadedFrom = 'fresh';
    return freshData(now);
  }

  save(data: Data): void {
    const tmp = `${this.file}.tmp`;
    const fd = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(fd, JSON.stringify(data, null, 2));
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    if (fs.existsSync(this.file)) {
      try { fs.copyFileSync(this.file, this.backup); } catch { /* the main write matters more */ }
    }
    fs.renameSync(tmp, this.file);
  }

  erase(): void {
    for (const f of [this.file, this.backup, `${this.file}.tmp`, `${this.file}.broken`]) fs.rmSync(f, { force: true });
  }
}
