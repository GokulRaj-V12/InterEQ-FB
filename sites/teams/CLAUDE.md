# Teams clone — `sites/teams/`

Microsoft Teams (new-Teams light theme), **Sarah Woods' POV**: a 1:1 chat with **ElevAIte**,
the in-house workflow tool that runs the whole ad-ops journey. This site is the demo's
*trigger layer* — it does not participate in the Playwright journey itself.

## Role in the demo

1. Demo driver pastes the canonical trigger message (see `README.md`) into the composer **as Sarah** and hits Send.
2. The page renders Sarah's bubble and POSTs `{ message }` to `/trigger` (the ElevAIte listener in `server.js`, same origin :8000).
3. While the headed run executes, the page polls `GET /status` every 2s and shows an
   "ElevAIte is working on it — <current step>" typing indicator.
4. On `state: "done"` it renders ElevAIte's completion reply with the run's real
   `relatedCaseId` + both fb.me mockup links, quoting the trigger (matches the real
   screenshot's reply pattern). On `state: "error"` it renders a ❌ retry bubble.

## Selector contract (LOCKED — server/demo depend on these)

| id | element | notes |
|----|---------|-------|
| `#composer-input` | `<textarea>` | starts empty; Enter sends, Shift+Enter = newline |
| `#send-btn` | button | renders self bubble (text + staged attachments) + POSTs to `/trigger` |
| `#message-thread` | scrolling container | live messages appended at the end |
| `#attach-btn` | paperclip button | opens the real OS file picker (`#attach-input`) |
| `#attach-input` | hidden `<input type="file" multiple>` | picked files stage into `#attach-tray` |
| `#attach-tray` | staged-attachments strip | chips/thumbnails with ✕ remove; cleared on Send |
| `#completion-message` | ElevAIte's reply bubble | appears once per run (also used for the ❌ error bubble) |
| `#completion-link-video` | `<a>` inside completion | href = `result.mockupLinkVideo` |
| `#completion-link-carousel` | `<a>` inside completion | href = `result.mockupLinkCarousel` |

## Behavior details

- **POV conceit:** the window is Sarah's Teams, so the pasted trigger is a right-side "You"
  bubble; ElevAIte's messages arrive incoming-left. The thread starts with only ElevAIte's
  greeting — the live send is the FULL one-message brief (matching the real screenshots),
  with the creatives attached via the paperclip.
- **Attachments are cosmetic.** Picked files render client-side (chips by extension, image
  thumbnails via `URL.createObjectURL`) and are never uploaded — the Playwright run reads its
  creatives from `assets/` directly. The demo files to pick live in `assets/`:
  `Accord Camber - Ad Copy.docx`, `41095003_1080x1350.mp4`, `carousel-1…5*.png`.
- **409 from `/trigger`** (run already going) → inline system note, no new run.
- **Listener down** → red system note ("is `npm run elevaite` running?").
- **Page refresh mid-run** resumes the typing indicator; a *stale* finished run is marked
  consumed on load so old results never render unprompted.
- Seeded backstory content is anonymized per memory `naming-substitutions`
  (Accord Camber doc, `41095003_1080x1350.mp4`-style video name, `../../assets/carousel-*.png`).

## Serving

Must be served from the **repo root** (so `../../assets/` resolves):
`npm run elevaite` (or `npm run demo`) → http://localhost:8000/sites/teams/.
Do **not** run `python -m http.server 8000` (`npm run serve`) at the same time.
