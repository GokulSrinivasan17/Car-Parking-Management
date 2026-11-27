const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:3100',
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: 'node e2e/staticServer.js',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: true,
    timeout: 15000,
  },
});
