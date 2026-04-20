/**
 * Structural placeholder for the 5-browser happy-path E2E, per plan task 6.1.
 *
 * Marked .skip because the top-level App currently renders only SessionShell,
 * and the pre-game flow (Lobby → HostSetup → Waiting → startGame) is not yet
 * wired into the App shell. Once that wiring lands, remove the .skip and fill
 * in the real selectors. The engine is the correctness surface — this spec is
 * intentionally low-assertion and exists only to prove networking + UI wiring
 * with real peers.
 */

import { test, expect, chromium } from '@playwright/test';

test.skip('five browsers play a full minimal game to assassination', async () => {
  const browser = await chromium.launch();
  const contexts = await Promise.all(Array.from({ length: 5 }, () => browser.newContext()));
  const pages = await Promise.all(contexts.map(c => c.newPage()));

  // Host flow
  await pages[0]!.goto('/');
  await pages[0]!.getByPlaceholder(/name/i).fill('Host');
  await pages[0]!.getByRole('button', { name: /host/i }).click();
  await pages[0]!.getByText(/Start/i).waitFor();
  const roomCode = await pages[0]!.getByTestId('room-code').innerText();

  // Join 4 more
  for (let i = 1; i < 5; i++) {
    const p = pages[i]!;
    await p.goto('/');
    await p.getByPlaceholder(/name/i).fill(`P${i + 1}`);
    await p.getByRole('button', { name: /join/i }).click();
    await p.getByPlaceholder(/room code/i).fill(roomCode);
    await p.getByRole('button', { name: /join room/i }).click();
  }

  await pages[0]!.getByRole('button', { name: /start/i }).click();

  for (const p of pages) await p.getByRole('button', { name: /continue/i }).click();

  await Promise.race(pages.map(p =>
    expect(p.getByText(/wins/i)).toBeVisible({ timeout: 30_000 }),
  ));

  for (const c of contexts) await c.close();
  await browser.close();
});
