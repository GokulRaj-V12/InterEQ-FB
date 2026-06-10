/* InterEQ ad-ops demo — the end-to-end journey, as a reusable function.
   Playwright is the brain: it reads a value from one site, holds it in memory
   (`carried`), and types it into the next. The sites stay dumb.

   Two callers, one journey:
     - playwright/workflow.spec.js  → test-runner mode (video/trace/report recording)
     - server.js ("ElevAIte")       → library mode: headed, slowMo, no recording

   Journey (see data/workflow-notes.md):
     1. Salesforce  — open blue case 04168638, read task text + CID
     2. Orders/CEF  — search CID, read age 30–65+ / gender Both
     3. Admin       — find campaign, create ad set + video & carousel creatives, publish
     4. Facebook    — RSA Mockups → Sarah's Mockups → Garmin 3, recreate both ads,
                      publish, grab the two fb.me mockup links
     5. Wellspring  — scroll the pre-live template into view, lift its text,
                      drop the two mockup links into it (composed in memory)
     6. Salesforce  — create the related case (mints 04175921), set blue case to
                      "Pending Response from User", close 04172233 with the comment

   Screenshots land in artifacts/screenshots/ (gitignored, overwritten each run).
   A run summary (the carried data) lands in artifacts/run-summary.json.        */

const { expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const seed = require('../data/campaign.json');

const ASSETS = path.join(__dirname, '..', 'assets');
const SHOTS = path.join(__dirname, '..', 'artifacts', 'screenshots');

/**
 * Drive the whole 5-site journey on an already-open page.
 *
 * @param {import('@playwright/test').Page} page
 * @param {object} [opts]
 * @param {(name: string, body: () => Promise<void>) => Promise<void>} [opts.step]
 *        Step wrapper — the spec passes test.step, the ElevAIte server passes a
 *        console logger. Defaults to "just run it".
 * @returns {Promise<object>} carried — the data spine as accumulated across sites
 *        (cid, destinationUrl, mockupLinkVideo, mockupLinkCarousel, relatedCaseId, …)
 */
async function runWorkflow(page, opts = {}) {
  const step = opts.step || (async (name, body) => body());

  const carried = {};      // the data spine as Playwright carries it across sites
  let shotCount = 0;

  fs.mkdirSync(SHOTS, { recursive: true });
  async function shot(name) {
    shotCount += 1;
    await page.screenshot({
      path: path.join(SHOTS, String(shotCount).padStart(2, '0') + '_' + name + '.png'),
      fullPage: false
    });
  }

  /* ============ 1. SALESFORCE — open the blue case ============ */
  await step('Salesforce: read blue case', async () => {
    await page.goto('/sites/salesforce/');
    await expect(page.locator('#case-number')).toHaveText(seed.salesforce.blueCaseId);
    await expect(page.locator('#case-client')).toContainText(seed.client.name);

    carried.taskText = (await page.locator('#case-task-text').innerText()).trim();
    carried.cid = (await page.locator('#case-cid').innerText()).trim();
    expect(carried.cid).toBe(seed.client.cid);
    await shot('salesforce_blue_case');
  });

  /* ============ 2. ORDERS / CEF — pull age + gender ============ */
  await step('Orders/CEF: search CID, read targeting', async () => {
    await page.goto('/sites/orders/');
    await page.fill('#cid-input', carried.cid);
    await page.click('#cid-search-btn');

    carried.ageMin = (await page.locator('#age-min').innerText()).trim();
    carried.ageMax = (await page.locator('#age-max').innerText()).trim();
    carried.gender = (await page.locator('#gender').innerText()).trim();
    expect(carried.ageMin).toBe(String(seed.ordersCef.ageMin));
    expect(carried.ageMax).toBe(seed.ordersCef.ageMax);
    expect(carried.gender).toBe(seed.ordersCef.gender);
    await shot('orders_solution_strategy');
  });

  /* ============ 3. ADMIN TOOL — ad set + both creatives ============ */
  await step('Admin: login + find campaign', async () => {
    await page.goto('/sites/admin/');
    await page.click('#login-btn');
    await page.fill('#campaign-search-input', carried.cid);
    await page.click('#campaign-search-submit');
    await page.click('#campaign-result-link');
    await shot('admin_campaign_found');
  });

  await step('Admin: create the ad set', async () => {
    await page.click('#tab-adsets');
    await page.click('#add-adset-btn');
    await page.fill('#adset-name', seed.campaign.adSetName);
    await page.selectOption('#adset-wpc', { label: 'Facebook Website Clicks with Detailed Targeting*' });
    await page.selectOption('#adset-fb-page', { label: 'https://www.facebook.com/AccordBDC' });
    // Admin's gender field has no "Both" — its "All" is the same thing
    await page.selectOption('#gender', carried.gender === 'Both' ? 'All' : carried.gender);
    await page.selectOption('#age-min', carried.ageMin);
    await page.selectOption('#age-max', carried.ageMax);
    await page.selectOption('#placement', seed.campaign.placement);
    await shot('admin_adset_form');
    await page.click('#adset-publish-btn');
    await expect(page.locator('.adset-card-name')).toHaveText(seed.campaign.adSetName);
    await shot('admin_adset_published');
  });

  await step('Admin: create the video creative', async () => {
    await page.click('#tab-ads');
    await page.click('#add-creative-btn');
    await page.fill('#creative-name', seed.videoAd.adminName);
    await page.selectOption('#creative-wpc', { label: 'Facebook Website Clicks with Detailed Targeting*' });
    await page.selectOption('#creative-adset', { label: seed.campaign.adSetName });
    await page.selectOption('#creative-format', 'Video');

    await page.setInputFiles('#creative-video-file', path.join(ASSETS, '41095003_1080x1350.mp4'));
    await expect(page.locator('#creative-video-preview video')).toBeVisible({ timeout: 10000 });

    await page.fill('#video-headline', seed.videoAd.headline);
    await page.fill('#video-text', seed.videoAd.primaryText);
    await page.fill('#video-link-description', seed.videoAd.linkDescription);
    await page.selectOption('#video-cta', seed.videoAd.callToAction);
    await page.fill('#creative-destination-url', seed.campaign.destinationUrl);
    await shot('admin_video_creative');
    await page.click('#creative-approve-btn');
    await expect(page.locator('.creative-card-name')).toHaveCount(1);
  });

  await step('Admin: create the carousel creative', async () => {
    await page.click('#add-creative-btn');
    await page.fill('#creative-name', seed.carouselAd.adminName);
    await page.selectOption('#creative-wpc', { label: 'Facebook Website Clicks with Detailed Targeting*' });
    await page.selectOption('#creative-adset', { label: seed.campaign.adSetName });
    await page.selectOption('#creative-format', 'Carousel');

    // starts at 3 tiles — add two more so the logo lands last (slide E)
    await page.click('#carousel-add-slide');
    await page.click('#carousel-add-slide');

    for (let i = 0; i < seed.carouselAd.slides.length; i++) {
      const n = i + 1;
      const slide = seed.carouselAd.slides[i];
      await page.click('#carousel-slide-' + n);
      await page.setInputFiles('#carousel-slide-' + n + '-file',
        path.join(ASSETS, path.basename(slide.image)));
      await page.fill('#carousel-slide-' + n + '-headline', slide.headline);
      await expect(page.locator('#carousel-slide-' + n + '-preview img'))
        .toBeVisible({ timeout: 10000 });
    }

    await page.fill('#carousel-text', seed.carouselAd.primaryText);
    await page.selectOption('#carousel-cta', seed.carouselAd.callToAction);
    await shot('admin_carousel_creative');
    await page.click('#creative-approve-btn');
    await expect(page.locator('.creative-card-name')).toHaveCount(2);
    await shot('admin_creatives_done');
  });

  await step('Admin: publish → read destination URL', async () => {
    await page.click('#tab-publisher');
    await page.click('#publish-btn');
    carried.destinationUrl = (await page.locator('#destination-url').innerText()).trim();
    expect(carried.destinationUrl).toBe(seed.campaign.destinationUrl);
    await shot('admin_published_live');
  });

  /* ============ 4. FACEBOOK MOCKUPS — both ads + share links ============ */
  await step('Facebook: navigate to Garmin 3 ads', async () => {
    await page.goto('/sites/facebook/');
    await expect(page.locator('#splash')).toBeHidden({ timeout: 10000 });
    await page.click('#account-switcher-btn');
    await page.click('#account-option-rsa');
    await page.click('#campaign-row-sarah');
    await page.click('#adset-row-garmin');
    await shot('facebook_garmin3_ads');
  });

  await step('Facebook: create + publish the video ad', async () => {
    await page.click('#create-btn');
    await page.fill('#dialog-ad-name', seed.videoAd.fbName);
    await page.click('#dialog-continue-btn');

    await page.selectOption('#fb-page', seed.campaign.facebookPage);
    await page.check('#format-single');
    await page.click('#setup-creative-btn');
    await page.click('#setup-video');

    await page.fill('#creative-primary-text', seed.videoAd.primaryText);
    await page.fill('#creative-headline', seed.videoAd.headline);
    await page.fill('#creative-description', seed.videoAd.linkDescription);
    await page.selectOption('#creative-cta', seed.videoAd.callToAction);
    await page.click('#wizard-next-btn');

    await page.setInputFiles('#creative-media-file', path.join(ASSETS, '41095003_1080x1350.mp4'));
    await expect(page.locator('#wizard-next-btn')).toBeEnabled({ timeout: 10000 });
    await page.click('#wizard-next-btn');   // crop
    await page.click('#wizard-next-btn');   // enhancements
    await page.click('#wizard-done-btn');

    // paste the campaign destination URL in place of the default local URL
    await page.fill('#destination-url', carried.destinationUrl);
    await shot('facebook_video_editor');
    await page.click('#publish-btn');

    const link = page.locator('#mockup-link-video');
    await expect(link).toBeVisible({ timeout: 15000 });
    carried.mockupLinkVideo = await link.getAttribute('href');
    expect(carried.mockupLinkVideo).toMatch(/^https:\/\/fb\.me\//);
  });

  await step('Facebook: create + publish the carousel ad', async () => {
    await page.click('#create-btn');
    await page.fill('#dialog-ad-name', seed.carouselAd.fbName);
    await page.click('#dialog-continue-btn');

    await page.selectOption('#fb-page', seed.campaign.facebookPage);
    await page.check('#format-carousel');
    await page.fill('#carousel-primary-text', seed.carouselAd.primaryText);
    await page.selectOption('#carousel-cta', seed.carouselAd.callToAction);

    // one multi-file picker: all five cards at once, logo last
    await page.setInputFiles('#carousel-media-file',
      seed.carouselAd.slides.map((s) => path.join(ASSETS, path.basename(s.image))));
    for (let i = 0; i < seed.carouselAd.slides.length; i++) {
      await page.fill('#carousel-card-' + (i + 1) + '-headline', seed.carouselAd.slides[i].headline);
    }

    await page.fill('#destination-url', carried.destinationUrl);
    await shot('facebook_carousel_editor');
    await page.click('#publish-btn');

    const link = page.locator('#mockup-link-carousel');
    await expect(link).toBeVisible({ timeout: 15000 });
    carried.mockupLinkCarousel = await link.getAttribute('href');
    expect(carried.mockupLinkCarousel).toMatch(/^https:\/\/fb\.me\//);
    await shot('facebook_both_links');
  });

  /* ============ 5. WELLSPRING — the pre-live template ============ */
  await step('Wellspring: lift the pre-live template', async () => {
    await page.goto('/sites/wellspring/');
    await page.locator('#template-wc-dtr').scrollIntoViewIfNeeded();
    await shot('wellspring_template');

    const template = await page.locator('#prelive-template-text').innerText();
    carried.preLiveDescription = template
      .replace('‹paste video mockup link›', carried.mockupLinkVideo)
      .replace('‹paste carousel mockup link›', carried.mockupLinkCarousel);
    expect(carried.preLiveDescription).toContain(carried.mockupLinkVideo);
    expect(carried.preLiveDescription).toContain(carried.mockupLinkCarousel);
  });

  /* ============ 6. SALESFORCE — related case + close out ============ */
  await step('Salesforce: create the related case', async () => {
    await page.goto('/sites/salesforce/');
    await page.click('#tab-related-cases');
    await page.click('#new-related-case-btn');
    await page.check('#related-immediate-radio');
    await page.click('#related-next-btn');

    await page.selectOption('#related-case-type', seed.salesforce.relatedCaseType);
    await page.selectOption('#related-case-routing', seed.salesforce.routingCategory);
    await page.fill('#related-case-subject', seed.salesforce.relatedCaseSubject);
    await page.fill('#related-case-cid', carried.cid);
    await page.fill('#related-case-description', carried.preLiveDescription);
    await shot('salesforce_related_case_form');
    await page.click('#create-related-case-btn');

    const rid = page.locator('#related-case-id');
    await expect(rid).toBeVisible();
    carried.relatedCaseId = (await rid.innerText()).trim();
    expect(carried.relatedCaseId).toMatch(/^\d{8}$/);
    await shot('salesforce_related_case_created');
  });

  await step('Salesforce: blue case → Pending Response from User', async () => {
    await page.fill('#global-search', seed.salesforce.blueCaseId);
    await page.click('#search-result-case');
    await expect(page.locator('#case-number')).toHaveText(seed.salesforce.blueCaseId);

    await page.click('#status-edit-btn');
    await page.selectOption('#case-status', seed.salesforce.finalStatus);
    await page.click('#case-status-save');
    await expect(page.locator('#case-status-display')).toHaveText(seed.salesforce.finalStatus);
    await shot('salesforce_blue_case_pending');
  });

  await step('Salesforce: close 04172233 with the comment', async () => {
    await page.fill('#global-search', seed.salesforce.closeCaseId);
    await page.click('#search-result-case');
    await expect(page.locator('#case-number')).toHaveText(seed.salesforce.closeCaseId);

    await page.click('#new-comment-btn');
    await page.fill('#comment-body',
      seed.salesforce.closeComment + '. Related case: ' + carried.relatedCaseId);
    await page.click('#comment-save-btn');
    await expect(page.locator('#latest-comment')).toContainText(seed.salesforce.closeComment);

    await page.click('#status-edit-btn');
    await page.selectOption('#case-status', 'Closed');
    await page.click('#case-status-save');
    await expect(page.locator('#case-status-display')).toHaveText('Closed');
    await shot('salesforce_case_closed');
  });

  /* ============ run summary ============ */
  fs.writeFileSync(
    path.join(__dirname, '..', 'artifacts', 'run-summary.json'),
    JSON.stringify(carried, null, 2));

  return carried;
}

module.exports = { runWorkflow, seed };
