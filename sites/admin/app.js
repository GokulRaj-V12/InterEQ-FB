/* InterEQ Admin Tool — mock behavior for the ad-ops demo.
   The site stays "dumb": forms + display only. Playwright carries the data spine
   (data/campaign.json) in memory and types each value into the fields below.
   Stable IDs are the contract — see sites/admin/CLAUDE.md.

   Fixed scenery (anonymized per data/workflow-notes.md): the campaign already exists
   (created by "Sarah"). Operator creates the ad set + the video & carousel creatives,
   then publishes. */

const SCENERY = {
  wpcLabel: 'Facebook Website Clicks with Detailed Targeting*',
  wpcId: '4796291',
  adsetIdSuffix: '24994',
  creativeIdBase: '4796291',
  fbPageUrl: 'https://www.facebook.com/AccordBDC',
  defaultDestination: 'https://www.accordcamber.com'
};

const CTA_OPTIONS = ['Learn More', 'Shop Now', 'Sign Up', 'Book Now',
  'Contact Us', 'Get Quote', 'Apply Now', 'Download', 'Get Offer', 'Subscribe'];

const state = {
  adSets: [],      // { name, wpc, fbPage, gender, ageMin, ageMax, placement }
  creatives: [],   // { name, wpc, adSet, format, ... }
  lastDestination: ''
};

/* ---------------- routing ---------------- */
const VIEWS = {
  login: 'view-login',
  campaigns: 'view-campaigns',
  overview: 'view-workspace',
  adsets: 'view-workspace',
  ads: 'view-workspace',
  publisher: 'view-workspace'
};
const WS_PANES = { overview: 'pane-overview', adsets: 'pane-adsets', ads: 'pane-ads', publisher: 'pane-publisher' };
const WS_MANAGING = { overview: 'Overview', adsets: 'Ad Sets', ads: 'Ads', publisher: 'Publisher Setup' };

function show(id) { document.getElementById(id).classList.remove('hidden'); }
function hide(id) { document.getElementById(id).classList.add('hidden'); }

function route() {
  const hash = (location.hash.replace('#', '') || 'login');
  const route = VIEWS[hash] ? hash : 'login';
  // show only the active top-level view
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  show(VIEWS[route]);

  if (VIEWS[route] === 'view-workspace') {
    // workspace pane + active tab + managing label
    Object.values(WS_PANES).forEach(p => hide(p));
    show(WS_PANES[route]);
    document.querySelectorAll('.workspace-tabs a').forEach(a => a.classList.remove('active'));
    const tab = document.getElementById('tab-' + route);
    if (tab) tab.classList.add('active');
    document.getElementById('ws-managing').innerHTML = 'Managing: <b>' + WS_MANAGING[route] + '</b>';
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------------- login ---------------- */
document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  location.hash = 'campaigns';
});

/* ---------------- find campaign ---------------- */
document.getElementById('find-form').addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('campaign-results').classList.remove('hidden');
});

/* ---------------- ad set subtabs ---------------- */
function adsetSubtab(which) {
  const map = {
    adset: 'adset-pane-adset',
    audiences: 'adset-pane-audiences',
    permissions: 'adset-pane-permissions'
  };
  Object.values(map).forEach(id => hide(id));
  show(map[which]);
  document.querySelectorAll('#pane-adsets .subtab').forEach(s => s.classList.remove('active'));
  document.getElementById('adset-subtab-' + which).classList.add('active');
}
document.getElementById('adset-subtab-adset').addEventListener('click', () => adsetSubtab('adset'));
document.getElementById('adset-subtab-audiences').addEventListener('click', () => adsetSubtab('audiences'));
document.getElementById('adset-subtab-permissions').addEventListener('click', () => adsetSubtab('permissions'));

/* ---------------- Create New AdSet ---------------- */
const adsetPanel = document.getElementById('adset-create-panel');
const adsetName = document.getElementById('adset-name');
const adsetNameCounter = document.getElementById('adset-name-counter');
const adsetWpc = document.getElementById('adset-wpc');
const adsetFbPage = document.getElementById('adset-fb-page');
const adsetPublishBtn = document.getElementById('adset-publish-btn');

document.getElementById('add-adset-btn').addEventListener('click', () => {
  adsetPanel.classList.remove('hidden');
});
document.getElementById('adset-cancel-btn').addEventListener('click', () => {
  resetAdsetForm();
  adsetPanel.classList.add('hidden');
});

adsetName.addEventListener('input', () => {
  adsetNameCounter.textContent = adsetName.value.length + ' / 50';
  validateAdset();
});
[adsetWpc, adsetFbPage].forEach(el => el.addEventListener('change', validateAdset));

function validateAdset() {
  const ok = adsetName.value.trim() && adsetWpc.value && adsetFbPage.value;
  adsetPublishBtn.disabled = !ok;
}

function resetAdsetForm() {
  adsetName.value = '';
  adsetNameCounter.textContent = '0 / 50';
  adsetWpc.value = '';
  adsetFbPage.value = '';
  document.getElementById('gender').value = 'All';
  document.getElementById('age-min').value = '18';
  document.getElementById('age-max').value = '65+';
  document.getElementById('placement').value = 'Automatic';
  validateAdset();
}

adsetPublishBtn.addEventListener('click', () => {
  const adset = {
    name: adsetName.value.trim(),
    wpc: adsetWpc.value || SCENERY.wpcLabel,
    fbPage: adsetFbPage.value || SCENERY.fbPageUrl,
    gender: document.getElementById('gender').value,
    ageMin: document.getElementById('age-min').value,
    ageMax: document.getElementById('age-max').value,
    placement: document.getElementById('placement').value
  };
  state.adSets.push(adset);
  renderAdsets();
  refreshCreativeAdsetOptions();
  resetAdsetForm();
  adsetPanel.classList.add('hidden');
  toast('Ad set published');
});

function renderAdsets() {
  const list = document.getElementById('adset-list');
  list.innerHTML = '';
  state.adSets.forEach((a, i) => {
    const adCount = state.creatives.filter(c => c.adSet === a.name).length;
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('data-adset-index', i);
    card.innerHTML =
      '<div class="card-title"><span class="adset-card-name">' + esc(a.name) + '</span>' +
        '<span class="badge new">New</span></div>' +
      '<div class="card-line"><b>AdSet</b> (' + SCENERY.wpcId + '-' + SCENERY.adsetIdSuffix + ') | ' + adCount + ' Ads</div>' +
      '<div class="card-line"><b>Web Publisher Campaign:</b> ' + esc(a.wpc) + ' (' + SCENERY.wpcId + ')</div>' +
      '<div class="card-line"><b>Ages:</b> ' + esc(a.ageMin) + ' to ' + esc(a.ageMax) + '</div>' +
      '<div class="card-line"><b>Gender:</b> ' + esc(a.gender) + '</div>' +
      '<div class="card-line"><b>Placement:</b> ' + esc(a.placement) + '</div>' +
      '<div class="card-line"><b>FB URL:</b> ' + esc(a.fbPage) +
        ' <span class="copy-icon" title="Copy">&#128203;</span></div>';
    list.appendChild(card);
  });
}

/* ---------------- Add Creative ---------------- */
const creativePanel = document.getElementById('creative-create-panel');
const creativeName = document.getElementById('creative-name');
const creativeNameCounter = document.getElementById('creative-name-counter');
const creativeFormat = document.getElementById('creative-format');

// populate CTA dropdowns
document.querySelectorAll('.cta-select').forEach(sel => {
  CTA_OPTIONS.forEach(o => {
    const opt = document.createElement('option');
    opt.textContent = o;
    sel.appendChild(opt);
  });
});

document.getElementById('add-creative-btn').addEventListener('click', () => {
  refreshCreativeAdsetOptions();
  creativePanel.classList.remove('hidden');
  document.getElementById('creative-empty-note').classList.add('hidden');
});

function refreshCreativeAdsetOptions() {
  const sel = document.getElementById('creative-adset');
  const current = sel.value;
  sel.innerHTML = '<option value="">Select…</option>';
  state.adSets.forEach(a => {
    const opt = document.createElement('option');
    opt.textContent = a.name;
    sel.appendChild(opt);
  });
  if (current) sel.value = current;
}

creativeName.addEventListener('input', () => {
  creativeNameCounter.textContent = (50 - creativeName.value.length);
});

// generic char-counter wiring (remaining-style for text fields)
[['video-headline', 125], ['video-text', 818], ['video-link-description', 350],
 ['carousel-text', 950]].forEach(([id, max]) => {
  const el = document.getElementById(id);
  const counter = document.getElementById(id + '-counter');
  if (el && counter) el.addEventListener('input', () => { counter.textContent = (max - el.value.length); });
});

// format switching
creativeFormat.addEventListener('change', () => {
  ['format-image', 'format-video', 'format-carousel'].forEach(hide);
  const f = creativeFormat.value;
  if (f === 'Image') show('format-image');
  else if (f === 'Video') show('format-video');
  else if (f === 'Carousel') { show('format-carousel'); ensureCarouselSlides(); }
});

/* fake uploads: reveal the actually-chosen file (Playwright setInputFiles the asset) */
function fakeUpload(input, previewEl, nameEl, kind, metaBuilder) {
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (nameEl) nameEl.textContent = file.name;
    previewEl.innerHTML = '<div class="spinner"></div>';
    const url = URL.createObjectURL(file);
    setTimeout(() => {
      let html;
      if (kind === 'video') {
        html = '<video src="' + url + '" muted></video>';
      } else {
        html = '<img src="' + url + '" alt="preview" />';
      }
      if (metaBuilder) html += metaBuilder(file);
      previewEl.innerHTML = html;
    }, 900);
  });
}

fakeUpload(
  document.getElementById('creative-video-file'),
  document.getElementById('creative-video-preview'),
  document.getElementById('creative-video-name'),
  'video',
  (file) => '<div class="upload-meta"><b>video/mp4</b><br><b>Size:</b> ' +
    (file.size / 1048576).toFixed(2) + ' MB<br><b>Duration:</b> 15 second(s)</div>'
);
fakeUpload(
  document.getElementById('creative-image-file'),
  document.getElementById('creative-image-preview'),
  document.getElementById('creative-image-name'),
  'image'
);

/* ---------------- Carousel slides ---------------- */
let carouselSlides = []; // { headline, previewUrl, fileName }

function ensureCarouselSlides() {
  if (carouselSlides.length === 0) {
    carouselSlides = [blankSlide(), blankSlide(), blankSlide()]; // start at 3
  }
  renderCarouselTiles();
}
function blankSlide() { return { headline: '', previewUrl: '', fileName: '', format: 'Image' }; }

let activeSlide = -1;
function renderCarouselTiles() {
  const tiles = document.getElementById('carousel-tiles');
  tiles.innerHTML = '';
  carouselSlides.forEach((s, i) => {
    const t = document.createElement('div');
    t.className = 'slide-tile' + (i === activeSlide ? ' active' : '');
    t.id = 'carousel-slide-' + (i + 1);
    if (s.previewUrl) t.innerHTML = '<img src="' + s.previewUrl + '" alt="slide ' + (i + 1) + '">';
    else t.innerHTML = '<span class="tile-icon">' + (i + 1) + '</span>';
    t.addEventListener('click', () => openSlide(i));
    tiles.appendChild(t);
  });
  if (carouselSlides.length < 10) {
    const add = document.createElement('div');
    add.className = 'slide-add';
    add.id = 'carousel-add-slide';
    add.textContent = '＋';
    add.title = 'Add slide';
    add.addEventListener('click', () => {
      carouselSlides.push(blankSlide());
      renderCarouselTiles();
      openSlide(carouselSlides.length - 1);
    });
    tiles.appendChild(add);
  }
}

function openSlide(i) {
  activeSlide = i;
  renderCarouselTiles();
  const s = carouselSlides[i];
  const n = i + 1;
  const editor = document.getElementById('carousel-slide-editor');
  editor.innerHTML =
    '<div class="slide-editor">' +
      '<div class="se-remove"><button type="button" class="btn-pill red" id="carousel-slide-' + n + '-remove">Remove &#10005;</button></div>' +
      '<div class="form-row" style="border-top:none;">' +
        '<label class="row-label" for="carousel-slide-' + n + '-format">Choose a Format</label>' +
        '<div class="row-control"><select id="carousel-slide-' + n + '-format">' +
          '<option' + (s.format === 'Image' ? ' selected' : '') + '>Image</option>' +
          '<option' + (s.format === 'Video' ? ' selected' : '') + '>Video</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="media-row">' +
        '<div class="media-main">' +
          '<div class="media-title">Choose Image</div>' +
          '<div class="media-desc">Choose and upload a single image for your creative</div>' +
          '<div class="upload-control">' +
            '<label class="fake-file" for="carousel-slide-' + n + '-file">Choose File</label>' +
            '<input type="file" id="carousel-slide-' + n + '-file" accept="image/*" class="hidden" />' +
            '<span class="file-name" id="carousel-slide-' + n + '-name">' + (s.fileName || 'No file chosen') + '</span>' +
          '</div>' +
          '<div class="upload-preview" id="carousel-slide-' + n + '-preview">' +
            (s.previewUrl ? '<img src="' + s.previewUrl + '" alt="slide preview">' : '') +
          '</div>' +
        '</div>' +
        '<div class="media-specs"><h4>Supported Media Specs</h4><div>jpg, png, gif</div>' +
          '<h4>Recommended Dimensions</h4><div>1:1 (1080 × 1080)</div></div>' +
      '</div>' +
      '<div class="text-field">' +
        '<div class="tf-head"><label for="carousel-slide-' + n + '-headline">Headline</label></div>' +
        '<div class="tf-control"><input type="text" id="carousel-slide-' + n + '-headline" maxlength="125" placeholder="Headline" value="' + esc(s.headline) + '"></div>' +
      '</div>' +
    '</div>';

  // wire format
  document.getElementById('carousel-slide-' + n + '-format').addEventListener('change', (e) => { s.format = e.target.value; });
  // wire headline
  document.getElementById('carousel-slide-' + n + '-headline').addEventListener('input', (e) => { s.headline = e.target.value; });
  // wire remove
  document.getElementById('carousel-slide-' + n + '-remove').addEventListener('click', () => {
    if (carouselSlides.length <= 3) { toast('A carousel needs at least 3 slides'); return; }
    carouselSlides.splice(i, 1);
    activeSlide = -1;
    document.getElementById('carousel-slide-editor').innerHTML = '';
    renderCarouselTiles();
  });
  // wire fake upload
  const fileInput = document.getElementById('carousel-slide-' + n + '-file');
  const previewEl = document.getElementById('carousel-slide-' + n + '-preview');
  const nameEl = document.getElementById('carousel-slide-' + n + '-name');
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    nameEl.textContent = file.name;
    s.fileName = file.name;
    previewEl.innerHTML = '<div class="spinner"></div>';
    const url = URL.createObjectURL(file);
    setTimeout(() => {
      s.previewUrl = url;
      previewEl.innerHTML = '<img src="' + url + '" alt="slide preview">';
      renderCarouselTiles();
    }, 700);
  });
}

document.getElementById('carousel-bulk-upload').addEventListener('click', () => {
  toast('Bulk Upload — choose files per slide for the demo');
});

/* ---------------- Save / Approve creative ---------------- */
function saveCreative(approved) {
  const format = creativeFormat.value;
  if (!creativeName.value.trim() || !format) { toast('Name and format are required'); return; }
  const creative = {
    name: creativeName.value.trim(),
    wpc: document.getElementById('creative-wpc').value || SCENERY.wpcLabel,
    adSet: document.getElementById('creative-adset').value,
    format: format,
    approved: approved,
    cta: format === 'Carousel' ? document.getElementById('carousel-cta').value
        : (format === 'Video' ? document.getElementById('video-cta').value : 'Learn More'),
    text: format === 'Carousel' ? document.getElementById('carousel-text').value
         : document.getElementById('video-text').value,
    headline: format === 'Video' ? document.getElementById('video-headline').value : '',
    linkDescription: format === 'Video' ? document.getElementById('video-link-description').value : '',
    destination: format === 'Video' ? document.getElementById('creative-destination-url').value : '',
    thumb: ''
  };

  if (format === 'Video') {
    const v = document.querySelector('#creative-video-preview video');
    if (v) creative.thumb = '<video src="' + v.getAttribute('src') + '" muted></video>';
  } else if (format === 'Carousel') {
    const first = carouselSlides.find(s => s.previewUrl);
    if (first) creative.thumb = '<img src="' + first.previewUrl + '" alt="carousel">';
  } else if (format === 'Image') {
    const img = document.querySelector('#creative-image-preview img');
    if (img) creative.thumb = '<img src="' + img.getAttribute('src') + '" alt="image">';
  }
  if (creative.destination) state.lastDestination = creative.destination;

  state.creatives.push(creative);
  renderCreatives();
  renderAdsets(); // update "N Ads" count
  resetCreativeForm();
  creativePanel.classList.add('hidden');
  toast(approved ? 'Creative approved' : 'Creative saved');
}
document.getElementById('creative-save-btn').addEventListener('click', () => saveCreative(false));
document.getElementById('creative-approve-btn').addEventListener('click', () => saveCreative(true));
document.getElementById('creative-delete-btn').addEventListener('click', () => {
  resetCreativeForm();
  creativePanel.classList.add('hidden');
});

function resetCreativeForm() {
  creativeName.value = '';
  creativeNameCounter.textContent = '50';
  document.getElementById('creative-wpc').value = '';
  document.getElementById('creative-adset').value = '';
  creativeFormat.value = '';
  ['format-image', 'format-video', 'format-carousel'].forEach(hide);
  // clear video fields
  ['video-headline', 'video-text', 'video-link-description', 'creative-destination-url', 'carousel-text'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  document.getElementById('creative-video-preview').innerHTML = '';
  document.getElementById('creative-video-name').textContent = 'No file chosen';
  document.getElementById('creative-image-preview').innerHTML = '';
  document.getElementById('creative-image-name').textContent = 'No file chosen';
  document.getElementById('creative-video-file').value = '';
  document.getElementById('creative-image-file').value = '';
  carouselSlides = [];
  activeSlide = -1;
  document.getElementById('carousel-slide-editor').innerHTML = '';
  document.getElementById('carousel-tiles').innerHTML = '';
}

function renderCreatives() {
  const list = document.getElementById('creative-list');
  list.innerHTML = '';
  state.creatives.forEach((c, i) => {
    const card = document.createElement('div');
    card.className = 'card creative-card';
    card.setAttribute('data-creative-index', i);
    const idNum = SCENERY.creativeIdBase + '-' + (28512965 + i);
    card.innerHTML =
      '<div class="thumb">' + (c.thumb || '<span class="ph">' + esc(c.format) + '</span>') + '</div>' +
      '<div class="cc-body">' +
        '<div class="card-title"><span class="creative-card-name">' + esc(c.name) + '</span>' +
          '<span class="badge ' + (c.approved ? 'approved' : 'new') + '">' + (c.approved ? 'Approved' : 'New') + '</span></div>' +
        '<div class="card-line">' + esc(c.wpc) + '</div>' +
        '<div class="card-line"><b>Ad Set:</b> ' + esc(c.adSet || '—') + ' (' + SCENERY.adsetIdSuffix + ')</div>' +
        '<div class="card-line"><b>Creative</b> (' + idNum + ')</div>' +
        (c.text ? '<div class="card-line"><b>Text:</b> ' + esc(c.text) + '</div>' : '') +
        '<div class="card-line"><b>Call To Action:</b> ' + esc(c.cta) + '</div>' +
      '</div>';
    list.appendChild(card);
  });
}

/* ---------------- Publisher Setup / publish ---------------- */
document.getElementById('publish-btn').addEventListener('click', () => {
  const dest = state.lastDestination || SCENERY.defaultDestination;
  state.lastDestination = dest;
  document.getElementById('publisher-status').innerHTML = '<span class="status-live">LIVE</span>';
  const destEl = document.getElementById('destination-url');
  destEl.textContent = dest;
  destEl.setAttribute('href', dest);
  document.getElementById('publisher-result').classList.remove('hidden');
  toast('Campaign published');
});

/* ---------------- helpers ---------------- */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

/* focus styling for material-ish fields */
document.addEventListener('focusin', (e) => {
  const field = e.target.closest('.field');
  if (field) field.classList.add('focused');
});
document.addEventListener('focusout', (e) => {
  const field = e.target.closest('.field');
  if (field) field.classList.remove('focused');
});

/* init */
route();
