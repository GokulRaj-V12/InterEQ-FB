# InterEQ Ad-Ops Automation Demo

End-to-end demo of an ad-ops workflow: **5 mock sites** + **one Playwright script** that drives the
whole journey, reading data from one site and writing it into the next.

See **`project-brief.md`** for the full spec, **`CLAUDE.md`** for the always-loaded conventions,
and **`data/workflow-notes.md`** for the step-by-step flow + exact values.

## Layout

```
data/campaign.json        # the data spine that travels the workflow
data/workflow-notes.md    # full step-by-step + exact values
assets/                   # InterEQ logo + renamed creatives
sites/<site>/             # each mock site (index.html + its own CLAUDE.md); sites/teams/ = the trigger layer
references/<site>/        # reference screenshots = build INPUT (committed)
artifacts/                # Playwright run output (gitignored, disposable)
playwright/journey.js     # the reusable 5-site journey (runWorkflow)
playwright/workflow.spec.js  # thin test-runner wrapper (recording path)
playwright.config.js
server.js                 # ElevAIte listener: serves the repo on :8000 + POST /trigger → headed run
```

## One-time setup

```powershell
npm install                      # @playwright/test 1.44.x (pinned for Node 16)
npx playwright install chromium  # browser binary
```

Python must be on PATH (the `npm run e2e` static server is `python -m http.server 8000`).

## The live demo — ElevAIte (one command)

```powershell
npm run elevaite        # (alias: npm run demo)
```

> ⚠ **Do NOT run `npm run serve` / `python -m http.server 8000` at the same time** —
> the ElevAIte listener IS the :8000 server during the demo. (`npm run e2e` is fine to run
> while it's up; Playwright reuses the existing server.)

That starts the ElevAIte listener on :8000. Then:

1. Open **http://localhost:8000/sites/teams/** — Sarah Woods' Teams chat with ElevAIte.
2. Paste the full brief below into the composer (it mirrors the real one-message Teams brief),
   click the **paperclip** and select the creatives from `assets/` (the ad-copy docx, the
   `41095003_1080x1350.mp4` video, the 5 `carousel-*.png` images — Ctrl+click, one dialog),
   then hit **Send** (or Enter). Attachments are optional garnish — the run starts either way.

   ```
   SF Blue case 04168638 - can you create the ad set/ad in admin, make the mock in fb and the pre-live related case?

   attached are the text and image/video. the carousel images are labeled in order of use (a first, b second, etc.) there's also overview comments and a CEF

   ad names in admin -
   Carousel - 1.28.25
   Video - 1.28.25

   sarah > garmin 3 > Accord Camber - Littleton Ultimate Traditional WC Carousel
   sarah > garmin 3 > Accord Camber - Littleton Ultimate Traditional WC Video

   change the case status to 'Pending Response From User'

   then close blue case 04172233 with the comment -
   Mocks created, closing case
   ```

3. The terminal prints the **⚡ TRIGGER RECEIVED FROM SARAH WOODS** banner and a maximized,
   100%-zoom headed browser walks the whole 5-site journey at slowMo 800 — every field fill visible.
4. When it finishes, ElevAIte posts the completion reply back into the Teams chat: the real
   related case id + both fb.me mockup links from that run.

If a run fails mid-journey, ElevAIte replies with a ❌ bubble naming the failed step, closes the
browser, and resets — fix and hit Send again; the listener stays up. A second Send during a run
is rejected (one run at a time). The demo run records nothing (no video/trace) — use
`npm run e2e` below when you want the receipts.

## Run the whole pipeline (recorded proof)

```powershell
npm run e2e
```

That's it — Playwright starts the static server on port 8000 by itself (or reuses one already
running), then runs the full journey: Salesforce blue case → Orders/CEF → Admin Tool →
Facebook Mockups → Wellspring → Salesforce close-out.

Variants:

```powershell
npm run e2e:headed                      # watch the browser do it
$env:SLOWMO="400"; npm run e2e:headed   # demo pacing (ms per action); undo: Remove-Item Env:SLOWMO
```

Outputs (all disposable, all gitignored):

| Path | What |
|------|------|
| `artifacts/screenshots/` | 18 numbered screenshots, one per workflow beat (overwritten each run) |
| `artifacts/run-summary.json` | the carried data spine — CID, targeting, both fb.me mockup links, related case id |
| `artifacts/test-output/.../video.webm` | **film of the entire run** (~2 MB) |
| `artifacts/test-output/.../trace.zip` | **frame-by-frame instant replay** (DOM snapshot + network + timing per action) |
| `artifacts/report/` | HTML report with the video + trace viewer embedded |

### Watching the proof (the run is too fast to follow live — this is the slow-mo camera)

```powershell
npx playwright show-report artifacts\report   # opens the report: click the run → scrub video + trace
npx playwright show-trace artifacts\test-output\*\trace.zip   # jump straight into the trace viewer
```

The trace viewer lets the client scrub action-by-action and see each value read on one site and
typed into the next — the receipt that the punch landed.

## Running it again

**Nothing to delete, nothing to change — just run `npm run e2e` again.** The sites keep all
state in browser memory (no localStorage, no backend), so every run starts from a clean slate;
screenshots and `run-summary.json` are simply overwritten. The fb.me mockup links are random
per run, so expect new values in the summary.

Only two things can get in the way:

- **Port 8000 held by something else** (not a repo server): free it, or change the port in
  `playwright.config.js` (`webServer.command` + `port` + `baseURL`) and `.claude/launch.json` together.
- **Wanting a pristine `artifacts/` folder**: `Remove-Item artifacts\* -Recurse -Force` is
  always safe — everything in it is regenerated.

## Browse the sites by hand

```powershell
npm run serve    # then open http://localhost:8000/sites/<site>/
```

`salesforce` · `orders` · `admin` · `facebook` · `wellspring` · `teams` — served from the repo
root so shared `assets/` resolve. No logins (auth walls are stubbed — bypassed for demo).
(`teams` needs the ElevAIte listener — under `npm run serve` the page loads but Send has
nothing to talk to.)

## Screenshots

- **Reference shots** (clone from these) → `references/<site>/`. Committed source material.
- **Playwright output** → `artifacts/screenshots/`. Gitignored, disposable.
