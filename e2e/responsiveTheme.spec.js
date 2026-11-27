const { test, expect } = require('@playwright/test');
const { setupMockApi } = require('./mockApi');

const VIEWPORTS = [
  { name: 'Mobile', width: 375, height: 812 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Desktop', width: 1280, height: 800 },
];

test.describe('Phase 7 Stage 6 — Responsive & Light/Dark Theme Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name} (${vp.width}x${vp.height}): renders cleanly in Light & Dark themes without horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupMockApi(page);
      await page.goto('/');

      await expect(page.getByRole('heading', { name: /Real-Time Parking/i })).toBeVisible();

      // Check no horizontal overflow in Light mode
      const lightOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(lightOverflow).toBe(false);

      // Toggle Dark mode
      await page.getByRole('button', { name: /Switch to dark mode/i }).first().click();
      await expect(page.locator('html')).toHaveClass(/dark/);

      const darkOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(darkOverflow).toBe(false);

      // Open AI chatbot on this viewport & verify it stays within viewport bounds
      await page.getByRole('button', { name: /Open ParkSmart AI/i }).click();
      const dialog = page.getByRole('dialog', { name: /ParkSmart AI Assistant/i });
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);
    });
  }
});
