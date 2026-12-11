import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.VISUAL_PORT || 4182);

// webServer 只给端口，Playwright 会以该端口推导 baseURL（PLAYWRIGHT_TEST_BASE_URL），
// 测试内使用相对路径，仓库里不出现任何本机回环地址。
export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    viewport: { width: 1440, height: 900 },
    headless: true,
  },
  webServer: {
    command: `node scripts/serve-dist.mjs --port ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});