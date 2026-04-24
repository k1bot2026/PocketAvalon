# PocketAvalon — Expansion & Visual Overhaul Design

**Date:** 2026-04-24
**Goal:** Expand PocketAvalon from the base-game feature set to a "big-box" variant with plot cards, a recruitment stage, and 15 additional roles — while refreshing the visual presentation to match the physical card set's art language (cubist/geometric medieval fantasy, cf. scans in `Images/`).

This design is approved at a high level by the product owner. Six numbered milestones below form the execution sequence for keep-working.

---

## 0. Sequencing — Approach A (visuals first)

| # | Milestone | Why here |
|---|---|---|
| 1 | Responsive full-width layout | Current screens have a centered "column" look on mobile; this is the most visible papercut. One-shot CSS fix before other visual work. |
| 2 | Vote-buttons redesign + quest-vote-integrity fix | Users repeatedly hit this flow; rebuilding the buttons is a natural host for the integrity fix (per-player vote tracking). |
| 3 | Card-component system + art pipeline | Reusable card primitives and a sourcing strategy for character/role/plot/quest art. Everything downstream depends on these. |
| 4 | New roles (16) | Biggest engine expansion; lands after the UI foundation so each role's UI slots into the card system. |
| 5 | Plot-cards (9) + deck mechanic | "Any-time playable" cards that reach into every phase — needs the new card primitives + disciplined protocol extensions. |
| 6 | Recruitment stage + Cleric night-beat + Trickster/Troublemaker lying | Smaller mechanics-only work; lands last since it references roles introduced in Milestone 4. |

Out-of-scope-for-now (already in the codebase or explicitly deferred): Sorcerer's Magic, Rogue/Messenger good+evil roles, Apprentice. Existing Sorcerer implementation stays as-is if tests pass; if it breaks during expansion we fix forward, otherwise leave it. Placeholder "coming soon" badge on the setup screen lists these.

---

## 1. Milestone 1 — Responsive full-width layout

### Problem

Screens render inside a centered column with visible left/right margin on narrow viewports. Confirmed by the user; mechanism: fixed `max-width` on the screen container, plus `padding` on the shell, creating the "bar in the middle" look.

### Approach

**Files expected to change:**
- `src/style/global.css` — root sizing, safe-area handling
- `src/session/SessionShell.css` — remove max-width, switch to viewport units + safe-area padding
- All screen-level CSS in `src/ui/screens/*.css` — audit for `max-width`, replace with `100%` or `min(100vw, <value>)` patterns
- `src/ui/primitives/*.css` — ensure touch targets ≥ 44 × 44 CSS pixels per WCAG

**Design rules going forward:**
- One horizontal scroll axis ever — vertical scroll only, no horizontal overflow.
- Spacing tokens in `:root`: `--gap-xs: 4px`, `--gap-sm: 8px`, `--gap-md: 16px`, `--gap-lg: 24px`, `--gap-xl: 32px`.
- Content hugs the safe-area: `padding-inline: max(env(safe-area-inset-left), var(--gap-md))`.
- Breakpoints stay mobile-first. Single container query (`@container`) at ≥ 520px for tablets — uses the extra width for card grids, not just wider columns.

### Acceptance

- Every screen fills the viewport edge-to-edge on 320 px width, iPhone SE notch, iPad portrait.
- E2E: `tests/e2e/game-happy-path.spec.ts` extended with a viewport-size check (screenshot at 320 × 568 shows no gutter > safe-area).

---

## 2. Milestone 2 — Vote-buttons redesign + quest-vote integrity

### 2.1 Vote-buttons redesign

**Current state:** `pa-quest-vote-buttons` and `pa-team-vote-buttons` stretch full-height in a column, making the buttons awkwardly tall on large phones.

**New design:**
- Two side-by-side cards, `display: flex; gap: var(--gap-md)`, each button `flex: 1; aspect-ratio: 3 / 4`.
- Card shape matches the physical vote tokens: `APPROVE` (purple/gold diamond) / `REJECT` (black/red diamond); `SUCCESS` (golden chalice blue bg) / `FAIL` (burning chalice red bg).
- Hover/tap: subtle lift (`transform: translateY(-2px)` + shadow) + haptic tick on confirmed devices (`navigator.vibrate?.(10)`).
- `disabled` state for Fail when the player can't fail the quest: tooltip-style label "As an agent of good, you cannot fail the quest."
- Artwork: stylised SVG diamond / chalice in the `Images/` reference palette (gold, teal, crimson, midnight). SVGs inlined in the component, not external files, for zero-delay render.

### 2.2 Quest-vote integrity fix

**Root cause (leading hypothesis):** `castQuestVote` appends to an anonymous `questVotes: QuestResult[]` array with no bookkeeping of *who* voted. Combined with `autoFillQuestVote` firing on transient disconnect (via trystero peer-leave during a Wi-Fi blip), a team member's vote can be auto-filled before they tap.

**Fix — defensive, narrow:**
1. Add `quest.questVotedBy: PlayerId[]` on the **host** state only (redact from client state in `redactStateFor` so anonymity is preserved).
2. `castQuestVote(state, playerId, vote)`:
   - Reject if `playerId` already in `questVotedBy` (throws → client toast "already voted").
   - Reject if `playerId` not in `proposedTeam`.
3. `tallyQuest` checks `questVotedBy.length === proposedTeam.length` as the source of truth; `questVotes.length` stays in sync but is no longer authoritative.
4. `autoFillQuestVote` only fires on explicit `kick`. On `set-disconnected` it is a no-op (the player might reconnect). If they stay disconnected past a 30-second grace period, a new host timer calls `autoFillQuestVote`. Grace timer lives on the host, cleared on `set-reconnected`.
5. Same pattern for `TEAM_VOTE`: `teamVotes` is already keyed by playerId so no structural change — only the grace-period behaviour in `autoFillTeamVote`.

### Acceptance

- Unit tests: `castQuestVote` rejects duplicate votes from same playerId. `autoFillQuestVote` is a no-op on transient disconnect; fires after 30s.
- E2E: vote-interrupt scenario — Player B taps Success, host receives, Player B's component renders "vote locked" for at least 500 ms before the state transitions.

---

## 3. Milestone 3 — Card-component system + art pipeline

### 3.1 Components

New primitives in `src/ui/cards/`:

| Component | Purpose | Props |
|---|---|---|
| `<Card />` | Base — rounded corners, drop shadow, tilt-on-hover, flippable back ↔ front, respects `prefers-reduced-motion`. | `backArt`, `frontArt`, `faceUp`, `onTap`, `size`, `disabled` |
| `<RoleCard />` | Wraps `<Card />` with role-specific portrait, allegiance badge (griffin / demon / question-mark), role name and one-line effect. | `role`, `revealed`, `viewer` |
| `<PlotCard />` | Plot-card front: portrait, title, short rule text, play button if `playable`. | `card`, `playable`, `onPlay`, `faceUp` |
| `<VoteCard />` | Approve/Reject or Success/Fail selector card. | `variant`, `state`, `onSelect` |
| `<QuestResultCard />` | The big reveal card at the end of a quest (golden or burning chalice). | `result`, `failCount` |

All components are driven by a shared `cardTheme` token set (colors, shadows, corner radii) defined in `src/ui/cards/theme.css` — single source of truth.

### 3.2 Art pipeline

The reference scans in `Images/` are multi-card sheets. Two-step extraction:

1. **`scripts/crop-reference-cards.mjs`** — uses Sharp (add to devDependencies) to detect card boundaries via colour discontinuity and crop each card into `public/cards/reference/<category>/<slug>.webp`. Reference files are gitignored (rights concern + file size).
2. **`scripts/generate-card-assets.mjs`** — deterministic generation of SVG-wrapped versions with consistent borders, badges, and type-ography. Outputs go to:
   - `public/cards/portraits/<role>.svg` — character portraits (16 new + 2 default + Merlin/Assassin already).
   - `public/cards/plot/<slug>.svg` — 9 plot-card fronts.
   - `public/cards/backs/{role,plot,quest,vote}.svg` — four card-back variants (one per category).
   - `public/cards/quest/{success,fail}.svg` — quest-result chalices.
   - `public/cards/vote/{approve,reject,question}.svg` — vote tokens.

Portrait art strategy — three tiers, in priority order:
- **Tier 1: hand-authored SVG placeholders** matching the scan palette (flat, geometric, no shading). Ships day-one so nothing in the UI is missing art.
- **Tier 2: AI-generated portraits** via an external service (Claude-API + Vertex Imagen, or whatever the operator plugs in). A keep-working agent drives this per-role, writes outputs to `public/cards/portraits/`. Batch script lives at `scripts/generate-portraits.mjs`. Human review before merge.
- **Tier 3: rights-cleared lifts from scans** — only if the product owner confirms the game is private (it is: user has the physical set, plays with friends, the game was damaged). Lifts go through the crop script.

Current agreed path: Tier 1 at commit time for every new role; Tier 2 runs as a later keep-working task; Tier 3 kept as the fallback for any role Tier 2 fails to render well.

### 3.3 Asset loading

Vite's `?url` imports for SVG → tree-shakable, cached by content hash, no runtime fetch. Each card preloads its front via `<link rel="preload">` injected by `src/observability/ErrorBoundary.tsx`'s parent in `main.tsx` — keeps first-card render instant on 3G phones.

### Acceptance

- 20+ portraits (16 new roles + 2 defaults + existing Merlin/Assassin) render at ≥ 48 px without aliasing.
- `<PlotCard />` Storybook (or `/__dev__/cards.html` if we don't want to add Storybook) shows all 9 cards at three sizes.
- Lighthouse Performance ≥ 85 on a simulated 3G Moto G after the change (was ~95 before; accept ~10pt drop from extra art).

---

## 4. Milestone 4 — New roles (16)

### 4.1 Data model extensions

**`src/engine/types.ts`:** extend `Role` union with:

```ts
| 'cleric'
| 'lunatic'
| 'brute'
| 'revealer'
| 'trickster'
| 'troublemaker'
| 'untrustworthy-servant'
```

(Lancelot good/evil already present. Messenger/Rogue/Apprentice/Senior-Messenger deferred.)

**`GameConfig.roles`:** add booleans for each new role; host-setup validates player-count + canonical legality (same style as existing `percival-requires-merlin`).

**`Player`:** add `hiddenAllegiance?: Allegiance` for Lunatic/Brute cases where declared allegiance differs from effective allegiance on specific quests.

### 4.2 Role-by-role specification

For each role: **engine changes**, **night-beat**, **UI impact**, **tests**.

#### 4.2.1 Cleric (good)
- Secretly learns the allegiance of the **first leader** only.
- **Night-beat:** new `NIGHT_CLERIC_THUMB_CHECK` inserted after `NIGHT_MERLIN_SLEEP` and before `NIGHT_PERCIVAL_CANDIDATES`. Leader is prompted to raise or lower their thumb according to their allegiance; Cleric wakes and observes. Troublemaker-leader must lie (flip the thumb); Trickster-leader may lie (host rolls a coin for bot-leader; human Trickster gets a two-button choice).
- **UI:** existing `Night.tsx` script gets two new narration entries; Cleric gets a private observation in `privatePayload.observations`.
- **Tests:** snapshot of night-beat sequence per role composition.

#### 4.2.2 Lunatic (evil)
- **Must vote Fail on every quest they are on** (including 2-fail quests — still only contributes one fail). A toast reminds them when entering QUEST phase.
- **Engine:** `validateQuestVote` rejects `success` from a Lunatic; `QuestVote.tsx` disables the Success button for Lunatic-self.

#### 4.2.3 Brute (evil)
- **May only Fail in the first three quests** (rounds 1–3). Rounds 4–5 they must vote Success.
- **Engine:** symmetric validator to Lunatic, keyed on `state.currentRound`.

#### 4.2.4 Revealer (evil)
- **Reveals their role publicly after the second failed quest.** Continues to play (they are still evil) but their role card flips face-up in everyone's UI.
- **Engine:** `tallyQuest` checks `fails === 2 && Revealer exists` → dispatches a one-time `reveal-revealer` event that sets `player.revealed = true`. `redactStateFor` exposes the role normally after this point.
- **UI:** `ViewRoleBadge` shows a small "Revealer" corner flag for the revealed player in everyone's view.

#### 4.2.5 Trickster (evil)
- **May lie whenever they reveal their loyalty** (Cleric thumb-check, plot-cards "Show Your True Nature", "Show Your Strength", "Are You The One?").
- **Engine:** any loyalty-reveal dispatch accepts a `claimed: Allegiance` field; engine checks `allegianceOf(player.role)` vs `claimed`; if player is Trickster either is legal.
- **UI:** when a Trickster is prompted to reveal, they get a two-button toggle "Show true / Show false" before pressing confirm.

#### 4.2.6 Troublemaker (good)
- **Must lie on every loyalty reveal.** The opposite of Trickster — the engine *flips* their revealed allegiance automatically; no UI choice.
- **Edge case:** if a Troublemaker is Cleric's first leader, Cleric sees "evil". Documented in the night-script.

#### 4.2.7 Untrustworthy Servant (good)
- At setup: appears **evil** to Merlin (so Merlin sees 1 extra evil). Knows the Assassin.
- **Recruitment stage** (Milestone 6): if good wins 3 quests, Assassin takes a guess at the Untrustworthy Servant first; if correct the US **switches to evil** and picks Merlin themselves, else standard assassination.
- **Engine:** `player.recruitedAt?: number` tracks when US switched. Visibility table overrides for Merlin and Assassin.

### 4.3 Default roles

Generic "Loyal Servant of Arthur" and "Minion of Mordred" get portrait variety: 6 portraits for Loyal Servant (already present on the scan), 3 for Minion of Mordred. Portrait assignment is deterministic per player-id hash so the same player always sees the same face.

### Acceptance

- Every new role has at least one unit test (engine behaviour + visibility).
- E2E: one run with Cleric + Lunatic + Revealer + Trickster + Troublemaker + Untrustworthy Servant + Brute, plus standard Merlin/Percival/Assassin/Morgana/Mordred, at 10 players.

---

## 5. Milestone 5 — Plot-cards (9) + deck mechanic

### 5.1 Deck construction

- Deck is built at `startGame` time, seeded from the host's `seed`.
- **5+ players:** 4 card types × 2 copies = 8 cards in deck.
- **7+ players:** 9 card types × 2 copies = 18 cards in deck.
- Shuffled deterministically (seeded).

### 5.2 Draw flow

At the start of each `TEAM_PROPOSAL` phase: **the current leader draws 1 plot card** from the top of the deck into their private hand. Hand is visible only to the owner (private payload).

- If the deck is empty, no draw. Game continues normally.
- Cards accumulate across rounds — a leader can end up with multiple.

### 5.3 "Any-time" play — engine rules

Plot cards are playable **between host state-transitions**, except during NIGHT_PHASE. This is enforced by the host:

- Client dispatches `{type: 'play-plot-card', playerId, cardId, targets}`.
- Host applies immediately unless:
  - Phase is NIGHT_PHASE, WAITING, ROLE_ASSIGNMENT, or GAME_OVER (reject with reason).
  - The specific card has phase-scope restrictions (see per-card below).
  - The same player already played a plot card in the current round (configurable — default **no limit**; open decision below).
- Plot cards can interrupt: e.g. Ambush after QUEST_RESOLVED, The King Returns after a team is approved. Host queues them before the phase auto-advance.

### 5.4 Cards — one-line engine spec each

| Card | Phase scope | Effect |
|---|---|---|
| **Restore Your Honor** | Any | Transfer one plot card from `targets.victim` to self. Rejected if victim has zero. |
| **Ambush** | QUEST_RESOLVED | Peek at one random (or chosen — see below) quest-card played this round. Private payload sent to the caster only. |
| **Charge!** | Any after first TEAM_VOTE | Set `player.publicVote = true` permanently. From now on, every team-vote cast by this player is broadcast to everyone before the others vote. |
| **Lead to Victory** | TEAM_PROPOSAL before `confirm-team` | Temporarily reassign `leaderIndex` to caster for this round; reset `currentProposal: []`; leader rotation resumes next round as if nothing happened. |
| **Show Your True Nature** (7+) | Any | Caster (leader) gives card to `targets.recipient`. Recipient must then reveal their loyalty to `targets.audience` (of the recipient's choice). |
| **Show Your Strength** (7+) | Any | Caster reveals their own loyalty to `targets.audience`. |
| **The King Returns** (7+) | After TEAM_VOTE approved, before QUEST | Flip the vote to rejected; leader rotates, round counter does not advance. |
| **We Found You** (7+) | Before QUEST | Force `targets.victim` to play their next Success/Fail card face-up. One-use marker on the victim. |
| **Are You The One?** (7+) | Any | Caster picks `targets.neighbor` (must be adjacent seat). Neighbor reveals loyalty privately to caster. Trickster may lie; Troublemaker must lie. |

### 5.5 UI

- **Hand widget** — always-visible bottom-sheet showing the caster's plot-card hand. Collapsed by default (just a count badge), expands on tap. Drag a card up to play; tap ? for rules.
- **Playback reveal** — when a plot card is played publicly, a full-screen card animation (flip + slide) plays for 1.5 s in every viewer's browser, then collapses.
- **Target picker** — a full-screen overlay for cards that need a target. Reuses player-pill UI from TeamProposal.

### 5.6 Protocol

`src/net/protocol.ts` adds:

```ts
z.object({ type: z.literal('plot-draw'), playerId: z.string() }),
z.object({ type: z.literal('plot-play'), playerId: z.string(), cardId: z.string(), targets: z.record(z.string()) }),
```

`HostMessage` adds:

```ts
z.object({ type: z.literal('plot-public'), playerId: z.string(), cardId: z.string(), revealed: z.unknown() }),
z.object({ type: z.literal('plot-private'), payload: z.unknown() }),
```

### Acceptance

- All 9 cards have unit tests covering happy-path + at least one rejection.
- E2E: 7-player game with Show-Your-True-Nature + Charge + The-King-Returns played in sequence, ending in a standard good-wins-3 path.

---

## 6. Milestone 6 — Recruitment stage + Cleric night beat + lying mechanic

### 6.1 Recruitment stage

New phase `RECRUITMENT` inserted between three-quest-success and `ASSASSINATION` **if and only if** an Untrustworthy Servant is in the game and still alive.

- Host message to Assassin: "Guess the Untrustworthy Servant."
- Assassin picks one player (not themselves, not Mordred, not the Assassin's known evils).
- **If correct:** Untrustworthy Servant's `allegiance` flips to 'evil', phase transitions to `ASSASSINATION`, but the Untrustworthy Servant (not the Assassin) takes the Merlin shot.
- **If wrong:** phase transitions to `ASSASSINATION` normally with the Assassin as shooter.

`src/engine/assassination.ts` (currently 11 lines) absorbs this logic — or we split into `src/engine/recruitment.ts` for clarity.

### 6.2 Cleric night beat

Already specified in §4.2.1. The new `NIGHT_CLERIC_THUMB_CHECK` beat becomes part of `buildNightBeats(config)` in `src/engine/night.ts`; visibility logic in `visibleOnBeat` returns the leader for the Cleric.

### 6.3 Lying mechanic

Already specified in §4.2.5 / §4.2.6. Implementation: a single `resolveClaimedAllegiance(player, claimed)` helper in `roles.ts` used by every loyalty-reveal touchpoint — Cleric beat, plot-cards "Show Your True Nature", "Show Your Strength", "Are You The One?".

### Acceptance

- Unit tests cover all four combinations: {Trickster, non-Trickster} × {Troublemaker, non-Troublemaker} truthful/untruthful reveals.
- E2E: recruitment-stage happy path + miss path.

---

## 7. Open decisions — my defaults

Decisions I made to unblock. If any of these is wrong, flag it and I'll change the design.

1. **Plot deck size:** 2 copies of each card type. (Alternatives: 1 copy too thin at 10 players, 3 copies inflates setup.)
2. **Draw cadence:** 1 card per leader per round. Leader = rotated leader; "Lead to Victory" plays do not grant an extra draw.
3. **Per-turn card limit:** No limit on how many plot cards a single player can play in the same round. (Easy to add a limit later if it turns out too swingy.)
4. **Recruitment-stage trigger:** only when Untrustworthy Servant is **alive and in the game**. Kicking the Untrustworthy Servant mid-game cancels the stage; they are treated as "knocked out".
5. **Trickster lying UI:** two-button toggle on reveal ("show true" / "show false"). No secret coin-flip — the Trickster player explicitly chooses.
6. **Revealer reveal:** happens at the end of the QUEST_RESOLVED phase of the second failed quest (just before auto-advance).
7. **Ambush scope:** peek at one quest card chosen by the caster (not random). Identity stays hidden; caster learns the vote only.
8. **Cleric first-leader:** the first leader of round 1. If the round 1 team is rejected, Cleric's observation remains about that round-1 leader.

---

## 8. Explicit out-of-scope

These stay as placeholders on the setup screen with a "Coming soon" badge, per user agreement:

- Junior Messenger, Senior Messenger
- Rogue (good), Rogue (evil)
- Apprentice
- Cryptographic role-shuffle (still documented as v2 in the go-live doc)

Existing Sorcerer-with-Magic-token implementation stays untouched. If expansion work breaks it, we fix forward; if not, we leave it and document it as "legacy variant".

---

## 9. Testing strategy

- **Unit tests** per engine change; target ≥ 90 % line coverage for new code in `src/engine/`.
- **Visual regression:** Playwright screenshots of each new card rendered at 320 px and 768 px; diffed in CI.
- **E2E canonical game:** a 10-player scenario exercising every new role + 4 plot-card plays; must complete without error. Lives at `tests/e2e/expansion-happy-path.spec.ts`.
- **Manual smoke-test checklist** in `docs/checklists/expansion-qa.md` — human QA pass before merging the final milestone.

---

## 9.5. Milestone 7 — Companion Mode (physical-set helper)

> Added 2026-04-24 per user request after M1–M6 shipped.

### Goal

Let groups who own the physical Avalon set use the app as a **role-dealer + night-narrator** only. Everything else (team proposals, team votes, quest votes, plot cards, leader rotation) is done with physical cards in-hand at the table. The app does not try to drive gameplay; it just tracks quest outcomes via host taps and fires the end-game assassination/recruitment flow.

### Scope

- New field `GameConfig.mode: 'full' | 'companion'` (default `'full'`; existing games unaffected).
- New phase `COMPANION_GAME` in the `Phase` union — entered from `NIGHT_ALL_WAKE` when `mode === 'companion'`, instead of `TEAM_PROPOSAL`.
- New action `{ type: 'companion-quest-tally', playerId, result: 'success' | 'fail' }` — host-only, appends to `questResults` and auto-advances to ASSASSINATION / RECRUITMENT / GAME_OVER per standard rules (3 successes / 3 fails / 5 rejects N/A).
- HostSetup: new toggle at the top — "Mode: **Full Game** / **Companion**". Selecting Companion collapses/hides plot-related config (plot-deck doesn't build) and Lancelot-deck (still drawable in companion mode — player decides with physical Lancelot cards). Keeps role toggles + modules + narration.
- New screen `<CompanionBoard />` rendered during `COMPANION_GAME` phase:
  - Big 5-slot quest score track, each slot tappable by host to mark success/fail (long-press or undo button to revert).
  - Roster with subtle leader indicator that cycles on each tap (visual-only; players rotate physical leader token at the table).
  - "Assassination now" manual-trigger button for special cases (e.g. good wins via lady-of-the-lake detection outside 3-quests).
  - Disconnect banner stays functional; the score track + narration don't break if a player drops.
- Startup behavior unchanged: role reveal + night narration identical to full mode. Night already works without game-state dependence.

### Engine changes

- `src/engine/types.ts` — add `mode: 'full' | 'companion'` to `GameConfig`; add `COMPANION_GAME` to `Phase` union.
- `src/engine/phases.ts` — at `NIGHT_ALL_WAKE`, branch on `mode`: `companion` → `COMPANION_GAME`, else `beginProposal` (post-M5-draw-fix).
- `src/engine/companion.ts` (new) — `tallyCompanionQuest(state, result)`: append to `questResults`, if 3 successes → route to ASSASSINATION or RECRUITMENT; if 3 fails → GAME_OVER evil.
- `src/engine/startGame.ts` — skip `buildPlotDeck` when `mode === 'companion'` (leave empty array; plot-cards out-of-scope here).
- `src/net/protocol.ts` — add `companion-quest-tally` action.
- `src/net/host.ts` — case handler routes to `tallyCompanionQuest`.

### UI changes

- `src/ui/screens/HostSetup.tsx` — mode toggle at top, conditional render (hide plot config in companion).
- `src/ui/screens/CompanionBoard.tsx` + `.css` (new) — the 5-slot track + roster + trigger buttons.
- `src/session/SessionShell.tsx` — `case 'COMPANION_GAME':` renders `<CompanionBoard />`.

### Out-of-scope for M7

- Plot cards are OFF in companion mode (physical set has its own cards).
- Leader-draw mechanic is N/A (app doesn't know whose turn it is).
- Lady of the Lake module toggle stays (companion players decide who uses it at the table; app doesn't enforce).
- No need to track leader rotation in-app.

### Acceptance

- Companion game starts, reveals roles, runs night narration, enters `COMPANION_GAME` phase.
- Host taps success-success-success on the track → phase → ASSASSINATION; assassin picks Merlin → result → GAME_OVER.
- Host taps fail-fail-fail → phase → GAME_OVER with evil wins.
- E2E spec `tests/e2e/milestone7-companion.spec.ts` verifies both paths.

---

## 10. Acceptance — the whole package

The feature is "done" when, in a single 10-player game, the following all work and are visibly polished:

- Each player has a role card with appropriate portrait.
- Leader draws a plot card at the start of every round proposal; can play it at any legal moment.
- Every loyalty-reveal respects Trickster/Troublemaker lying rules.
- Recruitment stage triggers correctly when Untrustworthy is alive and good wins 3 quests.
- Every vote button is the new side-by-side card style.
- No centered-column gutter — the app uses the full viewport on every screen.
- Visible progress on art: at least Tier 1 placeholders, ideally Tier 2 AI portraits.
- All existing tests still pass; new tests green.
