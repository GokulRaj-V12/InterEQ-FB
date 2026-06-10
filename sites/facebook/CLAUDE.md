# Site: Facebook Mockups  (difficulty: HIGH)  — BUILT

Reference screenshots: **`references/facebook/`** (matched for layout/colors/field names).
Global rules: see repo-root `CLAUDE.md`. Data spine: `data/campaign.json`.

Files: `index.html` + `styles.css` + `app.js`. Meta Ads Manager look. The site is **dumb**:
forms + display only. Playwright carries the data spine and types each value. Splash screen
auto-dismisses after ~900 ms (wait for `#splash` hidden before clicking).

## Role in the workflow

Account switcher → **RSA Mockups** → campaign **Sarah's Mockups** → ad set **Garmin 3** → Ads.
Create the **video** ad then the **carousel** ad (page = `campaign.facebookPage`, destination =
the URL carried from Admin). Publish each → an `fb.me` share link appears in the ads table —
Playwright grabs both hrefs.

## Field → ID contract  (LOCKED — supersedes the old draft ids `fb-video-name` etc.)

### Navigation
| Purpose | `id` |
|---------|------|
| Account switcher button / RSA option | `account-switcher-btn` / `account-option-rsa` |
| Campaign row "Sarah's Mockups" | `campaign-row-sarah` |
| Ad set row "Garmin 3" | `adset-row-garmin` |
| Level tabs | `tab-campaigns` / `tab-adsets` / `tab-ads` |

### Create dialog
| Purpose | Maps to | `id` |
|---------|---------|------|
| + Create | — | `create-btn` |
| Ad name | `videoAd.fbName` / `carouselAd.fbName` | `dialog-ad-name` |
| Continue (disabled until named) | — | `dialog-continue-btn` |

### Ad editor
| Purpose | Maps to | `id` |
|---------|---------|------|
| Facebook Page (select) | `campaign.facebookPage` ("InterEQ Social") | `fb-page` |
| Format radios | — | `format-single` / `format-carousel` / `format-collection` |
| Destination URL | carried `destinationUrl` | `destination-url` |
| Publish (gated: page + format + creative) | — | `publish-btn` |

### Single video — "Set up creative" wizard
`setup-creative-btn` → `setup-video` opens a 4-step wizard (text → media → crop → enhancements):
`creative-primary-text` · `creative-headline` · `creative-description` · `creative-cta` ·
`creative-media-file` (setInputFiles → faked upload; `wizard-next-btn` enables when done) ·
`wizard-next-btn` / `wizard-done-btn`.

### Carousel
`carousel-primary-text` · `carousel-cta` · `carousel-media-file` (**multiple** — setInputFiles
all 5 images at once, logo last) · per-card headline `carousel-card-{n}-headline` (1-based).
Hook for manual demos: `window.__seedCarousel(paths?)` fills the cards without a file dialog.

### Published output (in the ads table)
| Purpose | Maps to | `id` |
|---------|---------|------|
| Video share link (read `href`) | `facebookMockups.mockupLinkVideo` | `mockup-link-video` |
| Carousel share link (read `href`) | `facebookMockups.mockupLinkCarousel` | `mockup-link-carousel` |

Links appear ~1.1 s after Publish (toast "Ad published" → table re-render) — wait for
visibility, not a fixed delay. Links are `https://fb.me/<14 random chars>`, new each run.
Clicking a link opens the "Share This Ad" modal (`share-url-input` / `share-copy-btn`).

## On-action behavior

- Publishing replaces any earlier published ad of the same kind (video/carousel), so re-runs
  in one page session stay clean. Reload = full reset (state is in-memory only).
- Faked uploads: progress bar → `URL.createObjectURL(file)` reveals the chosen file.

## Serving

Served from the repo root (so `../../assets/` resolves), e.g.
`python -m http.server 8000` → open `/sites/facebook/`. Preview config in `.claude/launch.json`.
