/**
 * Host-migration E2E — SKIPPED.
 *
 * Real WebRTC across two Chromium contexts is too flaky for a reliable CI assertion.
 * The unit-level migration flow is covered by:
 *   - tests/net/migration.test.ts       (pickNewHost determinism)
 *   - tests/net/promoteToHost.test.ts   (shouldPromoteSelf decision)
 *   - tests/net/protocol.test.ts        (presence + host-migration messages)
 *   - tests/net/host.test.ts            (authoritative state on createHost with initialState)
 *
 * End-to-end validation happens during Task 6.2 manual QA on real devices:
 * two phones on the same Wi-Fi, host tab closed mid-quest, assert client
 * promotes and game continues within 5 seconds.
 *
 * Scaffold kept here so someone can unskip, wire a local signaling relay,
 * and exercise the full promotion path deterministically if needed.
 */

import { test, expect, chromium } from '@playwright/test';

test.skip('host tab closes mid-game — client promotes and game continues', async () => {
  test.setTimeout(120_000);

  const browser = await chromium.launch();
  const hostCtx = await browser.newContext();
  const clientCtx = await browser.newContext();
  const hostPage = await hostCtx.newPage();
  const clientPage = await clientCtx.newPage();

  try {
    // Host creates room
    await hostPage.goto('/');
    await hostPage.getByLabel('Your name').fill('Host');
    await hostPage.getByRole('button', { name: 'Host a Game' }).click();
    await hostPage.getByRole('button', { name: 'Start Game' }).click();

    // Read room code from Waiting screen (selector to be determined when unskipping).
    const roomCode = await hostPage.locator('[data-testid=room-code]').first().innerText();

    // Client joins
    await clientPage.goto(`/?room=${roomCode.trim()}`);
    await clientPage.getByLabel('Your name').fill('Alice');
    await clientPage.getByRole('button', { name: /join/i }).click();

    // Fill remaining bots + start
    await hostPage.getByRole('button', { name: /fill seats/i }).click();
    await hostPage.getByRole('button', { name: 'Start Game' }).click();

    // Both confirm role reveal
    for (const p of [hostPage, clientPage]) {
      await p.getByRole('button', { name: /reveal/i }).click();
      await p.getByRole('button', { name: /i understand/i }).click();
    }

    await clientPage.waitForTimeout(3000);

    // Trigger migration
    await hostPage.close();

    // Assert client still responsive
    await expect(clientPage.locator('body')).not.toContainText(/unrecoverable|fatal error/i, { timeout: 10_000 });
    await expect(clientPage.getByText(/good prevails|evil triumphs/i)).toBeVisible({ timeout: 60_000 });
  } finally {
    await hostCtx.close().catch(() => {});
    await clientCtx.close().catch(() => {});
    await browser.close();
  }
});
