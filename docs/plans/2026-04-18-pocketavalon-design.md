# PocketAvalon — Design Document

**Date:** 2026-04-18
**Status:** Approved, pending implementation plan
**Stack:** React + Vite + TypeScript, built as a PWA
**Sibling project:** [PocketPoker](../../../pocket-poker/) — same architecture, same conventions

---

## 1. Concept

PocketAvalon is a mobile web app that replaces all the physical accessories needed to play real-life *The Resistance: Avalon*: role cards, team tokens, approve/reject vote tokens, success/fail quest cards, the 5-quest score track, and the Lady of the Lake token. Every player opens the app in their phone browser, joins a local game, and the app handles role assignment, night-phase narration, leader rotation, team proposals, voting, quest resolution, and the assassination endgame.

Target audience: small friend groups playing Avalon at a table together (5–10 players).

**Full configurability is a first-class design principle.** The host can assemble anything from the simplest 5-player game (Merlin + Assassin + loyal/minion filler) up to a 10-player game with every optional role and module enabled (Percival, Morgana, Mordred, Oberon, Lady of the Lake, Excalibur, Sorcerer, Lancelot). The engine, the protocol, the night-phase sub-phase sequence, and the UI all conditionalize on the active config.

---

## 2. Architecture

**Client-only PWA, peer-to-peer multiplayer, no backend.** Mirrors PocketPoker exactly.

- Single React + Vite app installed to each player's home screen as a PWA.
- **Authoritative host topology:** the phone that creates a room becomes the game server for that session. Other phones are thin clients that send actions and render deltas.
- **Networking:** [Trystero](https://github.com/dmotz/trystero) for WebRTC with free public BitTorrent-tracker signaling — zero infrastructure to maintain.
- **Pairing:** 6-letter room code + QR code displayed by the host.
- **Host migration:** after every action, the host broadcasts a compressed state snapshot to a designated fallback phone (by default, the current Leader). If the host's phone dies, the fallback becomes the new host.
- **Trust model:** the host's phone locally knows every player's role and every private night-phase observation. For a friends-only home game this is acceptable; documented as a known limitation.

### Hard constraints

- Works on iOS 15+ Safari and Android Chrome.
- Portrait orientation only.
- No accounts, no database, no persistent server costs.
- Game is lost only if both host and fallback phones die at once.

---

## 3. Game engine

Implemented as a **pure TypeScript reducer** in `src/engine/` — zero React, zero network, zero `window` dependencies. Host and client both run the same reducer; this is what keeps them in sync.

### Game config (host setup → engine)

The reducer is driven by a single `GameConfig` object frozen at `startGame`:

```ts
interface GameConfig {
  playerCount: 5 | 6 | 7 | 8 | 9 | 10;
  roles: {
    merlin: boolean;            // default true
    percival: boolean;          // default: enabled if assassin + morgana
    assassin: boolean;          // default true
    morgana: boolean;           // default false
    mordred: boolean;           // default false (requires >=5 players)
    oberon: boolean;            // default false
  };
  modules: {
    ladyOfTheLake: boolean;     // rounds 3+ only
    excalibur: boolean;         // leader assigns to 1 team member
    sorcerer: boolean;          // adds Sorcerer role + magic token
    lancelot: boolean;          // adds Loyal/Evil Lancelot + swap deck
  };
  narration: {
    tts: boolean;               // use Web Speech API
    language: 'en';             // v1 English only
    beatTimerSeconds: number;   // per-beat default 6s
    revealTimerSeconds: number; // per-reveal default 10s
    hapticsOnly: boolean;       // accessibility override
  };
}
```

### Setup validation (rule-legal combos)

Host setup rejects or warns on:

- Percival enabled without Merlin.
- Mordred enabled below 5 players (no meaningful hiding effect).
- Sum of enabled evil specials exceeding the evil slot count for that player count.
- Lady of the Lake with fewer than 5 players.
- Lancelot module with fewer than 7 players (per canon; otherwise swap deck lacks impact).
- Sorcerer outside supported player counts (6–9).

Player-count → (good, evil) split per canon: 5→(3,2), 6→(4,2), 7→(4,3), 8→(5,3), 9→(6,3), 10→(6,4). Quest team sizes from the canonical by-count table (including the **quest 4 requires 2 fails** rule at 7+ players).

### Phases

1. `ROLE_ASSIGNMENT` — shuffle the configured role deck, deal privately to each seat.
2. `NIGHT_PHASE` — ordered sub-phase sequence (below) synthesised from the active config.
3. `TEAM_PROPOSAL` — current leader picks N players from the quest-size table.
4. `TEAM_VOTE` — all players vote Approve/Reject; votes are locked on tap and revealed simultaneously when the last vote lands.
5. `QUEST` — team members vote Success/Fail privately. Success-only for loyal-aligned roles; evil can vote either. Fail count revealed, identities never.
6. `QUEST_RESOLVED` → optional `LADY_OF_THE_LAKE` beat (rounds 3, 4 only if enabled) → `ROTATE_LEADER` → next round, or → `ASSASSINATION` if good has 3 quests, or → `GAME_OVER` if evil has 3 quests or 5 consecutive rejects.
7. `ASSASSINATION` → Assassin chooses a target → `GAME_OVER`.

### Night-phase sub-phases

Each beat is its own enum variant so the reducer and unit tests can address them directly. The sub-phase list is **generated from the active config at `startGame`** — beats for disabled roles are omitted.

Core beats (always present if any evil roles exist):

1. `NIGHT_ALL_CLOSE` — everyone close eyes, fist forward.
2. `NIGHT_EVIL_WAKE` — Minions of Mordred open eyes; Oberon stays closed.
3. `NIGHT_EVIL_IDENTIFY` — evil see each other; Oberon is invisible to other evil.
4. `NIGHT_EVIL_SLEEP`.

Merlin beats (if Merlin enabled):

5. `NIGHT_THUMBS_UP` — evil except Mordred (and except Oberon) raise thumbs.
6. `NIGHT_MERLIN_WAKE` — Merlin opens, sees raised thumbs. Merlin sees all evil **except Mordred**; Merlin does see Oberon.
7. `NIGHT_THUMBS_DOWN` + `NIGHT_MERLIN_SLEEP`.

Percival beats (if Percival enabled):

8. `NIGHT_PERCIVAL_CANDIDATES` — Merlin and Morgana (if present, else just Merlin) raise thumbs.
9. `NIGHT_PERCIVAL_WAKE` — Percival sees two indistinguishable candidates.
10. `NIGHT_PERCIVAL_SLEEP`.

Sorcerer beats (if Sorcerer enabled):

11. `NIGHT_SORCERER_WAKE` / `SLEEP` — per module rules (reveals magic-token assignment privately).

Lancelot beats (if Lancelot enabled):

12. `NIGHT_LANCELOT_WAKE` / `SLEEP` — evil Lancelot identified to other evil; loyal Lancelot sleeps.

Terminal:

13. `NIGHT_ALL_WAKE`.

Each beat has a per-beat timer (`beatTimerSeconds` or `revealTimerSeconds` by default, overridable per module) and a leader-tap-to-advance fallback for the accessibility mode.

### Actions

Player-level:
- `propose-team(playerIds[])` — leader only, during `TEAM_PROPOSAL`.
- `confirm-team()` — leader only.
- `team-vote(approve | reject)` — all players, during `TEAM_VOTE`.
- `quest-vote(success | fail)` — team members only, during `QUEST`. Fail rejected for loyal-aligned roles.
- `excalibur-flip(playerId)` — Excalibur holder only, post-vote (if module enabled).
- `lady-pick(playerId)` — Lady holder only, during `LADY_OF_THE_LAKE`.
- `assassinate(playerId)` — Assassin only, during `ASSASSINATION`.

Host-only:
- `advance-phase`, `pause`, `resume`, `kick(playerId)`, `skip-beat` (for debug / accessibility).

The host validates every action against the current phase and current player eligibility; invalid actions return a structured rejection that becomes a toast on the client.

### Lancelot swap deck

If Lancelot is enabled, the reducer draws one swap card at the start of quests 2, 3, and 5; when a "swap" card is drawn (canonical 2 of 7), the allegiance of Lancelots flips for the remainder of the game. The deck is shuffled once at `startGame` and consumed deterministically so host and fallback derive the same sequence.

---

## 4. Networking

### Message protocol

All messages typed and validated with `zod` schemas in `src/net/protocol.ts`.

- **Client → Host:** `{ type: 'action', action: PlayerAction }`; `{ type: 'join', player }`; `{ type: 'leave-room' }`. These are the only things a client ever sends.
- **Host → all clients (public delta):** `{ type: 'state', patch }` — quest track, reject track, current leader, current phase/sub-phase, current team proposal, revealed fail counts, Lady token position, game winner.
- **Host → single client (private payload):** `{ type: 'private', payload }` — your role, your night-phase observations (list of `{ playerId, aspect }`), your quest-vote eligibility (success-only vs. both), your Excalibur/Sorcerer/Lady eligibility.
- **Host → fallback (snapshot):** `{ type: 'snapshot', state }` — full `GameState` for host migration.
- **Host → all (welcome):** `{ type: 'welcome', yourPlayerId }`.
- **Host → all (host-migration):** `{ type: 'host-migration', newHostId }`.
- **Rejection:** `{ type: 'reject', reason }` → toast on client.

**Role identity and night-phase observations never cross the wire to anyone but their owner.** This is the Avalon analog of PocketPoker's hole-card privacy model.

### Disconnect handling

When Trystero reports a peer drop:

- **Mid-night-phase:** host pauses, surfaces a banner to all players; the leader decides wait / kick.
- **During team proposal / vote:** leader can wait, auto-reject the absent player's vote, or kick.
- **During a quest:** host pauses; quest is unrecoverable if a team member is permanently gone (documented limitation) — host can kick and restart that quest round.

---

## 5. Screens

Thirteen screens, portrait-only, thumb-zone optimised.

1. **Lobby / first-run** — name + avatar colour (saved to `localStorage`). Host / Join buttons.
2. **Host Setup** — segmented controls for 5–10 players, role toggles with combo validation warnings, module toggles, narration settings, timer lengths. Shows a live "this config is legal / invalid because…" indicator.
3. **Waiting Room** — big room code + QR, joined players appear as tappable cards, Start button (enabled when player count = configured count).
4. **Role Reveal** — full-screen private reveal. Animated role card slides in; below it, a summary of "what you will see tonight" tuned to the role. Confirm-to-continue gesture.
5. **Night Phase** — the highest-craft surface. Vellum-textured background, candle-glow pulse on role icon, large serif headline of the current beat ("Minions of Mordred, open your eyes…"), TTS voice-over, visible countdown. For beats the current player participates in, the screen transitions to their private reveal (e.g. Merlin sees highlighted avatars of evil players).
6. **Quest Track (persistent top band during play)** — 5 quest circles showing pending / success / fail, reject-track dots (0–5), current leader badge, Lady token indicator.
7. **Team Proposal** — leader only: tappable player grid with avatars, N-player counter ("2 of 3 selected"), Confirm button disabled until N matches.
8. **Team Vote** — all players: huge Approve / Reject buttons, locked after tap. Waiting state shows "X of N voted". When last vote lands, results reveal in sync across all phones.
9. **Quest Vote** — team members only: Success / Fail buttons, Fail disabled for loyal-aligned roles (including Lancelot's current allegiance). Reveal shows fail count and (if enabled) Excalibur holder's flip screen.
10. **Lady of the Lake** — rounds 3 and 4 (if enabled): holder picks a target, private good/evil reveal, token passes. Pass-back prevented.
11. **Assassination** — Assassin's phone shows all good players as pick-one targets, Confirm gates the endgame.
12. **Game Summary** — winner banner, full role reveal (all players and allegiances), quest history, option to start a new game with same roster.
13. **LeaderOverlay (slide-up sheet)** — the direct analog of PocketPoker's DealerOverlay. Visible only to the current leader: advance phase, skip current narration beat, pause, kick.

### Visual language — "Candlelit Tavern"

- Base `#0B1A2E` midnight navy, surface `#122640`, high surface `#1A3254`.
- Parchment `#EBE2C8` primary text, muted `#B8B0A0` secondary.
- Aged brass `#B8922E` accents and active-state halo `#E6BE52`.
- Quest markers: gold `#D4AF37` for success, oxblood `#7A1C1E` for fail.
- Subtle vellum-grain texture on role cards and night-phase background.
- Humanist serif display face (Cormorant Garamond or similar) for role names, quest numbers, narration lines; system sans for UI labels.
- Soft haptic per tap; role-reveal card slides in 300 ms with a warm drop-shadow; current-leader avatar pulses with a brass halo; a candle-flicker ambience may be added as a v1.1 asset (not in v1).

---

## 6. Project structure

```
Websites/pocket-avalon/
├── public/
│   ├── icons/            # PWA icons 192/512, Apple touch
│   └── manifest.json     # home-screen install config
├── src/
│   ├── main.tsx          # entry, service-worker registration
│   ├── App.tsx
│   ├── router.tsx        # minimal state-machine router
│   ├── net/              # networking layer
│   │   ├── room.ts       # Trystero wrapper
│   │   ├── host.ts       # authoritative host
│   │   ├── client.ts     # thin client
│   │   └── protocol.ts   # zod-validated message types
│   ├── engine/           # pure game logic
│   │   ├── types.ts      # Role, Allegiance, GameState, GameConfig
│   │   ├── config.ts     # validate/normalize GameConfig, derive (good,evil) split + quest sizes
│   │   ├── roles.ts      # role deck assembly, role-to-allegiance map
│   │   ├── night.ts      # night-phase sub-phase sequence builder (from config)
│   │   ├── phases.ts     # phase transitions
│   │   ├── voting.ts     # team-vote and quest-vote tallying
│   │   ├── modules/      # lady.ts, excalibur.ts, sorcerer.ts, lancelot.ts
│   │   └── actions.ts    # action types + validation
│   ├── session/          # React bridge: GameSessionProvider + SessionShell
│   ├── ui/
│   │   ├── primitives/   # Button, Sheet, Toast, InstallPrompt
│   │   ├── screens/      # Lobby, HostSetup, Waiting, RoleReveal, Night, QuestTrack, TeamProposal, TeamVote, QuestVote, Lady, Assassination, Summary
│   │   ├── leader/       # LeaderOverlay (slide-up controls)
│   │   └── role/         # RoleCard, RoleIcon, NightBeat
│   ├── style/            # CSS custom properties (Candlelit Tavern palette), global.css
│   ├── hooks/            # useHaptic, useToast, useTTS, useBeatTimer
│   └── types/            # ambient declarations
├── tests/
│   ├── engine/           # Vitest: config validation, role deck, night beats, voting, modules
│   └── e2e/              # Playwright: 5+ browser smoke flow to assassination
├── index.html
├── vite.config.ts
├── package.json
└── docs/plans/           # this document + implementation plan
```

**The cardinal rule (mirrored from PocketPoker):** `engine/` has zero UI or network dependencies. It is a pure reducer. This is what makes testing tractable and what keeps host and client state identical.

---

## 7. Error handling

Three categories, three strategies (mirrors PocketPoker):

- **Network errors** — handled entirely inside `src/net/`. Trystero disconnect events trigger the disconnect-handling flow (pause + leader decision). Never thrown up to UI as exceptions.
- **Validation errors** — host returns a structured rejection; UI shows a toast; no state change. Examples: voting out of turn, leader trying to confirm a team of the wrong size, Assassin choosing an evil target.
- **Engine bugs** — engine functions are total; every branch returns. If an unexpected case is hit, throw loudly in dev. In prod, auto-advance the phase with a logged warning. We never silently corrupt state.

---

## 8. Testing

Three layers, weighted heavily toward the engine.

- **Unit tests (Vitest) against `src/engine/`** — target ~60 focused tests (more than Poker because more phases). Must cover:
  - Config validation: every illegal role/module combo is rejected; every legal combo produces a valid sub-phase list.
  - Role deck composition for every player count × enabled roles.
  - Night-phase sub-phase generation for minimal, medium, and maximal configs.
  - Team-size table correctness (including the 7+ players "quest 4 needs 2 fails" rule).
  - Voting: simultaneous reveal, locked tap behaviour, 5-consecutive-reject loss, good-side Success-lock.
  - Leader rotation across reject cycles.
  - Assassination win condition (correct Merlin pick → evil wins; incorrect → good wins).
  - Lady of the Lake: token passes correctly, pass-back forbidden, correct allegiance revealed.
  - Excalibur: flip applied only by the holder, only to team members.
  - Lancelot: swap deck sequence, allegiance flip effects on quest-vote eligibility.
  - Sorcerer module effects.
- **Component tests (Vitest + Testing Library)** for the three highest-risk touch surfaces: Role Reveal, Team Proposal (multi-tap with N-counter), Team Vote (locked-on-tap, simultaneous reveal).
- **One E2E happy-path (Playwright)** — 5 headless browsers joining one room and playing a complete game through to assassination. Catches wiring between engine, network, and the night-phase sub-phase sequencer.

Deliberately **not** tested: every component, every prop permutation, TTS output (cannot reliably assert Web Speech API output in CI).

---

## 9. Out of scope for v1 (YAGNI)

- Accounts or persistent player profiles across sessions.
- Game history / statistics / win-rate by role.
- Spectator mode.
- Sound effects beyond TTS (candle-flicker ambience deferred to v1.1).
- Multi-language (English only; TTS voice chosen by device default).
- Game variants other than Avalon (no *Resistance* original, no *Indines*).
- Tournament mode.
- Real-time chat.
- Custom house-rule cards beyond the documented modules.

---

## 10. Known limitations

- **Host-trust model.** The host's phone locally holds every player's role and every private night observation. A technically sophisticated host could inspect them. Acceptable for a friends-only home game; a future version could close this with cryptographic commitments.
- **Double-death.** If the host phone and the fallback (Leader) phone both die simultaneously, the game is unrecoverable.
- **Public signaling dependency.** Trystero's free trackers are public infrastructure. If they go down, pairing fails. Probability is low.
- **Single-device-per-player.** If a player's phone dies mid-quest with a team-vote pending from them, the quest round must be restarted after kick.
- **English-only v1.** TTS uses the device's default English voice; quality varies by platform.

---

## 11. Confirmed decisions log

| Decision | Choice | Rationale |
|---|---|---|
| Sibling to | PocketPoker | Share architecture, conventions, tooling |
| Stack | React + Vite + TypeScript strict PWA | Same as PocketPoker; mobile-first |
| Networking | Trystero (WebRTC + public tracker signaling) | No server to run |
| Player count | 5–10 | Canonical Avalon range |
| Roles included | Merlin, Percival, Assassin, Morgana, Mordred, Oberon, Loyals, Minions | Full classic set, all toggle-able |
| Modules included | Lady of the Lake, Excalibur, Sorcerer, Lancelot | All toggle-able; host setup validates legality |
| Configurability | First-class design principle — simple to complex games supported | Explicit user requirement |
| Narration | Browser TTS + per-beat timers, scripted sub-phase sequence | Atmospheric without shipping audio assets; accessibility via haptics+text toggle |
| Night-phase beats | Each beat is its own engine sub-phase, generated from active config | Maximises testability, handles modules cleanly |
| Visual style | Candlelit Tavern — midnight navy + parchment + aged brass | Distinct from PocketPoker's charcoal, fits Arthurian theme |
| Host migration | Snapshot to current Leader's phone (fallback) | Mirrors PocketPoker's dealer-snapshot pattern |
| Privacy | Roles and private night observations never leave the owner's device | Same model as PocketPoker hole cards |
| Libraries | Trystero, zod | Proven, focused |
| Orientation | Portrait only | Matches PocketPoker |
| Testing | Engine unit tests + 3 component tests + 1 Playwright E2E (5 browsers) | Same weighting as PocketPoker |
