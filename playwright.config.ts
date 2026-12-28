import { defineConfig } from '@playwright/test';
// Runs against the production build, in the installed Chrome so that WebGL uses the real graphics card.
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60000, fullyParallel: true, workers: 3, reporter: 'list',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', viewport: { width: 1440, height: 860 }, locale: 'en-US', launchOptions: { args: process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] : [] } },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
});
