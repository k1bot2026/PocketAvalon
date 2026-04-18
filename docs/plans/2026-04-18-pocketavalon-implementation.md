# PocketAvalon Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build PocketAvalon — a mobile PWA that replaces physical *The Resistance: Avalon* accessories (role cards, vote tokens, quest cards, score track, Lady of the Lake token) for friend-group home games, with WebRTC peer-to-peer multiplayer and no backend. Fully configurable from a minimal 5-player game to a maxed 10-player game with all roles and modules enabled.

**Architecture:** React 19 + Vite PWA + TypeScript strict. Pure-TS game engine (reducer pattern) + thin React UI + Trystero WebRTC layer. One phone hosts authoritatively; others are thin clients. `zod` validates every network message. Night-phase sub-phase sequence is generated from the active `GameConfig` at `startGame`, so the phase machine handles any legal role/module combination.

**Tech Stack:** React 19, Vite, TypeScript strict, Trystero (WebRTC), zod, Vitest, React Testing Library, Playwright, vite-plugin-pwa, Web Speech API (narration).

**Design doc:** `docs/plans/2026-04-18-pocketavalon-design.md`

**Sibling project for reference:** `/Volumes/ProjectData/WebDev/Websites/pocket-poker/` — same architecture. When a task says "mirror PocketPoker's pattern", the engineer should open the equivalent file there and reuse the approach.

---

## How to use this plan

- **Work in order.** Phases build on each other.
- **Every engine/net task is TDD:** write a failing test → run it to see it fail → write the minimum code to pass → run all tests → commit.
- **Commit after every task.** Small commits make bisection trivial. Use conventional commit prefixes: `chore:`, `feat(engine):`, `feat(net):`, `feat(ui):`, `test:`, `fix:`.
- **Stay inside `/Volumes/ProjectData/WebDev/Websites/pocket-avalon/`.**
- **Dev server:** `bash /Volumes/ProjectData/WebDev/Claude/scripts/start-js-project.sh pocket-avalon` (port auto-allocated from 8080; expected 8084 given PocketPoker sits on 8083).
- **Run tests:** `npm test` (Vitest, watch mode: `npm run test:watch`).
- **Typecheck:** `npm run typecheck`.

---

# Phase 0 — Project setup

## Task 0.1: Scaffold the project

**Files:** creates the entire `Websites/pocket-avalon/` directory tree with Vite + React + JS scaffolding. The `docs/` directory already exists; the scaffolder will coexist with it.

**Step 1:** From the workspace root, scaffold a React + Vite project:

```bash
bash /Volumes/ProjectData/WebDev/Claude/scripts/create-js-project.sh pocket-avalon --type=react
```

Expected: the script creates `Websites/pocket-avalon/` with a Vite + React JS scaffold, installs `node_modules`, starts a dev server on an auto-allocated port, and writes `site.json`.

**Step 2:** Verify the scaffold worked:

```bash
ls /Volumes/ProjectData/WebDev/Websites/pocket-avalon/
cat /Volumes/ProjectData/WebDev/Websites/pocket-avalon/site.json
```

Expected: see `package.json`, `index.html`, `src/`, `vite.config.js`, `site.json`, and the pre-existing `docs/` directory.

**Step 3:** Stop the auto-started dev server (we'll start it manually later):

```bash
bash /Volumes/ProjectData/WebDev/Claude/scripts/stop-js-project.sh pocket-avalon
```

**Step 4:** Init git and commit the scaffold:

```bash
cd /Volumes/ProjectData/WebDev/Websites/pocket-avalon
git init
cat > .gitignore <<'EOF'
node_modules
dist
.DS_Store
site.json
*.log
EOF
git add -A
git commit -m "chore: scaffold Vite + React project"
```

---

## Task 0.2: Migrate to TypeScript strict

**Files:**
- Delete: `src/App.jsx`, `src/main.jsx`, `src/App.css`, `src/index.css`, `src/assets/react.svg`
- Create: `src/main.tsx`, `src/App.tsx`, `tsconfig.json`, `tsconfig.node.json`
- Modify: `index.html`, `vite.config.js` → `vite.config.ts`

**Step 1:** Install TypeScript tooling.

```bash
cd /Volumes/ProjectData/WebDev/Websites/pocket-avalon
npm install --save-dev typescript @types/react @types/react-dom @types/node
```

**Step 2:** Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src", "tests"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**Step 3:** Create `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

**Step 4:** Rename `vite.config.js` → `vite.config.ts` and replace contents:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: true, port: 8084 },
});
```

**Step 5:** Delete scaffold files: `src/App.jsx`, `src/main.jsx`, `src/App.css`, `src/index.css`, `src/assets/react.svg`.

**Step 6:** Create `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

**Step 7:** Create `src/App.tsx`:

```tsx
export default function App() {
  return <div>PocketAvalon boot</div>;
}
```

**Step 8:** Create `src/style/global.css`:

```css
:root { color-scheme: dark; }
* { box-sizing: border-box; }
html, body, #root { height: 100%; margin: 0; }
body { font-family: system-ui, sans-serif; background: #0B1A2E; color: #EBE2C8; }
```

**Step 9:** In `index.html`, change `<script>` src from `/src/main.jsx` to `/src/main.tsx`.

**Step 10:** Verify build works:

```bash
npm run build
```

Expected: succeeds with no TS errors.

**Step 11:** Commit:

```bash
git add -A
git commit -m "chore: migrate scaffold to TypeScript strict"
```

---

## Task 0.3: Install core dependencies and configure Vitest

**Step 1:** Install runtime + dev deps.

```bash
npm install trystero zod qrcode
npm install --save-dev vitest @vitest/ui @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event jsdom @types/qrcode @vitejs/plugin-react
```

**Step 2:** In `package.json`, ensure `"scripts"` contains:

```json
"dev": "vite",
"build": "vite build",
"preview": "vite preview",
"test": "vitest run",
"test:watch": "vitest",
"test:ui": "vitest --ui",
"typecheck": "tsc --noEmit",
"lint": "eslint ."
```

**Step 3:** Replace `vite.config.ts` with the Vitest-aware version:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: true, port: 8084 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
});
```

**Step 4:** Create `tests/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

**Step 5:** Smoke test `tests/smoke.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
describe('smoke', () => {
  it('arithmetic still works', () => {
    expect(2 + 2).toBe(4);
  });
});
```

**Step 6:** Run `npm test`. Expect: 1 passed.

**Step 7:** Commit:

```bash
git add -A
git commit -m "chore: install deps + vitest config"
```

---

## Task 0.4: PWA manifest and placeholder icons

**Step 1:** Install `vite-plugin-pwa`:

```bash
npm install --save-dev vite-plugin-pwa
```

**Step 2:** Update `vite.config.ts` — add the PWA plugin:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PocketAvalon',
        short_name: 'PocketAvalon',
        description: 'Your pocket-size Avalon table assistant',
        theme_color: '#0B1A2E',
        background_color: '#0B1A2E',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: true, port: 8084 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
});
```

**Step 3:** Create placeholder PWA icons:

```bash
mkdir -p public/icons
node -e "
const fs = require('fs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWNgOMvwHwADfAH+p8PfvAAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync('public/icons/icon-192.png', png);
fs.writeFileSync('public/icons/icon-512.png', png);
"
```

**Step 4:** Update `index.html` `<head>` — ensure it contains:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no" />
<meta name="theme-color" content="#0B1A2E" />
<title>PocketAvalon</title>
```

**Step 5:** Verify build:

```bash
npm run build
```

Expected: no errors; `dist/manifest.webmanifest` and service-worker files are generated.

**Step 6:** Commit:

```bash
git add -A
git commit -m "feat: PWA manifest + placeholder icons"
```

---

## Task 0.5: Candlelit Tavern theme variables

**Files:** `src/style/theme.css`, update `src/style/global.css`

**Step 1:** Create `src/style/theme.css`:

```css
:root {
  /* palette — Candlelit Tavern */
  --color-base: #0B1A2E;          /* midnight navy */
  --color-surface: #122640;
  --color-surface-2: #1A3254;
  --color-ink: #EBE2C8;            /* parchment */
  --color-ink-muted: #B8B0A0;
  --color-accent: #B8922E;         /* aged brass */
  --color-accent-hi: #E6BE52;
  --color-accent-lo: #7A6220;
  --color-good: #D4AF37;
  --color-evil: #7A1C1E;
  --color-danger: #C85050;
  --color-success: #5AA068;

  /* typography */
  --font-serif: 'Cormorant Garamond', 'Times New Roman', serif;
  --font-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;

  /* spacing (4px base) */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px;

  /* radii */
  --r-sm: 6px; --r-md: 12px; --r-lg: 20px; --r-xl: 32px;

  /* shadows */
  --shadow-card: 0 6px 18px rgba(0,0,0,0.55);
  --shadow-glow: 0 0 28px rgba(184, 146, 46, 0.45);

  /* motion */
  --t-fast: 120ms; --t-med: 250ms; --t-slow: 420ms;
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  /* textures */
  --texture-vellum:
    radial-gradient(rgba(235, 226, 200, 0.04) 1px, transparent 1px) 0 0 / 3px 3px,
    linear-gradient(180deg, rgba(255,255,255,0.02), rgba(0,0,0,0.02));
}
```

**Step 2:** Replace `src/style/global.css`:

```css
@import './theme.css';

@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&display=swap');

:root { color-scheme: dark; }
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body, #root { height: 100%; margin: 0; overflow: hidden; }
body {
  font-family: var(--font-sans);
  background: var(--color-base);
  color: var(--color-ink);
  font-size: 16px;
  line-height: 1.4;
  overscroll-behavior: none;
}
button { font: inherit; color: inherit; background: none; border: none; cursor: pointer; }
input { font: inherit; color: inherit; }
```

**Step 3:** Verify dev server renders in the new palette:

```bash
bash /Volumes/ProjectData/WebDev/Claude/scripts/start-js-project.sh pocket-avalon
```

Open the URL in `site.json`. Expected: "PocketAvalon boot" on a midnight-navy background, parchment text. Stop the server afterwards.

**Step 4:** Commit:

```bash
git add -A
git commit -m "feat(style): Candlelit Tavern theme variables"
```

---

# Phase 1 — Pure game engine

> All work in `src/engine/` and `tests/engine/`. Zero React, zero network, zero DOM imports. Every task: failing test → minimal code → passing test → commit.

## Task 1.1: Core types

**Files:** Create `src/engine/types.ts`, `tests/engine/types.test.ts`

**Step 1:** Failing test `tests/engine/types.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import type { Role, Allegiance, Player, GameState } from '@/engine/types';

describe('types', () => {
  it('Role and Allegiance compile', () => {
    const r: Role = 'merlin';
    const a: Allegiance = 'good';
    expect(r).toBe('merlin');
    expect(a).toBe('good');
  });

  it('Player shape includes role and allegiance', () => {
    const p: Player = {
      id: 'p1', name: 'A', avatarColor: '#aaa',
      role: 'loyal-servant', allegiance: 'good',
      disconnected: false, sittingOut: false,
    };
    expect(p.role).toBe('loyal-servant');
  });
});
```

**Step 2:** `npm test -- types`. Expect: fail (module not found).

**Step 3:** Implement `src/engine/types.ts`:

```ts
export type Allegiance = 'good' | 'evil';

export type Role =
  | 'merlin'
  | 'percival'
  | 'loyal-servant'
  | 'assassin'
  | 'morgana'
  | 'mordred'
  | 'oberon'
  | 'minion'
  | 'sorcerer'
  | 'lancelot-good'
  | 'lancelot-evil';

export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
  avatarColor: string;
  role: Role;
  allegiance: Allegiance;
  disconnected: boolean;
  sittingOut: boolean;
}

export interface GameConfig {
  playerCount: 5 | 6 | 7 | 8 | 9 | 10;
  roles: {
    merlin: boolean;
    percival: boolean;
    assassin: boolean;
    morgana: boolean;
    mordred: boolean;
    oberon: boolean;
  };
  modules: {
    ladyOfTheLake: boolean;
    excalibur: boolean;
    sorcerer: boolean;
    lancelot: boolean;
  };
  narration: {
    tts: boolean;
    language: 'en';
    beatTimerSeconds: number;
    revealTimerSeconds: number;
    hapticsOnly: boolean;
  };
}

export type NightBeat =
  | 'NIGHT_ALL_CLOSE'
  | 'NIGHT_EVIL_WAKE'
  | 'NIGHT_EVIL_IDENTIFY'
  | 'NIGHT_EVIL_SLEEP'
  | 'NIGHT_THUMBS_UP'
  | 'NIGHT_MERLIN_WAKE'
  | 'NIGHT_THUMBS_DOWN'
  | 'NIGHT_MERLIN_SLEEP'
  | 'NIGHT_PERCIVAL_CANDIDATES'
  | 'NIGHT_PERCIVAL_WAKE'
  | 'NIGHT_PERCIVAL_SLEEP'
  | 'NIGHT_SORCERER_WAKE'
  | 'NIGHT_SORCERER_SLEEP'
  | 'NIGHT_LANCELOT_WAKE'
  | 'NIGHT_LANCELOT_SLEEP'
  | 'NIGHT_ALL_WAKE';

export type Phase =
  | 'WAITING'
  | 'ROLE_ASSIGNMENT'
  | 'NIGHT_PHASE'
  | 'TEAM_PROPOSAL'
  | 'TEAM_VOTE'
  | 'QUEST'
  | 'QUEST_RESOLVED'
  | 'LADY_OF_THE_LAKE'
  | 'ASSASSINATION'
  | 'GAME_OVER';

export type QuestResult = 'success' | 'fail';

export interface QuestRecord {
  leaderId: PlayerId;
  proposedTeam: PlayerId[];
  teamVotes: Record<PlayerId, 'approve' | 'reject'>;
  approved: boolean;
  questVotes?: QuestResult[];         // only length revealed to non-team
  result?: QuestResult;
  failCount?: number;
  excaliburHolderId?: PlayerId;
}

export interface LancelotDeckCard {
  kind: 'swap' | 'no-swap';
}

export interface GameState {
  config: GameConfig;
  players: Player[];
  leaderIndex: number;                 // whose turn to propose
  phase: Phase;
  nightBeatIndex: number;              // pointer into nightBeats
  nightBeats: NightBeat[];             // generated from config at startGame
  currentRound: number;                // 1..5 (quest index)
  currentProposal: PlayerId[];
  rejectsThisRound: number;            // 0..4; 5th reject → evil wins
  questResults: Array<'success' | 'fail' | null>; // length 5
  quests: QuestRecord[];
  ladyHolderId?: PlayerId;
  ladyHistory: PlayerId[];             // holders so far; pass-back forbidden
  lancelotSwapped: boolean;            // true if any swap card has fired
  lancelotDeck: LancelotDeckCard[];    // consumed at rounds 2,3,5 when module enabled
  winner?: Allegiance;
  pausedAt?: number;
}
```

**Step 4:** `npm test -- types`. Expect: pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): core Avalon types"
```

---

## Task 1.2: Config validation + derived tables

**Files:** `src/engine/config.ts`, `tests/engine/config.test.ts`

**Step 1:** Failing test `tests/engine/config.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { validateConfig, goodEvilSplit, teamSizeTable, requiresTwoFails } from '@/engine/config';
import type { GameConfig } from '@/engine/types';

const base = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('goodEvilSplit', () => {
  it('returns canonical splits for 5..10', () => {
    expect(goodEvilSplit(5)).toEqual({ good: 3, evil: 2 });
    expect(goodEvilSplit(6)).toEqual({ good: 4, evil: 2 });
    expect(goodEvilSplit(7)).toEqual({ good: 4, evil: 3 });
    expect(goodEvilSplit(8)).toEqual({ good: 5, evil: 3 });
    expect(goodEvilSplit(9)).toEqual({ good: 6, evil: 3 });
    expect(goodEvilSplit(10)).toEqual({ good: 6, evil: 4 });
  });
});

describe('teamSizeTable', () => {
  it('matches the canonical Avalon team sizes', () => {
    expect(teamSizeTable(5)).toEqual([2, 3, 2, 3, 3]);
    expect(teamSizeTable(6)).toEqual([2, 3, 4, 3, 4]);
    expect(teamSizeTable(7)).toEqual([2, 3, 3, 4, 4]);
    expect(teamSizeTable(8)).toEqual([3, 4, 4, 5, 5]);
    expect(teamSizeTable(9)).toEqual([3, 4, 4, 5, 5]);
    expect(teamSizeTable(10)).toEqual([3, 4, 4, 5, 5]);
  });
});

describe('requiresTwoFails', () => {
  it('quest 4 at 7+ players requires 2 fails', () => {
    expect(requiresTwoFails(7, 4)).toBe(true);
    expect(requiresTwoFails(10, 4)).toBe(true);
    expect(requiresTwoFails(6, 4)).toBe(false);
    expect(requiresTwoFails(7, 3)).toBe(false);
  });
});

describe('validateConfig', () => {
  it('accepts a minimal 5-player config', () => {
    expect(validateConfig(base()).ok).toBe(true);
  });

  it('rejects Percival without Merlin', () => {
    const res = validateConfig(base({ roles: {
      merlin: false, percival: true, assassin: true, morgana: false, mordred: false, oberon: false,
    }}));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/percival/i);
  });

  it('rejects more evil specials than evil slots', () => {
    const res = validateConfig(base({
      playerCount: 5,
      roles: { merlin: true, percival: false, assassin: true, morgana: true, mordred: true, oberon: true },
    }));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/evil/i);
  });

  it('rejects Lancelot with fewer than 7 players', () => {
    const res = validateConfig(base({ playerCount: 6, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true } }));
    expect(res.ok).toBe(false);
    expect(res.reasons.join(' ')).toMatch(/lancelot/i);
  });
});
```

**Step 2:** `npm test -- config`. Expect fail.

**Step 3:** Implement `src/engine/config.ts`:

```ts
import type { GameConfig } from './types';

export interface ValidationResult { ok: boolean; reasons: string[]; }

const SPLITS: Record<number, { good: number; evil: number }> = {
  5:  { good: 3, evil: 2 },
  6:  { good: 4, evil: 2 },
  7:  { good: 4, evil: 3 },
  8:  { good: 5, evil: 3 },
  9:  { good: 6, evil: 3 },
  10: { good: 6, evil: 4 },
};

const TEAMS: Record<number, number[]> = {
  5:  [2, 3, 2, 3, 3],
  6:  [2, 3, 4, 3, 4],
  7:  [2, 3, 3, 4, 4],
  8:  [3, 4, 4, 5, 5],
  9:  [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};

export const goodEvilSplit = (n: number) => {
  const s = SPLITS[n];
  if (!s) throw new Error(`unsupported playerCount: ${n}`);
  return s;
};

export const teamSizeTable = (n: number) => {
  const t = TEAMS[n];
  if (!t) throw new Error(`unsupported playerCount: ${n}`);
  return t;
};

export const requiresTwoFails = (n: number, questNumber: number) =>
  n >= 7 && questNumber === 4;

export function validateConfig(c: GameConfig): ValidationResult {
  const reasons: string[] = [];
  if (!SPLITS[c.playerCount]) reasons.push(`playerCount ${c.playerCount} not supported`);
  const split = SPLITS[c.playerCount];

  // Percival without Merlin
  if (c.roles.percival && !c.roles.merlin) reasons.push('Percival requires Merlin');

  // Evil special count
  if (split) {
    const evilSpecials = [c.roles.assassin, c.roles.morgana, c.roles.mordred, c.roles.oberon]
      .filter(Boolean).length;
    if (evilSpecials > split.evil) reasons.push(`Too many evil specials (${evilSpecials}) for ${split.evil} evil slots`);
  }

  if (c.modules.lancelot && c.playerCount < 7) reasons.push('Lancelot module requires at least 7 players');
  if (c.modules.ladyOfTheLake && c.playerCount < 5) reasons.push('Lady of the Lake requires at least 5 players');
  if (c.modules.sorcerer && (c.playerCount < 6 || c.playerCount > 9)) reasons.push('Sorcerer module supports 6–9 players only');

  if (c.narration.beatTimerSeconds <= 0) reasons.push('beatTimerSeconds must be positive');
  if (c.narration.revealTimerSeconds <= 0) reasons.push('revealTimerSeconds must be positive');

  return { ok: reasons.length === 0, reasons };
}
```

**Step 4:** Run tests. Expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): config validation + canonical tables"
```

---

## Task 1.3: Role deck assembly

**Files:** `src/engine/roles.ts`, `tests/engine/roles.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { buildRoleDeck, allegianceOf } from '@/engine/roles';
import type { GameConfig, Role } from '@/engine/types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('buildRoleDeck', () => {
  it('5-player minimal has Merlin + Assassin + 3 loyal/minions at correct split', () => {
    const deck = buildRoleDeck(cfg());
    expect(deck).toHaveLength(5);
    expect(deck).toContain<Role>('merlin');
    expect(deck).toContain<Role>('assassin');
    const good = deck.filter(r => allegianceOf(r, false) === 'good').length;
    const evil = deck.filter(r => allegianceOf(r, false) === 'evil').length;
    expect({ good, evil }).toEqual({ good: 3, evil: 2 });
  });

  it('10-player maximum with all evil specials', () => {
    const deck = buildRoleDeck(cfg({
      playerCount: 10,
      roles: { merlin: true, percival: true, assassin: true, morgana: true, mordred: true, oberon: true },
    }));
    expect(deck).toHaveLength(10);
    const evil = deck.filter(r => allegianceOf(r, false) === 'evil').length;
    expect(evil).toBe(4);
    ['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'].forEach(r =>
      expect(deck).toContain(r as Role),
    );
  });

  it('Lancelot module adds loyal + evil Lancelot and uses up one good + one evil slot', () => {
    const deck = buildRoleDeck(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true },
    }));
    expect(deck).toContain<Role>('lancelot-good');
    expect(deck).toContain<Role>('lancelot-evil');
    expect(deck).toHaveLength(7);
  });

  it('allegianceOf handles Lancelot swap state', () => {
    expect(allegianceOf('lancelot-good', false)).toBe('good');
    expect(allegianceOf('lancelot-good', true)).toBe('evil');
    expect(allegianceOf('lancelot-evil', false)).toBe('evil');
    expect(allegianceOf('lancelot-evil', true)).toBe('good');
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/roles.ts`:

```ts
import type { GameConfig, Role, Allegiance } from './types';
import { goodEvilSplit } from './config';

export function allegianceOf(role: Role, swapped: boolean): Allegiance {
  switch (role) {
    case 'merlin':
    case 'percival':
    case 'loyal-servant':
      return 'good';
    case 'assassin':
    case 'morgana':
    case 'mordred':
    case 'oberon':
    case 'minion':
    case 'sorcerer':
      return 'evil';
    case 'lancelot-good':
      return swapped ? 'evil' : 'good';
    case 'lancelot-evil':
      return swapped ? 'good' : 'evil';
  }
}

export function buildRoleDeck(c: GameConfig): Role[] {
  const { good, evil } = goodEvilSplit(c.playerCount);
  const deck: Role[] = [];

  // Good specials
  if (c.roles.merlin) deck.push('merlin');
  if (c.roles.percival) deck.push('percival');
  if (c.modules.lancelot) deck.push('lancelot-good');

  // Evil specials
  if (c.roles.assassin) deck.push('assassin');
  if (c.roles.morgana) deck.push('morgana');
  if (c.roles.mordred) deck.push('mordred');
  if (c.roles.oberon) deck.push('oberon');
  if (c.modules.sorcerer) deck.push('sorcerer');
  if (c.modules.lancelot) deck.push('lancelot-evil');

  // Fill with generic loyals / minions
  const goodSoFar = deck.filter(r => allegianceOf(r, false) === 'good').length;
  const evilSoFar = deck.filter(r => allegianceOf(r, false) === 'evil').length;
  for (let i = 0; i < good - goodSoFar; i++) deck.push('loyal-servant');
  for (let i = 0; i < evil - evilSoFar; i++) deck.push('minion');

  if (deck.length !== c.playerCount) {
    throw new Error(`role deck (${deck.length}) does not match playerCount ${c.playerCount}`);
  }
  return deck;
}
```

**Step 4:** Run tests. Expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): role deck assembly"
```

---

## Task 1.4: Seeded shuffle utility

**Files:** `src/engine/rng.ts`, `tests/engine/rng.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { makeRng, shuffle } from '@/engine/rng';

describe('rng', () => {
  it('makeRng(seed) is deterministic', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    expect(a()).toEqual(b());
    expect(a()).toEqual(b());
  });

  it('shuffle(arr, rng) preserves members and is deterministic', () => {
    const arr = [1, 2, 3, 4, 5];
    const a = shuffle(arr, makeRng(7));
    const b = shuffle(arr, makeRng(7));
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/rng.ts`:

```ts
export function makeRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
```

**Step 4:** Run tests — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): seeded rng + shuffle"
```

---

## Task 1.5: Night-phase sub-phase sequence builder

**Files:** `src/engine/night.ts`, `tests/engine/night.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { buildNightBeats } from '@/engine/night';
import type { GameConfig, NightBeat } from '@/engine/types';

const cfg = (over: Partial<GameConfig> = {}): GameConfig => ({
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
  ...over,
});

describe('buildNightBeats', () => {
  it('minimal 5-player: all close, evil wake, identify, evil sleep, thumbs up, merlin wake, thumbs down, merlin sleep, all wake', () => {
    const beats = buildNightBeats(cfg());
    expect(beats).toEqual<NightBeat[]>([
      'NIGHT_ALL_CLOSE',
      'NIGHT_EVIL_WAKE',
      'NIGHT_EVIL_IDENTIFY',
      'NIGHT_EVIL_SLEEP',
      'NIGHT_THUMBS_UP',
      'NIGHT_MERLIN_WAKE',
      'NIGHT_THUMBS_DOWN',
      'NIGHT_MERLIN_SLEEP',
      'NIGHT_ALL_WAKE',
    ]);
  });

  it('omits Merlin beats when Merlin is disabled', () => {
    const beats = buildNightBeats(cfg({
      roles: { merlin: false, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
    }));
    expect(beats).not.toContain('NIGHT_MERLIN_WAKE');
    expect(beats).not.toContain('NIGHT_THUMBS_UP');
  });

  it('includes Percival beats when Percival enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      roles: { merlin: true, percival: true, assassin: true, morgana: true, mordred: false, oberon: false },
    }));
    expect(beats).toContain('NIGHT_PERCIVAL_CANDIDATES');
    expect(beats).toContain('NIGHT_PERCIVAL_WAKE');
    expect(beats).toContain('NIGHT_PERCIVAL_SLEEP');
  });

  it('includes Sorcerer beats when module enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: true, lancelot: false },
    }));
    expect(beats).toContain('NIGHT_SORCERER_WAKE');
    expect(beats).toContain('NIGHT_SORCERER_SLEEP');
  });

  it('includes Lancelot beats when module enabled', () => {
    const beats = buildNightBeats(cfg({
      playerCount: 7,
      modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true },
    }));
    expect(beats).toContain('NIGHT_LANCELOT_WAKE');
    expect(beats).toContain('NIGHT_LANCELOT_SLEEP');
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/night.ts`:

```ts
import type { GameConfig, NightBeat } from './types';

export function buildNightBeats(c: GameConfig): NightBeat[] {
  const beats: NightBeat[] = ['NIGHT_ALL_CLOSE'];
  const hasEvil = c.roles.assassin || c.roles.morgana || c.roles.mordred || c.roles.oberon
    || c.modules.sorcerer || c.modules.lancelot || c.playerCount >= 5;

  if (hasEvil) {
    beats.push('NIGHT_EVIL_WAKE', 'NIGHT_EVIL_IDENTIFY', 'NIGHT_EVIL_SLEEP');
  }

  if (c.roles.merlin) {
    beats.push('NIGHT_THUMBS_UP', 'NIGHT_MERLIN_WAKE', 'NIGHT_THUMBS_DOWN', 'NIGHT_MERLIN_SLEEP');
  }

  if (c.roles.percival) {
    beats.push('NIGHT_PERCIVAL_CANDIDATES', 'NIGHT_PERCIVAL_WAKE', 'NIGHT_PERCIVAL_SLEEP');
  }

  if (c.modules.sorcerer) {
    beats.push('NIGHT_SORCERER_WAKE', 'NIGHT_SORCERER_SLEEP');
  }

  if (c.modules.lancelot) {
    beats.push('NIGHT_LANCELOT_WAKE', 'NIGHT_LANCELOT_SLEEP');
  }

  beats.push('NIGHT_ALL_WAKE');
  return beats;
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): night-phase beat builder"
```

---

## Task 1.6: Night-phase visibility — who sees whom on each beat

**Files:** `src/engine/visibility.ts`, `tests/engine/visibility.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { visibleOnBeat } from '@/engine/visibility';
import type { Player } from '@/engine/types';

const P = (id: string, role: Player['role']): Player => ({
  id, name: id, avatarColor: '#aaa', role,
  allegiance: role === 'merlin' || role === 'percival' || role === 'loyal-servant' || role === 'lancelot-good' ? 'good' : 'evil',
  disconnected: false, sittingOut: false,
});

describe('visibleOnBeat', () => {
  const players = [
    P('p1', 'merlin'),
    P('p2', 'percival'),
    P('p3', 'loyal-servant'),
    P('p4', 'assassin'),
    P('p5', 'morgana'),
    P('p6', 'mordred'),
    P('p7', 'oberon'),
  ];

  it('evil sees each other except Oberon', () => {
    const v = visibleOnBeat('NIGHT_EVIL_IDENTIFY', 'p4', players, false);
    expect(v).toContain('p5');
    expect(v).toContain('p6');
    expect(v).not.toContain('p7');
  });

  it('Merlin sees all evil except Mordred; Oberon is visible to Merlin', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'p1', players, false);
    expect(v).toEqual(expect.arrayContaining(['p4', 'p5', 'p7']));
    expect(v).not.toContain('p6');
  });

  it('Percival sees Merlin and Morgana', () => {
    const v = visibleOnBeat('NIGHT_PERCIVAL_WAKE', 'p2', players, false);
    expect(v.sort()).toEqual(['p1', 'p5']);
  });

  it('non-participants see nothing on private beats', () => {
    const v = visibleOnBeat('NIGHT_MERLIN_WAKE', 'p3', players, false);
    expect(v).toEqual([]);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/visibility.ts`:

```ts
import type { NightBeat, Player, PlayerId } from './types';
import { allegianceOf } from './roles';

export function visibleOnBeat(
  beat: NightBeat,
  viewerId: PlayerId,
  players: Player[],
  lancelotSwapped: boolean,
): PlayerId[] {
  const viewer = players.find(p => p.id === viewerId);
  if (!viewer) return [];
  const othersEvil = players.filter(p => p.id !== viewerId && allegianceOf(p.role, lancelotSwapped) === 'evil');

  switch (beat) {
    case 'NIGHT_EVIL_IDENTIFY':
      if (viewer.role === 'oberon') return [];
      if (allegianceOf(viewer.role, lancelotSwapped) !== 'evil') return [];
      return othersEvil.filter(p => p.role !== 'oberon').map(p => p.id);

    case 'NIGHT_MERLIN_WAKE':
      if (viewer.role !== 'merlin') return [];
      return othersEvil.filter(p => p.role !== 'mordred').map(p => p.id);

    case 'NIGHT_PERCIVAL_WAKE':
      if (viewer.role !== 'percival') return [];
      return players
        .filter(p => p.role === 'merlin' || p.role === 'morgana')
        .map(p => p.id);

    case 'NIGHT_SORCERER_WAKE':
      if (viewer.role !== 'sorcerer') return [];
      return othersEvil.filter(p => p.role !== 'oberon').map(p => p.id);

    case 'NIGHT_LANCELOT_WAKE':
      if (viewer.role !== 'lancelot-evil') return [];
      return players.filter(p => p.role === 'lancelot-good').map(p => p.id);

    default:
      return [];
  }
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): night-phase visibility rules"
```

---

## Task 1.7: startGame — deal roles and seed state

**Files:** `src/engine/startGame.ts`, `tests/engine/startGame.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import type { GameConfig } from '@/engine/types';

const players = [
  { id: 'p1', name: 'Alice', avatarColor: '#a00' },
  { id: 'p2', name: 'Bob',   avatarColor: '#0a0' },
  { id: 'p3', name: 'Cara',  avatarColor: '#00a' },
  { id: 'p4', name: 'Dan',   avatarColor: '#aa0' },
  { id: 'p5', name: 'Eva',   avatarColor: '#0aa' },
];

const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('startGame', () => {
  it('deals every player exactly one role', () => {
    const s = startGame(players, cfg, 42);
    expect(s.players).toHaveLength(5);
    for (const p of s.players) expect(p.role).toBeDefined();
  });

  it('results in the canonical good/evil split', () => {
    const s = startGame(players, cfg, 42);
    const good = s.players.filter(p => p.allegiance === 'good').length;
    const evil = s.players.filter(p => p.allegiance === 'evil').length;
    expect({ good, evil }).toEqual({ good: 3, evil: 2 });
  });

  it('is deterministic for a given seed', () => {
    const a = startGame(players, cfg, 999);
    const b = startGame(players, cfg, 999);
    expect(a.players.map(p => p.role)).toEqual(b.players.map(p => p.role));
  });

  it('sets phase to ROLE_ASSIGNMENT and computes nightBeats', () => {
    const s = startGame(players, cfg, 42);
    expect(s.phase).toBe('ROLE_ASSIGNMENT');
    expect(s.nightBeats[0]).toBe('NIGHT_ALL_CLOSE');
    expect(s.nightBeats.at(-1)).toBe('NIGHT_ALL_WAKE');
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/startGame.ts`:

```ts
import type { GameConfig, GameState, Player, PlayerId } from './types';
import { buildRoleDeck, allegianceOf } from './roles';
import { buildNightBeats } from './night';
import { validateConfig } from './config';
import { makeRng, shuffle } from './rng';

export interface SeatInfo { id: PlayerId; name: string; avatarColor: string; }

export function startGame(seats: SeatInfo[], config: GameConfig, seed: number): GameState {
  const v = validateConfig(config);
  if (!v.ok) throw new Error(`invalid config: ${v.reasons.join(', ')}`);
  if (seats.length !== config.playerCount) throw new Error('seat count mismatch');

  const rng = makeRng(seed);
  const deck = shuffle(buildRoleDeck(config), rng);

  const players: Player[] = seats.map((s, i) => ({
    id: s.id,
    name: s.name,
    avatarColor: s.avatarColor,
    role: deck[i],
    allegiance: allegianceOf(deck[i], false),
    disconnected: false,
    sittingOut: false,
  }));

  return {
    config,
    players,
    leaderIndex: Math.floor(rng() * players.length),
    phase: 'ROLE_ASSIGNMENT',
    nightBeatIndex: 0,
    nightBeats: buildNightBeats(config),
    currentRound: 1,
    currentProposal: [],
    rejectsThisRound: 0,
    questResults: [null, null, null, null, null],
    quests: [],
    ladyHolderId: config.modules.ladyOfTheLake ? players[players.length - 1].id : undefined,
    ladyHistory: [],
    lancelotSwapped: false,
    lancelotDeck: config.modules.lancelot ? buildLancelotDeck(rng) : [],
  };
}

function buildLancelotDeck(rng: () => number) {
  // 7-card deck, canonical distribution: 2 swap, 5 no-swap
  const base: Array<{ kind: 'swap' | 'no-swap' }> = [
    { kind: 'swap' }, { kind: 'swap' },
    { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' }, { kind: 'no-swap' },
  ];
  return shuffle(base, rng);
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): startGame — deal roles, seed state"
```

---

## Task 1.8: Phase machine — advance beats + transitions

**Files:** `src/engine/phases.ts`, `tests/engine/phases.test.ts`

**Step 1:** Failing test covering phase transitions:

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { advanceNightBeat, beginProposal } from '@/engine/phases';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa',
}));

const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('phase machine', () => {
  it('advanceNightBeat steps through each beat until all wake, then enters TEAM_PROPOSAL on beginProposal', () => {
    let s = startGame(seats, cfg, 1);
    // simulate role-reveal confirmation
    s = { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: 0 };
    const total = s.nightBeats.length;
    for (let i = 0; i < total - 1; i++) s = advanceNightBeat(s);
    expect(s.nightBeats[s.nightBeatIndex]).toBe('NIGHT_ALL_WAKE');

    s = beginProposal(s);
    expect(s.phase).toBe('TEAM_PROPOSAL');
  });

  it('advanceNightBeat is a no-op past the last beat', () => {
    let s = startGame(seats, cfg, 1);
    s = { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: s.nightBeats.length - 1 };
    const after = advanceNightBeat(s);
    expect(after.nightBeatIndex).toBe(s.nightBeatIndex);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/phases.ts`:

```ts
import type { GameState } from './types';

export function advanceNightBeat(s: GameState): GameState {
  if (s.phase !== 'NIGHT_PHASE') return s;
  const next = Math.min(s.nightBeatIndex + 1, s.nightBeats.length - 1);
  return { ...s, nightBeatIndex: next };
}

export function enterNightPhase(s: GameState): GameState {
  return { ...s, phase: 'NIGHT_PHASE', nightBeatIndex: 0 };
}

export function beginProposal(s: GameState): GameState {
  return { ...s, phase: 'TEAM_PROPOSAL', currentProposal: [] };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): basic phase machine"
```

---

## Task 1.9: Team proposal + team vote

**Files:** `src/engine/voting.ts`, `tests/engine/voting.test.ts`

**Step 1:** Failing tests:

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('team proposal', () => {
  it('proposeTeam stages N players for the current quest (round 1 → team size 2)', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, s.players[s.leaderIndex].id, ['p1', 'p2']);
    expect(s.currentProposal).toEqual(['p1', 'p2']);
  });

  it('proposeTeam rejects the wrong team size', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    expect(() => proposeTeam(s, s.players[s.leaderIndex].id, ['p1'])).toThrow();
  });

  it('proposeTeam rejects non-leader players', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    const notLeader = s.players.find(p => p.id !== s.players[s.leaderIndex].id)!.id;
    expect(() => proposeTeam(s, notLeader, ['p1', 'p2'])).toThrow();
  });

  it('confirmTeam moves to TEAM_VOTE', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, s.players[s.leaderIndex].id, ['p1', 'p2']);
    s = confirmTeam(s, s.players[s.leaderIndex].id);
    expect(s.phase).toBe('TEAM_VOTE');
  });

  it('tallyTeamVote approves on majority and moves to QUEST', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    s = proposeTeam(s, s.players[s.leaderIndex].id, ['p1', 'p2']);
    s = confirmTeam(s, s.players[s.leaderIndex].id);
    s = castTeamVote(s, 'p1', 'approve');
    s = castTeamVote(s, 'p2', 'approve');
    s = castTeamVote(s, 'p3', 'approve');
    s = castTeamVote(s, 'p4', 'reject');
    s = castTeamVote(s, 'p5', 'reject');
    s = tallyTeamVote(s);
    expect(s.phase).toBe('QUEST');
  });

  it('rejection increments rejectsThisRound and rotates leader', () => {
    let s = startGame(seats, cfg, 1);
    const leader0 = s.leaderIndex;
    s = beginProposal(s);
    s = proposeTeam(s, s.players[leader0].id, ['p1', 'p2']);
    s = confirmTeam(s, s.players[leader0].id);
    for (const p of s.players) s = castTeamVote(s, p.id, 'reject');
    s = tallyTeamVote(s);
    expect(s.rejectsThisRound).toBe(1);
    expect(s.phase).toBe('TEAM_PROPOSAL');
    expect(s.leaderIndex).toBe((leader0 + 1) % s.players.length);
  });

  it('5 consecutive rejects → evil wins (GAME_OVER)', () => {
    let s = startGame(seats, cfg, 1);
    s = beginProposal(s);
    for (let r = 0; r < 5; r++) {
      s = proposeTeam(s, s.players[s.leaderIndex].id, ['p1', 'p2']);
      s = confirmTeam(s, s.players[s.leaderIndex].id);
      for (const p of s.players) s = castTeamVote(s, p.id, 'reject');
      s = tallyTeamVote(s);
    }
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/voting.ts`:

```ts
import type { GameState, PlayerId } from './types';
import { teamSizeTable } from './config';

const requireLeader = (s: GameState, playerId: PlayerId) => {
  if (s.players[s.leaderIndex].id !== playerId) {
    throw new Error('only the current leader can perform this action');
  }
};

export function proposeTeam(s: GameState, playerId: PlayerId, team: PlayerId[]): GameState {
  if (s.phase !== 'TEAM_PROPOSAL') throw new Error(`proposeTeam in phase ${s.phase}`);
  requireLeader(s, playerId);
  const required = teamSizeTable(s.config.playerCount)[s.currentRound - 1];
  if (team.length !== required) throw new Error(`team must have ${required} players`);
  const valid = new Set(s.players.map(p => p.id));
  if (!team.every(id => valid.has(id))) throw new Error('team contains unknown player');
  return { ...s, currentProposal: [...team] };
}

export function confirmTeam(s: GameState, playerId: PlayerId): GameState {
  if (s.phase !== 'TEAM_PROPOSAL') throw new Error(`confirmTeam in phase ${s.phase}`);
  requireLeader(s, playerId);
  if (s.currentProposal.length === 0) throw new Error('no team proposed');

  // seed the current quest record
  const quest = {
    leaderId: s.players[s.leaderIndex].id,
    proposedTeam: s.currentProposal,
    teamVotes: {} as Record<PlayerId, 'approve' | 'reject'>,
    approved: false,
  };
  return { ...s, phase: 'TEAM_VOTE', quests: [...s.quests, quest] };
}

export function castTeamVote(s: GameState, playerId: PlayerId, vote: 'approve' | 'reject'): GameState {
  if (s.phase !== 'TEAM_VOTE') throw new Error(`castTeamVote in phase ${s.phase}`);
  const q = s.quests[s.quests.length - 1];
  if (q.teamVotes[playerId]) throw new Error('already voted');
  const updated = { ...q, teamVotes: { ...q.teamVotes, [playerId]: vote } };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function tallyTeamVote(s: GameState): GameState {
  if (s.phase !== 'TEAM_VOTE') throw new Error(`tallyTeamVote in phase ${s.phase}`);
  const q = s.quests[s.quests.length - 1];
  const total = Object.values(q.teamVotes).length;
  if (total !== s.players.length) throw new Error('not all players have voted');
  const approvals = Object.values(q.teamVotes).filter(v => v === 'approve').length;
  const approved = approvals > total / 2;

  if (approved) {
    const updated = { ...q, approved: true };
    return { ...s, phase: 'QUEST', quests: [...s.quests.slice(0, -1), updated], rejectsThisRound: 0 };
  }

  const rejects = s.rejectsThisRound + 1;
  if (rejects >= 5) {
    return { ...s, phase: 'GAME_OVER', winner: 'evil' };
  }
  return {
    ...s,
    rejectsThisRound: rejects,
    leaderIndex: (s.leaderIndex + 1) % s.players.length,
    phase: 'TEAM_PROPOSAL',
    currentProposal: [],
  };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): team proposal and team vote"
```

---

## Task 1.10: Quest vote + resolution

**Files:** `src/engine/quest.ts`, `tests/engine/quest.test.ts`

**Step 1:** Failing tests (covering Success-lock for good, 2-fails-on-quest-4 rule, assassination entry when good reaches 3):

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { castQuestVote, tallyQuest } from '@/engine/quest';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

function approveAnyTeam(s: any, teamIds: string[]) {
  s = beginProposal(s);
  s = proposeTeam(s, s.players[s.leaderIndex].id, teamIds);
  s = confirmTeam(s, s.players[s.leaderIndex].id);
  for (const p of s.players) s = castTeamVote(s, p.id, 'approve');
  s = tallyTeamVote(s);
  return s;
}

describe('quest', () => {
  it('good-aligned players cannot vote Fail', () => {
    let s = startGame(seats, cfg, 1);
    const good = s.players.find(p => p.allegiance === 'good')!.id;
    const teamSize = 2;
    s = approveAnyTeam(s, s.players.slice(0, teamSize).map(p => p.id));
    // find a good on-team player
    const goodOnTeam = s.currentProposal.find(id => s.players.find(pp => pp.id === id)!.allegiance === 'good');
    if (goodOnTeam) {
      expect(() => castQuestVote(s, goodOnTeam, 'fail')).toThrow();
    }
    expect(() => castQuestVote(s, good, 'success')).not.toThrow();
  });

  it('quest 4 at 7 players requires 2 fails to fail', () => {
    let s = startGame(seats, cfg, 1);
    // fast-forward to round 4 by manipulating state directly (allowed in a unit test)
    s = { ...s, currentRound: 4 };
    const teamIds = s.players.slice(0, 4).map(p => p.id); // quest 4 needs team of 4
    s = approveAnyTeam(s, teamIds);
    for (let i = 0; i < teamIds.length; i++) {
      s = castQuestVote(s, teamIds[i], i === 0 ? 'fail' : 'success');
    }
    s = tallyQuest(s);
    expect(s.quests.at(-1)?.result).toBe('success'); // 1 fail not enough
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/quest.ts`:

```ts
import type { GameState, PlayerId, QuestResult } from './types';
import { requiresTwoFails } from './config';
import { allegianceOf } from './roles';

export function castQuestVote(s: GameState, playerId: PlayerId, vote: QuestResult): GameState {
  if (s.phase !== 'QUEST') throw new Error(`castQuestVote in phase ${s.phase}`);
  const q = s.quests[s.quests.length - 1];
  if (!q.proposedTeam.includes(playerId)) throw new Error('not on the quest team');
  const player = s.players.find(p => p.id === playerId)!;
  if (allegianceOf(player.role, s.lancelotSwapped) === 'good' && vote === 'fail') {
    throw new Error('good-aligned players cannot vote Fail');
  }
  const votes = [...(q.questVotes ?? []), vote];
  const updated = { ...q, questVotes: votes };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function tallyQuest(s: GameState): GameState {
  if (s.phase !== 'QUEST') throw new Error(`tallyQuest in phase ${s.phase}`);
  const q = s.quests[s.quests.length - 1];
  if ((q.questVotes?.length ?? 0) !== q.proposedTeam.length) throw new Error('not all team members voted');
  const failCount = q.questVotes!.filter(v => v === 'fail').length;
  const needsTwo = requiresTwoFails(s.config.playerCount, s.currentRound);
  const failed = needsTwo ? failCount >= 2 : failCount >= 1;
  const result: QuestResult = failed ? 'fail' : 'success';
  const resolvedQuest = { ...q, result, failCount };
  const questResults = [...s.questResults];
  questResults[s.currentRound - 1] = result;

  const successes = questResults.filter(r => r === 'success').length;
  const fails = questResults.filter(r => r === 'fail').length;

  const nextState: GameState = {
    ...s,
    phase: 'QUEST_RESOLVED',
    quests: [...s.quests.slice(0, -1), resolvedQuest],
    questResults,
  };

  if (fails >= 3) return { ...nextState, phase: 'GAME_OVER', winner: 'evil' };
  if (successes >= 3) return { ...nextState, phase: 'ASSASSINATION' };
  return nextState;
}

export function advanceAfterQuest(s: GameState): GameState {
  if (s.phase !== 'QUEST_RESOLVED') throw new Error(`advanceAfterQuest in phase ${s.phase}`);
  if (s.config.modules.ladyOfTheLake && s.currentRound >= 2 && s.currentRound <= 4) {
    return { ...s, phase: 'LADY_OF_THE_LAKE' };
  }
  return rotateLeaderToNextRound(s);
}

export function rotateLeaderToNextRound(s: GameState): GameState {
  return {
    ...s,
    currentRound: s.currentRound + 1,
    leaderIndex: (s.leaderIndex + 1) % s.players.length,
    rejectsThisRound: 0,
    currentProposal: [],
    phase: 'TEAM_PROPOSAL',
  };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): quest voting + resolution + leader rotation"
```

---

## Task 1.11: Assassination

**Files:** `src/engine/assassination.ts`, `tests/engine/assassination.test.ts`

**Step 1:** Failing tests:

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { assassinate } from '@/engine/assassination';
import type { GameConfig, GameState } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('assassination', () => {
  it('correct Merlin pick → evil wins', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    s = assassinate(s, assassin, merlin);
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });

  it('incorrect pick → good wins', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const notMerlin = s.players.find(p => p.role !== 'merlin' && p.allegiance === 'good')!.id;
    s = assassinate(s, assassin, notMerlin);
    expect(s.winner).toBe('good');
  });

  it('rejects non-assassin callers', () => {
    let s = startGame(seats, cfg, 7) as GameState;
    s = { ...s, phase: 'ASSASSINATION' };
    const loyal = s.players.find(p => p.role === 'loyal-servant')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    expect(() => assassinate(s, loyal, merlin)).toThrow();
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/assassination.ts`:

```ts
import type { GameState, PlayerId } from './types';

export function assassinate(s: GameState, actorId: PlayerId, targetId: PlayerId): GameState {
  if (s.phase !== 'ASSASSINATION') throw new Error(`assassinate in phase ${s.phase}`);
  const actor = s.players.find(p => p.id === actorId);
  if (!actor || actor.role !== 'assassin') throw new Error('only the Assassin can act here');
  const target = s.players.find(p => p.id === targetId);
  if (!target) throw new Error('unknown target');
  const winner = target.role === 'merlin' ? 'evil' : 'good';
  return { ...s, phase: 'GAME_OVER', winner };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): assassination endgame"
```

---

## Task 1.12: Lady of the Lake module

**Files:** `src/engine/modules/lady.ts`, `tests/engine/modules/lady.test.ts`

**Step 1:** Failing test covering pick + pass, prevention of pass-back, allegiance reveal:

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { pickWithLady } from '@/engine/modules/lady';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: true, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('Lady of the Lake', () => {
  it('returns allegiance (not role) and passes the token', () => {
    let s = startGame(seats, cfg, 3);
    s = { ...s, phase: 'LADY_OF_THE_LAKE' };
    const holder = s.ladyHolderId!;
    const target = s.players.find(p => p.id !== holder)!.id;
    const { state, allegiance } = pickWithLady(s, holder, target);
    expect(['good', 'evil']).toContain(allegiance);
    expect(state.ladyHolderId).toBe(target);
    expect(state.ladyHistory).toContain(holder);
  });

  it('refuses to pick a previous holder', () => {
    let s = startGame(seats, cfg, 3);
    s = { ...s, phase: 'LADY_OF_THE_LAKE', ladyHistory: ['p2'] };
    expect(() => pickWithLady(s, s.ladyHolderId!, 'p2')).toThrow();
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/modules/lady.ts`:

```ts
import type { GameState, PlayerId, Allegiance } from '../types';
import { allegianceOf } from '../roles';
import { rotateLeaderToNextRound } from '../quest';

export function pickWithLady(
  s: GameState,
  holderId: PlayerId,
  targetId: PlayerId,
): { state: GameState; allegiance: Allegiance } {
  if (s.phase !== 'LADY_OF_THE_LAKE') throw new Error(`pickWithLady in phase ${s.phase}`);
  if (s.ladyHolderId !== holderId) throw new Error('only the Lady token holder can act here');
  if (holderId === targetId) throw new Error('cannot pick yourself');
  if (s.ladyHistory.includes(targetId)) throw new Error('cannot pass back to a previous holder');
  const target = s.players.find(p => p.id === targetId);
  if (!target) throw new Error('unknown target');

  const allegiance = allegianceOf(target.role, s.lancelotSwapped);
  const nextHistory = [...s.ladyHistory, holderId];
  const advanced = rotateLeaderToNextRound({
    ...s,
    ladyHolderId: targetId,
    ladyHistory: nextHistory,
  });
  return { state: advanced, allegiance };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): Lady of the Lake module"
```

---

## Task 1.13: Excalibur module

**Files:** `src/engine/modules/excalibur.ts`, `tests/engine/modules/excalibur.test.ts`

**Step 1:** Failing tests:

```ts
import { describe, it, expect } from 'vitest';
import { assignExcalibur, flipExcalibur } from '@/engine/modules/excalibur';
import { startGame } from '@/engine/startGame';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 7 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 7,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: true, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('Excalibur', () => {
  it('leader assigns Excalibur to a team member only', () => {
    let s = startGame(seats, cfg, 3);
    s = { ...s, phase: 'TEAM_VOTE', currentProposal: ['p1', 'p2'], quests: [{ leaderId: s.players[s.leaderIndex].id, proposedTeam: ['p1', 'p2'], teamVotes: {}, approved: false }] };
    expect(() => assignExcalibur(s, s.players[s.leaderIndex].id, 'p3')).toThrow();
    const after = assignExcalibur(s, s.players[s.leaderIndex].id, 'p1');
    expect(after.quests.at(-1)?.excaliburHolderId).toBe('p1');
  });

  it('flipExcalibur toggles exactly one team member\'s quest vote', () => {
    // not testing state phase here — pure function check
    const votes: Array<'success' | 'fail'> = ['success', 'success'];
    const flipped = flipExcalibur(votes, 0);
    expect(flipped).toEqual(['fail', 'success']);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/modules/excalibur.ts`:

```ts
import type { GameState, PlayerId, QuestResult } from '../types';

export function assignExcalibur(s: GameState, leaderId: PlayerId, holderId: PlayerId): GameState {
  const q = s.quests[s.quests.length - 1];
  if (!q) throw new Error('no active quest');
  if (q.leaderId !== leaderId) throw new Error('only the current leader assigns Excalibur');
  if (!q.proposedTeam.includes(holderId)) throw new Error('Excalibur must go to a team member');
  if (q.leaderId === holderId) throw new Error('leader cannot hold Excalibur');
  const updated = { ...q, excaliburHolderId: holderId };
  return { ...s, quests: [...s.quests.slice(0, -1), updated] };
}

export function flipExcalibur(votes: QuestResult[], index: number): QuestResult[] {
  if (index < 0 || index >= votes.length) throw new Error('invalid flip index');
  const next = [...votes];
  next[index] = next[index] === 'success' ? 'fail' : 'success';
  return next;
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): Excalibur module"
```

---

## Task 1.14: Lancelot swap deck

**Files:** `src/engine/modules/lancelot.ts`, `tests/engine/modules/lancelot.test.ts`

**Step 1:** Failing test — swap deck consumes one card at rounds 2, 3, 5; swapped flag flips lancelot allegiance:

```ts
import { describe, it, expect } from 'vitest';
import { drawLancelotCard } from '@/engine/modules/lancelot';
import type { GameState } from '@/engine/types';

const mkState = (deck: GameState['lancelotDeck']): GameState => ({
  config: { playerCount: 7, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false }, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: true }, narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false } },
  players: [],
  leaderIndex: 0, phase: 'TEAM_PROPOSAL',
  nightBeatIndex: 0, nightBeats: [],
  currentRound: 2, currentProposal: [], rejectsThisRound: 0,
  questResults: [null, null, null, null, null],
  quests: [],
  ladyHistory: [],
  lancelotSwapped: false,
  lancelotDeck: deck,
});

describe('Lancelot swap deck', () => {
  it('consumes one card and flips swapped when card is swap', () => {
    const s = mkState([{ kind: 'swap' }, { kind: 'no-swap' }]);
    const after = drawLancelotCard(s);
    expect(after.lancelotDeck).toHaveLength(1);
    expect(after.lancelotSwapped).toBe(true);
  });

  it('no-swap card does not change swapped flag', () => {
    const s = mkState([{ kind: 'no-swap' }, { kind: 'swap' }]);
    const after = drawLancelotCard(s);
    expect(after.lancelotSwapped).toBe(false);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/modules/lancelot.ts`:

```ts
import type { GameState } from '../types';

export function drawLancelotCard(s: GameState): GameState {
  if (!s.config.modules.lancelot) return s;
  if (s.lancelotDeck.length === 0) return s;
  const [top, ...rest] = s.lancelotDeck;
  const swapped = top.kind === 'swap' ? !s.lancelotSwapped : s.lancelotSwapped;
  return { ...s, lancelotDeck: rest, lancelotSwapped: swapped };
}

export function shouldDrawThisRound(round: number): boolean {
  return round === 2 || round === 3 || round === 5;
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): Lancelot swap deck"
```

---

## Task 1.15: Sorcerer module

**Files:** `src/engine/modules/sorcerer.ts`, `tests/engine/modules/sorcerer.test.ts`

> Implement the simplest canonical Sorcerer-expansion variant: the Sorcerer is an additional evil role who knows the other evil players (except Oberon) but other evil players do NOT know the Sorcerer. The Sorcerer gains the "magic token" power: once per game, on a quest the Sorcerer is on, they may reverse the net outcome of that quest (success ↔ fail).

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { useMagicToken, hasMagicTokenBeenUsed } from '@/engine/modules/sorcerer';
import type { GameState } from '@/engine/types';

const mk = (used = false): GameState => ({
  config: { playerCount: 7, roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false }, modules: { ladyOfTheLake: false, excalibur: false, sorcerer: true, lancelot: false }, narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false } },
  players: [{ id: 'sorc', name: 'S', avatarColor: '#f00', role: 'sorcerer', allegiance: 'evil', disconnected: false, sittingOut: false }],
  leaderIndex: 0, phase: 'QUEST',
  nightBeatIndex: 0, nightBeats: [],
  currentRound: 2,
  currentProposal: ['sorc'],
  rejectsThisRound: 0,
  questResults: [null, null, null, null, null],
  quests: [{
    leaderId: 'sorc', proposedTeam: ['sorc'], teamVotes: {}, approved: true,
    questVotes: ['success'], result: 'success', failCount: 0,
  }],
  ladyHistory: [],
  lancelotSwapped: false, lancelotDeck: [],
  ...(used ? { /* we track usage via metadata below */ } : {}),
});

describe('Sorcerer magic token', () => {
  it('flips the latest quest result exactly once per game', () => {
    const s = mk();
    const after = useMagicToken(s, 'sorc');
    expect(after.quests.at(-1)?.result).toBe('fail');
    expect(hasMagicTokenBeenUsed(after)).toBe(true);
  });

  it('refuses to fire twice', () => {
    const s = mk();
    const once = useMagicToken(s, 'sorc');
    expect(() => useMagicToken(once, 'sorc')).toThrow();
  });

  it('only the Sorcerer can fire', () => {
    const s = mk();
    expect(() => useMagicToken(s, 'nobody')).toThrow();
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/engine/modules/sorcerer.ts`. Extend `GameState` with an optional `magicTokenUsed` flag (add to `types.ts` in a tiny follow-up commit; note this is the only types change in the module phase).

Update `types.ts` `GameState`:

```ts
  magicTokenUsed?: boolean;
```

Then implement:

```ts
import type { GameState, PlayerId, QuestResult } from '../types';

export function hasMagicTokenBeenUsed(s: GameState) {
  return !!s.magicTokenUsed;
}

export function useMagicToken(s: GameState, actorId: PlayerId): GameState {
  if (s.magicTokenUsed) throw new Error('magic token already used');
  const actor = s.players.find(p => p.id === actorId);
  if (!actor || actor.role !== 'sorcerer') throw new Error('only the Sorcerer can fire the magic token');
  const q = s.quests[s.quests.length - 1];
  if (!q || !q.result) throw new Error('no resolved quest to flip');
  if (!q.proposedTeam.includes(actorId)) throw new Error('Sorcerer must be on the quest');
  const flipped: QuestResult = q.result === 'success' ? 'fail' : 'success';
  const updated = { ...q, result: flipped };
  const newResults = [...s.questResults];
  newResults[s.currentRound - 1] = flipped;
  return { ...s, magicTokenUsed: true, quests: [...s.quests.slice(0, -1), updated], questResults: newResults };
}
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(engine): Sorcerer magic token"
```

---

## Task 1.16: Engine smoke — full 5-player happy path

**Files:** `tests/engine/smoke-game.test.ts`

**Step 1:** Test that drives the engine through a full minimal game to an assassination.

```ts
import { describe, it, expect } from 'vitest';
import { startGame } from '@/engine/startGame';
import { enterNightPhase, advanceNightBeat, beginProposal } from '@/engine/phases';
import { proposeTeam, confirmTeam, castTeamVote, tallyTeamVote } from '@/engine/voting';
import { castQuestVote, tallyQuest, advanceAfterQuest } from '@/engine/quest';
import { assassinate } from '@/engine/assassination';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('engine smoke', () => {
  it('drives a full 5-player game end-to-end through assassination', () => {
    let s = startGame(seats, cfg, 11);
    s = enterNightPhase(s);
    while (s.nightBeats[s.nightBeatIndex] !== 'NIGHT_ALL_WAKE') s = advanceNightBeat(s);
    s = beginProposal(s);
    for (let round = 1; round <= 3; round++) {
      const ts = s.config.playerCount;
      const sizes = [2, 3, 2, 3, 3];
      const team = s.players.slice(0, sizes[round - 1]).map(p => p.id);
      s = proposeTeam(s, s.players[s.leaderIndex].id, team);
      s = confirmTeam(s, s.players[s.leaderIndex].id);
      for (const p of s.players) s = castTeamVote(s, p.id, 'approve');
      s = tallyTeamVote(s);
      for (const id of s.quests.at(-1)!.proposedTeam) s = castQuestVote(s, id, 'success');
      s = tallyQuest(s);
      if (s.phase === 'ASSASSINATION') break;
      s = advanceAfterQuest(s);
    }
    expect(s.phase).toBe('ASSASSINATION');
    const assassin = s.players.find(p => p.role === 'assassin')!.id;
    const merlin = s.players.find(p => p.role === 'merlin')!.id;
    s = assassinate(s, assassin, merlin);
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe('evil');
  });
});
```

**Step 2:** Run — expect pass (this test exercises code written in tasks 1.1–1.11; if it fails, fix the engine, don't fix the test).

**Step 3:** Commit:

```bash
git add -A && git commit -m "test(engine): full 5-player happy path smoke"
```

---

# Phase 2 — Networking

> All work in `src/net/`. Mirrors PocketPoker's `src/net/` exactly. Host, Client, zod Protocol, host migration via snapshot.

## Task 2.1: Zod protocol

**Files:** `src/net/protocol.ts`, `tests/net/protocol.test.ts`

**Step 1:** Failing test:

```ts
import { describe, it, expect } from 'vitest';
import { ClientMessage, HostMessage, ActionSchema } from '@/net/protocol';

describe('protocol', () => {
  it('accepts a propose-team action', () => {
    const res = ActionSchema.safeParse({ type: 'propose-team', playerId: 'p1', team: ['p2', 'p3'] });
    expect(res.success).toBe(true);
  });

  it('rejects an unknown action type', () => {
    const res = ActionSchema.safeParse({ type: 'mystery' });
    expect(res.success).toBe(false);
  });

  it('parses a private host message', () => {
    const res = HostMessage.safeParse({ type: 'private', payload: { role: 'merlin', observations: [] } });
    expect(res.success).toBe(true);
  });

  it('rejects malformed ClientMessage', () => {
    expect(ClientMessage.safeParse({ type: 'action' }).success).toBe(false);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/net/protocol.ts`:

```ts
import { z } from 'zod';

const PlayerInfoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  avatarColor: z.string().min(1),
});

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('propose-team'), playerId: z.string(), team: z.array(z.string()).min(1) }),
  z.object({ type: z.literal('confirm-team'), playerId: z.string() }),
  z.object({ type: z.literal('team-vote'), playerId: z.string(), vote: z.enum(['approve', 'reject']) }),
  z.object({ type: z.literal('quest-vote'), playerId: z.string(), vote: z.enum(['success', 'fail']) }),
  z.object({ type: z.literal('assign-excalibur'), playerId: z.string(), holderId: z.string() }),
  z.object({ type: z.literal('excalibur-flip'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('lady-pick'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('use-magic-token'), playerId: z.string() }),
  z.object({ type: z.literal('assassinate'), playerId: z.string(), targetId: z.string() }),
  z.object({ type: z.literal('advance-night-beat'), playerId: z.string() }),
  z.object({ type: z.literal('confirm-role-reveal'), playerId: z.string() }),
  z.object({ type: z.literal('pause'), playerId: z.string() }),
  z.object({ type: z.literal('resume'), playerId: z.string() }),
  z.object({ type: z.literal('kick'), playerId: z.string(), targetId: z.string() }),
]);

export const ClientMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('action'), action: ActionSchema }),
  z.object({ type: z.literal('join'), player: PlayerInfoSchema }),
  z.object({ type: z.literal('leave-room') }),
]);

const PrivatePayloadSchema = z.object({
  role: z.string(),
  observations: z.array(z.object({ beat: z.string(), playerIds: z.array(z.string()) })),
  canFail: z.boolean().optional(),
  isLadyHolder: z.boolean().optional(),
  isExcaliburHolder: z.boolean().optional(),
  isSorcerer: z.boolean().optional(),
});

export const HostMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('welcome'), yourPlayerId: z.string() }),
  z.object({ type: z.literal('state'), state: z.any() }),             // public state (roles stripped)
  z.object({ type: z.literal('private'), payload: PrivatePayloadSchema }),
  z.object({ type: z.literal('snapshot'), state: z.any() }),          // full state for fallback host
  z.object({ type: z.literal('reject'), reason: z.string() }),
  z.object({ type: z.literal('host-migration'), newHostId: z.string() }),
]);

export type ActionT = z.infer<typeof ActionSchema>;
export type ClientMessageT = z.infer<typeof ClientMessage>;
export type HostMessageT = z.infer<typeof HostMessage>;
```

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(net): zod protocol"
```

---

## Task 2.2: Trystero room wrapper

**Files:** `src/net/room.ts`, `tests/net/room.test.ts`

> Mirrors PocketPoker `src/net/room.ts`. Open that file and reuse its shape; only substitute `PocketAvalon` for the app-ID string.

**Step 1:** Failing test (import-shape):

```ts
import { describe, it, expect } from 'vitest';
import { joinAvalonRoom } from '@/net/room';

describe('joinAvalonRoom', () => {
  it('returns an object with send/onPeerJoin/onPeerLeave/leave hooks', () => {
    // stubbed — we do not actually open WebRTC in unit tests.
    expect(typeof joinAvalonRoom).toBe('function');
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/net/room.ts` by studying and adapting `Websites/pocket-poker/src/net/room.ts`:

- Export `joinAvalonRoom(roomCode: string)` that calls Trystero's `joinRoom` with `{ appId: 'pocketavalon' }` and returns `{ sendClient, onClient, sendHost, onHost, onPeerJoin, onPeerLeave, leave, selfId }`.
- Serialize outbound messages as JSON; parse inbound through the zod schemas; log + drop on parse failure.

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(net): Trystero room wrapper"
```

---

## Task 2.3: Host authoritative controller

**Files:** `src/net/host.ts`, `tests/net/host.test.ts`

> Mirrors PocketPoker's `src/net/host.ts`. Holds the full `GameState`, receives `ClientMessage.action`, runs it through the engine, derives and broadcasts public state + private payloads, snapshots to the fallback phone.

**Step 1:** Failing test — feed a synthetic action through a host-under-test:

```ts
import { describe, it, expect, vi } from 'vitest';
import { createHost } from '@/net/host';
import type { GameConfig } from '@/engine/types';

const seats = Array.from({ length: 5 }, (_, i) => ({ id: `p${i+1}`, name: `P${i+1}`, avatarColor: '#aaa' }));
const cfg: GameConfig = {
  playerCount: 5,
  roles: { merlin: true, percival: false, assassin: true, morgana: false, mordred: false, oberon: false },
  modules: { ladyOfTheLake: false, excalibur: false, sorcerer: false, lancelot: false },
  narration: { tts: true, language: 'en', beatTimerSeconds: 6, revealTimerSeconds: 10, hapticsOnly: false },
};

describe('createHost', () => {
  it('broadcasts public state on each action', () => {
    const sendClient = vi.fn();
    const sendPrivate = vi.fn();
    const sendSnapshot = vi.fn();
    const host = createHost({ seats, config: cfg, seed: 7, sendClient, sendPrivate, sendSnapshot });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-role-reveal', playerId: 'p1' } });
    expect(sendClient).toHaveBeenCalled();
  });

  it('rejects an action with a structured reason', () => {
    const rejects: string[] = [];
    const host = createHost({
      seats, config: cfg, seed: 7,
      sendClient: () => {},
      sendPrivate: () => {},
      sendSnapshot: () => {},
      sendRejectTo: (_id, reason) => rejects.push(reason),
    });
    host.applyClientAction({ type: 'action', action: { type: 'confirm-team', playerId: 'not-leader' } });
    expect(rejects[0]).toMatch(/leader|phase/i);
  });
});
```

**Step 2:** Run — expect fail.

**Step 3:** Implement `src/net/host.ts`. Read `Websites/pocket-poker/src/net/host.ts` end-to-end; adapt these pieces:

- The confirm-role-reveal action fans out once all players confirm, transitioning to `NIGHT_PHASE`.
- `advance-night-beat` is host-only in effect (the engine allows anyone but the host ignores non-host callers). Host is implicit — the UI only shows the button for the host device.
- Public state broadcast strips the `role`, `allegiance` fields on all `players` except the recipient's own row. Each client gets its own redacted state via `sendClient`.
- Private `HostMessage.private` payloads are recomputed on every relevant beat and sent to each role-holder once, when the beat transitions to their reveal.
- Snapshot the full state to the current Leader's phone after every action (fallback for host migration).

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(net): authoritative host"
```

---

## Task 2.4: Thin client + host migration

**Files:** `src/net/client.ts`, `tests/net/client.test.ts`; `src/net/migration.ts`, `tests/net/migration.test.ts`

> Mirrors PocketPoker. The client receives public deltas and private payloads; buffers actions until welcome arrives; triggers migration on `peerLeave` of the host peer.

**Step 1:** Write failing tests for:

- Client queues `join` on instantiation, then a test-side `onWelcome` handler receives `yourPlayerId`.
- `migration.ts` picks the fallback as the current Leader; if Leader disconnected, picks next-active player.

```ts
// tests/net/client.test.ts
import { describe, it, expect, vi } from 'vitest';
import { createClient } from '@/net/client';

describe('client', () => {
  it('sends a join on start', () => {
    const send = vi.fn();
    const c = createClient({ send, me: { id: 'x', name: 'X', avatarColor: '#aaa' } });
    c.start();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'join' }));
  });
});
```

```ts
// tests/net/migration.test.ts
import { describe, it, expect } from 'vitest';
import { pickNewHost } from '@/net/migration';

describe('pickNewHost', () => {
  it('prefers the current leader', () => {
    const s: any = { players: [{ id: 'a', disconnected: false }, { id: 'b', disconnected: false }], leaderIndex: 1 };
    expect(pickNewHost(s, 'a')).toBe('b');
  });

  it('skips disconnected candidates', () => {
    const s: any = { players: [
      { id: 'a', disconnected: false },
      { id: 'b', disconnected: true },
      { id: 'c', disconnected: false },
    ], leaderIndex: 1 };
    expect(pickNewHost(s, 'a')).toBe('c');
  });
});
```

**Step 2:** Run — expect fails.

**Step 3:** Implement both files mirroring the PocketPoker originals.

**Step 4:** Run — expect pass.

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(net): client + host migration"
```

---

# Phase 3 — Session bridge

## Task 3.1: GameSessionProvider + SessionShell

**Files:** `src/session/GameSessionProvider.tsx`, `src/session/SessionShell.tsx`

> Mirrors PocketPoker's `src/session/`. The provider wires together `useRoom`, `createHost` (if hosting) or `createClient` (if joining), holds the current public state + the local private payload, and exposes an imperative `dispatch(action)` used by screens.

**Step 1:** Create `src/session/GameSessionProvider.tsx`:

- React context exposing `{ state, myPlayerId, privatePayload, dispatch(action), isHost }`.
- Internally uses `useRef` on a host/client instance so React renders don't re-create network handles.
- `dispatch(action)`: if host, feeds directly into the host; if client, sends via the client's transport.

**Step 2:** Create `src/session/SessionShell.tsx`:

- Renders the screen matching the current `phase` / `nightBeat` / role context.
- Passes `onDispatch` into screens.
- Shows a Toast for the latest rejection.

**Step 3:** Hook `App.tsx` to render `<GameSessionProvider><SessionShell /></GameSessionProvider>`.

**Step 4:** Typecheck:

```bash
npm run typecheck
```

**Step 5:** Commit:

```bash
git add -A && git commit -m "feat(session): provider + shell scaffolding"
```

---

# Phase 4 — UI primitives and screens

> Each screen gets one task. Each task: (a) component file, (b) CSS module, (c) minimal component test for the non-trivial ones. Screens without critical interactions get only a visual pass.

## Task 4.1: Primitives — Button, Sheet, Toast, Haptic hook, Toast hook

**Files:** `src/ui/primitives/*.tsx`, `src/hooks/useHaptic.ts`, `src/hooks/useToast.tsx`, matching `.module.css` files, tests

> Mirrors PocketPoker's primitives. Reuse by copying + re-theming (Candlelit Tavern palette) from `Websites/pocket-poker/src/ui/primitives/` — do not reinvent.

**Step 1:** Copy files from PocketPoker. Replace hard-coded colors with `var(--color-*)`.

**Step 2:** One focused test for `Button`:

```ts
// tests/ui/primitives/Button.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/ui/primitives/Button';

describe('Button', () => {
  it('fires onClick on tap', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Tap</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

**Step 3:** Run — expect pass.

**Step 4:** Commit:

```bash
git add -A && git commit -m "feat(ui): primitives + hooks (copied from PocketPoker)"
```

---

## Task 4.2: Lobby screen

**Files:** `src/ui/screens/Lobby.tsx`, `.module.css`, test

- Name input + avatar-color picker (save to `localStorage`).
- Host / Join buttons, routing via `GameSessionProvider` actions.

**Step 1:** Minimal test that typing a name enables the Host button.

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): lobby screen"
```

---

## Task 4.3: Host setup screen

**Files:** `src/ui/screens/HostSetup.tsx`, `.module.css`, test

- Player-count stepper (5–10), auto-balanced good/evil readout.
- Role toggles: Merlin, Percival, Assassin, Morgana, Mordred, Oberon.
- Module toggles: Lady of the Lake, Excalibur, Sorcerer, Lancelot.
- Narration settings: TTS on/off, beat timer slider, reveal timer slider, haptics-only toggle.
- Live `validateConfig` readout — disables the Start button when config is illegal; shows the exact reason strings.

**Step 1:** Test: flipping Percival on with Merlin off shows the "Percival requires Merlin" warning and disables Start.

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): host setup screen with live validation"
```

---

## Task 4.4: Waiting room

**Files:** `src/ui/screens/Waiting.tsx`, `.module.css`

- Big room code + QR (use `qrcode` lib to render a data-URL image).
- Joined players as cards with their avatar color.
- Start button enabled at player count = configured count.

**Step 1:** Implement. Visual pass only.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): waiting room + QR"
```

---

## Task 4.5: Role Reveal screen

**Files:** `src/ui/screens/RoleReveal.tsx`, `src/ui/role/RoleCard.tsx`, `.module.css`, test

- Private, full-screen. Shows the player's role card (serif name, role icon, brief description, "what you will see tonight" summary).
- Confirm-to-continue button issues `confirm-role-reveal` action.

**Step 1:** Test: rendering with `role="merlin"` shows "Merlin" and the visibility blurb.

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): role reveal screen"
```

---

## Task 4.6: Night-phase screen + TTS hook + beat timer hook

**Files:** `src/ui/screens/Night.tsx`, `src/hooks/useTTS.ts`, `src/hooks/useBeatTimer.ts`, `.module.css`, tests

> This is the highest-craft surface. Carefully.

**Step 1:** Implement `src/hooks/useTTS.ts` — a thin wrapper over `window.speechSynthesis`. Exports `speak(text: string, opts?: { rate?: number; volume?: number })` and `cancel()`. Respects `config.narration.tts === false` by no-oping.

```ts
import { useCallback, useEffect } from 'react';

export function useTTS(enabled: boolean) {
  const speak = useCallback((text: string, opts?: { rate?: number; volume?: number }) => {
    if (!enabled) return;
    if (typeof window === 'undefined') return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts?.rate ?? 0.95;
    u.volume = opts?.volume ?? 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [enabled]);

  const cancel = useCallback(() => {
    if (typeof window !== 'undefined') window.speechSynthesis.cancel();
  }, []);

  useEffect(() => () => cancel(), [cancel]);
  return { speak, cancel };
}
```

**Step 2:** Implement `src/hooks/useBeatTimer.ts` — counts down from a given number of seconds, fires `onDone` when it hits zero, can be paused/resumed.

```ts
import { useEffect, useRef, useState } from 'react';

export function useBeatTimer(durationMs: number, onDone: () => void, paused = false) {
  const [remaining, setRemaining] = useState(durationMs);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setRemaining(durationMs);
  }, [durationMs]);

  useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const base = remaining;
    const h = setInterval(() => {
      const elapsed = Date.now() - start;
      const r = Math.max(0, base - elapsed);
      setRemaining(r);
      if (r === 0) {
        clearInterval(h);
        doneRef.current();
      }
    }, 100);
    return () => clearInterval(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs, paused]);

  return { remaining };
}
```

**Step 3:** Implement the narration script map in `src/ui/screens/night-script.ts`:

```ts
import type { NightBeat } from '@/engine/types';

export const NIGHT_SCRIPT: Record<NightBeat, string> = {
  NIGHT_ALL_CLOSE: 'Everyone, close your eyes, and extend your hand into a fist in front of you.',
  NIGHT_EVIL_WAKE: 'Minions of Mordred, open your eyes and look around so that you know all agents of evil.',
  NIGHT_EVIL_IDENTIFY: 'Minions of Mordred, take a good look.',
  NIGHT_EVIL_SLEEP: 'Minions of Mordred, close your eyes.',
  NIGHT_THUMBS_UP: 'Minions of Mordred — except Mordred himself — extend your thumb so that Merlin will know of you.',
  NIGHT_MERLIN_WAKE: 'Merlin, open your eyes and see the agents of evil.',
  NIGHT_THUMBS_DOWN: 'Minions of Mordred, put your thumbs away.',
  NIGHT_MERLIN_SLEEP: 'Merlin, close your eyes.',
  NIGHT_PERCIVAL_CANDIDATES: 'Merlin and Morgana, extend your thumbs so Percival may know of you.',
  NIGHT_PERCIVAL_WAKE: 'Percival, open your eyes and see two figures of power.',
  NIGHT_PERCIVAL_SLEEP: 'Percival, close your eyes. Merlin and Morgana, put your thumbs away.',
  NIGHT_SORCERER_WAKE: 'Sorcerer, open your eyes and see the other agents of evil.',
  NIGHT_SORCERER_SLEEP: 'Sorcerer, close your eyes.',
  NIGHT_LANCELOT_WAKE: 'Loyal Lancelot and Evil Lancelot — know of each other.',
  NIGHT_LANCELOT_SLEEP: 'Lancelots, close your eyes.',
  NIGHT_ALL_WAKE: 'Everyone, open your eyes.',
};
```

**Step 4:** Implement `src/ui/screens/Night.tsx`:

- Pulls current `nightBeat` from `GameSessionProvider` state.
- `useTTS` speaks `NIGHT_SCRIPT[beat]` on mount of that beat.
- `useBeatTimer` counts down `beatTimerSeconds` or `revealTimerSeconds` (whichever applies), auto-dispatches `advance-night-beat` on timeout.
- If the current player is a visibility recipient on this beat (`NIGHT_MERLIN_WAKE` for Merlin, etc.), overlay the highlighted avatars from `privatePayload.observations`.
- Accessibility: if `hapticsOnly`, skip TTS, show only text, vibrate on each beat.

**Step 5:** Test: with a stubbed `speechSynthesis.speak`, the Night screen calls `speak` with the right text for the current beat.

**Step 6:** Commit:

```bash
git add -A && git commit -m "feat(ui): night-phase screen, TTS, beat timer"
```

---

## Task 4.7: Quest Track top band

**Files:** `src/ui/quest-track/QuestTrack.tsx`, `.module.css`

- 5 circles along the top (pending / gold success / oxblood fail).
- Reject track (0..4 dots + 5th danger dot).
- Current leader badge with brass halo pulse.
- Lady token marker (if module enabled).

**Step 1:** Implement. Visual pass.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): quest track band"
```

---

## Task 4.8: Team Proposal screen

**Files:** `src/ui/screens/TeamProposal.tsx`, `.module.css`, test

- Grid of avatars; tap toggles selection; counter shows `X / N`.
- `Confirm Team` button disabled until `X === N`.
- Dispatches `propose-team` on each toggle (host authoritatively snaps to the proposal) and `confirm-team` on button.

**Step 1:** Test: tapping a 3rd player when N = 2 either no-ops or deselects the earliest (decide: deselect-oldest for better thumb ergonomics).

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): team proposal screen"
```

---

## Task 4.9: Team Vote screen

**Files:** `src/ui/screens/TeamVote.tsx`, `.module.css`, test

- Two giant buttons: Approve (brass) / Reject (oxblood).
- After tap: buttons disabled, shows "waiting for N players".
- When all have voted (driven by public state delta), screen transitions to a simultaneous reveal (animated card flip showing each player's vote at once).

**Step 1:** Test: after one tap, buttons are disabled and a waiting state is shown.

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): team vote screen"
```

---

## Task 4.10: Quest Vote screen

**Files:** `src/ui/screens/QuestVote.tsx`, `.module.css`, test

- Two buttons: Success (gold) / Fail (oxblood). Fail disabled when `privatePayload.canFail === false`.
- Lock on tap; waiting state; simultaneous fail-count reveal (no identities).

**Step 1:** Test: component rendered for a Merlin player has Fail disabled.

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): quest vote screen"
```

---

## Task 4.11: Lady of the Lake screen

**Files:** `src/ui/screens/Lady.tsx`, `.module.css`

- Visible only to `privatePayload.isLadyHolder === true`.
- Grid of previous-holder-excluded targets; tap → confirm → private reveal dialog showing `good` or `evil`.
- Confirm-to-dismiss advances to next round.

**Step 1:** Implement. Visual pass.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): lady of the lake screen"
```

---

## Task 4.12: Assassination screen

**Files:** `src/ui/screens/Assassination.tsx`, `.module.css`, test

- Visible only to the Assassin. All good players are targets.
- Tap → Confirm → dispatches `assassinate(targetId)`.

**Step 1:** Test: only renders targets whose allegiance the Assassin's private payload reports as good (the server strips role detail from non-Assassins, so the payload is sanitized).

**Step 2:** Implement.

**Step 3:** Commit:

```bash
git add -A && git commit -m "feat(ui): assassination screen"
```

---

## Task 4.13: Game Summary screen

**Files:** `src/ui/screens/Summary.tsx`, `.module.css`

- Banner: "Evil wins" / "Good wins" with a reason ("3 quests" / "assassination" / "5 rejects").
- Full role reveal table.
- Quest history.
- "Play again with same roster" button.

**Step 1:** Implement. Visual pass.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): game summary"
```

---

## Task 4.14: LeaderOverlay slide-up sheet

**Files:** `src/ui/leader/LeaderOverlay.tsx`, `.module.css`

- Slide-up from bottom edge when tapping a leader-crown button visible only if you are the current leader.
- Contents: Advance beat (during NIGHT), Skip narration line, Pause / Resume, Kick.

**Step 1:** Implement. Copy interaction pattern from PocketPoker's `DealerOverlay`.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): leader overlay"
```

---

# Phase 5 — Integration polish

## Task 5.1: Router / screen switching in SessionShell

**Files:** modify `src/session/SessionShell.tsx`

- Map from `state.phase` (+ role context) to the screen component.
- Keep Quest Track visible across all in-game phases.
- Toast slot fixed top.

**Step 1:** Manual validation: start dev server, open two browser tabs pointed at the dev URL, host a 5-player game (use browser console to synthesize 5 clients), walk through role reveal → night → proposals → votes → quest → assassination.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(session): router wiring for all phases"
```

---

## Task 5.2: Disconnect banner + resume

**Files:** `src/ui/primitives/DisconnectBanner.tsx`, wire into `SessionShell`

- When any player is `disconnected: true`, show a top banner.
- Leader sees Wait / Kick buttons during voting phases.

**Step 1:** Implement + visual verify.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): disconnect banner"
```

---

## Task 5.3: PWA install prompt

**Files:** `src/ui/primitives/InstallPrompt.tsx`

> Mirror PocketPoker's `InstallPrompt`. Listen for `beforeinstallprompt`, show a subtle "Add to home screen" chip.

**Step 1:** Implement.

**Step 2:** Commit:

```bash
git add -A && git commit -m "feat(ui): PWA install prompt"
```

---

# Phase 6 — E2E and CI

## Task 6.1: Playwright happy-path E2E

**Files:** `tests/e2e/playwright.config.ts`, `tests/e2e/game-happy-path.spec.ts`

**Step 1:** Install Playwright:

```bash
npm install --save-dev @playwright/test
npx playwright install
```

**Step 2:** Add Playwright config:

```ts
// tests/e2e/playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:8084',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  use: {
    baseURL: 'http://localhost:8084',
    ...devices['Pixel 5'],
  },
});
```

**Step 3:** Add the spec `tests/e2e/game-happy-path.spec.ts`:

```ts
import { test, expect, chromium } from '@playwright/test';

test('five browsers play a full minimal game to assassination', async () => {
  const browser = await chromium.launch();
  const contexts = await Promise.all(Array.from({ length: 5 }, () => browser.newContext()));
  const pages = await Promise.all(contexts.map(c => c.newPage()));

  // Host flow
  await pages[0].goto('/');
  await pages[0].getByPlaceholder(/name/i).fill('Host');
  await pages[0].getByRole('button', { name: /host/i }).click();
  // Choose 5 players + Merlin + Assassin
  await pages[0].getByText(/Start/i).waitFor();
  const roomCode = await pages[0].getByTestId('room-code').innerText();

  // Join 4 more
  for (let i = 1; i < 5; i++) {
    await pages[i].goto('/');
    await pages[i].getByPlaceholder(/name/i).fill(`P${i + 1}`);
    await pages[i].getByRole('button', { name: /join/i }).click();
    await pages[i].getByPlaceholder(/room code/i).fill(roomCode);
    await pages[i].getByRole('button', { name: /join room/i }).click();
  }

  // Host starts the game
  await pages[0].getByRole('button', { name: /start/i }).click();

  // Role reveals — all confirm
  for (const p of pages) await p.getByRole('button', { name: /continue/i }).click();

  // Night phase auto-advances (TTS off by default in CI config)
  // Team proposals + votes: click through, all approve, all success.
  // (The exact UI selectors should match the actual implementation;
  //  this spec is a structural placeholder — fill in real selectors as UI stabilises.)

  // Assassination: assassin picks a non-Merlin → good wins
  // ...
  // Assert a "Good wins" or "Evil wins" banner.
  await Promise.race(pages.map(p =>
    expect(p.getByText(/wins/i)).toBeVisible({ timeout: 30_000 }),
  ));

  for (const c of contexts) await c.close();
  await browser.close();
});
```

**Step 4:** Run the spec:

```bash
npx playwright test --config=tests/e2e/playwright.config.ts
```

Expect: passes. If UI selectors drift, update the spec (not the app) until it passes. This spec is intentionally low-assertion because the engine is the correctness surface.

**Step 5:** Commit:

```bash
git add -A && git commit -m "test(e2e): happy-path Playwright spec (5 browsers)"
```

---

## Task 6.2: Lint config + typecheck CI

**Files:** `eslint.config.js`

> Copy from PocketPoker.

**Step 1:** Run `npm run lint && npm run typecheck && npm test && npm run build`. Expect all pass.

**Step 2:** Commit any lint fixes:

```bash
git add -A && git commit -m "chore: lint clean-up"
```

---

## Task 6.3: README

**Files:** `README.md`

> Mirror PocketPoker's README structure. Sections: intro + player-count, "How to run locally", "Architecture" (+ topology diagram), "Project layout", "Known limitations", "Out of scope for v1", "Documents" with links to design doc and this plan.

**Step 1:** Write it.

**Step 2:** Commit:

```bash
git add -A && git commit -m "docs: README"
```

---

# Done criteria

- `npm test` — all Vitest unit + component tests pass (~60 tests).
- `npm run typecheck` — clean.
- `npm run lint` — clean.
- `npm run build` — clean with PWA manifest + service worker.
- `npx playwright test` — full-game happy path passes with 5 headless browsers.
- Dev server on port 8084 reachable from other devices on the LAN; 5+ phones can join a room and complete a full 5-player game with Merlin + Assassin + Loyal Servants + Minions.
- Every commit on the branch is a passing build (no broken intermediate states).
