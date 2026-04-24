/**
 * Single-browser happy-path E2E: the host plus four in-app bots play a full
 * 5-player game to completion. Uses the in-app bot driver (src/session/bot-driver.ts)
 * rather than five real WebRTC peers — bots run inside the host page, which is
 * deterministic and does not require a signalling server.
 *
 * The goal is to exercise the full UI pipeline (Lobby → HostSetup → Waiting →
 * RoleReveal → Night → TeamProposal → TeamVote → Quest → … → Summary) end to
 * end. The engine itself is covered by unit tests; this spec verifies the
 * wiring.
 */

import { test, expect } from '@playwright/test';

test('single-host happy path with 4 bots plays to game-over', async ({ page }) => {
  test.setTimeout(90_000);

  // Navigate directly to /play — the / route shows the Landing splash screen,
  // not the Lobby. Deep-linking to /play is the correct entry point for tests.
  await page.goto('/play');

  // --- Lobby: enter name and host. ---------------------------------------
  await page.getByLabel('Your name').fill('Host');
  await page.getByRole('button', { name: /host a game/i }).click();

  // --- HostSetup: default 5-player config; just Start. -------------------
  // (DEFAULT_CFG has playerCount=5, merlin+assassin enabled — valid.)
  await expect(page.getByRole('heading', { name: /host a game/i })).toBeVisible();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- Waiting: fill seats with bots, then start. ------------------------
  await expect(page.getByRole('heading', { name: /waiting room/i })).toBeVisible();
  await page.getByRole('button', { name: /fill seats/i }).click();
  await page.getByRole('button', { name: /^start game$/i }).click();

  // --- RoleReveal: reveal then confirm. ----------------------------------
  await page.getByRole('button', { name: /^reveal$/i }).click();
  await page.getByRole('button', { name: /i understand/i }).click();

  // --- From here the bots drive the game. The host must still click
  //     through team-proposal (as leader for round 1), votes, and continue
  //     prompts. The engine will auto-resolve once all bots have acted.
  //     We simply poll for the end-of-game screen.
  //
  // Night phase auto-advances via its internal beat timer (~6s per beat),
  // TeamVote and QuestVote reveal screens auto-continue after ~5s, so the
  // only "stuck" states are TEAM_PROPOSAL (host is first leader) and the
  // host's own TEAM_VOTE / QUEST_VOTE inputs.
  //
  // Rather than scripting each phase — which would be brittle — we run a
  // lightweight watcher that clicks any approve/success/continue buttons
  // as they appear, and picks a team when the host is leader.

  const endOfGame = page.getByText(/good prevails|evil triumphs/i);
  const deadline = Date.now() + 75_000;

  while (Date.now() < deadline) {
    if (await endOfGame.isVisible().catch(() => false)) break;

    // Host is leader on round 1 — click the first N non-host player tiles
    // then confirm. Required team size on round 1 with 5 players is 2.
    const confirmBtn = page.getByRole('button', { name: /confirm team|pick \d+ more/i });
    if (await confirmBtn.isVisible().catch(() => false)) {
      const counter = page.locator('.pa-team-counter');
      const counterText = await counter.textContent().catch(() => '');
      const match = counterText?.match(/(\d+)\/(\d+)/);
      const picked = match ? Number(match[1]) : 0;
      const needed = match ? Number(match[2]) : 0;
      if (picked < needed) {
        // Click bot avatars (they appear after the host).
        const avatars = page.locator('.pa-team-avatar:not([data-selected="true"])');
        const count = await avatars.count();
        // The host avatar is disabled as leader? No — leader can pick themselves.
        // To be safe, click the last-N avatars (bots are appended after host).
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

    // Host approves proposed teams.
    const approveBtn = page.getByRole('button', { name: /^approve$/i });
    if (await approveBtn.isVisible().catch(() => false)) {
      await approveBtn.click().catch(() => {});
      continue;
    }

    // Host votes success on quests (they are Good-aligned by default seeding
    // — if assigned evil, they still "cannot fail" UI allows only success).
    const successBtn = page.getByRole('button', { name: /^success$/i });
    if (await successBtn.isVisible().catch(() => false)) {
      await successBtn.click().catch(() => {});
      continue;
    }

    // Skip night beats immediately if the host button is showing.
    const advanceBtn = page.getByRole('button', { name: /advance beat/i });
    if (await advanceBtn.isVisible().catch(() => false)) {
      await advanceBtn.click().catch(() => {});
      continue;
    }

    // Continue after reveals (auto-advance exists, but clicking is faster).
    const continueBtn = page.getByRole('button', { name: /^continue$/i });
    if (await continueBtn.isVisible().catch(() => false)) {
      await continueBtn.click().catch(() => {});
      continue;
    }

    // If the host is the assassin, pick the first candidate and confirm.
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
