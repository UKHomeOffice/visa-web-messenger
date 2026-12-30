const { defineConfig, devices } = require('@playwright/test');
const { defineBddConfig } = require('playwright-bdd');

const port = Number(process.env.PLAYWRIGHT_PORT || 3000);
const baseURL = 'https://ukvi-visa.internal.uat.sas-notprod.homeoffice.gov.uk/';
const testDir = defineBddConfig({
  features: 'e2e-bdd/features/**/*.feature',
  steps: 'e2e-bdd/steps/**/*.js',
  outputDir: '.features-gen'
});

export default defineConfig({
  testDir,
  timeout: 80_000,
  expect: {
    timeout: 6000,
  },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    viewport: null,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
    headless: !!process.env.CI,
  },

  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
      command: 'yarn dev',
      port,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    },

  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: {
          args: ['--start-maximized'],
        },
        video: 'on', //Options => 'on', 'off', 'retain-on-failure' or 'on-first-retry'
        screenshot: 'on', //Options => 'on', 'off', 'only-on-failure' or 'on-first-retry'
      },
    }
  ],
});