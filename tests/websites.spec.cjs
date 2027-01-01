const { test, expect } = require('@playwright/test');

const sites = [
  { name: 'RAU Studio', slug: 'rau-studio', url: 'https://rau-studio.pages.dev/' },
  { name: 'Artika Beauty Studio', slug: 'artika', url: 'https://artika-beauty-studio.pages.dev/' },
  { name: 'Praktik Dokter Hewan Sekip', slug: 'dokter-hewan-sekip', url: 'https://praktik-dokter-hewan-sekip-live.pages.dev/' },
  { name: 'CV Berlian', slug: 'cv-berlian', url: 'https://cv-berlian-demo.pages.dev/' },
  { name: 'Dharma Mobil', slug: 'dharma-mobil', url: 'https://dharma-mobil.pages.dev/' },
  { name: 'Showroom Libers', slug: 'showroom-libers', url: 'https://8bitlanok.github.io/Showroom-libers/' }
];

for (const site of sites) {
  test(`${site.name}: page loads and has a title`, async ({ page }, testInfo) => {
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    const response = await page.goto(site.url, { waitUntil: 'domcontentloaded' });
    expect(response, 'Navigation should return an HTTP response').not.toBeNull();
    expect(response.status(), `Unexpected HTTP status for ${site.url}`).toBeLessThan(400);

    await expect(page.locator('body')).toBeVisible();
    await expect(page).toHaveTitle(/.+/);

    await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});

    // Trigger scroll-reveal sections before taking a full-page screenshot.
    // Without this, off-screen sections intentionally remain opacity: 0.
    await page.evaluate(async () => {
      // The site's smooth-scroll CSS can cancel rapid automated scroll steps.
      document.documentElement.style.scrollBehavior = 'auto';
      document.body.style.scrollBehavior = 'auto';
      const maxScroll = document.documentElement.scrollHeight;
      const step = Math.max(250, Math.floor(window.innerHeight * 0.65));
      for (let y = 0; y < maxScroll; y += step) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 90));
      }
      window.scrollTo(0, 0);
    });
    const revealCount = await page.locator('.reveal').count();
    if (revealCount > 0) {
      await expect.poll(
        () => page.locator('.reveal:not(.is-visible)').count(),
        { timeout: 10000, message: 'All scroll-reveal sections should become visible after scrolling' }
      ).toBe(0);
    }
    await page.waitForTimeout(700);

    await page.screenshot({
      path: testInfo.outputPath(`${site.slug}-${testInfo.project.name}.png`),
      fullPage: true,
      animations: 'disabled'
    });

    expect(pageErrors, 'Uncaught JavaScript errors were detected').toEqual([]);
  });

  test(`${site.name}: images load and mobile layout has no horizontal overflow`, async ({ page }, testInfo) => {
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});

    // Trigger lazy-loaded images before checking their natural dimensions.
    await page.evaluate(async () => {
      const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 120));
      }
      window.scrollTo(0, 0);
    });

    await page.waitForTimeout(1000);
    const imageReport = await page.locator('img').evaluateAll(images =>
      images.map(img => ({
        src: img.currentSrc || img.src,
        loaded: img.complete && img.naturalWidth > 0
      })).filter(item => item.src)
    );
    const brokenImages = imageReport.filter(item => !item.loaded);
    expect(brokenImages, `Broken images: ${JSON.stringify(brokenImages)}`).toEqual([]);

    if (testInfo.project.name === 'mobile') {
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth
      }));
      expect(
        dimensions.page,
        `Horizontal overflow: page ${dimensions.page}px, viewport ${dimensions.viewport}px`
      ).toBeLessThanOrEqual(dimensions.viewport + 2);
    }
  });
}


test('RAU Studio: WhatsApp CTA points to the confirmed contact number', async ({ page }) => {
  await page.goto('https://rau-studio.pages.dev/', { waitUntil: 'domcontentloaded' });
  const contact = page.locator('a.whatsapp-contact');
  await expect(contact).toHaveAttribute('href', /^https:\/\/wa\.me\/6285783785295/);
});

test('RAU Studio: portfolio clearly identifies concept and demo projects', async ({ page }) => {
  await page.goto('https://rau-studio.pages.dev/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#portofolio .project')).toHaveCount(5);
  await expect(page.locator('#portofolio')).toContainText('KONSEP / PREVIEW');
  await expect(page.locator('#portofolio')).toContainText('DEMO KATALOG');
  await expect(page.locator('#portofolio')).toContainText('DEMO SHOWROOM');
});

test('RAU Studio: mobile navigation opens and closes after selecting a section', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile navigation behavior is only checked in the mobile project.');
  await page.goto('https://rau-studio.pages.dev/', { waitUntil: 'domcontentloaded' });
  const menu = page.locator('.menu-toggle');
  const nav = page.locator('.main-nav');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(nav).toHaveClass(/is-open/);
  await nav.locator('a[href="#layanan"]').click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(nav).not.toHaveClass(/is-open/);
});

test('RAU Studio: online store scope separates advanced integrations', async ({ page }) => {
  await page.goto('https://rau-studio.pages.dev/', { waitUntil: 'domcontentloaded' });
  const store = page.locator('#layanan .service-card').nth(3);
  await expect(store).toContainText('Katalog produk dan alur pemesanan');
  await expect(store).toContainText('Integrasi pembayaran online');
  await expect(store).toContainText('dihitung terpisah');
});
