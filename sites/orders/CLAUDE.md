# Site: Orders / CEF  (difficulty: LOW)  — BUILT

Reference screenshots: **`references/orders/`** (matched for layout/colors/field names).
Global rules: see repo-root `CLAUDE.md`. Data spine: `data/campaign.json`. URL: `orders.intereq.com` (`/orders`).

File: `index.html` (single self-contained file — inline CSS + JS). Black InterEQ top nav
(wordmark is CSS since `brand_logo.png` is dark-on-light and unreadable on black),
then a **CID search** that reveals the "Order Summary". Dumb site: the order is static scenery; the
search just unhides it. Names anonymized per `data/workflow-notes.md`.

## Serving

Served from the repo root (so `../../assets/` resolves), e.g. `python -m http.server 8000` →
open `/sites/orders/`. Preview config in `.claude/launch.json` (server `intereq-static`, port 8000).

## Role in the workflow

Search by `cid` → display `ageMin` (30), `ageMax` (65+), `gender` (Both) for Playwright to read.
The three read values live in the **Solution Strategy** accordion section (MINIMUM AGE / MAXIMUM AGE /
GENDER). `ageMax` renders as **"65+"** (data spine), not the reference's "65".

## Field → ID contract  (LOCKED)

| Field | Maps to data key | Element `id` |
|-------|------------------|--------------|
| CID search input | `cid` | `id="cid-input"` |
| Search button | — | `id="cid-search-btn"` |
| Age min (displayed) | `ageMin` | `id="age-min"` |
| Age max (displayed) | `ageMax` | `id="age-max"` |
| Gender (displayed) | `gender` | `id="gender"` |

Non-contract IDs (scenery / structure): `cid-form`, `order-summary`, `order-cid`, `expand-all`,
plus per-section accordions (`[data-acc]`). The Order Summary stays hidden until the first search.

## On-action behavior

- Entering `cid` + Search (or pressing Enter) reveals the Order Summary; the searched CID echoes into
  `#order-cid`. `runSearch` is bound to **both** the button `click` and the form `submit` (Enter), so
  it fires reliably and `preventDefault` blocks any navigation.
- Age/gender values are static (from `campaign.json` `ordersCef.*`) — the site never computes them.
- Accordion headers toggle open/closed; "Expand All" expands/collapses every section.

## Build prompt (paste to start the session)

> Build the **Orders / CEF** mock for the InterEQ demo (see root CLAUDE.md + project-brief.md). Match
> the screenshots in `references/orders/`. Search by CID reveals age range + gender. Use the field→ID
> contract above. Vanilla HTML/CSS/JS, single self-contained `index.html`.
