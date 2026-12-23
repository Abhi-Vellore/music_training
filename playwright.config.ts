import { defineConfig, devices } from '@playwright/test';

// E2E_URL points the suite at the live site; otherwise it builds and serves locally
// under the same /music_training/ base path that GitHub Pages uses.
const remote = process.env.E2E_URL;
const baseURL = remote ?? 'http://localhost:4173/music_training/';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 7'],
        launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
      },
    },
    { name: 'iphone-webkit', use: { ...devices['iPhone 15'] } },
  ],
  webServer: remote
    ? undefined
    : {
        command: 'export BASE_PATH=/music_training/ && npm run build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173/music_training/',
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
