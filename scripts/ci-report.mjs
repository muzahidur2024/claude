// Collects a short report, the last 200 log lines and small screenshots in ci-out/publish.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const steps = JSON.parse(process.env.STEPS ?? '{}');
const log = (await readFile('ci-out/log.txt', 'utf8').catch(() => 'no log')).replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
const real = await readFile('ci-out/real.json', 'utf8').catch(() => 'not written');
await mkdir('ci-out/publish/shots', { recursive: true });
await cp('ci-out/shots', 'ci-out/publish/shots', { recursive: true }).catch(() => {});
const rows = Object.entries(steps).map(([k, v]) => `| ${k} | ${v.outcome} |`).join('\n');
const need = ['deps', 'logic', 'build', 'install', 'real', 'quit', 'flows', 'uninstall'];
const ok = need.every((k) => steps[k]?.outcome === 'success');
await writeFile('ci-out/publish/report.md', `# Windows: ${ok ? 'PASSED' : 'FAILED'}

Commit ${process.env.GITHUB_SHA}, run ${process.env.GITHUB_RUN_ID}, ${new Date().toISOString()}

| Step | Result |
| --- | --- |
${rows}

Real desktop check:

\`\`\`json
${real}
\`\`\`
`);
await writeFile('ci-out/publish/log.txt', log.slice(-200).join('\n'));
console.log(ok ? 'all needed steps passed' : 'something failed');
