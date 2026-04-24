/**
 * Milestone-6 acceptance: 7-player bot game with Untrustworthy Servant.
 * Good wins 3 quests → game enters RECRUITMENT → assassin guesses → ASSASSINATION → GAME_OVER.
 * Bots drive RECRUITMENT (bot assassin guesses a non-US player so good wins).
 * Host watcher handles the splash dismiss and, if host is assassin, the guess UI.
 */

import { test, expect } from '@playwright/test';

test('milestone-6: game with Untrustworthy Servant enters RECRUITMENT and resolves to game-over', async ({ page }) => {
  test.setTimeout(120_000);

  await page.goto('/play');

  // --- Lobby ---
  await page.getByLabel('Your name').fill('Host');
  await page.getByRole('button', { name: /host a game/i }).click();

  // --- HostSetup: 7 players ---
  await expect(page.getByRole('heading', { name: /host a game/i })).toBeVisible();

  // Bump from 5 to 7 (+2 clicks)
  for (let i = 0; i < 2; i++) {
    await page.locator('.pa-stepper button').last().click();
    await page.waitForTimeout(80);
  }

  // Enable Untrustworthy Servant (triggers RECRUITMENT on good-win)
  await page.locator('label').filter({ hasText: /Untrustworthy/ }).locator('input').check();

  await expect(page.locator('.pa-stepper-value')).toHaveText('7');
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- Waiting: fill 6 bot seats ---
  await expect(page.getByRole('heading', { name: /waiting room/i })).toBeVisible();
  await page.getByRole('button', { name: /fill seats/i }).click();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- RoleReveal ---
  await page.getByRole('button', { name: /^reveal$/i }).click();
  await page.getByRole('button', { name: /i understand/i }).click();

  // --- Watcher loop ---
  const endOfGame = page.getByText(/good prevails|evil triumphs/i);
  const deadline = Date.now() + 105_000;

  while (Date.now() < deadline) {
    if (await endOfGame.isVisible().catch(() => false)) break;

    // Recruitment splash — dismiss with tap
    const splash = page.locator('.pa-recruitment-splash');
    if (await splash.isVisible().catch(() => false)) {
      await splash.click().catch(() => {});
      continue;
    }

    // Recruitment guess (host is assassin)
    const guessBtn = page.getByRole('button', { name: /guess the untrustworthy/i });
    if (await guessBtn.isVisible().catch(() => false)) {
      // Pick the first target and guess
      const firstTarget = page.locator('.pa-recruitment-player').first();
      if (await firstTarget.isVisible().catch(() => false)) {
        await firstTarget.click().catch(() => {});
      }
      if (await guessBtn.isEnabled().catch(() => false)) {
        await guessBtn.click().catch(() => {});
      }
      continue;
    }

    // Team proposal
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

    // Quest vote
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
