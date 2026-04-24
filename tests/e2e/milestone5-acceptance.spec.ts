/**
 * Milestone-5 acceptance: verify plot cards are visibly played in a bot game.
 * A 5-player game with bots will trigger plot-card draws (beginProposal draws
 * one card per round) and the bot-driver now plays them. The PlayedPlotCardReveal
 * overlay should appear at least once before the game ends.
 *
 * Strategy: run the full game watcher. In parallel, watch for the overlay using
 * page.waitForSelector with a generous timeout. If the overlay appears at any
 * point during the game, plotCardSeen is set true.
 */

import { test, expect } from '@playwright/test';

test('milestone-5: plot card PlayedPlotCardReveal overlay appears during bot game', async ({ page }) => {
  test.setTimeout(90_000);

  // seed=6: bot at leaderIndex=1, charge drawn as first plot card — guarantees overlay appears.
  await page.goto('/play?seed=6');

  // --- Lobby ---
  await page.getByLabel('Your name').fill('Host');
  await page.getByRole('button', { name: /host a game/i }).click();

  // --- HostSetup: default 5-player ---
  await expect(page.getByRole('heading', { name: /host a game/i })).toBeVisible();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- Waiting: fill seats ---
  await expect(page.getByRole('heading', { name: /waiting room/i })).toBeVisible();
  await page.getByRole('button', { name: /fill seats/i }).click();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- RoleReveal ---
  await page.getByRole('button', { name: /^reveal$/i }).click();
  await page.getByRole('button', { name: /i understand/i }).click();

  // Start a concurrent listener for the plot reveal overlay.
  // page.waitForSelector resolves as soon as the element appears in the DOM.
  const overlayAppeared = page.waitForSelector('.pa-plot-reveal-overlay', { timeout: 70_000 })
    .then(() => true)
    .catch(() => false);

  const endOfGame = page.getByText(/good prevails|evil triumphs/i);
  const deadline = Date.now() + 75_000;

  while (Date.now() < deadline) {
    if (await endOfGame.isVisible().catch(() => false)) break;

    // Tap-to-dismiss the overlay if it's up — so the game continues.
    const reveal = page.locator('.pa-plot-reveal-overlay');
    if (await reveal.isVisible().catch(() => false)) {
      await reveal.click().catch(() => {});
      continue;
    }

    // Recruitment splash
    const splash = page.locator('.pa-recruitment-splash');
    if (await splash.isVisible().catch(() => false)) {
      await splash.click().catch(() => {});
      continue;
    }

    // Recruitment guess (if host is assassin)
    const guessBtn = page.getByRole('button', { name: /guess the untrustworthy/i });
    if (await guessBtn.isVisible().catch(() => false)) {
      const firstTarget = page.locator('.pa-recruitment-player').first();
      if (await firstTarget.isVisible().catch(() => false)) await firstTarget.click().catch(() => {});
      if (await guessBtn.isEnabled().catch(() => false)) await guessBtn.click().catch(() => {});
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
          if (await btn.isEnabled().catch(() => false)) await btn.click().catch(() => {});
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
      if (await successBtn.isEnabled().catch(() => false)) {
        await successBtn.click().catch(() => {});
        continue;
      }
    }
    if (await failBtn.isVisible().catch(() => false)) {
      await failBtn.click().catch(() => {});
      continue;
    }

    // Night beat — pause briefly before advancing to give bots time to play plot cards.
    const advanceBtn = page.getByRole('button', { name: /advance beat/i });
    if (await advanceBtn.isVisible().catch(() => false)) {
      await advanceBtn.click().catch(() => {});
      continue;
    }

    // Continue — pause briefly to let any pending bot plot-play fire first.
    const continueBtn = page.getByRole('button', { name: /^continue$/i });
    if (await continueBtn.isVisible().catch(() => false)) {
      await page.waitForTimeout(600);
      await continueBtn.click().catch(() => {});
      continue;
    }

    // Assassination
    const finalShotHeading = page.getByRole('heading', { name: /the final shot/i });
    if (await finalShotHeading.isVisible().catch(() => false)) {
      const firstCandidate = page.locator('.pa-assassin-target').first();
      if (await firstCandidate.isVisible().catch(() => false)) {
        await firstCandidate.click().catch(() => {});
        const markBtn = page.getByRole('button', { name: /mark for execution/i });
        if (await markBtn.isEnabled().catch(() => false)) {
          await markBtn.click().catch(() => {});
          const killBtn = page.getByRole('button', { name: /^kill$/i });
          if (await killBtn.isVisible().catch(() => false)) await killBtn.click().catch(() => {});
        }
      }
      continue;
    }

    await page.waitForTimeout(300);
  }

  await expect(endOfGame).toBeVisible({ timeout: 60_000 });

  // The concurrent listener resolves true if the overlay appeared at any point.
  const plotCardSeen = await overlayAppeared;
  expect(plotCardSeen, 'Expected PlayedPlotCardReveal overlay to appear at least once during the game').toBe(true);
});
