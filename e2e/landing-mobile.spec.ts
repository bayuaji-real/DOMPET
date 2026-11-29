import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { name: "320x568 (iPhone SE gen 1)", width: 320, height: 568 },
  { name: "360x640 (Small Android)", width: 360, height: 640 },
  { name: "375x667 (iPhone SE/8)", width: 375, height: 667 },
  { name: "390x844 (iPhone 12/13/14)", width: 390, height: 844 },
  { name: "393x852 (iPhone 16 / 15 Pro)", width: 393, height: 852 },
  { name: "414x896 (iPhone XR/11)", width: 414, height: 896 },
  { name: "430x932 (iPhone 16 Plus/Max)", width: 430, height: 932 },
  { name: "768x1024 (iPad Portrait)", width: 768, height: 1024 },
  { name: "852x393 (iPhone 16 Landscape)", width: 852, height: 393 },
  { name: "1024x768 (iPad Landscape)", width: 1024, height: 768 },
  { name: "1440x900 (Desktop)", width: 1440, height: 900 },
  { name: "1920x1080 (Large Desktop)", width: 1920, height: 1080 },
];

test.describe("Landing Page Multi-Viewport Responsive Tests", () => {
  for (const vp of VIEWPORTS) {
    test(`No horizontal overflow on ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/landing", { waitUntil: "networkidle" });

      // Verify no horizontal scrolling exists
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(
        scrollWidth,
        `Viewport ${vp.name} has horizontal overflow: scrollWidth ${scrollWidth} > innerWidth ${innerWidth}`
      ).toBeLessThanOrEqual(innerWidth + 1);

      // Verify all PAGE 01 - PAGE 08 labels are removed
      for (let i = 1; i <= 8; i++) {
        const count = await page.getByText(`PAGE 0${i}`).count();
        expect(count, `PAGE 0${i} should not exist in the DOM`).toBe(0);
      }
    });
  }

  test("Mobile Header layout and interactions (393x852)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // Logo must be visible
    const logo = page.getByRole("link", { name: /dompetku/i }).first();
    await expect(logo).toBeVisible();

    // "Daftar Gratis" must be visible outside hamburger on mobile
    const daftarGratis = page.getByRole("link", { name: "Daftar Gratis" }).first();
    await expect(daftarGratis).toBeVisible();

    // Hit-testing center of "Daftar Gratis" (touch target >= 44px)
    const box = await daftarGratis.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    // Hamburger button must be visible
    const hamburger = page.getByRole("button", { name: /buka menu/i });
    await expect(hamburger).toBeVisible();

    // Open hamburger
    await hamburger.click();

    // "Coba Pro Gratis" must be visible inside hamburger
    const cobaPro = page.getByRole("link", { name: /coba pro gratis/i });
    await expect(cobaPro).toBeVisible();

    // Close hamburger via Escape
    await page.keyboard.press("Escape");
    await expect(hamburger).toHaveAttribute("aria-expanded", "false");

    // Click "Daftar Gratis" to ensure hit-test navigates to /login
    await daftarGratis.click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("Smallest mobile header layout (320x568)", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // "Daftar Gratis" must be visible
    const daftarGratis = page.getByRole("link", { name: "Daftar Gratis" }).first();
    await expect(daftarGratis).toBeVisible();

    // Check no horizontal overflow at 320px
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth + 1);
  });

  test("Mobile Reality Check disclosure button works (393x852)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    const toggleBtn = page.getByRole("button", { name: /lihat perbandingan lainnya/i });
    await expect(toggleBtn).toBeVisible();

    // Click to expand
    await toggleBtn.click();
    await expect(page.getByRole("button", { name: /tampilkan lebih sedikit/i })).toBeVisible();
  });

  test("Mobile Interactive Demos work (393x852)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // Voice Note tab
    const voiceTab = page.getByRole("button", { name: /voice note/i }).first();
    await voiceTab.click();
    await expect(page.getByText(/rekaman pesan suara/i)).toBeVisible();

    // Gajian tab
    const gajianTab = page.getByRole("button", { name: /mode gajian/i }).first();
    await gajianTab.click();
    await expect(page.getByText(/geser untuk menguji nominal gajianmu/i)).toBeVisible();
  });

  test("Pricing 2-card layout, duration selector, and strikethrough prices work (393x852)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // Default is 12 Bulan with "Best Seller" badge and strikethrough Rp240.000
    await expect(page.getByText(/Best Seller/i).first()).toBeVisible();
    await expect(page.getByText("Rp240.000").first()).toBeVisible();
    await expect(page.getByText("Rp99.000").first()).toBeVisible();

    // Select 1 Bulan: strikethrough Rp20.000, current Rp15.000
    const btn1Bulan = page.getByRole("button", { name: "1 Bulan" }).first();
    await btn1Bulan.click();
    await expect(page.getByText("Rp20.000").first()).toBeVisible();
    await expect(page.getByText("Rp15.000").first()).toBeVisible();
    await expect(page.getByText("Pilih Pro 1 Bulan").first()).toBeVisible();

    // Select 6 Bulan: strikethrough Rp120.000, current Rp50.000
    const btn6Bulan = page.getByRole("button", { name: "6 Bulan" }).first();
    await btn6Bulan.click();
    await expect(page.getByText("Rp120.000").first()).toBeVisible();
    await expect(page.getByText("Rp50.000").first()).toBeVisible();
    await expect(page.getByText("Pilih Pro 6 Bulan").first()).toBeVisible();
  });

  test("Desktop Pricing also uses 2-card layout (1440x900)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // Verify 2 cards: Basic and Pro
    const pricingSection = page.locator("#paket");
    await expect(pricingSection.getByRole("heading", { name: "Basic" })).toBeVisible();
    await expect(pricingSection.getByRole("heading", { name: /Pro 12 Bulan/i })).toBeVisible();
    await expect(pricingSection.getByText(/Best Seller/i)).toBeVisible();
    await expect(pricingSection.getByText("Rp240.000")).toBeVisible();
  });

  test("Mobile Feature Showcase goes directly to phone and carousel works (393x852)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto("/landing", { waitUntil: "networkidle" });

    // Verify dropdown pill is removed as requested
    await expect(page.getByLabel("Pilih Fitur")).toHaveCount(0);

    // Initial index is 1 / 8
    await expect(page.getByText("1 / 8")).toBeVisible();

    // Next button advances to 2 / 8
    const nextBtn = page.getByRole("button", { name: "Fitur Selanjutnya" });
    await expect(nextBtn).toBeVisible();
    await nextBtn.click();
    await expect(page.getByText("2 / 8")).toBeVisible();

    // Prev button returns to 1 / 8
    const prevBtn = page.getByRole("button", { name: "Fitur Sebelumnya" });
    await expect(prevBtn).toBeVisible();
    await prevBtn.click();
    await expect(page.getByText("1 / 8")).toBeVisible();
  });
});
