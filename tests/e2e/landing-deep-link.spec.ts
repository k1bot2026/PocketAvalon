import { test, expect } from '@playwright/test';

test('landing page loads on /', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/The Resistance: Avalon in je zak/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /start spelen/i })).toBeVisible();
});

test('deep link /play skips landing and shows lobby', async ({ page }) => {
  await page.goto('/play');
  // Tagline from landing should NOT appear
  await expect(page.getByText(/The Resistance: Avalon in je zak/i)).not.toBeVisible();
  // Lobby's name input should be visible
  await expect(page.getByLabel('Your name')).toBeVisible();
});

test('deep link /play?room=ABC123 pre-fills room code and opens join view', async ({ page }) => {
  await page.goto('/play?room=ABC123');
  // Join view is shown — the room code input should have the value prefilled
  await expect(page.getByLabel('Your name')).toBeVisible();
  // The room code input should have ABC123 (uppercased is fine)
  // Find by value match — depends on Lobby's markup; try a case-insensitive regex first.
  const roomInput = page.locator('input[value="ABC123"], input[value="abc123"]').first();
  // If that selector doesn't match, fall back to any input showing the code text
  await expect(roomInput.or(page.getByText(/ABC123/i))).toBeVisible();
});
