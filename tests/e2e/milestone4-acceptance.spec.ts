/**
 * Milestone-4 acceptance: 10-player game exercising expansion roles.
 * Host + 9 in-app bots. Verifies the engine handles all new role combinations.
 *
 * 10-player split: 4 evil / 6 good.
 * Config used:
 *   Good (6): Merlin, Percival, Cleric, Troublemaker, Untrustworthy Servant + 1 Loyal Servant
 *   Evil (4): Assassin, Lunatic, Brute, Trickster
 * (Revealer is evil but would push to 5; Morgana/Mordred/Oberon left out to stay in split.)
 */

import { test, expect } from '@playwright/test';

test('milestone-4: 10-player game with expansion roles plays to game-over', async ({ page }) => {
  test.setTimeout(120_000);

  await page.goto('/play');

  // --- Lobby ---
  await page.getByLabel('Your name').fill('Host');
  await page.getByRole('button', { name: /host a game/i }).click();

  // --- HostSetup: bump to 10 players ---
  await expect(page.getByRole('heading', { name: /host a game/i })).toBeVisible();

  // Click the stepper + button 5 times to go from 5 to 10
  for (let i = 0; i < 5; i++) {
    // The + button is the last button in the stepper row
    await page.locator('.pa-stepper button').last().click();
    await page.waitForTimeout(80);
  }

  // Enable: Percival (standard good)
  await page.locator('label').filter({ hasText: /^Percival/ }).locator('input').check();
  // Enable expansion roles (all 7 available in UI)
  await page.locator('label').filter({ hasText: /Cleric/ }).locator('input').check();
  await page.locator('label').filter({ hasText: /Lunatic/ }).locator('input').check();
  await page.locator('label').filter({ hasText: /Brute/ }).locator('input').check();
  await page.locator('label').filter({ hasText: /Trickster/ }).locator('input').check();
  await page.locator('label').filter({ hasText: /Troublemaker/ }).locator('input').check();
  await page.locator('label').filter({ hasText: /Untrustworthy/ }).locator('input').check();

  // Verify player count shows 10 before starting
  await expect(page.locator('.pa-stepper-value')).toHaveText('10');

  // Start — button is enabled only when config is valid (4 evil/6 good)
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- Waiting: fill 9 bot seats ---
  await expect(page.getByRole('heading', { name: /waiting room/i })).toBeVisible();
  await page.getByRole('button', { name: /fill seats/i }).click();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- RoleReveal ---
  await page.getByRole('button', { name: /^reveal$/i }).click();
  await page.getByRole('button', { name: /i understand/i }).click();

  // --- Watcher loop drives the host through all phases ---
  const endOfGame = page.getByText(/good prevails|evil triumphs/i);
  const deadline = Date.now() + 105_000;

  while (Date.now() < deadline) {
    if (await endOfGame.isVisible().catch(() => false)) break;

    // Team proposal — pick avatars when host is leader
    const confirmBtn = page.getByRole('button', { name: /confirm team|pick \d+ more/i });
    if (await confirmBtn.isVisible().catch(() => false)) {
      const counter = page.locator('.pa-team-counter');
      const counterText = await counter.textContent().catch(() => '');
      const match = counterText?.match(/(\d+)\/(\d+)/);
      const picked = match ? Number(match[1]) : 0;
      const needed = match ? Number(match[2]) : 0;
      if (picked < needed) {
        const avatars = page.locator('.pa-team-avatar:not([data-selected="true"])');
        const count = await avatars.count();
        for (let i = count - 1; i >= 0 && i >= count - (needed - picked); i--) {
          const btn = avatars.nth(i);
          if (await btn.isEnabled().catch(() => false)) {
            await btn.click().catch(() => {});
          }
        }
      } else {
        await confirmBtn.click().catch(() => {});
      }
      continue;
    }

    // Team vote
    const approveBtn = page.getByRole('button', { name: /^approve$/i });
    if (await approveBtn.isVisible().catch(() => false)) {
      await approveBtn.click().catch(() => {});
      continue;
    }

    // Quest vote — prefer success; fall back to fail only if success is disabled/absent
    const successBtn = page.getByRole('button', { name: /^success$/i });
    const failBtn = page.getByRole('button', { name: /^fail$/i });
    if (await successBtn.isVisible().catch(() => false)) {
      const successEnabled = await successBtn.isEnabled().catch(() => false);
      if (successEnabled) {
        await successBtn.click().catch(() => {});
        continue;
      }
    }
    if (await failBtn.isVisible().catch(() => false)) {
      await failBtn.click().catch(() => {});
      continue;
    }

    // Night beat advance
    const advanceBtn = page.getByRole('button', { name: /advance beat/i });
    if (await advanceBtn.isVisible().catch(() => false)) {
      await advanceBtn.click().catch(() => {});
      continue;
    }

    // Continue after reveals
    const continueBtn = page.getByRole('button', { name: /^continue$/i });
    if (await continueBtn.isVisible().catch(() => false)) {
      await continueBtn.click().catch(() => {});
      continue;
    }

    // Assassination phase
    const finalShotHeading = page.getByRole('heading', { name: /the final shot/i });
    if (await finalShotHeading.isVisible().catch(() => false)) {
      const firstCandidate = page.locator('.pa-assassin-target').first();
      if (await firstCandidate.isVisible().catch(() => false)) {
        await firstCandidate.click().catch(() => {});
        const markBtn = page.getByRole('button', { name: /mark for execution/i });
        if (await markBtn.isEnabled().catch(() => false)) {
          await markBtn.click().catch(() => {});
          const killBtn = page.getByRole('button', { name: /^kill$/i });
          if (await killBtn.isVisible().catch(() => false)) {
            await killBtn.click().catch(() => {});
          }
        }
      }
      continue;
    }

    await page.waitForTimeout(300);
  }

  await expect(endOfGame).toBeVisible({ timeout: 60_000 });
});
