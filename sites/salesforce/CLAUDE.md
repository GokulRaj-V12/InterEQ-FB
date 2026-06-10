# Site: Salesforce  (difficulty: MEDIUM)  — BUILT

Reference screenshots: **`references/salesforce/`** (matched for layout/colors/field names).
Global rules: see repo-root `CLAUDE.md`. Data spine: `data/campaign.json`.

Files: `index.html` + `styles.css` + `app.js`. Lightning-style SPA, no hash routing needed
(views switched by clicks; `#case/<number>` supported on load). The site is **dumb**: forms +
display only. Playwright carries the data spine and types each value.

## Case model (verified against the screenshots — supersedes the old workflow-notes draft)

- **`04168638`** — the main blue case. Shows task text + CID (in the Related Campaigns table).
  Related case is created from here; status later set to "Pending Response from User".
- **`04172233`** — a separate, pre-existing onboarding case ("…ready for Onboarding - Facebook
  Analyst"). At the very end it gets the comment "Mocks created, closing case" + status **Closed**.
- **`04175921`** — minted when "Create Related Case" is clicked; surfaced via `#related-case-id`
  in a persistent green toast (this is the `relatedCaseId` of the data spine).

Navigation between cases = the **global search box** (type a case number → click the dropdown
result), exactly like the recording.

## Role in the workflow

**Bookends the demo.**
- **Start:** land on the blue case → read `#case-task-text` + `#case-cid`.
- **End:** Related Cases tab → Create New Related Case → step 1 (immediate radio → Next) →
  step 2 form → Create (toast surfaces `#related-case-id`). Search back to the main case →
  pencil-edit Status → "Pending Response from User" → Save. Search `04172233` → New comment
  ("Mocks created, closing case" + related id) → Save → pencil-edit Status → "Closed" → Save.

## Field → ID contract  (LOCKED)

### Reading the blue case
| Purpose | Maps to data key | Element `id` |
|---------|------------------|--------------|
| CID (Related Campaigns table cell) | `client.cid` | `case-cid` |
| Task instructions (in Description) | `salesforce.taskInstructions` | `case-task-text` |
| Client/account name (highlights link) | `client.name` (contains) | `case-client` |
| Case number in header | — | `case-number` |

### Navigation
| Purpose | `id` |
|---------|------|
| Global search input | `global-search` |
| First search result (click → open case) | `search-result-case` |
| Record tabs | `tab-details` / `tab-related` / `tab-related-cases` |

### Related-case wizard
| Purpose | Maps to | `id` |
|---------|---------|------|
| Open wizard (Related Cases tab) | — | `new-related-case-btn` |
| Step-1 radios | — | `related-followup-radio` / `related-immediate-radio` |
| Step-1 Next | — | `related-next-btn` |
| Type of Related Case (select) | `salesforce.relatedCaseType` ("Internal Communication") | `related-case-type` |
| Routing Category (select) | `salesforce.routingCategory` ("CSM Request") | `related-case-routing` |
| Subject | `salesforce.relatedCaseSubject` | `related-case-subject` |
| CID | `client.cid` | `related-case-cid` |
| Description (pre-live info) | composed in Playwright memory | `related-case-description` |
| Create button | — | `create-related-case-btn` |
| Returned id (in persistent toast) | `salesforce.relatedCaseId` | `related-case-id` |

### Status edit (inline, Details → Status row)
| Purpose | `id` |
|---------|------|
| Pencil to open the edit | `status-edit-btn` |
| Status select (only exists while editing) | `case-status` |
| Save / Cancel | `case-status-save` / `status-cancel-btn` |
| Status shown in highlights panel | `case-status-display` |

Status options: `--None--`, `New`, `In Progress`, **`Pending Response from User`**, `Pending
Update by Extended Service Team`, `Update Completed by Extended Service Team`, `Future Action
Date`, **`Closed`** (option text matches the data spine, not the screenshot's capital "From").

### Comments (right rail)
| Purpose | `id` |
|---------|------|
| New comment button | `new-comment-btn` |
| Modal body textarea | `comment-body` |
| Public checkbox | `comment-public` |
| Save | `comment-save-btn` |
| Newest comment text | `latest-comment` |

Non-contract scenery: `quicklinks`, `related-cases-count`, `comments-count`, `files-count`,
`case-campaign-name`, `creative-status-card` (only on 04172233), `nav-cases` (→ main case).

## On-action behavior

- Search input filters case numbers; clicking a result renders that case.
- "Create Related Case" mints `04175921`, adds it to the main case's Related Cases table, and
  raises a **persistent** success toast containing `#related-case-id`.
- Status pencil swaps the value for a `#case-status` select + fixed Save/Cancel footer; Save
  re-renders (highlights + details) and toasts.
- Comment Save prepends the comment card (`#latest-comment`) and bumps the counts.

## Serving

Served from the repo root (so `../../assets/` resolves), e.g.
`python -m http.server 8000` → open `/sites/salesforce/`. Preview config in `.claude/launch.json`.
