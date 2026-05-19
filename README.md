<p align="center">
  <h1 align="center">PocketAvalon</h1>
  <p align="center">
    The complete digital companion for <em>The Resistance: Avalon</em>.<br/>
    Replace every physical component with your phone.
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/WebRTC-P2P-333333?logo=webrtc&logoColor=white" alt="WebRTC" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License" />
</p>

<p align="center">
  <a href="https://avalon.k1dev.nl"><strong>Play Now -- avalon.k1dev.nl</strong></a>
</p>

---

## What Is This?

PocketAvalon is a mobile-first Progressive Web App that replaces every physical accessory needed to play *The Resistance: Avalon*: role cards, vote tokens, quest cards, the five-quest score track, the Lady of the Lake token, Excalibur, and more. Everyone opens the app on their phone, joins a room with a six-letter code or a QR tap, and the app runs the entire game.

No accounts. No servers storing your data. No app store download required. Peer-to-peer via WebRTC.

![Home Screen](docs/screenshots/home.png)

## How to Play

1. One player opens [avalon.k1dev.nl](https://avalon.k1dev.nl) and taps **Host Game**.
2. They configure roles, modules, and narration settings, then share the room code or QR.
3. Other players (5--10 total) open the same URL and tap **Join Game**, entering the code.
4. The host starts the game. The app handles the rest:
   - **Night phase** -- narrated via text-to-speech (or haptics-only mode). Players learn their roles and receive secret information based on their character.
   - **Team proposal** -- the leader selects quest members; everyone votes to approve or reject.
   - **Quest** -- selected team members secretly play Success or Fail cards.
   - **Assassination** -- if Good wins three quests, the Assassin gets one shot to identify Merlin.
5. Install on any phone: open the URL in Chrome or Safari, tap "Add to Home Screen."

### Game Flow

```mermaid
stateDiagram-v2
    [*] --> Lobby
    Lobby --> NightPhase: Game starts
    NightPhase --> DayPhase: Roles revealed
    DayPhase --> TeamProposal: Leader picks team
    TeamProposal --> TeamVote: Players vote
    TeamVote --> TeamProposal: Rejected
    TeamVote --> Quest: Approved
    Quest --> DayPhase: Next round
    Quest --> GameOver: 3 quests decided
    GameOver --> [*]
```

## Features

### Core Game
- Full implementation of *The Resistance: Avalon* for 5--10 players
- Configurable role selection: Merlin, Percival, Assassin, Morgana, Mordred, Oberon
- Five-quest score track with reject counter and leader halo
- Team proposal, team voting, and quest voting with animated reveals
- Five consecutive rejections trigger an automatic Evil win
- Two-fail rule on Quest 4 at 7+ players (per official rules)
- Assassination phase with Merlin identification

### Expansion Modules
- **Lady of the Lake** -- loyalty investigation token passed between players
- **Excalibur** -- the quest leader assigns the sword; its holder can reverse one quest card
- **Sorcerer** -- an evil role that sees other evil players; evil does not see the Sorcerer
- **Lancelot** -- a good/evil pair who know each other, with a swap deck that may flip their allegiances at quests 2, 3, and 5
- **Plot Cards** -- additional action cards (Cleric, Lunatic, Brute, Revealer, Trickster, Troublemaker, Untrustworthy Servant)
- **Companion Mode** -- roles and night phase only; use physical cards for the rest

### Narration
- Text-to-speech narration via the Web Speech API with the full canonical Avalon night script
- Configurable per-beat timer and reveal timer
- Haptics-only mode for silent play

### Networking
- Peer-to-peer via WebRTC (Trystero) -- no backend server required
- Join by six-letter room code or QR code scan
- Host migration: the current leader receives a full-state snapshot and can take over if the host disconnects
- Disconnect grace period with reconnection support
- Multi-signal fallback (BitTorrent trackers, MQTT, Nostr) -- use `?signal=nostr` if your network blocks BitTorrent

### Quality
- All wire messages validated with Zod schemas
- Live config validation: the host setup screen enforces all rule constraints before allowing game start
- Sentry error monitoring (optional, via environment variables)
- End-to-end encrypted room state via `@noble/ciphers`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 |
| Language | TypeScript (strict mode) |
| Build Tool | Vite 8 |
| PWA | vite-plugin-pwa (Workbox) |
| Networking | Trystero (WebRTC, BitTorrent/MQTT/Nostr signaling) |
| Validation | Zod 4 |
| Encryption | @noble/ciphers, @noble/hashes |
| QR Codes | qrcode |
| Error Tracking | Sentry (optional) |
| Testing | Vitest + Testing Library + Playwright (E2E) |
| Linting | ESLint 9 + typescript-eslint |

## Architecture

### Pure Engine

The game engine in `src/engine/` is pure TypeScript with zero dependencies on React, the DOM, or the network. Every game rule -- role assignment, visibility, voting, quest resolution, module logic -- is implemented as a pure function operating on a `GameState` object. This separation makes the engine independently testable and ensures host and client state stays identical.

### Host-Authoritative P2P Topology

```
           +-----------------+
           |   Host phone    |  authoritative GameState
           |   (Trystero)    |
           +--+-------+--+---+
              |       |  +---- snapshot ----> leader phone (hot standby)
              |       v
              |   client phones  (redacted public state + private role payload)
              v
    engine/* pure TS functions  (no React, no DOM, no network)
```

- The host holds the canonical `GameState`, validates every action through the engine, and broadcasts redacted state to each peer (other players' roles are stripped).
- The current leader receives a full unredacted snapshot after every action, enabling host migration if the original host disconnects.
- All messages are validated with Zod on both sender and receiver.
- Room state is encrypted end-to-end using `@noble/ciphers`.

### Night-Phase Visibility (Enforced by the Engine)

| Role | Sees |
|------|------|
| Merlin | All evil players **except** Mordred (Oberon remains visible) |
| Minions of Mordred | Each other, **except** Oberon |
| Percival | Merlin and Morgana (indistinguishable) |
| Sorcerer | Other evil players except Oberon; evil does not see the Sorcerer |
| Lancelot pair | Each other; a 7-card swap deck draws at quests 2/3/5, potentially flipping allegiances |

## Project Layout

```
src/
+-- engine/            Pure TS game engine
|   +-- types.ts            Role, Allegiance, GameConfig, GameState, Phase, NightBeat
|   +-- config.ts           validateConfig, goodEvilSplit, teamSizeTable, requiresTwoFails
|   +-- roles.ts            buildRoleDeck, allegianceOf (Lancelot-swap-aware)
|   +-- rng.ts              Seeded LCG + Fisher-Yates shuffle
|   +-- night.ts            Per-config night-beat sequence
|   +-- visibility.ts       Who sees whom on each beat
|   +-- startGame.ts        Deal roles, seed initial state
|   +-- phases.ts           Beat advancement + phase transitions
|   +-- voting.ts           Team proposal, confirmation, voting, tally (5-reject rule)
|   +-- quest.ts            Quest voting, tally (2-fail rule), advancement
|   +-- assassination.ts    Final Merlin identification shot
|   +-- modules/            Lady of the Lake, Excalibur, Lancelot, Sorcerer
+-- net/               Trystero wrapper, Host, Client, Zod protocol, host migration
+-- session/           GameSessionProvider bridging engine + net with React UI
+-- ui/
|   +-- primitives/    Button, Sheet, Toast, DisconnectBanner, InstallPrompt
|   +-- role/          RoleCard component
|   +-- screens/       Landing, Lobby, HostSetup, Waiting, RoleReveal, Night,
|   |                  TeamProposal, TeamVote, QuestVote, Lady, Assassination, Summary
|   +-- quest-track/   QuestTrack top band (5 circles, reject dots, leader halo)
|   +-- leader/        LeaderOverlay slide-up sheet (leader-only controls)
+-- hooks/             useHaptic, useToast, useTTS, useBeatTimer
+-- style/             CSS custom properties (Candlelit Tavern palette), global.css

tests/
+-- engine/            Vitest unit tests for every engine module
+-- net/               Protocol, room wrapper, host, client, migration
+-- ui/                Component tests (Lobby, HostSetup, RoleReveal, Night, etc.)
+-- e2e/               Playwright happy-path (scaffolded)
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm 9+

### Development

```bash
git clone <repo-url>
cd pocket-avalon
npm install
npm run dev          # Dev server on http://localhost:8084
```

The dev server binds to all network interfaces, so other devices on the same Wi-Fi can connect at `http://<your-ip>:8084` for local multiplayer testing.

### Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (port 8084) |
| `npm run build` | Production build with PWA manifest and service worker |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run Vitest test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:ui` | Run tests with Vitest UI |
| `npm run typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm run e2e` | Playwright end-to-end tests |
| `npm run deploy` | Full pipeline: typecheck + test + e2e + build + deploy |

### Environment Variables (Optional)

| Variable | Purpose |
|----------|---------|
| `SENTRY_AUTH_TOKEN` | Sentry source map upload authentication |
| `SENTRY_ORG` | Sentry organization slug |
| `SENTRY_PROJECT` | Sentry project slug |

All three must be set for Sentry source map uploads to activate during build. The app functions fully without them.

## Known Limitations

- **Trust model** -- the host phone holds every player's role locally. A technically sophisticated host could inspect them. Acceptable for friends-only in-person play.
- **Double-death** -- if the host and current leader phones both die simultaneously, the game is unrecoverable.
- **Public signaling dependency** -- Trystero uses public BitTorrent trackers for peer discovery. If unreachable, use the `?signal=nostr` or `?signal=mqtt` URL parameter as a fallback.
- **Disconnect handling** -- if a client drops mid-vote, the game waits. No auto-kick or timeout yet.

## Documents

- [Design Document](docs/plans/2026-04-18-pocketavalon-design.md) -- architecture and rationale
- [Implementation Plan](docs/plans/2026-04-18-pocketavalon-implementation.md) -- TDD task breakdown

## License

MIT

## Author

Built by [k1bot2026](https://github.com/k1bot2026).
