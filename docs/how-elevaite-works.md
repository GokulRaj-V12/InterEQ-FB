# How ElevAIte Works — A Plain-English Walkthrough

*What happens, step by step, from the moment "Send" is clicked in the Teams chat to the moment
the finished reply appears back in that same chat.*

This document explains the **InterEQ ad-ops automation demo**. Wherever something technical matters —
especially **where the automation copies a piece of data and carries it in memory** — it is called out
in plain words.

---

## The one-sentence summary

A person types a single work request into a Teams chat and hits Send. An automated assistant called
**ElevAIte** opens a real web browser and does the entire multi-system job by hand — reading a value
off one screen, remembering it, and typing it into the next screen — across five different business
tools, then reports back into the chat when it's done.

---

> **What's real vs. what's a stand-in:** This is a working proof-of-concept of the workflow logic and
> the data hand-offs between systems. The five sites here are stand-ins. The real-world build connects to
> the actual tools and adds the authentication/security integration — that's the next phase of engineering.

---

## The big idea: ElevAIte is the "brain," the websites are "dumb"

This is the single most important concept for explaining the demo.

- The **five websites** (Salesforce, Orders, Admin Tool, Facebook, Wellspring) are deliberately
  simple. They just **show information** and **accept what's typed into their forms**. They do not
  talk to each other. They have no shared database. They don't "know" about the job.
- **ElevAIte is the brain.** It is the only thing that moves information from one system to the next.
  When it reads a number on one screen, it **holds that number in its own memory** (think of it as a
  notepad it carries in its head), walks over to the next system, and **types that number in**.

So when the client asks *"how does the data get from the Admin Tool into Facebook?"* — the answer is:
**it never travels between the websites at all. ElevAIte reads it, keeps it in memory, and re-types it.**
That handoff is described in detail in Stage 4 below.

Technically, this "notepad in memory" is a single bundle of data the automation calls **`carried`**.
Every value it picks up along the way gets added to that bundle, and later stages read back out of it.

---

## What sets the whole thing off

```
npm run elevaite
```

Running that one command starts ElevAIte's **listener** — a small program that does two jobs at once:

1. It **serves all five mock websites** on the local machine (web address `localhost:8000`), so they
   can be opened in a browser.
2. It **waits for a signal** from the Teams chat. Nothing happens until someone hits Send.

Then a person opens the Teams chat (`localhost:8000/sites/teams/`), pastes the work request (the
"brief"), optionally attaches the ad images and video, and clicks **Send**.

**What Send actually does:** the Teams page quietly hands that typed message to the listener (a single
behind-the-scenes handoff called a "trigger"). The terminal prints a banner —
**⚡ TRIGGER RECEIVED FROM SARAH WOODS** — and ElevAIte launches a **visible browser window** that
walks through the whole job slowly and deliberately (on purpose, so every field being filled in is
watchable). Meanwhile the Teams chat shows a *"ElevAIte is working on it…"* typing indicator and
quietly checks every couple of seconds whether the job is finished yet.

> The slow, deliberate pace and the maximized window are intentional demo choices so an audience can
> follow along. The automation could do this far faster.

---

## The job, stage by stage

There are six stages. At each one, watch for the **🧠 Held in memory** note — that's a value ElevAIte
picks up and carries forward, and the **⤵ Typed in from memory** note — that's a value from an earlier
stage being re-used here.

### Stage 1 — Salesforce: read the work order

ElevAIte opens the **Salesforce** case (the "blue case," number `04168638`). This is the original
work order. It reads:

- the **task description** (what's being asked for), and
- the **CID** — a client account number that identifies this advertiser everywhere else.

> 🧠 **Held in memory:** the **CID** and the task text.

### Stage 2 — Orders / CEF: look up the audience targeting

ElevAIte opens the **Orders** tool and **types in the CID it just memorized** to search for the
client. The Orders screen shows who the ads should be aimed at. It reads three things:

- **age range** (minimum and maximum age), and
- **gender**.

> ⤵ **Typed in from memory:** the CID (to run the search).
> 🧠 **Held in memory:** the age-minimum, age-maximum, and gender.

### Stage 3 — Admin Tool: build the campaign

This is the heaviest stage. ElevAIte opens the **Admin Tool**, logs in, and **types in the CID** to
find the client's campaign. Then it builds the advertising, filling in real forms:

1. **Creates an "ad set"** (the targeting container) and fills in the audience — **using the age range
   and gender it memorized back in Stage 2.** (Small real-world wrinkle handled automatically: the
   Admin Tool calls it "All" where the Orders tool said "Both" — ElevAIte translates between them.)
2. **Creates the video ad** — types in the ad name, headline, body text, call-to-action, and
   **uploads the actual video file** from the project's assets folder.
3. **Creates the carousel ad** — adds five slides, **uploads the five carousel images** in the correct
   order, and types each slide's headline.
4. **Publishes**, and at that moment reads back the **destination URL** the campaign will send clicks
   to.

> ⤵ **Typed in from memory:** the CID, the age range, and the gender.
> 🧠 **Held in memory:** the **destination URL**. *(This is the value that bridges into Facebook —
> see the next stage.)*

### Stage 4 — Facebook Mockups: build the previews and capture the share links

**This is the Admin → Facebook handoff the client usually asks about — so here it is in full.**

First, **how the Facebook stage starts.** ElevAIte opens the **Facebook Mockups** site fresh. There is
nothing automatic linking it to the Admin Tool — it's a separate website that knows nothing about what
just happened. ElevAIte navigates by hand, the way a person would:

1. waits for the Facebook page to finish loading,
2. opens the **account switcher** and selects the **"RSA Mockups"** account,
3. clicks into the **campaign row** (Sarah's queue),
4. clicks into the **ad set** ("Garmin 3").

Now it's in the right place to recreate the two ads as Facebook previews ("mockups"):

- **The video ad:** ElevAIte opens the create dialog, types the ad name, picks the Facebook page,
  fills in the same text fields, uploads the video, steps through the editor, and — crucially — in the
  destination-URL field it **types in the destination URL it memorized at the end of Stage 3.** This
  is the exact handoff: *the Admin Tool never sent anything to Facebook; ElevAIte simply carried that
  URL in its memory and typed it in here.* It then clicks **Publish** and the Facebook site generates a
  **shareable preview link** (an `fb.me/…` address). ElevAIte reads that link off the screen.

- **The carousel ad:** the same process — types the ad name, picks the page, uploads all five carousel
  images at once, types the five headlines, **types in the same memorized destination URL**, publishes,
  and reads the **second** shareable preview link.

> ⤵ **Typed in from memory:** the destination URL (from Stage 3) — typed into *both* ads.
> 🧠 **Held in memory:** the **two `fb.me` preview links** (one for video, one for carousel). These
> are brand-new values the Facebook site invents on the spot — they're different on every run.

### Stage 5 — Wellspring: assemble the pre-live write-up

ElevAIte opens the **Wellspring** reference page, which holds a standard **template** of text used to
describe a campaign before it goes live. The template has two blanks in it:
*"‹paste video mockup link›"* and *"‹paste carousel mockup link›".*

ElevAIte reads the template, and **in its own memory** swaps those two blanks for the **two `fb.me`
links it captured in Stage 4** — producing a finished description paragraph. Nothing is typed into
Wellspring; it's just the source of the template wording.

> ⤵ **Typed in from memory:** the two `fb.me` links (dropped into the template blanks).
> 🧠 **Held in memory:** the **finished pre-live description** (template + the two real links).

### Stage 6 — Salesforce: file the result and close out

Back in **Salesforce**, ElevAIte wraps up the paperwork:

1. **Creates a "related case"** — a new follow-up ticket. It types in the CID and **pastes the finished
   pre-live description** (with the two real mockup links) into the description field. When it saves,
   Salesforce **mints a brand-new case number** (e.g. `04175921`), which ElevAIte reads and remembers.
2. **Updates the original blue case** (`04168638`) status to **"Pending Response from User."**
3. **Closes a second case** (`04172233`) with the comment *"Mocks created, closing case"* — and into
   that comment it also writes the **related-case number it just memorized**, so the two tickets are
   cross-referenced.

> ⤵ **Typed in from memory:** the CID, the finished pre-live description, and the new related-case
> number.
> 🧠 **Held in memory:** the **related-case number**.

---

## The job reports back

When the last case is closed, ElevAIte:

- prints a **✅ RUN COMPLETE** summary in the terminal (how long it took, the related-case number, and
  both mockup links), and
- **posts a completion reply back into the Teams chat** — the same chat the request came from — showing
  the real related-case number and both clickable `fb.me` mockup links from this run.

The Teams chat's "working on it…" indicator disappears and is replaced by that finished reply. From the
chat's point of view, someone sent a request and got back a complete answer — exactly like delegating
the task to a colleague.

If anything goes wrong partway through, ElevAIte instead posts a **❌** reply naming the step that
failed, closes the browser, and stays ready — the request can simply be sent again.

---

## Why this matters (the value, in one breath)

A job that normally means a person manually hopping between **five separate business systems** — copying
numbers and links by hand from one to the next, with all the typos and lost time that invites — is done
end-to-end from **a single chat message**, accurately and the same way every time. The "copy from here,
remember it, paste it there" work that used to live in a person's head and clipboard is exactly what
ElevAIte now carries in its memory and does on its own.

---

## Quick reference: what gets carried where

| Picked up at | The value | Re-used at |
|---|---|---|
| Stage 1 · Salesforce | **CID** (client account number) | Stage 2 (search), Stage 3 (find campaign), Stage 6 (related case) |
| Stage 2 · Orders | **Age range + gender** | Stage 3 (ad-set targeting) |
| Stage 3 · Admin Tool | **Destination URL** | Stage 4 (typed into *both* Facebook ads) |
| Stage 4 · Facebook | **Two `fb.me` preview links** | Stage 5 (filled into the template) |
| Stage 5 · Wellspring | **Finished pre-live description** | Stage 6 (related-case description) |
| Stage 6 · Salesforce | **New related-case number** | Stage 6 (written into the closing comment) |
