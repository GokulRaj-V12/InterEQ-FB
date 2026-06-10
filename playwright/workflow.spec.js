/* InterEQ ad-ops demo — test-runner entry point.
   The journey itself lives in journey.js (shared with the ElevAIte demo server).
   This wrapper keeps the recording path: video/trace/screenshots/HTML report per
   playwright.config.js, with each journey beat shown as a test.step. */

const { test } = require('@playwright/test');
const { runWorkflow } = require('./journey');

test('InterEQ ad-ops workflow — end to end', async ({ page }) => {
  const carried = await runWorkflow(page, {
    step: (name, body) => test.step(name, body)
  });
  console.log('\n=== Carried data spine ===\n' + JSON.stringify(carried, null, 2));
});
