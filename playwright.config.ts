import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const harnessPort = 4174;
// 本地默认根路径；GitHub Actions 上构建 base 为 /poem/，CI 侧用 PW_BASE_PATH=/poem/ 覆盖
const basePath = process.env.PW_BASE_PATH ?? '/';
const appUrl = `http://127.0.0.1:${port}${basePath}`;
const harnessUrl = `http://127.0.0.1:${harnessPort}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: /pet\/.*\.spec\.ts$/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // IndexedDB 有状态，串行执行避免互相污染
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'test-results/pet' }],
  ],
  outputDir: 'test-results/pet',
  use: {
    baseURL: appUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // 用系统 Google Chrome（Chromium 内核），避免 CI/本机重复下载 194MB 浏览器包
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
      testIgnore: /pet\/(assets|visual-matrix|motion)\.spec\.ts/,
    },
    {
      // 视觉资产预览页（独立 Vite harness，不进生产入口）
      name: 'harness',
      use: { ...devices['Desktop Chrome'], channel: 'chrome', baseURL: harnessUrl },
      testMatch: /pet\/(assets|visual-matrix|motion)\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: `vite build && vite preview --port ${port} --strictPort`,
      url: appUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: `vite build --config vite.harness.config.ts && vite preview --config vite.harness.config.ts --port ${harnessPort} --strictPort`,
      url: harnessUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
