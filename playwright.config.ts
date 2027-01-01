import { defineConfig } from '@playwright/test';
const PORT = 4173;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 150_000, // a software-drawn frame takes about a second, so a played level needs room
  fullyParallel: true,
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:' + PORT + '/',
    launchOptions: { executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite preview --port ' + PORT + ' --strictPort',
    url: 'http://localhost:' + PORT + '/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
