import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './e2e/tests',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:5183' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ],
  webServer: {
    command: 'E2E_STUB_COMMANDS=1 VITE_GOOGLE_MAPS_API_KEY= ./node_modules/.bin/vite --port 5183',
    url: 'http://localhost:5183',
    reuseExistingServer: false
  }
})
