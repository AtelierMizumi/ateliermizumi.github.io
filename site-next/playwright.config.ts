import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e1', timeout: 60_000, workers: 1,
  use: { baseURL: 'http://127.0.0.1:4430', launchOptions: { executablePath: '/usr/bin/google-chrome-stable', args: ['--disable-gpu'] } },
  webServer: { command: 'npm run build && python3 -m http.server 4430 --bind 127.0.0.1 -d dist', port: 4430, reuseExistingServer: true, timeout: 180_000 },
});
