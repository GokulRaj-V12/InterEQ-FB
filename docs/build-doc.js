/* Builds docs/How-ElevAIte-Works.docx — styled, Google-Docs-ready.
   Run: node docs/build-doc.js   (docx is already in node_modules) */

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType, VerticalAlign
} = require('docx');

/* ---------- palette ---------- */
const BRAND = '1668C5';       // InterEQ blue
const BRANDDARK = '0B3D91';
const PAGEBG = 'EEF4FC';      // soft blue page tint
const HELDFILL = 'E7F0FB';    // memory-pickup callout
const HELDBORDER = '1668C5';
const REUSEFILL = 'FCF3E2';   // memory-reuse callout
const REUSEBORDER = 'D9911F';
const CODEFILL = 'E9EDF2';
const HDRFILL = 'D6E6F7';
const ROWALT = 'F4F8FD';
const TEXT = '222831';
const MUTED = '5A6472';

const CONTENT_W = 9360;

/* ---------- helpers ---------- */
const t = (text, opts = {}) => new TextRun({ text, font: 'Arial', color: TEXT, ...opts });

const para = (children, opts = {}) =>
  new Paragraph({
    spacing: { after: 140, line: 288 },
    children: Array.isArray(children) ? children : [t(children)],
    ...opts
  });

const h1 = (text) =>
  new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160 },
    children: [new TextRun({ text, font: 'Arial', bold: true, color: BRAND, size: 32 })] });

const h2 = (text) =>
  new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 120 },
    children: [new TextRun({ text, font: 'Arial', bold: true, color: BRANDDARK, size: 26 })] });

const bullet = (children) =>
  new Paragraph({ numbering: { reference: 'bul', level: 0 }, spacing: { after: 100, line: 288 },
    children: Array.isArray(children) ? children : [t(children)] });

const numItem = (children) =>
  new Paragraph({ numbering: { reference: `num`, level: 0 }, spacing: { after: 100, line: 288 },
    children: Array.isArray(children) ? children : [t(children)] });

/* accent callout box (single shaded cell with a thick colored left edge) */
function callout(fill, border, labelText, labelColor, bodyRuns) {
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
      borders: { top: none, bottom: none, right: none,
        left: { style: BorderStyle.SINGLE, size: 24, color: border } },
      margins: { top: 100, bottom: 100, left: 200, right: 160 },
      children: [new Paragraph({ spacing: { after: 0, line: 276 }, children: [
        new TextRun({ text: labelText + '  ', font: 'Arial', bold: true, color: labelColor, size: 19 }),
        ...bodyRuns
      ] })]
    })] })]
  });
}
const held = (body) => callout(HELDFILL, HELDBORDER, '\u{1F9E0} HELD IN MEMORY', BRANDDARK,
  Array.isArray(body) ? body : [t(body)]);
const reuse = (body) => callout(REUSEFILL, REUSEBORDER, '⤵ REUSED FROM MEMORY', '9A6A14',
  Array.isArray(body) ? body : [t(body)]);

const spacer = () => new Paragraph({ spacing: { after: 80 }, children: [t('')] });

const codeline = (text) =>
  new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      shading: { fill: CODEFILL, type: ShadingType.CLEAR, color: 'auto' },
      borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
      margins: { top: 80, bottom: 80, left: 160, right: 160 },
      children: [new Paragraph({ spacing: { after: 0 },
        children: [new TextRun({ text, font: 'Consolas', color: '1A3A5A', size: 22 })] })]
    })] })]
  });

/* ---------- reference table ---------- */
function refRow(cells, isHeader) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'C9D9EC' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const widths = [2300, 3060, 4000];
  return new TableRow({
    tableHeader: !!isHeader,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      borders,
      shading: { fill: isHeader ? HDRFILL : (c._alt ? ROWALT : 'FFFFFF'), type: ShadingType.CLEAR, color: 'auto' },
      margins: { top: 90, bottom: 90, left: 130, right: 130 },
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({ spacing: { after: 0, line: 264 }, children:
        (Array.isArray(c.runs) ? c.runs : [new TextRun({ text: c.text, font: 'Arial',
          bold: isHeader, color: isHeader ? BRANDDARK : TEXT, size: isHeader ? 20 : 19 })]) })]
    }))
  });
}
function refTable(rows) {
  const widths = [2300, 3060, 4000];
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      refRow([{ text: 'Picked up at' }, { text: 'The value' }, { text: 'Re-used at' }], true),
      ...rows.map((r, idx) => refRow(r.map(c => ({ ...c, _alt: idx % 2 === 1 })), false))
    ]
  });
}

/* ============================================================= */
const children = [];

/* title block */
children.push(new Paragraph({ spacing: { after: 40 }, children: [
  new TextRun({ text: 'How ElevAIte Works', font: 'Arial', bold: true, color: BRAND, size: 52 })
] }));
children.push(new Paragraph({ spacing: { after: 60 }, border: {
    bottom: { style: BorderStyle.SINGLE, size: 12, color: BRAND, space: 6 } },
  children: [new TextRun({ text:
    'A step-by-step walkthrough of the InterEQ ad-ops automation demo', font: 'Arial',
    italics: true, color: MUTED, size: 24 })] }));
children.push(new Paragraph({ spacing: { before: 120, after: 200 }, children: [t(
  'What happens, from the moment “Send” is clicked in the Teams chat to the moment the ' +
  'finished reply appears back in that same chat. Wherever something technical matters — ' +
  'especially where the automation copies a piece of data and carries it in memory — it is ' +
  'called out in plain words.', { color: MUTED }) ] }));

/* one-sentence summary */
children.push(h1('The one-sentence summary'));
children.push(para([
  t('A single work request is typed into a Teams chat and sent. An automated assistant called '),
  t('ElevAIte', { bold: true, color: BRANDDARK }),
  t(' opens a real web browser and does the entire multi-system job by hand — reading a value off ' +
    'one screen, remembering it, and typing it into the next — across five different business tools, ' +
    'then reports back into the chat when it’s done.')
]));

/* scope note */
children.push(spacer());
children.push(callout(HELDFILL, HELDBORDER, 'WHAT’S REAL vs. WHAT’S A STAND-IN', BRANDDARK, [
  t('This is a working proof-of-concept of the workflow logic and the data hand-offs between systems. ' +
    'The five sites here are stand-ins. The real-world build connects to the actual tools and adds the ' +
    'authentication/security integration — that’s the next phase of engineering.')
]));

/* big idea */
children.push(h1('The big idea: ElevAIte is the “brain,” the websites are “dumb”'));
children.push(para('This is the single most important concept for understanding the demo.'));
children.push(bullet([
  t('The five websites ', { bold: true }),
  t('(Salesforce, Orders, Admin Tool, Facebook, Wellspring) are deliberately simple. They just ' +
    'show information and accept what’s typed into their forms. They do not talk to each other, ' +
    'have no shared database, and don’t “know” about the job.')
]));
children.push(bullet([
  t('ElevAIte is the brain. ', { bold: true }),
  t('It is the only thing that moves information from one system to the next. When it reads a value ' +
    'on one screen, it holds that value in its own memory (a notepad it carries in its head), goes to ' +
    'the next system, and types it in.')
]));
children.push(para([
  t('So when the question is “how does the data get from the Admin Tool into Facebook?” — the ' +
    'answer is: '),
  t('it never travels between the websites at all. ElevAIte reads it, keeps it in memory, and re-types it.',
    { bold: true, color: BRANDDARK }),
  t(' That handoff is detailed in Stage 4.')
]));
children.push(para([
  t('Technically, this “notepad in memory” is a single bundle of data the automation calls '),
  t('carried', { font: 'Consolas', color: '1A3A5A' }),
  t('. Every value picked up along the way is added to that bundle, and later stages read back out of it.')
]));

/* what sets it off */
children.push(h1('What sets the whole thing off'));
children.push(codeline('npm run elevaite'));
children.push(spacer());
children.push(para('Running that one command starts ElevAIte’s listener — a small program that does two jobs at once:'));
children.push(numItem([t('It serves all five mock websites ', { bold: true }),
  t('on the local machine (web address localhost:8000) so they can be opened in a browser.')]));
children.push(numItem([t('It waits for a signal ', { bold: true }),
  t('from the Teams chat. Nothing happens until Send is clicked.')]));
children.push(para([
  t('Then the Teams chat is opened, the work request (the “brief”) is pasted in, the ad images and ' +
    'video are optionally attached, and '),
  t('Send', { bold: true }),
  t(' is clicked.')
]));
children.push(para([
  t('What Send actually does: ', { bold: true }),
  t('the Teams page quietly hands the typed message to the listener (a behind-the-scenes handoff called a ' +
    '“trigger”). The terminal prints a banner — '),
  t('⚡ TRIGGER RECEIVED FROM SARAH WOODS', { bold: true, color: BRANDDARK }),
  t(' — and ElevAIte launches a visible browser window that walks the whole job slowly and ' +
    'deliberately, on purpose, so every field being filled in is watchable. Meanwhile the chat shows a ' +
    '“ElevAIte is working on it…” indicator and checks every couple of seconds whether the job ' +
    'is finished.')
]));

/* the job */
children.push(h1('The job, stage by stage'));
children.push(para([
  t('There are six stages. At each one, watch for the '),
  t('\u{1F9E0} HELD IN MEMORY', { bold: true, color: BRANDDARK }),
  t(' note — a value ElevAIte picks up and carries forward — and the '),
  t('⤵ REUSED FROM MEMORY', { bold: true, color: '9A6A14' }),
  t(' note — an earlier value being typed in here.')
]));

/* stage 1 */
children.push(h2('Stage 1 — Salesforce: read the work order'));
children.push(para([
  t('ElevAIte opens the Salesforce case (the “blue case,” number 04168638) — the original ' +
    'work order. It reads the '),
  t('task description', { bold: true }),
  t(' (what’s being asked for) and the '),
  t('CID', { bold: true }),
  t(' — a client account number that identifies this advertiser everywhere else.')
]));
children.push(held([t('the CID and the task text.')]));
children.push(spacer());

/* stage 2 */
children.push(h2('Stage 2 — Orders / CEF: look up the audience targeting'));
children.push(para([
  t('ElevAIte opens the Orders tool and types in the CID it just memorized to search for the client. The ' +
    'Orders screen shows who the ads should reach. It reads the '),
  t('age range', { bold: true }),
  t(' (minimum and maximum) and '),
  t('gender', { bold: true }),
  t('.')
]));
children.push(reuse([t('the CID (to run the search).')]));
children.push(held([t('the age-minimum, age-maximum, and gender.')]));
children.push(spacer());

/* stage 3 */
children.push(h2('Stage 3 — Admin Tool: build the campaign'));
children.push(para([
  t('The heaviest stage. ElevAIte opens the Admin Tool, logs in, and types in the CID to find the client’s ' +
    'campaign. Then it builds the advertising, filling in real forms:')
]));
children.push(numItem([t('Creates an “ad set” ', { bold: true }),
  t('(the targeting container) and fills in the audience using the age range and gender memorized in Stage 2. ' +
    '(Small real-world wrinkle handled automatically: the Admin Tool says “All” where the Orders tool ' +
    'said “Both” — ElevAIte translates between them.)')]));
children.push(numItem([t('Creates the video ad ', { bold: true }),
  t('— types the ad name, headline, body text, call-to-action, and uploads the actual video file.')]));
children.push(numItem([t('Creates the carousel ad ', { bold: true }),
  t('— adds five slides, uploads the five carousel images in the correct order, and types each headline.')]));
children.push(numItem([t('Publishes ', { bold: true }),
  t('— and at that moment reads back the destination URL the campaign will send clicks to.')]));
children.push(reuse([t('the CID, the age range, and the gender.')]));
children.push(held([
  t('the '), t('destination URL', { bold: true }),
  t('. This is the value that bridges into Facebook — see the next stage.')
]));
children.push(spacer());

/* stage 4 */
children.push(h2('Stage 4 — Facebook Mockups: build the previews and capture the share links'));
children.push(para([
  t('This is the Admin → Facebook handoff people usually ask about — so here it is in full.',
    { bold: true, color: BRANDDARK })
]));
children.push(para([
  t('First, how the Facebook stage starts. ', { bold: true }),
  t('ElevAIte opens the Facebook Mockups site fresh. Nothing automatically links it to the Admin Tool — ' +
    'it’s a separate website that knows nothing about what just happened. ElevAIte navigates by hand, the ' +
    'way a person would:')
]));
children.push(numItem('waits for the Facebook page to finish loading,'));
children.push(numItem('opens the account switcher and selects the “RSA Mockups” account,'));
children.push(numItem('clicks into the campaign row (Sarah’s queue),'));
children.push(numItem('clicks into the ad set (“Garmin 3”).'));
children.push(para('Now it recreates the two ads as Facebook previews (“mockups”):'));
children.push(bullet([
  t('The video ad: ', { bold: true }),
  t('ElevAIte opens the create dialog, types the ad name, picks the Facebook page, fills the text fields, ' +
    'uploads the video, steps through the editor, and — crucially — in the destination-URL field it ' +
    'types in the destination URL it memorized at the end of Stage 3. This is the exact handoff: the Admin ' +
    'Tool never sent anything to Facebook; ElevAIte carried that URL in its memory and typed it here. It clicks ' +
    'Publish and Facebook generates a shareable preview link (an fb.me/… address), which ElevAIte reads ' +
    'off the screen.')
]));
children.push(bullet([
  t('The carousel ad: ', { bold: true }),
  t('the same process — types the ad name, picks the page, uploads all five carousel images at once, types ' +
    'the five headlines, types in the same memorized destination URL, publishes, and reads the second ' +
    'shareable preview link.')
]));
children.push(reuse([t('the destination URL (from Stage 3) — typed into both ads.')]));
children.push(held([
  t('the '), t('two fb.me preview links', { bold: true }),
  t(' (one video, one carousel). These are brand-new values Facebook invents on the spot — different on ' +
    'every run.')
]));
children.push(spacer());

/* stage 5 */
children.push(h2('Stage 5 — Wellspring: assemble the pre-live write-up'));
children.push(para([
  t('ElevAIte opens the Wellspring reference page, which holds a standard template used to describe a campaign ' +
    'before it goes live. The template has two blanks: “‹paste video mockup link›” and ' +
    '“‹paste carousel mockup link›.” ElevAIte reads the template and, in its own memory, ' +
    'swaps those blanks for the two fb.me links captured in Stage 4 — producing a finished description ' +
    'paragraph. Nothing is typed into Wellspring; it is only the source of the wording.')
]));
children.push(reuse([t('the two fb.me links (dropped into the template blanks).')]));
children.push(held([
  t('the '), t('finished pre-live description', { bold: true }), t(' (template + the two real links).')
]));
children.push(spacer());

/* stage 6 */
children.push(h2('Stage 6 — Salesforce: file the result and close out'));
children.push(para('Back in Salesforce, ElevAIte wraps up the paperwork:'));
children.push(numItem([t('Creates a “related case” ', { bold: true }),
  t('— a new follow-up ticket. It types in the CID and pastes the finished pre-live description (with the ' +
    'two real mockup links) into the description field. On save, Salesforce mints a brand-new case number ' +
    '(e.g. 04175921), which ElevAIte reads and remembers.')]));
children.push(numItem([t('Updates the original blue case ', { bold: true }),
  t('(04168638) status to “Pending Response from User.”')]));
children.push(numItem([t('Closes a second case ', { bold: true }),
  t('(04172233) with the comment “Mocks created, closing case” — and writes the related-case ' +
    'number into that comment so the two tickets are cross-referenced.')]));
children.push(reuse([t('the CID, the finished pre-live description, and the new related-case number.')]));
children.push(held([t('the '), t('related-case number', { bold: true }), t('.')]));

/* reports back */
children.push(h1('The job reports back'));
children.push(para('When the last case is closed, ElevAIte:'));
children.push(bullet([t('prints a ✅ RUN COMPLETE summary in the terminal (duration, related-case number, both mockup links), and')]));
children.push(bullet([t('posts a completion reply back into the same Teams chat the request came from — showing the real related-case number and both clickable fb.me mockup links from this run.')]));
children.push(para([
  t('The chat’s “working on it…” indicator disappears and is replaced by that finished reply. ' +
    'From the chat’s point of view, a request was sent and a complete answer came back — exactly like ' +
    'delegating the task to a colleague. If something goes wrong partway, ElevAIte instead posts a ❌ reply ' +
    'naming the failed step, closes the browser, and stays ready — the request can simply be sent again.')
]));

/* value */
children.push(h1('Why this matters'));
children.push(para([
  t('A job that normally means manually hopping between '),
  t('five separate business systems', { bold: true }),
  t(' — copying numbers and links by hand from one to the next, with all the typos and lost time that ' +
    'invites — is done end-to-end from a single chat message, accurately and the same way every time. The ' +
    '“copy from here, remember it, paste it there” work that used to live in a person’s head and ' +
    'clipboard is exactly what ElevAIte now carries in its memory and does on its own.')
]));

/* quick reference */
children.push(h1('Quick reference: what gets carried where'));
children.push(refTable([
  [{ text: 'Stage 1 · Salesforce' }, { text: 'CID (client account number)' }, { text: 'Stage 2 (search), Stage 3 (find campaign), Stage 6 (related case)' }],
  [{ text: 'Stage 2 · Orders' }, { text: 'Age range + gender' }, { text: 'Stage 3 (ad-set targeting)' }],
  [{ text: 'Stage 3 · Admin Tool' }, { text: 'Destination URL' }, { text: 'Stage 4 (typed into both Facebook ads)' }],
  [{ text: 'Stage 4 · Facebook' }, { text: 'Two fb.me preview links' }, { text: 'Stage 5 (filled into the template)' }],
  [{ text: 'Stage 5 · Wellspring' }, { text: 'Finished pre-live description' }, { text: 'Stage 6 (related-case description)' }],
  [{ text: 'Stage 6 · Salesforce' }, { text: 'New related-case number' }, { text: 'Stage 6 (written into the closing comment)' }]
]));

/* ---------- document ---------- */
const doc = new Document({
  background: { color: PAGEBG },
  numbering: { config: [
    { reference: 'bul', levels: [{ level: 0, format: 'bullet', text: '•',
      alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 460, hanging: 260 } } } }] },
    { reference: 'num', levels: [{ level: 0, format: 'decimal', text: '%1.',
      alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 460, hanging: 260 } } } }] }
  ] },
  styles: { default: { document: { run: { font: 'Arial', size: 22, color: TEXT } } } },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 },
      margin: { top: 1296, right: 1440, bottom: 1296, left: 1440 } } },
    children
  }]
});

const out = path.join(__dirname, 'How-ElevAIte-Works.docx');
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(out, buf); console.log('wrote ' + out); });
