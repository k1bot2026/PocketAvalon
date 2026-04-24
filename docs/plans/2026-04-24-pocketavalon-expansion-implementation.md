# PocketAvalon Expansion Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
>
> **Design reference:** [`docs/plans/2026-04-24-pocketavalon-expansion-design.md`](./2026-04-24-pocketavalon-expansion-design.md). Every task below links to a design-doc section for full context and rules.

**Goal:** Expand PocketAvalon from the base game to a "big-box" variant (16 new roles, 9 plot-cards, recruitment stage) while refreshing the mobile-web UI to full-width responsive layouts and a card-based visual language.

**Architecture:** Six sequential milestones (approach A from the design doc — visuals first, mechanics second). Each milestone ends in a shippable state so the live site at `avalon.k1dev.nl` never regresses. Engine extensions follow the existing pure-functional pattern in `src/engine/`; host/client messaging extends `protocol.ts` with new Zod schemas; UI gets a new `src/ui/cards/` primitive layer reused across roles, plot-cards, vote selectors, and quest-result reveals.

**Tech Stack:** Vite 8, React 19, TypeScript 5, Vitest 4, Playwright, Trystero (MQTT signaling), Zod 4, Sharp (new — for the art pipeline).

**Working agreement:**
- Every task starts with a failing test (TDD per `@superpowers:test-driven-development`) unless it is a pure asset-generation task.
- Commit after every green test. Commit message prefix: `feat(m<n>):` or `fix(m<n>):` or `test(m<n>):` or `chore(m<n>):` where `<n>` is the milestone number.
- Run `npm run typecheck && npm test` before every commit.
- Small diffs. A task is "too big" if it touches more than 3 files that aren't a component + its CSS + its test.

---

## Milestone 1 — Responsive full-width layout

> Design: §1. Removes the centered-column look by dropping fixed max-widths and switching to viewport-relative spacing.

### Task 1.1 — Spacing tokens

**Files:**
- Modify: `src/style/global.css`

**Step 1:** Add spacing + safe-area tokens to `:root`:

```css
:root {
  --gap-xs: 4px;
  --gap-sm: 8px;
  --gap-md: 16px;
  --gap-lg: 24px;
  --gap-xl: 32px;
  --safe-l: max(env(safe-area-inset-left), var(--gap-md));
  --safe-r: max(env(safe-area-inset-right), var(--gap-md));
  --safe-t: max(env(safe-area-inset-top), var(--gap-md));
  --safe-b: max(env(safe-area-inset-bottom), var(--gap-md));
}
```

**Step 2:** Commit: `chore(m1): add spacing + safe-area CSS tokens`.

### Task 1.2 — Remove max-width on shell

**Files:**
- Modify: `src/session/SessionShell.css`

**Step 1:** Audit `.pa-session-shell` — remove any `max-width`, switch horizontal padding to `padding-inline: var(--safe-l) var(--safe-r)`.

**Step 2:** Verify visually: `npm run dev`, open http://localhost:8084 on a 320 px viewport (dev-tools), confirm no gutter.

**Step 3:** Commit: `feat(m1): full-width session shell`.

### Task 1.3 — Audit every screen CSS

**Files:**
- Modify (each): `src/ui/screens/{Landing,Lobby,HostSetup,Waiting,Night,RoleReveal,TeamProposal,TeamVote,QuestVote,Assassination,Lady,Summary}.css`

**Step 1:** Grep for `max-width` across `src/ui/screens/`: `grep -rn 'max-width' src/ui/screens/`.

**Step 2:** For each hit, decide: either remove, or replace with `max-width: min(100%, <value>)` when the element *should* cap at tablet size.

**Step 3:** Visual smoke test per screen at 320 × 568 and 768 × 1024 viewports.

**Step 4:** Commit: `feat(m1): remove fixed max-width on all game screens`.

### Task 1.4 — Touch-target audit

**Files:**
- Modify: `src/ui/primitives/Button.css` and any buttons with explicit `height` under 44 px.

**Step 1:** Write a Playwright test `tests/e2e/touch-targets.spec.ts` that loads the landing page on iPhone SE viewport, finds every `button` / `[role="button"]`, and asserts bounding-box height and width ≥ 44 px. Expected: FAIL on first run (list the violators).

**Step 2:** Fix violators: bump padding or `min-height: 44px`.

**Step 3:** Test passes.

**Step 4:** Commit: `feat(m1): guarantee 44px minimum touch targets`.

### Task 1.5 — Milestone acceptance

Run: `npm run e2e -- tests/e2e/touch-targets.spec.ts tests/e2e/game-happy-path.spec.ts`. Both green. Deploy to prod via `npm run deploy:fast`. Manually verify on phone.

---

## Milestone 2 — Vote-buttons redesign + quest-vote integrity

> Design: §2.

### Task 2.1 — Extract shared VoteCard primitive

**Files:**
- Create: `src/ui/cards/VoteCard.tsx`
- Create: `src/ui/cards/VoteCard.css`
- Test: `tests/ui/VoteCard.test.tsx`

**Step 1:** Write failing test — `<VoteCard variant="approve" />` renders the approve SVG, has role `button`, is tappable.

**Step 2:** Implement `<VoteCard />` with four variants (`approve`, `reject`, `success`, `fail`), inline SVG art (diamond for approve/reject, chalice for success/fail), side-by-side layout, disabled state.

**Step 3:** Test passes. Commit: `feat(m2): VoteCard primitive`.

### Task 2.2 — Use VoteCard in TeamVote

**Files:**
- Modify: `src/ui/screens/TeamVote.tsx`
- Modify: `src/ui/screens/TeamVote.css`
- Modify: `tests/ui/TeamVote.test.tsx`

**Step 1:** Replace `<button class="pa-team-vote-approve">` and reject with `<VoteCard variant="approve"/>` / `<VoteCard variant="reject"/>`.

**Step 2:** Update CSS to remove old button styles; use flex `gap: var(--gap-md)`.

**Step 3:** Test existing + new: each vote casts correctly, disabled handling preserved.

**Step 4:** Commit: `feat(m2): TeamVote uses VoteCard`.

### Task 2.3 — Use VoteCard in QuestVote

**Files:** mirror of Task 2.2 for `QuestVote.tsx`/`.css`.

### Task 2.4 — Engine: add questVotedBy tracking

**Files:**
- Modify: `src/engine/types.ts` (add `questVotedBy: PlayerId[]` to `QuestRecord`)
- Modify: `src/engine/startGame.ts` (initialize empty array when a quest record is created)
- Modify: `src/engine/quest.ts` (`castQuestVote` rejects duplicates)
- Modify: `src/net/host.ts` (`redactStateFor` strips `questVotedBy` for clients)
- Test: `tests/engine/quest.test.ts` (duplicate rejection + anonymity preserved for clients)

**Step 1:** Write failing test — calling `castQuestVote` twice with the same `playerId` throws. And: a client viewing redacted state sees no `questVotedBy`.

**Step 2:** Implement. In `castQuestVote`, before appending to `questVotes`, check `q.questVotedBy.includes(playerId)` — throw "already voted". Append both in one state update.

**Step 3:** In `redactStateFor`, map through `state.quests` and spread-strip `questVotedBy`.

**Step 4:** Tests pass. Commit: `feat(m2): track questVotedBy on host, redact from clients`.

### Task 2.5 — Engine: tally uses questVotedBy

**Files:**
- Modify: `src/engine/quest.ts` (`tallyQuest` + `teamAllVoted` check `questVotedBy.length`)
- Modify: `src/net/host.ts` (`teamAllVoted`)

**Step 1:** Update both checks to use `questVotedBy.length === proposedTeam.length`.

**Step 2:** Add unit test covering: 3-person team, 2 votes in — `teamAllVoted` false; 3 votes in — true.

**Step 3:** Commit: `feat(m2): quest tally uses questVotedBy`.

### Task 2.6 — Disconnect grace period

**Files:**
- Create: `src/net/disconnect-grace.ts` (30s timer, keyed by playerId)
- Modify: `src/net/host.ts` (wire timer on `set-disconnected`, clear on `set-reconnected`, call `autoFillQuestVote` on timer fire)
- Modify: `src/engine/disconnect.ts` (no longer called directly from `set-disconnected`; only from `kick` and the grace-timer)
- Test: `tests/net/disconnect-grace.test.ts`

**Step 1:** Write failing test using fake timers — dispatch `set-disconnected`, advance 29s, confirm no auto-fill; advance 2 more, confirm auto-fill fires.

**Step 2:** Implement timer map, wire up in host, remove immediate `autoFillQuestVote` call from `set-disconnected` handler.

**Step 3:** Tests pass. Commit: `fix(m2): 30s grace period before auto-filling disconnected votes`.

### Task 2.7 — Milestone acceptance

Full regression: `npm run typecheck && npm test && npm run e2e`. Deploy. Manual phone test: cast a quest vote, pull-to-disconnect wifi briefly on one phone, reconnect — confirm no auto-fill triggered.

---

## Milestone 3 — Card-component system + art pipeline

> Design: §3.

### Task 3.1 — Card theme tokens

**Files:**
- Create: `src/ui/cards/theme.css`
- Modify: `src/style/global.css` (import theme)

**Step 1:** Define card tokens: `--card-radius: 14px`, `--card-shadow: 0 8px 20px rgba(0,0,0,0.35)`, `--card-aspect: 3 / 4`, plus palette variables (`--card-gold`, `--card-crimson`, `--card-teal`, `--card-midnight`).

**Step 2:** Commit: `chore(m3): card theme tokens`.

### Task 3.2 — Base Card primitive

**Files:**
- Create: `src/ui/cards/Card.tsx`, `src/ui/cards/Card.css`
- Test: `tests/ui/Card.test.tsx`

**Step 1:** Write failing test — Card with `faceUp=false` shows `backArt`; with `faceUp=true` shows `frontArt`; flipping is animated (check CSS class).

**Step 2:** Implement flip via `transform: rotateY()`, respects `prefers-reduced-motion` (swap without animation).

**Step 3:** Commit: `feat(m3): base Card primitive with flip`.

### Task 3.3 — RoleCard component

**Files:**
- Create: `src/ui/cards/RoleCard.tsx`, `src/ui/cards/RoleCard.css`
- Test: `tests/ui/RoleCard.test.tsx`

**Step 1:** Props: `role: Role`, `revealed: boolean`, `viewer?: Player`. Shows portrait from `public/cards/portraits/<role>.svg`, badge (griffin/demon/question), name, one-line effect.

**Step 2:** Test per-role rendering of name + effect.

**Step 3:** Commit: `feat(m3): RoleCard component`.

### Task 3.4 — PlotCard + QuestResultCard components

**Files:** `src/ui/cards/PlotCard.tsx`, `QuestResultCard.tsx`, `.css` each, tests each.

Follow the RoleCard pattern. Commit separately per component.

### Task 3.5 — Tier-1 placeholder SVG portraits

**Files:**
- Create: `public/cards/portraits/{merlin,percival,assassin,morgana,mordred,oberon,loyal-servant-1..6,minion-1..3,sorcerer,lancelot-good,lancelot-evil,cleric,lunatic,brute,revealer,trickster,troublemaker,untrustworthy-servant}.svg`
- Create: `public/cards/backs/{role,plot,quest,vote}.svg`
- Create: `public/cards/quest/{success,fail}.svg`
- Create: `public/cards/vote/{approve,reject}.svg`

**Step 1:** Hand-author each SVG (or write `scripts/generate-placeholder-portraits.mjs` that emits them from a template + per-role hue). Goal: recognisable figure + allegiance badge, ~200×270, under 3 kB gzipped.

**Step 2:** Visual check via `/__dev__/cards.html` (create this dev page; not shipped to prod — exclude via Vite `build.rollupOptions.input`).

**Step 3:** Commit: `feat(m3): tier-1 placeholder SVG portraits for all roles`.

### Task 3.6 — Sharp-based crop script for reference scans

**Files:**
- Create: `scripts/crop-reference-cards.mjs`
- Modify: `package.json` (add `sharp` to `devDependencies`)

**Step 1:** Write the script: read each `Images/*.webp`, detect bright-vs-dark boundaries, crop individual cards, write to `public/cards/reference/<category>/<slug>.webp`. Add a `--dry-run` flag.

**Step 2:** Run once against `Images/`, manually inspect outputs, tune thresholds.

**Step 3:** Commit: `chore(m3): crop-reference-cards script (sharp)`.

### Task 3.7 — Tier-2 scaffolding for keep-working

**Files:**
- Create: `scripts/generate-portraits.mjs` (skeleton that posts portrait prompts to a configurable provider — Vertex Imagen by default — and writes results)
- Create: `docs/checklists/portrait-review.md` (human-review checklist)

**Step 1:** Skeleton only — the script logs "provider not configured; set IMAGE_API_KEY" unless env is set. Records prompts and outputs deterministically so keep-working agents can run it.

**Step 2:** Commit: `chore(m3): portrait-generation script skeleton`.

### Task 3.8 — Milestone acceptance

All card primitives rendered in `/__dev__/cards.html` at 320 + 768 widths. Screenshot via Playwright into `tests/e2e/card-gallery.spec.ts`. Commit + deploy.

---

## Milestone 4 — New roles

> Design: §4.

### Task 4.1 — Extend Role union + config

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/roles.ts` (`allegianceOf`, `buildRoleDeck`)
- Modify: `src/engine/config.ts` (legality validation per composition)
- Test: `tests/engine/roles.test.ts`

**Step 1:** Add union members: `cleric | lunatic | brute | revealer | trickster | troublemaker | untrustworthy-servant`.

**Step 2:** Update `allegianceOf` switch. Update `buildRoleDeck` to deduct from generic loyal-servant / minion counts when new roles are enabled.

**Step 3:** Add config toggles under `GameConfig.roles` (stay backwards-compatible: defaults false).

**Step 4:** Unit tests per new role — deck contains it, allegiance matches.

**Step 5:** Commit: `feat(m4): role-union extensions + deck builder`.

### Tasks 4.2–4.8 — One task per role

Each role follows the same shape. Do them in this order (cheapest first for early signal):

| # | Role | Key extension points |
|---|---|---|
| 4.2 | Lunatic | `engine/quest.ts`: `validateQuestVote` rejects `success` from Lunatic. UI: Success button disabled with tooltip. |
| 4.3 | Brute | `validateQuestVote` rejects `fail` from Brute when `currentRound >= 4`. |
| 4.4 | Revealer | `engine/quest.ts`: `tallyQuest` flips `player.revealed=true` on second fail. UI: `ViewRoleBadge` shows flag. |
| 4.5 | Cleric | New night-beat `NIGHT_CLERIC_THUMB_CHECK` in `engine/night.ts`. Private observation added to payload. |
| 4.6 | Trickster | New `claimed: Allegiance` field on all reveal actions; engine accepts either allegiance. UI: "show true/false" toggle. |
| 4.7 | Troublemaker | Engine auto-flips revealed allegiance. No UI choice. |
| 4.8 | Untrustworthy Servant | Appears-evil-to-Merlin override in `engine/visibility.ts`. Hook into recruitment stage (M6). |

For each task 4.2–4.8:

**Step 1:** Write failing unit test describing the behaviour from the design doc.

**Step 2:** Implement minimal engine change.

**Step 3:** Wire UI (role card, any setup-screen toggle, any new input).

**Step 4:** Regression: `npm test && npm run typecheck`.

**Step 5:** Commit: `feat(m4): <role> role`.

### Task 4.9 — Loyal Servant / Minion portrait variants

**Files:**
- Modify: `src/ui/cards/RoleCard.tsx` (choose portrait index from `hash(playerId) % 6` for loyal-servant, `% 3` for minion)
- Test: `tests/ui/RoleCard.test.tsx`

**Step 1:** Test — same playerId always renders the same variant across mounts.

**Step 2:** Implement + commit: `feat(m4): deterministic portrait variants for default roles`.

### Task 4.10 — Setup-screen: coming-soon badges

**Files:**
- Modify: `src/ui/screens/HostSetup.tsx`, `HostSetup.css`

**Step 1:** Render Messenger / Rogue / Apprentice rows as disabled with a "Coming soon" pill.

**Step 2:** Commit: `feat(m4): coming-soon row for deferred roles`.

### Task 4.11 — Milestone acceptance

E2E: run a 10-player canonical game exercising all 7 new roles. Playwright writes screenshots. Deploy.

---

## Milestone 5 — Plot-cards + deck mechanic

> Design: §5.

### Task 5.1 — Plot-card catalog

**Files:**
- Create: `src/engine/plot-cards.ts`
- Test: `tests/engine/plot-cards.test.ts`

**Step 1:** Define the 9 cards as a typed catalog:

```ts
export type PlotCardId =
  | 'restore-your-honor'
  | 'ambush'
  | 'charge'
  | 'lead-to-victory'
  | 'show-your-true-nature'
  | 'show-your-strength'
  | 'the-king-returns'
  | 'we-found-you'
  | 'are-you-the-one';

export interface PlotCardDef {
  id: PlotCardId;
  minPlayers: 5 | 7;
  title: string;
  rules: string;
  targetShape: TargetShape;
}
```

**Step 2:** Populate all 9 from the design §5.4 table.

**Step 3:** Test: catalog has 9 entries, min-players split is 4+5.

**Step 4:** Commit: `feat(m5): plot-card catalog`.

### Task 5.2 — Deck construction + seeded shuffle

**Files:**
- Modify: `src/engine/startGame.ts` (build deck at game start)
- Modify: `src/engine/types.ts` (add `plotDeck: PlotCardId[]; plotDiscard: PlotCardId[]` to `GameState`, `plotHand: PlotCardId[]` per player)
- Test: `tests/engine/plot-deck.test.ts`

**Step 1:** Test — same seed → same shuffle; 5-player deck has 8 cards, 7+ has 18.

**Step 2:** Implement `buildPlotDeck(config, seed)` using existing `rng.ts`.

**Step 3:** Commit: `feat(m5): plot-deck construction`.

### Task 5.3 — Draw on TEAM_PROPOSAL entry

**Files:**
- Modify: `src/engine/phases.ts` (`beginProposal` also draws for the new leader)
- Modify: `src/engine/startGame.ts` (wire the initial draw for round 1 leader)
- Test: `tests/engine/plot-draw.test.ts`

**Step 1:** Test: after 3 rounds, rotating leader has drawn 1 card each.

**Step 2:** Implement; handle empty-deck case (no-op).

**Step 3:** Commit: `feat(m5): leader draws plot card at proposal start`.

### Task 5.4 — Protocol extension

**Files:**
- Modify: `src/net/protocol.ts` — add `plot-play` client action + `plot-public` / `plot-private` host messages
- Test: `tests/net/protocol.test.ts` — schemas parse expected payloads

**Step 1–3:** Schema, test, commit: `feat(m5): plot-card protocol messages`.

### Task 5.5 — Host handler with phase-scope guards

**Files:**
- Modify: `src/net/host.ts` — new `case 'plot-play':` that routes to per-card effect handlers
- Create: `src/engine/plot-effects.ts` — one exported function per card, pure on GameState
- Test: `tests/engine/plot-effects.test.ts` (one describe-block per card)

### Tasks 5.6–5.14 — One task per card

Order: simplest effects first.

| # | Card | Effect summary |
|---|---|---|
| 5.6 | restore-your-honor | Move one card from `targets.victim.plotHand` to caster |
| 5.7 | lead-to-victory | Temporary `leaderIndex` override for current round |
| 5.8 | show-your-strength | Caster sends private reveal to `targets.audience` |
| 5.9 | show-your-true-nature | Two-hop: caster passes card → recipient reveals to their chosen audience |
| 5.10 | are-you-the-one | Private reveal to caster from adjacent neighbour |
| 5.11 | charge | Set `player.publicVote = true`; TeamVote UI broadcasts this player's vote first |
| 5.12 | ambush | Post-quest peek at one quest-vote card value |
| 5.13 | we-found-you | Sets `player.nextQuestCardFaceUp = true`; QuestVote component honours on cast |
| 5.14 | the-king-returns | Flips approved team-vote to rejected; rotates leader |

Per card: TDD, UI target-picker if needed, commit.

### Task 5.15 — Hand widget UI

**Files:**
- Create: `src/ui/cards/PlotHand.tsx`, `PlotHand.css`
- Modify: `src/session/SessionShell.tsx` (mount hand at bottom)
- Test: `tests/ui/PlotHand.test.tsx`

**Step 1:** Collapsed pill shows count; expands to row of cards; drag-up-to-play gesture with keyboard fallback (tap + confirm).

### Task 5.16 — Milestone acceptance

E2E: 7-player game, every card played at least once. Deploy.

---

## Milestone 6 — Recruitment + Cleric + lying mechanic

> Design: §6.

### Task 6.1 — Recruitment phase

**Files:**
- Create: `src/engine/recruitment.ts`
- Modify: `src/engine/types.ts` (add `RECRUITMENT` to `Phase` union)
- Modify: `src/engine/quest.ts` (`tallyQuest` when successes ≥ 3 routes to `RECRUITMENT` if Untrustworthy alive, else `ASSASSINATION`)
- Modify: `src/engine/assassination.ts` (accepts `shooterId` parameter)
- Test: `tests/engine/recruitment.test.ts`

**Step 1:** Test both branches — correct guess flips Untrustworthy to evil + gives them the shot; wrong guess goes to standard assassination.

### Task 6.2 — Recruitment UI

**Files:**
- Create: `src/ui/screens/Recruitment.tsx`, `Recruitment.css`
- Modify: `src/session/SessionShell.tsx` (switch on `RECRUITMENT` phase)

### Task 6.3 — Cleric night-beat

**Files:**
- Modify: `src/engine/night.ts` (insert `NIGHT_CLERIC_THUMB_CHECK`)
- Modify: `src/engine/visibility.ts` (Cleric sees first leader on this beat)
- Modify: `src/ui/screens/Night.tsx` (new beat narration + thumb animation)
- Test: `tests/engine/night.test.ts`

### Task 6.4 — Lying-mechanic helper

**Files:**
- Create: `src/engine/reveal.ts` — `resolveClaimedAllegiance(player, claimed) → { revealed: Allegiance; wasLie: boolean }`
- Modify: every loyalty-reveal touchpoint (Cleric beat + plot-cards 5.8 / 5.9 / 5.10)
- Test: `tests/engine/reveal.test.ts`

**Step 1:** Test four combinations — Trickster claims true, Trickster claims false, Troublemaker forced-flip, normal role (claim ignored).

### Task 6.5 — Milestone acceptance

Full E2E canonical game with every role + every card + recruitment branch. Deploy.

---

## Cross-cutting tasks

### Task X.1 — Observability

Sentry already configured. After each milestone, verify no new error types appear in production during a live game session.

### Task X.2 — Documentation

After every milestone, update `README.md` to reflect new features. Update `docs/checklists/expansion-qa.md` (create if missing) with the manual pass.

### Task X.3 — Versioning

Bump `package.json` version per milestone. Milestone 6 ends at v1.0.0.

---

## Execution

Execute via **keep-working backlog**: I will invoke `keep-working:add-task` for each top-level task above (Tasks 1.x … 6.x plus X.x). The agent team claims tasks in ID order. If a task produces open questions, the agent reports back rather than guessing.

Before the first keep-working run, the operator should:

1. Review this plan — flag any task they disagree with.
2. Confirm deployment cadence (current default: deploy after each milestone, not per task).
3. Confirm which image-generation provider to configure for Tier-2 portraits, or accept Tier-1 placeholders indefinitely.
