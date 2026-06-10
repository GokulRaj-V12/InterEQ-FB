/* InterEQ demo — Facebook (Meta) Ads Manager mock.
   "Dumb" site: forms + display only. Playwright carries the data spine and types each value.
   Flow: switch account → RSA Mockups → Sarah's Mockups campaign → Garmin 3 ad set → Ads,
   then Create the video + carousel ads, Publish, and read out the generated fb.me share links
   (#mockup-link-video / #mockup-link-carousel). See sites/facebook/CLAUDE.md for the ID contract. */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ASSET = "../../assets/";

  /* ----------------------------------------------------------- */
  /* Seed scenery data                                           */
  /* ----------------------------------------------------------- */
  const CTA_OPTIONS = [
    "No Button", "Learn More", "Shop Now", "Sign Up", "Book Now",
    "Contact Us", "Get Quote", "Download", "Apply Now", "See Menu", "Subscribe"
  ];

  const ACCOUNTS = [
    { id: "A102_Demo_Advertiser", name: "A102_Demo_Advertiser" },
    { id: "7516973889471", name: "RSA Mockups", rsa: true },
    { id: "8233190044812", name: "RSA Mockups NEW" }
  ];

  const DEMO_CAMPAIGNS = [
    { name: "C102931_democlinic_DMA" },
    { name: "C104773_demoschool_DMA" },
    { name: "C116570_demodental_DMA" },
    { name: "C100313_demoauto_DMA" }
  ];

  const RSA_CAMPAIGNS = [
    { name: "Adam's Mockups" },
    { name: "Sarah's Mockups", target: true },
    { name: "Sarah's Mockups DAC" },
    { name: "Annie's Mockups" },
    { name: "Annie's Mockups DAC" }
  ];

  const SARAH_ADSETS = [
    { name: "Garmin 3", target: true },
    { name: "D.B. Horton" },
    { name: "D.B. Horton - Copy" },
    { name: "Little Gym" },
    { name: "Resola Physiotherapy" }
  ];

  // Pre-existing scenery ads under Garmin 3. Published ads are appended to this list.
  const GARMIN_ADS = [
    { name: "RS Monger & Sons Ultimate Traditional WC Video", thumb: ASSET + "carousel-3-home-office.png", on: false },
    { name: "Ervin Architectural Products Modern WC Video", thumb: ASSET + "carousel-1-living-room.png", on: false },
    { name: "Millwork Masters Topsfield Ultimate Traditional WC", thumb: ASSET + "carousel-2-sliding-doors.png", on: false }
  ];

  const ACCOUNT_MEDIA = [
    { name: "Garmin Video 1.28.25", src: ASSET + "41095003_1080x1350.mp4", type: "video" },
    { name: "Living Room 1080×1350", src: ASSET + "carousel-1-living-room.png", type: "image" },
    { name: "Sliding Doors 1080×1350", src: ASSET + "carousel-2-sliding-doors.png", type: "image" },
    { name: "Home Office 1080×1350", src: ASSET + "carousel-3-home-office.png", type: "image" },
    { name: "Home Gym 1080×1350", src: ASSET + "carousel-4-home-gym.png", type: "image" },
    { name: "Logo 1080×1080", src: ASSET + "carousel-5-logo.png", type: "image" },
    { name: "Clear Water 1920×1080", src: ASSET + "carousel-3-home-office.png", type: "image" },
    { name: "Showroom 1080×1350", src: ASSET + "carousel-4-home-gym.png", type: "image" }
  ];

  const CAROUSEL_ASSETS = [
    ASSET + "carousel-1-living-room.png",
    ASSET + "carousel-2-sliding-doors.png",
    ASSET + "carousel-3-home-office.png",
    ASSET + "carousel-4-home-gym.png",
    ASSET + "carousel-5-logo.png"
  ];

  /* ----------------------------------------------------------- */
  /* App state                                                   */
  /* ----------------------------------------------------------- */
  const state = {
    account: ACCOUNTS[0],
    level: "campaigns",          // campaigns | adsets | ads
    drilledCampaign: false,
    drilledAdset: false,
    ads: GARMIN_ADS.slice(),     // ads currently shown under Garmin 3
    editor: null,                // active editor draft
    wizardStep: 0
  };

  const WIZARD_STEPS = ["text", "media", "crop", "enhancements"];

  /* ----------------------------------------------------------- */
  /* Helpers                                                     */
  /* ----------------------------------------------------------- */
  function fillCtaSelect(sel) {
    sel.innerHTML = "";
    CTA_OPTIONS.forEach((c) => {
      const o = document.createElement("option");
      o.textContent = c;
      sel.appendChild(o);
    });
    sel.value = "Learn More";
  }

  function randToken(len) {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let s = "";
    for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function toast(html, opts) {
    opts = opts || {};
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = html;
    document.body.appendChild(t);
    if (opts.linkText && opts.onLink) {
      const link = document.createElement("span");
      link.className = "t-link";
      link.textContent = opts.linkText;
      link.onclick = opts.onLink;
      t.appendChild(link);
    }
    if (opts.timeout !== 0) {
      setTimeout(() => { if (t.parentNode) t.remove(); }, opts.timeout || 4000);
    }
    return t;
  }

  /* ----------------------------------------------------------- */
  /* Level tabs + table rendering                                */
  /* ----------------------------------------------------------- */
  function setLevel(level) {
    state.level = level;
    $("tab-campaigns").classList.toggle("active", level === "campaigns");
    $("tab-adsets").classList.toggle("active", level === "adsets");
    $("tab-ads").classList.toggle("active", level === "ads");
    $("page-title").textContent =
      level === "campaigns" ? "Campaigns" : level === "adsets" ? "Ad sets" : "Ads";

    const adsetsBadge = $("adsets-badge");
    adsetsBadge.classList.toggle("hidden", !state.drilledCampaign);
    adsetsBadge.textContent = "for 1 Campaign";
    const adsBadge = $("ads-badge");
    adsBadge.classList.toggle("hidden", !state.drilledAdset);
    adsBadge.textContent = "for 1 Ad set";

    renderTable();
  }

  function renderTable() {
    const head = $("table-head");
    const body = $("table-body");
    head.innerHTML = "";
    body.innerHTML = "";

    if (state.level === "campaigns") {
      head.innerHTML = row("th", ["", "Campaign", "Delivery", "Bid strategy", "Budget", "Results"]);
      const list = state.account.rsa ? RSA_CAMPAIGNS : DEMO_CAMPAIGNS;
      list.forEach((c) => body.appendChild(campaignRow(c)));
      $("results-count").textContent = "Results from " + list.length + " campaigns";
    } else if (state.level === "adsets") {
      head.innerHTML = row("th", ["", "Ad set", "Delivery", "Bid strategy", "Budget", "Results"]);
      SARAH_ADSETS.forEach((a) => body.appendChild(adsetRow(a)));
      $("results-count").textContent = "Results from " + SARAH_ADSETS.length + " ad sets";
    } else {
      head.innerHTML = row("th", ["", "Ad", "Delivery", "Mockup link", "Results"]);
      state.ads.forEach((a) => body.appendChild(adRow(a)));
      $("results-count").textContent = "Results from " + state.ads.length + " ads";
    }
  }

  function row(tag, cells) {
    return "<tr>" + cells.map((c, i) =>
      "<" + tag + (i === 0 ? ' class="col-toggle"' : "") + ">" + c + "</" + tag + ">"
    ).join("") + "</tr>";
  }

  function toggleCell(on) {
    return '<div class="switch ' + (on ? "" : "off") + '"><span class="track"></span></div>';
  }

  function campaignRow(c) {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td class='col-toggle'>" + toggleCell(false) + "</td>" +
      "<td><a class='name-link'>" + c.name + "</a></td>" +
      "<td class='muted'>— Off</td><td class='muted'>Highest volume</td>" +
      "<td class='muted'>Using campaign…</td><td class='muted'>—</td>";
    const link = tr.querySelector(".name-link");
    if (c.target) link.id = "campaign-row-sarah";
    link.addEventListener("click", () => {
      if (!c.target) return; // only the target campaign drills in
      state.drilledCampaign = true;
      setLevel("adsets");
    });
    return tr;
  }

  function adsetRow(a) {
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td class='col-toggle'>" + toggleCell(false) + "</td>" +
      "<td><a class='name-link'>" + a.name + "</a></td>" +
      "<td class='muted'>— Off</td><td class='muted'>Highest volume</td>" +
      "<td class='muted'>Using campaign…</td><td class='muted'>—</td>";
    const link = tr.querySelector(".name-link");
    if (a.target) link.id = "adset-row-garmin";
    link.addEventListener("click", () => {
      if (!a.target) return;
      state.drilledAdset = true;
      setLevel("ads");
    });
    return tr;
  }

  function adRow(a) {
    const tr = document.createElement("tr");
    if (a.published) tr.classList.add("selected");
    const thumb = a.thumb
      ? "<img class='row-thumb' src='" + a.thumb + "' alt='' />"
      : "<span class='row-thumb'></span>";
    let mockupCell = "<span class='muted'>—</span>";
    if (a.published && a.mockupUrl) {
      mockupCell =
        "<a class='mockup-link' id='mockup-link-" + a.kind + "' href='" + a.mockupUrl + "'>" +
        "🔗 " + a.mockupUrl + "</a>";
    }
    const status = a.published
      ? "<span class='status-chip published'>Published</span>"
      : "<span class='muted'>— Off</span>";
    tr.innerHTML =
      "<td class='col-toggle'>" + toggleCell(!!a.published) + "</td>" +
      "<td><div class='ad-cell'>" + thumb +
        "<div class='ad-cell-body'><div class='name-link'>" + a.name + "</div>" +
        "<div class='row-meta'>Garmin 3 · " + (a.kind === "carousel" ? "Carousel" : a.published ? "Single video" : "Ad") + "</div></div></div></td>" +
      "<td>" + status + "</td>" +
      "<td>" + mockupCell + "</td>" +
      "<td class='muted'>—</td>";
    if (a.published && a.mockupUrl) {
      tr.querySelector(".mockup-link").addEventListener("click", (e) => {
        e.preventDefault();
        openShare(a.mockupUrl);
      });
    }
    return tr;
  }

  /* ----------------------------------------------------------- */
  /* Account switcher                                            */
  /* ----------------------------------------------------------- */
  function renderAccountResults() {
    const q = $("account-search-input").value.trim().toLowerCase();
    const host = $("account-results");
    host.innerHTML = "";
    const matches = ACCOUNTS.filter((a) =>
      !q || a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)
    );
    $("account-results-label").textContent = q ? matches.length + " accounts" : "Recent";
    matches.forEach((a) => {
      const el = document.createElement("div");
      el.className = "acct-option";
      if (a.rsa) el.id = "account-option-rsa";
      el.innerHTML =
        "<span class='ao-dot'></span><div class='ao-text'>" +
        "<div class='ao-name'>" + a.name + "</div>" +
        "<div class='ao-id'>Ad account · " + a.id + "</div></div>";
      el.addEventListener("click", () => selectAccount(a));
      host.appendChild(el);
    });
  }

  function selectAccount(a) {
    state.account = a;
    $("current-account-name").textContent = a.name;
    $("account-dropdown").classList.add("hidden");
    state.drilledCampaign = false;
    state.drilledAdset = false;
    setLevel("campaigns");
  }

  /* ----------------------------------------------------------- */
  /* Create dialog                                               */
  /* ----------------------------------------------------------- */
  function openCreateDialog() {
    $("dialog-ad-name").value = "";
    $("dialog-continue-btn").disabled = true;
    $("create-overlay").classList.remove("hidden");
    $("dialog-ad-name").focus();
  }
  function closeCreateDialog() { $("create-overlay").classList.add("hidden"); }

  /* ----------------------------------------------------------- */
  /* Ad editor                                                   */
  /* ----------------------------------------------------------- */
  function openEditor(adName) {
    state.editor = {
      adName: adName,
      format: null,           // "single" | "carousel"
      creativeKind: "video",  // "video" | "image" (single only)
      page: "",
      primaryText: "",
      headline: "",
      description: "",
      cta: "Learn More",
      mediaSrc: "",
      mediaType: "",
      carouselFiles: [],
      destination: "",
      creativeReady: false
    };

    $("ad-name-input").value = adName;
    $("editor-crumb-leaf").textContent = adName;
    $("fb-page").value = "";
    $("destination-url").value = "";
    document.querySelectorAll("input[name='ad-format']").forEach((r) => (r.checked = false));
    document.querySelectorAll(".format-opt").forEach((o) => o.classList.remove("selected"));
    $("creative-single").classList.remove("hidden");
    $("creative-carousel").classList.add("hidden");
    $("creative-summary").classList.add("hidden");
    $("creative-check").style.display = "none";
    $("setup-menu").classList.add("hidden");
    $("carousel-cards").innerHTML = "";
    $("carousel-primary-text").value = "";
    $("publish-btn").disabled = true;

    renderEditorRail(adName);
    renderPreview();
    $("ad-editor").classList.remove("hidden");
  }

  function closeEditor() {
    $("ad-editor").classList.add("hidden");
    state.editor = null;
  }

  function renderEditorRail(activeName) {
    const host = $("editor-rail-list");
    host.innerHTML = "";
    const names = [activeName].concat(GARMIN_ADS.map((a) => a.name));
    names.forEach((n, i) => {
      const el = document.createElement("div");
      el.className = "rail-ad" + (i === 0 ? " active" : "");
      el.innerHTML = "<span class='ra-dot'></span><span>" + n + "</span>";
      host.appendChild(el);
    });
  }

  function setFormat(fmt) {
    const ed = state.editor;
    ed.format = fmt;
    document.querySelectorAll(".format-opt").forEach((o) => o.classList.remove("selected"));
    if (fmt === "single") {
      $("format-single-wrap").classList.add("selected");
      $("creative-single").classList.remove("hidden");
      $("creative-carousel").classList.add("hidden");
    } else if (fmt === "carousel") {
      $("format-carousel-wrap").classList.add("selected");
      $("creative-single").classList.add("hidden");
      $("creative-carousel").classList.remove("hidden");
    } else {
      $("format-collection-wrap").classList.add("selected");
    }
    refreshPublish();
    renderPreview();
  }

  function refreshPublish() {
    const ed = state.editor;
    if (!ed) return;
    let ok = !!ed.page && !!ed.format;
    if (ed.format === "carousel") ok = ok && ed.carouselFiles.length >= 2;
    else if (ed.format === "single") ok = ok && ed.creativeReady;
    else ok = false; // collection not supported in demo
    $("publish-btn").disabled = !ok;
  }

  /* ---- creative wizard (single image/video) ---- */
  function openWizard(kind) {
    state.editor.creativeKind = kind;
    state.wizardStep = 0;
    setWizardStep(0);
    // reset media selection visuals
    $("media-upload-progress").classList.add("hidden");
    $("media-upload-fill").style.width = "0";
    renderMediaGrid();
    $("setup-menu").classList.add("hidden");
    $("wizard-overlay").classList.remove("hidden");
    syncWizardText();
  }

  function syncWizardText() {
    const ed = state.editor;
    $("creative-primary-text").value = ed.primaryText;
    $("creative-headline").value = ed.headline;
    $("creative-description").value = ed.description;
    $("creative-cta").value = ed.cta;
  }

  function setWizardStep(idx) {
    state.wizardStep = idx;
    const step = WIZARD_STEPS[idx];
    WIZARD_STEPS.forEach((s, i) => {
      const railEl = document.querySelector('.wizard-step[data-step="' + s + '"]');
      railEl.classList.toggle("active", i === idx);
      railEl.classList.toggle("done", i < idx);
      $("wpane-" + s).classList.toggle("hidden", i !== idx);
    });
    const last = idx === WIZARD_STEPS.length - 1;
    $("wizard-next-btn").classList.toggle("hidden", last);
    $("wizard-done-btn").classList.toggle("hidden", !last);
    // media step: gate Next until media chosen
    if (step === "media") {
      $("wizard-next-btn").disabled = !state.editor.mediaSrc;
    } else {
      $("wizard-next-btn").disabled = false;
    }
    if (step === "crop") renderCropPlacements();
  }

  function renderMediaGrid() {
    const host = $("media-grid");
    host.innerHTML = "";
    ACCOUNT_MEDIA.forEach((m) => {
      const tile = document.createElement("div");
      tile.className = "media-tile" + (state.editor.mediaSrc === m.src ? " selected" : "");
      const media = m.type === "video"
        ? "<video class='mt-img' src='" + m.src + "' muted></video>"
        : "<img class='mt-img' src='" + m.src + "' alt='' />";
      tile.innerHTML = media + "<div class='mt-name'>" + m.name + "</div>";
      tile.addEventListener("click", () => selectMedia(m.src, m.type));
      host.appendChild(tile);
    });
  }

  function selectMedia(src, type) {
    state.editor.mediaSrc = src;
    state.editor.mediaType = type;
    renderMediaGrid();
    if (WIZARD_STEPS[state.wizardStep] === "media") $("wizard-next-btn").disabled = false;
    renderPreview();
  }

  // faked upload: spinner/progress, then reveal the chosen file
  function fakeUpload(file) {
    const type = file.type.startsWith("video") ? "video" : "image";
    const url = URL.createObjectURL(file);
    const prog = $("media-upload-progress");
    const fill = $("media-upload-fill");
    const label = $("media-upload-label");
    prog.classList.remove("hidden");
    fill.style.width = "0";
    label.textContent = "Uploading " + file.name + "…";
    let pct = 0;
    const iv = setInterval(() => {
      pct = Math.min(100, pct + 20);
      fill.style.width = pct + "%";
      if (pct >= 100) {
        clearInterval(iv);
        label.textContent = "✓ " + file.name + " uploaded";
        selectMedia(url, type);
      }
    }, 120);
  }

  function renderCropPlacements() {
    const host = $("crop-placements");
    const src = state.editor.mediaSrc;
    const cells = ["Stories and Reels", "Feeds", "Right column"];
    host.innerHTML = cells.map((c) =>
      "<div class='placement-card'><div class='pc-title'>" + c + "</div>" +
      "<div class='pc-frame'>" + (state.editor.mediaType === "video"
        ? "<video src='" + src + "' muted></video>"
        : "<img src='" + src + "' alt='' />") + "</div></div>"
    ).join("");
  }

  function finishWizard() {
    const ed = state.editor;
    ed.primaryText = $("creative-primary-text").value;
    ed.headline = $("creative-headline").value;
    ed.description = $("creative-description").value;
    ed.cta = $("creative-cta").value;
    ed.creativeReady = !!ed.mediaSrc;

    // show summary in editor
    const sum = $("creative-summary");
    sum.classList.remove("hidden");
    const thumb = $("creative-summary-thumb");
    if (ed.mediaType === "video") { thumb.style.display = "none"; }
    else { thumb.style.display = ""; thumb.src = ed.mediaSrc; }
    $("creative-summary-name").textContent =
      (ed.creativeKind === "video" ? "Video" : "Image") + " creative";
    $("creative-summary-text").textContent = ed.headline || ed.primaryText || "Creative ready";
    $("creative-check").style.display = "inline";

    $("wizard-overlay").classList.add("hidden");
    refreshPublish();
    renderPreview();
  }

  /* ---- carousel cards ---- */
  function renderCarouselCards(files) {
    const ed = state.editor;
    ed.carouselFiles = files;
    const host = $("carousel-cards");
    host.innerHTML = "";
    const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
    files.forEach((f, i) => {
      const src = (f instanceof File) ? URL.createObjectURL(f) : f;
      const name = (f instanceof File) ? f.name : f;
      const isLogo = /logo/i.test(name);
      const card = document.createElement("div");
      card.className = "carousel-card" + (isLogo ? " is-logo" : "");
      card.innerHTML =
        "<img class='cc-img' src='" + src + "' alt='' />" +
        "<div class='cc-body'><div class='cc-order'>Card " + letters[i] + (isLogo ? " · Logo" : "") + "</div>" +
        "<input class='cc-headline' id='carousel-card-" + (i + 1) + "-headline' placeholder='Headline' /></div>";
      host.appendChild(card);
    });
    refreshPublish();
    renderPreview();
  }

  /* ----------------------------------------------------------- */
  /* FB ad preview                                               */
  /* ----------------------------------------------------------- */
  function renderPreview() {
    const ed = state.editor;
    const host = $("fb-preview-host");
    if (!ed) { host.innerHTML = ""; return; }
    const page = ed.page || "Your Page";
    const primary = ed.primaryText || $("carousel-primary-text").value || "Your primary text will appear here.";
    const cta = ed.cta || "Learn More";

    let media = "<div class='fp-media' style='height:200px;background:#e4e6eb'></div>";
    let headlineRow =
      "<div class='fp-foot'><div><div class='fp-domain'>accordcamber.com</div>" +
      "<div class='fp-headline'>" + (ed.headline || "Garmin® Ultimate") + "</div></div>" +
      "<button class='fp-cta'>" + cta + "</button></div>";

    if (ed.format === "carousel" && ed.carouselFiles.length) {
      media = "<div class='fp-carousel'>" + ed.carouselFiles.map((f) => {
        const src = (f instanceof File) ? URL.createObjectURL(f) : f;
        return "<div class='fp-slide'><img src='" + src + "' alt='' /></div>";
      }).join("") + "</div>";
    } else if (ed.mediaSrc) {
      media = ed.mediaType === "video"
        ? "<div class='fp-media'><video src='" + ed.mediaSrc + "' muted autoplay loop></video></div>"
        : "<div class='fp-media'><img src='" + ed.mediaSrc + "' alt='' /></div>";
    }

    host.innerHTML =
      "<div class='fb-preview'>" +
      "<div class='fp-head'><div class='fp-avatar'>" + page.charAt(0) + "</div>" +
      "<div><div class='fp-page'>" + page + "</div><div class='fp-sponsored'>Sponsored · 🌐</div></div></div>" +
      "<div class='fp-primary'>" + primary + "</div>" +
      media + headlineRow + "</div>";
  }

  /* ----------------------------------------------------------- */
  /* Publish → generate mockup link                              */
  /* ----------------------------------------------------------- */
  function publishAd() {
    const ed = state.editor;
    const kind = ed.format === "carousel" ? "carousel" : "video";
    const url = "https://fb.me/" + randToken(14);
    const thumb = kind === "carousel"
      ? (ed.carouselFiles[0] instanceof File ? URL.createObjectURL(ed.carouselFiles[0]) : ed.carouselFiles[0])
      : (ed.mediaType === "image" ? ed.mediaSrc : ASSET + "carousel-1-living-room.png");

    const ad = {
      name: ed.adName,
      kind: kind,
      thumb: thumb,
      published: true,
      mockupUrl: url
    };
    // replace any earlier ad of the same kind, else append
    const existingIdx = state.ads.findIndex((a) => a.published && a.kind === kind);
    if (existingIdx >= 0) state.ads[existingIdx] = ad;
    else state.ads.push(ad);

    closeEditor();
    setLevel("ads");

    const publishing = toast("<span class='t-spinner'></span> Publishing 1 of 1…", { timeout: 0 });
    setTimeout(() => {
      if (publishing.parentNode) publishing.remove();
      renderTable();
      toast("<span class='t-check'>✓</span> Ad published. All ads are published.", {
        linkText: "Share",
        onLink: () => openShare(url),
        timeout: 6000
      });
    }, 1100);
  }

  /* ----------------------------------------------------------- */
  /* Share This Ad modal                                         */
  /* ----------------------------------------------------------- */
  function openShare(url) {
    $("share-url-input").value = url;
    $("share-overlay").classList.remove("hidden");
  }

  /* ----------------------------------------------------------- */
  /* Wire up events                                              */
  /* ----------------------------------------------------------- */
  function init() {
    fillCtaSelect($("creative-cta"));
    fillCtaSelect($("carousel-cta"));

    // splash auto-dismiss
    setTimeout(() => $("splash").classList.add("hidden"), 900);

    renderAccountResults();
    setLevel("campaigns");

    // account switcher
    $("account-switcher-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("account-dropdown").classList.toggle("hidden");
      if (!$("account-dropdown").classList.contains("hidden")) {
        $("account-search-input").focus();
      }
    });
    $("account-search-input").addEventListener("input", renderAccountResults);
    document.addEventListener("click", (e) => {
      const dd = $("account-dropdown");
      if (!dd.classList.contains("hidden") &&
          !dd.contains(e.target) && e.target !== $("account-switcher-btn")) {
        dd.classList.add("hidden");
      }
      // close setup menu on outside click
      const sm = $("setup-menu");
      if (!sm.classList.contains("hidden") &&
          !sm.contains(e.target) && e.target !== $("setup-creative-btn")) {
        sm.classList.add("hidden");
      }
    });

    // level tabs
    $("tab-campaigns").addEventListener("click", () => setLevel("campaigns"));
    $("tab-adsets").addEventListener("click", () => { if (state.drilledCampaign) setLevel("adsets"); });
    $("tab-ads").addEventListener("click", () => { if (state.drilledAdset) setLevel("ads"); });

    // create
    $("create-btn").addEventListener("click", openCreateDialog);
    $("dialog-cancel-btn").addEventListener("click", closeCreateDialog);
    $("dialog-cancel-x").addEventListener("click", closeCreateDialog);
    $("dialog-ad-name").addEventListener("input", () => {
      $("dialog-continue-btn").disabled = !$("dialog-ad-name").value.trim();
    });
    $("dialog-continue-btn").addEventListener("click", () => {
      const name = $("dialog-ad-name").value.trim();
      closeCreateDialog();
      // ensure we're under Garmin 3
      state.drilledCampaign = true;
      state.drilledAdset = true;
      openEditor(name);
    });

    // editor
    $("ad-name-input").addEventListener("input", (e) => {
      if (state.editor) { state.editor.adName = e.target.value; $("editor-crumb-leaf").textContent = e.target.value; }
    });
    $("fb-page").addEventListener("change", (e) => {
      if (state.editor) { state.editor.page = e.target.value; refreshPublish(); renderPreview(); }
    });
    $("destination-url").addEventListener("input", (e) => {
      if (state.editor) state.editor.destination = e.target.value;
    });
    document.querySelectorAll("input[name='ad-format']").forEach((r) => {
      r.addEventListener("change", () => setFormat(r.value));
    });

    // setup creative menu
    $("setup-creative-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("setup-menu").classList.toggle("hidden");
    });
    $("setup-video").addEventListener("click", () => openWizard("video"));
    $("setup-image").addEventListener("click", () => openWizard("image"));
    $("creative-edit-btn").addEventListener("click", () => openWizard(state.editor.creativeKind));

    // wizard
    $("media-upload-btn").addEventListener("click", () => $("creative-media-file").click());
    $("creative-media-file").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) fakeUpload(e.target.files[0]);
    });
    $("wizard-next-btn").addEventListener("click", () => {
      // persist text edits as we leave the text step
      const ed = state.editor;
      ed.primaryText = $("creative-primary-text").value;
      ed.headline = $("creative-headline").value;
      ed.description = $("creative-description").value;
      ed.cta = $("creative-cta").value;
      if (state.wizardStep < WIZARD_STEPS.length - 1) setWizardStep(state.wizardStep + 1);
      renderPreview();
    });
    $("wizard-done-btn").addEventListener("click", finishWizard);
    $("wizard-cancel-btn").addEventListener("click", () => $("wizard-overlay").classList.add("hidden"));
    $("wizard-x").addEventListener("click", () => $("wizard-overlay").classList.add("hidden"));
    document.querySelectorAll(".wizard-step").forEach((s, i) => {
      s.addEventListener("click", () => setWizardStep(i));
    });

    // carousel
    $("carousel-add-cards-btn").addEventListener("click", () => $("carousel-media-file").click());
    $("carousel-media-file").addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length) renderCarouselCards(files);
    });
    $("carousel-primary-text").addEventListener("input", () => { if (state.editor) { state.editor.primaryText = $("carousel-primary-text").value; renderPreview(); } });
    $("carousel-cta").addEventListener("change", () => { if (state.editor) { state.editor.cta = $("carousel-cta").value; renderPreview(); } });

    // editor footer
    $("publish-btn").addEventListener("click", publishAd);
    $("editor-close-btn").addEventListener("click", closeEditor);
    $("discard-draft-btn").addEventListener("click", closeEditor);

    // share modal
    $("share-x").addEventListener("click", () => $("share-overlay").classList.add("hidden"));
    $("share-copy-btn").addEventListener("click", () => {
      const v = $("share-url-input").value;
      if (navigator.clipboard) navigator.clipboard.writeText(v).catch(() => {});
      $("share-url-input").select();
      toast("<span class='t-check'>✓</span> Link copied to clipboard", { timeout: 2500 });
    });

    // expose a hook for Playwright to seed carousel images without a real file dialog
    window.__seedCarousel = function (paths) {
      if (state.editor) renderCarouselCards(paths && paths.length ? paths : CAROUSEL_ASSETS);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
