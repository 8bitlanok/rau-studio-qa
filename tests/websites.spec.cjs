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
