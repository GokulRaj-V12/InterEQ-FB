/* InterEQ Salesforce (Lightning) mock — behavior.
   "Dumb" site: forms + display only. Playwright carries the data spine
   (data/campaign.json) in memory and types each value. Stable IDs are the
   contract — see sites/salesforce/CLAUDE.md.

   Two fixed cases (anonymized per data/workflow-notes.md):
     04168638 — the main "blue" case (start of the flow; CID + task text).
     04172233 — the onboarding case closed at the very end ("Mocks created…").
   Creating the related case mints 04175921 and surfaces it (#related-case-id). */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const STATUS_OPTIONS = [
    "--None--", "New", "In Progress", "Pending Response from User",
    "Pending Update by Extended Service Team",
    "Update Completed by Extended Service Team", "Future Action Date", "Closed"
  ];

  const MAIN_CASE = "04168638";
  const CLOSE_CASE = "04172233";
  const NEW_RELATED_ID = "04175921"; // minted when the related case is created

  /* ----------------------------------------------------------- */
  /* Case records                                                */
  /* ----------------------------------------------------------- */
  const CASES = {};

  CASES[MAIN_CASE] = {
    number: MAIN_CASE,
    owner: "Sarah Woods",
    accountOwner: "Nikki Powell",
    accountName: "Accord Camber Littleton Camber Co Garmin",
    requestCategory: "",
    status: "New",
    ageDays: "3",
    buttons: ["+ Follow", "Edit", "Change Owner", "Clone"],
    subject: "New Social Ads Order Paid",
    // The blue-case description: boilerplate + the task instructions Playwright reads.
    description:
      "Status: New\n\n" +
      "Account: Accord Camber Littleton Camber Co Garmin - USA_628642\n\n" +
      "<span id=\"case-task-text\">Create the ad set/ad in admin, make the mock in fb and " +
      "the pre-live related case. Change the case status to 'Pending Response from User', " +
      "then close blue case 04172233 with the comment 'Mocks created, closing case'.</span>\n\n" +
      "Please ensure all tasks are aligned and up to date with this new payment cycle. " +
      "Reach out to your manager with any questions or if this account must be reassigned. " +
      "The SLA to acknowledge and close this case is 1 business day.\n\n" +
      "Type: New Social Ads Order Paid Issue Type:\n\n" +
      "Created By: FlexTicketer Integration User",
    campaigns: [{
      name: "Accord Camber – Littleton Ultimate Traditional WC",
      cid: "4767559",
      mcid: "3001244767",
      product: "Social Ads - Facebook",
      status: "New"
    }],
    relatedCases: [],
    comments: [],
    counts: { attachments: 0, files: 0, history: 0, emails: 0, activities: 0, actHistory: 0 }
  };

  CASES[CLOSE_CASE] = {
    number: CLOSE_CASE,
    owner: "Sarah Woods",
    accountOwner: "Nikki Powell",
    accountName: "Accord Camber Littleton Camber Co Garmin",
    requestCategory: "",
    status: "New",
    ageDays: "5",
    buttons: ["+ Follow", "Edit", "CEF", "Change Owner", "Change Record Type", "Clone", "Reassignment"],
    subject: "41095003/Social Ads for Accord Camber Littleton Camber Co Garmin is ready for Onboarding - Facebook Analyst",
    description:
      "Please go ahead and retrieve creatives from FTP site using the following value " +
      "under Order Information to complete Social Mockup:\n" +
      "Order Number / GMAID: USA_628642.",
    cidField: "",
    section: "SOC Website Clicks with Detailed Targeting",
    onboardingNotes: "",
    creativeStatus: [
      { atol: "FP-41094994", material: "41094994", status: "DONE", proof: "" },
      { atol: "FP-41095003", material: "41095003", status: "DONE", proof: "" }
    ],
    campaigns: null,
    relatedCases: [],
    comments: [
      {
        author: "Chris Shelby", pub: true, date: "1/28/2026 3:33 PM",
        text: "CORRECTION.\n\nFP - 41095003. Not what I listed below.\n\nSorry,\nChris"
      },
      {
        author: "Chris Shelby", pub: true, date: "1/28/2026 3:32 PM",
        text: "Hi Sarah,\n\nCC notes images are available at FP-41080186.\n\nAd Word doc attached."
      }
    ],
    counts: { attachments: 1, files: 1, history: 10, emails: 0, activities: 0, actHistory: 4 }
  };

  let currentCase = MAIN_CASE;
  let statusEditing = false;

  /* ----------------------------------------------------------- */
  /* Helpers                                                     */
  /* ----------------------------------------------------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function show(view) {
    ["view-case", "view-related-step1", "view-related-step2"].forEach((v) =>
      $(v).classList.toggle("hidden", v !== view));
    window.scrollTo(0, 0);
  }

  function toast(html, persistent) {
    const t = document.createElement("div");
    t.className = "toast-success";
    t.innerHTML = "✓&nbsp; " + html;
    const x = document.createElement("button");
    x.className = "toast-x";
    x.innerHTML = "&#10005;";
    x.addEventListener("click", () => t.remove());
    t.appendChild(x);
    $("toast-host").appendChild(t);
    if (!persistent) setTimeout(() => { if (t.parentNode) t.remove(); }, 5000);
  }

  function nowStamp() {
    const d = new Date();
    let h = d.getHours(); const am = h < 12 ? "AM" : "PM"; h = h % 12 || 12;
    const m = String(d.getMinutes()).padStart(2, "0");
    return (d.getMonth() + 1) + "/" + d.getDate() + "/" + d.getFullYear() + " " + h + ":" + m + " " + am;
  }

  /* ----------------------------------------------------------- */
  /* Case renderer                                               */
  /* ----------------------------------------------------------- */
  function showCase(num) {
    currentCase = num;
    statusEditing = false;
    $("edit-footer").classList.add("hidden");
    renderCase();
    show("view-case");
  }

  function renderCase() {
    const c = CASES[currentCase];

    $("case-number").textContent = c.number;
    $("case-actions").innerHTML = c.buttons
      .map((b) => "<button class='btn-neutral' type='button'>" + esc(b) + "</button>").join("");

    $("case-highlights").innerHTML =
      hl("Case Owner", "<a>" + esc(c.owner) + "</a> \u{1F464}") +
      hl("Account Owner", esc(c.accountOwner)) +
      hl("Account Name", "<a id='case-client'>" + esc(c.accountName) + "</a>") +
      hl("Request Category", esc(c.requestCategory) || "&nbsp;") +
      hl("Status", "<span id='case-status-display'>" + esc(c.status) + "</span>") +
      hl("Case Age Business Days", esc(c.ageDays));

    renderQuicklinks(c);
    renderCreativeStatus(c);
    renderDetails(c);
    renderRelated(c);
    renderRelatedCases(c);
    renderComments(c);
    selectTab("details");
  }

  function hl(label, valueHtml) {
    return "<div class='hl'><div class='hl-label'>" + label + "</div>" +
      "<div class='hl-value'>" + valueHtml + "</div></div>";
  }

  function renderQuicklinks(c) {
    const items = [
      ["Case Comments", c.comments.length, "#06a59a", "\u{1F4AC}"],
      ["Emails", c.counts.emails, "#939393", "✉"],
      ["Open Activities", c.counts.activities, "#3ba755", "\u{1F4C5}"],
      ["Attachments", c.counts.attachments, "#939393", "\u{1F4CE}"],
      ["Activity History", c.counts.actHistory, "#3ba755", "⏱"],
      ["Related Cases", c.relatedCases.length, "#f2606b", "\u{1F4BC}"],
      ["Case History", c.counts.history, "#f2606b", "\u{1F552}"],
      ["Files", c.counts.files, "#939393", "\u{1F4C4}"]
    ];
    $("quicklinks").innerHTML = items.map((it, i) => {
      const idAttr = it[0] === "Related Cases" ? " id='related-cases-count'" : "";
      return "<span class='ql'><span class='dot' style='background:" + it[2] + "'>" + it[3] + "</span>" +
        "<a" + idAttr + (it[0] === "Related Cases" ? " class='ql-related'" : "") + ">" +
        it[0] + " (" + it[1] + ")</a></span>";
    }).join("");
    const rel = $("quicklinks").querySelector(".ql-related");
    if (rel) rel.addEventListener("click", () => selectTab("related-cases"));
  }

  function renderCreativeStatus(c) {
    const card = $("creative-status-card");
    if (!c.creativeStatus) { card.classList.add("hidden"); card.innerHTML = ""; return; }
    card.classList.remove("hidden");
    card.innerHTML =
      "<div class='panel-strip'><span class='p-icon' style='background:#5867e8'>✷</span>" +
      "<span class='p-title'>Creative Status</span></div>" +
      "<div class='panel-body'>" +
      "<div style='color:#444'>Creative Status information is received from ATOL in near real time.</div>" +
      "<div style='margin:6px 0;color:#706e6b'>" + c.creativeStatus.length + " of " + c.creativeStatus.length + " items</div>" +
      "<table class='sf-table'><tr><th>Creative Number (ATOL) ▾</th><th>Material Number ▾</th>" +
      "<th>Material Status ▾</th><th>URL to Proof ▾</th></tr>" +
      c.creativeStatus.map((r) =>
        "<tr><td>" + r.atol + "</td><td>" + r.material + "</td><td>" + r.status + "</td><td>" + (r.proof || "—") + "</td></tr>"
      ).join("") +
      "</table></div>";
  }

  function renderDetails(c) {
    let html = "";

    html += "<div class='sec-head'><span class='chev'>∨</span>Contact Information</div>";
    html += "<div class='sec-grid'>" +
      frow("Contact Name", "<a>Support InterEQ</a>") +
      frow("Case Owner", "<a>" + esc(c.owner) + "</a>") +
      frow("Contact Email", "<a>survey@intereq.com</a>") +
      frow("Comment Update", "") +
      frow("Contact Phone", "(972) 267-2222") +
      frow("Parent Case", "", true) +
      "</div>";

    html += "<div class='sec-head'><span class='chev'>∨</span>Account and Order Information</div>";
    html += "<div class='sec-grid'>" +
      frow("Account Name", "<a>" + esc(c.accountName) + "</a>") +
      frow("Account Number", "AP-1508082") +
      frow("Google Verification Status", "", true) +
      frow("GMAID", "USA_628642", true) +
      frow("Account Market", "New England") +
      (c.cidField !== undefined ? frow("CID", esc(c.cidField), true) : "") +
      (c.section ? frow("Section", esc(c.section)) : "") +
      "</div>";

    html += "<div class='sec-head'><span class='chev'>∨</span>Details and Special Instructions</div>";
    html += "<div class='sec-grid one'>" +
      "<div class='frow' id='status-row'><span class='flabel'>Status</span>" +
        "<span class='fvalue' id='status-value'>" + esc(c.status) + "</span>" +
        "<button class='pencil' id='status-edit-btn' title='Edit Status'>✎</button></div>" +
      frow("Subject", esc(c.subject)) +
      "<div class='frow'><span class='flabel'>Description</span>" +
        "<span class='fvalue'>" + c.description + "</span></div>" +
      (c.onboardingNotes !== undefined ? frow("Onboarding Notes", esc(c.onboardingNotes), true) : "") +
      "</div>";

    if (c.campaigns) {
      html += "<div class='sec-head'><span class='chev'>∨</span>Related Information</div>";
      html += "<div class='tbl-wrap'><div class='tbl-caption'>Related Campaigns</div>" +
        "<table class='sf-table'><tr><th>Campaign Name</th><th>CID</th><th>MCID</th><th>Product</th><th>Status</th></tr>" +
        c.campaigns.map((k) =>
          "<tr><td><a id='case-campaign-name'>" + esc(k.name) + "</a></td>" +
          "<td id='case-cid'>" + esc(k.cid) + "</td><td>" + esc(k.mcid) + "</td>" +
          "<td>" + esc(k.product) + "</td><td>" + esc(k.status) + "</td></tr>"
        ).join("") +
        "</table></div>";
      html += "<div class='sec-grid' style='margin-top:6px'>" +
        frow("InterEQ Case", "04211122") +
        frow("InterEQ Id", "500Qp00000alvsXIAQ") +
        frow("InterEQ Case Owner", "Sent to InterEQ Flex Tickets") +
        frow("InterEQ Status", "New") +
        "</div>";
    }

    $("pane-details").innerHTML = html;
    $("status-edit-btn").addEventListener("click", startStatusEdit);
  }

  function frow(label, valueHtml, pencil) {
    return "<div class='frow'><span class='flabel'>" + label + "</span>" +
      "<span class='fvalue'>" + (valueHtml || "") + "</span>" +
      (pencil ? "<button class='pencil' title='Edit'>✎</button>" : "") + "</div>";
  }

  function renderRelated(c) {
    $("pane-related").innerHTML =
      "<div class='panel-body' style='color:#706e6b'>" +
      "Cases, emails and activities related to this case appear here.</div>";
  }

  function renderRelatedCases(c) {
    let html =
      "<div class='panel-strip'><span class='p-icon'>\u{1F4BC}</span>" +
      "<span class='p-title'>Related Cases (" + c.relatedCases.length + ")</span>" +
      "<span class='p-actions'>" +
      "<button class='btn-neutral' id='new-related-case-btn' type='button'>Create New Related Case</button>" +
      "</span></div>";

    if (c.relatedCases.length) {
      html += "<div class='panel-body'><table class='sf-table'>" +
        "<tr><th></th><th>Case № ▾</th><th>Subject</th><th>Priority</th>" +
        "<th>Date/Time Opened</th><th>Status</th><th>Owner</th></tr>" +
        c.relatedCases.map((n, i) => {
          const rc = CASES[n];
          return "<tr><td>" + (i + 1) + "</td>" +
            "<td><a class='rc-link' data-case='" + n + "'>" + n + "</a></td>" +
            "<td>" + esc(rc.subject) + "</td><td>Medium</td>" +
            "<td>" + esc(rc.opened || "") + "</td><td>" + esc(rc.status) + "</td>" +
            "<td>" + esc(rc.owner) + "</td></tr>";
        }).join("") +
        "</table></div>";
    } else {
      html += "<div class='panel-body' style='color:#706e6b'>No related cases yet.</div>";
    }

    html += "<div class='panel-foot'>" +
      "<button class='btn-darkblue' type='button'>Create Active Shopper Network Matchback</button></div>";
    html += "<div class='sec-head'><span class='chev'>›</span>Active Shopper Network Cadence (0)</div>";

    $("pane-related-cases").innerHTML = html;
    $("new-related-case-btn").addEventListener("click", () => {
      // wizard always hangs off the main blue case in this demo
      $("relform-parent-number").textContent = MAIN_CASE;
      $("related-followup-radio").checked = false;
      $("related-immediate-radio").checked = false;
      show("view-related-step1");
    });
    $("pane-related-cases").querySelectorAll(".rc-link").forEach((a) =>
      a.addEventListener("click", () => showCase(a.getAttribute("data-case"))));
  }

  function renderComments(c) {
    $("comments-count").textContent = "Case Comments (" + c.comments.length + ")";
    $("files-count").textContent = "Files (" + c.counts.files + ")";
    $("comments-list").innerHTML = c.comments.map((m, i) =>
      "<div class='comment-card'>" +
      "<div class='c-author'><a>" + esc(m.author) + "</a></div>" +
      "<div class='c-meta'>Public: " + (m.pub ? "☑" : "☐") +
      " &nbsp;·&nbsp; Created Date: " + esc(m.date) + "</div>" +
      "<div class='c-text'" + (i === 0 ? " id='latest-comment'" : "") + ">" + esc(m.text) + "</div>" +
      "</div>"
    ).join("");
  }

  /* ----------------------------------------------------------- */
  /* Record tabs                                                 */
  /* ----------------------------------------------------------- */
  function selectTab(which) {
    const map = { details: "pane-details", related: "pane-related", "related-cases": "pane-related-cases" };
    Object.keys(map).forEach((k) => {
      $("tab-" + k).classList.toggle("active", k === which);
      $(map[k]).classList.toggle("hidden", k !== which);
    });
  }
  $("tab-details").addEventListener("click", () => selectTab("details"));
  $("tab-related").addEventListener("click", () => selectTab("related"));
  $("tab-related-cases").addEventListener("click", () => selectTab("related-cases"));

  /* ----------------------------------------------------------- */
  /* Inline status edit                                          */
  /* ----------------------------------------------------------- */
  function startStatusEdit() {
    if (statusEditing) return;
    statusEditing = true;
    const c = CASES[currentCase];
    const holder = $("status-value");
    holder.innerHTML = "";
    const sel = document.createElement("select");
    sel.id = "case-status";
    sel.className = "inline-edit";
    STATUS_OPTIONS.forEach((o) => {
      const opt = document.createElement("option");
      opt.textContent = o;
      sel.appendChild(opt);
    });
    sel.value = c.status;
    holder.appendChild(sel);
    $("edit-footer").classList.remove("hidden");
    sel.focus();
  }

  $("case-status-save").addEventListener("click", () => {
    const sel = $("case-status");
    if (sel) CASES[currentCase].status = sel.value;
    statusEditing = false;
    $("edit-footer").classList.add("hidden");
    renderCase();
    toast("Case <a>" + CASES[currentCase].number + "</a> was saved.");
  });
  $("status-cancel-btn").addEventListener("click", () => {
    statusEditing = false;
    $("edit-footer").classList.add("hidden");
    renderCase();
  });

  /* ----------------------------------------------------------- */
  /* Related-case wizard                                         */
  /* ----------------------------------------------------------- */
  $("related-next-btn").addEventListener("click", () => {
    $("related-case-type").value = "--None--";
    $("related-case-routing").value = "--None--";
    $("related-case-subject").value = "";
    $("related-case-cid").value = "";
    $("related-case-description").value = "";
    show("view-related-step2");
  });

  $("create-related-case-btn").addEventListener("click", () => {
    const subject = $("related-case-subject").value.trim();
    const description = $("related-case-description").value;
    const cid = $("related-case-cid").value.trim();

    CASES[NEW_RELATED_ID] = {
      number: NEW_RELATED_ID,
      owner: "InterEQ Operator",
      accountOwner: "Nikki Powell",
      accountName: CASES[MAIN_CASE].accountName,
      requestCategory: "",
      status: "New",
      ageDays: "0",
      buttons: ["+ Follow", "Edit", "Change Owner", "Clone"],
      subject: subject || "On Hold - Facebook Mockup Approval",
      description: esc(description),
      cidField: cid,
      opened: nowStamp(),
      campaigns: null,
      relatedCases: [],
      comments: [],
      counts: { attachments: 0, files: 0, history: 1, emails: 0, activities: 0, actHistory: 0 }
    };
    if (CASES[MAIN_CASE].relatedCases.indexOf(NEW_RELATED_ID) < 0) {
      CASES[MAIN_CASE].relatedCases.push(NEW_RELATED_ID);
    }

    showCase(NEW_RELATED_ID);
    // persistent toast — Playwright reads #related-case-id out of it
    toast("Related Case <a id='related-case-id'>" + NEW_RELATED_ID + "</a> was created.", true);
  });

  /* ----------------------------------------------------------- */
  /* New Case Comment modal                                      */
  /* ----------------------------------------------------------- */
  $("new-comment-btn").addEventListener("click", () => {
    $("comment-body").value = "";
    $("comment-public").checked = false;
    $("comment-notify").checked = false;
    $("comment-overlay").classList.remove("hidden");
    $("comment-body").focus();
  });
  function closeCommentModal() { $("comment-overlay").classList.add("hidden"); }
  $("comment-cancel-btn").addEventListener("click", closeCommentModal);
  $("comment-x").addEventListener("click", closeCommentModal);

  $("comment-save-btn").addEventListener("click", () => {
    const body = $("comment-body").value.trim();
    if (!body) return;
    CASES[currentCase].comments.unshift({
      author: "InterEQ Operator",
      pub: $("comment-public").checked,
      date: nowStamp(),
      text: body
    });
    closeCommentModal();
    renderComments(CASES[currentCase]);
    renderQuicklinks(CASES[currentCase]);
    toast("Comment was added to Case <a>" + CASES[currentCase].number + "</a>.");
  });

  /* ----------------------------------------------------------- */
  /* Global search                                               */
  /* ----------------------------------------------------------- */
  const searchInput = $("global-search");
  const dropdown = $("search-dropdown");

  function runSearch() {
    const q = searchInput.value.trim();
    if (!q) { dropdown.classList.add("hidden"); return; }
    const matches = Object.keys(CASES).filter((n) => n.indexOf(q) >= 0);
    const host = $("search-results");
    host.innerHTML = "";
    matches.forEach((n, i) => {
      const item = document.createElement("div");
      item.className = "sd-item";
      if (i === 0) item.id = "search-result-case";
      item.innerHTML =
        "<span class='case-icon' style='width:24px;height:24px;font-size:12px'>\u{1F4BC}</span>" +
        "<span><span class='sd-title'>" + n + "</span><br />" +
        "<span class='sd-sub'>Case • " + esc(CASES[n].subject) + "</span></span>";
      item.addEventListener("click", () => {
        dropdown.classList.add("hidden");
        searchInput.value = "";
        showCase(n);
      });
      host.appendChild(item);
    });
    const more = document.createElement("a");
    more.className = "sd-more";
    more.textContent = "Show more results for “" + q + "”";
    host.appendChild(more);
    dropdown.classList.toggle("hidden", matches.length === 0);
  }

  searchInput.addEventListener("input", runSearch);
  searchInput.addEventListener("focus", runSearch);
  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target) && e.target !== searchInput) {
      dropdown.classList.add("hidden");
    }
  });

  /* nav "Cases" → back to the main blue case (handy fallback) */
  $("nav-cases").addEventListener("click", () => showCase(MAIN_CASE));

  /* ----------------------------------------------------------- */
  /* Init — land on the blue case (optionally #case/<number>)    */
  /* ----------------------------------------------------------- */
  const m = location.hash.match(/^#case\/(\d+)$/);
  showCase(m && CASES[m[1]] ? m[1] : MAIN_CASE);
})();
