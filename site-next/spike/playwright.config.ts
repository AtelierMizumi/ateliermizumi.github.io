import { defineConfig } from '@playwright/test';
const launchOptions = {
  executablePath: '/usr/bin/google-chrome-stable',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
         '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
};
export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  workers: 1,
  use: { launchOptions },
  projects: [
    { name: 'persist',  use: { baseURL: 'http://127.0.0.1:4391' } },
    { name: 'recreate', use: { baseURL: 'http://127.0.0.1:4392' } },
  ],
  webServer: [
    { command: 'python3 -m http.server 4391 --bind 127.0.0.1 -d dist-persist', port: 4391, reuseExistingServer: true },
    { command: 'python3 -m http.server 4392 --bind 127.0.0.1 -d dist-recreate', port: 4392, reuseExistingServer: true },
  ],
});
