import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', timeout: 60_000, globalTimeout: 7 * 60_000, fullyParallel: true,
  // On Windows overlapping real windows disturb each other, so one at a time there.
  workers: process.platform === 'win32' ? 1 : 4, retries: 0,
  reporter: [['list']], outputDir: 'test-results',
});
