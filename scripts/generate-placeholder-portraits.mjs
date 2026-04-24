#!/usr/bin/env node
/**
 * Generates Tier-1 placeholder SVG portraits for every role in PocketAvalon.
 *
 * Each portrait is ~200×270 viewBox, ≤ 3 kB gzipped.
 * Art language: cubist/geometric medieval-fantasy, flat geometric planes, limited palette.
 *
 * Palette:
 *   gold:     #B8922E / #D4A843
 *   crimson:  #7A1C1E / #A93431
 *   teal:     #468E8E / #5AA068
 *   midnight: #0B1A2E / #1E3048
 *   cream:    #F3E6C8
 *
 * Usage: node scripts/generate-placeholder-portraits.mjs [--dry-run]
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'public', 'cards', 'portraits');

const DRY_RUN = process.argv.includes('--dry-run');

// Palette constants
const P = {
  gold:       '#B8922E',
  goldLight:  '#D4A843',
  crimson:    '#7A1C1E',
  crimsonMid: '#A93431',
  teal:       '#468E8E',
  tealLight:  '#5AA068',
  midnight:   '#0B1A2E',
  midnightMid:'#1E3048',
  cream:      '#F3E6C8',
  creamDark:  '#E8D4A8',
  white:      '#FFFFFF',
  black:      '#000000',
};

/**
 * Role definitions — one entry per portrait file.
 *
 * Fields:
 *   slug         — output filename (no .svg)
 *   label        — display name in the portrait
 *   allegiance   — 'good' | 'evil' | 'hidden'
 *   bg           — primary background colour
 *   accent       — secondary / highlight colour
 *   faceColor    — skin/face plane color
 *   helmetColor  — helm / crown color
 *   shieldBadge  — true = show allegiance shield badge in corner
 *   variant      — shape variant for silhouette (1–4 for visual variety)
 */
const ROLES = [
  // Good roles
  { slug: 'merlin',               label: 'Merlin',                   allegiance: 'good',   bg: P.midnight,   accent: P.goldLight,  faceColor: P.cream,    helmetColor: P.goldLight,  variant: 1 },
  { slug: 'percival',             label: 'Percival',                 allegiance: 'good',   bg: P.midnightMid,accent: P.tealLight,  faceColor: P.cream,    helmetColor: P.gold,       variant: 2 },
  { slug: 'cleric',               label: 'Cleric',                   allegiance: 'good',   bg: P.teal,        accent: P.cream,      faceColor: P.creamDark,helmetColor: P.goldLight,  variant: 3 },
  { slug: 'revealer',             label: 'Revealer',                 allegiance: 'evil',   bg: P.crimson,     accent: P.gold,       faceColor: P.creamDark,helmetColor: P.crimsonMid, variant: 4 },
  { slug: 'trickster',            label: 'Trickster',                allegiance: 'evil',   bg: P.midnightMid,accent: P.crimsonMid, faceColor: P.cream,    helmetColor: P.crimson,    variant: 1 },
  { slug: 'troublemaker',         label: 'Troublemaker',             allegiance: 'good',   bg: P.teal,        accent: P.goldLight,  faceColor: P.cream,    helmetColor: P.teal,       variant: 2 },
  { slug: 'untrustworthy-servant',label: 'Untrustworthy Servant',    allegiance: 'hidden', bg: P.midnightMid,accent: P.crimsonMid, faceColor: P.creamDark,helmetColor: P.midnightMid,variant: 3 },
  { slug: 'lunatic',              label: 'Lunatic',                  allegiance: 'evil',   bg: P.crimson,     accent: P.goldLight,  faceColor: P.creamDark,helmetColor: P.crimsonMid, variant: 4 },
  { slug: 'brute',                label: 'Brute',                    allegiance: 'evil',   bg: P.midnight,    accent: P.crimsonMid, faceColor: P.creamDark,helmetColor: P.midnight,   variant: 1 },
  { slug: 'sorcerer',             label: 'Sorcerer',                 allegiance: 'evil',   bg: P.midnightMid,accent: P.crimsonMid, faceColor: P.cream,    helmetColor: P.crimson,    variant: 2 },
  { slug: 'lancelot-good',        label: 'Lancelot (Good)',          allegiance: 'good',   bg: P.teal,        accent: P.goldLight,  faceColor: P.cream,    helmetColor: P.gold,       variant: 3 },
  { slug: 'lancelot-evil',        label: 'Lancelot (Evil)',          allegiance: 'evil',   bg: P.crimson,     accent: P.gold,       faceColor: P.creamDark,helmetColor: P.crimsonMid, variant: 4 },

  // Evil roles
  { slug: 'assassin',             label: 'Assassin',                 allegiance: 'evil',   bg: P.midnight,    accent: P.crimsonMid, faceColor: P.creamDark,helmetColor: P.midnight,   variant: 1 },
  { slug: 'morgana',              label: 'Morgana',                  allegiance: 'evil',   bg: P.crimson,     accent: P.gold,       faceColor: P.cream,    helmetColor: P.crimson,    variant: 2 },
  { slug: 'mordred',              label: 'Mordred',                  allegiance: 'hidden', bg: P.midnight,    accent: P.midnightMid,faceColor: P.creamDark,helmetColor: P.midnight,   variant: 0 },
  { slug: 'oberon',               label: 'Oberon',                   allegiance: 'hidden', bg: P.midnightMid,accent: P.midnight,   faceColor: P.cream,    helmetColor: P.midnightMid,variant: 4 },

  // Loyal servants (6 variants)
  { slug: 'loyal-servant-1',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.teal,        accent: P.goldLight,  faceColor: P.cream,    helmetColor: P.gold,       variant: 1 },
  { slug: 'loyal-servant-2',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.midnightMid,accent: P.tealLight,  faceColor: P.cream,    helmetColor: P.teal,       variant: 2 },
  { slug: 'loyal-servant-3',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.teal,        accent: P.cream,      faceColor: P.creamDark,helmetColor: P.goldLight,  variant: 3 },
  { slug: 'loyal-servant-4',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.midnight,    accent: P.goldLight,  faceColor: P.cream,    helmetColor: P.gold,       variant: 4 },
  { slug: 'loyal-servant-5',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.midnightMid,accent: P.teal,       faceColor: P.cream,    helmetColor: P.tealLight,  variant: 1 },
  { slug: 'loyal-servant-6',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.teal,        accent: P.goldLight,  faceColor: P.creamDark,helmetColor: P.gold,       variant: 2 },
  { slug: 'loyal-servant-7',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.midnight,    accent: P.tealLight,  faceColor: P.cream,    helmetColor: P.tealLight,  variant: 3 },
  { slug: 'loyal-servant-8',      label: 'Loyal Servant',            allegiance: 'good',   bg: P.teal,        accent: P.creamDark,  faceColor: P.cream,    helmetColor: P.goldLight,  variant: 0 },

  // Minion variants (3 variants)
  { slug: 'minion-1',             label: 'Minion of Mordred',        allegiance: 'evil',   bg: P.crimson,     accent: P.gold,       faceColor: P.creamDark,helmetColor: P.crimsonMid, variant: 1 },
  { slug: 'minion-2',             label: 'Minion of Mordred',        allegiance: 'evil',   bg: P.midnight,    accent: P.crimsonMid, faceColor: P.creamDark,helmetColor: P.crimson,    variant: 2 },
  { slug: 'minion-3',             label: 'Minion of Mordred',        allegiance: 'evil',   bg: P.midnightMid,accent: P.crimson,    faceColor: P.cream,    helmetColor: P.midnight,   variant: 3 },
];

/**
 * Returns allegiance badge SVG snippet.
 * good    → griffin head silhouette on gold/blue circular seal
 * evil    → demonic raven silhouette on red/dark seal
 * hidden  → crimson question-mark seal
 */
function badgeSvg(allegiance) {
  const cx = 168, cy = 32, r = 16;

  if (allegiance === 'good') {
    // Gold/blue circular seal with simplified griffin head (angular planes)
    return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.gold}" stroke="${P.teal}" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 4}" fill="${P.midnight}"/>
  <!-- Griffin head: beak, crown, angular cheeks -->
  <polygon points="${cx},${cy - 9} ${cx - 5},${cy - 4} ${cx + 5},${cy - 4}" fill="${P.goldLight}"/>
  <polygon points="${cx - 5},${cy - 4} ${cx - 8},${cy + 4} ${cx},${cy + 2} ${cx + 8},${cy + 4} ${cx + 5},${cy - 4}" fill="${P.gold}"/>
  <polygon points="${cx - 3},${cy - 6} ${cx},${cy - 10} ${cx + 3},${cy - 6}" fill="${P.cream}"/>`;
  }

  if (allegiance === 'evil') {
    // Red/dark seal with raven/demon silhouette
    return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.crimson}" stroke="${P.midnight}" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 4}" fill="${P.midnightMid}"/>
  <!-- Raven/demon: spread wings, pointed head -->
  <polygon points="${cx},${cy - 10} ${cx - 10},${cy + 6} ${cx},${cy + 1} ${cx + 10},${cy + 6}" fill="${P.crimsonMid}"/>
  <polygon points="${cx - 10},${cy + 6} ${cx - 14},${cy + 2} ${cx - 6},${cy + 4}" fill="${P.crimson}"/>
  <polygon points="${cx + 10},${cy + 6} ${cx + 14},${cy + 2} ${cx + 6},${cy + 4}" fill="${P.crimson}"/>
  <polygon points="${cx - 2},${cy - 10} ${cx + 2},${cy - 10} ${cx},${cy - 6}" fill="${P.gold}"/>`;
  }

  // hidden → crimson question-mark seal
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.crimson}" stroke="${P.midnightMid}" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 4}" fill="${P.crimson}"/>
  <text x="${cx}" y="${cy + 6}" font-family="Georgia,serif" font-size="18" font-weight="bold" fill="${P.cream}" text-anchor="middle">?</text>`;
}

/**
 * Returns the geometric figure SVG for a given variant.
 * Four silhouette shapes — all abstract, angular, cubist-style.
 */
function figureSvg(role, faceColor, helmetColor, accent, variant) {
  const midX = 100;

  // All variants share: torso block, shoulder pauldrons, helm shape on top
  // Variant determines: helm style, shoulder shape, subtle facial planes

  const torso = `
  <!-- Torso — geometric planes -->
  <polygon points="${midX - 28},135 ${midX + 28},135 ${midX + 22},220 ${midX - 22},220" fill="${helmetColor}" opacity="0.85"/>
  <polygon points="${midX - 28},135 ${midX},140 ${midX - 22},220" fill="${accent}" opacity="0.4"/>
  <!-- Belt line -->
  <rect x="${midX - 24}" y="190" width="48" height="8" rx="2" fill="${accent}" opacity="0.5"/>`;

  const shoulders = `
  <!-- Shoulders -->
  <polygon points="${midX - 48},130 ${midX - 28},115 ${midX - 20},145 ${midX - 38},150" fill="${helmetColor}"/>
  <polygon points="${midX + 48},130 ${midX + 28},115 ${midX + 20},145 ${midX + 38},150" fill="${helmetColor}"/>
  <polygon points="${midX - 48},130 ${midX - 38},150 ${midX - 50},145" fill="${accent}" opacity="0.5"/>
  <polygon points="${midX + 48},130 ${midX + 38},150 ${midX + 50},145" fill="${accent}" opacity="0.5"/>`;

  // Neck
  const neck = `<rect x="${midX - 10}" y="110" width="20" height="26" rx="4" fill="${faceColor}"/>`;

  // Face and head — variant-driven helm
  let head;
  switch (variant % 4) {
    case 1: // Pointed wizard/mage helm
      head = `
  <!-- Helm - pointed -->
  <polygon points="${midX},38 ${midX - 22},80 ${midX + 22},80" fill="${helmetColor}"/>
  <polygon points="${midX},38 ${midX - 8},55 ${midX + 8},55" fill="${accent}" opacity="0.5"/>
  <!-- Face plane -->
  <polygon points="${midX - 20},80 ${midX + 20},80 ${midX + 18},112 ${midX - 18},112" fill="${faceColor}"/>
  <!-- Brow ridge -->
  <polygon points="${midX - 20},80 ${midX + 20},80 ${midX + 14},90 ${midX - 14},90" fill="${helmetColor}" opacity="0.6"/>
  <!-- Eye sockets (angular) -->
  <polygon points="${midX - 16},90 ${midX - 6},90 ${midX - 8},100 ${midX - 16},98" fill="${P.midnight}" opacity="0.6"/>
  <polygon points="${midX + 16},90 ${midX + 6},90 ${midX + 8},100 ${midX + 16},98" fill="${P.midnight}" opacity="0.6"/>
  <!-- Nose plane -->
  <polygon points="${midX},98 ${midX - 5},110 ${midX + 5},110" fill="${faceColor}" opacity="0.7"/>`;
      break;

    case 2: // Flat-top crown / royalty helm
      head = `
  <!-- Helm - crown -->
  <rect x="${midX - 22}" y="58" width="44" height="24" rx="2" fill="${helmetColor}"/>
  <polygon points="${midX - 22},58 ${midX - 16},40 ${midX - 10},58" fill="${helmetColor}"/>
  <polygon points="${midX - 4},58 ${midX + 2},38 ${midX + 8},58" fill="${accent}"/>
  <polygon points="${midX + 10},58 ${midX + 16},40 ${midX + 22},58" fill="${helmetColor}"/>
  <!-- Face plane -->
  <polygon points="${midX - 20},82 ${midX + 20},82 ${midX + 18},112 ${midX - 18},112" fill="${faceColor}"/>
  <!-- Brow -->
  <rect x="${midX - 20}" y="82" width="40" height="10" fill="${helmetColor}" opacity="0.5"/>
  <!-- Eyes -->
  <ellipse cx="${midX - 10}" cy="96" rx="5" ry="4" fill="${P.midnight}" opacity="0.7"/>
  <ellipse cx="${midX + 10}" cy="96" rx="5" ry="4" fill="${P.midnight}" opacity="0.7"/>`;
      break;

    case 3: // Hooded / cloaked figure
      head = `
  <!-- Hood - angular drape -->
  <polygon points="${midX},42 ${midX - 30},82 ${midX + 30},82" fill="${helmetColor}"/>
  <polygon points="${midX - 30},82 ${midX - 26},115 ${midX},112 ${midX + 26},115 ${midX + 30},82" fill="${helmetColor}"/>
  <!-- Face window -->
  <polygon points="${midX - 14},76 ${midX + 14},76 ${midX + 12},108 ${midX - 12},108" fill="${faceColor}"/>
  <!-- Shadow inside hood top -->
  <polygon points="${midX - 14},76 ${midX + 14},76 ${midX + 10},86 ${midX - 10},86" fill="${P.midnight}" opacity="0.4"/>
  <!-- Eyes -->
  <polygon points="${midX - 12},88 ${midX - 4},88 ${midX - 6},96 ${midX - 12},95" fill="${P.midnight}" opacity="0.7"/>
  <polygon points="${midX + 12},88 ${midX + 4},88 ${midX + 6},96 ${midX + 12},95" fill="${P.midnight}" opacity="0.7"/>`;
      break;

    default: // 0 — Visor helm / knight
      head = `
  <!-- Helm - visor knight -->
  <polygon points="${midX - 22},60 ${midX + 22},60 ${midX + 24},90 ${midX - 24},90" fill="${helmetColor}"/>
  <polygon points="${midX - 22},60 ${midX},52 ${midX + 22},60" fill="${accent}" opacity="0.6"/>
  <!-- Visor slit -->
  <rect x="${midX - 18}" y="75" width="36" height="8" rx="2" fill="${P.midnight}" opacity="0.8"/>
  <!-- Face below visor -->
  <polygon points="${midX - 24},90 ${midX + 24},90 ${midX + 20},114 ${midX - 20},114" fill="${faceColor}"/>
  <!-- Cheek guards -->
  <polygon points="${midX - 24},90 ${midX - 20},114 ${midX - 30},110" fill="${helmetColor}" opacity="0.7"/>
  <polygon points="${midX + 24},90 ${midX + 20},114 ${midX + 30},110" fill="${helmetColor}" opacity="0.7"/>`;
  }

  return head + neck + shoulders + torso;
}

/**
 * Generates a complete SVG portrait string for a role definition.
 */
function generatePortrait(role) {
  const { label, allegiance, bg, accent, faceColor, helmetColor, variant } = role;

  // Background — two-tone geometric split
  const bgTopColor = bg;
  // Derive lighter bg color for lower half
  const bgBotColor = accent;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 270" width="200" height="270" role="img" aria-label="${label} portrait">
  <title>${label}</title>
  <defs>
    <clipPath id="card-clip">
      <rect width="200" height="270" rx="0"/>
    </clipPath>
    <linearGradient id="bg-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTopColor}"/>
      <stop offset="100%" stop-color="${P.midnightMid}"/>
    </linearGradient>
    <linearGradient id="ground-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="${bgTopColor}" stop-opacity="0.8"/>
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="200" height="270" fill="url(#bg-grad)"/>

  <!-- Geometric background planes -->
  <polygon points="0,0 120,0 60,100 0,80" fill="${accent}" opacity="0.12"/>
  <polygon points="200,270 80,270 140,170 200,190" fill="${accent}" opacity="0.10"/>
  <polygon points="0,200 50,150 80,270 0,270" fill="${bgTopColor}" opacity="0.3"/>

  <!-- Ground plane -->
  <ellipse cx="100" cy="240" rx="55" ry="14" fill="url(#ground-grad)"/>

  <!-- Figure -->
  ${figureSvg(role.slug, faceColor, helmetColor, accent, variant)}

  <!-- Allegiance badge (top-right) -->
  ${badgeSvg(allegiance)}

  <!-- Bottom name plate -->
  <rect x="0" y="238" width="200" height="32" fill="${P.midnight}" opacity="0.85"/>
  <rect x="0" y="238" width="200" height="2" fill="${accent}" opacity="0.8"/>
  <text
    x="100" y="258"
    font-family="Georgia, 'Times New Roman', serif"
    font-size="${label.length > 18 ? 9 : label.length > 14 ? 10 : 12}"
    font-weight="bold"
    fill="${P.cream}"
    text-anchor="middle"
    letter-spacing="0.5"
  >${label.toUpperCase()}</text>
</svg>`;

  return svg;
}

// Main: generate all portraits
mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const role of ROLES) {
  const svg = generatePortrait(role);
  const outPath = join(OUT_DIR, `${role.slug}.svg`);

  if (DRY_RUN) {
    console.log(`[dry-run] Would write ${outPath} (${svg.length} bytes)`);
  } else {
    writeFileSync(outPath, svg, 'utf8');
    console.log(`Wrote ${outPath}`);
  }
  count++;
}

console.log(`\n${DRY_RUN ? '[dry-run] ' : ''}Done — ${count} portraits${DRY_RUN ? ' (not written)' : ' written to public/cards/portraits/'}.`);
