/* Playwright config for the InterEQ ad-ops demo.
   Serves the whole repo on :8000 (same origin for all 5 sites) and runs the
   single end-to-end journey in playwright/workflow.spec.js.

   Handy knobs:
     npm run e2e:headed               → watch the run
     SLOWMO=400 npm run e2e:headed    → demo pacing (ms between actions)
   Leave-behind proof (every run):
     artifacts/test-output/.../video.webm → film of the whole run
     npx playwright show-report           → HTML report w/ embedded video + trace viewer
     npx playwright show-trace <trace.zip> → frame-by-frame instant replay              */

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './playwright',
  timeout: 240000,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'artifacts/report', open: 'never' }]],
  outputDir: './artifacts/test-output',
  use: {
    baseURL: 'http://localhost:8000',
    viewport: { width: 1440, height: 900 },
    // Always-on proof: a video + a scrubbable trace of every run, pass or fail.
    // This is the "slow-motion camera on the punch" — the demo is too fast to
    // watch live, so the receipts are the recording, not the human eye.
    screenshot: 'on',
    trace: 'on',
    video: 'on',
    launchOptions: {
      slowMo: process.env.SLOWMO ? Number(process.env.SLOWMO) : 0
    }
  },
  webServer: {
    command: 'python -m http.server 8000',
    port: 8000,
    reuseExistingServer: true,
    timeout: 30000
  }
});
