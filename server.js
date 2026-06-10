/* ElevAIte — the demo trigger listener.

   Static-serves the WHOLE repo on :8000 (same origin as `npm run e2e` expects) and
   listens for the Teams clone's trigger:

     POST /trigger  { message }  → banner in the terminal + headed Playwright run
     GET  /status                → { state: idle|running|done|error, runId, currentStep, result, error }

   The headed run uses the raw Playwright library (NOT the test runner): slowMo 1200,
   maximized window, true 100% zoom, no video/trace recording. The journey itself is
   playwright/journey.js — the same code `npm run e2e` records.

   ⚠ Do NOT run `python -m http.server 8000` (npm run serve) at the same time —
   this server IS the :8000 server during the demo.                                  */

const path = require('path');
const express = require('express');
const { chromium } = require('@playwright/test');   // library mode — no runner
const { runWorkflow, seed } = require('./playwright/journey');

const PORT = 8000;
const TEAMS_URL = `http://localhost:${PORT}/sites/teams/`;

/* ---------------- run state (what GET /status reports) ---------------- */

const run = {
  state: 'idle',        // idle | running | done | error
  runId: 0,
  currentStep: null,
  result: null,
  error: null
};

/* ---------------- terminal voice ---------------- */

const line = '═'.repeat(64);

function banner(caseId, cid, message) {
  console.log('\n' + line);
  console.log('  ⚡ TRIGGER RECEIVED FROM SARAH WOODS');
  console.log(`     Blue case ${caseId} · CID ${cid}`);
  console.log(`     “${message.length > 90 ? message.slice(0, 90) + '…' : message}”`);
  console.log('     ElevAIte is launching the headed run (slowMo 1200, maximized, 100% zoom)');
  console.log(line + '\n');
}

/* ---------------- the headed run ---------------- */

async function launchRun(message) {
  run.state = 'running';
  run.runId += 1;
  run.currentStep = 'Launching browser';
  run.result = null;
  run.error = null;

  const startedAt = Date.now();
  let browser;
  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 1200,
      args: ['--start-maximized', '--force-device-scale-factor=1']
    });
    // viewport:null = use the real (maximized) window size; no recording in library mode
    const context = await browser.newContext({
      viewport: null,
      baseURL: `http://localhost:${PORT}`
    });
    const page = await context.newPage();

    let stepNo = 0;
    const carried = await runWorkflow(page, {
      step: async (name, body) => {
        stepNo += 1;
        run.currentStep = name;
        console.log(`  [ElevAIte ${String(stepNo).padStart(2, '0')}] → ${name}`);
        await body();
      }
    });

    run.result = {
      triggerMessage: message,
      blueCaseId: seed.salesforce.blueCaseId,
      closeCaseId: seed.salesforce.closeCaseId,
      finalStatus: seed.salesforce.finalStatus,
      cid: carried.cid,
      relatedCaseId: carried.relatedCaseId,
      mockupLinkVideo: carried.mockupLinkVideo,
      mockupLinkCarousel: carried.mockupLinkCarousel,
      destinationUrl: carried.destinationUrl,
      durationSec: Math.round((Date.now() - startedAt) / 1000)
    };
    run.state = 'done';
    console.log('\n' + line);
    console.log('  ✅ ELEVAITE RUN COMPLETE in ' + run.result.durationSec + 's');
    console.log(`     Related case ${run.result.relatedCaseId} raised · blue case → "${seed.salesforce.finalStatus}" · ${seed.salesforce.closeCaseId} closed`);
    console.log(`     Video mockup:    ${run.result.mockupLinkVideo}`);
    console.log(`     Carousel mockup: ${run.result.mockupLinkCarousel}`);
    console.log('     Reply posted back into the Teams chat.');
    console.log(line + '\n');
  } catch (err) {
    run.error = { step: run.currentStep, message: err.message };
    run.state = 'error';
    console.error('\n' + line);
    console.error(`  ❌ ELEVAITE RUN FAILED at step: ${run.currentStep}`);
    console.error('     ' + err.message.split('\n')[0]);
    console.error('     Fix the issue and send the trigger again — the listener is still up.');
    console.error(line + '\n');
  } finally {
    if (browser) await browser.close().catch(() => {});
    run.currentStep = null;
  }
}

/* ---------------- the listener ---------------- */

const app = express();
app.use(express.json());

app.post('/trigger', (req, res) => {
  if (run.state === 'running') {
    console.log('  ⚠ Trigger ignored — a run is already in progress.');
    return res.status(409).json({ state: 'running' });
  }

  const message = (req.body && req.body.message) || '';
  const caseId = (message.match(/\d{8}/) || [seed.salesforce.blueCaseId])[0];
  if (caseId !== seed.salesforce.blueCaseId) {
    console.warn(`  ⚠ Parsed case ${caseId} ≠ seeded blue case ${seed.salesforce.blueCaseId} — running against the seed anyway.`);
  }

  banner(caseId, seed.client.cid, message);
  launchRun(message);            // async — fire and report via /status
  res.status(202).json({ state: 'running', caseId });
});

app.get('/status', (_req, res) => {
  res.json({
    state: run.state,
    runId: run.runId,
    currentStep: run.currentStep,
    result: run.result,
    error: run.error
  });
});

app.get('/', (_req, res) => res.redirect('/sites/teams/'));
app.use(express.static(__dirname));   // whole repo: /sites/*, /assets/*, /data/*

const server = app.listen(PORT, () => {
  console.log('\n' + line);
  console.log('  ⚡ E l e v A I t e — InterEQ workflow listener');
  console.log(line);
  console.log(`  Teams chat:   ${TEAMS_URL}`);
  console.log(`  Trigger API:  POST http://localhost:${PORT}/trigger · GET /status`);
  console.log('  Paste the brief as Sarah Woods and hit Send.');
  console.log(line + '\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  ❌ Port ${PORT} is already in use.`);
    console.error('     Stop whatever is holding it (usually `npm run serve` / python -m http.server 8000)');
    console.error('     — ElevAIte must be the only server on :8000 during the demo.\n');
    process.exit(1);
  }
  throw err;
});
