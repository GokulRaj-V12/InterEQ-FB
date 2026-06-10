# Site: Admin Tool  (difficulty: HIGH)  — BUILT

Reference screenshots: **`references/admin/`** (matched for layout/colors/field names).
Global rules: see repo-root `CLAUDE.md`. Data spine: `data/campaign.json`.

Files: `index.html` + `styles.css` + `app.js`. Single-page app, hash-routed
(`#login → #campaigns → #overview/#adsets/#ads/#publisher`). The site is **dumb**:
forms + display only. Playwright carries the data spine in memory and types each value.
Created cards just echo what was typed; numeric IDs (`4796291`, `24994`, `28512965`)
are fixed scenery.

## Role in the workflow

Campaign already exists (created by "Sarah"). Playwright:
1. **Find Campaign** — search CID → click the result to open the campaign workspace.
2. **Ad Sets** — Add AdSet, fill name/WPC/page/gender/age/placement → Publish (card appears).
3. **Ads** — Add Creative ×2: **Video** then **Carousel** (same ad set) → Approve each.
4. **Publisher Setup** — Update Status → status flips to LIVE and `destinationUrl` is surfaced.

## Serving

Served from the repo root (so `../../assets/` resolves), e.g.
`python -m http.server 8000` → open `/sites/admin/`. Preview config in `.claude/launch.json`.

## Field → ID contract  (LOCKED)

### Login  (walls bypassed for demo — Login just routes to #campaigns)
| Field | `id` |
|-------|------|
| Email / Password / Login button | `login-email` / `login-password` / `login-btn` |

### Find Campaign  (Provision › Show Campaigns)
| Field | Maps to | `id` |
|-------|---------|------|
| Search key dropdown | — (default "Campaign Id is:") | `campaign-search-key` |
| Search input | `client.cid` (4767559) | `campaign-search-input` |
| Run type dropdown | — | `campaign-run-type` |
| Submit | — | `campaign-search-submit` |
| Result link → workspace | — | `campaign-result-link` |

### Workspace tabs (secondary nav)
`tab-overview` · `tab-adsets` · `tab-ads` · `tab-publisher`

### Ad Sets  (`#adsets`)
| Field | Maps to | `id` |
|-------|---------|------|
| Add AdSet | — | `add-adset-btn` |
| Name | `campaign.adSetName` / `offerName` | `adset-name` |
| Web Publisher Campaign | — (fixed option below) | `adset-wpc` |
| Facebook Page URL | — | `adset-fb-page` |
| Gender | `campaign.gender` — **map "Both" → "All"** | `gender` |
| Minimum Age | `campaign.ageMin` (30) | `age-min` |
| Maximum Age | `campaign.ageMax` ("65+") | `age-max` |
| Placement | `campaign.placement` (Automatic) | `placement` |
| Publish (disabled until name+WPC+page set) | — | `adset-publish-btn` |
| Cancel | — | `adset-cancel-btn` |
| Published cards container / card name | — | `adset-list` / `.adset-card-name` |

WPC fixed option text: **`Facebook Website Clicks with Detailed Targeting*`**.
FB page fixed option: **`https://www.facebook.com/AccordBDC`**.

### Ads / Creatives  (`#ads`)
| Field | Maps to | `id` |
|-------|---------|------|
| Add Creative | — | `add-creative-btn` |
| Name Your Creative | `videoAd.adminName` / `carouselAd.adminName` | `creative-name` |
| Choose a Publisher Campaign | — | `creative-wpc` |
| Choose an Ad Set | `campaign.adSetName` (options come from created ad sets) | `creative-adset` |
| Choose a Format | `Image` / `Video` / `Carousel` | `creative-format` |
| Save / Approve / Delete / Preview | — | `creative-save-btn` / `creative-approve-btn` / `creative-delete-btn` / `creative-preview-btn` |
| Creative cards / card name | — | `creative-list` / `.creative-card-name` |

**Video** format reveals:
| Field | Maps to | `id` |
|-------|---------|------|
| Choose Video (file) | `videoAd.videoUrl` → `setInputFiles('assets/41095003_1080x1350.mp4')` | `creative-video-file` |
| Headline | `videoAd.headline` | `video-headline` |
| Text (primary) | `videoAd.primaryText` | `video-text` |
| News Feed Link Description | `videoAd.linkDescription` | `video-link-description` |
| Call To Action | `videoAd.callToAction` | `video-cta` |
| Destination URL | `campaign.destinationUrl` | `creative-destination-url` |

**Carousel** format reveals:
| Field | Maps to | `id` |
|-------|---------|------|
| Text (primary) | `carouselAd.primaryText` | `carousel-text` |
| Call To Action | `carouselAd.callToAction` | `carousel-cta` |
| Bulk Upload / Add slide (+) | — | `carousel-bulk-upload` / `carousel-add-slide` |
| Slide tile *n* (1-based) | `carouselAd.slides[n-1]` | `carousel-slide-{n}` |

Carousel starts with **3** slides; click `carousel-add-slide` to reach **5** (4 images + logo last).
Click a tile to open its editor, which exposes per-slide ids:
`carousel-slide-{n}-format` · `carousel-slide-{n}-file` (→ `setInputFiles` the slide's image)
· `carousel-slide-{n}-headline` · `carousel-slide-{n}-remove`.
(Image format uses `creative-image-file`.)

### Publisher Setup  (`#publisher`)
| Field | Maps to | `id` |
|-------|---------|------|
| Update Status (publish) | — | `publish-btn` |
| Surfaced destination URL (read `.textContent`) | `campaign.destinationUrl` | `destination-url` |
| Setup/proxy URL | — | `setup-url` |

## On-action behavior

- **Faked uploads:** a spinner then `URL.createObjectURL(file)` reveals the actually-chosen
  file (no server). Playwright `setInputFiles` the real `assets/` files; carousel tiles update
  to thumbnails.
- **Ad set Publish:** appends a card (name/WPC/ages/gender/placement/FB URL); cards show a live
  `N Ads` count.
- **Creative Save/Approve:** appends a card with a "New"/"Approved" badge and a thumbnail.
- **Publisher Update Status:** status NEW → **LIVE**, reveals Setup URL + `destination-url`
  (defaults to `https://www.accordcamber.com` if no creative destination was entered).
