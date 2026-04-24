#!/usr/bin/env node
/**
 * Generates Tier-1 placeholder SVG fronts for all 9 PocketAvalon plot cards.
 *
 * Layout: 240×336 viewBox (≈3:4.2 aspect)
 *   - Upper ~60% (0–200): art scene
 *   - Title band (200–236): white serif text on dark bar
 *   - Rule text (236–314): cream text on midnight
 *   - Bottom strip (314–336): category/pip
 *
 * Art language: cubist/geometric medieval-fantasy, same palette as portraits.
 *
 * Usage: node scripts/generate-plot-card-fronts.mjs [--dry-run]
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'public', 'cards', 'plot');

const DRY_RUN = process.argv.includes('--dry-run');

const W = 240, H = 336;
const ART_H = 200;      // art zone height
const TITLE_Y = 200;    // title band starts
const TITLE_H = 36;
const RULE_Y = 236;
const RULE_H = 78;
const STRIP_Y = 314;

// Palette
const P = {
  gold:        '#B8922E',
  goldLight:   '#D4A843',
  crimson:     '#7A1C1E',
  crimsonMid:  '#A93431',
  teal:        '#468E8E',
  tealLight:   '#5AA068',
  midnight:    '#0B1A2E',
  midnightMid: '#1E3048',
  cream:       '#F3E6C8',
  creamDark:   '#E8D4A8',
  white:       '#FFFFFF',
};

/**
 * Card definitions — one per plot card.
 * Fields:
 *   slug        — output filename
 *   title       — display title
 *   rules       — one-line rule text (≤ 90 chars)
 *   primary     — dominant art color
 *   secondary   — accent art color
 *   artFn       — function(W, ART_H, P) → SVG string for the art zone
 */
const CARDS = [
  {
    slug: 'restore-your-honor',
    title: 'Restore Your Honor',
    rules: 'Take one plot card from another player\'s hand into your own.',
    primary: P.gold,
    secondary: P.teal,
    artFn: artRestoreHonor,
  },
  {
    slug: 'ambush',
    title: 'Ambush',
    rules: 'Secretly look at one quest vote before it is revealed.',
    primary: P.midnight,
    secondary: P.crimsonMid,
    artFn: artAmbush,
  },
  {
    slug: 'charge',
    title: 'Charge',
    rules: 'Your team vote is revealed publicly before all others this round.',
    primary: P.crimsonMid,
    secondary: P.gold,
    artFn: artCharge,
  },
  {
    slug: 'lead-to-victory',
    title: 'Lead to Victory',
    rules: 'You become the leader for this round\'s team proposal.',
    primary: P.gold,
    secondary: P.teal,
    artFn: artLeadToVictory,
  },
  {
    slug: 'show-your-true-nature',
    title: 'Show Your True Nature',
    rules: 'Reveal your allegiance privately to a player of your choice.',
    primary: P.teal,
    secondary: P.gold,
    artFn: artShowTrueNature,
  },
  {
    slug: 'show-your-strength',
    title: 'Show Your Strength',
    rules: 'Display your role sigil to one player. They see your true allegiance.',
    primary: P.gold,
    secondary: P.tealLight,
    artFn: artShowStrength,
  },
  {
    slug: 'the-king-returns',
    title: 'The King Returns',
    rules: 'Flip the current team vote result from approved to rejected.',
    primary: P.crimson,
    secondary: P.midnightMid,
    artFn: artKingReturns,
  },
  {
    slug: 'we-found-you',
    title: 'We Found You',
    rules: 'The target\'s next quest vote card is placed face-up for all to see.',
    primary: P.crimsonMid,
    secondary: P.gold,
    artFn: artWeFoundYou,
  },
  {
    slug: 'are-you-the-one',
    title: 'Are You the One?',
    rules: 'An adjacent player must privately reveal their allegiance to you.',
    primary: P.midnight,
    secondary: P.gold,
    artFn: artAreYouTheOne,
  },
];

// ── Art scene functions ────────────────────────────────────────────────────────
// Each receives (W, ART_H, P) and returns an SVG string for the art zone only.
// Coordinate system: 0,0 = top-left of art zone, W×ART_H bounds.

function artRestoreHonor(w, h, p) {
  // Two hands meeting in the center passing a card shape; gold/teal palette
  const cx = w / 2;
  return `
  <!-- BG gradient: teal top, midnight bottom -->
  <defs>
    <linearGradient id="rh-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.teal}"/>
      <stop offset="100%" stop-color="${p.midnight}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#rh-bg)"/>

  <!-- Background geometric planes -->
  <polygon points="0,0 ${w * 0.6},0 0,${h * 0.4}" fill="${p.tealLight}" opacity="0.15"/>
  <polygon points="${w},${h} ${w * 0.4},${h} ${w},${h * 0.6}" fill="${p.goldLight}" opacity="0.12"/>

  <!-- Left hand (angular geometric) reaching from left -->
  <polygon points="10,${h * 0.55} 30,${h * 0.45} 90,${h * 0.5} 80,${h * 0.65}" fill="${p.creamDark}" opacity="0.85"/>
  <!-- Fingers suggestion -->
  <polygon points="80,${h * 0.52} 95,${h * 0.44} 100,${h * 0.5} 88,${h * 0.56}" fill="${p.cream}"/>
  <polygon points="85,${h * 0.48} 100,${h * 0.42} 104,${h * 0.48} 92,${h * 0.54}" fill="${p.creamDark}"/>

  <!-- Right hand reaching from right -->
  <polygon points="${w - 10},${h * 0.55} ${w - 30},${h * 0.45} ${w - 90},${h * 0.5} ${w - 80},${h * 0.65}" fill="${p.creamDark}" opacity="0.85"/>
  <polygon points="${w - 80},${h * 0.52} ${w - 95},${h * 0.44} ${w - 100},${h * 0.5} ${w - 88},${h * 0.56}" fill="${p.cream}"/>

  <!-- Card shape in center (the honor card being passed) -->
  <rect x="${cx - 18}" y="${h * 0.3}" width="36" height="50" rx="4" fill="${p.goldLight}"/>
  <rect x="${cx - 14}" y="${h * 0.34}" width="28" height="42" rx="2" fill="${p.midnight}"/>
  <!-- Griffin mark on card -->
  <polygon points="${cx},${h * 0.38} ${cx + 8},${h * 0.44} ${cx},${h * 0.56} ${cx - 8},${h * 0.44}" fill="${p.goldLight}" opacity="0.8"/>

  <!-- Gold arc overhead -->
  <path d="M ${cx - 50} ${h * 0.25} Q ${cx} ${h * 0.08} ${cx + 50} ${h * 0.25}"
    fill="none" stroke="${p.goldLight}" stroke-width="2" opacity="0.6"/>`;
}

function artAmbush(w, h, p) {
  // Mask + eye peering through dark curtain; midnight/crimson
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="amb-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.midnight}"/>
      <stop offset="100%" stop-color="${p.crimson}"/>
    </linearGradient>
    <radialGradient id="eye-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${p.crimsonMid}" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="${p.midnight}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#amb-bg)"/>

  <!-- Dark curtain panels -->
  <polygon points="0,0 ${w * 0.52},0 ${w * 0.44},${h} 0,${h}" fill="${p.midnight}" opacity="0.85"/>
  <polygon points="${w},0 ${w * 0.48},0 ${w * 0.56},${h} ${w},${h}" fill="${p.midnightMid}" opacity="0.85"/>

  <!-- Gap of light between curtains (crimson torchlight) -->
  <polygon points="${w * 0.44},0 ${w * 0.56},0 ${w * 0.6},${h} ${w * 0.4},${h}"
    fill="${p.crimsonMid}" opacity="0.3"/>

  <!-- Mask (angular geometric face shape) -->
  <polygon points="${cx - 30},${h * 0.2} ${cx + 30},${h * 0.2} ${cx + 35},${h * 0.55} ${cx},${h * 0.65} ${cx - 35},${h * 0.55}"
    fill="${p.midnight}"/>
  <rect x="${cx - 32}" y="${h * 0.18}" width="64" height="6" rx="2" fill="${p.crimsonMid}"/>

  <!-- Eye holes in mask -->
  <ellipse cx="${cx - 12}" cy="${h * 0.35}" rx="9" ry="7" fill="${p.midnight}"/>
  <ellipse cx="${cx + 12}" cy="${h * 0.35}" rx="9" ry="7" fill="${p.midnight}"/>

  <!-- One glowing eye peering through (right hole lit) -->
  <ellipse cx="${cx + 12}" cy="${h * 0.35}" rx="6" ry="5" fill="url(#eye-glow)"/>
  <ellipse cx="${cx + 12}" cy="${h * 0.35}" rx="3" ry="3" fill="${p.crimsonMid}"/>
  <ellipse cx="${cx + 12}" cy="${h * 0.35}" rx="1.5" ry="1.5" fill="${p.goldLight}"/>

  <!-- Mask ornamental lines -->
  <line x1="${cx - 28}" y1="${h * 0.48}" x2="${cx + 28}" y2="${h * 0.48}"
    stroke="${p.crimsonMid}" stroke-width="1" opacity="0.5"/>
  <polygon points="${cx - 8},${h * 0.52} ${cx + 8},${h * 0.52} ${cx},${h * 0.6}"
    fill="${p.crimsonMid}" opacity="0.4"/>`;
}

function artCharge(w, h, p) {
  // Knight's horn + raised banner; crimson/gold; diagonal energy
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="chg-bg" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0%" stop-color="${p.crimson}"/>
      <stop offset="100%" stop-color="${p.midnightMid}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#chg-bg)"/>

  <!-- Diagonal sweep lines (motion/charge) -->
  <g opacity="0.15" stroke="${p.goldLight}" stroke-width="2">
    <line x1="-20" y1="${h}" x2="${w * 0.6}" y2="0"/>
    <line x1="10" y1="${h}" x2="${w * 0.8}" y2="0"/>
    <line x1="40" y1="${h}" x2="${w}" y2="${h * 0.1}"/>
  </g>

  <!-- Raised banner pole (diagonal) -->
  <line x1="${w * 0.3}" y1="${h * 0.8}" x2="${w * 0.65}" y2="${h * 0.05}"
    stroke="${p.gold}" stroke-width="5" stroke-linecap="round"/>

  <!-- Banner flag (angular parallelogram) -->
  <polygon points="${w * 0.55},${h * 0.08} ${w * 0.9},${h * 0.16} ${w * 0.82},${h * 0.38} ${w * 0.48},${h * 0.3}"
    fill="${p.crimsonMid}"/>
  <!-- Banner stripes -->
  <line x1="${w * 0.55}" y1="${h * 0.17}" x2="${w * 0.87}" y2="${h * 0.25}"
    stroke="${p.goldLight}" stroke-width="3" opacity="0.7"/>
  <line x1="${w * 0.52}" y1="${h * 0.26}" x2="${w * 0.84}" y2="${h * 0.34}"
    stroke="${p.goldLight}" stroke-width="2" opacity="0.5"/>

  <!-- Bugle/horn (curved tube shape) -->
  <path d="M ${w * 0.15} ${h * 0.6} Q ${w * 0.25} ${h * 0.4} ${w * 0.45} ${h * 0.45}"
    fill="none" stroke="${p.goldLight}" stroke-width="8" stroke-linecap="round"/>
  <ellipse cx="${w * 0.15}" cy="${h * 0.6}" rx="10" ry="7" fill="${p.goldLight}"/>
  <!-- Sound waves from horn -->
  <path d="M ${w * 0.48} ${h * 0.42} Q ${w * 0.55} ${h * 0.35} ${w * 0.48} ${h * 0.28}"
    fill="none" stroke="${p.goldLight}" stroke-width="2" opacity="0.5"/>
  <path d="M ${w * 0.52} ${h * 0.44} Q ${w * 0.62} ${h * 0.35} ${w * 0.52} ${h * 0.26}"
    fill="none" stroke="${p.goldLight}" stroke-width="1.5" opacity="0.35"/>

  <!-- Fist holding pole -->
  <polygon points="${w * 0.28},${h * 0.72} ${w * 0.38},${h * 0.68} ${w * 0.35},${h * 0.82} ${w * 0.25},${h * 0.86}"
    fill="${p.creamDark}"/>`;
}

function artLeadToVictory(w, h, p) {
  // Crown transferring between two pairs of hands; gold/teal
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="ltv-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.teal}"/>
      <stop offset="100%" stop-color="${p.midnight}"/>
    </linearGradient>
    <radialGradient id="crown-glow" cx="50%" cy="40%" r="35%">
      <stop offset="0%" stop-color="${p.goldLight}" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="${p.midnight}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#ltv-bg)"/>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#crown-glow)"/>

  <!-- Geometric background diamond pattern -->
  <polygon points="${cx},${h * 0.05} ${w * 0.9},${h * 0.45} ${cx},${h * 0.85} ${w * 0.1},${h * 0.45}"
    fill="none" stroke="${p.tealLight}" stroke-width="1" opacity="0.2"/>

  <!-- Left open hand (receiving) -->
  <polygon points="20,${h * 0.7} 55,${h * 0.62} 70,${h * 0.72} 55,${h * 0.82}" fill="${p.creamDark}" opacity="0.8"/>
  <polygon points="35,${h * 0.6} 55,${h * 0.52} 62,${h * 0.62} 48,${h * 0.68}" fill="${p.cream}"/>
  <polygon points="45,${h * 0.56} 62,${h * 0.5} 68,${h * 0.58} 55,${h * 0.64}" fill="${p.creamDark}"/>

  <!-- Right hand (giving, tilted) -->
  <polygon points="${w - 20},${h * 0.65} ${w - 55},${h * 0.57} ${w - 70},${h * 0.67} ${w - 55},${h * 0.77}"
    fill="${p.creamDark}" opacity="0.8"/>
  <polygon points="${w - 35},${h * 0.55} ${w - 55},${h * 0.47} ${w - 62},${h * 0.57} ${w - 48},${h * 0.63}"
    fill="${p.cream}"/>

  <!-- Crown in center, mid-transfer -->
  <!-- Base band -->
  <rect x="${cx - 28}" y="${h * 0.44}" width="56" height="12" rx="2" fill="${p.goldLight}"/>
  <!-- Three crown points -->
  <polygon points="${cx - 20},${h * 0.44} ${cx - 14},${h * 0.24} ${cx - 8},${h * 0.44}" fill="${p.goldLight}"/>
  <polygon points="${cx - 4},${h * 0.44} ${cx + 2},${h * 0.2} ${cx + 8},${h * 0.44}" fill="${p.gold}"/>
  <polygon points="${cx + 8},${h * 0.44} ${cx + 14},${h * 0.24} ${cx + 20},${h * 0.44}" fill="${p.goldLight}"/>
  <!-- Gem on center point -->
  <circle cx="${cx + 2}" cy="${h * 0.26}" r="4" fill="${p.tealLight}"/>

  <!-- Transfer arc (arrow suggestion) -->
  <path d="M ${cx + 30} ${h * 0.55} Q ${cx + 20} ${h * 0.72} ${cx} ${h * 0.7}"
    fill="none" stroke="${p.goldLight}" stroke-width="2" stroke-dasharray="4,3" opacity="0.6"/>`;
}

function artShowTrueNature(w, h, p) {
  // Unmasking figure: half-mask being peeled away revealing a different face; teal/gold
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="stn-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.teal}"/>
      <stop offset="100%" stop-color="${p.midnightMid}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#stn-bg)"/>

  <!-- Geometric planes -->
  <polygon points="0,0 ${w * 0.55},0 0,${h * 0.55}" fill="${p.tealLight}" opacity="0.1"/>
  <polygon points="${w},${h} ${w * 0.45},${h} ${w},${h * 0.45}" fill="${p.gold}" opacity="0.08"/>

  <!-- True face (left side) — teal/good -->
  <polygon points="${cx - 40},${h * 0.15} ${cx},${h * 0.15} ${cx},${h * 0.72} ${cx - 40},${h * 0.72}"
    fill="${p.teal}" opacity="0.25"/>
  <!-- Face planes left -->
  <polygon points="${cx - 32},${h * 0.2} ${cx},${h * 0.2} ${cx},${h * 0.48} ${cx - 28},${h * 0.48}"
    fill="${p.cream}"/>
  <!-- Eye left -->
  <ellipse cx="${cx - 16}" cy="${h * 0.32}" rx="7" ry="5" fill="${p.midnight}"/>
  <ellipse cx="${cx - 16}" cy="${h * 0.32}" rx="3" ry="3" fill="${p.teal}"/>

  <!-- Mask (right side, half peeled off) — crimson/evil angle -->
  <!-- Mask face shape, tilted/peeling -->
  <polygon points="${cx},${h * 0.12} ${cx + 38},${h * 0.18} ${cx + 42},${h * 0.7} ${cx},${h * 0.72}"
    fill="${p.crimson}" opacity="0.8"/>
  <!-- Mask eye hole -->
  <ellipse cx="${cx + 20}" cy="${h * 0.33}" rx="8" ry="6" fill="${p.midnight}" opacity="0.8"/>
  <!-- Mask ornament -->
  <line x1="${cx + 4}" y1="${h * 0.5}" x2="${cx + 38}" y2="${h * 0.52}"
    stroke="${p.crimsonMid}" stroke-width="2" opacity="0.6"/>
  <polygon points="${cx + 14},${h * 0.58} ${cx + 26},${h * 0.58} ${cx + 20},${h * 0.66}"
    fill="${p.crimsonMid}" opacity="0.5"/>

  <!-- Peeling edge (diagonal bright line) -->
  <line x1="${cx}" y1="${h * 0.12}" x2="${cx}" y2="${h * 0.72}"
    stroke="${p.goldLight}" stroke-width="3"/>
  <polygon points="${cx - 4},${h * 0.12} ${cx + 8},${h * 0.18} ${cx + 6},${h * 0.3} ${cx - 2},${h * 0.26}"
    fill="${p.goldLight}" opacity="0.5"/>

  <!-- Hand pulling mask -->
  <polygon points="${cx + 30},${h * 0.1} ${cx + 52},${h * 0.05} ${cx + 58},${h * 0.18} ${cx + 36},${h * 0.22}"
    fill="${p.creamDark}"/>`;
}

function artShowStrength(w, h, p) {
  // Figure raising a glowing sigil aloft; gold/teal; triumphant
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="ss-bg" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="${p.midnight}"/>
      <stop offset="100%" stop-color="${p.teal}"/>
    </linearGradient>
    <radialGradient id="sigil-glow" cx="50%" cy="20%" r="30%">
      <stop offset="0%" stop-color="${p.goldLight}" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="${p.teal}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#ss-bg)"/>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#sigil-glow)"/>

  <!-- Radiating light lines from raised sigil -->
  <g opacity="0.2" stroke="${p.goldLight}" stroke-width="1.5">
    <line x1="${cx}" y1="${h * 0.12}" x2="${cx - 60}" y2="${h * 0.4}"/>
    <line x1="${cx}" y1="${h * 0.12}" x2="${cx + 60}" y2="${h * 0.4}"/>
    <line x1="${cx}" y1="${h * 0.12}" x2="${cx - 40}" y2="0"/>
    <line x1="${cx}" y1="${h * 0.12}" x2="${cx + 40}" y2="0"/>
    <line x1="${cx}" y1="${h * 0.12}" x2="${cx}" y2="0"/>
  </g>

  <!-- Sigil (hexagonal seal held aloft) -->
  <polygon points="${cx},${h * 0.04} ${cx + 18},${h * 0.11} ${cx + 18},${h * 0.22} ${cx},${h * 0.28} ${cx - 18},${h * 0.22} ${cx - 18},${h * 0.11}"
    fill="${p.goldLight}" opacity="0.95"/>
  <polygon points="${cx},${h * 0.08} ${cx + 13},${h * 0.13} ${cx + 13},${h * 0.2} ${cx},${h * 0.24} ${cx - 13},${h * 0.2} ${cx - 13},${h * 0.13}"
    fill="${p.midnight}"/>
  <!-- Griffin mark in sigil -->
  <polygon points="${cx},${h * 0.1} ${cx + 6},${h * 0.14} ${cx},${h * 0.22} ${cx - 6},${h * 0.14}"
    fill="${p.goldLight}"/>

  <!-- Arm raised up (geometric) -->
  <polygon points="${cx - 8},${h * 0.28} ${cx + 8},${h * 0.28} ${cx + 12},${h * 0.55} ${cx - 12},${h * 0.55}"
    fill="${p.creamDark}"/>

  <!-- Torso + shoulders (heroic stance) -->
  <polygon points="${cx - 35},${h * 0.5} ${cx + 35},${h * 0.5} ${cx + 28},${h * 0.78} ${cx - 28},${h * 0.78}"
    fill="${p.teal}" opacity="0.85"/>
  <polygon points="${cx - 55},${h * 0.48} ${cx - 35},${h * 0.44} ${cx - 28},${h * 0.65} ${cx - 48},${h * 0.68}"
    fill="${p.tealLight}" opacity="0.7"/>
  <polygon points="${cx + 55},${h * 0.48} ${cx + 35},${h * 0.44} ${cx + 28},${h * 0.65} ${cx + 48},${h * 0.68}"
    fill="${p.tealLight}" opacity="0.7"/>
  <!-- Chest emblem -->
  <polygon points="${cx},${h * 0.55} ${cx + 8},${h * 0.6} ${cx},${h * 0.68} ${cx - 8},${h * 0.6}"
    fill="${p.goldLight}" opacity="0.7"/>`;
}

function artKingReturns(w, h, p) {
  // Crown on throne + rejected scroll unfurling; crimson/midnight
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="kr-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.crimson}"/>
      <stop offset="100%" stop-color="${p.midnight}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#kr-bg)"/>

  <!-- Throne silhouette (angular back) -->
  <polygon points="${cx - 50},${h * 0.85} ${cx - 50},${h * 0.1} ${cx - 38},${h * 0.08} ${cx - 38},${h * 0.82}"
    fill="${p.midnightMid}" opacity="0.9"/>
  <polygon points="${cx + 50},${h * 0.85} ${cx + 50},${h * 0.1} ${cx + 38},${h * 0.08} ${cx + 38},${h * 0.82}"
    fill="${p.midnightMid}" opacity="0.9"/>
  <rect x="${cx - 50}" y="${h * 0.8}" width="100" height="12" rx="2" fill="${p.midnight}"/>
  <!-- Throne seat -->
  <rect x="${cx - 44}" y="${h * 0.54}" width="88" height="10" rx="2" fill="${p.midnightMid}"/>

  <!-- Crown on top center of throne back -->
  <!-- Crown base -->
  <rect x="${cx - 22}" y="${h * 0.2}" width="44" height="10" rx="2" fill="${p.goldLight}"/>
  <!-- Three points -->
  <polygon points="${cx - 16},${h * 0.2} ${cx - 10},${h * 0.06} ${cx - 4},${h * 0.2}" fill="${p.goldLight}"/>
  <polygon points="${cx - 2},${h * 0.2} ${cx + 4},${h * 0.04} ${cx + 10},${h * 0.2}" fill="${p.gold}"/>
  <polygon points="${cx + 4},${h * 0.2} ${cx + 10},${h * 0.06} ${cx + 16},${h * 0.2}" fill="${p.goldLight}"/>
  <!-- Crown gems -->
  <circle cx="${cx + 4}" cy="${h * 0.07}" r="3" fill="${p.crimsonMid}"/>
  <circle cx="${cx - 10}" cy="${h * 0.1}" r="2" fill="${p.tealLight}"/>

  <!-- Rejected scroll diagonal across the scene -->
  <polygon points="${w * 0.05},${h * 0.42} ${w * 0.95},${h * 0.58} ${w * 0.95},${h * 0.68} ${w * 0.05},${h * 0.52}"
    fill="${p.creamDark}" opacity="0.9"/>
  <!-- Scroll end curls -->
  <ellipse cx="${w * 0.05}" cy="${h * 0.47}" rx="6" ry="5" fill="${p.creamDark}"/>
  <ellipse cx="${w * 0.95}" cy="${h * 0.63}" rx="6" ry="5" fill="${p.creamDark}"/>
  <!-- Red X across scroll (rejected) -->
  <line x1="${w * 0.15}" y1="${h * 0.44}" x2="${w * 0.85}" y2="${h * 0.66}"
    stroke="${p.crimsonMid}" stroke-width="4" stroke-linecap="round" opacity="0.9"/>
  <line x1="${w * 0.85}" y1="${h * 0.44}" x2="${w * 0.15}" y2="${h * 0.66}"
    stroke="${p.crimsonMid}" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`;
}

function artWeFoundYou(w, h, p) {
  // Pointing finger in torchlight; crimson dramatic
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="wfy-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.midnight}"/>
      <stop offset="100%" stop-color="${p.crimson}"/>
    </linearGradient>
    <radialGradient id="torch-glow" cx="80%" cy="20%" r="50%">
      <stop offset="0%" stop-color="${p.goldLight}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${p.crimson}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#wfy-bg)"/>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#torch-glow)"/>

  <!-- Torch (top right) -->
  <!-- Handle -->
  <rect x="${w * 0.75}" y="${h * 0.14}" width="8" height="30" rx="2" fill="${p.gold}"/>
  <!-- Flame -->
  <polygon points="${w * 0.74},${h * 0.14} ${w * 0.85},${h * 0.06} ${w * 0.82},${h * 0.16} ${w * 0.88},${h * 0.08} ${w * 0.84},${h * 0.18}"
    fill="${p.goldLight}" opacity="0.9"/>
  <polygon points="${w * 0.76},${h * 0.14} ${w * 0.82},${h * 0.07} ${w * 0.8},${h * 0.16}"
    fill="${p.cream}" opacity="0.7"/>

  <!-- Pointing arm from left side -->
  <!-- Upper arm -->
  <polygon points="0,${h * 0.45} ${w * 0.3},${h * 0.38} ${w * 0.32},${h * 0.5} ${w * 0.02},${h * 0.57}"
    fill="${p.midnightMid}"/>
  <!-- Forearm -->
  <polygon points="${w * 0.28},${h * 0.38} ${w * 0.62},${h * 0.44} ${w * 0.62},${h * 0.52} ${w * 0.3},${h * 0.5}"
    fill="${p.creamDark}"/>
  <!-- Pointing finger extended -->
  <polygon points="${w * 0.6},${h * 0.44} ${w * 0.88},${h * 0.4} ${w * 0.88},${h * 0.46} ${w * 0.6},${h * 0.5}"
    fill="${p.cream}"/>
  <!-- Other fingers folded (suggestion) -->
  <polygon points="${w * 0.58},${h * 0.5} ${w * 0.72},${h * 0.54} ${w * 0.68},${h * 0.58} ${w * 0.56},${h * 0.54}"
    fill="${p.creamDark}"/>
  <polygon points="${w * 0.54},${h * 0.52} ${w * 0.66},${h * 0.58} ${w * 0.62},${h * 0.62} ${w * 0.52},${h * 0.56}"
    fill="${p.creamDark}"/>

  <!-- Target figure shadow (what the finger points at) -->
  <ellipse cx="${w * 0.9}" cy="${h * 0.7}" rx="14" ry="22" fill="${p.midnight}" opacity="0.7"/>
  <polygon points="${w * 0.84},${h * 0.5} ${w * 0.96},${h * 0.5} ${w * 0.92},${h * 0.66} ${w * 0.88},${h * 0.66}"
    fill="${p.midnight}" opacity="0.7"/>`;
}

function artAreYouTheOne(w, h, p) {
  // Two figures facing off; each holding a glowing sigil half gold half crimson
  const cx = w / 2;
  return `
  <defs>
    <linearGradient id="ayto-bg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${p.teal}"/>
      <stop offset="50%" stop-color="${p.midnight}"/>
      <stop offset="100%" stop-color="${p.crimson}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#ayto-bg)"/>

  <!-- Dividing line (center) -->
  <line x1="${cx}" y1="0" x2="${cx}" y2="${h}"
    stroke="${p.goldLight}" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6,4"/>

  <!-- Left figure (good tones, teal) -->
  <!-- Torso -->
  <polygon points="${w * 0.08},${h * 0.45} ${w * 0.38},${h * 0.45} ${w * 0.34},${h * 0.78} ${w * 0.12},${h * 0.78}"
    fill="${p.teal}" opacity="0.85"/>
  <!-- Left shoulder -->
  <polygon points="${w * 0.04},${h * 0.42} ${w * 0.14},${h * 0.38} ${w * 0.12},${h * 0.55} ${w * 0.04},${h * 0.58}"
    fill="${p.tealLight}"/>
  <!-- Left head (simple helm) -->
  <polygon points="${w * 0.14},${h * 0.18} ${w * 0.32},${h * 0.18} ${w * 0.34},${h * 0.42} ${w * 0.12},${h * 0.42}"
    fill="${p.teal}"/>
  <polygon points="${w * 0.14},${h * 0.18} ${w * 0.23},${h * 0.1} ${w * 0.32},${h * 0.18}"
    fill="${p.goldLight}" opacity="0.6"/>
  <!-- Left arm extended toward center -->
  <polygon points="${w * 0.34},${h * 0.5} ${cx - 5},${h * 0.44} ${cx - 5},${h * 0.52} ${w * 0.36},${h * 0.58}"
    fill="${p.creamDark}"/>
  <!-- Left sigil (gold) -->
  <polygon points="${cx - 6},${h * 0.36} ${cx + 4},${h * 0.42} ${cx + 4},${h * 0.56} ${cx - 6},${h * 0.62} ${cx - 16},${h * 0.56} ${cx - 16},${h * 0.42}"
    fill="${p.goldLight}" opacity="0.9"/>
  <polygon points="${cx - 6},${h * 0.4} ${cx + 1},${h * 0.45} ${cx + 1},${h * 0.53} ${cx - 6},${h * 0.57} ${cx - 13},${h * 0.53} ${cx - 13},${h * 0.45}"
    fill="${p.midnight}"/>

  <!-- Right figure (evil tones, crimson) -->
  <!-- Torso -->
  <polygon points="${w * 0.62},${h * 0.45} ${w * 0.92},${h * 0.45} ${w * 0.88},${h * 0.78} ${w * 0.66},${h * 0.78}"
    fill="${p.crimson}" opacity="0.85"/>
  <!-- Right shoulder -->
  <polygon points="${w * 0.96},${h * 0.42} ${w * 0.86},${h * 0.38} ${w * 0.88},${h * 0.55} ${w * 0.96},${h * 0.58}"
    fill="${p.crimsonMid}"/>
  <!-- Right head -->
  <polygon points="${w * 0.68},${h * 0.18} ${w * 0.86},${h * 0.18} ${w * 0.88},${h * 0.42} ${w * 0.66},${h * 0.42}"
    fill="${p.crimson}"/>
  <polygon points="${w * 0.68},${h * 0.18} ${w * 0.77},${h * 0.1} ${w * 0.86},${h * 0.18}"
    fill="${p.gold}" opacity="0.5"/>
  <!-- Right arm extended toward center -->
  <polygon points="${w * 0.66},${h * 0.5} ${cx + 6},${h * 0.44} ${cx + 6},${h * 0.52} ${w * 0.64},${h * 0.58}"
    fill="${p.creamDark}"/>
  <!-- Right sigil (crimson) -->
  <polygon points="${cx + 6},${h * 0.36} ${cx + 16},${h * 0.42} ${cx + 16},${h * 0.56} ${cx + 6},${h * 0.62} ${cx - 4},${h * 0.56} ${cx - 4},${h * 0.42}"
    fill="${p.crimsonMid}" opacity="0.9"/>
  <polygon points="${cx + 6},${h * 0.4} ${cx + 13},${h * 0.45} ${cx + 13},${h * 0.53} ${cx + 6},${h * 0.57} ${cx - 1},${h * 0.53} ${cx - 1},${h * 0.45}"
    fill="${p.midnight}"/>`;
}

// ── SVG wrapper ───────────────────────────────────────────────────────────────

function generatePlotCard(card) {
  const { title, rules, primary, secondary, artFn } = card;
  const artSvg = artFn(W, ART_H, P);

  // Wrap rule text at ~38 chars per line
  const words = rules.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (test.length > 38 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const ruleFontSize = 11;
  const ruleLineH = 14;
  const ruleStartY = RULE_Y + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${title} plot card">
  <title>${title}</title>

  <!-- Art zone (0 – ${ART_H}) -->
  <g clip-path="url(#art-clip)">
    <defs>
      <clipPath id="art-clip">
        <rect x="0" y="0" width="${W}" height="${ART_H}"/>
      </clipPath>
    </defs>
    ${artSvg}
  </g>

  <!-- Title band (${TITLE_Y} – ${TITLE_Y + TITLE_H}) -->
  <rect x="0" y="${TITLE_Y}" width="${W}" height="${TITLE_H}" fill="${primary}"/>
  <rect x="0" y="${TITLE_Y}" width="${W}" height="2" fill="${secondary}" opacity="0.7"/>
  <rect x="0" y="${TITLE_Y + TITLE_H - 2}" width="${W}" height="2" fill="${secondary}" opacity="0.4"/>
  <text
    x="${W / 2}" y="${TITLE_Y + 23}"
    font-family="Georgia,'Times New Roman',serif"
    font-size="${title.length > 20 ? 12 : 14}"
    font-weight="bold"
    fill="${P.white}"
    text-anchor="middle"
    letter-spacing="0.5"
  >${title.toUpperCase()}</text>

  <!-- Rule text zone (${RULE_Y} – ${RULE_Y + RULE_H}) -->
  <rect x="0" y="${RULE_Y}" width="${W}" height="${RULE_H}" fill="${P.midnight}"/>
  ${lines.map((l, i) =>
    `<text x="${W / 2}" y="${ruleStartY + i * ruleLineH}"
      font-family="Georgia,'Times New Roman',serif"
      font-size="${ruleFontSize}"
      fill="${P.cream}"
      text-anchor="middle"
    >${l}</text>`
  ).join('\n  ')}

  <!-- Bottom strip -->
  <rect x="0" y="${STRIP_Y}" width="${W}" height="${H - STRIP_Y}" fill="${secondary}" opacity="0.7"/>
  <text x="${W / 2}" y="${STRIP_Y + 15}"
    font-family="Georgia,serif" font-size="9" font-weight="bold"
    fill="${P.white}" text-anchor="middle" letter-spacing="2"
    opacity="0.85"
  >PLOT CARD</text>

  <!-- Outer border -->
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="5" fill="none" stroke="${secondary}" stroke-width="1.5" opacity="0.6"/>
</svg>`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const card of CARDS) {
  const svg = generatePlotCard(card);
  const outPath = join(OUT_DIR, `${card.slug}.svg`);

  if (DRY_RUN) {
    console.log(`[dry-run] Would write ${outPath} (${svg.length} bytes)`);
  } else {
    writeFileSync(outPath, svg, 'utf8');
    console.log(`Wrote ${outPath}`);
  }
  count++;
}

console.log(`\n${DRY_RUN ? '[dry-run] ' : ''}Done — ${count} plot-card SVGs${DRY_RUN ? ' (not written)' : ' written to public/cards/plot/'}.`);
