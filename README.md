# PocketAvalon

A mobile web app that replaces every physical accessory needed to play *The Resistance: Avalon*: role cards, vote tokens, quest cards, the 5-quest score track, and the Lady of the Lake token. Everyone opens the app in their phone browser, joins a room with a 6-letter code (or a QR tap), and the app runs the table.

Arthurian hidden-role deduction · 5–10 players · configurable from a minimal Merlin+Assassin setup to the full ten-player maximum with every expansion module · WebRTC peer-to-peer · no backend.

## Live

Play it at **https://avalon.k1dev.nl**. Mobile-first PWA — install by opening the URL in Chrome or Safari on your phone and tapping "Add to home screen".

The app is stateless — no accounts, no stats, no servers holding your data. See the FAQ on the landing page for details on trust model, known limitations, and troubleshooting (including the `?signal=nostr` fallback if BitTorrent trackers are blocked on your network).

## Configuration

Every game is fully configurable, constrained by the canonical rules:

- **Role toggles.** Merlin, Percival, Assassin, Morgana, Mordred, Oberon.
- **Modules.** Lady of the Lake (5+), Excalibur (5+), Sorcerer expansion (6–9), Lancelot swap deck (7+).
- **Narration.** TTS on/off, per-beat timer, reveal timer, haptics-only mode.
- **Live validation.** The host-setup screen evaluates every combination against the rules (Percival requires Merlin; evil specials must not exceed evil slots; module player-count minimums) and disables Start until the config is legal.

## How to run locally

```bash
npm install
npm run dev       # starts the dev server on :8084
npm test          # runs the Vitest suite
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run build     # production build with PWA manifest + service worker
```

The dev server binds to all interfaces so other devices on the same Wi-Fi can point their browsers at `http://<your-mac-ip>:8084` to test multi-player locally.

## Architecture

- **Frontend:** React 19 + Vite + TypeScript (strict) as an installable PWA.
- **State:** pure-TypeScript engine in `src/engine/` — no React, no DOM, no network dependencies. This is what makes correctness testable and what keeps host and client state identical.
- **Networking:** [Trystero](https://github.com/dmotz/trystero) for WebRTC with free public BitTorrent-tracker signaling. Zero infrastructure to run.
- **Message validation:** [zod](https://zod.dev/) on both sides of the wire.
- **Narration:** Web Speech API (`SpeechSynthesisUtterance`) with a per-beat timer. The full canonical Avalon night script is embedded in `src/ui/screens/night-script.ts`.

### Topology

One phone hosts the game authoritatively — it holds the full `GameState`, validates actions via the pure engine, and broadcasts the resulting state (with other players' roles redacted) to every peer. The current leader's phone gets a full-state snapshot after every action so it can take over if the host disconnects (host migration).

```
           ┌────────────────┐
           │   Host phone   │  authoritative GameState
           │   (Trystero)   │
           └──┬──────┬──┬───┘
              │      │  └─── snapshot ──▶ leader phone
              │      ▼
              │   client phones  (redacted public state + private role payload)
              ▼
    engine/* pure TS functions  (no React, no DOM, no network)
```

### Night-phase visibility (enforced by the engine)

- **Merlin** sees every evil player **except Mordred** (Oberon remains visible).
- **Minions of Mordred** see each other **except Oberon**.
- **Percival** sees Merlin and Morgana indistinguishably.
- **Sorcerer** sees the other evil players except Oberon; evil does not see the Sorcerer.
- **Lancelot** pair (good + evil) know of each other; a 7-card swap deck draws at quests 2/3/5 and may swap their allegiances mid-game.

## Project layout

```
src/
├── engine/          # pure TS game engine
│   ├── types.ts          # Role, Allegiance, GameConfig, GameState, Phase, NightBeat, QuestRecord
│   ├── config.ts         # validateConfig, goodEvilSplit, teamSizeTable, requiresTwoFails
│   ├── roles.ts          # buildRoleDeck, allegianceOf (Lancelot-swap-aware)
│   ├── rng.ts            # seeded LCG + Fisher–Yates shuffle
│   ├── night.ts          # per-config night-beat sequence
│   ├── visibility.ts     # who sees whom on each beat
│   ├── startGame.ts      # deal roles, seed state
│   ├── phases.ts         # beat advancement + phase transitions
│   ├── voting.ts         # proposeTeam, confirmTeam, castTeamVote, tallyTeamVote (5-reject evil-win)
│   ├── quest.ts          # castQuestVote, tallyQuest (2-fail rule on Q4 at 7+), advanceAfterQuest
│   ├── assassination.ts  # final Merlin shot
│   └── modules/          # Lady of the Lake, Excalibur, Lancelot swap deck, Sorcerer magic token
├── net/             # Trystero wrapper, authoritative Host, thin Client, zod protocol, host migration
├── session/         # GameSessionProvider + SessionShell bridging engine+net with UI
├── ui/
│   ├── primitives/     # Button, Sheet, Toast, DisconnectBanner, InstallPrompt
│   ├── role/           # RoleCard
│   ├── screens/        # Lobby, HostSetup, Waiting, RoleReveal, Night, TeamProposal, TeamVote,
│   │                   # QuestVote, Lady, Assassination, Summary
│   ├── quest-track/    # QuestTrack top band (5 circles + reject dots + leader halo + Lady marker)
│   └── leader/         # LeaderOverlay slide-up sheet (leader-only controls)
├── hooks/           # useHaptic, useToast, useTTS, useBeatTimer
├── style/           # CSS custom properties (Candlelit Tavern palette), global.css
└── types/           # small ambient declarations (*.css)

tests/
├── engine/          # Vitest unit tests for every engine module + a full 5-player smoke
├── net/             # protocol, room wrapper, host, client, migration
├── ui/              # Button, Lobby, HostSetup, RoleReveal, Night, TeamProposal, TeamVote,
│                    # QuestVote, Assassination
└── e2e/             # Playwright happy-path (scaffold; skipped pending pre-game UI wiring)

docs/plans/          # design doc + implementation plan
```

## Known limitations

- **Trust model.** The host's phone holds every player's role locally. A technically-sophisticated host could inspect them. This is acceptable for a friends-only in-person game; a future version could close this with a cryptographic shuffle.
- **Double-death.** If the host phone and the current leader's phone both die simultaneously, the game is unrecoverable.
- **Public signaling dependency.** Trystero uses public BitTorrent trackers for peer discovery. If those trackers are unreachable, pairing fails. Probability is low in practice; self-hosted signaling would be a follow-up.
- **Disconnect + host migration.** If a client drops mid-vote the game waits on them — no auto-vote or kick-and-continue yet. If the host drops, clients are stranded; the migration primitives (`pickNewHost`, snapshot broadcast) exist but the session layer doesn't promote yet.
- **Multi-peer end-to-end testing requires real devices.** Unit tests cover the engine, protocol, and UI components; the integration surface (real WebRTC, host migration, disconnect handling) needs devices on a real network. The Playwright happy-path spec is scaffolded but `.skip`-ed.
- **Solo test mode.** The Waiting room shows "+ Add bot" / "Fill seats" controls that synthesize Arthurian-named bot players with deterministic strategies — good enough to walk through a full game alone, not meant for competitive play.

## Out of scope for v1

Persistent accounts · stats/history · spectator mode · sound effects (TTS only) · multi-language · visual role-art illustrations · real-time chat · private messaging.

## Documents

- [Design doc](docs/plans/2026-04-18-pocketavalon-design.md) — architecture and rationale.
- [Implementation plan](docs/plans/2026-04-18-pocketavalon-implementation.md) — the TDD task breakdown this codebase was built from.
