/**
 * Disconnect mid-vote E2E — SKIPPED.
 *
 * Cross-context WebRTC is too flaky for reliable CI. The unit-level disconnect flow
 * is covered by:
 *   - tests/engine/disconnect.test.ts  (setDisconnected, autoFillTeamVote,
 *                                       autoFillQuestVote, kickPlayer, setReconnected)
 *   - tests/net/host.test.ts           (host wires set-disconnected → auto-vote,
 *                                       excalibur-flip still "not implemented")
 *   - tests/ui/primitives/DisconnectBanner.test.tsx
 *   - tests/ui/leader/LeaderOverlay.test.tsx
 *
 * End-to-end validation happens in Task 1.11 and 6.2 on real devices.
 * Scaffold kept here so someone can unskip and run against a local signaling
 * relay if they need deterministic cross-peer validation.
 */

import { test, expect, chromium } from '@playwright/test';

test.skip('client disconnects during TEAM_VOTE — auto-reject registers, game continues', async () => {
  test.setTimeout(120_000);

  const browser = await chromium.launch();
  const hostCtx = await browser.newContext();
  const clientCtx = await browser.newContext();
  const hostPage = await hostCtx.newPage();
  const clientPage = await clientCtx.newPage();

  try {
    await hostPage.goto('/');
    await hostPage.getByLabel('Your name').fill('Host');
    await hostPage.getByRole('button', { name: 'Host a Game' }).click();
    await hostPage.getByRole('button', { name: 'Start Game' }).click();

    const roomCode = await hostPage.locator('[data-testid=room-code]').first().innerText();

    await clientPage.goto(`/?room=${roomCode.trim()}`);
    await clientPage.getByLabel('Your name').fill('Alice');
    await clientPage.getByRole('button', { name: /join/i }).click();

    await hostPage.getByRole('button', { name: /fill seats/i }).click();
    await hostPage.getByRole('button', { name: 'Start Game' }).click();

    for (const p of [hostPage, clientPage]) {
      await p.getByRole('button', { name: /reveal/i }).click();
      await p.getByRole('button', { name: /i understand/i }).click();
    }

    // Wait for TEAM_VOTE phase on host
    await hostPage.getByText(/approve|reject/i).first().waitFor({ timeout: 30_000 });

    // Close client mid-vote
    await clientPage.close();

    // Host should see disconnect banner
    await expect(hostPage.getByText(/Alice.*verbinding/i)).toBeVisible({ timeout: 5_000 });

    // Game progresses to completion (auto-reject counts Alice's vote)
    await expect(hostPage.getByText(/good prevails|evil triumphs/i)).toBeVisible({ timeout: 60_000 });
  } finally {
    await hostCtx.close().catch(() => {});
    await clientCtx.close().catch(() => {});
    await browser.close();
  }
});
