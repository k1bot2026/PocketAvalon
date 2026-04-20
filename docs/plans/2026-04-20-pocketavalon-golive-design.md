# PocketAvalon — Go-Live Design

**Date:** 2026-04-20
**Goal:** Publicly launch PocketAvalon at `https://avalon.k1dev.nl` as a robust, self-contained PWA.

---

## 1. Scope

### In scope (v1 launch)

1. **Session resilience** — working host-migration and disconnect-handling (auto-vote, kick-and-continue, reconnect).
2. **Signaling robustness** — multi-strategy Trystero wrapper (torrent → nostr → mqtt fallback) so a single tracker outage does not kill the app.
3. **E2E testing** — unskip the Playwright happy-path spec and extend it with host-migration, disconnect, and landing deep-link scenarios.
4. **Mini landing page** at `/` — hero, "Start playing" CTA, short FAQ documenting trust model and known limitations.
5. **Deploy pipeline** — local `npm run deploy` script that builds and uploads `dist/` to Strato webspace over SFTP.
6. **Observability** — Sentry (free tier) for uncaught errors and stack traces; no session replay, no analytics.

### Out of scope (document as v2)

- Cryptographic role-shuffle (trust model stays "host can inspect roles").
- Accounts, statistics, match history.
- Double-death recovery.
- Self-hosted signaling relay.
- Pageview analytics / user tracking.
- Internationalisation.
- In-game chat.

### Success criteria

- A first-time visitor can start, play, and finish a game without personal help.
- If the host drops mid-game, the current leader promotes to host within a few seconds and the game continues.
- If a client drops mid-vote, the game does not block — auto-vote registers and the flow proceeds.
- All tests green (unit + E2E) as a pre-deploy gate.
- Production errors land in Sentry with readable stack traces.

### Target audience

Publicly discoverable but not actively marketed. Strangers who find the URL can use it. No accounts, no stats, no growth loops — "open door, no strings".

---

## 2. Architecture changes

### 2.1 Host migration

**What exists already:**

- `pickNewHost(state, deadHostId)` in `src/net/migration.ts` — deterministic next-host selection based on `leaderIndex`.
- Every host broadcast calls `sendSnapshot(leader, state)`, so the current leader always holds an authoritative full-state copy.
- `protocol.ts` defines `snapshot` and `host-migration` message types.

**What's missing:**

1. Clients ignore incoming snapshots (`useClientRoom.ts` `onSnapshot: () => { /* clients ignore */ }`).
2. No client-side detection of host disconnect.
3. No promotion logic when a client discovers it should become the new host.
4. Nothing ever sends the `host-migration` message.

**Approach: deterministic promotion on last-known snapshot**

- Every client caches the most recent `snapshot` it receives (only the leader gets one, but after a migration the new leader will start getting them). Clients that are not the current leader cache the redacted `state` messages instead — enough to detect consensus on who the dead host was.
- On Trystero `onPeerLeave(hostPeerId)`, every client runs `pickNewHost(cachedState, deadHostId)` on the same input. The result is deterministic, so exactly one client sees `result === self.playerId` and promotes. No election protocol, no race.
- The promoting client spawns a local `createHost()` seeded with its cached snapshot, broadcasts `host-migration { newHostId }`, and every other client rebinds its `hostPeerRef` to the new host's peerId.
- **Edge case — no eligible new host** (e.g. only the original host was connected): `pickNewHost` returns `null`. Clients show a "host connection lost, game unrecoverable" toast. This is the documented `double-death` limitation.

### 2.2 Disconnect handling

**What's missing:**

- `GameState.players[].disconnected` flag exists (used by `pickNewHost`) but is never set.
- Host `onPeerLeave` drops the peerId↔playerId mapping but does nothing to the game state mid-game.
- `kick` action exists in the protocol but `host.ts:147` returns "not yet implemented".

**Approach:**

1. **Engine: `setDisconnected(state, playerId)`** — pure function, marks player, queues any auto-vote required by the current phase.
2. **Engine: `autoVoteForDisconnected(state)`** — deterministic phase-aware rules:
   - `TEAM_VOTE`: disconnected players auto-vote `reject` (preserves the 5-reject evil-win rule naturally).
   - `QUEST_VOTE` with disconnected player on the team: good players auto-vote `success`, evil players auto-vote per their allegiance default (fail if `canFail`, else success).
   - `LADY`/`ASSASSINATION` with disconnected holder: 30s timer then pick a random legal target. Engine exposes the timer as a pending-deadline field; UI drives the clock.
3. **`kick` action implementation** in `host.ts` — leader or host may kick any player. Implementation: `setDisconnected` + resolve any in-flight auto-vote. Available on the leader overlay during active play.
4. **Reconnect path** — if a peer with an already-known `playerId` rejoins the same room, the host clears `disconnected` and sends a fresh state. Previously queued auto-votes are kept (best-effort, documented).

### 2.3 Signaling fallback

**Current:** `joinRoom({ appId }, roomCode)` uses Trystero's default BitTorrent-tracker strategy. One strategy = single point of failure.

**Approach:** multi-signal wrapper around `joinAvalonRoom`:

```
joinAvalonRoom(roomCode)
  ├─ try torrent (existing default) — 5s peer-discovery timeout
  ├─ if no peers, race nostr and mqtt in parallel
  └─ use whichever strategy first sees a peer
```

- Keep the single-room abstraction — consumers (`useHostRoom`, `useClientRoom`) don't change.
- The wrapper is the only file that imports Trystero strategy modules.
- Fallback is progressive, not parallel — we don't want peers on different strategies for the same room, that splits the game.

### 2.4 Landing as a new route

- Current: `App.tsx` renders the game flow directly at `/`.
- New: a minimal client-side router (`useState<'landing' | 'play'>` + `history.pushState`) — no router library. Rules:
  - `/` → Landing screen.
  - `/play` → existing game flow (Lobby → HostSetup → Waiting → in-game → Summary).
  - `/play?room=ABC123` → skip landing, jump into join-flow with roomcode prefilled.
- Back/forward buttons work via a `popstate` listener.
- Browser-refresh during a game keeps the URL in `/play` so you stay in-flow.

---

## 3. Deploy pipeline

### Deploy command

`npm run deploy` runs sequentially:

1. `npm run typecheck` — no broken types ship.
2. `npm test` — all unit tests green.
3. `npm run e2e` — E2E tests green (Playwright against `npm run preview` production build).
4. `npm run build` — Vite builds to `dist/`.
5. `node scripts/deploy.mjs` — SFTP uploads `dist/` to Strato webspace at `/avalon/`, removes files present on remote but absent from `dist/`.

A `deploy:fast` variant skips step 3 for quick iteration.

### Credentials

- **`.env.deploy`** (git-ignored): `STRATO_HOST`, `STRATO_USER`, `STRATO_PASSWORD` or `STRATO_PRIVATE_KEY_PATH`, `STRATO_REMOTE_PATH=/avalon/`.
- **`.env.deploy.example`** (committed): template with empty values.
- **`.env.production`** (committed, non-secret): `VITE_SENTRY_DSN` — acceptable since a public DSN is rate-limit gated, not a secret.
- **Sentry auth token** for source-map upload: `.env.deploy` only (never committed).

### SFTP library

`ssh2-sftp-client` — actively maintained, correct error handling, supports key + password auth.

### Strato-specific files

Generated into `dist/` during build:

- **`.htaccess`** — SPA rewrite so `/play` doesn't 404, service-worker no-cache headers, HTTPS redirect fallback.

```apache
RewriteEngine On

# HTTPS redirect (if Strato isn't handling it)
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# SPA fallback
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]

# Service worker must not be cached
<FilesMatch "sw\.js$">
  Header set Cache-Control "no-cache, no-store, must-revalidate"
</FilesMatch>
```

### DNS + SSL

- `k1dev.nl` nameservers are on Cloudflare.
- `avalon.k1dev.nl` as **CNAME or A record pointing to Strato webspace**, with **Cloudflare proxy disabled (DNS-only, grey cloud)**.
- SSL issued by Strato control panel (Let's Encrypt). Proxy disabled because service workers + PWA install behave unpredictably behind Cloudflare edge caching.

### First-time deploy checklist

1. Create DNS record in Cloudflare (DNS-only).
2. Add subdomain `avalon.k1dev.nl` in Strato webspace → root `/avalon/`.
3. Activate Let's Encrypt for the subdomain via Strato panel.
4. Create Sentry project, copy DSN.
5. Populate local `.env.deploy` and `.env.production`.
6. Run `npm run deploy`.
7. Open `https://avalon.k1dev.nl` on a real mobile device — verify PWA install prompt appears.

### Rollback

No blue/green. If a deploy breaks: `git revert`, `npm run deploy` again. Strato overwrites files; service worker `autoUpdate` pulls the new (previous) version on next pageload. Recovery under two minutes.

---

## 4. Landing page & observability

### 4.1 Landing page (`/`)

**Intent:** first-visitor filter. Five seconds to understand what this is and click Start. FAQ below absorbs the known-limitations questions so nobody is surprised mid-game.

**Structure (single-column scroll):**

```
HERO
  PocketAvalon
  The Resistance: Avalon in je zak.
  5–10 spelers · WebRTC · geen account
  [Start spelen]   (primary CTA → /play as host)
  [Meedoen met code]   (secondary CTA → /play join flow)

HOW IT WORKS (3 tiles)
  1. Host opens the app
  2. Friends scan the QR or type the code
  3. The app runs the table

FAQ (accordion, closed by default)
  — Is dit officieel?
  — Wie hosted mijn data?
  — Waarom ziet de host alle rollen?         (trust-model disclaimer)
  — Wat als mijn host wegvalt?               (migration behaviour)
  — Werkt het offline?                       (PWA install + cached play)
  — Op welke devices werkt het?

FOOTER
  v{packageVersion} · {shortCommit} · built by k1dev
```

**Design:** reuses the existing Candlelit Tavern CSS variables (`src/style/`) and typography. No separate landing-page styling. Feels like the same world as the game.

**Implementation:** one new component `src/ui/screens/Landing.tsx`, a mini-router (`useState + history.pushState`) in `App.tsx`. Deep links `/play?room=XYZ` skip the landing entirely.

**Copy:** clear, practical Dutch (matches the rest of the app's copy). No marketing voice. FAQ answers are honest about limitations — the trust-model answer literally says "a host who wants to can inspect your role through their browser tools; this game is for friends, not adversaries."

### 4.2 Observability — Sentry

**Setup:**

- `@sentry/react` package.
- `Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, environment: import.meta.env.MODE })`, only called when DSN is present (so dev mode stays silent).
- Integrations: default `BrowserTracingIntegration`. **No** session replay.
- `tracesSampleRate: 0.1` — 10% performance sampling.
- React error boundary around `<App />` shows a friendly "oeps"-screen with a refresh button when a render tree crashes.

**What is captured:**

- Uncaught exceptions, unhandled promise rejections, React render errors.
- Console warnings/errors as breadcrumbs.

**What is not captured:**

- No user identifiers, no player names (those stay local), no role information.
- No network request bodies.
- No session replay.

**Source maps:** `@sentry/vite-plugin` uploads source maps to Sentry during `npm run build`, then the `.map` files are excluded from the SFTP upload so they never ship to Strato. Sentry stack traces stay readable without leaking maps publicly.

---

## 5. Testing

### New unit tests (engine, TDD)

- `setDisconnected` — flag set, phase-appropriate auto-vote queued.
- `autoVoteForDisconnected` — rules per phase (TEAM_VOTE → reject; QUEST_VOTE good → success, evil → allegiance default; timer-driven fallback for Lady/Assassination).
- `kickPlayer` — authorisation (leader or host), disconnect + auto-vote side-effects.
- Reconnect — flag clears, previously queued auto-votes preserved.

### New unit tests (net)

- Migration flow — mock room, host leaves, `pickNewHost` → exactly one client promotes, `host-migration` broadcast delivered, rebinding works.
- Multi-signal wrapper — torrent times out, nostr succeeds; torrent succeeds, nostr never tried; all three fail → exposed error.

### New unit tests (UI)

- Disconnect banner shows names of disconnected players.
- Kick button only visible to leader, only in kickable phases.
- Landing CTA → `/play`. Deep link `/play?room=ABC` skips landing.

### E2E tests (Playwright, against `npm run preview`)

- **Happy path (5 players)** — unskip existing spec. Host creates room, four bots fill in, full game plays through to Summary. Catches most regressions.
- **Host migration** — two browser contexts (host + client). Host closes its tab mid-quest. Assert client promotes and game progresses within 3s.
- **Disconnect mid-vote** — two contexts. Client closes during TEAM_VOTE. Assert auto-reject registers and phase advances.
- **Landing deep link** — open `/play?room=X`, assert landing is skipped.

### Test gate

`npm run deploy` runs typecheck + unit + E2E before building. Red E2E = deploy aborts.
`npm run deploy:fast` skips E2E for quick iteration during development.

---

## 6. Rollout plan

### Phases

**Phase 0 — Deploy pipeline & infrastructure** *(≈1 day)*
`scripts/deploy.mjs`, `.env.deploy.example`, `.htaccess` template, Sentry account + DSN, DNS record, Strato subdomain, Let's Encrypt activation.
**Exit:** placeholder build live at `https://avalon.k1dev.nl`, SSL works, service worker works.

**Phase 1 — Disconnect engine** *(≈1–2 days)*
Engine functions, host peer-leave wiring, reconnect path.
**Exit:** unit tests green; one client dropping during a game doesn't block play (validated with bots + real tab-close).

**Phase 2 — Host migration** *(≈2 days)*
Client snapshot caching, host-drop detection, deterministic promotion, `host-migration` broadcast, rebinding.
**Exit:** closing the host's tab mid-quest results in the leader taking over within 3 seconds; game completes.

**Phase 3 — Signaling fallback** *(≈0.5 day)*
Multi-signal wrapper around `joinAvalonRoom`.
**Exit:** unit test simulates torrent outage, nostr/mqtt fallback kicks in; validated manually by blocking tracker URLs.

**Phase 4 — E2E tests** *(≈1 day)*
Unskip happy path, add migration + disconnect + deep-link specs, Playwright config for `preview` build.
**Exit:** `npm run e2e` fully green.

**Phase 5 — Landing page** *(≈1 day)*
`Landing.tsx`, mini-router, FAQ copy, visual polish consistent with Candlelit Tavern palette.
**Exit:** `/` shows landing, `/play` the app, deep links work, back-button behaves.

**Phase 6 — Production launch** *(≈0.5 day)*
Full `npm run deploy` with all gates green, manual multi-device validation (at minimum two phones on the same network, ideally two on different networks), README update, announce URL.
**Exit:** live, multi-device tested, documented.

### Estimated total effort

6–8 working days of active implementation, spread over calendar time to accommodate real-device testing and feedback between phases.

### Feedback checkpoints

After every phase: short review in chat. User validates on staging, approves or requests scope adjustments before moving to the next phase.

---

## 7. Decisions log

| Decision | Choice | Reason |
|---|---|---|
| Audience | Publicly discoverable, no accounts | Matches "open door, no strings" intent |
| Scope of fixes | All known limitations except crypto shuffle | Public audience is less forgiving than friends around a table |
| Trust model | Leave as-is, document in FAQ | Crypto shuffle is weeks of work for a host who could already just watch shoulders in person |
| Hosting | Strato webspace, SFTP upload | User has existing hosting, no CI/CD dependency |
| DNS | Cloudflare DNS-only (grey cloud) | Service worker + PWA install misbehave behind Cloudflare proxy caching |
| SSL | Strato Let's Encrypt | Issued in the Strato panel, paired with DNS-only Cloudflare |
| Deploy automation | Local `npm run deploy` script | User prefers manual, no GitHub Actions |
| Host migration | Deterministic promotion via `pickNewHost` on cached snapshot | Primitive already exists, no election protocol needed |
| Disconnect handling | Auto-vote + kick, not pause-on-drop | Pause blocks the whole table; auto-vote keeps flow |
| Signaling | Multi-strategy Trystero wrapper (torrent → nostr → mqtt) | No backend, progressive fallback, no split-brain rooms |
| Observability | Sentry errors only, no replay | Privacy-respecting, catches silent crashes |
| Analytics | None | User declined accounts/stats |
| Landing | Mini landing + FAQ on `/` | Needed for public discoverability and trust-model disclaimer |

---

## 8. Links

- Original design doc: [`2026-04-18-pocketavalon-design.md`](2026-04-18-pocketavalon-design.md)
- Original implementation plan: [`2026-04-18-pocketavalon-implementation.md`](2026-04-18-pocketavalon-implementation.md)
- Go-live implementation plan (to be written next): `2026-04-20-pocketavalon-golive-implementation.md`
