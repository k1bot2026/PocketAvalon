/**
 * Asserts that every interactive element on the landing page meets the
 * WCAG 2.5.5 / Apple HIG minimum touch-target size of 44×44 px.
 * Viewport: iPhone SE (375×667).
 */

import { test, expect } from '@playwright/test';

const IPHONE_SE = { width: 375, height: 667 };
const MIN_PX = 44;

test.use({ viewport: IPHONE_SE });

test('all buttons on the landing page have ≥ 44×44 px touch targets', async ({ page }) => {
  await page.goto('/');

  // Collect all buttons and role="button" elements
  const targets = page.locator('button, [role="button"]');
  const count = await targets.count();
  expect(count).toBeGreaterThan(0);

  const violators: string[] = [];

  for (let i = 0; i < count; i++) {
    const el = targets.nth(i);

    // Skip hidden elements
    if (!await el.isVisible()) continue;

    const box = await el.boundingBox();
    if (!box) continue;

    if (box.width < MIN_PX || box.height < MIN_PX) {
      const text = (await el.textContent() ?? '').trim().slice(0, 40) || `[index ${i}]`;
      violators.push(`"${text}" — ${Math.round(box.width)}×${Math.round(box.height)}px`);
    }
  }

  expect(
    violators,
    `Touch-target violations (< ${MIN_PX}px): ${violators.join(', ')}`,
  ).toHaveLength(0);
});
